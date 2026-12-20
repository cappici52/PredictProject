import {ranked} from './first-prize.mjs';
import {matches} from './bias71.mjs';

export const ids76=['forest76','boost76','markov76','bayes76','pattern76','anomaly76'];
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const counts=()=>seq(10,()=>0);
const sum=a=>a.reduce((x,y)=>x+y,0);
const normalize=a=>{const total=sum(a);return a.map(x=>x/total);};
const smooth=(a,strength)=>normalize(a.map(x=>x+strength/10));
const simulations=10000;

// Only pass the visible prefix. The latest draw and target are both withheld.
export function fit76(numbers,[forest,boost]){
  const n=numbers.length;
  const near=[];
  for(let j=3;j<n;j++){
    const score=2*matches(numbers[j-2],numbers[n-1])+matches(numbers[j-3],numbers[n-2]);
    near.push({j,score});
  }
  near.sort((a,b)=>b.score-a.score||b.j-a.j);
  const models=[forest,boost,[],[],[],[]];
  for(let p=0;p<6;p++){
    const digit=numbers.at(-1)[p],freq=counts(),local=counts(),pool=counts(),similar=counts();
    const trans=seq(10,counts);
    numbers.forEach((number,i)=>{
      freq[number[p]]++;
      for(const d of number)pool[d]++;
      if(i>=n-48)local[number[p]]++;
      if(i)trans[numbers[i-1][p]][number[p]]++;
    });
    // Two consecutive steps of a smoothed one-step Markov chain.
    const matrix=trans.map(row=>smooth(row,100));
    models[2].push(seq(10,d=>sum(matrix[digit].map((w,k)=>w*matrix[k][d]))));
    // Estimate a common prior from the other five positions.
    const prior=smooth(pool.map((x,d)=>x-freq[d]),2000);
    models[3].push(normalize(freq.map((x,d)=>x+2000*prior[d])));
    for(const {j} of near.slice(0,24))similar[numbers[j][p]]++;
    models[4].push(smooth(similar,400));
    // Soft threshold recent deviations from uniform, with bounded influence.
    models[5].push(normalize(local.map(x=>{
      const z=(x-4.8)/Math.sqrt(4.32);
      return 1+.025*Math.sign(z)*Math.min(3,Math.max(0,Math.abs(z)-1));
    })));
  }
  return models;
}

// Under independent uniform draws any pre-draw permutation of 0..9 yields
// uniform ranks 1..10. Simulate rank sums directly, without refitting trees.
export function null76(n){
  let seed=760123;
  const sums=new Uint32Array(simulations);
  for(let i=0;i<simulations;i++){
    let total=0;
    for(let k=0;k<n*6;k++){
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      total+=1+Math.floor((seed>>>0)*10/4294967296);
    }
    sums[i]=total;
  }
  return sums;
}

// Convolve discrete uniform ranks. Symmetry keeps the sliding window on
// the increasing half and avoids cancellation in the upper tail.
export function rankCDF76(count){
  let dist=new Float64Array([1]);
  for(let i=1;i<=count;i++){
    const next=new Float64Array(9*i+1);
    let window=0;
    for(let j=0;j<=9*i/2;j++){
      window+=(dist[j]??0)-(dist[j-10]??0);
      next[j]=next[9*i-j]=window/10;
    }
    dist=next;
  }
  for(let j=1;j<dist.length;j++)dist[j]+=dist[j-1];
  return rank=>rank<count?0:rank>=10*count?1:dist[rank-count];
}

export function snapshot76(draws,trees){
  if(draws.length<73||trees.length!==draws.length-69||draws.some((d,i)=>
    !/^\d{6}$/.test(d.first)||(i&&d.date<=draws[i-1].date)))throw Error('Invalid archive or trees');
  const numbers=draws.map(d=>d.first),n=draws.length-70;
  const models={},results=ids76.map(id=>({id,rankSum:0,hits:0,correct:0,loss:0,blocks:[0,0,0]}));
  const sizes=[0,0,0];
  for(let i=70;i<=numbers.length;i++){
    const tables=fit76(numbers.slice(0,i-1),trees[i-70]);
    const block=Math.floor(3*(i-70)/n);
    if(i<numbers.length)sizes[block]++;
    tables.forEach((rows,k)=>{
      if(rows.length!==6||rows.some(r=>r.length!==10||r.some(x=>!Number.isFinite(x)||x<=0)||Math.abs(sum(r)-1)>1e-6))
        throw Error('Invalid distribution');
      const groups=rows.map(normalize),s=results[k];
      const top=ranked(groups).map(x=>x.number);
      if(i===numbers.length){models[s.id]={groups,top};return;}
      const actual=numbers[i];
      s.hits+=Number(top.includes(actual));
      groups.forEach((row,p)=>{
        const d=+actual[p],loss=-Math.log(row[d])/6;
        const rank=1+row.filter((w,j)=>w>row[d]||(w===row[d]&&j<d)).length;
        s.rankSum+=rank;
        s.correct+=Number(rank===1);
        s.loss+=loss/n;
        s.blocks[block]+=loss;
      });
    });
  }
  const sums=null76(n),cdf=rankCDF76(6*n);
  for(const s of results){
    s.blocks=s.blocks.map((x,i)=>x/sizes[i]);
    s.rank=s.rankSum/(6*n);
    s.p=(1+sums.reduce((a,x)=>a+Number(x<=s.rankSum),0))/(simulations+1);
    s.exact=cdf(s.rankSum);
    s.adjusted=Math.min(1,s.exact*ids76.length);
  }
  return {policy:'V7.6-01',after:draws.at(-1).date,through:draws.at(-2).date,
    created:new Date().toISOString(),models,audit:{from:draws[70].date,n,simulations,sizes,results}};
}
