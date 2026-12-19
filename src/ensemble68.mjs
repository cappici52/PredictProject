import {rankOf} from './rank64.mjs';
import {pattern} from './prize63.mjs';
import {variedTen} from './digits67.mjs';
import {diverse} from './selector-six.mjs';

export const experts=['dynamic','multiScale','transition1','xgb','forest'];
export const versions=['v65','multiScale','v67','v68'];
const six=fn=>Array.from({length:6},(_,p)=>fn(p));
const sum=a=>a.reduce((s,x)=>s+x,0);
const zeros=n=>Array(n).fill(0);
const stat=()=>({n:0,loss:0,rank:0,ten:0});
function score(stat,rows,actual,rank=rankOf(rows,actual)){
  stat.n++;
  stat.rank+=rank.mid;
  stat.ten+=Number(rank.rank<=10);
  stat.loss-=sum(rows.map((row,p)=>Math.log(row[+actual[p]])))/6;
}
const summary=t=>t.n?{n:t.n,loss:t.loss/t.n,rank:t.rank/t.n,ten:t.ten}:null;

export function create68() {
  const skill=Object.fromEntries(experts.map(id=>[id,zeros(6)]));
  const ablations=experts.map(id=>({id,full:stat(),without:stat()}));
  const confidence=six(()=>({n:0,expected:0,hits:0}));
  const strategies={};
  const blocks=[];
  let seen=0;
  function predict(tables) {
    const ids=experts.filter(id=>tables[id]);
    // Discount past log likelihood relative to uniform, independently per position.
    const weights=six(p=>{
      const raw=ids.map(id=>Math.exp(.5*skill[id][p]));
      const total=sum(raw);
      return Object.fromEntries(ids.map((id,i)=>[id,raw[i]/total]));
    });
    const blend=omit=>weights.map((w,p)=>{
      const active=ids.filter(id=>id!==omit);
      const total=sum(active.map(id=>w[id]));
      return Array.from({length:10},(_,d)=>sum(active.map(id=>tables[id][p][d]*w[id]))/total);
    });
    return {ids,weights,rows:blend(),blend};
  }
  function observe(pred,tables,actual,record,lists) {
    const {ids,rows,blend}=pred;
    const rank=record.ranks.v68??rankOf(rows,actual);
    for(const a of ablations) if(ids.includes(a.id)){
      score(a.full,rows,actual,rank);
      score(a.without,blend(a.id),actual);
    }
    rows.forEach((row,p)=>{
      const t=confidence[p],max=Math.max(...row);
      t.n++;
      t.expected+=max;
      t.hits+=Number(row.indexOf(max)===+actual[p]);
      for(const id of experts){
        skill[id][p]*=.97;
        if(tables[id]) skill[id][p]+=Math.log(10*tables[id][p][+actual[p]]);
      }
    });
    for(const [id,list] of Object.entries(lists)){
      if(!list.length) continue;
      const t=strategies[id]??={n:0,ten:0,coverage:0};
      t.n++;
      t.ten+=Number(list.some(x=>x.number===actual));
      t.coverage+=sum(six(p=>new Set(list.map(x=>x.number[p])).size));
    }
    if(seen++%110===0) blocks.push({from:record.date,models:{}});
    const block=blocks.at(-1);
    block.to=record.date;
    for(const id of versions)score(block.models[id]??=stat(),tables[id],actual,record.ranks[id]);
  }
  function report(){
    return {confidence,strategies,ablations:ablations.map(a=>({id:a.id,full:summary(a.full),without:summary(a.without)})),
      blocks:blocks.map(b=>({...b,models:Object.fromEntries(versions.map(id=>[id,summary(b.models[id])]))}))};
  }
  return {predict,observe,report};
}

export function lists68(rows,hundred){
  return {score:hundred.slice(0,10),coverage:variedTen(hundred),all:diverse(rows)};
}

export function describe68(draws) {
  const pairs=[];
  for(let a=0;a<5;a++)for(let b=a+1;b<6;b++){
    const counts=zeros(100),left=zeros(10),right=zeros(10);
    for(const {first} of draws){
      const x=+first[a],y=+first[b];
      counts[10*x+y]++; left[x]++; right[y]++;
    }
    const expected=counts.map((_,i)=>left[Math.floor(i/10)]*right[i%10]/draws.length);
    pairs.push({a,b,counts,expected});
  }
  const sums=zeros(55),odd=zeros(7);
  let adjacent=0,run=0;
  for(const {first} of draws){
    const t=pattern(first);
    sums[t.sum]++; odd[t.odd]++; adjacent+=Number(t.adjacent);
    const d=Array.from(first,Number);
    if(d.some((v,i)=>i>=2&&Math.abs(v-d[i-1])===1&&v-d[i-1]===d[i-1]-d[i-2]))run++;
  }
  return {pairs,sums,odd,adjacent,run,total:draws.length};
}

export function snapshot68(report,created=new Date().toISOString()){
  const {groups,top}=report.variants.v68;
  const {weights,lists}=report.lab68;
  return {policy:'V6.8-01',created,after:report.to,weights,
    models:{v68:{groups,top:top.map(x=>x.number)}},
    lists:Object.fromEntries(Object.entries(lists).map(([k,a])=>[k,a.map(x=>x.number)]))};
}

export function shared68(records){
  return records.flatMap(row=>{
    const evaluations=versions.map((id,i)=>{
      const key=65+i;
      const f=row['first'+key],e=row['evaluation'+key];
      if(f?.policy!=='V6.'+(5+i)+'-01'||f.after!==row.after||!e?.scores?.[id])return null;
      return {date:e.date,actual:e.actual,rank:e.scores[id]};
    });
    if(!evaluations.every(e=>e&&e.date===evaluations[0].date&&e.actual===evaluations[0].actual))return [];
    return [evaluations.map(e=>e.rank)];
  });
}
