export const limits=[10,20,50,100,729];
export const compareIds=['combined','v62','noCross','auto','v63'];
const sources=['noCross','auto','ensemble','recent24','forest','xgb'];
const six=()=>Array(6).fill(0);

export function adaptiveMix() {
  const losses=Object.fromEntries(sources.map(id=>[id,six()]));
  return (tables,actual)=>{
    const ids=sources.filter(id=>tables[id]);
    const weights=six().map((_,p)=>{
      const best=Math.min(...ids.map(id=>losses[id][p]));
      const raw=ids.map(id=>Math.exp((best-losses[id][p])/2));
      const sum=raw.reduce((a,b)=>a+b,0);
      return Object.fromEntries(ids.map((id,i)=>[id,raw[i]/sum]));
    });
    const rows=weights.map((w,p)=>Array.from({length:10},(_,k)=>
      ids.reduce((sum,id)=>sum+w[id]*tables[id][p][k],0)));
    // Only completed rounds may influence the next set of weights.
    if(actual) for(const id of ids) for(let p=0;p<6;p++)
      losses[id][p]-=Math.log(tables[id][p][+actual[p]]);
    return {rows,weights};
  };
}

export function shortlist(rows) {
  if(rows.every(row=>Math.max(...row)-Math.min(...row)<1e-12)) return [];
  return rows.map(row=>row.map((score,digit)=>({digit:String(digit),score}))
    .sort((a,b)=>b.score-a.score||a.digit.localeCompare(b.digit)).slice(0,3));
}

export function combinations(choices) {
  if(!choices.length) return [];
  let list=[{number:'',score:1}];
  for(const options of choices) list=list.flatMap(prefix=>options.map(({digit,score})=>({
    number:prefix.number+digit,score:prefix.score*score
  })));
  return list.sort((a,b)=>b.score-a.score||a.number.localeCompare(b.number));
}

export function pattern(number) {
  const d=Array.from(number,Number);
  return {sum:d.reduce((a,b)=>a+b,0),odd:d.filter(n=>n%2).length,
    repeat:new Set(d).size<6,adjacent:d.some((n,i)=>i>0&&d[i-1]===n)};
}

export function measurePool(rows,actual) {
  const choices=shortlist(rows);
  if(!choices.length) return null;
  const digits=choices.map(row=>row.map(x=>x.digit).join(''));
  const covered=digits.every((options,p)=>options.includes(actual[p]));
  const rank=covered?combinations(choices).findIndex(t=>t.number===actual)+1:null;
  return {digits,rank};
}

export function summarize(history,id) {
  const blocks=Array.from({length:Math.min(4,history.length)},()=>({n:0,correct:0,three:0}));
  const summary={issued:0,byDigit:six(),coverage:Object.fromEntries(limits.map(n=>[n,0])),blocks};
  history.forEach((h,i)=>{
    const block=blocks[Math.floor(i*blocks.length/history.length)];
    block.from??=h.date;
    block.to=h.date;
    const hit=h.pools[id];
    if(!hit) return;
    summary.issued++;
    block.n++;
    for(let p=0;p<6;p++) {
      if(h.primary[id][p]===h.actual[p]) block.correct++;
      if(hit.digits[p].includes(h.actual[p])) {block.three++;summary.byDigit[p]++;}
    }
    if(hit.rank) for(const k of limits) if(hit.rank<=k) summary.coverage[k]++;
  });
  return summary;
}

export function journalSnapshot(report,created=new Date().toISOString()) {
  const groups={},pools={};
  for(const [id,variant] of Object.entries(report.variants)) {
    groups[id]=variant.top.map(t=>t.number);
    if(compareIds.includes(id)) pools[id]=combinations(shortlist(variant.positions)).map(t=>t.number);
  }
  groups.spread=report.variants.v62.spread.map(t=>t.number);
  return {created,groups,pools};
}

export function liveResults(records) {
  const scores={};
  for(const {actual,first63,excluded63,excluded} of records) {
    if(!actual||!first63||excluded63||excluded) continue;
    for(const [id,list] of Object.entries(first63.groups)) {
      if(!list.length) continue;
      const row=scores[id]??={id,n:0,primary:0,ten:0,correct:0,pool:0};
      row.n++;
      row.primary+=Number(list[0]===actual.first);
      row.ten+=Number(list.includes(actual.first));
      row.correct+=[...actual.first].filter((digit,p)=>digit===list[0][p]).length;
      if(first63.pools[id]?.includes(actual.first)) row.pool++;
    }
  }
  return Object.values(scores).sort((a,b)=>b.primary/b.n-a.primary/a.n||b.ten/b.n-a.ten/a.n);
}
