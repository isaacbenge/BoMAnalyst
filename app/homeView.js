import {esc,passage,buttonState} from '#app/charts.js';
import {readerPage,annotation,verseActions,printButton,refLabel} from '#app/personalView.js';
import {saved} from '#app/reading.js';

function btn(act,x,body,pressed,cls){
  const toggle=buttonState(act,x,body,pressed);
  return '<button type="button" data-act="'+act+'" data-x="'+esc(x)+'" class="'+cls+'"'+toggle+'>'+body+'</button>';
}

const icons={
  home:'<path d="M3 11 12 3l9 8m-16-2v12h5v-7h4v7h5V9"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  pattern:'<path d="M4 20V9m5 11V4m5 16v-7m5 7V7"/>',
  history:'<path d="M3 9h18L12 3 3 9Zm2 10h14M3 22h18M6 9v10m6-10v10m6-10v10"/>',
  read:'<path d="M12 6c-2-2-6-3-10-2v15c4-1 8 0 10 2 2-2 6-3 10-2V4c-4-1-8 0-10 2Zm0 0v15M5 8q2.5 0 4 1m6 0q1.5-1 4-1"/>',
  question:'<path d="M5 17a8 8 0 0 1-3-6.3C2 5 7 2.5 12 2.5s10 3 10 8.5c0 5-4.5 8.5-10 8.5a13 13 0 0 1-3-.4L4 22l1-5Z"/><path d="M9.5 8a2.6 2.6 0 1 1 4 2.3q-1.5 1-1.5 2m0 2.8v.1"/>',
  titles:'<path d="M12 2c0 7-3 10-10 10 7 0 10 3 10 10 0-7 3-10 10-10-7 0-10-3-10-10Zm6 2 1-1M5 19l-1 1M5 5 4 4m15 15 1 1"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  saved:'<path d="M5 3h14v18l-7-5-7 5V3Z"/>'
};
function icon(key){
  return '<svg class="study-icon" width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+icons[key]+'</svg>';
}
const links=[
  ['home','Home','Home'],['search','Word explorer','Explore'],
  ['pattern','Text patterns','Patterns'],['history','Historical comparisons','History']
];
export function navigation(s){
  const active=s.home?'home':s.tab;
  return links.map(([key,name,short])=>'<button data-act="'+(key==='home'?'home':'tab')+'" data-x="'+(key==='home'?'start':key)+'" class="'+(active===key?'on':'')+'"'+(active===key?' aria-current="page"':'')+'>'+
    icon(key)+'<span class="wide-name">'+name+'</span><span class="short-name">'+short+'</span></button>').join('');
}
const workOptions=(s,active)=>s.homeData.workChoices.map(([key,label])=>
  '<option value="'+key+'"'+(key===active?' selected':'')+'>'+esc(label)+'</option>').join('');

