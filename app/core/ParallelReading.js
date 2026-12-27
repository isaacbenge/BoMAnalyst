import {counterpart,corpora} from '#app/core/Library.js';
import {mark,step,qty,listWords,rounded} from '#app/core/VoiceData.js';

// Reading selections are editorial parallels, not automatic event attributions.
const stories=[
  ['Alma’s conversion','How does Alma describe the change to each son?',
    ['bom','Mosiah 27:8-31'],['bom','Alma 36:5-24'],['bom','Alma 38:6-9']],
  ['The angel appears to Alma','Who speaks and who falls to the earth?',
    ['bom','Mosiah 27:11-19'],['bom','Alma 36:6-11'],['bom','Alma 38:7-8']],
  ['The tree and its fruit','Compare the way each vision describes the tree.',
    ['bom','1 Nephi 8:9-16'],['bom','1 Nephi 11:8-25']],
  ['The journey to the promised land','Which troubles and blessings does each account remember?',
    ['bom','1 Nephi 17:1-6'],['bom','1 Nephi 17:20-22'],['bom','Alma 37:38-45']],
  ['The people of Alma escape','Who delivers the people? Which details survive in the shorter account?',
    ['bom','Mosiah 24:8-25'],['bom','Alma 5:3-7'],['bom','Alma 36:2-3']],
  ['Lehi leaves Jerusalem','What does each speaker want the next generation to learn?',
    ['bom','1 Nephi 2:1-7'],['bom','2 Nephi 1:1-5'],['bom','Mosiah 1:4-6']],
  ['Moses and the sea','Why might a later speaker recall this rescue?',
    ['kjv','Exodus 14:21-31'],['bom','1 Nephi 17:23-27'],['bom','Mosiah 7:19-20']],
  ['The brazen serpent','What is the reader asked to do in each account?',
    ['kjv','Numbers 21:4-9'],['bom','Alma 33:19-22'],['bom','Helaman 8:14-15']],
  ['The creation','Who speaks and who carries out the work?',
    ['kjv','Genesis 1:1-10'],['pearl','Moses 2:1-10'],['pearl','Abraham 4:1-10']],
  ['The baptism of Jesus','What did the witnesses hear?',
    ['kjv','Matthew 3:13-17'],['kjv','Mark 1:9-11'],['kjv','Luke 3:21-22'],['bom','2 Nephi 31:4-13']],
  ['Feeding the multitude','Who gives the bread? What do the disciples do?',
    ['kjv','Matthew 14:13-21'],['kjv','Mark 6:30-44'],['kjv','Luke 9:10-17'],['kjv','John 6:1-14']],
  ['Paul’s conversion','Which words change when Paul tells his own story?',
    ['kjv','Acts 9:1-19'],['kjv','Acts 22:6-16'],['kjv','Acts 26:12-18']],
  ['The Aaronic Priesthood','Which words of John are repeated?',
    ['dc','D&C 13:1'],['pearl','Joseph Smith—History 1:68-72']],
  ['Preaching to the dead','How does each passage describe the people being taught?',
    ['kjv','1 Peter 3:18-20'],['dc','D&C 76:71-74'],['dc','D&C 138:18-24']]
];
const groups={
  feelings:listWords('joy sorrow sorrowful fear feared afraid glad gladness pain pains anguish peace mercy torment tormented racked happy weep wept love loved grief hope rejoice rejoiced delight'),
  names:listWords('god lord jesus christ messiah father son holy savior saviour redeemer spirit'),
  person:listWords('i me my mine we us our ours')
};
const omit=listWords('be do have shall should may would will could might can must');
export function storiesCompared(ctx){
  const list=[],{env,mode}=ctx;
  for(const [title,question,...sources] of stories){
    const accounts=sources.map(([source,range])=>{
      const k=source==='bom'?ctx.s.edition:source;
      const [prefix,ns]=range.split(':'),[a,b=a]=ns.split('-').map(Number);
      const index=env.index(k);
      const rows=index.lines.filter(r=>r.chapter===prefix&&+r.ref.split(':')[1]>=a&&+r.ref.split(':')[1]<=b);
      if(rows.length!==b-a+1)throw Error('Missing account '+range);
      const tags=new Map(),examples=new Map(),ev=[];
      let size=0,hits=0;
      for(const r of rows){
        const spots=[];
        const words=mode==='verbs'?ctx.db[k][r.id][1].filter(([,w])=>!omit.has(w)):
          r.x.map((w,i)=>[i,w]).filter(([,w])=>groups[mode].has(w));
        for(const [i,w] of words){
          spots.push([i,1]);tags.set(w,(tags.get(w)||0)+1);
          if(!examples.has(w))examples.set(w,mark(r,[[i,1]],range,k));
        }
        hits+=spots.length;size+=r.x.length;
        ev.push(mark(r,spots,range,k));
      }
      return {range,k,ev,tags,examples,size,hits,match:k===ctx.key&&rows.some(ctx.allowedRow)};
    });
    if(!accounts.some(a=>a.match))continue;
    const terms=new Set(accounts.flatMap(a=>[...a.tags.keys()]));
    const bars=[...terms].map(word=>({label:word,values:accounts.map(a=>a.tags.get(word)||0)}))
      .sort((a,b)=>Math.max(...b.values)-Math.min(...b.values)-(Math.max(...a.values)-Math.min(...a.values)));
    const n=bars.filter(t=>t.values.includes(0)).length;
    const totals=accounts.map(a=>a.range+' · '+a.hits+' in '+a.size+' words');
    const steps=accounts.map((a,i)=>step(a.range,a.ev,totals[i]+'. '+question));
    for(const bar of bars){
      bar.at=steps.length;
      const examples=accounts.map(a=>a.examples.get(bar.label)).filter(Boolean);
      steps.push(step('Compare “'+bar.label+'”',examples,'The first use of “'+bar.label+'” or a form of it in each reading where it appears. '+question));
    }
    list.push({label:title,note:accounts.map(a=>a.range).join(' · '),score:n,bars,legend:accounts.map(a=>a.range),steps,
      why:qty(n,'word')+' from this group appear in some readings and are missing from others.',
      fact:'The readings have different lengths. Compare the counts with the number of words in each one.',question,
      exported:totals});
  }
  return {list,notice:'None of the selected accounts includes this passage. Try the whole work or another search.'};
}

