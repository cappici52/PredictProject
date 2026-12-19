import { scores, rank, MODEL_NAMES } from './engine.mjs';
import { sixDistributions, rankSixPositions, SIX_MODEL_NAMES } from './six-engine.mjs';

const extras = { multi:'เฉลี่ยหลายช่วงปี', blend:'ผสมตามผลงาน', adaptive:'เลือกใหม่ทุกงวด' };
export const namesFor = six => ({
  uniform:'โอกาสเท่ากัน', ...(six ? SIX_MODEL_NAMES : MODEL_NAMES), ...extras
});

function average(tables, weights) {
  const total = weights.reduce((a,b)=>a+b,0);
  return tables[0].map((row,p)=>row.map((_,d)=>
    tables.reduce((sum,table,i)=>sum+table[p][d]*weights[i],0)/total));
}

export function windowsOf(train, date, years) {
  const spans = [...new Set([1,3,5,10,20,years])].filter(y=>y<=years).sort((a,b)=>a-b);
  const windows = [];
  for (const years of spans) {
    const start = (Number(date.slice(0,4))-years)+date.slice(4);
    const rows = train.filter(d=>d.date>=start);
    if (rows.length && rows.length!==windows.at(-1)?.rows.length) windows.push({years,rows});
  }
  return windows;
}

export function distributions(train, previous, windows, six, losses) {
  const base = six ? Object.keys(SIX_MODEL_NAMES) : ['uniform',...Object.keys(MODEL_NAMES)];
  const tables = {};
  for (const id of base) {
    tables[id] = six ? sixDistributions(train,id,previous)
      : [id==='uniform' ? Array(100).fill(.01) : scores(train,id,previous)];
  }
  tables.multi = average(windows.map(({rows})=>six
    ? sixDistributions(rows,'smoothed') : [scores(rows,'frequency')]),windows.map(()=>1));
  const ids = Object.keys(tables);
  const best = Math.min(...ids.map(id=>losses[id]));
  const weights = ids.map(id=>Math.exp((best-losses[id])*.5));
  tables.blend = average(Object.values(tables),weights);
  const chosen = Object.keys(tables).reduce((a,b)=>losses[b]<losses[a]?b:a);
  tables.adaptive = tables[chosen];
  return {tables,chosen};
}

function picks(table,six) {
  if (table.every(row=>Math.max(...row)-Math.min(...row)<1e-12)) return [];
  return (six?rankSixPositions(table):rank(table[0]).slice(0,10)).map(r=>r.number);
}

function walk(draws,context,years,six) {
  const names = namesFor(six);
  const ids = Object.keys(names);
  const losses = Object.fromEntries(ids.map(id=>[id,0]));
  const stats = ids.map(id=>({id,loss:0,hits:0,ten:0,issued:0}));
  const start = Math.floor(draws.length*.8);
  for (let i=Math.floor(draws.length*.5);i<=draws.length;i++) {
    const train = draws.slice(0,i);
    const previous = i===draws.length ? context : train.at(-1);
    const windows = windowsOf(train,previous.date,years);
    const {tables,chosen} = distributions(train,previous,windows,six,losses);
    if (i===draws.length) {
      const total = i-start;
      return {chosen,total,from:draws[start].date,to:draws.at(-1).date,
        windows:windows.map(({years,rows})=>({years,count:rows.length})),
        numbers:picks(tables.adaptive,six),blend:picks(tables.blend,six),
        stats:stats.map(row=>({...row,loss:row.loss/total})).sort((a,b)=>a.loss-b.loss)};
    }
    const actual = six ? draws[i].first : draws[i].last2;
    // All distributions and the selection are fixed before observing this draw.
    for (const row of stats) {
      const table = tables[row.id];
      const loss = six ? -table.reduce((sum,pos,j)=>sum+Math.log(pos[+actual[j]]),0)/6
        : -Math.log(table[0][+actual]);
      losses[row.id]+=loss;
      if (i<start) continue;
      row.loss+=loss;
      const list = picks(table,six);
      if (!list.length) continue;
      row.issued++;
      if (list.slice(0,six?1:2).includes(actual)) row.hits++;
      if (list.includes(actual)) row.ten++;
    }
  }
}

export function forecast(draws,context,years) {
  if (draws.length<60) return null;
  return {two:walk(draws,context,years,false),six:walk(draws,context,years,true)};
}
