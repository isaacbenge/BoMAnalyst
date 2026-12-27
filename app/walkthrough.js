import {btn,esc} from '#app/charts.js';

export function walkthrough(s,v){
  const lesson=s.lesson;
  if(!lesson)return '';
  const title=!!s.titleInfo&&s.tab==='search';
  const id=title?s.tool:v.id,open=s.walkthrough===id;
  const ref=title?s.rows[0]?.ref:v.current?.passages?.[0]?.ref;
  const current=title?s.titleInfo.label:v.current?.label;
  const label=ref?[current,ref].filter((t,i)=>t&&(i===0||t!==current)).join(' · '):'';
  const context=label?'Now reading '+esc(label):'No matching verses here. Try the example below or change your search.';
  return '<section class="walk" aria-label="Study walkthrough">'+
    '<div class="row"><button class="walk-toggle" data-act="walkthrough" data-x="'+(open?'':id)+'" aria-expanded="'+open+'">'+
    (open?'Hide walkthrough −':'Show me how +')+'</button>'+
    (open?'<button data-act="showControls" class="skip-guide">Go to the tool ↓</button>':'')+'</div>'+
    (open?'<div class="walk-content"><p>'+esc(lesson.intro)+'</p><ol>'+lesson.steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol>'+
    '<p class="walk-current">'+context+'</p>'+
    btn('startTool',id,'Try the example · '+esc(lesson.example)+' →',false,'inline')+
    '<small>Opens the example in Word Explorer and replaces the current search.</small></div>':'')+'</section>';
}
