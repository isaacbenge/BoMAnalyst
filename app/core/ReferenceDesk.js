import {forms} from '#app/core/WordForms.js';

const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim();
const pageSize=10;
export const regions=[
  ['Bible lands',30.5,33,41,'Jerusalem'],
  ['Holy Land',35.15,32,4.1,'Jerusalem'],
  ['Paul’s journeys',24.6,38.6,28,'Corinth']
];
function page(items,n){
  const total=items.length,pages=Math.ceil(total/pageSize);
  const index=Math.min(Math.max(0,pages-1),Math.max(0,n||0));
  return {total,pages,index,rows:items.slice(index*pageSize,(index+1)*pageSize)};
}
export default class ReferenceDesk {
  #data;#bible;#refs;#keys;#terms;#lookup;
  constructor(data,bible,lookup){
    this.#data=data;
    this.#bible=bible;
    this.#refs=Object.keys(bible);
    this.#lookup=lookup;
    if(this.#refs.length!==data.verses.length)throw Error('Check the Bible edition for the study aids.');
  }
  snapshot({tab,query='',index=0,id,region=1,zoom=0}){
    if(tab==='dictionary'){
      const word=query.trim().toLowerCase()||'grace',dict=this.#data.webster;
      this.#keys??=Object.keys(dict).sort();
      const base=word.replace(/(eth|est|ing|ed)$/,'');
      const similar=new Set([...forms(word),base,base+'e',...this.#keys.filter(k=>k.startsWith(word.slice(0,Math.max(2,word.length-2))))]);
      const found=Object.hasOwn(dict,word);
      return {word,definition:found?dict[word]:'',similar:[...similar].filter(k=>k!==word&&Object.hasOwn(dict,k)).slice(0,12)};
    }
    if(tab==='map')return this.#map(id,query,index,region,zoom);
    const {terms,verses}=this.#data;
    if(Number.isInteger(id)&&terms[id]){
      const matches=[];
      verses.forEach((v,i)=>{if(v.includes(id))matches.push(i);});
      return {term:[...terms[id]],...this.#results(matches,index)};
    }
    const needle=query.trim()||'John 3:16';
    const number=needle.match(/^([hg])0*(\d+)([a-z]*)$/i);
    const ref=number?null:this.#lookup(needle);
    if(ref?.key&&ref.key!=='kjv')throw Error('Choose a KJV Bible verse here. Try John 3:16.');
    if(ref?.error)throw Error(ref.error);
    if(ref?.ref){
      const i=this.#refs.indexOf(ref.ref);
      const places=this.#data.places.flatMap(([name,,,,ids],id)=>ids.includes(i)?[{id,name:name.replace(/ \d+$/,'')}]:[]);
      return {ref:ref.ref,body:this.#bible[ref.ref],places,entries:verses[i].map(j=>[j,...terms[j]])};
    }
    const code=number?number[1].toUpperCase()+number[2].padStart(4,'0')+number[3].toUpperCase():'';
    this.#terms??=terms.map(([,lemma,roman,gloss])=>[lemma,roman,gloss].map(fold));
    const q=fold(needle),matches=[];
    this.#terms.forEach((values,j)=>{
      if(code?terms[j][0].startsWith(code):values.some(t=>t.includes(q)))matches.push(j);
    });
    matches.sort((a,b)=>Number(this.#terms[b].includes(q))-Number(this.#terms[a].includes(q)));
    const part=page(matches,index);
    return {...part,entries:part.rows.map(j=>[j,...terms[j]])};
  }
  #results(ids,index){
    const p=page(ids,index);
    return {...p,rows:p.rows.map(i=>({ref:this.#refs[i],body:this.#bible[this.#refs[i]]}))};
  }
  #map(id,query,index,region,zoom){
    const {places,land,lakes,rivers}=this.#data;
    const [,lon,lat,width,defaultPlace]=regions[region];
    const q=fold(query);
    const options=places.map(([name,modern,x,y,ids],i)=>({id:i,name,modern,x,y,count:ids.length,first:this.#refs[ids[0]]}));
    const selection=options.filter(p=>!q||fold(p.name+' '+p.modern).includes(q));
    if(!selection.length)return {choices:[]};
    const selected=selection.find(p=>p.id===id)||selection.find(p=>q?fold(p.name)===q:p.name===defaultPlace)||selection[0];
    const scale=760/(zoom?[0,5,1.3][zoom]:width);
    const px=x=>Math.round((380+(x-(zoom?selected.x:lon))*scale)*10)/10;
    const py=y=>Math.round((225-(y-(zoom?selected.y:lat))*scale*1.21)*10)/10;
    const inside=p=>px(p.x)>=0&&px(p.x)<=760&&py(p.y)>=0&&py(p.y)<=450;
    if(!inside(selected)&&!zoom&&region!==0)return this.#map(selected.id,query,index,0,0);
    const choices=selection.filter(p=>q||inside(p));
    const points=options.filter(inside).map(p=>({...p,x:px(p.x),y:py(p.y)})).sort((a,b)=>b.count-a.count);
    const paths=groups=>groups.filter(path=>groups===land||path.some(([x,y])=>px(x)>=-150&&px(x)<=910&&py(y)>=-120&&py(y)<=570))
      .map(path=>'M'+path.map(([x,y])=>px(x)+','+py(y)).join(' ')).join('');
    return {choices,points,selected,region,zoom,land:paths(land),lakes:paths(lakes),rivers:paths(rivers),
      ...this.#results(places[selected.id][4],index)};
  }
}
