// Phase 7.6 slice 9 (sections 17E, 17F, 17I): a world that moves on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as X from './roster.js';
import * as Ind from './industry.js';
import * as Box from './inbox.js';
import * as Pol from './politics.js';
import * as Money from './money.js';
import * as Net from './network.js';
import * as Moves from './moves.js';

function career({fans=20000,year=2004}={}){
  const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.startYear=year;s.artistId='nova';R.ensure(s);L.ensure(s);s.fans=fans;s.respect=40;s.hype=40;s.month=24;s.cash=20000;return s;
}
function signed(id='sterling',opts){const s=career(opts);s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);K.sign(s,o.id);return s;}
const first=()=>0,never=()=>.99;

test('Victoria leaves Sterling: Naomi runs it, and the deal, the phone and the network all follow',()=>{
  const s=signed('sterling');s.deal.satisfaction=90;s.deal.promise={until:s.month+5,written:false};
  const r=Moves.monthly(s,first);assert.equal(r.move.kind,'exec');assert.equal(r.move.from,'victoria-sterling');
  assert.equal(Ind.head('sterling',s),'naomi-cross');assert.equal(Ind.head('sterling'),'victoria-sterling','the founding cast is unchanged');
  assert.equal(L.execOf(s,'sterling').name,'Naomi Cross');assert.equal(L.execOf(s,'sterling').title,'President');
  assert.equal(Ind.orgOf(s,'victoria-sterling'),null);assert.match(Ind.roleOf(s,'victoria-sterling'),/^Formerly CEO/);
  assert.equal(s.deal.satisfaction,70,'halfway back to neutral');assert.equal(s.deal.promise,null,'a handshake with the old boss is gone');
  assert.equal(Box.contacts(s).find(c=>c.id==='exec:sterling').name,'Naomi Cross');
  assert.ok(Net.recent(s)[0].text.includes('Victoria Sterling leaves Sterling'));
  assert.ok(s.press.events.some(x=>x.kind==='exec'));
  // The new boss calls you in.
  const e=Pol.EVENTS.newboss.when(s);assert.ok(e);assert.equal(e.from,'naomi-cross');
});

test('at most one move a year, and nothing before its era',()=>{
  const s=career();Moves.monthly(s,first);s.month++;
  assert.equal(Moves.monthly(s,first).move,null,'a year between moves');
  const t=career({year:1980});t.month=0;assert.equal(Moves.monthly(t,first).move,null,'nobody leaves or sells before 1990');
});

test('if Naomi has gone to Crossline, Victor steps back in at Sterling, and Celeste can leave Crossline to her',()=>{
  const s=career();Ind.know(s,'naomi-cross');Ind.change(s,'naomi-cross',{trust:50},null,{spread:false});s.labels.rel.sterling.interest=50;
  Pol.open(s,'champion',Pol.EVENTS.champion.when(s));assert.equal(Ind.orgOf(s,'naomi-cross'),'crossline');
  Moves.monthly(s,first);assert.equal(Ind.head('sterling',s),'victor-sterling');
  s.month+=Moves.GAP;Moves.monthly(s,first);assert.equal(Ind.head('crossline',s),'naomi-cross');assert.equal(L.execOf(s,'crossline').title,'President');
  const t=career();Moves.ensure(t).heads.sterling={id:'naomi-cross',title:'President'};
  assert.ok(!Moves.DEPARTURES.find(d=>d.who==='celeste-moreau').when(t),'Celeste waits for Naomi');
});

test('a label is bought: the buyer\'s head runs it, the founder is out, and its money follows the new boss',()=>{
  const s=career();const before=Money.cut360(s,'neon');
  const sale=Moves.SALES.find(x=>x.label==='neon');Moves.takeOver(s,'neon',{id:Ind.head('dynasty-cash',s),title:'Owner · Dynasty Cash'},{buyer:'dynasty-cash'});
  assert.equal(Ind.head('neon',s),'darius-baptiste');assert.equal(Moves.ensure(s).owners.neon,'dynasty-cash');assert.ok(sale);
  assert.equal(Ind.orgOf(s,'rafi-ortiz'),null);assert.notEqual(Money.cut360(s,'neon'),before,'Big Bank\'s greed now sets the cut');
  assert.ok(Ind.runs(s,'darius-baptiste','neon'));
  // Signed there: Big Bank is the one you deal with now.
  const t=signed('neon');Moves.takeOver(t,'neon',{id:'darius-baptiste',title:'Owner · Dynasty Cash'},{buyer:'dynasty-cash'});
  assert.equal(t.deal.newHead.id,'darius-baptiste');assert.equal(Pol.EVENTS.newboss.when(t).from,'darius-baptiste');
});

