// Phase 7.6 slice 5 (section 17D): label politics. New meetings, what the contract allows, Andrea's advice, going public.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as D from './deals.js';
import * as Ind from './industry.js';
import * as Lev from './leverage.js';

function career({fans=100000}={}){
  const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.artistId='nova';R.ensure(s);L.ensure(s);s.fans=fans;s.respect=50;s.hype=50;s.month=24;s.cash=50000;return s;
}
function signed(id='sterling',opts){const s=career(opts);s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);K.sign(s,o.id);return s;}
const recorded=(s,o={})=>{const x={id:s.nextSongId++,title:'Glass House',type:'story',pen:.7,quality:70,parts:{lyrics:80,hook:60,delivery:70,production:70,mix:70},critic:null,status:'recorded',writtenMonth:s.month,monthlyStreams:0,totalStreams:0,decay:0,breakout:false,...o};s.songs.push(x);return x;};
const meet=(s,kind,data={})=>{s.deal.meeting={kind,month:s.month,expires:s.month+2,...data};return D.meeting(s);};

test('a revision request: with low control the label can hold the record; with high control it only costs goodwill',()=>{
  const s=signed();s.deal.control='low';const song=recorded(s);
  meet(s,'revision',{song:song.id,title:song.title,control:'low'});
  const r=D.attend(s,'refuse');
  assert.equal(song.status,'shelved');assert.equal(song.held,true);assert.match(r.note,/hold/);
  // The deal ends: the held record comes back.
  C.endDeal(s,'expired');assert.equal(song.status,'recorded');assert.equal(song.held,false);

  const t=signed();t.deal.control='high';t.deal.approval='artist';const keep=recorded(t);const before=t.deal.satisfaction;
  meet(t,'revision',{song:keep.id,title:keep.title,control:'high'});
  const r2=D.attend(t,'refuse');
  assert.equal(keep.status,'recorded','high control: nothing they can do about it');assert.ok(t.deal.satisfaction<before);assert.match(r2.line,/contract/);
});

test('revising a record trades what you said for a bigger hook',()=>{
  const s=signed();s.deal.control='low';const song=recorded(s);
  meet(s,'revision',{song:song.id,title:song.title,control:'low'});
  D.attend(s,'comply');
  assert.equal(song.parts.hook,66);assert.equal(song.parts.lyrics,75);assert.equal(song.revised,true);assert.equal(song.status,'recorded');
});

test('release scheduling: complying moves your date; a low-integrity head moves it anyway',()=>{
  const s=signed();const song=recorded(s,{status:'scheduled',prep:{month:s.month+1}});
  meet(s,'schedule',{song:song.id,title:song.title,rival:'rico-v'});D.attend(s,'comply');
  assert.equal(song.prep.month,s.month+2);

  // Big Bank (integrity 30) runs Dynasty Cash: dates aren't in the contract, so a refusal doesn't hold.
  const t=signed('dynasty-cash');const mine=recorded(t,{status:'scheduled',prep:{month:t.month+1}});
  assert.equal(D.limits(t).keepsWord,false);
  meet(t,'schedule',{song:mine.id,title:mine.title,rival:'crash'});const r=D.attend(t,'refuse');
  assert.equal(mine.prep.month,t.month+2);assert.match(r.note,/anyway/);
  // Victoria (integrity 60) keeps it where it was.
  const u=signed('sterling');const held=recorded(u,{status:'scheduled',prep:{month:u.month+1}});
  meet(u,'schedule',{song:held.id,title:held.title,rival:'rico-v'});D.attend(u,'refuse');
  assert.equal(held.prep.month,u.month+1);
});

test('favoritism: a handshake promise from a low-integrity head can break; one in writing holds',()=>{
  const s=signed('dynasty-cash');s.deal.priority='crash';
  meet(s,'favoritism',{rival:'crash'});
  D.attend(s,'negotiate',()=>0);
  assert.equal(s.deal.priority,'you');assert.equal(s.deal.promise.written,false);
  const trust=Ind.rel(s,'darius-baptiste').trust;
  D.monthly(s,()=>0);
  assert.equal(s.deal.promise,null,'Big Bank backs out');assert.ok(Ind.rel(s,'darius-baptiste').trust<trust);

  const t=signed('dynasty-cash');t.deal.priority='crash';
  meet(t,'favoritism',{rival:'crash'});
  const a=D.attend(t,'andrea');assert.ok(a.advice.lines.some(l=>/writing/.test(l)));
  D.attend(t,'negotiate',()=>0);assert.equal(t.deal.promise.written,true);
  D.monthly(t,()=>0);assert.ok(t.deal.promise,'Andrea put it in a letter');
});

