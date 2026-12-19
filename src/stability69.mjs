import {rankOf} from './rank64.mjs';

export const windows=[12,24,48,96];
export const locked=['stable67','light69','v69'];
export const compared=['v65','multiScale','v67','v68',...locked];
export const policy='V6.9-01';
const six=fn=>Array.from({length:6},(_,p)=>fn(p));
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)));};

// Minimize average loss plus variation between the four trailing horizons.
export function cost69(losses){
  const values=windows.filter(n=>n<=losses.length).map(n=>mean(losses.slice(-n)));
  return values.length?mean(values)+sd(values):Infinity;
}
export function chance69(n,k){
  return {k,expected:n*k/1e6,any:-Math.expm1(n*Math.log1p(-k/1e6))};
}

export function create69(){
  const losses={},scores=Object.fromEntries(compared.map(id=>[id,[]]));
  function predict(pool){
    const candidates={...pool};
    function pick(ids,p,fallback){
      const eligible=ids.filter(id=>candidates[id]&&losses[id]?.[p].length>=24&&
        Math.max(...candidates[id][p])-Math.min(...candidates[id][p])>1e-12);
      return eligible.reduce((a,b)=>!a||cost69(losses[b][p])<cost69(losses[a][p])?b:a,null)??fallback;
    }
    const stable=six(p=>pick(Object.keys(pool),p,'v67'));
    candidates.stable67=six(p=>pool[stable[p]][p]);
    candidates.light69=six(p=>pool.dynamic[p].map((x,d)=>(x+pool.multiScale[p][d]+pool.v67[p][d])/3));
    const picks=six(p=>pick(['light69','stable67'],p,'light69'));
    candidates.v69=six(p=>candidates[picks[p]][p]);
    return {stable,picks,candidates,tables:Object.fromEntries(locked.map(id=>[id,candidates[id]]))};
  }
  function observe(pred,tables,record){
    for(const [id,rows] of Object.entries(pred.candidates)){
      const prior=losses[id]??=six(()=>[]);
      rows.forEach((row,p)=>{
        prior[p].push(-Math.log(row[+record.actual[p]]));
        if(prior[p].length>96)prior[p].shift();
      });
    }
    for(const id of Object.keys(losses))if(!pred.candidates[id])delete losses[id];
    for(const id of compared){
      const rank=record.ranks[id]??rankOf(tables[id],record.actual);
      scores[id].push({mid:rank.mid,rank:rank.rank,loss:mean(tables[id].map((row,p)=>-Math.log(row[+record.actual[p]])))});
    }
  }
  function report(pred){
    const metrics=a=>({n:a.length,average:mean(a.map(t=>t.mid)),loss:mean(a.map(t=>t.loss)),
      hits:[1,10,100,1000,10000].map(k=>a.filter(t=>t.rank<=k).length)});
    const results=compared.map(id=>{
      const a=scores[id],blocks=[];
      for(let i=a.length;i>=24;i-=24)blocks.push(metrics(a.slice(i-24,i)).average);
      return {id,...metrics(a),blocks:blocks.length,stability:blocks.length>=2?sd(blocks):null,
        recent:windows.map(n=>a.length>=n?metrics(a.slice(-n)):null)};
    });
    return {stable:pred.stable,picks:pred.picks,results,
      costs:six(p=>['light69','stable67'].map(id=>losses[id][p].length>=24?cost69(losses[id][p]):null)),
      chance:[1,10,100,1000,10000].map(k=>chance69(scores.v69.length,k))};
  }
  return {predict,observe,report};
}

export function snapshot69(report,created=new Date().toISOString()){
  const {stable,picks}=report.lab69;
  const models=Object.fromEntries(compared.map(id=>{
    const {groups,top}=report.variants[id];
    return [id,{groups,top:top.map(t=>t.number)}];
  }));
  return {policy,created,after:report.to,stable,picks,models};
}

export function live69(records){
  const rows=records.filter(r=>r.first69?.policy===policy&&r.after===r.first69.after&&
    compared.every(id=>r.evaluation69?.scores?.[id]));
  return compared.map(id=>{
    const ranks=rows.map(r=>r.evaluation69.scores[id]);
    return {id,n:ranks.length,average:ranks.length?mean(ranks.map(t=>t.mid)):null,
      ten:ranks.filter(t=>t.rank<=10).length};
  });
}
