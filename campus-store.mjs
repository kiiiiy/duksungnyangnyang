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

function seedGuestbook(raw) {
  const parsed=JSON.parse(raw);
  if(!Array.isArray(parsed))throw Error('CAMPUS_GUESTBOOK_SEED must be a guestbook JSON array.');
  return parsed.slice(-100).map(entry=>{
    if(typeof entry?.id!=='string'||typeof entry.name!=='string'||typeof entry.text!=='string'||!Number.isFinite(entry.at)) {
      throw Error('CAMPUS_GUESTBOOK_SEED contains an invalid entry.');
    }
    return {id:entry.id,name:entry.name,text:entry.text,at:entry.at};
  });
}

let data=await load();
if(data===null) {
  data={members:{},book:[],marks:[]};
  if(process.env.CAMPUS_GUESTBOOK_SEED) {
    data.book=seedGuestbook(process.env.CAMPUS_GUESTBOOK_SEED);
    await save(data);
  }
}
// Keep the existing world and personal progress when upgrading a single-room save.
data.rooms ??= [{id:1,expires:Date.now()+86400000,book:data.book??[],marks:data.marks??[]}];
data.nextRoom ??= Math.max(0,...data.rooms.map(room=>room.id))+1;
delete data.book;
delete data.marks;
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
