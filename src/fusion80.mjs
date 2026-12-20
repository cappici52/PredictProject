import {ranked} from './first-prize.mjs';
import {select75} from './joint75.mjs';
import {diagnostics81} from './diagnostics81.mjs';

export const windows80=[24,48,96,192];
export const inputs80=['v67','v74','stack78'];
const six=fn=>Array.from({length:6},(_,i)=>fn(i));
const ten=fn=>Array.from({length:10},(_,i)=>fn(i));
const sum=a=>a.reduce((s,x)=>s+x,0);
const normalize=row=>row.map(x=>x/sum(row));
const mean=a=>sum(a)/a.length;

// Penalize unstable log losses over the available trailing windows.
export function stability80(losses){
  const values=windows80.filter(n=>n<=losses.length).map(n=>mean(losses.slice(-n)));
  if(!values.length)return Math.log(10);
  const avg=mean(values);
  return avg+Math.sqrt(mean(values.map(x=>(x-avg)**2)));
}

// Estimate each digit from the other five positions' forecast distributions.
// Smooth each conditional table toward its own historical marginal and apply
// only the residual dependence, not another copy of the marginal frequency.
export function cross80(groups,train){
  const counts=six(()=>ten(()=>0)),pairs=six(()=>six(()=>ten(()=>ten(()=>0))));
  for(const {first} of train)for(let p=0;p<6;p++){
    counts[p][first[p]]++;
    for(let q=0;q<6;q++)if(q!==p)pairs[p][q][first[q]][first[p]]++;
  }
  return six(p=>normalize(ten(d=>{
    const base=(counts[p][d]+1)/(train.length+10);
    let delta=0;
    for(let q=0;q<6;q++)if(q!==p){
      for(let k=0;k<10;k++){
        const conditional=(pairs[p][q][k][d]+50*base)/(counts[q][k]+50);
        delta+=(groups[q][k]-.1)*(conditional-base);
      }
    }
    return Math.max(1e-9,groups[p][d]+delta/5);
  })));
}

export function create80(draws){
  const histories=six(()=>new Map()),results=[...inputs80,'champion80','v80'].map(id=>
    ({id,loss:0,hits:0,spreadHits:0,blocks:[0,0,0],correct:0}));
  const sizes=[0,0,0],n=draws.length-70;
  const audit=diagnostics81();
  let cursor=70;
  function predict(pool,v74,stack78){
    const groups={...pool,v74,stack78};
    const choices=[],weights=[];
    const champion80=six(p=>{
      const eligible=[...histories[p]].filter(([id,losses])=>groups[id]&&
        losses.length>=24&&Math.max(...groups[id][p])-Math.min(...groups[id][p])>1e-12);
      const score=id=>stability80(histories[p].get(id)??[]);
      const rankedIds=eligible.map(([id])=>({id,loss:score(id)}))
        .sort((a,b)=>a.loss-b.loss||a.id.localeCompare(b.id));
      const winner=rankedIds[0]?.id??'v67';
      choices.push(winner);
      const losses=inputs80.map(score),min=Math.min(...losses);
      weights.push(normalize(losses.map(v=>Math.exp(-24*(v-min)))));
      return groups[winner][p];
    });
    const mixed=six(p=>ten(d=>.25*champion80[p][d]+.75*sum(inputs80.map((id,i)=>
      weights[p][i]*groups[id][p][d]))));
    const v80=cross80(mixed,draws.slice(0,cursor));
    return {groups,champion80,v80,choices,weights};
  }
  function step(i,pool,v74,stack78){
    if(i!==cursor||i>=draws.length)throw Error('Out of sequence V8.0 forecast');
    const pred=predict(pool,v74,stack78);
    const actual=draws[i].first,part=Math.floor(3*(i-70)/n);
    sizes[part]++;
    for(const s of results){
      const g=pred[s.id]??pred.groups[s.id];
      audit.observe(s.id,g,actual,draws[i-1].first,draws[i].date);
      const loss=mean(g.map((row,p)=>-Math.log(row[actual[p]])));
      const {top,spread}=picks80(g);
      s.loss+=loss/n;
      s.blocks[part]+=loss;
      s.hits+=Number(top.includes(actual));
      s.spreadHits+=Number(spread.includes(actual));
      s.correct+=sum(six(p=>Number(top[0]?.[p]===actual[p])));
    }
    // Update only after every forecast for this target has been scored.
    for(const [id,g] of Object.entries(pred.groups))g.forEach((row,p)=>{
      const a=histories[p].get(id)??[];
      a.push(-Math.log(row[actual[p]]));
      if(a.length>192)a.shift();
      histories[p].set(id,a);
    });
    cursor++;
  }
  function finish(report,first74,first78){
    if(cursor!==draws.length)throw Error('Incomplete V8.0 replay');
    const pool=Object.fromEntries([...histories[0].keys()].filter(id=>report.variants[id])
      .map(id=>[id,report.variants[id].positions]));
    const forecast=predict(pool,first74.models.v74.groups,first78.models.stack78.groups);
    const models={};
    for(const id of ['champion80','v80']){
      const groups=forecast[id];
      models[id]={groups,...picks80(groups)};
    }
    return {policy:'V8.0-01',created:new Date().toISOString(),after:draws.at(-1).date,
      models,choices:forecast.choices,weights:forecast.weights,
      audit:{n,sizes,from:draws[70].date,results:results.map(s=>({...s,blocks:s.blocks.map((x,i)=>x/sizes[i])}))}};
  }
  function diagnostics(){
    if(cursor!==draws.length)throw Error('Incomplete V8.1 replay');
    return audit.report(draws[70].date,draws.at(-1).date);
  }
  return {step,finish,predict,diagnostics};
}

function picks80(groups){
  const top=ranked(groups).map(t=>t.number);
  const spread=top.length?select75(groups.map((g,p)=>p?Array(10).fill(g):[g])).spread:[];
  return {top,spread};
}
