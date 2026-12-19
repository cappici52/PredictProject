import {rank,scores,MODEL_NAMES} from './engine.mjs';

export const names={...MODEL_NAMES,smart25:'เบย์หลายช่วง · 25%',smart75:'เบย์หลายช่วง · 75%',
  forest:'Random Forest',xgb:'XGBoost',v1:'V1',v2:'V2 ผสม',v3:'V3 ผสม',final:'V4',v5:'V5 แยกเป้าหมาย'};
const list=values=>Math.max(...values)-Math.min(...values)<1e-12?[]:rank(values).slice(0,10).map(r=>r.number);
const modelIds=[...Object.keys(MODEL_NAMES),'smart25','smart75','forest','xgb'];

function candidates(train,previous,trees) {
  const groups={};
  for(const id of Object.keys(MODEL_NAMES)) groups[id]=list(scores(train,id,previous));
  const counts=[Array(10).fill(10),Array(10).fill(10)];
  for(const row of train) for(let pos=0;pos<2;pos++) counts[pos][+row.last2[pos]]++;
  const windows=[1,5,10,20].map(y=>{
    const cutoff=(Number(previous.date.slice(0,4))-y)+previous.date.slice(4);
    return train.filter(row=>row.date>=cutoff);
  }).filter((rows,i,all)=>rows.length && (!i || rows.length!==all[i-1].length));
  const tables=windows.map(rows=>scores(rows,'frequency'));
  for(const pct of [25,75]) {
    groups['smart'+pct]=list(Array.from({length:100},(_,i)=>{
      const prior=counts[0][Math.floor(i/10)]*counts[1][i%10]/(train.length+100)**2;
      const mean=tables.reduce((sum,t)=>sum+t[i],0)/tables.length;
      return (pct*prior+(100-pct)*mean)/100;
    }));
  }
  const last=train.at(-1);
  if(previous.date===last.date && previous.first===last.first && previous.last2===last.last2)
    Object.assign(groups,trees?.[last.date]);
  return groups;
}

const empty=()=>({hits:0,ten:0,issued:0,longest:0,streak:0,blocks:[0,0,0,0],blocks10:[0,0,0,0]});
function update(row,top2,top10,actual,block) {
  if(!top2?.length || !top10?.length) return;
  row.issued++;
  if(top2.includes(actual)) {row.hits++;row.blocks[block]++;row.streak=0;}
  else row.longest=Math.max(row.longest,++row.streak);
  if(top10.includes(actual)) {row.ten++;row.blocks10[block]++;}
}

export function analyzeV5(draws,context,trees={},replay=null) {
  if(draws.length<61) return null;
  const stats=Object.fromEntries(Object.keys(names).map(id=>[id,empty()]));
  const training=Object.fromEntries(modelIds.map(id=>[id,empty()]));
  const history=[];
  const start=replay?draws.length-replay.history.length:60;
  for(let i=30;i<=draws.length;i++) {
    const previous=i===draws.length?context:draws[i-1];
    const groups=candidates(draws.slice(0,i),previous,trees);
    if(i>=start) {
      // Only earlier hits influence the selection. Shrink sparse samples to the fair rate.
      function select(key,expected) {
        const value=id=>(training[id][key]+50*expected)/(training[id].issued+50);
        return modelIds.filter(id=>groups[id]?.length && training[id].issued>=15)
          .sort((a,b)=>value(b)-value(a))[0];
      }
      const short=select('hits',.02), wide=select('ten',.1);
      const top2=groups[short]?.slice(0,2)??[], top10=groups[wide]??[];
      if(i===draws.length) return {top2,top10,short,wide,groups,stats,history,training,
        total:i-start,trees:!!groups.xgb,from:draws[start].date,to:draws.at(-1).date};
      const {date,last2}=draws[i];
      const block=Math.floor(4*(i-start)/(draws.length-start));
      const versions=replay?.history[i-start]?.groups;
      for(const [id,picks] of Object.entries({...groups,...versions})) {
        if(stats[id]) update(stats[id],picks.slice(0,2),picks,last2,block);
      }
      update(stats.v5,top2,top10,last2,block);
      history.push({date,actual:last2,short,wide,top2,top10});
    }
    for(const [id,picks] of Object.entries(groups))
      update(training[id],picks.slice(0,2),picks,draws[i].last2,0);
  }
}
