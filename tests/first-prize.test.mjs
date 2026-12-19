import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {diverse} from '../src/selector-six.mjs';
import {sixDistributions,sixRanked} from '../src/six-engine.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,90);
const report=analyzeFirst(draws);

test('first prize reserves 60 observations and preserves original rankings',()=>{
  assert.equal(analyzeFirst(draws.slice(0,60)),null);
  assert.equal(report.total,30);
  assert.equal(report.from,draws[60].date);
  assert.deepEqual(report.variants.uniform.top,[]);
  assert.deepEqual(report.variants.ensemble.top.map(t=>t.number),sixRanked(draws,draws.at(-1),'ensemble').map(t=>t.number));
  for(const v of Object.values(report.variants)) for(const row of v.positions)
    assert.ok(Math.abs(row.reduce((a,b)=>a+b,0)-1)<1e-10);
});

test('V6.2 matches independent chronological replay including year and diversity choices',()=>{
  for(const i of [61,72,89]) {
    const prior=analyzeFirst(draws.slice(0,i));
    const row=report.history[i-60];
    assert.deepEqual(row.picks,prior.picks.map(p=>p.id));
    assert.deepEqual(row.top,prior.variants.v62.top.map(t=>t.number));
    assert.deepEqual(row.spread,prior.variants.v62.spread.map(t=>t.number));
    assert.equal(row.actual,draws[i].first);
  }
});

test('automatic timeframes use only each selected window and normalized counts',()=>{
  report.picks.forEach(({year,n},p)=>{
    assert.ok(year>=1 && year<=20);
    assert.equal(n,draws.length-30);
    const date=draws.at(-1).date;
    const sample=draws.filter(d=>d.date>=(+date.slice(0,4)-year)+date.slice(4));
    assert.deepEqual(report.variants.auto.positions[p],sixDistributions(sample,'smoothed')[p]);
  });
});

test('diversity uses all ten digits in each column and preserves leading zeroes',()=>{
  const rows=Array.from({length:6},()=>Array.from({length:10},(_,i)=>(10-i)/55));
  const sets=diverse(rows);
  assert.equal(sets[0].number,'000000');
  for(let j=0;j<6;j++) assert.equal(new Set(sets.map(t=>t.number[j])).size,10);
  assert.deepEqual(diverse(rows.map(()=>Array(10).fill(.1))),[]);
});

test('exact wins, position hits and ablations have distinct denominators',()=>{
  const repeated=analyzeFirst(draws.map(d=>({...d,first:'012345'})));
  const row=repeated.results.find(r=>r.id==='v62');
  assert.equal(row.exact,30);
  assert.equal(row.correct,180);
  assert.equal(row.matched[6],30);
  assert.equal(repeated.spreadHits,30);
  assert.ok(repeated.ablation.every(a=>a.n===180&&Number.isFinite(a.loss)));
  assert.ok(repeated.ablation.some(a=>a.id==='years'));
  assert.ok(repeated.ablation.some(a=>a.id==='cross'));
});

test('manual context cannot borrow cached tree scores or change replay outcomes',()=>{
  const weights=sixDistributions(draws.slice(0,30),'smoothed');
  const trees=Object.fromEntries(draws.map(d=>[d.date,{forest:weights,xgb:weights}]));
  const confirmed=analyzeFirst(draws,draws.at(-1),trees);
  const manual=analyzeFirst(draws,{...draws.at(-1),first:'999999'},trees);
  assert.ok(confirmed.variants.combined);
  assert.ok(!manual.variants.xgb);
  assert.deepEqual(confirmed.history,manual.history);
  assert.deepEqual(confirmed.results,manual.results);
});
