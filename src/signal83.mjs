import {binomialTail} from './digits67.mjs';
import {rules79} from './tracker79.mjs';

export const ids83=['v67','v82'];
const rates={one:.1,three:.3};
export const comparisons83=ids83.length*6*Object.keys(rates).length;
export const threshold83=ids83.length*6/.05;

export function history83(report){
  if(report?.policy!=='V8.3-01'||report.to>rules79.cutoff)return [];
  return ids83.flatMap(id=>{
    const model=report.models.find(m=>m.id===id);
    if(!model?.n)return [];
    const {n}=model;
    return model.digits.map((d,pos)=>{
      const row={id,pos,n,loss:d.loss};
      for(const [key,base] of Object.entries(rates)){
        const hits=d[key],raw=binomialTail(n,hits,base);
        row[key]={hits,raw,adjusted:Math.min(1,raw*comparisons83)};
      }
      return row;
    });
  });
}

// Likelihood ratio mixture for better-than-10% Top 1, fixed before new draws.
// Store the maximum to allow repeated checks with Ville's inequality.
export function live83(models){
  return ids83.flatMap(id=>{
    const model=models.find(m=>m.id===id);
    if(!model)return [];
    const history=model.history.filter(x=>x.date>rules79.cutoff);
    return Array.from({length:6},(_,pos)=>{
      let hits=0,peak=0,firstSignal=null;
      history.forEach(({date,top,actual},i)=>{
        hits+=Number(top[0][pos]===actual[pos]);
        const logs=[.12,.15,.2,.3].map(q=>hits*Math.log(q/.1)+(i+1-hits)*Math.log((1-q)/.9));
        const max=Math.max(...logs);
        const logE=max+Math.log(logs.reduce((s,x)=>s+Math.exp(x-max),0)/logs.length);
        peak=Math.max(peak,logE);
        if(!firstSignal&&peak>=Math.log(threshold83))firstSignal=date;
      });
      return {id,pos,n:history.length,hits,peak,firstSignal,pending:!!model.pending,excluded:model.excluded};
    });
  });
}
