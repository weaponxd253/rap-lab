// Metadata and selection only. Activities never choose paths or construct their own audio players.
import {rhythmTiming} from './rhythm.js';
const KEY='raplab-freestyle-instrumentals-v1';
export const FREESTYLE_MANIFEST='assets/audio/metadata/freestyle-instrumentals.json';
export function validateFreestyleInstrumentals(data){
  if(!Array.isArray(data)||!data.length)throw new Error('No freestyle instrumentals are configured.');
  const ids=new Set();
  return data.map(row=>{
    if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||typeof row.title!=='string'||!row.title
      ||typeof row.file!=='string'||!/^audio\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:mp3|ogg|wav)$/i.test(row.file)
      ||!Number.isFinite(row.bpm)||row.bpm<30||row.bpm>300
      ||!Number.isFinite(row.beatOffsetSeconds)||row.beatOffsetSeconds<0
      ||!Number.isFinite(row.loopStartSeconds)||row.loopStartSeconds<0
      ||(row.loopEndSeconds!=null&&(!Number.isFinite(row.loopEndSeconds)||row.loopEndSeconds<=row.loopStartSeconds))
      ||!Array.isArray(row.contexts)||!row.contexts.length||!row.contexts.every(x=>typeof x==='string'&&x.length)
      ||!Array.isArray(row.preferredContexts)||!row.preferredContexts.every(x=>typeof x==='string'&&x.length)
      ||!['half','normal','double'].includes(row.flow??'normal'))throw new Error(`Invalid freestyle instrumental: ${row?.id??'unknown'}`);
    ids.add(row.id);return {...row,contexts:[...row.contexts],preferredContexts:[...row.preferredContexts]};
  });
}
export class FreestyleInstrumentalLibrary{
  constructor({fetcher=(...args)=>fetch(...args),storage,random=Math.random}={}){
    this.fetcher=fetcher;this.random=random;this.rows=[];this.loading=null;this.battles=new Map();this.lastId=null;
    try{this.storage=storage??globalThis.localStorage;this.lastId=JSON.parse(this.storage?.getItem(KEY)??'null')?.lastId??null;}catch{}
  }
  install(data){this.rows=validateFreestyleInstrumentals(data);return this.rows;}
  async load(){
    if(this.rows.length)return this.rows;
    if(!this.loading)this.loading=(async()=>{const response=await this.fetcher(FREESTYLE_MANIFEST);if(!response.ok)throw new Error('The freestyle instrumental library could not be loaded.');return this.install(await response.json());})();
    try{return await this.loading;}finally{this.loading=null;}
  }
  choose({context='underground',id,battleKey,exclude=[]}={}){
    const candidates=this.rows.filter(b=>(b.contexts.includes('*')||b.contexts.includes(context))&&!exclude.includes(b.id));
    const fixed=id??(battleKey?this.battles.get(battleKey):null),locked=candidates.find(b=>b.id===fixed);
    if(locked)return locked;
    let pool=candidates.filter(b=>b.id!==this.lastId);if(!pool.length)pool=candidates;
    const preferred=pool.filter(b=>b.preferredContexts.includes(context));if(preferred.length)pool=preferred;
    return pool.length?pool[Math.min(pool.length-1,Math.floor(this.random()*pool.length))]:null;
  }
  remember(beat,battleKey){
    this.lastId=beat.id;if(battleKey){this.battles.set(battleKey,beat.id);while(this.battles.size>32)this.battles.delete(this.battles.keys().next().value);}
    try{this.storage?.setItem(KEY,JSON.stringify({lastId:beat.id}));}catch{}
  }
}
export const freestyleInstrumentals=new FreestyleInstrumentalLibrary();

// Retime the existing chart, preserving its words, slots, timing windows and scoring weights.
// Audio tempo replaces the old synthetic tempo; Flow/Freestyle ratings keep their original windows.
export function timeFreestyleRound(round,beat,{flow=beat.flow??'normal'}={}){
  const timing=rhythmTiming({...beat,flow}),scale=round.settings.bpm/timing.bpm,previousOffset=round.settings.beatOffsetSeconds??0;
  return {...round,settings:{...round.settings,bpm:timing.bpm,sourceBpm:beat.bpm,flow,beatOffsetSeconds:timing.beatOffsetSeconds},
    notes:round.notes.map(n=>({...n,time:(n.time-previousOffset)*scale+timing.beatOffsetSeconds}))};
}
