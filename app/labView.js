import {btn,esc,fmt,passage} from '#app/charts.js';
import {themes,isSignal} from '#app/core/Lab.js';
import {corpora} from '#app/core/Library.js';

function menu(key,label,items,selected,blank){
  return '<select data-pick="'+key+'" aria-label="'+label+'">'+(blank?'<option value="">'+blank+'</option>':'')+items.map(([id,text])=>
    '<option value="'+esc(id)+'" '+(selected===id?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select>';
}
export function toolMenu(s){
  return '<label class="tool-picker"><span>Study tools</span>'+menu('tool','Study tools',s.tools.map(t=>[t.id,t.title]),s.tool,'Choose an analysis…')+'</label>';
}
function controls(s,v){
  const live=s.tab==='search',signal=isSignal(v.id);
  return '<div class="lab-controls">'+
    '<div class="segments">'+v.modes.map(([id,name])=>btn('mode',id,name,id===v.mode)).join('')+'</div>'+
    (v.id==='M26'?menu('actor','Subject',v.actors.map(x=>[x,x[0].toUpperCase()+x.slice(1)]),s.actor,'All subjects')+
      menu('action','Action',v.actions.map(x=>[x,x]),s.action,'All actions'):'')+
    (v.id==='M30'?menu('span','Window length',[64,128,256].map(x=>[x,x+' words']),s.span):'')+
    (signal?menu('preset','Suggested themes',themes.map(([pair,a],i)=>[i,v.id==='M29'?pair:a]),live?-1:s.theme,live?'Try a theme…':''):'')+
    (live&&!signal?'<div class="segments">'+btn('onlyHits',false,s.book?'Selected book':'Whole work',!s.onlyHits)+btn('onlyHits',true,'Search results',s.onlyHits)+'</div>':'')+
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
function trace(v,c){
  if(c.parts)return '<div class="roles">'+c.parts.map(t=>'<span>'+esc(t)+'</span>').join('<b>→</b>')+'</div>';
  if(c.series)return c.series.map((line,i)=>'<div class="strip-label">'+esc(i?v.other:v.query)+'</div><div class="signal wave'+i+'">'+line.map((x,j)=>
    '<i class="'+(x?'lit ':'')+(j===line.length/2?'middle':'')+'" title="Verse '+(j+1)+' · '+(x?'match':'absent')+'"></i>').join('')+'</div>').join('')+
    '<small>Each block is a verse. Filled blocks contain the search term.</small>';
  if(c.trail)return projection(c.trail)+'<div class="strip-label">Movement between verses</div><div class="signal drift">'+c.trail.map(t=>
    '<i title="'+esc(t.ref)+' · '+(t.value==null?'chapter start':t.value/1000)+'" class="'+(t.active?'lit':'')+'" style="height:'+Math.max(4,Math.min(100,(t.value||0)/10))+'%"></i>').join('')+'</div><small>Higher bars indicate a larger change in meaning. Terracotta marks your verse.</small>';
  return '';
}
function reading(s,v){
  const c=v.current;
  if(!c)return '';
  const head=c.end?c.label+' – '+c.end:c.parts?'Relationship':c.label;
  return '<section class="lab-read">'+
    '<div class="caps red">'+esc(head)+'</div><h2>'+fmt(c.score)+' '+v.metricUnit+'</h2>'+
    (c.parts?'':'<p class="note">'+esc(c.note)+'</p>')+
    (c.detail?'<p class="note">'+esc(c.detail)+'</p>':'')+trace(v,c)+
    (c.steps>1?nav('step',s.step,c.steps):'')+
    '<div class="lab-passages">'+c.passages.map(r=>'<div class="fragment">'+
      '<div class="row"><b>'+esc(r.ref)+'</b><small>'+esc(r.caption||'')+'</small>'+
      btn('chapter',r.mark,'Read',false,'inline')+btn('mark',r.mark,s.marked.includes(r.mark)?'✓ Saved':'+ Save',s.marked.includes(r.mark),'pin')+'</div>'+
      '<div class="passage">'+passage([r])+'</div></div>').join('')+'</div></section>';
}
export function analysis(s,v,editionToggle=''){
  const live=s.tab==='search',c=v.current;
  const scope=live&&s.book?s.book:corpora[v.key];
  return '<section class="panel lab">'+
    '<div class="row lab-top">'+(live?'<div><div class="caps red">'+esc(v.unit)+'</div><h2>'+esc(v.title)+'</h2></div>':editionToggle)+
      '<div class="lab-actions">'+btn('toolcsv','','↓ Analysis CSV',false,'plain')+
      (live?btn('tool','','Close',false,'plain'):btn('customize','','Use in Word explorer →',false,'inline'))+'</div></div>'+
    (live?'<p class="note">'+esc(v.summary)+'</p>':'')+controls(s,v)+
    '<p class="scope">'+esc(scope)+
    (v.id==='M25'||v.id==='M28'&&v.mode==='near'||v.id==='M31'&&v.mode!=='prior'?' × '+esc(v.comparison):'')+
    (isSignal(v.id)?' · '+(v.query?'“'+esc(v.query)+'”':'First search')+(v.id==='M29'?' × '+(v.other?'“'+esc(v.other)+'”':'second search')+' · each counted separately':' · first search only'):'')+
    ' · '+fmt(v.total)+' results</p>'+
    (c?'<div class="lab-body"><section class="rank-list"><div class="row"><small>Ranked by '+esc(v.metricUnit)+'</small><small>'+(v.mode==='low'?'Lowest first':'Highest first')+'</small></div>'+
      v.shown.map(r=>btn('rank',r.rank,'<span class="tiny-bar" style="width:'+Math.abs(r.score)*100/v.max+'%"></span><b>'+esc(r.label)+'</b><strong>'+fmt(r.score)+'</strong><small>'+esc(r.note)+'</small>',s.rank===r.rank,'rank')).join('')+
      (v.total>8?nav('rank',v.page,v.total,8):'')+'</section>'+reading(s,v)+'</div>':
      '<div class="lab-empty">'+esc(v.notice)+'</div>')+
    '<details><summary>How this works</summary><p>'+esc(v.method)+'</p>'+
    (v.id==='M25'?'<p class="note">A KJV search reverses the comparison and uses phrase counts from the modern Book of Mormon.</p>':'')+
    (live&&!isSignal(v.id)?'<p class="note">Search results restrict the selected verse or start of the passage to your matches. Surrounding verses stay in context.</p>':'')+
    '</details></section>';
}
