import {add,listWords,label,qty,mark,step} from '#app/core/VoiceData.js';

const helpers=listWords('be have do shall should will would may might must can could shalt wilt');
const skip=listWords('concerning according behold saith');
const neg=listWords('not never no neither nor nothing');
const verb=(r,i,w)=>!helpers.has(w)&&!skip.has(r.x[i])&&/^[a-z]+$/.test(w);
const quote=(r,a,b)=>'“'+r.x.slice(a,b).map(label).join(' ')+'”';

function groupResults(groups,why){
  return {list:[...groups].map(([name,steps])=>{
    const n=new Set(steps.map(s=>s.ev[0].i)).size;
    return {label:name,steps,score:n,note:qty(steps.length,'example')+' · '+steps[0].label,
      why:why(name,n),fact:'Each verse counts once for this result. A verse can have several examples.'};
  })};
}

function christExamples(rows,key,data,mode,all){
  const groups=new Map();
  for(const r of rows){
    if(key==='kjv'&&!['Matthew','Mark','Luke','John'].includes(r.book))continue;
    const point=[...r.body.matchAll(/[a-z]+/ig)];
    let previousRequest=-100;
    for(const [i,v] of data[r.id][1]){
      if(!verb(r,i,v)&&!(v==='do'&&r.x[i+1]==='good'))continue;
      const [a,b,id]=data[r.id][0].find(([lo,hi])=>lo<=i&&i<hi);
      const before=r.x.slice(Math.max(a,i-5),i),after=r.x.slice(i+1,Math.min(b,i+6));
      const lead=before.join(' '),w=r.x[i],direct=id===5793;
      const prev=before.at(-1);
      const punctuation=j=>j===a?'':r.body.slice(point[j-1].index+point[j-1][0].length,point[j].index);
      const clause=i===a||/[.;:!,?]/.test(punctuation(i));
      let from=i,kind='';
      if(mode==='acts'){
        const who=lead.match(/(?:^| )(i the lord|i|jesus|christ)((?: (?:did|have|had|hath|has|also|now|verily|am))*)$/);
        if(!who||who[1].startsWith('i')!==direct||clause&&who[1]!=='i the lord')continue;
        from=i-who[0].trim().split(' ').length;kind='A possible action';
      }else if(!direct)continue;
      else if(mode==='asks'){
        const command=lead.match(/(?:^| )(thou shalt|see that (?:ye|you)|i command (?:you|thee) to)(?: not)?$/);
        const connect=['and','but','yea','therefore','now','then'].includes(prev);
        const continued=i===1&&r.index>0&&/[,;]\s*$/.test(all[r.id-1].body);
        const fresh=i===a||/[.;:!?]/.test(punctuation(i))||
          connect&&(i===a+1&&!continued||/[.;:!?]/.test(punctuation(i-1)))||
          /(?:^| )(?:unto (?:you|thee)|i say|that hear|which hear)$/.test(lead);
        const follows=previousRequest>=a&&i-previousRequest<12&&
          (connect||clause)&&!before.some(t=>['they','i','he','who','she','which'].includes(t));
        if(w!==v||!(fresh||command||follows))continue;
        if(['i','they','he','she','we'].includes(after[0]))continue;
        if(command)from=i-command[0].trim().split(' ').length;
        previousRequest=i;kind='An invitation or command';
      }else{
        const future=lead.match(/(?:^| )(i|ye|you|thou|they|he|she|it) (will|shall|shalt|wilt)(?: (?:not|never|be|also|surely|have)){0,3}$/);
        if(!future||/(?:^| )(?:if|as|when|except|unless) (?:i|ye|you|thou|they|he|she|it) (?:will|shall|shalt|wilt)\b/.test(lead))continue;
        from=i-future[0].trim().split(' ').length;kind='A possible promise or warning';
      }
      let end=i+1;
      const more=j=>j<b&&!/[.;:!?,]/.test(punctuation(j));
      while(end<i+8&&more(end))end++;
      const phrase=r.body.slice(point[from].index,point[end-1].index+point[end-1][0].length)+(more(end)?'…':'');
      const prompt=mode==='asks'?'Who is Jesus asking to do this?':mode==='acts'?'What does Jesus do here?':'Who will do this, and what will happen next?';
      add(groups,label(v),step(r.ref,[mark(r,[[from,i-from],[i,1,1]],kind,key)],
        'Read “'+phrase+'”. '+prompt));
    }
  }
  return groups;
}
function compareVerbs(ctx){
  const {s,env,mode,db}=ctx;
  const cache=env.verbCache??=new Map(),id=s.edition+mode;
  if(!cache.has(id)){
    const collections=[['Gospels','kjv',['Matthew','Mark','Luke','John']],['3 Nephi',s.edition,['3 Nephi']],['D&C','dc']];
    cache.set(id,collections.map(([name,key,books])=>{
      const rows=env.index(key).lines.filter(r=>!books||books.includes(r.book));
      const counts=new Map();
      for(const [v,hits] of christExamples(rows,key,db[key],mode,env.index(key).lines)){
        const n=new Set(hits.map(t=>t.ev[0].i)).size;
        counts.set(v,{n,example:{...hits[0].ev[0],caption:name}});
      }
      return {name,counts};
    }));
  }
  return cache.get(id);
}
export function christ(ctx){
  const {mode}=ctx;
  const groups=christExamples(ctx.rows,ctx.key,ctx.data,mode,ctx.index.lines);
  const action={acts:'an action linked to Jesus or Christ',asks:'a possible invitation in words tagged as Christ’s',future:'a future action in words tagged as Christ’s'}[mode];
  const result=groupResults(groups,(w,n)=>'We found “'+w+'” or a form of it in '+qty(n,'verse')+' as '+action+'.');
  if(!result.list.length)return result;
  const collections=compareVerbs(ctx);
  for(const item of result.list){
    const examples=[],bars=[];
    for(const {name,counts} of collections){
      const match=counts.get(item.label);
      bars.push({label:name,values:[match?.n||0],at:match?item.steps.length+examples.length:undefined});
      if(match)examples.push(step('Compare · '+name,[match.example],'An example from the full collection. The verse list above keeps your original filter.'));
    }
    item.exported=[...item.steps.map(t=>t.label),Object.fromEntries(bars.map(b=>[b.label,b.values[0]]))];
    item.detail=()=>({...item,bars,steps:[...item.steps,...examples],legend:['Verses in each full collection']});
    item.fact+=' Pick a bar to see an example. These counts use whole collections of different lengths, even when you narrow your search.';
  }
  return result;
}

