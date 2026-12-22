// The saved form of a career. Nothing is dropped and nothing is looked up elsewhere: every lyric, profile and number
// that goes in comes back out the same. Repeats are written once per career and referred to by number.
//
// The words live inside the save, not in the lyric library, so editing or retiring a library line later
// can never change a song somebody already wrote.
export const FORMAT=3;   // 3: the money ledger as rows
const same=(keys,list)=>keys.length===list.length&&keys.every((k,i)=>k===list[i]);
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const flat=x=>x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x);
const LINE=['section','text','lyricId','punch'];
const NUMBERS=[['musicReception','components'],['musicReception','regions'],['dna','attributes']];

function writer(){
  const shared={entries:[],text:[],shapes:[],weights:[]},seen={entries:new Map(),text:new Map(),shapes:new Map(),weights:new Map()};
  const ref=(table,value)=>{const key=typeof value==='string'?value:JSON.stringify(value);let i=seen[table].get(key);if(i===undefined){i=shared[table].length;shared[table].push(value);seen[table].set(key,i);}return i;};
  return {shared,ref};
}
const passages=list=>Array.isArray(list)&&list.every(e=>plain(e));
function packDraft(d,w){
  if(!plain(d)||!Array.isArray(d.sections))return d;
  return {...d,sections:d.sections.map(s=>{
    if(!plain(s)||!passages(s.entries))return s;
    const out={...s,entries:s.entries.map(e=>w.ref('entries',e))};
    if(passages(s.alternatives))out.alternatives=s.alternatives.map(a=>plain(a.entry)?{...a,entry:w.ref('entries',a.entry)}:a);
    return out;})};
}
function unpackDraft(d,entry){
  if(!plain(d)||!Array.isArray(d.sections))return d;
  return {...d,sections:d.sections.map(s=>!plain(s)||!Array.isArray(s.entries)?s:{...s,entries:s.entries.map(entry),
    ...(Array.isArray(s.alternatives)?{alternatives:s.alternatives.map(a=>plain(a)&&typeof a.entry==='number'?{...a,entry:entry(a.entry)}:a)}:{})})};
}
// Same place, same key order: a song that is unpacked is the song that was packed, byte for byte.
const replace=(o,key,value)=>{const out={...o};out[key]=value;return out;};
// A song or draft whose own data looks like one of the short forms is kept whole, so there is never anything to guess.
const oddDraft=d=>plain(d)&&('raw' in d||Array.isArray(d.sections)&&d.sections.some(s=>plain(s)&&(Array.isArray(s.entries)&&!passages(s.entries)||Array.isArray(s.alternatives)&&s.alternatives.some(a=>typeof a?.entry==='number'))));
const oddSong=s=>'raw' in s||oddDraft(s.lyricDraft)||Array.isArray(s.lines)&&s.lines.some(Array.isArray)||NUMBERS.some(([a,b])=>Array.isArray(s[a]?.[b]))||typeof s.musicReception?.weights==='number';
function packSong(song,w){
  if(!plain(song))return song;if(oddSong(song))return {raw:song};
  let s=song;
  if(plain(s.lyricDraft))s=replace(s,'lyricDraft',packDraft(s.lyricDraft,w));
  if(Array.isArray(s.lines))s=replace(s,'lines',s.lines.map(l=>{
    // Only a line in the usual shape becomes a row. Anything else is kept as it is.
    if(!plain(l)||typeof l.section!=='string'||typeof l.text!=='string')return l;const keys=Object.keys(l);
    return same(keys,LINE)&&typeof l.lyricId==='string'&&typeof l.punch==='boolean'?[w.ref('text',l.section),w.ref('text',l.text),w.ref('text',l.lyricId),l.punch?1:0]:l;}));
  for(const [a,b]of NUMBERS){const x=s[a]?.[b];if(plain(s[a])&&plain(x)&&Object.values(x).every(flat))s=replace(s,a,replace(s[a],b,[w.ref('shapes',Object.keys(x)),...Object.values(x)]));}
  if(plain(s.musicReception)&&plain(s.musicReception.weights))s=replace(s,'musicReception',replace(s.musicReception,'weights',w.ref('weights',s.musicReception.weights)));
  return s;
}
function unpackSong(song,shared,entry){
  if(!plain(song))return song;if('raw' in song)return song.raw;
  let s=song;
  if(plain(s.lyricDraft))s=replace(s,'lyricDraft',unpackDraft(s.lyricDraft,entry));
  if(Array.isArray(s.lines))s=replace(s,'lines',s.lines.map(l=>Array.isArray(l)?{section:shared.text[l[0]],text:shared.text[l[1]],lyricId:shared.text[l[2]],punch:!!l[3]}:l));
  for(const [a,b]of NUMBERS){const x=s[a]?.[b];if(Array.isArray(x))s=replace(s,a,replace(s[a],b,Object.fromEntries(shared.shapes[x[0]].map((k,i)=>[k,x[i+1]]))));}
  if(typeof s.musicReception?.weights==='number')s=replace(s,'musicReception',replace(s.musicReception,'weights',{...shared.weights[s.musicReception.weights]}));
  return s;
}
// The ledger: one short row for each entry in the usual shape, in the order it was written.
const ENTRY=['id','month','week','kind','amount','note','account','ref'],usual=e=>plain(e)&&same(Object.keys(e),ENTRY)&&['id','month','week','amount'].every(k=>Number.isFinite(e[k]))&&['kind','note','account'].every(k=>typeof e[k]==='string')&&(e.ref===null||typeof e.ref==='string');
const packLedger=(list,w)=>list.some(Array.isArray)?{raw:list}:list.map(e=>usual(e)?[e.id,e.month,e.week,w.ref('text',e.kind),e.amount,w.ref('text',e.note),w.ref('text',e.account),...(e.ref===null?[]:[w.ref('text',e.ref)])]:e);
const unpackLedger=(list,t)=>Array.isArray(list)?list.map(e=>Array.isArray(e)?{id:e[0],month:e[1],week:e[2],kind:t[e[3]],amount:e[4],note:t[e[5]],account:t[e[6]],ref:e.length>7?t[e[7]]:null}:e):list?.raw??list;
const songs=(list,f)=>Array.isArray(list)?list.map(f):list;
export function pack(state){
  if(state.packed)return state;
  const w=writer(),out={...state,songs:songs(state.songs,s=>packSong(s,w))};
  if(plain(state.rivals)&&Array.isArray(state.rivals.songs))out.rivals=replace(state.rivals,'songs',songs(state.rivals.songs,s=>packSong(s,w)));
  if(plain(state.songwriting)&&Array.isArray(state.songwriting.drafts))out.songwriting=replace(state.songwriting,'drafts',state.songwriting.drafts.map(d=>oddDraft(d)?{raw:d}:packDraft(d,w)));
  if(plain(state.finance)&&Array.isArray(state.finance.ledger))out.finance=replace(state.finance,'ledger',packLedger(state.finance.ledger,w));
  out.packed=FORMAT;out.shared=w.shared;return out;
}
export function unpack(saved){
  if(!saved?.packed)return saved;
  if(saved.packed>FORMAT)throw new Error('This career was saved by a newer version of the game. Reload the page to update.');
  const {packed:_,shared,...state}=saved,texts=shared.entries.map(e=>JSON.stringify(e)),entry=i=>{if(texts[i]===undefined)throw new Error('A lyric is missing from this save.');return JSON.parse(texts[i]);};
  const one=s=>unpackSong(s,shared,entry);
  state.songs=songs(state.songs,one);
  if(plain(state.rivals)&&Array.isArray(state.rivals.songs))state.rivals=replace(state.rivals,'songs',songs(state.rivals.songs,one));
  if(plain(state.songwriting)&&Array.isArray(state.songwriting.drafts))state.songwriting=replace(state.songwriting,'drafts',state.songwriting.drafts.map(d=>plain(d)&&'raw' in d?d.raw:unpackDraft(d,entry)));
  if(saved.packed>=3&&plain(state.finance))state.finance=replace(state.finance,'ledger',unpackLedger(state.finance.ledger,shared.text));
  return state;
}
export const encode=state=>JSON.stringify(pack(state));
export const decode=text=>unpack(JSON.parse(text));
// What a save is made of, in characters. For the storage page.
export function anatomy(state){
  const p=pack(state),size=x=>JSON.stringify(x)?.length??0,total=size(p),lyrics=size(p.shared),discography=size(p.songs),rivals=size(p.rivals),money=size(p.finance);
  return {total,plain:size(state),lyrics,discography,rivals,money,world:Math.max(0,total-lyrics-discography-rivals-money),songs:state.songs?.length??0};
}

