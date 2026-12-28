import BaseModel from '#app/core/BaseModel.js';
import {corpora,corpusKey} from '#app/core/Library.js';
import {relations,audiences} from '#app/core/Connections.js';
import {positions} from '#app/core/PassageStudy.js';

const refs=rows=>[...new Set((rows||[]).map(r=>r.ref).filter(Boolean))].join(', ');
const unit=(n,label)=>n+' '+label+(n===1?'':'s');
const print=n=>Number.isFinite(n)?Number(n.toFixed(4)):'';
const requireField=(text,n,needed=false)=>{
  if(typeof text!=='string'||text.length>n||needed&&!text.trim())throw Error('Check the text and title of your finding.');
  return text.trim();
};
export function describeStudy(s){
  const v=s.view||s.analysis;
  const settings=[],results=[];
  let title=v?.title||'Word Explorer';
  if(s.home==='reader'){
    const p=s.homeData.page;
    return {title:p.chapter,scope:p.work,result:'Reading '+p.chapter+' · '+unit(p.lines.length,'verse')};
  }
  if(s.home)throw Error('Open a study to record a finding.');
  if(s.tab==='search'){
    const words=[s.query,s.other].filter(Boolean).join(' '+relations[s.relation][0]+' ');
    if(!v)title=(s.titleInfo?'Names and titles · ':'')+(words||'Word Explorer');
    settings.push(corpora[corpusKey(s)],s.book,words,s.titleInfo?'Title rules':s.expand?'Word forms':'Exact');
    if(s.relation==='near'&&s.other)settings.push('Gap up to '+s.distance);
    if(s.person)settings.push(s.person);
    if(s.audience)settings.push(audiences.find(r=>r[0]===s.audience)[1]);
    if(s.query.trim())results.push(unit(s.total,'matching verse'),s.rows.length?'Results page '+(s.page+1)+' · '+refs(s.rows):'');
  }
  if(v?.type==='passageStudy'){
    const {compare:c}=s;
    settings.push(v.id,v.a.work+' · '+v.a.request,v.b.work+' · '+v.b.request,positions[c.part]+' · '+v.n+' words each (limit '+c.limit+')',
      v.id==='M43'?c.width+' words per phrase':'',c.order==='shared'?'Shared first':'Differences first');
    const range=p=>p.label+' · word '+p.first+' of '+p.ref+' to word '+p.last+' of '+p.through;
    results.push(v.score===null?'Too few items to compare':v.score+'% overlap · '+v.shared+' different '+v.item+' in both samples',
      v.control.length?v.atLeast+' of '+v.control.length+' other passages scored as high or higher · middle score '+v.median+'%':'',
      'A · '+range(v.a),'B · '+range(v.b),
      v.chosen?'“'+v.chosen.label+'” · A '+v.chosen.left+' of '+v.a.total+' · B '+v.chosen.right+' of '+v.b.total:'',
      refs(v.examples.flat()),v.checks.length>1?v.checks.map(p=>p.label+' '+(p.score===null?'too few items':p.score+'%')).join(' · '):'');
  }else if(v){
    const row=v.current;
    settings.push(v.id,corpora[v.source]||corpora[v.key]||corpora[s.edition]);
    if(v.type==='voice'||v.type==='lab'){
      settings.push(v.book||(v.id==='M42'&&s.tab==='pattern'&&s.patternBook),v.modes?.find(m=>m[0]===v.mode)?.[1],
        s.tab==='search'&&s.onlyHits&&!['M27','M29'].includes(v.id)?'Search results':null,s.cleanStyle&&v.style?'Clean sample':'',
        v.id==='M30'?s.span+' words':'',s.actor,s.action,
        v.allowsVoice&&s.voice?v.people.find(([id])=>id===s.voice)?.[1]:'',
        v.allowsVoice&&s.voiceKind?({said:'Spoken',story:'Narration',written:'Written',tagged:'Tagged voices'})[s.voiceKind]:'',
        s.tab==='pattern'&&['M27','M29'].includes(v.id)?[v.query,v.id==='M29'?v.other:''].filter(Boolean).join(' and '):'');
      results.push(row?row.label+(row.end&&row.end!==row.label?' – '+row.end:'')+' · '+print(row.score)+' '+(v.metricUnit||v.unit):'No qualifying results',
        row?.choices?.[s.step]?.[1],refs(row?.passages));
    }else if(v.type==='christ'){
      settings.push(v.scale);
      results.push(row?[row.column,row.label,print(row.value)+' '+v.scale,v.reference].filter(Boolean).join(' · '):'No results');
    }else if(v.type==='history'){
      settings.push(v.chapter+':'+v.verses,v.source);
      results.push(v.selection+' · '+row[0]+' words · '+row[5].map(item=>item[0]).join(', '),refs(v.context),v.url);
    }else{
      if(v.windowed)settings.push(s.width+' words');
      results.push(v.selection+' · '+print(row[0])+' '+v.unit,refs(v.passage));
    }
  }
  return {title:title.slice(0,180),scope:settings.filter(Boolean).join(' / '),result:results.filter(Boolean).join('\n')||'No word entered'};
}
export default class ResearchFinding extends BaseModel {
  static modelType='researchFinding';
  constructor(json){
    super(json,{observation:'',interpretation:'',next:''});
  }
  validate(checkSettings){
    const {id,schemaVersion,created,settings,scope,result}=this.json;
    if(typeof id!=='string'||!/^[\w-]{1,100}$/.test(id)||schemaVersion!==1||
      typeof created!=='string'||!Number.isFinite(Date.parse(created))||!settings||typeof settings!=='object')
      throw Error('Check the saved finding.');
    const {title,observation,interpretation,next}=this.json;
    this.json={type:ResearchFinding.modelType,id,schemaVersion,created,settings:checkSettings(settings),
      scope:requireField(scope,6000),result:requireField(result,12000,true),title:requireField(title,180,true),
      observation:requireField(observation,6000),interpretation:requireField(interpretation,6000),next:requireField(next,3000)};
    return this;
  }
  write({title,observation='',interpretation='',next=''}){
    Object.assign(this.json,{title,observation,interpretation,next});
    return this;
  }
  report(){
    const {title,created,scope,result,observation,interpretation,next}=this.json;
    return [title,'BoM Analyst · '+created.slice(0,10),'Study settings\n'+scope,'Recorded result\n'+result,
      observation&&'What I noticed\n'+observation,interpretation&&'What I think it means\n'+interpretation,
      next&&'What I want to check\n'+next].filter(Boolean).join('\n\n');
  }
}
