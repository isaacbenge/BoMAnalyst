import test from 'node:test';
import ReadingTrail from '#app/trail.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import AnalystInterface from '#app/core/AnalystInterface.js';
import {guides} from '#app/core/GuideLibrary.js';
import {guidedReading} from '#app/core/HomeStudy.js';
import {locate} from '#app/core/Library.js';
import {StudyArchive,fitsCollection} from '#app/StudyArchive.js';
import {printable} from '#app/notebook.js';
import TextIndex,{tokens} from '#app/core/TextIndex.js';
import {alignWords} from '#app/core/ParallelReading.js';
import {examples,voiceDefs} from '#app/core/VoiceStudy.js';
import {wordprints} from '#app/core/Wordprints.js';
import {turns} from '#app/core/LanguagePatterns.js';
import {analysis} from '#app/labView.js';
import {reader,search} from '#app/reading.js';
import {homeView,navigation} from '#app/homeView.js';

const read=k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'));
const voices=read('voices');
const texts=Object.fromEntries(Object.keys(voices.sha).map(k=>[k,read(k)]));
const data={atlas:read('atlas'),texts,lab:read('lab'),scores:read('semantic'),studies:read('christ'),voices};
const app=new AnalystInterface(data);
const act=(a,b)=>app.command(a,b),state=()=>app.getSnapshot(),lab=()=>state().analysis;
const original=app.exportSave();
test.beforeEach(()=>app.restore(original));

test('all source verses have continuous, edition-specific spans with valid speaker, verb and Bible ranges',()=>{
  let verses=0;
  for(const [k,src] of Object.entries(texts)){
    assert.equal(createHash('sha256').update(readFileSync('data/'+k+'.json')).digest('hex'),voices.sha[k]);
    const bodies=Object.values(src);assert.equal(bodies.length,voices[k].length);
    for(const [i,[parts,verbs,echoes]] of voices[k].entries()){
      const x=tokens(bodies[i]);let stop=0;
      for(const [a,b,id,mode,nested] of parts){
        assert.equal(a,stop);assert(b>a);
        assert(id<=0||voices.people[id]);assert(voices.modes[mode]);assert([0,1].includes(nested));stop=b;
      }
      assert.equal(stop,x.length);
      for(const [p,w] of verbs)assert(x[p]&&w);
      for(const [a,b] of echoes)assert(a>=0&&b-a>=8&&b<=x.length);
      verses++;
    }
  }
  assert.equal(verses,48599);
});

test('voice shelf uses the matched words inside a mixed verse and the reader explains nested prayer',()=>{
  act('edition','modern');act('shelf','voices');act('book','Jacob');act('query','tame olive tree');
  assert(search(state()).includes('Who uses these words'));
  act('speaker',5793);
  assert(state().rows.some(r=>r.ref==='Jacob 5:3'));
  const mixed=state().rows.find(r=>r.ref==='Jacob 5:3');
  assert.equal(mixed.voices.at(-1).name,'Jesus Christ');
  assert.equal(mixed.voices.at(-1).nested,true);
  assert.equal(mixed.voices.map(x=>x.text).join(' '),mixed.body);
  const labels=app.csv('voices').slice(1);
  assert(labels.every(r=>r[1].startsWith('Jacob ')));
  assert(labels.some(r=>r[1]==='Jacob 1:1'));
  assert.deepEqual(labels.filter(r=>r[1]==='Jacob 5:3').map(r=>r.slice(2)),
    mixed.voices.map(p=>[p.name,p.mode,p.nested,p.text]));
  act('speaker',9288);assert(!state().rows.some(r=>r.ref==='Jacob 5:3'));
  act('book','');assert.equal(state().speaker,0);
  act('chapter','Alma 36:18');
  const r=state().reader.lines.find(t=>t.ref==='Alma 36:18');
  assert.deepEqual(r.voices.map(t=>t.mode),['Spoken','Prayer']);
  assert(reader(state()).includes('Inside another speech'));
  act('chapter','1 Nephi 3:7');
  assert.deepEqual(state().reader.lines[6].voices.map(p=>p.mode),['Likely narrator','Spoken']);
});

