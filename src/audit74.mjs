import {analyzeFirst,ranked} from './first-prize.mjs';
import {rivals,spread72} from './lag72.mjs';
import {consensus73} from './consensus73.mjs';
import {fixedPositions,matches} from './bias71.mjs';
import {rankOf} from './rank64.mjs';
import {binomialTail} from './digits67.mjs';

export const ids74=[...rivals,'v73','v74'];
export const thresholds74=[10,100,1000,10000];
const six=fn=>Array.from({length:6},(_,p)=>fn(p));
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;

// Each position starts with half the mass on uniform and half split over
// eight models at three strengths. Update only after scoring that draw.
export function calibration74(){
  const bets=ids74.slice(0,-1).flatMap(id=>[.125,.5,1].map(strength=>({id,strength})));
  const logWeights=six(()=>[Math.log(.5),...bets.map(()=>Math.log(.5/bets.length))]);
  function predict(tables){
    const components=six(p=>[Array(10).fill(.1),...bets.map(({id,strength})=>
      tables[id][p].map(w=>.1+strength*(w-.1)))]);
    const groups=components.map((rows,p)=>{
      const logs=logWeights[p],max=Math.max(...logs);
      const weights=logs.map(x=>Math.exp(x-max));
      const total=weights.reduce((a,b)=>a+b,0);
      return rows[0].map((_,d)=>rows.reduce((a,row,i)=>a+weights[i]*row[d],0)/total);
    });
    return {groups,components};
  }
  function observe({components},actual){
    logWeights.forEach((row,p)=>row.forEach((x,i)=>{row[i]=x+Math.log(components[p][i][actual[p]]);}));
  }
  return {predict,observe};
}

function prepare(tables,previous,cal){
  const models=Object.fromEntries(rivals.map(id=>[id,{groups:tables[id]}]));
  const v73=consensus73({models},previous);
  if(!v73)throw Error('Invalid historical forecast');
  const v74=cal.predict({...tables,v73:v73.groups});
  return {v73,v74};
}

export function summarize74(rows){
  const n=rows.length;
  const digits=six(p=>rows.filter(r=>r.primary[p]).length);
  const adjusted=digits.map(h=>Math.min(1,binomialTail(n,h)*6*ids74.length));
  const loss=mean(rows.map(r=>r.loss));
  return {loss,digits,adjusted,rank:mean(rows.map(r=>r.mid)),
    counts:thresholds74.map(k=>rows.filter(r=>r.rank<=k).length),
    fixed:mean(rows.map(r=>r.fixed)),spreadFixed:mean(rows.map(r=>r.spreadFixed)),
    repeat:mean(rows.map(r=>r.repeat)),spreadRepeat:mean(rows.map(r=>r.spreadRepeat)),
    spreadHits:rows.filter(r=>r.spreadHit).length,
    lastLoss:mean(rows.slice(-100).map(r=>r.loss)),
    earlyLoss:mean(rows.slice(0,Math.ceil(n/2)).map(r=>r.loss)),
    lateLoss:mean(rows.slice(Math.ceil(n/2)).map(r=>r.loss))};
}

export function audit74(draws,trees,withReport=false,onPrediction){
  if(draws.length<72||draws.some((d,i)=>!/^\d{6}$/.test(d.first)||(i&&d.date<=draws[i-1].date)))
    throw Error('Invalid archive');
  const cal=calibration74(),history=Object.fromEntries(ids74.map(id=>[id,[]]));
  const report=analyzeFirst(draws,draws.at(-1),trees,true,(i,tables,pool)=>{
    const previous=draws[i-1].first;
    const {v73,v74}=prepare(tables,previous,cal);
    onPrediction?.(i,pool,v74.groups);
    const actual=draws[i].first;
    for(const id of ids74){
      const groups=id==='v73'?v73.groups:id==='v74'?v74.groups:tables[id];
      const pool=id==='v73'?null:ranked(groups,100);
      const top=(pool??v73.top).slice(0,10).map(x=>x.number);
      const spread=(pool?spread72(pool):v73.spread).map(x=>x.number);
      const {rank,mid}=rankOf(groups,actual);
      history[id].push({rank:top.length?rank:Infinity,mid,
        loss:mean(groups.map((row,p)=>-Math.log(row[actual[p]]))),
        primary:six(p=>top[0]?.[p]===actual[p]),fixed:fixedPositions(top),spreadFixed:fixedPositions(spread),
        repeat:mean(top.map(x=>matches(x,previous))),spreadRepeat:mean(spread.map(x=>matches(x,previous))),
        spreadHit:spread.includes(actual)});
    }
    cal.observe(v74,actual);
  });
  const n=history.v73.length;
  const tables=Object.fromEntries(rivals.map(id=>[id,report.variants[id].groups]));
  const {v73,v74}=prepare(tables,draws.at(-1).first,cal);
  const next73=v73.top.map(x=>x.number),next74=ranked(v74.groups).map(x=>x.number);
  const audit={n,from:draws.at(-n).date,to:draws.at(-1).date,
    results:ids74.map(id=>({id,...summarize74(history[id])}))};
  if(!withReport)return {...audit,next73,next74};
  return {report,first74:{policy:'V7.4-01',after:audit.to,created:new Date().toISOString(),audit,
    models:{v73:{groups:v73.groups,top:next73,spread:v73.spread.map(x=>x.number)},
      v74:{groups:v74.groups,top:next74}}}};
}
