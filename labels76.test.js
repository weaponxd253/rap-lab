// Phase 7.6 slice 3 (section 17A, 17J): Iron Crown, Dynasty Cash and Freehold join the labels, Victoria and Naomi run
// Sterling, and offers carry their founder's greed and generosity.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as V from './voice.js';
import * as Ind from './industry.js';
import * as Net from './network.js';
import * as Box from './inbox.js';
import {LABEL_PLANS} from './campaigns.js';
import {LABEL_BEATS} from './beat-data.js';

const NEW=['iron-crown','dynasty-cash','freehold'];
const career=(id='nova',picks=[])=>{const b=freshBuild();for(const p of picks)b.picks[p]=1;b.name='Nova Kane';const s=C.startCareer(b);s.artistId=id;R.ensure(s);L.ensure(s);return s;};
const established=(s,{fans=20000,respect=50,hype=50,interest=80}={})=>{s.fans=fans;s.respect=respect;s.hype=hype;s.month=24;for(const id of Object.keys(s.labels.rel))s.labels.rel[id].interest=interest;return s;};

test('eight labels, each complete: a head, a room, an office, offers, a negotiator, asks, a marketing plan and beats',()=>{
  assert.equal(L.LABELS.length,8);
  for(const l of L.LABELS){
    const head=Ind.head(l.id);
    assert.ok(head,`${l.id} has a head`);assert.equal(V.LABEL_EXECS[l.id],head,`${l.id}'s voice is its head`);
    assert.equal(Ind.person(head).org,l.id);
    assert.ok(L.ROOMS[l.room]&&fs.existsSync(L.ROOMS[l.room].url),`${l.id} showcase room`);
    assert.ok(fs.existsSync(l.office),l.office);assert.ok(fs.existsSync(l.exec.portraits));
    if(l.logo)assert.ok(fs.existsSync(l.logo),l.logo);
    assert.ok(K.STYLES[l.id]?.lines.yes,`${l.id} negotiates`);
    assert.ok(LABEL_PLANS[l.id]&&LABEL_BEATS[l.id],`${l.id} markets and makes beats`);
    assert.ok(l.invite.length&&l.great.length&&l.good.length&&l.bad.length&&l.pitch);
  }
  for(const id of NEW)assert.ok(Net.org(id).head===Ind.head(id));
});

test('Victoria runs Sterling and Naomi brings you in; Victor stays chairman, out of the way',()=>{
  const l=L.label('sterling');
  assert.equal(l.exec.name,'Victoria Sterling');assert.equal(l.ar.name,'Naomi Cross');
  assert.equal(Ind.person('victoria-sterling').contact,'exec:sterling');assert.equal(Ind.person('victor-sterling').contact,undefined);
  const s=established(career('x',['hitmaking','delivery','flow','versatility']),{interest:60});
  for(const id of Object.keys(s.labels.rel)){s.labels.rel[id].stage='watching';s.labels.rel[id].interest=id==='sterling'?60:0;}
  L.monthly(s,()=>.5);
  const m=s.labels.messages.find(x=>x.label==='sterling'&&/showcase/.test(x.text));
  assert.ok(m,'an invite went out');assert.match(m.text,/Naomi Cross/);assert.match(m.text,/Victoria Sterling/);
});