test('registered voice and language tools · every mode, sample, alternative edition and empty query',()=>{
  assert.equal(state().tools.length,19);
  act('tab','pattern');assert.equal(state().list.length,42);
  for(const {id,modes} of voiceDefs){
    act('study',id);
    for(const [m] of modes){
      act('mode',m);
      const s=state(),v=s.view;
      assert(v.total>0,id+m);
      assert.equal(app.csv().length,v.total+1);
      assert(v.explanation.question&&v.explanation.caution&&v.explanation.why);
      assert(!/undefined|\bNaN\b|Infinity/.test(analysis(s,v)),id+m);
      act('rank',v.total-1);
      const n=state().view.current.steps;
      act('step',n-1);
      for(const p of state().view.current.passages){
        assert(p.body&&p.spots.every(([a,b])=>a>=0&&a<b&&b<=p.body.length));
      }
    }
    act('customize');
    act('query','zzznomatchhere');act('onlyHits',true);
    assert.equal(lab().total,0,id);
    assert(!lab().current&&lab().notice);
    assert.equal(app.csv(true).length,1);
    for(const edition of ['1830','modern']){
      act('edition',edition);act('voiceExample');
      const result=lab();
      assert(result.current.label.includes(examples[id][4]),id);
      const save=app.exportSave();
      act('rank',0);app.restore(save);
      assert.equal(lab().current.label,result.current.label);
    }
    act('tab','pattern');
  }
});

test('wordprints compare equal, distinct samples with controls and refuse undersized ones',()=>{
  act('tool','M32');let v=lab();
  assert(v.current.map);
  for(const row of v.current.map.matrix)for(const item of row)if(item)assert(item.strength>=0&&item.strength<=1);
  act('voice',9104);act('cleanStyle',true);act('voiceKind','said');
  assert(lab().total>0&&lab().shown.every(r=>r.label.includes('Alma the Younger')));
  const snapshot=app.exportSave();
  assert.throws(()=>act('voice',-7));assert.throws(()=>act('voiceKind','someone'));
  assert.deepEqual(snapshot,app.exportSave());
  act('query','love your enemies');act('onlyHits',true);
  assert.equal(lab().total,0);
  const tiny=(id,seq)=>wordprints({rows:seq.map((x,i)=>({id:i,x:x.split(' ')})),
    data:seq.map((_,i)=>[[[0,3,i+1,2,0]],[],[]]),s:{},db:{people:{1:'A',2:'B',3:'C'}},
    mode:'3',selected:()=>true,id});
  const gap=tiny('M32',['of the and','the and of','my my my']);
  assert.equal(gap.list[0].score,0);
  assert.equal(tiny('M41',['of the and','of the and']).list[0].score,100);
  assert.equal(tiny('M41',['of the and','and the of']).list[0].score,0);
});

