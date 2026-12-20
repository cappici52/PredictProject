import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {audit74} from '../src/audit74.mjs';
import {create80,stability80,cross80,windows80} from '../src/fusion80.mjs';
import {snapshot67} from '../src/digits67.mjs';
import {scoreFrozen} from '../src/recency65.mjs';
import {matches} from '../src/bias71.mjs';
import {track79} from '../src/tracker79.mjs';

const draws=JSON.parse(readFileSync(new URL('../data/archive77.json',import.meta.url)))
  .slice(0,97).map(([date,first])=>({date,first,source:'glo'}));
const fixed=Array.from({length:6},()=>[.19,...Array(9).fill(.09)]);
function replay(d){
  const f=create80(d);
  const {report,first74}=audit74(d,{},true,(i,pool,v74)=>f.step(i,pool,v74,fixed));
  const first80=f.finish(report,first74,{models:{stack78:{groups:fixed}}});
  return {first67:snapshot67(report),first80,first81:f.diagnostics()};
}

test('V8.0 uses only complete windows and penalizes inconsistent log loss',()=>{
  assert.deepEqual(windows80,[24,48,96,192]);
  assert.equal(stability80([1]),Math.log(10));
  assert.equal(stability80(Array(192).fill(2)),2);
  assert.ok(stability80([...Array(24).fill(3),...Array(24).fill(1)])>1.5);
  assert.equal(stability80([10,...Array(192).fill(2)]),2);
});

test('V8.0 includes non-adjacent relationships and preserves row sums',()=>{
  const result=cross80(fixed,Array.from({length:50},(_,i)=>({first:i%2?'100001':'000000'})));
  assert.ok(result[5][0]>fixed[5][0]);
  assert.ok(result.every(row=>Math.abs(row.reduce((s,x)=>s+x,0)-1)<1e-12));
});

test('V8.0 replay scores the same prior forecast and keeps V6.7 separate',()=>{
  const prior=replay(draws.slice(0,-1)),next=draws.at(-1),current=replay(draws);
  const {first67,first80}=prior;
  assert.equal(prior.first81.from,draws[70].date);
  assert.equal(prior.first81.to,draws.at(-2).date);
  assert.equal(prior.first81.models.length,5);
  for(const m of prior.first81.models){
    const baseline=first80.audit.results.find(r=>r.id===m.id);
    assert.equal(m.n,first80.audit.n);
    assert.equal(m.overlap.reduce((s,x)=>s+x,0),m.n);
    assert.equal(m.digits.reduce((s,d)=>s+d.one,0),baseline.correct);
    assert.ok(Math.abs(m.digits.reduce((s,d)=>s+d.loss/6,0)-baseline.loss)<1e-10);
  }
  assert.equal(first80.choices.length,6);
  assert.equal(first80.audit.n,26);
  assert.ok(first80.weights.every(w=>w.length===3&&Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-12));
  const row={after:first80.after};
  for(const [v,f] of [[67,first67],[80,first80]]){
    row['first'+v]={...f,created:f.after+'T02:00:00Z'};
    row['evaluation'+v]=scoreFrozen(row['first'+v],next);
    for(const [id,m] of Object.entries(f.models)){
      const a=first80.audit.results.find(t=>t.id===id),b=current.first80.audit.results.find(t=>t.id===id);
      const loss=m.groups.reduce((s,g,p)=>s-Math.log(g[next.first[p]])/6,0);
      assert.ok(Math.abs(27*b.loss-26*a.loss-loss)<1e-9);
      if(v===80){
        assert.equal(m.spread.length,10);
        assert.ok(m.spread.every((x,i)=>m.spread.slice(0,i).every(y=>matches(x,y)<=3)));
      }
    }
  }
  const after='2027-01-01',date='2027-01-16';
  row.after=after;
  for(const v of [67,80]){
    row['first'+v].after=after;
    row['first'+v].created=after+'T12:00:00Z';
    row['evaluation'+v].date=date;
  }
  const models=track79({integrity:{ok:true},draws:[{date:after},{...next,date}],records:[row]});
  assert.deepEqual(models.filter(m=>m.n).map(m=>m.id),['v67','champion80','v80']);
});
