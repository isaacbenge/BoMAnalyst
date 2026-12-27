// Each result is decided by the same whole-word search as Word Explorer.
const rules={
  with:['With','Keep a verse only when it has both words.'],
  or:['Or','Keep a verse if it has either word or both.'],
  without:['Without','Keep a verse with the first word only if the second word is missing.']
};
export function wordConnections(index,relation){
  if(!Object.hasOwn(rules,relation))throw Error('Unknown verse rule');
  const first='faith',second='hope';
  const result=index.search(first,second,relation,false);
  const matches=new Set(result.books.flatMap(b=>b.matches.map(hit=>hit.row.ref)));
  const examples=['Ether 12:9','Ether 12:10','Moroni 10:22'].map(ref=>{
    const {x}=index.line(ref);
    const both=x.includes(first)&&x.includes(second);
    const words=both?'Both words':x.includes(first)?'Faith only':'Hope only';
    const kept=matches.has(ref);
    return {row:index.verse(ref,first,second),kept,words,
      why:kept?(both?'Both words are here.':x.includes(first)?(relation==='or'?'Faith is enough.':'Faith is here and hope is missing.'):'Hope is enough.'):
        (relation==='without'&&both?'Hope is here, so this verse stays out.':x.includes(first)?'Hope is missing.':'Faith is missing.')};
  });
  const [label,rule]=rules[relation];
  return {first,second,relation,options:Object.entries(rules).map(([value,[name]])=>[value,name]),label,rule,examples,
    kept:examples.filter(r=>r.kept).length,total:result.verses};
}
