import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {null76,rankCDF76,snapshot76,ids76} from '../src/research76.mjs';
import {scoreFrozen} from '../src/recency65.mjs';
import {scoreboard} from '../src/scoreboard.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,80);
const trees=Array.from({length:11},()=>Array.from({length:2},()=>
  Array.from({length:6},()=>[.19,...Array(9).fill(.09)])));

test('V7.6 sum of two uniform ranks matches exhaustive enumeration',()=>{
  const cdf=rankCDF76(2);
  for(let k=0;k<=21;k++){
    let n=0;
    for(let x=1;x<=10;x++)for(let y=1;y<=10;y++)n+=Number(x+y<=k);
    assert.ok(Math.abs(cdf(k)-n/100)<1e-12);
  }
  const sims=null76(10);
  assert.equal(sims.length,10000);
  assert.deepEqual(sims,null76(10));
  assert.ok(Math.abs(sims.reduce((a,b)=>a+b,0)/sims.length-330)<1);
});

test('V7.6 ignores latest outcome for predictions and replays the exact prior forecast',()=>{
  const altered=structuredClone(draws);
  altered.at(-1).first='000000';
  const f=snapshot76(draws,trees);
  assert.deepEqual(f.models,snapshot76(altered,trees).models);
  const prev=snapshot76(draws.slice(0,-1),trees.slice(0,-1));
  assert.deepEqual(f.audit.sizes,[4,3,3]);
  assert.equal(f.through,draws.at(-2).date);
  assert.throws(()=>snapshot76(draws,trees.slice(1)));
  for(const s of f.audit.results){
    assert.equal(s.adjusted,Math.min(1,s.exact*6));
    const loss=prev.models[s.id].groups.reduce((a,row,p)=>a-Math.log(row[draws.at(-1).first[p]])/6,0);
    const old=prev.audit.results.find(r=>r.id===s.id);
    assert.ok(Math.abs(10*s.loss-9*old.loss-loss)<1e-10);
    assert.ok(Math.abs(s.blocks.reduce((a,x,i)=>a+x*f.audit.sizes[i],0)-10*s.loss)<1e-10);
  }
});

test('V7.6 journal uses frozen Top 10 with Thai date exclusion',()=>{
  const first76=snapshot76(draws,trees);
  first76.created='2030-01-30T00:00:00Z';
  const next={source:'glo',date:'2030-02-01',first:first76.models.forest76.top[0]};
  const evaluation76=scoreFrozen(first76,next);
  assert.equal(evaluation76.scores.forest76.rank,1);
  const board=scoreboard([{after:first76.after,first76,evaluation76}]);
  assert.equal(board.sorted.length,ids76.length);
  assert.equal(board.sorted.find(r=>r.id==='forest76').six,1);
  first76.created='2030-01-31T17:00:00Z';
  assert.equal(scoreFrozen(first76,next).excluded,true);
});
