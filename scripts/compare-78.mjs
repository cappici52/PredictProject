import {readFile} from 'node:fs/promises';
import {snapshot78} from './model78.mjs';
const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
const f=await snapshot78(draws);
console.log(f.choice,f.audit.n,f.audit.extra,f.weights);
console.table(f.audit.results.map(r=>({...r,blocks:r.blocks.map(x=>x.toFixed(6)).join('/')})));
console.log(f.models.auto78.top);
