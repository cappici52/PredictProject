import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeFirst} from '../src/first-prize.mjs';
import {fixedPositions,gaps,histogram,independent71,lags,matches,snapshot71,spread71} from '../src/bias71.mjs';
import {scoreFrozen} from '../src/recency65.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,82);
const r=analyzeFirst(draws,draws.at(-1),{},true);
const sum=a=>a.reduce((x,y)=>x+y,0);

test('same-position matching and cluster counts reproduce the reported example',()=>{
  const list='605204 602204 605604 602604 605304 607204 603204 601204 605704 602304'.split(' ');
  assert.equal(matches(list[0],'605203'),5);
  assert.equal(fixedPositions(list),4);
  assert.equal(matches('000000','000001'),5);
  assert.deepEqual(histogram(list,'605203'),[0,0,0,2,7,1,0]);
  assert.equal(gaps([[.501,.499]])[0].weak,true);
  assert.equal(gaps([[.51,.49]])[0].weak,false);
});

test('age bands are disjoint and leave the specified suffix out entirely',()=>{
  const many=Array.from({length:201},(_,i)=>({first:i<104?'000000':i<176?'111111':i<200?'222222':'999999'}));
  const {groups,bands}=independent71(many);
  assert.deepEqual(bands.map(b=>b.n),[24,72,104]);
  assert.ok(Math.abs(sum(bands.map(b=>b.weight))-1)<1e-12);
  for(const row of groups){
    assert.ok(Math.abs(sum(row)-1)<1e-12);
    assert.equal(row[9],.05);
    assert.equal(row[0],row[1]);
  }
  for(const k of lags.slice(1))assert.deepEqual(independent71(many,k),independent71(many.slice(0,-k),0));
});

test('lag replay compares actual preceding forecasts on exactly matched dates',()=>{
  const {base,newModel,actual,paired}=r.lab71;
  assert.equal(sum(actual),r.total);
  for(const [i,k] of lags.entries()){
    assert.equal(base[i].n,r.total-k);
    assert.equal(paired[i].n,base[i].n);
    assert.equal(newModel[i].n,r.total);
    assert.equal(sum(newModel[i].all),10*r.total);
    assert.equal(paired[i].rank,sum(r.history.slice(k).map(h=>h.ranks.v70.mid))/(r.total-k));
    if(k)assert.equal(r.lab71.latest70[i],r.history.at(-k).primary.v70);
    assert.equal(base[i].ten,r.history.slice(k).filter((h,j)=>r.history[j].top70.v70.includes(h.actual)).length);
  }
  assert.equal(r.lab71.newModel[1].rank,r.tracker.find(t=>t.id==='v71').average);
  assert.equal(r.lab71.base[0].rank,r.tracker.find(t=>t.id==='v70').average);
  assert.equal(r.defaultId,'v65');
});

test('spread selects farthest first, stays in best hundred and matches prefix',()=>{
  assert.equal(spread71(['000000','000001','112233'].map(number=>({number})))[1].number,'112233');
  const v=r.variants.v71;
  assert.equal(v.spread[0].number,v.top[0].number);
  assert.equal(new Set(v.spread.map(t=>t.number)).size,10);
  assert.ok(v.spread.every(t=>v.hundred.includes(t)));
  const prior=analyzeFirst(draws.slice(0,-1));
  assert.deepEqual(prior.variants.v71.spread.map(t=>t.number),r.history.at(-1).spread71);
  assert.equal(r.lab71.spread.ten,r.history.filter(h=>h.spread71.includes(h.actual)).length);
});

test('short history with no lagged V7.0 prediction is not scored',()=>{
  const a=analyzeFirst(draws.slice(0,61));
  assert.equal(a.lab71.base[1],null);
  assert.equal(a.lab71.newModel[1].n,1);
});

test('frozen original and alternative forecasts use the same GLO cutoff',()=>{
  const snapshot=JSON.parse(JSON.stringify(snapshot71(r,'2030-01-01T16:59:59Z')));
  assert.equal(snapshot.spread.length,10);
  const next={date:'2030-01-02',first:snapshot.models.v71.top[0],source:'glo'};
  const scores=scoreFrozen(snapshot,next).scores;
  assert.equal(scores.v71.rank,1);
  assert.ok(scores.v70.rank>=1);
  assert.ok(scoreFrozen({...snapshot,created:'2030-01-01T17:00:00Z'},next).excluded);
});
