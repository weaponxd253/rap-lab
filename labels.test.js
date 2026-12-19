import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,overall} from './model.js';
import * as C from './career.js';
import * as L from './labels.js';

const quiet=()=>.5;
function buildWith(ids){const b=freshBuild();for(const id of ids)b.picks[id]=1;return b;}
const LYRICAL=['lyricism','storytelling','wordplay'];
const COMMERCIAL=['hitmaking','versatility','delivery','flow','stage','creativity','technical','business'];
function career(ids=[]){const s=C.startCareer(buildWith(ids));L.ensure(s);return s;}
// The same numbers for two artists, so only the ratings differ.
function established(s,{fans=20000,respect=60,hype=40}={}){s.fans=fans;s.respect=respect;s.hype=hype;s.month=24;return s;}
function months(s,n){for(let i=0;i<n;i++){L.monthly(s,quiet);s.month++;}}

test('nobody is watching a new artist',()=>{
  const s=career(LYRICAL);
  for(const c of L.cards(s)){assert.equal(c.interest,0);assert.equal(c.stage,'unknown');}
  months(s,2);
  assert.ok(L.cards(s).every(c=>c.interest<L.STAGES.watching));
  assert.equal(L.unread(s),0);
});

test('a 73-overall lyrical artist interests Foundation more than an 87-overall commercial one',()=>{
  const pen=established(career(LYRICAL)),hit=established(career(COMMERCIAL));
  assert.ok(overall(pen.build)<overall(hit.build));
  assert.ok(L.target(pen,'foundation')>L.target(hit,'foundation')+10);
  assert.ok(L.target(hit,'sterling')>L.target(pen,'sterling'));
});

test('controversy scares Sterling and draws Neon District',()=>{
  const s=established(career(COMMERCIAL)),before={sterling:L.target(s,'sterling'),neon:L.target(s,'neon')};
  s.media={traits:{controversial:5},press:[]};
  assert.ok(L.target(s,'sterling')<before.sterling);
  assert.ok(L.target(s,'neon')>before.neon);
});

test('interest grows into a text from Theo, then a showcase invite',()=>{
  const s=established(career(LYRICAL),{fans:30000,respect:80,hype:50});
  months(s,30);
  const c=L.card(s,'foundation');
  assert.ok(c.interest>=L.STAGES.invite);
  assert.equal(c.stage,'invited');
  const texts=s.labels.messages.filter(m=>m.label==='foundation');
  assert.ok(texts.some(m=>/Theo Banks/.test(m.text)||/Marcus Reid|Foundation/.test(m.text)));
  assert.ok(texts.some(m=>/showcase/.test(m.text)));
  assert.ok(L.unread(s)>0);L.readMessages(s);assert.equal(L.unread(s),0);
});

test('a showcase takes an action and its grade moves interest',()=>{
  const s=career(LYRICAL),r=s.labels.rel.foundation;
  assert.match(L.showcaseBlocked(s,'foundation'),/No invite/);
  r.interest=55;r.stage='watching';r.invite=s.month;
  L.startShowcase(s,'foundation');
  assert.equal(s.actionsLeft,C.ACTIONS_PER_WEEK-C.actionCost('perform'));
  assert.match(C.blocked(s,'write'),/showcase/);
  const out=L.finishShowcase(s,{grade:'A',performance:.8});
  assert.equal(out.swing,11);assert.equal(out.after,66);assert.equal(out.expression,'pleased');
  assert.equal(s.pendingShowcase,null);assert.equal(r.invite,null);assert.equal(r.showcased,s.month);
  // A bad one closes the door for a while.
  const t=career(LYRICAL),q=t.labels.rel.foundation;q.interest=55;q.stage='watching';q.invite=0;
  L.startShowcase(t,'foundation');const bad=L.finishShowcase(t,{grade:'D',performance:.2});
  assert.ok(bad.swing<0);assert.ok(q.cooldown>0);assert.equal(q.showcased,null);
});

