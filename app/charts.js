export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:4});
const switches=new Set(['work','book','speaker','edition','expand','focus','rate','scale','shelf','titleSource','width',
  'mark','cleanStyle','common','mode','onlyHits','rank','titleId']);
export function buttonState(name,x,label,active){
  let state=switches.has(name)?' aria-pressed="'+active+'"':name==='study'&&active?' aria-current="true"':'';
  if(name==='mark'||(name==='chapter'&&x&&['Read','Read section','Read chapter','Read in context','← Previous','Next →'].includes(label))){
    const ref=String(x).replace(/^(?:modern|1830)\|/,'');
    const purpose=name==='mark'?(active?'Saved, remove':'Save'):label.replace(/[←→]/g,'').trim();
    state+=' aria-label="'+esc(purpose+' '+ref)+'"';
  }
  return state;
}
export const btn=(name,x,label,active=false,cls='')=>`<button type="button" data-act="${name}" data-x="${esc(x)}" class="${cls} ${active?'on':''}"${buttonState(name,x,label,active)}>${label}</button>`;
export const pick=(act,items,value,label)=>`<select aria-label="${label}" data-pick="${act}">${items.map(x=>`<option ${x===value?'selected':''}>${esc(x)}</option>`).join('')}</select>`;
const abbr=b=>b.replace('Nephi','Ne.').replace('Helaman','Hel.').replace('Words of Mormon','W of M');
const book=c=>c.slice(0,c.lastIndexOf(' '));

export function bars(v) {
  const {chart,selection,current,top,baseline}=v;
  const kj=baseline?.rows[0][0],pair=v.metric==='rare';
  const max=Math.max(top,kj||0),n=chart.length;
  const w=960,step=w/n,selected=chart.findIndex(r=>r[0]===selection);
  const x=i=>step*(i+.5),y=p=>201-157*p/max;
  const activeX=selected<0?-1:x(selected);
  const cells=[],labels=[];
  let start=0,group=0;
  for(let i=0;i<n;i++){
    const [name,p]=chart[i],val=fmt(p);
    const isEnd=pair||i===n-1||book(name)!==book(chart[i+1][0]);
    const highlight=i===selected||p===top;
    cells.push(`<g data-act="selected" data-x="${esc(name)}" data-tip="${esc(name)} · ${val}">
      <rect x="${step*i}" y="16" width="${step+.05}" height="186" fill="transparent"/>
      <rect x="${step*(i+.115)}" y="${y(p)}" width="${step*.77}" height="${201-y(p)}" rx="0.7" class="${highlight?'hot':group%2?'cool':'mid'}"/>
      </g>`);
    if(isEnd){
      const span=i-start+1;
      if(pair)labels.push(`<text x="${x(i)}" y="223">${i+1}</text>`);
      else{
        if(span>7)labels.push(`<text x="${step*(start+span/2)}" y="223">${abbr(book(name))}</text>`);
        if(i<n-1)labels.push(`<line x1="${(i+1)*step}" x2="${(i+1)*step}" y1="201" y2="209"/>`);
      }
      start=i+1;group++;
    }
  }
  const tag=pair?'Pair '+(selected+1):selection;
  const center=Math.max(77,Math.min(activeX,w-77));
  const py=Math.min(119,y(current[0])-42);
  const marker=selected<0?'':`<g class="pointer">
    <line x1="${activeX}" x2="${activeX}" y1="${py+28}" y2="${y(current[0])}"/>
    <circle cx="${activeX}" cy="${y(current[0])}" r="4.7"/>
    <rect x="${center-77}" width="154" y="${py}" height="28" rx="4"/>
    <text x="${center}" y="${py+19}">${esc(tag)} · ${fmt(current[0])}</text></g>`;
  const neighbor=(delta,word)=>{
    const item=chart[selected+delta];
    return item?btn('selected',item[0],word+' '+(pair?'pair':'chapter'),false,'plain'):'<span></span>';
  };
  return `<div class="chart" aria-label="${pair?'Top 24 pairs by rank':'Chapter peaks in reading order'}">
   <svg viewBox="-42 -6 1010 240" class="plot" role="img" aria-label="${esc(v.unit)}. Selected ${esc(selection)} at ${fmt(current[0])}.">
   ${[0,.25,.5,.75,1].map(f=>`<line class="grid" x1="0" x2="${w}" y1="${y(f*max)}" y2="${y(f*max)}"/><text class="tick" x="-10" y="${y(f*max)+5}">${Number((max*f).toFixed(2))}</text>`).join('')}
   ${cells.join('')}${labels.join('')}
   ${kj===undefined?'':`<path class="kj" d="M0 ${y(kj)}h${w}"/>`}${marker}</svg><div class="tip" hidden></div></div>
    <div class="chart-steps">${neighbor(-1,'← Previous')}${neighbor(1,'Next')} </div>`;
}
// One keyboard stop per verse. Pointer readers can choose a word directly.
// Keep the original spacing and punctuation so selecting and copying still works.
function scriptureWords(text){
  return text.replace(/[a-z]+|[^a-z]+/gi,part=>/^[a-z]/i.test(part)?'<span class="verse-word">'+part+'</span>':esc(part));
}
export function passage(rows,edition='') {
  return rows.map(({ref,body,spots,k,mark})=>{
    const source=k||edition||(mark?.includes('|')?mark.split('|')[0]:'');
    let p=0;
    const t=spots.map(([a,b,g])=>{
      const h=scriptureWords(body.slice(p,a))+'<mark class="g'+g+'">'+scriptureWords(body.slice(a,b))+'</mark>';
      p=b;return h;
    });
    return `<span class="verse" tabindex="0" data-ref="${esc(ref)}" data-source="${esc(source)}" data-mark="${esc(mark||'')}" aria-describedby="word-help"><sup>${esc(ref.split(':')[1])}</sup>${t.join('')}${scriptureWords(body.slice(p))}</span>`;
  }).join(' ');
}
const table=(head,rows)=>`<table><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead>
<tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')}</tbody></table>`;

