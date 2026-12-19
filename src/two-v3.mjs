import { MODEL_NAMES, scores, rank } from './engine.mjs';

export const labels = {
  ...MODEL_NAMES, bayes:'เบย์รายหลัก', markov:'มาร์คอฟรายหลัก',
  online:'เรียนรู้รายงวด · Softmax', mixed:'ผสมปรับน้ำหนัก'
};
const ids = Object.keys(labels);
const components = ids.filter(id=>id!=='mixed');
const zeros = n=>Array(n).fill(0);
const matrix = n=>Array.from({length:n},()=>zeros(10));
const joint = ([a,b])=>Array.from({length:100},(_,i)=>a[Math.floor(i/10)]*b[i%10]);

// Exact upper tail for the small fixed probabilities used by this dashboard.
function tail(n,k,p) {
  if (!k) return 1;
  let mass=(1-p)**n, sum=0;
  for(let j=1;j<=n;j++) {
    mass*=((n-j+1)/j)*(p/(1-p));
    if(j>=k) sum+=mass;
  }
  return Math.min(1,sum);
}

function features(previous) {
  return [0,...[...previous.last2,...previous.first.slice(-2)].map((d,i)=>1+i*10+Number(d))];
}

function predict(weights,active) {
  const logits=zeros(10).map((_,d)=>active.reduce((sum,f)=>sum+weights[f][d],0));
  const max=Math.max(...logits);
  const exps=logits.map(x=>Math.exp(x-max));
  const total=exps.reduce((a,b)=>a+b,0);
  return exps.map(x=>x/total);
}

function inspectDigits(counts,n) {
  return counts.map(row=>row.map((count,digit)=>{
    const p=count>=n/10 ? tail(n,count,.1) : 1-tail(n,count+1,.1);
    return {digit,count,adjusted:Math.min(1,Math.max(0,p)*2*20*20)};
  }));
}

function ordered(table) {
  return Math.max(...table)-Math.min(...table)<1e-12 ? [] : rank(table).slice(0,10);
}

export function analyzeTwo(draws,context=draws.at(-1),observe=null) {
  const n=draws.length;
  if(n<60) return null;
  const start=Math.floor(.75*n), total=n-start;
  const counts=matrix(2), transitions=[matrix(10),matrix(10)];
  const weights=[matrix(41),matrix(41)];
  const stats=ids.map(id=>({id,hits:0,ten:0,issued:0,loss:0}));
  const cumulative=Object.fromEntries(components.map(id=>[id,0]));
  const history=[];
  for(let i=0;i<=n;i++) {
    const previous=i===n?context:draws[i-1];
    const active=previous?features(previous):[0];
    const online=weights.map(w=>predict(w,active));
    if(i>=30) {
      const train=draws.slice(0,i);
      const tables=Object.fromEntries(Object.keys(MODEL_NAMES).map(id=>[id,scores(train,id,previous)]));
      const prior=counts.map(row=>row.map(c=>(c+10)/(i+100)));
      tables.bayes=joint(prior);
      tables.markov=joint(prior.map((row,pos)=>{
        const observed=transitions[pos][Number(previous.last2[pos])];
        const sample=observed.reduce((a,b)=>a+b,0);
        return row.map((p,d)=>(observed[d]+30*p)/(sample+30));
      }));
      tables.online=joint(online);
      const best=Math.min(...Object.values(cumulative));
      const raw=components.map(id=>Math.exp((best-cumulative[id])/2));
      const sum=raw.reduce((a,b)=>a+b,0);
      const shares=Object.fromEntries(components.map((id,j)=>[id,raw[j]/sum]));
      tables.mixed=zeros(100).map((_,d)=>components.reduce((s,id)=>s+shares[id]*tables[id][d],0));
      observe?.(i,tables.mixed);
      if(i===n) {
        const correction=ids.length*2*20;
        for(const row of stats) {
          row.loss/=total;
          // Skipping a draw is data dependent. Only test complete runs.
          const adjusted=(hits,p)=>row.issued===total?Math.min(1,tail(total,hits,p)*correction):null;
          row.p2=adjusted(row.hits,.02);
          row.p10=adjusted(row.ten,.10);
          row.share=shares[row.id];
        }
        const top=ordered(tables.mixed).map(item=>{
          const d=Number(item.number);
          const driver=components.reduce((a,b)=>shares[a]*(tables[a][d]-.01)>=shares[b]*(tables[b][d]-.01)?a:b);
          return {...item,driver,delta:shares[driver]*(tables[driver][d]-.01),
            count:draws.filter(draw=>draw.last2===item.number).length};
        });
        return {stats:stats.sort((a,b)=>a.loss-b.loss),history,top,total,correction,
          bias:inspectDigits(counts,n),from:draws[start].date,to:draws.at(-1).date};
      }
      const actual=draws[i].last2;
      for(const row of stats) {
        const table=tables[row.id];
        const loss=-Math.log(table[Number(actual)]);
        if(row.id!=='mixed') cumulative[row.id]+=loss;
        if(i<start) continue;
        row.loss+=loss;
        const numbers=ordered(table).map(t=>t.number);
        if(numbers.length) row.issued++;
        if(numbers.slice(0,2).includes(actual)) row.hits++;
        if(numbers.includes(actual)) row.ten++;
        if(row.id==='mixed') history.push({date:draws[i].date,numbers,actual});
      }
    }
    // Update only after scoring this observation.
    for(let pos=0;pos<2;pos++) {
      const y=Number(draws[i].last2[pos]);
      counts[pos][y]++;
      if(previous) transitions[pos][Number(previous.last2[pos])][y]++;
      for(const f of active) for(let d=0;d<10;d++) {
        weights[pos][f][d]+=.04*((d===y?1:0)-online[pos][d]);
      }
    }
  }
}
