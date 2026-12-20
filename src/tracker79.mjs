const families={
  67:['v67'],
  82:['v82'],
  80:['champion80','v80'],
  74:['v73','v74'],
  75:['chain','frequency','repeat','transition'].flatMap(id=>['','3','5','10'].map(k=>id+k)),
  76:['forest76','boost76','markov76','bayes76','pattern76','anomaly76'],
  78:['window78','select78','genetic78','bayes78','neural78','stack78','auto78']
};
export const rules79={price:80,prize:6000000,cutoff:'2026-12-17',chance:10/1e6};
export const limit79=Object.values(families).flat().length/.05;
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'});
const validNumber=x=>typeof x==='string'&&/^\d{6}$/.test(x);

// Fixed alternatives for a sequential test of exact Top 10 hits. Each
// likelihood ratio has conditional mean one under fair independent draws.
// Their average remains valid when checked every draw. No tuning on results.
export function evidence79(n,hits){
  const p=rules79.chance;
  const logs=[.00002,.0001,.001,.01,.1].map(q=>
    hits*Math.log(q/p)+(n-hits)*(Math.log1p(-q)-Math.log1p(-p)));
  const max=Math.max(...logs);
  return max+Math.log(logs.reduce((s,l)=>s+Math.exp(l-max),0)/logs.length);
}

export function track79(data){
  if(!data?.integrity?.ok||data.journalError)return [];
  const draws=data.draws;
  const indices=new Map(draws.map((d,i)=>[d.date,i]));
  const records=data.records.filter(r=>r.after>=rules79.cutoff&&indices.has(r.after))
    .sort((a,b)=>a.after.localeCompare(b.after));
  return Object.entries(families).flatMap(([version,ids])=>ids.map(id=>{
    const seen=new Set(),history=[];
    let hits=0,excluded=0,pending=null,firstSignal=null,peak=0;
    for(const row of records){
      const snapshot=row['first'+version],top=snapshot?.models?.[id]?.top;
      if(!top)continue;
      if(snapshot.policy!=='V'+version[0]+'.'+version[1]+'-01'||snapshot.after!==row.after||
        !Array.isArray(top)||top.length!==10||new Set(top).size!==10||
        !top.every(validNumber)||!Number.isFinite(Date.parse(snapshot.created))){
        excluded++;continue;
      }
      const next=draws[indices.get(row.after)+1];
      if(!next){pending={after:row.after,top,created:snapshot.created};continue;}
      const e=row['evaluation'+version];
      if(next.source!=='glo'||!validNumber(next.first)||day.format(new Date(snapshot.created))>=next.date||
        !e?.scores?.[id]||e.excluded||e.date!==next.date||e.actual!==next.first||seen.has(next.date)){
        excluded++;continue;
      }
      seen.add(next.date);
      const index=top.indexOf(next.first);
      history.push({date:next.date,actual:next.first,created:snapshot.created,top,index});
      hits+=Number(index>=0);
      peak=Math.max(peak,evidence79(history.length,hits));
      if(!firstSignal&&peak>=Math.log(limit79))firstSignal=next.date;
    }
    const n=history.length;
    return {id,version,history,n,hits,excluded,pending,peak,firstSignal,logEvidence:evidence79(n,hits)};
  }));
}

export function simulate79(model,count){
  if(!Number.isInteger(count)||count<1||count>10)throw Error('Invalid count');
  const hits=model.history.filter(r=>r.index>=0&&r.index<count).length;
  const cost=model.history.length*count*rules79.price;
  const gross=hits*rules79.prize;
  return {cost,gross,net:gross-cost,hits};
}

export function totals79(entries){
  let spent=0,settled=0,received=0,pending=0;
  for(const e of entries){
    spent+=e.cost;
    if(e.received===null){pending++;continue;}
    settled+=e.cost;
    received+=e.received;
  }
  return {spent,received,pending,settled,net:received-settled};
}
