import {chapterResults,chapterDetail,edgeResults,edgeMode} from '#app/core/ChapterStudy.js';
import {explainStudy,explainResult,signalEvidence,sharedRun} from '#app/core/StudyGuide.js';
import BaseModel from '#app/core/BaseModel.js';
import {corpora,corpusKey,counterpart} from '#app/core/Library.js';
import {haar,locking,landscapes} from '#app/core/Signals.js';
import {wordLabel} from '#app/core/TextIndex.js';

const modes=(...pairs)=>pairs;
const defs=[
 ['Bible echoes','Paired phrases','Find two verses that use the same two short phrases in the same order.',
  modes(['short','Up to 5 words'],['six','Up to 6 words'],['any','Any length']),
  'We look for two separate three-word phrases in the same order. Each phrase has to appear only once in the work we compare against. We skip phrases made only of very common words. To give a phrase a score, we ask how often its first word shows up and how often each word leads to the next. Harder guesses earn more points, called bits. If several pairs fit, we show the one with the highest score.'],
 ['Who acts, and for whom?','Relationships','Who did something? What did they do? Who or what did it affect?',
  modes(['named','Names & titles'],['all','Include pronouns']),
  'We use a list of names, actions and words for people or things. For example, in “Jesus blessed them” the three pieces are Jesus, bless and them. Choose “Include pronouns” to see sentences that start with words like “he” or “they” too. We count each matching verse once for each link. The same verse can have several links.'],
 ['Where a theme changes','First half vs. second half','Where does a word suddenly show up more often or start to fade away?',
  modes(['16','16 verses'],['8','8 verses'],['32','32 verses'],['64','64 verses']),
  'We count matches in the first half and the second half. We slide forward one verse and try again. A bigger difference gives a bigger score. We adjust for the length you chose and leave out ties. The same verse can be part of several results.'],
 ['Mirrors and turning points','How ideas change','Look for ideas that come back, change suddenly, or sound like another verse.',
  modes(['5','5 verses'],['7','7 verses'],['9','9 verses'],['turn','Sharp turns'],['whole','Whole chapter'],['opening','Opening patterns'],['closing','Closing patterns'],['near','Across works']),
  'A computer reads each verse and gives it a set of numbers that stand for the words and ideas it found. In a mirror, we pair the verses around the middle, then compare that score with all the ways to mix the pairs. Sharp turns compares neighbors in the same chapter. A chapter with only one verse has no pair. Whole chapter shows all the pairs in order. Opening and Closing patterns look for the same words near the start or end of different chapters. In Across works, we look for the closest match in the other work. A close match can come from similar words, ideas or both.'],
 ['Themes in step','Timing and rhythm','Do two groups of words get busy and quiet in a steady rhythm, like two people clapping?',
  modes(['16','16 verses'],['8','8 verses'],['32','32 verses'],['64','64 verses']),
  'Imagine two people clapping. They can clap together, or one can always clap just after the other. Both can keep steady time. We mark each verse where a group appears, then look for a repeating beat in each row of marks. We compare how far apart the beats are as we move along. Each group needs at least three matching verses in the passage. Some results overlap, so you may see the same verses more than once.'],
 ['Repetition and variety','Word patterns','Find repeated words, a mix of different words, or patterns in the way words fit together.',
  modes(['low','More repetition'],['high','More variety'],['mi','Word neighbors'],['halves','Compare halves']),
  'Imagine trying to guess the next word. When the same few words keep appearing, it gets easier. Bits are points for how hard the guess is. For the two pairing options we group words by kind, like “we” and “us” or “no” and “never”. We ask how much knowing the first kind helps us guess its partner. Each passage starts at a verse and stops when it reaches your word count.'],
 ['Shared wording','Reusing words','Can the computer save space by reusing parts of another verse?',
  modes(['cross','Across works'],['shuffle','Shuffle words'],['prior','Previous verse']),
  'Imagine you can write “use that part again” instead of writing out a long phrase twice. The computer tries something like this. It ignores capital letters and punctuation, then checks how much space it needs to save the verse. In Shuffle words, we mix up the words in the other verse five times. We sort the five sizes from smallest to biggest and use the middle one. Then we put the words back in order and measure again. We only test verses with at least 12 words.']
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
const unitFor=(id,m)=>({M25:'bits',M26:'verses',M27:'Haar',M28:edgeMode(m)?'shared words':m==='whole'?'largest change':m==='turn'?'distance':m==='near'?'cosine':'mirror gain',M29:'phase lock',M30:'bits',M31:'% saved'})[id];
function evidence(k,i,caption='',spans=[]){return {k,i,caption,spans};}
function groupRows(lines){
  const groups=new Map();
  for(const r of lines){
    const k=r.book;
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(r);
  }
  return groups.values();
}
function hitSet(index,q,expand,book){
  return new Set(index.search(q,'','with',expand).books.filter(b=>!book||b.name===book).flatMap(b=>b.matches.map(m=>m.row.id)));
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
    const signature=JSON.stringify([live,key,book,mode,s.depth,s.span,s.actor,s.action,limit,isSignal(id)||limit?[query,other,s.relation,s.expand,s.distance,s.speaker,s.audience]:null]);
    if(this.#cache?.signature!==signature){
      const matches=limit?new Set(index.connected(s,env.voices,key).books.flatMap(b=>b.matches.map(m=>m.row.id))):null;
      const eligible=i=>(!book||rows[i].book===book)&&(!limit||matches.has(i));
      let list=[],actors=[],actions=[],notice='';
      const push=(i,score,note,extra={})=>list.push({i,label:rows[i].ref,score:num(score),note,...extra});
      if(id==='M28'&&mode==='turn')notice='A turn needs two neighboring verses. Verse 1 has no verse before it. Try another chapter or a wider search.';
      if(id==='M28'&&['5','7','9'].includes(mode))notice='We need '+mode+' verses in one chapter, with '+((+mode-1)/2)+' on each side of the middle verse. Try a shorter mirror or a wider search.';
      if(id==='M31'&&mode==='prior')notice='We need a verse with at least 12 words and an earlier verse in the same chapter. Try a longer chapter or a wider search.';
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
        const first=hitSet(index,query,live?s.expand:true,book),last=sync?hitSet(index,other,live?s.expand:true,book):null;
        if(!first.size||sync&&!last.size)notice=sync?'Put a word or list in each box, or choose a pair from “Try a theme”. Both lists need matches in your selection.':'Enter a first word or phrase with matches in your selection.';
        else if(sync&&first.size===last.size&&[...first].every(i=>last.has(i)))notice='Choose two different searches. These terms match the same verses.';
        else for(const group of groupRows(rows.filter(r=>!book||r.book===book))){
          const x=group.map(r=>Number(first.has(r.id))),y=sync&&group.map(r=>Number(last.has(r.id)));
          const result=sync?locking(x,y,scale):haar(x,scale);
          for(const a of result){
            const end=a.i+scale*(sync?2:1),i=group[a.i].id;
            const note=sync?'Group A · '+a.left+'   ·   Group B · '+a.right:'First half · '+a.left+'     Second half · '+a.right+' '+sign(a.right-a.left);
            push(i,a.score,note,{last:group[end-1].id,counts:[a.left,a.right],degrees:a.degrees,series:[x.slice(a.i,end),...(sync?[y.slice(a.i,end)]:[])]});
          }
        }
        if(!list.length&&!notice)notice=sync?'We need three verses for each group close together, plus room on both sides. Try a different beat or search a longer book.':'No two halves have different counts here. Try fewer verses or a different word.';
      }else if(id==='M30'){
        if(this.#info?.key!==key+s.span)this.#info={key:key+s.span,values:landscapes(rows,s.span,env.lex)};
        for(const {i,last,h,mi,halves,unique} of this.#info.values)if(eligible(i)){
          push(i,mode==='mi'?mi:mode==='halves'?halves:h,unique+' distinct words',{last,unique,detail:'Entropy '+num(h)+' bits · adjacent MI '+num(mi)+' · halves MI '+num(halves)});
        }
      }else if(id==='M28'&&mode==='whole'){
        list=chapterResults(rows,env.scores[key],eligible);
        notice='We need two verses in the same chapter or section to compare them. Try a longer chapter or broaden the search.';
      }else if(id==='M28'&&edgeMode(mode)){
        list=edgeResults(rows,mode,s.depth,eligible);
        notice='No matching stretch of five words turned up here. Try more verses or a wider search.';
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
              push(i,(m[0]-m[1])/1000,'Cosine '+m[0]/1000+' · baseline '+m[1]/1000,{radius:(Number(mode)-1)/2,paired:m[0]/1000,baseline:m[1]/1000});
            }
          }else if(rows[i].x.length>=12){
            const previous=mode==='prior';
            if(previous&&prior===null)return;
            const before=mode==='shuffle'?random:base,after=previous?prior:packed;
            push(i,100*(before-after)/before,before+' → '+after+' bytes',{before,after,prior:previous,j:previous?undefined:j,
              detail:previous?'Previous verse as dictionary':'Alone '+base+' B · shuffled '+random+' B · original dictionary '+packed+' B'});
          }
        });
      }
      list.sort((a,b)=>(mode==='low'?a.score-b.score:b.score-a.score)||a.i-b.i);
      this.#cache={signature,list,actors,actions,notice};
    }
    const {list,actors,actions,notice}=this.#cache,unit=unitFor(id,mode);
    const source=r=>r.partner!=null?rows[r.partner].ref:r.j!=null?otherRows[r.j].ref:r.prior?rows[r.i-1].ref:'';
    const usingTerms=limit||isSignal(id);
    if(exporting)return [['tool','work','mode','book','query','other','unit','score','reference','through','comparison','notes','details','linked verses','scope','word forms','relation','word span','subject','action','verses at each end'],
      ...list.map(r=>[this.json.title,corpora[key],mode,book,usingTerms?query:'',usingTerms&&id!=='M27'?other:'',unit,r.score,rows[r.i].ref,r.last!=null?rows[r.last].ref:'',source(r),r.parts?.join(' / ')||r.note,r.detail||'',r.parts?r.ev.map(e=>rows[e.i].ref).join(' / '):'',
        limit?'matching verses':isSignal(id)?'independent signals':'all',usingTerms?(live?s.expand:true):'',limit?s.relation:'',id==='M30'?s.span:'',s.actor,s.action,edgeMode(mode)?s.depth:''])];
    const rank=s.rank;
    if(rank>=Math.max(1,list.length))throw Error('Invalid result');
    const r=list[rank],page=Math.floor(rank/8)*8;
    const shown=list.slice(page,page+8).map(({label,note,score,radius,last,i,parts},j)=>({
      label:last!=null&&isSignal(id)?label+' – '+rows[last].ref:label,
      note:radius?rows[i-radius].ref+' – '+rows[i+radius].ref:parts?'To or about '+note:note,score,rank:j+page
    }));
    const view={...this.getJson(),mode,metricUnit:unit,actors,actions,query,other,key,comparison:compareLabel(key),shown,total:list.length,page,
      hasNegative:list.length>0&&list.at(-1).score<0,
      chapters:mode==='whole'?list.map((a,i)=>[i,a.label]).sort((a,b)=>index.order[a[1]]-index.order[b[1]]):null,
      max:list.length?Math.max(Math.abs(list[0].score),Math.abs(list.at(-1).score),1e-8):1,
      notice:notice||'Nothing fits these choices. Try another option or choose a different book.'};
    view.guide=explainStudy(view,s);
    if(isSignal(id)&&key==='dc')view.guide.scope+=' We stop at the end of each D&C section.';
    if(!r){
      if(s.step)throw Error('Invalid evidence');
      return view;
    }
    let ev=r.ev,signal,reuse,chapter,ends;
    if(r.whole){
      chapter=chapterDetail(rows,env.scores[key],r,s.step);
      ev=[evidence(key,r.i+s.step,'Before'),evidence(key,r.i+s.step+1,'After')];
    }else if(r.matches){
      ends=r.matches.map(({a,b,n,d})=>({label:rows[a].ref+' ↔ '+rows[b].ref,words:n,position:d+1}));
      const p=r.matches[s.step];
      if(!p)throw Error('Invalid verse pair');
      ev=[evidence(key,p.a,'',[[p.start,p.n]]),evidence(key,p.b,'',[[p.t,p.n]])];
    }else if(isSignal(id)){
      signal=signalEvidence(index,r,query,other,live?s.expand:true);
      ev=signal.matches.map(({i,caption})=>evidence(key,i,caption));
    }else if(id==='M30')ev=range(r.i,r.last).map(i=>evidence(key,i));
    else if(r.radius){
      ev=[evidence(key,r.i,'Center')];
      for(let d=1;d<=r.radius;d++)ev.push(evidence(key,r.i-d,'Pair '+d+' · before'),evidence(key,r.i+d,'Pair '+d+' · after'));
    }else if(!ev)ev=r.prior?[evidence(key,r.i-1,'Previous'),evidence(key,r.i,'Selected')]:[evidence(key,r.i),evidence(second,r.j,corpora[second])];
    if(id==='M31'){
      const [a,b]=ev.map(e=>env.index(e.k).lines[e.i].x);
      const run=sharedRun(a,b);
      if(run.length>=2&&!run.identical){
        ev[0].spans=[[run.startA,run.length]];
        ev[1].spans=[[run.startB,run.length]];
      }
      reuse={...run,shuffles:mode==='shuffle'?env.scores[key][r.i][12]:null};
    }
    const paged=id==='M26'||isSignal(id);
    const steps=paged?ev.length:chapter?.pairs.length??ends?.length??0;
    if(s.step>=Math.max(steps,1))throw Error('Invalid evidence');
    const displayed=paged?ev.slice(s.step,s.step+1):ev;
    const passages=displayed.map(({k,i,caption,spans})=>{
      const idx=env.index(k);
      const row=isSignal(id)||limit&&(r.whole||mode==='turn')?idx.verse(idx.lines[i].ref,query,id!=='M27'?other:'',live?s.expand:true):idx.marked(i,spans);
      return {...row,caption,k,mark:(key==='kjv'&&k==='modern'?'modern|':'')+row.ref};
    });
    if(id==='M30'){
      const n=rows.slice(r.i,r.last+1).reduce((a,v)=>a+v.x.length,0)-s.span;
      const tail=passages.at(-1);
      if(n>0)tail.body=tail.body.slice(0,[...tail.body.matchAll(/[a-z]+/ig)].at(-n).index).trim()+' …';
    }
    const trail=id==='M28'&&!chapter&&!ends?range(Math.max(0,r.i-12),Math.min(rows.length-1,r.i+12)).filter(i=>rows[i].chapter===rows[r.i].chapter)
      .map(i=>({ref:rows[i].ref,from:rows[i].index?rows[i-1].ref:null,value:env.scores[key][i][0],xy:env.scores[key][i].slice(10,12),active:i===r.i})):null;
    view.current={...r,ev:undefined,end:r.last!=null?rows[r.last].ref:'',trail,passages,signal,reuse,chapter,ends,steps};
    view.explanation=explainResult(view,s,env.lex);
    return view;
  }
}
