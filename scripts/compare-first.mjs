import {readFile} from 'node:fs/promises';
import {loadTrees} from './load-trees.mjs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {validDraw} from '../src/engine.mjs';

const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
if(!draws.every((d,i)=>validDraw(d)&&(!i||d.date>draws[i-1].date))) throw Error('Invalid archive');
const trees=await loadTrees(draws,true);
const report=analyzeFirst(draws,draws.at(-1),trees,true);
console.table(report.tracker.map(({id,average,counts,bound})=>({id,average,bound,counts:counts.join('/')})));
console.log(report.from,report.to,report.total);
console.table(Object.entries(report.summaries).map(([id,r])=>({id,n:r.issued,
  top3:r.byDigit.reduce((a,b)=>a+b,0),positions:r.byDigit.join('/'),
  blocks:r.blocks.map(b=>b.correct).join('/'),...r.coverage})));
console.log('Diverse exact Top 10',report.spreadHits);
console.table(report.ablation);
for(const r of report.history) for(const [id,predicted] of Object.entries(r.primary)) {
  if([...predicted].filter((d,p)=>r.actual[p]===d).length===5) console.log(r.date,id,predicted,r.actual);
}
console.table(report.results.map(({id,loss,issued,correct,exact,ten,hits,matched})=>({
  id,loss:loss.toFixed(6),issued,correct,exact,ten,positions:hits.join('/'),matched:matched.join('/')
})));
