import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as E from './era.js';
import * as I from './interview.js';

const career=(era='1990s',month=0)=>{const b=freshBuild();b.era=era;return Object.assign(C.startCareer(b),{month});};

test('the starting era stays the build\'s; the current era follows the calendar',()=>{
  const s=career('1990s');
  assert.equal(E.year(s),1994);assert.equal(E.current(s).id,'1990s');
  s.month=6*12;assert.equal(E.year(s),2000);assert.equal(E.current(s).id,'2000s');assert.equal(E.starting(s).id,'1990s');
  s.month=40*12;assert.equal(E.current(s).id,'future');
  const old=C.startCareer(freshBuild());delete old.version;assert.ok(E.rules(old).reach>0,'an old save needs nothing new');
});
test('rules blend across a boundary instead of jumping, and the middle of an era is the era',()=>{
  const at=y=>E.rules(career('1980s'),y);
  for(const k of ['reach','virality','market','radio','digital'])assert.equal(at(1985)[k],E.TABLE['1980s'][k]);
  assert.equal(at(2025).reach,E.TABLE['2020s'].reach);assert.equal(at(2025).virality,E.TABLE['2020s'].virality);
  for(let y=1981;y<2040;y+=.25){const a=at(y),b=at(y+1/12);assert.ok(Math.abs(b.virality-a.virality)<.06,`no jump at ${y}`);assert.ok(Math.abs(b.radio-a.radio)<3);}
  assert.ok(at(2001).digital>at(1999).digital&&at(1999).digital>0,'digital creeps in around 2000');
});
test('channel weights are 1 in the 2020s, which the game was balanced on, and radio counts for more early on',()=>{
  const now=career('2020s');assert.equal(E.weight(now,'radio'),1);assert.equal(E.weight(now,'digital'),1);
  const early=career('1980s');assert.ok(E.weight(early,'radio')>1.5);assert.equal(E.weight(early,'digital'),.6);
});
test('technology arrives in its own year, announced at the turn of that year',()=>{
  const s=career('1980s');assert.ok(!E.has(s,'pager'));s.month=3*12;assert.ok(E.has(s,'pager'));
  assert.ok(E.upcoming(s).every((t,i,a)=>i===0||a[i-1].from<=t.from));
  const n=career('1990s',4*12-1);C.endMonth(n);
  assert.equal(E.year(n),1998);assert.ok(n.log.some(e=>/forums/.test(e.text)));
  const z=career('1990s',6*12-1);C.endMonth(z);assert.ok(z.log.some(e=>/A new era: 2000s/.test(e.text)));
  const mid=career('1990s',4*12+3);assert.deepEqual(E.arrivals(mid),{tech:[],era:null},'nothing mid-year');
});
test('interviews follow the year: no podcasts before 2005, and Off the Record starts out on the radio',()=>{
  const s=career('1990s');s.fans=5000;s.hype=60;
  assert.match(I.outletBlocked(s,'spill'),/Podcasts don't exist yet \(2005\)/);
  const off=I.outlet('offrecord');assert.equal(I.outletType(s,off),'Underground radio show');assert.equal(I.channel(s,off),'radio');
  s.month=16*12;assert.equal(I.outletBlocked(s,'spill'),null);assert.equal(I.outletType(s,off),'Underground podcast');assert.equal(I.channel(s,off),'digital');
});
test('the same release reaches further as the years pass',()=>{
  const reach=month=>{const s=career('1990s',month);s.fans=5000;s.hype=30;s.energy=100;
    const w=C.write(s,'commercial',()=>.5);s.actionsLeft=3;C.record(s,w.id,()=>.5);s.actionsLeft=3;C.release(s,w.id,()=>.99);return w.discoveryStreams;};
  assert.ok(reach(20*12)>reach(0)*1.2);
});
