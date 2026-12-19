import {createGrid} from './recency65.mjs';
import {rankOf} from './rank64.mjs';

export const thresholds=[1,10,100,1000,10000];
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const ranks=(history,id)=>history.map(h=>h.ranks[id]).filter(Boolean);
const average=rows=>mean(rows.map(t=>t.mid));

// For independent fair draws, the integer rank in any pre-draw permutation
// is uniform even when the model adapts. Never feed simulations into forecasts.
export function simulate(rows,tests,trials=20000) {
  if(!rows.length) return null;
  let seed=6601;
  function randomRank() {
    seed=(seed+0x6D2B79F5)>>>0;
    let t=Math.imul(seed^(seed>>>15),1|seed);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return 1+Math.floor(((t^(t>>>14))>>>0)*1000000/4294967296);
  }
  const observed=rows.reduce((s,x)=>s+x.rank,0);
  let better=0,anyHit=0;
  for(let i=0;i<trials;i++){
    let sum=0,min=1000000;
    for(let j=0;j<rows.length;j++){
      const k=randomRank();
      sum+=k;
      if(k<min) min=k;
    }
    if(sum<=observed) better++;
    if(min===1) anyHit++;
  }
  const p=(better+1)/(trials+1);
  return {trials,better,anyHit,p,adjusted:Math.min(1,p*tests),tests,
    expectedHit:-Math.expm1(rows.length*Math.log1p(-1e-6)),observed:observed/rows.length};
}

// Keep the selected half-life and ages fixed, subtract the newest
// observation's unit contribution, then re-evaluate the leading digits.
function withoutLatest(h,index) {
  const q=2**(-1/h.recency.half);
  const total=50+(1-q**(60+index))/(1-q);
  return h.hit.weights.map((row,p)=>{
    const counts=row.map((w,d)=>w*total-Number(d===+h.hit.previous[p]));
    return counts.indexOf(Math.max(...counts));
  }).join('');
}

function omit(draws,date) {
  const grid=createGrid(),rows=[];
  let seen=0;
  for(const d of draws){
    if(d.date===date) continue;
    if(seen>=60) rows.push(rankOf(grid.select().dynamic,d.first));
    grid.observe(d.first);
    seen++;
  }
  return {n:rows.length,average:average(rows),exact:rows.filter(x=>x.rank===1).length};
}

export function audit66(draws,history,results) {
  const split=Math.floor(history.length/2);
  const table=results.map(({id,hits,loss})=>{
    const rows=ranks(history,id);
    return {id,hits,loss,n:rows.length,average:average(rows),
      early:average(ranks(history.slice(0,split),id)),late:average(ranks(history.slice(split),id)),
      counts:thresholds.map(k=>rows.filter(x=>x.rank<=k).length)};
  }).filter(t=>t.n).sort((a,b)=>a.average-b.average);
  const complete=table.filter(t=>t.n===history.length);
  const earlyLeader=split?complete.slice().sort((a,b)=>a.early-b.early)[0]:null;
  const dynamic=ranks(history,'dynamic');
  const hits=history.filter(h=>h.hit).map(h=>({
    date:h.date,actual:h.actual,previous:h.hit.previous,half:h.recency.half,
    withoutLatest:withoutLatest(h,history.indexOf(h)),
    chosen:h.recency.chosen,auto:h.primary.v65,
    digits:h.hit.weights.map((row,p)=>{
      const digit=+h.actual[p];
      const runner=Math.max(...row.filter((_,d)=>d!==digit));
      return {digit,weight:row[digit],gap:row[digit]-runner,repeat:h.actual[p]===h.hit.previous[p]};
    }),
    excluded:average(ranks(history.filter(x=>x!==h),'dynamic')),
    retrained:omit(draws,h.date)
  }));
  return {table,split,earlyLeader,hits,simulation:dynamic.length===history.length?simulate(dynamic,results.length):null};
}

export function snapshot66(report,created=new Date().toISOString()) {
  const {groups,top}=report.variants.multiScale;
  return {policy:'V6.6-01',created,after:report.to,
    models:{multiScale:{groups,top:top.map(t=>t.number)}},
    backtest:{from:report.from,total:report.total,table:report.audit.table}};
}
