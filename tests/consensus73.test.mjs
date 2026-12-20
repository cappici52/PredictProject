import test from 'node:test';
import assert from 'node:assert/strict';
import {consensus73,latestSource} from '../src/consensus73.mjs';
import {rivals,policy72} from '../src/lag72.mjs';
import {fullRanking} from '../src/rank64.mjs';

const source={after:'2026-09-01',policy:policy72,models:Object.fromEntries(rivals.map((id,i)=>[id,{
  groups:Array.from({length:6},(_,p)=>Array.from({length:10},(_,d)=>.099+((i===6?9:p)===d?.01:0)))
}]))};
test('V7.3 discounts six duplicate signals, retains leading zeros and matches full ranking',()=>{
  const before=structuredClone(source);
  const r=consensus73(source,'012345');
  assert.deepEqual(source,before);
  assert.ok(Math.abs(r.shares[0][6]-.5)<1e-10);
  assert.equal(r.votes[0][0].length,6);
  assert.ok(r.groups.every(row=>Math.abs(row.reduce((a,b)=>a+b)-1)<1e-10));
  assert.equal(r.top[0].number,'012345');
  const {order}=fullRanking(r.groups);
  assert.deepEqual(r.top.map(x=>+x.number),Array.from(order.slice(0,10)));
  assert.equal(r.spread[0].number,'999999');
  assert.equal(new Set(r.spread.map(x=>x.number)).size,10);
  assert.ok(r.spread.every(x=>order[x.rank-1]===+x.number&&x.score>=.95*r.top[9].score));
});
test('V7.3 abstains on flat signals and rejects damaged models',()=>{
  const flat=structuredClone(source);
  for(const model of Object.values(flat.models))model.groups.forEach(row=>row.fill(.1));
  const r=consensus73(flat,'000000');
  assert.deepEqual(r.top,[]);
  assert.deepEqual(r.spread,[]);
  assert.deepEqual(r.votes[0][0],[]);
  flat.models.v70.groups[0][1]=NaN;
  assert.equal(consensus73(flat,'000000'),null);
});
test('V7.3 requires verified results for the exact latest draw',()=>{
  const data={records:[{after:source.after,first72:source}],draws:[{first:'012345',date:source.after}],integrity:{ok:true}};
  assert.equal(latestSource(data),source);
  assert.equal(latestSource({...data,integrity:{ok:false}}),null);
  data.draws.push({first:'000000',date:'2026-09-16'});
  assert.equal(latestSource(data),null);
});
