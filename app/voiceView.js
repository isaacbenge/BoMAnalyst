import {esc,btn,fmt} from '#app/charts.js';

export function labels(parts){
  if(!parts?.length)return '';
  const list=[...new Set(parts.map(p=>p.name))];
  return '<details class="voice-label"><summary>'+esc(list.slice(0,3).join(' · '))+
    (list.length>3?' +'+(list.length-3):'')+' <small>· '+(parts.length===1?esc(parts[0].mode):'Who says what?')+'</small></summary>'+
    parts.map(p=>'<p><b>'+esc(p.name)+'</b> · '+esc(p.mode)+(p.nested?' · Inside another speech':'')+'<br>'+esc(p.text)+'</p>').join('')+
    '<small>“Likely narrator” is our best guess from the book and passage. “Unaligned” means the words differ from the text we used for voice labels. Check the chapter for context.</small></details>';
}

export function voiceControls(s,v,menu){
  if(v.type!=='voice')return '';
  return (v.allowsVoice?'<div class="voice-choices">'+
    menu('voice','Focus on a voice',[[0,'All voices'],...v.people],s.voice)+
    menu('voiceKind','Kind of voice',[['','All kinds'],['said','Spoken words'],['story','Narration'],['written','Written words'],['tagged','Tagged only']],s.voiceKind)+
    (v.style?btn('cleanStyle',!s.cleanStyle,s.cleanStyle?'✓ Skip familiar wording':'Skip familiar wording',s.cleanStyle,'clean-voice'):'')+
    '</div>':'');
}
function styleMap(s,c){
  if(!c.map)return '';
  const {names,matrix}=c.map;
  const head=names.map((_,i)=>'<th>'+(i+1)+'</th>').join('');
  const lines=matrix.map((row,i)=>'<tr><th>'+(i+1)+' · '+esc(names[i])+'</th>'+row.map((cell,j)=>{
    if(!cell)return '<td>—</td>';
    const tip=esc(names[i]+' and '+names[j]+' · '+fmt(cell.score));
    return '<td><button class="map-square" aria-pressed="'+(s.rank===cell.rank)+'" title="'+tip+'" aria-label="'+tip+'" data-act="rank" data-x="'+cell.rank+'" style="--tone:'+(.1+.9*cell.strength)+'"></button></td>';
  }).join('')+'</tr>').join('');
  return '<details class="style-map"><summary>Which other voices sound alike?</summary><p>These voices are close to the first one on the list. A darker square means a smaller gap. Choose a square to compare its two voices.</p><table><thead><tr><th>Voice</th>'+head+'</tr></thead><tbody>'+lines+'</tbody></table></details>';
}
function linkMap(s,c){
  if(!c.network)return '';
  const graph=c.bars.map(b=>b.label.split(' → '));
  const col=k=>[...new Set(graph.map(p=>p[k]))];
  const left=col(0),right=col(1),h=22*Math.max(left.length,right.length);
  const y=(i,n)=>(i+.5)*h/n;
  const nodes=(words,x,align)=>words.map((w,i)=>'<text x="'+x+'" y="'+(y(i,words.length)+4)+'" text-anchor="'+align+'">'+esc(w)+'</text>').join('');
  const paths=graph.map(([a,b],i)=>{
    const p=y(left.indexOf(a),left.length),q=y(right.indexOf(b),right.length);
    return '<path d="M86 '+p+' C155 '+p+' 185 '+q+' 254 '+q+'" stroke="'+(i===s.step?'#a74f37':'#638090')+'" opacity="'+(i===s.step?1:.43)+'" stroke-width="'+(i===s.step?3:1.7)+'"><title>'+esc(c.bars[i].label)+'</title></path>';
  });
  paths.push(...paths.splice(s.step,1));
  return '<div class="word-links"><small>First word → Later word</small><svg role="img" aria-label="Selected link '+esc(c.bars[s.step].label)+'" viewBox="0 0 340 '+h+'">'+paths.join('')+nodes(left,80,'end')+nodes(right,260,'start')+'</svg></div>';
}
export function voiceExtras(s,v){
  const c=v.current;
  if(v.type!=='voice')return '';
  const timeline=c.timeline?'<div class="voice-trail">'+c.timeline.map(([ref,w,role],i)=>
    btn('step',i,'<small>'+esc(ref)+'</small><b>'+esc(w)+'</b><small>'+esc(role)+'</small>',s.step===i,'trail-stop')).join('')+'</div>':'';
  const heading=v.id==='M42'?'Where else does this word appear?':v.id==='M33'?'Where else does this verb appear?':v.style?'What sets these voices apart':v.id==='M36'?'Words in the blank':v.id==='M34'?'Compare the accounts':'Compare the wording';
  const chart=c.bars.length?'<div class="voice-plot"><div class="strip-label">'+heading+'</div>'+
    '<div class="voice-legend">'+c.legend.map((t,i)=>'<span class="shade'+i+'">'+esc(t)+'</span>').join('')+'</div>'+
    (v.style||v.id==='M34'||v.id==='M36'?'<small>Pick a row to see examples. These bars count uses.</small>':'')+
    '<div class="voice-bars">'+c.bars.map(({label,sub,values,widths,at,until},i)=>{
      const selectable=v.style||at!=null,index=at??i;
      const inside='<b>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':'')+'</b><span>'+values.map((x,j)=>'<span class="voice-line shade'+j+'" title="'+esc(c.legend[j])+'"><span><i style="width:'+widths[j]+'%"></i></span><strong>'+fmt(x)+'</strong></span>').join('')+'</span>';
      const end=until??index+(v.id==='M36'?values[0]:1);
      return selectable?btn('step',index,inside,s.step>=index&&s.step<end,'voice-bar'):'<div class="voice-bar">'+inside+'</div>';
    }).join('')+'</div></div>':'';
  return styleMap(s,c)+timeline+linkMap(s,c)+chart+'<div class="voice-fact">'+esc(v.explanation.fact)+'</div>';
}
