import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeV4} from '../src/v4.mjs';
import {analyzeV5} from '../src/v5.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url),'utf8')).draws.slice(-100);
const run=(rows,trees)=>analyzeV5(rows,rows.at(-1),trees);

test('V5 reserves 60 draws and works without optional Python models',()=>{
  assert.equal(run(draws.slice(0,60)),null);
  const report=run(draws.slice(0,61));
  assert.equal(report.trees,false);
  assert.equal(report.stats.forest.issued,0);
  assert.equal(report.total,1);
  assert.equal(report.from,draws[60].date);
  for(const id of ['smart25','smart75']) {
    const picks=report.groups[id];
    assert.equal(new Set(picks).size,10);
    assert.ok(picks.every(n=>/^\d{2}$/.test(n)));
  }
});

test('V5 selects Top 2 and Top 10 independently and counts their hits separately',()=>{
  // Controlled fixtures: forest wins Top 2, XGBoost wins Top 10.
  const number=i=>String((37*i)%100).padStart(2,'0');
  const sample=draws.map((d,i)=>({...d,last2:number(i)}));
  const trees=Object.fromEntries(sample.map((d,i)=>{
    const misses=Array.from({length:10},(_,j)=>number(i+j+2));
    return [d.date,{
      forest:i%2?[number(i+1),...misses.slice(1)]:misses,
      xgb:[...misses.slice(0,2),number(i+1),...misses.slice(3)]
    }];
  }));
  const report=run(sample,trees);
  assert.equal(report.short,'forest');
  assert.equal(report.wide,'xgb');
  assert.deepEqual(report.top2,['00','74']);
  assert.deepEqual(report.top10,trees[sample.at(-1).date].xgb);
  assert.equal(report.stats.v5.ten,40);
  assert.equal(report.stats.v5.hits,20);
});

test('V5 predictions match a chronological replay without access to later results',()=>{
  const r=run(draws);
  for(const i of [61,69,80,99]) {
    const prefix=run(draws.slice(0,i));
    const entry=r.history[i-60];
    assert.equal(entry.date,draws[i].date);
    assert.deepEqual(entry.top2,prefix.top2);
    assert.deepEqual(entry.top10,prefix.top10);
    assert.equal(entry.short,prefix.short);
    assert.equal(entry.wide,prefix.wide);
  }
});

test('manual input excludes cached tree predictions only from the next draw',()=>{
  const trees=Object.fromEntries(draws.map(d=>[d.date,{xgb:Array.from({length:10},(_,i)=>'0'+i)}]));
  const r=run(draws,trees);
  const manual=analyzeV5(draws,{...draws.at(-1),first:'999999'},trees);
  assert.equal(r.trees,true);
  assert.equal(manual.trees,false);
  assert.deepEqual(r.history,manual.history);
  assert.deepEqual(r.stats,manual.stats);
  assert.deepEqual(r.training,manual.training);
});

test('V5 respects the 15-ranking minimum and ignores abstentions',()=>{
  const sample=draws.map(d=>({...d,last2:'04'}));
  const trees=Object.fromEntries(sample.slice(-15).map(d=>[d.date,{
    forest:[],xgb:['04','01','02','03','05','06','07','08','09','10']
  }]));
  const r=run(sample,trees);
  assert.equal(r.training.xgb.issued,14);
  assert.equal(r.training.forest.issued,0);
  assert.notEqual(r.short,'xgb');
  assert.notEqual(r.wide,'xgb');
});

test('V5 comparison matches V4 metrics, per-block hits and longest miss streak',()=>{
  const replay=analyzeV4(draws,draws.at(-1),40);
  const r=analyzeV5(draws,draws.at(-1),{},replay);
  for(const id of ['v1','v2','v3','final']) {
    for(const key of ['hits','ten','issued','longest']) assert.equal(r.stats[id][key],replay.stats[id][key]);
  }
  for(const [picks,key] of [['top2','blocks'],['top10','blocks10']]) {
    const hits=r.history.map(h=>h[picks].includes(h.actual));
    assert.deepEqual(r.stats.v5[key],[0,10,20,30].map(i=>hits.slice(i,i+10).filter(Boolean).length));
    if(picks==='top2') assert.equal(r.stats.v5.longest,Math.max(...hits.map(h=>h?'W':'L').join('').split('W').map(s=>s.length)));
  }
});
