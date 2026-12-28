import {describeStudy} from '#app/core/ResearchFinding.js';
import {passageDefs,isPassage,checkComparison,defaults} from '#app/core/PassageStudy.js';
import ReferenceDesk from '#app/core/ReferenceDesk.js';
import ScriptureTrail,{trailExample} from '#app/core/ScriptureTrail.js';
import References from '#app/core/References.js';
import {wordConnections} from '#app/core/WordConnections.js';
import {israelPhrases,israelStudy} from '#app/core/IsraelStudy.js';
import {guideFor,starterFor} from '#app/core/StudyGuides.js';
import {guideById} from '#app/core/GuideLibrary.js';
import {guidedReading,guideLength,library} from '#app/core/HomeStudy.js';
import {titleTool,titleList,titleById,titleForQuery} from '#app/core/DivineTitles.js';
import {voiceDefs,voiceTools,examples} from '#app/core/VoiceStudy.js';
import {relations,distances,audiences} from '#app/core/Connections.js';
import {voiceParts,nameOf} from '#app/core/VoiceData.js';
import {LabStudy,labDefs,themes,tools} from '#app/core/Lab.js';
import {locate,corpusKey,works,corpora} from '#app/core/Library.js';
import TextIndex from '#app/core/TextIndex.js';

import {prompts,ChristStudy,Parallel} from '#app/core/Research.js';

