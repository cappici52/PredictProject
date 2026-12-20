import {matches} from './bias71.mjs';
import {policy72} from './lag72.mjs';

export function scoreboard(records){
  const models=new Map();
  const entries=[];
  for(const row of [...records].sort((a,b)=>a.after.localeCompare(b.after))){
    const picks=new Map();
    // One prediction per draw and model. Prefer the locked competition copy.
    for(const version of [72,80,78,76,74,71,70,69,68,67,66,65]){
      const f=row['first'+version],e=row['evaluation'+version];
      if(!f||f.after!==row.after||(version===72&&f.policy!==policy72))continue;
      for(const [id,model] of Object.entries(f.models)){
        if(picks.has(id)||!model.top.length)continue;
        const valid=!!e?.scores?.[id];
        const hit=valid?matches(model.top[0],e.actual):null;
        const item={id,after:row.after,created:f.created,top:model.top,
          actual:valid?e.actual:null,date:valid?e.date:null,late:!!e?.excluded,hit};
        picks.set(id,item);
        const t=models.get(id)??{id,n:0,three:0,four:0,six:0,points:[]};
        if(valid){
          t.n++;
          t.three+=Number(hit>=3);
          t.four+=Number(hit>=4);
          t.six+=Number(hit===6);
          t.points.push({date:e.date,three:t.three,four:t.four,six:t.six});
        }
        models.set(id,t);
      }
    }
    if(picks.size)entries.push({after:row.after,picks:[...picks.values()]});
  }
  const sorted=[...models.values()].sort((a,b)=>Number(b.n>0)-Number(a.n>0)||
    b.six/b.n-a.six/a.n||b.four/b.n-a.four/a.n||b.three/b.n-a.three/a.n||a.id.localeCompare(b.id));
  sorted.forEach((t,i)=>{
    const prev=sorted[i-1];
    const tied=prev&&['six','four','three'].every(k=>t[k]*prev.n===prev[k]*t.n);
    t.rank=t.n?(tied?prev.rank:i+1):null;
  });
  return {entries:entries.reverse(),sorted};
}
