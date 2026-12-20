import {execFile} from 'node:child_process';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';

export async function load76(draws){
  const path=fileURLToPath(new URL('../data/trees76.json',import.meta.url));
  const script=fileURLToPath(new URL('./trees76.py',import.meta.url));
  const input=JSON.stringify(draws.slice(0,-1).map(d=>d.first));
  const code=await readFile(script,'utf8');
  try{
    const cache=JSON.parse(await readFile(path,'utf8'));
    if(cache.input===input&&cache.code===code&&cache.rows?.length===draws.length-69)return cache.rows;
  }catch{/* regenerate a missing or incomplete cache */}
  const rows=await new Promise((resolve,reject)=>{
    const child=execFile('python',[script],{windowsHide:true,timeout:240000,maxBuffer:16*1024*1024},(err,out)=>{
      if(err)return reject(err);
      try{resolve(JSON.parse(out));}catch(e){reject(e);}
    });
    child.stdin.on('error',reject);
    child.stdin.end(input);
  });
  const tmp=path+'.'+randomUUID()+'.tmp';
  await writeFile(tmp,JSON.stringify({input,code,rows}));
  await rename(tmp,path);
  return rows;
}
