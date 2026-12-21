import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as B from './beats.js';
import * as P from './production.js';
import * as PR from './producer-relations.js';
import * as Ind from './industry.js';
import {PRODUCERS} from './producer-data.js';
import {installCatalogue} from './audio-catalogue.js';
import {persistProductionDraft,withProductionLock,touch,KEYS} from './storage.js';
const manifest=JSON.parse(readFileSync(new URL('./assets/audio/metadata/instrumentals.json',import.meta.url),'utf8'));
installCatalogue(manifest);
const career=extra=>Object.assign(C.startCareer(freshBuild(),{artistId:'producer-test'}),{startYear:2026,cash:1e6,respect:90,fans:1e6,actionsLeft:99,energy:100},extra);
const beat=s=>B.library(s,'tez')[0];
function trusted(s){B.ensure(s).rel.tez=80;const r=PR.ensure(s,'tez');r.chemistry=85;r.collaborations=4;Ind.change(s,'tez',{loyalty:40},{},{spread:false});}
const snapshot=s=>JSON.parse(JSON.stringify(s));
const store=s=>({value:JSON.stringify({[s.artistId]:s}),getItem(){return this.value;},setItem(k,v){assert.equal(k,KEYS.careers);this.value=v;}});

test('producer content covers all tiers and references real portrait/environment assets',()=>{
  assert.equal(new Set(PRODUCERS.map(p=>p.id)).size,PRODUCERS.length);
  assert.deepEqual([...new Set(PRODUCERS.map(p=>p.tier))].sort(),['commercial','established','experimental','legendary','underground']);
  for(const p of PRODUCERS){assert.ok(existsSync(p.portraits),p.portraits);assert.ok(existsSync(p.environment),p.environment);assert.ok(p.signature.length&&p.personality&&p.region);assert.ok(p.eraFrom&&p.styles.length);}
  const s=career({startYear:1984});assert.match(P.availability(s,'mara-vale'),/2010/);assert.equal(B.library(s,'mara-vale').length,0);
  assert.ok(B.library(career({startYear:2010}),'mara-vale').length);
});
test('a license saves funds, rights, inventory and audit in one commit, preserving existing song references',()=>{
  const s=career(),song=C.write(s,'lyrical',()=>.5),b=beat(s),before=s.cash,storage=store(s);
  const owned=P.acquire(s,b.id,'nonexclusive',{persist:d=>persistProductionDraft(s,d,{storage,now:100})});
  assert.equal(s.cash,before-owned.cost);assert.equal(s.songs[0],song);assert.equal(P.rightsFor(s,b.id).length,1);
  const disk=JSON.parse(storage.value)[s.artistId];assert.equal(disk.cash,s.cash);assert.equal(disk.production.transactions.length,1);assert.equal(disk.beats.owned[0].rightId,owned.rightId);
  const once=snapshot(s);assert.throws(()=>P.acquire(s,b.id),/Already sold/);assert.deepEqual(s,once);
});
test('failed and stale persistence leave every career field unchanged',()=>{
  for(const failure of [()=>false,()=>{throw new Error('disk full');}]){
    const s=career(),b=beat(s),before=snapshot(s);assert.throws(()=>P.acquire(s,b.id,'exclusive',{persist:failure}));assert.deepEqual(s,before);
  }
  const s=career(),b=beat(s),storage=store(s);const saved=JSON.parse(storage.value);saved[s.artistId].updatedAt=(s.updatedAt??0)+1;storage.value=JSON.stringify(saved);
  const before=snapshot(s);assert.throws(()=>P.acquire(s,b.id,'nonexclusive',{persist:d=>persistProductionDraft(s,d,{storage})}),/another tab/);assert.deepEqual(s,before);
});
test('queued marketplace transactions commit a duplicated click once and stale scene saves preserve it',async()=>{
  const s=career(),b=beat(s),stale=structuredClone(s),storage=store(s),cash=s.cash;
  const navigatorDescriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator'),storageDescriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let queue=Promise.resolve();
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request(name,operation){assert.equal(name,`raplab-production:${s.artistId}`);const result=queue.then(operation);queue=result.catch(()=>{});return result;}}}});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  try{
    const results=await Promise.allSettled([1,2].map(()=>withProductionLock(s,persist=>P.acquire(s,b.id,'nonexclusive',{persist}))));
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(s.production.transactions.length,1);assert.equal(s.cash,cash-s.beats.owned[0].cost);
    const committed=storage.value;assert.equal(touch(stale),false);assert.equal(storage.value,committed);
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});await assert.rejects(()=>withProductionLock(s,()=>{}),/Web Locks/);
  }finally{
    if(navigatorDescriptor)Object.defineProperty(globalThis,'navigator',navigatorDescriptor);else delete globalThis.navigator;
    if(storageDescriptor)Object.defineProperty(globalThis,'localStorage',storageDescriptor);else delete globalThis.localStorage;
  }
});
test('funds, era, licensing eligibility, quote changes and transaction replay are rejected atomically',()=>{
  const s=career(),b=beat(s);const before=snapshot(s);
  assert.throws(()=>P.acquire(s,b.id,'nonexclusive',{expectedPrice:1}),/quote changed/);assert.deepEqual(s,before);
  s.cash=0;const broke=snapshot(s);assert.throws(()=>P.acquire(s,b.id),/costs/);assert.deepEqual(s,broke);
  const t=career();assert.throws(()=>P.acquire(t,beat(t).id,'partnership'),/trust/);assert.throws(()=>P.acquire(t,beat(t).id,'custom'),/commission/);
  assert.throws(()=>P.quote(t,{...beat(t),lease:NaN}),/Invalid instrumental price/);
  const u=career(),rows=B.library(u,'tez');P.acquire(u,rows[0].id,'nonexclusive',{transactionId:'same-click'});const once=snapshot(u);
  assert.throws(()=>P.acquire(u,rows[1].id,'nonexclusive',{transactionId:'same-click'}),/Duplicate transaction/);assert.deepEqual(u,once);
});
test('free promotional grants still create usage rights and cannot be acquired twice',()=>{
  const s=career(),b=B.library(s,'tez').find(b=>b.promo),cash=s.cash;
  const own=P.acquire(s,b.id,'promo');assert.equal(own.cost,0);assert.equal(s.cash,cash);assert.equal(P.rightsFor(s,b.id)[0].kind,'promo');assert.throws(()=>P.acquire(s,b.id,'promo'),/Already sold/);
});
test('exclusive acquisition preserves earlier NPC nonexclusive licenses and prevents incompatible later sales',()=>{
  const s=career(),b=beat(s);B.ensure(s).rel.tez=80;
  P.acquire(s,b.id,'nonexclusive',{npc:true,actorId:'earlier-artist'});const earlier=P.rightsFor(s,b.id,'earlier-artist')[0];earlier.songs.push('earlier-song');
  P.acquire(s,b.id,'exclusive');assert.equal(earlier.status,'valid');assert.deepEqual(earlier.songs,['earlier-song']);
  assert.equal(P.rightsFor(s,b.id,'earlier-artist').length,1);assert.equal(P.ensure(s).ownership[b.id].exclusiveTo,s.artistId);
  assert.throws(()=>P.acquire(s,b.id,'nonexclusive',{npc:true,actorId:'later-artist'}),/Exclusive rights/);
});
test('label funding is recoupable, budgeted and separate from the artist wallet and masters',()=>{
  const s=career({deal:{type:'single',label:'neon',signed:0,balance:100,productionBudget:5000}}),b=beat(s),cash=s.cash;
  const owned=P.acquire(s,b.id,'label');assert.equal(s.cash,cash);assert.equal(s.deal.balance,100+owned.cost);assert.equal(P.labelBudget(s),5000-owned.cost);
  const song={id:77,title:'Rights',type:'lyrical',masters:'label',label:'neon'};B.use(s,song,b.id);
  assert.equal(song.masters,'label');assert.equal(song.productionRights.licenseType,'label');assert.equal(song.productionBudget.paidBy,'label');assert.equal(song.producerCredits[0].producerId,'tez');
  assert.equal(P.songOwnership(song).masters,'label');
  const u=career({deal:{type:'distribution',label:'neon'}});assert.throws(()=>P.acquire(u,beat(u).id,'label'),/recording-label contract/);
  s.deal.productionBudget=0;assert.throws(()=>P.acquire(s,B.library(s,'tez')[1].id,'label'),/budget/);
});
test('usage limits, masters, ownership and credits remain separate throughout recording',()=>{
  const s=career(),b=beat(s);P.acquire(s,b.id);const song={id:22,title:'A record',type:'lyrical',masters:'artist'};B.use(s,song,b.id);
  assert.equal(song.masters,'artist');assert.deepEqual(P.rightsFor(s,b.id)[0].songs,[22]);assert.equal(song.productionRights.beatId,b.id);assert.equal(song.producerCredits[0].role,'producer');
  assert.equal(B.find(s,b.id,'lyrical'),null);assert.throws(()=>B.use(s,{id:23,type:'lyrical'},b.id),/don't have/);
  assert.ok(B.find(s,'house','lyrical'),'the house loop and freestyle assets stay free');
});
test('relationships reward meaningful collaborations once and cap repeated transaction gains',()=>{
  const s=career(),a=beat(s),b=B.library(s,'tez')[1];P.acquire(s,a.id);const after=PR.relationship(s,'tez');P.acquire(s,b.id);
  assert.equal(PR.relationship(s,'tez').trust,after.trust);assert.equal(PR.relationship(s,'tez').business,after.business);
  const song={id:41,title:'Finished',type:'lyrical',quality:80,critic:80};B.use(s,song,a.id);const chemistry=PR.relationship(s,'tez').chemistry;
  P.onUse(s,song,song.beat);assert.equal(PR.relationship(s,'tez').chemistry,chemistry);
  P.onRelease(s,song);const stats=P.producerCareer(s,'tez');assert.equal(P.onRelease(s,song),false);assert.deepEqual(P.producerCareer(s,'tez'),stats);
  PR.event(s,'tez','commitment','miss','Missed commitment');assert.ok(PR.relationship(s,'tez').trust<after.trust+2);
});
test('trusted signature partners get better upfront and royalty terms',()=>{
  const s=career();trusted(s);const b=beat(s),signature=P.quote(s,b,'partnership');assert.equal(signature.signature,true);assert.ok(signature.royaltyRate<.1);
  const ordinary=career();assert.ok(signature.cost<P.quote(ordinary,b,'partnership').cost);assert.equal(P.acquire(s,b.id,'partnership').licenseType,'partnership');
});
function brief(s,extra={}){const b=beat(s);return {producerId:'tez',genre:b.genre,mood:b.mood[0],bpm:b.bpm,budget:10000,weeks:2,...extra};}
test('commissions use suitable existing audio and charge escrow once, then accept without a second charge',()=>{
  const s=career(),cash=s.cash,c=P.requestCommission(s,brief(s));assert.equal(c.status,'pending');assert.equal(s.cash,cash-c.cost);assert.ok(c.beat.file);assert.ok(Math.abs(c.bpm-c.beat.bpm)<=6);assert.ok(c.beat.mood.includes(c.mood));
  assert.throws(()=>P.respondCommission(s,c.id,'accepted'),/delivered/);assert.equal(c.status,'pending');
  s.week=2;P.advance(s);assert.equal(c.status,'completed');const afterEscrow=s.cash;P.respondCommission(s,c.id,'accepted');assert.equal(c.status,'accepted');assert.equal(c.escrow,0);assert.equal(s.cash,afterEscrow);assert.equal(P.rightsFor(s,c.beat.id)[0].kind,'custom');
  assert.equal(s.production.transactions.filter(t=>t.kind==='commission-escrow').length,1);assert.throws(()=>P.respondCommission(s,c.id,'accepted'),/delivered/);
});
test('unsuitable commission briefs provide a clear alternative with no charge or mutation',()=>{
  const s=career(),request=brief(s,{genre:'drill',mood:'imaginary-mood',bpm:299}),before=snapshot(s);
  assert.throws(()=>P.requestCommission(s,request),/No available audio.*Alternative to review/);assert.deepEqual(s,before);
});
test('canceled and declined commissions refund exactly once, and completed deliveries are reserved against exclusives',()=>{
  for(const response of ['canceled','declined']){
    const s=career(),cash=s.cash,c=P.requestCommission(s,brief(s));assert.match(P.purchaseBlocked(s,P.offer(s,c.beat.id),'exclusive'),/Reserved/);
    if(response==='declined'){s.week=2;P.advance(s);}P.respondCommission(s,c.id,response);assert.equal(c.status,response);assert.equal(s.cash,cash);
    const once=snapshot(s);assert.throws(()=>P.respondCommission(s,c.id,response),/cannot be changed/);assert.deepEqual(s,once);
  }
});
test('failed commission persistence rolls back escrow and delivery acceptance',()=>{
  const s=career(),request=brief(s),before=snapshot(s);assert.throws(()=>P.requestCommission(s,request,{persist:()=>false}));assert.deepEqual(s,before);
  const c=P.requestCommission(s,request);s.week=2;P.advance(s);const delivered=snapshot(s);assert.throws(()=>P.respondCommission(s,c.id,'accepted',{persist:()=>false}));assert.deepEqual(s,delivered);
});
test('royalties use actual song plays and artist receipts, produce an audit, and settle once',()=>{
  const s=career();trusted(s);const b=beat(s);P.acquire(s,b.id,'partnership');const song={id:5,title:'Partnership',type:'lyrical',masters:'artist'};s.songs.push(song);B.use(s,song,b.id);P.trackPlays(s,song,400);
  const cash=s.cash,rate=song.producerCredits[0].royaltyRate,statement=P.settleRoyalties(s,{period:0,artistIncome:1000,streams:1000});assert.equal(statement.total,Math.round(1000*.4*rate));assert.equal(s.cash,cash-statement.total);
  const once=snapshot(s);assert.deepEqual(P.settleRoyalties(s,{period:0,artistIncome:9000,streams:1000}),statement);assert.deepEqual(s,once);
  assert.equal(s.production.transactions.filter(t=>t.kind==='producer-royalty').length,1);assert.equal(P.settleRoyalties(s,{period:1,artistIncome:0,streams:1000}).total,0);
});
test('NPC releases select affordable era-compatible production, retain credits and grow producer careers once',()=>{
  const s=career({startYear:1994}),wallet=s.cash,song={id:'npc:9',title:'NPC record',month:0,critic:88};
  P.npcRelease(s,song,{artistId:'npc',fans:50000});assert.ok(song.beat);assert.ok(song.producerCredits.length);assert.ok(P.offer(s,song.beat.id).eraFrom<=1994);assert.equal(s.cash,wallet);assert.equal(B.ensure(s).owned.length,0);
  const producer=P.producerCareer(s,song.beat.producer);assert.equal(producer.placements,1);assert.equal(producer.hits,1);assert.ok(producer.earned>0&&producer.demand>1);
  const once=snapshot(s);P.npcRelease(s,song,{artistId:'npc',fans:50000});assert.deepEqual(s,once);
  assert.equal(P.rightsFor(s,song.beat.id,'npc')[0].songs[0],song.id);
});
test('old owned beats migrate to valid grandfathered rights without duplicate migration',()=>{
  const s=career({beats:{owned:[{id:'old',producer:'tez',terms:'exclusive',boughtMonth:0,songId:8}],rel:{tez:30},bought:['old'],nextId:1}});
  const p=P.ensure(s);assert.equal(p.rights[0].grandfathered,true);assert.equal(p.ownership.old.exclusiveTo,s.artistId);assert.deepEqual(p.rights[0].songs,[8]);P.ensure(s);assert.equal(p.rights.length,1);
});
test('producer/label gifts get auditable rights and cannot duplicate an earlier grant',()=>{
  const s=career(),gift={...beat(s),id:'one-gift',terms:'lease',cost:0,songId:null};
  assert.equal(P.grantGift(s,gift),true);assert.equal(P.grantGift(s,gift),false);assert.equal(P.rightsFor(s,gift.id).length,1);assert.equal(s.production.transactions.filter(t=>t.kind==='instrumental-gift').length,1);
});
test('career achievements benefit existing collaborators once and appear on the achievements wall',async()=>{
  const s=career();trusted(s);const before=PR.relationship(s,'tez');P.careerAchievements(s);const after=PR.relationship(s,'tez');assert.ok(after.respect>=before.respect);assert.ok(after.loyalty>before.loyalty);
  P.careerAchievements(s);assert.deepEqual(PR.relationship(s,'tez'),after);
  const b=beat(s);P.acquire(s,b.id);const song={id:71,title:'Collaborators',type:'lyrical',quality:85};B.use(s,song,b.id);P.onRelease(s,song);
  const A=await import('./apartment.js');assert.ok(A.check(s).some(a=>a.id==='producer-collaborator'));assert.equal(A.check(s).length,0);
});
test('new production systems leave the independent freestyle library untouched',()=>{
  const freestyle=JSON.parse(readFileSync(new URL('./assets/audio/metadata/freestyle-instrumentals.json',import.meta.url),'utf8'));
  const s=career({cash:0});P.ensure(s);assert.equal(B.ensure(s).owned.length,0);assert.ok(freestyle.length>=2);for(const b of freestyle)assert.ok(existsSync(`assets/${b.file}`));
});
