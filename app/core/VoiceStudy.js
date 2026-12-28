import {LabStudy} from '#app/core/Lab.js';
import {corpusKey,corpora,counterpart} from '#app/core/Library.js';
import {voicesFor,supportsVoice,features,renderEvidence,nameOf} from '#app/core/VoiceData.js';
import {wordprints} from '#app/core/Wordprints.js';
import {christ,covenants,variants} from '#app/core/VerbPatterns.js';
import {turns,frames,address} from '#app/core/LanguagePatterns.js';
import {storiesCompared,wording} from '#app/core/ParallelReading.js';
import {oneBook} from '#app/core/OneBook.js';

const sizes=[['1500','1,500 words'],['1000','1,000 words'],['500','500 words']];
const rows=[
  [wordprints,'The hidden wordprint','Style gap',sizes,
    'Do two voices use little words in much the same way?',
    'Choose two voices from the list. We take the same number of words from each. A smaller score means their little words sound more alike.',
    'We take the first full sample for each voice. We count words like “and”, “but” and “the”. We compare how far apart the counts are, allowing for how much each word varies among all voices. We average those gaps. We need at least three voices with enough words.',
    'Read a pair of examples. Are both speakers telling a story, teaching, or doing different things?',
    'A topic, quotation or translator can affect the score. It cannot tell us who wrote a passage.'],
  [christ,'The verbs of Christ','Matching verses',[['asks','Invitations'],['acts','Actions'],['future','Promises & warnings']],
    'What does Jesus ask people to do? What does he do himself?',
    'Pick a verb to see it in a verse. Read the nearby words to see who acts and who receives the action.',
    'For invitations we look for commands like “come” at the start of a thought. For actions we look for “I” in speech tagged as Christ’s, or an explicit name like “Jesus” followed by a verb. For promises and warnings we look for “will” or “shall” and a verb. In the Bible we use the four Gospels.',
    'Who is speaking? Is this an invitation, a warning, or a description of something that happened?',
    'The computer can mistake a question for a command or a prediction for a promise. Read the verse before drawing a conclusion.'],
  [storiesCompared,'The same story told twice','Words that differ',[['verbs','Actions'],['feelings','Feelings'],['names','Sacred names'],['person','I and we']],
    'What changes when someone tells the story again?',
    'Choose an event. Compare the colored bars, then pick an account to read the words in context.',
    'These are handpicked readings about the same event or a related scene. The number counts different words in the chosen group that appear in some readings but not all. We group verb forms like “said” and “say”. For feelings, names and pronouns we use short lists of clues. Every bar counts uses.',
    'What does the storyteller want this listener to remember?',
    'A longer account has more room for details. Telling a story in different words does not mean the accounts disagree.'],
  [turns,'The turning word','Different verses',[['memory','Remember'],['verbs','Verb and negative'],['opposite','Contrasts']],
    'Can the same word carry a new idea a few verses later?',
    'Follow the words in order. Look at what someone remembers, what stops happening, or how two ideas fit together.',
    'We start a group at a match and look up to nine verses ahead in the same chapter. Remember includes “memory” and “remembrance”. Verb and negative looks for a verb with and without a negative word up to three words before or five after it. Contrasts checks pairs like pain and joy. We show at least two verses.',
    'What comes between the two uses? Does the writer change direction?',
    'A repeated word can keep the same meaning. The marks show where to look.'],
  [frames,'The grammar of individual voices','Ways to fill the blank',[['end','Last word'],['middle','Middle word']],
    'How do different speakers finish the same thought?',
    'Four words stay in place. One word changes. Pick a word to see how someone used it.',
    'We read five words, then move ahead one word and try again. We leave the last or middle word blank. We keep patterns with at least two different answers and at least one less common fixed word. Each example stays inside one verse and one voice label.',
    'Try saying the line with each answer. Does a new word change what the listener should do?',
    'An exact phrase can be a familiar expression. It may also appear inside a longer sentence.'],
  [covenants,'The language of covenants','Matching verses',[['all','All conditions'],['if','If'],['as','Inasmuch as'],['unless','Except'],['who','Whosoever']],
    'What does the verse ask of someone? What follows?',
    'Follow the arrow from a condition to a possible result. The colored words show how we made the link.',
    'We look for a starting word like “if” and a nearby action. Then we look for a clue like “shall”, “may” or “then” and another action in the same verse and voice. Short negative words can change the meaning.',
    'Who makes this promise or warning? Is anything else required?',
    'Some conditions are ordinary instructions. This tool can miss a result in a different verse or pick up the wrong verb.'],
  [address,'Who is being addressed?','Kinds of pronoun',[['2','Two shared words'],['3','Three shared words']],
    'Where does a story about someone else become a question for you?',
    'Follow a repeated phrase. Watch for nearby words like “his”, “their” and “your”.',
    'We look for the same two or three words within ten verses in a chapter. We check up to six words on each side for a pronoun. We prefer the closest one with no punctuation in between. We group forms of I, we, you, he or she, and they. At least two groups and two verses must appear.',
    'Is the writer speaking to a new listener or telling the same listener about someone else?',
    'Pronouns can point to several people. Check the neighboring verses.'],
  [wording,'Bible wording explorer','Words lined up',[['changed','Different wording'],['verbs','Changed verbs'],['same','Same wording']],
    'Where do the words in two scriptures part ways?',
    'Read the plain words together. The highlights show the words that did not line up in the same order.',
    'We try matching verse numbers in the Sermon on the Mount, 2 Nephi 12–24 and Mosiah 14 with their Bible parallels. Elsewhere we try the closest verse suggested by the language model. We line up the longest list of words that stay in order, allowing skips. At least four words and half the combined wording must line up. Changed verbs requires an unmatched word tagged as a verb.',
    'What does the extra wording help you notice about the teaching?',
    'We ignore punctuation and capital letters. A match cannot tell us why the wording differs or which text came first.'],
  [variants,'The translator’s habits','Uses',[['past','Did or simple past'],['have','Hath or has'],['unto','Unto or to'],['who','Which or who']],
    'Why does one line say “did remember” and another say “remembered”?',
    'Compare the two forms. Pick a verse and see how it sounds. Try the other edition too.',
    'We pair “did” followed by a plain verb with likely past forms of the same verb. We check common irregular forms and words ending in “ed”, skipping nearby helper verbs. The other choices count the two spellings wherever they appear.',
    'Would swapping the two forms change what the sentence says?',
    'Past forms can also be used as descriptions. English wording alone cannot identify the translator or the source language.'],
  [wordprints,'The invisible writing signature','Link overlap',sizes,
    'When someone says “and”, which little words often follow it?',
    'Each arrow points to a word that comes later. A higher percentage means the two voices use similar links.',
    'We take equally long samples and watch for little words that come within five words after another little word. We stay in the same verse and voice. For each link we compare its share of all links in each sample. We add the smaller shares to find how much overlaps. Pick a link to read examples.',
    'Do the same little words lead into different thoughts?',
    'The score compares word order habits. Repeated sayings and the type of writing can make two voices look alike.'],
  [oneBook,'Words found in just one book','Uses',[['all','All words'],['once','Used once'],['repeat','Used twice or more'],['shared','Like “shipping”']],
    'Which words belong to just one book, even if they appear many times?',
    'Pick a word to see its book and read every verse that uses it.',
    'We make a list of the books that use each spelling. Only words with one book on their list qualify. For D&C we count sections. We ignore capital letters when counting. We skip words marked as names, words always capitalized away from verse openings, single letters and pieces of hyphenated words. The two Book of Mormon editions are checked separately.',
    'What is different about this book that might explain the word?',
    'Names can slip through, and a capitalized word may be left out by mistake. A different spelling or plural can occur elsewhere.']
];

