import {findingDialog} from '#app/researchView.js';

export default class ResearchControls {
  #ui;#dialog;#trail;#status;#showStart;
  constructor(ui,trail,dialog,status,showStart){
    this.#ui=ui;this.#dialog=dialog;this.#trail=trail;this.#status=status;this.#showStart=showStart;
    document.addEventListener('click',e=>{
      const target=e.target.closest('[data-research]');
      if(!target)return;
      const {research,value}=target.dataset;
      try{this.#run(research,value);}
      catch(error){
        const warning=(dialog.open?dialog:document).querySelector('.research-warning');
        if(!warning)throw error;
        warning.textContent=error.message;
        warning.scrollIntoView({block:'nearest'});
      }
    });
    dialog.addEventListener('input',e=>{
      if(e.target.name!=='filterFindings')return;
      const q=e.target.value.trim().toLowerCase();
      for(const article of dialog.querySelectorAll('.finding-card'))article.hidden=!article.textContent.toLowerCase().includes(q);
      dialog.querySelector('.finding-empty').hidden=!!dialog.querySelector('.finding-card:not([hidden])');
    });
    document.addEventListener('input',e=>{
      const panel=e.target.closest('.compare-inputs');
      if(!panel)return;
      if(e.target.name==='comparisonExample')return;
      if(e.target.name==='pattern')panel.querySelector('.phrase-width').hidden=e.target.value!=='M43';
      panel.querySelector('.compare-draft').hidden=false;
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.isComposing&&e.target.closest('.compare-inputs')&&e.target.matches('input')){
        e.preventDefault();document.querySelector('[data-research=apply]').click();
      }
    });
  }
  #open(mode,id){
    const d=this.#dialog,items=this.#ui.findings();
    const item=mode==='record'?this.#ui.findings('draft'):items.find(f=>f.id===id);
    d.innerHTML=findingDialog(mode,item,items,this.#status());
    if(!d.open)d.showModal();
    d.scrollTop=0;
    const focus=d.querySelector('h2');
    focus.tabIndex=-1;focus.focus({preventScroll:true});
  }
  #focus(selector){
    const panel=document.querySelector(selector);
    if(panel){panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});}
  }
  #run(a,x){
    const dialog=this.#dialog;
    const input=name=>document.querySelector('.compare-inputs [name="'+name+'"]').value;
    if(['record','results','row','page','examples','position'].includes(a)&&document.querySelector('.compare-draft:not([hidden])'))
      throw Error('Choose Compare now to run your new settings first.');
    switch(a){
      case 'results':return this.#focus('.compare-score');
      case 'examples':return this.#focus('.feature-chart');
      case 'position':
        this.#trail.run('comparePassages',{inputs:{part:x}});
        return this.#focus('.compare-score');
      case 'compare':
        dialog.close();
        this.#trail.run('comparePassages',x?{ref:x}:{});
        return this.#showStart();
      case 'example':{
        const example=input('comparisonExample');
        if(!example)throw Error('Choose an example above first.');
        this.#trail.run('comparePassages',{example:+example});
        return this.#focus('.compare-score');
      }
      case 'apply':case 'swap':case 'sort':{
        const {a:left,b,editionA,editionB,limit,part,width}=Object.fromEntries(
          ['a','b','editionA','editionB','limit','part','width'].map(k=>[k,input(k).trim()]));
        if(!left||!b)throw Error('Enter a chapter or verse range on both sides.');
        const pair=a==='swap'?{a:b,b:left,editionA:editionB,editionB:editionA}:{a:left,b,editionA,editionB};
        const inputs={...pair,part,limit:+limit,width:+width,...(a==='sort'?{order:x}:{})};
        this.#trail.run('comparePassages',{inputs,pattern:input('pattern')});
        return this.#focus(a==='sort'?'.feature-chart':'.compare-score');
      }
      case 'row':case 'page':
        this.#trail.run('comparisonRow',+x);
        return this.#focus(a==='row'?'.comparison-evidence':'.feature-chart');
      case 'record':case 'list':case 'edit':case 'delete':return this.#open(a,x);
      case 'confirm':
        this.#ui.findings('delete',{id:x});return this.#open('list');
      case 'save':{
        const fields=Object.fromEntries([...dialog.querySelectorAll('[name]')].map(e=>[e.name,e.value]));
        if(!fields.title.trim())throw Error('Give your finding a title first.');
        this.#ui.findings(x?'edit':'create',{...fields,id:x});
        return this.#open('list');
      }
      case 'reopen':
        this.#trail.run('reopenFinding',x);dialog.close();
        return this.#showStart();
      case 'report':{
        const text=this.#ui.findings('report',{id:x});
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
        link.download='scripture-finding.txt';link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),2000);
        return;
      }
      case 'close':return dialog.close();
    }
  }
}
