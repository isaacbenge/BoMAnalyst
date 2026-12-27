import {corpora} from '#app/core/Library.js';
import {titleById} from '#app/core/DivineTitles.js';

// Exact words, one count per verse. Never sum the two editions of the same book.
export const israelPhrases=['Shepherd','Light','Mighty One','Redeemer','Holy One','Hope','Strength','God','King'].map(t=>t+' of Israel');
export function israelStudy(index,keys,edition){
  const linked=[],paired=[],fall=[],related=israelPhrases.map(phrase=>({phrase,counts:[]}));
  const title=titleById.get('israelRock');
  const order=['Genesis 49:24','D&C 50:44','2 Samuel 23:3'];
  let psalm,david;
  for(const k of [edition,'kjv','pearl','dc'].filter(k=>keys.includes(k))){
    const corpus=index(k);
    for(const ref of corpus.titleCounts(title.id,'',true).refs){
      linked.push({...corpus.verse(ref,'','shepherd, rock',false,title.id),k});
    }
    for(const {ref,x} of corpus.lines){
      if(x.includes('shepherd')&&x.includes('stone'))paired.push(ref);
      if(x.includes('rock')&&x.includes('fall')){
        const phrase=['never fall','cannot fall','shall fall','fall away'].find(p=>(' '+x.join(' ')+' ').includes(' '+p+' '))||'fall';
        fall.push({...corpus.verse(ref,'rock',phrase),phrase,k});
      }
    }
    for(const item of related){
      // Use the explorer’s whole-word search, including its verse boundaries.
      const {verses}=corpus.search(item.phrase,'','with',false);
      if(verses)item.counts.push({key:k,work:corpora[k],verses});
    }
    if(k==='kjv'&&corpus.lines.some(r=>r.ref==='Psalms 80:1'))
      psalm={...corpus.verse('Psalms 80:1','shepherd of Israel','Joseph'),k};
    if(k==='kjv'&&corpus.lines.some(r=>r.ref==='2 Samuel 23:1'))
      david={...corpus.verse('2 Samuel 23:1','God of Jacob','Israel'),k};
  }
  linked.sort((a,b)=>order.indexOf(a.ref)-order.indexOf(b.ref));
  return {linked,paired,related,psalm,david,fall};
}