test('speaker labels distinguish namesakes without exposing database IDs',()=>{
  const names=Object.values(voices.people);
  assert.equal(new Set(names).size,names.length);
  assert(!names.some(n=>/#\d+/.test(n)));
  act('edition','modern');
  for(const [ref,label] of [['Alma 17:23','Ammon, son of Mosiah'],['Mosiah 7:12','Ammon, descendant of Zarahemla']]){
    act('chapter',ref);
    assert(state().reader.lines.find(r=>r.ref===ref).voices.some(v=>v.name===label));
  }
  act('chapter','');act('tool','M32');act('mode','500');act('voice',9340);
  assert(lab().shown.length>0);
  assert(lab().shown.every(r=>r.label.includes('Ammon, son of Mosiah')));
  assert(JSON.parse(app.csv(true)[1].at(-1)).includes('Ammon, son of Mosiah'));
});

test('shipping has two Helaman verses and one John verse in either edition',()=>{
  act('tool','M42');
  for(const k of ['1830','modern']){
    act('edition',k);act('voiceExample');
    assert.equal(lab().total,1);
    const v=lab().current;
    assert.deepEqual(v.bars.map(x=>x.values[0]),[2,1,0,0]);
    assert.deepEqual(v.passages.map(p=>p.ref),['Helaman 3:10','Helaman 3:14']);
    assert.equal(v.score,2);
    act('step',v.bars[1].at);
    const [p]=lab().current.passages;
    assert.equal(p.ref,'John 6:24');assert.equal(p.body.slice(...p.spots[0].slice(0,2)),'shipping');
    act('mode','once');assert.equal(lab().total,0);
    act('mode','shared');assert.equal(lab().total,1);
    act('work','kjv');act('mode','once');assert.equal(lab().current.score,1);
    act('step',lab().current.bars.find(b=>b.sub==='Helaman').at);
    assert.equal(lab().current.passages[0].k,k);
  }
});

test('one-book results stay global under book and verse filters and skip names and word fragments',()=>{
  act('tab','pattern');act('study','M42');act('patternBook','Jacob');
  const save=app.exportSave();
  assert.equal(state().view.current.label,'graft');
  assert.throws(()=>act('patternBook','Mark'));
  app.restore(save);act('customize');assert.equal(state().book,'Jacob');
  act('query','graft');act('onlyHits',true);
  assert.equal(lab().current.score,14);
  assert.equal(lab().current.bars[1].sub,'Romans');
  act('query','faith');assert.equal(lab().total,0);assert.match(lab().notice,/books/);
  act('book','');act('query','Ammon');assert.equal(lab().total,0);assert.match(lab().notice,/name/);
  act('onlyHits',false);
  const rows=app.csv(true).slice(1);
  for(const name of ['camorah','paharon','sariah','coriantumr','re','ammon','jesus','jerusalem'])
    assert(!rows.some(r=>r[12]===name),name);
  act('query','queen');act('onlyHits',true);act('other','king');
  assert.equal(lab().current.score,22);
  act('other','');act('query','shipping');act('book','Alma');
  assert.equal(lab().total,0);assert.match(lab().notice,/Helaman/);
});

test('examples trace the exact verses, contrasting contexts, prayer, conditions and voice changes',()=>{
  act('edition','modern');
  const example=id=>{act('tool',id);act('voiceExample');return lab().current;};
  assert.equal(example('M33').passages[0].ref,'3 Nephi 12:44');
  const accounts=example('M34');assert.equal(accounts.legend.length,3);
  const paired=accounts.bars.find(r=>r.values.filter(Boolean).length===3);
  act('step',paired.at);assert.equal(lab().current.passages.length,3);
  const memory=example('M35');
  assert.deepEqual([...new Set(memory.timeline.map(t=>t[0]))],['Alma 36:13','Alma 36:17','Alma 36:19']);
  assert(memory.timeline.some(t=>t[2].includes('no”')));
  const frames=example('M36');assert.equal(frames.score,frames.bars.length);
  assert.equal(frames.bars.reduce((n,b)=>n+b.values[0],0),frames.steps);
  assert.equal(example('M37').passages[0].ref,'2 Nephi 1:20');
  assert.deepEqual(example('M38').timeline.map(t=>t[1]),['his','their','your']);
  const alignment=example('M39');
  assert.deepEqual(alignment.passages.map(p=>p.ref),['3 Nephi 12:48','Matthew 5:48']);
  const raw=alignment.passages.map(p=>tokens(p.body));
  assert.equal(alignment.score,+(200*alignment.bars[0].values[0]/(raw[0].length+raw[1].length)).toFixed(4));
  assert.equal(example('M40').passages[0].ref,'Alma 36:13');
  assert(example('M41').network);
  assert.deepEqual(alignWords(['a','a','b'],['a','b','c']),{shared:2,left:[1],right:[2]});
});

test('cross-work controls, no invented speaker or verse, and bookmarks preserve the KJV counterpart',()=>{
  for(const work of ['pearl','dc','kjv']){
    act('work',work);
    for(const {id} of voiceDefs){
      act('tool',id);
      const v=lab();assert.equal(v.key,work);
      if(!v.total){assert(v.notice);continue;}
      assert(v.shown.every(r=>Number.isFinite(r.score)));
      for(const p of v.current.passages)assert.equal(p.body,texts[p.k][p.ref]);
    }
  }
  act('tool','M39');
  const p=lab().current.passages[1];
  assert(p.mark.startsWith('modern|'));
  act('mark',p.mark);assert.equal(state().saved[0].body,p.body);
});

test('different negative words alone do not make a positive and negative contrast',()=>{
  const matches=words=>turns({mode:'verbs',fits:()=>true,span:()=>[0,2],
    rows:words.map((w,id)=>({id,index:id,chapter:'Test 1',ref:'Test 1:'+(id+1),x:[w,'fear']})),
    data:words.map(()=>[[],[[1,'fear']]])}).list;
  assert.equal(matches(['never','not']).length,0);
  assert.equal(matches(['never','did']).length,1);
});

test('Christ’s verbs compare real passages and distinguish a conditional action from its outcome',()=>{
  act('tool','M33');act('voiceExample');
  const c=lab().current;
  assert.match(lab().explanation.verseWhy,/“love your enemies”/i);
  assert.deepEqual(c.bars.map(b=>b.label),['Gospels','3 Nephi','D&C']);
  for(const [i,b] of c.bars.entries()){
    act('step',b.at);
    assert.equal(lab().current.passages[0].ref,['Matthew 5:44','3 Nephi 12:44','D&C 42:22'][i]);
  }
  act('work','dc');act('onlyHits',false);
  assert(!app.csv(true).find(r=>r[12]==='love').at(-1).includes('121:13'));
  act('book','D&C 14');act('mode','future');
  assert(!lab().shown.some(x=>x.label==='ask'));
  act('tool','M37');
  assert(lab().shown.some(x=>x.label==='if ask → receive'));
  assert(lab().shown.some(x=>x.label==='if knock → open'));
});

test('Home opens with four works and keeps all three study destinations available',()=>{
  const s=state(),html=homeView(s);
  assert.equal(s.home,'start');
  assert.deepEqual(s.homeData.workChoices.map(([key])=>key),['bom','kjv','pearl','dc']);
  assert.match(html,/Read a chapter/);
  assert.match(html,/type="button" data-act="startSearch"/);
  assert.doesNotMatch(html,/<form\b|type="submit"/);
  assert.match(html,/Start with a question/);
  assert.match(html,/Names and titles/);
  assert.doesNotMatch(html,/Continue studying/);
  for(const name of ['Word explorer','Text patterns','Historical comparisons'])assert(navigation(s).includes(name));
  assert.throws(()=>act('homeSearch',{term:'  ',work:'bom'}));
  assert.throws(()=>act('readingWork','missing'));
  assert.throws(()=>act('readingRef','Missing 1:1'));
  assert.throws(()=>act('home','missing'));
  assert.deepEqual(app.exportSave(),original);
});

test('Opening and saving a chapter from Home preserves the current search and page',()=>{
  act('homeSearch',{term:'  Jesus ',work:'kjv'});
  act('book','John');act('page',1);
  const before=state();
  assert.equal(before.query,'Jesus');
  assert.equal(before.home,'');
  assert.equal(before.expand,true);
  act('home','start');
  assert.match(state().homeData.resume,/John · Jesus/);
  act('home','read');
  assert.equal(state().homeData.read.work,'kjv');
  act('readingWork','dc');act('readingRef','D&C 14:1');
  const picker=state().homeData.read;
  assert.equal(picker.chapter,'D&C 14');
  assert.equal(picker.choices.length,1);
  act('chapter',picker.ref);
  assert.equal(state().reader.lines[0].ref,'D&C 14:1');
  act('mark',state().reader.lines[0].mark);
  act('chapter','');act('home','saved');
  assert.match(homeView(state()),/D&amp;C 14:1/);
  act('home','read');assert.equal(state().homeData.read.chapter,'D&C 14');
  act('home','start');act('resume');
  const after=state();
  assert.deepEqual(after.rows,before.rows);
  assert.equal(after.page,1);assert.equal(after.book,'John');
  assert.equal(after.work,'kjv');assert.equal(after.saved[0].ref,'D&C 14:1');
  act('home','start');act('homeTitles');
  assert.equal(state().work,'kjv');assert.equal(state().titleInfo.label,'Jesus Christ');
  act('home','questions');act('question',1);
  assert.equal(state().work,'bom');assert.equal(state().tool,'');assert.equal(state().total,5);
});

test('The three guided verses and result links agree with the reader in each edition',()=>{
  for(const edition of ['1830','modern']){
    act('edition',edition);act('home','guide');
    assert.throws(()=>act('guideStep',3));
    for(const [i,n] of [6,5,1].entries()){
      act('guideStep',i);
      const {guide}=state().homeData;
      assert.equal(guide.verses,n);
      assert.equal(guide.passage.ref,'Alma 5:'+[38,60,39][i]);
      assert.equal(guide.passage.body,texts[edition][guide.passage.ref]);
      const save=app.exportSave();
      act('guideResults');
      assert.equal(state().total,n);
      assert(state().rows.some(r=>r.ref===guide.passage.ref));
      app.restore(JSON.parse(JSON.stringify(save)));
      assert.equal(state().homeData.guide.number,i+1);
    }
    act('guideFinish');
    assert.equal(state().home,'start');assert.equal(state().guideStep,0);
  }
});

test('Home and its reader leave the selected pattern, history case or advanced tool intact',()=>{
  for(const [tab,id] of [['pattern','M13'],['history','H03'],['search','M29']]){
    act('tab',tab);act(tab==='search'?'tool':'study',id);
    if(tab==='pattern')act('focus',2);
    if(tab==='search')act('preset',2);
    const before=app.exportSave().notebook;
    act('home','start');
    assert(state().homeData.resume);
    act('home','read');act('readingWork','pearl');
    act('chapter',state().homeData.read.ref);
    assert.equal(state().reader.work,'Pearl of Great Price');
    act('chapter','');act('home','start');act('tab',tab);
    const after=app.exportSave().notebook;
    assert.deepEqual(after,{...before,readFrom:after.readFrom});
  }
});

test('Grace example keeps all five alternatives and the requested second word in every work',()=>{
  act('home','questions');act('question',0);
  const s=state();
  assert.equal(s.query,'Savior, Christ, Jesus, Lord, covenant');
  assert.equal(s.other,'grace');assert.equal(s.relation,'with');
  assert.deepEqual(s.searches.map(r=>r.verses),[13,13,75,4,9]);
  act('work','kjv');act('question',0);assert.equal(state().total,75);
  assert.match(search(state()),/Choose an Example Study/);
});

test('Every tool has a Home preview, three study steps and a working example in both editions',()=>{
  const tools=state().homeData.tools;
  assert.equal(tools.length,19);
  for(const {id} of tools){
    act('home','start');
    const before=app.exportSave().notebook;
    act('starter',id);
    assert.deepEqual(app.exportSave().notebook,{...before,starter:id});
    const p=state().homeData.preview;
    assert(p.intro&&p.example&&p.steps.length===3);
    assert(homeView(state()).includes(p.intro));
    for(const edition of ['1830','modern']){
      act('edition',edition);act('startTool',id);
      const s=state();
      assert.equal(s.tool,id);
      assert.equal(s.walkthrough,id);assert.deepEqual(s.lesson,p);
      assert(s.titleInfo?s.total>0:s.analysis.current?.passages.length>0,id);
      assert.match(search(s),/Hide walkthrough/);
      act('walkthrough','');assert.match(search(state()),/Show me how/);
    }
  }
  assert.throws(()=>act('starter','M24'));assert.throws(()=>act('startTool','bogus'));
});

test('Each history reading pairs a question with its own passage, source and chart',()=>{
  act('tab','history');
  const cases=state().list;
  assert.equal(cases.length,12);
  const prompts=new Set();
  for(const {id} of cases){
    act('study',id);
    for(const edition of ['1830','modern']){
      act('edition',edition);
      const {view:v}=state();
      assert(v.reading.how&&v.reading.why&&v.reading.connection&&v.reading.question.endsWith('?'));
      assert(v.url&&v.test&&v.limit&&v.context.length&&v.passage.length);
      assert.equal(v.context[0].body,texts[edition][v.context[0].ref]);
      prompts.add(v.reading.question);
    }
  }
  assert.equal(prompts.size,12);
});

test('Word menu plans are validated against the text and return to the earlier page and chapter',()=>{
  act('homeSearch',{term:'heed',work:'dc'});act('chapter','D&C 14:2');
  const before=app.exportSave();
  const selection={ref:'D&C 14:2',word:'word'};
  const menu=app.wordOptions(selection);
  assert.equal(menu.base,'heed');
  assert.deepEqual(menu.actions.map(a=>a.id),['explore','with','or','without','phrase']);
  for(const action of menu.actions){
    act('wordStudy',{...selection,choice:action.id});
    const s=state();assert(s.canReturn);
    assert.equal(s.chapter,'');assert.equal(s.query,action.query);assert.equal(s.relation,action.relation);
    assert.equal(s.other,action.other);assert.equal(s.work,'dc');
    if(action.id==='with')assert.equal(s.total,11);
    act('returnReading');assert.deepEqual(app.exportSave(),before);
  }
  for(const invalid of [{word:'absent'},{source:'kjv'},{choice:'missing'},{word:'<b>'}]){
    assert.throws(()=>act('wordStudy',{...selection,choice:'explore',...invalid}));
    assert.deepEqual(app.exportSave(),before);
  }
  act('wordStudy',{word:'shepherd',ref:'Alma 5:38',source:'modern',choice:'explore'});
  assert.equal(state().edition,'modern');assert.equal(state().work,'bom');
  act('mark','Alma 5:38');act('returnReading');
  assert.equal(state().reader.ref,'D&C 14:2');assert(state().marked.includes('Alma 5:38'));
});

test('Rock of Israel connects exact title and word matches across works without double counting editions',()=>{
  for(const edition of ['1830','modern']){
    act('edition',edition);act('home','questions');
    act('question',state().questions.indexOf('Why the Rock of Israel?'));
    const s=state(),v=s.israel;
    assert.equal(s.tool,'titles');assert.equal(s.work,'kjv');
    assert.deepEqual(s.searches.map(t=>t.verses),[0,0,2,0,1]);
    assert.deepEqual(v.linked.map(r=>r.ref),['Genesis 49:24','D&C 50:44','2 Samuel 23:3']);
    assert.deepEqual(v.paired,['Genesis 49:24','D&C 50:44']);
    assert.equal(v.psalm.ref,'Psalms 80:1');assert.equal(v.david.ref,'2 Samuel 23:1');
    const scan=(a,b)=>[edition,'kjv','pearl','dc'].flatMap(k=>Object.entries(texts[k]).filter(([,line])=>a.test(line)&&b.test(line)).map(([r])=>r));
    assert.deepEqual(v.paired,scan(/\bshepherd\b/i,/\bstone\b/i));
    assert.deepEqual(v.fall.map(r=>r.ref),scan(/\brock\b/i,/\bfall\b/i));
    assert.equal(v.fall.length,6);
    assert.deepEqual(v.fall.filter(r=>r.phrase==='never fall').map(r=>r.ref),['Moses 7:53','D&C 50:44']);
    assert.equal(v.fall.find(r=>r.phrase==='cannot fall').ref,'Helaman 5:12');
    assert.equal(v.related.length,9);
    assert.match(search(s),/Rock and fall/);
    for(const [i,item] of v.related.entries()){
      for(const {key,verses} of item.counts){
        act('israelPhrase',key+'|'+i);
        const results=state();assert.equal(results.query,item.phrase);assert.equal(results.total,verses);
        assert.equal(results.expand,false);act('returnReading');
      }
    }
  }
});

test('Scripture lookup resolves every book, chapter and verse and offers corrections for missing verses',()=>{
  for(const [key,text] of Object.entries(texts)){
    if(key==='1830'||key==='modern')act('edition',key);
    for(const ref of Object.keys(text)){
      const hit=app.reference(ref);
      assert.equal(hit?.ref,ref,ref);
      assert.equal(hit.key,key,ref);
    }
  }
  for(const [value,expected] of [
    ['1 Ne. 3:7','1 Nephi 3:7'],['2ne2:25','2 Nephi 2:25'],['DC 14','D&C 14:1'],
    ['D & C 14 : 2','D&C 14:2'],['First John 3:2','1 John 3:2'],['Ps. 23:1','Psalms 23:1'],
    ['JSH 1:17','Joseph Smith—History 1:17'],['JS–M 1:2','Joseph Smith—Matthew 1:2'],
    ['A of F 13','Articles of Faith 1:13'],['Song of Solomon 2:1',"Solomon's Song 2:1"],
    ['Moro. 10:4','Moroni 10:4'],['Matt 5','Matthew 5:1'],['3 Nephi 11','3 Nephi 11:1']]){
    assert.equal(app.reference(value)?.ref,expected,value);
  }
  const before=app.exportSave();
  for(const bad of ['John 3:99','D&C 139','Alma 5:42–38','Alma 5:3–2:2','No book 3:4','1 Ne 3:0','John 3:','Gen 1:1–2:999']){
    assert(app.reference(bad)?.error,bad);assert.throws(()=>act('reference',bad));
    assert.deepEqual(app.exportSave(),before);
  }
  for(const phrase of ['the good shepherd','Jacob','1 Nephi','hope, faith','God of Israel'])assert.equal(app.reference(phrase),null);
});

test('Reference ranges highlight each included verse and leave unrelated word filters out of the reader',()=>{
  act('homeSearch',{term:'Christ',work:'kjv'});act('book','John');act('page',1);
  const before=app.exportSave();
  act('reference','Alma 5:38 - 40');
  let v=state().reader;
  assert.deepEqual(v.lines.filter(r=>r.chosen).map(r=>r.ref),['Alma 5:38','Alma 5:39','Alma 5:40']);
  assert(v.lines.every(r=>!r.spots.length));
  assert.equal(reader(state()).match(/reading-now/g).length,3);
  act('chapter','');assert.deepEqual(app.exportSave(),before);
  act('reference','Alma 5:61–6:2');
  v=state().reader;assert(v.continues);
  act('chapter',v.next);
  assert.deepEqual(state().reader.lines.filter(r=>r.chosen).map(r=>r.ref),['Alma 6:1','Alma 6:2']);
  assert(!state().reader.continues);
  act('chapter',state().reader.next);assert.equal(state().reference,'');
});

test('Revisiting snapshots restores study choices and open passages while keeping bookmarks and Comfort settings',()=>{
  act('startTool','M28');
  const tool=app.checkpoint();
  act('reference','D&C 14:1–3');
  const inChapter=app.checkpoint();
  act('chapter','D&C 15:1');
  act('mark','D&C 15:1');
  const p=app.preferences({enabled:true,size:'largest',room:true,contrast:false});
  app.revisit(inChapter);assert.equal(state().chapter,'D&C 14:1');
  app.revisit(tool);assert.equal(state().analysis.current.label,'D&C 14');
  assert.deepEqual(state().marked,['D&C 15:1']);
  assert.deepEqual(app.preferences(),p);
  assert.throws(()=>app.preferences({size:'giant'}));
  assert.throws(()=>app.preferences({enabled:1}));
  assert.deepEqual(app.preferences(),p);
  app.preferences({enabled:false,size:'large',room:true,contrast:true});
});

test('Connection lesson matches real results for all three rules and both Book of Mormon editions',()=>{
  for(const edition of ['1830','modern']){
    act('edition',edition);
    for(const [rule,expected] of [['with',[true,false,false]],['or',[true,true,true]],['without',[false,true,false]]]){
      const demo=app.connections(rule);
      assert.deepEqual(demo.examples.map(e=>e.kept),expected);
      assert(demo.examples.every(e=>e.why&&e.row.body===texts[edition][e.row.ref]));
      act('tryConnection',rule);
      const s=state();
      assert.equal(demo.total,s.total);
      assert.deepEqual([s.query,s.relation,s.other,s.work,s.expand],['faith',rule,'hope','bom',false]);
    }
  }
  assert.throws(()=>app.connections('unknown'));
});

test('Back, Forward and Close preserve the right passage and filters with or without browser history',()=>{
  for(const native of [true,false]){
    app.restore(original);
    let listener,position=0,cursor=0;
    const pages=[];
    const browser={
      document:{querySelectorAll:()=>[]},
      addEventListener(name,fn){assert.equal(name,'popstate');listener=fn;},
      history:{
        replaceState(id){if(!native)throw Error('Unavailable');pages[0]=id;},
        pushState(id){pages.splice(++cursor,Infinity,id);},
        go(delta){cursor+=delta;listener({state:pages[cursor]});}
      }
    };
    const trail=new ReadingTrail(app,()=>position,y=>{position=y;},()=>{},browser);
    assert(!trail.canGoBack);
    trail.run('homeSearch',{term:'heed',work:'dc'});
    trail.run('book','D&C 14');
    position=301;
    trail.run('reference','D&C 14:1–2');
    position=62;
    trail.run('chapter','D&C 15:1');
    trail.run('mark','D&C 15:1');
    trail.back();
    assert.equal(position,62);assert.equal(state().reader.target,'D&C 14:1–2');
    if(native){
      browser.history.go(1);assert.equal(state().chapter,'D&C 15:1');
      browser.history.go(-1);assert.equal(state().reader.target,'D&C 14:1–2');
      assert(pages.every(p=>Object.keys(p).sort().join(',')==='page,readingTrail'));
    }
    trail.run('wordStudy',{ref:'D&C 14:2',word:'word',choice:'with'});
    assert.equal(state().other,'word');
    trail.back('returnReading');
    assert.equal(state().chapter,'D&C 14:1');
    trail.run('chapter','D&C 15:1');
    trail.run('chapter','');
    assert.equal(position,301);
    assert.equal(state().book,'D&C 14');
    assert.equal(state().query,'heed');
    assert.deepEqual(state().marked,['D&C 15:1']);
    trail.run('tryConnection','without');
    trail.back();
    assert.equal(state().book,'D&C 14');
  }
});

test('Reading controls give repeated actions a verse name and reserve pressed state for switches',()=>{
  act('reference','1 Nephi 3:7');
  const html=reader(state());
  assert.match(html,/aria-label="Save 1 Nephi 3:7"/);
  assert.match(html,/aria-label="Next 1 Nephi 4:1"/);
  assert.doesNotMatch(html,/data-act="chapter"[^>]*aria-pressed/);
  act('mark','1 Nephi 3:7');
  assert.match(reader(state()),/aria-pressed="true" aria-label="Saved, remove 1 Nephi 3:7"/);
});

test('All 40 guided studies use real verses, words and reflections in both edition settings',()=>{
  const indexes={};
  const index=k=>indexes[k]??=new TextIndex(texts[k]);
  assert.equal(guides.length,40);
  assert.equal(new Set(guides.map(g=>g.id)).size,40);
  const sources=new Set();
  for(const edition of ['1830','modern'])for(const guide of guides){
    assert.equal(guide.steps.length,3);
    assert.equal(new Set(guide.steps.map(step=>step.ref)).size,3);
    for(let i=0;i<3;i++){
      const g=guidedReading(index,(ref,ed)=>locate(texts,ref,ed),edition,guide.id,i);
      const {key}=locate(texts,g.passage.ref,edition);
      sources.add(key);
      assert(g.question.includes('?'));
      assert.equal(g.passage.body,texts[key][guide.steps[i].ref]);
      assert(g.passage.spots.length,g.passage.ref);
      const results=index(key).search(g.query,g.other,g.relation,false);
      assert.equal(results.verses,g.verses);
      assert(results.books.some(b=>b.matches.some(m=>m.row.ref===g.passage.ref)),g.passage.ref);
    }
  }
  assert.equal(sources.size,5);
});

test('Guides follow works correctly, print in reading order and remember completion through Back',()=>{
  act('home','guides');
  const g=state().homeData.library.find(g=>g.title.includes('wisdom'));
  act('chooseGuide',g.id);
  const page=app.checkpoint();
  assert.deepEqual(app.printStudy().rows.map(r=>r.ref),['James 1:5','Joseph Smith—History 1:12','Joseph Smith—History 1:14']);
  act('guideResults');assert.equal(state().work,'kjv');
  app.revisit(page);act('guideStep',1);act('guideResults');assert.equal(state().work,'pearl');
  app.revisit(page);act('guideFinish');app.revisit(page);
  assert.deepEqual(state().personal.finished,[g.id]);
  assert.throws(()=>act('chooseGuide','invalid'));
});

const note={mark:'D&C 14:2',note:'Listen <carefully> & "remember".',color:'sky',collections:['Family study','Prayer']};
test('Notes survive bookmark removal and history navigation, with safe print and notebook output',()=>{
  act('homeSearch',{term:'heed',work:'dc'});
  const before=app.checkpoint();
  act('readPage',note.mark);act('annotate',note);
  act('mark',note.mark);act('mark',note.mark);
  assert.deepEqual(state().marked,[]);
  const printed=printable(app.printStudy(),state().personal);
  assert.match(printed,/&lt;carefully&gt;/);assert(!printed.includes('<carefully>'));
  app.revisit(before);
  assert.equal(state().personal.entries[note.mark].note,note.note);
  act('home','saved');assert.equal(state().saved.length,1);
  assert.match(homeView(state()),/Family study/);
  for(const filter of ['all','group:Prayer','notes','highlights'])assert(fitsCollection(filter,note.mark,state().personal,[]));
  assert(!fitsCollection('bookmarks',note.mark,state().personal,[]));
  const data=state().personal;data.entries[note.mark].collections.push('Unwanted');
  assert.deepEqual(state().personal.collections,note.collections);
  act('annotate',{...note,note:'',color:'',collections:[]});
  assert.equal(state().saved.length,0);
});

test('Full reader remembers a verse and the previous filtered search across a simulated reload',()=>{
  const storage={getItem(){return this.value??null;},setItem(key,text){this.value=text;}};
  const file=new StudyArchive(app,()=>storage);
  act('homeSearch',{term:'Jesus',work:'kjv'});act('book','John');act('page',1);
  act('readPage','D&C 14:1');assert.equal(state().homeData.page.next,'D&C 15:1');
  assert(app.keepPlace(note.mark));assert.throws(()=>app.keepPlace('D&C 15:2'));
  act('annotate',note);act('mark',note.mark);
  file.save();
  app.restore(original);
  const second=new StudyArchive(app,()=>storage);
  assert.equal(second.warning,'');
  assert.equal(state().home,'start');
  assert.equal(state().personal.place,note.mark);
  assert.deepEqual(state().personal.entries[note.mark],note);
  assert.deepEqual(state().marked,[note.mark]);
  act('resume');assert.equal(state().book,'John');assert.equal(state().page,1);
  act('readPage',state().personal.place);assert.equal(state().homeData.page.ref,note.mark);
});

test('A bad file cannot partially replace the notebook. Blocked storage still permits file transfers',()=>{
  const file=new StudyArchive(app,()=>{throw Error('Unavailable');});
  assert(file.warning);act('annotate',note);act('mark','Alma 5:38');
  const text=file.text();app.restore(original);file.restore(text);
  const before=app.exportSave();
  assert.equal(before.journal.entries[0].note,note.note);
  for(const change of [{mark:'Fake 1:1'},{collections:[4]},{note:7},{color:'unknown'},{collections:['A','A']}]){
    const parsed=JSON.parse(text);parsed.study.notebook.query='overwritten';
    Object.assign(parsed.study.journal.entries[0],change);
    assert.throws(()=>file.restore(JSON.stringify(parsed)));
    assert.deepEqual(app.exportSave(),before);
  }
  for(const bad of ['{','{}','null','[]'])assert.throws(()=>file.restore(bad));
  assert.deepEqual(app.exportSave(),before);
  const storage={value:text,getItem(){return this.value;},setItem(key,text){this.value=text;}};
  const tab=new StudyArchive(app,()=>storage);
  storage.value='another version';tab.save();
  assert(tab.warning);assert.equal(storage.value,'another version');
  const corrupt=new StudyArchive(app,()=>storage);corrupt.save();
  assert(corrupt.warning);assert.equal(storage.value,'another version');
});

test('Switching reader editions leaves the underlying study intact, including chapter and note links',()=>{
  for(const ed of ['1830','modern']){
    act('edition',ed);act('homeSearch',{term:'savior',work:'bom'});act('book','Alma');
    const before=state(),other=ed==='modern'?'1830':'modern';
    act('readPage','Alma 7:12');
    const mark=state().homeData.page.alternate.mark;
    assert.equal(mark,other+'|Alma 7:12');
    act('readPage',mark);act('annotate',{...note,mark});
    const page=state().homeData.page;
    assert.equal(page.key,other);assert.equal(page.lines[11].body,texts[other]['Alma 7:12']);
    assert.equal(page.next,other+'|Alma 8:1');
    act('home','saved');assert(state().saved.some(r=>r.mark===mark&&r.body===page.lines[11].body));
    act('home','read');assert.equal(state().homeData.read.work,'bom');
    act('resume');assert.equal(state().edition,ed);assert.deepEqual(state().rows,before.rows);
  }
});
