import {esc} from '#app/charts.js';

export default class WordMenu {
  #dialog;
  #selection;
  #options;
  #search;
  constructor(dialog,options,search){
    this.#dialog=dialog;
    this.#options=options;
    this.#search=search;
    document.addEventListener('click',e=>{
      const word=e.target.closest('.verse-word');
      if(word&&!e.target.closest('button,a')&&window.getSelection()?.isCollapsed!==false)
        this.open(word.closest('.verse'),word.textContent);
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&e.target.matches('.verse[data-ref]')){
        e.preventDefault();this.open(e.target);
      }
    });
    dialog.addEventListener('click',e=>{
      const action=e.target.closest('[data-choice]');
      if(action){
        dialog.close();
        this.#search({...this.#selection,choice:action.dataset.choice});
      }else if(e.target.closest('[data-cancel]'))dialog.close();
    });
    dialog.addEventListener('input',e=>{
      if(e.target.name==='base')this.#selection.base=e.target.value;
      else if(e.target.name==='word')this.#selection.word=e.target.value;
      else return;
      this.#actions();
    });
  }
  #actions(){
    const {actions,work,word,ref}=this.#options(this.#selection);
    const button=a=>'<button type="button" data-choice="'+a.id+'"><b>'+esc(a.label)+'</b><span>'+esc(a.description)+'</span></button>';
    this.#dialog.querySelector('.picked-word').textContent=this.#selection.word;
    this.#dialog.querySelector('.word-alone').innerHTML=button(actions[0])+
      '<button type="button" data-shelf="dictionary" data-value="'+esc(word)+'" data-work="'+esc(work)+'"><b>1828 dictionary</b><span>Look up “'+esc(word)+'” in older English.</span></button>'+
      (work==='kjv'?'<button type="button" data-shelf="language" data-value="'+esc(ref)+'" data-work="kjv"><b>Bible words</b><span>See the Hebrew, Aramaic or Greek words in this verse.</span></button>':'');
    this.#dialog.querySelector('.word-pairs').innerHTML=actions.slice(1).map(button).join('')||
      '<p>Enter another word above to see With, Or and Without.</p>';
  }
  open(verse,word){
    const {ref,source}=verse.dataset;
    const words=[...new Set([...verse.querySelectorAll('.verse-word')].map(el=>el.textContent))];
    if(!words.length)return;
    this.#selection={ref,source,word:word||words[0]};
    const info=this.#options(this.#selection);
    this.#selection.base=info.base;
    const select='<label>Word from the verse<select name="word">'+words.map(w=>'<option'+(w===info.word?' selected':'')+'>'+esc(w)+'</option>').join('')+'</select></label>';
    this.#dialog.innerHTML=`
      <div class="row"><h2 id="word-title">Explore a word</h2><button type="button" data-cancel>Cancel</button></div>
      <p>${esc(ref)} · Search all of ${esc(info.scope)}</p>
      ${word?'':select}
      <div class="word-alone"></div>
      <label>Combine “<span class="picked-word">${esc(info.word)}</span>” with
        <input name="base" placeholder="Another word or phrase" maxlength="150" value="${esc(info.base)}">
      </label>
      ${info.title||info.replacing?'<p class="change-note">This opens a new word search. '+(info.title?'Title rules will be off. ':'')+(info.replacing?'It replaces the second search term.':'')+'</p>':''}
      <div class="word-pairs" aria-live="polite"></div>`;
    this.#actions();
    this.#dialog.showModal();
    this.#dialog.scrollTop=0;
    this.#dialog.querySelector(word?'[data-cancel]':'select').focus({preventScroll:true});
  }
}
