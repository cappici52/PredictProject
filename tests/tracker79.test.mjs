import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expenses79} from '../scripts/expenses79.mjs';
import {track79,simulate79,evidence79,limit79,totals79} from '../src/tracker79.mjs';

const top=Array.from({length:10},(_,i)=>String(i).padStart(6,'0'));
const after='2026-12-17',date='2027-01-02',actual='000009';
const first78={policy:'V7.8-01',after,created:'2026-12-19T12:00:00Z',models:{auto78:{top}}};
const evaluation78={date,actual,scores:{auto78:{rank:10}}};
const row={after,first78,evaluation78};
const draws=[{date:after},{date,first:actual,source:'glo'}];
const data={records:[row,row],draws,integrity:{ok:true}};
const model=d=>track79(d).find(m=>m.id==='auto78');

test('35 models, duplicate suppression, leading zeros and exact paper accounting',()=>{
  assert.equal(track79(data).length,35);
  assert.equal(model(data).n,1);
  assert.equal(model(data).hits,1);
  assert.deepEqual(simulate79(model(data),10),{cost:800,gross:6000000,net:5999200,hits:1});
  assert.deepEqual(simulate79(model(data),9),{cost:720,gross:0,net:-720,hits:0});
  assert.throws(()=>simulate79(model(data),11));
  const pending=model({...data,draws:draws.slice(0,1)});
  assert.deepEqual(pending.pending.top,top);
  assert.equal(simulate79(pending,10).cost,0);
});
test('only on-time, verified, complete forecasts against immediately following GLO draw count',()=>{
  assert.equal(track79({...data,integrity:{ok:false}}).length,0);
  for(const invalid of [
    {first78:{...first78,created:'2027-01-01T17:00:00Z'}},
    {first78:{...first78,models:{auto78:{top:Array(10).fill(actual)}}}},
    {first78:{...first78,policy:'other'}},
    {evaluation78:{...evaluation78,actual:'999999'}},
    {evaluation78:{...evaluation78,excluded:true}}
  ])assert.equal(model({...data,records:[{...row,...invalid}]}).n,0);
  assert.equal(model({...data,draws:[draws[0],{...draws[1],source:'supplement'}]}).n,0);
  assert.equal(model({...data,draws:[draws[0],{date:'2026-12-31'},draws[1]]}).n,0);
});
test('sequential evidence has mean one under uniform and keeps historical crossings',()=>{
  const p=1e-5;
  assert.ok(Math.abs(p*Math.exp(evidence79(1,1))+(1-p)*Math.exp(evidence79(1,0))-1)<1e-12);
  assert.equal(limit79,700);
  assert.equal(model(data).firstSignal,date);
  assert.equal(model({...data,draws:draws.slice(0,1)}).firstSignal,null);
  assert.ok(evidence79(100,0)<0);
});
test('real ledger separates pending costs, handles revisions, removal and broken files',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'ledger79-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=join(dir,'ledger.json'),handle=expenses79(file);
  async function request(body){
    const req={method:body?'POST':'GET',async *[Symbol.asyncIterator](){yield JSON.stringify(body);}};
    let status,value;
    await handle(req,{writeHead(n){status=n;},end(text){value=JSON.parse(text);}});
    return {status,value};
  }
  const add={op:'add',revision:0,cost:8025,date,received:null};
  assert.equal((await request()).value.entries.length,0);
  assert.equal((await request({...add,cost:-1})).status,400);
  assert.equal((await request({...add,date:'2027-02-30'})).status,400);
  assert.equal((await request(add)).status,200);
  assert.equal((await request(add)).status,409);
  assert.equal((await request({...add,revision:1})).status,422);
  const second=await request({...add,date:after,received:0,revision:1});
  assert.deepEqual(totals79(second.value.entries),{spent:16050,received:0,pending:1,net:-8025,settled:8025});
  const edit=await request({...add,op:'edit',revision:2,original:date,received:20000});
  assert.equal(totals79(edit.value.entries).net,3950);
  assert.equal((await request({op:'remove',original:date,revision:3})).value.entries.length,1);
  await writeFile(file,'bad');
  assert.equal((await request(add)).status,500);
  assert.equal(await readFile(file,'utf8'),'bad');
});
