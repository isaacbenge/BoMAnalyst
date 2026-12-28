import {esc,fmt} from '#app/charts.js';
import {regions} from '#app/core/ReferenceDesk.js';
import {refLabel} from '#app/personalView.js';

const button=(a,label,v='',cls='')=>`<button type="button" class="${cls}" data-shelf="${a}" data-value="${esc(v)}">${esc(label)}</button>`;
const action=(a,label,v)=>button(a,label,v,'shelf-primary');
const options=(items,value)=>items.map(([id,name])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(name)}</option>`).join('');
const source=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
const license=source('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0');
export const names={trails:'Scripture trails',dictionary:'1828 dictionary',language:'Bible words',map:'Bible map'};
export function frame(tab,body){
  return `<header class="shelf-head"><h2 id="shelf-title">${names[tab]}</h2>${button('done','Done')}</header>
    <div class="shelf-body"><div role="alert" class="shelf-error"></div>${body}</div>`;
}
export function trailList(items,mark){
  const choose=mark?'appendMark':'read';
  return `<p>${mark?'Where would you like to add <b>'+esc(refLabel(mark))+'</b>?':'A trail is a list of verses to read in order. You can add a question to each one, then send the trail to a friend.'}</p>
    <div class="shelf-rows">${items.map(t=>button(choose,(mark?'Add to ':'')+t.title+' · '+t.size+(t.size===1?' verse':' verses'),t.id)).join('')}</div>
    <div role="group" data-submit="create"><label>New trail name<input name="title" required maxlength="100" placeholder="My study of faith"></label>
    <button type="button" data-go class="shelf-primary">${mark?'Create and add verse':'Create trail'}</button></div>
    ${mark?'':`<div class="shelf-block">${button('example','Try a trail · The Shepherd and the Rock')}
      <p>Have a trail from a friend? Open their file here. It makes a new copy.</p>
      <label>Open a trail file<input type="file" accept=".json,application/json" name="import"></label></div>`}`;
}
export function trailPage({title,stops},status){
  return `${button('list','← My trails')}<h3>${esc(title)}</h3>
    <div class="note" role="status">${esc(status)}</div>
    <div class="shelf-tools">${button('share','Share trail')+button('rename','Rename')+button('delete','Delete trail')}</div>
    <div role="group" data-submit="append"><label>Add a verse or range<input name="range" required maxlength="100" placeholder="John 3:16 or Alma 5:38–40"></label><button type="button" data-go class="shelf-primary">Add</button></div>
    ${stops.length?'':'<p>Or choose <b>+ Trail</b> beside a verse while you read.</p>'}
    ${stops.map(({ref,mark,work,body,caption},i)=>`<article class="shelf-block" data-stop="${i}">
    <small>${i+1} of ${stops.length} · ${esc(work)}</small><h3>${esc(ref)}</h3>
    <p class="shelf-verse">${esc(body)}</p>${caption?'<p class="trail-question">'+esc(caption)+'</p>':''}
    <div class="shelf-tools">${button('passage','Read chapter',mark)+button('edit',caption?'Edit question':'Add a question',i)}
    ${i?button('up','↑ Move up',i):''}${i+1<stops.length?button('down','↓ Move down',i):''}${button('remove','Remove',i)}</div></article>`).join('')}`;
}
export function editTrail(trail,mode,index){
  const stop=trail.stops[index],back=button('read','Cancel',trail.id);
  if(mode==='rename')return `<div role="group" data-submit="rename"><label>Trail name<input name="title" value="${esc(trail.title)}" required maxlength="100"></label><button type="button" data-go class="shelf-primary">Save name</button>${back}</div>`;
  if(mode==='edit')return `<h3>${esc(stop.ref)}</h3><p class="shelf-verse">${esc(stop.body)}</p>
    <div role="group" data-submit="caption"><label>Question or thought to share<textarea name="caption" maxlength="1500" rows="5">${esc(stop.caption)}</textarea></label>
    <button type="button" data-go class="shelf-primary">Save question</button>${back}</div>`;
  if(mode==='share')return `${button('read','← Back to trail',trail.id)}<h3>Share this trail</h3>
    <p>Only the title, references and questions go in the file. Your private notebook stays here.</p>
    ${action('download','Download trail file')}<p>Send the file to a friend. They can choose <b>Scripture trails → Open a trail file</b> on Home.</p>
    <label>Or copy this text into a message<textarea readonly rows="8">${esc([trail.title,...trail.stops.map((s,i)=>(i+1)+'. '+s.ref+' · '+s.work+(s.caption?'\n'+s.caption:''))].join('\n\n'))}</textarea></label>`;
  const remove=mode==='remove';
  return `<h3>${remove?'Remove '+esc(stop.ref)+' from this trail?':'Delete “'+esc(trail.title)+'” and all its questions?'}</h3>
    <div class="shelf-tools">${back}${action(remove?'confirmRemove':'confirmDelete',remove?'Remove verse':'Delete this trail')}</div>`;
}
function pager({pages,index}){
  return pages>1?`<div class="shelf-tools">${index?button('page','← Previous',index-1):''}
    <span>Page ${index+1} of ${pages}</span>${index+1<pages?button('page','Next →',index+1):''}</div>`:'';
}
function verses(p){
  return `<p><b>${fmt(p.total)} KJV ${p.total===1?'verse':'verses'}</b></p>${pager(p)}
    ${p.rows.map(r=>`<article class="shelf-block"><b>${esc(r.ref)}</b><p class="shelf-verse">${esc(r.body)}</p>
      <div class="shelf-tools">${button('passage','Read chapter',r.ref)+button('verseWords','Bible words',r.ref)+button('add','+ Trail',r.ref)}</div></article>`).join('')}${pager(p)}`;
}
function lookup(label,query,examples){
  return `<div role="group" data-submit="find"><label>${label}<input type="search" name="lookup" maxlength="100" value="${esc(query)}"></label><button type="button" data-go class="shelf-primary">Look up</button></div>
    <div class="shelf-tools">${examples.map(w=>button('find',w,w)).join('')}</div>`;
}
function dictionary(d,work){
  return `${lookup('Look up an English word',d.word,['grace','charity','atonement'])}
    <p class="note">How was this word used around 1828? Read the different meanings and see which one fits your verse. Some old descriptions reflect the attitudes of that time.</p>
    ${d.definition?`<h3>${esc(d.word)}</h3>${button('explore','Find “'+d.word+'” in '+work,d.word)}
      <div class="definition">${esc(d.definition)}</div>`:'<p>No entry for “'+esc(d.word)+'”. Try a shorter form.</p>'}
    ${d.similar.length?'<b>Other entries</b><div class="shelf-tools">'+d.similar.map(w=>button('find',w,w)).join('')+'</div>':''}
    <p class="note">${source('https://github.com/akaitsurugi/webster1828','Webster’s 1828 transcription')} · converted to plain text · ${source('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}</p>`;
}
function term([code,word,roman,gloss,lang]){
  return `<span><bdi lang="${lang==='Greek'?'grc':lang==='Hebrew'?'he':'arc'}">${esc(word)}</bdi> ${esc(roman)}</span> <strong>${esc(gloss)}</strong><small>${lang} · ${esc(code)}</small>`;
}
function language(d,q){
  const credit=`<p class="note">Word lists adapted from ${source('https://www.STEPBible.org','STEP Bible')}, Tyndale House, Cambridge · ${source('https://STEPBible.github.io/STEPBible-Data','TAHOT, TAGNT and brief dictionaries')} · ${license}</p>`;
  if(d.term)return `${button('backTerm','← Back to '+q)}<div class="word-card">${term(d.term)}</div>
    <p>Read other verses that use this word. How does the English wording change?</p>${verses(d)}${credit}`;
  return `${lookup('Bible verse, word or Strong’s number',q,['Genesis 1:1','John 3:16','Acts 18:1','love','G25'])}
    ${d.ref?`<h3>${esc(d.ref)}</h3><p class="shelf-verse">${esc(d.body)}</p>
      <div class="shelf-tools">${button('passage','Read chapter',d.ref)+button('add','+ Trail',d.ref)+d.places.map(p=>button('site','Map · '+p.name,p.id)).join('')}</div>
      <p>These are words found in the whole verse. Pick one to see where else it appears. Each dictionary word appears once here. The short meanings may differ from the English in this verse.</p>`:
      `<p>${fmt(d.total)} dictionary entries. ${d.total?'Pick a word to see verses that use it.':'Try a Bible reference or a shorter word.'}</p>${pager(d)}`}
    <div class="word-grid">${d.entries.map(([id,...entry])=>`<button data-shelf="term" data-value="${id}" class="word-card">${term(entry)}</button>`).join('')}</div>
    ${pager(d)}${credit}`;
}
function mapImage(d){
  const selected=d.points.find(p=>p.id===d.selected.id);
  const labels=[];
  const points=[selected,...d.points.filter(p=>p!==selected)];
  for(const {x,y,name} of points){
    if(labels.length>=6)break;
    if(y<28||labels.some(p=>Math.abs(x-p.x)<205&&Math.abs(y-p.y)<57))continue;
    labels.push({x,y,name});
  }
  return `<svg class="bible-map" viewBox="0 0 760 450" aria-hidden="true" focusable="false">
    <path fill="#F1E5D2" d="${d.land}"/><path fill="#afcad5" d="${d.lakes}"/>
    <path stroke="#638090" stroke-width="2" fill="none" d="${d.rivers}"/>
    ${points.reverse().map(p=>`<circle cx="${p.x}" cy="${p.y}" r="${p===selected?13:6}" data-shelf="place" data-value="${p.id}" fill="${p===selected?'#924632':'#39312B'}" stroke="#fffaf1" stroke-width="2"><title>${esc(p.name)}</title></circle>`).join('')}
    ${labels.map(p=>`<text x="${Math.max(110,Math.min(650,p.x))}" y="${p.y-17}">${esc(p.name.replace(/ \d+$/,''))}</text>`).join('')}</svg>`;
}
function mapView(d,q){
  const start=lookup('Find a Bible town or city',q,['Jerusalem','Bethlehem','Rome']);
  if(!d.selected)return start+'<p>No mapped place by that name. Try a nearby city or choose an example.</p>'+button('find','Show all','');
  return `${start}<div class="filter-fields map-tools"><label>Region<select name="region">${options(regions.map(([name],i)=>[i,name]),d.region)}</select></label>
    <label>Zoom<select name="zoom">${options(['Whole region','Nearby','Close up'].map((n,i)=>[i,n]),d.zoom)}</select></label></div>
    <label>Pick a place ${q?'in your search':'in this view'}<select name="place">${options(d.choices.map(p=>[p.id,p.name.replace(/ \d+$/,'')+' · '+p.first]),d.selected.id)}</select></label>
    ${mapImage(d)}<h3>${esc(d.selected.name.replace(/ \d+$/,''))}</h3>
    <p>Suggested location · <b>${esc(d.selected.modern)}</b>. Choose a dot or use the list to explore. ${q?button('nearby','Show nearby places'):''}</p>
    <p class="note">These are approximate locations. Scholars disagree about some sites. The list includes selected Bible settlements with KJV references. Different places can share a name.</p>
    <p class="note">Sites and references adapted from ${source('https://www.openbible.info/geo/','OpenBible.info')} · ${license}. Land and water from ${source('https://www.naturalearthdata.com/','Natural Earth')}.</p>${verses(d)}`;
}
export function referencePage(tab,data,q,work){
  const tabs=Object.keys(names).filter(k=>k!=='trails').map(k=>button(k,names[k],'',k===tab?'current':'')).join('');
  return '<div class="shelf-tools aid-tabs">'+tabs+'</div>'+(tab==='map'?mapView(data,q):tab==='language'?language(data,q):dictionary(data,work));
}
