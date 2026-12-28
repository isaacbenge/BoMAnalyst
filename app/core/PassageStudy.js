import {LabStudy} from '#app/core/Lab.js';
import {littleWords} from '#app/core/Wordprints.js';
import {corpora} from '#app/core/Library.js';

// Compare distributions from traceable, equally long slices, using the same
// extraction rules for the chosen passages and the reference passages.
const definitions=[
  ['Shared phrases across scriptures','Phrases','Which groups of words appear in both passages?',
    'Slide along one word at a time. Count every group of the chosen length, even if two groups share a word. Stop at each verse boundary.',
    'A close reading can reveal a quotation, a familiar saying or shared translation wording.'],
  ['Little words side by side','Little words','Do these passages use connecting words and pronouns in similar ways?',
    'Count only the small words on the same list used in the voice wordprint study. Compare how often each one appears out of all the little words counted.',
    'Watch for changes in who is speaking, who is listening and whether someone is telling a story.'],
  ['The rhythm of word lengths','Word pairs','How often does a short word lead into a long one?',
    'Short words have 1–3 letters, medium words have 4–6 and long words have 7 or more. Count neighboring pairs in each verse, in reading order.',
    'Try reading a few lines aloud. English word length is only a clue to rhythm. It does not measure syllables or stress.'],
  ['How verses begin','Openings','Do the verses begin in the same way?',
    'Count the first two words of each verse if both are in the sample. Skip verses with just one word.',
    'Read the next words too. Verse divisions and repeated introductions can shape this pattern.'],
  ['The last three letters','Word endings','Which endings give these passages a similar sound or spelling?',
    'For each word with four or more letters, count its final three letters. For example, “seeking” and “hearing” both contribute “ing”.',
    'Matching letters can come from unrelated words. This shows English spelling, not a shared root or rhyme.'],
  ['Shared vocabulary','Vocabulary','After setting little words aside, which words do these passages share?',
    'Count each word except those on the little-word list. Keep exact spellings, including names. “Gift” and “gifts” stay separate.',
    'A shared topic or name can matter more here than a shared writing style. Compare the little words too.']
];
export const passageDefs=definitions.map(([title,unit,summary,method,question],i)=>({
  type:'passageStudy',id:'M'+(43+i),title,unit,ref:unit,summary,method,question
}));
export const isPassage=id=>passageDefs.some(p=>p.id===id);
export const comparisonExamples=[
  ['Two sermons','3 Nephi 12','Matthew 5'],
  ['Charity','Moroni 7:44–48','1 Corinthians 13'],
  ['Isaiah in two books','2 Nephi 12','Isaiah 2'],
  ['The Creation','Moses 2','Genesis 1'],
  ['Two revelations','D&C 6','D&C 11'],
  ['Two prayers','Alma 36','Enos 1'],
  ['One chapter, two editions','Alma 32','Alma 32','1830','modern']
];
export const itemNames=(id,width)=>({M43:width+'-word phrases',M44:'little words',M45:'word pairs',M46:'verse openings',M47:'word endings',M48:'vocabulary words'})[id];
export const limits=[100,300,600,1200,3000];
export const positions={start:'Beginning',middle:'Middle',end:'End'};
export function defaults(i=0,edition='modern'){
  const [,a,b,editionA=edition,editionB=edition]=comparisonExamples[i];
  return {a,b,editionA,editionB,limit:600,part:'start',width:3,order:'shared',row:0};
}
const comparisonFields=new Set(Object.keys(defaults()));
function boundary(spec,env,side){
  const value=spec[side],edition=spec['edition'+side.toUpperCase()];
  const bad=message=>{throw Error('Passage '+side.toUpperCase()+' · '+message);};
  if(typeof value!=='string'||value.length>150||!['modern','1830'].includes(edition))bad('Check the passage and edition.');
  const input=value.trim(),parsed=env.reference(input,edition);
  if(!parsed?.ref)bad(parsed?.error||'Enter a chapter or range, like Matthew 5 or Matthew 5:1–12.');
  const {key,ref,through}=parsed,index=env.index(key);
  const first=index.line(ref);
  if(!first)bad('This reference is unavailable in that edition.');
  let end=index.line(through)?.id;
  if(end==null)bad('Check the last verse.');
  if(!input.includes(':')&&parsed.label===first.chapter){
    while(index.lines[end+1]?.chapter===first.chapter)end++;
  }
  return {key,work:corpora[key],label:parsed.label,start:first.id,end,index};
}
export function checkComparison(spec,env){
  if(!spec||typeof spec!=='object'||Array.isArray(spec)||Object.keys(spec).some(k=>!comparisonFields.has(k))||!limits.includes(spec.limit)||!Object.hasOwn(positions,spec.part)||typeof spec.part!=='string'||
    ![2,3,4,5].includes(spec.width)||!['shared','different'].includes(spec.order)||!Number.isSafeInteger(spec.row)||spec.row<0)
    throw Error('Check the comparison settings.');
  return [boundary(spec,env,'a'),boundary(spec,env,'b')];
}
const sumWords=({index,start,end})=>{
  let n=0;
  for(let i=start;i<=end;i++)n+=index.lines[i].x.length;
  return n;
};
const size=w=>w.length<=3?'short':w.length<=6?'medium':'long';
const percent=n=>Number((100*n).toFixed(2));
function slice({index,start,end,key},n,skip){
  const pieces=[];
  for(let i=start;i<=end&&n>0;i++){
    const r=index.lines[i];
    if(skip>=r.x.length){skip-=r.x.length;continue;}
    const take=Math.min(n,r.x.length-skip);
    pieces.push({r,lo:skip,hi:skip+take});
    skip=0;n-=take;
  }
  if(n||!pieces.length)throw Error('Choose a passage with words to compare.');
  const a=pieces[0],b=pieces.at(-1);
  const ref=a.r.ref,through=b.r.ref;
  const label=ref===through?ref:ref+'–'+(a.r.chapter===b.r.chapter?through.split(':')[1]:through);
  return {pieces,range:{label,ref,through,key,first:a.lo+1,last:b.hi,partial:a.lo!==0||b.hi!==b.r.x.length}};
}
function profile(sample,id,width,keep){
  const counts=new Map(),examples=new Map();
  let total=0;
  for(const {r,lo,hi} of sample.pieces){
    const words=r.x;
    const add=(k,i,length=1)=>{
      counts.set(k,(counts.get(k)||0)+1);total++;
      if(keep){
        if(!examples.has(k))examples.set(k,[]);
        const list=examples.get(k);
        if(list.length<3&&!list.some(a=>a.ref===r.ref))list.push({ref:r.ref,i,length});
      }
    };
    if(id==='M46'){
      if(!lo&&hi>=2)add(words[0]+' '+words[1],0,2);
      continue;
    }
    for(let i=lo;i<hi;i++){
      const w=words[i];
      switch(id){
        case 'M43':if(i+width<=hi)add(words.slice(i,i+width).join(' '),i,width);break;
        case 'M44':if(littleWords.has(w))add(w,i);break;
        case 'M45':if(i+1<hi)add(size(w)+' → '+size(words[i+1]),i,2);break;
        case 'M47':if(w.length>=4)add(w.slice(-3),i);break;
        case 'M48':if(!littleWords.has(w))add(w,i);break;
      }
    }
  }
  return {counts,examples,total,...sample.range};
}
function overlap(a,b){
  if(!a.total||!b.total)return null;
  let score=0;
  for(const [k,n] of a.counts)score+=Math.min(n/a.total,(b.counts.get(k)||0)/b.total);
  return percent(Math.min(1,score));
}
function comparable(a,b){
  return a.key===b.key||[a.key,b.key].every(k=>['1830','modern'].includes(k));
}
// Build disjoint candidates at verse starts, excluding the entire requested
// ranges, including parallel verse IDs across the two Book of Mormon editions.
function controls(a,b,n,id,width,fixed){
  const {index,key}=b,banned=[b];
  if(comparable(a,b))banned.push(a);
  const windows=[];
  let words=0,start=0;
  for(const row of index.lines){
    if(banned.some(p=>row.id>=p.start&&row.id<=p.end)){
      start=row.id+1;words=0;continue;
    }
    words+=row.x.length;
    if(words>=n){
      windows.push({index,key,start,end:row.id});
      words=0;start=row.id+1;
    }
  }
  const m=Math.min(39,windows.length),items=[];
  for(let i=0;i<m;i++){
    const w=windows[Math.floor((i+.5)*windows.length/m)];
    const section=slice(w,n,0),other=profile(section,id,width,false);
    const score=overlap(fixed,other);
    if(score!==null)items.push({...section.range,score,total:other.total});
  }
  return items.sort((x,y)=>x.score-y.score);
}
function compute(spec,env,id){
  const [a,b]=checkComparison(spec,env);
  const lengths=[sumWords(a),sumWords(b)],n=Math.min(spec.limit,...lengths);
  const offset=(len,part=spec.part)=>part==='end'?len-n:part==='middle'?Math.floor((len-n)/2):0;
  const [x,y]=[a,b].map((r,i)=>profile(slice(r,n,offset(lengths[i])),id,spec.width,true));
  const score=overlap(x,y);
  const checks=[];
  const seen=new Set();
  for(const [part,label] of Object.entries(positions)){
    const starts=lengths.map(len=>offset(len,part));
    if(seen.has(starts.join(',')))continue;
    seen.add(starts.join(','));
    const [p,q]=[a,b].map((r,i)=>profile(slice(r,n,starts[i]),id,spec.width,false));
    checks.push({part,label,score:overlap(p,q),a:p.label,b:q.label,firstA:p.first,lastA:p.last,firstB:q.first,lastB:q.last});
  }
  const control=score===null?[]:controls(a,b,n,id,spec.width,x);
  const mid=control.length>>1;
  const median=control.length?Number(((control[mid].score+control[(control.length-1)>>1].score)/2).toFixed(2)):null;
  const rows=[...new Set([...x.counts.keys(),...y.counts.keys()])].map(label=>{
    const left=x.counts.get(label)||0,right=y.counts.get(label)||0;
    const l=left/(x.total||1),r=right/(y.total||1);
    return {label,left,right,a:percent(l),b:percent(r),shared:Math.min(l,r),difference:Math.abs(l-r)};
  });
  const shared=rows.filter(r=>r.shared>0);
  const order=(spec.order==='shared'&&shared.length?shared:rows).sort((p,q)=>
    (spec.order==='shared'?q.shared-p.shared:q.difference-p.difference)||
    (q.left+q.right)-(p.left+p.right)||(p.label<q.label?-1:p.label>q.label?1:0));
  const info=({counts,examples,...rest},p,i)=>({...rest,length:lengths[i],work:p.work,request:p.label});
  const same=comparable(a,b)&&a.start<=b.end&&b.start<=a.end;
  return {x,y,a,b,rows,order,summary:{n,score,checks,item:itemNames(id,spec.width),control,median,shared:shared.length,same,
    atLeast:control.filter(c=>c.score>=score).length,
    a:info(x,a,0),b:info(y,b,1),count:order.length}};
}
function evidence(side,profile,label){
  if(!label)return [];
  return (profile.examples.get(label)||[]).map(({ref,i,length})=>{
    const row=side.index.marked(side.index.line(ref).id,[[i,length]]);
    const mark=(['modern','1830'].includes(side.key)?side.key+'|':'')+ref;
    return {...row,k:side.key,mark};
  });
}
export class PassageStudy extends LabStudy {
  static modelType='passageStudy';
  #cache;
  run(s,env,exporting=false){
    const spec=s.compare,id=this.json.id;
    const signature=JSON.stringify({...spec,row:0});
    if(this.#cache?.signature!==signature)this.#cache={signature,...compute(spec,env,id)};
    const {a,b,x,y,rows,order,summary}=this.#cache;
    if(spec.row>=Math.max(1,order.length))throw Error('Choose an available row.');
    if(exporting){
      const header=['pattern','a work','a selection','b work','b selection','words each','part','phrase size','overlap %','kind','feature or range','a count','b count','a total','b total','a %','b %','control overlap %','first word','last word','A sample','B sample','A starts at word','A ends at word','B starts at word','B ends at word'];
      const prefix=[this.json.title,a.work,a.label,b.work,b.label,summary.n,spec.part,id==='M43'?spec.width:'',summary.score??''];
      const bounds=[x.label,y.label,x.first,x.last,y.first,y.last];
      return [header,...rows.map(r=>[...prefix,'feature',r.label,r.left,r.right,x.total,y.total,r.a,r.b,'','','',...bounds]),
        ...summary.checks.map(c=>[...prefix.slice(0,6),c.part,prefix[7],c.score??'','position','','','','','','','','','','',c.a,c.b,c.firstA,c.lastA,c.firstB,c.lastB]),
        ...summary.control.map(c=>[...prefix,'comparison',c.label,'','',x.total,c.total,'','',c.score,c.first,c.last,x.label,c.label,x.first,x.last,c.first,c.last])];
    }
    const start=Math.floor(spec.row/8)*8,chosen=order[spec.row];
    return {...this.getJson(),...summary,start,chosen,shown:order.slice(start,start+8),
      examples:[evidence(a,x,chosen?.label),evidence(b,y,chosen?.label)],
      little:['M44','M48'].includes(id)?[...littleWords]:[]};
  }
}
