import {researchBar,findingsButton} from '#app/researchView.js';
import {esc,btn,passage} from '#app/charts.js';
import {labels} from '#app/voiceView.js';
import {colors} from '#app/core/StudyJournal.js';

export const refLabel=mark=>mark.replace(/^(?:modern|1830)\|/,'');
export const printButton=()=>btn('printStudy','','Print or save PDF',false,'study-link');

export function verseActions(s,mark){
  const entry=s.personal.entries[mark],saved=s.marked.includes(mark);
  return '<span class="verse-actions"><button type="button" class="note-action" data-shelf="add" data-value="'+esc(mark)+'" aria-label="Add '+esc(refLabel(mark))+' to a trail">+ Trail</button>'+btn('mark',mark,saved?'✓ Saved':'+ Save',saved,'pin')+
    '<button type="button" class="note-action" data-act="note" data-x="'+esc(mark)+'" aria-label="'+
    (entry?'Edit note or highlight for ':'Add note or highlight to ')+esc(refLabel(mark))+'">'+(entry?'Edit note':'Note / highlight')+'</button></span>';
}

export function annotation(s,mark){
  const e=s.personal.entries[mark];
  if(!e)return '';
  return '<aside class="my-note">'+(e.note?'<p>'+esc(e.note)+'</p>':'')+
    (e.color?'<span class="tag tone-'+e.color+'">'+colors[e.color]+' highlight</span>':'')+
    e.collections.map(c=>'<span class="tag">'+esc(c)+'</span>').join('')+'</aside>';
}

export function readerPage(s){
  const v=s.homeData.page;
  const nav='<div class="row page-arrows">'+
    (v.previous?btn('readPage',v.previous,'← Previous',false,'study-link'):'<span></span>')+
    (v.next?btn('readPage',v.next,'Next →',false,'study-link'):'')+'</div>';
  return '<main class="home-page full-reader"><div class="paper">'+
    '<div class="feature-label">'+esc(v.work)+'</div><h1>'+esc(v.chapter)+'</h1>'+
    '<details class="reader-menu"><summary>Chapter & reading options</summary><div class="row page-tools">'+
    btn('home','read','Change chapter',false,'study-link')+
    '<label>Go to verse <select data-pick="readPage">'+v.lines.map(r=>'<option value="'+esc(r.mark)+'"'+
      (r.ref===v.ref?' selected':'')+'>'+r.ref.split(':')[1]+'</option>').join('')+'</select></label>'+
    (v.alternate?btn('readPage',v.alternate.mark,'Read '+v.alternate.label,false,'study-link'):'')+
    btn('home','saved','My notebook',false,'study-link')+printButton()+'</div>'+
    researchBar(s,s.readFrom)+'</details><p class="word-hint">Tap a word to study it.</p>'+
    nav+'<div class="reader-lines" data-target="'+esc(s.readFrom)+'">'+v.lines.map(r=>'<article class="reader-verse" data-verse="'+esc(r.mark)+'">'+
      '<div class="passage">'+passage([r],v.key)+'</div>'+labels(r.voices)+annotation(s,r.mark)+verseActions(s,r.mark)+'</article>').join('')+
    '</div>'+nav+'</div></main>';
}

export function notebook(s){
  const home=s.home==='saved';
  const p=s.personal;
  const options=[['all','All verses'],['bookmarks','Bookmarks'],['notes','With notes'],['highlights','Highlighted'],
    ...p.collections.map(c=>['group:'+c,c])];
  return '<div class="notebook">'+(home?'<h1>My notebook</h1>':'<h2>Saved verses</h2>')+
    findingsButton(s)+'<button type="button" data-shelf="trails" class="study-link">Scripture trails ('+p.trailCount+')</button>'+
    (home?'<p class="storage-status warning-only" role="status"></p><details class="notebook-files"><summary>Back up, restore or print</summary>'+
      '<div class="notebook-actions">'+btn('backup','','Back up my study',false,'study-link')+btn('restoreFile','','Restore from file',false,'study-link')+
      (s.saved.length?printButton()+btn('save-list','','Download all verses',false,'study-link'):'')+'</div>'+
      '<p class="note">Print the verses shown below. A backup includes your whole notebook and reading progress. Keep the file private.</p></details>':
      btn('home','saved','Open notebook & backups',false,'study-link')+(s.saved.length?btn('save-list','','Download verses',false,'study-link'):''))+
    (s.saved.length?'<div class="row book-filter"><label>Show <select class="notebook-filter">'+options.map(([id,label])=>'<option value="'+esc(id)+'">'+esc(label)+'</option>').join('')+
      '</select></label><span class="filter-count" role="status"></span></div>':'')+
    '<div class="book-list">'+s.saved.map(r=>'<article class="hit" data-record="'+esc(r.mark)+'"><small>'+esc(r.work)+'</small>'+
      '<div class="row"><b>'+esc(r.ref)+'</b>'+verseActions(s,r.mark)+'</div><div class="passage">'+passage([r])+'</div>'+
      annotation(s,r.mark)+'<div class="row">'+btn('chapter',r.mark,'Read in context',false,'inline')+btn('readPage',r.mark,'Open reader',false,'inline')+'</div></article>').join('')+
    '</div><p class="book-empty" hidden>No verses to show. Choose + Save to bookmark a verse, or Note / highlight to write a thought and put it in a collection.</p>'+(home?'<p class="storage-status saved-only"></p>':'')+'</div>';
}

export function noteEditor(mark,p){
  const {color='',note='',collections=[]}=p.entries[mark]||{};
  return '<div class="row journal-title"><h2>'+esc(refLabel(mark))+'</h2><button type="button" data-cancel>Cancel</button></div>'+
    '<label class="thought">My note<textarea name="thought" rows="4" maxlength="12000" placeholder="What stands out to you?">'+esc(note)+'</textarea></label>'+
    '<fieldset><legend>Highlight this verse</legend>'+Object.entries({'':'None',...colors}).map(([id,name])=>
      '<label class="tone-'+id+'"><input type="radio" name="tint" value="'+id+'"'+(color===id?' checked':'')+'> '+name+'</label>').join('')+'</fieldset>'+
    '<fieldset><legend>Collections</legend>'+p.collections.map(c=>'<label><input type="checkbox" name="group" value="'+esc(c)+'"'+
      (collections.includes(c)?' checked':'')+'> '+esc(c)+'</label>').join('')+
    '<label class="new-group">New collection<input type="text" name="newGroup" maxlength="64" placeholder="For example, Family study"></label></fieldset>'+
    '<p class="storage-status"></p><p class="journal-error" role="alert"></p>'+
    '<div class="row journal-foot"><button type="button" data-done class="dialog-done">Save changes</button>'+
    (p.entries[mark]?'<button type="button" data-clear>Clear note & highlight</button>':'')+'</div>';
}
