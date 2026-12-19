import {readFile} from 'node:fs/promises';
import {loadTrees} from './load-trees.mjs';
import {analyzeV4} from '../src/v4.mjs';
import {analyzeV5} from '../src/v5.mjs';
import {validDraw} from '../src/engine.mjs';
const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
if(!draws.every((d,i)=>validDraw(d)&&(!i||d.date>draws[i-1].date))) throw Error('Invalid archive');
const context=draws.at(-1);
const trees=await loadTrees(draws);
const replay=analyzeV4(draws,context,draws.length-60);
const report=analyzeV5(draws,context,trees,replay);
console.log(report.from, report.to, report.total);
console.table(Object.entries(report.stats).map(([id,r])=>({id,issued:r.issued,top2:r.hits,top10:r.ten,
  longest:r.longest,blocks:r.blocks.join('/'),blocks10:r.blocks10.join('/')})));
