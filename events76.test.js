// Phase 7.6 slice 7 (section 17E): the event engine and the first twelve events.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as D from './deals.js';
import * as Ind from './industry.js';
import * as Box from './inbox.js';
import * as Pol from './politics.js';
import * as B from './beats.js';

function career({fans=20000}={}){
  const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.artistId='nova';R.ensure(s);L.ensure(s);s.fans=fans;s.respect=40;s.hype=40;s.month=24;s.cash=20000;return s;
}
function signed(id='sterling',opts){const s=career(opts);s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);K.sign(s,o.id);return s;}
const always=()=>0,never=()=>.99;
// Only one template's trigger can fire: open it directly through its when().
const fire=(s,id)=>{const e=Pol.EVENTS[id].when(s);assert.ok(e,`${id} should trigger`);return Pol.open(s,id,e);};
const nextWeek=s=>{s.week=(s.week??0)+1;if(s.week>=4){s.week=0;s.month++;}};

test('the engine: one event at a time, a gap between events, a fallback when you never answer, and a cooldown',()=>{
  const s=career();s.manager={id:'julian-hale',since:0,earned:0};Object.assign(Pol.ensure(s).last,{voss:s.month,catch:s.month});   // Voss's pitch and a producer's beat wait
  const e=Pol.weekly(s,always);assert.equal(e?.id,'bypass','Curtis calls behind Julian\'s back');
  assert.equal(Pol.pending(s).choices.length,3);assert.equal(Pol.pending(s).thread,'curtis-walker');
  assert.equal(Pol.weekly(s,always),null,'nothing new while one is open');
  for(let i=0;i<Pol.EXPIRES;i++)nextWeek(s);
  Pol.weekly(s,always);
  assert.equal(Pol.ensure(s).open,null);assert.equal(Pol.ensure(s).history[0].lapsed,true);assert.equal(Pol.ensure(s).history[0].choice,'pass');
  // The gap has passed by now, but bypass is on cooldown.
  for(let i=0;i<Pol.GAP;i++)nextWeek(s);
  assert.notEqual(Pol.weekly(s,always)?.id,'bypass');
});

test('the message arrives in the sender\'s thread with the choices as replies',()=>{
  const s=career();s.manager={id:'julian-hale',since:0,earned:0};
  fire(s,'bypass');
  const t=Box.thread(s,'curtis-walker');assert.ok(t);assert.match(t.latest.text,/Skip Julian/);
  const r=Box.replies(s,'curtis-walker');assert.deepEqual(r.map(x=>x.id),['event:take','event:tell','event:pass']);
  Pol.choose(s,'tell');assert.ok(Ind.rel(s,'julian-hale').trust>0);assert.equal(Box.replies(s,'curtis-walker').length,0);
});

test('events 1 and 12: a date behind your manager\'s back, then Curtis\'s check bounces',()=>{
  const s=career();s.manager={id:'julian-hale',since:0,earned:0};
  const e=fire(s,'bypass');const trust=Ind.rel(s,'julian-hale').trust;
  Pol.choose(s,'take');assert.ok(Ind.rel(s,'julian-hale').trust<trust);
  assert.equal(Pol.EVENTS.bounced.when(s),null,'not until you play');
  Pol.ensure(s).flags.curtisShow.outcome='short';Pol.onShow(s,1000);
  fire(s,'bounced');const cash=s.cash;
  Pol.choose(s,'public');
  assert.equal(s.cash,cash+Math.round(e.fee/2));assert.ok(s.press.events.some(x=>x.kind==='bounced'));assert.ok(Ind.rel(s,'curtis-walker').resentment>0);
  assert.equal(Pol.ensure(s).flags.curtisShow,null);
});

test('event 4: a secret approach; a head with reach hears about it',()=>{
  const s=signed('freehold');s.deal.ends=s.month+20;Ind.know(s,'victoria-sterling');s.labels.rel.sterling.interest=70;
  const e=fire(s,'secret');assert.equal(e.from,'victoria-sterling');
  Pol.choose(s,'talk');assert.equal(s.labels.rel.sterling.interest,80);
  assert.equal(Math.round(s.deal.satisfaction),70,'Mack (influence 35) never hears');
  const t=signed('sterling');t.deal.ends=t.month+20;Ind.know(t,'darius-baptiste');t.labels.rel['dynasty-cash'].interest=70;
  fire(t,'secret');Pol.choose(t,'talk');assert.ok(t.deal.satisfaction<70,'Victoria hears everything');
});

