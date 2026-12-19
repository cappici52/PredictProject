import { SIX_MODEL_NAMES, sixDistributions } from './six-engine.mjs';
import {createSelector,diverse} from './selector-six.mjs';
import {adaptiveMix,compareIds,measurePool,summarize,pattern} from './prize63.mjs';
import {createV64,marginals,rankOf,rankStats} from './rank64.mjs';

export const firstNames={...SIX_MODEL_NAMES,pairs:'ความถี่คู่ติดกัน',forest:'Random Forest',xgb:'XGBoost',combined:'V6.1 · สูตรผสมรายหลัก'};
Object.assign(firstNames,{v62:'V6.2 · เลือกสูตรรายหลัก',auto:'ช่วงปีอัตโนมัติรายหลัก',cross:'ความสัมพันธ์ข้ามหลัก',years:'ความถี่ 1–20 ปี',spread:'V6.2 · กระจายเลข'});
Object.assign(firstNames,{noCross:'V6.2 · ไม่ใช้สูตรข้ามหลัก',v63:'V6.3 · ผสมปรับน้ำหนักรายหลัก'});
Object.assign(firstNames,{lagPairs:'เลขคู่งวดก่อน · 15 คู่',lagTriples:'เลขสามหลักงวดก่อน · 20 กลุ่ม',tuned:'No-Cross ปรับสัดส่วน',v64:'V6.4 · ความสัมพันธ์ในชุดสามหลัก'});
const normalize=row=>{
  const total=row.reduce((a,b)=>a+b,0);
  return row.map(v=>v/total);
};
const order=(a,b)=>b.log-a.log || a.number.localeCompare(b.number);
const digits=Array.from({length:10},(_,i)=>i);

// Each independent group contains either one digit or one two-digit pair.
// The best ten prefixes suffice because later groups have identical suffix choices.
function ranked(groups) {
  if(groups.every(g=>Math.max(...g)-Math.min(...g)<1e-12)) return [];
  let best=[{number:'',score:1,log:0}];
  for(const g of groups) {
    const choices=g.map((score,i)=>({number:String(i).padStart(Math.log10(g.length),'0'),score,log:Math.round(Math.log(score)*1e12)})).sort(order).slice(0,10);
    best=best.flatMap(prefix=>choices.map(c=>({number:prefix.number+c.number,score:prefix.score*c.score,log:prefix.log+c.log}))).sort(order).slice(0,10);
  }
  return best;
}

function models(train,context,trees) {
  const tables={};
  for(const id of Object.keys(SIX_MODEL_NAMES)) tables[id]=sixDistributions(train,id,context);
  const last=train.at(-1);
  if(last.date===context.date && last.first===context.first && last.last2===context.last2) {
    const weights=trees?.[last.date];
    if(weights?.forest && weights?.xgb) {
      tables.forest=weights.forest.map(normalize);
      tables.xgb=weights.xgb.map(normalize);
      tables.combined=tables.ensemble.map((row,j)=>row.map((v,k)=>.5*v+.25*tables.forest[j][k]+.25*tables.xgb[j][k]));
    }
  }
  tables.pairs=[0,2,4].map(j=>{
    const counts=Array(100).fill(5);
    for(const d of train) counts[Number(d.first.slice(j,j+2))]++;
    return normalize(counts);
  });
  return tables;
}

function describe(groups) {
  return {positions:marginals(groups),groups,top:ranked(groups)};
}

