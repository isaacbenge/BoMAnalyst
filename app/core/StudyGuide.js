import {tokens,wordLabel} from '#app/core/TextIndex.js';
import {wordClasses} from '#app/core/Signals.js';
import {edgeMode} from '#app/core/ChapterStudy.js';

const count=(n,unit)=>n.toLocaleString('en-US')+' '+unit+(n===1?'':'s');
const verses=n=>count(n,'verse');
const words=n=>count(n,'word');
const quoted=s=>'“'+s+'”';
const decimal=n=>n.toLocaleString('en-US',{maximumFractionDigits:4});
const times=n=>n===1?'once':n===2?'twice':n+' times';
const forms=items=>items.map(w=>quoted(wordLabel(w))).join(', ');
const info=(label,value,meaning)=>({label,value,meaning});

// Find a matching stretch to highlight in the two verses.
export function sharedRun(a,b){
  // Show one real example to read. DEFLATE also reuses pieces of words.
  let startA=0,startB=0,length=0;
  for(let i=0;i+length<a.length;i++)for(let j=0;j+length<b.length;j++){
    if(a[i]!==b[j]||i&&j&&a[i-1]===b[j-1])continue;
    let n=1;
    while(i+n<a.length&&a[i+n]===b[j+n])n++;
    if(n>length){startA=i;startB=j;length=n;}
  }
  return {startA,startB,length,identical:a.length===length&&b.length===length};
}

export function signalEvidence(index,r,query,other,expand){
  const [a,b]=r.series;
  const ids=a.map((_,j)=>r.i+j);
  const first=index.matchedForms(ids,query,expand);
  const second=b?index.matchedForms(ids,other,expand):null;
  const matches=[],cells=[];
  let both=0;
  ids.forEach((i,j)=>{
    const ref=index.lines[i].ref,terms=[first[j],second?.[j]||[]];
    const step=(a[j]||b?.[j])?matches.length:null;
    cells.push({ref,step});
    if(step===null)return;
    if(a[j]&&b?.[j])both++;
    const caption=b?(a[j]&&b[j]?'Both groups':a[j]?'Group A':'Group B'):(j<a.length/2?'First half':'Second half');
    const found=terms.map((list,k)=>list.length?forms(list)+(b?' in group '+(k?'B':'A'):''):'').filter(Boolean).join(' and ');
    matches.push({i,ref,caption,terms,found});
  });
  return {matches,cells,both};
}

export function explainStudy(v,s){
  const live=s.tab==='search',m=v.mode;
  const scope=!live?'':s.onlyHits?'Each result includes a verse that matches your search. Nearby verses can use other words.':'Choose “Search results” to use the words you typed.';
  switch(v.id){
    case 'M25':return {metric:'Phrase rarity',how:'Look for two groups of three words. '+(m==='any'?'“Any length” also lets you see long passages that match word for word.':'We skip pairs that share more than '+(m==='short'?5:6)+' words in a row. This helps you find echoes inside different sentences.'),scope};
    case 'M26':return {metric:'Matching verses',how:'Pick a person and an action. Each arrow joins a person, an action and the words that tell us who or what came next.',scope};
    case 'M27':return {metric:'Size of change',how:'We split '+verses(+m)+' in half. We count verses with your word on each side and show the biggest changes first.',scope:live?'Only the first box is used. Commas let you count several words together.':'Choose a word below or use Word explorer to try your own.'};
    case 'M28':
      if(m==='near')return {metric:'Similarity',how:'For each verse, a language model picks the verse in the '+v.comparison+' that sounds most like it. Read both to see if they teach the same idea.',scope};
      if(m==='turn')return {metric:'Size of change',how:'We read two verses side by side. The first pair is verse 1 and verse 2. A bigger number means they sound less alike to the computer.',scope:live&&s.onlyHits?'The second verse in each pair matches your search.':scope};
      if(m==='whole')return {metric:'Biggest change',how:'Start with verses 1 and 2. Next, compare 2 and 3. Keep going to the end. Pick a bar to read that pair.'+(v.total>1?' The list ranks each chapter by its biggest change.':''),scope:live&&s.onlyHits?'Your search picks the chapters. You can still read every pair in each one.':scope};
      if(edgeMode(m)){
        const end=m==='opening'?'first':'last';
        return {metric:'Matching words',how:'Compare the '+end+' '+(s.depth===1?'verse':verses(s.depth))+' of two chapters. We start with the '+end+' verse of each.'+(s.depth===1?'':' Then we move one verse at a time toward the other end.')+' Look for five or more words in a row that match.',
          scope:live&&s.onlyHits?'One of the verse pairs must include a search result. We also show the other matching pairs in those chapters.':live&&s.book?'We compare your selection with other chapters in this work. '+scope:scope};
      }
      return {metric:'Mirror score',how:'Start in the middle of '+verses(+m)+'. Pair the verse just before it with the one just after it. Keep stepping out one verse on each side. Do the same ideas come back?',scope};
    case 'M29':return {metric:'Steadiness',how:'We look for a beat that repeats about every '+verses(+m)+'. Each result shows two beats, or '+verses(2*m)+'. The score tells you how steadily the two groups keep time.',scope:live?'Each box is a group. Commas mean any word in that group. “With”, “Or” and “Without” only change the verse list below.':'Choose two groups below or use Word explorer to try your own.'};
    case 'M30':{
      const pair=m==='mi'||m==='halves';
      const rule=m==='mi'?'We pair each word with its next-door neighbor.':m==='halves'?'We cut the passage in half and pair words in the same spot on each side.':'';
      return {metric:pair?'Pair score':'Variety',how:pair?rule+' Does the kind of word on one side give a clue about the kind on the other?':'We count each spelling in '+words(s.span)+'. If the same few words keep coming back, the passage gets a lower variety score.',scope};
    }
    case 'M31':return {metric:'Space saved',how:m==='shuffle'?'The computer can save space by pointing to words in another verse. What happens if we mix up the words in that other verse? Does the real order save more space?':'Imagine writing a verse. The computer can point to parts it has seen in '+(m==='prior'?'the previous verse':'a similar verse in the '+v.comparison)+' instead of writing them again.',scope};
  }
}