const starts={if:'if',as:'inasmuch',unless:'except',who:'whosoever'};
const future=listWords('shall will should must may shalt wilt would can cannot');
export function covenants(ctx){
  const groups=new Map();
  for(const r of ctx.rows){
    const verbs=ctx.data[r.id][1].filter(([i,v])=>verb(r,i,v));
    r.x.forEach((cue,i)=>{
      if(!Object.values(starts).includes(cue)||ctx.mode!=='all'&&cue!==starts[ctx.mode]||!ctx.fits(r,i))return;
      if(cue==='inasmuch'&&r.x[i+1]!=='as')return;
      const end=ctx.span(r,i)[1];
      const condition=verbs.find(([j])=>j>i&&j<Math.min(i+16,end));
      if(!condition)return;
      const [a,v]=condition;
      let pivot=a+1;
      while(pivot<end&&!future.has(r.x[pivot])&&r.x[pivot]!=='then')pivot++;
      if(pivot>=end||pivot-a>32||r.x.slice(a+1,pivot).some(t=>Object.values(starts).includes(t)))return;
      const outcome=verbs.find(([j])=>j>pivot&&j<Math.min(pivot+10,end));
      if(!outcome)return;
      const [b,w]=outcome;
      const negative=x=>x.some(t=>neg.has(t)||t==='cannot')?'not ':'';
      const stop=j=>j+1+Number(j+1<end&&neg.has(r.x[j+1]));
      const left=negative(r.x.slice(i,stop(a)))+label(v),right=negative(r.x.slice(pivot,stop(b)))+label(w);
      const title=label(cue)+(cue==='inasmuch'?' as ':' ')+left+' → '+right;
      add(groups,title,step(r.ref,[mark(r,[[i,stop(a)-i],[pivot,stop(b)-pivot,1]],ctx.at(r,i))],
        'Look for the condition '+quote(r,i,stop(a))+' and what follows, '+quote(r,pivot,stop(b))+'. Who is asked to do something?'));
    });
  }
  return groupResults(groups,(w,n)=>qty(n,'verse')+' with this possible link. The first highlight gives a condition. The second points to a result.');
}

