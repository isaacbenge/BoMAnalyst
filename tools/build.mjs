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
const atlas=JSON.parse(data('atlas'));
const studies=makeStudies({'1830':JSON.parse(data('1830')),modern:JSON.parse(data('modern'))},atlas.lex.common);
publishStudies(studies);
writeFileSync('data/christ.json',JSON.stringify(studies));
buildLab(atlas.lex.common);
const texts=Object.keys(corpora).map(k=>'"'+k+'":'+data(k)).join(',');
const page=read('app/shell.html').replace('/*STYLES*/',()=>read('app/style.css')+'\n'+read('app/reading.css')+'\n'+read('app/lab.css'))
  .replace('COVER_ART',()=> 'data:image/png;base64,'+readFileSync('bom-analyst-cover.png').toString('base64'))
  .replace('/*MODULES*/',()=>JSON.stringify({imports}))
  .replace('/*DATA*/',()=>'{"atlas":'+data('atlas')+',"studies":'+data('christ')+',"lab":'+data('lab')+',"scores":'+data('semantic')+',"texts":{'+texts+'}}');
writeFileSync('index.html',page);
console.log('Built self-contained index.html',Buffer.byteLength(page),'bytes');
mkdirSync('dist/itch/licenses',{recursive:true});
writeFileSync('dist/itch/index.html',page);
copyFileSync('raw/byu/LICENSE.md','dist/itch/licenses/OpenScripture.txt');
copyFileSync('app/credits.txt','dist/itch/licenses/credits.txt');