function steadyReading(score,degrees){
  // Descriptive guideposts only. Report the measured values alongside the words.
  const angle=Math.abs(degrees);
  const steady=score>=.8?'The gap between the two beats stays fairly steady.':score>=.5?'The gap stays similar in some places and shifts in others.':'The gap changes a lot. One average can hide those changes.';
  let timing;
  if(score<.5)timing='The timing moves around too much to give this angle much weight.';
  else if(angle<=30)timing='Close to 0° means the groups get busy at about the same time.';
  else if(angle>=150)timing='One tends to get busy while the other gets quiet. That is half a beat apart.';
  else timing='Group '+(degrees<0?'A':'B')+' tends to get busy first. The gap is about '+Math.round(angle/360*100)+'% of a beat.';
  const heading=score<.5?'The timing keeps changing':angle<=30?'The busy spots tend to line up':angle>=150?'The groups tend to take turns':'One group tends to follow the other';
  return {heading,steady,timing};
}

function explainRhythm(v,s){
  const c=v.current,{both,matches}=c.signal,active=matches[s.step];
  const {heading,steady,timing}=steadyReading(c.score,c.degrees);
  const together=both===0?'No verse contains both groups.':both===1?'One verse contains both groups.':verses(both)+' contain both groups.';
  const overlap=matches.find(x=>x.terms.every(a=>a.length));
  let pair;
  for(let i=1;i<matches.length;i++){
    const a=matches[i-1],b=matches[i];
    if(a.caption!==b.caption&&(!pair||b.i-a.i<pair[1].i-pair[0].i))pair=[a,b];
  }
  const question=overlap?'Read '+overlap.ref+'. How does the writer connect the two groups here?':
    pair?'Read '+pair[0].ref+' and '+pair[1].ref+'. Is the writer showing a contrast or moving to a new thought?':'Read the marked verses. What changes from one to the next?';
  return {heading,why:verses(matches.length)+' match at least one group. '+together+' A verse counts once per group, even if a word repeats.',
    facts:[
      info('Steadiness',c.score.toFixed(4)+' / 1',steady+' Closer to 1 means steadier.'),
      info('Timing',(c.degrees<0?'−':'')+Math.abs(c.degrees)+'°',timing)
    ],question,verseWhy:active.ref+' matched '+active.found+'.',
    caution:'Think of two people clapping. At 0° they clap together. At 180° they take turns. A minus sign means A tends to clap first. A positive number means B tends to clap first. The tool also checks '+verses(+v.mode)+' on each side for clues. A few words can make a steady beat by chance.'};
}

