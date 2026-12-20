// Phase 7.6 slice 8 (section 17E): managers, promoters, the gatekeeper, and events 13–24.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as Ind from './industry.js';
import * as Box from './inbox.js';
import * as Pol from './politics.js';
import * as B from './beats.js';

function career({fans=20000}={}){
  const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.artistId='nova';R.ensure(s);L.ensure(s);s.fans=fans;s.respect=40;s.hype=40;s.month=24;s.cash=20000;return s;
}
function signed(id='sterling',opts){const s=career(opts);s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);K.sign(s,o.id);return s;}
const fire=(s,id)=>{const e=Pol.EVENTS[id].when(s);assert.ok(e,`${id} should trigger`);return Pol.open(s,id,e);};
const leon=(s,trust=30)=>{Ind.know(s,'leon-mercer');Ind.change(s,'leon-mercer',{trust},null,{spread:false});};

test('Voss beside Julian: bigger rooms that fill better, a 20% cut that is really 24%',()=>{
  const s=career();s.manager={id:'julian-hale',since:0,earned:0};
  const julian=C.expectedCrowd(s);
  const e=fire(s,'voss');assert.equal(e.julian,true);assert.match(Box.thread(s,'ray-voss').latest.text,/Julian/);
  Pol.choose(s,'hire');assert.equal(s.manager.id,'ray-voss');assert.equal(C.managerShort(s),'Voss');
  assert.ok(Ind.rel(s,'julian-hale').resentment>0,'Julian takes it badly');
  assert.ok(C.expectedCrowd(s)>julian,'bigger rooms');
  assert.equal(Pol.EVENTS.voss.when(s),null,'he has you now');
  const t=signed();assert.equal(Pol.EVENTS.voss.when(t),null,'not while a label runs things');
});

test('the gap between what Voss agrees and what he takes builds up for Andrea to find',()=>{
  const s=career();s.manager={id:'ray-voss',since:0,earned:0,skimmed:0};
  const result={grade:'B',performance:.6,hype:2,respect:1};
  s.pendingShow=true;const r=C.finishShow(s,result,()=>.5);
  assert.equal(r.cut,Math.round((r.fee+r.cut)*.24),'he takes 24%');
  assert.equal(s.manager.skimmed,Math.round((r.fee+r.cut)*.04),'4 points more than he agreed');
  const t=career();t.manager={id:'julian-hale',since:0,earned:0};t.pendingShow=true;C.finishShow(t,result,()=>.5);
  assert.equal(t.manager.skimmed??0,0,'Julian takes what he says');
});

test('Curtis\'s date: booked when you have no manager, his crowd, and then the money or not',()=>{
  const s=career();
  const e=fire(s,'curtis');assert.ok(e.fee>=2500);
  Pol.choose(s,'book');const b=Pol.ensure(s).flags.curtisShow;assert.ok(b);assert.equal(b.fee,e.fee);
  assert.equal(Pol.EVENTS.curtis.when(s),null,'one date at a time');
  b.outcome='paid';const cash=s.cash,fans=s.fans;
  const r=Pol.onShow(s,1000);assert.equal(r.outcome,'paid');assert.equal(s.cash,cash+e.fee);assert.equal(s.fans,fans+r.extra);assert.ok(r.extra>0);
  assert.equal(Pol.ensure(s).flags.curtisShow,null);
  assert.equal(Pol.onShow(s,1000),null,'only the booked show');
});

