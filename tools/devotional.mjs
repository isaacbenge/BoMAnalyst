import {titleList,titleRule} from '#app/core/DivineTitles.js';
import TextIndex,{companions,wordLabel} from '#app/core/TextIndex.js';
import {writeFileSync} from 'node:fs';

const studies=[
  ['Words beside a name','Same-verse words','BoM · KJV',
    'Which words turn up beside a title? Choose a name, then switch between the Book of Mormon and the KJV. Pick a bar to read both words in a verse.',
    'Each bar counts verses once, even when a word repeats. We show up to twelve words, skipping common words and the words that make up the selected title. '+titleRule,
    'neighbors',titleList.map(t=>t.label)],
  ['Which names fill each book?','Names by book','All 15 books',
    'Enos has the highest share of verses with Christ, Lord or Savior, but only 27 verses. Compare Jacob with Alma, then read a few of the verses that include both groups.',
    'Each verse counts once per group. Both is the intersection. The percentage uses every verse of the book. Mention counts include repeated names. Lord, Father and God are literal words whose referents can vary.',
    'groups',['Christ, Lord, Savior, Saviour','God, Father']],
  ['Where does this title appear?','Titles by book','All 15 books',
    'Where do you read about the Lamb, the Savior or the Holy Ghost? Choose a title to see which books use it. Switch to Mentions to count every time it appears.',
    'Verses counts each verse once. Mentions counts every use. The percentage compares matching verses with all verses in that book. '+titleRule,
    'books',titleList.map(t=>t.label)],
  ['When He says “I am”','First-person declarations','3 Nephi 9 · Ether 3',
    'The exact introduction “I am Jesus Christ” occurs in four verses. Three are in 3 Nephi and one in Ether. Compare what each passage says immediately after the name.',
    'Count selected contiguous phrases, ignoring punctuation. Phrases can share a verse. The speaker and audience must be read in context.',
    'phrases',['I am Jesus Christ','I am the Lord','I am the light','I am the same','I am the Father','I am the God','I am Alpha and Omega']],
  ['What does light reveal?','Light and life','3 Nephi 18 · Ether 4',
    'Of five verses with “I am the light,” three also say “life.” The other two are both in 3 Nephi 18. Look for the example the listeners are asked to follow.',
    'Each bar counts verses containing the selected phrase and the labeled word. Compare words of action with descriptions of identity. Words may overlap across bars.',
    'pairs',['I am the light','light of Christ','light and the life'],['life','world','Father','example','pray','truth','good','shine','hold']],
  ['The voice of the Good Shepherd','Hearing and following','Alma 5 · Helaman 7',
    'Five of the six verses with “good shepherd” also mention a voice. Alma 5:39 is the exception. What does that verse ask about belonging?',
    'A verse must include the whole phrase and the chosen companion. The shorter alternatives include other uses of the shepherd and sheep imagery.',
    'pairs',['good shepherd','shepherd','sheep'],['voice','hearken','call','follow','sheep','fold','Christ','hear','know']],
  ['“Of Christ” and “in Christ”','Phrase structure','Name · coming · faith',
    '“Name of Christ” and “coming of Christ” each appear in 23 verses. A second tie occurs with “faith in Christ” and “believe in Christ,” each in 11. How do the nouns and verbs change what the phrases express?',
    'Rank the single word immediately before the selected two-word phrase. Count each resulting three-word sequence once per verse. The ten highest verse counts are shown.',
    'before',['of Christ','in Christ']],
  ['Knowing the Redeemer','Knowledge and redemption','1 Nephi 15:14',
    '“Knowledge” shares 11 verses with Redeemer, and “know” shares 10. In 1 Nephi 15:14 the two words meet. Read how the passage connects knowing the Redeemer to belonging.',
    'Each bar counts a single word or phrase with the selected title. Redeemer is exact here. The 1830 spelling Redemer in Helaman 5:11 is visible in the edition comparison.',
    'pairs',['Redeemer','Savior, Saviour','Messiah'],['knowledge','know','Israel','Holy One of Israel','deliver','might','power','salvation','repentance','sins']],
  ['The invitation to come','Invitations','3 Nephi 9 · Moroni 10',
    '“Repent” accompanies “come unto me” in ten verses. In the four verses with “come unto Christ,” look instead at the invitation to partake, receive a gift or be perfected.',
    'Compare the exact invitations with specific actions or promises. The pronoun me can refer to different speakers, including Lehi in 1 Nephi 8:15.',
    'pairs',['come unto me','come unto Christ'],['repent','baptized','partake','faith','gift','grace','perfected','broken heart','rest','salvation','deny']],
  ['Acting in His name','Prayer and baptism','3 Nephi 18:19–20',
    'Twenty verses place “in my name” beside Father, while six place it beside pray. Compare the direction of prayer in 3 Nephi 18 with the baptismal language of 3 Nephi 11.',
    'Count verses containing a name formula and one additional word. Ask and pray are counted separately, even when both occur in the same verse.',
    'pairs',['in my name','in the name of Christ','in the name of Jesus Christ'],['Father','pray','ask','baptized','believe','repent','church','gather','faith','receive']],
  ['Christ, grace and charity','Qualities and gifts','2 Nephi 25 · Moroni 7',
    'In the verses that name Christ, hope appears in 13, grace in seven and charity in four. Read Moroni 7:47 beside 2 Nephi 25:23. Which words describe His character and which describe a response to Him?',
    'These are selected words sharing a verse. Their presence alone cannot tell us who possesses a quality or whether the passage defines it.',
    'pairs',['Christ','Lord','Son of God','Jesus'],['love','charity','grace','mercy','hope','peace','power','faith','eternal life','justice','forgiveness','resurrection']],
  ['Names, light and life across editions','Edition comparison','Alma 19:6 · Ether 3:14',
    'Two verses gain “life” in the modern text, but only one loses “light.” Compare Ether 3:14 with Alma 19:6, where “light” occurs several times. How does the speaker describe the gift in each passage?',
    'Count verse references containing each exact term in only one edition. A change in how often the same term repeats inside one verse does not qualify. This comparison includes spelling changes.',
    'variants',['light','life','Jesus Christ','Messiah','Redeemer','Redemer','Son of God','mother of God','Son of the Eternal Father','Saviour','Savior','Lord']]
];
const titles=q=>q.replace(', Saviour','');