function explainVariety(v,s,lex){
  const c=v.current,m=v.mode,seq=c.passages.flatMap(r=>tokens(r.body));
  const counts=new Map();
  for(const w of seq)counts.set(w,(counts.get(w)||0)+1);
  const [word,n]=[...counts].sort((a,b)=>b[1]-a[1])[0];
  if(m==='mi'||m==='halves'){
    const gap=m==='mi'?1:s.span/2;
    const groups=['I or we words','you words','words like he or they','linking words','negative words','helper verbs','other common words','other words'];
    const classes=wordClasses(lex),group=w=>classes.get(w)??7;
    const at=seq.findIndex((w,i)=>i+gap<seq.length&&group(w)<6&&group(seq[i+gap])<6);
    const i=Math.max(0,at),a=seq[i],b=seq[i+gap];
    const example='For example, '+quoted(a)+' ('+groups[group(a)]+') pairs with '+quoted(b)+' ('+groups[group(b)]+').';
    return {heading:m==='mi'?'Which words come next?':'Do the two halves fit together?',
      why:'We checked '+count(seq.length-gap,'pair')+' of words. '+example,
      facts:[info('Pair score',decimal(c.score)+' bits','You get more points, called bits, when one kind of word gives a better clue about its partner. Zero means it gives no clue.')],
      question:'Try a longer passage. Do you still see the same kinds of words paired up?',caution:'The groups are based on word lists. Short passages can make a weak pattern look strong.'};
  }
  return {heading:count(c.unique,'spelling')+' in '+words(s.span),
    why:quoted(wordLabel(word))+' appears '+times(n)+'. '+(n>1?'It is one of the most repeated words here.':'Every word appears once.'),
    facts:[info('Variety',decimal(c.score)+' bits','A bit is a point for a hard guess. Fewer bits mean words are easier to guess. A higher score means more variety.')],
    question:'What keeps coming back here? Look for a list of names, a prayer, or a phrase the writer wants you to remember.',
    caution:'Common words like “and” count too. Compare passages of the same length.'};
}

