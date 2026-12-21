import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {freshBuild,SCENES} from './model.js';
import * as C from './career.js';
import * as Music from './music-world.js';
import * as E from './era.js';
import * as B from './beats.js';
import * as P from './production.js';
import * as D from './song-drafts.js';
import * as L from './lyric-library.js';
import * as Tour from './tour.js';
import * as R from './rivals.js';
import * as Release from './release.js';
import {PRODUCERS} from './producer-data.js';
import {installCatalogue,queryInstrumentals} from './audio-catalogue.js';
const plain=x=>structuredClone(x);
const career=(startYear=2026,scene='New York')=>C.startCareer({...freshBuild(),scene,name:'Era Test'},{startYear});
const sumFans=s=>Object.values(Music.ensure(s).markets).reduce((n,m)=>n+m.fans,0);
const record=(s,id,genre='boombap',extra={})=>{const song={id,title:`Record ${id}`,status:'released',releasedMonth:s.month,quality:85,critic:85,pen:.85,type:'lyrical',parts:{lyrics:85,hook:80,production:85},beat:{genre,quality:85},songwritingFeedback:{originality:95},lines:[{text:`Original passage number ${id} carries its own narrative`}],...extra};s.songs.push(song);return song;};
installCatalogue(JSON.parse(readFileSync('assets/audio/metadata/instrumentals.json','utf8')));
L.installLyricPacks([JSON.parse(readFileSync('assets/lyrics/packs/legacy-001.json','utf8'))]);

