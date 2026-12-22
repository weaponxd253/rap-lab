// Slice 10 (section 16H): appointments, saying yes, cancelling, missing them, the warning, the plan and the views.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Box from './inbox.js';
import * as World from './world.js';
import * as Cal from './calendar.js';

const career=()=>{const b=freshBuild();b.era='2020s';b.name='Nova Kane';const s=C.startCareer(b);s.startYear=2026;s.month=0;R.ensure(s);L.ensure(s);return s;};
const interview=(s,weeks=2)=>{const w=C.weekIndex(s);Box.ensure(s).invites.unshift({kind:'interview',id:`interview:${s.month}:corner`,from:'corner',host:'ray',month:s.month,week:w,expiresWeek:w+weeks-1,expires:Math.floor((w+weeks-1)/4),used:false,expired:false,unread:true});};
const showcase=(s,id='neon')=>{s.labels.rel[id].invite=s.month;s.labels.rel[id].stage='watching';s.labels.rel[id].interest=52;};

test('appointments come from interview invites, showcases and label meetings, with their last week',()=>{
  const s=career();interview(s);showcase(s);
  const a=Cal.appointments(s);
  const iv=a.find(x=>x.kind==='interview'),sc=a.find(x=>x.kind==='showcase');
  assert.ok(iv&&sc);assert.equal(iv.last,1);assert.equal(sc.last,2*4+Cal.BUSINESS_WEEK);
  assert.match(sc.title,/Neon District/);assert.match(iv.cost,/action/);
  s.deal={label:'sterling',type:'traditional',meeting:{kind:'checkin',month:0,expires:2},satisfaction:60,history:[],obligations:[]};
  const m=Cal.appointments(s).find(x=>x.kind==='meeting');assert.ok(m);assert.equal(m.last,7);
});

test('saying yes puts it on the plan; cancelling costs a little goodwill and the chance is gone',()=>{
  const s=career();interview(s);showcase(s);
  const iv=Cal.appointments(s).find(x=>x.kind==='interview');
  Cal.accept(s,iv.id);assert.ok(Cal.appointment(s,iv.id).accepted);
  assert.equal(Cal.plan(s).steps[0].goal,iv.title);
  const respect=s.respect;Cal.cancel(s,iv.id);
  assert.ok(s.respect<respect);assert.equal(Cal.appointment(s,iv.id),null);assert.equal(s.calendar.accepted[iv.id],undefined);
  const sc=Cal.appointments(s).find(x=>x.kind==='showcase'),interest=s.labels.rel.neon.interest;
  Cal.cancel(s,sc.id);assert.equal(s.labels.rel.neon.invite,null);assert.equal(s.labels.rel.neon.interest,interest-4);assert.ok(s.labels.rel.neon.cooldown>=2);
  assert.equal(s.calendar.cancelled.length,2);
});

test('the warning comes in an appointment\'s last week, and a missed yes costs more than a lapse',()=>{
  const s=career();interview(s,1);
  assert.match(Cal.warning(s),/interview with Ray.*this week.*End anyway\?/);
  const t=career();interview(t,1);
  const id=Cal.appointments(s)[0].id;Cal.accept(s,id);
  const before={s:s.respect,t:t.respect,h:s.hype};
  World.endWeek(s,()=>.5);World.endWeek(t,()=>.5);
  assert.ok(s.respect<t.respect,'saying yes and not showing up costs respect');
  assert.equal(Cal.missedIn(s,0).length,1);assert.ok(Cal.missedIn(s,0)[0].accepted);
  assert.equal(Cal.missedIn(t,0).length,1);assert.ok(!Cal.missedIn(t,0)[0].accepted);
  assert.ok(s.log.some(e=>/never showed/.test(e.text)));
  assert.equal(Cal.appointments(s).find(x=>x.id===id),undefined);
  assert.ok(before.s>=0);
});

test('going to it clears the yes: nothing is missed',()=>{
  const s=career();interview(s,1);const a=Cal.appointments(s)[0];Cal.accept(s,a.id);
  Box.useInvite(s,a.invite);
  assert.equal(Cal.warning(s),null);
  World.endWeek(s,()=>.5);
  assert.equal(Cal.missedIn(s,0).length,0);assert.deepEqual(s.calendar.accepted,{});
});

