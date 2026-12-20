import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {installCatalogue,queryInstrumentals,STYLE_FROM} from './audio-catalogue.js';
import * as B from './beats.js';
import * as C from './career.js';
import * as T from './takes.js';
import {freshBuild} from './model.js';
import {rhythmTiming,rhythmCues} from './rhythm.js';
const data=JSON.parse(readFileSync(new URL('./assets/audio/metadata/instrumentals.json',import.meta.url),'utf8'));
installCatalogue(data);
const career=year=>Object.assign(C.startCareer(freshBuild()),{startYear:year,cash:1e6,respect:50,fans:1e5});

test('every imported file has a unique, valid manifest entry, explicit provenance and review status',()=>{
  assert.equal(data.length,28);assert.equal(new Set(data.map(x=>x.sourceFilename)).size,28);
  for(const b of data){assert.ok(existsSync(new URL(`./assets/${b.file}`,import.meta.url)),b.file);assert.equal(b.license.status,'pending-review');assert.equal(b.timingStatus,'estimated-needs-review');}
  assert.ok(existsSync(new URL('./assets/audio/soundtrack/menu-music.mp3',import.meta.url)));
  for(const bad of [{...data[0],file:'../../secret.mp3'},{...data[0],bpm:NaN},{...data[0],loopEndSeconds:-1},{...data[0],eraFrom:1980}])assert.throws(()=>installCatalogue([bad]),/Invalid/);
  assert.throws(()=>installCatalogue([data[0],data[0]]),/Invalid/);
});
test('era gates never retire older beats and never reveal future genres through filters',()=>{
  let old=[];
  for(const year of [1984,1989,1990,1999,2000,2009,2010,2015,2016,2020,2021,2026]){
    const rows=queryInstrumentals(year);assert.ok(rows.every(x=>x.eraFrom<=year&&STYLE_FROM[x.style]<=year));
    for(const id of old)assert.ok(rows.some(x=>x.id===id));old=rows.map(x=>x.id);
    assert.ok(queryInstrumentals(year,{era:'2020',genre:'drill'}).every(x=>x.eraFrom<=year));
    const s=career(year);for(const p of B.PRODUCERS)assert.ok(B.catalogue(s,p.id).every(x=>STYLE_FROM[x.style]<=year));
    for(const type of Object.keys(B.PRODUCTION_WEIGHT))assert.ok(STYLE_FROM[B.find(s,'house',type).style]<=year);
  }
  assert.equal(queryInstrumentals(1984,{genre:'drill'}).length,0);
  assert.ok(queryInstrumentals(2003,{genre:'early-trap'}).length>0);
  assert.equal(queryInstrumentals(2026).length,28);
});
test('genre, mood, origin and sort operate together',()=>{
  const rows=queryInstrumentals(2026,{era:'1990',genre:'boom-bap',mood:'gritty',sort:'price-asc'});assert.ok(rows.length>=2);
  for(let i=1;i<rows.length;i++)assert.ok(rows[i].price>=rows[i-1].price);
  assert.ok(rows.every(x=>x.genre==='boom-bap'&&x.mood.includes('gritty')&&x.eraFrom===1990));
});
test('permanent purchase ids prevent double charges across months, saves and repeated clicks',()=>{
  const s=career(1990),offer=B.library(s,'tez')[0],owned=B.buy(s,offer.id),cash=s.cash,actions=s.actionsLeft;
  assert.equal(owned.file,offer.file);assert.throws(()=>B.buy(s,offer.id),/sold/);assert.equal(s.cash,cash);assert.equal(s.actionsLeft,actions);
  const restored=JSON.parse(JSON.stringify(s));restored.month=12;assert.throws(()=>B.buy(restored,offer.id),/sold/);
  const future=data.find(x=>x.genre==='drill');assert.throws(()=>B.buy(s,future.id),/gone/);
  const song=C.write(s,'lyrical',()=>.5);C.record(s,song.id,()=>.5,{beat:offer.id});
  assert.equal(song.beat.file,offer.file);assert.equal(song.beat.beatOffsetSeconds,offer.beatOffsetSeconds);assert.equal(song.beat.bpm,offer.bpm);
});
test('intro offset and half/double time share a BPM-based cue grid',()=>{
  const beat={bpm:120,beatOffsetSeconds:1.25};
  assert.deepEqual(rhythmCues(beat,3),[1.25,1.75,2.25]);assert.equal(rhythmTiming({...beat,flow:'half'}).secondsPerBeat,1);assert.equal(rhythmTiming({...beat,flow:'double'}).secondsPerBeat,.25);
  for(const flow of ['half','normal','double']){
    const section={id:'v',kind:'verse',lines:[{text:'We come alive tonight'}]},base={...B.HOUSE_BEAT,bpm:120,flow};
    const a=T.createTake(freshBuild(),base,section),b=T.createTake(freshBuild(),{...base,beatOffsetSeconds:1.25},section);
    assert.equal(b.settings.bpm,120*({half:.5,normal:1,double:2}[flow]));
    a.notes.forEach((n,i)=>assert.ok(Math.abs(b.notes[i].time-n.time-1.25)<1e-8));
    assert.equal(b.breaths[0].time-a.breaths[0].time,1.25);
  }
});
