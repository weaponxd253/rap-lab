import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as T from './deal-types.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function career(ids=[],{fans=100000,respect=60,hype=60}={}){
  const b=freshBuild();for(const id of ids)b.picks[id]=1;
  const s=C.startCareer(b);L.ensure(s);s.fans=fans;s.respect=respect;s.hype=hype;s.month=24;return s;
}
function offer(s,id='sterling',interest=80){s.labels.rel[id].interest=interest;const o=L.makeOffer(s,id);s.labels.offers.push(o);return o;}
const never=()=>.99,always=()=>0;

test('opening an offer sets hidden ceilings that never go below the offer',()=>{
  const s=career(),o=offer(s);K.open(s,o.id,seeded(2));
  const c=o.neg.ceiling,t=o.terms;
  assert.ok(c.advance>=t.advance);assert.ok(c.royalty>=t.royalty);assert.ok(c.commit<=t.commit.n);assert.ok(c.marketing>=t.marketing);
  assert.equal(c.masters,'label','Sterling won\'t move on masters');
  assert.equal(o.neg.patience,K.STYLES.sterling.patience-1,'a 100K-fan artist has little leverage against Victoria: one less patience');
});

test('asking for more lowers the odds, and past the ceiling they collapse',()=>{
  const s=career(),o=offer(s);K.open(s,o.id,always);
  const ask=K.startingAsk(o),base=K.chance(s,o.id,ask);
  const some={...ask,advance:Math.round((o.terms.advance+o.neg.ceiling.advance)/2)};
  const top={...ask,advance:o.neg.ceiling.advance},past={...ask,advance:o.neg.ceiling.advance*2};
  assert.ok(base>K.chance(s,o.id,some));assert.ok(K.chance(s,o.id,some)>K.chance(s,o.id,top));
  assert.ok(K.chance(s,o.id,top)-K.chance(s,o.id,past)>.15);
  assert.ok(K.chance(s,o.id,{...ask,masters:'artist'})<base-.3,'masters are Sterling\'s red line');
});

test('Business IQ raises the odds and sharpens the estimate, but not the ceiling',()=>{
  const low=career(),high=career(['business']);
  const a=offer(low),b=offer(high);K.open(low,a.id,never);K.open(high,b.id,never);
  assert.deepEqual(a.neg.ceiling,b.neg.ceiling);
  const ask=x=>({...K.startingAsk(x),advance:x.neg.ceiling.advance});
  assert.ok(K.chance(high,b.id,ask(b))>K.chance(low,a.id,ask(a)));
  assert.equal(K.estimate(low,.5).text,'Hard to say');
  assert.match(K.estimate(high,.5).text,/%/);
  assert.deepEqual(K.firmTerms(low,a.id),[]);
  assert.ok(K.firmTerms(high,b.id).includes('masters'));
});

test('a competing offer gives you more room',()=>{
  const one=career(),two=career();
  const a=offer(one);K.open(one,a.id,never);
  offer(two,'crown');const b=offer(two);K.open(two,b.id,never);
  assert.ok(b.neg.ceiling.advance>a.neg.ceiling.advance);
  assert.ok(b.neg.competing);
});

test('an accepted counter becomes the offer',()=>{
  const s=career(),o=offer(s,'foundation');K.open(s,o.id,never);
  const ask={...K.startingAsk(o),royalty:o.terms.royalty+2};
  const r=K.counter(s,o.id,ask,always);
  assert.equal(r.result,'accepted');assert.equal(r.expression,'pleased');
  assert.equal(o.terms.royalty,ask.royalty);assert.ok(o.neg.agreed);
  assert.throws(()=>K.counter(s,o.id,ask,always),/already have a deal/);
});

test('a failed counter costs patience and they meet you partway, then walk',()=>{
  const s=career(),o=offer(s,'crown');K.open(s,o.id,never);
  const start=o.terms.advance;
  const r=K.counter(s,o.id,{...K.startingAsk(o),advance:o.neg.ceiling.advance},never);
  assert.equal(r.result,'countered');assert.ok(o.terms.advance>start&&o.terms.advance<o.neg.ceiling.advance);
  assert.equal(o.neg.patience,1);
  const w=K.counter(s,o.id,{...K.startingAsk(o),advance:o.neg.ceiling.advance},never);
  assert.equal(w.result,'walked');
  assert.equal(L.card(s,'crown').offer,null);
  assert.ok(s.labels.rel.crown.cooldown>0);
});

test('a greedy ask insults them: two patience at once',()=>{
  const s=career(),o=offer(s,'sterling');K.open(s,o.id,never);o.neg.patience=3;
  const r=K.counter(s,o.id,{...K.startingAsk(o),advance:o.terms.advance*5,masters:'artist',royalty:50},never);
  assert.equal(o.neg.patience,1);assert.notEqual(r.result,'accepted');
});

