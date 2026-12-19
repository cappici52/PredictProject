import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {binomialTail,competition,createContest,snapshot67,transitions,variedTen} from '../src/digits67.mjs';
import {frozenForecast,scoreFrozen} from '../src/recency65.mjs';
import {snapshot66} from '../src/audit66.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,95);
const r=analyzeFirst(draws,draws.at(-1),{},true);
const rows=d=>Array.from({length:6},()=>Array.from({length:10},(_,i)=>d===i ? .55 : .05));

test('selector warms up, then picks per digit and excludes itself and incomplete models',()=>{
  const c=createContest(),tables={recent24:rows(0),ones:rows(1),flat:Array(6).fill(Array(10).fill(.1))};
  for(let i=0;i<30;i++){
    if(i===1) tables.late=rows(1);
    const {choices,pool}=c.predict(tables);
    assert.deepEqual(choices,Array(6).fill('recent24'));
    c.observe(pool,'101010');
  }
  assert.deepEqual(c.predict(tables).choices,['ones','recent24','ones','recent24','ones','recent24']);
  const table=c.standings()[0];
  assert.equal(table.find(x=>x.id==='late').adjusted,null);
  assert.ok(!table.some(x=>x.id==='flat'));
});

test('V6.7 choices, primary and diversity match pre-draw replay',()=>{
  const prefix=analyzeFirst(draws.slice(0,-1));
  const last=r.history.at(-1);
  assert.equal(r.defaultId,'v65');
  assert.deepEqual(prefix.digits67.choices,last.choices67);
  assert.equal(prefix.variants.v67.top[0].number,last.primary.v67);
  assert.deepEqual(prefix.variants.v67.spread.map(x=>x.number),last.spread67);
  assert.equal(r.digits67.variedHits,r.history.filter(h=>h.spread67.includes(h.actual)).length);
});

test('diversity preserves the lead pick and greedily covers unseen digits',()=>{
  const v=r.variants.v67;
  assert.equal(v.spread.length,10);
  assert.equal(new Set(v.spread.map(x=>x.number)).size,10);
  assert.equal(v.spread[0].number,v.top[0].number);
  assert.ok(v.spread.every(x=>v.hundred.includes(x)));
  assert.equal(variedTen(['000000','000001','222222'].map(number=>({number})))[1].number,'222222');
});

test('transitions preserve leading zeroes and count consecutive pairs once',()=>{
  const t=transitions(['000000','000001','000001','222222'].map(first=>({first})));
  assert.equal(t.total,3);
  assert.deepEqual(t.distribution,[1,0,0,0,0,1,1]);
  assert.deepEqual(t.repeats,[2,2,2,2,2,1]);
  assert.equal(t.counts[5][0][1],1);
  assert.equal(t.counts[5][1][1],1);
  assert.equal(t.counts[5][1][2],1);
});

test('exact upper tail and family correction agree with known probabilities',()=>{
  assert.equal(binomialTail(2,0),1);
  assert.ok(Math.abs(binomialTail(2,1)-.19)<1e-12);
  assert.ok(Math.abs(binomialTail(3,3)-.001)<1e-12);
  const rows=r.digits67.standings.flat();
  for(const t of rows.filter(t=>t.p!=null))assert.equal(t.adjusted,Math.min(1,t.p*rows.length));
});

test('competition scores only the same future GLO draw for three locked policies',()=>{
  const created='2030-01-01T00:00:00Z';
  const row={first65:frozenForecast(r,created),first66:snapshot66(r,created),first67:snapshot67(r,created)};
  const next={source:'glo',date:'2030-01-02',first:row.first67.models.v67.top[0]};
  for(const id of [65,66,67])row['evaluation'+id]=scoreFrozen(row['first'+id],next);
  const result=competition([row,{...row,evaluation65:null},{...row,evaluation67:null},
    {...row,evaluation67:{excluded:true}},{...row,evaluation66:{...row.evaluation66,date:'2030-01-03'}}]);
  assert.ok(result.every(t=>t.n===1));
  assert.deepEqual(result[2].hits,[1,1,1,1,1]);
});
