export const works={bom:'Book of Mormon',kjv:'KJV Bible',pearl:'Pearl of Great Price',dc:'Doctrine and Covenants'};
export const corpora={'1830':'Book of Mormon · 1830',modern:'Book of Mormon · Modern',kjv:works.kjv,pearl:works.pearl,dc:works.dc};
export const corpusKey=s=>s.work==='bom'?s.edition:s.work;
export const counterpart=k=>k==='kjv'?'modern':'kjv';
export const sectionName=ref=>{
  const chapter=ref.split(':')[0];
  return chapter.startsWith('D&C ')?chapter:chapter.slice(0,chapter.lastIndexOf(' '));
};
export const corpusForRef=(texts,ref,edition)=>Object.hasOwn(texts[edition],ref)?edition:['kjv','pearl','dc'].find(k=>texts[k]&&Object.hasOwn(texts[k],ref));
export function locate(texts,value,edition){
  const pinned=value.startsWith('modern|'),ref=pinned?value.slice(7):value;
  const key=corpusForRef(texts,ref,pinned?'modern':edition);
  if(!key||pinned&&key!=='modern')throw Error('Unknown reference');
  return {ref,key,prefix:pinned?'modern|':''};
}