test('the lawyer finds hidden clauses for a fee, and striking one counts as a counter',()=>{
  const s=career(),o=offer(s,'neon'),rolls=[0,0,.99,.99];K.open(s,o.id,()=>rolls.shift()??.5);   // every clause, none spotted
  assert.ok(o.neg.traps.length>0);assert.deepEqual(o.neg.revealed,[]);
  s.cash=50000;const fee=K.lawyerFee(o),adv=K.hireLawyer(s,o.id);
  assert.equal(s.cash,50000-fee);assert.deepEqual(o.neg.revealed,o.neg.traps);
  assert.ok(adv.lines.some(l=>/strike/.test(l)));
  const ask=K.startingAsk(o);
  assert.ok(K.chance(s,o.id,{...ask,strike:[o.neg.traps[0]]})<K.chance(s,o.id,ask));
  K.counter(s,o.id,{...ask,strike:[...o.neg.traps]},always);
  assert.deepEqual(o.neg.traps,[]);
});

test('signing pays the advance, takes the other offers off the table and sets up the deal',()=>{
  const s=career(),o=offer(s,'sterling');offer(s,'neon');
  const cash=s.cash;K.sign(s,o.id);
  assert.equal(s.cash,cash+T.advanceParts(o.terms.advance,'album',s.deal.commit.n).now,'half on signing');
  assert.equal(s.labels.offers.length,0);assert.ok(s.labels.rel.neon.cooldown>0);
  assert.equal(s.deal.balance,s.cash-cash,'only what is paid is owed');assert.equal(s.deal.studio,'pro');
  assert.equal(L.card(s,'sterling').stage,'signed');
  assert.throws(()=>K.sign(s,o.id));
  // No new offers while signed.
  s.labels.rel.crown.interest=95;s.labels.rel.crown.showcased=s.month;L.monthly(s,()=>.5);
  assert.equal(s.labels.offers.length,0);
});

test('saying you own your masters and then signing them away costs respect',()=>{
  const s=career(),o=offer(s,'sterling');s.media={traits:{},stances:{label:{side:'independent'}},press:[]};
  const before=s.respect,r=K.sign(s,o.id);
  assert.ok(r.called);assert.ok(s.respect<before);
});

test('under a deal: pro studio quality, recoupable recording, marketing reach and royalties',()=>{
  const s=career(['hitmaking']);s.energy=100;
  const o=offer(s,'sterling');K.sign(s,o.id);
  const r=seeded(4),song=C.write(s,'commercial',r),bal=s.deal.balance,cash=s.cash;
  C.record(s,song.id,r);
  assert.equal(s.cash,cash,'the label pays for the studio');assert.equal(s.deal.balance,bal+s.deal.recording);
  C.release(s,song.id,r);assert.equal(song.masters,'label');
  // Royalties go to the balance first.
  const before=s.deal.balance,{income,recouped}=C.payout(s,1e6);
  assert.equal(income,0);assert.equal(recouped,Math.round(1e6*C.GROSS_PER_STREAM*s.deal.royalty/100));assert.equal(s.deal.balance,before-recouped);
  // Once recouped, the royalty is yours.
  s.deal.balance=0;assert.equal(C.payout(s,1e6).income,Math.round(1e6*C.GROSS_PER_STREAM*s.deal.royalty/100));
  assert.ok(C.marketingPush(s.deal,song)>0);
});

test('low creative control: the label only fully pushes commercial songs',()=>{
  const deal={marketing:1e5,control:'low',type:'traditional'};
  assert.ok(C.marketingPush(deal,{type:'commercial'})>C.marketingPush(deal,{type:'lyrical'}));
  assert.equal(C.marketingPush({...deal,control:'high'},{type:'commercial'}),C.marketingPush({...deal,control:'high'},{type:'lyrical'}));
});

test('a deal ends with its term, unless the label holds an option and you still owe',()=>{
  const s=career(),o=offer(s,'crown');K.sign(s,o.id);
  s.deal.traps=['option'];s.deal.balance=1000;s.month=s.deal.ends-1;s.cash=1e6;
  C.endMonth(s);assert.ok(s.deal);assert.ok(s.deal.extended);assert.ok(s.deal.revealed.includes('option'));
  s.month=s.deal.ends-1;C.endMonth(s);
  assert.equal(s.deal,null);assert.equal(s.pastDeals.length,1);
  assert.equal(L.card(s,'crown').stage,'watching');
});

test('a single deal ends when the singles are out',()=>{
  const s=career([],{fans:8000}),o=offer(s,'neon');assert.equal(o.type,'single');K.sign(s,o.id);
  s.deal.delivered=2;C.endMonth(s);assert.equal(s.deal,null);
});

test('owning your masters adds catalogue value to the legacy',()=>{
  const s=career();s.songs=[{status:'released',masters:'label',totalStreams:1e7,critic:70},{status:'released',totalStreams:1e7,critic:70},{status:'released',masters:'shared',totalStreams:1e7,critic:70}];
  assert.equal(C.catalogue(s),Math.round(1.5e7*C.MASTERS_VALUE_PER_STREAM));
});

test('more owed means a longer deal',()=>{
  const s=career(),o=offer(s,'sterling');K.open(s,o.id,never);
  K.counter(s,o.id,{...K.startingAsk(o),commit:o.terms.commit.n-1},always);
  assert.equal(o.terms.months,L.termMonths('traditional','album',o.terms.commit.n));
});
