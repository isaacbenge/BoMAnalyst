import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import TextIndex from '#app/core/TextIndex.js';
import AnalystInterface from '#app/core/AnalystInterface.js';
import {StudyArchive} from '#app/StudyArchive.js';
import {PassageStudy,defaults,passageDefs,comparisonExamples} from '#app/core/PassageStudy.js';
import {compareView,findingDialog} from '#app/researchView.js';
import References from '#app/core/References.js';

const read=k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'));
const voices=read('voices'),texts=Object.fromEntries(Object.keys(voices.sha).map(k=>[k,read(k)]));
const app=new AnalystInterface({atlas:read('atlas'),texts,lab:read('lab'),scores:read('semantic'),studies:read('christ'),voices});
const original=app.exportSave();
test.beforeEach(()=>app.restore(original));
const run=(action,value)=>app.command(action,value);
const snap=()=>app.getSnapshot(),view=()=>snap().view;
const compare=(inputs={},pattern)=>{run('comparePassages',{inputs,pattern});return view();};

function fixture(a,b,id,options={}){
  const src={modern:Object.fromEntries([...a,...b].map((line,i)=>[(i<a.length?'Alma 1:':'Alma 2:')+(i<a.length?i+1:i-a.length+1),line]))};
  const index=new TextIndex(src.modern),refs=new References(src);
  const env={reference:t=>refs.lookup(t,'modern'),index:()=>index};
  const model=new PassageStudy(passageDefs.find(d=>d.id===id));
  return model.run({compare:{...defaults(),a:'Alma 1',b:'Alma 2',width:2,...options}},env);
}
test('count repeated phrases but never assemble a phrase from separate verses',()=>{
  const v=fixture(['go go go','home now'],['go go home','now now'],'M43');
  assert.equal(v.n,5);assert.equal(v.a.total,3);assert.equal(v.b.total,3);
  assert.equal(v.score,33.33);assert.equal(v.chosen.label,'go go');
  assert.equal(v.chosen.left,2);assert.equal(v.chosen.right,1);
  assert.deepEqual(v.examples[0][0].spots,[[0,2,0],[3,5,0]]);
  assert.deepEqual(v.control,[]);assert.equal(v.median,null);
});
test('empty and zero overlap are different and each extractor has known counts',()=>{
  const check=(id,a,b)=>fixture([a],[b],id);
  assert.equal(check('M43','hope','hope').score,null);
  assert.equal(check('M43','we pray','ye say').score,0);
  assert.equal(check('M44','ye ye and love','ye and and hope').score,66.67);
  assert.equal(check('M44','charity hope','love peace').score,null);
  assert.equal(check('M45','one four lengthy','two seven endless').score,100);
  assert.equal(check('M46','and so we read','and so they slept').score,100);
  assert.equal(check('M47','waiting to hear','asking to know').score,50);
  assert.equal(check('M48','the Lord, LORD','ye Lord God').score,50);
});
test('match documented examples, detect overlap, never promote a tiny sample to a measurement',()=>{
  for(let example=0;example<comparisonExamples.length;example++){
    run('comparePassages',{example});
    const v=view();
    assert.equal(v.n,Math.min(600,v.a.length,v.b.length));
    assert.equal(v.same,example===6);
    assert.ok(v.score>=0&&v.score<=100);
    assert.match(compareView(snap()),/Compare now/);
  }
  const v=compare({a:'John 11:35',b:'John 3:16',width:4},'M43');
  assert.equal(v.n,2);assert.equal(v.score,null);assert.equal(v.count,0);
  assert.match(compareView(snap()),/Too few items/);
  assert.doesNotMatch(compareView(snap()),/NaN|undefined|Infinity/);
});
test('independent phrase counts and overlap agree for both sermons and sampling positions',()=>{
  function sample(book,chapter,part){
    const lines=Object.entries(texts[book]).filter(([r])=>r.startsWith(chapter+':'))
      .map(([r,t])=>t.toLowerCase().match(/[a-z]+/g).map(w=>[r,w])).flat();
    const i=part==='start'?0:part==='end'?lines.length-600:Math.floor((lines.length-600)/2);
    const words=lines.slice(i,i+600),a=new Map();
    let n=0;
    for(let j=2;j<words.length;j++){
      if(words[j-2][0]!==words[j][0])continue;
      const k=words.slice(j-2,j+1).map(t=>t[1]).join(' ');
      a.set(k,1+(a.get(k)||0));n++;
    }
    return {a,n};
  }
  const initial=compare();
  for(const c of initial.checks){
    const a=sample('1830','3 Nephi 12',c.part),b=sample('kjv','Matthew 5',c.part);
    // Independent identity: sum of minima = 1 - half the absolute distance.
    let dist=0;
    for(const k of new Set([...a.a.keys(),...b.a.keys()]))dist+=Math.abs((a.a.get(k)||0)/a.n-(b.a.get(k)||0)/b.n);
    const v=compare({part:c.part});
    assert.equal(v.score,Number((100-50*dist).toFixed(2)));
    assert.equal(v.score,c.score);assert.equal(v.a.total,a.n);assert.equal(v.b.total,b.n);
  }
  assert.equal(initial.chosen.label,'for they shall');
  assert.equal(initial.chosen.left,7);assert.equal(initial.chosen.right,6);
});
test('matched comparisons exclude both requested ranges and controls never overlap one another',()=>{
  const ids=Object.keys(texts.modern),skip=new Set(ids.filter(r=>/^(Alma 32|Moroni 7):/.test(r)));
  const v=compare({a:'Alma 32',b:'Moroni 7',editionA:'1830',editionB:'modern',limit:300});
  assert.equal(v.control.length,39);assert.equal(v.median,v.control[19].score);
  assert.equal(v.atLeast,v.control.filter(t=>t.score>=v.score).length);
  for(const c of v.control){
    const rows=ids.slice(ids.indexOf(c.ref),ids.indexOf(c.through)+1);
    let length=0;
    for(const r of rows){
      assert.ok(!skip.has(r));skip.add(r);
      length+=r===c.through?c.last:texts.modern[r].match(/[a-z]+/gi).length;
    }
    assert.equal(length,v.n);
  }
  assert.deepEqual(compare({part:'middle'}).control.map(r=>r.ref).sort(),v.control.map(r=>r.ref).sort());
});
test('profile scores are symmetric while comparison passages follow B, all CSV rows have bounds',()=>{
  for(const {id} of passageDefs){
    const v=compare({a:'D&C 6',b:'Matthew 5',part:'end',limit:300},id);
    const other=compare({b:'D&C 6',a:'Matthew 5'},id);
    assert.equal(other.score,v.score);assert.equal(other.a.total,v.b.total);
    assert.ok(v.control.every(c=>c.key==='kjv'));
    assert.ok(other.control.every(c=>c.key==='dc'));
    const csv=app.csv();
    assert.ok(csv.every(r=>r.length===csv[0].length));
    assert.equal(csv.filter(r=>r[9]==='comparison').length,other.control.length);
    assert.ok(csv.some(r=>r[9]==='position'));
    assert.equal(compare({a:'D&C 6',b:'D&C 6'},id).score,100);
  }
});
test('invalid samples, references, ranks and settings fail atomically',()=>{
  compare();const before=app.exportSave();
  for(const changes of [{a:'Alma 300'},{b:'John 3:30–10'},{part:'unknown'},{width:0},{limit:-1},{editionA:'kjv'},{order:'anything'}]){
    assert.throws(()=>compare(changes));assert.deepEqual(app.exportSave(),before);
  }
  assert.throws(()=>run('comparisonRow',99999));
  assert.deepEqual(app.exportSave(),before);
  const legacy=structuredClone(original);delete legacy.notebook.compare;delete legacy.journal.findings;
  app.restore(legacy);assert.equal(app.findings().length,0);
});
test('reopen exact feature and comparison settings after reload while keeping new bookmarks',()=>{
  compare({part:'middle',width:4,order:'different',limit:300});
  run('comparisonRow',9);
  const expected=view(),checkpoint=app.checkpoint();
  app.findings('create',{title:'Study',observation:'a fact',interpretation:'a thought',next:'follow up'});
  const f=app.findings()[0];
  assert.ok(f.result.includes(expected.chosen.label));
  run('homeSearch',{term:'faith',work:'bom'});
  run('mark','Alma 5:38');
  const archive=new StudyArchive(app,()=>null),backup=archive.text();
  app.restore(original);archive.restore(backup);
  run('reopenFinding',f.id);assert.deepEqual(view(),expected);assert.deepEqual(snap().marked,['Alma 5:38']);
  app.findings('edit',{...f,title:'<script> hi',observation:'new fact',result:'override'});
  assert.equal(app.findings()[0].result,f.result);
  assert.doesNotMatch(findingDialog('list',null,app.findings(),'Saved'),/<script>/);
  const report=app.findings('report',f);
  assert.match(report,/What I noticed\nnew fact/);assert.match(report,/What I think it means\na thought/);
  assert.doesNotMatch(report,/Alma 5:38/);
  app.revisit(checkpoint);assert.equal(snap().personal.findingCount,1);
  app.findings('delete',f);assert.equal(app.findings().length,0);
});
test('Word Explorer, lab, history, reader and pattern findings reopen independently',()=>{
  const cases=[];
  function remember(){
    const d=app.findings('draft');
    assert.doesNotMatch(d.scope+d.result,/undefined|NaN/);
    const [f]=app.findings('create',d);cases.push([f.id,d]);
  }
  run('homeSearch',{term:'faith',work:'bom'});run('other','hope');run('relation','near');run('distance',2);remember();
  run('tool','M29');remember();
  run('tab','pattern');run('study','M32');remember();
  run('study','M13');remember();
  run('tab','history');remember();
  run('readPage','John 3:16');remember();
  for(const [id,d] of cases){
    run('reopenFinding',id);
    assert.deepEqual(app.findings('draft'),d);
  }
  const old=app.exportSave(),bad=structuredClone(old);
  bad.journal.findings[0].settings.distance=-10;
  assert.throws(()=>app.restore(bad));assert.deepEqual(app.exportSave(),old);
  assert.throws(()=>app.findings('create',{title:'  '}));
});

test('the published D&C example is reproducible and drawing from a result does not discard the other side',()=>{
  run('comparePassages',{example:4});
  assert.deepEqual(view().checks.map(c=>c.score),[40.9,7.86,11.48]);
  run('homeSearch',{work:'dc',term:'great'});
  run('comparePassages',{ref:'D&C 11:1'});
  assert.equal(view().a.request,'D&C 11');
  assert.equal(view().b.request,'D&C 6');
  const [f]=app.findings('create',{title:'Two revelations'});
  assert.throws(()=>app.findings('create',{id:f.id,title:'replacement'}));
  assert.equal(app.findings()[0].title,'Two revelations');
});