export function explainResult(v,s,lex){
  const c=v.current,first=c.passages[0],second=c.passages[1],score=decimal(c.score);
  switch(v.id){
    case 'M25':return {heading:'Two phrases appear in the same order',
      why:first.ref+' and '+second.ref+' both say '+quoted(c.phrases[0])+' before '+quoted(c.phrases[1])+'. Each phrase appears just once in the '+v.comparison+'.',
      facts:[info('Rarity',score+' bits','Bits are points for hard guesses. The rarer the word combinations, the more points they get. The longest shared stretch is '+words(c.n)+'.')],
      question:'Read the words between the highlights. Are both writers using these phrases to make the same point?',
      caution:'A shared phrase can be a clue. It does not prove that one writer copied the other.'};
    case 'M26':{
      const [who,,target]=c.parts;
      const found=first.spots.map(([a,b])=>first.body.slice(a,b));
      return {heading:verses(c.score)+' with this link',
        why:'In '+first.ref+', the tool found '+quoted(found[0])+', then '+quoted(found[1])+', then '+quoted(found.slice(2).join(' '))+'. It counts this verse once.',
        facts:[],question:'Who or what does '+quoted(target)+' mean here? Read the nearby verses to check the link with '+quoted(who)+'.',
        caution:'We group forms of a verb under one name, like “said” under “say”. The tool can miss words or link the wrong people. It does not guess who a pronoun means.'};
    }
    case 'M27':{
      const [a,b]=c.counts,h=+v.mode/2,active=c.signal.matches[s.step];
      return {heading:b>a?'The words show up more often':'The words show up less often',
        why:'Your search matched '+a+' of the first '+verses(h)+' and '+b+' of the next '+h+'. A verse counts once even if a word repeats.',
        facts:[info('Change score',score,'A bigger score means a bigger jump or drop. The arrow shows which way it went.')],
        question:'Read across the break between '+c.signal.cells[h-1].ref+' and '+c.signal.cells[h].ref+'. Does the speaker or subject change?',
        verseWhy:active.ref+' matched '+active.found+' in the '+active.caption.toLowerCase()+'.',
        caution:'A word can disappear while the idea continues. Look for another way of saying it.'};
    }
    case 'M28':{
      const caution='The computer looks for similar wording and ideas. Read the lines to decide whether the connection makes sense.';
      if(c.chapter){
        const {active,pairs,larger,equal}=c.chapter;
        const place=pairs.length===1?'This is the only pair':equal===pairs.length-1?'Every pair has the same score':
          larger===0?(equal?'Tied for the biggest change':'The biggest change here'):
          larger===1?'One pair has a bigger change':count(larger,'pair')+' have a bigger change';
        const difference=pairs.length===1?'There are no other pairs here to compare it with.':
          count(pairs.length-1-larger-equal,'pair')+' with a smaller change. '+(equal?count(equal,'other pair')+' with the same score.':'');
        return {heading:place,why:'Read '+active.from+' and '+active.to+'. '+(s.step===0?'This is the first pair. Verse 1 has no verse before it, so it has no score of its own.':'What changes from one verse to the next?'),
          facts:[info('This pair',decimal(active.score),difference),info('Biggest change',score,c.note+(pairs.length===1?'':'. We checked '+count(pairs.length,'pair')+'.'))],
          question:'Look at the words before and after this change. Does the writer start a new thought or give an example of the same idea?',
          caution:'A taller bar means the two verses sound less alike to the computer. We stop at the end of the chapter. The last verse never loops back to the first.'};
      }
      if(c.ends){
        const opening=v.mode==='opening',item=c.ends[s.step];
        const place=item.position===1?(opening?'first':'last'):'verse '+item.position+' from the '+(opening?'start':'end');
        return {heading:opening?'These chapters open with shared words':'These chapters close with shared words',
          why:'We found '+words(c.score)+' across '+count(c.ends.length,'verse pair')+'. For each pair, we count only the longest stretch of matching words.',
          facts:[info('This pair',words(item.words),'Look for the highlighted words in '+(item.position===1?'the '+place+' verse':place)+' of each chapter.')],
          question:opening?'What does each writer ask you to notice first? Read on to see where the messages go different ways.':'Does each writer leave you with a promise, a warning, or a prayer? What changes in the last few words?',
          caution:'We ignore capitals and punctuation. A familiar saying can appear in many places. Short chapters can have the same verses in both lists.'};
      }
      if(v.mode==='turn')return {heading:'A change between two verses',why:'We compared '+first.ref+' with the next verse, '+second.ref+'.',facts:[info('Change score',score,'A larger number means the verses sound less alike to the computer.')],question:'Did someone new start speaking? What changed in the story?',caution};
      if(v.mode==='near')return {heading:'A verse with a similar idea',why:'Of all the verses in the '+v.comparison+', the computer picked '+second.ref+' as the closest match for '+first.ref+'.',facts:[info('Similarity',score,'Closer to 1 means the two verses sound more alike to the computer.')],question:'What does one verse add that the other leaves out?',caution};
      return {heading:'Read from the middle out',
        why:'Start at '+first.ref+'. Compare '+second.ref+' with '+c.passages[2].ref+', then move out another step. The middle verse is the starting point. Only the pairs count.',
        facts:[info('Mirror score',score,'Pairs across the middle scored '+decimal(c.paired)+'. Mixing up the pairs gives '+decimal(c.baseline)+' on average. '+(c.score>0?'The pairs in order were more alike.':c.score<0?'The mixed pairs were more alike.':'Both arrangements tied at this precision.'))],
        question:'Which idea comes back on the other side? What does the middle verse add?',caution:caution+' The score cannot show whether the writer planned a mirror.'};
    }
    case 'M29':return explainRhythm(v,s);
    case 'M30':return explainVariety(v,s,lex);
    case 'M31':{
      const shuffled=v.mode==='shuffle',source=c.prior?first:second,target=c.prior?second:first;
      const change=c.before-c.after;
      const example=c.reuse.identical?'Both verses use the same '+words(c.reuse.length)+' in the same order.':
        c.reuse.length>=2?'The longest matching stretch has '+words(c.reuse.length)+'. Look for the highlights below.':
        'There is no shared phrase of two or more words in a row. Even parts of words can save space.';
      const method=shuffled?'We saved '+target.ref+' with help from '+source.ref+'. We tried five ways of mixing up the words in '+source.ref+', then tried the real order.':
        'We tried saving '+target.ref+' alone, then with help from '+source.ref+'.';
      return {heading:change===0?'Both ways used the same space':count(Math.abs(change),'byte')+(change>0?' saved':' extra'),
        why:method+' '+example,
        facts:[info(change<0?'Extra space':'Space saved',decimal(Math.abs(c.score))+'%',change<0?'This time, reusing words took more space.':change===0?'There was no change in size.':'This tells you how much less space the computer needed. Saving a lot can be a clue that phrases repeat.')],
        question:c.reuse.identical?'The words match. Does the line mean the same thing in each chapter?':'Read both verses aloud. Which parts sound alike? Which parts tell a different story?',
        caution:'A byte is a small unit of space. Saving half the space does not mean half the words match. The computer also reuses letters and parts of words.'};
    }
  }
}
