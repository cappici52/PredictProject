import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {scoreFrozen} from '../src/recency65.mjs';
import {archive70,audit70,backtest70,bayes70,champion,championship70,components,csv70,
  entrants,heat70,regime70,snapshot70} from '../src/research70.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,100);
const report=analyzeFirst(draws,draws.at(-1),{},true);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);

test('equal priors update from realized likelihood independently at each digit',()=>{
  const model=bayes70();
  const tables=Object.fromEntries(components.map(id=>[id,Array.from({length:6},()=>Array(10).fill(.1))]));
  tables.dynamic[0]=[.55,...Array(9).fill(.05)];
  const first=model.predict(tables);
  close(first.rows[0][0],1.05/6);
  model.observe(first,tables,'000000');
  const next=model.predict(tables);
  close(next.weights[0][1],.55/1.05);
  close(next.weights[1][1],1/6);
  close(model.importance()[1],Math.log(1.75)/6);
  next.rows.forEach(row=>close(row.reduce((a,b)=>a+b),1));
});

test('Bayesian replay does not learn from its target or alter the champion',()=>{
  const prior=analyzeFirst(draws.slice(0,-1));
  const row=report.history.at(-1);
  assert.equal(champion,'light69');
  assert.equal(report.defaultId,'v65');
  for(const id of entrants)assert.deepEqual(row.top70[id],prior.variants[id].top.map(t=>t.number));
  assert.equal(report.lab70.competition.trials,100000);
});

test('regime comparison needs 96 draws and detects an extreme shift',()=>{
  assert.equal(regime70(draws.slice(0,95)),null);
  const data=Array.from({length:96},(_,i)=>({first:i<48?'000000':'900000'}));
  const rows=regime70(data);
  assert.equal(rows[0].value,1);
  assert.ok(rows[0].adjusted<.05);
  assert.equal(rows[1].adjusted,1);
  assert.deepEqual(regime70(data),rows);
});

test('simulation retains overlaps and is deterministic',()=>{
  const top70=Object.fromEntries(entrants.map(id=>[id,Array.from({length:10},(_,i)=>String(i).padStart(6,'0'))]));
  const history=Array(100).fill({actual:'000000',top70});
  const t=championship70(history);
  assert.ok(t.any>50&&t.any<150);
  assert.equal(t.best,100);
  assert.ok(t.rows.every(row=>row.simulated===t.any));
  assert.deepEqual(championship70(history),t);
});

test('audit detects duplicates, invalid dates, invalid number formats and long intervals',()=>{
  const a={date:'2023-01-01',first:'001234',last2:'01'};
  const q=audit70([a,a,{...a,date:'2023-02-29'},{...a,first:123456},{...a,date:'2023-03-01'},null]);
  assert.deepEqual(q.duplicates,[a.date]);
  assert.deepEqual(q.invalid,[3,4,6]);
  assert.equal(q.gaps[0].days,59);
});

test('heatmap counts top picks by year without counting skipped draws',()=>{
  const years=heat70(report.history,champion);
  const row=report.results.find(t=>t.id===champion);
  assert.equal(years.reduce((s,t)=>s+t.n,0),row.issued);
  row.hits.forEach((n,p)=>assert.equal(years.reduce((s,t)=>s+t.hits[p],0),n));
  assert.deepEqual(heat70(report.history,'uniform'),[]);
});

test('archive separates pending, late and verified snapshots from retrospective CSV',()=>{
  const f=JSON.parse(JSON.stringify(snapshot70(report,'2030-01-01T16:59:59Z')));
  const row={after:f.after,first70:f};
  const next={date:'2030-01-02',first:f.models.v70.top[0],source:'glo'};
  assert.equal(Object.keys(f.models).length,report.results.filter(t=>report.variants[t.id]?.top.length).length);
  const pending=archive70([row]);
  assert.ok(pending.stats.every(t=>t.n===0));
  const settled=archive70([{...row,evaluation70:scoreFrozen(f,next)}]);
  assert.equal(settled.stats.find(t=>t.id==='v70').exact,1);
  const late=scoreFrozen({...f,created:'2030-01-01T17:00:00Z'},next);
  assert.ok(archive70([{...row,evaluation70:late}]).rows.every(r=>r[3]==='excluded'));
  assert.equal(archive70([{after:f.after}]).rows.length,0);
  assert.equal(backtest70(report).length,report.results.length+1);
  assert.ok(csv70(pending.rows).includes('"pending"'));
  assert.equal(csv70([['000001','a"b']]),'\uFEFF"000001","a""b"');
});
