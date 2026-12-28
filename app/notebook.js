import {StudyArchive,fitsCollection} from '#app/StudyArchive.js';
import {noteEditor} from '#app/personalView.js';
import {esc} from '#app/charts.js';
import {colors} from '#app/core/StudyJournal.js';

const $=q=>document.querySelector(q);
function download(text,name,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
const backup=archive=>download(archive.text(),'my-scripture-study-'+new Date().toISOString().slice(0,10)+'.json','application/json');

export function printable(study,personal){
  return '<h1>'+esc(study.title)+'</h1><p>'+esc(study.description)+'</p>'+study.rows.map(r=>{
    const e=personal.entries[r.mark];
    return '<article><h2>'+esc(r.ref)+(r.work?' · '+esc(r.work):'')+'</h2>'+
      '<p class="tone-'+(e?.color||'')+'">'+esc(r.body)+'</p>'+
      (r.question?'<p><strong>'+esc(r.question)+'</strong></p>':'')+
      (e?.color?'<small>'+colors[e.color]+' highlight</small> ':'')+
      (e?.collections.length?'<small>'+e.collections.map(esc).join(' · ')+'</small>':'')+
      (e?.note?'<p class="printed-note">'+esc(e.note)+'</p>':'')+'</article>';
  }).join('');
}
const paperStyle='body{font:19px/1.55 Georgia,serif;color:#39312b;max-width:42em;margin:2em auto;padding:0 16px;overflow-wrap:anywhere}article{break-inside:avoid;border-top:1px solid #988e92}h1{line-height:1.1}h2{font:600 17px system-ui}small{font-family:system-ui}.printed-note{white-space:pre-wrap;border-left:3px solid #638090;padding-left:1em}';

export default class NotebookControls {
  #ui;#archive;#trail;#filter='all';#timer;#restoring=false;
  constructor(ui,trail,reset){
    this.#ui=ui;this.#trail=trail;
    this.#archive=new StudyArchive(ui,()=>window.localStorage);
    document.addEventListener('change',e=>{
      if(e.target.matches('.notebook-filter')){
        this.#filter=e.target.value;
        this.#filterRows(this.#ui.getSnapshot());
      }
    });
    document.addEventListener('scroll',e=>{
      if(e.target===document||e.target.classList?.contains('chapter-scroll')){
        clearTimeout(this.#timer);
        this.#timer=setTimeout(()=>this.capture(),180);
      }
    },true);
    window.addEventListener('pagehide',()=>this.capture());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.capture();});
    $('#restore-study').addEventListener('change',async e=>{
      const input=e.target,file=input.files[0];
      input.value='';
      if(!file)return;
      const d=$('#study-prompt');
      d.innerHTML='<h2>Restore this study?</h2><p>'+esc(file.name)+'</p><p>This replaces your notebook and reading progress. Back up your current study first if you want to keep both.</p>'+
        '<div class="notebook-actions"><button data-copy>Back up current study</button><button data-cancel>Cancel</button><button class="dialog-done" data-confirm>Replace my study</button></div><p role="alert"></p>';
      d.querySelector('[data-copy]').onclick=()=>backup(this.#archive);
      d.querySelector('[data-cancel]').onclick=()=>d.close();
      d.querySelector('[data-confirm]').onclick=async event=>{
        const button=event.currentTarget;
        button.disabled=true;
        try{
          const text=await file.text();
          if(!d.open||!button.isConnected)return;
          this.#restoring=true;
          this.#archive.restore(text);
          this.#filter='all';
          reset();
          this.#trail.reset();
          d.close();
          window.scrollTo(0,0);
          this.#status('Study restored. '+this.#archive.message);
        }catch{
          d.querySelector('[role=alert]').textContent='This file could not be restored. Choose a BoM Analyst backup (.json).';
        }finally{this.#restoring=false;button.disabled=false;}
      };
      d.showModal();
    });
  }
  #status(text){
    for(const el of document.querySelectorAll('.storage-status')){
      el.hidden=el.classList.contains('warning-only')&&!this.#archive.warning||el.classList.contains('saved-only')&&!!this.#archive.warning;
      el.textContent=this.#archive.message;
    }
    const notice=$('#study-status');
    notice.textContent=text||(this.#archive.warning&&this.#ui.exportSave().notebook.home==='start'?this.#archive.warning:'');
    notice.hidden=!notice.textContent;
  }
  capture(){
    const box=$('#chapterReader[open] .chapter-scroll')||$('.reader-lines');
    if(!box)return;
    const modal=box.matches('.chapter-scroll');
    const line=modal?box.getBoundingClientRect().top:$('.study-path').getBoundingClientRect().bottom;
    // Buttons below a verse can still be visible when the reader has already
    // reached the next verse. Use the lines of scripture as the anchor.
    const rows=[...box.children];
    const top=rows.find(el=>el.querySelector('.passage').getBoundingClientRect().bottom>line+12);
    const atEnd=modal?box.scrollTop+box.clientHeight>=box.scrollHeight-2:
      window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2;
    const target=atEnd&&rows.find(el=>modal?el.classList.contains('reading-now'):el.dataset.verse===box.dataset.target);
    const row=target&&target.getBoundingClientRect().top>=line-12?target:top;
    const mark=row?.dataset.verse||row?.querySelector('[data-act="mark"]')?.dataset.x;
    if(mark&&this.#ui.keepPlace(mark)){
      this.#archive.save();
      this.#status();
    }
  }
  #filterRows(s){
    const field=$('.notebook-filter');
    if(!field&&$('.book-list'))this.#filter='all';
    if(field){
      field.value=this.#filter;
      if(!field.value)field.value=this.#filter='all';
    }
    let count=0;
    for(const row of document.querySelectorAll('.book-list [data-record]')){
      row.hidden=!fitsCollection(this.#filter,row.dataset.record,s.personal,s.marked);
      if(!row.hidden)count++;
    }
    if($('.book-empty'))$('.book-empty').hidden=!!count;
    if($('.filter-count'))$('.filter-count').textContent=count+(count===1?' verse':' verses');
    const print=$('.notebook [data-act=printStudy]');
    if(print)print.disabled=!count;
  }
  get storageMessage(){return this.#archive.message;}
  render(s){
    if(!this.#restoring)this.#archive.save();
    if(s.reader||s.home==='reader')requestAnimationFrame(()=>this.capture());
    this.#status();
    this.#filterRows(s);
    const scope=s.reader?$('#chapterReader'):$('#app');
    for(const verse of scope.querySelectorAll('.verse[data-ref]')){
      const ref=verse.dataset.ref;
      const source=verse.dataset.source;
      const pin=verse.dataset.mark||(['1830','modern'].includes(source)&&source!==s.edition?source+'|'+ref:ref);
      const e=s.personal.entries[pin];
      if(e?.color)verse.classList.add('tone-'+e.color);
    }
  }
  #edit(mark){
    const dialog=$('#verse-editor'),s=this.#ui.getSnapshot();
    dialog.innerHTML=noteEditor(mark,s.personal);
    this.#status();
    dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
    const clear=dialog.querySelector('[data-clear]');
    if(clear)clear.onclick=()=>{
      dialog.querySelector('textarea').value='';
      dialog.querySelector('[name=tint]').checked=true;
    };
    dialog.querySelector('[data-done]').onclick=()=>{
      const note=dialog.querySelector('textarea').value.trim();
      const color=dialog.querySelector('[name=tint]:checked').value;
      const groups=[...dialog.querySelectorAll('[name=group]:checked')].map(c=>c.value);
      const name=dialog.querySelector('[name=newGroup]').value.trim();
      if(name&&!groups.includes(name))groups.push(name);
      const scope=$('#chapterReader[open]')||$('#app');
      const anchor=[...scope.querySelectorAll('[data-act=note]')].find(el=>el.dataset.x===mark&&el.getClientRects().length);
      const top=anchor?.getBoundingClientRect().top;
      this.#ui.command('annotate',{mark,note,color,collections:groups});
      dialog.close();
      const root=$('#chapterReader[open]')||$('#app');
      const btn=[...root.querySelectorAll('[data-act=note]')].find(el=>el.dataset.x===mark&&el.getClientRects().length);
      if(btn){
        btn.focus({preventScroll:true});
        if(top!==undefined&&!$('#chapterReader').open)window.scrollBy(0,btn.getBoundingClientRect().top-top);
      }
      if(this.#archive.warning)this.#status(this.#archive.warning);
    };
    dialog.showModal();dialog.scrollTop=0;
  }
  #print(){
    const study=this.#ui.printStudy(),s=this.#ui.getSnapshot();
    if(s.home==='saved'){
      study.rows=study.rows.filter(r=>fitsCollection(this.#filter,r.mark,s.personal,s.marked));
      study.description=$('.notebook-filter')?.selectedOptions[0]?.textContent||study.description;
    }
    const d=$('#study-prompt'),html=printable(study,s.personal);
    d.innerHTML='<div class="row journal-title"><h2>Print preview</h2><button data-cancel>Close</button></div>'+
      '<p>Includes your notes on these verses. If printing is blocked, download the printable copy and open it in a browser.</p>'+
      '<div class="notebook-actions"><button class="dialog-done" data-print>Print or save PDF</button><button data-download>Download printable copy</button></div>'+
      '<section class="print-sheet">'+html+'</section>';
    d.querySelector('[data-cancel]').onclick=()=>d.close();
    d.querySelector('[data-print]').onclick=()=>{
      // Print in normal document flow so long chapters can span pages.
      const paper=d.querySelector('.print-sheet').cloneNode(true);
      paper.id='print-pages';
      document.body.append(paper);
      try{window.print();}finally{paper.remove();}
    };
    d.querySelector('[data-download]').onclick=()=>download('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(study.title)+'</title><style>'+paperStyle+'</style><body>'+html+'</body></html>','printable-study.html','text/html;charset=utf-8');
    d.showModal();d.scrollTop=0;
  }
  handle(act,x){
    if(act==='note')this.#edit(x);
    else if(act==='backup')backup(this.#archive);
    else if(act==='restoreFile')$('#restore-study').click();
    else if(act==='printStudy')this.#print();
    else return false;
    return true;
  }
}