// A deterministic longest common subsequence keeps repeated tokens in order.
export function alignWords(a,b){
  const grid=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
    grid[i][j]=a[i]===b[j]?1+grid[i+1][j+1]:Math.max(grid[i+1][j],grid[i][j+1]);
  let i=0,j=0;
  const left=[],right=[];
  while(i<a.length||j<b.length){
    if(i<a.length&&j<b.length&&a[i]===b[j]){i++;j++;}
    else if(j===b.length||i<a.length&&grid[i+1][j]>=grid[i][j+1])left.push(i++);
    else right.push(j++);
  }
  return {left,right,shared:grid[0][0]};
}

function parallel(ref){
  const [ch,v]=ref.split(':'),space=ch.lastIndexOf(' '),book=ch.slice(0,space),c=+ch.slice(space+1);
  if(book==='3 Nephi'&&c>=12&&c<=14)return 'Matthew '+(c-7)+':'+v;
  if(book==='Matthew'&&c>=5&&c<=7)return '3 Nephi '+(c+7)+':'+v;
  if(book==='2 Nephi'&&c>=12&&c<=24)return 'Isaiah '+(c-10)+':'+v;
  if(book==='Isaiah'&&c>=2&&c<=14)return '2 Nephi '+(c+10)+':'+v;
  if(book==='Mosiah'&&c===14)return 'Isaiah 53:'+v;
  if(book==='Isaiah'&&c===53)return 'Mosiah 14:'+v;
}
export function wording(ctx){
  const list=[],other=counterpart(ctx.key),target=ctx.env.index(other).lines;
  const refs=new Map(target.map(r=>[r.ref,r]));
  for(const r of ctx.rows){
    const [,,,,j,cos]=ctx.env.scores[ctx.key][r.id];
    const paired=refs.get(parallel(r.ref));
    if(!paired&&cos<730)continue;
    const b=paired||target[j];
    const {left,right,shared}=alignWords(r.x,b.x);
    const score=rounded(200*shared/(r.x.length+b.x.length));
    if(shared<4||score<50)continue;
    const diff=left.length+right.length;
    const verbs=(k,row,x)=>ctx.db[k][row.id][1].filter(([pos])=>x.includes(pos)).map(([pos])=>row.x[pos]);
    const changed=[...verbs(ctx.key,r,left),...verbs(other,b,right)];
    if(ctx.mode==='same'?diff:!diff||ctx.mode==='verbs'&&!changed.length)continue;
    const ev=[mark(r,left.map(i=>[i,1]),corpora[ctx.key]),mark(b,right.map(i=>[i,1,1]),corpora[other],other)];
    const note=changed.length?'Verb forms · '+changed.slice(0,6).join(', '):qty(shared,'shared word');
    const why=diff?qty(shared,'word')+' line up in order. The highlights show what is left over on each side.':'The words match in order after we set aside capital letters and punctuation.';
    list.push({label:r.ref+' ↔ '+b.ref,note,score,steps:[step(r.ref,ev)],
      bars:[{label:'In order',values:[shared,shared]},{label:'Left over',values:[left.length,right.length]}],legend:[r.ref,b.ref],
      why,fact:(paired?'We tried this pair by chapter and verse.':'The computer suggested this pair.')+' Counting both verses, '+2*shared+' of '+(r.x.length+b.x.length)+' words fit into pairs.',
      exported:[r.ref,b.ref,left.map(i=>r.x[i]).join(' '),right.map(i=>b.x[i]).join(' ')]});
  }
  return {list,notice:'No pair met the word match rule here. Try another mode, a longer passage or a wider search.'};
}
