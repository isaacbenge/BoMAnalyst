import {isPassage} from '#app/core/PassageStudy.js';
import ResearchControls from '#app/researchControls.js';
import {compareView,researchBar} from '#app/researchView.js';
import StudyShelf from '#app/studyShelf.js';
import {relations} from '#app/core/Connections.js';
import NotebookControls from '#app/notebook.js';
import ReadingTrail from '#app/trail.js';
import {ComfortPanel,ConnectionLesson} from '#app/accessibility.js';
import WordMenu from '#app/wordMenu.js';
import {navigation,homeView} from '#app/homeView.js';
import {analysis} from '#app/labView.js';
import {corpusKey} from '#app/core/Library.js';
import AnalystInterface from '#app/core/AnalystInterface.js';
import {reader,search,devotional,editions,seg} from '#app/reading.js';
import {btn,esc,fmt,pick,bars,passage,evidence,historyChart} from '#app/charts.js';
const $=q=>document.querySelector(q);
const ui=new AnalystInterface({...JSON.parse($('#data').textContent),loadAids:()=>{
  const data=JSON.parse($('#aids').textContent);
  $('#aids').remove();
  return data;
}});
$('#data').remove();
let studyPosition,chapterOpener,readingPlace;
const articleLink=(url,title)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} ↗</a>`;

function catalog(s) {
  const active=s[s.tab];
  return `<aside><div class="row"><div class="caps">${s.tab==='pattern'?'Pattern index':'Case index'}</div><small>${s.list.length} studies</small></div>
    <button type="button" class="browse-list" data-act="toggleList" aria-controls="study-list" aria-expanded="false">Browse all ${s.list.length} ${s.tab==='pattern'?'patterns':'comparisons'} <span aria-hidden="true">⌄</span></button>
    <div id="study-list" class="catalog">${s.list.map(({id,title,ref,place})=>
    btn('study',id,`<span class="num">${id.slice(1)}</span><span>${esc(title)}<small>${ref}${place?' · '+place:''}</small></span>`,id===active)).join('')}</div></aside>`;
}
function intro(s){
  const v=s.view,history=s.tab==='history';
  const i=s.list.findIndex(r=>v.id===r.id);
  return `<div class="row"><div class="caps red">${history?'Case':'Pattern'} ${v.id.slice(1)} <span> / </span> ${history?v.place:v.unit}</div>
    <div class="arrows"><button data-act="study" data-x="${s.list.at(i-1).id}" aria-label="Previous study">←</button><button data-act="study" data-x="${s.list[(i+1)%s.list.length].id}" aria-label="Next study">→</button></div></div>
    <h1>${v.title}</h1>
    ${v.type==='passageStudy'?'':researchBar(s)}
    <p class="lead">${!history && v.windowed && (s.edition!=='1830'||s.width!==120)?'<b>1830 study · 120 words. </b>':''}${v.type==='christ'&&!v.titleInfo&&v.metric!=='variants'&&s.edition==='modern'?'<b>1830 finding · </b>':''}${history?`<b>${v.chapter}:${v.verses}.</b> `:''}${history?esc(v.reading.why):v.summary}</p>`;
}
function pattern(s){
  const v=s.view;
  if(v.type==='passageStudy')return intro(s)+compareView(s);
  if(v.type==='lab'||v.type==='voice')return intro(s)+analysis(s,v,editions(s));
  if(v.type==='christ')return intro(s)+devotional(s);
  const {current,baseline,windowed,metric,eligible,leaders}=v;
  const opt=v.options;
  const w=windowed?s.width+' words':metric==='rare'?'24 highest pairs':'Whole chapters';
  return `${intro(s)}
   <section class="panel">
    <div class="row controls"><h2>${metric==='rare'?'Chapter pairs':'Across the book'}</h2><div>${editions(s)}
    ${windowed?seg('width',[90,120,150].map(n=>[n,n+'']),s.width):''}
    ${btn('csv','','↓ CSV',false,'plain')}</div></div>
    <div class="key"><span class="peak">Peak <b>${fmt(v.top)}</b></span>
      ${baseline?`<span class="baseline">KJV peak <b>${fmt(baseline.rows[0][0])}</b></span>`:''}
      <span>${fmt(eligible)} ${metric==='rare'?'linked pairs':'chapters'} · ${w}</span></div>
    ${bars(v)}
    <div class="strip"><div>${pick('selected',opt,v.selection,'Select chapter or pair')}
      <small>${windowed?current[2]+'–'+current[3].split(':')[1]:metric==='rare'?'Shared phrases':'Selected chapter'}</small></div>
      <strong>${fmt(current[0])} ${metric==='shift'?'bits':v.unit.toLowerCase()}</strong></div>
    ${leaders.length>1?'<div class="note">Tied at the peak · '+leaders.map(n=>btn('selected',n,esc(n),false,'inline')).join(' · ')+'</div>':''}
    <div class="detail">${evidence(v)}</div>
   </section>
   <section class="notes"><div><div class="caps">Counting rule</div><p>${v.method}</p>
   ${windowed?`<p class="note">${fmt(v.windows)} Book of Mormon windows · ${fmt(baseline.windows)} KJV windows</p>`:''}
   ${v.every?`<p class="note">Any starting word, ${s.width} words · ${v.every[0]} (${v.every[1]}) vs. KJV ${baseline.every[0]} (${baseline.every[1]}).</p>`:''}
   </div><div><div class="caps">Interpretation</div><p>${v.limit}</p><p class="note">Study notes describe the 1830 text at the default settings. Changing the controls recalculates the display.</p></div></section>`;
}
function history(s){
  const v=s.view,{how,connection,question}=v.reading;
  return `${intro(s)}
    <section class="case-read">
      <div class="row"><h2>What to look for</h2>${editions(s)}</div>
      <p>${esc(how)}</p>
      <details class="source-text"><summary>Read ${v.chapter}:${v.verses}</summary>
        <div class="passage scroll">${passage(v.context)}</div>
        ${btn('chapter',v.context[0].ref,'Open the whole chapter',false,'inline')}</details>
    </section>
    <section class="case-link">
      <h2>What can ${esc(v.place.split(',')[0])} help us picture?</h2>
      <p>${esc(connection)}</p>${articleLink(v.url,v.source)}
      <div class="reflection"><b>Think about it</b><p>${esc(question)}</p></div>
    </section>
    <details class="research-notes"><summary>Research notes and limits</summary>
      <p>${esc(v.summary)}</p><p>${esc(v.observation)}</p><p>${esc(v.limit)}</p>
      <p><b>For further research</b> ${esc(v.test)}</p></details>
    ${historyChart(s)}`;
}
// A line of text can be much shorter after a phone rotates. Keep the verse
// and the reader's position within it, even if they scrolled past the match.
function rememberReadingPlace(scroll){
  const top=scroll.scrollTop;
  const verse=[...scroll.children].find(el=>el.offsetTop+el.offsetHeight>top+16);
  if(!verse)return;
  const offset=top-verse.offsetTop;
  readingPlace={verse,width:scroll.clientWidth,lead:Math.min(0,offset),fraction:Math.max(0,offset)/verse.offsetHeight};
}
window.addEventListener('resize',()=>{
  const scroll=$('.chapter-scroll');
  if(!readingPlace||!scroll||scroll.clientWidth===readingPlace.width)return;
  const {verse,lead,fraction}=readingPlace;
  scroll.scrollTop=verse.offsetTop+lead+fraction*verse.offsetHeight;
  rememberReadingPlace(scroll);
});
function homeDraft(){
  const term=$('#startSearch [name=term]');
  return term?{term:term.value,work:$('#startSearch [name=work]').value}:null;
}
function restoreDraft(draft){
  if(!draft||!$('#startSearch'))return;
  $('#startSearch [name=term]').value=draft.term;
  $('#startSearch [name=work]').value=draft.work;
}
function render(s){
  const dialog=$('#chapterReader');
  if(s.reader){
    // Rebuild the page underneath the reader when returning from a word search.
    if(!dialog.open&&$('#app').dataset.screen!==(s.home||s.tab))render({...s,reader:null});
    const oldPosition=dialog.dataset.position===s.chapter?$('.chapter-scroll')?.scrollTop:null;
    const control=document.activeElement;
    dialog.dataset.position=s.chapter;
    dialog.innerHTML=reader(s);
    dialog.querySelector('[data-act="comfort"]').setAttribute('aria-pressed',ui.preferences().enabled);
    if(!dialog.open)dialog.showModal();
    else {
      const next=[...dialog.querySelectorAll('select,button')].find(el=>
        el.matches('select')?el.ariaLabel===control.ariaLabel:
        el.dataset.act==='mark'?el.dataset.x===control.dataset.x:el.textContent===control.textContent);
      (next||dialog.querySelector('button')).focus({preventScroll:true});
    }
    const scroll=$('.chapter-scroll');
    scroll.scrollTop=oldPosition??Math.max(0,$('.reading-now').offsetTop-10);
    rememberReadingPlace(scroll);
    scroll.addEventListener('scroll',()=>{
      if(scroll.isConnected&&scroll.clientWidth===readingPlace?.width)rememberReadingPlace(scroll);
    },{passive:true});
    return;
  }
  const closing=dialog.open;
  if(closing){dialog.close();dialog.dataset.position='';readingPlace=undefined;}
  $('nav').innerHTML=navigation(s);
  $('#app').dataset.screen=s.home||s.tab;
  describePlace(s);
  const caseOpen=closing&&$('.case-read details')?.open;
  const keepNotes=$('.israel-study')&&s.israel?[...document.querySelectorAll('.israel-study details')].map(d=>d.open):[];
  const speechOpen=$('.speech-filter')?.open;
  const readerMenu=$('.reader-menu')?.open;
  const draft=homeDraft();
  const top=$('.catalog')?.scrollTop||0;
  const field=document.activeElement;
  const focus=field?.matches('#query,#other')?'#'+field.id:null;
  const range=focus?[field.selectionStart,field.selectionEnd]:null;
  const savedScroll=$('.lab-passages')?.scrollTop||0;
  const voiceScroll=$('.voice-bars')?.scrollTop||0;
  const pairScroll=$('.pair-chart')?.scrollTop||0;
  const side=$('.side')?.scrollTop||0;
  $('#app').innerHTML=s.home?homeView(s):s.tab==='search'?search(s):`<div class="layout">${catalog(s)}<main>${s.tab==='pattern'?pattern(s):history(s)}</main></div>`;
  if(speechOpen&&$('.speech-filter'))$('.speech-filter').open=true;
  if($('.reader-menu'))$('.reader-menu').open=readerMenu??matchMedia('(min-width: 850px)').matches;
  if(caseOpen&&$('.case-read details'))$('.case-read details').open=true;
  if(keepNotes.length)document.querySelectorAll('.israel-study details').forEach((d,i)=>{d.open=!!keepNotes[i];});
  restoreDraft(draft);
  if(closing){
    $('#app').querySelectorAll('[data-act="chapter"]')[chapterOpener]?.focus({preventScroll:true});
    chapterOpener=undefined;
  }
  if(focus&&$(focus)){$(focus).focus({preventScroll:true});$(focus).setSelectionRange(...range);}
  if($('.side'))$('.side').scrollTop=side;
  if($('.lab-passages'))$('.lab-passages').scrollTop=savedScroll;
  if($('.voice-bars'))$('.voice-bars').scrollTop=voiceScroll;
  const stops=$('.voice-trail'),chosen=$('.trail-stop.on');
  if(stops&&chosen)stops.scrollLeft=chosen.offsetLeft-stops.clientWidth/2+chosen.offsetWidth/2;
  const pairs=$('.pair-chart'),activePair=$('.pair-chart [aria-pressed=true]');
  if(pairs&&activePair){
    pairs.scrollTop=pairScroll;
    const y=activePair.offsetTop;
    if(y<pairs.scrollTop||y+activePair.offsetHeight>pairs.scrollTop+pairs.clientHeight)pairs.scrollTop=y;
  }
  if($('.chart') && $('.pointer circle')){
    const marker=$('.pointer circle').getBoundingClientRect();
    const box=$('.chart').getBoundingClientRect();
    $('.chart').scrollLeft=marker.left-box.left-box.width/2;
  }
  if($('.catalog')){
    $('.catalog').scrollTop=top;
    const item=$('.catalog .on');
    if(item.offsetTop<top||item.offsetTop+item.offsetHeight>top+$('.catalog').clientHeight) $('.catalog').scrollTop=item.offsetTop;
  }
}
function methods(){
  const lex=ui.getSnapshot().lex;
  $('#methods').innerHTML=`<div class="caps red">Research guide</div><h1>Methods &amp; sources</h1>
    <p>The 42 text patterns and 12 historical comparisons are starting points for study. First publication has not been established. An English pattern cannot establish authorship, a source language or a historical identification.</p>
    <h2>Texts</h2><p>BYU Office of Digital Humanities, ${articleLink('https://github.com/BYU-ODH/OpenScripture','OpenScripture')} (${articleLink('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}). We joined the 1830 cells, removed the bracketed correction at 3 Nephi 20:19, and kept modern locators. The modern text, KJV, Pearl of Great Price and Doctrine and Covenants come from ${articleLink('https://github.com/bcbooks/scriptures-json','bcbooks, Scriptures JSON')}. Headings and notes are excluded.</p>
    <p>Doctrine and Covenants includes sections 1–138. The source omits the Official Declarations. The Pearl of Great Price contains its five books. Word explorer counts verses separately in each work. Select a work to read the results.</p>
    <h2>Names and titles</h2><p>Use the first study tool to choose a title, then read the matching verses. Add a word in the second box or choose a book to narrow your reading. The title bars and All titles CSV use the book you picked before filtering by a second word or speaker.</p>
    <h2>Study tools · M25–M42</h2><p>Choose a study tool below your search. Pick a result to see why it came up and what you might look for as you read. “Where a theme changes” uses the first box. “Themes in step” follows each box separately. Pick a colored block to read a verse. For the other tools you can choose the whole work or just your search results.</p>
    <p>To find verses that sound alike, we used a computer model called ${articleLink('https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2','all-MiniLM-L6-v2')}. The KJV is compared with the modern Book of Mormon. Other works are compared with the KJV. A high score is a reason to read closely. Two writers can use the same words for different reasons.</p>
    <h2>Words found in just one book · M42</h2>
    <p>We count exact spellings across the whole work before applying your filters. A word can appear many times in one book. D&amp;C uses sections. Try “Like shipping” for words that appear in multiple works and stay in a single book or section within each. The name filter uses proper noun tags from the Standard Works Corpus and capital letters in the text.</p>
    <h2>Voices and wordprints · M32–M41</h2>
    <p>Open a voice label beneath a verse to see who may be speaking. Speech and verb tags come from the <a href="https://github.com/mikaelweiss/standard-works-corpus" target="_blank" rel="noopener">Standard Works Corpus</a> under CC BY 4.0. We aligned them to our texts. Unmatched words have no tag. The innermost quote takes priority. Book of Mormon passages without speech tags have a suggested narrator based on the record keeper. Choose “Tagged only” to leave guesses out. The labels and grammar can be wrong.</p>
    <p>The first and last voice studies compare little words and their order. They are inspired by <a href="https://academic.oup.com/dsh/article-abstract/17/3/267/929277" target="_blank" rel="noopener">Burrows’ Delta</a> and <a href="https://arxiv.org/abs/1406.4469" target="_blank" rel="noopener">word adjacency networks</a>. Compare similar kinds of writing. These clues cannot establish who wrote a book.</p>
    <h2>Study words together</h2>
    <p>Word forms includes common English plurals and selected spelling variants such as Savior and Saviour, or dissention and dissension. Each position in a phrase can vary. This is a rule-based aid, so some words may be missed or have more than one sense. Select Exact for a literal token search. Commas separate alternatives in either field. With requires both groups, Or allows either, and Without excludes the second.</p>
    <p>Near counts the words between two phrases. Zero means they touch. Before and After check their order anywhere in one verse. These three choices require two separate matches. Same chapter shows each verse with your first idea once, with links to your second idea anywhere in the chapter or section.</p>
    <p>Speaker and audience clues apply to the first idea, or either idea with Or. For a prayer we use the voice data. Other clues look for words in the same speech. A clue can refer to someone else, so check the context.</p>
    <p>One search box counts occurrences. Two boxes or a speaker or audience filter count matching verses. Related words count once per verse and exclude the query terms and, by default, the common list. The list follows your book filter. Select a word to pair it with the first search. My notebook keeps your verses, collections and notes in this browser when storage is available. Back up your study before clearing browser data, changing devices or switching versions of the app.</p>
    <h2>Follow a connection</h2>
    <p>Choose + Trail beside a verse. Give the trail a name and add a question. From Home, choose Scripture trails to change the order or share a copy. Backups include all your trails. A shared trail file includes just that trail’s title, questions and references.</p>
    <p>The ${articleLink('https://github.com/akaitsurugi/webster1828','1828 dictionary')} gives historical English meanings. The ${articleLink('https://github.com/STEPBible/STEPBible-Data','STEP Bible')} lookup lists dictionary words in Hebrew, Aramaic and Greek for KJV verses. It cannot identify an original word behind an English Book of Mormon passage. Some words, parts of words and variant readings may be missing. The number beside a word helps you look it up again. Different letters after the same number can separate different senses or names.</p>
    <p>The Bible map pairs suggested locations from ${articleLink('https://www.openbible.info/geo/','OpenBible.info')} with land and water from ${articleLink('https://www.naturalearthdata.com/','Natural Earth')}. A dot is a place to explore. Read the linked verses to see how the place fits the story.</p>
    <h2>Names of Christ · M13–M24</h2>
    <p>Patterns 13 and 15 share their title rules with Word explorer. We count the longest matching title once, skip “Anti-Christ” and “false Messiah”, and check for capital letters in Lamb and Father. Pattern 13 uses your selected Book of Mormon edition or the KJV. The other studies keep their own word lists. Deciding whom Lord or Father refers to requires reading the verse. Explore earlier studies of ${articleLink('https://scripturecentral.org/archive/periodicals/magazine-article/names-christ-book-mormon','Christ’s names')} and ${articleLink('https://scholarsarchive.byu.edu/re/vol23/iss3/10/','Nephi’s Messiah')}.</p>
    <p>For prior title counts, see ${articleLink('https://rsc.byu.edu/vol-24-no-3-2023/names-titles-heavenly-father-jesus-christ-book-mormon','Names and Titles of Heavenly Father and Jesus Christ')}. For the known readings in M24, see Royal Skousen on ${articleLink('https://bookofmormon.online/commentary/1608916601','Ether 3:14')} and ${articleLink('https://bookofmormon.online/commentary/1305816304','Alma 19:6')}.</p>
    <h2>Earlier patterns · M01–M12</h2>
    <p>Each bar shows a chapter’s best score. Select a bar or use the chapter menu. Blue shades alternate by book. The dashed line marks the KJV maximum. Orange marks peaks and the selected result. M10 shows ranked chapter pairs. Passage highlights mark participating words, which may count in multiple groups.</p>
    <p>The first nine studies scan complete 90-, 120- or 150-token windows beginning at verses within modern chapters. Ties within a chapter use the earliest window. Study summaries describe the 120-word 1830 run. The first three studies also report an unrestricted start check.</p>
    <p>Tokens are runs of letters a–z, lowercased. Thirty measures were screened at 120 words, followed by checks at other lengths and three chapter analyses. Results are descriptive. Multiple searches, different chapter lengths and shared biblical language preclude interpreting high ranks as probabilities.</p>
    <details><summary>Word lists and categories</summary>${Object.entries(lex).map(([k,v])=>'<p><b>'+k+'</b> · '+v.join(', ')+'</p>').join('')}<p>M11 assigns first, second, third, links, neg and aux in that order. Other covers remaining common forms. Rest covers everything else.</p></details>
    <h2>Prior research</h2><p>${articleLink('https://scholarsarchive.byu.edu/jbms/vol21/iss1/4/','Stylometry')} · ${articleLink('https://scholarsarchive.byu.edu/jbms/vol12/iss2/5/','Word pairs')} · ${articleLink('https://byustudies.byu.edu/online-book/charting-the-book-of-mormon/chart-135-wordprints-and-the-book-of-mormon','Wordprints')} · ${articleLink('https://development.byustudies.byu.edu/article/chiasmus-in-the-book-of-mormon','Chiasmus')} · ${articleLink('https://scholarsarchive.byu.edu/jbms/vol5/iss2/7/','Language and script')}</p>
    <p>The material comparisons use words chosen after reading the passages. The KJV is a comparison corpus. Neither match frequency nor missing material proves historical contact. Each case links to its archaeological source. The project folder includes full methods, queries and calculations.</p>`;
  $('dialog').showModal();
}
function download(saved=false,tool=false){
  const csv=saved?ui.getSnapshot().saved.map(r=>r.work+' · '+r.ref+'\r\n'+r.body).join('\r\n\r\n'):ui.csv(tool).map(row=>row.map(c=>'"'+String(c).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a'),s=ui.exportSave().notebook;
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:saved?'text/plain;charset=utf-8':'text/csv;charset=utf-8'}));
  const label=tool==='voices'?'voices':s.tab==='search'&&tool?s.tool:s[s.tab]||'concordance';
  a.download=saved?'study-list.txt':s.tab==='pattern'&&isPassage(s.pattern)?s.pattern+'-passages.csv':label+'-'+(s.tab==='search'?corpusKey(s):s.tab==='pattern'&&s.pattern==='M13'&&s.titleSource==='kjv'?'kjv':s.edition)+(s.tab==='pattern'&&ui.getSnapshot().view.windowed?'-'+s.width:'')+'.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function showStart(){
  const heading=$('main h1');
  if(heading){
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
  }
  window.scrollTo(0,0);
}
function showPage(mark){
  const target=[...document.querySelectorAll('.reader-verse')].find(r=>r.dataset.verse===mark);
  if(!target||!target.previousElementSibling)return showStart();
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
}
function showIsrael(){
  $('.israel-study').focus({preventScroll:true});
  $('.israel-study').scrollIntoView({block:'start'});
}
function showMatches(){
  const target=$('.readings');
  if(!target)return;
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
}
// Scroll offsets and expanded notes belong to the view. The warehouse owns
// the study itself, including which verse, edition and filters to restore.
function rememberPosition(){
  return {y:window.scrollY,opener:chapterOpener,study:studyPosition,
    draft:homeDraft(),
    chapter:$('#chapterReader').open?$('.chapter-scroll').scrollTop:null,
    expanded:[...document.querySelectorAll('#app details')].map(d=>d.open),
    focus:[...document.querySelectorAll('#app button,#app input,#app select,#app summary')].indexOf(document.activeElement),
    offsets:['.readings','.side','.lab-passages','.catalog','.voice-bars','.pair-chart','.source-text .scroll','.chart','.voice-trail'].map(q=>[q,$(q)?.scrollTop||0,$(q)?.scrollLeft||0])};
}
function restorePosition(pos){
  if(!pos)return;
  studyPosition=pos.study;
  restoreDraft(pos.draft);
  document.querySelectorAll('#app details').forEach((d,i)=>{d.open=!!pos.expanded[i];});
  for(const [q,top,left] of pos.offsets)if($(q)){$(q).scrollTop=top;$(q).scrollLeft=left;}
  if($('#chapterReader').open){
    chapterOpener=pos.opener;
    $('.chapter-scroll').scrollTop=pos.chapter||0;
    rememberReadingPlace($('.chapter-scroll'));
  }else{
    let target=document.querySelectorAll('#app button,#app input,#app select,#app summary')[pos.focus];
    if(target?.closest('.catalog')&&!target.getClientRects().length)target=$('.browse-list');
    if(!target)target=$('main');
    if(target?.matches('main'))target.tabIndex=-1;
    target?.focus({preventScroll:true});
  }
  window.scrollTo(0,pos.y);
}
function refreshPath(){
  const path=$('.study-path');
  path.hidden=$('#app').dataset.screen==='start';
  path.querySelector('[data-act="back"]').disabled=!trail.canGoBack;
}
function describePlace(s){
  const where=s.home?{start:'Home',questions:'Example studies',read:'Read a chapter',saved:'My notebook',guide:'Guided study',guides:'Guided studies',reader:s.homeData.page?.work.replace('Book of Mormon','BoM').replace('Doctrine and Covenants','D&C')}[s.home]:
    s.tab==='search'?s.book||({bom:'BoM · '+(s.edition==='1830'?'1830':'Modern'),dc:'D&C',pearl:'Pearl of Great Price',kjv:'KJV Bible'})[s.work]:s.tab==='pattern'?'Text Patterns':'Historical Comparisons';
  const detail=s.home?s.homeData.guide?.heading||s.homeData.page?.chapter||s.homeData.read?.chapter||'':s.tab!=='search'?s.view.title:
    s.studyQuestion||s.analysis?.title||[s.query,s.other].filter(Boolean).join(' '+relations[s.relation][0]+' ')||'Word Explorer';
  const button=$('.place');
  button.innerHTML='<span>'+esc(where)+'</span>'+(detail?'<b>'+esc(detail)+'</b>':'')+'<i aria-hidden="true">⌄</i>';
  button.setAttribute('aria-expanded','false');
  button.title='Show full study title and return to top';
  refreshPath();
}
function restoreLine(){
  if(!readingPlace||!$('#chapterReader').open)return;
  const scroll=$('.chapter-scroll'),{verse,lead,fraction}=readingPlace;
  scroll.scrollTop=verse.offsetTop+lead+fraction*verse.offsetHeight;
  rememberReadingPlace(scroll);
}
let beforeEdit,typing=false;
const trail=new ReadingTrail(ui,rememberPosition,restorePosition,refreshPath);
const notebook=new NotebookControls(ui,trail,()=>{studyPosition=chapterOpener=beforeEdit=undefined;});
const comfort=new ComfortPanel(ui,()=>{
  if($('#chapterReader').open)rememberReadingPlace($('.chapter-scroll'));
},restoreLine);
new ResearchControls(ui,trail,$('#research-findings'),()=>notebook.storageMessage,showStart);
new StudyShelf(ui,$('#study-shelf'),(action,value,work)=>{
  notebook.capture();
  if(action==='passage'){
    trail.run('readPage',value);
    showPage(value);
  }else{
    trail.run('homeSearch',{term:value,work});
    showMatches();
  }
},()=>notebook.storageMessage);
const lesson=new ConnectionLesson(ui,relation=>{trail.run('tryConnection',relation);showMatches();});
new WordMenu($('#word-menu'),choice=>ui.wordOptions(choice),choice=>{
  $('#connections').close();
  trail.run('wordStudy',choice);
  showMatches();
});
function checkReference(input,open){
  const found=ui.reference(input.value);
  const message=$('.ref-message');
  if(!message)return false;
  message.innerHTML='';
  if(!found)return false;
  if(found.error){
    message.textContent=found.error;
    if(open)input.focus();
  }else if(open){
    if(input.id==='query'&&beforeEdit)ui.revisit(beforeEdit);
    beforeEdit=null;
    trail.run('reference',found.label);
  }else if(input.id==='query'){
    message.innerHTML='<button type="button" data-act="openRef">Read '+esc(found.label)+' · '+esc(found.work)+' →</button>';
  }else message.textContent='Search opens '+found.label+' in '+found.work+'.';
  return true;
}
document.addEventListener('focusin',e=>{
  if(!typing&&e.target.id==='query')beforeEdit=ui.checkpoint();
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing)return;
  if(e.target.name==='term'){
    e.preventDefault();
    startSearch();
  }else if(e.target.id==='query'){
    e.preventDefault();
    if(!checkReference(e.target,true))showMatches();
  }
});
// An embedded reader may be allowed to run scripts but forbidden to submit forms.
function startSearch(){
  const input=$('#startSearch [name=term]');
  if(checkReference(input,true))return;
  if(!/[a-z]/i.test(input.value)){
    input.setCustomValidity('Enter a word, phrase or reference.');
    input.reportValidity();return;
  }
  trail.run('homeSearch',homeDraft());
  showMatches();
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');
  if(!t)return;
  e.preventDefault();
  const {act,x}=t.dataset;
  const keyboard=e.detail===0||t.matches(':focus-visible');
  if(act==='toggleList'){
    const list=$('#study-list'),chosen=list.querySelector('.on');
    const open=t.getAttribute('aria-expanded')!=='true';
    t.setAttribute('aria-expanded',open);
    if(open){
      list.scrollTop=chosen.offsetTop;
      if(keyboard)chosen.focus({preventScroll:true});
    }
    return;
  }
  if(act==='home'||act==='back'||act==='chapter'&&!x)notebook.capture();
  if(notebook.handle(act,x))return;
  if(act==='startSearch')return startSearch();
  if(act==='comfort')return comfort.open();
  if(act==='connections'){
    const {relation}=ui.exportSave().notebook;
    return lesson.show(['with','or','without'].includes(relation)?relation:'with');
  }
  if(act==='openRef')return checkReference($('#query'),true);
  if(act==='help')return methods();
  if(act==='showControls')return $('#study-controls').focus();
  if(act==='back'||act==='returnReading')return trail.back(act);
  if(act==='top'){
    const expanded=t.getAttribute('aria-expanded')==='true';
    t.setAttribute('aria-expanded',!expanded);
    t.querySelector('i').textContent=expanded?'⌄':'↑ Top';
    if(expanded)showStart();
    return;
  }
  if(act==='editSearch'){
    const field=$('#query')||$('[data-pick="titleId"]');
    field?.focus({preventScroll:true});
    $('.query-card')?.scrollIntoView({block:'start'});
    return;
  }
  if(act==='showMatches')return showMatches();
  const screen=$('#app').dataset.screen;
  const fromHome=!!$('.home-page');
  const leaveStudy=(act==='home'||act==='readPage')&&!fromHome;
  if(act==='chapter'&&!$('#chapterReader').open)chapterOpener=[...$('#app').querySelectorAll('[data-act="chapter"]')].indexOf(t);
  if(leaveStudy)studyPosition={screen,y:window.scrollY,offsets:['.side','.catalog','.lab-passages','.voice-bars','.pair-chart'].map(selector=>[selector,$(selector)?.scrollTop||0])};
  if(act==='close')return $('dialog').close();
  if(act==='toolcsv')return download(false,true);
  if(act==='voicecsv')return download(false,'voices');
  if(act==='csv')return download();
  if(act==='save-list')return download(true);
  trail.run(act,['width','page','focus','verse','question','rank','step','speaker','guideStep'].includes(act)?Number(x):['rate','common','expand','onlyHits','cleanStyle'].includes(act)?x==='true':x);
  if(act==='readPage')return showPage(x);
  if(act==='resume'||(act==='tab'&&fromHome&&studyPosition?.screen===x)){
    if(studyPosition){
      for(const [selector,top] of studyPosition.offsets)if($(selector))$(selector).scrollTop=top;
      window.scrollTo(0,studyPosition.y);
      const target=$('.readings')?.getBoundingClientRect().top<=24?$('.readings'):$('main');
      target.tabIndex=-1;target.focus({preventScroll:true});
    }else showStart();
    return;
  }
  if(act==='home'||act==='chooseGuide'||act==='guideStep'||act==='guideFinish'||act==='tab')return showStart();
  if(act==='question'&&$('.israel-study'))return showIsrael();
  if(act==='guideResults'||act==='israelPhrase'||act==='question'&&screen==='questions')return showMatches();
  if(act==='walkthrough'){
    $('.walk-toggle').focus({preventScroll:true});
    $('.walk').scrollIntoView({block:'nearest'});return;
  }
  if(act==='homeTitles'||act==='startTool'||act==='voiceExample'){
    const panel=$('.title-panel')||$('.lab');
    panel.tabIndex=-1;
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
    return;
  }
  if(act==='chapter')return;
  if(act==='study'&&keyboard)return showStart();
  if(keyboard&&!document.activeElement.closest('dialog')){
    [...document.querySelectorAll('[data-act]')].find(el=>el.dataset.act===act&&el.dataset.x===x)?.focus({preventScroll:true});
  }
  if(act==='mark'&&!$('#chapterReader').open){
    const marks=[...$('#app').querySelectorAll('[data-act="mark"]')];
    (marks.find(b=>b.dataset.x===x&&b.getClientRects().length)||marks[0]||$('.back-home'))?.focus({preventScroll:true});
  }
  if(act!=='mark'&&$('.lab-passages'))$('.lab-passages').scrollTop=0;
  if((act==='rank'||act==='followPair')&&$('.lab-read')&&(matchMedia('(max-width: 700px)').matches||$('.lab-read').getBoundingClientRect().top<0))$('.lab-read').scrollIntoView({block:'start'});
  if(act==='step'&&t.closest('.pair-chart'))$('.pair-chart [aria-pressed=true]')?.focus({preventScroll:true});
  if(act==='step'&&$('.why-match'))$('.why-match').scrollIntoView({block:'nearest'});
  if(act==='clear')$('#query')?.focus();
  if(act==='voiceExample')$('.lab').scrollIntoView({block:'start'});
  if(act==='page')$('.readings').scrollIntoView({block:'start'});
  if(act==='selected' && $('.study-evidence')){
    const evidence=$('.study-evidence');
    if(evidence.getBoundingClientRect().top>window.innerHeight-200||matchMedia('(max-width: 650px)').matches)
      evidence.scrollIntoView({block:'start'});
  }
  if(['shelf','work'].includes(act)&&$('.side'))$('.side').scrollTop=0;
  if(['tab','study','names','explore','question','customize'].includes(act))window.scrollTo(0,0);
});
document.addEventListener('input',e=>{
  if(e.target.name==='term'){
    e.target.setCustomValidity('');checkReference(e.target,false);return;
  }
  if(!e.target.matches('#query,#other'))return;
  if(e.target.id==='query'&&checkReference(e.target,false))return;
  typing=true;
  try{trail.run(e.target.id,e.target.value);}finally{typing=false;}
});
document.addEventListener('change',e=>{const key=e.target.dataset.pick;if(key){
  const fieldIndex=[...document.querySelectorAll('[data-pick="'+key+'"]')].indexOf(e.target);
  trail.run(key,['speaker','distance','question','span','depth','voice','preset','rank','step','focus'].includes(key)?Number(e.target.value):e.target.value);
  if(key==='readPage')return showPage(e.target.value);
  if((key==='question'||key==='titleId')&&$('.israel-study'))return showIsrael();
  if(key==='question')return showMatches();
  if(key==='starter'){
    $('#starter').focus({preventScroll:true});
    $('.tool-start').scrollIntoView({block:'nearest'});
  }
  if(key==='tool'&&e.target.value)($('.title-panel')||$('.lab'))?.scrollIntoView({block:'start'});
  if(!['chapter','tool','rank'].includes(key))document.querySelectorAll('[data-pick="'+key+'"]')[fieldIndex]?.focus({preventScroll:true});
  if(key==='rank'&&$('.lab-read')&&matchMedia('(max-width: 700px)').matches)$('.lab-read').scrollIntoView({block:'start'});
  if($('.lab-passages')&&key!=='chapter')$('.lab-passages').scrollTop=0;
}});
document.addEventListener('pointermove',e=>{
  const tip=$('.tip');if(!tip)return;
  const t=e.target.closest('[data-tip]');tip.hidden=!t;
  if(t){
    tip.textContent=t.dataset.tip;
    const bounds=tip.parentElement.getBoundingClientRect();
    tip.style.left=Math.min(bounds.width-tip.offsetWidth,Math.max(0,e.clientX-bounds.left-45))+'px';
    tip.style.top=e.clientY-bounds.top-42+'px';
  }
});
$('#chapterReader').addEventListener('cancel',e=>{e.preventDefault();trail.run('chapter','');});
const start=ui.getSnapshot();

function update(s){
  render(s);
  notebook.render(s);
}
const unsubscribe=ui.subscribe(update);
update(start);
window.addEventListener('pagehide',e=>{if(!e.persisted)unsubscribe();});
