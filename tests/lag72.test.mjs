import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {blind72,create72,delays,fair72,rivals,shares72,snapshot72,spread72,variants72} from '../src/lag72.mjs';
import {scoreFrozen} from '../src/recency65.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,97);
const r=analyzeFirst(draws,draws.at(-1),{},true);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);

test('lag one exactly reproduces prior V7.0 including its posterior',()=>{
  const prior=analyzeFirst(draws.slice(0,-1));
  assert.deepEqual(r.variants.v72.groups,prior.variants.v70.groups);
  const changed=[...draws.slice(0,-1),{...draws.at(-1),first:'999999',last2:'99'}];
  const other=analyzeFirst(changed);
  assert.deepEqual(other.variants.v72,r.variants.v72);
  assert.deepEqual(other.variants.mix72,r.variants.mix72);
  for(const id of variants72)assert.equal(prior.variants[id].top[0].number,r.history.at(-1).primary[id]);
  assert.deepEqual(prior.lab72.picks,r.history.at(-1).picks72);
});

test('all five source delays use only prior rows and warm-up is locked',()=>{
  const model=create72(),rows=[];
  for(let i=0;i<36;i++){
    const p=model.predict();
    if(i<10)assert.equal(p,null);
    else {
      if(i<34)assert.deepEqual(p.picks,Array(6).fill(1));
      assert.deepEqual(p.sources,delays.map(k=>rows[i-k]));
      for(const row of p.tables.mix72)close(row.reduce((s,x)=>s+x),1);
    }
    const current=Array.from({length:6},()=>Array.from({length:10},(_,d)=>d===i%10 ? .55 : .05));
    model.observe(current,p,String((i+8)%10).repeat(6));
    rows.push(current);
  }
  assert.deepEqual(model.predict().picks,Array(6).fill(2));
});

test('positive correlation reduces duplicate votes and tolerates flat inputs',()=>{
  const x=[.55,...Array(9).fill(.05)];
  const shares=shares72([x,x,x.slice().reverse(),Array(10).fill(.1)]);
  close(shares[0],shares[1]);
  assert.ok(shares[0]<shares[2]);
  close(shares.reduce((s,v)=>s+v),1);
});

test('common window starts after ten warm-up forecasts and caps at 430',()=>{
  assert.equal(r.lab72.from,draws[70].date);
  assert.equal(r.lab72.n,27);
  assert.deepEqual(r.lab72.results.map(t=>t.id),rivals);
  for(const t of r.lab72.results){
    const sample=r.history.slice(10);
    close(t.rank,sample.reduce((s,h)=>s+h.ranks[t.id].mid,0)/sample.length);
    assert.equal(t.ten,sample.filter(h=>h.ranks[t.id].rank<=10).length);
    t.digits.forEach((d,p)=>assert.equal(d.hits,sample.filter(h=>h.primary[t.id][p]===h.actual[p]).length));
  }
  const h=Array.from({length:440},(_,i)=>({...r.history.at(-1),date:String(i)}));
  const f=fair72(h,r.lab72);
  assert.equal(f.n,430);
  assert.equal(f.from,'10');
  assert.equal(f.to,'439');
});

test('diversified sets retain leader, score floor and ten unique numbers',()=>{
  for(const id of rivals){
    const {hundred}=r.variants[id],list=spread72(hundred);
    assert.equal(list[0],hundred[0]);
    assert.equal(new Set(list.map(x=>x.number)).size,10);
    assert.ok(list.every(x=>x.score>=.95*hundred[9].score));
  }
});

test('prospective comparison rejects late, incomplete and duplicated dates and keeps first 24',()=>{
  const f=snapshot72(r,'2030-01-01T16:00:00Z');
  const next={date:'2030-01-02',source:'glo',first:f.models.v72.top[0]};
  const row={after:f.after,first72:f,evaluation72:scoreFrozen(f,next)};
  const late=scoreFrozen({...f,created:'2030-01-01T17:00:00Z'},next);
  assert.equal(blind72([row,row,{...row,evaluation72:null},{...row,evaluation72:late}]).n,1);
  assert.equal(blind72([{...row,evaluation72:{scores:{}}}]).n,0);
  assert.equal(blind72([{...row,evaluation72:scoreFrozen(f,{...next,source:'archive'})}]).n,0);
  const rows=Array.from({length:25},(_,i)=>({...row,evaluation72:{...row.evaluation72,date:String(i)}}));
  const b=blind72(rows);
  assert.equal(b.n,24);
  assert.equal(b.results.find(t=>t.id==='v72').ten,24);
});