test('event 7: a mentor sharpens every Business IQ check, and you owe them',()=>{
  const s=career();Ind.know(s,'leon-mercer');Ind.change(s,'leon-mercer',{trust:40,respect:50},null,{spread:false});
  const before=Pol.odds(s,'leon-mercer');
  fire(s,'mentor');Pol.choose(s,'yes');
  assert.equal(Math.round((Pol.odds(s,'leon-mercer')-before)*100),5);assert.equal(Ind.rel(s,'leon-mercer').favours,-1);
  assert.equal(Pol.EVENTS.mentor.when(s),null,'once');
});

test('event 9: two executives with a public feud both want you',()=>{
  const s=career();for(const id of ['marcellus-graves','darius-baptiste']){Ind.know(s,id);Ind.change(s,id,{trust:30},null,{spread:false});}
  const e=fire(s,'feud');assert.deepEqual([e.from,e.other].sort(),['darius-baptiste','marcellus-graves']);
  Pol.choose(s,'from');assert.ok(Ind.rel(s,e.other).resentment>0);assert.ok(Ind.rel(s,e.from).trust>30);
});

test('event 11: a manager who skims, caught by Andrea',()=>{
  const s=career();s.manager={id:'julian-hale',since:0,earned:5000};
  assert.equal(Pol.EVENTS.skim.when(s),null,'Julian is honest');
  s.manager={id:'ray-voss',since:0,earned:5000,skimmed:300};
  assert.equal(Pol.EVENTS.skim.when(s),null,'not enough to notice yet');
  s.manager.skimmed=1000;
  const e=fire(s,'skim');assert.equal(e.from,'andrea-wells');assert.equal(e.extra,1000);
  Pol.choose(s,'fire');assert.equal(s.manager,null);
});

test('event 8: label money trouble can let you walk',()=>{
  // Rafi (risk 95) runs Neon District. Find a year the seeded trouble comes.
  const s=signed('neon',{fans:30000});let y=0;while(!Pol.EVENTS.trouble.when(s)&&y<40){s.startYear++;y++;}
  assert.ok(y<40);fire(s,'trouble');Pol.choose(s,'out');
  assert.equal(s.deal,null);assert.equal(s.pastDeals.at(-1).reason,'released');
});

test('event 10: a label that passed on you after a bad showcase wants a second conversation',()=>{
  const s=career();s.labels.showcases=[{month:10,label:'iron-crown',grade:'D',swing:-12}];s.labels.rel['iron-crown'].interest=65;
  const e=fire(s,'passed');assert.equal(e.from,'marcellus-graves');
  Pol.choose(s,'no');assert.equal(s.labels.rel['iron-crown'].cooldown,12);assert.ok(Ind.rel(s,'marcellus-graves').resentment>0);
});

test('events 2, 3, 5 and 6 trigger on what really happened at your label',()=>{
  // 2: outselling the favourite.
  const s=signed('sterling');s.deal.priority='rico-v';s.deal.lastRatio=1.6;
  fire(s,'outselling');Pol.choose(s,'ask',always);assert.equal(s.deal.priority,'you');
  // 3: Big Bank (artistry 35) hears two non-commercial records in a row.
  const t=signed('dynasty-cash',{fans:30000});for(let i=0;i<2;i++)t.songs.push({id:t.nextSongId++,title:'Deep '+i,type:'story',status:'released',label:'dynasty-cash',releasedMonth:t.month});
  fire(t,'sound');Pol.choose(t,'go');assert.ok(t.deal.obligations.some(o=>o.kind==='commercial'));
  // 5: a former labelmate talks.
  const u=signed('sterling');u.rivals.cast['rico-v'].formerLabel='sterling';u.rivals.cast['rico-v'].label=null;
  fire(u,'accuses');Pol.choose(u,'artist');assert.ok(u.deal.satisfaction<70);
  // 6: Otis falls out with a greedy head.
  const v=signed('dynasty-cash',{fans:30000});B.ensure(v).owned.push({producer:'otis'});
  const e=fire(v,'producers');assert.equal(e.from,'otis');Pol.choose(v,'producer');assert.ok(Ind.rel(v,'otis').loyalty>0);
});

test('a week in the world runs the engine without touching the game\'s random',()=>{
  const s=career();s.manager={id:'julian-hale',since:0,earned:0};
  const r1=Pol.weekly(structuredClone(s)),r2=Pol.weekly(structuredClone(s));
  assert.equal(r1?.id,r2?.id,'seeded by the week');
});
