const families={
  74:['v73','v74'],
  75:['chain','frequency','repeat','transition'].flatMap(name=>['','3','5','10'].map(skip=>name+skip)),
  76:['forest76','boost76','markov76','bayes76','pattern76','anomaly76']
};
export const threshold77=Object.values(families).flat().length/.05;
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'});

// A frozen joint probability divided by 10^-6 is a likelihood ratio against
// uniform digits. Track the running maximum for a time-uniform test.
export function evidence77(records,cutoff){
  const ordered=records.filter(r=>r.after>=cutoff).sort((a,b)=>a.after.localeCompare(b.after));
  return Object.entries(families).flatMap(([version,ids])=>ids.map(id=>{
    const seen=new Set();
    let logRatio=0,peak=0,totalLoss=0,hits=0;
    for(const r of ordered){
      const snapshot=r['first'+version],e=r['evaluation'+version],score=e?.scores?.[id];
      const model=snapshot?.models?.[id];
      if(!model||!score||e.excluded||snapshot.policy!=='V7.'+version[1]+'-01'||
        snapshot.after!==r.after||!e.date||e.date<=r.after||seen.has(e.date)||
        !Number.isFinite(Date.parse(snapshot.created))||day.format(new Date(snapshot.created))>=e.date||
        !/^\d{6}$/.test(e.actual))continue;
      // V7.5 is a joint model; the server scores its conditional tables.
      const loss=version==='75'?score.loss:model.groups.reduce((s,row,p)=>s-Math.log(row[e.actual[p]])/6,0);
      if(!Number.isFinite(loss)||loss<0)continue;
      seen.add(e.date);
      logRatio+=6*(Math.log(10)-loss);
      peak=Math.max(peak,logRatio);
      totalLoss+=loss;
      hits+=Number(model.top.includes(e.actual));
    }
    return {id,version,n:seen.size,hits,loss:seen.size?totalLoss/seen.size:null,logRatio,peak,
      passed:peak>=Math.log(threshold77)};
  }));
}
