import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {fullRanking,rankOf,rankStats} from '../src/rank64.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,72);
const result=analyzeFirst(draws,draws.at(-1),{},true);

test('V6.4 ranks match an exhaustive million-number sort',()=>{
  const {groups,top}=result.variants.v64;
  const {order}=fullRanking(groups);
  assert.equal(order.length,1000000);
  assert.deepEqual(top.map(t=>+t.number),Array.from(order.slice(0,10)));
  for(const i of [0,99,999,500000,999999,order.indexOf(0)])
    assert.equal(rankOf(groups,String(order[i]).padStart(6,'0')).rank,i+1);
});

test('equal scores preserve numeric order and neutral midrank',()=>{
  assert.deepEqual(rankOf(result.variants.uniform.groups,'000004'),
    {rank:5,first:1,ties:1000000,mid:500000.5});
});

test('conditional and lag distributions are normalized',()=>{
  for(const id of ['v64','tuned','lagPairs','lagTriples']){
    const variant=result.variants[id];
    for(const row of [...variant.groups,...variant.positions])
      assert.ok(Math.abs(row.reduce((a,b)=>a+b,0)-1)<1e-10);
  }
});

test('V6.4 historical ranks use only prior results',()=>{
  const prior=analyzeFirst(draws.slice(0,69));
  const row=result.history[9];
  for(const id of ['v64','tuned','lagPairs']) {
    assert.equal(row.primary[id],prior.variants[id].top[0].number);
    assert.equal(row.ranks[id].mid,rankOf(prior.variants[id].groups,row.actual).mid);
  }
});

test('rank statistics skip abstentions and withhold incomplete significance',()=>{
  const r=rankStats([{ranks:{x:{rank:100,mid:101}}},{ranks:{}}],'x',2);
  assert.equal(r.bound,null);
  assert.equal(r.average,101);
  assert.deepEqual(r.counts,[1,1,1,1]);
});
