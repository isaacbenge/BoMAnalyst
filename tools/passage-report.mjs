import {readFileSync,writeFileSync} from 'node:fs';
import AnalystInterface from '#app/core/AnalystInterface.js';
import {comparisonExamples,passageDefs} from '#app/core/PassageStudy.js';

// Use the interactive code path, including the current edition, sampling
// options and feature extraction. Every line corresponds to a reproducible UI state.
const read=k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'));
const voices=read('voices'),texts=Object.fromEntries(Object.keys(voices.sha).map(k=>[k,read(k)]));
const app=new AnalystInterface({atlas:read('atlas'),texts,lab:read('lab'),scores:read('semantic'),studies:read('christ'),voices});
const rows=[['Example','Study','Pattern','A work','A request','B work','B request','Position','Words per sample',
  'Phrase size','A range','A first word','A last word','B range','B first word','B last word','A items','B items',
  'Overlap %','Control median %','Controls at least as high','Control count','Different shared items','First shared item','A count','B count']];
for(const [example,[name]] of comparisonExamples.entries()){
  for(const {id} of passageDefs){
    app.command('comparePassages',{pattern:id,example});
    for(const {part} of app.getSnapshot().view.checks){
      app.command('comparePassages',{inputs:{part}});
      const {view:v,compare:c}=app.getSnapshot(),{a,b}=v;
      rows.push([name,id,v.title,a.work,a.request,b.work,b.request,part,v.n,id==='M43'?c.width:'',
        a.label,a.first,a.last,b.label,b.first,b.last,a.total,b.total,v.score??'',v.median??'',
        v.control.length?v.atLeast:'',v.control.length,v.shared,
        v.shared?v.chosen.label:'',v.shared?v.chosen.left:'',v.shared?v.chosen.right:'']);
    }
  }
}
writeFileSync('research/passage-comparisons.csv','\ufeff'+rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
console.log('Wrote',rows.length-1,'passage comparisons.');
