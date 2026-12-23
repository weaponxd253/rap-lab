import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as D from './deals.js';
import * as R from './rivals.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function career(ids=[],{fans=100000,respect=60,hype=60}={}){
  const b=freshBuild();for(const id of ids)b.picks[id]=1;
  const s=C.startCareer(b);R.ensure(s);L.ensure(s);s.fans=fans;s.respect=respect;s.hype=hype;s.month=24;s.cash=5000;return s;
}
function signed(id='sterling',opts){const s=career([],opts);s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);K.sign(s,o.id);return s;}
// Recorded songs ready to go, without spending actions.
function recorded(s,n,type='commercial',quality=75){
  for(let i=0;i<n;i++)s.songs.push({id:s.nextSongId++,title:`Track ${i+1}`,type,pen:.7,quality,critic:null,status:'recorded',writtenMonth:s.month,monthlyStreams:0,totalStreams:0,decay:0,breakout:false});
  return s.songs.slice(-n).map(x=>x.id);
}
const month=(s,random=()=>.5)=>{D.monthly(s,random);L.monthly(s,random);C.endMonth(s);};

test('an album needs 6 to 12 recorded songs and goes out in one action',()=>{
  const s=career(),ids=recorded(s,8);
  assert.match(C.albumBlocked(s,ids.slice(0,5)),/at least 6/);
  const a=C.releaseAlbum(s,ids,seeded(3),'Night Shift');
  assert.equal(a.title,'Night Shift');assert.equal(a.tracks,8);
  assert.equal(s.actionsLeft,C.ACTIONS_PER_WEEK-C.actionCost('release'));
  assert.ok(ids.every(id=>{const x=s.songs.find(y=>y.id===id);return x.status==='released'&&x.album===a.id;}));
  assert.ok(a.streams>0);assert.equal(s.albums.length,1);
});

test('an album outsells a single by the same artist, and a clear sound reviews better',()=>{
  const a=career(),b=career(),one=recorded(a,1)[0];
  const single=C.release(a,one,seeded(5));
  const album=C.releaseAlbum(b,recorded(b,8),seeded(5));
  assert.ok(album.streams>single.monthlyStreams*2);
  const c=career(),mixed=[...recorded(c,3,'commercial'),...recorded(c,3,'lyrical'),...recorded(c,2,'experimental')];
  assert.ok(C.albumPreview(b,b.albums[0].songIds).cohesion>C.albumPreview(c,mixed).cohesion);
});

test('signing sets satisfaction and album deadlines across the term',()=>{
  const s=signed('sterling'),d=s.deal;
  assert.equal(d.satisfaction,70);
  const albums=d.obligations.filter(o=>o.kind==='album');
  assert.equal(albums.length,d.commit.n);
  assert.ok(albums.every((o,i)=>o.due>d.signed&&o.due<d.ends&&(i===0||o.due>albums[i-1].due)));
});

test('delivering an album keeps the promise; missing one costs a lot',()=>{
  const s=signed('crown'),d=s.deal;
  C.releaseAlbum(s,recorded(s,8),seeded(2));
  D.monthly(s,()=>.5);
  assert.equal(d.obligations.find(o=>o.kind==='album'&&o.n===1).status,'done');
  assert.equal(d.delivered,1);
  const t=signed('crown'),e=t.deal,first=e.obligations.find(o=>o.kind==='album');
  t.month=first.due;const before=e.satisfaction;D.monthly(t,()=>.5);
  assert.equal(first.status,'missed');assert.equal(e.missed,1);assert.ok(e.satisfaction<before-15);
});

test('small asks come between albums and count what you did after they asked',()=>{
  const s=signed('neon');s.month=s.deal.nextAsk;D.monthly(s,()=>0);
  const ask=s.deal.obligations.find(o=>o.kind!=='album');assert.ok(ask);
  assert.equal(ask.kind,'interview');
  s.media={traits:{},stances:{},press:[{month:ask.created,landed:60}]};s.month=ask.created;D.monthly(s,()=>.99);
  assert.equal(ask.status,'done');
});

test('releases are judged against expectations',()=>{
  const s=signed('sterling'),d=s.deal,ids=recorded(s,2);
  const hit=C.release(s,ids[0],seeded(9));hit.launchStreams=D.expected(s,hit)*3;
  const before=d.satisfaction;D.monthly(s,()=>.99);
  assert.ok(d.satisfaction>before);
  const t=signed('sterling'),flop=C.release(t,recorded(t,1)[0],seeded(9));flop.launchStreams=1;t.deal.lastMeeting=-9;
  const b2=t.deal.satisfaction;D.monthly(t,()=>.99);assert.ok(t.deal.satisfaction<b2-5);
  assert.equal(t.deal.meeting?.kind,'sales','a flop gets you called in');
});

