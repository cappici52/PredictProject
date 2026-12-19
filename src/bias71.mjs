import {rankOf} from './rank64.mjs';

export const lags=[0,1,2,3,5,10];
export const gapLimit=.005;
const six=fn=>Array.from({length:6},(_,p)=>fn(p));
const sum=a=>a.reduce((s,x)=>s+x,0);
export const matches=(a,b)=>sum(six(p=>Number(a[p]===b[p])));
export const histogram=(list,previous)=>{
  const counts=Array(7).fill(0);
  for(const number of list)counts[matches(number,previous)]++;
  return counts;
};
export const fixedPositions=list=>list.length?six(p=>list.every(n=>n[p]===list[0][p])).filter(Boolean).length:0;
export function gaps(rows){
  return rows.map(row=>{
    const order=row.map((_,d)=>d).sort((a,b)=>row[b]-row[a]||a-b);
    const [first,second]=order,gap=row[first]-row[second];
    return {first,second,gap,weak:gap<gapLimit};
  });
}

// Disjoint age bands, capped effective sample sizes and equal shrinkage to uniform.
// No observation contributes to more than one band. Lag is fixed before replay.
export function independent71(draws,lag=1){
  const end=draws.length-lag;
  const bands=[[0,24],[24,96],[96,Infinity]].map(([start,stop])=>{
    const n=Math.max(0,Math.min(end,stop)-start);
    const rows=six(()=>Array(10).fill(0));
    for(let i=0;i<n;i++){
      const number=draws[end-1-start-i].first;
      for(let p=0;p<6;p++)rows[p][+number[p]]++;
    }
    return {n,rows,weight:Math.min(n,72)};
  });
  const total=sum(bands.map(b=>b.weight));
  if(!total)throw Error('Missing history');
  const groups=six(p=>Array.from({length:10},(_,d)=>.05+.5*sum(bands.map(b=>
    b.n?b.weight*b.rows[p][d]/b.n:0))/total));
  return {groups,bands:bands.map(b=>({n:b.n,weight:b.weight/total}))};
}

// Start with the original leader. Maximize minimum Hamming distance, then
// coverage of new position-digit pairs, then original score order.
export function spread71(hundred){
  const rest=hundred.slice(),out=[];
  const seen=six(()=>new Set()),distances=rest.map(()=>6);
  while(out.length<10&&rest.length){
    let best=-1,index=0;
    for(let i=0;i<rest.length;i++){
      const n=rest[i].number;
      let gain=0,distance=0;
      for(let p=0;p<6;p++){
        if(!seen[p].has(n[p]))gain++;
        if(out.length&&n[p]!==out.at(-1).number[p])distance++;
      }
      if(out.length)distances[i]=Math.min(distances[i],distance);
      const score=7*distances[i]+gain;
      if(score>best){best=score;index=i;}
    }
    const [pick]=rest.splice(index,1);
    distances.splice(index,1);
    out.push(pick);
    seen.forEach((s,p)=>s.add(pick.number[p]));
  }
  return out;
}

const stat=()=>({n:0,rank:0,loss:0,ten:0,hist:Array(7).fill(0),all:Array(7).fill(0),fixed:0});
function add(t,groups,list,actual,previous,rank){
  if(!list.length)return;
  t.n++;
  t.rank+=(rank??rankOf(groups,actual)).mid;
  t.loss-=sum(groups.map((row,p)=>Math.log(row[+actual[p]])))/6;
  t.ten+=Number(list.includes(actual));
  t.hist[matches(list[0],previous)]++;
  for(const n of list)t.all[matches(n,previous)]++;
  t.fixed+=fixedPositions(list);
}
function finish(t){
  return t.n?{...t,rank:t.rank/t.n,loss:t.loss/t.n,fixed:t.fixed/t.n}:null;
}

export function audit71(draws,history,ranked){
  const actual=Array(7).fill(0),base=lags.map(stat),newModel=lags.map(stat),spread=stat();
  const queue=[],paired=lags.map(stat);
  for(const [i,h] of history.entries()){
    const train=draws.slice(0,60+i),previous=train.at(-1).first;
    actual[matches(h.actual,previous)]++;
    queue.push(h.baseline71);
    delete h.baseline71;
    lags.forEach((lag,j)=>{
      const old=queue.at(-1-lag);
      if(old){
        add(base[j],old.groups,old.list,h.actual,previous,lag===0?h.ranks.v70:null);
        const ref=queue.at(-1);
        add(paired[j],ref.groups,ref.list,h.actual,previous,h.ranks.v70);
      }
      const groups=independent71(train,lag).groups;
      const top=ranked(groups,lag===1?100:10);
      add(newModel[j],groups,top.slice(0,10).map(t=>t.number),h.actual,previous,lag===1?h.ranks.v71:null);
      if(lag===1){
        h.spread71=spread71(top).map(t=>t.number);
        add(spread,groups,h.spread71,h.actual,previous,h.ranks.v71);
      }
    });
  }
  const latest70=lags.map(k=>k?queue.at(-k)?.list[0]:null);
  return {actual,base:base.map(finish),paired:paired.map(finish),newModel:newModel.map(finish),spread:finish(spread),latest70};
}

export function snapshot71(report,created=new Date().toISOString()){
  const models={};
  for(const id of ['v70','v71']){
    const {groups,top}=report.variants[id];
    models[id]={groups,top:top.map(t=>t.number)};
  }
  return {policy:'V7.1-01',created,after:report.to,models,spread:report.variants.v71.spread.map(t=>t.number)};
}
