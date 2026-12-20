// Conditional distribution of each digit given its left neighbour in the SAME ticket.
// A skipped draw is never used, including for calibration and tie breaking.
export const methods75=['chain','frequency','repeat','transition'];
export const skips75=[1,3,5,10];
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const ten=fn=>seq(10,fn);
const log=w=>Math.round(Math.log(w)*1e12);
const prior=1000;

export function fit75(draws,end,skip,method){
  if(!skips75.includes(skip)||!methods75.includes(method)||end<=skip||end>draws.length)
    throw Error('Invalid training window');
  const n=end-skip;
  return seq(6,p=>{
    const counts=ten(()=>0),pairs=ten(()=>ten(()=>0));
    let same=0;
    for(let i=0;i<n;i++){
      const number=draws[i].first,d=+number[p];
      counts[d]++;
      if(p){
        const left=+number[p-1];
        pairs[left][d]++;
        if(left===d)same++;
      }
    }
    const marginal=counts.map(c=>(c+prior/10)/(n+prior));
    if(method==='transition'){
      // Two-step transitions when skipping one draw, etc. Both endpoints
      // of every historical pair must precede the excluded window.
      const source=draws[n-1].first[p],next=ten(()=>0);
      let total=0;
      for(let j=skip+1;j<n;j++)if(draws[j-skip-1].first[p]===source){
        next[draws[j].first[p]]++;
        total++;
      }
      const weights=next.map(c=>(c+prior/10)/(total+prior));
      return p?ten(()=>weights):[weights];
    }
    if(!p)return [marginal];
    if(method==='frequency')return ten(()=>marginal);
    if(method==='repeat'){
      const w=(same+prior/10)/(n+prior);
      return ten(left=>ten(d=>left===d?w:(1-w)*marginal[d]/(1-marginal[left])));
    }
    return pairs.map(row=>{
      const total=row.reduce((s,x)=>s+x,0);
      return row.map((x,d)=>(x+prior*marginal[d])/(total+prior));
    });
  });
}

export function loss75(rows,number){
  return rows.reduce((sum,table,p)=>sum-Math.log(table[p?+number[p-1]:0][number[p]]),0)/6;
}

// Best possible suffix per state. A max heap expands only promising prefixes.
// Equal scores use the smallest possible completion, preserving leading zeros.
export function select75(rows){
  const scores=rows.map(table=>table.map(row=>row.map(log)));
  const best=Array(7);
  best[6]=ten(()=>0);
  for(let p=5;p>=0;p--)best[p]=scores[p].map(row=>Math.max(...row.map((x,d)=>x+best[p+1][d])));
  const heap=[];
  const ahead=(a,b)=>a.bound>b.bound||(a.bound===b.bound&&a.min<b.min);
  function push(x){
    let i=heap.length;
    while(i>0){
      const parent=(i-1)>>1;
      if(!ahead(x,heap[parent]))break;
      heap[i]=heap[parent];i=parent;
    }
    heap[i]=x;
  }
  function pop(){
    const head=heap[0],last=heap.pop();
    if(heap.length){
      let i=0;
      while(2*i+1<heap.length){
        let j=2*i+1;
        if(j+1<heap.length&&ahead(heap[j+1],heap[j]))j++;
        if(!ahead(heap[j],last))break;
        heap[i]=heap[j];i=j;
      }
      heap[i]=last;
    }
    return head;
  }
  push({number:'',score:0,left:0,min:0,bound:best[0][0]});
  const top=[],spread=[];
  while(spread.length<10){
    const {number,score,left}=pop(),p=number.length;
    if(p===6){
      if(top.length<10)top.push(number);
      if(spread.every(other=>{
        let diff=0;
        for(let j=0;j<6;j++)if(other[j]!==number[j]&&++diff>=3)return true;
        return false;
      }))spread.push(number);
      continue;
    }
    for(let d=0;d<10;d++){
      const next=score+scores[p][left][d];
      push({number:number+d,left:d,score:next,bound:next+best[p+1][d],min:Number(number+d)*10**(5-p)});
    }
  }
  return {top,spread};
}

export function snapshot75(draws){
  if(draws.length<72||draws.some((d,i)=>!/^\d{6}$/.test(d.first)||(i&&d.date<=draws[i-1].date)))
    throw Error('Invalid first-prize archive');
  const n=draws.length-70,results=[],models={};
  for(const method of methods75)for(const skip of skips75){
    const stats={method,skip,loss:0,lastLoss:0,hits:0,spreadHits:0,correct:0};
    for(let i=70;i<draws.length;i++){
      const rows=fit75(draws,i,skip,method);
      const {top,spread}=select75(rows);
      const actual=draws[i].first,loss=loss75(rows,actual);
      stats.loss+=loss/n;
      if(i>=draws.length-100)stats.lastLoss+=loss/Math.min(100,n);
      stats.hits+=Number(top.includes(actual));
      stats.spreadHits+=Number(spread.includes(actual));
      stats.correct+=[...top[0]].filter((d,p)=>d===actual[p]).length;
    }
    results.push(stats);
    const rows=fit75(draws,draws.length,skip,method);
    const id=skip===1?method:method+skip;
    models[id]={rows,...select75(rows),through:draws.at(-1-skip).date};
  }
  return {policy:'V7.5-01',after:draws.at(-1).date,through:draws.at(-2).date,
    created:new Date().toISOString(),models,audit:{n,from:draws[70].date,results}};
}

export function evaluate75(snapshot,next){
  if(snapshot?.policy!=='V7.5-01'||next?.source!=='glo'||next.date<=snapshot.after)return null;
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date(snapshot.created));
  if(day>=next.date)return {excluded:true};
  const scores={};
  for(const [id,m] of Object.entries(snapshot.models)){
    scores[id]={loss:loss75(m.rows,next.first),hit:m.top.includes(next.first),spreadHit:m.spread.includes(next.first)};
  }
  return {date:next.date,actual:next.first,scores};
}
