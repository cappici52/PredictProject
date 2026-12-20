const positions=fn=>Array.from({length:6},(_,p)=>fn(p));

// Match the rounded log scores and numeric tie break used by ranked().
export function digitOrder81(row){
  const scores=row.map(x=>Math.round(Math.log(x)*1e12));
  return scores.map((_,d)=>d).sort((a,b)=>scores[b]-scores[a]||a-b);
}

export function diagnostics81(){
  const models=new Map();
  function observe(id,groups,actual,previous,date){
    if(!models.has(id))models.set(id,{
      id,n:0,overlap:Array(7).fill(0),actualOverlap:Array(7).fill(0),
      digits:positions(()=>({one:0,three:0,loss:0,confidence:0,repeat:0,repeatHit:0,
        actualRepeat:0,tail:0,worst:null}))
    });
    const item=models.get(id);
    item.n++;
    let overlap=0,actualOverlap=0;
    groups.forEach((row,p)=>{
      const d=item.digits[p],order=digitOrder81(row),chosen=order[0];
      const truth=Number(actual[p]),last=Number(previous[p]),rank=order.indexOf(truth)+1;
      d.one+=Number(rank===1);
      d.three+=Number(rank<=3);
      d.tail+=Number(rank>=8);
      d.confidence+=row[chosen];
      d.loss-=Math.log(row[truth]);
      if(chosen===last){
        overlap++;
        d.repeat++;
        d.repeatHit+=Number(chosen===truth);
      }
      if(truth===last){d.actualRepeat++;actualOverlap++;}
      if(rank>1&&(!d.worst||row[truth]<d.worst.weight)){
        d.worst={date,chosen,truth,rank,weight:row[truth],leaderWeight:row[chosen]};
      }
    });
    item.overlap[overlap]++;
    item.actualOverlap[actualOverlap]++;
  }
  function report(from,to){
    return {policy:'V8.1-01',from,to,models:[...models.values()].map(m=>({
      ...m,digits:m.digits.map(d=>({...d,loss:d.loss/m.n,confidence:d.confidence/m.n}))
    }))};
  }
  return {observe,report};
}