// ---------- backups ----------
export const BACKUP='rap-lab-career';
export function checksum(text){let a=0x811c9dc5,b=5381;for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,33)+c)|0;}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
export function backup(state,now=new Date()){
  const career=encode(state);return JSON.stringify({format:BACKUP,version:1,savedAt:now.toISOString(),artist:state.build?.name??'',checksum:checksum(career),career});
}
export function backupName(state,now=new Date()){
  const name=(state.build?.name??'').normalize('NFKD').replace(/[^\w]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'career';return `rap-lab-${name}-${now.toISOString().slice(0,10)}.json`;
}
export const BACKUP_LIMIT=100e6;
// Reads a backup file. valid(state) is the same check a saved career has to pass.
export function readBackup(text,valid=()=>true){
  let file;try{file=JSON.parse(text);}catch{throw new Error('That file isn\'t a Rap Lab backup.');}
  if(file?.format!==BACKUP||typeof file.career!=='string')throw new Error('That file isn\'t a Rap Lab backup.');
  if(file.version!==1)throw new Error('That backup is from a newer version of the game.');
  if(checksum(file.career)!==file.checksum)throw new Error('That backup is damaged, so it wasn\'t loaded. Nothing changed.');
  let state;try{state=decode(file.career);}catch{throw new Error('That backup can\'t be read. Nothing changed.');}
  if(typeof state?.artistId!=='string'||!state.artistId||['__proto__','constructor','prototype'].includes(state.artistId)||!valid(state))throw new Error('That backup doesn\'t hold a career this game can play.');
  return {state,savedAt:file.savedAt};
}
