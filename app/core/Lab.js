import BaseModel from '#app/core/BaseModel.js';
import {corpora,corpusKey,counterpart} from '#app/core/Library.js';
import {haar,locking,landscapes} from '#app/core/Signals.js';
import {wordLabel} from '#app/core/TextIndex.js';

const modes=(...pairs)=>pairs;
const defs=[
 ['Bible echoes','Paired phrases','Find two rare phrases in the same order. Do the passages describe a similar situation?',
  modes(['short','Up to 5 words'],['six','Up to 6 words'],['any','Any length']),
  'The limit applies to the longest uninterrupted match. Two non-overlapping three-word phrases must each occur just once within verses of the comparison work. Each contains a word outside the common list. We rank the rarest qualifying pair by the sum of its first-order Markov surprisals in bits. The model estimates each triple from its first word and two word transitions in the comparison text. Longer matches can split into multiple triples. This score is descriptive, without a significance test.'],
 ['Who acts, and for whom?','Relationships','Follow a person or title through an action to its recipient or object. Read the verse to decide who the words refer to.',
  modes(['named','Names & titles'],['all','Include pronouns']),
  'A rule-based search links an explicit subject, a nearby verb and an object or addressee in one verse. It recognizes a limited vocabulary, groups verb forms and allows an auxiliary or preposition. The three-part links form a hypergraph. Counts use distinct verses for each link. Pronouns remain unresolved. Check for missed subjects, ambiguous roles and quotations.'],
 ['Where a theme changes','Wavelets','Where does a word enter or leave the discussion? Compare the two halves of each span at several scales.',
  modes(['16','16 verses'],['8','8 verses'],['32','32 verses'],['64','64 verses']),
  'A sliding Haar wavelet counts verses containing the first search in each half. Rank by the absolute difference divided by the square root of the span. Each verse counts once. Ties between halves are omitted. Windows stay inside a book, with D&C treated as one work unless filtered to a section.'],
 ['Mirrors and turning points','Semantic movement','Read outwards from the center. Do the paired verses return to the same ideas in reverse order?',
  modes(['5','5 verses'],['7','7 verses'],['9','9 verses'],['turn','Sharp turns'],['near','Across works']),
  'MiniLM encodes each verse as a normalized vector. A mirror compares the two sides in reverse order using mean cosine similarity, then subtracts the mean across all possible pairings between sides. The center is excluded. A turn is one minus the similarity of consecutive verses. Both stay within chapters. The path is a two-dimensional principal component projection fitted within the chapter. All scores use 384 dimensions. Across works finds the nearest comparison verse. Familiar wording and model training can influence every score. A high score alone cannot establish intentional structure.'],
 ['Themes in step','Phase synchronization','Where do two ideas rise and fall with a consistent rhythm? A stable offset can include opposite peaks.',
  modes(['16','16 verses'],['8','8 verses'],['32','32 verses'],['64','64 verses']),
  'Each search becomes its own sequence of verses with or without a match. A complex Morlet wavelet estimates phase at the selected period. Phase-locking value is the magnitude of the average unit phase difference over two periods, stepping by a quarter period. One means a stable difference. Zero degrees means aligned peaks. Require three hits per theme and valid phases for at least 75% of the span. Sparse or repeated language can inflate scores. This does not establish causation.'],
 ['Repetition and variety','Entropy & information','Where does the language become more repetitive? Compare word variety with predictability between adjacent word groups.',
  modes(['low','Low entropy'],['high','High entropy'],['mi','Adjacent MI'],['halves','Two halves MI']),
  'Word entropy in bits measures the distribution of word frequencies. Low values favor repetition. Mutual information (MI) compares neighbors or compares corresponding positions in the first and second half of the window. Tokens are classified as first, second, third person, connective, negative, auxiliary, other common or remaining word, in that priority. Each window starts at a verse and stays in one book. The final verse can be partial. Compare like lengths because small samples bias these estimates.'],
 ['Shared wording','Compression','How much shorter can a verse be encoded if the compressor has already seen another passage?',
  modes(['cross','Across works'],['shuffle','Beyond shuffle'],['prior','Previous verse']),
  'Each lowercased, space-separated verse is compressed with raw DEFLATE level 9, first alone and then using the comparison verse as a dictionary. Across works uses the nearest MiniLM verse. Beyond shuffle compares that dictionary with the median of five seeded word-order shuffles of the same verse. Previous verse stays in the chapter. Rank by bytes saved as a percentage of the baseline. Only targets with at least 12 words are included. Short passages and spelling affect compression.']
];
export const labDefs=defs.map(([title,unit,summary,modes,method],i)=>({id:'M'+(25+i),type:'lab',title,unit,ref:unit,summary,modes,method}));
export const tools=labDefs.map(({id,title})=>({id,title}));
export const themes=[['Faith and hope','faith','hope'],['Christ and God','Christ','God'],['Mercy and justice','mercy','justice'],['Light and truth','light','truth'],['Repentance and baptism','repent, repentance','baptism, baptized'],['Pride and destruction','pride, proud','destruction, destroyed']];
export const isSignal=id=>id==='M27'||id==='M29';
const num=x=>+x.toFixed(4);
const range=(i,j)=>Array.from({length:j-i+1},(_,k)=>i+k);
const sign=x=>x>0?'↑':x<0?'↓':'';
const compareLabel=k=>k==='kjv'?'Modern Book of Mormon':'KJV';
const names=w=>wordLabel(w).replace(/^\w/,c=>c.toUpperCase());
const unitFor=(id,m)=>({M25:'bits',M26:'verses',M27:'Haar',M28:m==='turn'?'distance':m==='near'?'cosine':'mirror gain',M29:'phase lock',M30:'bits',M31:'% saved'})[id];
function evidence(k,i,caption='',spans=[]){return {k,i,caption,spans};}
function groupRows(lines,work){
  const groups=new Map();
  for(const r of lines){
    const k=work==='dc'?'dc':r.book;
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(r);
  }
  return groups.values();
}
function hitSet(index,q,expand){
  return new Set(index.search(q,'','with',expand).books.flatMap(b=>b.matches.map(m=>m.row.id)));
}
// Lightweight score records stay inside the warehouse. Only the selected passages leave it.
export class LabStudy extends BaseModel {
  static modelType='lab';
  label(){const {id,title,ref}=this.json;return {id,title,ref};}
  #cache;
  #info;
  run(s,env,exporting=false){
    const {id,modes}=this.json,live=s.tab==='search';
    const key=live?corpusKey(s):s.edition, mode=s.mode||modes[0][0];
    if(!modes.some(m=>m[0]===mode))throw Error('Invalid tool mode');
    const index=env.index(key),rows=index.lines,second=counterpart(key),otherRows=env.index(second).lines;
    const book=live?s.book:'',limit=live&&s.onlyHits&&!isSignal(id);
    const query=live?s.query:themes[s.theme][1],other=live?s.other:themes[s.theme][2];
    const signature=JSON.stringify([live,key,book,mode,s.span,s.actor,s.action,limit,isSignal(id)||limit?[query,other,s.relation,s.expand]:null]);
    if(this.#cache?.signature!==signature){
      const matches=limit?new Set(index.search(query,other,s.relation,s.expand).books.flatMap(b=>b.matches.map(m=>m.row.id))):null;
      const eligible=i=>(!book||rows[i].book===book)&&(!limit||matches.has(i));
      let list=[],actors=[],actions=[],notice='';
      const push=(i,score,note,extra={})=>list.push({i,label:rows[i].ref,score:num(score),note,...extra});
      if(id==='M25'){
        for(const [i,j,n,bits,p,q,r,t] of env.lab.echoes[key]){
          if(!eligible(i)||n>({short:5,six:6,any:Infinity})[mode])continue;
          const w=rows[i].x,phrases=[p,r].map(a=>w.slice(a,a+3).join(' '));
          push(i,bits,phrases.join('  ·  '),{j,phrases,n,detail:'Longest continuous match · '+n+' words',ev:[evidence(key,i,'',[[p,3],[r,3]]),evidence(second,j,'',[[q,3],[t,3]])]});
        }
      }else if(id==='M26'){
        const edges=new Map(),as=new Set(),verbs=new Set();
        for(const [i,p,v,t,last,verb] of env.lab.events[key]){
          if(!eligible(i))continue;
          const w=rows[i].x,a=w[p],target=w.slice(t,last+1).join(' ');
          if(mode==='named'&&['he','they','i','we'].includes(a))continue;
          as.add(a);
          if(s.actor&&s.actor!==a)continue;
          verbs.add(verb);
          if(s.action&&s.action!==verb)continue;
          const k=[a,verb,target].join('|');
          if(!edges.has(k))edges.set(k,{i,parts:[names(a),verb,target],label:names(a)+' → '+verb,note:target,ev:[],score:0});
          const edge=edges.get(k);
          if(edge.ev.at(-1)?.i!==i){
            edge.ev.push(evidence(key,i,'',[[p,1],[v,1],[t,last-t+1]]));edge.score++;
          }
        }
        list=[...edges.values()];actors=[...as].sort();actions=[...verbs].sort();
      }else if(isSignal(id)){
        const sync=id==='M29',scale=+mode;
        const first=hitSet(index,query,live?s.expand:true),last=sync?hitSet(index,other,live?s.expand:true):null;
        if(!first.size||sync&&!last.size)notice=sync?'Enter two search terms with matches, or try a pair below.':'Enter a first word or phrase with matches.';
        else if(sync&&first.size===last.size&&[...first].every(i=>last.has(i)))notice='Choose two different searches. These terms match the same verses.';
        else for(const group of groupRows(rows.filter(r=>!book||r.book===book),key)){
          const x=group.map(r=>Number(first.has(r.id))),y=sync&&group.map(r=>Number(last.has(r.id)));
          const result=sync?locking(x,y,scale):haar(x,scale);
          for(const a of result){
            const end=a.i+scale*(sync?2:1),i=group[a.i].id;
            const note=sync?a.left+' + '+a.right+' hits · '+a.degrees+'°':a.left+' → '+a.right+' verses '+sign(a.right-a.left);
            push(i,a.score,note,{last:group[end-1].id,counts:[a.left,a.right],degrees:a.degrees,series:[x.slice(a.i,end),...(sync?[y.slice(a.i,end)]:[])]});
          }
        }
        if(!list.length&&!notice)notice=sync?'Too few nearby matches. Try a longer period, broader words or a larger book.':'No changes at this scale. Try a shorter span or a different term.';
      }else if(id==='M30'){
        if(this.#info?.key!==key+s.span)this.#info={key:key+s.span,values:landscapes(rows,s.span,env.lex)};
        for(const {i,last,h,mi,halves,unique} of this.#info.values)if(eligible(i)){
          push(i,mode==='mi'?mi:mode==='halves'?halves:h,unique+' distinct words',{last,detail:'Entropy '+num(h)+' bits · adjacent MI '+num(mi)+' · halves MI '+num(halves)});
        }
      }else{
        env.scores[key].forEach((r,i)=>{
          if(!eligible(i))return;
          const [change,m5,m7,m9,j,cos,base,packed,random,prior]=r;
          if(id==='M28'){
            if(mode==='turn'){
              if(change!==null)push(i,change/1000,'From '+rows[i-1].ref,{prior:true});
            }else if(mode==='near'){
              push(i,cos/1000,otherRows[j].ref,{j});
            }else{
              const m=({5:m5,7:m7,9:m9})[mode];
              if(!m)return;
              push(i,(m[0]-m[1])/1000,'Cosine '+m[0]/1000+' · baseline '+m[1]/1000,{radius:(Number(mode)-1)/2});
            }
          }else if(rows[i].x.length>=12){
            const previous=mode==='prior';
            if(previous&&prior===null)return;
            const before=mode==='shuffle'?random:base,after=previous?prior:packed;
            push(i,100*(before-after)/before,before+' → '+after+' bytes',{prior:previous,j:previous?undefined:j,
              detail:previous?'Previous verse as dictionary':'Alone '+base+' B · shuffled '+random+' B · original dictionary '+packed+' B'});
          }
        });
      }
      list.sort((a,b)=>(mode==='low'?a.score-b.score:b.score-a.score)||a.i-b.i);
      this.#cache={signature,list,actors,actions,notice};
    }
    const {list,actors,actions,notice}=this.#cache,unit=unitFor(id,mode);
    const source=r=>r.j!=null?otherRows[r.j].ref:r.prior?rows[r.i-1].ref:'';
    const usingTerms=limit||isSignal(id);
    if(exporting)return [['tool','work','mode','book','query','other','unit','score','reference','through','comparison','notes','details','linked verses','scope','word forms','relation','word span','subject','action'],
      ...list.map(r=>[this.json.title,corpora[key],mode,book,usingTerms?query:'',usingTerms&&id!=='M27'?other:'',unit,r.score,rows[r.i].ref,r.last!=null?rows[r.last].ref:'',source(r),r.parts?.join(' / ')||r.note,r.detail||'',r.parts?r.ev.map(e=>rows[e.i].ref).join(' / '):'',
        limit?'matching verses':isSignal(id)?'independent signals':'all',usingTerms?(live?s.expand:true):'',limit?s.relation:'',id==='M30'?s.span:'',s.actor,s.action])];
    const rank=s.rank;
    if(rank>=Math.max(1,list.length))throw Error('Invalid result');
    const r=list[rank],page=Math.floor(rank/8)*8;
    const shown=list.slice(page,page+8).map(({label,note,score},i)=>({label,note,score,rank:i+page}));
    const view={...this.getJson(),mode,metricUnit:unit,actors,actions,query,other,key,comparison:compareLabel(key),shown,total:list.length,page,
      max:list.length?Math.max(Math.abs(list[0].score),Math.abs(list.at(-1).score),1e-8):1,
      notice:notice||'No qualifying passages here. Try another filter or choose a different book.'};
    if(!r)return view;
    let ev=r.ev;
    if(isSignal(id)){
      ev=range(r.i,r.last).map((i,j)=>evidence(key,i,r.series.length===1?(j<r.series[0].length/2?'First half':'Second half'):r.series[0][j]&&r.series[1][j]?'Both':r.series[0][j]?'First search':'Second search'))
        .filter((e,j)=>r.series.some(seq=>seq[j]));
    }else if(id==='M30')ev=range(r.i,r.last).map(i=>evidence(key,i));
    else if(r.radius){
      ev=[evidence(key,r.i,'Center')];
      for(let d=1;d<=r.radius;d++)ev.push(evidence(key,r.i-d,'Pair '+d+' · before'),evidence(key,r.i+d,'Pair '+d+' · after'));
    }else if(!ev)ev=r.prior?[evidence(key,r.i-1,'Previous'),evidence(key,r.i,'Selected')]:[evidence(key,r.i),evidence(second,r.j,corpora[second])];
    if(s.step>=ev.length)throw Error('Invalid evidence');
    const paged=id==='M26'||isSignal(id);
    const displayed=paged?ev.slice(s.step,s.step+1):ev;
    const passages=displayed.map(({k,i,caption,spans})=>{
      const idx=env.index(k);
      const row=isSignal(id)?idx.verse(idx.lines[i].ref,query,id==='M29'?other:'',live?s.expand:true):idx.marked(i,spans);
      return {...row,caption,k,mark:(key==='kjv'&&k==='modern'?'modern|':'')+row.ref};
    });
    if(id==='M30'){
      const n=rows.slice(r.i,r.last+1).reduce((a,v)=>a+v.x.length,0)-s.span;
      const tail=passages.at(-1);
      if(n>0)tail.body=tail.body.slice(0,[...tail.body.matchAll(/[a-z]+/ig)].at(-n).index).trim()+' …';
    }
    const trail=id==='M28'?range(Math.max(0,r.i-12),Math.min(rows.length-1,r.i+12)).filter(i=>rows[i].chapter===rows[r.i].chapter)
      .map(i=>({ref:rows[i].ref,value:env.scores[key][i][0],xy:env.scores[key][i].slice(10),active:i===r.i})):null;
    return {...view,current:{...r,ev:undefined,end:r.last!=null?rows[r.last].ref:'',trail,passages,steps:paged?ev.length:0}};
  }
}
