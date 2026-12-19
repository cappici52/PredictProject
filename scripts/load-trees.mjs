import {execFile} from 'node:child_process';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./trees-v5.py',import.meta.url));

export async function loadTrees(draws,firstPrize=false) {
  const path=fileURLToPath(new URL(firstPrize?'../data/trees-six.json':'../data/trees-v5.json',import.meta.url));
  const input=JSON.stringify(draws.map(({date,first,last2})=>({date,first,last2})));
  try {
    const cached=JSON.parse(await readFile(path,'utf8'));
    if(cached.input===input) return cached.rows;
  } catch { /* No usable cache yet. */ }
  const rows=await new Promise((resolve,reject)=>{
    const proc=execFile('python',firstPrize?[script,'--first-prize']:[script],{windowsHide:true,timeout:240000,maxBuffer:4*1024*1024},(error,stdout)=>{
      if(error) return reject(error);
      try { resolve(JSON.parse(stdout)); } catch(err) { reject(err); }
    });
    proc.stdin.on('error',reject);
    proc.stdin.end(input);
  });
  await writeFile(path+'.tmp',JSON.stringify({input,rows}));
  await rename(path+'.tmp',path);
  return rows;
}
