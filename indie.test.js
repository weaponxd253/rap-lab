import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as R from './rivals.js';
import * as X from './roster.js';
import * as N from './indie.js';
import * as Camp from './campaigns.js';
import * as P from './imprint.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function career({fans=10000,respect=60,hype=40,cash=50000,business=null}={}){
  const b=freshBuild();if(business!==null)b.picks.business=business;
  const s=C.startCareer(b);R.ensure(s);L.ensure(s);X.ensure(s);Object.assign(s,{fans,respect,hype,cash,month:24});return s;
}
const written=(s,pen=.9)=>{const x=C.draft(s,'commercial',{hitmaking:1},()=>.5);x.pen=pen;return x.id;};
const recorded=(s,n=1,q=75)=>{const ids=[];for(let i=0;i<n;i++){s.songs.push({id:s.nextSongId++,title:`T${i}`,type:'commercial',pen:.7,quality:q,critic:null,status:'recorded',writtenMonth:s.month,monthlyStreams:0,totalStreams:0,decay:0,breakout:false});ids.push(s.nextSongId-1);}return ids;};

test('an independent can book the pro studio: it costs more and sounds better',()=>{
  const home=career(),pro=career(),seed=()=>.5;
  for(const s of [home,pro])for(const id of ['hitmaking','flow','delivery','technical'])s.build.picks[id]=1;
  const a=C.record(home,written(home,1),seed),b=C.record(pro,written(pro,1),seed,{booked:true});
  assert.ok(b.quality>a.quality);assert.equal(b.studio,'pro');
  assert.equal(pro.cash,50000-C.proSessionCost(pro));
  pro.cash=100;assert.match(C.sessionBlocked(pro,written(pro)),/session costs/);
});

test('Business IQ, or a manager, gets a better price',()=>{
  const weak=career({business:0}),sharp=career({business:3}),managed=career({business:0});
  managed.manager={id:'julian-hale',since:0,earned:0};
  assert.ok(C.proSessionCost(sharp)<C.proSessionCost(weak));
  assert.ok(Camp.cost(managed,['radio','street'])<Camp.cost(weak,['radio','street']));
  assert.equal(N.businessRating(managed),85);
});

test('a campaign pushes the next release, once, and a label deal handles its own',()=>{
  const plain=career(),paid=career();
  const x=C.release(plain,recorded(plain)[0],()=>.9);
  Camp.book(paid,['radio','street']);
  assert.equal(paid.cash,50000-Camp.cost(paid,['radio','street']));
  const y=C.release(paid,recorded(paid)[0],()=>.9);
  assert.ok(y.discoveryStreams>x.discoveryStreams*1.05);assert.equal(paid.campaign,null);assert.deepEqual(y.campaign.channels,['radio','street']);
  // An album spends one campaign across all of its tracks.
  const album=career();Camp.book(album,['street']);C.releaseAlbum(album,recorded(album,6),seeded(2));
  assert.equal(album.campaign,null);assert.equal(album.campaigns.length,1);
  const signed=career();signed.labels.rel.sterling.interest=80;const o=L.makeOffer(signed,'sterling');signed.labels.offers.push(o);K.sign(signed,o.id,()=>.99);
  assert.match(Camp.blocked(signed,['street']),/label handles/);
});

test('cancelling a campaign gives most of it back',()=>{
  const s=career({cash:200000});Camp.book(s,['radio','street'],'heavy');const paid=200000-s.cash;
  assert.equal(Camp.cancel(s),Math.round(paid*.8));assert.equal(s.campaign,null);
});

test('Julian reaches out to independents with a following, books bigger rooms and takes his cut',()=>{
  const s=career({fans:2000});
  N.monthly(s);assert.equal(N.offerOpen(s),false);
  s.fans=40000;s.hype=60;N.monthly(s);assert.equal(N.offerOpen(s),true);assert.equal(N.unread(s),1);
  const before=C.expectedCrowd(s);
  N.hire(s);assert.ok(s.manager);
  assert.ok(C.expectedCrowd(s)>before);assert.ok(C.expectedCrowd(s)>C.VENUE_CAPACITY);
  const pay=C.payout(s,1e6);
  assert.equal(pay.income,Math.round(1e6*C.PAYOUT_PER_STREAM)-pay.cut);assert.equal(pay.cut,Math.round(1e6*C.PAYOUT_PER_STREAM*.15));
  C.startShow(s);const show=C.finishShow(s,C.simulatedFreestyle(s.build,.8),()=>.5);
  assert.ok(show.cut>0);assert.equal(s.manager.earned,pay.cut+show.cut);
});

test('Julian steps aside when you sign with a label, and asks again a year after you let him go',()=>{
  const s=career({fans:40000});N.monthly(s);N.hire(s);
  s.labels.rel.sterling.interest=80;const o=L.makeOffer(s,'sterling');s.labels.offers.push(o);K.sign(s,o.id,()=>.99);
  N.monthly(s);assert.equal(s.manager,null);
  s.deal=null;s.month+=6;N.monthly(s);assert.equal(N.offerOpen(s),false);
  s.month+=6;N.monthly(s);assert.equal(N.offerOpen(s),true);
  N.decline(s);assert.equal(N.offerOpen(s),false);
});

