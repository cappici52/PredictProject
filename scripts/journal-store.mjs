import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,readdir,rename,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const digest=s=>createHash('sha256').update(s).digest('hex');
async function optional(file){
  try{return await readFile(file,'utf8');}
  catch(e){if(e.code==='ENOENT')return null;throw e;}
}
async function atomic(file,data){
  const tmp=file+'.'+randomUUID()+'.tmp';
  await writeFile(tmp,data,{flag:'wx'});
  await rename(tmp,file);
}
function parse(raw){
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||new Set(rows.map(t=>t.after)).size!==rows.length||
    rows.some(t=>!/^\d{4}-\d{2}-\d{2}$/.test(t.after)||!Number.isFinite(Date.parse(t.created))))throw Error('Invalid journal');
  return rows;
}
export function journalStore(dir){
  const file=join(dir,'predictions.json'),folder=join(dir,'journal-backups'),head=join(folder,'latest.json');
  let expected=null;
  const backup=hash=>join(folder,hash+'.json');
  async function checkpoint(raw,initial){
    const hash=digest(raw),created=new Date().toISOString();
    const existing=await optional(backup(hash));
    if(existing===null)await writeFile(backup(hash),raw,{flag:'wx'});
    else if(digest(existing)!==hash)throw Error('Backup differs');
    const marker={hash,created,initial:initial??expected.initial};
    await atomic(head,JSON.stringify(marker));
    expected=marker;
  }
  async function status(){
    if(!expected)return {ok:false,backup:false};
    const [raw,saved,stamp]=await Promise.all([optional(file),optional(backup(expected.hash)),optional(head)]);
    const valid=raw!==null&&digest(raw)===expected.hash;
    const backed=saved!==null&&digest(saved)===expected.hash;
    return {...expected,backup:backed,ok:valid&&stamp===JSON.stringify(expected)};
  }
  async function open(){
    await mkdir(folder,{recursive:true});
    const marker=await optional(head);
    let raw=await optional(file);
    if(marker===null){
      if(expected||(await readdir(folder)).length)throw Error('Missing marker');
      if(raw===null){raw='[]';await writeFile(file,raw,{flag:'wx'});}
      parse(raw);
      await checkpoint(raw,new Date().toISOString());
    }else{
      const info=JSON.parse(marker);
      if(!/^[0-9a-f]{64}$/.test(info.hash))throw Error('Invalid marker');
      expected=info;
    }
    if(!(await status()).ok)throw Error('Journal changed');
    return parse(raw);
  }
  async function save(next){
    const raw=JSON.stringify(next);
    parse(raw);
    if(!(await status()).ok)throw Error('Journal changed');
    const old=parse(await readFile(file,'utf8'));
    for(const row of old){
      const current=next.find(t=>t.after===row.after);
      if(!current||Object.keys(row).some(k=>JSON.stringify(row[k])!==JSON.stringify(current[k])))throw Error('Locked entry');
    }
    // Commit backup and marker first. A crash before replacement is recoverable.
    await checkpoint(raw);
    await atomic(file,raw);
  }
  async function download(){
    const raw=await readFile(backup(expected.hash),'utf8');
    if(digest(raw)!==expected.hash)throw Error('Backup differs');
    return raw;
  }
  async function restore(){
    const marker=await optional(head);
    if(marker!==null&&marker!==JSON.stringify(expected))throw Error('Backup marker changed');
    const raw=await download(),rows=parse(raw);
    const current=await optional(file);
    if(current!==null&&current!==raw)await writeFile(join(folder,'quarantine-'+randomUUID()+'.json'),current,{flag:'wx'});
    await atomic(file,raw);
    await atomic(head,JSON.stringify(expected));
    return rows;
  }
  return {open,status,save,download,restore};
}
