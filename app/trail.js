// Browser history contains anonymous indices only. The live app keeps the
// actual filters, chapter selection and scroll positions in this tab.
const destinations=new Set(['tab','home','homeSearch','homeTitles','startTool','chooseGuide','readPage','guideResults','question','guideStep',
  'guideFinish','resume','study','tool','names','customize','explore','voiceExample','wordStudy','israelPhrase','tryConnection',
  'comparePassages','reopenFinding','reference','chapter','relation','distance','speaker','audience','page','selected','book','work','titleId','companion','followPair','rank','step','focus','verse','preset','mode']);

export default class ReadingTrail {
  #ui; #browser; #capture; #restore; #refresh;
  #entries=[]; #at=0; #id=String(Math.random()); #native=true;
  constructor(ui,capture,restore,refresh,browser=window){
    this.#browser=browser;
    this.#ui=ui;this.#capture=capture;this.#restore=restore;this.#refresh=refresh;
    this.#entries.push({via:'start'});
    try{
      this.#browser.history.scrollRestoration='manual';
      this.#browser.history.replaceState(this.#key(),'');
    }catch{this.#native=false;}
    this.#browser.addEventListener('popstate',e=>{
      if(e.state?.readingTrail===this.#id&&this.#entries[e.state.page])this.#visit(e.state.page);
    });
  }
  #key(){return {readingTrail:this.#id,page:this.#at};}
  reset(){
    this.#at=0;this.#entries=[{via:'start'}];this.#id=String(Math.random());
    if(this.#native)try{this.#browser.history.replaceState(this.#key(),'');}catch{this.#native=false;}
    this.#refresh();
  }
  get canGoBack(){return this.#at>0;}
  #save(){
    Object.assign(this.#entries[this.#at],{entry:this.#ui.checkpoint(),position:this.#capture()});
  }
  #visit(to){
    if(to===this.#at)return;
    this.#save();
    for(const dialog of this.#browser.document.querySelectorAll('dialog[open]:not(#chapterReader)'))dialog.close();
    this.#at=to;
    const {entry,position}=this.#entries[to];
    this.#ui.revisit(entry);
    this.#restore(position);
    this.#refresh();
  }
  back(kind){
    if(!this.canGoBack)return;
    let to=this.#at-1;
    if(kind==='close'){
      while(to>0&&this.#entries[to].entry.save.notebook.chapter)to--;
      const picker=this.#entries[to].entry.save.notebook;
      if(picker.home==='read')picker.readFrom=this.#ui.exportSave().notebook.readFrom;
    }
    if(kind==='returnReading'){
      let origin=this.#at;
      while(origin>0&&!['wordStudy','israelPhrase'].includes(this.#entries[origin].via))origin--;
      if(origin)to=origin-1;
    }
    if(this.#native){
      try{this.#browser.history.go(to-this.#at);return;}catch{this.#native=false;}
    }
    this.#visit(to);
  }
  run(action,value){
    const before=this.#ui.exportSave().notebook;
    if(action==='chapter'&&!value&&this.canGoBack)return this.back('close');
    if(action==='returnReading'&&this.canGoBack)return this.back('returnReading');
    const move=destinations.has(action)&&!(action==='home'&&value===before.home&&!before.chapter)
      &&!(action==='tab'&&value===before.tab&&!before.home)&&!(action==='chapter'&&value===before.chapter);
    if(move)this.#save();
    this.#ui.command(action,value);
    if(!move)return;
    this.#entries.splice(++this.#at);
    this.#entries.push({via:action});
    if(this.#native){
      try{this.#browser.history.pushState(this.#key(),'');}catch{this.#native=false;}
    }
    this.#refresh();
  }
}
