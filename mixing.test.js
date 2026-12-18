import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,PRESETS} from './model.js';
import * as C from './career.js';
import * as M from './mixing.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
const build=id=>id?{...freshBuild(),picks:{...PRESETS.find(p=>p.id===id).picks}}:freshBuild();
const career=(id='all-rounder',extra={})=>Object.assign(C.startCareer(build(id)),{cash:50000,energy:100},extra);
function recorded(s,room='home',type='lyrical',seed=3){const w=C.write(s,type,seeded(seed));s.actionsLeft=3;s.energy=100;return C.record(s,w.id,seeded(12345),{room});}
const boom={id:'x',style:'boombap'};

test('a song gets a mix part from the room, and gear lifts the home mix',()=>{
  const s=career();const song=recorded(s);
  assert.equal(song.parts.mix,Math.round(100*M.ROOM_MIX.home));assert.equal(song.mix.by,'room');
  s.gear=['headphones','monitors','treatment','software'];
  assert.ok(M.roomMix(s,'home')>M.roomMix(s,'local')-.01,'a fully kitted home matches Otis\'s');
  assert.ok(M.ROOM_MIX.elite>M.ROOM_MIX.pro&&M.ROOM_MIX.pro>M.ROOM_MIX.local);
});
test('the console scores closeness to the style\'s reference; flat is poor, the reference is perfect, a hot master clips',()=>{
  const t=M.target(boom),ref={master:t.master};for(const c of M.CHANNELS)ref[c.id]={...t[c.id],mute:false,solo:false};
  assert.ok(M.score(ref,t).play>.99);
  assert.ok(M.score(M.flat(),t).play<M.parMix()-.1,'an untouched console is below par');
  assert.ok(M.score({...ref,master:.98},t).play<M.score(ref,t).play-.1);
  const muted={...ref,vocal:{...ref.vocal,mute:true}};assert.ok(M.score(muted,t).play<.7,'a muted vocal is a missing vocal');
  assert.deepEqual(M.target(boom),M.target(boom),'the same reference every time');
  assert.notDeepEqual(M.target(boom),M.target({id:'y',style:'trap'}));
});
test('a decent console session matches the quick mix; a great one beats it, a careless one loses to it',()=>{
  const s=career(),song=recorded(s),t=M.target(song.beat);
  const at=a=>M.ownMix(s,song,M.simulateMix(t,a,seeded(12345))).mix;
  assert.ok(Math.abs(at(.6)-M.roomMix(s,'home'))<.05);
  assert.ok(at(1)>M.roomMix(s,'home')+.08);assert.ok(at(0)<M.roomMix(s,'home'));
  const before=song.quality;M.mixYourself(s,song.id,M.simulateMix(t,1,seeded(5)));
  assert.equal(song.mix.by,'you');assert.ok(song.quality>=before);
});
test('engineers: Ken at the pro studios, producers on their own beats, for a fee',()=>{
  const s=career(null,{cash:1e5});
  const home=recorded(s,'home');assert.deepEqual(M.engineers(s,home),['tez'],'the house loop is Tez\'s');
  const pro=recorded(s,'pro','lyrical',4);assert.ok(M.engineers(s,pro).includes('ken'));
  const cash=s.cash,fee=M.fee(s,'ken'),q=pro.quality;M.hire(s,pro.id,'ken');
  assert.equal(s.cash,cash-fee);assert.equal(pro.mix.by,'ken');assert.ok(pro.quality>=q);assert.equal(M.relationship(s,'ken'),M.KEN_REL);
  assert.match(M.hireBlocked(s,home,'ken'),/pro and elite/);
  const broke=career(null,{cash:1000});const b=recorded(broke,'home');broke.cash=0;assert.match(M.hireBlocked(broke,b,'tez')??'',/costs/);
});
test('only recorded songs can be mixed',()=>{
  const s=career();const w=C.write(s,'lyrical',seeded(2));
  assert.match(M.mixBlocked(s,w),/Record/);
  const r=recorded(s);s.actionsLeft=3;C.release(s,r.id,seeded(3));assert.match(M.mixBlocked(s,r),/out/);
});
test('the five parts drive different things: lyrics move critics, the hook moves discovery',()=>{
  const base={type:'lyrical',ceiling:100,parts:{lyrics:70,hook:70,delivery:70,production:70,mix:70}};
  const critic=parts=>{let n=0;for(let i=0;i<40;i++)n+=C.criticScore({...base,parts:{...base.parts,...parts},quality:C.songQuality({...base,parts:{...base.parts,...parts}})},seeded(100+i));return n/40;};
  assert.ok(critic({lyrics:90})>critic({hook:90})+3,'critics read the lyrics');
  assert.ok(C.songQuality({...base,parts:{...base.parts,mix:95}})>C.songQuality(base));
  assert.ok(C.PART_WEIGHTS.commercial.hook>C.PART_WEIGHTS.lyrical.hook);
});
