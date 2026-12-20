import {fixedPositions,matches,spread71} from './bias71.mjs';
import {rankOf} from './rank64.mjs';
import {binomialTail} from './digits67.mjs';

export const policy72='V7.2-01';
export const delays=[1,2,3,5,10];
export const variants72=['v72','digit72','mix72'];
export const rivals=['light69','v69','v70','v71',...variants72];
const six=fn=>Array.from({length:6},(_,p)=>fn(p));
const sum=a=>a.reduce((s,x)=>s+x,0);
const mean=a=>sum(a)/a.length;
const loss=(row,d)=>-Math.log(row[+d]);

// Pearson correlation of the 10 digit weights, whose mean is always 0.1.
// Each additional positively correlated forecast reduces the effective vote.
export function shares72(rows){
  const centered=rows.map(row=>row.map(x=>x-.1));
  const lengths=centered.map(a=>Math.sqrt(sum(a.map(x=>x*x))));
  const raw=centered.map((a,i)=>1/(1+sum(centered.map((b,j)=>{
    const scale=lengths[i]*lengths[j];
    if(i===j||scale<1e-20)return 0;
    return Math.max(0,Math.min(1,sum(a.map((x,d)=>x*b[d]))/scale));
  }))));
  const total=sum(raw);
  return raw.map(x=>x/total);
}

export function spread72(hundred){
  if(hundred.length<10)return hundred.slice();
  return spread71(hundred.filter(t=>t.score>=.95*hundred[9].score));
}

export function create72(){
  const queue=[],errors=six(()=>delays.map(()=>0));
  let rounds=0;
  function predict(){
    if(queue.length<10)return null;
    const sources=delays.map(k=>queue.at(-k));
    const selected=errors.map(row=>rounds<24?0:row.indexOf(Math.min(...row)));
    const shares=six(p=>shares72(sources.map(rows=>rows[p])));
    return {sources,picks:selected.map(j=>delays[j]),shares,rounds,
      tables:{v72:sources[0],digit72:six(p=>sources[selected[p]][p]),
        mix72:six(p=>sources[0][p].map((_,d)=>sum(shares[p].map((w,j)=>w*sources[j][p][d]))))}};
  }
  function observe(current,pred,actual){
    if(pred){
      errors.forEach((row,p)=>pred.sources.forEach((rows,j)=>{row[j]+=loss(rows[p],actual[p]);}));
      rounds++;
    }
    queue.push(current);
    if(queue.length>10)queue.shift();
  }
  return {predict,observe};
}

export function measure72(record,tables,pred,previous,ranked){
  if(!pred)return;
  record.picks72=pred.picks;
  record.metrics72={};
  for(const id of rivals){
    const rows=tables[id],top=ranked(rows,100),numbers=top.slice(0,10).map(t=>t.number);
    if(!numbers.length)continue;
    const spread=spread72(top).map(t=>t.number);
    const rank=record.ranks[id]??rankOf(rows,record.actual);
    record.metrics72[id]={rank:rank.mid,ten:numbers.includes(record.actual),
      repeat:matches(numbers[0],previous),fixed:fixedPositions(numbers),spreadFixed:fixedPositions(spread),
      spreadHit:spread.includes(record.actual),loss:mean(rows.map((row,p)=>loss(row,record.actual[p]))),
      digits:rows.map((row,p)=>({weight:row[+numbers[0][p]],hit:numbers[0][p]===record.actual[p]}))};
  }
  record.actualRepeat72=matches(record.actual,previous);
}

export function fair72(history,pred){
  const shared=history.filter(h=>rivals.every(id=>h.metrics72?.[id])).slice(-430);
  if(!shared.length||!pred)return null;
  const n=shared.length;
  const results=rivals.map(id=>{
    const rows=shared.map(h=>h.metrics72[id]);
    const digits=six(p=>{
      const hits=rows.filter(t=>t.digits[p].hit).length;
      return {hits,expected:mean(rows.map(t=>t.digits[p].weight)),
        adjusted:Math.min(1,binomialTail(n,hits)*6*rivals.length)};
    });
    return {id,digits,rank:mean(rows.map(t=>t.rank)),loss:mean(rows.map(t=>t.loss)),
      ten:rows.filter(t=>t.ten).length,repeat:rows.filter(t=>t.repeat>=3).length,
      fixed:mean(rows.map(t=>t.fixed)),spreadFixed:mean(rows.map(t=>t.spreadFixed)),
      spreadHit:rows.filter(t=>t.spreadHit).length};
  });
  return {n,from:shared[0].date,to:shared.at(-1).date,results,shares:pred.shares,picks:pred.picks,
    actual:shared.filter(h=>h.actualRepeat72>=3).length};
}

export function snapshot72(report,created=new Date().toISOString()){
  if(!report.lab72)return null;
  const models={};
  for(const id of rivals){
    const {groups,top,hundred}=report.variants[id];
    models[id]={groups,top:top.map(t=>t.number),spread:spread72(hundred).map(t=>t.number)};
  }
  return {policy:policy72,created,after:report.to,picks:report.lab72.picks,shares:report.lab72.shares,models};
}

// Keep the first 24 distinct, eligible outcomes fixed for the initial review.
export function blind72(records){
  const seen=new Set();
  const rows=records.filter(r=>r.first72?.policy===policy72&&r.after===r.first72.after)
    .sort((a,b)=>a.first72.created.localeCompare(b.first72.created));
  const valid=rows.filter(r=>{
    const e=r.evaluation72;
    if(!e?.scores||seen.has(e.date)||!rivals.every(id=>e.scores[id]&&r.first72.models[id]?.top.length===10))return false;
    seen.add(e.date);
    return true;
  }).slice(0,24);
  return {rows,valid,n:valid.length,results:rivals.map(id=>({id,
    rank:valid.length?mean(valid.map(r=>r.evaluation72.scores[id].mid)):null,
    ten:valid.filter(r=>r.evaluation72.scores[id].rank<=10).length,
    spread:valid.filter(r=>r.first72.models[id].spread.includes(r.evaluation72.actual)).length
  }))};
}