test('the views: three months of four weeks, with releases, rival drops, deadlines and the month\'s bills',()=>{
  const s=career();showcase(s);
  s.songs.push({id:s.nextSongId++,title:'Glass House',type:'commercial',status:'scheduled',prep:{month:1},monthlyStreams:0,totalStreams:0});
  s.rivals.cast.crash.nextDrop=1;s.rivals.cast.crash.dropWeek=2;
  const m=Cal.months(s);
  assert.equal(m.length,3);assert.ok(m.every(x=>x.weeks.length===4));
  const all=m.flatMap(x=>x.weeks.flatMap(w=>w.items));
  assert.ok(all.some(x=>x.kind==='release'&&x.week===4));
  assert.ok(all.some(x=>x.kind==='rival'&&x.week===6&&/Crash/.test(x.title)));
  assert.ok(all.some(x=>x.kind==='showcase'));
  assert.equal(all.filter(x=>x.kind==='money').length,3);
  assert.ok(Cal.thisWeek(s).every(x=>x.week===0));
  s.month=1;assert.ok(Cal.upcoming(s).some(x=>x.kind==='release'));
});

test('the plan fits the actions and energy left, and rests where you\'d run dry',()=>{
  const s=career();s.energy=30;
  const p=Cal.plan(s);
  const used=p.steps.reduce((n,x)=>n+x.actions,0);
  assert.ok(used<=s.actionsLeft);assert.equal(p.left,s.actionsLeft-used);
  assert.ok(p.steps.some(x=>x.action==='rest'));
  s.actionsLeft=0;assert.equal(Cal.plan(s).steps.length,0);
});

// Slice 12 (section 16J): a producer's studio session, found missing by the journeys.
import * as B from './beats.js';
import {installCatalogue} from './audio-catalogue.js';
import {readFileSync as readCatalogue} from 'node:fs';
installCatalogue(JSON.parse(readCatalogue(new URL('./assets/audio/metadata/instrumentals.json',import.meta.url))));
const invitedCareer=()=>{const s=career();s.cash=50000;B.ensure(s).rel.tez=30;
  for(let k=0;k<60&&!B.invite(s);k++){s.month++;s.week=0;s.artistId=`inv${k}`;B.monthly(s);}return s;};

test('a producer you know invites you to a session: on the calendar, leases at half price, buying there counts as going',()=>{
  const s=invitedCareer(),v=B.invite(s);
  assert.ok(v,'an invite comes within a few months');assert.equal(v.producer,'tez');assert.equal(v.last,v.week+1);
  const a=Cal.appointments(s).find(x=>x.kind==='producer');
  assert.ok(a);assert.match(a.title,/Studio session with Tez/);assert.equal(a.last,v.last);
  assert.ok(Cal.entries(s).some(x=>x.kind==='producer'&&x.spot==='beats'));
  const half=B.catalogue(s,'tez').map(x=>x.lease);v.status='closed';const full=B.catalogue(s,'tez').map(x=>x.lease);v.status='open';
  half.forEach((h,i)=>assert.equal(h,Math.max(50,Math.round(full[i]*B.INVITE.discount))));
  // The marketplace sells the library, so the session's price has to hold there too, and only for them.
  const lib=id=>B.library(s,id).map(x=>x.lease),halfLib=lib('tez'),other=B.PRODUCERS.find(p=>p.id!=='tez'&&lib(p.id).length).id,otherLib=lib(other);
  v.status='closed';const fullLib=lib('tez');assert.ok(fullLib.length);assert.deepEqual(lib(other),otherLib);v.status='open';
  halfLib.forEach((h,i)=>assert.equal(h,Math.max(50,Math.round(fullLib[i]*B.INVITE.discount))));
  const rel=s.beats.rel.tez,beat=B.catalogue(s,'tez')[0];
  B.buy(s,beat.id,'lease');
  assert.equal(s.beats.invite.status,'went');
  assert.ok(s.beats.rel.tez>=rel+B.INVITE.went);
  assert.equal(Cal.appointments(s).find(x=>x.kind==='producer'),undefined);
});

test('ignoring the session is a miss: the warning names it, then it lapses and costs a little bond',()=>{
  const s=invitedCareer(),v=B.invite(s);s.week=1;
  assert.match(Cal.warning(s),/studio session with Tez Morrow runs out this week/);
  interview(s,1);
  assert.match(Cal.warning(s),/interview with Ray Booker and your studio session with Tez Morrow run out this week/,'both are named, not "and 1 more"');
  const rel=s.beats.rel.tez;World.endWeek(s,()=>.5);
  assert.equal(s.beats.invite.status,'missed');assert.equal(s.beats.rel.tez,rel+B.INVITE.lapse);
  assert.ok(Cal.missedIn(s,v.month).some(x=>x.kind==='producer'));
  assert.ok(s.log.some(e=>/never made it to Tez Morrow's session/.test(e.text)));
});

test('cancelling the session from the calendar closes it at a smaller cost',()=>{
  const s=invitedCareer(),rel=s.beats.rel.tez,a=Cal.appointments(s).find(x=>x.kind==='producer');
  Cal.cancel(s,a.id);
  assert.equal(s.beats.invite.status,'cancelled');assert.equal(s.beats.rel.tez,rel+B.INVITE.cancel);assert.equal(B.invite(s),null);
});
