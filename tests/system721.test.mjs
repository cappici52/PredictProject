import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {journalStore} from '../scripts/journal-store.mjs';
import {scoreboard} from '../src/scoreboard.mjs';

const a={after:'2026-01-01',created:'2026-01-02T00:00:00Z',first72:{policy:'V7.2-01',after:'2026-01-01',
  created:'2026-01-02T00:00:00Z',models:{v72:{top:['001230']},light69:{top:['001299']}}}};
async function fixture(t){
  const dir=await mkdtemp(join(tmpdir(),'lucky-pixel-test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=join(dir,'predictions.json');
  await writeFile(file,JSON.stringify([a]));
  const store=journalStore(dir);
  assert.deepEqual(await store.open(),[a]);
  return {dir,store,file};
}

test('existing records are checkpointed without changing their original contents',async t=>{
  const {dir,store}=await fixture(t);
  const status=await store.status();
  assert.ok(status.ok&&status.backup);
  assert.equal(await store.download(),JSON.stringify([a]));
  const next={after:'2026-01-16',created:'2026-01-17T01:00:00Z'};
  await store.save([next,a]);
  assert.deepEqual(await journalStore(dir).open(),[next,a]);
  assert.equal((await store.status()).initial,status.initial);
  await assert.rejects(store.save([next]),/Locked/);
  await assert.rejects(store.save([next,{...a,first72:{}}]),/Locked/);
  await assert.rejects(store.save([a,a]),/Invalid/);
});

test('tampering blocks reload and new writes, restoration retains a quarantine copy',async t=>{
  const {dir,store,file}=await fixture(t);
  await writeFile(file,'[]');
  assert.equal((await store.status()).ok,false);
  await assert.rejects(store.save([a]));
  const restart=journalStore(dir);
  await assert.rejects(restart.open());
  assert.deepEqual(await restart.restore(),[a]);
  assert.ok((await restart.status()).ok);
  const folder=join(dir,'journal-backups');
  const copy=(await readdir(folder)).find(f=>f.startsWith('quarantine-'));
  assert.equal(await readFile(join(folder,copy),'utf8'),'[]');
});

test('corrupt backup cannot replace a good live file',async t=>{
  const {dir,file,store}=await fixture(t);
  const {hash}=await store.status();
  await writeFile(join(dir,'journal-backups',hash+'.json'),'[]');
  assert.equal((await store.status()).backup,false);
  await assert.rejects(store.restore());
  assert.deepEqual(JSON.parse(await readFile(file,'utf8')),[a]);
});

test('live board counts partial matches, ties, zero padding and exact wins separately',()=>{
  const scores={v72:{},light69:{}};
  const row={...a,first70:a.first72,evaluation72:{actual:'001230',date:'2026-01-16',scores}};
  const b=scoreboard([row]);
  assert.equal(b.sorted.length,2);
  assert.deepEqual(b.sorted.map(t=>[t.rank,t.n,t.three,t.four,t.six]),[[1,1,1,1,1],[2,1,1,1,0]]);
  const tied=scoreboard([{...row,evaluation72:{actual:'001888',date:'2026-01-16',scores}}]);
  assert.ok(tied.entries[0].picks.every(p=>p.hit===3));
  assert.deepEqual(tied.sorted.map(t=>t.rank),[1,1]);
  assert.equal(b.entries[0].picks[0].hit,6);
});

test('late and pending entries never receive points or invented rankings',()=>{
  for(const evaluation72 of [null,{excluded:true}]){
    const b=scoreboard([{...a,evaluation72}]);
    assert.ok(b.sorted.every(t=>t.n===0&&t.rank===null&&t.points.length===0));
    assert.ok(b.entries[0].picks.every(p=>p.hit===null));
  }
});
