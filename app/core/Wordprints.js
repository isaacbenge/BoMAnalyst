import {nameOf,listWords,step,mark,rounded,num,qty} from '#app/core/VoiceData.js';

export const littleWords=listWords('the of and in that to a for it by as which but when or on at if from with unto also so than upon therefore then because after into before now this these those shall may was is were be had have did not all out they their he his i we ye you my our');
const formula='and it came to pass'.split(' ');
function profile(ctx){
  const {rows,data,mode,s,db,selected}=ctx;
  const samples=new Map(),network=ctx.id==='M41',size=Number(mode);
  for(const r of rows){
    const [parts,,echoes]=data[r.id],omit=new Set();
    if(s.cleanStyle){
      for(const [a,b] of echoes)for(let i=a;i<b;i++)omit.add(i);
      r.x.forEach((w,i)=>{
        if(w==='and'&&formula.every((v,j)=>r.x[i+j]===v))for(let j=0;j<formula.length;j++)omit.add(i+j);
      });
    }
    for(const [a,b,id,kind,nested] of parts){
      if(id<=0||!selected(id,kind)||s.cleanStyle&&nested)continue;
      if(!samples.has(id))samples.set(id,{id,name:nameOf(db,id),n:0,word:new Map(),example:new Map(),total:0,assumed:0});
      const p=samples.get(id);
      if(p.n>=size)continue;
      const chain=[];
      for(let j=a;j<b&&p.n<size;j++){
        if(omit.has(j)){chain.length=0;continue;}
        p.n++;if(kind===6)p.assumed++;
        const w=r.x[j];
        if(!littleWords.has(w))continue;
        const count=(key,pos)=>{
          p.word.set(key,(p.word.get(key)||0)+1);p.total++;
          if(!p.example.has(key))p.example.set(key,mark(r,pos,p.name));
        };
        if(network){
          while(chain.length&&j-chain[0]>5)chain.shift();
          for(const start of chain)count(r.x[start]+' → '+w,[[start,1],[j,1,1]]);
          chain.push(j);
        }else count(w,[[j,1]]);
      }
    }
  }
  return [...samples.values()].filter(p=>p.n===size&&p.total>0);
}

export function wordprints(ctx){
  const samples=profile(ctx),net=ctx.id==='M41',list=[];
  if(samples.length<(net?2:3))return {list,notice:'Only '+qty(samples.length,'voice')+' with enough words. Try a shorter sample, more books, or fewer filters.'};
  const keys=new Set(samples.flatMap(p=>[...p.word.keys()]));
  const counts=(p,k)=>p.word.get(k)||0;
  const sd=new Map();
  if(!net)for(const key of keys){
    const vals=samples.map(p=>counts(p,key)),avg=vals.reduce((a,b)=>a+b)/vals.length;
    const spread=Math.sqrt(vals.reduce((n,v)=>n+(v-avg)**2,0)/(vals.length-1));
    if(spread)sd.set(key,spread);
  }
  if(!net&&!sd.size)return {list,notice:'These samples have the same counts for every word we checked.'};
  for(let i=0;i<samples.length;i++)for(let j=i+1;j<samples.length;j++){
    let a=samples[i],b=samples[j];
    if(ctx.who&&ctx.who!==a.id&&ctx.who!==b.id)continue;
    if(ctx.who===b.id)[a,b]=[b,a];
    const gap=k=>net?Math.abs(counts(a,k)/a.total-counts(b,k)/b.total):Math.abs(counts(a,k)-counts(b,k))/sd.get(k);
    const keysForPair=()=>net?new Set([...a.word.keys(),...b.word.keys()]):sd.keys();
    let sum=0;
    for(const k of keysForPair())sum+=gap(k);
    const score=net?100*Math.max(0,1-sum/2):sum/sd.size;
    const label=a.name+' ↔ '+b.name;
    const note=num(a.n)+' words each · '+(net?'shared link pattern':sd.size+' little words');
    const detail=()=> {
      const features=Array.from(keysForPair(),k=>[k,gap(k)]).sort((a,b)=>b[1]-a[1]).slice(0,12);
      const bars=features.map(([k])=>({label:k,values:[counts(a,k),counts(b,k)]}));
      const steps=features.map(([k])=>step(k,[a.example.get(k),b.example.get(k)].filter(Boolean),
        [a,b].map(p=>p.name+' · '+num(counts(p,k))+(net?' of '+num(p.total)+' links':' times')).join('   /   ')+'. We show one example wherever we found it.'));
      const guessed=a.assumed+b.assumed;
      return {bars,legend:[a.name,b.name],steps,network:net,
        why:net?'Imagine making 100 cards for each voice. Each card shows two little words in reading order. About '+Math.round(score)+' cards could match across the two piles. The lines below show where the voices differ most.':
          'Zero means the counts match. The smaller the gap, the more alike the voices sound. The bars show the biggest differences. Words that vary a lot across all '+samples.length+' voices matter less.',
        fact:qty(a.n,'word')+' per voice. '+(guessed?num(guessed)+' words across both samples have an inferred narrator. ':'')+(a.n<1500?'This is a short sample. Try 1,500 words too.':'Try a shorter sample to see if the result holds.')};
    };
    list.push({label,note,score:rounded(score),detail,voices:[a.id,b.id],exported:[a.name,b.name,a.n,net?a.total:sd.size,net?b.total:sd.size]});
  }
  return {list,ascending:!net,notice:'That voice has too few words here. Try a shorter sample or choose all voices.'};
}
