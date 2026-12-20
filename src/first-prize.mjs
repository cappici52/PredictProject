import { SIX_MODEL_NAMES, sixDistributions } from './six-engine.mjs';
import {createSelector,diverse} from './selector-six.mjs';
import {adaptiveMix,compareIds,measurePool,summarize,pattern} from './prize63.mjs';
import {createV64,marginals,rankOf,rankStats} from './rank64.mjs';
import {createV65} from './recency65.mjs';
import {audit66} from './audit66.mjs';
import {createContest,transitions,variedTen} from './digits67.mjs';
import {create68,describe68,lists68} from './ensemble68.mjs';
import {create69,locked} from './stability69.mjs';
import {audit70,bayes70,regime70,entrants,championship70} from './research70.mjs';
import {audit71,independent71,lags,spread71} from './bias71.mjs';
import {create72,measure72,fair72,variants72,spread72} from './lag72.mjs';

export const firstNames={...SIX_MODEL_NAMES,pairs:'ความถี่คู่ติดกัน',forest:'Random Forest',xgb:'XGBoost',combined:'V6.1 · สูตรผสมรายหลัก'};
Object.assign(firstNames,{v62:'V6.2 · เลือกสูตรรายหลัก',auto:'ช่วงปีอัตโนมัติรายหลัก',cross:'ความสัมพันธ์ข้ามหลัก',years:'ความถี่ 1–20 ปี',spread:'V6.2 · กระจายเลข'});
Object.assign(firstNames,{noCross:'V6.2 · ไม่ใช้สูตรข้ามหลัก',v63:'V6.3 · ผสมปรับน้ำหนักรายหลัก'});
Object.assign(firstNames,{lagPairs:'เลขคู่งวดก่อน · 15 คู่',lagTriples:'เลขสามหลักงวดก่อน · 20 กลุ่ม',tuned:'No-Cross ปรับสัดส่วน',v64:'V6.4 · ความสัมพันธ์ในชุดสามหลัก'});
Object.assign(firstNames,{dynamic:'ครึ่งชีวิตอัตโนมัติ',byDigit:'ครึ่งชีวิตแยกรายหลัก',hybrid:'สูตรผสม 40/35/25',v65:'V6.5 · เลือกจากอันดับและ Log loss'});
firstNames.multiScale='V6.6 · ผสม 3 ระยะ';
firstNames.v67='V6.7 · แชมป์รายหลัก';
firstNames.v82='V8.2 · ลดอิทธิพลงวดล่าสุด';
firstNames.champion80='V8.0 · แชมป์สม่ำเสมอ';
firstNames.v80='V8.0 · Champion Fusion';
firstNames.v68='V6.8 · ผสมปรับน้ำหนัก 5 สูตร';
Object.assign(firstNames,{stable67:'V6.7 Enhanced · เน้นความสม่ำเสมอ',light69:'V6.9 · ผสมสามสูตร',v69:'V6.9 · เลือกรายหลัก'});
firstNames.v70='V7.0 · เฉลี่ยแบบเบย์';
firstNames.v73='V7.3 · รวม 7 สูตร';
firstNames.v74='V7.4 · ปรับน้ำหนักตามผลรายหลัก';
Object.assign(firstNames,{auto78:'เลือกสูตรอัตโนมัติ',stack78:'ผสมหลายโมเดล',window78:'เลือกช่วงย้อนหลัง',
  genetic78:'ค้นหาน้ำหนักแบบพันธุกรรม',bayes78:'ค้นหาพารามิเตอร์แบบเบย์',neural78:'โครงข่ายประสาท',select78:'คัดตัวแปร'});
Object.assign(firstNames,{forest76:'Random Forest',boost76:'XGBoost',markov76:'Markov 2 ขั้น',
  bayes76:'เบย์รายหลัก',pattern76:'เทียบงวดคล้ายกัน',anomaly76:'ความถี่ผิดปกติ'});
