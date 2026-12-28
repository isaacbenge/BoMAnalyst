import {prompts} from '#app/core/Research.js';
import {guides,guideById} from '#app/core/GuideLibrary.js';
import {corpora} from '#app/core/Library.js';

const [,phrase,word]=prompts[1];
export const guideLength=guides[0].steps.length;
export const library=guides.map(({id,group,title,name})=>({id,group,title,name}));
const shepherd=[
  ['Who is calling?', 'First, look for “'+phrase+'”. Read one of the verses where Alma uses this image.'],
  ['Listen for His voice', 'Now look for “'+phrase+'” and “'+word+'” in the same verse. In Word Explorer, choose With to find both.'],
  ['Who is the other shepherd?', 'What happens if we leave out “'+word+'”? Choose Without to find verses that still say “'+phrase+'”.']
];

export function guidedReading(indexFor,resolve,edition,id,i){
  const guide=guideById.get(id),first=guide===guides[0];
  const {ref,word:term,question}=guide.steps[i];
  const {key}=resolve(ref,edition);
  const index=indexFor(key);
  const query=first?phrase:term,other=first&&i?word:'',relation=first&&i===2?'without':'with';
  const {verses}=index.search(query,other,relation,false);
  const [heading,explanation]=first?shepherd[i]:[guide.title,'Read '+ref+'. Look for “'+term+'”.'];
  return {heading,question,explanation,verses,passage:index.verse(ref,query,other),number:i+1,total:guide.steps.length,
    query,other,relation,work:key===edition?'bom':key,source:corpora[key],name:guide.name,title:guide.title};
}