test('each new label offers what its founder is: Titan long and controlling, Big Bank early and tilted, Mack fair and small',()=>{
  const s=established(career('a',['business','creativity','lyricism']),{fans:20000});
  const t=L.makeOffer(s,'iron-crown').terms,f=L.makeOffer(s,'freehold'),d=L.makeOffer(s,'dynasty-cash').terms,st=L.makeOffer(s,'sterling').terms;
  assert.equal(t.commit.n,4);assert.equal(t.control,'low');assert.equal(t.masters,'label');
  assert.ok(t.months>st.months,'leaving Titan is hard');
  assert.equal(d.masters,'label');assert.ok(d.royalty<st.royalty,'Big Bank keeps more of the money than anyone');
  assert.ok(d.marketing>st.marketing*.9,'and spends it lavishly');
  assert.equal(f.type,'distribution','an owner-minded artist gets distribution and the split');assert.equal(f.terms.masters,'artist');assert.ok(f.terms.royalty>=80);
  // Big Bank signs before anyone else is looking: a single deal while you're small.
  const early=established(career('b'),{fans:3000});
  assert.equal(L.makeOffer(early,'dynasty-cash').type,'single');
  // A traditional Freehold deal for a less business-minded artist: still the highest royalty and your masters.
  const plain=established(career('c',['lyricism']),{fans:20000}),fr=L.makeOffer(plain,'freehold');
  assert.equal(fr.type,'traditional');assert.equal(fr.terms.masters,'artist');
  assert.ok(L.LABELS.every(l=>l.id==='freehold'||L.makeOffer(plain,l.id).terms.royalty<=fr.terms.royalty));
});

test('greed and generosity move the terms, the same within a career and different across careers',()=>{
  const moods=[];
  for(let i=0;i<40;i++){const s=career(`artist-${i}`);moods.push({s,m:L.temperament(s,'dynasty-cash'),t:Ind.traits(s,'darius-baptiste')});}
  const base=Ind.person('darius-baptiste').traits;
  for(const {s,m,t} of moods){
    assert.deepEqual(L.temperament(s,'dynasty-cash'),m,'stable in a career');
    assert.equal(m.money>1,t.generosity>base.generosity);
    assert.equal(m.royalty<0,t.greed>base.greed+2);
    assert.equal(m.traps>1,t.greed>base.greed);
  }
  assert.ok(new Set(moods.map(x=>x.m.money)).size>5,'careers differ');
  // The same artist and numbers, two careers: the more generous Big Bank offers more money.
  const sorted=moods.slice().sort((a,b)=>a.m.money-b.m.money),lo=sorted[0].s,hi=sorted.at(-1).s;
  for(const s of [lo,hi])established(s,{fans:20000});
  assert.ok(L.makeOffer(hi,'dynasty-cash').terms.advance>L.makeOffer(lo,'dynasty-cash').terms.advance);
  // Mack never hides anything in the paper, and Big Bank always tries to.
  const s=established(career('d'));
  for(const o of [L.makeOffer(s,'freehold'),L.makeOffer(s,'dynasty-cash')]){s.labels.offers=[o];K.open(s,o.id,()=>0);}
  assert.deepEqual(s.labels.offers.find(o=>o.label==='freehold')?.neg?.traps??[],[]);
  assert.ok(s.labels.offers.find(o=>o.label==='dynasty-cash').neg.traps.length>0);
});

test('the new labels hear about you: a viral moment for Dynasty, a battle won for Iron Crown, an experiment for Freehold',()=>{
  const s=established(career('e'),{interest:20});
  s.media={press:[{month:s.month,viral:true,landed:70}],traits:{}};
  s.rivals.rel['king-dre']={...R.relation(s,'king-dre'),rounds:[{month:s.month,winner:'you'}]};
  L.monthly(s,()=>.5);
  assert.ok(s.labels.rel['dynasty-cash'].buzz>s.labels.rel.freehold.buzz);
  assert.ok(s.labels.rel['iron-crown'].buzz>s.labels.rel.foundation.buzz);
});

test('signing with a new label: the founder is your executive on the phone, and old saves gain the new labels',()=>{
  const s=established(career('f'));
  const o=L.makeOffer(s,'iron-crown');s.labels.offers=[o];K.open(s,o.id,()=>.99);K.sign(s,o.id,()=>.99);
  assert.equal(s.deal.label,'iron-crown');
  const c=Box.contacts(s).find(x=>x.id==='exec:iron-crown');
  assert.ok(c&&/Titan/.test(c.name));
  assert.ok(Ind.rel(s,'marcellus-graves').trust>=60,'deal satisfaction is his trust');
  const old=career('g');for(const id of NEW)delete old.labels.rel[id];
  assert.doesNotThrow(()=>{L.monthly(old,()=>.5);L.cards(old);});
  for(const id of NEW)assert.ok(old.labels.rel[id]);
});
