import {policy72,rivals,shares72} from './lag72.mjs';
import {matches} from './bias71.mjs';
import {ranked} from './first-prize.mjs';

export function latestSource(data){
  const latest=data?.draws.at(-1);
  if(!data?.integrity?.ok||data.journalError||!/^\d{6}$/.test(latest?.first))return null;
  const source=data.records.find(row=>row.after===latest.date)?.first72;
  return source?.after===latest.date&&source.policy===policy72?source:null;
}

// Greedily minimize the worst overlap, then use score order to break ties.
function diversify(pool,previous){
  const selected=[];
  const references=[previous];
  while(selected.length<10&&pool.length){
    let best=0,min=7;
    pool.forEach((item,i)=>{
      const overlap=Math.max(...references.map(n=>matches(n,item.number)));
      if(overlap<min){best=i;min=overlap;}
    });
    const [next]=pool.splice(best,1);
    selected.push(next);
    references.push(next.number);
  }
  return selected;
}

export function consensus73(source,previous){
  const tables=rivals.map(id=>source?.models?.[id]?.groups);
  if(!/^\d{6}$/.test(previous)||!tables.every(t=>Array.isArray(t)&&t.length===6&&
    t.every(row=>Array.isArray(row)&&row.length===10&&row.every(x=>Number.isFinite(x)&&x>0)
      &&Math.abs(row.reduce((a,b)=>a+b,0)-1)<1e-8)))return null;
  const votes=[],shares=[];
  const groups=tables[0].map((base,p)=>{
    const rows=tables.map(t=>t[p]);
    const weights=shares72(rows);
    shares.push(weights);
    votes.push(base.map((_,d)=>rivals.filter((id,i)=>{
      const max=Math.max(...rows[i]);
      return max-Math.min(...rows[i])>1e-12&&max-rows[i][d]<1e-12;
    })));
    return base.map((_,d)=>rows.reduce((sum,row,i)=>sum+weights[i]*row[d],0));
  });
  const pool=ranked(groups,100).map((item,i)=>({...item,rank:i+1}));
  const top=pool.slice(0,10);
  const spread=diversify(pool.filter(x=>x.score>=.95*top[9].score),previous);
  return {groups,votes,shares,top,spread};
}