export function analyzeFirst(draws,context=draws.at(-1),trees={},track=false) {
  if(draws.length<61) return null;
  const stats={}, total=draws.length-60,history=[],ablation={};
  const select=createSelector();
  const mix=adaptiveMix();
  const model64=createV64();
  for(let i=30;i<draws.length;i++) {
    const train=draws.slice(0,i);
    const tables=models(train,draws[i-1],trees);
    const actual=draws[i].first;
    const {auto,cross,v62,without,picks}=select(train,draws[i-1],tables,actual);
    if(i<60) continue;
    Object.assign(tables,{auto,cross,v62,noCross:without.cross});
    tables.v63=mix(tables,actual).rows;
    Object.assign(tables,model64(train,draws[i-1],tables,actual).tables);
    const record={date:draws[i].date,actual,primary:{},pools:{},ranks:{},picks:picks.map(t=>t.id)};
    history.push(record);
    for(const id of new Set([...Object.keys(ablation),...Object.keys(without)])) {
      const rows=without[id]??v62;
      const prior=stats.v62;
      const a=ablation[id]??={id,loss:(prior?.loss??0)*6,correct:prior?.hits.reduce((a,b)=>a+b,0)??0,n:(i-60)*6};
      for(let p=0;p<6;p++){
        a.loss-=Math.log(rows[p][+actual[p]]);
        a.correct+=Number(rows[p].indexOf(Math.max(...rows[p]))===+actual[p]);
        a.n++;
      }
    }
    for(const [id,groups] of Object.entries(tables)) {
      const row=stats[id]??={id,loss:0,total:0,issued:0,exact:0,ten:0,hits:Array(6).fill(0),matched:Array(7).fill(0)};
      const width=6/groups.length;
      for(let j=0;j<groups.length;j++) row.loss-=Math.log(groups[j][Number(actual.slice(j*width,(j+1)*width))])/6;
      row.total++;
      const top=ranked(groups);
      if(!top.length) continue;
      row.issued++;
      const number=top[0].number;
      record.primary[id]=number;
      if(track) {
        const five=marginals(groups).map(row=>row.map((v,k)=>k).sort((a,b)=>row[b]-row[a]||a-b).slice(0,5));
        const hits=five.map((list,p)=>list.includes(+actual[p]));
        record.ranks[id]={...rankOf(groups,actual),hits};
      }
      if(compareIds.includes(id)) record.pools[id]=measurePool(groups,actual);
      if(id==='v62') {
        record.top=top.map(t=>t.number);
        record.spread=diverse(groups).map(t=>t.number);
      }
      let matched=0;
      for(let j=0;j<6;j++) if(number[j]===actual[j]) {row.hits[j]++;matched++;}
      row.matched[matched]++;
      if(number===actual) row.exact++;
      if(top.some(t=>t.number===actual)) row.ten++;
    }
  }
  const results=Object.values(stats).map(r=>({...r,loss:r.loss/r.total,correct:r.hits.reduce((a,b)=>a+b,0)})).sort((a,b)=>a.loss-b.loss);
  const tables=models(draws,context,trees);
  const {auto,cross,v62,picks,without}=select(draws,context,tables);
  Object.assign(tables,{auto,cross,v62,noCross:without.cross});
  const {rows,weights}=mix(tables);
  tables.v63=rows;
  const current=model64(draws,context,tables);
  Object.assign(tables,current.tables);
  const tracker=track?results.map(t=>rankStats(history,t.id,results.length)).filter(Boolean).sort((a,b)=>a.average-b.average):[];
  const variants=Object.fromEntries(Object.entries(tables).map(([id,g])=>[id,describe(g)]));
  variants.v62.spread=diverse(v62);
  const counts=Array.from({length:6},(_,p)=>digits.map(k=>draws.filter(d=>Number(d.first[p])===k).length));
  const summaries=Object.fromEntries(compareIds.map(id=>[id,summarize(history,id)]));
  const patterns=draws.map(d=>pattern(d.first));
  return {variants,results,total,counts,weights,summaries,patterns,tracker,shares:current.shares,from:draws[60].date,to:draws.at(-1).date,
    history,picks,spreadHits:history.filter(r=>r.spread?.includes(r.actual)).length,
    ablation:Object.values(ablation).map(a=>({...a,loss:a.loss/a.n})),defaultId:'v64'};
}
