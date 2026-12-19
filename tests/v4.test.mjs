import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyzeV4 } from '../src/v4.mjs';
import { validateModels, rank, scores } from '../src/engine.mjs';
import { forecast } from '../src/forecast.mjs';
import { analyzeTwo } from '../src/two-v3.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url),'utf8')).draws.slice(-460);
const run=(rows,n)=>analyzeV4(rows,rows.at(-1),n);

test('V4 reserves 60 draws before replay and caps unavailable horizons',()=>{
  assert.equal(run(draws.slice(0,60),50),null);
  const r=run(draws.slice(0,61),400);
  assert.equal(r.total,1);
  assert.equal(r.history[0].date,draws[60].date);
  assert.equal(r.selectionFrom,draws[30].date);
  assert.equal(r.selectionTo,draws[59].date);
});

test('V4 compares 20 windows and freezes the year before seeing replay outcomes',()=>{
  const sample=draws.slice(0,160);
  const r=run(sample,50);
  const changed=run(sample.map((d,i)=>i<110?d:{...d,last2:'00',first:'012345'}),50);
  assert.equal(r.periods.length,20);
  assert.equal(r.periods[0].loss,Math.min(...r.periods.map(p=>p.loss)));
  assert.deepEqual(changed.periods,r.periods);
  assert.equal(changed.year,r.year);
  assert.deepEqual(changed.history[0].groups,r.history[0].groups);
});

test('V4 reproduces independent V1, V2 and V3 rankings on prior data only',()=>{
  const r=run(draws,400);
  assert.equal(r.history.length,400);
  for(const i of [60,91,200,459]) {
    const train=draws.slice(0,i);
    const {groups}=r.history[i-60];
    const model=validateModels(train).chosen;
    assert.deepEqual(groups.v1,rank(scores(train,model)).slice(0,10).map(t=>t.number));
    assert.deepEqual(groups.v2,forecast(train,train.at(-1),20).two.blend);
    assert.deepEqual(groups.v3,analyzeTwo(train).top.map(t=>t.number));
  }
});

test('V4 preserves leading zeroes and combines four rank votes deterministically',()=>{
  const sample=draws.slice(0,160).map(d=>({...d,last2:'04'}));
  const r=run(sample,100);
  assert.equal(r.top[0].number,'04');
  assert.equal(r.top[0].points,40);
  assert.equal(new Set(r.top.map(t=>t.number)).size,10);
  for(const t of r.top) assert.equal(t.points,Object.values(t.ranks).reduce((sum,k)=>sum+11-k,0));
  assert.equal(r.stats.final.hits,100);
  assert.equal(r.stats.final.longest,0);
  assert.deepEqual(r.simulation,{runs:20000,top2:0,top10:0,p2:8/20001,p10:8/20001});
});

test('V4 replay totals, losing streaks and Monte Carlo correction match the reported results',()=>{
  const r=run(draws,200);
  assert.equal(r.total,200);
  for(const [id,row] of Object.entries(r.stats)) {
    const ranks=r.history.filter(h=>h.groups[id].length).map(h=>h.groups[id].indexOf(h.actual));
    const outcomes=ranks.map(k=>k===0||k===1?'W':'L').join('');
    assert.equal(row.issued,ranks.length);
    assert.equal(row.hits,outcomes.split('W').length-1);
    assert.equal(row.ten,ranks.filter(k=>k>=0).length);
    assert.equal(row.longest,Math.max(...outcomes.split('W').map(s=>s.length)));
  }
  const s=r.simulation;
  assert.equal(s.p2,Math.min(1,8*(s.top2+1)/20001));
  assert.equal(s.p10,Math.min(1,8*(s.top10+1)/20001));
  assert.deepEqual(run(draws,200).simulation,s);
});
