import {readFile} from 'node:fs/promises';
import {loadTrees} from './load-trees.mjs';
import {audit74} from '../src/audit74.mjs';
import {validDraw} from '../src/engine.mjs';

const {draws}=JSON.parse(await readFile(new URL('../data/cache.json',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../data/history.json',import.meta.url),'utf8')));
if(!draws.every(d=>validDraw(d)))throw Error('Invalid draw');
const r=audit74(draws,await loadTrees(draws,true));
console.log(r.n,r.from,r.to,'uniform',Math.log(10));
console.table(r.results.map(x=>({id:x.id,loss:x.loss.toFixed(6),early:x.earlyLoss.toFixed(6),late:x.lateLoss.toFixed(6),
  last100:x.lastLoss.toFixed(6),rank:Math.round(x.rank),hits:x.counts.join('/'),digits:x.digits.join('/'),
  minP:Math.min(...x.adjusted).toFixed(4),spread:x.spreadHits})));
console.log(r.results.find(x=>x.id==='v73'),r.next73,r.next74);
