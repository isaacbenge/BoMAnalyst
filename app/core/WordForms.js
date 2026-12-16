/* Conservative English noun inflections. Keep actual spellings in the concordance.
   Return alternative tokens at each position rather than a Cartesian product of phrases. */
const groups=[
  'dissension dissensions dissention dissentions','savior saviour saviors saviours',
  'redeemer redeemers redemer','labor labors labour labours','honor honors honour honours',
  'favor favors favour favours','neighbor neighbors neighbour neighbours',
  'behavior behaviors behaviour behaviours','color colors colour colours','judgment judgments judgement judgements',
  'center centers centre centres','counselor counselors counsellor counsellors',
  'man men','woman women','child children','person persons','people peoples',
  'brother brothers brethren','ox oxen','foot feet','tooth teeth','mouse mice','goose geese',
  'life lives','loaf loaves','wife wives','knife knives','thief thieves','wolf wolves',
  'calf calves','leaf leaves','staff staffs staves','sheaf sheaves',
  'self selves','half halves','die dies','lie lies','tie ties','day days','city cities citties'
].map(s=>s.split(' '));
const variants=new Map(groups.flatMap(g=>g.map(t=>[t,g])));
const fixed=new Set(('a an i he her she us its you our it we is was yes his this thus as has does their theirs ours yours themselves ourselves yourselves thou thee thy unto they be have had these those of to for from in so are were my by and or when who how now not all every even let with if that can must upon into no ye also but yet then shall did do them him out more therefore there may at on me thy should would most such up lest always after never before what whose where why some again less which know among jesus moses enos amos james zacharias jacobus righteousness good news tidings means alms riches darkness sheep fish deer').split(' '));

export function forms(t){
  if(variants.has(t))return variants.get(t);
  if(fixed.has(t)||t.length<3)return [t];
  const options=new Set([t]);
  if(/[^aeiou]ies$/.test(t))options.add(t.slice(0,-3)+'y');
  else if(/(ch|sh|ss|x|z|us)es$/.test(t))options.add(t.slice(0,-2));
  else if(/s$/.test(t)&&!/(ss|us|is|ous|ness)$/.test(t))options.add(t.slice(0,-1));
  else if(/[^aeiou]y$/.test(t))options.add(t.slice(0,-1)+'ies');
  else if(/(ch|sh|ss|x|z)$/.test(t))options.add(t+'es');
  else if(!t.endsWith('s'))options.add(t+'s');
  return [...options].filter(t=>!fixed.has(t));
}
