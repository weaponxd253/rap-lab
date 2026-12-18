import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as D from './deals.js';
import * as R from './rivals.js';
import * as X from './roster.js';

function career({fans=100000,respect=60,hype=60}={}){
  const s=C.startCareer(freshBuild());R.ensure(s);L.ensure(s);X.ensure(s);s.fans=fans;s.respect=respect;s.hype=hype;s.month=24;s.cash=5000;return s;
}
function offer(s,id){s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);return o;}
function signed(id,opts,random=()=>.99){const s=career(opts);K.sign(s,offer(s,id).id,random);return s;}

test('Bishop arrives with Concrete Crown\'s first invite, and you can\'t diss him',()=>{
  const s=career();
  X.monthly(s,()=>.99);assert.equal(X.bishopHere(s),false);
  s.labels.rel.crown.invite=s.month;
  X.monthly(s,()=>.99);
  assert.equal(X.bishopHere(s),true);
  const c=R.card(s,'bishop');
  assert.equal(c.name,'Bishop');assert.equal(c.canDiss,false);assert.equal(c.labelName,'Concrete Crown');
  assert.ok(!R.targets(s).some(t=>t.id==='bishop'));
});

test('turning Bishop down makes him a rival, and the interview can ask about it',()=>{
  const s=career(),o=offer(s,'crown');
  K.decline(s,o.id);
  const rel=s.rivals.rel.bishop;
  assert.equal(rel.status,'rival');assert.ok(rel.intensity>=14);assert.ok(rel.pending);
  assert.equal(R.hotTopic(s,'corner'),'bishop');
  assert.match(R.ask(s,'bishop','ray'),/Bishop said/);
  R.respond(s,'bishop','confront',true);
  assert.doesNotThrow(()=>R.monthly(s,()=>.1));
});

test('a hostile Bishop makes calls that cool other labels',()=>{
  const s=career();X.arrive(s);
  const rel=s.rivals.rel.bishop;rel.intensity=70;
  for(const id of ['sterling','crossline','neon','foundation'])s.labels.rel[id].interest=50;
  X.monthly(s,()=>.01);
  const cooled=['sterling','crossline','neon','foundation'].filter(id=>s.labels.rel[id].interest<50);
  assert.equal(cooled.length,1);assert.ok(s.labels.rel[cooled[0]].cooldown>=2);
});

test('working well on Concrete Crown makes Bishop a mentor, and his advice helps at the table',()=>{
  const s=signed('crown');
  const rel=s.rivals.rel.bishop;assert.ok(rel);
  s.deal.satisfaction=90;rel.mutual=74;
  const before=D.meetingChance(s);
  X.monthly(s,()=>.99);
  assert.equal(rel.status,'mentor');assert.equal(R.card(s,'bishop').levelLabel,'Mentor');
  assert.ok(Math.abs(D.meetingChance(s)-before-.1)<.03);
  // Buying yourself out of his label ends that.
  s.cash=1e7;D.buyout(s);
  assert.equal(rel.status,'rival');assert.ok(rel.intensity>=20);
});

test('signing to Sterling makes Rico V a labelmate, and the label backs whoever sells',()=>{
  const s=signed('sterling');
  assert.deepEqual(X.labelmates(s),['rico-v']);
  assert.ok(s.rivals.rel['rico-v']);assert.equal(R.card(s,'rico-v').labelmate,true);
  const song={type:'commercial'},full=C.marketingPush(s.deal,song);
  X.monthly(s,()=>.99);
  assert.equal(s.deal.priority,'rico-v');assert.equal(X.view(s).priority,'Rico V');
  assert.ok(Math.abs(C.marketingPush(s.deal,song)-full*.67)<1e-9);
  // Outgrow him and the money comes to you.
  s.fans=5e6;X.monthly(s,()=>.99);
  assert.equal(s.deal.priority,'you');
});

test('releasing the same month as a labelmate costs you both',()=>{
  const s=signed('sterling'),rel=s.rivals.rel['rico-v'];
  const id=s.nextSongId++;s.songs.push({id,title:'Clash',type:'commercial',pen:.7,quality:70,status:'released',releasedMonth:s.month,monthlyStreams:1000,totalStreams:1000,decay:0});
  s.rivals.cast['rico-v'].releases++;
  const sat=s.deal.satisfaction,heat=rel.intensity;
  X.monthly(s,()=>.99);
  assert.ok(s.deal.satisfaction<sat);assert.ok(rel.intensity>heat);
});

