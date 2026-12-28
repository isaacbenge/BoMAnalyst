import {historyReading} from '#app/core/HistoryReadings.js';
import BaseModel from '#app/core/BaseModel.js';
import {titleById} from '#app/core/DivineTitles.js';

export class Study extends BaseModel {
  constructor(json) {
    super(json);
    const {id,title,results}=this.json;
    if(!id || !title || !results) throw new TypeError('Missing study fields');
  }
  label(){
    const {title,id,ref,chapter,place}=this.json;
    return {title,id,ref:ref||chapter,place};
  }
  metadata(){
    const {results,...detail}=this.json;
    return structuredClone(detail);
  }
}

export class Pattern extends Study {
  static modelType='pattern';
  project({edition,width,selected}, order) {
    const {results,metric}=this.json;
    const windowed=!!results[edition+width];
    const suffix=windowed?width:'';
    const {rows,eligible,windows,every}=results[edition+suffix];
    const baseline=results['kjv'+suffix];
    const isPair=metric==='rare';
    const name=r=>isPair?r[1].join(' + '):r[1];
    const current=(isPair?rows.slice(0,24):rows).find(r=>name(r)===selected)||rows[0];
    const chart=isPair?rows.slice(0,24):[...rows].sort((a,b)=>order[a[1]]-order[b[1]]);
    return {...this.metadata(),windowed,eligible,windows,every,baseline,
      top:rows[0][0],leaders:rows.filter(r=>r[0]===rows[0][0]).map(name),
      current,selection:name(current),chart:chart.map(r=>[name(r),r[0]]),
      options:chart.map(name)};
  }
  csv({edition,width}){
    const {results}=this.json;
    const r=results[edition+width]||results[edition];
    return [['score','chapter or pair','details'],...r.rows.map(([score,name,...detail])=>
      [score,Array.isArray(name)?name.join(' + '):name,JSON.stringify(detail)])];
  }
}

export class Parallel extends Study {
  static modelType='history';
  project({edition,selected}) {
    const {chapter,results}=this.json;
    const all=[...results[edition],...results.kjv];
    const current=all.find(r=>r[1]===(selected||chapter))||all.find(r=>r[1]===chapter);
    return {...this.metadata(),reading:historyReading(this.json.id),current,selection:current[1],
      options:all.map(r=>r[1]),rows:results[edition],baseline:results.kjv};
  }
  csv({edition}){
    const {results}=this.json;
    return [['edition','span','chapter','first','last','offset','terms'],
      ...[edition,'kjv'].flatMap(key=>results[key].map(r=>[key,...r.slice(0,5),JSON.stringify(r[5])]))];
  }
}

export class ChristStudy extends Study {
  static modelType='christ';
  source({edition,titleSource}){
    return this.json.id==='M13'&&titleSource==='kjv'?'kjv':edition;
  }
  project(state){
    const {focus,selected,scale,verse}=state,edition=this.source(state);
    const {results,metric}=this.json;
    const series=results[edition];
    const group=metric==='groups',byBook=group||metric==='books';
    const chosen=series[focus];
    if(!chosen||group&&focus!==0)throw new Error('Invalid study focus');
    const columns=group?series:[chosen];
    const rows=columns.flatMap((col,j)=>col.rows.map((r,i)=>({...r,key:j+'-'+i,column:col.label})));
    const current=rows.find(r=>r.key===selected)||rows.find(r=>r.count>0)||rows[0];
    const displayed=byBook?scale:'verses';
    for(const row of rows){
      row.value=displayed==='percent'?100*row.count/row.base:displayed==='mentions'?row.mentions:row.count;
    }
    if(verse>=Math.max(current?.count||0,1))throw new Error('Invalid passage');
    const title=titleById.get(chosen.titleId);
    return {...this.metadata(),group,byBook,series:series.map(f=>f.label),columns:columns.map(f=>f.label),
      source:edition,titleInfo:title?{...title,mentions:chosen.mentions,counts:series.map(f=>f.total)}:null,
      total:chosen.total,rows:rows.map(({refs,...row})=>row),scale:displayed,
      current,options:rows.map(r=>r.key),selection:current?.key,reference:current?.refs[verse]};
  }
  csv(state){
    const edition=this.source(state);
    return [['edition','focus','row','query','with','book','verses','base verses','mentions','references'],
      ...this.json.results[edition].flatMap(f=>f.rows.map(r=>[edition,f.label,r.label,r.query,r.other,r.book,r.count,r.base,r.mentions??'',r.refs.join(' / ')]))];
  }
}

export const prompts=[
  ['What is His grace for?', 'Savior, Christ, Jesus, Lord, covenant','grace'],
  ['How can I hear Him?', 'good shepherd','voice'],
  ['How do I pray?', 'in my name','pray, ask'],
  ['What is charity?', 'charity','love'],
  ['How can I find peace?', 'peace','Christ, Lord'],
  ['What can I do with weakness?', 'weakness','strength, strong'],
  ['Why the Rock of Israel?', '', '', 'israelRock'],
];

export class Notebook extends BaseModel {
  static modelType='notebook';
  constructor(json) {
    super(json,{edition:'1830',width:120,selected:null,tab:'search',pattern:'M13',history:'H01',
      home:'start',hasStudy:false,readFrom:'',reference:'',guideId:'the-good-shepherd',guideStep:0,starter:'',walkthrough:'',
      compare:null,query:'Christ',other:'',relation:'with',distance:5,audience:'',expand:true,book:'',page:0,rate:true,common:false,
      voice:0,speaker:0,voiceKind:'',cleanStyle:false,patternBook:'',titleSource:'bom',titleId:'jesusChrist',
      work:'bom',chapter:'',tool:'',mode:'',rank:0,step:0,span:128,depth:5,theme:1,actor:'',action:'',onlyHits:false,
      focus:0,verse:0,scale:'percent',shelf:'words',marked:[]});
  }
}
