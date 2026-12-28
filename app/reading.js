import {researchBar,compareButton} from '#app/researchView.js';
import {relations,distances,audiences} from '#app/core/Connections.js';
import {verseActions,annotation,notebook} from '#app/personalView.js';
import {titleSelect,titlePanel,patternTitles} from '#app/titleView.js';
import {labels} from '#app/voiceView.js';
import {works,corpora,corpusKey} from '#app/core/Library.js';
import {analysis,toolMenu} from '#app/labView.js';
import {esc,btn,fmt,passage} from '#app/charts.js';
import {wordLabel} from '#app/core/TextIndex.js';
export const seg=(action,choices,current)=>`<span class="segments">${choices.map(([x,l])=>btn(action,x,l,x===current)).join('')}</span>`;
export const editions=s=>seg('edition',[['1830','1830'],['modern','Modern']],s.edition);
const count=(n,noun)=>fmt(n)+' '+noun+(n===1?'':'s');
const otherEdition=s=>s.edition==='1830'?'Modern':'1830';
const csv=()=>btn('csv','','↓ CSV',false,'plain');
function library(s){
  const options=Object.entries(works).map(([id,label])=>{
    const stats=s.searches.find(r=>r.key===(id==='bom'?s.edition:id));
    if(!stats)return '';
    return btn('work',id,'<strong>'+esc(label)+'</strong><small>'+(s.query.trim()?count(stats.verses,'verse'):'')+'</small>',s.work===id,'volume');
  });
  return '<div class="library" role="group" aria-label="Scripture works">'+options.join('')+'</div>';
}
function bookPicker(s){
  const option=b=>'<option value="'+esc(b.name)+'" '+(s.book===b.name?'selected':'')+'>'+esc(b.name)+' ('+fmt(b.verses)+')</option>';
  let options='';
  if(s.work==='kjv'||s.work==='dc'){
    const groups=s.work==='kjv'?[['Old Testament',s.books.slice(0,39)],['New Testament',s.books.slice(39)]]:
      Array.from({length:Math.ceil(s.books.length/20)},(_,i)=>['Sections '+(i*20+1)+'–'+Math.min(s.books.length,i*20+20),s.books.slice(i*20,i*20+20)]);
    options=groups.map(([label,books])=>'<optgroup label="'+label+'">'+books.map(option).join('')+'</optgroup>').join('');
  }else options=s.books.map(option).join('');
  return '<select class="book-picker" aria-label="Filter verses by book" data-pick="book"><option value="">'+(s.work==='dc'?'All sections':'All books')+'</option>'+options+'</select>';
}
function questionMenu(s){
  return `<select id="question" data-pick="question" aria-label="Choose an Example Study">
    <option value="" selected disabled>Choose an Example Study…</option>
    ${s.questions.map((q,i)=>`<option value="${i}">${esc(q)}</option>`).join('')}
   </select>`;
}
function verseCard(s,r){
  return `<article class="hit">
    <div class="row"><b>${esc(r.ref)}</b>${verseActions(s,r.ref)}</div>
    <div class="passage">${passage([r])}</div>
    ${r.gap!=null?'<p class="match-clue">Closest pair in this verse · '+(r.gap?count(r.gap,'word')+' in between':'side by side')+'</p>':''}
    ${r.cue?'<p class="match-clue">Audience clue · '+esc(r.cue)+'</p>':''}
    ${r.links?`<div class="linked"><b>Where the second idea appears</b>
      ${r.partner?'<p class="passage"><strong>'+esc(r.partner.ref)+'</strong> '+passage([r.partner])+'</p>':''}
      <div class="row">${r.links.map(ref=>btn('chapter',ref,esc(ref),false,'inline')).join('')}</div></div>`:''}
    ${labels(r.voices)}${annotation(s,r.ref)}
    <div class="reading-notes">
    ${btn('chapter',r.ref,s.work==='dc'?'Read section':'Read chapter',false,'inline')}
    ${compareButton(r.ref)}
    <details><summary>Read in context</summary>${r.nearby.map(adj=>`<p class="passage ${r.ref===adj.ref?'here':''}">${passage([adj.ref===r.ref?r:adj])}</p>`).join('')}</details>
    ${r.alternate?`<details><summary>Compare with ${otherEdition(s)}</summary><p class="passage">${passage([r.alternate],s.edition==='modern'?'1830':'modern')}</p></details>`:''}
    </div></article>`;
}
function related(s){
  const max=s.words[0]?.[1]||1;
  return `<h2>Words in these verses</h2>
    <p class="note">Choose a word to pair it with your first search. Each verse counts once.</p>
    ${btn('common',!s.common,s.common?'Hide common words':'Show common words',s.common,'inline')}
    <div class="neighbors">${s.words.map(([word,n])=>btn('companion',wordLabel(word),`
      <span>${esc(wordLabel(word))}</span><span class="rail"><i style="width:${100*n/max}%"></i></span>
      <strong>${fmt(n)}</strong><span class="plus">+</span>`,false,'neighbor')).join('')||'<p class="note">No other words to show.</p>'}</div>`;
}
function byVoice(s){
  const max=s.speakers[0]?.count||1;
  return '<div class="row"><h2>Who uses these words?</h2>'+(s.speaker?btn('speaker',0,'Show all',false,'inline'):'')+'</div>'+
    '<p class="note">Choose a voice to narrow the verse list. Each voice counts once per verse with a match. A verse can have more than one voice. The study tool above has its own filters.</p>'+
    btn('voicecsv','','↓ All voice labels · '+esc(s.book||'whole work')+' (CSV)',false,'inline')+
    s.speakers.map(p=>btn('speaker',s.speaker===p.id?0:p.id,'<span>'+esc(p.name)+'</span><span class="rail"><i style="width:'+100*p.count/max+'%"></i></span><b>'+fmt(p.count)+'</b>',s.speaker===p.id,'book')).join('');
}
function byBook(s){
  const measure=s.rate?'rate':'hits';
  const mx=Math.max(...s.books.map(b=>b[measure]),1e-9);
  return `<div class="row"><h2>${s.work==='dc'?'By section':'By book'}</h2>${seg('rate',[[false,'Count'],[true,'Per 10k']],s.rate)}</div>
    <p class="note">${s.paired?'Matching verses':'Occurrences'} by ${s.work==='dc'?'section':'book'}. Per 10k adjusts for word count. Select a row to filter.</p>
    ${s.books.map(b=>btn('book',s.book===b.name?'':b.name,`<span>${b.name}</span><span class="rail"><i style="width:${100*b[measure]/mx}%"></i></span><b>${s.rate?b.rate.toFixed(2):fmt(b.hits)}</b>`,s.book===b.name,'book')).join('')}`;
}
export const saved=notebook;
function paging(s){
  if(s.pages<2)return '';
  return `<div class="row pages">${s.page?btn('page',s.page-1,'← Previous'):''}
    <small>${s.page+1} / ${s.pages}</small>${s.page+1<s.pages?btn('page',s.page+1,'Next →'):''}</div>`;
}
function wordForms(s){
  if(!s.found.length||s.found.length===1&&s.found[0][0]===s.query.trim().toLowerCase())return '';
  return `<div class="forms"><small>Included forms</small> ${s.found.map(([word,n])=>btn('form',wordLabel(word),esc(wordLabel(word))+' · '+fmt(n),false,'form-chip')).join('')} <small>Choose one for exact results.</small></div>`;
}
function filterPanel(s){
  if(!s.speakers)return '';
  const people=[...s.speakers].sort((a,b)=>a.name.localeCompare(b.name));
  if(s.speaker&&!people.some(p=>p.id===s.speaker))people.unshift({id:s.speaker,name:s.person,count:0});
  return `<details class="speech-filter" ${s.speaker||s.audience?'open':''}>
    <summary>Speaker &amp; audience ${s.person||s.audience?'· Filtered':''}</summary>
    <div class="filter-fields">
      <label>Who says it? <select data-pick="speaker"><option value="0">All voices</option>
        ${people.map(p=>`<option value="${p.id}" ${p.id===s.speaker?'selected':''}>${esc(p.name)} (${p.count})</option>`).join('')}</select></label>
      <label>Audience clue <select data-pick="audience"><option value="">Any audience</option>
        ${audiences.map(([id,label])=>`<option value="${id}" ${id===s.audience?'selected':''}>${label}</option>`).join('')}</select></label>
    </div>
    <p class="note">Enter a word to see who uses it. We check the voice saying ${s.relation==='or'?'either phrase':'the first phrase'}. A clue like “my people” must appear in that same part of the verse. It suggests who might be listening. Read the chapter to check.</p>
  </details>`;
}
export function search(s){

  const current=s.searches.find(i=>i.key===corpusKey(s));
  const typo=/\bchirst\b/i.test(s.query);
  const rows=s.rows.map(r=>verseCard(s,r)).join('');
  return `<main class="search">
    <div class="row intro">
    <div><div class="caps red">${esc(works[s.work])} &nbsp; / &nbsp; Scripture study</div>
    <h1>Word explorer</h1></div>
    ${btn('names','','<span class="caps">12 text patterns</span><strong>Names of Christ →</strong>',false,'names-link')}
    </div>
    <section class="query-card">
    ${library(s)}
    <div class="row options"><div class="row">${bookPicker(s)}${s.work==='bom'?editions(s):''}${seg('expand',[[true,'Word forms'],[false,'Exact']],s.expand)}</div>
    <div class="row">${questionMenu(s)}${btn('chapter',s.start,'Browse',false,'plain')}${btn('clear','','Clear',false,'plain')}</div></div>
    <div class="query-line">
      ${s.titleInfo?'<label><span>Name or title</span>'+titleSelect(s.titleInfo)+'</label>':`<label><span>${s.tool==='M29'?'Group A · any of these':'Word, phrase or reference'}</span><input id="query" type="search" placeholder="Try faith or John 3:16" aria-label="Word, phrase or reference" enterkeyhint="search" maxlength="150" value="${esc(s.query)}"></label>`}
      <label class="relation"><span>How to connect</span><select data-pick="relation" aria-label="How words connect">
        ${Object.entries(relations).filter(([v])=>!s.titleInfo||v!=='or').map(([v,[t]])=>`<option value="${v}" ${v===s.relation?'selected':''}>${t}</option>`).join('')}
      </select></label>
      <label><span>${s.tool==='M29'?'Group B · any of these':'Connect another idea'}</span><input id="other" type="search" placeholder="${s.tool==='M29'?'Try evil, sin':'Optional, e.g. grace, mercy'}" aria-label="Second word or phrase" maxlength="150" value="${esc(s.other)}"></label>
    </div>
    <div class="ref-message" role="status"></div>
    <div class="join-help">
      <button data-act="connections" type="button">How do With, Or and Without work?</button>
      ${s.relation==='near'?`<label>At most <select data-pick="distance" aria-label="Words in between">${distances.map(n=>'<option '+(n===s.distance?'selected':'')+'>'+n+'</option>').join('')}</select> words in between</label>`:''}
      <span>${relations[s.relation][1]} ${!s.other.trim()?(s.relation==='with'?'The second box is optional.':'Add a second idea to use this choice.'):''}</span>
    </div>
    ${filterPanel(s)}
    ${typo?`<p class="note">Did you mean ${btn('query',s.query.replace(/\bchirst\b/ig,'Christ'),'Christ',false,'inline')}?</p>`:''}
    ${wordForms(s)}
    <div class="row query-help"><small>${s.titleInfo?'Title rules apply to the first box. Word forms and Exact apply to the second.':(s.expand?'Includes common plurals and spelling variants.':'Matches whole words and phrases.')+' Separate alternatives with commas.'}</small>
      ${s.tools.length?toolMenu(s):''}${csv()}</div>
    ${!s.titleInfo&&s.query.trim()?btn('showMatches','','See results ('+fmt(s.total)+') ↓',false,'jump-results'):''}
    </section>
    ${researchBar(s)}
    ${s.titleInfo?titlePanel(s):s.analysis?analysis(s,s.analysis):''}
    ${s.titleInfo?btn('showMatches','','See matching verses ('+fmt(s.total)+') ↓',false,'jump-results'):''}
    <div class="explore"><section class="panel side">
      ${seg('shelf',[['words','Related'],['books',s.work==='dc'?'Sections':'By book'],...(s.speakers?[['voices','Voices']]:[]),['saved','Saved'+(s.personal.count?' · '+s.personal.count:'')]],s.shelf)}
      ${s.shelf==='voices'?byVoice(s):s.shelf==='books'?byBook(s):s.shelf==='saved'?saved(s):related(s)}
      <details class="compare"><summary>Compare all works</summary>
        <p class="note">Full texts · ${s.paired?'matching verses':'occurrences'} per 10,000 words</p>
        ${s.searches.map(r=>`<div class="row"><b>${r.key==='modern'?'BoM Modern':esc(corpora[r.key])}</b><small>${fmt(r.count)} · ${r.rate.toFixed(2)} per 10k</small></div>`).join('')}
      </details>
    </section>
    <section class="readings" aria-label="Matching verses">
      ${s.canReturn?btn('returnReading','','← Back to my reading',false,'return-reading'):''}
      <div class="results-context"><div><b>${s.titleInfo?'Title':'Search'}</b> ${esc(s.query||'Enter a word to begin')}${s.other?' '+relations[s.relation][0]+' '+esc(s.other):''}</div>
        ${btn('editSearch','','Edit search',false,'inline')}${btn('home','start','Home',false,'inline')}</div>
      <p class="word-hint">Tap a word in a verse to explore it or connect it to your search.</p>
      <div class="row results-head">
        <div><h2>${s.query.trim()?count(s.total,'verse'):'Word search'}${s.book?' in '+esc(s.book):''}</h2>
        ${s.speaker?btn('speaker',0,esc(s.person)+' ×',false,'inline'):''}
        ${s.audience?btn('audience','',esc(audiences.find(a=>a[0]===s.audience)[1])+' ×',false,'inline'):''}
        ${!s.speaker&&!s.paired&&!s.book&&current.count!==s.total?'<small>'+fmt(current.count)+' occurrences</small>':''}</div>
        <small>${esc(corpora[corpusKey(s)])}</small>
        ${paging(s)}
      </div>
      ${rows||`<div class="empty"><h2>${s.query.trim()?'No matching verses':'Where would you like to start?'}</h2>
      <p>${s.book?btn('book','',s.work==='dc'?'Search all sections':'Search all books',false,'inline'):s.titleInfo?(s.other?'Try removing the second phrase.':'Try a different title or work.'):s.other?'Try removing the second phrase or choosing “Or.”':!s.expand?btn('expand',true,'Include other word forms',false,'inline'):'Try a word, a short phrase, or an example study.'}</p>
      ${s.questions.slice(0,4).map((q,i)=>btn('question',i,q,false,'inline')).join(' ')}</div>`}
      ${paging(s)}
    </section></div></main>`;
}
function seriesGrid(s){
  const v=s.view;
  const number=r=>v.scale==='percent'?r.value.toFixed(1)+'%':fmt(r.value);
  const maximum=Math.max(1,...v.rows.map(r=>r.value??0));
  const body=v.rows.slice(0,v.rows.length/v.columns.length).map((r,i)=>{
    const columns=v.columns.map((c,j)=>{
      const cell=v.rows[i+j*v.rows.length/v.columns.length];
      if(cell.value===null)return '<span class="unavailable">—</span>';
      const caption=cell.label+', '+c+' · '+(v.scale==='mentions'?count(cell.mentions,'mention'):cell.count+' / '+cell.base+' verses');
      return `<button title="${esc(caption)}" aria-label="${esc(caption)}" class="cell c${j} ${cell.key===v.selection?'active':''}" data-act="selected" data-x="${cell.key}" aria-pressed="${cell.key===v.selection}">
        <i style="width:${100*cell.value/maximum}%"></i><span>${number(cell)}</span></button>`;
    }).join('');
    return `<div class="matrix-row"><span>${esc(r.label)}</span>${columns}</div>`;
  }).join('');
  return `<div class="matrix ${v.group?'multiple':''}">
    <div class="matrix-row labels"><span>${v.byBook?'Book':v.metric==='variants'?'Term':v.metric==='before'||v.metric==='phrases'?'Phrase':'Word'}</span>
     ${v.columns.map(c=>'<span>'+esc(v.group?c:v.metric==='variants'?'Only in '+(s.edition==='modern'?'Modern':'1830'):'Verses')+'</span>').join('')}</div>
    ${body}</div>`;
}
export function devotional(s){
  const v=s.view,c=v.current;
  const variants=v.metric==='variants';
  return `<section class="panel devotional">
    <div class="row controls"><div>${v.id==='M13'?seg('titleSource',[['bom','BoM'],['kjv','KJV']],s.titleSource):editions(s)}
      ${v.byBook?seg('scale',[['percent','% verses'],['verses','Verses'],['mentions','Mentions']],s.scale):''}</div>${csv()}</div>
    ${v.titleInfo?patternTitles(v):v.series.length>1&&!v.group?`<div class="lenses">${seg('focus',v.series.map((t,i)=>[i,esc(t)]),s.focus)}</div>`:''}
    <p class="note">${v.group?'The Both column counts verses containing at least one name from each group. It applies to verse counts and percentages.':variants?'Select a word to see a verse that contains it in only the chosen edition.':v.total!==undefined?esc(v.series[s.focus])+' · '+count(v.total,'verse')+(v.titleInfo?' · '+count(v.titleInfo.mentions,'mention')+' · '+esc(corpora[v.source])+'.':' across the Book of Mormon.'):'Each bar counts distinct verses.'}${c&&v.total!==0?' Select a bar to read.':''}</p>
    ${!c?'<div class="lab-empty">'+(v.total?'No companion words remain after common words are set aside.':'No matches in this text. Choose another title or work.')+'</div>':`<div class="study-grid">
      ${seriesGrid(s)}
      <div class="study-evidence"><div class="caps red">${esc(c.label)}${v.group?' · '+esc(c.column):''}</div>
      <p class="note">${count(c.count,'verse')}${c.mentions!==null?' · '+count(c.mentions,'mention'):''}${v.byBook?' · '+fmt(c.base)+' verses in book':''}</p>
      ${v.reference?`<div class="row"><b>${v.reference}</b>${verseActions(s,v.reference)}</div>
        <div class="passage">${passage(v.passage)}</div>
        ${variants?'<div class="caps red">'+otherEdition(s)+'</div><div class="passage">'+passage([v.alternate],s.edition==='modern'?'1830':'modern')+'</div>':''}
        ${c.count>1?`<div class="row pages">${s.verse?btn('verse',s.verse-1,'← Previous'):''}<small>${s.verse+1} / ${c.count}</small>${s.verse<c.count-1?btn('verse',s.verse+1,'Next →'):''}</div>`:''}
        ${!variants?btn('explore','','Open in Word explorer →',false,'inline'):''}`:'<p>No qualifying verse. Try another bar.</p>'}</div>
    </div>`}
    <details><summary>Counting rule</summary><p>${esc(v.method)}</p>${v.titleInfo?'':'<p class="note">Searches here use exact forms. Savior includes Saviour in grouped studies. A shared verse can contain references to different people. Study notes describe the 1830 text unless comparing editions.</p>'}</details>
   </section>`;
}
export function reader(s){
  const v=s.reader;
  const menu=(label,choices,value)=>'<select aria-label="'+label+'" data-pick="chapter">'+choices.map(([name,r])=>'<option value="'+esc(r)+'" '+(name===value?'selected':'')+'>'+esc(label==='Choose chapter'?'Ch. '+name.split(' ').at(-1):name)+'</option>').join('')+'</select>';
  return '<div class="read-controls"><div class="row reader-nav">'+
    '<button data-act="back" type="button">← Back</button><button data-act="home" data-x="start" type="button">Home</button>'+
    '<button data-act="comfort" type="button" aria-label="Comfort mode">Aa</button>'+
    btn('chapter','','Close',false,'plain')+'</div>'+
    '<div class="reader-scope"><span>'+esc(v.work)+'</span>'+btn('readPage',s.chapter,'Open reader',false,'full-link')+(v.target?'<b>'+esc(v.target)+'</b>':'')+'</div>'+
    '<div class="row"><div class="read-picks">'+menu('Browse books and sections',v.books,v.book)+
    (v.choices.length>1?menu('Choose chapter',v.choices,v.chapter):'')+'</div>'+
    '<div class="pages">'+(v.previous?btn('chapter',v.previous,'← Previous'):'')+(v.next?btn('chapter',v.next,'Next →'):'')+'</div></div></div>'+
    '<p class="word-hint reader-hint'+(v.continues?' continued':'')+'">'+(v.continues?'Choose Next for the rest of the passage.':'Tap a word in a verse to explore it.')+'</p><div class="chapter-scroll" tabindex="0" aria-label="Scripture text">'+v.lines.map(r=>'<div class="read-line '+(v.target?r.chosen?'reading-now':'':v.ref===r.ref?'reading-now':'')+'"><div><div class="passage">'+passage([r])+'</div>'+labels(r.voices)+annotation(s,r.mark)+'</div>'+verseActions(s,r.mark)+'</div>').join('')+'</div>';
}