test('six musical eras distinguish 1992 New York from 2015 Atlanta without replacing legacy era IDs',()=>{
  const ny=career(1992),atl=career(2015,'Atlanta');assert.equal(Music.MUSICAL_ERAS.length,6);assert.equal(ny.startYear,1992);assert.equal(ny.build.era,'1990s');assert.equal(E.starting(ny).id,'1990s');
  assert.equal(Music.profile(ny).id,'golden');assert.equal(Music.profile(atl).id,'digital');assert.ok(Music.profile(ny).audience.lyricism>0);assert.ok(Music.profile(atl).genres.trap>Music.profile(ny).genres.trap||!Music.profile(ny).genres.trap);
  assert.ok(Music.ensure(ny).markets['new-york'].tastes.boombap>Music.ensure(ny).markets.atlanta.tastes.boombap);assert.ok(!E.has(ny,'streaming'));assert.ok(E.has(atl,'streaming'));
  assert.throws(()=>career(1983),/1984/);assert.throws(()=>career(2100),/2099/);
});
test('every era boundary blends weights continuously across December and January',()=>{
  const s=career(1984);for(const era of Music.MUSICAL_ERAS.slice(1)){const a=Music.profile(s,era.from-1/1200),b=Music.profile(s,era.from+1/1200);for(const category of ['genres','audience','marketing','revenue'])for(const id of new Set([...Object.keys(a[category]),...Object.keys(b[category])]))assert.ok(Math.abs((a[category][id]??0)-(b[category][id]??0))<.1,`${era.from} ${category} ${id}`);}
});
test('all twelve markets are startable, illustrated and tourable, with exact fan migration',()=>{
  const s=career();delete s.musicWorld;s.fans=12345;const snapshot=plain(s.songs);Music.ensure(s);assert.equal(sumFans(s),12345);assert.equal(s.fans,12345);assert.deepEqual(s.songs,snapshot);
  assert.equal(Object.keys(s.musicWorld.markets).length,12);for(const r of Music.REGIONAL_MARKETS){assert.ok(SCENES.includes(r.name));assert.ok(Tour.city(r.id));assert.equal(career(1992,r.name).build.scene,r.name);assert.ok(existsSync(`assets/music-history/cities-${r.art<6?'a':'b'}.png`));}
  s.fans=102;Music.syncFans(s);assert.equal(sumFans(s),102);s.fans=20001;Music.syncFans(s);assert.equal(sumFans(s),20001);assert.ok(Object.values(s.musicWorld.markets).every(m=>m.fans>=0));
  const legacy=career();delete legacy.musicWorld;legacy.fans=30000;legacy.tours={cities:{'los-angeles':15000}};Music.ensure(legacy);assert.ok(legacy.musicWorld.markets['los-angeles'].fans>legacy.musicWorld.markets['new-york'].fans,'older tour memories inform migration');assert.equal(sumFans(legacy),30000);
});
test('songs use all six configurable reception components and regional compatibility changes discovery rather than artistic quality',()=>{
  const s=career(2015,'Atlanta'),song=record(s,1,'trap');const before=song.quality,report=Music.evaluate(s,song);
  assert.deepEqual(report.weights,Music.RECEPTION_WEIGHTS);assert.equal(Object.values(report.weights).reduce((n,v)=>n+v,0),1);assert.equal(Object.keys(report.regions).length,12);assert.ok(report.regions.atlanta>report.regions['new-york']);assert.equal(song.quality,before);assert.equal(song.critic,85);
  s.musicWorld.weights={songwriting:1};const onlyWriting=Music.evaluate(s,song);assert.equal(onlyWriting.score,onlyWriting.components.songwriting);assert.ok(Number.isFinite(onlyWriting.commercialMultiplier));
});
test('release effects are idempotent, shape local taste and preserve serialized reports',()=>{
  const s=career(),song=record(s,7,'alternative'),taste=s.musicWorld.markets['new-york'].tastes.alternative;s.musicWorld.trends.alternative.popularity=30;
  Music.onRelease(s,song);assert.ok(s.musicWorld.markets['new-york'].tastes.alternative>taste);assert.equal(s.musicWorld.contributions.length,1);const snapshot=plain(s.musicWorld);Music.onRelease(s,song);assert.deepEqual(s.musicWorld,snapshot);assert.deepEqual(plain(song).musicReception,song.musicReception);
  const reused=record(s,8,'alternative',{lines:plain(song.lines)});Music.onRelease(s,reused);assert.equal(s.musicWorld.contributions.length,1,'repeating the same lyrics does not create another cultural contribution');
});
test('player and NPC releases, producer innovation and fatigue change popularity without consuming the gameplay random generator',()=>{
  const player=career(),control=plain(player),song=record(player,11,'alternative');Music.onRelease(player,song);player.month++;control.month++;Music.advance(player);Music.advance(control);assert.ok(player.musicWorld.trends.alternative.popularity>control.musicWorld.trends.alternative.popularity);
  const npc=career(),npcControl=plain(npc),drop=record(npc,'npc-a','alternative');Music.onRelease(npc,drop,{artistId:'npc',artistName:'Fictional artist',actorRegion:'Detroit',npc:true});npc.month++;npcControl.month++;Music.advance(npc);Music.advance(npcControl);assert.ok(npc.musicWorld.trends.alternative.popularity>npcControl.musicWorld.trends.alternative.popularity);assert.equal(npc.musicWorld.contributions.length,0);
  const p=PRODUCERS.find(p=>p.id==='imani-offgrid'),innovation=career();const work=record(innovation,30,'alternative');Music.producerInnovation(innovation,p,work);const amount=innovation.musicWorld.trends.alternative.innovation;Music.producerInnovation(innovation,p,work);assert.equal(innovation.musicWorld.trends.alternative.innovation,amount);assert.ok(amount>0);
  innovation.musicWorld.trends.trap={...innovation.musicWorld.trends.trap,popularity:95,fatigue:90};innovation.month++;Music.advance(innovation);assert.ok(innovation.musicWorld.trends.trap.popularity<95);
});
test('monthly evolution is deterministic, bounded and does not expose future genres early',()=>{
  const s=career(2020),copy=plain(s);assert.ok(!Music.availableGenres(s).includes('experimental'));for(let i=0;i<24;i++){s.month++;copy.month++;Music.advance(s);Music.advance(copy);}assert.deepEqual(s.musicWorld,copy.musicWorld);
  for(const t of Object.values(s.musicWorld.trends)){assert.ok(t.popularity>=0&&t.popularity<=98);assert.ok(Math.abs(t.momentum)<=3);}
  const unchanged=plain(s.musicWorld);Music.advance(s);assert.deepEqual(s.musicWorld,unchanged);assert.ok(Music.availableGenres(s).includes('experimental'));assert.ok(s.musicWorld.trends.experimental.popularity<60,'a new sound grows over time');
  const stages=[{popularity:20,momentum:1,phase:'emerging'},{popularity:60,momentum:2,phase:'rising'},{popularity:90,momentum:0,phase:'dominant'},{popularity:90,momentum:0,fatigue:80,phase:'saturated'},{popularity:60,momentum:-2,phase:'declining'},{popularity:35,momentum:1,revival:true,phase:'revival'}];for(const x of stages)assert.equal(Music.lifecycle(x),x.phase);
});
test('NPC musical preferences change with region, calendar and personality',()=>{
  const s=career(2015),ny=Music.npcPreferences(s,{artistId:'a',region:'New York',personality:'purist'}),atl=Music.npcPreferences(s,{artistId:'a',region:'Atlanta',personality:'strategist'});
  assert.notEqual(ny[0].genre,atl[0].genre);assert.ok(ny.every(g=>Music.GENRES[g.genre].from<=2015));assert.ok(atl.every(g=>Music.GENRES[g.genre].from<=2015));
  assert.deepEqual(ny,Music.npcPreferences(plain(s),{artistId:'a',region:'New York',personality:'purist'}));
});
test('regional shows, foreign shows and discovery reconcile to the global compatibility aggregate',()=>{
  const s=career();Music.onShow(s,'new-orleans',300,'S');assert.equal(s.fans,300);assert.equal(s.musicWorld.markets['new-orleans'].fans,300);assert.ok(s.musicWorld.markets['new-orleans'].rating>0);Music.onShow(s,'London',100,'A');assert.equal(s.fans,400);assert.equal(sumFans(s),400);
  s.fans=10000;Music.syncFans(s);assert.equal(Tour.cityFans(s,Tour.city('new-orleans')),s.musicWorld.markets['new-orleans'].fans);
});
test('regional reputation unlocks local radio and producer access; repeat radio cannot farm fans or actions',()=>{
  const s=career();s.fans=5000;s.actionsLeft=7;Music.syncFans(s);const m=s.musicWorld.markets.atlanta;m.fans+=500;s.fans+=500;m.rating=30;
  assert.ok(Music.opportunities(s,'atlanta').includes('radio'));assert.equal(P.availability(s,'malik-redline'),null);const before=s.actionsLeft;P.atomic(s,copy=>C.regionalRadio(copy,'atlanta'));assert.equal(s.actionsLeft,before-1);assert.match(Music.radioBlocked(s,'atlanta'),/six months/);const snapshot=plain(s);assert.throws(()=>P.atomic(s,copy=>C.regionalRadio(copy,'atlanta')),/six months/);assert.deepEqual(s,snapshot);
});
test('four regional producers reuse catalogs, portraits and era/access validation',()=>{
  const ids=['damon-daylight','malik-redline','jules-low-tide','imani-offgrid'];for(const id of ids){const p=PRODUCERS.find(p=>p.id===id);assert.ok(p.marketId);assert.ok(existsSync(p.portraits));assert.ok(B.library(career(2026),id).length);assert.ok(P.availability(career(p.eraFrom-1),id));}
  assert.ok(!queryInstrumentals(1992).some(b=>b.producerId==='malik-redline'));assert.ok(B.library(career(2026),'imani-offgrid').some(b=>b.file));
});
test('regional success unlocks artist collaboration offers while fees and active beef still apply',()=>{
  const s=career();R.ensure(s);s.cash=1e6;s.fans=1000;Music.syncFans(s);const id='rico-v',rel=R.relation(s,id);Object.assign(rel,{status:'rival',intensity:0,mutual:0,incoming:null,open:null,pending:null});
  const song={id:1,type:'lyrical',quality:80},market=s.musicWorld.markets.houston;market.fans+=600;s.fans+=600;market.rating=25;
  assert.ok(Release.featureOptions(s,song).some(x=>x.id===id));assert.equal(Release.featureBlocked(s,song,id),null);
  s.cash=0;assert.match(Release.featureBlocked(s,song,id),/wants/);s.cash=1e6;rel.intensity=90;assert.match(Release.featureBlocked(s,song,id),/beefing/);
});
test('reinvention preserves the career and catalog while local audiences embrace or reject it',()=>{
  const s=career();s.fans=10000;s.respect=45;s.actionsLeft=7;Music.syncFans(s);for(let i=0;i<3;i++){const song=record(s,i);Music.onRelease(s,song);}s.musicWorld.markets['new-york'].tastes.trap=15;s.musicWorld.markets.atlanta.tastes.trap=98;
  const request={mode:'identity',genre:'trap'},preview=Music.reinventionPreview(s,request);assert.ok(preview.changes['new-york']<0);assert.ok(preview.changes.atlanta>0);
  const songs=plain(s.songs),artistId=s.artistId,actions=s.actionsLeft,energy=s.energy;P.atomic(s,copy=>C.reinvent(copy,request));assert.equal(s.artistId,artistId);assert.deepEqual(s.songs,songs);assert.equal(s.actionsLeft,actions-1);assert.equal(s.energy,energy-20);assert.equal(sumFans(s),s.fans);assert.equal(s.musicWorld.identity.genre,'trap');
  const now=plain(s);assert.throws(()=>P.atomic(s,copy=>C.reinvent(copy,request)),/six months/);assert.deepEqual(s,now);const d=D.createDraft(s);assert.equal(d.style,'trap');
});
test('reinvention eligibility, foreign collaborator access and persistence failures do not charge the player',()=>{
  const s=career(),base=plain(s);assert.throws(()=>P.atomic(s,copy=>C.reinvent(copy,{mode:'identity',genre:'trap'})),/Establish/);assert.deepEqual(s,base);
  s.fans=2000;s.respect=45;for(let i=0;i<3;i++)record(s,i);const before=plain(s);
  assert.throws(()=>P.atomic(s,copy=>C.reinvent(copy,{mode:'identity',genre:'trap'}),{persist:()=>false}),/save/i);assert.deepEqual(s,before);
  assert.throws(()=>P.atomic(s,copy=>C.reinvent(copy,{mode:'cross-region',genre:'trap',producerId:'missing',producerRegion:'atlanta'})),/known/);assert.deepEqual(s,before);
});
test('revenue mix changes over time and statement source amounts equal the existing single payout',()=>{
  const early=career(1992),now=career(2026);assert.notDeepEqual(Music.revenueMix(early),Music.revenueMix(now));assert.ok(Music.marketingFactor(early,'radio')>Music.marketingFactor(now,'radio'));
  assert.equal(C.payout(now,10000).income,35);Music.recordRevenue(early,1234,10000);assert.equal(Object.values(early.musicWorld.lastStatement.sources).reduce((n,v)=>n+v,0),1234);assert.equal(early.cash,1500);
});
test('sales alone cannot unlock sustained cultural achievements',()=>{
  const s=career();s.fans=1e9;s.stats.lifetimeStreams=1e12;const highest=Music.ACHIEVEMENTS.at(-1);assert.equal(highest.test(s),false);
  const w=s.musicWorld;w.innovationYears=[2026,2027,2028,2029,2030];w.contributions=Array.from({length:10},(_,i)=>({genre:['alternative','funk','soul'][i%3],year:2026+Math.floor(i/2)}));for(const m of Object.values(w.markets))m.rating=40;assert.equal(highest.test(s),true);assert.equal(Music.ACHIEVEMENTS.length,12);
});
test('calendar integration keeps old recorded songs intact and actual NPC releases carry regional reception',()=>{
  const s=career(2015),old={id:900,title:'Old master',status:'recorded',quality:77,critic:74};s.songs.push(old);const snapshot=plain(old);C.endMonth(s);assert.deepEqual(old,snapshot);assert.equal(s.musicWorld.advancedMonth,s.month);
  R.ensure(s);for(const c of Object.values(s.rivals.cast)){c.nextDrop=s.month;c.dropWeek=0;}R.weekly(s,()=>.5);const releases=s.rivals.songs;assert.ok(releases.length);assert.ok(releases.every(x=>x.musicReception&&x.region&&x.beat));assert.ok(s.musicWorld.history.some(h=>h.npc));
});
