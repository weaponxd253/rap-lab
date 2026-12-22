// Everything the game keeps in this browser. Careers live in IndexedDB (save-db.js) in the compact form of
// save-codec.js; small things such as settings, drafts of an artist and the artist list stay in local storage.
// Without IndexedDB, careers fall back to local storage in the same compact form.
import {validBuild} from './model.js';
import {publish} from './merge.js';
import {openDb} from './save-db.js';
import {encode,decode,pack,unpack,anatomy,backup,backupName,readBackup,BACKUP_LIMIT} from './save-codec.js';

export const KEYS={draft:'raplab-draft-v1',artists:'raplab-artists-v1',careers:'raplab-careers-v1',create:'raplab-create-v1',heads:'raplab-heads-v1'};
export function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
export function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function remove(key){try{localStorage.removeItem(key);}catch{}}

// Saved artists: [{id, build, savedAt}], newest first. Shared with the sandbox builder.
export function loadArtists(){const list=read(KEYS.artists,[]);return Array.isArray(list)?list.filter(x=>typeof x?.id==='string'&&validBuild(x.build)):[];}
// Updates the artist with this id, or adds a new one. Returns the id, or null if storage failed.
export function saveArtist(build,id=null){
  const list=loadArtists(),entry={id:id??crypto.randomUUID(),build:structuredClone(build),savedAt:new Date().toISOString()};
  const next=[entry,...list.filter(x=>x.id!==entry.id)];
  return write(KEYS.artists,next)?entry.id:null;
}

// Careers: {artistId: state}, one per artist. In memory they are always whole.
const valid=c=>c?.version===1&&validBuild(c.build)&&Array.isArray(c.songs);
const stamp=s=>({updatedAt:s?.updatedAt??0,revision:s?.production?.revision??0});
const TAB=globalThis.crypto?.randomUUID?.()??String(Math.random());
const ELSEWHERE='This career changed in another tab. Reload before making a producer transaction.';
// status.kind: 'database', 'local' (no database here) or 'closed' (there are careers in a database that wouldn't open).
export const status={kind:'local',problem:null,unreadable:[]};
const listeners=new Set();
// Told when a save fails after the game has moved on, or when another tab has the newer copy.
export function onSaveProblem(f){listeners.add(f);return ()=>listeners.delete(f);}
const report=message=>{status.problem=message;for(const f of listeners)f(message);};
const localCareers=()=>{const all=read(KEYS.careers,{});return all&&typeof all==='object'&&!Array.isArray(all)?all:{};};
// A small card per career that every tab can read at once, without waiting for the database.
const heads=()=>{const h=read(KEYS.heads,{});return h&&typeof h==='object'?h:{};};
const setHead=(id,state)=>{const h=heads();if(state)h[id]=stamp(state);else delete h[id];write(KEYS.heads,h);};
const card=(state,data)=>({...stamp(state),tab:TAB,bytes:data.length,songs:state.songs.length,savedAt:Date.now()});
let db=null;
async function load(){
  const out={};
  try{db=await openDb();}catch(e){status.problem=e.message;}
  if(!db){
    if(Object.keys(heads()).length){status.kind='closed';status.problem='Your saved careers couldn\'t be opened. They are still there: close other Rap Lab tabs and reload.';}
    for(const [id,c]of Object.entries(localCareers()))try{const s=unpack(c);if(valid(s))out[id]=s;}catch{status.unreadable.push(id);}
    return out;
  }
  status.kind='database';
  const metas=await db.metas();
  for(const id of Object.keys(metas))try{const s=decode(await db.data(id));if(!valid(s))throw new Error('Not a career.');out[id]=s;}catch{status.unreadable.push(id);}
  await adopt(out,metas);
  write(KEYS.heads,Object.fromEntries(Object.entries(out).map(([id,s])=>[id,stamp(s)])));
  return out;
}
// Careers from before the database. Each is copied, read back and compared before it counts as moved.
// The old copy is only cleared on a later visit, once the new one has loaded on its own.
async function adopt(out,metas){
  const old=localCareers(),left={};let settled=true;
  for(const [id,c]of Object.entries(old)){
    let s;try{s=unpack(c);}catch{left[id]=c;continue;}
    if(!valid(s)){left[id]=c;continue;}
    if(out[id]&&(out[id].updatedAt??0)>=(s.updatedAt??0))continue;
    if(status.unreadable.includes(id)){out[id]=s;left[id]=c;continue;}
    settled=false;out[id]=s;
    try{const data=encode(s);await db.put(id,data,card(s,data));if(JSON.stringify(decode(await db.data(id)))!==JSON.stringify(s))throw new Error('The copy did not match.');}
    catch(e){await db.remove(id).catch(()=>{});status.problem=`An older career couldn't be moved to the new storage (${e.message}). The original is untouched.`;}
  }
  if(settled&&Object.keys(old).length){if(Object.keys(left).length)write(KEYS.careers,left);else remove(KEYS.careers);}
}
export const careers=await load();

