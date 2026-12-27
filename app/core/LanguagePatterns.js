import {add,listWords,label,mark,step,qty,selectedWords} from '#app/core/VoiceData.js';

const opposite=[['fear','peace'],['lost','found'],['bound','free'],['blind','see'],['death','life'],['darkness','light'],['pain','joy'],['weak','strong'],['sorrow','joy'],['cursed','blessed']];
const negative=listWords('not cannot no neither never without nor nothing none');
const skip=listWords('have be do shall may will might can would must should come say behold saith concern accord seem pass');
const memory=listWords('remember remembereth remembered remembering remembrance memory memories');
function groupNear(groups,k,r,p){
  const key=r.chapter+'|'+k;
  if(!groups.has(key))groups.set(key,[]);
  const batches=groups.get(key);
  if(!batches.length||r.index-batches.at(-1)[0].r.index>9)batches.push([]);
  const batch=batches.at(-1);
  if(p.spots||batch.at(-1)?.r!==r||batch.at(-1).role!==p.role)batch.push({r,...p});
}

export function turns(ctx){
  const groups=new Map(),list=[],custom=selectedWords(ctx);
  for(const r of ctx.rows){
    const x=r.x,verbs=new Map(ctx.data[r.id][1]);
    for(let i=0;i<x.length;i++){
      const w=x[i],v=verbs.get(i);
      if(!ctx.fits(r,i))continue;
      const [a,b]=ctx.span(r,i);
      const lo=Math.max(i-3,a),hi=Math.min(b,i+6);
      const no=x.slice(lo,hi).findIndex(t=>negative.has(t));
      const role=no<0?'No nearby negative':'Near “'+x[lo+no]+'”';
      const p={role,spots:no<0?[[i,1]]:[[i,1],[lo+no,1,1]],w};
      if(ctx.mode==='opposite'){
        for(const [l,h] of opposite)if(w===l||w===h)groupNear(groups,l+' / '+h,r,{role:w,w,spots:[[i,1,+(w===h)]]});
      }else if(ctx.mode==='memory'){
        if(memory.has(w))groupNear(groups,'remember',r,p);
      }else if(v&&!skip.has(v)&&(!custom||custom.has(w)))groupNear(groups,v,r,p);
    }
  }
  for(const [id,batches] of groups)for(const events of batches){
    const [chapter,word]=id.split('|');
    const roles=new Set(events.map(p=>ctx.mode==='opposite'?p.role:p.spots.length>1));
    const n=new Set(events.map(p=>p.r.id)).size;
    if(n<2||ctx.mode!=='memory'&&roles.size<2)continue;
    const steps=events.map(({r,w,spots,role})=>step(r.ref+' · '+w,[mark(r,spots,role)],'Read the words around “'+w+'”. What does the writer mean here?'));
    list.push({label:chapter+' · '+word,score:n,note:events[0].r.ref+' – '+events.at(-1).r.ref,steps,
      timeline:events.map(({r,w,role})=>[r.ref,w,role]),
      why:ctx.mode==='opposite'?'Both sides of this word pair appear in '+qty(n,'verse')+' altogether. Read them in order to see what happens.':
        'This word family appears in '+qty(n,'verse')+'. '+(roles.size>1?'Some uses sit beside a negative word. Others do not.':'Look at what the writer remembers each time.'),
      fact:ctx.mode==='opposite'?'These are suggested contrasts. The reader decides whether they go together.':'A nearby “no” or “not” may belong to another idea.'});
  }
  return {list};
}