test('a meeting: comply adds an obligation, refusing costs satisfaction, skipping costs more',()=>{
  const s=signed('sterling'),d=s.deal;d.meeting={kind:'sales',month:s.month,expires:s.month+2};
  const view=D.meeting(s);assert.equal(view.options.length,5);assert.equal(view.options.at(-1).id,'andrea');assert.ok(view.options.find(o=>o.id==='negotiate').chance>0);
  const r=D.attend(s,'comply');assert.equal(r.expression,'pleased');
  assert.ok(d.obligations.some(o=>o.kind==='commercial'&&o.status==='open'));assert.equal(d.meeting,null);
  const t=signed('sterling'),e=t.deal;e.meeting={kind:'sales',month:t.month,expires:t.month+2};
  const before=e.satisfaction;D.attend(t,'refuse');assert.ok(e.satisfaction<before-5);
  const u=signed('sterling'),f=u.deal;f.meeting={kind:'sales',month:u.month,expires:u.month};f.lastMeeting=u.month;
  const b=f.satisfaction;D.monthly(u,()=>.99);assert.equal(f.meeting,null);assert.ok(f.satisfaction<b-5);
});

test('a winning pitch on creative direction raises your control',()=>{
  const s=signed('sterling');s.deal.control='low';s.deal.meeting={kind:'creative',month:s.month,expires:s.month+2};
  const r=D.attend(s,'negotiate',()=>0);assert.equal(r.won,true);assert.equal(s.deal.control,'medium');
});

test('the label can pressure you to end a beef',()=>{
  const s=signed('crown'),rel=R.relation(s,'crash');rel.intensity=60;rel.attention=40;
  s.deal.lastMeeting=-9;D.monthly(s,()=>.1);
  assert.equal(s.deal.meeting?.kind,'beef');assert.equal(s.deal.meeting.rival,'crash');
  D.attend(s,'comply');assert.ok(rel.intensity<=35);
});

test('an extension adds an album, months, an advance and a better rate',()=>{
  const s=signed('foundation'),d=s.deal;d.satisfaction=80;s.month=d.ends-5;d.lastMeeting=-9;d.obligations=[];
  D.monthly(s,()=>.5);assert.equal(d.meeting?.kind,'extension');
  const ends=d.ends,n=d.commit.n,royalty=d.royalty,cash=s.cash;
  D.attend(s,'comply');
  assert.equal(d.ends,ends+16);assert.equal(d.commit.n,n+1);assert.equal(d.royalty,royalty+1);assert.ok(s.cash>cash);
});

test('a shelved song can\'t be released',()=>{
  const s=signed('neon'),d=s.deal,id=recorded(s,1)[0];d.traps=['shelve'];d.satisfaction=30;d.lastMeeting=-9;
  D.monthly(s,()=>.1);assert.equal(d.meeting?.kind,'shelve');
  D.attend(s,'comply');assert.equal(s.songs.find(x=>x.id===id).status,'shelved');
  assert.match(C.blocked(s,'release',id),/Record it first/);
});

test('low satisfaction or two missed albums gets you dropped',()=>{
  const s=signed('sterling');s.deal.satisfaction=10;s.month=s.deal.signed+7;
  D.monthly(s,()=>.99);
  assert.equal(s.deal,null);assert.equal(s.pastDeals.at(-1).reason,'dropped');assert.ok(s.labels.rel.sterling.cooldown>=24);
  const t=signed('sterling');t.deal.missed=2;D.monthly(t,()=>.99);assert.equal(t.deal,null);
});

test('buying out costs what you owe plus a quarter of the advance paid so far',()=>{
  const s=signed('neon'),d=s.deal,cost=D.buyoutCost(s);
  assert.equal(cost,d.balance+Math.round((d.advance-d.later.reduce((n,x)=>n+x.amount,0))*.25/1000)*1000);
  s.cash=cost-1;assert.ok(D.buyoutBlocked(s));
  s.cash=cost+10;D.buyout(s);
  assert.equal(s.deal,null);assert.equal(s.cash,10);assert.equal(s.pastDeals.at(-1).reason,'bought');
});

test('a deal ends early once everything owed is delivered',()=>{
  const s=signed('crossline');s.deal.delivered=s.deal.commit.n;C.endMonth(s);
  assert.equal(s.deal,null);assert.equal(s.pastDeals.at(-1).reason,'fulfilled');
});

test('in the last months of a deal, other labels bid without an audition',()=>{
  const s=signed('crown');s.month=s.deal.ends-3;
  for(const id of ['sterling','neon'])s.labels.rel[id].interest=90;
  L.monthly(s,()=>.5);
  assert.ok(s.labels.offers.length>=2);
  assert.ok(s.labels.offers.every(o=>o.expires>s.deal.ends));
  assert.ok(s.labels.messages.some(m=>/bidding war/.test(m.text)));
  assert.throws(()=>K.sign(s,s.labels.offers[0].id),/already signed/);
});
