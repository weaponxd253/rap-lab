import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as B from './beats.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function buildWith(ids){const b=freshBuild();for(const id of ids)b.picks[id]=1;return b;}
const HITMAKER=['hitmaking','flow','delivery','versatility','stage','creativity'];
const PEN=['lyricism','wordplay','storytelling','technical','freestyle','delivery'];
const career=(ids=[],extra={})=>Object.assign(C.startCareer(buildWith(ids)),{cash:50000},extra);
const fixed=n=>()=>n;

test('each producer offers five beats a month, the same every time you look, best last',()=>{
  const s=career();
  const a=B.catalogue(s,'tez'),b=B.catalogue(s,'tez');
  assert.equal(a.length,B.PER_PRODUCER);assert.deepEqual(a,b);
  assert.deepEqual(a.map(x=>x.need),B.NEED);
  assert.equal(new Set(a.map(x=>x.name)).size,a.length,'no two beats share a name in a month');
  assert.ok(a.at(-1).quality>a[0].quality&&a.at(-1).lease>a[0].lease);
  for(const x of a){assert.ok(x.exclusive>x.lease);assert.ok(B.PRODUCERS[0].styles.includes(x.style));}
  s.month++;assert.notDeepEqual(B.catalogue(s,'tez').map(x=>x.name),a.map(x=>x.name),'new beats next month');
  const metro=B.catalogue(s,'metro');assert.ok(Math.min(...metro.map(x=>x.lease))>=2000,'Metro District is expensive');
});
test('Otis and Metro District open up with respect, a strong song, fans or a deal',()=>{
  const s=career();
  assert.equal(B.access(s,'tez'),null);assert.match(B.access(s,'otis'),/30 respect/);assert.match(B.access(s,'metro'),/50K fans/);
  s.respect=30;assert.equal(B.access(s,'otis'),null);
  s.respect=0;s.songs.push({status:'released',critic:72});assert.equal(B.access(s,'otis'),null);
  s.fans=5e4;assert.equal(B.access(s,'metro'),null);
  s.fans=0;s.deal={type:'distribution'};assert.ok(B.access(s,'metro'));s.deal={type:'single',label:'neon'};assert.equal(B.access(s,'metro'),null);
});
test('compatibility reads the style against your ratings, and production follows it',()=>{
  const hit=buildWith(HITMAKER),pen=buildWith(PEN);
  const trap={id:'t',style:'trap',bpm:140,quality:80,difficulty:.4,pace:.6},boom={id:'b',style:'boombap',bpm:90,quality:80,difficulty:.4,pace:.35};
  assert.ok(B.compatibility(hit,trap)>B.compatibility(pen,trap)+.2);
  assert.ok(B.compatibility(pen,boom)>B.compatibility(hit,boom)+.2);
  assert.equal(B.production(hit,trap,'commercial'),Math.round(80*(.7+.3*B.compatibility(hit,trap))));
  assert.ok(B.production(hit,trap,'lyrical')<B.production(hit,trap,'commercial'),'a trap beat doesn\'t suit a lyrical song');
  // A cheap beat that fits you beats an expensive one that doesn't.
  const cheapFit={...trap,quality:70},dearMiss={...boom,quality:78};
  assert.ok(B.production(hit,cheapFit,'commercial')>B.production(hit,dearMiss,'commercial'));
  // Hard, fast beats ask for Flow and Delivery.
  const rookie=freshBuild();assert.ok(B.compatibility(rookie,{...trap,pace:.9,difficulty:.9})<B.compatibility(rookie,trap));
});
test('the house loop is free, never runs out and suits whatever you write',()=>{
  const s=career(HITMAKER);
  for(const type of Object.keys(B.PRODUCTION_WEIGHT))assert.ok(B.suits(B.house(type),type));
  assert.equal(B.available(s,'commercial').length,1);
  const r=seeded(2),a=C.write(s,'commercial',r),b=C.write(s,'commercial',r);
  s.actionsLeft=7;s.energy=100;C.record(s,a.id,r);C.record(s,b.id,r);
  assert.equal(a.beat.id,'house');assert.equal(b.beat.id,'house');assert.equal(a.beat.style,'melodic');
  assert.equal(a.parts.production,B.production(s.build,B.house('commercial'),'commercial'));
});
test('buying a beat costs money, fills the stash and brings you closer to the producer',()=>{
  const s=career([],{respect:40}),beat=B.catalogue(s,'otis')[0],cash=s.cash,rel=B.relationship(s,'otis');
  const owned=B.buy(s,beat.id,'lease');
  assert.equal(s.cash,cash-beat.lease);assert.equal(owned.terms,'lease');assert.equal(owned.songId,null);
  assert.equal(B.relationship(s,'otis'),rel+B.REL.lease);
  assert.equal(B.catalogue(s,'otis')[0].sold,true);assert.match(B.buyBlocked(s,B.catalogue(s,'otis')[0],'lease'),/sold/);
  assert.throws(()=>B.buy(s,beat.id,'lease'),/sold/);
  // The best beats are for people they know, and Metro District sells exclusives to people they trust.
  assert.match(B.buyBlocked(s,B.catalogue(s,'otis')[4],'lease'),/relationship 45/);
  s.fans=6e4;const metro=B.catalogue(s,'metro')[0];
  assert.match(B.buyBlocked(s,metro,'exclusive'),/trust/);assert.equal(B.buyBlocked(s,metro,'lease'),null);
  s.beats.rel.metro=30;assert.equal(B.buyBlocked(s,metro,'exclusive'),null);
  s.cash=10;assert.match(B.buyBlocked(s,metro,'lease'),/costs/);
});
test('the stash holds six unused beats',()=>{
  const s=career([],{respect:40,fans:6e4,cash:1e6});
  for(const x of [...B.catalogue(s,'tez').slice(0,4),...B.catalogue(s,'otis').slice(0,2)])B.buy(s,x.id,'lease');
  assert.equal(B.unused(s).length,B.STASH);
  assert.match(B.buyBlocked(s,B.catalogue(s,'metro')[0],'lease'),/Use one first/);
});
test('a song recorded on a better beat that fits comes out better, and the beat is used up',()=>{
  const make=()=>{const s=career(HITMAKER,{fans:6e4});const song=C.write(s,'commercial',seeded(4));return {s,song};};
  const a=make(),b=make();
  const beat=B.catalogue(b.s,'metro').filter(x=>!x.locked).sort((x,y)=>B.production(b.s.build,y,'commercial')-B.production(b.s.build,x,'commercial'))[0];
  B.buy(b.s,beat.id,'lease');
  C.record(a.s,a.song.id,seeded(9));C.record(b.s,b.song.id,seeded(9),{beat:beat.id});
  assert.ok(b.song.quality>a.song.quality,`${b.song.quality} on Metro District vs ${a.song.quality} on the house loop`);
  assert.equal(b.song.beat.id,beat.id);assert.equal(b.song.beat.producer,'metro');
  assert.equal(B.unused(b.s).length,0);assert.equal(b.s.beats.owned[0].songId,b.song.id);
  // A beat you don't have is refused before anything is spent.
  const s=career();const song=C.write(s,'lyrical',seeded(1)),left=s.actionsLeft;
  assert.throws(()=>C.record(s,song.id,seeded(1),{beat:'nope'}),/don't have/);assert.equal(s.actionsLeft,left);assert.equal(song.status,'written');
});
test('a lease can turn up on a rival\'s song, an exclusive never does',()=>{
  const s=career();
  const song={title:'X',quality:70,fanStreams:100,discoveryStreams:1000,monthlyStreams:1100,beat:{id:'tez-0-0',name:'Y',producer:'tez',terms:'lease'}};
  const who=B.afterRelease(s,song,fixed(0));
  assert.ok(who);assert.equal(song.discoveryStreams,800);assert.equal(song.monthlyStreams,900);assert.equal(song.leaseClash,who);
  const mine={...song,discoveryStreams:1000,leaseClash:undefined,beat:{...song.beat,terms:'exclusive'}};
  assert.equal(B.afterRelease(s,mine,fixed(0)),null);assert.equal(mine.discoveryStreams,1000);
  assert.equal(B.afterRelease(s,{title:'old save'},fixed(0)),null,'songs from before beats are fine');
  // No roll at all for songs that can't clash, so old seeded careers play out the same.
  let rolled=0;B.afterRelease(s,{...mine},()=>{rolled++;return 0;});assert.equal(rolled,0);
});
test('a hit on a producer\'s beat brings you closer',()=>{
  const s=career(),rel=B.relationship(s,'otis');
  B.afterRelease(s,{title:'Hit',quality:80,breakout:true,beat:{id:'otis-0-0',producer:'otis',terms:'exclusive'}},fixed(.5));
  assert.equal(B.relationship(s,'otis'),rel+B.REL.hit+B.REL.breakout);
});
test('signed artists get a label beat each month, and producers who like you send gifts',()=>{
  const s=career();s.deal={type:'single',label:'sterling'};
  B.monthly(s);B.monthly(s);B.monthly(s);
  const label=B.unused(s).filter(x=>x.terms==='label');
  assert.equal(label.length,2,'up to two unused label beats');assert.equal(label[0].style,'pop');assert.match(label[0].producerName,/Sterling/);
  const t=career();t.beats=null;B.ensure(t);t.beats.rel.tez=100;
  let gifts=0;for(let m=0;m<24;m++){t.month=m;const before=B.unused(t).length;B.monthly(t);gifts+=B.unused(t).length-before;t.beats.owned.forEach(x=>x.songId=-1);}
  assert.ok(gifts>=2&&gifts<=14,`${gifts} gifts in two years`);
  assert.ok(t.milestones.some(m=>m.kind==='gift'));
});
test('balance: buying beats that fit lifts song quality without changing who wins what',()=>{
  const run=(ids,buy)=>{const random=seeded(7);let total=0,n=0;
    for(let i=0;i<30;i++){const s=career(ids,{fans:6e4,respect:50,cash:2e5});
      for(let k=0;k<4;k++){s.actionsLeft=7;s.energy=100;const song=C.write(s,'commercial',random);
        const beat=buy?B.simulatedBuy(s,'commercial',3e4):null;C.record(s,song.id,random,{beat:beat?.id,room:'elite'});total+=song.quality;n++;}}
    return total/n;};
  const houseHit=run(HITMAKER,false),boughtHit=run(HITMAKER,true),housePen=run(PEN,false),boughtPen=run(PEN,true);
  assert.ok(boughtHit>houseHit+2&&boughtHit<houseHit+12,`hitmaker ${houseHit.toFixed(1)} → ${boughtHit.toFixed(1)}`);
  assert.ok(boughtPen>housePen,`pen ${housePen.toFixed(1)} → ${boughtPen.toFixed(1)}`);
  assert.ok(boughtHit>boughtPen+10,'beats don\'t turn a pen architect into a hitmaker');
});
