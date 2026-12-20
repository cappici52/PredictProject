import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fit75,select75,methods75,skips75,evaluate75,snapshot75} from '../src/joint75.mjs';
import {matches} from '../src/bias71.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,75);
test('all V7.5 variants ignore skipped draws and future targets',()=>{
  for(const method of methods75)for(const skip of skips75){
    const rows=fit75(draws,72,skip,method);
    const modified=draws.map((d,i)=>i>=72-skip?{...d,first:'000000'}:d);
    assert.deepEqual(fit75(modified,72,skip,method),rows);
    for(const table of rows)for(const row of table){
      assert.ok(row.every(x=>x>0));
      assert.ok(Math.abs(row.reduce((a,b)=>a+b,0)-1)<1e-12);
    }
    const {spread,top}=select75(rows);
    assert.equal(spread.length,10);
    assert.equal(spread[0],top[0]);
    spread.forEach((x,i)=>assert.ok(spread.slice(0,i).every(y=>matches(x,y)<=3)));
  }
});
test('exact joint search agrees with exhaustive ranking of one million tickets',()=>{
  const rows=fit75(draws,72,1,'chain');
  const logs=rows.map(t=>t.map(row=>row.map(x=>Math.round(Math.log(x)*1e12))));
  const scores=new Float64Array(1e6);
  function visit(p,left,n,s){
    if(p===6){scores[n]=s;return;}
    for(let d=0;d<10;d++)visit(p+1,d,n*10+d,s+logs[p][left][d]);
  }
  visit(0,0,0,0);
  const order=Uint32Array.from(scores,(_,i)=>i).sort((a,b)=>scores[b]-scores[a]||a-b);
  const top=[],spread=[];
  for(const x of order){
    const number=String(x).padStart(6,'0');
    if(top.length<10)top.push(number);
    if(spread.every(other=>matches(number,other)<=3))spread.push(number);
    if(spread.length===10)break;
  }
  assert.deepEqual(select75(rows),{top,spread});
});
test('V7.5 preserves leading zeroes and scores only on-time frozen GLO forecasts',()=>{
  const flat=fit75(draws,72,1,'chain').map(t=>t.map(()=>Array(10).fill(.1)));
  assert.equal(select75(flat).top[0],'000000');
  const f=snapshot75(draws);
  assert.equal(f.audit.n,5);
  assert.equal(f.audit.results.length,16);
  assert.equal(Object.keys(f.models).length,16);
  assert.equal(f.models.transition5.through,draws.at(-6).date);
  assert.equal(f.through,draws.at(-2).date);
  const next={date:'2030-02-01',source:'glo',first:f.models.chain.spread[9]};
  f.created='2030-01-30T10:00:00Z';
  assert.equal(evaluate75(f,next).scores.chain.spreadHit,true);
  assert.equal(evaluate75(f,{...next,source:'other'}),null);
  f.created='2030-01-31T17:00:00Z';
  assert.equal(evaluate75(f,next).excluded,true);
});