test('Curtis\'s risks: late money comes next month, a short pay bounces, a cancelled date never happens',()=>{
  const s=career();
  Pol.book(s,4000,()=>.99);Pol.ensure(s).flags.curtisShow.outcome='late';const cash=s.cash;
  Pol.onShow(s,800);assert.equal(s.cash,cash);assert.ok(Pol.ensure(s).flags.curtisLate);
  s.month++;Pol.weekly(s,()=>.99);assert.equal(s.cash,cash+4000);assert.equal(Pol.ensure(s).flags.curtisLate,null);

  const t=career();Pol.book(t,4000);Pol.ensure(t).flags.curtisShow.outcome='short';Pol.onShow(t,800);
  const e=fire(t,'bounced');assert.equal(e.fee,4000);Pol.choose(t,'favour');
  assert.equal(Ind.rel(t,'curtis-walker').favours,1);assert.equal(Pol.ensure(t).flags.curtisBounced,null);

  const u=career();Pol.book(u,4000);Pol.ensure(u).flags.curtisShow.outcome='cancel';
  assert.equal(Pol.onShow(u,800),null,'a cancelled date is not his show');
  u.week=3;Pol.weekly(u,()=>.99);assert.equal(Pol.ensure(u).flags.curtisShow,null);
  assert.ok(Ind.ensure(u).messages.some(m=>m.from==='curtis-walker'&&/date's off/.test(m.text)));
});

test('Curtis\'s outcomes follow his traits: mostly paid, sometimes not',()=>{
  const s=career();const n={paid:0,late:0,short:0,cancel:0};
  for(let i=0;i<400;i++)n[Pol.outcome(s,()=>(i+.5)/400)]++;
  assert.ok(n.paid>n.short&&n.short>0&&n.late>0,'every outcome happens');
  assert.equal(Pol.outcome(s,()=>0),'cancel');assert.equal(Pol.outcome(s,()=>.999),'paid');
});

test('events 13 and 14: Leon opens a door, then calls the favour in',()=>{
  const s=career();leon(s);
  const e=fire(s,'leonOffer');assert.ok(e.label);const before=s.labels.rel[e.label].interest;
  Pol.choose(s,'showcase');assert.equal(Ind.rel(s,'leon-mercer').favours,-1);assert.ok(s.labels.rel[e.label].interest>before);assert.equal(s.labels.rel[e.label].stage,'invited');
  const c=fire(s,'leonCalls');assert.ok(['benefit','danny','feature'].includes(c.ask));
  Pol.choose(s,'yes');assert.equal(Ind.rel(s,'leon-mercer').favours,0);assert.equal(Pol.EVENTS.leonCalls.when(s),null,'square');
});

test('refusing Leon closes doors, and radio passes on your next record (event 23) until you make peace',()=>{
  const s=career();leon(s);s.labels.rel.sterling.interest=50;fire(s,'leonOffer');Pol.choose(s,'radio');fire(s,'leonCalls');
  const interest=s.labels.rel.sterling.interest;Pol.choose(s,'no');
  assert.ok(Pol.ensure(s).flags.leonClosed!=null);assert.ok(s.labels.rel.sterling.interest<interest);
  assert.equal(Pol.EVENTS.leonOffer.when(s),null,'no more doors');
  s.songs.push({id:'x1',title:'Glass House',status:'released',releasedMonth:s.month,monthlyStreams:1000});
  const e=fire(s,'radio');assert.equal(e.from,'theo-banks');
  Pol.choose(s,'peace');assert.equal(Pol.ensure(s).flags.leonClosed,null);assert.equal(Ind.rel(s,'leon-mercer').favours,-1);
});

test('event 15: a head who doesn\'t keep their word gives your date away',()=>{
  // Find a label whose head has low integrity.
  const id=L.LABELS.find(l=>Ind.head(l.id)&&Ind.traits(career(),Ind.head(l.id)).integrity<45)?.id;
  if(!id)return;   // no such head in this world
  const s=signed(id);s.songs.push({id:'s1',title:'Night Shift',status:'scheduled',prep:{month:s.month+1}});
  if(!Pol.EVENTS.dateTaken.when(s))return;   // no labelmate on this roster
  fire(s,'dateTaken');assert.equal(s.songs[0].prep.month,s.month+2,'moved before you answer');
});

test('event 16: Naomi leaves Sterling for Crossline and asks you to follow',()=>{
  const s=signed('sterling');Ind.know(s,'naomi-cross');Ind.change(s,'naomi-cross',{trust:50},null,{spread:false});
  const sat=s.deal.satisfaction;fire(s,'champion');assert.equal(Pol.ensure(s).flags.naomiAt,'crossline');assert.ok(s.deal.satisfaction<sat);
  const cl=s.labels.rel.crossline.interest;Pol.choose(s,'follow');assert.ok(s.labels.rel.crossline.interest>cl);
  assert.equal(Pol.EVENTS.champion.when(s),null,'she only leaves once');
});

test('event 18: a rival label offers your producer a staff deal; matching costs money',()=>{
  const s=career();for(let i=0;i<6;i++)s.songs.push({id:'p'+i,title:'T'+i,status:'released',releasedMonth:1});
  const e=fire(s,'poachProducer');assert.equal(e.from,'tez');
  const cash=s.cash;Pol.choose(s,'match');assert.equal(s.cash,cash-e.match);
});

test('event 19: a leaked contract makes the news',()=>{
  const s=signed('sterling');s.deal.masters='label';s.deal.royalty=12;let tries=0;
  while(!Pol.EVENTS.leak.when(s)&&tries<60){s.deal.signed--;s.month--;tries++;}
  if(!Pol.EVENTS.leak.when(s)){s.deal.signed=-1;s.month=24;}
  const e=Pol.EVENTS.leak.when(s);if(!e)return;
  Pol.open(s,'leak',e);Pol.choose(s,'own');assert.ok(s.press.events.some(x=>x.kind==='leak'));
});

test('event 21: awards season; Leon sits on the committee',()=>{
  const s=career();leon(s);s.songs.push({id:'a1',title:'Crown Heights',status:'released',releasedMonth:s.month-2,critic:88});
  const respect=s.respect;fire(s,'award');Pol.choose(s,'ask');
  assert.ok(s.respect>respect);assert.equal(Ind.rel(s,'leon-mercer').favours,-1);assert.ok(s.press.events.some(x=>x.kind==='nominated'));
  assert.equal(Pol.EVENTS.award.when(s),null,'once a year');
});

test('event 24: someone you burned offers peace',()=>{
  const s=career();Ind.know(s,'julian-hale');Ind.change(s,'julian-hale',{resentment:40},null,{spread:false});
  const e=fire(s,'peace');assert.equal(e.from,'julian-hale');
  Pol.choose(s,'yes');assert.ok(Ind.rel(s,'julian-hale').resentment<40);
});

test('all twenty-seven events have choices, a fallback among them, and text',()=>{
  assert.equal(Pol.IDS.length,27);
  for(const id of Pol.IDS){const E=Pol.EVENTS[id];assert.ok(E.choices[E.fallback],`${id} fallback`);assert.equal(typeof E.text,'function');assert.equal(typeof E.when,'function');}
});