const irregular=new Map(Object.entries({go:'went',come:'came',say:'said',speak:'spake spoke',take:'took',see:'saw',hear:'heard',eat:'ate',write:'wrote',make:'made',give:'gave',know:'knew',fall:'fell',send:'sent',bring:'brought',find:'found',rise:'rose',teach:'taught',read:'',begin:'began',build:'built',think:'thought',keep:'kept',lead:'led',stand:'stood',tell:'told',sing:'sang',sit:'sat',run:'ran',seek:'sought',bear:'bare bore',feel:'felt',draw:'drew',sleep:'slept',get:'got',fight:'fought',become:'became'}));
export function variants(ctx){
  const pairs={have:['hath','has'],unto:['unto','to'],who:['which','who']};
  const groups=new Map(),past=ctx.mode==='past';
  for(const r of ctx.rows){
    const x=r.x;
    const keep=(key,i,n,side)=>{
      if(!ctx.fits(r,i)||ctx.span(r,i)[1]<i+n)return;
      if(!groups.has(key))groups.set(key,[[],[]]);
      groups.get(key)[side].push(step(r.ref+' · '+x.slice(i,i+n).join(' '),[mark(r,[[i,n,side]],ctx.at(r,i))]));
    };
    if(!past){
      const [a,b]=pairs[ctx.mode];
      x.forEach((w,i)=>{if(w===a||w===b)keep(a+' / '+b,i,1,+(w===b));});
      continue;
    }
    for(const [i,v] of ctx.data[r.id][1]){
      if(!verb(r,i,v))continue;
      const w=x[i];
      if(x[i-1]==='did'&&w===v)keep(v,i-1,2,0);
      else if(!x.slice(Math.max(0,i-3),i).some(t=>/^(?:am|is|are|was|were|be|been|being|have|hath|had|has|having|did|not|never)$/.test(t))
        &&(irregular.has(v)?irregular.get(v).split(' ').includes(w):w!==v&&w.endsWith('ed')))keep(v,i,1,1);
    }
  }
  const list=[];
  for(const [key,[a,b]] of groups){
    if(past&&(!a.length||!b.length))continue;
    const words=past?['did '+key,b[0].label.split(' · ')[1]]:pairs[ctx.mode];
    const steps=[];
    for(let i=0;i<Math.max(a.length,b.length);i++)for(const seq of [a,b])if(seq[i])steps.push(seq[i]);
    const score=steps.length;
    list.push({label:words.join(' / '),score,steps,note:a.length+' vs. '+b.length+' uses',
      bars:[{label:'Uses',values:[a.length,b.length]}],legend:words,
      why:'We found '+a.length+' uses of “'+words[0]+'” and '+b.length+' of '+(past?'the simple past form.':'“'+words[1]+'”.'),
      fact:'The two forms can do different jobs. Read the surrounding words to decide whether the meaning changes.'});
  }
  return {list};
}
