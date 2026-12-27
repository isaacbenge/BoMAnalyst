import {walkthrough} from '#app/walkthrough.js';
import {titleFamilies,titleList,titleRule} from '#app/core/DivineTitles.js';
import {btn,esc,fmt,passage} from '#app/charts.js';
import {corpora,corpusKey} from '#app/core/Library.js';

const familyTitles=id=>titleList.filter(t=>t.family===id);
function families(info,action){
  return '<div class="segments title-tabs">'+titleFamilies.map(([id,label])=>{
    const first=familyTitles(id)[0];
    return btn(action,action==='focus'?first.focus:first.id,label,info.family===id);
  }).join('')+'</div>';
}

export function titleSelect(info,pattern=false){
  const option=t=>'<option value="'+(pattern?t.focus:t.id)+'"'+(info.id===t.id?' selected':'')+'>'+
    esc(t.label)+(pattern?' · '+fmt(info.counts[t.focus]):'')+'</option>';
  return '<select data-pick="'+(pattern?'focus':'titleId')+'" aria-label="Choose a name or title">'+
    (pattern?familyTitles(info.family).map(option).join(''):titleFamilies.map(([id,label])=>
      '<optgroup label="'+label+'">'+familyTitles(id).map(option).join('')+'</optgroup>').join(''))+'</select>';
}

function forms(info){
  return '<span class="title-forms">We count '+info.forms.map(f=>'“'+esc(f)+'”').join(', ')+'. '+esc(info.note)+'</span>';
}

export function patternTitles(v){
  const t=v.titleInfo;
  return '<div class="title-choices">'+families(t,'focus')+
    '<label class="title-pick">Title · matching verses '+titleSelect(t,true)+'</label></div>'+
    '<div class="title-explain">'+forms(t)+'</div>';
}

function israelPanel(s){
  const {linked,paired,psalm,related,david,fall}=s.israel;
  const row=r=>'<article><div class="row"><b>'+esc(r.ref)+'</b><div class="israel-actions">'+
    btn('chapter',r.ref,'Read in context',false,'inline')+
    btn('mark',r.ref,s.marked.includes(r.ref)?'✓ Saved':'+ Save',s.marked.includes(r.ref),'pin')+
    '</div></div><div class="passage">'+passage([r])+'</div></article>';
  return `<section class="israel-study" aria-label="Rock of Israel study" tabindex="-1">
    <div class="feature-label">Names and titles · Across all four works</div>
    <h2>Why the Rock of Israel?</h2>
    <p>Only ${paired.length} verses put the exact words <b>shepherd</b> and <b>stone</b> together. Read them in order. Which word comes first both times?</p>
    ${linked.slice(0,2).map(row).join('')}
    <p class="bridge">Look again at the last sentence in D&amp;C 50:44. What does the speaker call the stone now?</p>
    ${linked.slice(2).map(row).join('')}
    <p class="bridge">David places “God of Israel” and “Rock of Israel” side by side. What does a shepherd do for a flock? What does a rock do for a house? Why might a person need both?</p>
    ${david?'<details><summary>Look back two verses · The God of Jacob</summary><p>Genesis 49:24 names the “God of Jacob” before the “stone of Israel”. Start two verses before the “Rock of Israel” in David’s last words. Which name do you see again?</p>'+row(david)+'</details>':''}
    <details><summary>Rock and fall · ${fall.length} verses across four works</summary>
      <p>Look for the little word before or after “fall”. Who is safe, and who is in danger? In Luke, what happens to a seed on a rock?</p>
      <p>Choose a line to read the verse. We looked for the exact words “rock” and “fall” together in one verse, in either order.</p>
      ${['never fall','cannot fall','shall fall','fall away','fall'].flatMap(phrase=>fall.filter(r=>r.phrase===phrase).map(r=>
        '<details class="fall-row"><summary><span>'+esc(phrase)+'</span> · '+esc(r.ref)+'</summary>'+row(r)+'</details>')).join('')}
    </details>
    ${psalm?'<details><summary>One more link · Joseph and the shepherd</summary><p>Read Genesis 49:22–24 to see who is receiving this blessing. Who is led like a flock in the psalm?</p>'+row(psalm)+'</details>':''}
    <details><summary>Explore more “of Israel” phrases</summary>
      <p>Choose a count to read those verses. Each verse counts once per phrase. A king can be a human ruler. Read each passage to see who is meant.</p>
      ${related.map(({phrase,counts},i)=>'<div class="israel-phrase"><b>'+esc(phrase)+'</b><div>'+
        counts.map(c=>btn('israelPhrase',c.key+'|'+i,esc(c.work)+' · '+fmt(c.verses),false,'inline')).join('')+'</div></div>').join('')}
    </details>
    <p class="note">These ${linked.length} verses use “stone of Israel” or “rock of Israel”. We ignore capitalization and punctuation and count the Book of Mormon once. Similar wording gives us a question to explore. It cannot establish why the passages are alike.</p>
    <p class="note">The comparison above always covers all four works. Your filters apply to the title chart and results below.</p>
  </section>`;
}
export function titlePanel(s){
  const info=s.titleInfo,rows=familyTitles(info.family);
  const max=Math.max(1,...rows.map(t=>info.counts[t.focus]));
  const label=s.book||corpora[corpusKey(s)];
  return (s.israel?israelPanel(s):'')+'<section class="panel title-panel" aria-label="Names and titles">'+
    '<div class="row"><h2>Names and titles</h2><div class="lab-actions">'+btn('toolcsv','','↓ All titles CSV',false,'plain')+btn('tool','','Close',false,'plain')+'</div></div>'+
    walkthrough(s,info)+'<div id="study-controls" tabindex="-1">'+families(info,'titleId')+'</div>'+
    '<p class="note">Choose a title to read its verses. Bars count verses in '+esc(label)+' before any second word or voice filter.</p>'+
    '<div class="title-bars">'+rows.map(t=>{
      const n=info.counts[t.focus];
      return btn('titleId',t.id,'<span>'+esc(t.label)+'</span><strong>'+fmt(n)+'</strong><i><i style="width:'+100*n/max+'%"></i></i>',t.id===info.id,'title-bar');
    }).join('')+'</div>'+
    '<div class="title-explain"><b>'+esc(info.label)+' · '+fmt(info.mentions)+' mention'+(info.mentions===1?'':'s')+'</b> '+forms(info)+'</div>'+
    '<details><summary>How are these counted?</summary><p>'+esc(titleRule)+'</p>'+
    '<p>These groups help you browse. The words alone cannot tell us who is meant. Try adding a second word above, then read the highlighted verses below.</p></details></section>';
}