export const voiceDefs=rows.map(([,title,unit,modes,summary,how,method,question,caution],j)=>({
  id:'M'+(32+j),type:'voice',title,unit,ref:unit,modes,summary,how,method,question,caution
}));
export const voiceTools=voiceDefs.map(({id,title})=>({id,title}));
// The examples navigate the same results as the controls. No scores are saved here.
export const examples={
  M32:['Alma and Amulek','','',9104,'Amulek'],
  M33:['Love your enemies','3 Nephi','love your enemies',0,'love'],
  M34:['Alma’s conversion','Alma','',0,'Alma’s conversion'],
  M35:['What Alma remembered','Alma','remember, remembered, memory',0,'Alma 36 · remember'],
  M36:['Moroni’s invitations','Moroni','exhort',0,'i would exhort you ___'],
  M37:['Keeping commandments','2 Nephi','commandments',0,'inasmuch as keep → prosper'],
  M38:['A mighty change','Alma','mighty change',0,'Alma 5 · mighty change'],
  M39:['Be perfect','3 Nephi','perfect',0,'3 Nephi 12:48'],
  M40:['Did remember','Alma','remember, remembered',0,'did remember'],
  M41:['Nephi’s word order','','',8562,''],
  M42:['Shipping in Helaman and John','','shipping',0,'shipping']
};