// ---------- writing ----------
const dirty=new Set();globalThis.addEventListener?.('pagehide',()=>{for(const id of [...dirty])flush(id);});let last=Promise.resolve(true);
function flush(id){
  if(!dirty.delete(id))return last;const state=careers[id];if(!state)return last;
  let data;try{data=encode(state);}catch(e){report(`Could not save: ${e.message}`);return last;}
  return last=db.putNow(id,data,card(state,data)).then(()=>{status.problem=null;return true;},
    e=>{report(`Could not save (${e.name==='QuotaExceededError'?'this browser is out of space':e.message}). Download a backup from the menu, under Careers and backups.`);return false;});
}
// Resolves once everything saved so far is on disk.
export async function settled(){for(const id of [...dirty])flush(id);return last;}
export function saveCareers(){return Object.values(careers).every(touch);}
export function touch(state){
  if(db){
    // A stale calendar/scene save must never overwrite a purchase committed in another tab.
    if((heads()[state.artistId]?.revision??0)>(state.production?.revision??0))return false;
    state.updatedAt=Math.max(Date.now(),(state.updatedAt??0)+1);careers[state.artistId]=state;setHead(state.artistId,state);
    // Several saves in one step become one write, started before the browser does anything else.
    if(!dirty.has(state.artistId)){dirty.add(state.artistId);queueMicrotask(()=>flush(state.artistId));}
    return true;
  }
  const saved=localCareers(),previous=saved[state.artistId];
  if((previous?.production?.revision??0)>(state.production?.revision??0))return false;
  state.updatedAt=Math.max(Date.now(),(state.updatedAt??0)+1);
  return write(KEYS.careers,{...saved,[state.artistId]:pack(state)});
}
// Without a database, one localStorage write is the commit point. Called under a Web Lock by marketplace mutations.
// Reject stale tabs and failed writes before production.js publishes any in-memory changes.
export function persistProductionDraft(state,draft,{storage=globalThis.localStorage,now=Date.now()}={}){
  try{
    const all=JSON.parse(storage.getItem(KEYS.careers)??'{}'),saved=all[state.artistId];
    if(saved&&((saved.updatedAt??0)!==(state.updatedAt??0)||(saved.production?.revision??0)!==(state.production?.revision??0)))throw new Error(ELSEWHERE);
    if(!saved)throw new Error('Save this career before acquiring production.');
    draft.updatedAt=Math.max(now,(state.updatedAt??0)+1);storage.setItem(KEYS.careers,JSON.stringify({...all,[state.artistId]:pack(draft)}));return true;
  }catch(e){throw new Error(`Transaction not committed: ${e.message}`);}
}
// With a database, the change is made in memory and the lock is held until the browser confirms it is on disk.
// If it isn't, everything goes back to how it was: money and rights are never changed without being saved.
async function transact(state,operation,store){
  const id=state.artistId,before=stamp(state),newer=m=>m&&m.tab!==TAB&&(m.updatedAt>before.updatedAt||m.revision>before.revision);
  await settled();const known=(await store.metas())[id];
  if(!known)throw new Error('Transaction not committed: Save this career before acquiring production.');
  if(newer(known))throw new Error(`Transaction not committed: ${ELSEWHERE}`);
  let data=null,meta=null,snapshot=null;
  const result=await operation(draft=>{
    snapshot??=JSON.stringify(state);draft.updatedAt=Math.max(Date.now(),(state.updatedAt??0)+1);data=encode(draft);meta=card(draft,data);return true;});
  if(data==null)return result;
  try{await store.put(id,data,meta,m=>newer(m)?ELSEWHERE:null);}
  catch(e){publish(state,JSON.parse(snapshot));throw new Error(`Transaction not committed: ${e.message}`);}
  setHead(id,meta.updatedAt>=(state.updatedAt??0)?{updatedAt:meta.updatedAt,production:{revision:meta.revision}}:state);
  return result;
}
export async function withProductionLock(state,operation,{store=db}={}){
  if(!globalThis.navigator?.locks?.request)throw new Error('This browser cannot lock producer transactions safely. Open the game in a browser with Web Locks support.');
  return navigator.locks.request(`raplab-production:${state.artistId}`,()=>store?transact(state,operation,store):operation(draft=>persistProductionDraft(state,draft)));
}
export const byRecent=()=>Object.values(careers).sort((a,b)=>(b.updatedAt??0)-(a.updatedAt??0));
export const latestActive=()=>byRecent().find(c=>!c.ended)??null;
export async function deleteCareer(id){
  delete careers[id];dirty.delete(id);const old=localCareers();if(id in old){delete old[id];write(KEYS.careers,old);}
  if(db){setHead(id,null);await last;await db.remove(id);}
  return true;
}

