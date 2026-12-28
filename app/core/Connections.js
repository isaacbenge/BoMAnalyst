// A pair is two distinct, non-overlapping spans. An adjacent pair has gap 0.
export const distances=[0,2,5,10,20,50];
export const relations={
  with:['With','Keep verses with both.'],
  or:['Or','Keep verses with either or both.'],
  without:['Without','Keep the first and leave out the second.'],
  near:['Near','Look either way in one verse. Zero means the words touch.'],
  before:['Before','The first phrase must come before the second in the same verse.'],
  after:['After','The first phrase must come after the second in the same verse.'],
  chapter:['Same chapter','Keep each verse with the first phrase if the second appears anywhere in its chapter or section.']
};
export const audiences=[
  ['one','Thou, thee, thy or thine',/\b(thou|thee|thy|thine|thyself)\b/],
  ['many','Ye or yourselves',/\b(ye|yourselves)\b/],
  ['you','You, your or yours',/\b(you|your|yours|yourself)\b/],
  ['family','Children, sons or daughters',/\b(?:(?:o|my|ye) (?:my |beloved )?(?:son|sons|daughter|daughters|child|children))\b/],
  ['people','My people',/\b(?:o )?my people\b/],
  ['brethren','Brethren or sisters',/\b(?:brethren|sisters)\b/],
  ['israel','Israel',/\b(?:o (?:house of )?israel|ye (?:house|children) of israel)\b/],
  ['lord','Lord, God or Father',/\b(?:o (?:my |our )?(?:lord|god|father)|our father which art)\b/],
  ['prayer','Prayer in the voice data',null]
];
export function pairedSpans(left,right,relation,gap){
  if(!['near','before','after'].includes(relation))return {left,right};
  const a=new Set(),b=new Set();
  let closest=Infinity;
  for(const x of left)for(const y of right){
    const ahead=y[0]-x[0]-x[1],behind=x[0]-y[0]-y[1];
    const n=Math.max(ahead,behind);
    if(n<0||(relation==='near'?n>gap:relation==='before'?ahead<0:behind<0))continue;
    a.add(x);b.add(y);closest=Math.min(closest,n);
  }
  return {left:[...a],right:[...b],gap:closest};
}
// Test the actual speaker span containing each search term. A phrase spanning
// a boundary remains "unclear". An audience clue stays inside one voice.
export function matchingVoices(db,key,{row,left,right},relation,audience,speaker){
  const spans=db[key][row.id][0],ids=new Set();
  const selected=new Set();
  const test=audiences.find(a=>a[0]===audience);
  let cue='';
  for(const span of (relation==='or'?[...left,...right]:left)){
    const [i,n]=span;
    const part=spans.find(([a,b])=>i>=a&&i+n<=b);
    if(test){
      if(!part)continue;
      const clue=test[2]?row.x.slice(part[0],part[1]).join(' ').match(test[2])?.[0]:
        db.modes[part[3]]==='Prayer'?'prayer':'';
      if(!clue)continue;
      if(!speaker||speaker===(part[2]||-2))cue=clue;
    }
    const person=part?(part[2]||-2):-1;
    ids.add(person);
    if(!speaker||speaker===person)selected.add(span);
  }
  return {ids,cue,selected};
}
export function filterByVoice(db,key,result,{speaker=0,audience='',book=''}){
  if(!db)return result;
  const people=new Map();
  let count=0,verses=0;
  const books=result.books.map(b=>{
    let hits=0;
    const matches=[];
    for(const m of b.matches){
      const {ids,cue,selected}=matchingVoices(db,key,m,result.relation,audience,speaker);
      if(!book||b.name===book)for(const id of ids)people.set(id,(people.get(id)||0)+1);
      if(!ids.size||speaker&&!ids.has(speaker))continue;
      const weight=result.paired||speaker||audience?1:m.left.length;
      hits+=weight;
      if(!speaker&&!audience){matches.push(m);continue;}
      const left=m.left.filter(s=>selected.has(s));
      const right=result.relation==='or'?m.right.filter(s=>selected.has(s)):m.right;
      const spans=result.paired?pairedSpans(left,right,result.relation,result.distance):{left,right};
      matches.push({...m,...spans,cue});
    }
    count+=hits;verses+=matches.length;
    return {...b,matches,hits,verses:matches.length,rate:hits*10000/b.n};
  });
  return {...result,books,count,verses,rate:count*10000/result.n,people,paired:result.paired||!!speaker||!!audience};
}
