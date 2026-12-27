import BaseModel from '#app/core/BaseModel.js';
import {corpora,locate} from '#app/core/Library.js';
import {alternatives,tokens} from '#app/core/TextIndex.js';
import {titleTool,titleById} from '#app/core/DivineTitles.js';

// Build the menu and the eventual search from the same source verse and terms.
// The client can select an offered action, never supply a replacement notebook.
export default class WordStudy extends BaseModel {
  static modelType='wordStudy';
  options(texts,state){
    const {word,ref,source,base}=this.json;
    const {key}=locate(texts,ref,['1830','modern'].includes(source)?source:state.edition);
    if((source&&source!==key)||typeof word!=='string'||!/^[a-z]+$/i.test(word)||
      !tokens(texts[key][ref]).includes(word.toLowerCase()))throw Error('Choose a word in the verse');
    const current=state.hasStudy&&state.tab==='search'&&!state.home;
    const title=current&&state.tool===titleTool.id;
    const forms=title?titleById.get(state.titleId).forms.join(', '):'';
    const existing=title&&forms.length<=150?forms:current&&!title?state.query:'';
    const initial=existing.trim().toLowerCase()===word.toLowerCase()?'':existing;
    const anchor=base===undefined?initial:base;
    if(typeof anchor!=='string'||anchor.length>150)throw Error('Invalid search phrase');
    const first=anchor.trim(),actions=[];
    const add=(id,label,description,query,other='',relation='with')=>{
      actions.push({id,label,description,query,other,relation});
    };
    add('explore','Explore “'+word+'”','Find this word and its usual forms.',word);
    if(alternatives(first).length){
      const a='“'+first+'”',b='“'+word+'”';
      add('with','With',a+' and '+b+' in the same verse',first,word);
      add('or','Or','Either '+a+' or '+b+' or both',first,word,'or');
      add('without','Without',a+' in verses that leave out '+b,first,word,'without');
      const phrase=first+' '+word;
      if(!first.includes(',')&&phrase.length<=150)add('phrase','Add to phrase','Find “'+phrase+'” together in this order.',phrase);
    }
    const edition=key==='1830'||key==='modern'?key:state.edition;
    return {ref,word,work:key===edition?'bom':key,edition,scope:corpora[key],base:anchor,actions,
      replacing:!!(current&&state.other),title:!!title};
  }
  search(texts,state){
    const {work,edition,actions}=this.options(texts,state);
    const chosen=actions.find(a=>a.id===this.json.choice);
    if(!chosen)throw Error('Choose an available word action');
    const {query,other,relation}=chosen;
    return {work,edition,query,other,relation,expand:true};
  }
}