firstNames.v71='V7.1 · เว้นงวดล่าสุดและแบ่งช่วงไม่ซ้ำ';
Object.assign(firstNames,{v72:'V7.2 · เบย์เว้นหนึ่งงวด',digit72:'V7.2 · เว้นแยกรายหลัก',mix72:'V7.2 · ผสมห้าช่วง'});
const normalize=row=>{
  const total=row.reduce((a,b)=>a+b,0);
  return row.map(v=>v/total);
};
const order=(a,b)=>b.log-a.log || a.number.localeCompare(b.number);
const digits=Array.from({length:10},(_,i)=>i);

// Keep only the best prefixes because every prefix has the same suffix choices.
export function ranked(groups,limit=10) {
  if(groups.every(g=>Math.max(...g)-Math.min(...g)<1e-12)) return [];
  let best=[{number:'',score:1,log:0}];
  for(const g of groups) {
    const choices=g.map((score,i)=>({number:String(i).padStart(Math.log10(g.length),'0'),score,log:Math.round(Math.log(score)*1e12)})).sort(order).slice(0,limit);
    best=best.flatMap(prefix=>choices.map(c=>({number:prefix.number+c.number,score:prefix.score*c.score,log:prefix.log+c.log}))).sort(order).slice(0,limit);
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

export function analyzeFirst(draws,context=draws.at(-1),trees={},track=false,onForecast) {
  if(draws.length<61) return null;
  const stats={}, total=draws.length-60,history=[],ablation={};
  const select=createSelector();
  const mix=adaptiveMix();
  const model64=createV64();
  const season=createV65(draws.slice(0,60));
  const contest=createContest();
  const lab=create68();
  const season69=create69();
  const bayes=bayes70();
  const lag=create72();
  for(let i=30;i<draws.length;i++) {
    const train=draws.slice(0,i);
    const tables=models(train,draws[i-1],trees);
    const actual=draws[i].first;
    const {auto,cross,v62,without,picks}=select(train,draws[i-1],tables,actual);
    if(i<60) continue;
    Object.assign(tables,{auto,cross,v62,noCross:without.cross});
    tables.v63=mix(tables,actual).rows;
    Object.assign(tables,model64(train,draws[i-1],tables,actual).tables);
    const {tables:extra,...recency}=season.predict(tables);
    Object.assign(tables,extra);
    const {choices,pool}=contest.predict(tables);
    tables.v67=pool.v67;
    const pred=lab.predict(tables);
    tables.v68=pred.rows;
    const next69=season69.predict(pool);
    Object.assign(tables,next69.tables);
    const prediction=bayes.predict(tables);
    tables.v70=prediction.rows;
    tables.v71=independent71(train).groups;
    const prediction72=lag.predict();
    if(prediction72)Object.assign(tables,prediction72.tables);
    if(prediction72)onForecast?.(i,tables,pool);
    const sets=lists68(pred.rows,ranked(pred.rows,100));
    const record={date:draws[i].date,actual,recency,primary:{},pools:{},ranks:{},picks:picks.map(t=>t.id)};
    record.choices67=choices;
    record.picks69=next69.picks;
    record.top70={};
    record.stable69=next69.stable;
    record.weights68=pred.weights;
    record.sets68=Object.fromEntries(Object.entries(sets).map(([id,a])=>[id,a.map(x=>x.number)]));
    record.spread67=variedTen(ranked(tables.v67,100)).map(t=>t.number);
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
      if(entrants.includes(id))record.top70[id]=top.map(t=>t.number);
      if(id==='v70')record.baseline71={groups,list:record.top70.v70};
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
    if(track&&record.primary.dynamic===actual) {
      record.hit={previous:train.at(-1).first,weights:tables.dynamic};
    }
    measure72(record,tables,prediction72,train.at(-1).first,ranked);
    lag.observe(tables.v70,prediction72,actual);
    season.observe(tables,actual,record.ranks);
    contest.observe(pool,actual);
    lab.observe(pred,tables,actual,record,sets);
    season69.observe(next69,tables,record);
    bayes.observe(prediction,tables,actual);
  }
  const results=Object.values(stats).map(r=>({...r,loss:r.loss/r.total,correct:r.hits.reduce((a,b)=>a+b,0)})).sort((a,b)=>a.loss-b.loss);
  const tables=models(draws,context,trees);
  const {auto,cross,v62,picks,without}=select(draws,context,tables);
  Object.assign(tables,{auto,cross,v62,noCross:without.cross});
  const {rows,weights}=mix(tables);
  tables.v63=rows;
  const current=model64(draws,context,tables);
  Object.assign(tables,current.tables);
  const {tables:extra,...recency}=season.predict(tables);
  Object.assign(tables,extra);
  const {choices,pool}=contest.predict(tables);
  tables.v67=pool.v67;
  const pred=lab.predict(tables);
  tables.v68=pred.rows;
  const next69=season69.predict(pool);
  Object.assign(tables,next69.tables);
  const lab69=season69.report(next69);
  const prediction=bayes.predict(tables);
  tables.v70=prediction.rows;
  const current71=independent71(draws);
  tables.v71=current71.groups;
  const prediction72=lag.predict();
  const lab72=fair72(history,prediction72);
  if(lab72)Object.assign(tables,prediction72.tables);
  const lab71=audit71(draws,history,ranked);
  lab71.bands=current71.bands;
  lab71.latest70[0]=ranked(tables.v70)[0]?.number;
  lab71.latest71=lags.map(k=>ranked(independent71(draws,k).groups)[0]?.number);
  const lab70={weights:prediction.weights,importance:bayes.importance(),quality:audit70(draws),
    regime:regime70(draws),competition:track?championship70(history):null};
  const digits67={choices,standings:contest.standings(),transitions:transitions(draws),previous:context.first,
    variedHits:history.filter(h=>h.spread67.includes(h.actual)).length};
  const tracker=track?results.map(t=>rankStats(history,t.id,results.length)).filter(Boolean).sort((a,b)=>a.average-b.average):[];
  const variants=Object.fromEntries(Object.entries(tables).map(([id,g])=>[id,describe(g)]));
  variants.v62.spread=diverse(v62);
  variants.v65.hundred=ranked(tables.v65,100);
  variants.v67.hundred=ranked(tables.v67,100);
  variants.v67.spread=variedTen(variants.v67.hundred);
  variants.v68.hundred=ranked(tables.v68,100);
  variants.v70.hundred=ranked(tables.v70,100);
  variants.v71.hundred=ranked(tables.v71,100);
  variants.v71.spread=spread71(variants.v71.hundred);
  if(lab72)for(const id of variants72){
    const hundred=ranked(tables[id],100);
    Object.assign(variants[id],{hundred,spread:spread72(hundred)});
  }
  for(const id of locked)variants[id].hundred=ranked(tables[id],100);
  const lab68={...lab.report(),weights:pred.weights,lists:lists68(tables.v68,variants.v68.hundred),patterns:describe68(draws)};
  const counts=Array.from({length:6},(_,p)=>digits.map(k=>draws.filter(d=>Number(d.first[p])===k).length));
  const summaries=Object.fromEntries(compareIds.map(id=>[id,summarize(history,id)]));
  const patterns=draws.map(d=>pattern(d.first));
  return {variants,results,total,counts,weights,summaries,patterns,tracker,shares:current.shares,from:draws[60].date,to:draws.at(-1).date,
    history,picks,recency,digits67,lab68,lab69,lab70,lab71,lab72,sensitivity:season.sensitivity(),audit:track?audit66(draws,history,results):null,
    spreadHits:history.filter(r=>r.spread?.includes(r.actual)).length,
    ablation:Object.values(ablation).map(a=>({...a,loss:a.loss/a.n})),defaultId:'v65'};
}
