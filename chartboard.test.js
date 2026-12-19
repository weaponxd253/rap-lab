// Slice 9 (section 16G): rival songs, the four weekly charts, movement, peaks and units by era.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Ch from './charts.js';
import * as W from './web.js';

const career=(year=2026)=>{const b=freshBuild();b.era='2020s';b.name='Nova Kane';const s=C.startCareer(b);s.startYear=year;s.month=0;R.ensure(s);L.ensure(s);return s;};
const out=(s,title,extra={})=>{s.songs.push({id:s.nextSongId++,title,type:'commercial',quality:70,critic:80,status:'released',releasedMonth:s.month,monthlyStreams:400000,totalStreams:400000,decay:.6,fanStreams:200000,discoveryStreams:200000,...extra});return s.songs.at(-1);};
const due=(s,id)=>{const c=s.rivals.cast[id];c.nextDrop=s.month;c.dropWeek=0;};

test('a rival drop makes a real song: the same title the web shows, a cover, critics and plays',()=>{
  const s=career();due(s,'saint');due(s,'crash');R.weekly(s,()=>.5);
  const songs=s.rivals.songs;assert.ok(songs.length>=2);
  const saint=songs.find(x=>x.by==='saint'),crash=songs.find(x=>x.by==='crash');
  assert.equal(saint.kind,'album');assert.equal(crash.kind,R.dropKind('crash',crash.n));
  assert.equal(saint.title,W.rivalTitle('saint',saint.n));
  assert.ok(saint.cover>=0&&saint.cover<16);assert.ok(saint.critic>=30&&saint.critic<=98);assert.ok(saint.launch>0);
  assert.ok(s.rivals.news.some(n=>n.by==='saint'&&n.kind==='drop'&&n.text.includes(saint.title)));
  assert.equal(W.rivalReleases(s,'saint')[0].title,saint.title);
  // Seeded: the same drop always makes the same song.
  const t=career();due(t,'saint');R.weekly(t,()=>.5);const again=t.rivals.songs.find(x=>x.by==='saint');
  assert.deepEqual([again.title,again.cover,again.critic],[saint.title,saint.cover,saint.critic]);
});

test('rival plays ease off week by week, about .6 a month',()=>{
  const s=career();const song={id:'crash:1',by:'crash',n:1,kind:'single',week:0,launch:400000,critic:60,cover:0};
  const p0=Ch.rivalPlays(s,song);s.week=3;s.month=1;s.week=0;const p4=Ch.rivalPlays(s,song);
  assert.equal(p0,100000);assert.ok(Math.abs(p4/p0-.6)<.01);
});

test('you and the cast sit in the same charts; albums and singles are kept apart',()=>{
  const s=career();out(s,'Glass House');due(s,'saint');due(s,'crash');R.weekly(s,()=>.5);
  s.albums=[{id:1,title:'City Lights',month:0,critic:88,tracks:2}];out(s,'Track One',{album:1});
  const lists=Ch.compile(s);
  assert.ok(lists.singles.rows.some(r=>r.you&&r.title==='Glass House'));
  assert.ok(lists.singles.rows.some(r=>!r.you));
  assert.ok(lists.singles.rows.every(r=>r.kind==='single'));assert.ok(lists.albums.rows.every(r=>r.kind==='album'));
  assert.ok(lists.albums.rows.some(r=>r.you&&r.title==='City Lights'));
  assert.ok(lists.albums.rows.some(r=>r.by==='saint'));
  for(const l of Object.values(lists)){assert.ok(l.rows.every((r,i)=>r.rank===i+1&&r.move==='new'&&r.peak===r.rank&&r.weeks===1));}
  const rank=l=>l.rows.findIndex(r=>r.you&&r.kind==='single');
  assert.ok(rank(lists.city)<=rank(lists.singles),'a small artist does better on the city chart');
});

test('movement, peaks, weeks and re-entries carry from week to week',()=>{
  const s=career();const a=out(s,'Glass House'),b=out(s,'Second One',{monthlyStreams:100000});
  Ch.compile(s);let row=t=>Ch.list(s,'singles').rows.find(r=>r.title===t);
  assert.equal(row('Glass House').rank,1);
  s.week=1;b.monthlyStreams=900000;Ch.compile(s);
  assert.equal(row('Second One').move,'up');assert.equal(row('Second One').last,2);assert.equal(row('Glass House').move,'down');
  assert.equal(row('Glass House').peak,1);assert.equal(row('Glass House').weeks,2);
  s.week=2;Ch.compile(s);assert.equal(row('Second One').move,'number-one');
  s.week=3;a.monthlyStreams=0;Ch.compile(s);assert.equal(row('Glass House'),undefined);
  s.month=1;s.week=0;a.monthlyStreams=50000;Ch.compile(s);
  assert.equal(row('Glass House').move,'re');assert.equal(row('Glass House').last,null);assert.equal(row('Glass House').weeks,4);
  assert.equal(row('Glass House').peak,1);
  // The same week twice doesn't move anything.
  const before=JSON.stringify(s.chart.lists);Ch.compile(s);assert.equal(JSON.stringify(s.chart.lists),before);
});

test('the underground chart favours critics and respect over fans',()=>{
  const s=career();s.fans=300;s.respect=90;out(s,'Basement Tape',{critic:95,monthlyStreams:4000});
  due(s,'rico-v');R.weekly(s,()=>.5);
  const u=Ch.list(s,'underground').rows,sg=Ch.list(s,'singles').rows;
  const r=(l)=>l.findIndex(x=>x.you);
  assert.ok(r(u)>=0);assert.ok(r(sg)<0||r(u)<r(sg));
});

test('units by era, the countdown, a preview for old saves, and charts compiled as weeks end',()=>{
  assert.deepEqual([1988,1995,2005,2020].map(y=>Ch.measure(y).id),['sales','airplay','downloads','streams']);
  const s=career();out(s,'Glass House');
  assert.equal(Ch.list(s,'singles').preview,true);
  const c=Ch.countdown(s);assert.ok(c.length>=1);assert.ok(c.every((x,i)=>i===0||x.rank<c[i-1].rank));
  C.endWeek(s,()=>.5);assert.ok(s.chart.lists.singles);assert.ok(!s.chart.lists.singles.preview);
  assert.ok(s.chart.lists.singles.rows.some(r=>r.you));
});
