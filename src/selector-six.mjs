const positions=[0,1,2,3,4,5];
const digits=[0,1,2,3,4,5,6,7,8,9];
const zeros=()=>positions.map(()=>Array(10).fill(0));
const years=Array.from({length:20},(_,i)=>i+1);
export const candidateName=(id,names)=>id.startsWith('year')?'ความถี่ '+id.slice(4)+' ปี':names[id];

function extras(train,previous) {
  const tables={};
  const counts=zeros();
  let cursor=train.length-1;
  for(const y of years) {
    const cutoff=(+previous.date.slice(0,4)-y)+previous.date.slice(4);
    while(cursor>=0 && train[cursor].date>=cutoff) {
      const row=train[cursor--];
      for(const p of positions) counts[p][+row.first[p]]++;
    }
    const n=train.length-1-cursor;
    tables['year'+y]=counts.map(row=>row.map(c=>(c+10)/(n+100)));
  }
  // For each target position, collect evidence from the other five positions of the prior draw.
  const cross=zeros();
  for(let i=1;i<train.length;i++) {
    const before=train[i-1].first;
    const matches=positions.filter(p=>before[p]===previous.first[p]).length;
    for(const p of positions)
      cross[p][+train[i].first[p]]+=matches-Number(before[p]===previous.first[p]);
  }
  tables.cross=cross.map(row=>{
    const sum=row.reduce((a,b)=>a+b,0);
    return row.map(c=>(c+20)/(sum+200));
  });
  return tables;
}

export function createSelector() {
  const history={};
  return function select(train,previous,tables,actual) {
    const pool={...extras(train,previous)};
    for(const [id,rows] of Object.entries(tables)) {
      if(id!=='uniform' && rows.length===6) pool[id]=rows;
    }
    const ids=Object.keys(pool);
    for(const id of ids) history[id]??={loss:Array(6).fill(0),n:0};
    const score=(id,p)=>history[id].loss[p]/history[id].n;
    const order=positions.map(p=>ids.filter(id=>history[id].n>=30)
      .sort((a,b)=>score(a,p)-score(b,p)));
    const chosen=order.map(ids=>ids[0]);
    const windows=order.map(ids=>ids.find(id=>id.startsWith('year')));
    const output={};
    if(train.length>=60) {
      output.auto=windows.map((id,p)=>pool[id][p]);
      output.v62=chosen.map((id,p)=>pool[id][p]);
      output.cross=pool.cross;
      output.picks=chosen.map((id,p)=>({id,year:+windows[p].slice(4),loss:score(id,p),n:history[id].n}));
      output.without={};
      for(const id of ids.filter(id=>!id.startsWith('year')).concat('years')) {
        output.without[id]=order.map((ranked,p)=>{
          const next=ranked.find(k=>id==='years'?!k.startsWith('year'):k!==id);
          return pool[next][p];
        });
      }
    }
    // Commit the observation only after freezing this draw's choices.
    if(actual) for(const id of ids) {
      history[id].n++;
      for(const p of positions) history[id].loss[p]-=Math.log(pool[id][p][+actual[p]]);
    }
    return output;
  };
}

// Use each digit once per column. Greedily maximize the product of remaining weights.
export function diverse(rows) {
  if(rows.every(r=>Math.max(...r)-Math.min(...r)<1e-12)) return [];
  const sorted=rows.map(row=>digits.slice().sort((a,b)=>row[b]-row[a]||a-b));
  return digits.map(i=>{
    const number=sorted.map(order=>order[i]).join('');
    return {number,score:rows.reduce((prod,row,p)=>prod*row[+number[p]],1)};
  });
}
