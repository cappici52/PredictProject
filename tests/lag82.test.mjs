import test from 'node:test';
import assert from 'node:assert/strict';
import {create82,mix82,cutoff82} from '../src/lag82.mjs';
import {scoreFrozen} from '../src/recency65.mjs';
import {track79} from '../src/tracker79.mjs';

const rows=d=>Array.from({length:6},()=>Array.from({length:10},(_,i)=>i===d ? .55 : .05));
function replay(truth){
  const draws=Array(70).fill(null).concat([
    {date:'2021-07-01',first:'111111'},
    {date:'2021-07-16',first:'000000'},
    {date:cutoff82,first:truth}
  ]);
  const run=create82(draws);
  [0,1,2].forEach((d,i)=>run.step(70+i,rows(d)));
  return run.finish(rows(3));
}
test('V8.2 blends normalized rows without modifying V6.7',()=>{
  const base=rows(0),mixed=mix82(base,rows(1),.25);
  assert.deepEqual(base,rows(0));
  assert.ok(mixed.every(row=>Math.abs(row.reduce((a,b)=>a+b,0)-1)<1e-12));
  assert.ok(Math.abs(mixed[0][1]-.175)<1e-12);
});
test('V8.2 freezes selection before test labels and updates the lagged forecast',()=>{
  const a=replay('111111'),b=replay('222222');
  assert.equal(a.train,1);
  assert.equal(a.audit.n,1);
  assert.equal(a.lag,1);
  assert.equal(a.lag,b.lag);
  assert.deepEqual(a.tuning,b.tuning);
  assert.deepEqual(a.audit.results.map(r=>r.one),[0,6]);
  assert.deepEqual(b.audit.results.map(r=>r.one),[6,0]);
  assert.equal(a.models.v82.top[0],'222222');
  assert.throws(()=>create82([]).finish(rows(0)),/Incomplete/);
});
test('V8.2 tracks a frozen forecast only if created before the draw day',()=>{
  const after='2026-12-17';
  const first82={...replay('000000'),after,created:'2026-12-19T12:00:00Z'};
  const next={date:'2027-01-02',first:'222222',source:'glo'};
  const evaluation82=scoreFrozen(first82,next);
  const data={integrity:{ok:true},draws:[{date:after},next],records:[{after,first82,evaluation82}]};
  const read=()=>track79(data).find(m=>m.id==='v82');
  assert.equal(read().hits,1);
  first82.created='2027-01-01T18:00:00Z';
  assert.equal(read().n,0);
});
