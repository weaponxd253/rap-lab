import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as W from './world.js';
import * as B from './beats.js';
import * as P from './production.js';
import * as Drafts from './song-drafts.js';
import * as K from './save-codec.js';
import {withProductionLock} from './storage.js';
import {freshBuild} from './model.js';
import {readFileSync} from 'node:fs';
import {installCatalogue} from './audio-catalogue.js';
installCatalogue(JSON.parse(readFileSync(new URL('./assets/audio/metadata/instrumentals.json',import.meta.url),'utf8')));
const start=()=>{const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b,{startYear:2022,artistId:'saves'});s.cash=1e6;return s;};
const text=x=>JSON.stringify(x);
function played(weeks=80){
  const s=start(),r=B.seeded('saves');
  for(let w=0;w<weeks&&!s.ended;w++){s.cash=1e6;try{s.energy=100;const x=C.write(s,['lyrical','commercial','storytelling','experimental'][w%4],r);s.energy=100;C.record(s,x.id,r);s.energy=100;if(w%2)C.release(s,x.id,r);}catch{}W.endWeek(s,r);}
  return s;
}
const big=played();

test('a career comes back from the compact form byte for byte, and saving never touches the live one',()=>{
  const before=text(big);assert.equal(text(K.decode(K.encode(big))),before);assert.equal(text(big),before);
  // JSON loses nothing the first time, so a second trip is the same text again.
  assert.equal(K.encode(K.decode(K.encode(big))),K.encode(big));
});
test('every lyric and every permanent profile is kept, and the words are in the file itself',()=>{
  const file=K.encode(big),back=K.decode(file);assert.ok(big.songs.length>40);
  big.songs.forEach((s,i)=>{assert.deepEqual(back.songs[i].lines,s.lines);assert.deepEqual(back.songs[i].lyricDraft,s.lyricDraft);assert.deepEqual(back.songs[i].dna,s.dna);for(const l of s.lines??[])assert.ok(file.includes(JSON.stringify(l.text)),l.text);});
});
test('repeats are stored once: a long career is under half the size, and each new song costs little',()=>{
  const full=text(big).length,small=K.encode(big).length;assert.ok(small<full*.5,`${small} of ${full}`);
  const a=K.anatomy(big);assert.equal(a.total,small);assert.equal(a.plain,full);assert.ok(a.discography/big.songs.length<4500,`${a.discography/big.songs.length}`);
});
test('songs that share a line do not share it in memory',()=>{
  const back=K.decode(K.encode(big)),all=back.songs.flatMap(s=>s.lyricDraft?.sections.flatMap(x=>x.entries)??[]);assert.equal(new Set(all).size,all.length);
});
test('odd shapes are left alone instead of being guessed at',()=>{
  const s=start();s.songs=[{id:1,lines:[{section:'Verse',text:'a',lyricId:null,punch:false},{text:'b',section:'Hook'},'plain',{section:'V',text:'t',lyricId:'x',punch:true,extra:1}],lyricDraft:{sections:[{entries:[null,{id:'a'}]},null]},musicReception:{weights:{a:1},regions:{x:{y:1}},components:{}},dna:{attributes:null}},
    {id:5,lines:[[0,0,0,0]]},{id:6,raw:1},{id:7,lyricDraft:{sections:[{entries:[3]}]}},{id:8,musicReception:{weights:2,regions:[1]}},
    {id:2},{id:3,lines:null,lyricDraft:null,dna:{attributes:{lyrical:1}},musicReception:null},{id:4,lyricDraft:{sections:[{entries:[{id:'a',lines:['q']}],alternatives:[{index:0,entry:{id:'a',lines:['q']}},{index:1}]}]}}];
  assert.equal(text(K.decode(K.encode(s))),text(s));
});
test('drafts in the notebook keep their alternatives',()=>{
  const s=start();s.actionsLeft=7;Drafts.createDraft(s,{type:'lyrical'});assert.equal(text(K.decode(K.encode(s))),text(s));
});
test('a save from before this format still opens, and one from the future is refused, not mangled',()=>{
  assert.equal(K.unpack(big),big);assert.throws(()=>K.unpack({...K.pack(big),packed:K.FORMAT+1}),/newer version/);
});
test('a backup restores the whole career, and a damaged or foreign file is refused',()=>{
  const file=K.backup(big),out=K.readBackup(file);assert.equal(text(out.state),text(big));assert.equal(K.backupName(big,new Date('2026-01-02')),'rap-lab-nova-kane-2026-01-02.json');
  assert.throws(()=>K.readBackup(file.replace('Nova Kane','Nova Kane').replace(/"checksum":"."/,'"checksum":"z"').replace(/"checksum":"[^"]+"/,'"checksum":"0"')),/damaged/);
  assert.throws(()=>K.readBackup(file.slice(0,-40)),/isn't a Rap Lab backup/);assert.throws(()=>K.readBackup('{"hello":1}'),/isn't a Rap Lab backup/);
  assert.throws(()=>K.readBackup(file,()=>false),/can play/);const evil={...big,artistId:'__proto__'};assert.throws(()=>K.readBackup(K.backup(evil)),/can play/);
});

// The database is asynchronous. A purchase still has to be all or nothing.
const locks={request:(()=>{let q=Promise.resolve();return (_,op)=>{const r=q.then(op);q=r.catch(()=>{});return r;};})()};
async function withLocks(run){const was=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks}});try{await run();}finally{if(was)Object.defineProperty(globalThis,'navigator',was);else delete globalThis.navigator;}}
const memory=(s,{fail=null}={})=>{const m={[s.artistId]:{updatedAt:s.updatedAt??0,revision:0,tab:'other'}},d={};return {d,m,metas:async()=>structuredClone(m),put:async(id,data,meta,check)=>{await 0;const why=check?.(m[id]);if(why)throw new Error(why);if(fail)throw new Error(fail);d[id]=data;m[id]=meta;}};};
const shop=()=>{const s=start();return {s,b:B.library(s,'tez')[0]};};
test('a purchase is on disk before the lock is released',()=>withLocks(async()=>{
  const {s,b}=shop(),store=memory(s),cash=s.cash,own=await withProductionLock(s,persist=>P.acquire(s,b.id,'nonexclusive',{persist}),{store});
  assert.equal(s.cash,cash-own.cost);assert.equal(text(K.decode(store.d.saves)),text(s));
}));
test('if the disk refuses, the money, the rights and the songs are exactly as they were',()=>withLocks(async()=>{
  const {s,b}=shop();const song=C.write(s,'lyrical',()=>.5),store=memory(s,{fail:'disk full'}),before=text(s);
  await assert.rejects(withProductionLock(s,persist=>P.acquire(s,b.id,'nonexclusive',{persist}),{store}),/not committed: disk full/);assert.equal(text(s),before);assert.equal(s.songs[0],song);
}));
test('a purchase made in another tab is never overwritten, even if it lands in between',()=>withLocks(async()=>{
  const {s,b}=shop(),store=memory(s),before=text(s);store.m.saves={updatedAt:99,revision:3,tab:'other'};
  await assert.rejects(withProductionLock(s,persist=>P.acquire(s,b.id,'nonexclusive',{persist}),{store}),/another tab/);assert.equal(text(s),before);
  const late=memory(s),put=late.put;late.put=(id,...a)=>{late.m[id]={updatedAt:99,revision:3,tab:'other'};return put(id,...a);};
  await assert.rejects(withProductionLock(s,persist=>P.acquire(s,b.id,'nonexclusive',{persist}),{store:late}),/another tab/);assert.equal(text(s),before);
}));
test('two clicks buy once',()=>withLocks(async()=>{
  const {s,b}=shop(),store=memory(s),r=await Promise.allSettled([1,2].map(()=>withProductionLock(s,persist=>P.acquire(s,b.id,'nonexclusive',{persist}),{store})));
  assert.deepEqual(r.map(x=>x.status),['fulfilled','rejected']);assert.equal(s.production.transactions.length,1);
}));
