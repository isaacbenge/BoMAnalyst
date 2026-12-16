import {analysis} from '#app/labView.js';
import {corpusKey} from '#app/core/Library.js';
import AnalystInterface from '#app/core/AnalystInterface.js';
import {reader,search,devotional,editions,seg} from '#app/reading.js';
import {btn,esc,fmt,pick,bars,passage,evidence,historyChart} from '#app/charts.js';
const $=q=>document.querySelector(q);
const ui=new AnalystInterface(JSON.parse($('#data').textContent));
$('#data').remove();
const tabs={search:'Word explorer',pattern:'Text patterns',history:'Historical comparisons'};
const articleLink=(url,title)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} ↗</a>`;

function catalog(s) {
  const active=s[s.tab];
  return `<aside><div class="row"><div class="caps">${s.tab==='pattern'?'Pattern index':'Case index'}</div><small>${s.list.length} studies</small></div>
    <div class="catalog">${s.list.map(({id,title,ref,place})=>
    btn('study',id,`<span class="num">${id.slice(1)}</span><span>${esc(title)}<small>${ref}${place?' · '+place:''}</small></span>`,id===active)).join('')}</div></aside>`;
}
function intro(s){
  const v=s.view,history=s.tab==='history';
  const i=s.list.findIndex(r=>v.id===r.id);
  return `<div class="row"><div class="caps red">${history?'Case':'Pattern'} ${v.id.slice(1)} <span> / </span> ${history?v.place:v.unit}</div>
    <div class="arrows">${btn('study',s.list.at(i-1).id,'←')}${btn('study',s.list[(i+1)%s.list.length].id,'→')}</div></div>
    <h1>${v.title}</h1>
    <p class="lead">${!history && v.windowed && (s.edition!=='1830'||s.width!==120)?'<b>1830 study · 120 words. </b>':''}${v.type==='christ'&&v.metric!=='variants'&&s.edition==='modern'?'<b>1830 finding · </b>':''}${history?`<b>${v.chapter}:${v.verses}.</b> `:''}${v.summary}</p>`;
}
function pattern(s){
  const v=s.view;
  if(v.type==='lab')return intro(s)+analysis(s,v,editions(s));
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
  const v=s.view;
  return `${intro(s)}
   <details class="source-text"><summary>Read ${v.chapter}:${v.verses} · ${s.edition==='1830'?'1830':'Modern'}</summary><div class="passage scroll">${passage(v.context)}</div></details>
   <div class="observation"><div class="caps">Material evidence</div><p>${v.observation}</p>${articleLink(v.url,v.source)}</div>
   <div class="notes"><div><div class="caps">Where it differs</div><p>${v.limit}</p></div><div><div class="caps">A test to pursue</div><p>${v.test}</p></div></div>
   <div class="row hist"><small>Exploratory comparison · hand-picked terms</small>${editions(s)}</div>${historyChart(s)}`;
}
function render(s){
  $('nav').innerHTML=Object.entries(tabs).map(([x,label])=>btn('tab',x,label,x===s.tab)).join('');
  const dialog=$('#chapterReader');
  if(s.reader){
    const oldPosition=dialog.dataset.position===s.chapter?$('.chapter-scroll')?.scrollTop:null;
    dialog.dataset.position=s.chapter;
    dialog.innerHTML=reader(s);
    if(!dialog.open)dialog.showModal();
    $('.chapter-scroll').scrollTop=oldPosition??Math.max(0,$('.reading-now').offsetTop-50);
  }else if(dialog.open){dialog.close();dialog.dataset.position='';}
  const top=$('.catalog')?.scrollTop||0;
  const field=document.activeElement;
  const focus=field?.matches('#query,#other')?'#'+field.id:null;
  const range=focus?[field.selectionStart,field.selectionEnd]:null;
  const savedScroll=$('.lab-passages')?.scrollTop||0;
  const pairScroll=$('.pair-chart')?.scrollTop||0;
  const side=$('.side')?.scrollTop||0;
  $('#app').innerHTML=s.tab==='search'?search(s):`<div class="layout">${catalog(s)}<main>${s.tab==='pattern'?pattern(s):history(s)}</main></div>`;
  if(focus&&$(focus)){$(focus).focus({preventScroll:true});$(focus).setSelectionRange(...range);}
  if($('.side'))$('.side').scrollTop=side;
  if($('.lab-passages'))$('.lab-passages').scrollTop=savedScroll;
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
    if(matchMedia('(max-width: 850px)').matches)$('.catalog').scrollLeft=item.offsetLeft;
  }
}
function methods(){
  const lex=ui.getSnapshot().lex;
  $('#methods').innerHTML=`<div class="caps red">Research guide</div><h1>Methods &amp; sources</h1>
    <p>The 31 text patterns and 12 historical comparisons are starting points for study. First publication has not been established. An English pattern cannot establish authorship, a source language or a historical identification.</p>
    <h2>Texts</h2><p>BYU Office of Digital Humanities, ${articleLink('https://github.com/BYU-ODH/OpenScripture','OpenScripture')} (${articleLink('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}). We joined the 1830 cells, removed the bracketed correction at 3 Nephi 20:19, and kept modern locators. The modern text, KJV, Pearl of Great Price and Doctrine and Covenants come from ${articleLink('https://github.com/bcbooks/scriptures-json','bcbooks, Scriptures JSON')}. Headings and notes are excluded.</p>
    <p>Doctrine and Covenants includes sections 1–138. The source omits the Official Declarations. The Pearl of Great Price contains its five books. Word explorer counts verses separately in each work. Select a work to read the results.</p>
    <h2>Study tools · M25–M31</h2><p>Choose a study tool below your search. Pick a result to see why it came up and what you might look for as you read. “Where a theme changes” uses the first box. “Themes in step” follows each box separately. Pick a colored block to read a verse. For the other tools you can choose the whole work or just your search results.</p>
    <p>To find verses that sound alike, we used a computer model called ${articleLink('https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2','all-MiniLM-L6-v2')}. The KJV is compared with the modern Book of Mormon. Other works are compared with the KJV. A high score is a reason to read closely. Two writers can use the same words for different reasons.</p>
    <h2>Study words together</h2>
    <p>Word forms includes common English plurals and selected spelling variants such as Savior and Saviour, or dissention and dissension. Each position in a phrase can vary. This is a rule-based aid, so some words may be missed or have more than one sense. Select Exact for a literal token search. Commas separate alternatives in either field. With requires both groups, Or allows either, and Without excludes the second.</p>
    <p>For one field, counts record occurrences. For two fields they record qualifying verses. Related words count once per verse and exclude the query terms and, by default, the common list. The list follows your book filter. Select a word to pair it with the first search. Saved verses last until the page is closed or reloaded.</p>
    <h2>Names of Christ · M13–M24</h2>
    <p>These twelve studies use exact words and phrases, including both Savior spellings in groups. They identify words on the page. Deciding whom Lord or Father refers to requires reading the verse. Explore earlier studies of ${articleLink('https://scripturecentral.org/archive/periodicals/magazine-article/names-christ-book-mormon','Christ’s names')} and ${articleLink('https://scholarsarchive.byu.edu/re/vol23/iss3/10/','Nephi’s Messiah')}.</p>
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
  a.download=saved?'study-list.txt':(s.tab==='search'&&tool?s.tool:s[s.tab]||'concordance')+'-'+(s.tab==='search'?corpusKey(s):s.edition)+(s.tab==='pattern'&&ui.getSnapshot().view.windowed?'-'+s.width:'')+'.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');
  if(!t)return;
  e.preventDefault();
  const {act,x}=t.dataset;
  if(act==='help')return methods();
  if(act==='close')return $('dialog').close();
  if(act==='toolcsv')return download(false,true);
  if(act==='csv')return download();
  if(act==='save-list')return download(true);
  ui.command(act,['width','page','focus','verse','question','rank','step'].includes(act)?Number(x):['rate','common','expand','onlyHits'].includes(act)?x==='true':x);
  if(act!=='mark'&&$('.lab-passages'))$('.lab-passages').scrollTop=0;
  if((act==='rank'||act==='followPair')&&$('.lab-read')&&(matchMedia('(max-width: 700px)').matches||$('.lab-read').getBoundingClientRect().top<0))$('.lab-read').scrollIntoView({block:'start'});
  if(act==='step'&&t.closest('.pair-chart'))$('.pair-chart [aria-pressed=true]')?.focus({preventScroll:true});
  if(act==='step'&&$('.why-match'))$('.why-match').scrollIntoView({block:'nearest'});
  if(act==='clear')$('#query').focus();
  if(act==='page')$('.readings').scrollIntoView({block:'start'});
  if(act==='selected' && $('.study-evidence')){
    const evidence=$('.study-evidence');
    if(evidence.getBoundingClientRect().top>window.innerHeight-200||matchMedia('(max-width: 650px)').matches)
      evidence.scrollIntoView({block:'start'});
  }
  if(['shelf','work'].includes(act)&&$('.side'))$('.side').scrollTop=0;
  if(['tab','study','names','explore','question','customize'].includes(act))window.scrollTo(0,0);
});
document.addEventListener('input',e=>{if(e.target.matches('#query,#other'))ui.command(e.target.id,e.target.value);});
document.addEventListener('change',e=>{const key=e.target.dataset.pick;if(key){
  ui.command(key,['question','span','depth','preset','rank','step'].includes(key)?Number(e.target.value):e.target.value);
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
$('#chapterReader').addEventListener('cancel',e=>{e.preventDefault();ui.command('chapter','');});
const start=ui.getSnapshot();

const unsubscribe=ui.subscribe(render);
render(start);
window.addEventListener('pagehide',e=>{if(!e.persisted)unsubscribe();});
