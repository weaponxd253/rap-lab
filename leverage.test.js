// Phase 7.6 slice 4 (section 17G): leverage, the word on the profile, and its weight in negotiations and meetings.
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

const career=(id='nova')=>{const b=freshBuild();b.picks.business=1;b.name='Nova Kane';const s=C.startCareer(b);s.artistId=id;R.ensure(s);L.ensure(s);s.month=24;return s;};
const song=(s,o)=>{const x={id:s.songs.length+1,title:`Song ${s.songs.length+1}`,status:'released',type:'commercial',quality:70,critic:70,releasedMonth:s.month,monthlyStreams:0,totalStreams:0,...o};s.songs.push(x);return x;};
// A star: a big following, a number one, the critics, money, a powerful friend, masters and two offers.
function star(s){
  s.fans=2e6;s.cash=60000;for(let i=0;i<3;i++)song(s,{critic:88});
  s.chart={history:[],lists:{singles:{rows:[{rank:1,you:true}]}}};
  Ind.know(s,'leon-mercer');Ind.change(s,'leon-mercer',{trust:60},null,{spread:false});
  Ind.know(s,'victoria-sterling');Ind.change(s,'victoria-sterling',{trust:60},null,{spread:false});
  s.labels.rel.sterling.interest=90;s.labels.rel.neon.interest=90;s.labels.offers=[L.makeOffer(s,'sterling'),L.makeOffer(s,'neon')];
  return s;
}

test('a nobody is unknown; a star is untouchable; the word, never the number',()=>{
  const s=career();s.fans=0;s.cash=0;
  assert.equal(Lev.view(s).word,'Unknown');assert.ok(Lev.score(s)<20);
  const t=star(career('b'));
  assert.ok(Lev.score(t)>=80,String(Lev.score(t)));assert.equal(Lev.view(t).word,'Untouchable');
  for(const v of Object.values(Lev.parts(t)))assert.ok(v>=0&&v<=1);
  assert.equal(t.leverage,undefined,'worked out, never stored');
  assert.ok(Lev.view(t).strong.length&&Lev.view(s).weak.length,'what\'s behind it, in words');
});

test('every part moves it: the charts, fans, critics, connections, money, the contract, ownership and offers',()=>{
  const base=()=>{const s=career();s.fans=20000;s.cash=3000;song(s,{critic:60});return s;};
  const n=Lev.score(base());
  const moves={
    chart:s=>{s.chart={lists:{singles:{rows:[{rank:2,you:true}]}}};},
    fans:s=>{s.fans=400000;},
    critics:s=>{s.songs[0].critic=90;},
    connections:s=>{Ind.know(s,'victoria-sterling');Ind.change(s,'victoria-sterling',{trust:60},null,{spread:false});},
    money:s=>{s.cash=30000;},
    ownership:s=>{s.songs[0].masters=undefined;s.songs.push({...s.songs[0],id:9});},
    offers:s=>{s.labels.rel.neon.interest=80;s.labels.offers=[L.makeOffer(s,'neon')];}
  };
  for(const [k,f] of Object.entries(moves)){const s=base();if(k==='ownership')s.songs[0].masters='label';const before=Lev.score(s);f(s);assert.ok(Lev.score(s)>before,k);}
  // A label owning your masters, deep into a long deal: less leverage than free.
  const free=base(),signed=base();signed.deal={label:'sterling',type:'traditional',signed:20,ends:68};signed.songs[0].masters='label';
  assert.ok(Lev.score(signed)<Lev.score(free));
  signed.month=65;assert.ok(Lev.parts(signed).contract>Lev.parts(free).contract,'the last months are a free agent\'s');
  assert.ok(n>=0);
});

test('against Victoria a newcomer hears "This is the deal"; a star hears "What would it take?"; Mack is easier to face',()=>{
  const s=career();s.fans=30000;
  assert.equal(Lev.tone(s,'victoria-sterling').key,'theirs');
  assert.ok(Lev.edge(s,'malcolm-ellis')>Lev.edge(s,'victoria-sterling'),'less pull, more even');
  const t=star(career('b'));
  assert.equal(Lev.tone(t,'malcolm-ellis').key,'yours');
  assert.notEqual(Lev.tone(t,'victoria-sterling').key,'theirs');
  s.labels.rel.sterling.interest=80;const o=L.makeOffer(s,'sterling');s.labels.offers=[o];
  assert.match(K.tone(s,o.id).line,/This is the deal/);
  assert.match(K.tone(t,t.labels.offers[0].id).line,/What would it take|meet/);
});

test('leverage moves the odds, how far they\'ll go and how long they\'ll listen',()=>{
  const weak=career('w'),strong=star(career('w'));
  weak.fans=strong.fans;weak.labels.rel.sterling.interest=90;
  const a=L.makeOffer(weak,'sterling');weak.labels.offers=[a];
  const b=strong.labels.offers.find(o=>o.label==='sterling');
  K.open(weak,a.id,()=>.99);K.open(strong,b.id,()=>.99);
  assert.ok(b.neg.patience>a.neg.patience,'a star gets a longer hearing');
  const room=o=>(o.neg.ceiling.advance-o.terms.advance)/o.terms.advance;
  assert.ok(room(b)>room(a),'and more room on the money');
  const ask=o=>({...K.startingAsk(o),royalty:o.terms.royalty+2});
  assert.ok(K.chance(strong,b.id,ask(b))>K.chance(weak,a.id,ask(a)),'the same push lands more often');
});

test('label meetings: the odds and the opening line follow leverage against the head',()=>{
  const mk=id=>{const s=career(id);s.deal={label:'freehold',type:'traditional',signed:20,ends:60,satisfaction:60,meeting:{kind:'sales',month:24,expires:26}};return s;};
  const weak=mk('a'),strong=star(mk('a'));
  assert.ok(D.meetingChance(strong)>D.meetingChance(weak));
  const m=D.meeting(strong);assert.equal(m.tone.word,'You hold the cards');assert.match(m.tone.line,/options/);
  assert.ok(D.meeting(weak).tone.line.length>0);
});
