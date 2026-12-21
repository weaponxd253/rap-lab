// The JSON manifest is the source of truth. No fetch or browser side effects during model imports.
import {producerDefinition,LICENSE_TYPES} from './producer-data.js';
export const STYLE_FROM={'old-school':1984,electro:1984,funk:1984,breakbeats:1984,boombap:1990,soul:1990,southern:1990,pop:2000,crunk:2000,trap:2003,melodic:2010,drill:2016,experimental:2021};
const GENRE_STYLE={'boom-bap':'boombap','west-coast':'boombap','jazz-rap':'soul',commercial:'pop','early-trap':'trap','modern-trap':'trap','cross-genre':'experimental'};
export const styleFor=genre=>GENRE_STYLE[genre]??genre;
let rows=[],loading=null,ready=false;
export const instrumentals=()=>rows;
export const catalogueReady=()=>ready;
export function installCatalogue(data){
  if(!Array.isArray(data))throw new Error('The instrumental catalogue must be a list.');
  const ids=new Set();
  const next=data.map(row=>{
    if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||typeof row.title!=='string'||!row.title||!producerDefinition(row.producerId)
      ||typeof row.file!=='string'||!/^audio\/instrumentals\/[a-z0-9-]+\/[a-z0-9-]+\.(mp3|ogg|wav)$/.test(row.file)
      ||!(styleFor(row.genre) in STYLE_FROM)||!Number.isFinite(row.bpm)||row.bpm<30||row.bpm>300
      ||!Number.isFinite(row.eraFrom)||row.eraFrom<STYLE_FROM[styleFor(row.genre)]||!Number.isFinite(row.price)||row.price<0
      ||!Number.isFinite(row.productionQuality)||row.productionQuality<0||row.productionQuality>100
      ||!Number.isFinite(row.rhythmicComplexity)||row.rhythmicComplexity<0||row.rhythmicComplexity>100
      ||!Array.isArray(row.mood)||!row.mood.every(x=>typeof x==='string')
      ||!Number.isFinite(row.previewStartSeconds)||row.previewStartSeconds<0||!Number.isFinite(row.previewDurationSeconds)||row.previewDurationSeconds<=0
      ||!Number.isFinite(row.beatOffsetSeconds)||row.beatOffsetSeconds<0
      ||!Number.isFinite(row.loopStartSeconds)||row.loopStartSeconds<0
      ||(row.loopEndSeconds!=null&&(!Number.isFinite(row.loopEndSeconds)||row.loopEndSeconds<=row.loopStartSeconds))
      ||(row.acquisitionTypes!=null&&(!Array.isArray(row.acquisitionTypes)||!row.acquisitionTypes.every(k=>k in LICENSE_TYPES))))throw new Error(`Invalid instrumental metadata: ${row?.id??'unknown'}`);
    ids.add(row.id);return {...row,mood:[...row.mood],style:styleFor(row.genre)};
  });rows=next;ready=true;return rows;
}
export async function loadCatalogue(){
  if(ready)return rows;
  if(!loading)loading=(async()=>{const response=await fetch('assets/audio/metadata/instrumentals.json');if(!response.ok)throw new Error('The beat catalogue could not be loaded.');return installCatalogue(await response.json());})();
  try{return await loading;}finally{loading=null;}
}
// Filtering never exposes future music, even when selecting an older origin era.
export function queryInstrumentals(year,{producer,era='',genre='',mood='',sort='quality'}={}){
  return rows.filter(b=>b.eraFrom<=year&&producerDefinition(b.producerId).eraFrom<=year&&(!producer||b.producerId===producer)&&(!era||Math.floor(b.eraFrom/10)*10===Number(era))&&(!genre||b.genre===genre)&&(!mood||b.mood.includes(mood)))
    .sort(sort==='price-asc'?(a,b)=>a.price-b.price:sort==='price-desc'?(a,b)=>b.price-a.price:(a,b)=>b.productionQuality-a.productionQuality||a.price-b.price);
}
