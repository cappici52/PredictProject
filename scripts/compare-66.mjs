import {readFile} from 'node:fs/promises';
import {validDraw} from '../src/engine.mjs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {loadTrees} from './load-trees.mjs';

const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
if(!draws.every((d,i)=>validDraw(d)&&(!i||d.date>draws[i-1].date))) throw Error('Invalid archive');
const report=analyzeFirst(draws,draws.at(-1),await loadTrees(draws,true),true);
const {table,hits,simulation,earlyLeader}=report.audit;
console.log(report.from,report.to,report.total);
console.table(table.map(t=>({id:t.id,n:t.n,average:t.average.toFixed(1),
  early:t.early?.toFixed(1),late:t.late?.toFixed(1),loss:t.loss.toFixed(6),
  top:t.counts.join('/'),digits:t.hits.join('/')})));
console.dir({earlyLeader,hits,simulation},{depth:6});
const {choices,standings,transitions,variedHits}=report.digits67;
console.log('V6.7',choices,transitions.repeats,transitions.distribution,variedHits);
console.log('tests',standings.flat().length,'adjusted < .05',standings.flat().filter(t=>t.adjusted!=null&&t.adjusted<.05).length);
console.table(standings.map(rows=>rows.find(t=>t.id==='v67')));
const {blocks,ablations,strategies,confidence}=report.lab68;
console.table(blocks.map(b=>({from:b.from,to:b.to,...Object.fromEntries(Object.entries(b.models).map(([id,t])=>[id,t.rank.toFixed(1)]))})));
console.table(ablations.map(t=>({omit:t.id,n:t.full?.n,full:t.full?.rank,without:t.without?.rank,loss:t.without?.loss,ten:t.without?.ten})));
console.table(strategies);
console.table(confidence);
console.table(report.lab69.results.map(({id,average,loss,stability,recent,hits})=>({
  id,average,loss,stability,recent:recent.map(t=>t?.average.toFixed(1)).join('/'),hits:hits.join('/')
})));
console.log(report.lab69.picks,report.lab69.stable);
console.dir(report.lab70,{depth:4});
const {base,newModel,spread,paired,actual,latest70,latest71}=report.lab71;
console.log('Actual repeats',actual,'V7.0',latest70,'V7.1',latest71);
console.table([...base,...newModel,spread].filter(Boolean).map(t=>({n:t.n,rank:t.rank,loss:t.loss,ten:t.ten,
  histogram:t.hist.join('/'),fixed:t.fixed})));
console.log('Lag 1 paired baseline',paired[1]);
if(report.lab72){
  const {from,to,n,actual,picks,results}=report.lab72;
  console.log('V7.2 common dates',from,to,n,actual,picks);
  console.table(results.map(({digits,...row})=>({...row,hits:digits.map(d=>d.hits).join('/'),
    passed:digits.filter(d=>d.adjusted<.05).length})));
}
