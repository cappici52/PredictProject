import {validDraw} from './engine.mjs';
import {compared} from './stability69.mjs';

export const policy70='V7.0-01';
export const champion='light69';
export const entrants=[champion,...compared.filter(id=>id!==champion),'v70'];
export const components=['uniform','dynamic','multiScale','v67','light69','v69'];
const six=fn=>Array.from({length:6},(_,p)=>fn(p));
const sum=a=>a.reduce((s,x)=>s+x,0);
const norm=a=>{const total=sum(a);return a.map(x=>x/total);};
function random(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return (seed+.5)/4294967296;
  };
}

export function audit70(draws){
  if(!Array.isArray(draws))throw new TypeError('Expected an array of draws');
  const dates=new Set(),duplicates=[],invalid=[],gaps=[];
  draws.forEach((d,i)=>{
    if(!validDraw(d)||typeof d.first!=='string'||typeof d.last2!=='string'){
      invalid.push(i+1);return;
    }
    if(dates.has(d.date))duplicates.push(d.date);
    dates.add(d.date);
  });
  const ordered=[...dates].sort();
  ordered.slice(1).forEach((to,i)=>{
    const from=ordered[i],days=(Date.parse(to)-Date.parse(from))/86400000;
    if(days>21)gaps.push({from,to,days});
  });
  return {total:draws.length,duplicates,invalid,gaps};
}

// Per-position Bayesian averaging of sequential predictive distributions.
export function bayes70(){
  const evidence=six(()=>components.map(()=>0)),impact=components.map(()=>0);
  let rounds=0;
  function predict(tables){
    const weights=evidence.map(row=>{
      const max=Math.max(...row);
      return norm(row.map(v=>Math.exp(v-max)));
    });
    const rows=weights.map((w,p)=>Array.from({length:10},(_,d)=>
      sum(components.map((id,j)=>w[j]*tables[id][p][d]))));
    return {weights,rows};
  }
  function observe(pred,tables,actual){
    evidence.forEach((e,p)=>{
      const values=components.map(id=>tables[id][p][+actual[p]]);
      components.forEach((_,j)=>{
        const others=e.filter((_,i)=>i!==j),max=Math.max(...others);
        const w=norm(others.map(v=>Math.exp(v-max)));
        const without=sum(values.filter((_,i)=>i!==j).map((v,i)=>v*w[i]));
        impact[j]+=Math.log(pred.rows[p][+actual[p]]/without)/6;
      });
      values.forEach((v,j)=>{e[j]+=Math.log(v);});
    });
    rounds++;
  }
  return {predict,observe,importance:()=>impact.map(x=>rounds?x/rounds:0)};
}

export function regime70(draws){
  if(draws.length<96)return null;
  const recent=draws.slice(-96),rand=random(7001);
  const distance=a=>{
    const counts=Array(10).fill(0);
    a.forEach((d,i)=>{counts[d]+=i<48?1:-1;});
    return sum(counts.map(Math.abs))/96;
  };
  return six(p=>{
    const a=recent.map(d=>+d.first[p]),value=distance(a);
    let count=0;
    for(let k=0;k<999;k++){
      for(let i=95;i>0;i--){
        const j=Math.floor(rand()*(i+1));
        [a[i],a[j]]=[a[j],a[i]];
      }
      if(distance(a)>=value)count++;
    }
    return {value,adjusted:Math.min(1,6*(1+count)/1000)};
  });
}

// Condition on the submitted lists. A geometric skip samples the trials
// hitting their union. One shared result preserves overlaps between models.
export function championship70(history,trials=100000){
  const rand=random(7002),maxima=new Uint32Array(trials);
  const totals=entrants.map(()=>new Uint32Array(trials)),actual=entrants.map(()=>0);
  for(const h of history){
    const union=new Map();
    entrants.forEach((id,i)=>{
      for(const number of new Set(h.top70[id])){
        if(number===h.actual)actual[i]++;
        if(!union.has(number))union.set(number,[]);
        union.get(number).push(i);
      }
    });
    const entries=[...union.values()];
    if(!entries.length)continue;
    const logMiss=Math.log1p(-entries.length/1e6);
    for(let t=-1;;){
      t+=1+Math.floor(Math.log(rand())/logMiss);
      if(t>=trials)break;
      for(const i of entries[Math.floor(rand()*entries.length)]){
        maxima[t]=Math.max(maxima[t],++totals[i][t]);
      }
    }
  }
  const best=Math.max(...actual);
  let any=0,atLeast=0;
  for(const n of maxima){if(n)any++;if(n>=best)atLeast++;}
  return {trials,any,atLeast,best,rows:entrants.map((id,i)=>({id,actual:actual[i],
    simulated:totals[i].reduce((s,n)=>s+Number(n>0),0)}))};
}

export function heat70(history,id){
  const years={};
  for(const h of history){
    const pick=h.primary[id];
    if(!pick)continue;
    const year=h.date.slice(0,4);
    const t=years[year]??={year,n:0,hits:six(()=>0)};
    t.n++;
    t.hits.forEach((_,p)=>{t.hits[p]+=Number(pick[p]===h.actual[p]);});
  }
  return Object.values(years);
}

export function snapshot70(report,created=new Date().toISOString()){
  const models={};
  for(const [id,v] of Object.entries(report.variants)){
    if(v.top.length)models[id]={groups:v.groups,top:v.top.map(t=>t.number)};
  }
  return {policy:policy70,champion,created,after:report.to,weights:report.lab70.weights,models};
}

export function archive70(records){
  const rows=[],stats={};
  for(const {after,first70:f,evaluation70:e} of records){
    if(f?.policy!==policy70||f.after!==after)continue;
    for(const [id,m] of Object.entries(f.models)){
      const score=e?.scores?.[id];
      const status=e?.excluded?'excluded':score?'scored':'pending';
      rows.push([after,f.created,id,status,e?.date??'',e?.actual??'',score?.rank??'',...m.top]);
      const t=stats[id]??={id,n:0,total:0,ten:0,exact:0,rank:0};
      t.total++;
      if(!score)continue;
      t.n++;t.rank+=score.mid;t.ten+=Number(score.rank<=10);t.exact+=Number(score.rank===1);
    }
  }
  return {rows,stats:Object.values(stats)};
}

export function csv70(rows){
  return '\uFEFF'+rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
}

export function backtest70(r){
  return [['from','to','model','draws','mean_rank','log_loss','top1','top10',...six(p=>'digit_hits_'+(p+1))],
    ...r.results.map(t=>[r.from,r.to,t.id,t.issued,r.tracker.find(v=>v.id===t.id)?.average??'',t.loss,t.exact,t.ten,...t.hits])];
}
