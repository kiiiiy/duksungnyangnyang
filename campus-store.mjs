import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const file = resolve(process.env.CAMPUS_STATE_FILE || '.campus-state/data.json');
const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/,'');
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const key = 'duksungnyangnyang:campus:v1';
if(Boolean(url)!==Boolean(token))throw Error('Configure both Upstash variables or neither.');
export const storageMode=url?'redis':'file';

async function redis(...command) {
  const response = await fetch(url,{
    method:'POST',
    headers:{ Authorization:'Bearer '+token, 'Content-Type':'application/json' },
    body:JSON.stringify(command),
    signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)throw Error('Campus storage request failed: '+response.status);
  const result=await response.json();
  if(result.error)throw Error('Campus storage command failed.');
  return result.result;
}

async function load() {
  if(url)return JSON.parse((await redis('GET',key))??'null');
  try{return JSON.parse(await readFile(file,'utf8'));}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
}

async function save(value) {
  const json=JSON.stringify(value);
  if(url){await redis('SET',key,json);return;}
  await mkdir(dirname(file),{recursive:true});
  const temp=file+'.tmp';
  await writeFile(temp,json,{encoding:'utf8',mode:0o600});
  await rename(temp,file);
}

let data=(await load())??{members:{},book:[],marks:[]};
let pending=Promise.resolve();

export function readState(){
  return data;
}

export function updateState(mutate){
  const task=pending.then(async()=>{
    const next=structuredClone(data);
    const result=mutate(next);
    if(result===false)return false;
    await save(next);
    data=next;
    return result;
  });
  pending=task.catch(()=>{});
  return task;
}
