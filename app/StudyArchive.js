// The archive is a storage adapter. All validation and state changes go through the interface.
const key='bom-analyst.study-v1';
const unavailable='This browser is keeping your work for this visit only. Use Back up my study before you close or reload.';
const conflict='Another tab has saved a newer study. Back up this copy before reloading to see the other one.';

export class StudyArchive {
  #ui; #storage; #last=null; #blocked='';
  constructor(ui,store){
    this.#ui=ui;
    try{
      this.#storage=store();
      this.#last=this.#storage.getItem(key);
    }catch{this.#blocked=unavailable;return;}
    if(this.#last!==null){
      try{this.#load(this.#last);}
      catch{this.#blocked='The previous study could not be opened. It is still in this browser. Back up new work before reloading or restore a good file.';}
    }
  }
  get warning(){return this.#blocked;}
  get message(){return this.#blocked||'Saved in this browser. Back up your study before changing devices or clearing browser data.';}
  text(){
    return JSON.stringify({format:'BoM Analyst study',version:1,study:this.#ui.exportSave()});
  }
  save(){
    if(this.#blocked)return;
    try{
      if(this.#last!==this.#storage.getItem(key)){this.#blocked=conflict;return;}
      const text=this.text();
      if(this.#last!==text)this.#storage.setItem(key,text);
      this.#last=text;
    }catch{this.#blocked=unavailable;}
  }
  #load(text){
    const file=JSON.parse(text);
    const save=file?.study,n=save?.notebook,j=save?.journal;
    if(file?.format!=='BoM Analyst study'||file.version!==1||!n||!j||
      !Array.isArray(j.finished)||typeof j.place!=='string'||!Array.isArray(j.entries))
      throw Error('Not a BoM Analyst study');
    // Never restore a modal without a history entry. Offer the reading, guide
    // and search independently on Home, keeping their filters and bookmarks.
    if(!['','start','read','reader','questions','guide','guides','saved'].includes(n.home)||
      typeof n.chapter!=='string'||typeof n.reference!=='string'||
      n.chapter&&!this.#ui.reference(n.chapter.replace(/^(?:modern|1830)\|/,''))?.ref||
      n.reference&&!this.#ui.reference(n.reference)?.ref)throw Error('Invalid reading location');
    if(!j.place&&(n.chapter||n.home==='reader'))j.place=n.chapter||n.readFrom;
    n.home='start';n.chapter='';n.reference='';
    this.#ui.restore(save);
  }
  restore(text){
    this.#load(text);
    if(this.#storage&&this.#blocked!==conflict)this.#blocked='';
    this.save();
  }
}

export function fitsCollection(filter,mark,personal,marked){
  const e=personal.entries[mark];
  switch(filter){
    case 'all':return true;
    case 'bookmarks':return marked.includes(mark);
    case 'notes':return !!e?.note;
    case 'highlights':return !!e?.color;
    default:return filter.startsWith('group:')&&!!e?.collections.includes(filter.slice(6));
  }
}
