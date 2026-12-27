import {prompts} from '#app/core/Research.js';

// Use the same query and verse boundaries as the reader. No counts are hard coded.
const [,phrase,word]=prompts[1];
const steps=[
  ['Alma 5:38','Who is calling?', 'What name does Alma say the shepherd uses when he calls you?'],
  ['Alma 5:60','Listen for His voice', 'What does the shepherd promise to do if you listen?'],
  ['Alma 5:39','Who is the other shepherd?', 'How does this change the way you read verse 38?']
];
export const guideLength=steps.length;
export function guideQuery(i){
  return {query:phrase,other:i?word:'',relation:i===2?'without':'with'};
}
export function guidedReading(index,i){
  const [ref,heading,question]=steps[i];
  const {query,other,relation}=guideQuery(i);
  const {verses}=index.search(query,other,relation,false);
  const explanation=[
    'First, look for “'+phrase+'”. Read one of the verses where Alma uses this image.',
    'Now look for “'+phrase+'” and “'+word+'” in the same verse. In Word explorer, choose With to find both.',
    'What happens if we leave out “'+word+'”? Choose Without to find verses that still say “'+phrase+'”.'
  ][i];
  return {heading,question,explanation,verses,passage:index.verse(ref,query,other),number:i+1,total:guideLength};
}
