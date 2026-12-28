import {works} from '#app/core/Library.js';
import {frame,referencePage,trailList,trailPage,editTrail} from '#app/shelfView.js';

export default class StudyShelf {
  #ui;#dialog;#navigate;#status;#request;#work;#current;#mark;#index;#backIndex;
  constructor(ui,dialog,navigate,status){
    this.#ui=ui;this.#dialog=dialog;this.#navigate=navigate;this.#status=status;
    document.addEventListener('click',e=>{
      const target=e.target.closest('[data-shelf]');
      if(!target)return;
      const {shelf,value='',work}=target.dataset;
      if(work||!this.#dialog.open)this.#work=work||ui.exportSave().notebook.work;
      this.#safe(()=>this.#run(shelf,value));
    });
    // A restricted embed may disallow native form submission, even locally.
    const submit=group=>this.#safe(()=>{
      const field=group.querySelector('[name]');
      if(!field.reportValidity())return;
      const a=group.dataset.submit;
      if(a==='find')return this.#run('find',field.value.trim());
      const data={[field.name]:field.value};
      if(a==='create'&&this.#mark)data.mark=this.#mark;
      this.#update(a,data);
    });
    dialog.addEventListener('click',e=>{
      if(e.target.closest('[data-go]'))submit(e.target.closest('[data-submit]'));
    });
    dialog.addEventListener('keydown',e=>{
      const group=e.target.closest('[data-submit]');
      if(!e.isComposing&&e.key==='Enter'&&e.target.matches('input')&&group){
        e.preventDefault();submit(group);
      }
    });
    dialog.addEventListener('change',e=>{
      const {name,value,files}=e.target;
      if(['region','zoom','place'].includes(name))this.#safe(()=>this.#run(name,value));
      if(name==='import'&&files[0])this.#safe(async()=>{
        const file=files[0];e.target.value='';
        const text=await file.text();
        if(dialog.open&&e.target.isConnected)this.#update('import',{file:JSON.parse(text)});
      });
    });
  }
  async #safe(fn){
    try{await fn();}
    catch(e){
      const alert=this.#dialog.querySelector('[role=alert]');
      if(!alert||!this.#dialog.open)throw e;
      alert.textContent=e instanceof SyntaxError||e instanceof TypeError?'Could not open this file. Choose a BoM Analyst trail file.':e.message;
      this.#dialog.scrollTop=0;
    }
  }
  #render(body,tab='trails',stop){
    const d=this.#dialog;
    d.innerHTML=frame(tab,body);
    if(!d.open)d.showModal();
    d.scrollTop=0;
    const item=Number.isInteger(stop)&&d.querySelector('[data-stop="'+stop+'"]');
    if(item){
      item.tabIndex=-1;
      item.focus({preventScroll:true});
      item.scrollIntoView({block:'center'});
    }else{
      const heading=d.querySelector('h2');
      heading.tabIndex=-1;heading.focus({preventScroll:true});
    }
  }
  #lookup(request){
    const data=this.#ui.aids(request);
    this.#request={...request};
    if(data.selected)Object.assign(this.#request,{id:data.selected.id,region:data.region});
    this.#render(referencePage(request.tab,data,request.query,works[this.#work]),request.tab);
  }
  #update(action,data={}){
    const id=this.#current?.id,index=this.#index;
    const result=this.#ui.trails(action,{id,index,...data});
    if(action==='delete')return this.#run('list');
    this.#current=result;
    this.#mark='';
    const stop=action==='up'?index-1:action==='down'?index+1:
      ['caption','remove'].includes(action)?index:action==='append'?result.stops.length-1:undefined;
    this.#render(trailPage(result,this.#status()),'trails',stop);
  }
  #run(action,v=''){
    const r=this.#request;
    switch(action){
      case 'done':return this.#dialog.close();
      case 'passage':case 'explore':
        this.#dialog.close();
        return this.#navigate(action,v,this.#work);
      case 'dictionary':case 'map':case 'language':
        document.querySelector('#word-menu').close();
        document.querySelector('#connections').close();
        return this.#lookup({tab:action,query:v||(action==='language'?'John 3:16':''),zoom:0,region:v?0:1});
      case 'find':return this.#lookup({tab:r.tab,query:v||(r.tab==='language'?'John 3:16':''),region:v?0:1,zoom:v?1:0});
      case 'term':this.#backIndex=r.index;return this.#lookup({...r,id:+v,index:0});
      case 'backTerm':return this.#lookup({...r,id:null,index:this.#backIndex});
      case 'verseWords':return this.#lookup({tab:'language',query:v});
      case 'page':return this.#lookup({...r,index:+v});
      case 'region':return this.#lookup({tab:'map',query:'',region:+v,zoom:0});
      case 'site':return this.#lookup({tab:'map',query:'',id:+v,region:0,zoom:1});
      case 'nearby':return this.#lookup({...r,index:0,query:'',zoom:1});
      case 'place':return this.#lookup({...r,id:+v,index:0,query:'',zoom:r.query?1:r.zoom});
      case 'zoom':return this.#lookup({...r,zoom:+v,index:0});
      case 'add':case 'list':case 'trails':
        this.#mark=action==='add'?v:'';
        return this.#render(trailList(this.#ui.trails(),this.#mark));
      case 'appendMark':return this.#update('append',{id:v,mark:this.#mark});
      case 'read':return this.#update('read',{id:v});
      case 'example':return this.#update('example');
      case 'up':case 'down':this.#index=+v;return this.#update(action);
      case 'remove':case 'delete':case 'rename':case 'share':case 'edit':
        this.#index=+v;
        return this.#render(editTrail(this.#current,action,this.#index));
      case 'confirmRemove':return this.#update('remove');
      case 'confirmDelete':return this.#update('delete');
      case 'download':{
        const file=this.#ui.trails('share',{id:this.#current.id});
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
        a.download=(file.title.replace(/[^a-z0-9]+/ig,'-')||'study')+'.trail.json';
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return;
      }
    }
  }
}
