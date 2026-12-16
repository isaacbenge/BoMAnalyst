import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {tokens} from '#app/core/TextIndex.js';
import {corpora} from '#app/core/Library.js';

const add=(map,k)=>map.set(k,(map.get(k)||0)+1);
const increment=(map,k)=>{if(!map.has(k))map.set(k,[]);return map.get(k);};

// Find independent, ordered three-word matches. Allow only one occurrence in the target text.
export function echoIndex(target,common){
  const single=new Map(),pairs=new Map(),unique=new Map();
  let n=0;
  const stop=new Set(common);
  function triples(words,accept){
    for(let i=0;i<words.length-2;i++){
      const gram=words.slice(i,i+3);
      if(!gram.every(t=>stop.has(t)))accept(gram.join(' '),i);
    }
  }
  target.forEach((w,j)=>{
    n+=w.length;
    w.forEach((t,i)=>{add(single,t);if(i)add(pairs,w[i-1]+' '+t);});
    triples(w,(g,i)=>unique.set(g,unique.has(g)?null:[j,i]));
  });
  const bits=g=>{
    const [a,b,c]=g.split(' ');
    return -Math.log2(single.get(a)/n*pairs.get(a+' '+b)/single.get(a)*pairs.get(b+' '+c)/single.get(b));
  };
  return source=>{
    const found=[];
    source.forEach((words,i)=>{
      const byTarget=new Map();
      triples(words,(g,p)=>{
        const t=unique.get(g);
        if(t)increment(byTarget,t[0]).push([p,t[1],g]);
      });
      for(const [j,all] of byTarget){
        if(all.length<2)continue;
        let best=null,longest=0;
        const other=target[j];
        for(const [p,q,a] of all){
          for(const [r,s,b] of all)if(r>=p+3&&s>=q+3){
            const score=bits(a)+bits(b);
            if(!best||score>best[0])best=[score,p,q,r,s];
          }
        }
        if(!best)continue;
        for(let p=0;p<words.length;p++)for(let q=0;q<other.length;q++)if(words[p]===other[q]){
          let length=1;
          while(p+length<words.length&&words[p+length]===other[q+length])length++;
          longest=Math.max(length,longest);
        }
        const [score,p,q,r,s]=best;
        found.push([i,j,longest,+score.toFixed(2),p,q,r,s]);
      }
    });
    return found;
  };
}

// Extract local clauses with explicit roles. Never infer antecedents for pronouns.
const actions=[
 'speak spake spoke speaketh speaks spoken', 'say said saith sayeth', 'teach taught teacheth',
 'give gave given giveth', 'send sent sendeth', 'hear heard heareth','call called calleth',
 'bless blessed blesseth','deliver delivered delivereth','lead led leadeth','make made maketh',
 'heal healed healeth','love loved loveth','forgive forgave forgiveth forgiven','create created',
 'command commanded commandeth','redeem redeemed redeemeth','save saved saveth',
 'answer answered answereth','visit visited','show shew showed shewed shown shewn','appear appeared',
 'comfort comforted','warn warned','tell told','ask asked','promise promised','judge judged judgeth',
 'pray prayed','bring brought bringeth','give gave','instruct instructed','reveal revealed',
 'know knew knoweth','remember remembered','take took taken taketh','choose chose chosen',
 'gather gathered','come came cometh','see saw seen seeth','baptize baptized baptizeth'
];
const verbs=new Map(actions.flatMap(a=>a.split(' ').map(t=>[t,a.split(' ')[0]])));
const actor=/^(?:jesus|christ|lord|father|god|spirit|savior|saviour|redeemer|messiah|angel|son|moses|nephi|alma|moroni|abraham|jacob|lehi|peter|paul|john|david|joseph|samuel|isaiah|adam|i|we|he|they)$/;
const pronoun=/^(?:him|her|it|me|us|you|thee|them|himself|themselves|all|one|men|man|children|people|god|jesus|christ|moses|abraham|peter|john|nephi|alma|adam|joseph|jacob|david|israel|noah|pharaoh|paul|saul|samuel|solomon|aaron|mary|simon|zion|judah|jerusalem|jacob|isaac|joshua|lehi|moroni|saints|repentance|life|faith|peace|truth|light|angels|sin|sinners|sins|wisdom|grace|power|mercy|water|bread|knowledge|commandments|thanks|glory|counsel|judgment|salvation|commandment|authority)$/;
const noun=/^(?:servants?|disciples?|sons?|daughters?|people|children|church|earth|world|men|man|brother|brothers|brethren|wives|wife|heart|hands?|fathers?|mother|sheep|voice|prophets?|saints?|wicked|poor|sick|multitude|princes|angels?|king|lord|god|spirit|gospel|word|commandments?|law|heavens?|life|truth|light|sins?|power|land|soul|sick|dead|enemies|house|gift|things|works?|name|kingdom|seed|law|nation|grace|apostles|covenant|city|kings|priest|sabbath|temple)$/;
const directed=new Set(['say','speak','appear','pray','come']);
export function roles(rows){
  const events=[];
  rows.forEach((w,i)=>{
    for(let p=0;p<w.length-2;p++){
      if(!actor.test(w[p]))continue;
      let v=p+1;
      if(/^(?:did|hath|has|shall|will|doth|can|should|would|may|must|had|also)$/.test(w[v]))v++;
      const action=verbs.get(w[v]);
      if(!action)continue;
      let t=v+1;
      if(/^(?:unto|to|upon|against|with)$/.test(w[t]))t++;
      else if(directed.has(action))continue;
      const first=t;
      if(/^(?:the|his|an|a|our|my|their|thy|your|this|these|that|all)$/.test(w[t])&&noun.test(w[t+1]))t++;
      else if(!pronoun.test(w[t]))continue;
      events.push([i,p,v,first,t,action]);
    }
  });
  return events;
}
export function buildLab(common){
  const scores=JSON.parse(readFileSync('data/semantic.json'));
  const rows={},events={},echoes={};
  for(const key of Object.keys(corpora)){
    const data=readFileSync('data/'+key+'.json');
    if(createHash('sha256').update(data).digest('hex')!==scores.sha[key])throw Error('Recompute tools/semantic.py for '+key);
    rows[key]=Object.values(JSON.parse(data)).map(tokens);
    if(rows[key].length!==scores[key].length)throw Error('Misaligned semantic evidence');
    events[key]=roles(rows[key]);
  }
  const kjv=echoIndex(rows.kjv,common);
  for(const key of Object.keys(rows)){
    echoes[key]=(key==='kjv'?echoIndex(rows.modern,common):kjv)(rows[key]);
    console.log(key,'roles',events[key].length,'echoes',echoes[key].length,'short',echoes[key].filter(x=>x[2]<=5).length);
  }
  writeFileSync('data/lab.json',JSON.stringify({events,echoes}));
}
