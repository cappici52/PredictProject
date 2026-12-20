import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnostics81,digitOrder81} from '../src/diagnostics81.mjs';

test('V8.1 separates ranks 3 and 4 and counts leading zero repeats',()=>{
  const row=Array(10).fill(.1);
  assert.deepEqual(digitOrder81(row).slice(0,3),[0,1,2]);
  const audit=diagnostics81();
  audit.observe('a',Array(6).fill(row),'023789','003444','2025-01-01');
  const [m]=audit.report('2025-01-01','2025-01-01').models;
  assert.equal(m.overlap[2],1);
  assert.equal(m.actualOverlap[2],1);
  assert.equal(m.digits[0].repeatHit,1);
  assert.equal(m.digits[1].repeatHit,0);
  assert.deepEqual(m.digits.map(d=>d.three),[1,1,0,0,0,0]);
  assert.deepEqual(m.digits.map(d=>d.tail),[0,0,0,1,1,1]);
  assert.equal(m.digits[0].worst,null);
  assert.equal(m.digits[5].worst.rank,10);
});

test('V8.1 records lowest-weight miss and averages loss over all draws',()=>{
  const audit=diagnostics81();
  const groups=Array(6).fill([.2,.08,...Array(8).fill(.09)]);
  for(const [i,d] of ['1','0','9'].entries())audit.observe('a',groups,d.repeat(6),'111111','day'+i);
  const d=audit.report('day0','day2').models[0].digits[0];
  assert.equal(d.worst.date,'day0');
  assert.equal(d.worst.weight,.08);
  assert.ok(Math.abs(d.loss+Math.log(.08*.2*.09)/3)<1e-12);
});
