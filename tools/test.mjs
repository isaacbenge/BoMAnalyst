import {titleList,titleById} from '#app/core/DivineTitles.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import AnalystInterface from '#app/core/AnalystInterface.js';
import TextIndex,{tokens} from '#app/core/TextIndex.js';
import ModelFactory from '#app/core/ModelFactory.js';
import {Notebook,Pattern} from '#app/core/Research.js';
const read=k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'));
const texts=Object.fromEntries(['1830','modern','kjv'].map(k=>[k,read(k)]));
const atlas=read('atlas');
const studies=read('christ');
const app=new AnalystInterface({atlas,texts,studies});
const command=(a,v)=>app.command(a,v);
test('registered creation, detached snapshots, broadcast, cleanup and atomic hydration',()=>{
  const f=new ModelFactory().register('notebook',Notebook).register('pattern',Pattern);
  assert.throws(()=>f.create('other'));
  assert(f.create('pattern',atlas.records[1]) instanceof Pattern);
  assert.equal(app.getSnapshot().tab,'search');
  command('tab','pattern');command('study','M01');
  let x,y;
  const close=app.subscribe(s=>{x=s;s.view.passage[0].body='edited';});
  const stop=app.subscribe(s=>{y=s;});
  command('width',90);
  assert.equal(x.view.top,12);
  assert.equal(y.view.top,x.view.top);
  assert.notEqual(y.view.passage[0].body,'edited');
  const state=app.exportSave();
  close();command('width',120);
  assert.equal(x.width,90);assert.equal(y.width,120);
  stop();
  const before=app.exportSave();
  assert.throws(()=>app.restore({schemaVersion:1,notebook:{...state.notebook,pattern:'H02'}}));
  assert.throws(()=>app.restore({schemaVersion:1,notebook:{...state.notebook,selected:'Missing'}}));
  assert.deepEqual(app.exportSave(),before);
  app.restore(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(app.exportSave(),state);
  command('study','M02');
  assert.equal(app.getSnapshot().view.top,17);
  app.restore(before);
});
test('all windows, history spans, chart rows and evidence in both editions',()=>{
  const sum=x=>x.reduce((a,b)=>a+b,0);
  assert.equal(atlas.records.length,24);
  for(const tab of ['pattern','history']){
    command('tab',tab);
    for(const rec of atlas.records.filter(r=>r.type===tab)){
      command('study',rec.id);
      for(const edition of ['1830','modern']){
        command('edition',edition);
        for(const width of rec.results[edition+'90']?[90,120,150]:[120]){
          command('width',width);
          const v=app.getSnapshot().view;
          assert(v.title&&v.current);
          assert(app.csv().length>=2);
          if(v.windowed){
            for(const rows of [v.passage,v.control]){
              assert.equal(sum(rows.map(r=>tokens(r.body).length)),width);
              assert(rows.every(r=>r.spots.every(([a,b])=>a>=0&&b<=r.body.length)));
            }
            assert.equal(v.top,Math.max(...v.chart.map(r=>r[1])));
            assert.equal(v.chart.length,v.eligible);
          }
          if(tab==='history'){
            assert.equal(v.selection,rec.chapter);
            assert(v.context.length);
            assert(v.url.startsWith('https://'));
            for(const [key,rows] of [[edition,v.rows],['kjv',v.baseline]]){
              for(const [p,k,r,e,i] of rows){
                const x=tokens(Object.entries(texts[key]).filter(([ref])=>ref.startsWith(k+':')).map(([,b])=>b).join(' '));
                const covers=w=>v.terms.every(g=>g.some(t=>w.includes(t)));
                assert(covers(x.slice(i,i+p)));
                assert(!covers(x.slice(i+1,i+p)));
                assert(!covers(x.slice(i,i+p-1)));
              }
            }
            if(v.baseline.length){
              command('selected',v.baseline[0][1]);
              assert.equal(app.getSnapshot().view.passage[0].ref,v.baseline[0][2]);
              command('selected',v.selection);
            }
          }
        }
      }
    }
  }
});
test('independent recomputation of three peaks and a changed chapter pair',()=>{
  const {links,neg,aux}=atlas.lex;
  for(const [k,expected] of [['1830',[14,18,29]],['modern',[14,18,29]],['kjv',[10,16,27]]]){
    const rows=Object.entries(texts[k]).map(([r,b])=>[r.split(':')[0],tokens(b)]);
    const best=[0,0,0];
    rows.forEach(([c],i)=>{
      const w=[];
      for(let j=i;j<rows.length&&rows[j][0]===c&&w.length<120;j++)w.push(...rows[j][1]);
      if(w.length<120)return;
      w.length=120;
      const results=[w.filter((t,j)=>links.includes(t)&&links.includes(w[j+1])).length,
        w.filter(t=>neg.includes(t)).length,w.filter(t=>aux.includes(t)).length];
      results.forEach((v,j)=>best[j]=Math.max(best[j],v));
    });
    assert.deepEqual(best,expected);
  }
  command('tab','pattern');command('study','M10');command('edition','1830');
  command('selected','Helaman 3 + 4 Nephi 1');
  assert.equal(app.getSnapshot().view.current[0],7);
  command('edition','modern');
  assert.equal(app.getSnapshot().view.current[0],8);
  assert.equal(app.csv().length,3683);
});
test('phrase search, overlapping hits, filtering and pagination',()=>{
  const small=new TextIndex({'A 1:1':'Red, red red.','A 1:2':'Red.'});
  assert.equal(small.search('red red').count,2);
  command('tab','search');command('query','They did build');
  assert.deepEqual(app.getSnapshot().searches.map(s=>s.count),[1,2,0]);
  command('book','4 Nephi');
  assert.equal(app.getSnapshot().total,1);
  command('query','and');command('page',1);
  assert.equal(app.getSnapshot().rows.length,8);
  command('query','...');assert.equal(app.getSnapshot().total,0);
  assert.equal(app.csv().length,97);
});

test('singular, plural and historical spellings return the same verse references',()=>{
  const variants=['dissention','dissentions','dissension','dissensions'];
  const referenceSet=Object.keys(texts.modern).filter(k=>/\bdissen[st]ions?\b/i.test(texts.modern[k]));
  assert.equal(referenceSet.length,22);
  for(const [edition,exact] of [['1830',[3,9,0,10]],['modern',[0,0,3,19]]]){
    const index=new TextIndex(texts[edition]);
    assert.deepEqual(variants.map(v=>index.search(v).count),exact);
    for(const v of [...variants,variants.join(', ')]){
      const result=index.search(v,'','with',true);
      assert.equal(result.count,22);
      assert.deepEqual(result.books.flatMap(b=>b.matches.map(m=>m.row.ref)),referenceSet);
    }
    const p=index.page('dissention','',0,'','with',[],true);
    assert.deepEqual(variants.map(v=>new Map(p.found).get(v)||0),exact);
    assert(p.rows.every(r=>r.spots.every(([a,b])=>variants.includes(r.body.slice(a,b).toLowerCase()))));
  }
  const t=new TextIndex({'A 1:1':'Mercies of the children, mercy of the child.','A 1:2':'Dissenters and dissent.'});
  assert.equal(t.search('mercy of the child','','with',true).count,2);
  assert.equal(t.search('dissentions','','with',true).count,0);
});

test('two-field search, prompts, related words, exact form chips and saving across editions',()=>{
  const reader=new AnalystInterface({atlas,texts,studies});
  const act=(a,v)=>reader.command(a,v), state=()=>reader.getSnapshot();
  assert.equal(state().expand,true);
  act('query','dissention');assert.equal(state().total,22);
  act('form','dissentions');assert.equal(state().total,9);assert.equal(state().expand,false);
  act('question',1);
  assert.equal(state().other,'voice');assert.equal(state().total,5);
  const first=state().rows[0];
  assert.deepEqual([...new Set(first.spots.map(r=>r[2]))].sort(),[0,1]);
  assert.deepEqual(first.nearby.map(r=>r.ref),['Alma 5:37','Alma 5:38','Alma 5:39']);
  act('mark',first.ref);act('relation','without');
  assert.deepEqual(state().rows.map(r=>r.ref),['Alma 5:39']);
  act('relation','or');
  assert.equal(state().total,Object.values(texts['1830']).filter(body=>/\b(?:good shepherds?|voices?)\b/i.test(body)).length);
  act('clear');act('query','Christ');act('expand',false);
  assert.deepEqual(state().words[0],['god',116]);
  act('companion','God');assert.equal(state().total,116);
  act('edition','modern');act('shelf','saved');
  assert.equal(state().saved[0].body,texts.modern[first.ref]);
  const save=reader.exportSave();
  assert.throws(()=>reader.restore({...save,notebook:{...save.notebook,marked:['False 1:1']}}));
  assert.deepEqual(reader.exportSave(),save);
  act('mark',first.ref);assert.equal(state().saved.length,0);
  reader.restore(save);assert.deepEqual(state().marked,[first.ref]);
});

test('recount every new chart row from the raw verse strings, including overlaps and edition changes',()=>{
  assert.equal(studies.length,12);
  const lines={},cache=new Map(),byTitle={};
  // Independent regex pass over raw verse strings. Never calls TextIndex or the title matcher.
  const spellings=new Map(titleList.flatMap(t=>t.forms.map(f=>[f.toLowerCase(),t.id])));
  const forms=[...spellings.keys()].sort((a,b)=>b.length-a.length);
  const re=new RegExp('\\b(?:anti christ|false messiah|'+forms.map(f=>f==='the spirit'?f+'(?! of (?:god|the lord|truth)\\b)':f).join('|')+')\\b','gi');
  for(const edition of ['1830','modern','kjv']){
    const all=byTitle[edition]=new Map(titleList.map(t=>[t.id,new Map()]));
    for(const [ref,body] of Object.entries(texts[edition])){
      for(const [term] of body.replace(/[^a-z.;:!?]+/gi,' ').matchAll(re)){
        const id=spellings.get(term.toLowerCase());
        if(!id||id==='lamb'&&!term.startsWith('L')||['father','eternal'].includes(id)&&!term.includes('F'))continue;
        if(id==='beloved'&&!term.includes('Son')&&!term.includes('Well Beloved')&&ref!=='Helaman 5:47')continue;
        const hits=all.get(id);hits.set(ref,1+(hits.get(ref)||0));
      }
    }
    lines[edition]=Object.entries(texts[edition]).map(([ref,body])=>[ref,body.toLowerCase().replace(/[^a-z]+/g,' ')]);
  }
  function matches(edition,term){
    const key=edition+'|'+term;
    if(!cache.has(key)){
      const words=term.toLowerCase().split(/,\s*/);
      const tests=words.map(w=>new RegExp('(?=\\b'+w+'\\b)','g'));
      const hits=new Map();
      for(const [ref,line] of lines[edition]){
        const n=tests.reduce((sum,re)=>sum+(line.match(re)||[]).length,0);
        if(n)hits.set(ref,n);
      }
      cache.set(key,hits);
    }
    return cache.get(key);
  }
  for(const s of studies)for(const [edition,series] of Object.entries(s.results)){
    const second=edition==='1830'?'modern':'1830';
    for(const f of series)for(const r of f.rows){
      const first=f.titleId?byTitle[edition].get(f.titleId):matches(edition,r.query),last=r.other&&matches(edition,r.other);
      const there=s.metric==='variants'&&matches(second,r.query);
      const refs=[...first.keys()].filter(ref=>(!r.book||ref.replace(/ \d+:\d+$/,'')===r.book)
        &&(!last||last.has(ref))&&(!there||!there.has(ref)));
      const note=[s.id,edition,f.label,r.label].join(' ');
      assert.deepEqual(r.refs,refs,note);
      assert.equal(r.count,refs.length,note);
      assert.equal(r.mentions,last?null:refs.reduce((n,ref)=>n+first.get(ref),0),note);
      if(r.book)assert.equal(r.base,lines[edition].filter(([ref])=>ref.replace(/ \d+:\d+$/,'')===r.book).length,note);
      else if(s.metric==='phrases')assert.equal(r.base,lines[edition].length,note);
      else if(s.metric==='before')assert.equal(r.base,matches(edition,f.label).size,note);
      else assert.equal(r.base,first.size,note);
    }
  }
});

test('open charts and passages, export every series and reproduce a book intersection in Explorer',()=>{
  const reader=new AnalystInterface({atlas,texts,studies});
  const act=(a,v)=>reader.command(a,v), state=()=>reader.getSnapshot();
  act('names');
  assert.equal(state().list.length,24);
  for(const study of studies){
    act('study',study.id);
    for(const edition of ['1830','modern']){
      act('edition',edition);
      assert.equal(reader.csv().length,1+study.results[edition].flatMap(f=>f.rows).length);
      const n=state().view.group?1:state().view.series.length;
      for(let i=0;i<n;++i){
        act('focus',i);
        const {current,passage}=state().view;
        if(!current?.count){
          assert.equal(state().view.total,0);
          assert.equal(passage,undefined);
          continue;
        }
        assert.equal(passage[0].ref,current.refs[0]);
        assert.equal(passage[0].body,texts[edition][passage[0].ref]);
        act('verse',current.count-1);
        assert.equal(state().view.reference,current.refs.at(-1));
      }
    }
  }
  act('study','M14');act('edition','1830');act('selected','2-8');
  const {current}=state().view;
  assert.equal(current.book,'Alma');assert.equal(current.count,105);
  assert.equal(current.value,10500/1975);
  act('scale','mentions');
  assert.equal(state().view.current.value,362);
  act('scale','verses');act('selected','2-8');act('explore');
  assert.equal(state().tab,'search');assert.equal(state().book,'Alma');
  assert.equal(state().expand,false);assert.equal(state().total,current.count);
  assert.deepEqual(state().rows.map(r=>r.ref),current.refs.slice(0,8));
});

import {labDefs} from '#app/core/Lab.js';
import {analysis} from '#app/labView.js';
import {sharedRun} from '#app/core/StudyGuide.js';
import {haar,entropy,information,locking} from '#app/core/Signals.js';
import {deflateRawSync} from 'node:zlib';
const complete={atlas,studies,texts:{...texts,pearl:read('pearl'),dc:read('dc')},scores:read('semantic'),lab:read('lab')};
test('read, search, filter and bookmark across all four works, plus mixed-edition comparisons',()=>{
  const x=new AnalystInterface(complete);
  const act=(a,v)=>x.command(a,v),state=()=>x.getSnapshot();
  assert.deepEqual(state().searches.map(v=>v.key),['1830','modern','kjv','pearl','dc']);
  assert.equal(x.csv().length,1+15+15+66+5+138);
  for(const [work,book,ref,total] of [['bom','1 Nephi','1 Nephi 12:18',319],['kjv','John','John 1:17',534],['pearl','Moses','Moses 6:52',13],['dc','D&C 3','D&C 3:20',120]]){
    act('work',work);
    assert.equal(state().total,total);assert.equal(state().query,'Christ');
    act('book',book);
    const row=state().rows[0];
    assert.equal(row.ref,ref);assert.equal(!!row.alternate,work==='bom');
    act('chapter',ref);
    assert.equal(state().reader.book,book);
    assert(state().reader.lines.some(v=>v.ref===ref&&v.body===row.body));
    act('mark',ref);act('chapter','');
    assert.equal(state().book,book);
  }
  assert.equal(state().saved.length,4);
  act('chapter','D&C 138:60');assert.equal(state().reader.next,'');
  assert.equal(state().reader.lines.length,60);act('chapter','');
  act('work','kjv');act('chapter','John 3:16');assert.equal(state().reader.next,'John 4:1');
  assert.equal(state().reader.previous,'John 2:1');
  act('chapter','');act('tool','M28');act('mode','near');
  const match=state().analysis.current.passages[1];
  assert(match.mark.startsWith('modern|'));
  act('mark',match.mark);
  assert.equal(state().saved.at(-1).body,complete.texts.modern[match.ref]);
  const save=x.exportSave();
  for(const change of [{work:'abc'},{step:10000},{mode:'bad'},{tool:'M02'},{rank:100000},{book:'Moses'},{chapter:'John 3:500'}]){
    assert.throws(()=>x.restore({...save,notebook:{...save.notebook,...change}}));
    assert.deepEqual(x.exportSave(),save);
  }
  act('clear');x.restore(save);assert.deepEqual(x.exportSave(),save);
});
test('all seven tools, mode controls, live term changes, edition switches and exports',()=>{
  const x=new AnalystInterface(complete);
  const act=(a,v)=>x.command(a,v),state=()=>x.getSnapshot();
  act('tab','pattern');assert.equal(state().list.length,31);
  for(const {id,modes} of labDefs){
    act('study',id);
    for(const [mode] of modes){
      act('mode',mode);
      const v=state().view;
      assert(v.total>0,id+mode);
      assert(v.guide.how&&v.guide.metric&&v.explanation.heading&&v.explanation.why&&v.explanation.question&&v.explanation.caution,id+mode);
      const rendered=analysis(state(),v);
      assert.match(rendered,/As you read/);
      assert.match(rendered,/How does the tool figure this out/);
      const unclear=rendered.match(/\b(undefined|NaN|seeded|median|dictionary|phase lock)\b/i);
      assert(!unclear,id+' '+mode+' showed “'+unclear?.[0]+'”');
      assert(v.current.passages.every(r=>r.body&&r.ref));
      assert.equal(x.csv().length,v.total+1);
      assert(v.shown.every(r=>Number.isFinite(r.score)));
      act('rank',Math.min(8,v.total-1));
      if(state().view.current.steps>1)act('step',1);
    }
    act('edition','modern');
    assert(state().view.total>0);
    act('customize');assert.equal(state().tool,id);
    assert.equal(state().analysis.key,'modern');
    assert.equal(x.csv(true).length,state().analysis.total+1);
    act('work','pearl');assert.equal(state().analysis.key,'pearl');
    act('tab','pattern');act('edition','1830');
  }
  act('tab','search');act('work','bom');act('tool','M29');act('preset',1);
  assert(state().analysis.total>0);act('other','Christ');assert.equal(state().analysis.total,0);
  act('tool','M27');act('query','dissention');assert(state().analysis.total>0);
  act('tool','M26');act('actor','lord');assert(state().analysis.shown.every(r=>r.label.startsWith('Lord')));
  act('tool','M25');act('onlyHits',true);assert.equal(state().analysis.total,0);
  act('onlyHits',false);assert.equal(state().analysis.total,13);
  act('mode','six');assert.equal(state().analysis.total,36);
});
test('wavelets, phase locking and information scores on known signals',()=>{
  const a=[1,1,1,1,0,0,0,0];
  assert.equal(haar(a,8)[0].score,4/Math.sqrt(8));
  assert.equal(haar(Array(24).fill(1),8).length,0);
  assert.equal(entropy([3,3],6),1);
  assert.equal(information([0,1,0,1,0]),1);
  assert.equal(information([0,1,0,1,0,1,0,1],4),1);
  const cycle=Array.from({length:96},(_,i)=>+(i%8<3));
  const lock=locking(cycle,cycle,8);
  assert(lock.length>0&&lock.every(p=>p.score>.999&&p.degrees===0));
  assert.equal(locking(cycle,cycle.map(()=>0),8).length,0);
});
test('audit ordered phrase links, compression bytes, semantic locations and role spans',()=>{
  const sets=Object.fromEntries(Object.entries(complete.texts).map(([key,t])=>[key,Object.values(t).map(tokens)]));
  for(const [key,rows] of Object.entries(sets)){
    const other=sets[key==='kjv'?'modern':'kjv'];
    assert.equal(complete.scores[key].length,rows.length);
    const counts=new Map();
    for(const [i,j,n,score,p,q,r,s] of complete.lab.echoes[key]){
      assert(n>=3&&score>0&&r>=p+3&&s>=q+3);
      for(const [a,b] of [[p,q],[r,s]]){
        const target=other[j].slice(b,b+3).join(' ');
        assert.equal(rows[i].slice(a,a+3).join(' '),target);counts.set(target,0);
      }
    }
    for(const line of other)for(let i=0;i+2<line.length;i++){
      const phrase=line[i]+' '+line[i+1]+' '+line[i+2];
      if(counts.has(phrase))counts.set(phrase,counts.get(phrase)+1);
    }
    assert([...counts.values()].every(v=>v===1));
    for(const [i,p,v,start,end,verb] of complete.lab.events[key]){
      assert(p<v&&v<start&&start<=end&&end<rows[i].length&&verb);
    }
    for(const [i,r] of complete.scores[key].entries()){
      const [change,,,,j,cos,alone,packed,,,a,b]=r;
      assert(Number.isFinite(a)&&Number.isFinite(b)&&other[j]&&Math.abs(cos)<=1000);
      const tries=r[12];
      assert(tries.length===5&&tries.every((n,i)=>n>0&&(!i||n>=tries[i-1])));
      assert.equal(tries[2],r[8]);
      assert(change==null||change>=0&&change<=2000);
      if(i%401===0){
        const bytes=Buffer.from(rows[i].join(' ')),dictionary=Buffer.from(other[j].join(' '));
        assert.equal(onlyLength(bytes),alone);
        assert.equal(onlyLength(bytes,dictionary),packed);
      }
    }
  }
  function onlyLength(bytes,dictionary){return deflateRawSync(bytes,{level:9,dictionary}).length;}
});

test('Themes in step explains the Proverbs example and lets a reader follow the actual words',()=>{
  const x=new AnalystInterface(complete);
  const act=(a,b)=>x.command(a,b),result=()=>x.getSnapshot().analysis;
  act('work','kjv');act('query','knowledge, knowing, wisdom');act('other','evil, sin');act('tool','M29');
  const choice=result().shown.find(row=>row.label.startsWith('Proverbs 14:13'));
  act('rank',choice.rank);
  const v=result(),{current:c,explanation:e}=v;
  assert.equal(c.end,'Proverbs 15:9');assert.equal(c.signal.cells.length,32);
  assert.deepEqual(c.counts,[4,5]);assert.equal(c.signal.both,0);assert.equal(c.steps,9);
  assert.deepEqual(e.facts.map(f=>[f.label,f.value]),[['Steadiness','0.8932 / 1'],['Timing','−2°']]);
  assert.match(e.why,/No verse contains both/);
  assert.match(e.question,/Proverbs 14:18 and Proverbs 14:19/);
  const markup=analysis(x.getSnapshot(),v);
  assert.match(markup,/4 verses/);assert.match(markup,/5 verses/);
  assert.doesNotMatch(markup,/4 \+ 5 hits/);
  for(const [step,m] of c.signal.matches.entries()){
    act('step',step);
    const {current,explanation}=result();
    assert.equal(current.passages[0].ref,m.ref);
    assert(explanation.verseWhy.includes(m.found));
    assert.equal(current.signal.cells.find(t=>t.ref===m.ref).step,step);
  }
  assert.equal(result().current.passages[0].ref,'Proverbs 15:7');
  act('rank',0);
  const {current}=result();
  assert(current.signal.both>0);
  assert.equal(current.steps,current.counts[0]+current.counts[1]-current.signal.both);
  assert.match(result().explanation.verseWhy,/group A and .*group B/);
  act('mode','8');
  assert.equal(result().current.signal.cells.length,16);
  act('other','');
  assert(!result().current);assert(result().guide.how);
  act('tool','M27');act('work','bom');act('query','dissention');
  const first=result().current;
  assert(first.signal.matches.every(m=>/^dissen[st]ions?$/.test(m.terms[0][0])));
  act('query','<script>alert(1)</script>, Christ');
  assert(!analysis(x.getSnapshot(),result()).includes('<script>'));
});

test('Shared wording makes the five tries and the real verse comparison inspectable',()=>{
  const x=new AnalystInterface(complete);
  x.command('work','kjv');x.command('tool','M31');x.command('mode','shuffle');
  const v=x.getSnapshot().analysis,{current:c}=v;
  assert.equal(c.label,'Isaiah 2:3');assert.equal(c.passages[1].ref,'2 Nephi 12:3');
  assert.deepEqual(c.reuse.shuffles,[91,91,94,95,96]);
  assert.equal(c.reuse.length,60);assert(c.reuse.identical);
  assert.equal(c.before,94);assert.equal(c.after,6);
  const markup=analysis(x.getSnapshot(),v);
  assert.match(markup,/middle-size">94</);assert.match(markup,/88 bytes saved/);
  assert.deepEqual(sharedRun(['a','b','c','d'],['z','a','b','e']),{startA:0,startB:1,length:2,identical:false});
  x.command('mode','prior');
  assert.equal(x.getSnapshot().analysis.current.reuse.shuffles,null);
});

test('D&C 11 and 14 · compare the selected turn, then explore the whole section and its edges',()=>{
  const x=new AnalystInterface(complete);
  const act=(a,b)=>x.command(a,b),v=()=>x.getSnapshot().analysis;
  act('work','dc');act('book','D&C 11');act('query','give heed');act('other','word');
  act('tool','M28');act('mode','turn');act('onlyHits',true);
  assert.equal(v().total,1);assert.equal(v().current.score,.728);
  let html=analysis(x.getSnapshot(),v());
  assert.equal(v().current.trail[0].value,null);
  assert.equal((html.match(/<i title=/g)||[]).length,v().current.trail.length-1);
  assert(html.includes('D&amp;C 11:1 → D&amp;C 11:2 · 0.728'));
  act('followPair');
  const chapter=v().current.chapter;
  assert.equal(chapter.pairs.length,29);assert.equal(chapter.larger,2);
  assert.equal(chapter.active.score,.728);
  assert.equal(v().current.score,.768);
  assert.equal(v().current.passages[1].spots.length,6);
  act('step',27);
  assert.equal(v().current.chapter.active.score,.768);
  const save=x.exportSave();
  act('mode','turn');x.restore(save);
  assert.equal(v().current.passages[0].ref,'D&C 11:28');
  assert.throws(()=>act('step',29));
  assert.equal(v().current.passages[1].ref,'D&C 11:29');
  act('book','D&C 14');
  assert.equal(v().current.steps,10);assert.equal(v().current.chapter.active.score,.637);
  act('step',9);assert.equal(v().current.chapter.active.to,'D&C 14:11');
  act('mode','opening');
  assert.equal(v().current.ends.length,5);
  assert.equal(v().current.passages[0].ref,'D&C 14:2');
  act('onlyHits',false);act('book','D&C 11');
  assert.equal(v().current.label,'D&C 11 ↔ D&C 12');
  assert.equal(v().current.score,128);
  for(let step=0;step<5;step++){
    act('step',step);
    const {passages,ends}=v().current;
    const highlighted=passages.map(p=>p.spots.map(([i,j])=>p.body.slice(i,j).toLowerCase()));
    assert.deepEqual(highlighted[0],highlighted[1]);
    assert.equal(highlighted[0].length,ends[step].words);
  }
  act('depth',1);assert.equal(v().current.steps,1);
  assert.equal(v().current.score,15);
  assert.throws(()=>act('depth',2));
  act('depth',3);act('mode','closing');
  assert(v().shown.some(r=>r.label==='D&C 11 ↔ D&C 14'));
  assert.deepEqual(v().current.passages.map(p=>p.ref),['D&C 11:28','D&C 14:9']);
  assert.equal(x.csv(true)[1].at(-1),3);
});

test('A missing verse, a real zero and a tie are different. No comparisons wrap.',()=>{
  const x=new AnalystInterface(complete);
  const act=(a,b)=>x.command(a,b),v=()=>x.getSnapshot().analysis;
  act('work','dc');act('book','D&C 13');act('tool','M28');
  for(const mode of ['5','7','9','turn','whole']){
    act('mode',mode);assert.equal(v().total,0);assert.equal(x.csv(true).length,1);
  }
  act('mode','near');assert.equal(v().current.trail.length,1);
  const html=analysis(x.getSnapshot(),v());
  assert(!html.includes('signal drift'));assert(html.includes('no pair'));
  act('tool','M31');act('mode','prior');assert.equal(v().total,0);
  act('tool','M29');act('book','D&C 11');act('query','God');act('other','God, Moroni');
  assert.equal(v().total,0);assert(v().notice.includes('same verses'));
  act('tool','M27');act('query','Moroni');
  assert(v().notice.includes('your selection'));
  const data=structuredClone(complete),refs=Object.keys(data.texts.dc);
  for(const n of [2,3])data.scores.dc[refs.indexOf('D&C 17:'+n)][0]=0;
  const y=new AnalystInterface(data);
  for(const [a,b] of [['work','dc'],['book','D&C 17'],['tool','M28'],['mode','whole']])y.command(a,b);
  const s=y.getSnapshot(),c=s.analysis.current;
  assert.equal(c.chapter.active.score,0);assert(c.chapter.equal>=1);
  assert(analysis(s,s.analysis).includes('style="height:0%"'));
  assert.equal(c.chapter.pairs[0].from,'D&C 17:1');
  act('tool','M28');act('mode','5');act('rank',v().total-1);
  const last=v().shown.at(-1);
  assert(v().hasNegative&&last.score<0);
  const bars=[...analysis(x.getSnapshot(),v()).matchAll(/tiny-bar" style="left:([\d.]+)%;width:([\d.]+)%/g)];
  const [,left,width]=bars.at(-1);
  assert(+left<50&&Math.abs(+left + +width-50)<1e-7);
});

test('All seven tools · all modes, empty filters, first and last results, sections and invalid scores',()=>{
  const x=new AnalystInterface(complete);
  const act=(a,b)=>x.command(a,b),v=()=>x.getSnapshot().analysis;
  act('work','dc');
  for(const {id,modes} of labDefs){
    act('tool',id);
    act('query','God');act('other',id==='M29'?'Lord':'');
    for(const [mode] of modes){
      act('mode',mode);
      const total=v().total;
      if(total){
        act('rank',total-1);
        if(v().current.steps)act('step',v().current.steps-1);
        const state=x.getSnapshot(),result=state.analysis;
        assert(result.current.passages.length>0);
        assert(!/\b(undefined|NaN|Infinity)\b/.test(analysis(state,result)),id+mode);
        if(result.current.series||id==='M30'){
          assert.equal(result.current.label.split(':')[0],result.current.end.split(':')[0]);
        }
        if(result.current.signal){
          for(const [j,line] of result.current.series.entries()){
            assert.equal(line.reduce((n,v)=>n+v,0),id==='M29'?result.current.counts[j]:result.current.counts[0]+result.current.counts[1]);
          }
        }
      }
    }
    act('query','neverfindthisword');if(!['M27','M29'].includes(id))act('onlyHits',true);
    for(const [mode] of modes){
      act('mode',mode);assert.equal(v().total,0,id+mode);assert(!v().current);
      assert.equal(x.csv(true).length,1);assert(v().notice);
      assert(!analysis(x.getSnapshot(),v()).includes('class="lab-read"'));
    }
  }
});

test('titles take the longest phrase once and apply exclusions to individual mentions',()=>{
  const corpus=new TextIndex({
    'A 1:1':'Saviour Jesus Christ, Savior Jesus Christ, Jesus Christ, Christ Jesus.',
    'A 1:2':'Jesus. Christ. Anti-Christ. Messiah and a false Messiah. Father, father, Lamb of God, a lamb and the Lamb.',
    'A 1:3':'Son of the Eternal Father, Only Begotten Son of God. Lord God, Lord of Hosts, Holy One of Israel.',
    'A 1:4':'The Spirit of the Lord, the Spirit of God, the Spirit, Holy Spirit, Spirit of truth. God. Lord.'
  });
  const n=(ref,id)=>corpus.titleHits(id).get(ref-1)?.length||0;
  assert.equal(n(1,'jesusChrist'),4);
  for(const id of ['savior','jesus','christ'])assert.equal(n(1,id),0);
  for(const id of ['jesus','christ','messiah','father'])assert.equal(n(2,id),1);
  assert.equal(n(2,'lamb'),2);assert.equal(n(2,'god'),0);
  assert.equal(n(3,'son'),2);assert.equal(n(3,'eternal'),0);assert.equal(n(3,'father'),0);
  for(const id of ['lordGod','hosts','holyOne'])assert.equal(n(3,id),1);
  assert.equal(n(4,'spiritOf'),2);
  for(const id of ['spirit','holySpirit','truth','god','lord'])assert.equal(n(4,id),1);
  for(const key of ['modern','1830']){
    const index=new TextIndex(texts[key]);
    const hits=(ref,id)=>index.titleHits(id).get(index.line(ref).id)?.length||0;
    assert.equal(hits('Alma 30:6','christ'),1);
    assert.equal(hits('Alma 30:12','christ'),1);
    assert.equal(hits('2 Nephi 25:18','messiah'),4);
    assert.equal(hits('Helaman 5:47','beloved'),1);
    assert.equal(hits('Moroni 8:2','beloved'),0);
    assert.equal(hits('Moroni 8:26','comforter'),1);
    assert.equal(hits('Alma 5:44','jesusChrist'),1);
    assert.equal(hits('3 Nephi 5:20','jesusChrist'),1);
    assert.equal(hits('3 Nephi 5:20','savior'),0);
  }
});
test('M13 source, title highlights, verse navigation, save and handoff remain in sync',()=>{
  const x=new AnalystInterface(complete),act=(a,b)=>x.command(a,b),state=()=>x.getSnapshot();
  act('edition','modern');act('names');act('titleSource','kjv');
  assert.equal(state().view.source,'kjv');
  assert(x.csv().slice(1).every(r=>r[0]==='kjv'));
  for(const t of titleList){
    act('focus',t.focus);
    const v=state().view;
    assert.equal(v.titleInfo.id,t.id);
    assert.equal(v.total,v.titleInfo.counts[t.focus]);
    if(!v.total){assert.equal(v.current,undefined);continue;}
    assert.equal(v.passage[0].body,complete.texts.kjv[v.reference]);
    assert.equal(v.source,'kjv');
    assert(v.passage[0].spots.length>=2);
  }
  act('focus',titleById.get('lamb').focus);
  act('verse',state().view.current.count-1);
  const snapshot=x.exportSave();
  act('titleSource','bom');assert.equal(state().view.source,'modern');assert.equal(state().verse,0);
  x.restore(snapshot);
  const {reference,current}=state().view;
  act('mark',reference);act('explore');
  assert.equal(state().work,'kjv');assert.equal(state().titleInfo.id,'lamb');
  assert.equal(state().total,current.count);
  assert.equal(state().saved[0].body,complete.texts.kjv[reference]);
  assert.deepEqual(state().rows.map(r=>r.ref),current.refs.slice(0,8));
  act('other','');act('titleId','eternal');assert.equal(state().total,0);
  act('work','bom');act('names');
  assert.equal(state().view.titleInfo.id,'eternal');
  act('study','M15');
  assert.equal(state().view.titleInfo.id,'eternal');
  act('focus',titleById.get('messiah').focus);act('selected','0-1');
  const book=state().view.current;
  act('explore');assert.equal(state().book,'2 Nephi');assert.equal(state().total,book.count);
  act('chapter','2 Nephi 25:18');
  assert.equal(state().reader.lines.find(r=>r.ref==='2 Nephi 25:18').spots.length,4);
});
test('Names and titles is first and supports each work, a second word, book filters and ordinary search after closing',()=>{
  const x=new AnalystInterface(complete),act=(a,b)=>x.command(a,b),state=()=>x.getSnapshot();
  assert.equal(state().tools[0].title,'Names and titles');
  act('tool','titles');
  for(const work of ['bom','pearl','dc','kjv']){
    act('work',work);
    for(const id of ['jesusChrist','father','ghost','satan']){
      act('titleId',id);
      const s=state();
      assert(s.total>0);
      assert.equal(s.total,s.titleInfo.verses);
      assert.equal(s.searches.find(r=>r.key===(work==='bom'?s.edition:work)).count,s.titleInfo.mentions);
      assert(s.rows.every(r=>r.spots.length));
    }
  }
  act('work','bom');act('titleId','christ');act('book','Alma');act('other','Korihor');
  const both=state().total;act('relation','without');
  assert.equal(state().total+both,state().titleInfo.verses);
  const summary=x.csv(true);
  assert.equal(summary.length,titleList.length+1);
  const christ=summary.find(r=>r[2]==='Christ');
  assert.equal(christ[1],'Alma');assert.equal(christ[4],state().titleInfo.verses);
  assert.equal(christ[5],state().titleInfo.mentions);
  assert(christ[6].split(' / ').every(ref=>ref.startsWith('Alma ')));
  act('other','');act('book','');const standalone=state().total;
  act('tool','');assert(state().total>standalone);assert.equal(state().query,'Christ');
});
