import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {audit74,calibration74,ids74,summarize74} from '../src/audit74.mjs';
import {scoreFrozen} from '../src/recency65.mjs';
import {scoreboard} from '../src/scoreboard.mjs';

test('V7.4 updates each position independently after its outcome',()=>{
  const rows=Array.from({length:6},()=>[.19,...Array(9).fill(.09)]);
  const tables=Object.fromEntries(ids74.map(id=>[id,rows]));
  const cal=calibration74(),a=cal.predict(tables);
  const initial=structuredClone(a.groups);
  cal.observe(a,'011111');
  const b=cal.predict(tables);
  assert.deepEqual(a.groups,initial);
  assert.ok(b.groups[0][0]>initial[0][0]);
  assert.ok(b.groups[1][0]<initial[1][0]);
  assert.ok(b.groups.every(row=>Math.abs(row.reduce((s,x)=>s+x,0)-1)<1e-12));
});
test('V7.4 rank thresholds include boundaries and count each draw once',()=>{
  const rows=[10,100,1000,10000,10001].map(rank=>({rank,mid:rank,loss:Math.log(10),
    primary:[true,false,false,false,false,false],fixed:2,spreadFixed:1,repeat:0,spreadRepeat:0}));
  const s=summarize74(rows);
  assert.deepEqual(s.counts,[1,2,3,4]);
  assert.deepEqual(s.digits,[5,0,0,0,0,0]);
});
test('V7.4 replay agrees with a forecast made before appending the final draw',()=>{
  const draws=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws.slice(0,73);
  const {first74}=audit74(draws.slice(0,-1),{},true);
  const replay=audit74(draws,{},true).first74.audit;
  const actual=draws.at(-1);
  assert.equal(first74.audit.n,2);
  assert.equal(replay.n,3);
  const snapshot={...first74,created:first74.after+'T03:00:00Z'};
  const evaluation74=scoreFrozen(snapshot,{...actual,source:'glo'});
  for(const [id,model] of Object.entries(snapshot.models)){
    const a=first74.audit.results.find(t=>t.id===id),b=replay.results.find(t=>t.id===id);
    assert.equal(Math.round(3*b.rank-2*a.rank),Math.round(evaluation74.scores[id].mid));
    const loss=model.groups.reduce((s,row,p)=>s-Math.log(row[actual.first[p]])/6,0);
    assert.ok(Math.abs(3*b.loss-2*a.loss-loss)<1e-10);
  }
  const late={...snapshot,created:actual.date+'T03:00:00Z'};
  assert.equal(scoreFrozen(late,{...actual,source:'glo'}).excluded,true);
  assert.equal(scoreboard([{after:snapshot.after,first74:snapshot,evaluation74}]).sorted.length,2);
});
