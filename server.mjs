import {cutoff82} from './src/lag82.mjs';
import http from 'node:http';
import { readFile, writeFile, rename, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname, sep } from 'node:path';
import { validDraw, windowDraws, validateModels, scores, rank } from './src/engine.mjs';
import { forecast } from './src/forecast.mjs';
import { analyzeTwo } from './src/two-v3.mjs';
import { analyzeV4 } from './src/v4.mjs';
import { analyzeV5 } from './src/v5.mjs';
import { loadTrees } from './scripts/load-trees.mjs';
import { Worker } from 'node:worker_threads';
import { scoreFrozen } from './src/recency65.mjs';
import { audit70 } from './src/research70.mjs';
import {journalStore} from './scripts/journal-store.mjs';
import {expenses79} from './scripts/expenses79.mjs';
import {evaluate75} from './src/joint75.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const ledger79=expenses79(resolve(root,'data/expenses79.json'));
const seed = JSON.parse(await readFile(resolve(root,'data/history.json'),'utf8'));
let state = { draws:seed.draws, lastSuccess:seed.fetchedAt, lastAttempt:null, error:null, syncing:false };
let rejectedCache;
try {
  const saved=JSON.parse(await readFile(resolve(root,'data/cache.json'),'utf8'));
  const audit=audit70(saved.draws);
  if(audit.total&&!audit.invalid.length&&!audit.duplicates.length)
    state={...state,...saved,draws:saved.draws.sort((a,b)=>a.date.localeCompare(b.date)),syncing:false};
  else rejectedCache=audit;
} catch(error) {
  if(error.code!=='ENOENT')rejectedCache={invalid:[],duplicates:[],unreadable:true};
}
let inFlight;
let trees={}, treeStatus='loading', treeKey='';
let firstTrees={},firstStatus='loading',firstKey='';
async function prepareFirst() {
  const key=JSON.stringify(state.draws.map(d=>[d.date,d.first,d.last2]));
  if(firstKey===key) return;
  firstStatus='loading';
  firstTrees={};
  try {
    firstTrees=await loadTrees(state.draws,true);
    firstKey=key;
    firstStatus='ready';
  } catch(error) {
    firstStatus='unavailable';
    console.error('First-prize trees unavailable:',error.message);
  }
}
async function prepareTrees() {
  const key=JSON.stringify(state.draws.map(d=>[d.date,d.first,d.last2]));
  if(treeKey===key) return;
  treeStatus='loading';
  trees={};
  try {
    trees=await loadTrees(state.draws);
    treeKey=key;
    treeStatus='ready';
  } catch(error) {
    treeStatus='unavailable';
    console.error('V5 tree models unavailable:',error.message);
  }
}
const store=journalStore(resolve(root,'data'));
let journal=[], journalError=null;
let restoring=false;
const bangkokDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'});
async function loadJournal() {
  journal=await store.open();
}
try { await loadJournal(); } catch { journalError='อ่านประวัติไม่ได้ กรุณาตรวจไฟล์ data/predictions.json'; }