test('Andrea: her fee, her read of the contract, a sharper Business IQ check, once per meeting',()=>{
  const s=signed();s.deal.control='high';s.deal.approval='artist';const song=recorded(s);
  let view=meet(s,'revision',{song:song.id,title:song.title,control:'high'});
  const opt=view.options.find(o=>o.id==='andrea');assert.ok(opt);assert.equal(opt.fee,D.adviceFee(s));
  const chance=view.options.find(o=>o.id==='negotiate').chance,cash=s.cash;
  const r=D.attend(s,'andrea');
  assert.equal(s.cash,cash-D.adviceFee(s));assert.match(r.advice.lines[0],/creative control in writing/);
  assert.ok(s.deal.meeting,'the meeting is still on');
  view=D.meeting(s);
  assert.ok(!view.options.some(o=>o.id==='andrea'));assert.ok(view.advice);
  assert.ok(view.options.find(o=>o.id==='negotiate').chance>chance);
  assert.equal(D.attend(s,'andrea').advice,r.advice,'no second fee');assert.equal(s.cash,cash-D.adviceFee(s));
  s.cash=0;s.deal.meeting={kind:'sales',month:s.month,expires:s.month+2};
  assert.throws(()=>D.attend(s,'andrea'),/charges/);
});

test('going public: hype and press, a colder label and a grudge',()=>{
  const s=signed();s.deal.priority='rico-v';const hype=s.hype,sat=s.deal.satisfaction;
  meet(s,'favoritism',{rival:'rico-v'});
  const r=D.attend(s,'public');
  assert.ok(s.hype>hype);assert.ok(s.deal.satisfaction<sat-10);assert.equal(s.deal.priority,'you');
  assert.ok(Ind.rel(s,'victoria-sterling').resentment>0);assert.match(r.note,/went public/);
  assert.ok(s.press.events.some(e=>e.kind==='public'));
});

test('the head comes to you when you hold the cards, in the VIP lounge',()=>{
  // Mack runs a small label: a star outweighs him. Victoria (influence 95) almost never calls first.
  const s=signed('freehold');const d=s.deal;d.ends=s.month+8;d.signed=s.month-10;
  assert.equal(D.meeting(s),null);
  // No leverage: no approach.
  s.fans=500;D.monthly(s,()=>.99);assert.notEqual(d.meeting?.kind,'approach');d.meeting=null;d.lastMeeting=s.month-3;
  // A star: Victoria calls.
  s.fans=3e6;s.cash=200000;s.chart={history:[],lists:{singles:{rows:[{rank:1,you:true}]}}};d.masters='artist';
  assert.ok(Lev.edge(s,'malcolm-ellis')>=.15);assert.ok(Lev.edge(s,'victoria-sterling')<.15);
  D.monthly(s,()=>.99);
  assert.equal(d.meeting?.kind,'approach');const view=D.meeting(s);assert.equal(view.room,'vip');
  const royalty=d.royalty;D.attend(s,'negotiate',()=>0);
  assert.equal(d.royalty,royalty+4);assert.equal(d.approached,true);
});

test('the extension is weighed by leverage: with the cards you get more',()=>{
  const weak=signed(),strong=signed();
  for(const s of [weak,strong]){s.deal.ends=s.month+4;}
  weak.fans=2000;strong.fans=3e6;strong.cash=300000;strong.chart={history:[],lists:{singles:{rows:[{rank:1,you:true}]}}};
  // Same market value, different leverage.
  const mv=L.marketValue(strong);weak.fans=strong.fans;
  assert.ok(Lev.edge(strong,'victoria-sterling')>Lev.edge(weak,'victoria-sterling'));
  meet(weak,'extension');meet(strong,'extension');
  assert.equal(D.meeting(strong).room,'negotiation');
  const a0=weak.deal.advance,b0=strong.deal.advance;
  D.attend(weak,'comply');D.attend(strong,'comply');
  assert.ok(strong.deal.advance-b0>weak.deal.advance-a0,`${strong.deal.advance-b0} vs ${weak.deal.advance-a0}`);
  assert.ok(mv>0);
});
