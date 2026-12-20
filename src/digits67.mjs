import {marginals} from './rank64.mjs';

const six=fn=>Array.from({length:6},(_,p)=>fn(p));
const ten=fn=>Array.from({length:10},(_,d)=>fn(d));
const flat=row=>Math.max(...row)-Math.min(...row)<1e-12;
const leader=row=>row.indexOf(Math.max(...row));
const order=(a,b)=>b.correct/b.n-a.correct/a.n || a.loss-b.loss || a.id.localeCompare(b.id);

// Upper tail P(X >= hits) under independent uniform digits, in log space.
export function binomialTail(n,hits,p=.1) {
  if(!hits) return 1;
  let log=n*Math.log(1-p),tail=0;
  for(let k=1;k<=n;k++) {
    log+=Math.log((n-k+1)/(((1-p)/p)*k));
    if(k>=hits) tail+=Math.exp(log);
  }
  return Math.min(1,tail);
}

export function createContest() {
  const stats=six(()=>new Map());
  let rounds=0;
  function predict(tables) {
    const pool=Object.fromEntries(Object.entries(tables).map(([id,g])=>[id,marginals(g)]));
    const choices=six(p=>{
      const eligible=[...stats[p].values()].filter(t=>t.id!=='v67'&&pool[t.id]&&
        t.n===rounds&&rounds>=30&&!flat(pool[t.id][p])).sort(order);
      return eligible[0]?.id??'recent24';
    });
    pool.v67=choices.map((id,p)=>pool[id][p]);
    return {choices,pool};
  }
  function observe(pool,actual) {
    for(const [id,positions] of Object.entries(pool)) positions.forEach((row,p)=>{
      if(flat(row)) return;
      const t=stats[p].get(id)??{id,n:0,correct:0,loss:0};
      t.n++;
      t.correct+=Number(leader(row)===+actual[p]);
      t.loss-=Math.log(row[+actual[p]]);
      stats[p].set(id,t);
    });
    rounds++;
  }
  function standings() {
    const tests=stats.reduce((s,m)=>s+m.size,0);
    return stats.map(m=>[...m.values()].map(t=>{
      const p=t.n===rounds?binomialTail(t.n,t.correct):null;
      return {...t,loss:t.loss/t.n,p,adjusted:p===null?null:Math.min(1,p*tests)};
    }).sort((a,b)=>Number(b.n===rounds)-Number(a.n===rounds)||order(a,b)));
  }
  return {predict,observe,standings};
}

export function transitions(draws) {
  const counts=six(()=>ten(()=>ten(()=>0)));
  const repeats=six(()=>0),distribution=Array(7).fill(0);
  for(let i=1;i<draws.length;i++){
    let same=0;
    for(let p=0;p<6;p++){
      const a=+draws[i-1].first[p],b=+draws[i].first[p];
      counts[p][a][b]++;
      if(a===b){repeats[p]++;same++;}
    }
    distribution[same]++;
  }
  return {counts,repeats,distribution,total:draws.length-1};
}

// Preserve the primary pick. Prefer new (position,digit) pairs among the
// best 100, using original rank to resolve equal coverage gains.
export function variedTen(candidates) {
  const seen=six(()=>new Set()),out=[],remaining=candidates.slice();
  while(out.length<10&&remaining.length) {
    let best=0,gain=-1;
    remaining.forEach(({number},i)=>{
      let n=0;
      for(let p=0;p<6;p++) if(!seen[p].has(number[p])) n++;
      if(n>gain){gain=n;best=i;}
    });
    const [pick]=remaining.splice(best,1);
    out.push(pick);
    seen.forEach((s,p)=>s.add(pick.number[p]));
  }
  return out;
}

export function snapshot67(report,created=new Date().toISOString()) {
  const {groups,top,spread}=report.variants.v67;
  return {policy:'V6.7-01',created,after:report.to,choices:report.digits67.choices,
    spread:spread.map(t=>t.number),models:{v67:{groups,top:top.map(t=>t.number)}}};
}

export function competition(records) {
  const ids=['v65','multiScale','v67'];
  const shared=records.filter(r=>r.first67?.policy==='V6.7-01'&&r.evaluation67?.scores&&
    r.first65?.policy==='V6.5-01'&&r.first66?.policy==='V6.6-01'&&
    [r.evaluation65,r.evaluation66,r.evaluation67].every((e,i)=>e?.scores?.[ids[i]]&&
      e.date===r.evaluation67.date&&e.actual===r.evaluation67.actual));
  return ids.map(id=>{
    const scores=shared.map(r=>(id==='v65'?r.evaluation65:id==='multiScale'?r.evaluation66:r.evaluation67).scores[id]);
    return {id,n:scores.length,average:scores.length?scores.reduce((s,t)=>s+t.mid,0)/scores.length:null,
      hits:[1,10,100,1000,10000].map(k=>scores.filter(t=>t.rank<=k).length)};
  });
}
