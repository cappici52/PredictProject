import {readFile} from 'node:fs/promises';
import {snapshot75} from '../src/joint75.mjs';
const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
const forecast=snapshot75(draws);
console.log(forecast.audit.n,forecast.audit.from,forecast.after,'uniform',Math.log(10));
console.table(forecast.audit.results);
for(const [method,m] of Object.entries(forecast.models))console.log(method,m.top,m.spread);
