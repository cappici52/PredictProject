import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {createGrid,createV65,frozenForecast,scoreFrozen} from '../src/recency65.mjs';
import {fullRanking} from '../src/rank64.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,72);
const r=analyzeFirst(draws,draws.at(-1),{},true);
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-12);

test('118 half-lives include the existing 24-draw distribution and minimize past loss',()=>{
  const g=createGrid();
  draws.forEach(d=>g.observe(d.first));
  assert.deepEqual(r.sensitivity.map(x=>x.half),Array.from({length:118},(_,i)=>i+3));
  assert.equal(r.sensitivity[r.recency.half-3].loss,Math.min(...r.sensitivity.map(x=>x.loss)));
  r.recency.halves.forEach((h,p)=>{
    assert.equal(g.grid[h-3].loss[p],Math.min(...g.grid.map(c=>c.loss[p])));
    g.weights(g.grid[21],p).forEach((v,d)=>close(v,r.variants.recent24.positions[p][d]));
  });
});

test('hybrid preserves fixed weights, all new distributions sum to one',()=>{
  const v=r.variants;
  v.hybrid.groups.forEach((row,p)=>row.forEach((x,d)=>close(x,
    .4*v.recent24.groups[p][d]+.35*v.noCross.groups[p][d]+.25*v.auto.groups[p][d])));
  for(const id of ['dynamic','byDigit','hybrid','v65'])
    for(const row of v[id].groups) close(row.reduce((a,b)=>a+b),1);
});

test('rank and loss both influence selection before the following draw',()=>{
  const s=createV65(draws.slice(0,60));
  const tables=Object.fromEntries(Object.entries(r.variants).map(([id,v])=>[id,v.groups]));
  assert.equal(s.predict(tables).chosen,'recent24');
  const ranks=Object.fromEntries(Object.keys(tables).map(id=>[id,{mid:id==='hybrid'?1:999999}]));
  s.observe(tables,'000000',ranks);
  assert.equal(s.predict(tables).chosen,'hybrid');
  const lossOnly=createV65(draws.slice(0,60));
  tables.auto=Array(6).fill([.91,...Array(9).fill(.01)]);
  lossOnly.observe(tables,'000000',Object.fromEntries(Object.keys(tables).map(id=>[id,{mid:500000}])));
  assert.equal(lossOnly.predict(tables).chosen,'auto');
});

test('untracked server prefix matches tracked replay before seeing next draw',()=>{
  const prefix=analyzeFirst(draws.slice(0,-1));
  const last=r.history.at(-1);
  assert.deepEqual(prefix.recency,last.recency);
  for(const id of ['v65','hybrid','dynamic','byDigit'])
    assert.equal(prefix.variants[id].top[0].number,last.primary[id]);
});

test('V6.5 Top 100 matches exhaustive order with zero padding',()=>{
  const v=r.variants.v65;
  const {order}=fullRanking(v.groups);
  assert.deepEqual(v.hundred.map(t=>t.number),Array.from(order.slice(0,100),n=>String(n).padStart(6,'0')));
  assert.deepEqual(v.top,v.hundred.slice(0,10));
});

test('only later GLO draws after Bangkok creation day can settle a snapshot',()=>{
  const first=r.variants.v65.top[0].number;
  const next={source:'glo',date:'2030-01-02',first};
  const snap=JSON.parse(JSON.stringify(frozenForecast(r,'2030-01-01T16:59:59Z')));
  assert.equal(scoreFrozen(snap,next).scores.v65.rank,1);
  assert.equal(scoreFrozen(snap,{...next,source:'archive'}),null);
  assert.equal(scoreFrozen(snap,{...next,date:r.to}),null);
  assert.equal(scoreFrozen(snap,null),null);
  assert.equal(scoreFrozen({...snap,created:'2030-01-01T17:00:00Z'},next).excluded,true);
});
