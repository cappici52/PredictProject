import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {snapshot78} from '../scripts/model78.mjs';
import {scoreFrozen} from '../src/recency65.mjs';
import {scoreboard} from '../src/scoreboard.mjs';
import {matches} from '../src/bias71.mjs';

const load=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const older=load('archive78').draws;
const draws=load('archive77').slice(0,74).map(([date,first])=>({date,first}));
test('V7.8 supplementary data are ordered, unique and separate from locked archives',()=>{
  assert.ok(older.length>=200);
  assert.ok(older.every(([d,x],i)=>/^\d{6}$/.test(x)&&d<draws[0].date&&(!i||d>older[i-1][0])));
});
test('V7.8 freezes seven forecasts and scores the same distribution on replay',async()=>{
  const a=await snapshot78(draws.slice(0,-1));
  const b=await snapshot78(draws);
  const actual=draws.at(-1);
  assert.deepEqual(a.models.auto78,a.models[a.choice]);
  assert.equal(a.through,draws.at(-3).date);
  assert.equal(Object.keys(a.models).length,7);
  for(const [id,m] of Object.entries(a.models)){
    const loss=m.groups.reduce((s,row,p)=>s-Math.log(row[actual.first[p]])/6,0);
    const before=a.audit.results.find(t=>t.id===id);
    const after=b.audit.results.find(t=>t.id===id);
    assert.ok(Math.abs(4*after.loss-3*before.loss-loss)<1e-10);
    assert.equal(m.top.length,10);
    assert.equal(m.spread.length,10);
    assert.ok(m.spread.every((x,i)=>m.spread.slice(0,i).every(y=>matches(x,y)<=3)));
  }
  const next={...actual,source:'glo'};
  const first78={...a,created:a.after+'T02:00:00Z'};
  const evaluation78=scoreFrozen(first78,next);
  assert.equal(scoreboard([{after:a.after,first78,evaluation78}]).sorted.length,7);
  assert.ok(scoreFrozen({...first78,created:actual.date+'T02:00:00Z'},next).excluded);
});
