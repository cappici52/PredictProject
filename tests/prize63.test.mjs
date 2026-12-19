import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {adaptiveMix,shortlist,combinations,measurePool,pattern,journalSnapshot,liveResults} from '../src/prize63.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,96);
const report=analyzeFirst(draws);
const matrix=Array.from({length:6},()=>Array.from({length:10},(_,i)=>(10-i)/55));

test('V6.3 enumerates 729 distinct six-digit strings with deterministic ties',()=>{
  const list=combinations(shortlist(matrix));
  assert.equal(new Set(list.map(t=>t.number)).size,729);
  assert.equal(list[0].number,'000000');
  assert.equal(list.at(-1).number,'222222');
  assert.equal(measurePool(matrix,'222222').rank,729);
  assert.equal(measurePool(matrix,'300000').rank,null);
  for(const [i,t] of list.entries()) {
    assert.match(t.number,/^[012]{6}$/);
    if(i) assert.ok(t.score<=list[i-1].score && (t.score!==list[i-1].score||t.number>list[i-1].number));
  }
  assert.deepEqual(shortlist(matrix.map(()=>Array(10).fill(.1))),[]);
});

test('V6.3 uses observations only on later rounds and adjusts each position separately',()=>{
  const mix=adaptiveMix();
  const tables={noCross:matrix,auto:matrix.map(row=>row.slice().reverse())};
  const first=mix(tables,'090909');
  assert.ok(first.weights.every(w=>w.auto===.5));
  const next=mix(tables);
  assert.ok(next.weights[0].noCross>.5 && next.weights[1].noCross<.5);
  for(const row of next.rows) assert.ok(Math.abs(row.reduce((a,b)=>a+b)-1)<1e-12);
});

test('V6.3 history reproduces independent prior-only forecasts',()=>{
  for(const i of [61,74,95]) {
    const r=analyzeFirst(draws.slice(0,i));
    const record=report.history[i-60];
    for(const id of ['noCross','v63','auto','v62']) {
      assert.equal(record.primary[id],r.variants[id].top[0].number);
      assert.deepEqual(record.pools[id],measurePool(r.variants[id].positions,draws[i].first));
    }
  }
});

test('No-Cross matches ablation and four stability blocks reconcile',()=>{
  const ab=report.ablation.find(t=>t.id==='cross');
  const row=report.results.find(t=>t.id==='noCross');
  assert.equal(ab.correct,row.correct);
  assert.ok(Math.abs(ab.loss-row.loss)<1e-10);
  const s=report.summaries.v63;
  assert.equal(s.blocks.length,4);
  assert.equal(s.blocks.reduce((n,b)=>n+b.correct,0),report.results.find(t=>t.id==='v63').correct);
  assert.equal(s.blocks.reduce((n,b)=>n+b.three,0),s.byDigit.reduce((a,b)=>a+b));
  assert.equal(s.issued,36);
});

test('repeated numbers are counted at every pool cutoff',()=>{
  const r=analyzeFirst(draws.map(d=>({...d,first:'000011'})));
  assert.deepEqual(r.summaries.v63.byDigit,Array(6).fill(36));
  assert.deepEqual(Object.values(r.summaries.v63.coverage),Array(5).fill(36));
  assert.deepEqual(pattern('000011'),{sum:2,odd:2,repeat:true,adjacent:true});
  assert.deepEqual(pattern('123451'),{sum:16,odd:4,repeat:true,adjacent:false});
});

test('live scores ignore old, pending and late snapshots and use frozen numbers',()=>{
  const first63=journalSnapshot(report,'2026-01-01T00:00:00Z');
  const actual={first:first63.pools.v63[728]};
  const entry={actual,first63};
  const rows=liveResults([entry,{...entry,excluded63:true},{...entry,excluded:true},{actual},{first63}]);
  const row=rows.find(t=>t.id==='v63');
  assert.equal(row.n,1);
  assert.equal(row.pool,1);
  assert.equal(row.primary,0);
  assert.equal(row.ten,0);
  assert.equal(first63.pools.v63.length,729);
});
