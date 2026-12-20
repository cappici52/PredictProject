import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evidence77,threshold77} from '../src/evidence77.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const {discovery,check,runs}=read('audit77');
test('V7.7 archive and 78 Holm tests cover two nonoverlapping windows',()=>{
  const draws=read('archive77');
  assert.equal(draws.length,500);
  assert.equal(runs,100000);
  assert.ok(discovery.end<check.start);
  for(const [a,segment] of [[discovery,draws.slice(0,400)],[check,draws.slice(400)]]){
    assert.equal(a.start,segment[0][0]);
    assert.equal(a.end,segment.at(-1)[0]);
    assert.equal(a.rows.length,39);
    assert.equal(a.rows.filter(r=>r.kind==='mi').length,15);
    for(let p=0;p<6;p++){
      const counts=Array(10).fill(0);
      for(const [,number] of segment)counts[number[p]]++;
      assert.deepEqual(a.rows[p*4].counts,counts);
      assert.equal(a.rows.filter(r=>r.pos.includes(p)).length,9);
    }
  }
  let expected=0;
  [...discovery.rows,...check.rows].sort((a,b)=>a.p-b.p).forEach((r,i)=>{
    expected=Math.max(expected,Math.min(1,r.p*(78-i)));
    assert.equal(r.adjusted,expected);
  });
});

const after=check.end,date='2027-01-02',actual='000000';
const groups=Array.from({length:6},()=>[.4,...Array(9).fill(.6/9)]);
const row={after,first76:{policy:'V7.6-01',after,created:'2026-12-20T12:00:00Z',
  models:{forest76:{groups,top:[actual]}}},
  evaluation76:{scores:{forest76:{rank:1}},date,actual}};
const measure=records=>evidence77(records,after).find(t=>t.id==='forest76');

test('V7.7 uses normalized joint likelihood, preserves a crossing and counts each draw once',()=>{
  const rows=evidence77([row,row],after);
  assert.equal(rows.length,24);
  assert.equal(threshold77,480);
  const first=measure([row,row]);
  assert.equal(first.n,1);
  assert.equal(first.hits,1);
  assert.ok(Math.abs(Math.exp(first.logRatio)-4096)<1e-8);
  const second=structuredClone(row);
  second.after=second.first76.after=date;
  second.first76.created='2027-01-03T00:00:00Z';
  second.evaluation76.date='2027-01-16';
  second.evaluation76.actual='111111';
  const later=measure([second,row]);
  assert.equal(later.peak,first.peak);
  assert.ok(later.passed&&later.logRatio<Math.log(threshold77));
});
test('V7.7 excludes late, prior-window and invalid records, and honors joint losses',()=>{
  const late=structuredClone(row);
  late.first76.created='2027-01-01T17:00:00Z';
  assert.equal(measure([late,{...row,after:'2025-01-01'},{...row,evaluation76:{excluded:true}}]).n,0);
  const joint={after,first75:{policy:'V7.5-01',created:row.first76.created,after,models:{chain:{top:[actual]}}},
    evaluation75:{actual,date,scores:{chain:{loss:Math.log(10)}}}};
  const t=evidence77([joint],after).find(t=>t.id==='chain');
  assert.equal(t.logRatio,0);
  assert.equal(t.n,1);
});
