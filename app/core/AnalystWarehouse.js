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
  constructor(factory,observer,{atlas,texts,studies=[],lab,scores}){
    this.factory=factory;
    this.observer=observer;
    this.#texts=structuredClone(texts);
    this.#lex=structuredClone(atlas.lex);
    this.#keys=Object.keys(corpora).filter(k=>texts[k]);
    this.#lab=lab&&scores?{index:key=>this.#index(key),lex:this.#lex,lab:structuredClone(lab),scores:structuredClone(scores)}:null;
    for(const record of [...(this.#lab?labDefs:[]),...studies,...atlas.records]){
      if(this.#studies.has(record.id))throw new Error('Duplicate ID');
      this.#studies.set(record.id,factory.create(record.type,record));
    }
    this.#state=factory.create('notebook',{id:'reader',pattern:this.#lab?'M25':studies[0]?.id||'M01'});
  }
  #index(key){return this.#indexes[key]??=new TextIndex(this.#texts[key]);}
  #preview(state){
    const {tab,edition,width,query,other,relation,expand,page,book,verse}=state;
    const corpus=this.#index(tab==='search'?corpusKey(state):edition);
    const s={...state,lex:this.#lex};
    if(state.chapter){
      const {key,ref,prefix}=locate(this.#texts,state.chapter,edition);
      s.reader={work:corpora[key],...this.#index(key).chapter(ref,prefix,tab==='search'?query:'',tab==='search'?other:'',expand)};
    }
    if(tab==='search'){
      const args=[query,other,relation,expand];
      const searches=this.#keys.map(key=>{
        const {count,n,rate,verses}=this.#index(key).search(...args);
        return {key,count,n,rate,verses};
      });
      const books=corpus.search(...args).books.map(({matches,...item})=>item);
      const results=corpus.page(query,book,page,other,relation,state.common?[]:this.#lex.common,expand);
      if(page>=Math.max(1,results.pages))throw new Error('Invalid page');
      const compare=this.#index(edition==='1830'?'modern':'1830');
      for(const r of results.rows){
        r.nearby=corpus.context(r.ref);
        if(state.work==='bom')r.alternate=compare.verse(r.ref);
      }
      const analysis=state.tool?this.#studies.get(state.tool).run(state,this.#lab):null;
      const start=book?corpus.lines.find(r=>r.book===book):corpus.lines[0];
      return {...s,books,searches,start:start.ref,...results,analysis,tools:this.#lab?tools:[],questions:prompts.map(p=>p[0]),saved:state.marked.map(mark=>{
        const {key,ref}=locate(this.#texts,mark,edition);
        return {...this.#index(key).verse(ref),mark,work:corpora[key]};
      })};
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
        view.passage=[corpus.verse(view.reference,query,other)];
        view.alternate=this.#index(edition==='1830'?'modern':'1830').verse(view.reference,query,other);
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
  restore(save){
    const json=save?.notebook;
    if(save?.schemaVersion!==1||json?.type!=='notebook'||json.id!=='reader'||json.schemaVersion!==1 ||
      !['pattern','history','search'].includes(json.tab)||!['1830','modern'].includes(json.edition)||
      ![90,120,150].includes(json.width)||!Number.isSafeInteger(json.page)||json.page<0||
      typeof json.rate!=='boolean'||typeof json.query!=='string'||json.query.length>150||
      
      this.#studies.get(json.pattern)?.label().id[0]!=='M'||this.#studies.get(json.history)?.label().id[0]!=='H'||
      (json.selected!==null&&(typeof json.selected!=='string'||json.tab==='search')))throw new Error('Invalid notebook');
    const next=this.factory.create('notebook',json);
    const parsed=next.getJson();
    if(typeof parsed.chapter!=='string'||!Object.hasOwn(works,parsed.work)||!this.#keys.includes(corpusKey(parsed))||
      !(parsed.book===''||this.#index(corpusKey(parsed)).books.includes(parsed.book))||
      !(parsed.tool===''||this.#studies.get(parsed.tool) instanceof LabStudy)||
      ![parsed.rank,parsed.step,parsed.theme].every(n=>Number.isSafeInteger(n)&&n>=0)||parsed.theme>=themes.length||
      ![64,128,256].includes(parsed.span)||![1,3,5].includes(parsed.depth)||typeof parsed.onlyHits!=='boolean'||
      ![parsed.actor,parsed.action,parsed.mode].every(v=>typeof v==='string'&&/^[a-z0-9]{0,24}$/.test(v))||
      !['with','or','without'].includes(parsed.relation)||typeof parsed.other!=='string'||parsed.other.length>150||
      !['words','books','saved'].includes(parsed.shelf)||typeof parsed.expand!=='boolean'||typeof parsed.common!=='boolean'||
      !['percent','verses','mentions'].includes(parsed.scale)||![parsed.verse,parsed.focus].every(n=>Number.isSafeInteger(n)&&n>=0)||
      !Array.isArray(parsed.marked)||new Set(parsed.marked).size!==parsed.marked.length||
      !parsed.marked.every(r=>typeof r==='string'&&locate(this.#texts,r,parsed.edition)))throw new Error('Invalid study choices');
    const snapshot=this.#preview(next.getJson());
    this.#state=next;
    this.observer.notify(snapshot);
  }
  command(action,value){
    const save=this.exportSave(),s=save.notebook;
    const reset=()=>{s.page=0;s.book='';};
    const restart=()=>{s.rank=0;s.step=0;};
    if(!['chapter','rank','step','mark','page','common','shelf','rate','verse','selected','scale'].includes(action))restart();
    if(['tool','study','tab','names','explore','question','clear'].includes(action)){
      s.mode='';s.action='';s.actor='';s.onlyHits=false;
    }
    if(['work','book','query','other','edition','form','relation','expand','companion','onlyHits','mode','preset'].includes(action)){
      s.actor='';s.action='';
    }
    const openQuery=(query,other='',book='')=>{
      Object.assign(s,{query,other,book,tool:'',tab:'search',page:0,selected:null,relation:'with',shelf:'words',expand:false});
    };
    switch(action){
      case 'chapter':s.chapter=value;break;
      case 'work':s.work=value;reset();break;
      case 'tool':s.tool=value;break;
      case 'mode':s.mode=value;break;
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
        Object.assign(s,{tab:'search',work:'bom',tool:s.pattern,selected:null,page:0,book:'',onlyHits:false});
        if(['M27','M29'].includes(s.tool)){
          const [,a,b]=themes[s.theme];s.query=a;s.other=s.tool==='M29'?b:'';s.relation='with';s.expand=true;
        }
        break;
      case 'names':Object.assign(s,{tab:'pattern',pattern:'M13',focus:0,verse:0,selected:null});break;
      case 'tab':s.tab=value;s.selected=null;s.verse=0;break;
      case 'study': if(s.tab==='search')throw new Error('Select a collection');
        s[s.tab]=value;s.focus=0;s.verse=0;s.selected=null;break;
      case 'focus':s.focus=value;s.selected=null;s.verse=0;break;
      case 'verse':s.verse=value;break;
      case 'scale':
        s.scale=value;
        // "Both" is an intersection of verses. Keep the book when changing to mentions.
        if(value==='mentions'&&s.selected?.startsWith('2-')){s.selected='0-'+s.selected.slice(2);s.verse=0;}
        break;
      case 'question':{
        const [,q,b]=prompts[value];
        openQuery(q,b);s.expand=true;break;
      }
      case 'explore':{
        const picked=this.#studies.get(s.pattern).project(s).current;
        s.work='bom';openQuery(picked.query,picked.other,picked.book);break;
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
      case 'page':s.page=value;break;
      case 'rate':s.rate=value;break;
      default:throw new Error('Unsupported command');
    }
    if(action==='edition'&&s.selected){
      const study=this.#studies.get(s[s.tab]);
      if(!study.project(s,this.#index(value).order).options.includes(s.selected))s.selected=null;
    }
    this.restore(save);
  }
  csv(tool=false){
    const s=this.#state.getJson();
    const model=this.#studies.get(s.tab==='pattern'?s.pattern:tool?s.tool:'');
    if(model instanceof LabStudy)return model.run(s,this.#lab,true);
    if(s.tab!=='search')return this.#studies.get(s[s.tab]).csv(s);
    return [['edition','first query','relation','second query','mode','book','words','hits','verses','hits per 10000 words'],
      ...this.#keys.flatMap(key=>{
        const {books,key:q,second}=this.#index(key).search(s.query,s.other,s.relation,s.expand);
        return books.map(b=>[key,q,second?s.relation:'',second,s.expand?'word forms':'exact',b.name,b.n,b.hits,b.verses,b.rate]);
      })];
  }
}
