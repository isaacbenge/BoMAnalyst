import BaseModel from '#app/core/BaseModel.js';
export const trailExample={
  title:'The Shepherd and the Rock',
  stops:[
    {mark:'Genesis 49:24',caption:'Which two names appear together in Jacob’s blessing?'},
    {mark:'2 Samuel 23:3',caption:'What does the Rock of Israel say about rulers?'},
    {mark:'D&C 50:44',caption:'Who calls himself both the good shepherd and the stone of Israel?'}
  ]
};
function requireTrail(ok){
  if(!ok)throw Error('Check the trail title, questions and scripture references.');
}
export default class ScriptureTrail extends BaseModel {
  static modelType='scriptureTrail';
  constructor(json){super(json,{stops:[]});}
  validate(pin){
    const {title,stops,id,schemaVersion}=this.json;
    requireTrail(typeof id==='string'&&/^[\w-]{1,100}$/.test(id)&&schemaVersion===1);
    if(typeof title!=='string'||!title.trim()||title.length>100)throw Error('Give your trail a name of up to 100 letters.');
    requireTrail(Array.isArray(stops));
    this.json={id,type:ScriptureTrail.modelType,schemaVersion,title:title.trim(),stops:stops.map(stop=>{
      requireTrail(typeof stop?.mark==='string'&&typeof stop.caption==='string'&&stop.caption.length<=1500);
      return {mark:pin(stop.mark),caption:stop.caption.trim()};
    })};
    return this;
  }
  change(action,{index,caption,title},marks){
    const stops=this.json.stops;
    if(action==='rename'){this.json.title=title;return;}
    if(action==='append'){
      requireTrail(marks.length>0);
      stops.push(...marks.map((mark,i)=>({mark,caption:i===0?caption||'':''})));
      return;
    }
    requireTrail(Number.isInteger(index)&&!!stops[index]);
    if(action==='caption')stops[index].caption=caption;
    else if(action==='remove')stops.splice(index,1);
    else{
      requireTrail(['up','down'].includes(action));
      const i=index+(action==='up'?-1:1);
      requireTrail(!!stops[i]);
      [stops[i],stops[index]]=[stops[index],stops[i]];
    }
  }
  share(){
    const {title,stops}=this.getJson();
    return {format:'BoM Analyst trail',version:1,title,stops};
  }
  static fromFile(file){
    requireTrail(file?.format==='BoM Analyst trail'&&file.version===1&&Array.isArray(file.stops));
    return {title:file.title,stops:file.stops};
  }
}
