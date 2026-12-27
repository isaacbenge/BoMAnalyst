import {corpusKey} from '#app/core/Library.js';
import {tokens,wordLabel} from '#app/core/TextIndex.js';

export const nameOf=(db,id)=>db.people[id]||(id===-1?'Several or unclear':'Unassigned');
// Count a voice once per matching verse, and only when one of the search hits
// actually falls within its span. Keep cross-speaker phrases separate.
export function speakerMatches(db,key,hits,speaker){
  const byVoice=new Map();
  for(const {row,left,right} of hits){
    const spans=db[key][row.id][0];
    const speakers=new Set([...left,...right].map(([i,n])=>{
      const part=spans.find(([a,b])=>i>=a&&i+n<=b);
      return part?(part[2]||-2):-1;
    }));
    for(const person of speakers)add(byVoice,person,row.id);
  }
  const speakers=[...byVoice].map(([id,ids])=>({id,name:nameOf(db,id),count:ids.length})).sort((a,b)=>b.count-a.count);
  return {speakers,ids:speaker?new Set(byVoice.get(speaker)||[]):null};
}
export function voiceParts(db,key,row){
  if(!db||!row)return [];
  const parts=db[key][row.id][0];
  const words=[...row.body.matchAll(/[a-z]+/ig)];
  return parts.map(([a,b,p,m,n],i)=>({
    name:nameOf(db,p),mode:db.modes[m],nested:!!n,
    text:row.body.slice(i?words[a].index:0,words[b]?.index).trim()
  }));
}
export const listWords=s=>new Set(s.split(' '));
export function add(map,key,val){
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(val);
}
export const label=w=>wordLabel(w).replace(/^i$/,'I');
export const mark=(r,spots=[],caption='',k)=>({i:r.id,spots,caption,k});
export const step=(label,ev,why='')=>({label,ev,why});
export const rounded=x=>Math.round(x*10000)/10000;
export const num=x=>x.toLocaleString('en-US',{maximumFractionDigits:4});
export const qty=(n,t)=>num(n)+' '+t+(n===1?'':'s');
export const scan=(x,phrase)=>x.findIndex((w,i)=>w===phrase[0]&&phrase.every((t,d)=>t===x[i+d]));
export const features=new Set(['M32','M41']);
export const supportsVoice=new Set(['M32','M35','M36','M37','M38','M40','M41']);
export const voicesFor=(s,env,id,mode)=>{
  const live=s.tab==='search',key=live?corpusKey(s):s.edition;
  const index=env.index(key),db=env.voices,data=db[key];
  const book=live?s.book:id==='M42'?s.patternBook:'',limit=live&&s.onlyHits;
  const allowed=limit?new Set(index.search(s.query,s.other,s.relation,s.expand).books.flatMap(b=>b.matches.map(m=>m.row.id))):null;
  const inBook=r=>!book||r.book===book;
  const allowedRow=r=>inBook(r)&&(!limit||allowed.has(r.id));
  const rows=index.lines.filter(allowedRow);
  const filter=supportsVoice.has(id),who=filter?s.voice:0;
  const selected=(p,m)=>!filter||(!who||features.has(id)||p===who)&&(!s.voiceKind||s.voiceKind==='said'&&m===2||s.voiceKind==='story'&&(m===1||m===6)||s.voiceKind==='written'&&m===3||s.voiceKind==='tagged'&&m>0&&m<=5);
  const span=(r,i)=>data[r.id][0].find(([a,b])=>a<=i&&i<b);
  const fits=(r,i)=>{const part=span(r,i);return !!part&&selected(part[2],part[3]);};
  const counts=new Map();
  if(filter)for(const r of index.lines)if(inBook(r))for(const [a,b,p] of data[r.id][0])if(p>0)counts.set(p,(counts.get(p)||0)+b-a);
  const people=[...counts].sort((a,b)=>b[1]-a[1]).map(([p])=>[p,nameOf(db,p)]);
  const at=(r,i)=>{const part=span(r,i);return part?nameOf(db,part[2]):'Unassigned';};
  return {key,index,db,data,mode,id,rows,env,book,live,limit,who,people,selected,span,at,fits,inBook,allowedRow,s};
};

export function renderEvidence(ctx,e){
  const k=e.k||ctx.key,idx=ctx.env.index(k),r=idx.lines[e.i];
  const spots=new Map();
  for(const [i,n=1,g=0] of e.spots)for(let j=i;j<i+n;j++)spots.set(j,g);
  const matches=[...r.body.matchAll(/[a-z]+/ig)];
  const marked=[...spots].sort(([a],[b])=>a-b).map(([i,g])=>[matches[i].index,matches[i].index+matches[i][0].length,g]);
  return {ref:r.ref,body:r.body,k,spots:marked,caption:e.caption,voices:voiceParts(ctx.db,k,r),
    mark:(k==='modern'&&ctx.key==='kjv'&&ctx.id==='M39'?'modern|':'')+r.ref};
}

export function selectedWords(ctx){
  if(!ctx.limit)return null;
  const allowed=new Set();
  for(const hits of ctx.index.matchedForms(ctx.rows.map(r=>r.id),ctx.s.query,ctx.s.expand))for(const term of hits)for(const x of tokens(term))allowed.add(x);
  return allowed;
}
