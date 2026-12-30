// The seven careers of docs/balance.md, in short: a quick guard. `npm run balance` is the full measurement.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as Audience from './audience.js';
import * as Legacy from './catalog-legacy.js';
import * as Book from './booking.js';
import {ARCHETYPES,play,summary,verdict} from './scripts/balance.mjs';
import {freshBuild} from './model.js';

const career=()=>C.startCareer({...freshBuild(),name:'Test'},{startYear:2024});
const song=(type,extra={})=>({id:Math.random(),type,quality:75,status:'released',parts:{lyrics:75,hook:75,delivery:75,production:75,mix:75},...extra});

test('seven ways to have a career: each survives, each ends somewhere different, none leads everywhere',()=>{
  const rows=Object.keys(ARCHETYPES).flatMap(id=>[1,3,4].map(run=>play(id,run,{years:8,effort:.5}))),s=summary(rows);
  assert.ok(rows.every(r=>!r.ended),'nobody goes broke with a sensible plan');
  assert.deepEqual(verdict(s,{years:8}).filter(x=>!/on its own terms/.test(x)),[]);
  assert.ok(Object.values(s).every(x=>x.own>=38),JSON.stringify(Object.values(s).map(x=>[x.label,x.own])));
  assert.ok(s.legend.acclaim>s.superstar.acclaim&&s.legend.acclaim>s.regional.acclaim,'a lyricist is more respected');
  // Reach and influence swing a lot from one career to the next, so these are asked of eight.
  const more=summary(['innovator','superstar','legend'].flatMap(id=>[1,3,4,5,6,7,8,9].map(run=>rows.find(r=>r.id===id&&r.run===run)??play(id,run,{years:8,effort:.5}))));
  assert.ok(more.superstar.peak>1.6*more.legend.peak&&more.superstar.peak>2*more.innovator.peak,'a pop star reaches more people');
  assert.ok(more.innovator.influence>more.superstar.influence+10&&more.innovator.commercial<more.superstar.commercial-10,'you can matter without selling the most');
});

test('what you make sets how far it can travel, and hits, regions and new directions widen it',()=>{
  const s=career(),reach=type=>{s.songs=[song(type)];return Audience.audience(s).ceiling;};
  assert.ok(reach('commercial')>2*reach('storytelling')&&reach('storytelling')>reach('lyrical')&&reach('lyrical')>reach('experimental'));
  s.songs=[song('lyrical')];const plain=Audience.audience(s).ceiling;
  s.stats.breakouts=2;const hit=Audience.audience(s).ceiling;assert.ok(hit>plain);
  s.musicWorld.reinventions=[{},{}];assert.ok(Audience.audience(s).ceiling>hit);
});

test('nearing your audience slows growth and never takes fans away',()=>{
  const s=career();s.songs=[song('lyrical')];const {ceiling}=Audience.audience(s);
  s.fans=0;assert.equal(Audience.room(s),1);s.fans=ceiling*3;assert.equal(Audience.room(s),0);
  s.month=1;const before=s.fans;s.songs[0]={...s.songs[0],title:'x',releasedMonth:1,monthlyStreams:1000,fanStreams:0,discoveryStreams:1000,decay:.7};C.endWeek(s);assert.ok(s.fans>=before);
  assert.match(Audience.outlook(s).line,/Nearly everyone/);
});

test('people remember a few records from anybody, however many there are',()=>{
  const kept=n=>[...Legacy.ranking(Array.from({length:n},(_,i)=>({v:i})),x=>x.v).values()].filter(v=>v>=.8).length;
  assert.equal(kept(40),9);assert.ok(kept(320)<=3*kept(40)&&kept(320)>kept(40),`${kept(320)}`);
});

test('a promoter never offers a room you would leave half empty, and says what to expect',()=>{
  for(const fans of [500,3000,8000,40000]){const s=career();s.fans=fans;s.hype=60;
    const o=Book.offer(s,'headline','marcus-vega',{week:9},()=>.5);
    assert.ok(o.expected>=o.capacity*.45||o.venue===Book.offer(s,'headline','self',{week:9},()=>.5).venue,`${fans}: ${o.expected}/${o.capacity}`);
    assert.match(Book.pitch(s,o),/Expect about [\d,]+ people/);assert.match(Book.pitch(s,o),Book.expectedDoor(o)>=0?/for you after the hire/:/you'd lose around/);}
});