// ---------- how much room there is, and copies to keep ----------
export const LOCAL_LIMIT=5e6,NEARLY=.8;
export async function usage(){
  const list=byRecent().map(s=>({id:s.artistId,...anatomy(s)})),total=list.reduce((n,x)=>n+x.total,0);
  let used=total,quota=LOCAL_LIMIT,kept=null;
  if(db){const e=await navigator.storage?.estimate?.().catch(()=>null);used=e?.usage??total;quota=e?.quota??null;kept=await navigator.storage?.persisted?.().catch(()=>null)??null;}
  return {kind:status.kind,careers:list,total,used,quota,share:quota?used/quota:null,nearly:!!quota&&used/quota>=NEARLY,kept};
}
// Asks the browser not to clear the saves when the disk gets tight. Some browsers ask the player first.
export const keepSaves=async()=>await navigator.storage?.persist?.().catch(()=>false)??false;
export const backupOf=id=>({name:backupName(careers[id]),text:backup(careers[id])});
export const openBackup=text=>{if(text.length>BACKUP_LIMIT)throw new Error('That file is too big to be a career.');return readBackup(text,valid);};
// Puts a backup in place, over the same career if it is here. Resolves when it is on disk.
export async function restore(state){
  const id=state.artistId,current=careers[id]??localCareers()[id];
  // Newer than anything here, so no open tab can quietly save over it.
  const floor=stamp(current);state.updatedAt=Math.max(Date.now(),floor.updatedAt+1);
  if(state.production)state.production.revision=Math.max(state.production.revision??0,floor.revision+1);
  if(db){await settled();const data=encode(state);await db.put(id,data,card(state,data));careers[id]=state;setHead(id,state);return true;}
  if(!write(KEYS.careers,{...localCareers(),[id]:pack(state)}))throw new Error('There isn\'t enough room in this browser for that career.');
  careers[id]=state;return true;
}
