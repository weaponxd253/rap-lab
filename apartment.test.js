import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,PRESETS} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Charts from './charts.js';
import * as A from './apartment.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
const build=(era='2020s')=>({...freshBuild(),era,picks:{...PRESETS.find(p=>p.id==='artistry').picks}});
function career(era,extra={}){const s=Object.assign(C.startCareer(build(era)),{cash:50000,energy:100},extra);s.build.name='Test';R.ensure(s);L.ensure(s);return s;}
const hit=(s,title,plays,month=0)=>{const x={id:s.nextSongId++,title,type:'commercial',pen:.8,quality:80,critic:80,status:'released',releasedMonth:month,releasedWeek:month*4,monthlyStreams:0,fanStreams:0,discoveryStreams:0,totalStreams:plays,decay:.5};s.songs.push(x);return x;};

test('the room by year: the phone, the radio and the magazines change, plaques wait for a certification',()=>{
  const at=y=>{const s=career();s.startYear=y;return Object.fromEntries(A.objects(s).map(o=>[o.id,o]));};
  const o84=at(1984),o96=at(1996),o15=at(2015);
  assert.equal(o84.phone.label,'Phone');assert.match(o84.phone.verb,/answering machine/);
  assert.equal(o96.phone.label,'Pager');   // the year's standard phone: you own what most people carryassert.match(o96.phone.verb,/answering machine/);
  assert.equal(o15.phone.label,'Smartphone');assert.doesNotMatch(o15.phone.verb,/answering/);
  assert.equal(o96.radio.label,'Radio');assert.equal(o15.radio.label,'Speaker');
  assert.match(o15.magazines.verb,/online/);assert.doesNotMatch(o96.magazines.verb,/online/);
  assert.equal(o96.plaques.present,false);
  const s=career();s.plaques=[{id:'single:1',kind:'single',title:'x',level:'gold',times:1,units:5e5,seen:true}];
  assert.ok(A.present(s).some(o=>o.id==='plaques'));
  assert.deepEqual(A.OBJECTS.map(o=>o.id).filter(id=>id!=='plaques'),A.present(career()).map(o=>o.id));
});

test('attention: counts for the mic, the laptop, the phone and the calendar; nothing when nothing needs you',()=>{
  const s=career();s.messages=[];for(const r of Object.values(s.rivals.rel))r.seen=true;
  const r=seeded(3),w=C.write(s,'commercial',r);
  let a=A.attention(s);assert.equal(a.mic,1);assert.equal(a.laptop,undefined);
  C.record(s,w.id,r);a=A.attention(s);assert.equal(a.mic,undefined);assert.equal(a.laptop,1);
  assert.equal(A.attention(s).phone,A.phoneCount(s)||undefined);
  for(const v of Object.values(A.attention(s)))assert.ok(v>0);
});

test('achievements: earned once, with the month, and seen once the wall is opened',()=>{
  const s=career(),r=seeded(4);
  assert.deepEqual(A.check(s),[]);
  const w=C.write(s,'commercial',r);
  assert.deepEqual(A.check(s).map(a=>a.id),['first-song']);
  assert.deepEqual(A.check(s),[]);
  C.record(s,w.id,r);C.release(s,w.id,r);
  assert.deepEqual(A.check(s).map(a=>a.id),['first-recording','first-release']);
  assert.equal(s.achievements['first-song'].month,0);
  assert.equal(A.attention(s).plaques,3);
  A.markSeen(s);assert.equal(A.attention(s).plaques,undefined);
  const wall=A.wall(s);assert.equal(wall.achievements.length,A.ACHIEVEMENTS.length);assert.equal(wall.achievements.filter(a=>a.earned!=null).length,3);
  // A battle win counts from the rivalry's rounds.
  s.rivals.rel[Object.keys(s.rivals.rel)[0]].rounds=[{by:'battle',winner:'you'}];
  assert.ok(A.check(s).some(a=>a.id==='battle-win'));
});

test('certifications: units by era, upgraded in place, checked at the end of the month',()=>{
  // The same plays are worth more units in the smaller market of the 1990s.
  const now=career('2020s'),then=career('1990s');
  assert.equal(Charts.playsPerUnit(now,0),Charts.PLAYS_PER_UNIT);
  assert.ok(Charts.playsPerUnit(then,0)<Charts.PLAYS_PER_UNIT/3);
  assert.equal(Charts.unitWord(1988),'tapes and records sold');assert.equal(Charts.unitWord(2008),'copies and downloads');assert.equal(Charts.unitWord(2020),'units (sales and streams)');
  assert.equal(Charts.certFor(4e5),null);assert.equal(Charts.certFor(6e5).id,'gold');assert.equal(Charts.certFor(3.4e6).label,'3× Platinum');assert.equal(Charts.certFor(1.2e7).id,'diamond');
  const s=career('2020s'),song=hit(s,'Night Shift',16e6);
  assert.equal(Charts.certify(s)[0].level,'gold');assert.deepEqual(Charts.certify(s),[]);
  song.totalStreams=31e6;const up=Charts.certify(s);
  assert.equal(up[0].level,'platinum');assert.equal(s.plaques.length,1);assert.equal(s.plaques[0].seen,false);
  assert.equal(Charts.plaqueArt('single','gold'),0);assert.equal(Charts.plaqueArt('album','platinum'),4);assert.equal(Charts.plaqueArt('single','diamond'),5);
  // The month's end does it, with a milestone and a log line.
  const t=career('2020s');hit(t,'Paper Weather',20e6);t.week=3;C.endWeek(t);
  assert.equal(t.plaques[0].level,'gold');assert.ok(t.milestones.some(m=>m.kind==='certified'));assert.ok(t.log.some(e=>/certified Gold/.test(e.text)));
});

test('albums are certified on all their tracks, and the wall puts the best first',()=>{
  const s=career('2020s');
  const tracks=[1,2,3,4,5,6].map(i=>{const x=hit(s,`Track ${i}`,7e6);x.album=1;return x;});
  s.albums=[{id:1,title:'Concrete Psalms',songIds:tracks.map(x=>x.id),month:0,critic:80,tracks:6}];
  hit(s,'Single',16e6);
  const got=Charts.certify(s);
  assert.deepEqual(got.map(p=>`${p.kind}:${p.level}`).sort(),['album:gold','single:gold']);
  assert.equal(Charts.albumUnits(s,s.albums[0]),Math.floor(42e6/(30*2)));
  s.songs.at(-1).totalStreams=40e6;Charts.certify(s);
  assert.equal(A.wall(s).plaques[0].title,'Single');
});

test('the city map: open places, and the arena waits for the fans',()=>{
  const s=career();
  const arena=A.PLACES.find(p=>p.id==='arena');assert.match(arena.locked(s),/250K/);
  s.fans=300000;assert.equal(arena.locked(s),null);
  for(const p of A.PLACES){assert.ok(p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100);}
});
