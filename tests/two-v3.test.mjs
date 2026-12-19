import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTwo } from '../src/two-v3.mjs';

const draws = Array.from({length: 80}, (_,i)=>({
  date: new Date(Date.UTC(2020, Math.floor(i/2), i%2 ? 16 : 1)).toISOString().slice(0,10),
  first: String(i*7517).padStart(6,'0'),
  last2: String((i*i+17*i+4)%100).padStart(2,'0')
}));

test('V3 requires 60 draws and evaluates the last quarter', ()=>{
  assert.equal(analyzeTwo(draws.slice(0,59)),null);
  const r=analyzeTwo(draws.slice(0,60));
  assert.equal(r.total,15);
  assert.equal(r.from,draws[45].date);
  assert.equal(r.to,draws[59].date);
});

test('V3 reproduces predictions using only draws before each result', ()=>{
  const r=analyzeTwo(draws);
  for (const [offset,row] of r.history.entries()) {
    const index=60+offset;
    assert.equal(row.actual,draws[index].last2);
    assert.deepEqual(row.numbers,analyzeTwo(draws.slice(0,index)).top.map(t=>t.number));
  }
  const mixed=r.stats.find(s=>s.id==='mixed');
  for(const [key,k] of [['hits',2],['ten',10]]) {
    assert.equal(mixed[key],r.history.filter(h=>h.numbers.slice(0,k).includes(h.actual)).length);
  }
});

test('V3 manual context leaves historical metrics and model weights unchanged', ()=>{
  const r=analyzeTwo(draws);
  const manual=analyzeTwo(draws,{...draws.at(-1),first:'999999',last2:'99'});
  assert.deepEqual(r.history,manual.history);
  assert.deepEqual(r.stats,manual.stats);
  assert.equal(r.stats.length,8);
  assert.ok(r.stats.every(s=>Number.isFinite(s.loss)));
  assert.ok(Math.abs(r.stats.reduce((sum,s)=>sum+(s.share??0),0)-1)<1e-12);
  assert.equal(new Set(r.top.map(t=>t.number)).size,10);
});

test('V3 preserves leading zeros and corrects both binomial tails for multiple comparisons', ()=>{
  const r=analyzeTwo(draws.map(d=>({...d,last2:'04'})));
  assert.equal(r.top[0].number,'04');
  assert.equal(r.bias[0][0].count,80);
  assert.equal(r.bias[1][4].count,80);
  const mixed=r.stats.find(s=>s.id==='mixed');
  assert.equal(mixed.hits,20);
  assert.ok(Math.abs(mixed.p2/(320*.02**20)-1)<1e-12);
  assert.ok(Math.abs(mixed.p10/(320*.10**20)-1)<1e-12);
});

test('V3 withholds significance when a model ties across all numbers', ()=>{
  const r=analyzeTwo(draws.map((d,i)=>({...d,last2:String(i%10).repeat(2)})));
  const bayes=r.stats.find(s=>s.id==='bayes');
  assert.ok(bayes.issued<r.total);
  assert.equal(bayes.p2,null);
  assert.equal(bayes.p10,null);
});
