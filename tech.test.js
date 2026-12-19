import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Box from './inbox.js';
import * as Feed from './feed.js';
import * as A from './apartment.js';
import * as T from './tech.js';
import * as K from './contracts.js';

function career(era='2020s',extra={}){const b={...freshBuild(),era};const s=Object.assign(C.startCareer(b),{cash:5000,energy:100},extra);s.build.name='Test';R.ensure(s);L.ensure(s);return s;}
const at=(year,extra)=>{const s=career('2020s',extra);s.startYear=year;s.month=0;delete s.tech;T.ensure(s);return s;};

test('a new career starts with what its year makes standard, and nothing from the future',()=>{
  const by=y=>{const s=at(y);return `${T.phone(s).id}/${T.computer(s)?.id??'none'}`;};
  assert.equal(by(1984),'landline/none');
  assert.equal(by(1994),'pager/none');
  assert.equal(by(2004),'flip/net-pc');
  assert.equal(by(2015),'smartphone/laptop-2010s');
  assert.equal(by(2026),'modern/laptop-modern');
  // A save moved back in time loses what didn't exist yet.
  const s=career('2020s');s.startYear=1990;T.ensure(s);
  assert.equal(T.phone(s).id,'pager');assert.equal(T.computer(s),null);
  // Nothing is "new" on day one.
  assert.deepEqual(T.unseen(career('1990s')),[]);
});

test('buying: in the shops from its year, replaces the older one, never goes backwards',()=>{
  const s=at(1993,{cash:3000});
  assert.match(T.buyBlocked(s,'flip'),/1999/);
  assert.equal(T.buyBlocked(s,'pager'),'You have it.');
  assert.equal(T.buyBlocked(s,'retro-pc'),null);
  T.buy(s,'brick');assert.equal(T.phone(s).id,'brick');assert.equal(s.cash,2100);
  assert.match(T.buyBlocked(s,'pager'),/already does more/);
  s.cash=100;assert.equal(T.buyBlocked(s,'retro-pc'),'It costs $1,500.');
  s.cash=5000;T.buy(s,'retro-pc');assert.equal(T.computer(s).id,'retro-pc');assert.equal(T.online(s),false);
  assert.equal(A.objects(s).find(o=>o.id==='laptop').label,'Computer');
  assert.equal(Box.device(s).id,'brick');
});

test('arrivals: each device is told once, as the year turns, and not when you already have better',()=>{
  const s=at(1986);
  assert.deepEqual(T.arrivals(s),[]);
  s.month=12;C.ensureWeeks(s);
  const got=T.arrivals(s);assert.deepEqual(got.map(d=>d.id),['pager']);
  assert.deepEqual(T.arrivals(s),[]);
  assert.equal(T.unseen(s).length,1);assert.match(T.noticeText(got[0]),/New: pager\. .*\$150 at the electronics store/);
  T.markSeen(s);assert.equal(T.unseen(s).length,0);
  // Through the month's end: the log and the city news carry it.
  const t=at(1986);t.month=11;t.week=3;C.endWeek(t);
  assert.ok(t.log.some(e=>/New: pager/.test(e.text)));assert.ok(t.rivals.news.some(n=>/New: pager/.test(n.text)));
});

test('a phone behind the year: interview invites stay open three weeks instead of six',()=>{
  const fresh=s=>{Box.ensure(s).invites=[];return Box.refresh(s).find(x=>x.kind==='interview');};
  const ok=at(1996,{fans:3000});const a=fresh(ok);
  assert.equal(T.phoneBehind(ok),false);assert.equal(a.expiresWeek-a.week+1,T.REACH_WEEKS);
  const old=at(2003,{fans:3000});old.tech.owned.phone='pager';
  assert.equal(T.phoneBehind(old),true);const b=fresh(old);
  assert.equal(b.expiresWeek-b.week+1,T.BEHIND_WEEKS);assert.equal(b.short,true);
});

test('online: the forums and the feed need a computer that goes online or a smartphone',()=>{
  const s=at(2009);s.tech.owned={phone:'flip',computer:'retro-pc'};
  assert.equal(T.online(s),false);assert.equal(Feed.platform(s).id,'magazine');
  assert.equal(Feed.platform(s,2009).id,'social');   // the year's platform, asked for on its own
  s.tech.owned.phone='smartphone';assert.equal(Feed.platform(s).id,'social');
  s.tech.owned={phone:'flip',computer:'net-pc'};assert.equal(Feed.platform(s).id,'social');
});

test('production software needs a computer; a label sends a phone when yours is behind',()=>{
  const s=at(1988,{cash:9000});
  assert.equal(C.gearBlocked(s,'software'),'Needs a computer.');
  assert.equal(C.gearBlocked(s,'interface'),null);
  const t=at(2003,{fans:60000});t.tech.owned.phone='landline';t.labels.rel.sterling.interest=80;const o=L.makeOffer(t,'sterling');t.labels.offers.push(o);K.sign(t,o.id,()=>.99);assert.ok(t.deal);
  t.week=3;t.month=0;C.endWeek(t);
  assert.ok(T.phone(t).tier>=3);assert.ok(t.log.some(e=>/Your label sent over/.test(e.text)));
  assert.match(Box.thread(t,`exec:${t.deal.label}`)?.messages[0]?.text??"",/We sent over/,"the gift comes through comms.send");
});

test('the desk: tapes until you own a computer, then the computer',()=>{
  assert.deepEqual(T.desk(at(1985)),{label:'Desk',verb:'Tapes, numbers and the log',art:'desk-tapes'});
  assert.equal(T.desk(at(2026)).art,'computer-laptop-modern');
  assert.equal(A.objects(at(1985)).find(o=>o.id==='phone').art,'phone-landline');
});