test('walking out of a showcase costs interest',()=>{
  const s=career(LYRICAL),r=s.labels.rel.crown;r.interest=52;r.invite=0;
  L.startShowcase(s,'crown');L.skipShowcase(s);
  assert.equal(s.pendingShowcase,null);assert.equal(r.interest,42);assert.ok(r.cooldown>0);
});

test('an offer comes after a showcase, and runs out after two months',()=>{
  const s=established(career(LYRICAL),{fans:40000,respect:90,hype:60}),r=s.labels.rel.foundation;
  r.interest=80;r.stage='watching';
  months(s,1);
  assert.equal(L.card(s,'foundation').offer,null,'no offer before a showcase');
  r.showcased=s.month;r.invite=null;
  months(s,1);
  const o=L.card(s,'foundation').offer;
  assert.ok(o);assert.equal(L.card(s,'foundation').stage,'offered');
  assert.equal(o.terms.masters,'artist');assert.ok(o.terms.royalty>=35);
  months(s,2);
  assert.equal(L.card(s,'foundation').offer,null);
  assert.ok(r.cooldown>0);
});

test('Sterling skips the audition for an artist it really wants',()=>{
  const s=established(career(COMMERCIAL),{fans:900000,respect:60,hype:90}),r=s.labels.rel.sterling;
  r.interest=90;r.stage='watching';
  months(s,1);
  assert.ok(L.card(s,'sterling').offer);
});

test('offers follow each label\'s style',()=>{
  const s=established(career(COMMERCIAL),{fans:200000,respect:60,hype:70});s.startYear=2000;   // before the 360 deal
  for(const id of ['sterling','foundation'])s.labels.rel[id].interest=80;
  const sterling=L.makeOffer(s,'sterling'),foundation=L.makeOffer(s,'foundation');
  assert.equal(sterling.type,'traditional');assert.equal(sterling.terms.masters,'label');
  assert.ok(sterling.terms.advance>foundation.terms.advance);
  assert.ok(sterling.terms.marketing>foundation.terms.marketing);
  assert.ok(foundation.terms.royalty>sterling.terms.royalty);
  // Neon District starts small artists on a single deal.
  const small=established(career(COMMERCIAL),{fans:8000});
  assert.equal(L.makeOffer(small,'neon').type,'single');
  assert.equal(L.makeOffer(small,'neon').terms.commit.unit,'single');
});

test('labels hear about a viral interview and a big show',()=>{
  const a=established(career(COMMERCIAL)),b=established(career(COMMERCIAL));
  b.media={traits:{},press:[{month:b.month,landed:80,viral:true}]};
  b.lastShow={month:b.month,grade:'S'};
  L.monthly(a,quiet);L.monthly(b,quiet);
  assert.ok(b.labels.rel.neon.interest>a.labels.rel.neon.interest+5);
  assert.ok(b.labels.rel.crown.interest>a.labels.rel.crown.interest);
});

test('a show records its grade for the labels',()=>{
  const s=career();C.startShow(s);C.finishShow(s,{grade:'B',performance:.65,hype:10,respect:1},()=>.4);
  assert.deepEqual(s.lastShow,{month:0,grade:'B'});
});

test('advice names what is holding a label back',()=>{
  const s=career(LYRICAL);
  assert.match(L.advice(s,'sterling'),/different kind of artist|fans/);
  s.fans=5e5;s.respect=10;
  assert.match(L.advice(s,'foundation'),/respect|songs/);
});

test('every label has its art',async()=>{
  const {existsSync}=await import('node:fs');
  for(const l of L.LABELS){
    assert.ok(existsSync(new URL(l.exec.portraits,import.meta.url)),l.exec.portraits);
    if(l.logo)assert.ok(existsSync(new URL(l.logo,import.meta.url)),l.logo);
    assert.ok(existsSync(new URL(L.ROOMS[l.room].url,import.meta.url)));
  }
  assert.ok(existsSync(new URL(L.SCOUT.portraits,import.meta.url)));
});