test('when a buyer\'s head leaves, the labels it owns change hands too',()=>{
  const s=career();Moves.takeOver(s,'crossline',{id:'victoria-sterling',title:'Owner · Sterling'},{buyer:'sterling'});
  s.month+=Moves.GAP;Moves.monthly(s,first);
  assert.equal(Ind.head('sterling',s),'naomi-cross');assert.equal(Ind.head('crossline',s),'naomi-cross');
  assert.equal(Ind.orgOf(s,'victoria-sterling'),null);
});

test('Marcus retires and Otis takes Foundation; if Foundation is sold, Otis goes back to producing',()=>{
  const s=career();
  Moves.takeOver(s,'foundation',{id:'otis',title:'Owner'});
  assert.equal(Ind.head('foundation',s),'otis');assert.match(Ind.roleOf(s,'otis'),/Owner · Foundation/);assert.match(Ind.roleOf(s,'marcus-reid'),/^Formerly Founder/);
  Moves.takeOver(s,'foundation',{id:'victoria-sterling',title:'Owner · Sterling'},{buyer:'sterling'});
  assert.equal(Ind.roleOf(s,'otis'),'Producer');assert.equal(Ind.orgOf(s,'otis'),null);
});

test('the new boss: make the case, or ask to be let go',()=>{
  const s=signed('sterling');Moves.takeOver(s,'sterling',{id:'naomi-cross',title:'President'});
  Pol.open(s,'newboss',Pol.EVENTS.newboss.when(s));assert.equal(Pol.EVENTS.newboss.when(s),null,'once');
  assert.match(Box.thread(s,'naomi-cross').latest.text,/Sterling is mine to run now/);
  Pol.choose(s,'out',()=>0);assert.equal(s.deal,null);assert.equal(s.pastDeals.at(-1).reason,'released');
});

test('NPC artists fight their labels, in the words of the era, and get out, settle or get shelved',()=>{
  for(const [year,word,delay] of [[1984,/magazines/,2],[1994,/radio/,1],[2004,/mixtape/,0],[2014,/video statement/,0],[2024,/thread/,0]]){
    const s=career({year});s.month=0;X.ensure(s);
    const d=Moves.monthly(s,first).dispute;
    assert.ok(d,`a dispute in ${year}`);assert.equal(d.public-d.month,delay);
    assert.ok(Moves.eraOf(s).issues.includes(d.issue));
    while(d.status==='open'&&s.month<d.ends+1){s.month++;Moves.monthly(s,never);}
    assert.ok(Net.recent(s).some(n=>word.test(n.text)),`${year}: ${Net.recent(s).map(n=>n.text).join(' / ')}`);
    assert.ok(['settled','shelved','left'].includes(d.status));
  }
});

test('how a dispute ends depends on the head, and on whose side you took',()=>{
  const s=career(),d={artist:'crash',label:'neon',backed:null};
  const count=(st,dd,n=400)=>{let k=0;for(let i=0;i<n;i++)if(Moves.ending(st,dd,()=>i/n)==='settled')k++;return k;};
  const honest=count(s,{...d,label:'freehold'}),neon=count(s,d);assert.ok(honest>neon,'Mack settles more than Rafi');
  assert.ok(count(s,{...d,backed:'artist'})>neon,'backing the artist helps them');
});

test('event 22 comes from a real fight between a labelmate and your label',()=>{
  const s=signed('neon');X.ensure(s);const mate=X.labelmates(s)[0];assert.ok(mate,'Neon has a roster');
  assert.equal(Pol.EVENTS.dispute.when(s),null,'no fight, no event');
  Moves.ensure(s).disputes.unshift({artist:mate,label:'neon',issue:'streaming royalties',month:s.month,public:s.month,ends:s.month+4,status:'open',backed:null});
  const e=Pol.EVENTS.dispute.when(s);assert.ok(e);assert.equal(e.from,mate);
  Pol.open(s,'dispute',e);Pol.choose(s,'back');assert.equal(Moves.disputeOf(s,mate).backed,'artist');
  assert.equal(Pol.EVENTS.dispute.when(s),null,'they ask once');
});

test('the network shows who runs what, after the moves',()=>{
  const s=career();Moves.takeOver(s,'neon',{id:'darius-baptiste',title:'Owner · Dynasty Cash'},{buyer:'dynasty-cash'});
  const works=Net.ties(s).filter(t=>t.kind==='works-for');
  assert.ok(!works.some(t=>t.a==='rafi-ortiz'||t.b==='rafi-ortiz'),'Rafi no longer works at Neon');
});
