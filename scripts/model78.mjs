import {execFile} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {ranked} from '../src/first-prize.mjs';
import {select75} from '../src/joint75.mjs';

export const methods78=['window78','select78','genetic78','bayes78','neural78','stack78'];
export function runSearch(numbers,extra){
  const script=fileURLToPath(new URL('./search78.py',import.meta.url));
  return new Promise((resolve,reject)=>{
    const proc=execFile('python',[script],{windowsHide:true,timeout:180000,maxBuffer:20*1024*1024},(err,out)=>{
      if(err)return reject(err);
      try{resolve(JSON.parse(out));}catch(e){reject(e);}
    });
    proc.stdin.on('error',reject);
    proc.stdin.end(JSON.stringify({numbers,extra}));
  });
}
export async function snapshot78(draws,onPrediction){
  const archive=JSON.parse(await readFile(new URL('../data/archive78.json',import.meta.url),'utf8'));
  const old=archive.draws.filter(([date])=>date<draws[0].date);
  const rows=[...old,...draws.map(d=>[d.date,d.first])];
  if(draws.length<73||old.length<180||rows.some(([date,num],i)=>!/^\d{6}$/.test(num)||(i&&date<=rows[i-1][0])))
    throw Error('Invalid V7.8 archive');
  const tape=await runSearch(rows.slice(0,-1).map(r=>r[1]),old.length);
  const n=draws.length-70;
  if(tape.length!==n+1)throw Error('Incomplete V7.8 replay');
  const models={},sizes=[0,0,0];
  const results=[...methods78,'auto78'].map(id=>({id,loss:0,hits:0,blocks:[0,0,0]}));
  for(const [i,row] of tape.entries()){
    const part=Math.floor(3*i/n);
    if(i<n)sizes[part]++;
    for(const [m,s] of results.entries()){
      const groups=row.groups[m===6?methods78.indexOf(row.choice):m];
      if(!groups||groups.length!==6||groups.some(g=>g.length!==10||g.some(x=>!Number.isFinite(x)||x<=0)||Math.abs(g.reduce((a,b)=>a+b,0)-1)>1e-8))
        throw Error('Invalid V7.8 distribution');
      const top=ranked(groups).map(x=>x.number);
      if(s.id==='stack78')onPrediction?.(i+70,groups);
      if(i===n){
        const {spread}=select75(groups.map((g,p)=>p?Array(10).fill(g):[g]));
        models[s.id]={groups,top,spread};
        continue;
      }
      const number=draws[i+70].first;
      const loss=groups.reduce((a,g,p)=>a-Math.log(g[number[p]])/6,0);
      s.loss+=loss/n;
      s.blocks[part]+=loss;
      s.hits+=Number(top.includes(number));
    }
  }
  for(const s of results)s.blocks=s.blocks.map((v,i)=>v/sizes[i]);
  return {policy:'V7.8-01',after:draws.at(-1).date,through:draws.at(-2).date,created:new Date().toISOString(),
    models,choice:tape.at(-1).choice,weights:tape.at(-1).weights,
    audit:{from:draws[70].date,n,sizes,results,extra:old.length,oldest:old[0][0]}};
}
