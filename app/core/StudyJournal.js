import BaseModel from '#app/core/BaseModel.js';
import {guideById} from '#app/core/GuideLibrary.js';

export const colors={sand:'Gold',clay:'Rose',sky:'Blue',iris:'Purple'};
const fail=()=>{throw Error('Check the notes and collections in this backup.');};
const collectionName=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=64;
function entry({mark,note,color,collections},locate){
  if(typeof mark!=='string'||!locate(mark)||typeof note!=='string'||note.length>12000||
     !(color===''||Object.hasOwn(colors,color)&&typeof color==='string')||
     !Array.isArray(collections)||!collections.every(collectionName)||new Set(collections).size!==collections.length)fail();
  return {mark,note,color,collections:[...collections]};
}
export default class StudyJournal extends BaseModel {
  static modelType='studyJournal';
  constructor(json){
    super({id:'personal',...json},{entries:[],findings:[],trails:[],place:'',finished:[]});
  }
  validate(locate,hydrateTrail,hydrateFinding){
    const j=this.json;
    if(j.id!=='personal'||j.schemaVersion!==1||typeof j.place!=='string'||j.place&&!locate(j.place)||
      !Array.isArray(j.entries)||!Array.isArray(j.finished)||!j.finished.every(id=>guideById.has(id))||
      new Set(j.finished).size!==j.finished.length)fail();
    if(!Array.isArray(j.findings)||!Array.isArray(j.trails))fail();
    j.findings=j.findings.map(f=>{
      if(f?.type!=='researchFinding'||!f.id)fail();
      return hydrateFinding(f);
    });
    if(new Set(j.findings.map(f=>f.id)).size!==j.findings.length)fail();
    j.trails=j.trails.map(t=>{
      if(t?.type!=='scriptureTrail'||!t.id||!Array.isArray(t.stops))fail();
      return hydrateTrail(t);
    });
    if(new Set(j.trails.map(t=>t.id)).size!==j.trails.length)fail();
    j.entries=j.entries.map(x=>entry(x,locate));
    if(new Set(j.entries.map(x=>x.mark)).size!==j.entries.length)fail();
    return this;
  }
  annotate(value,locate){
    const next=entry(value,locate),items=this.json.entries;
    const i=items.findIndex(e=>e.mark===next.mark);
    if(!next.note.trim()&&!next.color&&!next.collections.length){
      if(i>=0)items.splice(i,1);
    }else if(i<0)items.push(next);
    else items[i]=next;
  }
  summary(){
    const {entries,place,finished}=this.json;
    return {findingCount:this.json.findings.length,trailCount:this.json.trails.length,entries:Object.fromEntries(entries.map(e=>[e.mark,structuredClone(e)])),place,finished:[...finished],
      collections:[...new Set(entries.flatMap(e=>e.collections))].sort((a,b)=>a.localeCompare(b))};
  }
}
