import {esc,passage} from '#app/charts.js';

const preferenceKey='bom-analyst.display-v1';
const sizeNames={standard:'Regular',large:'Large',largest:'Extra large'};

export class ComfortPanel {
  #ui;#panel;#remember=true;#before;#after;
  constructor(ui,before,after){
    this.#ui=ui;this.#panel=document.querySelector('#comfort');
    this.#before=before;this.#after=after;
    try{
      const data=localStorage.getItem(preferenceKey);
      if(data)ui.preferences(JSON.parse(data));
    }catch{this.#remember=false;}
    this.#apply();
    this.#panel.addEventListener('change',e=>{
      const el=e.target;
      const changes={[el.name]:el.name==='size'?el.value:el.checked};
      if(el.name!=='enabled')changes.enabled=true;
      this.#before();
      const prefs=ui.preferences(changes);
      try{localStorage.setItem(preferenceKey,JSON.stringify(prefs));this.#remember=true;}
      catch{this.#remember=false;}
      this.#apply();this.#after();
    });
    this.#panel.querySelector('button').addEventListener('click',()=>this.#panel.close());
  }
  #apply(){
    const p=this.#ui.preferences(),root=document.documentElement;
    root.dataset.comfort=p.enabled?p.size:'off';
    root.classList.toggle('ink-plus',p.enabled&&p.contrast);
    root.classList.toggle('spacious',p.enabled&&p.room);
    for(const btn of document.querySelectorAll('[data-act="comfort"]'))btn.setAttribute('aria-pressed',p.enabled);
    for(const el of this.#panel.querySelectorAll('input'))el.checked=el.name==='size'?el.value===p.size:p[el.name];
    this.#panel.querySelector('.display-note').textContent=this.#remember?'This browser remembers your reading settings.':'This browser only keeps your settings until you reload.';
    this.#panel.querySelector('.sample-state').textContent=p.enabled?sizeNames[p.size]+' text':'Comfort mode off';
  }
  open(){
    this.#apply();
    this.#panel.showModal();
    this.#panel.scrollTop=0;
  }
}

export class ConnectionLesson {
  #dialog;#ui;#try;
  constructor(ui,apply){
    this.#ui=ui;this.#try=apply;
    this.#dialog=document.querySelector('#connections');
    this.#dialog.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.dataset.rule)this.show(b.dataset.rule);
      else{
        this.#dialog.close();
        if(b.dataset.try)this.#try(b.dataset.try);
      }
    });
  }
  show(relation){
    const d=this.#dialog,v=this.#ui.connections(relation);
    d.innerHTML=`<div class="row"><h2 id="connections-title">How words connect</h2><button class="dialog-done">Close</button></div>
      <p>Try the three choices below. Watch which verses stay in your search.</p>
      <div class="examples-switch" role="group" aria-label="Choose a search rule">
      ${v.options.map(([id,label])=>'<button data-rule="'+id+'" aria-pressed="'+(relation===id)+'">'+label+'</button>').join('')}</div>
      <div class="rule-story" aria-live="polite"><strong>Faith ${v.label.toLowerCase()} hope</strong>
      <p>${v.rule}</p><b>Keep ${v.kept} of these ${v.examples.length} verses</b></div>
      ${v.examples.map(({row,kept,why})=>'<article class="sample-result '+(kept?'kept':'omitted')+'"><div class="row"><b>'+esc(row.ref)+'</b><strong>'+(kept?'✓ Keep':'− Leave out')+'</strong></div><p class="passage">'+passage([row])+'</p><p>'+esc(why)+'</p></article>').join('')}
      <button class="use-example" data-try="${v.relation}">See all ${v.total} Book of Mormon verses →</button>
      <p class="small-print">Opens this example in Word Explorer with exact words. Back returns to your study.</p>`;
    if(!d.open)d.showModal();
    d.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    d.scrollTop=0;
  }
}