export function frames(ctx){
  const gap=ctx.mode==='end'?4:2;
  const first=new Map(),groups=new Map(),common=new Set(ctx.env.lex.common);
  for(const r of ctx.rows){
    for(const [a,b,p,m] of ctx.data[r.id][0]){
      if(!ctx.selected(p,m))continue;
      for(let i=a;i+5<=b;i++){
        const window=r.x.slice(i,i+5),fill=window[gap];
        window[gap]='___';
        if(window.every(t=>t==='___'||common.has(t)))continue;
        const frame=window.join(' ');
        if(!first.has(frame)){first.set(frame,[r.id,i]);continue;}
        if(!groups.has(frame))groups.set(frame,[first.get(frame)]);
        groups.get(frame).push([r.id,i]);
      }
    }
  }
  const list=[];
  for(const [frame,hits] of groups){
    const fills=new Map();
    for(const [id,i] of hits)add(fills,ctx.index.lines[id].x[i+gap],[id,i]);
    if(fills.size<2)continue;
    const variants=[...fills].sort((a,b)=>b[1].length-a[1].length);
    const detail=()=>{
      const speakers=new Set(),steps=[];
      const bars=variants.map(([w,items])=>{
        const at=steps.length;
        for(const [id,i] of items){
          const r=ctx.index.lines[id],who=ctx.at(r,i);
          speakers.add(who);
          steps.push(step(w+' · '+r.ref,[mark(r,[[i,5],[i+gap,1,1]],who)],'“'+label(w)+'” fills the space here. Whose words are these?'));
        }
        return {label:w,values:[items.length],at};
      });
      return {steps,legend:['Uses'],bars,why:'We found '+qty(variants.length,'different word')+' in the same blank. Four words stay the same.',
        fact:qty(hits.length,'use')+' across '+qty(speakers.size,'voice label')+'. A familiar phrase can be shared by many speakers.'};
    };
    list.push({label:frame,score:fills.size,note:variants.slice(0,5).map(([w])=>w).join(' · '),detail,
      exported:hits.map(([i,j])=>ctx.index.lines[i].ref+' '+ctx.index.lines[i].x[j+gap])});
  }
  return {list};
}

const roles=new Map();
for(const [title,terms] of [['I','i me my mine'],['We','we us our ours'],['You','you ye thy thee thou your thine yours'],['One person','he him his she her hers'],['They','they them their theirs']]){
  for(const w of terms.split(' '))roles.set(w,title);
}
export function address(ctx){
  const groups=new Map(),common=new Set(ctx.env.lex.common),list=[];
  for(const r of ctx.rows){
    const x=r.x, width=Number(ctx.mode),points=[...r.body.matchAll(/[a-z]+/ig)];
    for(let i=0;i+width<=x.length;i++){
      const part=x.slice(i,i+width);
      if(part.every(w=>common.has(w))||part.some(w=>roles.has(w))||!ctx.fits(r,i))continue;
      const [a,b]=ctx.span(r,i);
      if(i+width>b)continue;
      let pos,second;
      for(let n=0;n<6&&pos===undefined;n++){
        for(const j of [i+width+n,i-1-n])if(j>=a&&j<b&&roles.has(x[j])){
          const between=r.body.slice(points[Math.min(i,j)].index,points[Math.max(i,j)].index);
          if(!/[,;:.!?]/.test(between)){pos=j;break;}
          second??=j;
        }
      }
      pos??=second;
      if(pos!=null)groupNear(groups,part.join(' '),r,{role:roles.get(x[pos]),pos,i,width});
    }
  }
  for(const [key,batches] of groups)for(const batch of batches){
    const [chapter,phrase]=key.split('|');
    const count=new Set(batch.map(p=>p.role)).size;
    if(count<2||new Set(batch.map(p=>p.r.id)).size<2)continue;
    const steps=batch.map(({r,i,width,pos,role})=>step(r.ref+' · '+r.x[pos],[mark(r,[[i,width],[pos,1,1]],role)],
      'Near “'+phrase+'” we found “'+r.x[pos]+'”. Who does that word point to?'));
    const timeline=batch.map(({r,pos,role})=>[r.ref,r.x[pos],role]);
    list.push({label:chapter+' · '+phrase,note:timeline.slice(0,6).map(t=>t[1]).join(' → '),score:count,steps,timeline,
      why:'The same words sit near '+qty(count,'kind')+' of pronoun. Follow them in reading order.',
      fact:'The closest pronoun is only a clue. It might describe someone else.'});
  }
  return {list};
}
