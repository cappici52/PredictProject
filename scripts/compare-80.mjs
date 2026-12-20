import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {loadTrees} from './load-trees.mjs';
const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
const worker=new Worker(new URL('./backtest66.worker.mjs',import.meta.url),
  {workerData:{draws,trees:await loadTrees(draws,true),needs80:true,onlyRecent:true}});
const [{first80,first67}]=await once(worker,'message');
console.log(first80.audit.n,first80.choices,first67.models.v67.top);
console.table(first80.audit.results.map(s=>({...s,blocks:s.blocks.map(x=>x.toFixed(6)).join('/')})));
