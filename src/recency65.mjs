import {rankOf} from './rank64.mjs';

export const policy='V6.5-01';
export const contenders=['recent24','noCross','auto','hybrid','dynamic','byDigit'];
const six=()=>Array(6).fill(0);
const sum=values=>values.reduce((a,b)=>a+b,0);
const best=(list,value)=>list.reduce((a,b)=>value(b)<value(a)?b:a);

// A half-life controls exponential decay, not a hard cutoff.
// Only evidence decays. The smoothing prior stays at five observations per digit.
export function createGrid() {
  const grid=Array.from({length:118},(_,i)=>({
    half:i+3,decay:2**(-1/(i+3)),loss:six(),counts:six().map(()=>Array(10).fill(0))
  }));
  let seen=0;
  function observe(first) {
    for(const c of grid) for(let p=0;p<6;p++) {
      const row=c.counts[p];
      if(seen>=30) c.loss[p]-=Math.log((5+row[+first[p]])/(50+sum(row)));
      for(let d=0;d<10;d++) row[d]*=c.decay;
      row[+first[p]]++;
    }
    seen++;
  }
  function weights(c,p) {
    const row=c.counts[p], total=50+sum(row);
    return row.map(n=>(n+5)/total);
  }
  function select() {
    const chosen=best(grid,c=>sum(c.loss));
    const per=six().map((_,p)=>best(grid,c=>c.loss[p]));
    return {half:chosen.half,halves:per.map(c=>c.half),
      dynamic:six().map((_,p)=>weights(chosen,p)),byDigit:per.map(weights)};
  }
  function sensitivity() {
    return grid.map(c=>({half:c.half,loss:sum(c.loss)/(6*(seen-30)),
      digits:six().map((_,p)=>{const w=weights(c,p);return w.indexOf(Math.max(...w));}).join('')}));
  }
  return {observe,select,sensitivity,grid,weights};
}

export function createV65(initial) {
  const grid=createGrid();
  for(const row of initial) grid.observe(row.first);
  const results=Object.fromEntries(contenders.map(id=>[id,{rank:0,loss:0}]));
  let rounds=0;
  function predict(tables) {
    const {half,halves,dynamic,byDigit}=grid.select();
    // V6.6 challenger stays outside the frozen V6.5 selection rule.
    const multiScale=six().map((_,p)=>{
      const rows=[3,24,96].map(h=>grid.weights(grid.grid[h-3],p));
      return rows[0].map((v,d)=>(v+rows[1][d]+rows[2][d])/3);
    });
    const hybrid=tables.recent24.map((row,p)=>row.map((v,d)=>
      .4*v+.35*tables.noCross[p][d]+.25*tables.auto[p][d]));
    const candidates={...tables,dynamic,byDigit,hybrid};
    // Equal weighting of normalized mean rank and per-digit loss relative to uniform.
    const cost=id=>results[id].rank/500000.5+results[id].loss/Math.log(10);
    const chosen=best(contenders,cost);
    return {half,halves,chosen,rounds,tables:{dynamic,byDigit,hybrid,multiScale,v65:candidates[chosen]}};
  }
  function observe(tables,actual,ranks) {
    for(const id of contenders) {
      const rows=tables[id];
      const metric=ranks[id]??rankOf(rows,actual);
      results[id].rank+=metric.mid;
      for(let p=0;p<6;p++) results[id].loss-=Math.log(rows[p][+actual[p]])/6;
    }
    grid.observe(actual);
    rounds++;
  }
  return {predict,observe,sensitivity:grid.sensitivity};
}

export function frozenForecast(report,created=new Date().toISOString()) {
  const {chosen,half,halves}=report.recency;
  const models={};
  for(const id of [...contenders,'v65']) {
    const {groups,top}=report.variants[id];
    models[id]={groups,top:top.map(t=>t.number)};
  }
  return {policy,created,after:report.to,chosen,half,halves,models};
}

// Evaluate archived predictions without rebuilding models from revised history.
export function scoreFrozen(snapshot,next) {
  if(!next || next.source!=='glo' || next.date<=snapshot.after) return null;
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date(snapshot.created));
  if(day>=next.date) return {excluded:true};
  const scores={};
  for(const [id,m] of Object.entries(snapshot.models)) {
    if(m.top.length) scores[id]=rankOf(m.groups,next.first);
  }
  return {date:next.date,actual:next.first,scores};
}
