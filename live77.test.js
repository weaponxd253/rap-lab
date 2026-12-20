// Phase 7.7 slice 1: venues, the ladder and the Underground (live.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as Live from './live.js';
import * as Ind from './industry.js';
import * as V from './voice.js';
import {freshBuild} from './model.js';

const career=()=>{const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.artistId='nova';return s;};
const show=(s,acc=.8)=>{s.actionsLeft=7;s.energy=100;C.startShow(s);return C.finishShow(s,C.simulatedFreestyle(s.build,acc));};

test('seven tiers, each bigger than the last, each with its room on disk',()=>{
  assert.equal(Live.VENUES.length,7);
  Live.VENUES.forEach((v,i)=>{assert.equal(v.tier,i+1);assert.ok(v.min<v.max);if(i)assert.ok(v.min>=Live.VENUES[i-1].min);assert.ok(fs.existsSync(v.art),v.art);});
  for(const r of Live.ROOMS)assert.ok(fs.existsSync(r.art),r.art);
  assert.ok(fs.existsSync(Live.STAFF_ART));assert.equal(Live.STAFF.length,8);
});

test('the caps moved onto the tiers without changing a number: 400 alone, 1,200 with Julian, 2,500 with Voss',()=>{
  assert.equal(Live.OWN_CEILING,C.VENUE_CAPACITY);
  const s=career();s.fans=1e6;s.hype=100;
  assert.equal(C.expectedCrowd(s),400);assert.equal(Live.ceiling(s),400);
  s.manager={id:'julian-hale',since:0,earned:0};assert.equal(C.expectedCrowd(s),1200);
  s.manager={id:'ray-voss',since:0,earned:0};assert.equal(C.expectedCrowd(s),2500);
});

test('the crowd picks the room: the Underground is home, Vega\'s club above it, a theater with a manager',()=>{
  assert.equal(Live.venueFor(40).id,'underground','never the community center for a regular show');
  assert.equal(Live.venueFor(300).id,'underground');
  assert.equal(Live.venueFor(301).id,'velvet');assert.equal(Live.venueFor(400).id,'velvet');
  assert.equal(Live.venueFor(1200).id,'majestic');assert.equal(Live.venueFor(2500).id,'majestic');
  assert.equal(Live.venueFor(1e6).id,'stadium');
  const s=career();assert.equal(Live.tonight(s).id,'underground');assert.equal(Live.booker(s),'reggie-knox');
  s.fans=20000;assert.equal(Live.tonight(s).id,'velvet');assert.equal(Live.booker(s),'marcus-vega');
  s.manager={id:'julian-hale',since:0,earned:0};assert.equal(Live.booker(s),'julian-hale');
});

test('a show names its room, remembers it, and the Underground\'s people meet you',()=>{
  const s=career();
  assert.equal(Ind.known(s).length,0);
  const r=show(s);
  assert.equal(r.venue,'underground');assert.match(s.log.find(l=>l.text.startsWith('Show at')).text,/^Show at the Underground: \d+ people/);
  assert.equal(Live.ensure(s).played.underground.shows,1);assert.equal(Live.ensure(s).regulars,1);
  for(const id of Live.HOUSE)assert.ok(Ind.known(s).some(p=>p.id===id),id);
  assert.ok(!Ind.known(s).some(p=>p.id==='marcus-vega'),'Vega comes later');
  s.fans=20000;s.showsThisMonth=0;const big=show(s);
  assert.equal(big.venue,'velvet');assert.equal(big.met,'marcus-vega');
  assert.ok(Ind.known(s).some(p=>p.id==='marcus-vega'));
});

test('Reggie remembers great nights and rough ones',()=>{
  const s=career();Live.visit(s);
  const before=Ind.rel(s,'reggie-knox');
  Live.onShow(s,100,'S');const after=Ind.rel(s,'reggie-knox');
  assert.ok(after.respect>before.respect&&after.trust>before.trust);
  Live.onShow(s,100,'D');assert.ok(Ind.rel(s,'reggie-knox').respect<after.respect);
  const mid=Ind.rel(s,'reggie-knox');Live.onShow(s,100,'B');assert.deepEqual(Ind.rel(s,'reggie-knox'),mid,'an ordinary night changes nothing');
});

test('the next room in words, and the ladder marks tonight and where you\'ve played',()=>{
  const s=career();assert.match(Live.nextStep(s).text,/Draw more than 300/);
  s.fans=20000;assert.match(Live.nextStep(s).text,/manager|promoter/);
  s.manager={id:'julian-hale',since:0,earned:0};s.fans=1e6;assert.match(Live.nextStep(s).text,/Julian can't/);
  const t=career();show(t);const l=Live.ladder(t);
  assert.equal(l.filter(x=>x.current).length,1);assert.ok(l.find(x=>x.id==='underground').played);
});

test('the month\'s posters are the same all month and change with the month; Reggie warms up',()=>{
  const s=career(),a=Live.nights(s);assert.equal(a.length,4);assert.deepEqual(Live.nights(s),a);
  assert.equal(new Set(a.map(n=>n.act)).size,4);
  s.month=5;assert.notDeepEqual(Live.nights(s),a);
  const first=Live.reggieLine(s);Live.ensure(s).regulars=20;assert.notEqual(Live.reggieLine(s),first);
});

test('the four new people have faces, voices and ties, and introduce themselves at the venue, not by phone',()=>{
  for(const id of [...Live.HOUSE,'marcus-vega']){const p=Ind.person(id);assert.ok(p&&fs.existsSync(p.portraits),id);assert.ok(V.PROFILES[id],id);assert.ok(!p.intro,id);}
  assert.equal(Ind.NEW.length,8,'the phone introductions are unchanged');
});

test('an old save without the live state plays a show',()=>{
  const s=career();delete s.live;assert.doesNotThrow(()=>show(s));assert.ok(s.live.played.underground);
});
