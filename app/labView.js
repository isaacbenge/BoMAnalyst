import {walkthrough} from '#app/walkthrough.js';
import {voiceControls,labels,voiceExtras} from '#app/voiceView.js';
import {btn,esc,fmt,passage} from '#app/charts.js';
import {themes,isSignal} from '#app/core/Lab.js';
import {corpora} from '#app/core/Library.js';

function menu(key,label,items,selected,blank){
  return '<select data-pick="'+key+'" aria-label="'+label+'">'+(blank?'<option value="">'+blank+'</option>':'')+items.map(([id,text])=>
    '<option value="'+esc(id)+'" '+(selected===id?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select>';
}
export function toolMenu(s){
  return '<label class="tool-picker"><span>Study tools</span>'+menu('tool','Study tools',s.tools.map(t=>[t.id,t.title]),s.tool,'Choose a study tool…')+'</label>';
}
function controls(s,v){
  const live=s.tab==='search',signal=isSignal(v.id);
  return '<div class="lab-controls">'+
    '<div class="segments">'+v.modes.map(([id,name])=>btn('mode',id,name,id===v.mode)).join('')+'</div>'+
    voiceControls(s,v,menu)+
    (v.picker?menu(live?'book':'patternBook','Show words by book or section',v.picker,v.book):'')+
    (v.id==='M26'?menu('actor','Subject',v.actors.map(x=>[x,x[0].toUpperCase()+x.slice(1)]),s.actor,'All subjects')+
      menu('action','Action',v.actions.map(x=>[x,x]),s.action,'All actions'):'')+
    (v.chapters?.length>1?menu('rank','Choose a chapter or section',v.chapters,s.rank):'')+
    (v.mode==='opening'||v.mode==='closing'?menu('depth','Verses to compare',[1,3,5].map(n=>[n,(v.mode==='opening'?'First ':'Last ')+(n===1?'verse':n+' verses')]),s.depth):'')+
    (v.id==='M30'?menu('span','Window length',[64,128,256].map(x=>[x,x+' words']),s.span):'')+
    (signal?menu('preset','Suggested themes',themes.map(([pair,a],i)=>[i,v.id==='M29'?pair:a]),live?-1:s.theme,live?'Try a theme…':''):'')+
    (live&&!signal?'<div class="segments">'+btn('onlyHits',false,s.book?(v.key==='dc'?'Selected section':'Selected book'):'Whole work',!s.onlyHits)+btn('onlyHits',true,'Search results',s.onlyHits)+'</div>':'')+
    '</div>';
}
const nav=(key,i,n,by=1)=>'<div class="row pages">'+
  (i>0?btn(key,i-by,'← Previous'):'<span></span>')+
  '<small>'+fmt(Math.floor(i/by)+1)+' / '+fmt(Math.ceil(n/by))+'</small>'+
  (i+by<n?btn(key,i+by,'Next →'):'<span></span>')+'</div>';
function projection(trail){
  const extent=axis=>trail.map(t=>t.xy[axis]);
  const scale=(a,n)=>x=>10+n*(x-Math.min(...a))/(Math.max(...a)-Math.min(...a)||1);
  const X=scale(extent(0),274),Y=scale(extent(1),105);
  const points=trail.map(({xy:[x,y]})=>X(x).toFixed(1)+','+Y(y).toFixed(1));
  return '<div class="strip-label">Path through the chapter</div><svg class="trajectory" role="img" aria-label="Semantic path. Selected verse in terracotta" viewBox="0 0 294 125">'+
    '<polyline fill="none" stroke="#638090" stroke-width="1.5" points="'+points.join(' ')+'"/>'+
    trail.map((p,i)=>'<circle cx="'+points[i].split(',')[0]+'" cy="'+points[i].split(',')[1]+'" r="'+(p.active?5:2.5)+'" fill="'+(p.active?'#a85138':'#39312b')+'"><title>'+esc(p.ref)+'</title></circle>').join('')+
    '</svg><small>'+esc(trail[0].ref)+' → '+esc(trail.at(-1).ref)+' · 2D projection</small>';
}

function marks(s,v,c){
  const {matches,cells}=c.signal;
  const pair=c.series.length===2;
  return '<div class="signal-scroll" tabindex="0" aria-label="Verse markers, scroll sideways to see more" style="--blocks:'+cells.length+'">'+c.series.map((line,i)=>{
    const label=pair?'Group '+(i?'B':'A'):'Search';
    const hits=c.counts[i];
    const count=pair?hits+' verse'+(hits===1?'':'s'):'First half · '+c.counts[0]+'   Second half · '+c.counts[1];
    const boxes=line.map((lit,j)=>{
      const {ref,step}=cells[j];
      const mid=j===line.length/2?'middle':'';
      if(!lit)return '<i class="'+mid+'" title="'+esc(ref)+'"></i>';
      const active=s.step===step,word=matches[step].terms[i].join(', ');
      const hint=esc(ref+' · '+label+' · '+word);
      return '<button type="button" data-act="step" data-x="'+step+'" aria-pressed="'+active+'" title="'+hint+'" aria-label="'+hint+'" class="lit '+mid+(active?' active':'')+'"></button>';
    }).join('');
    return '<div class="strip-label legend-'+i+'"><span><b>'+label+'</b> '+esc(i?v.other:v.query)+'</span><strong>'+count+'</strong></div>'+
      '<div class="signal match-strip wave'+i+'">'+boxes+'</div>';
  }).join('')+'</div><small class="strip-help">One block per verse. Scroll sideways and pick a colored block to read it.</small>';
}
function chapterChart(s,c){
  const {pairs}=c.chapter;
  const bars=pairs.map(({name,from,to,score},i)=>{
    const hint=esc(from+' → '+to+' · '+fmt(score));
    return '<button type="button" data-act="step" data-x="'+i+'" aria-pressed="'+(s.step===i)+'" title="'+hint+'" aria-label="'+hint+'">'+
      '<span class="change-track"><i style="height:'+(c.score?100*score/c.score:0)+'%"></i></span><small>'+esc(name)+'</small></button>';
  }).join('');
  return '<div class="pair-chart" role="group" aria-label="Verse pairs in reading order">'+bars+'</div>'+
    '<small class="strip-help">Each bar compares two verses. The tallest shows the biggest change here. A score of zero leaves the space empty.</small>'+
    (c.chapter.larger?btn('step',c.chapter.peakStep,'Go to the biggest change →',false,'inline'):'')+
    '<div class="match-nav">'+(s.step?btn('step',s.step-1,'← Previous'):'<span></span>')+
    menu('step','Choose a verse pair',pairs.map(({name,score},i)=>[i,name+' · '+fmt(score)]),s.step)+
    (s.step+1<pairs.length?btn('step',s.step+1,'Next →'):'<span></span>')+'</div>';
}
function changes(trail){
  const pairs=trail.filter(t=>t.value!=null);
  if(!pairs.length)return '<p>This chapter has just one verse. There is no pair to compare.</p>';
  const scale=Math.max(...pairs.map(t=>t.value),1);
  const active=pairs.some(t=>t.active);
  return '<div class="strip-label">Change between neighbors</div><div class="signal drift">'+pairs.map(t=>
    '<i title="'+esc(t.from+' → '+t.ref+' · '+fmt(t.value/1000))+'" class="'+(t.active?'lit':'')+'" style="height:'+100*t.value/scale+'%"></i>').join('')+'</div>'+
    '<small>The first bar compares '+esc(pairs[0].from)+' and '+esc(pairs[0].ref)+'. A taller bar means a bigger change here. '+(active?'The orange dot marks your verse. Its change is measured from the verse before it.':'The orange dot marks the first verse. It has no verse before it, so it gets no bar.')+'</small>';
}
function trace(s,v,c){
  if(c.parts)return '<div class="roles">'+c.parts.map((t,i)=>'<span><small>'+['Who','Action','Who or what'][i]+'</small>'+esc(t)+'</span>').join('<b>→</b>')+'</div>';
  if(c.series)return marks(s,v,c);
  if(c.trail)return '<details class="path-guide"><summary>See the ideas move through the chapter</summary>'+
    '<p>Each dot is a verse. The line follows the order you read them in. Dots that sit close together may share ideas. This small map leaves out some details.</p>'+
    projection(c.trail)+changes(c.trail)+'</details>';
  return '';
}
function evidenceNav(s,c){
  if(c.chapter||c.steps<2)return '';
  if(c.choices){
    if(c.steps>300)return nav('step',s.step,c.steps);
    return '<div class="match-nav">'+(s.step?btn('step',s.step-1,'← Previous'):'<span></span>')+
      menu('step','Choose an example',c.choices,s.step)+(s.step+1<c.steps?btn('step',s.step+1,'Next →'):'<span></span>')+'</div>';
  }
  if(c.ends)return '<div class="match-nav">'+(s.step?btn('step',s.step-1,'← Previous'):'<span></span>')+
    menu('step','Read a matching pair',c.ends.map((p,i)=>[i,p.label+' · '+p.words+' words']),s.step)+
    (s.step+1<c.steps?btn('step',s.step+1,'Next →'):'<span></span>')+'</div>';
  if(!c.signal)return nav('step',s.step,c.steps);
  const choices=c.signal.matches.map((m,i)=>[i,(i+1)+' of '+c.steps+' · '+m.ref]);
  return '<div class="match-nav">'+(s.step>0?btn('step',s.step-1,'← Previous'):'<span></span>')+
    menu('step','Read a matching verse',choices,s.step)+
    (s.step<c.steps-1?btn('step',s.step+1,'Next →'):'<span></span>')+'</div>';
}
function spaceComparison(c){
  const trials=c.reuse.shuffles;
  const sizes=trials?'<div class="trial-title">Five tries, from smallest to biggest</div>'+
    '<ol class="trials" aria-label="Space used in bytes">'+trials.map((n,i)=>'<li'+(i===2?' class="middle-size"':'')+'>'+n+'</li>').join('')+'</ol>'+
    '<p>We use the middle size, '+c.before+' bytes. That way one very big or small try won’t decide the result.</p>':'';
  const row=(size,label)=>'<div class="size-row"><span>'+label+'</span><span class="size-track"><i style="width:'+100*size/Math.max(c.before,c.after)+'%"></i></span><b>'+size+' bytes</b></div>';
  return '<div class="space-demo">'+sizes+row(c.before,trials?'Mixed up':'Verse alone')+row(c.after,trials?'Real order':'With help')+'</div>';
}
function reading(s,v){
  const c=v.current,x=v.explanation;
  if(!c)return '';
  const head=v.type==='voice'?v.unit+' · '+fmt(c.score)+(v.percent?'%':''):c.whole?c.label:c.end?c.label+' – '+c.end:c.parts?'Who does what':c.label;
  const facts=x.facts.map(f=>'<div class="score-fact"><div><b>'+esc(f.label)+'</b><strong>'+esc(f.value)+'</strong></div><p>'+esc(f.meaning)+'</p></div>').join('');
  return '<section class="lab-read" aria-label="Why this result">'+
    '<div class="caps red">'+esc(head)+'</div><h2>'+esc(x.heading)+'</h2>'+
    (c.parts?trace(s,v,c):'')+
    '<p class="result-why">'+esc(x.why)+'</p>'+
    voiceExtras(s,v)+
    (c.chapter?chapterChart(s,c):'')+
    (v.mode==='turn'?btn('followPair','','See this pair in the whole chapter →',false,'inline follow-pair'):'')+
    (c.series?trace(s,v,c):'')+(c.reuse?spaceComparison(c):'')+
    (facts?'<div class="score-facts">'+facts+'</div>':'')+
    '<div class="read-prompt"><b>As you read</b> '+esc(x.question)+'</div>'+
    evidenceNav(s,c)+
    (x.verseWhy?'<div class="why-match" role="status">'+esc(x.verseWhy)+'</div>':'')+
    '<div class="lab-passages">'+c.passages.map(r=>'<div class="fragment">'+
      '<div class="row"><b>'+esc(r.ref)+'</b><small>'+esc(r.caption||'')+'</small>'+
      btn('chapter',r.mark,'Read',false,'inline')+btn('mark',r.mark,s.marked.includes(r.mark)?'✓ Saved':'+ Save',s.marked.includes(r.mark),'pin')+'</div>'+
      '<div class="passage">'+passage([r])+'</div>'+labels(r.voices)+'</div>').join('')+'</div>'+
    (c.trail?trace(s,v,c):'')+'</section>';
}
function rankBar(v,score){
  const width=Math.abs(score)*(v.hasNegative?50:100)/v.max;
  const start=v.hasNegative?(score<0?50-width:50):0;
  return (v.hasNegative?'<i class="rank-zero"></i>':'')+'<span class="tiny-bar" style="left:'+start+'%;width:'+width+'%"></span>';
}
function ranking(s,v){
  return '<section class="rank-list"><div class="row"><small>'+esc(v.guide.metric)+'</small><small>'+(v.ascending||v.mode==='low'?'Lowest first':'Highest first')+'</small></div>'+
    (v.hasNegative?'<small class="signed-key">Left of center is below zero. Right is above.</small>':'')+
    v.shown.map(r=>btn('rank',r.rank,rankBar(v,r.score)+'<b>'+esc(r.label)+'</b><strong>'+fmt(r.score)+(v.percent||v.id==='M31'?'%':'')+'</strong><small>'+esc(r.note)+'</small>',s.rank===r.rank,'rank')).join('')+
    (v.total>8?nav('rank',v.page,v.total,8):'')+'</section>';
}
export function analysis(s,v,editionToggle=''){
  const live=s.tab==='search',c=v.current;
  const scope=v.book||(live&&s.book?s.book:corpora[v.key]);
  return '<section class="panel lab">'+
    '<div class="row lab-top">'+(live?'<div><div class="caps red">Study tool '+v.id.slice(1)+'</div><h2>'+esc(v.title)+'</h2></div>':editionToggle)+
      '<div class="lab-actions">'+btn('toolcsv','','↓ Analysis CSV',false,'plain')+
      (live?btn('tool','','Close',false,'plain'):btn('customize','','Use in Word explorer →',false,'inline'))+'</div></div>'+
    (live&&s.walkthrough!==v.id?'<p class="lab-summary">'+esc(s.lesson?.intro||v.summary)+'</p>':'')+
    walkthrough(s,v)+
    (v.example&&s.walkthrough!==v.id?btn('voiceExample','','Try in Word explorer · '+esc(v.example)+' →',false,'inline voice-example'):'')+
    '<div id="study-controls" tabindex="-1">'+controls(s,v)+'</div>'+
    '<div class="guide-line"><span aria-hidden="true">i</span><div>'+esc(v.guide.how)+
      (v.guide.scope?'<small>'+esc(v.guide.scope)+'</small>':'')+'</div></div>'+
    '<p class="scope">'+esc(scope)+
    (v.id==='M39'||v.id==='M25'||v.id==='M28'&&v.mode==='near'||v.id==='M31'&&v.mode!=='prior'?' compared with '+esc(v.comparison):'')+
    ' · '+fmt(v.total)+' result'+(v.total===1?'':'s')+(v.total>1?' · Pick a row to see why it matched.':'')+'</p>'+
    (c?(v.total===1&&c.whole?'<div class="one-chapter">'+reading(s,v)+'</div>':'<div class="lab-body">'+ranking(s,v)+reading(s,v)+'</div>'):
      '<div class="lab-empty">'+esc(v.notice)+'</div>')+
    (c?'<div class="lab-caution"><b>Keep in mind</b> '+esc(v.explanation.caution)+'</div>':'')+
    '<details class="lab-how"><summary>How does the tool figure this out?</summary><p>'+esc(v.method)+'</p>'+
    (v.style?'<p class="note">“Skip familiar wording” leaves out speech inside another speech, “and it came to pass”, and, outside the Bible, runs of eight or more words also found in a Bible verse. Common sayings can match too.</p>':'')+
    (v.id==='M25'?'<p class="note">When you start in the Bible, we look for phrases that appear once in the modern Book of Mormon.</p>':'')+
    (v.type!=='voice'&&live&&!isSignal(v.id)&&!['opening','closing','whole','turn'].includes(v.mode)?'<p class="note">With Search results on, the starting verse (or the center of a mirror) must match your search. You can still read the verses around it.</p>':'')+
    '</details></section>';
}