function record(label,query,other,book,matches,base){
  const refs=matches.map(m=>m.row.ref);
  return {label,query,other,book,refs,count:refs.length,base,mentions:other?null:matches.reduce((n,m)=>n+m.left.length,0)};
}
function analyze(def,corpus,otherEdition,common){
  const {metric,anchors,terms}=def;
  const all=result=>result.books.flatMap(b=>b.matches);
  const words=(name)=>all(corpus.search(name));
  if(metric==='neighbors'||metric==='books')return titleList.map(({id,label})=>{
    const found=corpus.search(label,'','with',false,id),matches=all(found);
    const rows=metric==='books'
      ?found.books.map(b=>record(b.name,label,'',b.name,b.matches,b.size))
      :companions(matches,found.exclude,common).slice(0,12).map(([term])=>
        record(wordLabel(term),label,wordLabel(term),'',matches.filter(m=>m.row.x.includes(term)),matches.length));
    return {label,titleId:id,rows,total:matches.length,mentions:found.count};
  });
  const group=metric==='groups';
  if(metric==='variants'){
    const rows=anchors.map(query=>{
      const there=new Set(all(otherEdition.search(query)).map(m=>m.row.ref));
      const here=words(query);
      return record(query,query,'','',here.filter(m=>!there.has(m.row.ref)),here.length);
    });
    return [{label:'Only in this edition',rows}];
  }
  if(metric==='phrases')return [{label:'Declarations',rows:anchors.map(q=>{
    const found=corpus.search(q);
    return record(q,q,'','',all(found),found.books.reduce((n,b)=>n+b.size,0));
  })}];
  return [...anchors,...(group?['Both']:[])].map(anchor=>{
    const query=anchor==='Both'?anchors[0]:anchor;
    const other=anchor==='Both'?anchors[1]:'';
    const result=corpus.search(query,other),matches=all(result);
    let rows;
    if(group){
      rows=result.books.map(b=>record(b.name,query,other,b.name,b.matches,b.size));
    }else if(metric==='before'){
      const dict=new Map();
      for(const m of matches){
        const seen=new Map();
        for(const [i,n] of m.left)if(i>0){
          const term=m.row.x[i-1];
          if(!seen.has(term))seen.set(term,[]);
          seen.get(term).push([i-1,n+1]);
        }
        for(const [term,left] of seen){
          if(!dict.has(term))dict.set(term,[]);
          dict.get(term).push({...m,left});
        }
      }
      rows=Array.from(dict,([term,list])=>record(term+' '+query,term+' '+query,'','',list,matches.length))
        .sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'en')).slice(0,10);
    }else{
      rows=terms.filter(t=>!query.toLowerCase().split(' ').includes(t.toLowerCase())).map(t=>
        record(wordLabel(t),query,wordLabel(t),'',all(corpus.search(query,t)),matches.length));
    }
    return {label:titles(anchor),rows,total:matches.length};
  });
}
export function makeStudies(texts,common){
  const old=new TextIndex(texts['1830']),modern=new TextIndex(texts.modern),bible=new TextIndex(texts.kjv);
  return studies.map(([title,unit,ref,summary,method,metric,anchors,terms],i)=>{
    const def={type:'christ',id:'M'+(13+i),title,unit,ref,summary,method,metric,anchors,terms};
    def.results={'1830':analyze(def,old,modern,common),modern:analyze(def,modern,old,common)};
    if(metric==='neighbors')def.results.kjv=analyze(def,bible,null,common);
    return def;
  });
}
export function publishStudies(studies){
  const doc=['# Names and teachings of Christ','','[Open BoM Analyst](../index.html) · [Earlier 24 studies](FINDINGS.md) · [All counts and verse references](christ-patterns.csv)','',
  'These twelve studies use whole words in one verse at a time. M13 includes the KJV. M13 and M15 share the Names and titles rules in Word explorer. A verse counts once in a row even if the term repeats. Columns and word groups can overlap. The analyses use exact forms and explicitly group Savior with Saviour except in the edition comparison. Explorer can expand word forms separately. Terms such as Lord, Father or shepherd can have different referents. Use context before interpreting the counts. These are descriptive study questions, with no claim of publication priority.','',
  'Earlier work includes [Names of Christ in the Book of Mormon](https://scripturecentral.org/archive/periodicals/magazine-article/names-christ-book-mormon), [Nephi’s Messiah](https://scholarsarchive.byu.edu/re/vol23/iss3/10/) and [What’s in a Name?](https://development.byustudies.byu.edu/article/whats-in-a-name).',
  '',
  '[BYU’s Religious Studies Center](https://rsc.byu.edu/vol-24-no-3-2023/names-titles-heavenly-father-jesus-christ-book-mormon) already reports name and title totals. M14 compares literal word groups. M13 and M15 use the title groups below. The edition differences in M24 include known examples discussed by Royal Skousen for [Ether 3:14](https://bookofmormon.online/commentary/1608916601) and [Alma 19:6](https://bookofmormon.online/commentary/1305816304). M24 compares which search results would change when the edition changes.'];
  doc.push('', '### Title groups in M13 and M15','',titleRule,'',...titleList.map(t=>'- **'+t.label+'** · '+t.forms.join(', ')+' '+t.note).map(line=>line.trim()));
  const csv=[['id','edition','focus','label','first term','second term','book','verse count','denominator','mentions','references']];
  for(const s of studies){
    doc.push('','## '+s.id+' · '+s.title,'',s.summary,'',s.method,'','| 1830 focus | Leading rows by verse count |','|---|---|');
    for(const f of s.results['1830']){
      doc.push('| '+f.label+' | '+[...f.rows].sort((a,b)=>b.count-a.count).slice(0,4).map(r=>r.label+' ('+r.count+')').join(' · ')+' |');
    }
    for(const [edition,series] of Object.entries(s.results))for(const f of series)for(const r of f.rows)
      csv.push([s.id,edition,f.label,r.label,r.query,r.other,r.book,r.count,r.base,r.mentions??'',r.refs.join(' / ')]);
  }
  writeFileSync('research/CHRIST.md',doc.join('\n')+'\n');
  writeFileSync('research/christ-patterns.csv','\ufeff'+csv.map(r=>r.map(c=>'"'+String(c).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
}
