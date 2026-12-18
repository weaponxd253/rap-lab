import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Ch from './charts.js';

const career=(year=2026)=>{const b=freshBuild();b.era=year<2000?'1990s':year<2010?'2000s':year<2020?'2010s':'2020s';b.name='Nova Kane';
  const s=C.startCareer(b);s.startYear=year;s.month=0;R.ensure(s);L.ensure(s);return s;};
const out=(s,title,streams,extra={})=>{s.songs.push({id:s.nextSongId++,title,type:'commercial',quality:70,critic:70,status:'released',releasedMonth:s.month,monthlyStreams:streams,totalStreams:streams*3,decay:.6,fanStreams:0,discoveryStreams:streams,...extra});return s.songs.at(-1);};

test('the chart grows out of Rohan Mehta\'s blog',()=>{
  assert.deepEqual([1985,1999,2004,2013,2014,2026].map(y=>Ch.form(career(y)).id),['countdown','countdown','blog','blog','app','app']);
  assert.equal(Ch.form(career(1994)).name,'The City Countdown');assert.equal(Ch.form(career(2026)).name,'Heat Check');
  assert.equal(Ch.form(career(2010)).face.name,'Rohan Mehta');
});
test('a snapshot a week, of you and the cast, kept for two years',()=>{
  const s=career();
  for(let i=0;i<6;i++)C.endWeek(s);
  const h=s.chart.history;assert.equal(h.length,6);assert.deepEqual(h.map(p=>p.week),[1,2,3,4,5,6]);assert.deepEqual(h.map(p=>p.month),[0,0,0,1,1,1]);
  assert.ok(Object.keys(h[0].cast).length>=5,'the rival cast is in every snapshot');assert.ok(!('bishop' in h[0].cast),'not those who haven\'t arrived');
  for(let i=0;i<120;i++)Ch.snapshot({...s,month:100+Math.floor(i/4),week:i%4});
  assert.equal(s.chart.history.length,Ch.KEEP);
  // The profile's chart has one bar a month: the last week of each.
  assert.ok(Ch.profile(s).points.length<=Ch.KEEP/4+1);
  // An old save's monthly points become weeks.
  const old=career();old.chart={history:[{month:2,fans:5},{month:3,fans:9}],rank:null,best:null};Ch.ensure(old);assert.deepEqual(old.chart.history.map(p=>p.week),[8,12]);
});
test('trending ranks real fan growth, you included',()=>{
  const s=career();s.fans=10000;Ch.snapshot(s);
  const cast=s.chart.history[0].cast;s.month=3;s.fans=20000;
  for(const id of Object.keys(cast))s.rivals.cast[id].fans=cast[id];   // nobody else grew
  s.rivals.cast.saint.fans=Math.round(cast.saint*1.5);
  const t=Ch.trending(s);assert.equal(t[0].id,'you');assert.equal(t[0].growth,1);assert.equal(t[1].id,'saint');assert.ok(Math.abs(t[1].growth-.5)<.001);
  s.fans=10000;assert.notEqual(Ch.trending(s)[0].id,'you');
});
test('climbing into the top three makes the month report, once',()=>{
  const s=career();s.fans=1000;Ch.monthly(s);s.month++;s.fans=50000;
  const n=Ch.monthly(s);assert.equal(n.rank,1);assert.equal(n.name,'Heat Check');assert.equal(s.chart.best,1);
  s.month++;s.fans=50000;assert.equal(Ch.monthly(s),null,'staying there isn\'t news');
});
test('top singles, the discography and the releases come from the career',()=>{
  const s=career();s.month=5;
  out(s,'Small',1000);out(s,'Big',90000,{breakout:true});out(s,'Mid',30000);
  s.albums=[{id:1,title:'Ledger',month:4,critic:81,tracks:6}];out(s,'Track',5000,{album:1,releasedMonth:4});
  assert.deepEqual(Ch.topSingles(s).map(t=>t.title),['Big','Mid','Track','Small']);assert.equal(Ch.topSingles(s)[2].album,'Ledger');
  const d=Ch.discography(s);assert.equal(d.length,4);assert.equal(d.at(-1).title,'Ledger');assert.equal(d.at(-1).total,15000);
  s.songs.push({id:99,title:'Soon',status:'scheduled',prep:{announced:5}});
  s.rivals.cast.saint.nextDrop=7;s.rivals.cast['rico-v'].nextDrop=20;
  const r=Ch.releases(s);
  assert.deepEqual(r.upcoming.filter(u=>u.you).map(u=>[u.title,u.month]),[['Soon',6]]);
  assert.ok(r.upcoming.some(u=>u.name==='Saint'&&u.kind==='album'));assert.ok(!r.upcoming.some(u=>u.name==='Rico V'),'only the next three months');
  assert.ok(r.latest.some(l=>l.title==='Ledger'&&l.kind==='album'));assert.ok(!r.latest.some(l=>l.title==='Track'),'album tracks come with the album');
  const p=Ch.profile(s);assert.equal(p.top.title,'Big');assert.equal(p.releases,s.stats.releases);
});
