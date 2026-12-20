import {readFile,writeFile,rename} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

const error=status=>Object.assign(new Error('Ledger request failed'),{status});
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e11;
function valid(e){
  return e&&typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&
    Number.isFinite(Date.parse(e.date))&&new Date(e.date).toISOString().startsWith(e.date)&&
    money(e.cost)&&e.cost>0&&(e.received===null||money(e.received));
}

// Amounts are integer satang. This file is independent from the frozen forecasts.
export function expenses79(file){
  let busy=false;
  async function read(){
    let raw;
    try{raw=await readFile(file,'utf8');}
    catch(e){if(e.code==='ENOENT')return {revision:0,entries:[]};throw e;}
    const state=JSON.parse(raw);
    if(!Number.isSafeInteger(state.revision)||!Array.isArray(state.entries)||!state.entries.every(valid)||
      new Set(state.entries.map(e=>e.date)).size!==state.entries.length)throw error(500);
    return state;
  }
  async function save(input){
    if(busy)throw error(409);
    busy=true;
    try{
      const state=await read();
      if(input?.revision!==state.revision)throw error(409);
      const {op,date,cost,received,original}=input;
      if(!['add','edit','remove'].includes(op))throw error(400);
      const entries=state.entries;
      const index=entries.findIndex(e=>e.date===original);
      if(op!=='add'&&index<0)throw error(400);
      if(op==='remove')entries.splice(index,1);
      else{
        const entry={date,cost,received};
        if(!valid(entry))throw error(400);
        if(entries.some((e,i)=>e.date===date&&(op==='add'||i!==index)))throw error(422);
        if(op==='add')entries.push(entry);
        else entries[index]=entry;
      }
      entries.sort((a,b)=>b.date.localeCompare(a.date));
      state.revision++;
      const tmp=file+'.'+randomUUID()+'.tmp';
      await writeFile(tmp,JSON.stringify(state),{flag:'wx'});
      await rename(tmp,file);
      return state;
    }finally{busy=false;}
  }
  return async function handle(req,res){
    const send=(status,body)=>{
      res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});
      res.end(JSON.stringify(body));
    };
    try{
      if(req.method==='GET')return send(200,await read());
      if(req.method!=='POST')throw error(405);
      let raw='';
      for await(const chunk of req){
        raw+=chunk;
        if(raw.length>2048)throw error(413);
      }
      let input;
      try{input=JSON.parse(raw);}catch{throw error(400);}
      send(200,await save(input));
    }catch(e){send(e.status??500,{error:true});}
  };
}
