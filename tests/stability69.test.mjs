import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {chance69,cost69,live69,snapshot69,locked,compared} from '../src/stability69.mjs';
import {scoreFrozen} from '../src/recency65.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,110);
const report=analyzeFirst(draws,draws.at(-1),{},true);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);

test('stability penalizes differing trailing horizons',()=>{
  close(cost69(Array(24).fill(2)),2);
  close(cost69([...Array(12).fill(1),...Array(12).fill(3)]),3);
  assert.equal(cost69([]),Infinity);
});

test('light blend is equal, main policy unchanged, selectors warm up for 24 draws',()=>{
  assert.equal(report.defaultId,'v65');
  for(const h of report.history.slice(0,24)){
    assert.deepEqual(h.stable69,Array(6).fill('v67'));
    assert.deepEqual(h.picks69,Array(6).fill('light69'));
  }
  const v=report.variants;
  v.light69.groups.forEach((row,p)=>row.forEach((x,d)=>{
    close(x,(v.dynamic.groups[p][d]+v.multiScale.groups[p][d]+v.v67.groups[p][d])/3);
    close(v.v69.groups[p][d],v[report.lab69.picks[p]].groups[p][d]);
  }));
});

test('prefix agrees with tracked replay before reading the next result',()=>{
  const prefix=analyzeFirst(draws.slice(0,-1)),h=report.history.at(-1);
  assert.deepEqual(prefix.lab69.picks,h.picks69);
  assert.deepEqual(prefix.lab69.stable,h.stable69);
  for(const id of locked)assert.equal(prefix.variants[id].top[0].number,h.primary[id]);
});

test('recent metrics and nonoverlapping block deviation match raw history',()=>{
  for(const t of report.lab69.results){
    const mean=a=>a.reduce((s,h)=>s+h.ranks[t.id].mid,0)/a.length;
    close(t.average,mean(report.history));
    close(t.loss,report.results.find(x=>x.id===t.id).loss);
    close(t.recent[0].average,mean(report.history.slice(-12)));
    assert.equal(t.recent[3],null);
    close(t.stability,Math.abs(mean(report.history.slice(-24))-mean(report.history.slice(-48,-24)))/2);
  }
});

test('equal-budget baseline matches independent draws with distinct picks',()=>{
  close(chance69(440,10).expected,.0044);
  close(chance69(2,10000).any,1-.99**2);
});

test('only complete, matching, pre-draw snapshots are scored',()=>{
  const f=JSON.parse(JSON.stringify(snapshot69(report,'2030-01-01T16:59:59Z')));
  const next={date:'2030-01-02',source:'glo',first:f.models.v69.top[0]};
  const row={after:f.after,first69:f,evaluation69:scoreFrozen(f,next)};
  assert.deepEqual(Object.keys(f.models),compared);
  const result=live69([row,{...row,evaluation69:null},{...row,first69:{...f,policy:'other'}},
    {...row,evaluation69:scoreFrozen({...f,created:'2030-01-01T17:00:00Z'},next)},
    {...row,evaluation69:{scores:{v69:{rank:1}}}}]);
  assert.ok(result.every(t=>t.n===1));
  assert.equal(result.find(t=>t.id==='v69').average,1);
});
