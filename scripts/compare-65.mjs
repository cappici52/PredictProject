import {readFile} from 'node:fs/promises';
import {loadTrees} from './load-trees.mjs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {validDraw} from '../src/engine.mjs';
import {createGrid,contenders} from '../src/recency65.mjs';
import {rankOf} from '../src/rank64.mjs';

const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
if(!draws.every((d,i)=>validDraw(d)&&(!i||d.date>draws[i-1].date))) throw Error('Invalid archive');
const trees=await loadTrees(draws,true);
const r=analyzeFirst(draws,draws.at(-1),trees,true);
const split=Math.floor(r.total/2);
const mean=a=>+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(1);
const metrics=a=>({avg:mean(a),early:mean(a.slice(0,split)),late:mean(a.slice(split))});
console.log(r.from,r.to,r.total,r.recency);
console.table(r.tracker.map(({id,counts,total})=>{
  const {loss,ten,exact}=r.results.find(t=>t.id===id);
  const ranks=h=>h.flatMap(x=>x.ranks[id]?.mid??[]);
  return {id,total,avg:mean(ranks(r.history)),early:mean(ranks(r.history.slice(0,split))),late:mean(ranks(r.history.slice(split))),loss:loss.toFixed(6),exact,ten,hundred:counts[0],
    chosen:contenders.includes(id)?r.history.filter(h=>h.recency.chosen===id).length:undefined};
}));
const grid=createGrid();
const series=grid.grid.map(()=>[]);
for(const [i,d] of draws.entries()){
  if(i>=60) grid.grid.forEach((c,k)=>{
    const groups=c.counts.map((_,p)=>grid.weights(c,p));
    series[k].push(rankOf(groups,d.first).mid);
  });
  grid.observe(d.first);
}
const sweep=series.map((a,i)=>({half:i+3,...metrics(a)}));
const winner=key=>sweep.reduce((a,b)=>a[key]<b[key]?a:b);
console.log('Fixed half-life sweep (retrospective only)',winner('avg'),winner('early'),winner('late'));
console.table(sweep.filter(x=>Math.abs(x.half-winner('avg').half)<=2||x.half===24));
