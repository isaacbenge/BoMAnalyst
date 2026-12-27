import {corpora} from '#app/core/Library.js';
import {mark,step,qty} from '#app/core/VoiceData.js';

const places=k=>k==='dc'?'section':'book';
const shortName=k=>({modern:'BoM Modern','1830':'BoM 1830',kjv:'KJV',dc:'D&C',pearl:'Pearl'})[k];
const workName=k=>({modern:'the modern Book of Mormon','1830':'the 1830 Book of Mormon',kjv:'the KJV',dc:'D&C',pearl:'the Pearl of Great Price'})[k];
// Keep positions in the reader's token system. Ignore fragments such as "re" in
// "re-united" and the ASCII pieces on either side of an accented letter.
function standalone(text,i,n){
  const j=i+n,letter=c=>!!c&&/\p{L}/u.test(c),join=c=>c==='-'||c==='‐'||c==='‑';
  return n>1&&!letter(text[i-1])&&!letter(text[j])&&
    !(join(text[i-1])&&letter(text[i-2]))&&!(join(text[j])&&letter(text[j+1]));
}
function vocabulary(ctx,k){
  const cache=ctx.env.vocabulary??=new Map();
  if(cache.has(k))return cache.get(k);
  const words=new Map(),names=new Set(ctx.db.proper[k]);
  for(const r of ctx.env.index(k).lines){
    let i=-1;
    for(const m of r.body.matchAll(/[a-z]+/ig)){
      const w=r.x[++i];
      if(!standalone(r.body,m.index,w.length))continue;
      if(!words.has(w))words.set(w,{n:0,books:new Set(),refs:[],lower:false,capital:false});
      const t=words.get(w);
      t.n++;
      t.books.add(r.book);
      if(t.books.size===1){
        if(t.refs.at(-1)!==r.ref)t.refs.push(r.ref);
      }else t.refs=null;
      if(m[0]===w)t.lower=true;
      else if(i>0)t.capital=true;
    }
  }
  for(const [w,t] of words)t.name=names.has(w)||t.capital&&!t.lower;
  cache.set(k,words);
  return words;
}
const location=(t,k)=>t.books.size===1?[...t.books][0]:qty(t.books.size,places(k));
function evidence(ctx,w,k,t){
  const index=ctx.env.index(k),lines=t.refs?t.refs.map(ref=>index.line(ref)):index.lines.filter(r=>r.x.includes(w));
  const out=[];
  for(const r of lines){
    const spots=[];
    let i=-1;
    for(const m of r.body.matchAll(/[a-z]+/ig)){
      if(r.x[++i]===w&&standalone(r.body,m.index,w.length))spots.push([i,1]);
    }
    if(spots.length)out.push(mark(r,spots,corpora[k],k));
  }
  return out;
}
function details(ctx,w,entries){
  const {key}=ctx,t=entries.get(key),steps=[],bars=[];
  for(const [k,match] of entries){
    const n=match?.n||0,at=steps.length;
    if(n){
      const verses=evidence(ctx,w,k,match);
      for(let i=0;i<verses.length;i+=8){
        const part=verses.slice(i,i+8);
        const label=shortName(k)+(verses.length>8?' · '+(i+1)+'–'+(i+part.length):'');
        steps.push(step(label,part,shortName(k)+' · '+qty(n,'use')+' in '+qty(verses.length,'verse')));
      }
    }
    bars.push({label:shortName(k),sub:n?location(match,k):'No uses',values:[n],at:n?at:undefined,until:steps.length});
  }
  const alternate=key==='1830'?'modern':key==='modern'?'1830':'';
  const missing=alternate&&!vocabulary(ctx,alternate).has(w);
  const shared=bars.filter(bar=>bar.at!=null).length>1;
  return {steps,bars,legend:['Uses of this exact spelling'],
    why:'In '+workName(key)+', only '+location(t,key)+' uses “'+w+'”. '+(t.n===1?'It appears just once.':'It appears '+qty(t.n,'time')+' in '+qty(t.refs.length,'verse')+'.'),
    fact:(missing?'This spelling is missing from '+workName(alternate)+'. It could be a spelling difference or a copying error. ':'')+
      (shared?'Pick a bar to read the verses.':'This spelling appears in just one of the four works.'),
    question:shared?'What is happening in each passage? Does the word mean the same thing each time?':
      'What is happening in this '+places(key)+' that might explain why the word appears here alone?'};
}

function searchWords(ctx){
  if(!ctx.limit)return null;
  const {query,other,relation,expand}=ctx.s,words=new Set();
  const {books}=ctx.index.search(query,other,relation,expand);
  for(const {matches} of books)for(const {row,left,right} of matches){
    for(const [i,n] of relation==='or'?[...left,...right]:left)
      for(const w of row.x.slice(i,i+n))words.add(w);
  }
  return words;
}

export function oneBook(ctx){
  const {key,mode,book}=ctx,words=searchWords(ctx);
  const keys=[...new Set([key,ctx.s.edition,'kjv','pearl','dc'])];
  const indexes=keys.map(k=>[k,vocabulary(ctx,k)]),source=indexes[0][1];
  const list=[],counts=new Map(ctx.index.books.map(b=>[b,0]));
  for(const [w,t] of source){
    if(t.name||t.books.size!==1||words&&!words.has(w))continue;
    if(mode==='once'&&t.n!==1||mode==='repeat'&&t.n===1)continue;
    const entries=new Map(indexes.map(([k,index])=>[k,index.get(w)]));
    const matches=[...entries.values()].filter(Boolean);
    if(mode==='shared'&&(matches.length<2||matches.some(m=>m.books.size!==1||m.name)))continue;
    const home=location(t,key);
    counts.set(home,counts.get(home)+1);
    if(book&&home!==book)continue;
    list.push({label:w,score:t.n,note:home+' · '+qty(t.refs.length,'verse'),
      exported:{book:home,verses:t.refs,uses:Object.fromEntries([...entries].map(([k,x])=>[k,x?.n||0]))},
      detail:()=>details(ctx,w,entries)});
  }
  list.sort((a,b)=>a.label.localeCompare(b.label,'en'));
  let notice=ctx.limit?'No search word fits these choices. Try “shipping” or check the whole work.':
    'No words fit here. Try all words or choose another '+places(key)+'.';
  if(words?.size===1){
    const [w]=words,t=source.get(w);
    if(t?.name)notice='“'+w+'” looks like a name. This study skips likely names.';
    else if(t?.books.size>1)notice='“'+w+'” appears in '+qty(t.books.size,places(key))+' in '+workName(key)+'. It needs to appear in just one.';
    else if(t&&book&&!t.books.has(book))notice='“'+w+'” is found only in '+location(t,key)+'. Try that '+places(key)+'.';
  }
  const picker=[['',key==='dc'?'All sections':'All books'],...[...counts].map(([b,n])=>[b,b+' · '+qty(n,'word')])];
  const how=mode==='shared'?'Like “shipping”, these words appear in at least two works. In every work where they appear, they stay in one book or D&C section.':
    'We check every '+places(key)+' first. Choosing one narrows the list without changing which words qualify. We skip likely names.';
  const scope=ctx.limit?'We check your search words one spelling at a time. Counts include every use in the work.':
    'Each spelling counts separately. '+(ctx.live?'Choose “Search results” to check the words you typed.':'');
  return {list,notice,picker,how,scope};
}
