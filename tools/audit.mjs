// Check the published rows against the source text independently of the Python generator.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import TextIndex,{tokens} from '#app/core/TextIndex.js';
import {chapterResults,edgeResults} from '#app/core/ChapterStudy.js';
import {sharedRun} from '#app/core/StudyGuide.js';
import {wordClasses} from '#app/core/Signals.js';

const read=k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'));
const {records,lex}=read('atlas');
const sets=Object.fromEntries(Object.entries(lex).map(([key,words])=>[key,new Set(words)]));
const {first,second,neg,aux,links,common}=sets;

function windowCount(x,metric){
  const where=new Map();
  for(const [i,w] of x.entries()){
    if(!where.has(w))where.set(w,[]);
    where.get(w).push(i);
  }
  const third=x.length/3;
  const runs=a=>a.filter((n,i)=>!i||n!==a[i-1]).length;
  switch(metric){
    case 'chains':return x.filter((w,i)=>links.has(w)&&links.has(x[i+1])).length;
    case 'neg':return x.filter(w=>neg.has(w)).length;
    case 'aux':return x.filter(w=>aux.has(w)).length;
    case 'reach':return [...where].filter(([w,p])=>!common.has(w)&&p[0]<third&&p.at(-1)>=2*third&&!p.some(i=>i>=third&&i<2*third)).length;
    case 'pronoun':return runs(x.filter(w=>first.has(w)||second.has(w)).map(w=>first.has(w)));
    case 'doubles':return [...where.values()].filter(p=>p.length===2).length;
    case 'number':return runs(x.filter(w=>first.has(w)).map(w=>['i','me','my','mine'].includes(w)));
    case 'links':return [...where.keys()].filter(w=>links.has(w)).length;
    case 'ticks':return [...where.values()].reduce((n,p)=>n+p.filter((v,i)=>v*2===p[i-1]+p[i+1]).length,0);
    default:throw Error(metric);
  }
}

function chapters(key){
  const all=new Map();
  for(const [ref,body] of Object.entries(read(key))){
    const k=ref.split(':')[0];
    if(!all.has(k))all.set(k,{words:[],refs:[]});
    const c=all.get(k),x=tokens(body);
    c.words.push(...x);c.refs.push(...x.map(()=>ref));
  }
  return all;
}

test('M01–M09 · recount every published chapter window, including zero scores and KJV controls',()=>{
  for(const key of ['1830','modern','kjv']){
    const index=new TextIndex(read(key));
    for(const rec of records.slice(0,9))for(const width of [90,120,150]){
      const {rows}=rec.results[key+width];
      for(const [score,ch,a,b,marks] of rows){
        const id=rec.id+' '+key+' '+a;
        assert(a.startsWith(ch+':')&&b.startsWith(ch+':'),id);
        const p=index.passage(a,b,width,marks);
        assert(p.every(r=>r.spots.every(([lo,hi])=>lo>=0&&lo<hi&&hi<=r.body.length)),id);
        const x=p.flatMap(r=>tokens(r.body));
        assert.equal(x.length,width,id);
        assert.equal(windowCount(x,rec.metric),score,id);
        assert.equal(p.flatMap(r=>r.spots).length,marks.length,id);
      }
    }
  }
});

test('M10–M12 · check references, shared phrases and first and last 300 words',()=>{
  const kjv=chapters('kjv'),classes=wordClasses(lex);
  const labels=['1st','2nd','3rd','link','neg','verb','other','rest'];
  const pairs=words=>{
    const xs=words.map(w=>labels[classes.get(w)??7]),counts=new Map();
    for(let i=1;i<xs.length;i++){
      const key=xs[i-1]+' → '+xs[i];
      counts.set(key,(counts.get(key)||0)+1);
    }
    return counts;
  };
  const has=(book,ref,phrase)=>{
    const a=book.get(ref.split(':')[0]);
    const start=a.refs.indexOf(ref);
    assert(start>=0,ref);
    for(let j=start;a.refs[j]===ref;j++)if(a.words.slice(j,j+8).join(' ')===phrase)return true;
    return false;
  };
  for(const key of ['1830','modern','kjv']){
    const source=key==='kjv'?kjv:chapters(key);
    for(const [n,[a,b],matches] of records[9].results[key]?.rows||[]){
      assert.equal(n,matches.length);
      for(const [i,j,u,v,g] of matches)for(const [ch,pos,ref] of [[a,i,u],[b,j,v]]){
        const block=source.get(ch);
        assert.equal(block.refs[pos],ref);
        assert.equal(block.words.slice(pos,pos+3).join(' '),g);
      }
    }
    for(const [score,ch,detail] of records[10].results[key].rows){
      const x=source.get(ch).words;
      assert(x.length>=600);
      const start=pairs(x.slice(0,300)),end=pairs(x.slice(-300));
      let sum=0;
      for(const [k,a,b] of detail){
        assert.equal(start.get(k)||0,a,ch);assert.equal(end.get(k)||0,b,ch);
        for(const n of [a,b])if(n)sum+=n*Math.log2(2*n/(a+b))/598;
      }
      assert(Math.abs(score-sum)<1e-6,ch);
    }
    for(const [n,ch,detail] of records[11].results[key].rows){
      assert.equal(n,Object.keys(detail).length);
      for(const [book,[ref,g,k]] of Object.entries(detail)){
        assert.equal(ref.split(':')[0],ch);
        assert.equal(k.slice(0,k.lastIndexOf(' ')),book);
        assert(has(source,ref,g)&&has(kjv,k,g),ref);
      }
    }
  }
});

test('All works · every turn, previous verse, mirror and edge pair respects its chapter',()=>{
  const data=read('semantic');
  for(const key of ['1830','modern','dc','pearl','kjv']){
    const index=new TextIndex(read(key)),rows=index.lines,scores=data[key];
    const list=chapterResults(rows,scores,()=>true);
    assert.equal(list.reduce((n,r)=>n+r.last-r.i,0),rows.length-Object.keys(index.order).length);
    for(const [i,r] of rows.entries()){
      const values=scores[i];
      for(const j of [0,9])assert.equal(values[j]===null,r.index===0,r.ref);
      for(const d of [2,3,4]){
        const fits=rows[i-d]?.chapter===r.chapter&&rows[i+d]?.chapter===r.chapter;
        assert.equal(Array.isArray(values[d-1]),fits,r.ref);
      }
    }
    for(const mode of ['opening','closing']){
      const pairs=edgeResults(rows,mode,5,()=>true);
      const seen=new Set();
      for(const pair of pairs){
        assert(!seen.has(pair.label));seen.add(pair.label);
        let score=0;
        for(const {a,b,start,t,n,d} of pair.matches){
          const A=rows[a],B=rows[b];
          assert(A.chapter!==B.chapter&&d<5&&n>=5);
          for(const v of [A,B]){
            if(mode==='opening')assert.equal(v.index,d);
            else assert(rows[v.id+d].chapter===v.chapter&&rows[v.id+d+1]?.chapter!==v.chapter);
          }
          assert.equal(A.x.slice(start,start+n).join(' '),B.x.slice(t,t+n).join(' '));
          assert.equal(sharedRun(A.x,B.x).length,n);
          score+=n;
        }
        assert.equal(pair.score,score);
      }
    }
  }
});
