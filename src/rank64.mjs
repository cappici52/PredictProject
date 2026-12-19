const digits=Array.from({length:10},(_,i)=>i);
const positions=digits.slice(0,6);
const normal=row=>{
  const sum=row.reduce((a,b)=>a+b,0);
  return row.map(v=>v/sum);
};

// k matching positions give C(k,2) pairs and C(k,3) triples.
// Every historical match votes for the following draw, never its own result.
function lagGroups(train,context) {
  const pairs=positions.map(()=>Array(10).fill(15));
  const triples=positions.map(()=>Array(10).fill(10));
  for(let i=1;i<train.length;i++) {
    const before=train[i-1].first;
    let k=0;
    for(const j of positions) k+=Number(before[j]===context.first[j]);
    if(k<2) continue;
    const count=k*(k-1)/2;
    for(const j of positions) {
      const d=+train[i].first[j];
      pairs[j][d]+=count;
      triples[j][d]+=count*(k-2)/3;
    }
  }
  return {lagPairs:pairs.map(normal),lagTriples:triples.map(normal)};
}

// P(abc) = P(a) P(b|a) P(c|ab), with smoothed backoff to marginal weights.
function conditional(train,base) {
  return [0,3].map(p=>{
    const second=digits.map(()=>Array(10).fill(0));
    const third=Array.from({length:100},()=>Array(10).fill(0));
    for(const {first} of train) {
      second[+first[p]][+first[p+1]]++;
      third[+first.slice(p,p+2)][+first[p+2]]++;
    }
    const smooth=(rows,prior)=>rows.map(row=>normal(row.map((n,d)=>n+50*prior[d])));
    const b=smooth(second,base[p+1]),c=smooth(third,base[p+2]);
    return Array.from({length:1000},(_,i)=>{
      const a=Math.floor(i/100),ab=Math.floor(i/10);
      return base[p][a]*b[a][ab%10]*c[ab][i%10];
    });
  });
}

export function createV64() {
  const rates=[0,.25,.5,.75,1];
  const losses=positions.map(()=>rates.map(()=>0));
  return (train,previous,tables,actual)=>{
    const {lagPairs,lagTriples}=lagGroups(train,previous);
    const shares=losses.map(row=>rates[row.indexOf(Math.min(...row))]);
    const mix=(j,d,w)=>w*tables.noCross[j][d]+(1-w)*tables.smoothed[j][d];
    const tuned=positions.map(j=>digits.map(d=>mix(j,d,shares[j])));
    const v64=conditional(train,tuned);
    if(actual) for(const j of positions) rates.forEach((w,k)=>{
      losses[j][k]-=Math.log(mix(j,+actual[j],w));
    });
    return {shares,tables:{lagPairs,lagTriples,tuned,v64}};
  };
}

export function marginals(groups) {
  const width=6/groups.length;
  if(width===1) return groups;
  return groups.flatMap(group=>Array.from({length:width},(_,p)=>{
    const row=Array(10).fill(0);
    const divisor=10**(width-1-p);
    group.forEach((v,k)=>{row[Math.floor(k/divisor)%10]+=v;});
    return row;
  }));
}

// Integer log weights keep equal products stable across grouping and sorting.
function expand(groups) {
  let values=new Float64Array([0]);
  for(const group of groups) {
    const next=new Float64Array(values.length*group.length);
    const logs=group.map(x=>Math.round(Math.log(x)*1e12));
    let i=0;
    for(const prior of values) for(const v of logs) next[i++]=prior+v;
    values=next;
  }
  return values;
}
function parts(groups) {
  const mid=Math.ceil(groups.length/2);
  return [expand(groups.slice(0,mid)),expand(groups.slice(mid))];
}

export function fullRanking(groups) {
  const [left,right]=parts(groups);
  const scores=new Float64Array(left.length*right.length);
  let index=0;
  for(const a of left) for(const b of right) scores[index++]=a+b;
  const order=Uint32Array.from(scores,(_,i)=>i);
  order.sort((a,b)=>scores[b]-scores[a]||a-b);
  return {order,scores};
}

// Count higher scores and tied scores using binary searches over suffixes.
export function rankOf(groups,number) {
  const [left,right]=parts(groups);
  const a=Math.floor(+number/right.length),b=+number%right.length;
  const target=left[a]+right[b];
  let before=0,higher=0,ties=0;
  for(let j=0;j<b;j++) if(right[j]===right[b]) before++;
  right.sort();
  const bound=(key,strict)=>{
    let lo=0,hi=right.length;
    while(lo<hi) {
      const mid=(lo+hi)>>>1;
      if(right[mid]<key || (strict && right[mid]===key)) lo=mid+1;
      else hi=mid;
    }
    return lo;
  };
  for(let i=0;i<left.length;i++) {
    const threshold=target-left[i];
    const upper=bound(threshold,true);
    const equal=upper-bound(threshold,false);
    higher+=right.length-upper;
    ties+=equal;
    if(i<a) before+=equal;
  }
  return {rank:higher+before+1,first:higher+1,ties,mid:higher+(ties+1)/2};
}

export const cutoffs=[100,1000,10000,100000];
export function rankStats(history,id,tests) {
  const rows=history.map(h=>h.ranks[id]).filter(Boolean);
  if(!rows.length) return null;
  const average=rows.reduce((s,r)=>s+r.mid,0)/rows.length;
  // Under independent uniform draws the conditional expected midrank is 500000.5.
  // Apply a one-sided bounded-difference bound only for complete histories.
  const improvement=Math.max(0,500000.5-average)/999999;
  const bound=rows.length===history.length?Math.min(1,tests*Math.exp(-2*rows.length*improvement**2)):null;
  return {id,average,bound,total:rows.length,counts:cutoffs.map(k=>rows.filter(r=>r.rank<=k).length)};
}
