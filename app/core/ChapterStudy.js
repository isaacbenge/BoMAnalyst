import {wordLabel} from '#app/core/TextIndex.js';

export const edgeMode=m=>m==='opening'||m==='closing';
const number=row=>row.ref.split(':')[1];
const pairName=(a,b)=>number(a)+' → '+number(b);

function chapters(rows){
  const all=[];
  for(const row of rows){
    if(row.index===0)all.push([]);
    all.at(-1).push(row);
  }
  return all;
}

// A transition belongs to its two endpoints. The chapter start has no incoming pair.
export function chapterResults(rows,scores,eligible){
  const list=[];
  for(const chapter of chapters(rows)){
    if(chapter.length<2||!chapter.some(row=>eligible(row.id)))continue;
    const i=chapter[0].id,last=chapter.at(-1).id;
    const values=chapter.slice(1).map(r=>scores[r.id][0]);
    if(values.some(x=>!Number.isFinite(x)||x<0))throw Error('Missing change inside '+chapter[0].chapter);
    const peak=Math.max(...values),at=values.indexOf(peak);
    const tied=values.filter(x=>x===peak).length;
    list.push({i,last,label:chapter[0].chapter,score:peak/1000,whole:true,
      note:tied>1?tied+' pairs tied for biggest change':'Biggest change · '+pairName(chapter[at],chapter[at+1]),
      detail:values.map((n,j)=>pairName(chapter[j],chapter[j+1])+' = '+n/1000).join(' / ')});
  }
  return list;
}

export function chapterDetail(rows,scores,r,step){
  const pairs=[];
  for(let i=r.i+1;i<=r.last;i++){
    const name=pairName(rows[i-1],rows[i]),score=scores[i][0]/1000;
    pairs.push({name,score,from:rows[i-1].ref,to:rows[i].ref});
  }
  const active=pairs[step];
  if(!active)throw Error('Invalid pair');
  const larger=pairs.filter(p=>p.score>active.score).length;
  const equal=pairs.filter(p=>p.score===active.score).length-1;
  return {pairs,larger,equal,active,peakStep:pairs.findIndex(p=>p.score===r.score)};
}

// Index five-word runs at the same position from each end. Extend a shared run
// once, keeping just the longest for each verse pair, including overlapping runs.
export function edgeResults(rows,mode,depth,eligible){
  const groups=chapters(rows),pairs=new Map(),opening=mode==='opening';
  for(let d=0;d<depth;d++){
    const seen=new Map();
    for(const chapter of groups){
      const b=chapter.at(opening?d:-1-d);
      if(!b)continue;
      const fresh=new Map();
      for(let t=0;t+5<=b.x.length;t++){
        const key=b.x.slice(t,t+5).join(' ');
        for(const [a,start] of seen.get(key)||[]){
          if(start&&t&&a.x[start-1]===b.x[t-1])continue;
          const id=(a.id-a.index)*rows.length+(b.id-b.index);
          let n=5;
          while(t+n<b.x.length&&a.x[start+n]===b.x[t+n])n++;
          let pair=pairs.get(id);
          if(!pair){pair={matches:[]};pairs.set(id,pair);}
          const last=pair.matches.at(-1);
          if(last?.d===d&&last.n>=n)continue;
          if(last?.d===d)pair.matches.pop();
          pair.matches.push({a:a.id,b:b.id,start,t,n,d});
        }
        if(!fresh.has(key))fresh.set(key,[]);
        fresh.get(key).push([b,t]);
      }
      // Do not let a repeated phrase within one verse match itself.
      for(const [k,spots] of fresh){
        if(!seen.has(k))seen.set(k,[]);
        seen.get(k).push(...spots);
      }
    }
  }
  const list=[];
  for(const {matches} of pairs.values()){
    const first=matches.findIndex(p=>eligible(p.a)),second=matches.findIndex(p=>eligible(p.b));
    if(first<0&&second<0)continue;
    if(first<0)for(const p of matches){
      [p.a,p.b]=[p.b,p.a];[p.start,p.t]=[p.t,p.start];
    }
    const chosen=matches[first<0?second:first];
    const score=matches.reduce((n,p)=>n+p.n,0);
    const label=rows[chosen.a].chapter+' ↔ '+rows[chosen.b].chapter;
    const quote=p=>wordLabel(rows[p.a].x.slice(p.start,p.start+p.n).join(' '));
    const note=quote(chosen).split(' ').slice(0,9).join(' ')+(chosen.n>9?'…':'');
    const detail=matches.map(p=>rows[p.a].ref+' ↔ '+rows[p.b].ref+' · '+quote(p)).join(' / ');
    if(chosen!==matches[0])matches.unshift(...matches.splice(matches.indexOf(chosen),1));
    list.push({i:chosen.a,partner:chosen.b,score,label,note,detail,matches});
  }
  return list;
}
