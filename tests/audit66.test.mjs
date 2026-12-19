import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {analyzeFirst} from '../src/first-prize.mjs';
import {createGrid,contenders,scoreFrozen} from '../src/recency65.mjs';
import {rankOf} from '../src/rank64.mjs';
import {simulate,snapshot66,thresholds,audit66} from '../src/audit66.mjs';

const archive=JSON.parse(readFileSync(new URL('../data/history.json',import.meta.url))).draws;
const draws=archive.slice(0,72);
const r=analyzeFirst(draws,draws.at(-1),{},true);

test('V6.6 blends fixed scales and leaves V6.5 selection unchanged',()=>{
  assert.equal(r.defaultId,'v65');
  assert.ok(!contenders.includes('multiScale'));
  const grid=createGrid();
  draws.forEach(d=>grid.observe(d.first));
  r.variants.multiScale.groups.forEach((row,p)=>row.forEach((v,d)=>{
    const expected=[3,24,96].reduce((a,h)=>a+grid.weights(grid.grid[h-3],p)[d],0)/3;
    assert.ok(Math.abs(v-expected)<1e-12);
  }));
  const before=analyzeFirst(draws.slice(0,-1));
  assert.equal(before.variants.multiScale.top[0].number,r.history.at(-1).primary.multiScale);
});

test('audit counts cumulative thresholds, positions and split ranks on issued draws',()=>{
  assert.deepEqual(thresholds,[1,10,100,1000,10000]);
  for(const t of r.audit.table) {
    const rows=r.history.filter(h=>h.ranks[t.id]);
    assert.equal(t.n,rows.length);
    assert.deepEqual(t.counts,thresholds.map(n=>rows.filter(h=>h.ranks[t.id].rank<=n).length));
    t.hits.forEach((n,p)=>assert.equal(n,rows.filter(h=>h.primary[t.id][p]===h.actual[p]).length));
  }
  assert.equal(r.audit.earlyLeader.early,Math.min(...r.audit.table.filter(t=>t.n===r.total).map(t=>t.early)));
});

test('simulation is reproducible, adjusts comparisons and handles missing ranks',()=>{
  const rows=Array(20).fill({rank:1000000});
  const a=simulate(rows,27,500);
  assert.deepEqual(a,simulate(rows,27,500));
  assert.equal(a.p,1);
  assert.equal(a.adjusted,1);
  assert.equal(simulate([],1),null);
  assert.ok(Math.abs(a.expectedHit-(1-.999999**20))<1e-12);
});

test('removing an exact hit recalculates later weights without that observation',()=>{
  const prefix=draws.slice(0,61);
  const synthetic=[...prefix,{...draws[61],first:analyzeFirst(prefix).variants.dynamic.top[0].number},...draws.slice(62)];
  const report=analyzeFirst(synthetic,synthetic.at(-1),{},true);
  const removed=analyzeFirst([...prefix,...draws.slice(62)],draws.at(-1),{},true);
  const h=report.audit.hits.find(h=>h.date===draws[61].date);
  assert.equal(h.retrained.n,removed.total);
  assert.equal(h.retrained.average,removed.tracker.find(t=>t.id==='dynamic').average);
});

test('2022 hit uses only preceding draws and depends on latest observation',()=>{
  const i=archive.findIndex(d=>d.date==='2022-11-01');
  const g=createGrid(),history=[];
  for(const [j,d] of archive.slice(0,i+1).entries()){
    if(j>=60){
      const {dynamic,half}=g.select();
      const rank=rankOf(dynamic,d.first);
      history.push({date:d.date,actual:d.first,primary:{},recency:{half},ranks:{dynamic:rank},
        hit:rank.rank===1?{previous:archive[j-1].first,weights:dynamic}:null});
    }
    g.observe(d.first);
  }
  const hit=audit66(archive.slice(0,i+1),history,[{id:'dynamic'}]).hits.at(-1);
  assert.equal(hit.actual,'913106');
  assert.equal(hit.half,3);
  assert.equal(hit.digits.filter(x=>x.repeat).length,5);
  assert.equal(hit.withoutLatest,'984603');
});

test('background replay saves separate V6.6 results and enforces Bangkok cutoff',async()=>{
  const worker=new Worker(new URL('../scripts/backtest66.worker.mjs',import.meta.url),{workerData:{draws,trees:{}}});
  const [{first65,first66}]=await once(worker,'message');
  assert.deepEqual(first66,snapshot66(r,first66.created));
  assert.ok(!first65.models.multiScale);
  const next={date:'2030-01-02',source:'glo',first:first66.models.multiScale.top[0]};
  const snap=snapshot66(r,'2030-01-01T16:59:59Z');
  assert.equal(scoreFrozen(snap,next).scores.multiScale.rank,1);
  assert.ok(scoreFrozen({...snap,created:'2030-01-01T17:00:00Z'},next).excluded);
});
