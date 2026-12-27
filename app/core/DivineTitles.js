// A shared reading list for the chart builder, Word explorer and verse highlights.
// The IDs are stable notebook keys. The text of each verse stays untouched.
export const titleFamilies=[
  ['christ','Jesus Christ'],['god','God'],['spirit','Holy Spirit'],['adversary','Adversary']
];
const entries=[
  ['christ','jesusChrist','Jesus Christ',['Jesus Christ','Saviour Jesus Christ','Savior Jesus Christ','Christ Jesus']],
  ['christ','jesus','Jesus',null,'“Jesus Christ” and “Christ Jesus” have their own group.'],
  ['christ','christ','Christ',null,'We leave out “Anti-Christ”. “Jesus Christ” and “Christ Jesus” have their own group.'],
  ['christ','messiah','Messiah',null,'We skip “false Messiah” and keep other uses in the same verse.'],
  ['christ','lamb','Lamb (of God)',['Lamb of God','Lamb'],'Only a capital L counts.'],
  ['christ','son','Son of God / Only Begotten',['Son of God','Son of the living God','Son of the Eternal Father','Only Begotten','Only Begotten Son','Only Begotten Son of God']],
  ['christ','redeemer','Redeemer'],
  ['christ','savior','Savior',['Saviour','Savior'],'“Savior Jesus Christ” counts once under Jesus Christ.'],
  ['christ','beloved','Beloved Son / Well Beloved',['Beloved Son','Well Beloved','Well Beloved Son'],'We look for a capital S in Son or a capitalized Well Beloved. We also include the 1830 wording in Helaman 5:47.'],
  ['god','lordGod','Lord God'],
  ['god','hosts','Lord of Hosts'],
  ['god','lord','Lord',null,'Longer titles like “Lord God” have their own groups. A lowercase “lord” may mean a human master.'],
  ['god','god','God',null,'Longer titles like “Son of God” have their own groups. This includes lowercase “god”.'],
  ['god','father','Father',null,'Only a capital F counts.'],
  ['god','eternal','Eternal Father',null,'Father must start with a capital F.'],
  ['god','holyOne','Holy One of Israel'],
  ['god','almighty','Almighty'],
  ['god','greatSpirit','Great Spirit'],
  ['god','creator','Creator'],
  ['god','jehovah','Jehovah'],
  ['god','mostHigh','Most High'],
  ['spirit','ghost','Holy Ghost'],
  ['spirit','holySpirit','Holy Spirit'],
  ['spirit','spiritOf','Spirit of the Lord / of God',['Spirit of the Lord','Spirit of God']],
  ['spirit','comforter','Comforter'],
  ['spirit','spirit','The Spirit',null,'This includes “the spirit” in lowercase. Read the verse to see whose spirit is meant.'],
  ['spirit','truth','Spirit of truth'],
  ['adversary','devil','Devil'],
  ['adversary','satan','Satan'],
  ['adversary','lucifer','Lucifer'],
  ['adversary','adversary','Adversary'],
  ['adversary','tempter','Tempter'],
  ['adversary','evilOne','Evil one'],
  // Append to preserve the numbered study selections in older notebooks.
  ['christ','israelRock','Rock / Stone of Israel',['Rock of Israel','Stone of Israel'],'Only these full phrases count. Read each passage to decide who is meant.']
];
export const titleList=entries.map(([family,id,label,forms,note=''],focus)=>({
  family,id,label,forms:forms||[label],note,focus
}));
export const titleById=new Map(titleList.map(t=>[t.id,t]));
export const titleTool={id:'titles',title:'Names and titles'};
export const titleRule='The longest matching title counts once. “Savior Jesus Christ” counts as Jesus Christ alone. We skip “Anti-Christ” and “false Messiah”. Lamb and Father need capitals. A title can mean different things in different verses.';
export function titleForQuery(text){
  const q=text.trim().toLowerCase();
  return titleList.find(t=>[t.label,...t.forms].some(f=>f.toLowerCase()===q))||titleList[0];
}
const starts=new Map();
for(const {id,forms} of titleList)for(const form of forms){
  const parts=form.toLowerCase().split(' ');
  if(!starts.has(parts[0]))starts.set(parts[0],[]);
  starts.get(parts[0]).push({id,parts});
}
for(const list of starts.values())list.sort((a,b)=>b.parts.length-a.parts.length);

function accepts(id,i,n,raw,row){
  const cap=j=>/^[A-Z]/.test(raw[j][0]);
  if(id==='lamb'||id==='father')return cap(i);
  if(id==='eternal')return cap(i+1);
  if(id==='beloved')return row.x[i+n-1]==='son'?cap(i+n-1):cap(i+1)||row.ref==='Helaman 5:47';
  if(id==='messiah'&&row.x[i-1]==='false')return false;
  if((id==='christ'||id==='jesusChrist')&&row.x[i]==='christ'&&row.x[i-1]==='anti')return false;
  return true;
}

export function indexTitles(lines){
  const result=new Map(titleList.map(t=>[t.id,new Map()]));
  for(const r of lines){
    let raw;
    for(let i=0;i<r.x.length;i++){
      const choices=starts.get(r.x[i]);
      if(!choices)continue;
      for(const {id,parts} of choices){
        const n=parts.length;
        if(!parts.every((w,j)=>r.x[i+j]===w))continue;
        // Prefer "Spirit of the Lord" over the shorter "the Spirit".
        if(id==='spirit'&&r.x[i+2]==='of'&&(r.x[i+3]==='god'||r.x[i+3]==='truth'||r.x[i+3]==='the'&&r.x[i+4]==='lord'))continue;
        raw??=[...r.body.matchAll(/[a-z]+/ig)];
        // Don't join the end of one sentence to the beginning of the next.
        const last=raw[i+n-1];
        if(n>1&&/[.;:!?]/.test(r.body.slice(raw[i].index,last.index)))continue;
        if(!accepts(id,i,n,raw,r))continue;
        const byRow=result.get(id);
        if(!byRow.has(r.id))byRow.set(r.id,[]);
        byRow.get(r.id).push([i,n]);
        i+=n-1;
        break;
      }
    }
  }
  return result;
}