async function recordForecast(latest) {
  try {
    if(journalError||!(await store.status()).ok) await loadJournal();
    journalError=null;
    if(latest.date!==state.draws.at(-1)?.date) return;
    const prior=journal.find(row=>row.after===latest.date);
    const needs75=state.draws.length>=72&&!prior?.first75;
    const needs76=state.draws.length>=73&&!prior?.first76;
    const needs78=state.draws.length>=73&&!prior?.first78;
    const needs82=firstStatus==='ready'&&(!prior?.first82||!prior?.first83)&&state.draws[71]?.date<cutoff82&&latest.date>=cutoff82;
    const needs80=state.draws.length>=73&&firstStatus==='ready'&&(!prior?.first80||!prior?.first81);
    const onlyRecent=!!(prior?.first74 || (prior?.first72&&(state.draws.length<72||firstStatus!=='ready')) ||
      (prior?.first71&&state.draws.length<71));
    if(onlyRecent&&!needs75&&!needs76&&!needs78&&!needs80&&!needs82)return;
    const snapshots=await new Promise((resolve,reject)=>{
      const worker=new Worker(new URL('./scripts/backtest66.worker.mjs',import.meta.url),
        {workerData:{draws:state.draws,trees:firstTrees,onlyRecent,needs75,needs76,needs78,needs80,needs82}});
      worker.once('message',resolve);
      worker.once('error',reject);
      worker.once('exit',code=>{if(code) reject(Error('Backtest worker '+code));});
    });
    const first64=prior?.first64??snapshots.first64;
    const first65=prior?.first65??snapshots.first65;
    const first66=prior?.first66??snapshots.first66;
    const first67=prior?.first67??snapshots.first67;
    const first68=prior?.first68??snapshots.first68;
    const first69=prior?.first69??snapshots.first69;
    const first70=prior?.first70??snapshots.first70;
    const first71=prior?.first71??snapshots.first71;
    const first72=prior?.first72??snapshots.first72;
    const first74=prior?.first74??snapshots.first74;
    const first75=prior?.first75??snapshots.first75;
    const first76=prior?.first76??snapshots.first76;
    const first78=prior?.first78??snapshots.first78;
    const first80=prior?.first80??snapshots.first80;
    const first83=prior?.first83??snapshots.first83;
    const first82=prior?.first82??snapshots.first82;
    const first81=prior?.first81??snapshots.first81;
    if(prior) {
      if(prior.first72){
        if(snapshots.first74||snapshots.first75||snapshots.first76||snapshots.first78||snapshots.first80||snapshots.first82)
          await saveJournal(journal.map(row=>row===prior?{...row,first74,first75,first76,first78,first80,first81,first82,first83}:row));
      }else if(first71) await saveJournal(journal.map(row=>row===prior?{...row,first64,first65,first66,first67,first68,first69,first70,first71,first72,first74,first75,first76,first78,first80,first81,first82,first83}:row));
      return;
    }
    const draws=windowDraws(state.draws,20,new Date(latest.date+'T12:00:00+07:00'));
    const report=forecast(draws,latest,20);
    if(!report) return;
    const snapshot=({chosen,numbers,blend})=>({chosen,numbers,blend});
    const v4=analyzeV4(draws,latest);
    const result=analyzeV5(state.draws,latest,trees);
    const v1=rank(scores(draws,validateModels(draws).chosen)).slice(0,10).map(row=>row.number);
    const v5=result && {groups:{...result.groups,v1,v2:report.two.blend,v3:analyzeTwo(draws,latest).top.map(t=>t.number),
      final:v4?.top.map(t=>t.number)??[]},short:result.short,wide:result.wide,
      top2:result.top2,top10:result.top10,count:state.draws.length};
    const entry={after:latest.date,created:new Date().toISOString(),years:20,count:draws.length,v5,first64,first65,first66,first67,first68,first69,first70,first71,first72,first74,first75,first76,first78,first80,first81,first82,first83,
      two:snapshot(report.two),six:snapshot(report.six),
      v3:v5?.groups.v3??analyzeTwo(draws,latest).top.map(item=>item.number),
      v4:v4 && {year:v4.year,total:v4.total,numbers:v4.top.map(item=>item.number)}};
    await saveJournal([entry,...journal]);
  } catch { journalError='อ่านหรือบันทึกประวัติไม่ได้ ระบบจะลองใหม่เมื่อเชื่อมต่อ GLO ครั้งถัดไป'; }
}
async function saveJournal(next) {
  await store.save(next);
  journal=next;
}
async function publicData() {
  const integrity=await store.status().catch(()=>({ok:false,backup:false}));
  const records=(integrity.ok?journal:[]).map(row=>{
    const next=state.draws.find(d=>d.date>row.after);
    const excluded=!!next && next.date<=bangkokDay.format(new Date(row.created));
    const firstExcluded=!!(next && row.firstV6 && next.date<=bangkokDay.format(new Date(row.firstV6.created)));
    const excluded62=!!(next && row.first62 && next.date<=bangkokDay.format(new Date(row.first62.created)));
    const excluded63=!!(next && row.first63 && next.date<=bangkokDay.format(new Date(row.first63.created)));
    const excluded64=!!(next && row.first64 && next.date<=bangkokDay.format(new Date(row.first64.created)));
    const evaluation65=row.first65?scoreFrozen(row.first65,next):null;
    const evaluation66=row.first66?scoreFrozen(row.first66,next):null;
    const evaluation67=row.first67?scoreFrozen(row.first67,next):null;
    const evaluation68=row.first68?scoreFrozen(row.first68,next):null;
    const evaluation69=row.first69?scoreFrozen(row.first69,next):null;
    const evaluation70=row.first70?scoreFrozen(row.first70,next):null;
    const evaluation71=row.first71?scoreFrozen(row.first71,next):null;
    const evaluation72=row.first72?scoreFrozen(row.first72,next):null;
    const evaluation74=row.first74?scoreFrozen(row.first74,next):null;
    const evaluation75=evaluate75(row.first75,next);
    const evaluation76=row.first76?scoreFrozen(row.first76,next):null;
    const evaluation78=row.first78?scoreFrozen(row.first78,next):null;
    const evaluation82=row.first82?scoreFrozen(row.first82,next):null;
    const evaluation80=row.first80?scoreFrozen(row.first80,next):null;
    const first75=row.first75&&{...row.first75,models:Object.fromEntries(
      Object.entries(row.first75.models).map(([id,{top,spread,through}])=>[id,{top,spread,through}]))};
    return {...row,first75,evaluation65,evaluation66,evaluation67,evaluation68,evaluation69,evaluation70,evaluation71,evaluation72,evaluation74,evaluation75,evaluation76,evaluation78,evaluation80,evaluation82,excluded,firstExcluded,excluded62,excluded63,excluded64,actual:!excluded && next?.source==='glo'?next:null};
  });
  return JSON.stringify({...state,rejectedCache,records,integrity,journalError,trees,treeStatus,firstStatus});
}
const HOST = '127.0.0.1';
const PORT = Number(process.argv.includes('--startup')?5174:process.env.PORT || 5173);
async function glo(path,body={}) {
  const response=await fetch(`https://www.glo.or.th${path}`,{method:'POST',headers:{'content-type':'application/json','accept':'application/json','user-agent':'Mozilla/5.0 LuckyPixel/1.0'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  if(!response.ok) throw new Error(`GLO HTTP ${response.status}`);
  const payload=await response.json();
  if(!payload.status || payload.statusCode!==200 || !payload.response) throw new Error('GLO ไม่ส่งผลรางวัลที่สมบูรณ์');
  return payload.response;
}
async function save() {
  const path=resolve(root,'data/cache.json');
  if(rejectedCache&&!rejectedCache.backup){
    const backup='cache-rejected-'+Date.now()+'.json';
    await copyFile(path,resolve(root,'data',backup));
    rejectedCache.backup=backup;
  }
  await writeFile(path+'.tmp',JSON.stringify({...state,syncing:false}));
  await rename(path+'.tmp',path);
}
function normalize(row,full=false) {
  const number = key => full ? row.data?.[key]?.number?.[0]?.value : row.data?.[key]?.[0];
  const draw={date:row.date,first:number('first'),last2:number('last2'),source:'glo',sourceUrl:'https://www.glo.or.th'};
  if(!validDraw(draw)||typeof draw.first!=='string'||typeof draw.last2!=='string'||draw.date>bangkokDay.format(new Date())) throw new Error('รูปแบบผลรางวัล GLO ไม่ครบหรือยังไม่ยืนยัน');
  return draw;
}
async function refresh() {
  if(restoring)return;
  if(inFlight) return inFlight;
  inFlight=(async()=>{
    state.syncing=true; state.lastAttempt=new Date().toISOString();
    try {
      const latest=normalize(await glo('/api/lottery/getLatestLottery'),true);
      const existingNewest=state.draws.at(-1)?.date;
      const merged=new Map(state.draws.map(d=>[d.date,d]));
      // Backfill missed draws after extended downtime. Bounded and throttled.
      if(latest.date!==existingNewest) {
        const received=new Set();
        for(let page=1;page<=50;page++) {
          const archive=await glo('/api/lottery/getLotteryResultByPage',{page});
          const rows=archive.lottery || [];
          for(const row of rows) {
            const draw=normalize(row);
            if(received.has(draw.date))throw Error('GLO ส่งวันที่ซ้ำ '+draw.date);
            received.add(draw.date);
            merged.set(draw.date,draw);
          }
          if(!rows.length || rows.some(d=>d.date<=existingNewest) || page*12>=archive.total) break;
          await new Promise(done=>setTimeout(done,350));
        }
      }
      merged.set(latest.date,latest);
      state.draws=[...merged.values()].sort((a,b)=>a.date.localeCompare(b.date));
      state.lastSuccess=new Date().toISOString(); state.error=null;
      await save();
      await Promise.all([prepareTrees(),prepareFirst()]);
      await recordForecast(latest);
    } catch(error) { state.error=`เชื่อมต่อ GLO ไม่สำเร็จ — ใช้ข้อมูลที่บันทึกไว้ (${error.message})`; }
    finally {
      if(firstStatus==='loading') await prepareFirst();
      if(treeStatus==='loading') await prepareTrees();
      state.syncing=false; inFlight=null;
    }
  })();
  return inFlight;
}
const production=process.argv.includes('--production');
const vite = production ? null : await (await import('vite')).createServer({root,server:{middlewareMode:true},appType:'spa'});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,`http://${HOST}:${PORT}`);
    if(url.pathname.startsWith('/api/journal/')){
      const allowed=[HOST+':'+PORT,'localhost:'+PORT];
      if(!allowed.includes(req.headers.host)||req.headers['x-lucky-pixel']!=='journal'||
        (req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)){
        res.writeHead(403);res.end();return;
      }
      if(url.pathname==='/api/journal/expenses'){
        await ledger79(req,res);
        return;
      }
      if(url.pathname==='/api/journal/backup'&&req.method==='GET'){
        const raw=await store.download();
        res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
        res.end(raw);return;
      }
      if(url.pathname==='/api/journal/restore'&&req.method==='POST'){
        if(restoring||state.syncing){res.writeHead(409);res.end();return;}
        restoring=true;
        try{
          journal=await store.restore();
          journalError=null;
          res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
          res.end(await publicData());
        }finally{restoring=false;}
        return;
      }
    }
    if(url.pathname==='/api/first-trees' && req.method==='GET') {
      res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
      res.end(JSON.stringify(firstTrees)); return;
    }
    if(url.pathname==='/api/data' && req.method==='GET') {
      const response=await publicData();
      res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}); res.end(response); return;
    }
    if(url.pathname==='/api/refresh' && req.method==='POST') {
      if(req.headers.origin && req.headers.origin!==`http://${HOST}:${PORT}` && req.headers.origin!==`http://localhost:${PORT}`) {res.writeHead(403);res.end();return;}
      // Shared cooldown applies to both manual and periodic checks.
      if(!state.lastAttempt || Date.now()-Date.parse(state.lastAttempt)>=60000) await refresh();
      else if(inFlight) await inFlight;
      const response=await publicData();
      res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(response);return;
    }
    if(url.pathname.startsWith('/api/')) {res.writeHead(404);res.end('Not found');return;}
    if(vite) {vite.middlewares(req,res);return;}
    const base=resolve(root,'dist');
    let path=resolve(base,'.'+decodeURIComponent(url.pathname));
    if(path!==base && !path.startsWith(base+sep)) {res.writeHead(403);res.end();return;}
    if(url.pathname==='/' || !extname(path)) path=resolve(base,'index.html');
    try {const content=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)] || 'application/octet-stream'});res.end(content);} catch {res.writeHead(404);res.end('Not found');}
  } catch {res.writeHead(500,{'content-type':'application/json'});res.end(JSON.stringify({error:'ไม่สามารถประมวลผลคำขอได้'}));}
});
server.listen(PORT,HOST,()=>{console.log(`Lucky Pixel ready at http://${HOST}:${PORT}`);void refresh();});
const timer=setInterval(()=>void refresh(),120000);
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>{clearInterval(timer);server.close();void vite?.close();process.exit(0);});
