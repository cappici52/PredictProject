import { MODELS, rank, scores } from './engine.mjs';
import { distributions, windowsOf } from './forecast.mjs';
import { analyzeTwo } from './two-v3.mjs';

export const horizons=[50,100,200,400];
export const sources={v1:'V1 · สูตรที่เลือก',v2:'V2 · สูตรผสม',v3:'V3 · สูตรผสม',auto:'ความถี่ตามปีอัตโนมัติ',final:'V4 · ผลรวม'};
const years=Array.from({length:20},(_,i)=>i+1);
const base=['uniform',...MODELS,'multi'];
const empty=()=>Object.fromEntries(base.map(id=>[id,0]));
const list=p=>Math.max(...p)-Math.min(...p)<1e-12?[]:rank(p).slice(0,10).map(x=>x.number);
const metric=()=>({issued:0,hits:0,ten:0,streak:0,longest:0});
function record(row,numbers,actual) {
  if(!numbers.length) return;
  row.issued++;
  const index=numbers.indexOf(actual);
  if(index>=0) row.ten++;
  if(index>=0 && index<2) {row.hits++;row.streak=0;}
  else row.longest=Math.max(row.longest,++row.streak);
}

function annual(train,date,y) {
  const cutoff=(+date.slice(0,4)-y)+date.slice(4);
  const sample=train.filter(d=>d.date>=cutoff);
  return {count:sample.length,values:scores(sample,'frequency')};
}

// Select a horizon on a separate calibration block, then freeze it.
function chooseYears(draws,start) {
  const rows=years.map(year=>({year,...metric(),loss:0,min:Infinity,max:0}));
  for(let i=start-30;i<start;i++) {
    const train=draws.slice(0,i);
    for(const row of rows) {
      const {count,values}=annual(train,train.at(-1).date,row.year);
      row.min=Math.min(row.min,count);
      row.max=Math.max(row.max,count);
      row.loss-=Math.log(values[+draws[i].last2])/30;
      record(row,list(values),draws[i].last2);
    }
  }
  return rows.sort((a,b)=>a.loss-b.loss || a.year-b.year);
}

function combine(groups) {
  const votes=new Map();
  for(const [id,numbers] of Object.entries(groups)) numbers.forEach((number,i)=>{
    const entry=votes.get(number) || {number,points:0,ranks:{}};
    entry.ranks[id]=i+1;
    entry.points+=10-i;
    votes.set(number,entry);
  });
  return [...votes.values()].sort((a,b)=>b.points-a.points || a.number.localeCompare(b.number)).slice(0,10);
}

// Seeded simulation is used solely for a fair-draw reference, never to pick numbers.
function simulate(row,total) {
  if(row.issued!==total) return null;
  const runs=20000;
  let seed=712367, top2=0, top10=0;
  for(let r=0;r<runs;r++) {
    let hits=0, ten=0;
    for(let i=0;i<total;i++) {
      seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5;
      const u=(seed>>>0)/4294967296;
      if(u<.02) hits++;
      if(u<.1) ten++;
    }
    if(hits>=row.hits) top2++;
    if(ten>=row.ten) top10++;
  }
  const adjusted=count=>Math.min(1,(count+1)/(runs+1)*2*horizons.length);
  return {runs,top2,top10,p2:adjusted(top2),p10:adjusted(top10)};
}

export function analyzeV4(draws,context,requested=100) {
  const n=draws.length;
  if(n<61) return null;
  const total=Math.min(requested,n-60), start=n-total;
  const periods=chooseYears(draws,start);
  const year=periods[0].year;
  const stats=Object.fromEntries(Object.keys(sources).map(id=>[id,metric()]));
  const history=[], prefix=[];
  prefix[30]=empty();
  let top, count;
  // Reuse every prefix once. Differences reproduce V1's 50–80% selection
  // and V2's second-half weighting without fitting the same history repeatedly.
  analyzeTwo(draws,context,(i,mixed)=>{
    const train=draws.slice(0,i);
    const previous=i===n?context:train.at(-1);
    const half=Math.floor(i/2);
    const before=prefix[i];
    const losses=empty();
    for(const id of base) losses[id]=before[id]-(prefix[half]?.[id]??0);
    const {tables}=distributions(train,previous,windowsOf(train,previous.date,20),false,losses);
    if(i>=start) {
      const end=prefix[Math.floor(.8*i)];
      const loss=id=>end[id]-prefix[half][id];
      const chosen=MODELS.reduce((a,b)=>loss(b)<loss(a)?b:a);
      const current=annual(train,previous.date,year);
      count=current.count;
      const groups={v1:list(tables[chosen][0]),v2:list(tables.blend[0]),v3:list(mixed),auto:list(current.values)};
      top=combine(groups);
      groups.final=top.map(t=>t.number);
      if(i===n) return;
      const {date,last2}=draws[i];
      for(const id of Object.keys(stats)) record(stats[id],groups[id],last2);
      history.push({date,actual:last2,groups,hits:stats.final.hits,ten:stats.final.ten});
    }
    const next=empty();
    for(const id of base) next[id]=before[id]-Math.log(tables[id][0][+draws[i].last2]);
    prefix[i+1]=next;
  });
  return {total,requested,year,count,periods,stats,history,top,simulation:simulate(stats.final,total),
    selectionFrom:draws[start-30].date,selectionTo:draws[start-1].date};
}
