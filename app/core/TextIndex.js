import {pairedSpans,filterByVoice} from '#app/core/Connections.js';
import {indexTitles,titleById} from '#app/core/DivineTitles.js';
import {sectionName} from '#app/core/Library.js';
import {forms} from '#app/core/WordForms.js';
export const tokens=text=>text.toLowerCase().match(/[a-z]+/g)||[];
// Capitalize familiar proper names in labels without changing the source verses.
export const wordLabel=text=>text.replace(/\b(god|lord|jesus|christ|saviour|savior|redeemer|messiah|israel|nephi|lehi|jacob|abraham|moses|alma|moroni|mormon|jerusalem|zion)\b/g,w=>w[0].toUpperCase()+w.slice(1));


export const alternatives=q=>[...new Set(q.split(',').map(v=>tokens(v).join(' ')).filter(Boolean))];
export function companions(matches,excluded,common=[]){
  const omit=new Set([...common,...tokens(excluded)]);
  const counts=new Map();
  for(const {row} of matches){
    for(const w of new Set(row.x)){
      if(!omit.has(w))counts.set(w,(counts.get(w)||0)+1);
    }
  }
  return [...counts].sort(([a,x],[b,y])=>y-x||a.localeCompare(b,'en'));
}

function compile(phrases,expand){
  const starts=new Map(),queries=[];
  for(const phrase of phrases){
    const parts=phrase.split(' ').map(t=>expand?forms(t):[t]);
    queries.push(...parts.flat());
    for(const token of parts[0]){
      if(!starts.has(token))starts.set(token,[]);
      starts.get(token).push(parts);
    }
  }
  return {starts,queries};
}
function find(x,{starts}) {
  const hits=[];
  if(starts.size===0)return hits;
  for(let i=0;i<x.length;i++){
    const choices=starts.get(x[i]);
    if(!choices)continue;
    for(const parts of choices){
      if(parts.every((set,j)=>set.includes(x[i+j]))&&!hits.some(([idx,n])=>i===idx&&n===parts.length))
        hits.push([i,parts.length]);
    }
  }
  return hits;
}
function highlight({row,left,right}){
  const marks=new Map();
  for(const [g,hits] of [left,right].entries()){
    for(const [i,n] of hits)for(let j=0;j<n;j++)if(!marks.has(i+j))marks.set(i+j,g);
  }
  const spots=[];
  let i=0;
  for (const m of row.body.matchAll(/[a-z]+/ig)){
    if(marks.has(i))spots.push([m.index,m.index+m[0].length,marks.get(i)]);
    i++;
  }
  return {ref:row.ref,body:row.body,spots};
}
// All phrase queries are confined to a single verse, even when punctuation intervenes.
export default class TextIndex {
  #books=new Map();
  #chapters=new Map();
  #last;
  #refs=new Map();
  #titles;
  titleHits(id){
    this.#titles??=indexTitles(this.lines);
    return this.#titles.get(id);
  }
  titleCounts(id,book,withRefs=false){
    const refs=[];
    let verses=0,mentions=0;
    for(const [i,spans] of this.titleHits(id)){
      const r=this.lines[i];
      if(book&&r.book!==book)continue;
      if(withRefs)refs.push(r.ref);
      verses++;mentions+=spans.length;
    }
    return {verses,mentions,refs};
  }
  lines=[];
  constructor(text) {
    for(const [ref,body] of Object.entries(text)){
      const chapter=ref.split(':')[0],book=sectionName(ref);
      if(!this.#books.has(book)) this.#books.set(book,{name:book,n:0,rows:[]});
      if(!this.#chapters.has(chapter)) this.#chapters.set(chapter,[]);
      const row={id:this.lines.length,ref,body,x:tokens(body),chapter,book,index:this.#chapters.get(chapter).length};
      this.lines.push(row);
      this.#refs.set(ref,row);
      const group=this.#books.get(book);
      group.rows.push(row);
      group.n+=row.x.length;
      this.#chapters.get(chapter).push(row);
    }
    this.order=Object.fromEntries([...this.#chapters.keys()].map((c,i)=>[c,i]));
    this.books=[...this.#books.keys()];
  }
  passage(start,end,length=Infinity,marks=[],groups=[]){
    const rows=this.#chapters.get(start.split(':')[0]);
    const first=rows.findIndex(r=>r.ref===start),last=rows.findIndex(r=>r.ref===end);
    const marked=new Set(marks);
    let p=0;
    return rows.slice(first,last+1).map(({ref,body})=>{
      const words=[...body.matchAll(/[a-z]+/ig)];
      const spots=[];
      for(const m of words) {
        const g=groups.findIndex(set=>set.includes(m[0].toLowerCase()));
        if(marked.has(p)||g>=0) spots.push([m.index,m.index+m[0].length,Math.max(0,g)]);
        p++;
      }
      const clip=words[words.length-(p-length)]?.index;
      return {ref,body:clip==null?body:body.slice(0,clip).trim()+' …',spots};
    });
  }
  line(ref){return this.#refs.get(ref);}
  verse(ref,query='',other='',expand=false,title=''){
    const row=this.#refs.get(ref);
    if(!row)throw new RangeError('Unknown verse');
    const hits=q=>find(row.x,compile(alternatives(q),expand));
    return highlight({row,left:title?(this.titleHits(title).get(row.id)||[]):hits(query),right:hits(other)});
  }
  // Keep each field separate so the same phrase can belong to both groups.
  matchedForms(ids,query,expand){
    const compiled=compile(alternatives(query),expand);
    return ids.map(id=>{
      const {x}=this.lines[id];
      return [...new Set(find(x,compiled).map(([i,n])=>x.slice(i,i+n).join(' ')))];
    });
  }
  marked(id,spans=[]){
    const row=this.lines[id];
    return highlight({row,left:spans.slice(0,1),right:spans.slice(1)});
  }
  chapter(ref,prefix,query,other,expand,title=''){
    const {chapter,book}=this.#refs.get(ref);
    const chapters=Object.keys(this.order),position=this.order[chapter];
    const first=k=>k?prefix+this.#chapters.get(k)[0].ref:'';
    const books=this.books.map(b=>[b,prefix+this.#books.get(b).rows[0].ref]);
    const choices=chapters.filter(k=>this.#chapters.get(k)[0].book===book).map(k=>[k,first(k)]);
    return {ref,chapter,book,books,choices,previous:first(chapters[position-1]),next:first(chapters[position+1]),
      lines:this.#chapters.get(chapter).map(r=>({...this.verse(r.ref,query,other,expand,title),mark:prefix+r.ref}))};
  }
  context(ref){
    const {index,chapter}=this.#refs.get(ref);
    return this.#chapters.get(chapter).slice(Math.max(0,index-1),index+2).map(r=>this.verse(r.ref));
  }
  connected(s,db,key,title='',people=false){
    const result=this.search(s.query,s.other,s.relation,s.expand,title,s.distance);
    return people||s.speaker||s.audience?filterByVoice(db,key,result,s):result;
  }
  search(query,other='',relation='with',expand=false,title='',distance=5){
    const primary=alternatives(query),secondary=alternatives(other);
    const paired=!!secondary.length;
    const key=primary.join(', '),second=secondary.join(', ');
    const titleRows=title?this.titleHits(title):null;
    if(this.#last?.title===title&&this.#last.distance===distance&&this.#last.key===key&&this.#last.second===second&&this.#last.relation===relation&&this.#last.expand===expand)return this.#last;
    const a=compile(primary,expand),b=compile(secondary,expand);
    const partners=new Map();
    if(paired&&relation==='chapter')for(const row of this.lines){
      const right=find(row.x,b);
      if(!right.length)continue;
      if(!partners.has(row.chapter))partners.set(row.chapter,[]);
      partners.get(row.chapter).push({row,right});
    }
    let count=0,n=0,verses=0;
    const books=[];
    for(const {name,n:size,rows} of this.#books.values()){
      let hits=0;
      const matches=[];
      if(a.starts.size)for(const row of rows){
        const left=titleRows?(titleRows.get(row.id)||[]):find(row.x,a);
        if(!left.length&&relation!=='or')continue;
        const right=paired?find(row.x,b):[];
        if(paired&&(relation==='with'&&!right.length || relation==='without'&&right.length))continue;
        if(!left.length&&!right.length)continue;
        const pair=paired?pairedSpans(left,right,relation,distance):{left,right};
        if(!pair.left.length&&relation!=='or')continue;
        if(paired&&relation==='chapter'){
          if(!partners.has(row.chapter))continue;
          pair.links=partners.get(row.chapter);
        }
        matches.push({row,...pair});
        // One result per verse for combined searches. Single-field results retain occurrence counts.
        hits+=paired?1:left.length;
      }
      books.push({name,n:size,hits,rate:hits*10000/size,verses:matches.length,size:rows.length,matches});
      n+=size;count+=hits;verses+=matches.length;
    }
    this.#last={key,second,relation,distance,paired,books,n,count,verses,rate:count*10000/n,expand,title,exclude:[...(title?titleById.get(title).forms:a.queries),...b.queries].join(' ')};
    return this.#last;
  }
  page(query,book,page,other='',relation='with',common=[],expand=false,ids=null,title='',provided=null){
    const result=provided||this.search(query,other,relation,expand,title);
    const hits=result.books.filter(b=>!book||book===b.name).flatMap(b=>b.matches).filter(m=>!ids||ids.has(m.row.id));
    const total=hits.length;
    const rows=hits.slice(page*8,page*8+8).map(hit=>{
      const row=highlight(hit);
      if(hit.cue)row.cue=hit.cue;
      if(hit.gap!==undefined)row.gap=hit.gap;
      if(hit.links){
        const closest=hit.links.reduce((a,b)=>Math.abs(a.row.id-hit.row.id)<=Math.abs(b.row.id-hit.row.id)?a:b);
        row.links=hit.links.map(m=>m.row.ref);
        if(closest.row.id!==hit.row.id)row.partner=highlight({...closest,left:[]});
      }
      return row;
    });
    const words=companions(hits,result.exclude,common).slice(0,16);
    const found=new Map();
    if(!title&&expand&&!result.paired&&alternatives(query).length===1)for(const {row,left} of hits)for(const [i,n] of left){
      const phrase=row.x.slice(i,i+n).join(' ');
      found.set(phrase,(found.get(phrase)||0)+1);
    }
    return {total,rows,words,found:[...found],pages:Math.ceil(total/8),paired:result.paired};
  }
}

