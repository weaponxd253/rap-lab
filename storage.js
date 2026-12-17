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
export function touch(state){state.updatedAt=Date.now();return saveCareers();}
export const byRecent=()=>Object.values(careers).sort((a,b)=>(b.updatedAt??0)-(a.updatedAt??0));
export const latestActive=()=>byRecent().find(c=>!c.ended)??null;
export function deleteCareer(id){delete careers[id];return saveCareers();}