function landing(s){
  const {resume,featured}=s.homeData;
  const {place,count,finished}=s.personal;
  const choice=(image,label,note,action,value)=>btn(action,value,
    '<span class="entry-icon">'+icon(image)+'</span><span><b>'+label+'</b><span>'+note+'</span></span>'+icon('arrow'),false,'entry entry-'+image);
  return `<main class="home-page">
    <section class="welcome">
      <div class="welcome-copy">
        <h1>What would you like to study?</h1>
        <div id="startSearch" role="search" aria-label="Find a word or scripture reference">
          <label class="work-choice">Search in <select name="work">${workOptions(s,s.work)}</select></label>
          <div class="start-input">
            <input type="search" name="term" aria-label="Word, phrase or reference" aria-describedby="start-hint" placeholder="Word or verse" required maxlength="150" enterkeyhint="search">
            <button type="button" data-act="startSearch" class="main-action">${icon('search')}Search</button>
          </div>
          <div id="start-hint">Try <b>faith</b>, <b>John 3:16</b> or <b>Alma 5:38–40</b></div>
          <div class="ref-message" role="status"></div>
        </div>
      </div>
    </section>
    <div class="recent-study">
      ${place?btn('readPage',place,'<b>Continue reading</b><span>'+esc(refLabel(place))+'</span>'+icon('arrow'),false,'home-resume'):''}
      ${resume?btn('resume','','<b>Continue studying</b><span>'+esc(resume)+'</span>'+icon('arrow'),false,'home-resume'):''}
      ${btn('home','saved',icon('saved')+'My notebook'+(count?' ('+count+')':''),false,'home-marks')}
      ${!place&&!resume?'<span class="journal-tip">Find your saved verses, highlights and notes here.</span>':''}
    </div>
    <div class="entry-grid">
      ${choice('titles','Names and titles','Study the names of Christ and other titles.','homeTitles','')}
      ${choice('question','Start with a question','Find verses about prayer, peace and more.','home','questions')}
      ${choice('read','Read a chapter','Choose a book and chapter.','home','read')}
    </div>
    <section class="featured-study">
      <div><div class="feature-label">Guided study <span>·</span> ${esc(featured.name)}</div>
        <h2>${esc(featured.title)}</h2>
        <p>${s.guideStep?'Pick up at verse '+(s.guideStep+1)+' of 3.':'Read three verses, one at a time, with a question to think about.'}</p>
      </div>
      <div class="guide-choices">
        ${btn('home','guide',(s.guideStep?'Continue study':finished.includes(featured.id)?'Read again':'Begin study')+icon('arrow'),false,'main-action')}
        ${btn('home','guides','Browse all 40 studies',false,'study-link')}
      </div>
    </section>
    <div class="more-study">
      ${choice('search','Word Explorer','Look up words and see how they fit together.','tab','search')}
      ${choice('pattern','Text Patterns','Explore repeated words, voices and stories.','tab','pattern')}
      ${choice('history','Historical Comparisons','Read scripture alongside discoveries from the past.','tab','history')}
    </div>
    <section class="research-home">
      <button data-research="compare"><b>Compare passages</b><span>Put two chapters side by side. See what they share.</span></button>
      <button data-research="list"><b>My findings${s.personal.findingCount?' ('+s.personal.findingCount+')':''}</b><span>Revisit your results, questions and ideas.</span></button>
    </section>
    <section class="shelf-home">
      <h2>Follow a connection</h2>
      <div><button data-shelf="trails"><b>Scripture trails${s.personal.trailCount?' ('+s.personal.trailCount+')':''}</b><span>Link verses to read or share.</span></button>
        <button data-shelf="dictionary"><b>1828 dictionary</b><span>Look up an old meaning.</span></button>
        <button data-shelf="language"><b>Bible words</b><span>Try Hebrew and Greek.</span></button>
        <button data-shelf="map"><b>Bible map</b><span>Find a town and read its story.</span></button></div>
    </section>
    <section class="tool-start">
      <div class="feature-label">Try an example</div>
      <h2><label for="starter">Start with a study tool</label></h2>
      <select id="starter" data-pick="starter">
        <option value="">Choose a study tool…</option>
        ${s.homeData.tools.map(t=>'<option value="'+t.id+'"'+(s.starter===t.id?' selected':'')+'>'+esc(t.title)+'</option>').join('')}
      </select>
      <div aria-live="polite" class="starter-description">${s.homeData.preview?
        '<p>'+esc(s.homeData.preview.intro)+'</p><p><b>First, try </b>'+esc(s.homeData.preview.example)+'.</p>'+
        btn('startTool',s.starter,'Start study'+icon('arrow'),false,'main-action'):
        '<p>Choose one of '+s.homeData.tools.length+' tools to see what it does. Start when you’re ready for a guided example.</p>'}</div>
    </section>
  </main>`;
}
function readPicker(s){
  const {work,books,book,choices,chapter,ref}=s.homeData.read;
  const picker=(label,rows,value)=>'<label>'+label+'<select data-pick="readingRef">'+rows.map(([name,r])=>
    '<option value="'+esc(r)+'"'+(name===value?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
  return `<h1>Read a chapter</h1>
    <div class="read-form">
      <label>Scripture<select data-pick="readingWork">${workOptions(s,work)}</select></label>
      ${picker(work==='dc'?'Section':'Book',books,book)}
      ${choices.length>1?picker('Chapter',choices,chapter):''}
      ${work==='bom'?'<p>Using the '+(s.homeData.read.edition==='1830'?'1830':'modern')+' edition. You can switch editions while reading.</p>':''}
      ${btn('readPage',ref,'Read '+esc(chapter)+icon('arrow'),false,'main-action')}
      ${btn('chapter',ref,'Quick chapter view',false,'study-link')}
    </div>`;
}
function questions(s){
  return '<h1>Start with a question</h1><p>Choose an example study. Start with the Book of Mormon or follow the Rock of Israel from the Bible to Doctrine and Covenants.</p>'+
    '<div class="question-list">'+s.homeData.questions.map((q,i)=>btn('question',i,esc(q)+icon('arrow'),false,'question-entry')).join('')+'</div>';
}
function library(s){
  const {library}=s.homeData;
  const groups=[...new Set(library.map(g=>g.group))];
  return '<h1>Guided studies</h1><p>Choose a question. Each study gives you three verses to read at your own pace.</p>'+
    '<p class="guide-count">'+s.personal.finished.length+' of '+library.length+' finished</p>'+
    groups.map(group=>'<section class="study-group"><h2>'+esc(group)+'</h2>'+library.filter(g=>g.group===group).map(g=>
      btn('chooseGuide',g.id,'<span>'+esc(g.title)+'</span><small>'+(s.personal.finished.includes(g.id)?'✓ Finished':g.id===s.guideId&&s.guideStep?'Continue':'')+'</small>'+icon('arrow'),false,'guide-pick')).join('')+'</section>').join('');
}
function guide(s){
  const {heading,question,explanation,verses,passage:row,number,total}=s.homeData.guide;
  const {name,source}=s.homeData.guide;
  return `<div class="row"><div class="feature-label">${esc(name)} <span>· Step ${number} of ${total}</span></div>${btn('home','guides','All 40 studies',false,'study-link')}</div>
    <h1>${esc(heading)}</h1><p>${esc(explanation)}</p>
    <article class="guided-verse">
      <small>${esc(source)}</small>
      <div class="row"><strong>${esc(row.ref)}</strong>${verseActions(s,row.ref)}</div>
      <div class="passage">${passage([row])}</div>${annotation(s,row.ref)}
      <div class="row">${btn('chapter',row.ref,'Read chapter',false,'verse-action')}
        ${btn('guideResults','','See '+(verses===1?'1 matching verse':verses+' matching verses')+icon('arrow'),false,'verse-action')}
      </div>
    </article>
    <p class="reflect">${esc(question)}</p>
    <div class="row guide-nav">
      ${number>1?btn('guideStep',number-2,icon('back')+'Previous',false,'verse-action'):'<span></span>'}
      ${number<total?btn('guideStep',number,'Next verse'+icon('arrow'),false,'main-action'):btn('guideFinish','','Finish study',false,'main-action')}
    </div>${printButton()}`;
}
export function homeView(s){
  if(s.home==='reader')return readerPage(s);
  if(s.home==='start')return landing(s);
  const body=s.home==='read'?readPicker(s):s.home==='questions'?questions(s):
    s.home==='guide'?guide(s):s.home==='guides'?library(s):saved(s);
  return '<main class="home-page home-detail">'+btn('home','start',icon('back')+'Back to Home',false,'back-home')+
    '<section class="home-sheet">'+body+'</section></main>';
}
