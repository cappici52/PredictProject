import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {create68,describe68,snapshot68,shared68,versions} from '../src/ensemble68.mjs';
import {snapshot67} from '../src/digits67.mjs';
import {snapshot66} from '../src/audit66.mjs';
import {frozenForecast,scoreFrozen} from '../src/recency65.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,75);
const r=analyzeFirst(draws,draws.at(-1),{},true);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
const sum=a=>a.reduce((s,x)=>s+x,0);

test('fixed pre-draw policy matches prefix weights, all three lists and rank',()=>{
  const prior=analyzeFirst(draws.slice(0,-1));
  const h=r.history.at(-1);
  assert.equal(r.defaultId,'v65');
  assert.deepEqual(h.weights68,prior.lab68.weights);
  assert.equal(h.primary.v68,prior.variants.v68.top[0].number);
  for(const [id,list] of Object.entries(prior.lab68.lists)){
    assert.deepEqual(list.map(x=>x.number),h.sets68[id]);
    assert.equal(new Set(h.sets68[id]).size,10);
    assert.equal(list[0].number,h.primary.v68);
  }
  assert.deepEqual(r.variants.v68.top,r.lab68.lists.score);
});

test('weights adapt by position, renormalize missing experts and remove one at a time',()=>{
  const c=create68();
  const rows=d=>Array.from({length:6},()=>Array.from({length:10},(_,i)=>i===d ? .55 : .05));
  const tables={dynamic:rows(1),multiScale:rows(2),transition1:rows(3),forest:rows(4),xgb:rows(5)};
  const pred=c.predict(tables);
  close(pred.weights[0].dynamic,.2);
  close(pred.blend('dynamic')[0][1],.05);
  c.observe(pred,{...tables,v65:pred.rows,v67:pred.rows,v68:pred.rows},'121212',{date:'2020-01-01',ranks:{}},{});
  delete tables.forest;
  const next=c.predict(tables);
  assert.ok(next.weights[0].dynamic>next.weights[0].multiScale);
  assert.ok(next.weights[1].dynamic<next.weights[1].multiScale);
  for(const w of next.weights){close(sum(Object.values(w)),1);assert.equal(w.forest,undefined);}
  for(const row of next.rows)close(sum(row),1);
});

test('15 position pairs and patterns preserve leading zeroes and distinguish runs',()=>{
  const t=describe68(['001234','987654','990909','909090'].map(first=>({first})));
  assert.equal(t.pairs.length,15);
  for(const p of t.pairs){assert.equal(sum(p.counts),4);close(sum(p.expected),4);}
  assert.equal(t.pairs[0].counts[0],1);
  assert.equal(t.run,2);
  assert.equal(t.adjacent,2);
  assert.equal(t.sums[10],1);
  assert.equal(sum(t.odd),4);
});

test('calibration, strategies, missing trees and block metrics match replay',()=>{
  const {confidence,strategies,ablations,blocks}=r.lab68;
  const v=r.results.find(x=>x.id==='v68');
  assert.deepEqual(confidence.map(x=>x.hits),v.hits);
  assert.equal(strategies.score.ten,v.ten);
  assert.equal(strategies.all.coverage,r.total*60);
  assert.equal(ablations.find(x=>x.id==='xgb').without,null);
  for(const id of versions){
    const b=blocks[0].models[id];
    close(b.rank,r.tracker.find(t=>t.id===id).average);
    close(b.loss,r.results.find(t=>t.id===id).loss);
    assert.equal(b.ten,r.results.find(t=>t.id===id).ten);
  }
});

test('prospective results require four matching locked policies before the draw',()=>{
  const row={after:r.to};
  const next={date:'2030-01-02',source:'glo',first:r.variants.v68.top[0].number};
  [frozenForecast,snapshot66,snapshot67,snapshot68].forEach((fn,i)=>{
    const f=fn(r,'2030-01-01T16:59:59Z');
    row['first'+(65+i)]=f;
    row['evaluation'+(65+i)]=scoreFrozen(f,next);
  });
  const matches=shared68([row,{...row,evaluation68:null},{...row,evaluation65:null},
    {...row,evaluation66:{excluded:true}},{...row,evaluation67:{...row.evaluation67,actual:'invalid'}}]);
  assert.equal(matches.length,1);
  assert.equal(matches[0][3].rank,1);
  assert.deepEqual(row.first68.lists.score,row.first68.models.v68.top);
});
