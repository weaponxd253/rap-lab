// Phase 7.6 slice 10 (section 17H): open business, reputation, and the pictures for the business.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as X from './roster.js';
import * as Ind from './industry.js';
import * as Pol from './politics.js';
import * as Moves from './moves.js';
import * as Biz from './business.js';

function career({fans=20000}={}){
  const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.startYear=2004;s.artistId='nova';R.ensure(s);L.ensure(s);s.fans=fans;s.respect=40;s.hype=40;s.month=24;s.cash=20000;return s;
}
function signed(id='sterling',opts){const s=career(opts);s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);K.sign(s,o.id);return s;}
const ids=s=>Biz.open(s).map(x=>x.id);
const exists=src=>fs.existsSync(new URL(src,import.meta.url));

test('nothing open on a fresh career',()=>{assert.deepEqual(Biz.open(career()),[]);});

test('an event waiting for an answer is open business, urgent in its last week, and leads to the sender\'s thread',()=>{
  const s=career();s.manager={id:'julian-hale',since:0,earned:0};Pol.open(s,'bypass',Pol.EVENTS.bypass.when(s));
  const x=Biz.open(s)[0];assert.equal(x.id,'event:bypass');assert.equal(x.go.thread,'curtis-walker');assert.ok(!x.urgent);assert.match(x.title,/^Curtis: A date off the books/);
  s.week=(s.week??0)+Pol.EXPIRES-1;if(s.week>=4){s.week-=4;s.month++;}
  assert.ok(Biz.open(s)[0].urgent);
});

test('meetings, money owed, held records and offers',()=>{
  const s=signed();s.deal.meeting={kind:'budget',month:s.month,expires:s.month+1};s.deal.owed=2500;
  s.songs.push({id:'h1',title:'Held',status:'shelved',held:true});
  const o=L.makeOffer(s,'iron-crown');s.labels.offers.push(o);
  assert.deepEqual(ids(s).sort(),['held','meeting','owed',`offer:${o.id}`].sort());
  assert.equal(Biz.open(s).find(x=>x.id==='meeting').go.panel,'meeting');
  assert.match(Biz.open(s).find(x=>x.id==='owed').title,/owes you \$2,500/);
});

test('Curtis\'s date and his late money, favours both ways, and Leon\'s closed doors',()=>{
  const s=career();Pol.book(s,4000);
  for(const [id,n] of [['leon-mercer',-1],['curtis-walker',1]]){Ind.know(s,id);Ind.change(s,id,{favours:n},null,{spread:false});}
  Pol.ensure(s).flags.curtisLate={fee:3000,month:s.month+1};Pol.ensure(s).flags.leonClosed=s.month;
  const got=ids(s);for(const id of ['curtis-show','curtis-late','owe:leon-mercer','owed:curtis-walker','leon-closed'])assert.ok(got.includes(id),id);
  assert.equal(Biz.open(s).find(x=>x.id==='owe:leon-mercer').title,'You owe Leon a favour');
});

test('a labelmate\'s fight with your label, and which side you took',()=>{
  const s=signed('neon');X.ensure(s);const mate=X.labelmates(s)[0];
  Moves.ensure(s).disputes.unshift({artist:mate,label:'neon',issue:'their masters',month:s.month,public:s.month,ends:s.month+4,status:'open',backed:'artist'});
  const x=Biz.open(s).find(x=>x.id===`dispute:${mate}`);assert.ok(x);assert.match(x.detail,/You backed them/);
});

test('reputation: unknown, then unproven, trusted, or burned bridges',()=>{
  const s=career();assert.equal(Biz.reputation(s).word,'Unknown');
  Ind.know(s,'malcolm-ellis');assert.equal(Biz.reputation(s).word,'Unproven','a first meeting proves nothing');
  Ind.change(s,'malcolm-ellis',{trust:40,respect:40},null,{spread:false});const r=Biz.reputation(s);
  assert.equal(r.word,'Trusted');assert.ok(r.says.some(x=>/Mack speaks well of you/.test(x.text)));
  const t=career();for(const id of ['marcellus-graves','darius-baptiste','victoria-sterling','leon-mercer']){Ind.know(t,id);Ind.change(t,id,{trust:-30,resentment:60},null,{spread:false});}
  assert.equal(Biz.reputation(t).word,'Burned bridges');assert.ok(Biz.reputation(t).says.some(x=>/holds a grudge/.test(x.text)));
});

test('the month\'s business for the report, with its picture',()=>{
  const s=signed();const m=Biz.month(s,s.month);assert.equal(m[0].key,'signed');assert.match(m[0].image,/signing\.webp$/);
  s.manager={id:'julian-hale',since:0,earned:0};s.deal=null;Pol.open(s,'bypass',Pol.EVENTS.bypass.when(s));Pol.choose(s,'tell');
  assert.ok(Biz.month(s,s.month).some(x=>x.key==='bypass'&&/lounge\.webp$/.test(x.image)));
});

test('every event, move and moment has a picture on disk, and every icon the screens use exists',()=>{
  for(const id of Pol.IDS)assert.ok(Biz.SCENES[id],`${id} has a scene`);
  for(const k of Object.keys(Biz.SCENES))assert.ok(exists(Biz.scene(k)),Biz.scene(k));
  for(const r of Biz.REPUTATIONS)assert.ok(exists(Biz.icon.power(r.icon)),r.icon);
  for(const n of Object.values(Biz.LEVERAGE_ICON))assert.ok(exists(Biz.icon.power(n)),n);
  for(const p of Ind.PEOPLE)assert.ok(exists(Biz.kindIcon(career(),p.id)),p.id);
  for(const l of L.LABELS)assert.ok(exists(Biz.labelIcon(l.id)));
  for(const n of ['pending','locked','dispute'])assert.ok(exists(Biz.icon.mark(n)));
  for(const n of ['signed','management','statement','audit','platinum','offer','buyout','warning','settlement'])assert.ok(exists(Biz.icon.doc(n)),n);
});

test('label marks: closed to you, an offer open, a fight going on',()=>{
  const s=career();s.labels.rel.crossline.cooldown=6;s.labels.offers.push(L.makeOffer(s,'neon'));
  Moves.ensure(s).disputes.unshift({artist:'crash',label:'neon',issue:'x',month:s.month,public:s.month,ends:s.month+3,status:'open'});
  assert.deepEqual(Biz.labelMarks(s,'crossline').map(m=>m.text),['Not talking to you for now']);
  assert.deepEqual(Biz.labelMarks(s,'neon').map(m=>m.text),['An offer is open','An artist is fighting them']);
  assert.equal(Biz.kindIcon(s,'victoria-sterling'),'assets/ui/industry/executive.webp');assert.equal(Biz.kindIcon(s,'andrea-wells'),'assets/ui/industry/lawyer.webp');
});