export class VoiceStudy extends LabStudy {
  static modelType='voice';
  run(s,env,exporting=false){
    const def=this.json,{id,modes}=def,mode=s.mode||modes[0][0];
    if(!modes.some(m=>m[0]===mode))throw Error('Invalid voice study mode');
    const live=s.tab==='search',limit=live&&s.onlyHits,key=live?corpusKey(s):s.edition;
    const signature=JSON.stringify([id,key,mode,s.edition,live,live?s.book:s.patternBook,s.voice,s.voiceKind,s.cleanStyle,
      limit?[s.query,s.other,s.relation,s.expand,s.distance,s.speaker,s.audience]:null]);
    if(env.voiceCache?.signature!==signature){
      const ctx=voicesFor(s,env,id,mode);
      const build=rows[+id.slice(1)-32][0];
      const result=build(ctx);
      result.list.sort((a,b)=>result.ascending?a.score-b.score:b.score-a.score);
      env.voiceCache={signature,ctx,...result};
    }
    const {ctx,list,notice,ascending,picker,how,scope}=env.voiceCache;
    if(exporting)return [['study','work','edition','mode','book','voice','kind','clean sample','query','other','relation','word forms','result','unit','score','notes','evidence'],
      ...list.map(r=>[def.title,corpora[key],s.edition,mode,ctx.book,ctx.who?nameOf(ctx.db,ctx.who):'',s.voiceKind,features.has(id)?s.cleanStyle:'',
        limit?s.query:'',limit?s.other:'',limit?s.relation:'',limit?s.expand:'',r.label,def.unit,r.score,r.note,
        JSON.stringify(r.exported||r.steps.map(a=>a.label))])];
    const page=Math.floor(s.rank/8)*8;
    if(s.rank>=Math.max(1,list.length))throw Error('Invalid voice study result');
    const current=list[s.rank],style=features.has(id);
    const v={...this.getJson(),mode,key,total:list.length,ascending,page,people:ctx.people,style,allowsVoice:supportsVoice.has(id),example:examples[id][0],
      comparison:corpora[counterpart(key)],percent:id==='M39'||id==='M41',
      shown:list.slice(page,page+8).map(({label,score,note},i)=>({label,score,note,rank:page+i})),
      max:Math.max(1e-8,list[0]?.score||0,list.at(-1)?.score||0),
      picker,book:ctx.book,
      guide:{how:how||def.how,metric:def.unit,scope:scope??(live?(limit?(id==='M34'?'One reading includes your search. We show the other accounts alongside it.':'We start with the verses that match your search.'):'Choose “Search results” to use the words you typed.') : '')},
      notice:notice||'No examples fit these choices. Try another option, more books or all voices.'};
    if(!current){
      if(s.step)throw Error('Invalid evidence');
      return v;
    }
    const details=current.detail?.()||current;
    const selected=details.steps[s.step];
    if(!selected)throw Error('Invalid example');
    const bars=details.bars||[];
    const peak=bars.reduce((a,b)=>Math.max(a,...b.values),1);
    v.current={label:current.label,score:current.score,steps:details.steps.length,network:details.network,
      choices:details.steps.map((t,i)=>[i,t.label]),timeline:details.timeline,
      bars:bars.map(b=>({...b,widths:b.values.map(n=>100*n/peak)})),legend:details.legend,
      passages:selected.ev.map(e=>renderEvidence(ctx,e))};
    if(id==='M32'&&!ctx.who){
      const ids=new Set(current.voices);
      for(const row of list){
        if(ids.size>=6)break;
        if(row.voices.includes(current.voices[0]))row.voices.forEach(x=>ids.add(x));
      }
      const names=[...ids].map(x=>nameOf(ctx.db,x));
      const matrix=names.map(()=>names.map(()=>null));
      list.forEach((r,rank)=>{
        if(r.voices.every(p=>ids.has(p))){
          const [i,j]=r.voices.map(p=>[...ids].indexOf(p));
          matrix[i][j]=matrix[j][i]={rank,score:r.score,strength:1-r.score/v.max};
        }
      });
      v.current.map={names,matrix};
    }
    v.explanation={heading:current.label,why:details.why,question:details.question||def.question,
      fact:details.fact,verseWhy:selected.why,caution:def.caution,facts:[]};
    return v;
  }
}
