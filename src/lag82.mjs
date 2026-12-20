import {ranked} from './first-prize.mjs';
import {digitOrder81,diagnostics81} from './diagnostics81.mjs';
import {rules79} from './tracker79.mjs';

// Fixed calendar boundary so appending draws cannot move test outcomes into tuning.
export const cutoff82='2021-08-01';
export function mix82(current,prior,lag){
  return current.map((row,p)=>row.map((v,d)=>(1-lag)*v+lag*prior[p][d]));
}
const stats=id=>({id,loss:0,one:0,three:0,repeat:0,hits:0});
function loss(groups,actual){
  return groups.reduce((s,row,p)=>s-Math.log(row[actual[p]])/6,0);
}
function score(s,groups,actual,last){
  s.loss+=loss(groups,actual);
  s.hits+=Number(ranked(groups).some(x=>x.number===actual));
  groups.forEach((row,p)=>{
    const order=digitOrder81(row);
    s.one+=Number(order[0]===+actual[p]);
    s.three+=Number(order.slice(0,3).includes(+actual[p]));
    s.repeat+=Number(order[0]===+last[p]);
  });
}
export function create82(draws){
  const signal=diagnostics81();
  let through;
  const tuning=[.25,.5,.75,1].map(lag=>({lag,loss:0}));
  const results=[stats('v67'),stats('v82')];
  let cursor=70,prior,lag,n=0,train=0,from;
  function step(i,current){
    if(i!==cursor||!draws[i])throw Error('Out of sequence V8.2');
    const {date,first}=draws[i];
    if(prior&&date<cutoff82){
      train++;
      for(const t of tuning)t.loss+=loss(mix82(current,prior,t.lag),first);
    }else if(prior&&train&&date>=cutoff82){
      if(!n){
        from=date;
        lag=tuning.reduce((a,b)=>b.loss<a.loss?b:a).lag;
      }
      const forecast=mix82(current,prior,lag);
      if(date<=rules79.cutoff){
        signal.observe('v67',current,first,draws[i-1].first,date);
        signal.observe('v82',forecast,first,draws[i-1].first,date);
        through=date;
      }
      score(results[0],current,first,draws[i-1].first);
      score(results[1],forecast,first,draws[i-1].first);
      n++;
    }
    prior=current;
    cursor++;
  }
  function finish(current){
    if(cursor!==draws.length)throw Error('Incomplete V8.2 replay');
    if(!n)return;
    const groups=mix82(current,prior,lag);
    return {policy:'V8.2-01',created:new Date().toISOString(),after:draws.at(-1).date,
      lag,train,tuning:tuning.map(t=>({...t,loss:t.loss/train})),
      audit:{n,from,results:results.map(s=>({...s,loss:s.loss/n}))},
      models:{v82:{groups,top:ranked(groups).map(x=>x.number)}}};
  }
  function diagnostics(){
    if(cursor!==draws.length)throw Error('Incomplete V8.3 replay');
    if(!through)return;
    return {...signal.report(from,through),policy:'V8.3-01'};
  }
  return {step,finish,diagnostics};
}