test('a beef with a labelmate gets you called in, and making peace cools it',()=>{
  const s=signed('foundation'),rel=s.rivals.rel.saint;
  rel.intensity=45;s.deal.lastMeeting=-9;
  D.monthly(s,()=>.99);
  assert.equal(s.deal.meeting?.kind,'labelmate');
  assert.match(D.meeting(s).ask,/Saint/);
  const out=D.attend(s,'comply');
  assert.ok(rel.intensity<=20);assert.equal(out.expression,'pleased');
});

test('demanding to be the priority only works if you sell more',()=>{
  const small=signed('sterling');small.rivals.rel['rico-v'].intensity=45;small.deal.lastMeeting=-9;
  D.monthly(small,()=>.99);assert.equal(small.deal.meeting.kind,'labelmate');
  const sat=small.deal.satisfaction;D.attend(small,'push');
  assert.ok(small.deal.satisfaction<=sat-13);assert.notEqual(small.deal.priority,'you');
  const big=signed('sterling',{fans:5e6});big.rivals.rel['rico-v'].intensity=45;big.deal.lastMeeting=-9;
  D.monthly(big,()=>.99);D.attend(big,'push');
  assert.equal(big.deal.priority,'you');
  X.monthly(big,()=>.99);assert.equal(big.deal.priority,'you');
});

test('Saint calls a major-label deal selling out, but not a Foundation deal',()=>{
  const s=signed('sterling',{},()=>0);
  assert.equal(s.rivals.rel.saint?.pending?.kind,'sellout');
  const f=signed('crossline',{},()=>0);
  assert.equal(f.rivals.rel.saint?.pending?.kind,undefined);
});

test('a label you pass on can sign a rival instead, and the labels panel shows it',()=>{
  const s=career(),o=offer(s,'crossline');
  R.relation(s,'nyx').intensity=20;
  K.decline(s,o.id);
  // Not every time: replay it with a low roll.
  if(!['nyx','saint'].some(id=>s.rivals.cast[id].label==='crossline'))X.passedOver(s,'crossline','rejected',()=>.01);
  const who=['nyx','saint'].find(id=>s.rivals.cast[id].label==='crossline');
  assert.ok(who);
  assert.ok(L.card(s,'crossline').roster.includes(who));
  assert.ok(s.rivals.news.some(n=>n.text.includes('Crossline Entertainment signed')));
});

test('rival feuds across labels become label against label, and siding against your labelmate costs you',()=>{
  const s=signed('foundation');
  s.rivals.feuds.push({a:'saint',b:'rico-v',key:'rico-v|saint',intensity:50,score:{saint:0,'rico-v':0},month:s.month,last:s.month,rounds:0,asked:false,ending:null});
  X.monthly(s,()=>.99);
  assert.deepEqual(s.rivals.feuds[0].labels,['foundation','sterling']);
  assert.ok(s.rivals.news.some(n=>n.text.includes('Foundation against Sterling')));
  const sat=s.deal.satisfaction;
  R.takeSide(s,'rico-v|saint','rico-v',true);
  X.monthly(s,()=>.99);
  assert.ok(s.deal.satisfaction<=sat-7);
});

test('a day one you let down signs his own deal',()=>{
  const s=career();
  const rel=s.rivals.rel['young-kade'];rel.status='rival';rel.personality='grudge';
  s.rivals.cast['young-kade'].fans=2000;
  X.monthly(s,()=>.2);
  assert.equal(s.rivals.cast['young-kade'].label,'neon');
  assert.equal(rel.pending?.kind,'gloat');
});

test('signing with one label while another offers is a no to the other, and Bishop remembers',()=>{
  const s=career(),crown=offer(s,'crown'),neon=offer(s,'neon');
  const before=s.labels.rel.crown.interest;
  K.sign(s,neon.id,()=>.99);
  assert.ok(s.labels.rel.crown.interest<=before-10);
  assert.equal(s.rivals.rel.bishop.status,'rival');assert.ok(s.rivals.rel.bishop.intensity>=14);
});
