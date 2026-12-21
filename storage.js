// Everything the game keeps in this browser's local storage.
import {validBuild} from './model.js';

export const KEYS={draft:'raplab-draft-v1',artists:'raplab-artists-v1',careers:'raplab-careers-v1',create:'raplab-create-v1'};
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

// Careers: {artistId: state}, one per artist.
export const careers=(()=>{
  const all=read(KEYS.careers,{});
  if(!all||typeof all!=='object'||Array.isArray(all))return {};
  for(const [id,c] of Object.entries(all))if(!(c?.version===1&&validBuild(c.build)&&Array.isArray(c.songs)))delete all[id];
  return all;
})();
export function saveCareers(){return write(KEYS.careers,careers);}
export function touch(state){
  const saved=read(KEYS.careers,{}),previous=saved[state.artistId];
  // A stale calendar/scene save must never overwrite a purchase committed in another tab.
  if((previous?.production?.revision??0)>(state.production?.revision??0))return false;
  state.updatedAt=Math.max(Date.now(),(state.updatedAt??0)+1);
  return write(KEYS.careers,{...saved,[state.artistId]:state});
}
// One localStorage write is the commit point. Called under a Web Lock by marketplace mutations.
// Reject stale tabs and failed writes before production.js publishes any in-memory changes.
export function persistProductionDraft(state,draft,{storage=globalThis.localStorage,now=Date.now()}={}){
  try{
    const all=JSON.parse(storage.getItem(KEYS.careers)??'{}'),saved=all[state.artistId];
    if(saved&&((saved.updatedAt??0)!==(state.updatedAt??0)||(saved.production?.revision??0)!==(state.production?.revision??0)))throw new Error('This career changed in another tab. Reload before making a producer transaction.');
    if(!saved)throw new Error('Save this career before acquiring production.');
    draft.updatedAt=Math.max(now,(state.updatedAt??0)+1);storage.setItem(KEYS.careers,JSON.stringify({...all,[state.artistId]:draft}));return true;
  }catch(e){throw new Error(`Transaction not committed: ${e.message}`);}
}
export async function withProductionLock(state,operation){
  if(!globalThis.navigator?.locks?.request)throw new Error('This browser cannot lock producer transactions safely. Open the game in a browser with Web Locks support.');
  return navigator.locks.request(`raplab-production:${state.artistId}`,()=>operation(draft=>persistProductionDraft(state,draft)));
}
export const byRecent=()=>Object.values(careers).sort((a,b)=>(b.updatedAt??0)-(a.updatedAt??0));
export const latestActive=()=>byRecent().find(c=>!c.ended)??null;
export function deleteCareer(id){delete careers[id];return saveCareers();}
