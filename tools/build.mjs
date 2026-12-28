import {createHash} from 'node:crypto';
import {buildLab} from './lab.mjs';
import {corpora} from '#app/core/Library.js';
import {makeStudies,publishStudies} from './devotional.mjs';
import {readFileSync,writeFileSync,readdirSync,mkdirSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
const read=p=>readFileSync(p,'utf8');
const imports={};
function include(dir){
  for(const file of readdirSync(dir,{withFileTypes:true})){
    const p=join(dir,file.name).replaceAll('\\','/');
    if(file.isDirectory()) include(p);
    else if(p.endsWith('.js')) imports['#'+p]='data:text/javascript;charset=utf-8;base64,'+Buffer.from(read(p)).toString('base64');
  }
}
include('app');
const data=key=>read('data/'+key+'.json').replaceAll('<','\\u003c');
const aids=data('aids');
if(JSON.parse(aids).sha!==createHash('sha256').update(read('data/kjv.json')).digest('hex'))
  throw Error('Rebuild the Bible word and map indexes for this KJV edition with tools/build-aids.py');
const atlas=JSON.parse(data('atlas'));
const voices=JSON.parse(data('voices'));
for(const k of Object.keys(corpora)){
  if(createHash('sha256').update(read('data/'+k+'.json')).digest('hex')!==voices.sha[k])throw Error('Refresh voice annotations for '+k);
}
const studies=makeStudies({'1830':JSON.parse(data('1830')),modern:JSON.parse(data('modern')),kjv:JSON.parse(data('kjv'))},atlas.lex.common);
publishStudies(studies);
writeFileSync('data/christ.json',JSON.stringify(studies));
buildLab(atlas.lex.common);
const texts=Object.keys(corpora).map(k=>'"'+k+'":'+data(k)).join(',');
const page=read('app/shell.html').replace('/*STYLES*/',()=>read('app/style.css')+'\n'+read('app/reading.css')+'\n'+read('app/lab.css')+'\n'+read('app/home.css')+'\n'+read('app/study.css')+'\n'+read('app/access.css')+'\n'+read('app/personal.css')+'\n'+read('app/phase3.css')+'\n'+read('app/research.css'))
  .replace('/*AIDS*/',()=>aids)
  .replace('COVER_ART',()=> 'data:image/png;base64,'+readFileSync('bom-analyst-cover.png').toString('base64'))
  .replace('/*MODULES*/',()=>JSON.stringify({imports}))
  .replace('/*DATA*/',()=>'{"atlas":'+data('atlas')+',"studies":'+data('christ')+',"lab":'+data('lab')+',"voices":'+data('voices')+',"scores":'+data('semantic')+',"texts":{'+texts+'}}');
writeFileSync('index.html',page);
console.log('Built self-contained index.html',Buffer.byteLength(page),'bytes');
mkdirSync('dist/itch/licenses',{recursive:true});
writeFileSync('dist/itch/index.html',page);
copyFileSync('raw/byu/LICENSE.md','dist/itch/licenses/OpenScripture.txt');
copyFileSync('app/credits.txt','dist/itch/licenses/credits.txt');
for(const file of ['corpus-CREDITS.md','corpus-LICENSE-DATA.txt'])copyFileSync('data/'+file,'dist/itch/licenses/'+file);
