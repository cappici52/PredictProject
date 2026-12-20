import {readFile} from 'node:fs/promises';
import {snapshot76} from '../src/research76.mjs';
import {load76} from './load76.mjs';
const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
const r=snapshot76(draws,await load76(draws));
console.log(r.audit.n,r.audit.from,r.after,r.audit.simulations,r.audit.sizes);
console.table(r.audit.results.map(t=>({...t,blocks:t.blocks.map(x=>x.toFixed(6)).join('/')})));