function composition(rows){
  if(!rows)return '';
  return `<details><summary>Beyond the peak · Compare six English texts</summary>
    <p class="note">How many pairs appear relative to a shuffle of each 120-word block? One means the observed count matches the expectation. These fixed samples allow chapter crossings. They are independent of the controls above.</p>
    ${table(['Text','Blocks','Pairs','Expected','Ratio'],rows.full.map(r=>[r.key,fmt(r.blocks),fmt(r.pairs),r.expected.toFixed(2),r.ratio.toFixed(3)]))}
    <p class="note">Each block with k linking words contributes k(k−1)/120 expected pairs. Without “behold” the 1830 ratio is ${rows.omit[0].ratio.toFixed(3)} and the KJV ratio is ${rows.omit[2].ratio.toFixed(3)}. Shuffling removes grammar. These are descriptive comparisons across unequal samples.</p>
    <p class="note">Period texts from <a href="https://github.com/wordtreefoundation/books" target="_blank" rel="noopener noreferrer">WordTree</a> include passages from Chronicles of Andrew, Chronicles of John and The Late War. The John sample is particularly short.</p></details>`;
}

export function evidence(v){
  const [score,name,detail,end]=v.current;
  if(v.metric==='rare')return table(['Earlier','Later','Shared phrase'],detail.map(r=>r.slice(2)));
  if(v.metric==='shift')return table(['Word sequence','First 300','Last 300'],detail.slice(0,10));
  if(v.metric==='sources')return score?table(['Passage','First eight-word match','KJV'],Object.values(detail)):'No qualifying match.';
  return `<div class="passage">${passage(v.passage)}</div>
    <details><summary>KJV peak · ${v.baseline.rows[0][2]} · ${v.baseline.rows[0][0]}</summary><div class="passage">${passage(v.control)}</div></details>${composition(v.composition)}`;
}
export function historyChart(s){
  const v=s.view;
  const [span,k,r,e,offset,hits]=v.current;
  return `<section class="panel">
   <div class="row"><h2>Where do these words meet?</h2>${btn('csv','','↓ CSV',false,'plain')}</div>
   <div class="clusters">${v.terms.map((t,i)=>`<span class="g${i}">${t.join(' · ')}</span>`).join('')}</div>
   <p class="note">We picked three groups of words. Each bar counts chapters with at least one word from every group. Pick a chapter to see where the three come closest. Are they describing the same thing? A word match alone cannot show two peoples met.</p>
   ${[[s.edition,v.rows,239],['KJV',v.baseline,1189]].map(([key,rows,n],i)=>`
     <div class="track"><span>${key==='modern'?'Modern':key}</span>
     <div><b style="width:${100*rows.length/n}%"></b></div><strong>${rows.length} / ${fmt(n)}</strong></div>`).join('')}
   <div class="strip"><div>${pick('selected',v.options,k,'Chapter')} <small>${esc(r)}${r===e?'':'–'+e.split(':')[1]}</small></div><strong>${span} words</strong></div>
   <div class="passage scroll">${passage(v.passage)}</div>
   <p class="note">Counting from word ${offset+1} in ${esc(k)}, the shortest stretch includes ${hits.map(r=>'“'+r[0]+'”').join(', ')}. We highlight every word from the groups above, even outside this stretch.</p></section>`;
}
