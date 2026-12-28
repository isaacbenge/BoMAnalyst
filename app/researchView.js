import {esc,fmt,btn,passage} from '#app/charts.js';
import {passageDefs,comparisonExamples,limits,positions} from '#app/core/PassageStudy.js';

const button=(act,label,x='',style='')=>`<button type="button" class="research-button ${style}" data-research="${act}" data-value="${esc(x)}">${esc(label)}</button>`;
export const compareButton=(mark='')=>button('compare',mark?'Compare this chapter':'Compare passages',mark);
export const findingsButton=s=>button('list','My findings'+(s.personal.findingCount?' ('+s.personal.findingCount+')':''));
export const researchBar=(s,mark='')=>`<div class="research-tools">${button('record','Record a finding','','research-primary')}${findingsButton(s)}${!mark&&s.view?.type==='passageStudy'?'':compareButton(mark)}</div>`;
const select=(label,name,value,choices)=>`<label>${label}<select name="${name}">${choices.map(([key,text])=>`<option value="${esc(key)}" ${value===key?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
const side=(spec,key)=>`<div class="research-side"><label>Passage ${key.toUpperCase()}<input name="${key}" value="${esc(spec[key])}" placeholder="Chapter or verse range" required maxlength="150" autocomplete="off"></label>
  ${select('If Book of Mormon','edition'+key.toUpperCase(),spec['edition'+key.toUpperCase()],[['1830','1830'],['modern','Modern']])}</div>`;
function settings(s){
  const c=s.compare;
  return `<section class="panel compare-inputs" aria-label="Compare passages">
    <div class="research-tools presets">${select('Try an example','comparisonExample','',[['','Choose two passages…'],...comparisonExamples.map(([label,a,b],i)=>[i,label+' · '+a+' and '+b])])}${button('example','Try example')}</div>
    <p>Enter a chapter or a range of verses from any of the four works. Try <b>Alma 32:21–30</b> or <b>Hebrews 11</b>.</p>
    <div class="compare-pair">${side(c,'a')}${side(c,'b')}</div>
    <div class="compare-options">
      ${select('What to compare','pattern',s.pattern,passageDefs.map(p=>[p.id,p.title]))}
      ${select('Take words from','part',c.part,Object.entries(positions))}
      ${select('Up to this many words','limit',c.limit,limits.map(n=>[n,fmt(n)]))}
      <div class="phrase-width" ${s.pattern==='M43'?'':'hidden'}>${select('Words per phrase','width',c.width,[2,3,4,5].map(n=>[n,n]))}</div>
    </div>
    <div class="research-tools">${button('apply','Compare now','','research-primary')+button('swap','Swap A and B')}${btn('csv','','Download results (CSV)',false,'inline')}</div>
    <p class="research-warning" role="alert"></p>
    <small class="compare-draft" hidden>Choose Compare now to update the results below.</small>
  </section>`;
}
const mark=p=>(['1830','modern'].includes(p.key)?p.key+'|':'')+p.ref;
const detail=p=>p.partial?' · starts at word '+p.first+' of '+p.ref+' and ends at word '+p.last+' of '+p.through:'';
function sample(label,p,item){
  return `<div><strong>${label} · ${esc(p.work)}</strong>
    ${btn('chapter',mark(p),esc(p.label),false,'inline')}<small>${fmt(p.total)} ${esc(item)} counted${esc(detail(p))}</small></div>`;
}
function checks(v){
  if(v.checks.length<2)return '<p class="note">Both samples use all the selected words. Choose a smaller word limit to try different parts.</p>';
  return `<details class="position-checks"><summary>What if we start somewhere else?</summary>
    <p>Try the same word count at different points. The pieces may overlap. A shorter passage may stay the same each time. Tap a part to see its examples.</p>
    ${v.checks.map(c=>`<div>${button('position',c.label,c.part)}<strong>${c.score===null?'Too few items':c.score+'%'}</strong>
      <small>${esc(c.a)} · ${esc(c.b)}</small></div>`).join('')}</details>`;
}
function referenceBars(v){
  if(!v.control.length)return '<p>No other qualifying passages fit this comparison.</p>';
  const n=v.control.length;
  return `<h3>Does this stand out?</h3><p>We kept A and tried ${n} other ${n===1?'passage':'passages'} from ${esc(v.b.work)} in place of B. Each has ${fmt(v.n)} words. <b>${v.atLeast} of ${n}</b> scored as high or higher.</p>
    <div class="reference-bars" aria-label="Overlap out of 100">${[['Your pair',v.score],['Middle score',v.median]].map(([label,value])=>`<div><span>${label}</span><span class="comparison-track"><i style="width:${value}%"></i></span><b>${value}%</b></div>`).join('')}</div>
    <p class="note">Try Swap A and B to check the other direction. A high score can come from shared wording, topic or translation. It cannot identify an author.</p>
    <details><summary>See the other passages and how we picked them</summary>
    <p>We took separate pieces across the second work, starting at verse beginnings. We skipped the selected ranges. We spread up to 39 picks evenly through the pieces and left out any with nothing to count. Their middle score is a guide. These passages can come from different kinds of writing. The middle score cannot tell us the odds of a match.</p>
    <ol class="other-passages">${v.control.slice().reverse().map(c=>`<li>${btn('chapter',mark(c),esc(c.label),false,'inline')} <b>${c.score}%</b> <small>Through word ${c.last} of ${esc(c.through)}</small></li>`).join('')}</ol></details>`;
}
function examples(v){
  return `<section class="comparison-evidence" tabindex="-1"><h3>Read “${esc(v.chosen.label)}” in context</h3>
    <p>Here’s the first example in each sample. Highlights show the part we counted. The rest of the verse is here to help you read it.</p>
    <div class="evidence-grid">${v.examples.map((group,i)=>`<div><b>${i?'B':'A'} · ${esc((i?v.b:v.a).work)}</b>
    ${!group.length?'<p>None in these sampled words.</p>':group.map((r,j)=>`${j?'<details><summary>Another example · '+esc(r.ref)+'</summary>':''}
      <div class="passage">${passage([r])}</div><div class="research-tools">${btn('chapter',r.mark,esc(r.ref),false,'inline')}<button data-shelf="add" data-value="${esc(r.mark)}" class="research-button">+ Trail</button></div>${j?'</details>':''}`).join('')}</div>`).join('')}</div>
    <p class="reflection">${esc(v.question)}</p></section>`;
}
function chart(s,v){
  const c=s.compare,peak=Math.max(.01,...v.shown.flatMap(r=>[r.a,r.b]));
  const line=(n,value,name)=>`<span class="feature-lane"><span>${name}</span><span class="comparison-track"><i style="width:${100*value/peak}%"></i></span><span>${fmt(n)} · ${value}%</span></span>`;
  return `<section class="panel feature-chart" tabindex="-1">
    <h2>${esc(v.unit)} · see the counts</h2>
    <div class="research-tools">${['shared','different'].map((t,i)=>button('sort',i?'Biggest differences':'What they share',t,c.order===t?'research-primary':'')).join('')}</div>
    <p>${v.shared===0?'No items match, so we show items from either side. ':''}Tap a row to read examples. The first number is the count. The percent shows its share of all items on that side. Bars use the largest share on this page.</p>
    <div class="feature-list">${v.shown.map((r,i)=>`<button data-research="row" data-value="${v.start+i}" aria-pressed="${c.row===v.start+i}">
      <b>${esc(r.label)}</b><span>${line(r.left,r.a,'A')}${line(r.right,r.b,'B')}</span></button>`).join('')}</div>
    <div class="research-tools">${v.start?button('page','← Previous',v.start-8):''}<small>${v.start+1}–${v.start+v.shown.length} of ${fmt(v.count)}</small>${v.start+8<v.count?button('page','Next →',v.start+8):''}</div>
    ${examples(v)}${researchBar(s)}</section>`;
}
export function compareView(s){
  const v=s.view;
  return `<div class="research-study"><div class="research-tools">${button('results','See results · '+v.a.request+' and '+v.b.request,'','research-primary')}${findingsButton(s)}</div>${settings(s)}
    <section class="panel compare-score" tabindex="-1">
      <div class="caps red">${esc(v.title)}</div>
      <h2>${v.score===null?'Too few items to compare':v.score+'% overlap'}</h2>
      <p>We used <b>${fmt(v.n)} words from each passage</b>.${v.n<s.compare.limit?' We stopped at the length of the shorter passage.':''} ${v.score===null?'':v.shared?'Different '+esc(v.item)+' found in both samples · '+fmt(v.shared)+'.':'No matches between these samples.'}</p>
      ${v.score!==null?button('examples','See counted examples ↓'):''}
      <div class="compare-pair">${sample('A',v.a,v.item)}${sample('B',v.b,v.item)}</div>
      ${v.same?'<p class="caution-text">These selections include some of the same verses. Expect more matches.</p>':''}
      ${v.score===null?'<p>One side has nothing to count. Choose more verses or another pattern.</p>':
        Math.min(v.a.total,v.b.total)<20||v.n<100?'<p class="caution-text">This is a small sample. A few words can change the score a lot. Try a longer passage too.</p>':''}
      <p>${esc(v.method)}</p>
      <details><summary>How to read this score</summary><p>Imagine 100 cards for A and 100 for B. Each card shows one item, like a phrase. If the phrase fills 8 cards in A and 5 in B, you can match 5 pairs. Add up the matches for every item. We use exact shares before rounding.</p>
      <p>100% means the shares match. Zero means no item appears on both sides. We ignore capitals and punctuation. We count runs of English letters and keep verse breaks.</p>
      ${v.little.length?'<p>Little words · '+v.little.join(', ')+'</p>':''}</details>
      ${checks(v)}${v.score===null?'':referenceBars(v)}${researchBar(s)}</section>
    ${v.score===null?'':chart(s,v)}</div>`;
}

function summary(f){
  return `<div class="finding-result"><small>${esc(f.scope)}</small><b>Recorded result</b><p>${esc(f.result)}</p></div>`;
}
const fields=[['observation','What I noticed','What words, verses or counts can someone else check?'],
  ['interpretation','What I think it means','What might these words teach me?'],
  ['next','What I want to check','Is there another verse or another way to read this?']];
export function findingDialog(mode,f,items,status){
  let body;
  if(mode==='record'||mode==='edit'){
    body=`<p>Save the result and run it again later. Write what you see separately from what you think it means.</p>
      ${summary(f)}
      <label>Finding title<input name="title" value="${esc(f.title)}" required maxlength="180"></label>
      ${fields.map(([name,label,hint])=>`<label>${label}<small>${hint}</small><textarea rows="3" name="${name}" maxlength="${name==='next'?3000:6000}">${esc(f[name]||'')}</textarea></label>`).join('')}
      <div class="research-tools">${button('save','Save finding',f.id,'research-primary')+button(f.id?'list':'close','Cancel')}</div>`;
  }else if(mode==='delete'){
    body=`<h3>Delete “${esc(f.title)}” and its notes?</h3>
      <div class="research-tools">${button('list','Keep it')+button('confirm','Delete finding',f.id,'research-primary')}</div>`;
  }else{
    body=items.length?`<label>Find in my studies<input type="search" name="filterFindings" placeholder="Try Alma or grace"></label><p hidden class="finding-empty">No findings match those words.</p>
    ${items.map(r=>`<article class="finding-card"><small>${esc(r.created.slice(0,10))}</small><h3>${esc(r.title)}</h3>${summary(r)}
      ${fields.map(([name,label])=>r[name]?'<b>'+label+'</b><p>'+esc(r[name])+'</p>':'').join('')}
      <div class="research-tools">${button('reopen','Run again',r.id,'research-primary')+button('edit','Edit notes',r.id)+button('report','Download text',r.id)+button('delete','Delete',r.id)}</div></article>`).join('')}`:
    '<p>Nothing saved yet. Open a search, a pattern or a historical comparison, then choose <b>Record a finding</b>. You can return to the same study here.</p>'+compareButton();
  }
  const editing=mode==='record'||mode==='edit';
  return `<div class="finding-head"><h2 id="finding-title">${editing?(f.id?'Edit finding':'Record a finding'):'My findings'}</h2>${button('close',editing?'Cancel':'Done')}</div>
    <div class="finding-body"><div role="alert" class="research-warning"></div><p class="note">${esc(status)}</p>${body}</div>`;
}
