import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as M from './media.js';
import * as P from './print.js';

const career=(year=2026)=>{const b=freshBuild();b.era='2020s';b.name='Nova Kane';const s=C.startCareer(b);s.startYear=year;s.month=0;R.ensure(s);L.ensure(s);return s;};
const out=(s,title,extra={})=>{s.songs.push({id:s.nextSongId++,title,type:'commercial',quality:70,critic:80,status:'released',releasedMonth:s.month,monthlyStreams:20000,totalStreams:60000,decay:.6,fanStreams:0,discoveryStreams:20000,...extra});return s.songs.at(-1);};

test('the cover and the chart paper follow the year; a plaque month gets black and gold',()=>{
  assert.deepEqual([1985,1995,2005,2015,2025].map(y=>P.coverStyle(y)),['aged','red','gold','chrome','white']);
  assert.equal(P.coverStyle(1995,true),'black-gold');
  assert.deepEqual([1985,1995,2005,2015].map(P.sheet),['aged','newsprint','red','white']);
});

test('an issue is made of what really happened that month',()=>{
  const s=career(2026);
  const song=out(s,'Glass House',{breakout:true});M.onRelease(s,song,null);
  s.albums=[{id:1,title:'City Lights',songIds:[],month:0,critic:88,tracks:9}];
  C.addLog(s,'Show at the underground: 300 people, grade A. +120 fans, $400.','good');
  C.addLog(s,'Signed a traditional deal with Sterling Music Group for a $50,000 advance.','good');
  R.news(s,'Saint dropped a new album.',{by:'saint',kind:'drop'});
  const i=P.publish(s);
  assert.equal(i.month,0);assert.equal(i.no,1);assert.equal(i.cover.style,'white');
  const kinds=i.contents.map(x=>x.kind);
  for(const k of ['review','roundup','event','city'])assert.ok(kinds.includes(k),k);
  assert.ok(i.contents.some(x=>x.kind==='review'&&x.title==='City Lights'&&x.score===88));
  assert.ok(i.contents.some(x=>x.title==='Pen to paper'));
  assert.equal(i.cover.star,'you');assert.ok(i.cover.headline.length>3);assert.ok(i.cover.picture);
  assert.equal(i.chart.rows.length,Math.min(8,1+Object.keys(s.rivals.cast).length));assert.equal(i.chart.sheet,'white');
  assert.ok(i.chart.rows.some(r=>r.you));assert.ok(i.chart.rows.every((r,k)=>r.rank===k+1));
  assert.ok(i.paper.lead.title);assert.ok(i.paper.cols.length<=3&&i.paper.cols.length>0);
  assert.equal(i.paper.name,'The Daily Current');
});

test('a quiet month still prints, with a rival on the cover if they made the news',()=>{
  const s=career(1988);
  R.news(s,'King Dre dropped a new single.',{by:'king-dre',kind:'drop'});
  const i=P.publish(s);
  assert.equal(i.cover.style,'aged');assert.equal(i.cover.star,'king-dre');assert.ok(i.cover.portraits);assert.equal(i.cover.picture,null);
  assert.equal(i.chart.title,'Published sales charts');
  const q=career(1988);const j=P.publish(q);assert.match(j.cover.headline,/Issue/);assert.match(j.paper.lead.title,/quiet month/);
});

test('issues come out as the month closes and pile up on the stack, newest first',()=>{
  const s=career(2026);s.guide={skipped:true};
  for(let k=0;k<3;k++){for(let w=0;w<4;w++)C.endWeek(s);}
  const list=P.issues(s);
  assert.deepEqual(list.map(i=>i.month),[2,1,0]);assert.deepEqual(list.map(i=>i.no),[3,2,1]);
  assert.ok(P.unseen(s));P.markSeen(s);assert.ok(!P.unseen(s));
  assert.equal(P.issue(s,1).month,1);
  // Republishing a month replaces it; the stack keeps two years.
  P.publish(s,2);assert.equal(P.issues(s).filter(i=>i.month===2).length,1);
  for(let m=3;m<40;m++){s.month=m;P.publish(s);}assert.equal(P.issues(s).length,P.KEEP);
});

test('words the year would not use are left out',()=>{
  const s=career(1988);
  R.news(s,'Saint went viral with a stream on his podcast.',{by:'saint',kind:'drop'});
  const i=P.publish(s);
  assert.ok(!i.contents.some(x=>/podcast|stream/.test(x.body)),'a 1988 issue has no podcasts');
});