export default class AnalystWarehouse {
  #studies=new Map();
  #state;
  #texts;
  #indexes={};
  #lex;
  #lab;
  #keys;
  #references;
  #desk; #loadAids;
  #journal;
  #preferences;
  #beforeWord=null;
  #israel={};
  constructor(factory,observer,{atlas,texts,studies=[],lab,scores,voices,loadAids}){
    this.#loadAids=loadAids;
    this.factory=factory;
    this.#journal=factory.create('studyJournal');
    this.#preferences=factory.create('readingPreferences',{id:'display'});
    this.observer=observer;
    this.#texts=structuredClone(texts);
    this.#lex=structuredClone(atlas.lex);
    this.#keys=Object.keys(corpora).filter(k=>texts[k]);
    this.#lab=lab&&scores?{index:key=>this.#index(key),lex:this.#lex,lab:structuredClone(lab),scores:structuredClone(scores)}:null;
    if(this.#lab&&voices){
      this.#lab.voices=structuredClone(voices);
      this.#lab.reference=(text,edition)=>this.reference(text,edition);
    }
    for(const record of [...(this.#lab?labDefs:[]),...(this.#lab?.voices?[...voiceDefs,...passageDefs]:[]),...studies,...atlas.records]){
      if(this.#studies.has(record.id))throw new Error('Duplicate ID');
      this.#studies.set(record.id,factory.create(record.type,record));
    }
    this.#state=factory.create('notebook',{id:'reader',pattern:this.#lab?'M25':studies[0]?.id||'M01'});
  }
  preferences(changes){
    if(changes){
      this.#preferences=this.factory.create('readingPreferences',{...this.#preferences.choices(),...changes,id:'display'});
    }
    return this.#preferences.choices();
  }
  reference(text,edition=this.#state.getJson().edition){
    this.#references??=new References(this.#texts);
    return this.#references.lookup(text,edition);
  }
  connections(relation){
    return wordConnections(this.#index(this.#state.getJson().edition),relation);
  }
  // A history entry remembers study choices. Saved verses and display preferences
  // stay current even when revisiting an earlier chapter or search.
  checkpoint(){
    const save={schemaVersion:1,notebook:this.#state.getJson()};
    return {save,beforeWord:structuredClone(this.#beforeWord)};
  }
  revisit(entry){
    const {save,beforeWord}=structuredClone(entry);
    save.notebook.marked=this.#state.getJson().marked;
    save.journal=this.#journal.getJson();
    this.restore(save,beforeWord);
  }
  #index(key){return this.#indexes[key]??=new TextIndex(this.#texts[key]);}
  #saved(state){
    return [...new Set([...state.marked,...Object.keys(state.personal.entries)])].map(mark=>{
      const {key,ref}=locate(this.#texts,mark,state.edition);
      return {...this.#index(key).verse(ref),mark,work:corpora[key]};
    });
  }
  #tools(){
    return [titleTool,...(this.#lab?tools:[]),...(this.#lab?.voices?voiceTools:[])];
  }
  #guide(state,i=state.guideStep){
    return guidedReading(k=>this.#index(k),(ref,edition)=>locate(this.#texts,ref,edition),state.edition,state.guideId,i);
  }
  #fullPage(value,edition){
    const {ref,key,prefix}=locate(this.#texts,value,edition),index=this.#index(key);
    const page=index.chapter(ref,prefix);
    for(const r of page.lines)r.voices=voiceParts(this.#lab?.voices,key,index.line(r.ref));
    const other=key==='modern'?'1830':'modern';
    const alternate=['1830','modern'].includes(key)&&this.#texts[other]?.[ref]?
      {label:other==='modern'?'Modern':'1830',mark:(other===edition?'':other+'|')+ref}:null;
    return {...page,work:corpora[key],key,alternate};
  }
  keepPlace(mark){
    const s=this.#state.getJson();
    if(!s.chapter&&s.home!=='reader')return false;
    const current=locate(this.#texts,s.chapter||s.readFrom,s.edition),next=locate(this.#texts,mark,s.edition);
    if(current.key!==next.key||current.ref.split(':')[0]!==next.ref.split(':')[0])throw Error('Choose a verse in this chapter.');
    if(this.#journal.getJson().place===mark)return false;
    this.#journal.updateJson({place:mark});
    return true;
  }
  printStudy(){
    const s=this.getSnapshot();
    if(s.reader||s.homeData?.page){
      const page=s.reader||s.homeData.page;
      return {title:page.chapter,description:page.work,rows:page.lines};
    }
    if(s.home==='guide'){
      const rows=guideById.get(s.guideId).steps.map((step,i)=>{
        const g=this.#guide(s,i);
        return {...g.passage,mark:g.passage.ref,work:g.source,question:g.question};
      });
      return {title:s.homeData.guide.title,description:s.homeData.guide.name,rows};
    }
    if(s.home==='saved'||s.shelf==='saved')return {title:'My notebook',description:'Saved verses and notes',rows:s.saved};
    throw Error('Open a chapter, study or notebook to print.');
  }
  #home(state){
    const {edition,tab,tool,readFrom,home}=state;
    const workChoices=Object.entries(works).filter(([id])=>this.#keys.includes(id==='bom'?edition:id));
    const info={workChoices,questions:prompts.map(p=>p[0]),tools:this.#tools(),
      preview:state.starter?guideFor(state.starter):null};
    if(state.hasStudy){
      const model=this.#studies.get(tab==='search'?tool:state[tab]);
      const study=model?.label().title;
      const terms=[state.query,state.other].filter(Boolean).join(' '+relations[state.relation][0]+' ');
      info.resume=tab==='search'?[state.book||works[state.work],study,terms].filter(Boolean).join(' · '):study;
    }
    info.featured=library.find(g=>g.id===state.guideId);
    if(home==='guides')info.library=library;
    if(home==='guide')info.guide=this.#guide(state);
    if(home==='reader')info.page=this.#fullPage(readFrom,edition);
    if(home==='read'){
      const {key,ref,prefix}=locate(this.#texts,readFrom||this.#index(corpusKey(state)).lines[0].ref,edition);
      const {books,book,choices,chapter}=this.#index(key).chapter(ref,prefix);
      info.read={work:prefix||key===edition?'bom':key,edition:key,books,book,choices,chapter,ref:prefix+ref};
    }
    return info;
  }
  #preview(state,beforeWord=this.#beforeWord,journal=this.#journal){
    const {tab,edition,width,query,other,relation,expand,page,book,verse}=state;
    const corpus=this.#index(tab==='search'?corpusKey(state):edition);
    const personal=journal.summary();
    personal.count=new Set([...state.marked,...Object.keys(personal.entries)]).size;
    const s={...state,personal,lex:this.#lex,canReturn:!!beforeWord};
    const activeTool=tab==='search'?state.tool:tab==='pattern'?state.pattern:'';
    if(this.#tools().some(t=>t.id===activeTool))s.lesson=guideFor(activeTool);
    if(state.home){
      s.homeData=this.#home(state);
      if(state.home==='saved')s.saved=this.#saved(s);
    }
    const title=tab==='search'&&state.tool===titleTool.id?state.titleId:'';
    if(tab==='search')s.studyQuestion=prompts.find(([,a,b,id])=>id?title===id:
      !title&&a===query&&b===other&&relation==='with')?.[0]||'';
    if(state.reference&&!state.chapter)throw Error('Reference requires an open chapter');
    if(state.chapter){
      const {key,ref,prefix}=locate(this.#texts,state.chapter,edition);
      const showQuery=!state.home&&tab==='search'&&!state.reference;
      const idx=this.#index(key);
      s.reader={work:corpora[key],...idx.chapter(ref,prefix,showQuery?query:'',showQuery?other:'',expand,showQuery?title:'')};
      if(state.reference){
        const target=this.reference(state.reference,edition);
        if(!target?.ref||target.key!==key)throw Error('Invalid reference');
        const start=idx.line(target.ref).id,end=idx.line(target.through).id;
        for(const row of s.reader.lines){
          const i=idx.line(row.ref).id;
          row.chosen=i>=start&&i<=end;
        }
        if(!s.reader.lines.some(r=>r.chosen))throw Error('Reference outside chapter');
        s.reader.target=target.label;
        s.reader.continues=end>idx.line(s.reader.lines.at(-1).ref).id;
      }
      for(const r of s.reader.lines)r.voices=voiceParts(this.#lab?.voices,key,this.#index(key).line(r.ref));
    }
    if(tab==='search'){
      const active=corpusKey(state),db=this.#lab?.voices;
      const found=corpus.connected(state,db,active,title,true);
      const searches=this.#keys.map(key=>{
        const {count,n,rate,verses}=key===active?found:this.#index(key).connected(state,db,key,title);
        return {key,count,n,rate,verses};
      });
      const books=found.books.map(({matches,...item})=>item);
      if(db){
        s.speakers=[...found.people].map(([id,count])=>({id,name:nameOf(db,id),count})).sort((a,b)=>b.count-a.count);
        s.person=state.speaker?nameOf(db,state.speaker):'';
      }
      const results=corpus.page(query,book,page,other,relation,state.common?[]:this.#lex.common,expand,null,title,found);
      if(page>=Math.max(1,results.pages))throw new Error('Invalid page');
      const compare=this.#index(edition==='1830'?'modern':'1830');
      for(const r of results.rows){
        r.voices=voiceParts(this.#lab?.voices,corpusKey(state),corpus.line(r.ref));
        r.nearby=corpus.context(r.ref);
        if(state.work==='bom')r.alternate=compare.verse(r.ref);
      }
      if(title){
        const info=titleById.get(title);
        const tallies=titleList.map(({id})=>corpus.titleCounts(id,book));
        s.titleInfo={...info,...tallies[info.focus],counts:tallies.map(t=>t.verses)};
        if(title==='israelRock')s.israel=this.#israel[edition]??=israelStudy(k=>this.#index(k),this.#keys,edition);
      }
      const analysis=state.tool&&!title?this.#studies.get(state.tool).run(state,this.#lab):null;
      const start=book?corpus.lines.find(r=>r.book===book):corpus.lines[0];
      return {...s,books,searches,start:start.ref,...results,analysis,tools:this.#tools(),questions:prompts.map(p=>p[0]),saved:this.#saved(s)};
    }
    const model=this.#studies.get(state[tab]);
    const view=model instanceof LabStudy?model.run(state,this.#lab):model.project(state,corpus.order);
    const list=[...this.#studies.values()].filter(m=>(m instanceof Parallel)===(tab==='history')).map(m=>m.label());
    if(model instanceof LabStudy){
      if(state.selected!==null)throw Error('Invalid study selection');
      return {...s,view,list};
    }
    if(model instanceof ChristStudy){
      if(state.selected!==null && state.selected!==view.selection)throw new Error('Unknown selection');
      if(view.reference){
        const {query,other}=view.current;
        view.passage=[this.#index(view.source).verse(view.reference,query,other,false,view.titleInfo?.id)];
        if(view.metric==='variants')view.alternate=this.#index(edition==='1830'?'modern':'1830').verse(view.reference,query,other);
      }
      return {...s,view,list};
    }
    if(state.selected!==null && state.selected!==view.selection)throw new Error('Unknown selection');
    const [score,chapter,start,end,marks]=view.current;
    if(view.windowed){
      view.passage=corpus.passage(start,end,width,marks);
      const [,,a,b,hi]=view.baseline.rows[0];
      view.control=this.#index('kjv').passage(a,b,width,hi);
    }else if(tab==='history'){
      const index=corpus.order[chapter]===undefined?this.#index('kjv'):corpus;
      view.passage=index.passage(start,end,Infinity,[],view.terms);
      view.context=view.verses.split(', ').flatMap(interval=>{
        const [a,b=a]=interval.split('–');
        return corpus.passage(view.chapter+':'+a,view.chapter+':'+b,Infinity,[],view.terms);
      });
    }
    return {...s,view,list};
  }
  getSnapshot(){return structuredClone(this.#preview(this.#state.getJson()));}
  aids(request){
    this.#desk??=new ReferenceDesk(this.#loadAids(),this.#texts.kjv,text=>this.reference(text));
    return this.#desk.snapshot(request);
  }
  #pin(mark,edition){
    const {key,ref}=locate(this.#texts,mark,edition);
    return ['1830','modern'].includes(key)?key+'|'+ref:ref;
  }
  trails(action='list',payload={}){
    const save=this.exportSave(),{edition}=save.notebook,items=save.journal.trails;
    if(action==='list')return items.map(({id,title,stops})=>({id,title,size:stops.length}));
    const i=items.findIndex(t=>t.id===payload.id);
    const make=['create','example','import'].includes(action);
    if(!make&&i<0)throw Error('Choose a trail.');
    if(action==='delete'){
      items.splice(i,1);this.restore(save,this.#beforeWord);return this.trails();
    }
    const data=action==='import'?ScriptureTrail.fromFile(payload.file):action==='example'?trailExample:
      action==='create'?{title:payload.title}:items[i];
    const model=this.factory.create('scriptureTrail',data);
    if(action==='share')return model.share();
    if(action==='read'){
      const {title,id,stops}=model.getJson();
      return {title,id,stops:stops.map(stop=>{
        const {key,ref}=locate(this.#texts,stop.mark,edition);
        return {...stop,ref,work:corpora[key],body:this.#texts[key][ref]};
      })};
    }
    if(!make||action==='create'&&payload.mark){
      let marks=payload.mark?[payload.mark]:[];
      if(payload.range){
        const hit=this.reference(payload.range,edition);
        if(!hit?.ref)throw Error(hit?.error||'Enter a verse like John 3:16 or Alma 5:38–40.');
        const idx=this.#index(hit.key);
        marks=idx.lines.slice(idx.line(hit.ref).id,idx.line(hit.through).id+1).map(r=>r.ref);
      }
      model.change(make?'append':action,payload,marks);
    }
    const record=model.validate(mark=>this.#pin(mark,edition)).getJson();
    if(make)items.push(record);
    else items[i]=record;
    this.restore(save,this.#beforeWord);
    return this.trails('read',{id:record.id});
  }
  exportSave(){return {schemaVersion:1,notebook:this.#state.getJson(),journal:this.#journal.getJson()};}
  wordOptions(selection){
    return this.factory.create('wordStudy',selection).options(this.#texts,this.#state.getJson());
  }
  #checkedNotebook(save){
    const json=save?.notebook;
    if(save?.schemaVersion!==1||json?.type!=='notebook'||json.id!=='reader'||json.schemaVersion!==1 ||
      !['pattern','history','search'].includes(json.tab)||!['1830','modern'].includes(json.edition)||
      ![90,120,150].includes(json.width)||!Number.isSafeInteger(json.page)||json.page<0||
      typeof json.rate!=='boolean'||typeof json.query!=='string'||json.query.length>150||
      
      this.#studies.get(json.pattern)?.label().id[0]!=='M'||this.#studies.get(json.history)?.label().id[0]!=='H'||
      (json.selected!==null&&(typeof json.selected!=='string'||json.tab==='search')))throw new Error('Invalid notebook');
    const next=this.factory.create('notebook',json);
    const parsed=next.getJson();
    if(!['','start','read','reader','questions','guide','guides','saved'].includes(parsed.home)||!guideById.has(parsed.guideId)||typeof parsed.hasStudy!=='boolean'||
      ![parsed.starter,parsed.walkthrough].every(id=>id===''||this.#tools().some(t=>t.id===id))||
      !Number.isInteger(parsed.guideStep)||parsed.guideStep<0||parsed.guideStep>=guideLength||
      typeof parsed.readFrom!=='string'||(parsed.readFrom&&!locate(this.#texts,parsed.readFrom,parsed.edition))||
      typeof parsed.reference!=='string'||typeof parsed.chapter!=='string'||!Object.hasOwn(works,parsed.work)||!this.#keys.includes(corpusKey(parsed))||
      (parsed.tool===titleTool.id&&(parsed.query!==titleById.get(parsed.titleId)?.label||parsed.relation==='or'))||
      !(parsed.book===''||this.#index(corpusKey(parsed)).books.includes(parsed.book))||
      !(parsed.patternBook===''||this.#index(parsed.edition).books.includes(parsed.patternBook))||
      !['bom','kjv'].includes(parsed.titleSource)||!titleById.has(parsed.titleId)||
      !(parsed.tool===''||parsed.tool===titleTool.id||this.#studies.get(parsed.tool) instanceof LabStudy&&!isPassage(parsed.tool))||
      !Number.isSafeInteger(parsed.voice)||parsed.voice!==0&&!this.#lab?.voices?.people[parsed.voice]||
      !['','said','story','written','tagged'].includes(parsed.voiceKind)||typeof parsed.cleanStyle!=='boolean'||
      ![parsed.rank,parsed.step,parsed.theme].every(n=>Number.isSafeInteger(n)&&n>=0)||parsed.theme>=themes.length||
      ![64,128,256].includes(parsed.span)||![1,3,5].includes(parsed.depth)||typeof parsed.onlyHits!=='boolean'||
      ![parsed.actor,parsed.action,parsed.mode].every(v=>typeof v==='string'&&/^[a-z0-9]{0,24}$/.test(v))||
      !Object.hasOwn(relations,parsed.relation)||typeof parsed.relation!=='string'||!distances.includes(parsed.distance)||
      (parsed.audience!==''&&!audiences.some(([id])=>id===parsed.audience))||typeof parsed.other!=='string'||parsed.other.length>150||
      !['words','books','saved','voices'].includes(parsed.shelf)||typeof parsed.expand!=='boolean'||typeof parsed.common!=='boolean'||
      !Number.isSafeInteger(parsed.speaker)||![-2,-1,0].includes(parsed.speaker)&&!this.#lab?.voices?.people[parsed.speaker]||
      !['percent','verses','mentions'].includes(parsed.scale)||![parsed.verse,parsed.focus].every(n=>Number.isSafeInteger(n)&&n>=0)||
      !Array.isArray(parsed.marked)||new Set(parsed.marked).size!==parsed.marked.length||
      !parsed.marked.every(r=>typeof r==='string'&&locate(this.#texts,r,parsed.edition)))throw new Error('Invalid study choices');
    if(parsed.compare){
      if(!this.#lab?.voices)throw Error('Comparison unavailable.');
      checkComparison(parsed.compare,this.#lab);
    }else if(parsed.compare!==null||isPassage(parsed.pattern))throw Error('Missing comparison settings.');
    return next;
  }
  #findingSettings(settings){
    // Keep personal data, navigation history and the live reading place out of a finding.
    const record=this.#checkedNotebook({schemaVersion:1,notebook:{...settings,marked:[]}}).getJson();
    if(record.chapter||record.reference||!['','reader'].includes(record.home))throw Error('Check the recorded study.');
    const {marked,...rest}=record;
    return rest;
  }
  #capture(){
    const group=describeStudy(this.getSnapshot()),record=this.#state.getJson();
    const {marked,...settings}=record;
    settings.readFrom=record.home==='reader'?record.readFrom:'';
    settings.chapter='';settings.reference='';
    if(settings.shelf==='saved')settings.shelf='words';
    return {...group,settings};
  }
  findings(action='list',payload={}){
    const save=this.exportSave(),items=save.journal.findings;
    if(action==='list')return items.map(({settings,...rest})=>rest).reverse();
    if(action==='draft'){
      const {settings,...fields}=this.#capture();
      return fields;
    }
    const i=items.findIndex(item=>item.id===payload.id);
    if(action==='create'&&payload.id)throw Error('Create a separate finding.');
    if(action!=='create'&&i<0)throw Error('Choose a saved finding.');
    const model=this.factory.create('researchFinding',action==='create'?{...this.#capture(),created:new Date().toISOString()}:items[i]);
    if(action==='report')return model.report();
    if(action==='delete')items.splice(i,1);
    else if(['create','edit'].includes(action)){
      const record=model.write(payload).validate(s=>this.#findingSettings(s)).getJson();
      if(i<0)items.push(record);
      else items[i]=record;
    }else throw Error('Unknown finding action.');
    this.restore(save,this.#beforeWord);
    return this.findings();
  }
  restore(save,beforeWord=null){
    const next=this.#checkedNotebook(save),parsed=next.getJson();
    if(save.journal!==undefined&&(save.journal?.type!=='studyJournal'||save.journal.id!=='personal'||
      save.journal.schemaVersion!==1||!Array.isArray(save.journal.entries)))throw Error('Invalid journal');
    const journal=this.factory.create('studyJournal',save.journal).validate(
      ref=>locate(this.#texts,ref,parsed.edition),
      t=>this.factory.create('scriptureTrail',t).validate(mark=>this.#pin(mark,parsed.edition)).getJson(),
      f=>this.factory.create('researchFinding',f).validate(s=>this.#findingSettings(s)).getJson());
    const snapshot=this.#preview(next.getJson(),beforeWord,journal);
    this.#journal=journal;
    this.#beforeWord=beforeWord;
    this.#state=next;
    this.observer.notify(snapshot);
  }
  #example(s,id){
    const [,book,query,voice,match]=examples[id];
    Object.assign(s,{tab:'search',work:'bom',tool:id,book,query,other:'',expand:true,relation:'with',
      onlyHits:!!query,voice,voiceKind:'',speaker:0,cleanStyle:false,mode:starterFor(id).mode||'',page:0,shelf:'words',selected:null});
    this.#studies.get(id).run(s,this.#lab);
    s.rank=Math.max(0,this.#lab.voiceCache.list.findIndex(t=>t.label.includes(match)));
  }
  command(action,value){
    const save=this.exportSave(),s=save.notebook;
    if(action==='reopenFinding'){
      const f=save.journal.findings.find(r=>r.id===value);
      if(!f)throw Error('Choose a saved finding.');
      return this.restore({...save,notebook:{...f.settings,marked:s.marked}});
    }
    if(action==='annotate'){
      const journal=this.factory.create('studyJournal',save.journal);
      journal.annotate(value,ref=>locate(this.#texts,ref,s.edition));
      save.journal=journal.getJson();
      return this.restore(save,this.#beforeWord);
    }
    if(action==='readPage'){
      locate(this.#texts,value,s.edition);
      s.home='reader';s.readFrom=value;s.chapter='';s.reference='';
      save.journal.place=value;
      return this.restore(save);
    }
    if(action==='chooseGuide'){
      if(!guideById.has(value))throw Error('Unknown guided study');
      if(s.guideId!==value)s.guideStep=0;
      s.home='guide';s.guideId=value;s.chapter='';s.reference='';
      return this.restore(save);
    }
    if(action==='reference'){
      const result=this.reference(value);
      if(!result?.ref)throw Error(result?.error||'Choose a scripture reference');
      s.reference=result.label;s.chapter=result.ref;
      return this.restore(save,this.#beforeWord);
    }
    if(action==='chapter'&&s.reference&&value){
      const range=this.reference(s.reference),next=this.reference(value);
      if(!next?.ref||next.book!==range.book||next.firstChapter<range.firstChapter||next.firstChapter>range.lastChapter)
        s.reference='';
    }else if(action!=='mark')s.reference='';
    if(action==='returnReading'){
      if(!this.#beforeWord)throw Error('No previous reading');
      const previous={...this.#beforeWord,marked:s.marked};
      return this.restore({...save,notebook:previous});
    }
    const previous=['wordStudy','israelPhrase'].includes(action)?this.#state.getJson():
      ['mark','chapter','page','shelf','common','rate'].includes(action)?this.#beforeWord:null;
    if(action==='starter'||action==='walkthrough'){
      s[action]=value;
      return this.restore(save);
    }
    if(action==='guideFinish'){
      if(!save.journal.finished.includes(s.guideId))save.journal.finished.push(s.guideId);
      s.guideStep=0;s.home='start';
      return this.restore(save);
    }
    // Home sits above the last study. Opening a picker or reading a chapter
    // leaves that study's filters, selected passage and position intact.
    if(action==='home'||action==='resume'||(s.home&&action==='tab'&&value===s.tab)){
      s.home=action==='home'?(value||'start'):'';
      if(!s.home)s.hasStudy=true;
      s.chapter='';
      return this.restore(save);
    }
    if(action==='readingWork'||action==='readingRef'||action==='guideStep'){
      if(action==='guideStep')s.guideStep=value;
      else if(action==='readingWork'){
        if(!Object.hasOwn(works,value)||!this.#keys.includes(value==='bom'?s.edition:value))throw new Error('Unknown work');
        s.readFrom=this.#index(value==='bom'?s.edition:value).lines[0].ref;
      }else s.readFrom=value;
      return this.restore(save);
    }
    const fromHome=s.home;
    if(action!=='chapter'&&action!=='mark'){
      s.home='';s.hasStudy=true;
    }
    const newStudy=['homeSearch','homeTitles','guideResults','startTool','wordStudy','israelPhrase','tryConnection'].includes(action);
    if(newStudy||['tool','study','tab','names','explore','question','clear'].includes(action))s.walkthrough='';
    if(newStudy){s.speaker=0;s.chapter='';}
    if(newStudy||['question','clear','voiceExample','customize','explore'].includes(action)){s.audience='';s.speaker=0;}
    const reset=()=>{s.page=0;s.book='';};
    const restart=()=>{s.rank=0;s.step=0;};
    if(!['chapter','rank','step','mark','page','common','shelf','speaker','rate','verse','selected','scale'].includes(action))restart();
    if(['work','book','tool','titleId','edition','preset','question','customize','clear','explore'].includes(action)&&s.speaker){
      s.speaker=0;s.page=0;
    }
    if(newStudy||['tool','study','tab','names','explore','question','clear'].includes(action)){
      s.mode='';s.action='';s.actor='';s.onlyHits=false;s.voice=0;s.voiceKind='';s.cleanStyle=false;
    }
    if(['work','book','edition'].includes(action))s.voice=0;
    if(['work','book','query','other','edition','form','relation','distance','audience','speaker','expand','companion','onlyHits','mode','preset'].includes(action)){
      s.actor='';s.action='';
    }
    const openQuery=(query,other='',book='')=>{
      Object.assign(s,{query,other,book,tool:'',tab:'search',page:0,selected:null,relation:'with',shelf:'words',expand:false});
    };
    switch(action){
      case 'comparePassages':{
        let config=s.compare||defaults(0,s.edition);
        if(value?.example!==undefined)config=defaults(value.example,s.edition);
        if(value?.ref){
          const {ref,key}=locate(this.#texts,value.ref,s.edition);
          const a=ref.split(':')[0],editionA=['modern','1830'].includes(key)?key:s.edition;
          const swap=config.b===a&&config.a!==a;
          config={...config,a,editionA,...(swap?{b:config.a,editionB:config.editionA}:{})};
        }
        if(value?.inputs)config={...config,...value.inputs};
        const pattern=value?.pattern||(isPassage(s.pattern)?s.pattern:'M43');
        if(!isPassage(pattern))throw Error('Choose a comparison.');
        Object.assign(s,{tab:'pattern',pattern,compare:{...config,row:0},chapter:'',selected:null,walkthrough:'',mode:'',verse:0});
        break;
      }
      case 'comparisonRow':
        if(!isPassage(s.pattern)||s.tab!=='pattern')throw Error('Open a comparison.');
        s.compare.row=value;break;
      case 'chapter':
        s.chapter=value;
        if(value&&fromHome==='read')s.readFrom=value;
        break;
      case 'tryConnection':{
        const {first,second}=this.connections(value);
        openQuery(first,second);s.work='bom';s.relation=value;break;
      }
      case 'wordStudy':{
        const plan=this.factory.create('wordStudy',value).search(this.#texts,previous);
        openQuery(plan.query);Object.assign(s,plan);break;
      }
      case 'homeSearch':
        if(typeof value?.term!=='string'||!/[a-z]/i.test(value.term))throw new Error('Enter a word or phrase');
        s.work=value.work;openQuery(value.term.trim());s.expand=true;break;
      case 'startTool':{
        if(!this.#tools().some(t=>t.id===value))throw Error('Choose a study tool');
        s.starter=value;s.walkthrough=value;s.work='bom';s.span=128;s.depth=1;
        openQuery('');s.tool=value;s.expand=true;
        Object.assign(s,starterFor(value));
        if(value===titleTool.id){
          s.titleId=titleList[0].id;s.query=titleList[0].label;
        }else if(Object.hasOwn(examples,value))this.#example(s,value);
        break;
      }
      case 'homeTitles':{
        const first=titleList[0];
        openQuery(first.label);s.titleId=first.id;s.tool=titleTool.id;break;
      }
      case 'guideResults':{
        const {query,other,relation,work}=this.#guide(s);
        openQuery(query,other);s.work=work;s.relation=relation;break;
      }
      case 'work':s.work=value;reset();break;
      case 'tool':{
        if(value===titleTool.id){
          const picked=titleForQuery(s.query);
          s.titleId=picked.id;s.query=picked.label;s.page=0;
          if(s.relation==='or')s.relation='with';
          if(s.shelf==='saved')s.shelf='words';
        }else if(s.tool===titleTool.id){
          s.query=titleById.get(s.titleId).forms[0];s.page=0;
        }
        s.tool=value;break;
      }
      case 'titleId':{
        const picked=titleById.get(value);
        if(!picked||s.tool!==titleTool.id)throw Error('Invalid title');
        s.titleId=value;s.query=picked.label;s.page=0;
        if(s.shelf==='saved')s.shelf='words';
        break;
      }
      case 'titleSource':s.titleSource=value;s.selected=null;s.verse=0;break;
      case 'voiceExample':this.#example(s,s.tab==='pattern'?s.pattern:s.tool);break;
      case 'mode':s.mode=value;break;
      case 'voice':s.voice=value;break;
      case 'speaker':s.speaker=value;s.page=0;restart();break;
      case 'voiceKind':s.voiceKind=value;break;
      case 'cleanStyle':s.cleanStyle=value;break;
      case 'depth':s.depth=value;break;
      case 'followPair':{
        const old=this.#state.getJson();
        if(old.mode!=='turn'||(s.tab==='search'?s.tool:s.pattern)!=='M28')throw Error('Select a turn first');
        const model=this.#studies.get('M28');
        const turn=model.run(old,this.#lab).current;
        const row=this.#index(s.tab==='search'?corpusKey(s):s.edition).lines[turn.i];
        s.mode='whole';
        s.rank=model.run(s,this.#lab).chapters.find(([,c])=>c===row.chapter)[0];
        s.step=row.index-1;
        break;
      }
      case 'rank':s.rank=value;s.step=0;break;
      case 'step':s.step=value;break;
      case 'onlyHits':s.onlyHits=value;break;
      case 'actor':s.actor=value;s.action='';break;
      case 'action':s.action=value;break;
      case 'span':s.span=value;break;
      case 'preset':
        s.theme=value;
        if(s.tab==='search'){
          const [,a,b]=themes[value];s.query=a;s.other=s.tool==='M29'?b:'';s.relation='with';s.expand=true;s.page=0;
        }
        break;
      case 'customize':
        Object.assign(s,{tab:'search',work:'bom',tool:s.pattern,selected:null,page:0,book:s.pattern==='M42'?s.patternBook:'',onlyHits:false});
        if(['M27','M29'].includes(s.tool)){
          const [,a,b]=themes[s.theme];s.query=a;s.other=s.tool==='M29'?b:'';s.relation='with';s.expand=true;
        }
        break;
      case 'names':Object.assign(s,{tab:'pattern',pattern:'M13',titleSource:s.work==='kjv'?'kjv':'bom',
        focus:s.tool===titleTool.id?titleById.get(s.titleId).focus:0,verse:0,selected:null});break;
      case 'tab':s.tab=value;s.selected=null;s.verse=0;break;
      case 'study': if(s.tab==='search')throw new Error('Select a collection');
        if(!(['M13','M15'].includes(s[s.tab])&&['M13','M15'].includes(value)))s.focus=0;
        if(isPassage(value))s.compare={...(s.compare||defaults(0,s.edition)),row:0};
        s[s.tab]=value;s.verse=0;s.selected=null;break;
      case 'focus':s.focus=value;s.selected=null;s.verse=0;break;
      case 'verse':s.verse=value;break;
      case 'scale':
        s.scale=value;
        // "Both" is an intersection of verses. Keep the book when changing to mentions.
        if(value==='mentions'&&s.selected?.startsWith('2-')){s.selected='0-'+s.selected.slice(2);s.verse=0;}
        break;
      case 'israelPhrase':{
        const [key,i]=value.split('|');
        if(![s.edition,'kjv','dc','pearl'].includes(key)||!this.#keys.includes(key)||!Object.hasOwn(israelPhrases,i)||!/^\d+$/.test(i)||s.titleId!=='israelRock'||s.tool!==titleTool.id)throw Error('Invalid phrase');
        s.work=key===s.edition?'bom':key;
        openQuery(israelPhrases[i]);break;
      }
      case 'question':{
        if(fromHome==='questions')s.work='bom';
        const [,q,b,title]=prompts[value];
        if(title){
          openQuery(titleById.get(title).label);
          s.titleId=title;s.tool=titleTool.id;s.work='kjv';break;
        }
        openQuery(q,b);s.expand=true;break;
      }
      case 'explore':{
        const view=this.#studies.get(s.pattern).project(s),picked=view.current;
        s.work=view.source==='kjv'?'kjv':'bom';
        openQuery(picked.query,picked.other,picked.book);
        if(view.titleInfo){s.tool=titleTool.id;s.titleId=view.titleInfo.id;}
        break;
      }
      case 'other':s.other=value;s.page=0;if(s.shelf==='saved')s.shelf='words';break;
      case 'companion':s.other=value;s.relation='with';s.page=0;break;
      case 'distance':s.distance=value;s.page=0;break;
      case 'audience':s.audience=value;s.page=0;break;
      case 'relation':s.relation=value;s.page=0;break;
      case 'form':s.query=value;s.expand=false;s.page=0;break;
      case 'expand':s.expand=value;s.page=0;break;
      case 'common':s.common=value;break;
      case 'clear':reset();s.tool='';s.query='';s.other='';s.expand=true;s.relation='with';s.shelf='words';break;
      case 'shelf':s.shelf=value;break;
      case 'mark':s.marked=s.marked.includes(value)?s.marked.filter(r=>r!==value):[...s.marked,value];break;
      case 'width':s.width=value;s.selected=null;break;
      case 'edition':s.edition=value;s.verse=0;s.page=0;if(this.#studies.get(s.pattern) instanceof ChristStudy && s.tab==='pattern')s.selected=null;break;
      case 'selected':s.selected=value;s.verse=0;break;
      case 'query':s.query=value;s.page=0;if(s.shelf==='saved')s.shelf='words';break;
      case 'book':s.book=value;s.page=0;break;
      case 'patternBook':s.patternBook=value;break;
      case 'page':s.page=value;break;
      case 'rate':s.rate=value;break;
      default:throw new Error('Unsupported command');
    }
    if(action==='edition'&&s.selected){
      const study=this.#studies.get(s[s.tab]);
      if(!study.project(s,this.#index(value).order).options.includes(s.selected))s.selected=null;
    }
    this.restore(save,previous);
  }
  csv(tool=false){
    const s=this.#state.getJson();
    if(tool==='voices'){
      const key=corpusKey(s);
      const rows=this.#index(key).lines.filter(r=>!s.book||s.book===r.book);
      return [['edition','verse','speaker','kind','nested','text'],...rows.flatMap(r=>
        voiceParts(this.#lab.voices,key,r).map(p=>[corpora[key],r.ref,p.name,p.mode,p.nested,p.text]))];
    }
    const title=s.tool===titleTool.id?s.titleId:'';
    if(s.tab==='search'&&tool&&title){
      const key=corpusKey(s),index=this.#index(key);
      return [['work','book or section','title','forms','verses','mentions','references'],...titleList.map(t=>{
        const {verses,mentions,refs}=index.titleCounts(t.id,s.book,true);
        return [corpora[key],s.book||'All',t.label,t.forms.join(' / '),verses,mentions,refs.join(' / ')];
      })];
    }
    const model=this.#studies.get(s.tab==='pattern'?s.pattern:tool?s.tool:'');
    if(model instanceof LabStudy)return model.run(s,this.#lab,true);
    if(s.tab!=='search')return this.#studies.get(s[s.tab]).csv(s);
    return [['edition','first query','relation','second query','mode','book','words','hits','verses','hits per 10000 words','max gap','speaker','audience clue'],
      ...this.#keys.flatMap(key=>{
        const {books,key:q,second}=this.#index(key).connected(s,this.#lab?.voices,key,title);
        return books.map(b=>[key,q,second?s.relation:'',second,title?'title · '+s.query:s.expand?'word forms':'exact',b.name,b.n,b.hits,b.verses,b.rate,s.relation==='near'?s.distance:'',s.speaker?nameOf(this.#lab.voices,s.speaker):'',s.audience]);
      })];
  }
}
