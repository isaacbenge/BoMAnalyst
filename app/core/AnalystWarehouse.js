import References from '#app/core/References.js';
import {wordConnections} from '#app/core/WordConnections.js';
import {israelPhrases,israelStudy} from '#app/core/IsraelStudy.js';
import {guideFor,starterFor} from '#app/core/StudyGuides.js';
import {guidedReading,guideLength,guideQuery} from '#app/core/HomeStudy.js';
import {titleTool,titleList,titleById,titleForQuery} from '#app/core/DivineTitles.js';
import {voiceDefs,voiceTools,examples} from '#app/core/VoiceStudy.js';
import {voiceParts,speakerMatches} from '#app/core/VoiceData.js';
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
  #preferences;
  #beforeWord=null;
  #israel={};
  constructor(factory,observer,{atlas,texts,studies=[],lab,scores,voices}){
    this.factory=factory;
    this.#preferences=factory.create('readingPreferences',{id:'display'});
    this.observer=observer;
    this.#texts=structuredClone(texts);
    this.#lex=structuredClone(atlas.lex);
    this.#keys=Object.keys(corpora).filter(k=>texts[k]);
    this.#lab=lab&&scores?{index:key=>this.#index(key),lex:this.#lex,lab:structuredClone(lab),scores:structuredClone(scores)}:null;
    if(this.#lab&&voices)this.#lab.voices=structuredClone(voices);
    for(const record of [...(this.#lab?labDefs:[]),...(this.#lab?.voices?voiceDefs:[]),...studies,...atlas.records]){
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
  checkpoint(){return {save:this.exportSave(),beforeWord:structuredClone(this.#beforeWord)};}
  revisit(entry){
    const {save,beforeWord}=structuredClone(entry);
    save.notebook.marked=this.#state.getJson().marked;
    this.restore(save,beforeWord);
  }
  #index(key){return this.#indexes[key]??=new TextIndex(this.#texts[key]);}
  #saved(state){
    return state.marked.map(mark=>{
      const {key,ref}=locate(this.#texts,mark,state.edition);
      return {...this.#index(key).verse(ref),mark,work:corpora[key]};
    });
  }
  #tools(){
    return [titleTool,...(this.#lab?tools:[]),...(this.#lab?.voices?voiceTools:[])];
  }
  #home(state){
    const {edition,tab,tool,readFrom,home}=state;
    const workChoices=Object.entries(works).filter(([id])=>this.#keys.includes(id==='bom'?edition:id));
    const info={workChoices,questions:prompts.map(p=>p[0]),tools:this.#tools(),
      preview:state.starter?guideFor(state.starter):null};
    if(state.hasStudy){
      const model=this.#studies.get(tab==='search'?tool:state[tab]);
      const study=model?.label().title;
      const terms=[state.query,state.other].filter(Boolean).join(state.relation==='without'?' without ':state.relation==='or'?' or ':' + ');
      info.resume=tab==='search'?[state.book||works[state.work],study,terms].filter(Boolean).join(' · '):study;
    }
    if(home==='guide')info.guide=guidedReading(this.#index(edition),state.guideStep);
    if(home==='read'){
      const {key,ref}=locate(this.#texts,readFrom||this.#index(corpusKey(state)).lines[0].ref,edition);
      const {books,book,choices,chapter}=this.#index(key).chapter(ref,'');
      info.read={work:key===edition?'bom':key,books,book,choices,chapter,ref};
    }
    return info;
  }
  #preview(state,beforeWord=this.#beforeWord){
    const {tab,edition,width,query,other,relation,expand,page,book,verse}=state;
    const corpus=this.#index(tab==='search'?corpusKey(state):edition);
    const s={...state,lex:this.#lex,canReturn:!!beforeWord};
    const activeTool=tab==='search'?state.tool:tab==='pattern'?state.pattern:'';
    if(this.#tools().some(t=>t.id===activeTool))s.lesson=guideFor(activeTool);
    if(state.home){
      s.homeData=this.#home(state);
      if(state.home==='saved')s.saved=this.#saved(state);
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
      const args=[query,other,relation,expand,title];
      const searches=this.#keys.map(key=>{
        const {count,n,rate,verses}=this.#index(key).search(...args);
        return {key,count,n,rate,verses};
      });
      const found=corpus.search(...args).books;
      const books=found.map(({matches,...item})=>item);
      const byVoice=this.#lab?.voices&&state.shelf==='voices'?
        speakerMatches(this.#lab.voices,corpusKey(state),found.filter(b=>!book||b.name===book).flatMap(b=>b.matches),state.speaker):null;
      if(this.#lab?.voices)s.speakers=byVoice?.speakers||[];
      const results=corpus.page(query,book,page,other,relation,state.common?[]:this.#lex.common,expand,byVoice?.ids,title);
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
      return {...s,books,searches,start:start.ref,...results,analysis,tools:this.#tools(),questions:prompts.map(p=>p[0]),saved:this.#saved(state)};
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
  exportSave(){return {schemaVersion:1,notebook:this.#state.getJson()};}
  wordOptions(selection){
    return this.factory.create('wordStudy',selection).options(this.#texts,this.#state.getJson());
  }
  restore(save,beforeWord=null){
    const json=save?.notebook;
    if(save?.schemaVersion!==1||json?.type!=='notebook'||json.id!=='reader'||json.schemaVersion!==1 ||
      !['pattern','history','search'].includes(json.tab)||!['1830','modern'].includes(json.edition)||
      ![90,120,150].includes(json.width)||!Number.isSafeInteger(json.page)||json.page<0||
      typeof json.rate!=='boolean'||typeof json.query!=='string'||json.query.length>150||
      
      this.#studies.get(json.pattern)?.label().id[0]!=='M'||this.#studies.get(json.history)?.label().id[0]!=='H'||
      (json.selected!==null&&(typeof json.selected!=='string'||json.tab==='search')))throw new Error('Invalid notebook');
    const next=this.factory.create('notebook',json);
    const parsed=next.getJson();
    if(!['','start','read','questions','guide','saved'].includes(parsed.home)||typeof parsed.hasStudy!=='boolean'||
      ![parsed.starter,parsed.walkthrough].every(id=>id===''||this.#tools().some(t=>t.id===id))||
      !Number.isInteger(parsed.guideStep)||parsed.guideStep<0||parsed.guideStep>=guideLength||
      typeof parsed.readFrom!=='string'||(parsed.readFrom&&!locate(this.#texts,parsed.readFrom,parsed.edition))||
      typeof parsed.reference!=='string'||typeof parsed.chapter!=='string'||!Object.hasOwn(works,parsed.work)||!this.#keys.includes(corpusKey(parsed))||
      (parsed.tool===titleTool.id&&(parsed.query!==titleById.get(parsed.titleId)?.label||parsed.relation==='or'))||
      !(parsed.book===''||this.#index(corpusKey(parsed)).books.includes(parsed.book))||
      !(parsed.patternBook===''||this.#index(parsed.edition).books.includes(parsed.patternBook))||
      !['bom','kjv'].includes(parsed.titleSource)||!titleById.has(parsed.titleId)||
      !(parsed.tool===''||parsed.tool===titleTool.id||this.#studies.get(parsed.tool) instanceof LabStudy)||
      !Number.isSafeInteger(parsed.voice)||parsed.voice!==0&&!this.#lab?.voices?.people[parsed.voice]||
      !['','said','story','written','tagged'].includes(parsed.voiceKind)||typeof parsed.cleanStyle!=='boolean'||
      ![parsed.rank,parsed.step,parsed.theme].every(n=>Number.isSafeInteger(n)&&n>=0)||parsed.theme>=themes.length||
      ![64,128,256].includes(parsed.span)||![1,3,5].includes(parsed.depth)||typeof parsed.onlyHits!=='boolean'||
      ![parsed.actor,parsed.action,parsed.mode].every(v=>typeof v==='string'&&/^[a-z0-9]{0,24}$/.test(v))||
      !['with','or','without'].includes(parsed.relation)||typeof parsed.other!=='string'||parsed.other.length>150||
      !['words','books','saved','voices'].includes(parsed.shelf)||typeof parsed.expand!=='boolean'||typeof parsed.common!=='boolean'||
      !Number.isSafeInteger(parsed.speaker)||![-2,-1,0].includes(parsed.speaker)&&!this.#lab?.voices?.people[parsed.speaker]||
      !['percent','verses','mentions'].includes(parsed.scale)||![parsed.verse,parsed.focus].every(n=>Number.isSafeInteger(n)&&n>=0)||
      !Array.isArray(parsed.marked)||new Set(parsed.marked).size!==parsed.marked.length||
      !parsed.marked.every(r=>typeof r==='string'&&locate(this.#texts,r,parsed.edition)))throw new Error('Invalid study choices');
    const snapshot=this.#preview(next.getJson(),beforeWord);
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
    const reset=()=>{s.page=0;s.book='';};
    const restart=()=>{s.rank=0;s.step=0;};
    if(!['chapter','rank','step','mark','page','common','shelf','speaker','rate','verse','selected','scale'].includes(action))restart();
    if(['shelf','work','book','tool','titleId','query','other','companion','relation','expand','form','edition','preset','question','customize','clear','explore'].includes(action)&&s.speaker){
      s.speaker=0;s.page=0;
    }
    if(newStudy||['tool','study','tab','names','explore','question','clear'].includes(action)){
      s.mode='';s.action='';s.actor='';s.onlyHits=false;s.voice=0;s.voiceKind='';s.cleanStyle=false;
    }
    if(['work','book','edition'].includes(action))s.voice=0;
    if(['work','book','query','other','edition','form','relation','expand','companion','onlyHits','mode','preset'].includes(action)){
      s.actor='';s.action='';
    }
    const openQuery=(query,other='',book='')=>{
      Object.assign(s,{query,other,book,tool:'',tab:'search',page:0,selected:null,relation:'with',shelf:'words',expand:false});
    };
    switch(action){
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
        const {query,other,relation}=guideQuery(s.guideStep);
        openQuery(query,other);s.work='bom';s.relation=relation;break;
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
      case 'speaker':s.speaker=value;s.page=0;break;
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
    return [['edition','first query','relation','second query','mode','book','words','hits','verses','hits per 10000 words'],
      ...this.#keys.flatMap(key=>{
        const {books,key:q,second}=this.#index(key).search(s.query,s.other,s.relation,s.expand,title);
        return books.map(b=>[key,q,second?s.relation:'',second,title?'title · '+s.query:s.expand?'word forms':'exact',b.name,b.n,b.hits,b.verses,b.rate]);
      })];
  }
}