test('your own label needs fans, respect, cash and no other label',()=>{
  const s=career({fans:100000,cash:500000});
  assert.match(P.foundBlocked(s),/250,000 fans/);
  s.fans=300000;s.respect=40;assert.match(P.foundBlocked(s),/respect/);
  s.respect=60;s.cash=50000;assert.match(P.foundBlocked(s),/costs/);
  s.cash=500000;assert.equal(P.foundBlocked(s),null);
  const I=P.found(s,'Night Shift Records',seeded(4));
  assert.equal(I.name,'Night Shift Records');assert.equal(s.cash,400000);
  assert.ok(I.prospects.length>=3);
  // Your day one is first in line.
  assert.equal(I.prospects[0].kind,'kade');
  assert.ok(I.prospects.some(p=>p.kind==='new'));
});

test('signing an artist: a generous offer usually lands, a lowball often doesn\'t',()=>{
  const s=career({fans:300000,cash:900000});P.found(s,'X',seeded(4));
  const kade=s.imprint.prospects[0],fresh=s.imprint.prospects.find(p=>p.kind==='new');
  assert.ok(P.chance(s,kade,'generous')>P.chance(s,kade,'low'));
  assert.ok(P.ask(s,kade).advance<P.ask(s,fresh).advance*2);
  const out=P.offer(s,kade.id,'generous',()=>.01);
  assert.equal(out.signed,true);
  assert.equal(s.rivals.rel['young-kade'].status,'artist');assert.equal(R.card(s,'young-kade').levelLabel,'Your artist');
  assert.equal(R.canTarget(s,'young-kade'),false);
  const no=P.offer(s,fresh.id,'low',()=>.99);
  assert.equal(no.signed,false);assert.equal(s.imprint.refused[fresh.id],s.month);
});

test('a former rival can sign, once the beef is over',()=>{
  const s=career({fans:300000,cash:900000});
  const rel=R.relation(s,'nyx');rel.mutual=70;rel.intensity=5;
  P.found(s,'X',seeded(4));
  const nyx=s.imprint.prospects.find(p=>p.id==='nyx');assert.ok(nyx);
  P.offer(s,'nyx','fair',()=>.01);
  assert.equal(s.rivals.cast.nyx.imprint,true);assert.equal(R.card(s,'nyx').labelName,'X');
  // Nobody else can sign her now.
  X.passedOver(s,'crossline','rejected',()=>.01);
  assert.notEqual(s.rivals.cast.nyx.label,'crossline');
});

test('your artists grow with your co-sign and make the label money, and their masters count toward your legacy',()=>{
  const s=career({fans:2e6,cash:900000});P.found(s,'X',seeded(4));
  const p=s.imprint.prospects.find(p=>p.kind==='new');p.talent=85;p.fans=5000;
  P.offer(s,p.id,'fair',()=>.01);
  const a=s.imprint.roster[0],start=a.fans,wealth=C.legacy(s).dimensions.financial;
  const random=seeded(9);for(let i=0;i<24;i++){P.monthly(s,random);s.month++;}
  assert.ok(a.fans>start*3);assert.ok(a.streams>0);assert.ok(s.imprint.value>0);
  assert.ok(a.balance<a.advance);
  assert.ok(C.legacy(s).dimensions.financial>=wealth);
});

test('a contract ends: a growing, fairly paid artist re-signs; dropping your day one turns him',()=>{
  const s=career({fans:2e6,cash:900000});P.found(s,'X',seeded(4));
  const p=s.imprint.prospects.find(p=>p.kind==='new');P.offer(s,p.id,'fair',()=>.01);
  const a=s.imprint.roster[0];a.ends=s.month;a.startFans=1;
  P.monthly(s,()=>.1);
  assert.equal(s.imprint.roster.length,1);assert.equal(a.ends,s.month+36);
  P.offer(s,'young-kade','fair',()=>.01);
  P.drop(s,'young-kade');
  const k=s.rivals.rel['young-kade'];assert.equal(k.status,'rival');assert.equal(k.personality,'grudge');
  assert.equal(s.rivals.cast['young-kade'].imprint,false);
});

test('Bishop\'s word matters: a mentor helps you sign people, an enemy warns them off',()=>{
  const s=career({fans:300000,cash:900000});P.found(s,'X',seeded(4));const p=s.imprint.prospects.find(p=>p.kind==='new');
  const base=P.appeal(s,p);
  X.arrive(s);s.rivals.rel.bishop.status='mentor';assert.ok(P.appeal(s,p)>base);
  s.rivals.rel.bishop.status='rival';s.rivals.rel.bishop.intensity=60;assert.ok(P.appeal(s,p)<base);
});
