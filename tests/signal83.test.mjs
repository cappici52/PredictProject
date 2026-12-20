import test from 'node:test';
import assert from 'node:assert/strict';
import {binomialTail} from '../src/digits67.mjs';
import {create82} from '../src/lag82.mjs';
import {history83,live83,threshold83,comparisons83} from '../src/signal83.mjs';

test('exact tails for Top 1 and Top 3 match independent probability recursion',()=>{
  for(const p of [.1,.3]){
    let probs=[1];
    for(let i=0;i<130;i++)probs=Array.from({length:i+2},(_,k)=>
      (probs[k]??0)*(1-p)+(probs[k-1]??0)*p);
    for(const hits of [0,1,18,50,130]){
      const expected=probs.slice(hits).reduce((a,b)=>a+b,0);
      assert.ok(Math.abs(binomialTail(130,hits,p)/expected-1)<1e-10);
    }
  }
});

test('V8.3 fixes the historical window and compares both models on the same targets',()=>{
  const draws=Array(70).fill(null).concat(['2021-07-01','2021-07-16','2021-08-01','2026-12-17','2027-01-02']
    .map(date=>({date,first:'000000'})));
  const run=create82(draws);
  const rows=Array.from({length:6},()=>[.19,...Array(9).fill(.09)]);
  assert.throws(()=>run.diagnostics(),/Incomplete/);
  for(let i=70;i<draws.length;i++)run.step(i,rows);
  const report=run.diagnostics(),past=history83(report);
  assert.equal(run.finish(rows).audit.n,3);
  assert.equal(report.to,'2026-12-17');
  assert.equal(past.length,12);
  assert.ok(past.every(x=>x.n===2&&x.one.hits===2&&x.three.hits===2));
  assert.equal(comparisons83,24);
  assert.ok(Math.abs(past[0].one.adjusted-.24)<1e-10);
  assert.equal(past[0].three.adjusted,1);
  assert.deepEqual(history83({...report,to:'2027-01-02'}),[]);
});

test('V8.3 sequential test excludes history at cutoff and retains first crossing',()=>{
  const hit=date=>({date,top:['000000'],actual:'011111'});
  const history=[hit('2026-12-17')];
  const live=()=>live83([{id:'v82',history,pending:{}}]);
  assert.equal(live()[0].n,0);
  assert.equal(threshold83,240);
  for(let i=1;i<=12;i++)history.push(hit('2027-'+String(i).padStart(2,'0')+'-01'));
  const first=live()[0];
  assert.equal(first.hits,12);
  assert.ok(first.firstSignal);
  assert.equal(live()[1].firstSignal,null);
  history.push({...hit('2028-01-01'),actual:'111111'});
  assert.equal(live()[0].firstSignal,first.firstSignal);
  assert.equal(live()[0].peak,first.peak);
});
