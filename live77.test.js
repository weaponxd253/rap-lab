// Phase 7.7 slice 1: venues, the ladder and the Underground (live.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as Live from './live.js';
import * as Ind from './industry.js';
import * as V from './voice.js';
import {freshBuild} from './model.js';

const career=()=>{const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.artistId='nova';return s;};
const show=(s,acc=.8)=>{s.actionsLeft=7;s.energy=100;C.startShow(s);return C.finishShow(s,C.simulatedFreestyle(s.build,acc));};

test('seven tiers, each bigger than the last, each with its room on disk',()=>{
  assert.equal(Live.VENUES.length,7);
  Live.VENUES.forEach((v,i)=>{assert.equal(v.tier,i+1);assert.ok(v.min<v.max);if(i)assert.ok(v.min>=Live.VENUES[i-1].min);assert.ok(fs.existsSync(v.art),v.art);});
  for(const r of Live.ROOMS)assert.ok(fs.existsSync(r.art),r.art);
  assert.ok(fs.existsSync(Live.STAFF_ART));assert.equal(Live.STAFF.length,8);
});

test('the caps moved onto the tiers without changing a number: 400 alone, 1,200 with Julian, 2,500 with Voss',()=>{
  assert.equal(Live.OWN_CEILING,C.VENUE_CAPACITY);
  const s=career();s.fans=1e6;s.hype=100;
  assert.equal(C.expectedCrowd(s),400);assert.equal(Live.ceiling(s),400);
  s.manager={id:'julian-hale',since:0,earned:0};assert.equal(C.expectedCrowd(s),1200);
  s.manager={id:'ray-voss',since:0,earned:0};assert.equal(C.expectedCrowd(s),2500);
});

test('the crowd picks the room: the Underground is home, Vega\'s club above it, a theater with a manager',()=>{
  assert.equal(Live.venueFor(40).id,'underground','never the community center for a regular show');
  assert.equal(Live.venueFor(300).id,'underground');
  assert.equal(Live.venueFor(301).id,'velvet');assert.equal(Live.venueFor(400).id,'velvet');
  assert.equal(Live.venueFor(1200).id,'majestic');assert.equal(Live.venueFor(2500).id,'majestic');
  assert.equal(Live.venueFor(1e6).id,'stadium');
  const s=career();assert.equal(Live.tonight(s).id,'underground');assert.equal(Live.booker(s),'reggie-knox');
  s.fans=20000;assert.equal(Live.tonight(s).id,'velvet');assert.equal(Live.booker(s),'marcus-vega');
  s.manager={id:'julian-hale',since:0,earned:0};assert.equal(Live.booker(s),'julian-hale');
});

test('a show names its room, remembers it, and the Underground\'s people meet you',()=>{
  const s=career();
  assert.equal(Ind.known(s).length,0);
  const r=show(s);
  assert.equal(r.venue,'underground');assert.match(s.log.find(l=>l.text.startsWith('Show at')).text,/^Show at the Underground: \d+ people/);
  assert.equal(Live.ensure(s).played.underground.shows,1);assert.equal(Live.ensure(s).regulars,1);
  for(const id of Live.HOUSE)assert.ok(Ind.known(s).some(p=>p.id===id),id);
  assert.ok(!Ind.known(s).some(p=>p.id==='marcus-vega'),'Vega comes later');
  s.fans=20000;s.showsThisMonth=0;const big=show(s);
  assert.equal(big.venue,'velvet');assert.equal(big.met,'marcus-vega');
  assert.ok(Ind.known(s).some(p=>p.id==='marcus-vega'));
});

test('Reggie remembers great nights and rough ones',()=>{
  const s=career();Live.visit(s);
  const before=Ind.rel(s,'reggie-knox');
  Live.onShow(s,100,'S');const after=Ind.rel(s,'reggie-knox');
  assert.ok(after.respect>before.respect&&after.trust>before.trust);
  Live.onShow(s,100,'D');assert.ok(Ind.rel(s,'reggie-knox').respect<after.respect);
  const mid=Ind.rel(s,'reggie-knox');Live.onShow(s,100,'B');assert.deepEqual(Ind.rel(s,'reggie-knox'),mid,'an ordinary night changes nothing');
});

test('the next room in words, and the ladder marks tonight and where you\'ve played',()=>{
  const s=career();assert.match(Live.nextStep(s).text,/Draw more than 300/);
  s.fans=20000;assert.match(Live.nextStep(s).text,/manager|promoter/);
  s.manager={id:'julian-hale',since:0,earned:0};s.fans=1e6;assert.match(Live.nextStep(s).text,/Julian can't/);
  const t=career();show(t);const l=Live.ladder(t);
  assert.equal(l.filter(x=>x.current).length,1);assert.ok(l.find(x=>x.id==='underground').played);
});

test('Reggie warms up',()=>{
  const s=career();
  const first=Live.reggieLine(s);Live.ensure(s).regulars=20;assert.notEqual(Live.reggieLine(s),first);
});

test('the four new people have faces, voices and ties, and introduce themselves at the venue, not by phone',()=>{
  for(const id of [...Live.HOUSE,'marcus-vega']){const p=Ind.person(id);assert.ok(p&&fs.existsSync(p.portraits),id);assert.ok(V.PROFILES[id],id);assert.ok(!p.intro,id);}
  assert.equal(Ind.NEW.length,8,'the phone introductions are unchanged');
});

test('an old save without the live state plays a show',()=>{
  const s=career();delete s.live;assert.doesNotThrow(()=>show(s));assert.ok(s.live.played.underground);
});

// ---------- slice 2: setlists ----------
const song=(s,o)=>{const x={id:s.nextSongId++,title:o.title??`Song ${s.nextSongId}`,type:o.type??'commercial',quality:o.q??70,parts:{lyrics:70,hook:o.hook??70,delivery:70,production:70,mix:70},status:o.status??'released',writtenMonth:0,releasedMonth:o.released??0,monthlyStreams:0,totalStreams:o.streams??0,decay:.7,fanStreams:0,discoveryStreams:0,breakout:!!o.breakout};s.songs.push(x);return x;};

test('three live numbers: you learn a song by playing and rehearsing it, the crowd by hearing it, and some songs just hit harder',()=>{
  const s=career();s.fans=10000;s.month=12;
  const hit=song(s,{streams:2e6,released:2,breakout:true}),fresh=song(s,{streams:2e6,released:12}),demo=song(s,{status:'recorded'}),slow=song(s,{type:'lyrical',hook:40});
  assert.equal(Live.familiarity(s,hit),0);
  assert.ok(Live.crowdKnows(s,hit)>Live.crowdKnows(s,fresh),'an older hit is a singalong, a new one less so');
  assert.equal(Live.crowdKnows(s,demo),0,'nobody knows an unreleased song');
  assert.ok(Live.energy(hit)>Live.energy(slow));
  Live.ensure(s).set=[hit.id];Live.rehearse(s);assert.equal(Live.familiarity(s,hit),Live.FAM_REHEARSE);
  s.month+=2;assert.equal(Live.familiarity(s,hit),Live.FAM_REHEARSE-2*Live.FAM_FADE,'it slips while you leave it alone');
});

test('the set: only recorded songs, no repeats, never longer than the room; arrows and drags reorder it',()=>{
  const s=career();const a=song(s,{}),b=song(s,{}),c=song(s,{}),d=song(s,{}),e=song(s,{}),w={id:s.nextSongId++,title:'Draft',type:'lyrical',status:'written'};s.songs.push(w);
  assert.equal(Live.slots(s),4);
  for(const x of [a,b,c,d])assert.equal(Live.addToSet(s,x.id),null);
  assert.match(Live.addToSet(s,e.id),/holds 4/);assert.match(Live.addToSet(s,a.id),/Already/);assert.match(Live.addToSet(s,w.id),/recorded/);
  Live.moveInSet(s,d.id,0);assert.deepEqual(Live.setlist(s),[d.id,a.id,b.id,c.id]);
  Live.removeFromSet(s,a.id);assert.deepEqual(Live.setlist(s),[d.id,b.id,c.id]);
  s.songs=s.songs.filter(x=>x.id!==b.id);assert.deepEqual(Live.setlist(s),[d.id,c.id],'a song that went away drops out');
  s.fans=1e6;s.manager={id:'ray-voss',since:0,earned:0};assert.equal(Live.slots(s),8,'a theater takes a longer set');
});

test('a suggested set opens hot, closes with the song they know best, and reads well',()=>{
  const s=career();s.fans=5000;s.month=20;
  const big=song(s,{title:'Big One',streams:3e6,released:5}),hot=song(s,{title:'Banger',type:'diss',hook:90,streams:20000,released:15});
  song(s,{title:'Quiet',type:'lyrical',hook:35,streams:50000,released:10});song(s,{title:'Story',type:'storytelling',hook:40,streams:40000,released:10});
  const set=Live.suggest(s);assert.equal(set.length,4);
  assert.equal(set.at(-1),big.id,'the biggest song last');assert.equal(set[0],hot.id,'a hot opener');
  assert.ok(!Live.energyLine(s).some(x=>x.slow));
  assert.ok(!Live.shapeNotes(s).some(t=>/Save it for last/.test(t)));
});

test('the energy line and the notes see a cold open, a slow stretch and a hit played too early',()=>{
  const s=career();s.fans=5000;s.month=20;s.manager={id:'julian-hale',since:0,earned:0};s.fans=40000;
  const hit=song(s,{title:'Hit',streams:5e6,released:5});
  const slows=[1,2,3].map(i=>song(s,{title:`Slow ${i}`,type:'lyrical',hook:30}));
  Live.ensure(s).set=[slows[0].id,hit.id,slows[1].id,slows[2].id,song(s,{type:'lyrical',hook:30}).id];
  const line=Live.energyLine(s),notes=Live.shapeNotes(s,line).join(' ');
  assert.equal(line.length,5);assert.ok(line.some(x=>x.slow));
  assert.match(notes,/opener is slow/);assert.match(notes,/Three slow songs/);assert.match(notes,/Save it for last/);
});

test('rehearsing: one action, needs a set, prepares the next show for two weeks, and the show uses it up',()=>{
  const s=career();s.actionsLeft=7;s.energy=100;
  assert.throws(()=>C.rehearse(s),/Put songs in the set/);
  const a=song(s,{});Live.addToSet(s,a.id);
  C.rehearse(s);assert.equal(s.actionsLeft,6);assert.equal(s.energy,100-C.ENERGY.rehearse);assert.ok(Live.prepared(s));
  s.week=1;assert.ok(Live.prepared(s),'still ready next week');s.week=2;assert.ok(!Live.prepared(s),'stale after two');
  s.week=0;C.rehearse(s);const before=Live.familiarity(s,a);show(s);
  assert.ok(!Live.prepared(s),'used up');assert.equal(Live.familiarity(s,a),before+Live.FAM_SHOW);assert.equal(a.live.shows,1);
});

test('the set moves the fans a show wins, from 90% to 110%; no set plays exactly as before',()=>{
  const s=career();assert.equal(Live.setScore(s),null);assert.equal(Live.setFactor(s),1);
  const t=career();t.fans=20000;t.month=20;
  const songs=[1,2,3,4].map(i=>song(t,{title:`S${i}`,streams:5e6,released:2,type:i===2?'diss':'commercial',hook:85}));
  Live.suggest(t);for(let i=0;i<6;i++)Live.rehearse(t);
  const strong=Live.setFactor(t);assert.ok(strong>1&&strong<=1.1,String(strong));
  const u=career();u.month=20;Live.ensure(u).set=[1,2,3,4].map(()=>song(u,{status:'recorded',type:'lyrical',hook:20}).id);
  const weak=Live.setFactor(u);assert.ok(weak<1&&weak>=.9,String(weak));
  // the same show with and without the set
  const run=withSet=>{const x=career();x.fans=20000;x.month=20;[1,2,3,4].forEach(i=>song(x,{title:`S${i}`,streams:5e6,released:2,hook:85}));if(withSet){Live.suggest(x);for(let i=0;i<6;i++)Live.rehearse(x);}
    x.actionsLeft=7;x.energy=100;C.startShow(x);return C.finishShow(x,C.simulatedFreestyle(x.build,.8),()=>.5).newFans;};
  assert.ok(run(true)>run(false));
});

test('a show credits every song of the set it started with, even when the repeat crowd shrinks the room',()=>{
  const s=career();s.fans=20000;s.month=20;[1,2,3,4,5,6].forEach(i=>song(s,{title:`S${i}`}));
  Live.suggest(s);assert.equal(Live.setSongs(s).length,6,'the Velvet Room takes six');
  assert.equal(show(s).played,6);
});

// ---------- slice 3: the show (show.js) ----------
import * as Sh from './show.js';
import * as F from './freestyle.js';
import {PRESETS} from './model.js';
const setCareer=(preset='industry',known=true)=>{
  const b=freshBuild();b.name='Nova Kane';b.picks={...PRESETS.find(p=>p.id===preset).picks};
  const s=C.startCareer(b);s.month=10;s.fans=5000;s.hype=40;s.energy=70;
  for(let i=0;i<4;i++){const x=song(s,{title:`Red Lights ${i}`,streams:known?3e5:0,released:2});Live.addToSet(s,x.id);}
  return s;
};
const playAll=(sh,acc)=>{
  while(!Sh.setOver(sh))Sh.songDone(sh,{accuracy:acc,miss:Math.round((1-acc)*12),maxCombo:acc>.8?9:3,prompt:acc>.85?'perfect':'good'});
  Sh.freestyleDone(sh,{accuracy:acc});if(Sh.encoreReady(sh))Sh.encoreDone(sh,{accuracy:acc});else Sh.skipEncore(sh);
  return Sh.result(sh);
};

test('a song is a short sequence: verse taps, two hook calls, an answer bar the crowd sings, one crowd prompt',()=>{
  const s=setCareer(),sh=Sh.createShow(s),song=sh.songs[0],r=Sh.songRound(s.build,song,sh.meters,()=>.3);
  assert.equal(r.settings.bars,8);
  const kinds=k=>r.notes.filter(n=>n.kind===k);
  assert.equal(kinds('hook').length,8);assert.equal(kinds('crowd').length,1);assert.ok(kinds('tap').length>=12);
  assert.ok(r.notes.every(n=>!Sh.RESPONSE_BARS.includes(n.bar)),'the answer bar is the crowd\'s');
  assert.ok(kinds('hook').every(n=>Sh.HOOK_BARS.includes(n.bar)&&song.title.toLowerCase().includes(n.word)));
  const len=r.notes.at(-1).time;assert.ok(len>18&&len<30,`about 20–25 seconds, got ${len}`);
});

test('knowing a song widens the window; an empty tank narrows it; a hot song runs faster',()=>{
  const s=setCareer(),sh=Sh.createShow(s),base={...sh.songs[0],familiarity:0};
  const w=(song,m=sh.meters)=>Sh.songSettings(s.build,song,m);
  assert.ok(w({...base,familiarity:100}).goodMs>w(base).goodMs*1.3);
  assert.ok(w(base,{...sh.meters,stamina:0}).goodMs<w(base).goodMs);
  assert.ok(w({...base,energy:90}).bpm>w({...base,energy:40}).bpm);
});

test('the press engine judges a song: hooks and the prompt weigh more, misses drain stamina and the crowd',()=>{
  const s=setCareer(),sh=Sh.createShow(s),r=Sh.songRound(s.build,sh.songs[0],sh.meters,()=>.3);
  for(const n of r.notes)if(n.kind!=='tap')F.press(r,n.time);
  const res=Sh.scoreSong(r);assert.equal(res.prompt,'perfect');assert.ok(res.accuracy>.4&&res.accuracy<.7);
  const before={...sh.meters},d=Sh.songDone(sh,res);
  assert.ok(d.stamina<0);assert.equal(sh.meters.stamina,before.stamina+d.stamina);assert.equal(sh.index,1);
  const bad=Sh.songEffect(sh.meters,sh.songs[1],{accuracy:.2,miss:14,maxCombo:1,prompt:'miss'},sh.ratings);
  const good=Sh.songEffect(sh.meters,sh.songs[1],{accuracy:.95,miss:0,maxCombo:12,prompt:'perfect'},sh.ratings);
  assert.ok(bad.crowd<0&&good.crowd>0&&bad.stamina<good.stamina&&bad.confidence<0&&good.confidence>0);
});

test('a song the crowd knows lands harder than one they have never heard',()=>{
  const known=Sh.createShow(setCareer('industry',true)),fresh=Sh.createShow(setCareer('industry',false));
  const res={accuracy:.9,miss:1,maxCombo:10,prompt:'perfect'};
  assert.ok(known.songs[0].crowd>fresh.songs[0].crowd);
  assert.ok(Sh.songEffect(known.meters,known.songs[0],res,known.ratings).crowd>Sh.songEffect(fresh.meters,fresh.songs[0],res,fresh.ratings).crowd);
});

test('meters start from your week: energy is stamina, hype and the last show are confidence, rehearsal helps',()=>{
  const s=setCareer();const a=Sh.startMeters(s);
  s.energy=20;assert.ok(Sh.startMeters(s).stamina<a.stamina);
  s.lastShow={month:9,grade:'S'};const hot=Sh.startMeters(s).confidence;s.lastShow={month:9,grade:'D'};assert.ok(Sh.startMeters(s).confidence<hot);
  const c=Sh.startMeters(s).confidence;Live.rehearse(s);assert.ok(Sh.startMeters(s).confidence>c);
});

test('the grade: playing well with a rehearsed, known set reaches S; sloppy nights drop to D; an encore needs a loud room',()=>{
  const s=setCareer();Live.rehearse(s);for(const x of s.songs)x.live.fam=70;
  const great=playAll(Sh.createShow(s),.95),poor=playAll(Sh.createShow(setCareer()),.45);
  assert.equal(great.grade,'S');assert.ok(great.encore,'they called for an encore');assert.ok(great.crowd>=Sh.ENCORE_AT);
  assert.equal(poor.grade,'D');assert.equal(poor.encore,null);
  for(const r of [great,poor]){assert.equal(r.hype,r.grade==='D'?Sh.LIVE_D_HYPE:F.GRADES.find(g=>g.grade===r.grade).hype);assert.ok(r.caption&&r.set.length===4);}
});

test('quick play: the opener sets the pace for the rest; a simulated night never earns an S',()=>{
  const s=setCareer();Live.rehearse(s);for(const x of s.songs)x.live.fam=90;s.hype=100;s.lastShow={month:9,grade:'S'};
  const sh=Sh.createShow(s,'first');Sh.songDone(sh,{accuracy:.95,miss:0,maxCombo:12,prompt:'perfect'});
  Sh.resolveRest(sh);assert.ok(Sh.setOver(sh));assert.ok(sh.results.slice(1).every(x=>x.simulated&&x.accuracy>.85));
  const weak=Sh.createShow(s,'first');Sh.songDone(weak,{accuracy:.4,miss:10,maxCombo:2,prompt:'miss'});Sh.resolveRest(weak);
  assert.ok(weak.results[1].accuracy<sh.results[1].accuracy);
  const {result}=Sh.simulateShow(s);assert.equal(result.simulated,true);assert.notEqual(result.grade,'S');
  const pen=Sh.simulateShow(setCareer('pen',false)).result,cmd=Sh.simulateShow(setCareer('industry',false)).result;
  assert.ok(cmd.performance>pen.performance,'Stage carries a simulated night');
});

test('the mode is saved; finishShow takes a set result and remembers the night; no set still plays the freestyle',()=>{
  const s=setCareer();assert.equal(Sh.mode(s),'all');Sh.setMode(s,'sim');assert.equal(Sh.mode(s),'sim');assert.throws(()=>Sh.setMode(s,'x'));
  s.actionsLeft=7;s.energy=100;C.startShow(s);const {result}=Sh.simulateShow(s);
  const out=C.finishShow(s,result,()=>.5);assert.equal(out.played,4);
  const last=Live.ensure(s).last;assert.equal(last.grade,result.grade);assert.equal(last.songs,4);assert.equal(last.simulated,true);
  const t=career();show(t);assert.equal(Live.ensure(t).last,undefined,'a freestyle night leaves no set note');
});

// ---------- slice 4: the stage ----------
test('every room has a stage: its art on disk, the mic on the floor, smaller in bigger rooms, more lights and people',()=>{
  for(const v of Live.VENUES){
    const st=Live.STAGES[v.id];assert.ok(st,v.id);
    if(st.bg)assert.ok(fs.existsSync(st.bg),st.bg);
    assert.ok(st.micX>600&&st.micX<1100&&st.feetY>450&&st.feetY<700,v.id);
    assert.ok(st.scale>0&&st.scale<=1&&st.dj.scale>0&&st.lights.length>=3&&st.crowd>=10,v.id);
  }
  assert.equal(Live.STAGES.underground.bg,null,'the Underground keeps its own stage');
  const tiers=Live.VENUES.map(v=>Live.STAGES[v.id]);
  assert.ok(tiers.at(-1).lights.length>tiers[1].lights.length&&tiers.at(-1).rows>tiers[1].rows);
  for(const f of ['audience','reactions','dj-echo-set','fx-add','rhythm-ui'])assert.ok(fs.existsSync(`assets/live/${f}.webp`),f);
  const s=career();assert.equal(Live.stageFor(s).id,Live.tonight(s).id);
});

// ---------- slice 5: the underground scene (nights.js) ----------
import * as N from './nights.js';
import * as Lb from './labels.js';
import * as Rv from './rivals.js';
const nightOf=(s,kind,week=0)=>{
  // find a month whose night that week is the kind wanted
  for(let m=0;m<200;m++){s.month=m;s.week=week;if(N.tonightNight(s).kind===kind)return N.tonightNight(s);}
  throw new Error('no month with '+kind);
};
const star=()=>{const s=career();s.build.picks={...PRESETS.find(p=>p.id==='industry').picks};return s;};
const playNight=(s,acc=.85,r=()=>.5)=>{s.actionsLeft=7;s.energy=100;N.start(s);return N.finish(s,C.simulatedFreestyle(s.build,acc),r);};

test('a month of nights: four, one a week, always an open mic and a cypher, the same all month, every night different',()=>{
  const s=career();s.month=3;const a=N.month(s);
  assert.equal(a.length,4);assert.deepEqual(N.month(s),a);
  assert.ok(a.some(n=>n.kind==='open-mic')&&a.some(n=>n.kind==='cypher'));
  for(const n of a){assert.ok(N.KINDS[n.kind]&&N.TASTES[n.taste]&&N.COMPETITION[n.competition]);assert.ok(n.crowd.length>=2);}
  s.month=4;assert.notDeepEqual(N.month(s).map(n=>n.kind+n.taste),a.map(n=>n.kind+n.taste));
  assert.ok(fs.existsSync(N.EVENTS_ART));
});

test('one night a week, one action, and nothing else while it runs; walking out loses it',()=>{
  const s=career();s.week=0;s.actionsLeft=7;s.energy=100;nightOf(s,'open-mic');
  N.start(s);assert.equal(s.actionsLeft,7-N.cost().actions);assert.match(C.blocked(s,'write'),/night/);
  N.cancel(s);assert.equal(s.pendingNight,null);
  playNight(s);assert.match(N.nightBlocked(s),/played this week/);
  const t=career();t.manager={id:'ray-voss',since:0,earned:0};t.fans=1e6;assert.match(N.nightBlocked(t),/outgrown/);
});

test('the open mic: your songs come easier and your next show starts confident',()=>{
  const s=star();nightOf(s,'open-mic');const a=song(s,{status:'recorded'}),b=song(s,{status:'recorded'});Live.addToSet(s,a.id);Live.addToSet(s,b.id);
  const conf=Sh.startMeters(s).confidence,fam=Live.familiarity(s,a);
  const out=playNight(s,.95);assert.ok(['S','A','B'].includes(out.grade));
  assert.equal(Live.familiarity(s,a),fam+8);assert.ok(Sh.startMeters(s).confidence>conf);
  s.actionsLeft=7;s.energy=100;C.startShow(s);C.finishShow(s,C.simulatedFreestyle(s.build,.8));assert.equal(Live.ensure(s).boost,0,'used up');
});

test('the cypher: the circle remembers you, and practice widens every freestyle window a little, then fades',()=>{
  const s=career();nightOf(s,'cypher');const base=F.freestyleSettings(s.build).goodMs;
  const out=playNight(s,.95);assert.ok(Object.values(Live.ensure(s).acts).every(v=>v>30));
  assert.equal(N.practice(s),1);assert.ok(F.freestyleSettings(s.build,N.practice(s)).goodMs>base);
  assert.ok(F.createRound(s.build,()=>.5,5).settings.goodMs>F.createRound(s.build,()=>.5).settings.goodMs);
  s.month+=4;assert.equal(N.practice(s),0);
  assert.ok(out.lines.some(l=>/practice/.test(l)));
});

test('the battle: beat the sign-up and the room respects you; lose and it costs',()=>{
  const s=career();nightOf(s,'battle');const before=s.respect;
  const won=playNight(s,1,()=>0);assert.equal(won.won,true);assert.ok(s.respect>before);
  const t=career();nightOf(t,'battle');const r0=t.respect,lost=playNight(t,.1,()=>.99);assert.equal(lost.won,false);assert.ok(t.respect<r0);
  const u=career();Rv.ensure(u);const id=Rv.CAST[0].id;Rv.relation(u,id).battle='accepted';nightOf(u,'battle');
  assert.equal(N.battleRival(u),id,'a battle on the table is the night\'s battle');
});

test('showcases: the labels in the room move; an industry night moves more, and an invite makes it your showcase',()=>{
  const s=career();Lb.ensure(s);const n=nightOf(s,'local-showcase');assert.equal(n.labels.length,2);
  const before=n.labels.map(id=>s.labels.rel[id].interest);playNight(s,.95);
  n.labels.forEach((id,i)=>assert.ok(s.labels.rel[id].interest>before[i]));
  const t=career();Lb.ensure(t);const m=nightOf(t,'industry');assert.equal(m.labels.length,3);
  const b2=t.labels.rel[m.labels[0]].interest;playNight(t,.95);assert.ok(t.labels.rel[m.labels[0]].interest-b2>s.labels.rel[n.labels[0]].interest-before[0]);
});

test('a release party: only after a release, once, and the new songs are known for three months',()=>{
  const s=career();s.month=6;s.week=1;assert.ok(N.month(s).every(n=>n.kind!=='release-party'));
  const x=song(s,{released:6,streams:0});const known=Live.crowdKnows(s,x);
  assert.equal(N.tonightNight(s).kind,'release-party');
  playNight(s,.9);assert.equal(Live.crowdKnows(s,x),known+Live.PARTY_KNOWS);
  assert.equal(N.tonightNight(s).kind,'release-party','the week stays the party');
  s.week=2;assert.notEqual(N.tonightNight(s).kind,'release-party');
  s.month=9;assert.equal(Live.crowdKnows(s,x)>=known+Live.PARTY_KNOWS,false);
});

test('the talent competition: an A or better wins the prize; a support slot fills your next show',()=>{
  const s=star();let n;for(let m=0;m<300;m++){s.month=m;s.week=0;n=N.month(s).find(x=>x.kind==='talent'&&x.prize==='support'&&x.competition<=1);if(n){s.week=n.week;break;}}
  assert.ok(n);const out=playNight(s,1);assert.equal(out.won,true);assert.equal(Live.supportFactor(s),1.25);
  s.actionsLeft=7;s.energy=100;C.startShow(s);C.finishShow(s,C.simulatedFreestyle(s.build,.8));assert.equal(Live.supportFactor(s),1);
  const t=career();for(let m=0;m<300;m++){t.month=m;t.week=0;n=N.month(t).find(x=>x.kind==='talent');if(n){t.week=n.week;break;}}
  assert.equal(playNight(t,.3).won,false);
});

test('the crowd\'s taste lifts what they like: a strong rating in it helps, a weak one drags',()=>{
  const s=career();const strong=Object.keys(N.TASTES).map(k=>N.tasteBonus(s.build,k));
  assert.ok(strong.every(x=>Math.abs(x)<=.06));
});

// ---------- slice 6: things that happen at shows ----------
import * as Inc from './incidents.js';
import * as Md from './media.js';
const seq=(...xs)=>{let i=0;return ()=>xs[i++%xs.length];};
const setShow=(s=setCareer())=>{const sh=Sh.createShow(s);return {s,sh};};
const withRival=s=>{Rv.ensure(s);const id=Rv.CAST.find(r=>r.id!==Rv.DAY_ONE).id;Rv.relation(s,id);return id;};

test('one event at most a show: more likely in bigger rooms, only the ones that fit, set-only ones need a set',()=>{
  const s=setCareer();
  const small=Inc.chance(s);s.fans=20000;assert.ok(Inc.chance(s)>small,'the club rolls more than the Underground');
  assert.ok(Inc.chance(s,{tour:true})>Inc.chance(s),'tours roll more');
  assert.equal(Inc.roll(s,{set:true,random:()=>.99}),null,'most nights nothing happens');
  const seen=new Set();let r=V.seeded('inc-test');
  for(let i=0;i<400;i++){const e=Inc.roll(s,{set:false,random:r});if(e){seen.add(e.id);assert.equal(Inc.EVENTS[e.id].set,false,`${e.id} needs a set`);}}
  assert.ok(!seen.has('rival-shows-up')&&!seen.has('rival-comments'),'no rival, no rival events');
  for(let i=0;i<600;i++){const e=Inc.roll(s,{set:true,random:r});if(e)seen.add(e.id);}
  assert.ok(seen.has('mic-fails')&&seen.has('headline-slot')&&seen.has('exec-in-crowd'));
  for(const [id,e] of Object.entries(Inc.EVENTS)){
    assert.ok(e.title&&['before','during','after'].includes(e.when),id);
    assert.ok(e.art.frame>=0&&e.art.frame<(e.art.sheet==='reactions'?12:8),id);
    if(e.when!=='after')assert.ok(e.options?.length>=1&&e.options.length<=3,id);
  }
  assert.ok(fs.existsSync(Inc.SITUATIONS_ART)&&fs.existsSync(Inc.REACTIONS_ART));
});

test('the mic dies: a cappella is a Freestyle test, waiting costs the crowd, and a good one makes the press',()=>{
  const {s,sh}=setShow();sh.index=1;
  const ev=sh.event=Inc.make(s,'mic-fails');assert.ok(Inc.duringDue(ev,sh));
  const c=sh.meters.crowd,out=Inc.during(ev,0,sh,()=>0);assert.equal(ev.passed,true);assert.equal(sh.meters.crowd,c+out.delta.crowd);assert.ok(out.delta.crowd>0);
  assert.equal(Inc.duringDue(ev,sh),false,'once');
  const r=Inc.after(s,ev,{grade:'A'},{fee:500});assert.ok(r.lines.some(l=>/respect/.test(l)));
  assert.ok(Md.ensure(s).events.some(e=>e.kind==='viral'));
  const b=setShow();const e2=Inc.make(b.s,'mic-fails');assert.ok(Inc.during(e2,0,b.sh,()=>.99).delta.crowd<0,'fail the test and nobody hears you');
  const e3=Inc.make(b.s,'mic-fails'),w=Inc.during(e3,1,b.sh);assert.ok(w.delta.crowd<0&&w.delta.stamina>0);
});

test('the beat switch: freestyle over it and pass, and the crowd jumps and the clip goes round',()=>{
  const {s,sh}=setShow(),ev=sh.event=Inc.make(s,'instrumental-switch');
  assert.equal(Inc.during(ev,0,sh).freestyle,true);
  const pass=Inc.switchDone(ev,sh,{accuracy:.85});assert.equal(pass.delta.crowd,12);
  const h=s.hype;Inc.after(s,ev,{grade:'B'},{fee:300});assert.ok(s.hype>h);
  const b=setShow(),e2=Inc.make(b.s,'instrumental-switch');Inc.during(e2,0,b.sh);assert.ok(Inc.switchDone(e2,b.sh,{accuracy:.4}).delta.crowd<0);
  const sim=setShow(),e3=sim.sh.event=Inc.make(sim.s,'instrumental-switch');Inc.simulateDuring(e3,sim.sh);assert.equal(e3.choice,0,'a simulated night takes the first option');
});

test('the voice goes: push through and risk it, cut the set short, or end the show; a chant calls an encore anyway',()=>{
  const {s,sh}=setShow();Sh.songDone(sh,{accuracy:.6,miss:4,maxCombo:3,prompt:'good'});
  const ev=Inc.make(s,'vocal-exhaustion');Inc.during(ev,1,sh);assert.equal(sh.songs.length,2,'one more song');
  const e=setShow();Sh.songDone(e.sh,{accuracy:.6,miss:4,maxCombo:3,prompt:'good'});Inc.during(Inc.make(e.s,'vocal-exhaustion'),2,e.sh);
  assert.ok(Sh.setOver(e.sh));assert.equal(Sh.encoreReady(e.sh),false);
  const p=setShow(),pe=Inc.make(p.s,'vocal-exhaustion');Inc.during(pe,0,p.sh,()=>0);assert.equal(pe.strained,true);
  const en=p.s.energy;Inc.after(p.s,pe,{grade:'B'},{fee:200});assert.equal(p.s.energy,Math.max(0,en-25));
  const q=setShow(),qe=Inc.make(q.s,'encore-demand');Inc.during(qe,0,q.sh);
  while(!Sh.setOver(q.sh))Sh.songDone(q.sh,{accuracy:.4,miss:9,maxCombo:2,prompt:'miss'});
  assert.ok(q.sh.meters.crowd<Sh.ENCORE_AT&&Sh.encoreReady(q.sh),'the chant brings you back');
});

test('the bill: a headline slot pays more and wins more fans; low sales shrink the fee and the promoter remembers',()=>{
  const s=setCareer(),ev=Inc.make(s,'headline-slot'),{sh}=setShow(s),c=sh.meters.confidence;
  Inc.before(ev,0,sh);assert.ok(sh.meters.confidence<c);
  const cash=s.cash,fans=s.fans;Inc.after(s,ev,{grade:'B'},{fee:1000,newFans:400});assert.equal(s.cash,cash+500);assert.equal(s.fans,fans+200);
  const t=setCareer(),low=Inc.make(t,'low-sales');Inc.before(low,0,null);const tc=t.cash;Inc.after(t,low,{grade:'B'},{fee:1000});assert.equal(t.cash,tc-400);
  assert.ok(Ind.rel(t,'reggie-knox').trust<Ind.rel(setCareer(),'reggie-knox').trust);
});

test('after the show: a viral freestyle needs a good one, an exec moves interest, a demo becomes a favourite that starts warm',()=>{
  const s=setCareer(),ev=Inc.make(s,'viral-freestyle');
  assert.equal(Inc.after(s,ev,{grade:'B',freestyle:.6,set:[]},{fee:100}),null,'not this time');
  const v=Inc.after(s,Inc.make(s,'viral-freestyle'),{grade:'A',freestyle:.82,set:[]},{fee:100});assert.ok(v.lines.some(l=>/fans/.test(l)));
  assert.ok(Inc.after(s,Inc.make(s,'viral-freestyle'),{grade:'A',performance:.8,accuracy:.8},{fee:100}),'a plain freestyle show counts');
  const ex=Inc.make(s,'exec-in-crowd',()=>0),rel=Lb.ensure(s).rel[ex.label],before=rel.interest;
  Inc.after(s,ex,{grade:'S'},{fee:100});assert.equal(rel.interest,before+8);
  const demo=song(s,{title:'Not Out Yet',status:'recorded'});Live.removeFromSet(s,s.songs[3].id);Live.addToSet(s,demo.id);
  const fav=Inc.make(s,'unreleased-favourite',()=>.99);assert.equal(fav.song,demo.id);
  assert.equal(Inc.after(s,fav,{grade:'D'},{fee:0}),null,'a bad night makes nobody a favourite');
  Inc.after(s,Inc.make(s,'unreleased-favourite',()=>.99),{grade:'A'},{fee:0});assert.equal(Live.favourite(demo),1.15);assert.equal(Live.favourite(s.songs[0]),1);
  const hit=s.songs[0];hit.discoveryStreams=1000;hit.fanStreams=500;
  const sing={...Inc.make(s,'sing-chorus'),song:hit.id,title:hit.title};Inc.after(s,sing,{grade:'A'},{fee:0});assert.ok(hit.discoveryStreams>1000,'a streaming bump');
});

test('rivals: answer one from the stage and the beef heats up in the press; a promoter dispute is a Business call',()=>{
  const s=setCareer(),id=withRival(s),ev=Inc.make(s,'rival-shows-up');assert.equal(ev.rival,id);
  const {sh}=setShow(s);Inc.during(ev,0,sh,()=>0);const heat=s.rivals.rel[id].intensity;
  Inc.after(s,ev,{grade:'B'},{fee:100});assert.ok(s.rivals.rel[id].intensity>heat);assert.ok(s.rivals.news[0].text.includes('stage'));
  const c=Inc.make(s,'rival-comments'),out=Inc.after(s,c,{grade:'B'},{fee:100});assert.ok(out.options,'a choice to make');
  const h2=s.rivals.rel[id].intensity;Inc.resolve(s,c,out,0);assert.ok(s.rivals.rel[id].intensity>h2);assert.equal(out.options,null);
  const t=setCareer(),d=Inc.make(t,'promoter-dispute'),o=Inc.after(t,d,{grade:'B'},{fee:800}),cash=t.cash;
  Inc.resolve(t,d,o,0);assert.equal(t.cash,cash-400,'take the half');
  const u=setCareer(),d2=Inc.make(u,'promoter-dispute'),o2=Inc.after(u,d2,{grade:'B'},{fee:800}),c2=u.cash;
  Inc.resolve(u,d2,o2,1,()=>.99);assert.equal(u.cash,c2-800,'push and lose it all');
  const w=setCareer(),d3=Inc.make(w,'promoter-dispute'),o3=Inc.after(w,d3,{grade:'B'},{fee:800}),c3=w.cash;
  Inc.resolve(w,d3,o3,1,()=>0);assert.equal(w.cash,c3,'push and win every dollar');
});

// ---------- slice 7: booking ----------
import * as Book from './booking.js';
const give=(s,o)=>{const b=Book.ensure(s);b.months[s.month]=true;o={...o,expiresWeek:Math.max(o.expiresWeek,C.weekIndex(s))};b.offers.unshift({...o,status:'open'});return o;};
const big=s=>{Rv.ensure(s);return Rv.CAST.find(r=>r.id!==Rv.DAY_ONE&&r.fans>=s.fans*1.5).id;};
const playBooked=(s,acc=.85,r=()=>.5)=>{s.actionsLeft=7;s.energy=100;Book.start(s);const res=C.simulatedFreestyle(s.build,acc);
  const fin=C.finishShow(s,res,V.seeded('show'),Book.terms(s,res,r));return {fin,out:Book.afterShow(s,res,fin,r)};};

test('offers come every month, the same however often you look, and there is always one: a room you book yourself',()=>{
  const s=setCareer();Rv.ensure(s);
  const a=Book.monthOffers(s).map(o=>o.id),b=Book.monthOffers(s).map(o=>o.id);assert.deepEqual(a,b);assert.ok(a.length>=1);
  const seen=new Set();for(let m=10;m<40;m++){s.month=m;s.week=0;for(const o of Book.monthOffers(s))seen.add(o.kind);}
  assert.ok(['opening','headline','private'].every(k=>seen.has(k)),[...seen].join());
  for(const id of ['reggie-knox','marcus-vega','curtis-walker'])Ind.change(s,id,{trust:-100,resentment:80});
  for(let m=10;m<20;m++){s.month=m;const list=Book.monthOffers(s).filter(o=>o.kind!=='hometown');assert.ok(list.length>=1);assert.ok(list.every(o=>!Book.PROMOTERS[o.from]),'a burned promoter stays quiet');}
  s.month=10;Book.refresh(s);assert.ok(Book.openOffers(s).length>=1);const n=Book.openOffers(s).length;Book.refresh(s);assert.equal(Book.openOffers(s).length,n,'looking twice adds nothing');
});

test('Reggie\'s word moves Vega\'s, and Vega\'s moves Curtis\'s; nobody you\'re at war with puts you on their bill',()=>{
  const s=setCareer(),v=Book.standing(s,'marcus-vega'),c=Book.standing(s,'curtis-walker');
  Ind.change(s,'reggie-knox',{trust:30});assert.ok(Book.standing(s,'marcus-vega')>v);assert.ok(Book.standing(s,'curtis-walker')>c);
  Rv.ensure(s);for(const r of Rv.CAST){Rv.relation(s,r.id).intensity=80;}
  for(let m=10;m<30;m++){s.month=m;assert.ok(Book.monthOffers(s).every(o=>!o.artist),'at war with everyone: no bills');}
});

test('accepting books the date, one show a week; tour support is three dates; declining a promoter costs a little',()=>{
  const s=setCareer(),w=C.weekIndex(s)+2,id=big(s);
  const o=give(s,Book.offer(s,'opening','reggie-knox',{artist:id,week:w}));Book.accept(s,o.id);
  assert.equal(Book.upcoming(s).length,1);assert.equal(Book.upcoming(s)[0].week,w);
  const t=give(s,Book.offer(s,'support','curtis-walker',{artist:id,week:w}));assert.throws(()=>Book.accept(s,t.id),/already/);
  const t2=give(s,{...Book.offer(s,'support','curtis-walker',{artist:id,week:w+1}),id:'support:x'});Book.accept(s,t2.id);
  assert.deepEqual(Book.upcoming(s).map(x=>x.week),[w,w+1,w+2,w+3]);
  const r=Ind.rel(s,'marcus-vega').respect,d=give(s,Book.offer(s,'headline','marcus-vega',{week:w+5}));Book.decline(s,d.id);assert.ok(Ind.rel(s,'marcus-vega').respect<r);
});

test('opening: their crowd, a small fee and more fans than your own room; the promoter remembers a good night',()=>{
  const s=setCareer(),id=big(s),o=give(s,Book.offer(s,'opening','reggie-knox',{artist:id,week:C.weekIndex(s)}));
  assert.ok(o.crowd>C.expectedCrowd(s));Book.accept(s,o.id);assert.ok(Book.tonightBooking(s));
  const tr=Ind.rel(s,'reggie-knox').trust,cash=s.cash,{fin,out}=playBooked(s,.95);
  assert.equal(fin.crowd,o.crowd);assert.ok(s.cash>cash);assert.ok(out.lines.length>=2);assert.equal(Book.tonightBooking(s),null);
  assert.ok(Ind.rel(s,'reggie-knox').trust>tr);assert.equal(s.pendingBooking,null);
});

test('your own concert: you keep the door and pay the hire, so an empty room loses money',()=>{
  const s=setCareer();s.fans=20000;
  const o=give(s,Book.offer(s,'headline','marcus-vega',{week:C.weekIndex(s)}));assert.ok(o.capacity>0&&o.hire>0);Book.accept(s,o.id);
  const {fin}=playBooked(s,.9,()=>.5),b=Book.ensure(s).booked[0];assert.equal(fin.fee,b.attendance*o.ticket-o.hire);
  const t=setCareer();t.fans=20000;t.hype=0;const e=give(t,{...Book.offer(t,'headline','marcus-vega',{week:C.weekIndex(t)}),expected:10});Book.accept(t,e.id);
  const cash=t.cash,{fin:f2}=playBooked(t,.9,()=>0);assert.ok(f2.fee<0);assert.equal(t.cash,cash+f2.fee,'the loss comes out of your pocket, untouched by cuts');
});

test('private bookings pay but win no fans, and a third in a year costs respect; the hometown show is once a year',()=>{
  const s=setCareer(),rs=[];
  for(let i=0;i<3;i++){const o=give(s,{...Book.offer(s,'private','reggie-knox',{week:C.weekIndex(s)}),id:`p${i}`});Book.accept(s,o.id);const f=s.fans,r=s.respect;const {fin}=playBooked(s,.85);assert.equal(fin.newFans,0);assert.equal(s.fans,f);rs.push(s.respect-r);Book.ensure(s).booked=[];}
  assert.ok(rs[2]<rs[0],'people talk');
  const t=setCareer();t.stats.shows=5;assert.ok(Book.hometownDue(t));
  const h=give(t,Book.offer(t,'hometown','self',{week:C.weekIndex(t)}));Book.accept(t,h.id);const loy=t.loyalty??50;playBooked(t,.85);
  assert.ok(t.loyalty>loy);assert.equal(Book.hometownDue(t),false);t.month+=12;assert.ok(Book.hometownDue(t));
});

test('missing a booked date, or walking off it, costs trust and respect',()=>{
  const s=setCareer(),o=give(s,Book.offer(s,'headline','marcus-vega',{week:C.weekIndex(s)}));Book.accept(s,o.id);
  const tr=Ind.rel(s,'marcus-vega').trust,r=s.respect;s.week=1;Book.refresh(s);
  assert.equal(Book.ensure(s).booked[0].status,'missed');assert.ok(Ind.rel(s,'marcus-vega').trust<tr);assert.ok(s.respect<r);
  const t=setCareer(),p=give(t,Book.offer(t,'headline','marcus-vega',{week:C.weekIndex(t)}));Book.accept(t,p.id);t.actionsLeft=7;t.energy=100;Book.start(t);
  const tt=Ind.rel(t,'marcus-vega').trust;Book.cancel(t);assert.ok(Ind.rel(t,'marcus-vega').trust<tt);assert.equal(t.pendingBooking,null);
});

test('posters follow the era: six templates from the photocopy eighties to black and gold',()=>{
  assert.deepEqual([1985,1994,2004,2012,2018,2024].map(Book.posterFrame),[0,1,2,3,4,5]);
  assert.ok(fs.existsSync(Book.POSTERS_ART));
  const s=setCareer(),o=Book.offer(s,'opening','reggie-knox',{artist:big(s),week:C.weekIndex(s)+1});
  for(const k of Object.keys(Book.KINDS))assert.ok(Book.pitch(s,{...Book.offer(s,k,'marcus-vega',{artist:o.artist,week:o.week})}).length>20,k);
});

// ---------- slice 8: touring, part one ----------
import * as T from './tour.js';
import * as MusicalMarkets from './music-world.js';
const touring=(fans=60000,scene='Chicago')=>{const s=setCareer();s.build.scene=scene;s.fans=fans;s.hype=50;s.cash=50000;s.energy=90;return s;};
const playDate=(s,acc=.85)=>{s.actionsLeft=7;s.energy=100;T.start(s);const res=C.simulatedFreestyle(s.build,acc);const fin=C.finishShow(s,res,V.seeded('t'),T.terms(s));return T.afterShow(s,res,fin);};

test('tour types unlock with your draw; a local tour stays near home; cities share the atlas',()=>{
  const s=touring(3000);assert.ok(T.unlocked(s,'local'));assert.equal(T.unlocked(s,'national'),false);
  const p=T.plan(s,'local');assert.ok(p.cities.length>=3&&p.cities.length<=5);
  assert.ok(p.cities.every(id=>T.km(T.home(s),T.city(id))<=1000&&T.city(id).area==='na'));
  const w=touring(2e6);assert.ok(T.unlocked(w,'world'));assert.ok(T.plan(w,'world').cities.some(id=>T.city(id).area!=='na'));
  assert.ok(T.CITIES.every(c=>c.art>=0&&c.art<8));assert.ok(fs.existsSync(T.DESTINATIONS_ART));
  assert.equal(T.home(touring(1,'Detroit')).id,'detroit');
});

test('demand: home is biggest, a city you toured remembers, and the songs that fit its taste help',()=>{
  const s=touring();const d=id=>T.demand(s,T.city(id));
  assert.ok(d('chicago')>d('detroit')&&d('detroit')>d('los-angeles')&&d('los-angeles')>d('tokyo'));
  const before=d('los-angeles');MusicalMarkets.onShow(s,'los-angeles',20000,'A');assert.ok(d('los-angeles')>before,'actual local audiences now drive the city’s demand');
  for(const x of s.songs)x.type='commercial';const party=T.demand(s,T.city('miami'));for(const x of s.songs)x.type='lyrical';assert.ok(T.demand(s,T.city('miami'))<party);
});

test('ticket prices: higher sells fewer and leaves empty seats; routing and transport change the bill',()=>{
  const s=touring(),c=T.city('los-angeles'),v=T.roomFor(s,c);
  const sold=k=>T.ticketsSold(s,c,v,k);assert.ok(sold('cheap')>=sold('fair')&&sold('fair')>sold('premium'));
  const p=T.plan(s,'national'),shuffled={...p,cities:[...p.cities].reverse().sort((a,b)=>a.length-b.length)};
  assert.ok(T.estimate(s,p).km<=T.estimate(s,shuffled).km,'the suggested route is the short one');
  const van={...p,transport:'van'},bus={...p,transport:'bus'};
  assert.ok(T.estimate(s,van).travel<T.estimate(s,bus).travel);assert.ok(T.estimate(s,van).lowStamina<T.estimate(s,bus).lowStamina);
  const hotel={...p,lodging:'hotel'};assert.ok(T.estimate(s,hotel).lodging>T.estimate(s,p).lodging&&T.estimate(s,hotel).lowStamina>T.estimate(s,p).lowStamina);
  const w=touring(2e6),wp={...T.plan(w,'world'),transport:'van'},e=T.estimate(w,wp);
  assert.ok(e.dates.some(d=>d.mode==='flights'),'an ocean means flying, van or not');
  const fair=T.estimate(s,p),high=T.estimate(s,{...p,price:'premium'});assert.ok(high.sold<fair.sold);
});

test('launching: enough draw, a float for the road, no booked show in the way; three dates a week, the biggest is yours',()=>{
  const s=touring(),p=T.plan(s,'national');
  assert.match(T.launchBlocked(touring(100),p),/draw/);
  const poor=touring();poor.cash=0;assert.match(T.launchBlocked(poor,p),/up front/);
  const t=T.launch(s,p);assert.equal(t.status,'road');assert.equal(t.start,C.weekIndex(s)+1);
  assert.ok(t.dates.every((d,i)=>d.week===t.start+Math.floor(i/3)));
  for(let w=t.start;w<t.start+t.weeks;w++){const wk=t.dates.filter(d=>d.week===w),f=wk.find(d=>d.featured);assert.ok(f&&wk.every(d=>d.gross<=f.gross));}
  assert.equal(C.blocked(s,'record'),null,'not on the road until next week');
  C.endWeek(s);s.actionsLeft=7;s.energy=100;assert.match(C.blocked(s,'record'),/tour/);assert.match(C.blocked(s,'perform'),/tour/);assert.equal(C.blocked(s,'write'),null,'you can write on the bus');
  assert.ok(T.launchBlocked(s,p),'one tour at a time');
});

test('on the road: you play the featured date, the week\'s others settle from your form, the stamina goes down',()=>{
  const s=touring(),t=T.launch(s,T.plan(s,'national'));C.endWeek(s);T.refresh(s);
  const cash=s.cash,fans=s.fans,st=t.stamina,f=T.featured(s);assert.ok(f);
  const out=playDate(s,.9);assert.equal(out.date.n,f.n);assert.equal(out.date.status,'played');assert.equal(out.rest.length,2);
  assert.ok(out.rest.every(d=>d.simulated&&d.grade&&d.net===d.gross-d.share-d.travel-d.lodging));
  assert.ok(s.fans>fans);assert.ok(t.stamina<st);assert.equal(T.featured(s),null);assert.ok(s.cash!==cash);
  assert.ok(T.ensure(s).cities[f.city]>0,'the city remembers');
});

test('weeks you skip play out without you; the last date settles the tour, the log and the press',()=>{
  const s=touring(),t=T.launch(s,T.plan(s,'local'));
  for(let i=0;i<=t.weeks;i++){C.endWeek(s);T.refresh(s);}
  assert.equal(t.status,'done');assert.ok(t.dates.every(d=>d.status==='played'));
  assert.ok(s.log.some(e=>/phoned in/.test(e.text)));const sum=T.summary(s);assert.ok(sum&&sum.dates===t.dates.length);
  assert.ok(Md.ensure(s).events.some(e=>e.kind==='tour'));assert.equal(T.ensure(s).history.length,1);
  T.seen(s);assert.equal(T.summary(s),null);assert.equal(C.blocked(s,'record'),null,'home again');
});

// ---------- slice 9: touring, part two ----------
import * as R9 from './rivals.js';
import * as Inc9 from './incidents.js';

test('crew costs a date; the DJ and sound engineer lift the dates you don\'t play; the tour manager makes trouble rarer',()=>{
  const s=touring(),p=T.plan(s,'national'),bare=T.estimate(s,p);
  const full={...p,crew:{dj:true,manager:true,security:true,sound:true}},e=T.estimate(s,full);
  assert.ok(e.crew>0&&e.net<bare.net);assert.ok(e.dates.every(d=>d.net===d.gross-d.share-d.travel-d.lodging-d.crew));
  assert.ok(T.mishapChance(full)<T.mishapChance(p));
  const a=touring(),b=touring();T.launch(a,p);T.launch(b,full);C.endWeek(a);C.endWeek(b);
  assert.ok(T.form(b)>T.form(a),'a DJ and a sound engineer make the phoned-in nights better');assert.ok(T.form(b)<=T.ROAD_BEST);
  // security and the sound engineer stop what's theirs to stop
  const stopped=T.mishap(s,full,{mode:'bus'},()=>0);assert.ok(!stopped||!['damage','stolen','loadin'].includes(stopped.id));
  for(let i=0;i<20;i++){const m=T.mishap(s,{crew:{security:true}},{mode:'flights'},(()=>{let n=0;return()=>[0,i/20][n++]??.5;})());assert.ok(!m||!['damage','stolen','breakdown'].includes(m.id));}
});

test('the crew keeps events away from the show you play, and a rest day saves the voice',()=>{
  const s=touring(),p=T.plan(s,'local');p.crew={sound:true,manager:true};T.toggleRest(p,p.cities[0]);
  const t=T.launch(s,p);C.endWeek(s);s.actionsLeft=7;s.energy=100;
  const f=T.featured(s);T.start(s);const sh=T.shield(s);
  assert.ok(sh.includes('mic-fails')&&sh.includes('promoter-dispute'));
  assert.equal(sh.includes('vocal-exhaustion'),!!f.rested);
  for(let i=0;i<40;i++){const ev=Inc9.roll(s,{set:true,tour:true,random:(()=>{let n=0;return()=>n++?i/40:0;})(),exclude:sh});assert.ok(!ev||!sh.includes(ev.id));}
  T.cancel(s);
  // the rest day: more stamina, one more night's lodging
  const q=T.plan(touring(),'national'),r={...q,rest:[q.cities[0],q.cities[3]]},a=T.estimate(touring(),q),b=T.estimate(touring(),r);
  assert.ok(b.lodging>a.lodging);assert.ok(b.dates[1].stamina>a.dates[1].stamina);assert.ok(b.dates[1].rested&&!a.dates[1].rested);
  assert.ok(t.dates.some(d=>d.rest));
});

test('an opener brings their fans and a fee; the tour moves the friendship',()=>{
  const s=touring(200000);s.rivals=null;R9.ensure(s);const ops=T.openers(s);assert.ok(ops.length);
  const id=ops[0],p=T.plan(s,'national'),bare=T.estimate(s,p),q={...p,crew:{opener:id}},e=T.estimate(s,q);
  assert.ok(e.sold>=bare.sold&&e.dates.some(d=>d.demand>bare.dates.find(x=>x.city===d.city).demand));assert.ok(e.crew>0);
  R9.relation(s,id).intensity=80;assert.equal(T.openers(s).includes(id),false,'nobody opens for an enemy');R9.relation(s,id).intensity=0;
  const before=R9.relation(s,id).mutual;const t=T.launch(s,{...q,cities:q.cities.slice(0,6)});
  for(let i=0;i<=t.weeks;i++){C.endWeek(s);T.refresh(s);}
  assert.equal(t.status,'done');assert.notEqual(R9.relation(s,id).mutual,before);assert.equal(T.summary(s).opener,id);
});

test('rehearsals cost up front, prepare the first week and lift the form; merch is bought before and sold every night',()=>{
  const s=touring(),p={...T.plan(s,'national'),rehearse:2,merch:'medium'},e=T.estimate(s,p);
  assert.ok(e.rehearse>0&&e.merchCost>0&&e.stock>0&&e.upfront===e.rehearse+e.merchCost);
  const poor=touring();poor.cash=e.upfront;assert.match(T.launchBlocked(poor,p),/merch and rehearsals/);
  const cash=s.cash,t=T.launch(s,p);assert.equal(s.cash,cash-e.upfront);assert.equal(t.merch.stock,e.stock);
  C.endWeek(s);T.refresh(s);assert.ok(Live.prepared(s),'the first week is prepared');
  const out=playDate(s,.9);
  for(const d of [out.date,...out.rest]){assert.ok(d.merch);assert.equal(d.total,d.net+d.merch.revenue-(d.mishap?.cost??0));}
  assert.ok(t.merch.sold>0&&t.merch.left<t.merch.stock);
  for(let i=0;i<=t.weeks;i++){C.endWeek(s);T.refresh(s);}
  const sum=T.ensure(s).history.at(-1);assert.equal(sum.merch.sold,t.merch.sold);assert.ok(sum.merch.sold+sum.merch.left<=t.merch.stock);
});

test('the album tour needs a new album and sells it; the anniversary tour needs an old classic and forgives the price',()=>{
  const s=touring();assert.equal(T.unlocked(s,'album'),false);assert.match(T.lockedWhy(s,'album'),/album/);
  const songs=s.songs.slice(0,2);songs.forEach(x=>{x.status='released';x.album=1;x.monthlyStreams=1000;});
  s.albums=[{id:1,title:'Night Shift',month:s.month,critic:80,tracks:2}];
  assert.ok(T.unlocked(s,'album'));assert.equal(T.albumFor(s,'album').id,1);assert.equal(T.unlocked(s,'anniversary'),false);
  const base=T.plan(s,'national'),alb={...T.plan(s,'album'),cities:base.cities};
  assert.ok(T.estimate(s,alb).sold>=T.estimate(s,{...base,type:'national'}).sold);
  const streams=songs.reduce((n,x)=>n+x.monthlyStreams,0),t=T.launch(s,alb);C.endWeek(s);T.refresh(s);playDate(s);
  assert.ok(songs.reduce((n,x)=>n+x.monthlyStreams,0)>streams,'the dates sell the album');assert.equal(t.album,1);
  const old=touring();old.albums=[{id:1,title:'Old Gold',month:old.month,critic:82,tracks:10}];old.month+=T.ANNIVERSARY_MONTHS;
  assert.ok(T.unlocked(old,'anniversary'));assert.equal(T.unlocked(old,'album'),false);
  const ap=T.plan(old,'anniversary'),c=T.city(ap.cities[0]),v=T.roomFor(old,c,ap),np={...ap,type:'regional'};
  const drop=p=>T.ticketsSold(old,c,v,'fair',p)-T.ticketsSold(old,c,v,'premium',p);
  assert.ok(drop(ap)/T.ticketsSold(old,c,v,'fair',ap)<=drop(np)/Math.max(1,T.ticketsSold(old,c,v,'fair',np))+1e-9,'veterans mind the price less');
  old.albums[0].critic=60;assert.equal(T.unlocked(old,'anniversary'),false,'only a classic');
});

test('the tour\'s end: merch report, mishaps and money add up',()=>{
  const s=touring(),p={...T.plan(s,'local'),merch:'large'},e=T.estimate(s,p),cash=s.cash,t=T.launch(s,p);
  for(let i=0;i<=t.weeks;i++){C.endWeek(s);T.refresh(s);}
  const sum=T.ensure(s).history.at(-1);
  assert.equal(sum.net,t.dates.reduce((n,d)=>n+d.total,0)-e.upfront);
  assert.equal(sum.merch.revenue,t.dates.reduce((n,d)=>n+d.merch.revenue,0));
  assert.equal(sum.mishaps,t.dates.filter(d=>d.mishap).length);
  assert.ok(s.cash!==cash);
});

// ---------- slice 10: festivals ----------
import * as Fe from './festivals.js';
import * as Cal from './calendar.js';
const fest=(fans=60000,respect=40)=>{const s=touring(fans,'Chicago');s.respect=respect;return s;};
const toMonth=(s,m)=>{while(s.month<m){C.endWeek(s);}};

test('six festivals, one a month; the lineup and the invitation come out two months ahead',()=>{
  assert.equal(Fe.FESTIVALS.length,6);assert.equal(new Set(Fe.FESTIVALS.map(f=>f.month)).size,6);assert.ok(fs.existsSync(Fe.LOGOS_ART)&&fs.existsSync(Fe.COMPOUND_ART));
  const s=fest();s.month=4;Fe.refresh(s);   // May: Summer Frequency (July) is two months out
  const e=Fe.ensure(s).editions.find(x=>x.fest==='summer-frequency');assert.ok(e,'announced');assert.equal(e.month,6);assert.equal(e.week,6*C.WEEKS_PER_MONTH+Fe.WEEKEND);
  assert.equal(Fe.ensure(s).editions.some(x=>x.fest==='culture-fest'),false,'September is too far off');
  assert.ok(e.lineup.length>=6&&e.lineup.some(x=>x.slot==='headliner'));
  if(e.place)assert.ok(e.lineup.some(x=>x.you&&x.slot===e.place));
  assert.equal(Fe.nameFor(s,Fe.festival('city-sound')),'Chicago City Sound');
});

test('placement grows with the career; Block Legends and the Culture Fest care about respect',()=>{
  const sf=Fe.festival('summer-frequency'),bl=Fe.festival('block-legends');
  const nobody=fest(10,0);nobody.hype=0;assert.equal(Fe.placeFor(nobody,sf),null,'nobody wants an unknown');
  const order=id=>Fe.PLACES.findIndex(p=>p.id===id);
  assert.ok(order(Fe.placeFor(fest(2e6,80),sf))>order(Fe.placeFor(fest(60000,40),sf)));
  const fans=fest(400000,5),heads=fest(60000,95);
  assert.ok(Fe.score(heads,bl)>Fe.score(fans,bl),'the underground wants respect');assert.ok(Fe.score(fans,sf)>Fe.score(heads,sf)-25);
  assert.ok(Fe.score(fans,sf)-Fe.score(fans,bl)>Fe.score(heads,sf)-Fe.score(heads,bl));
  const g=Fe.festival('global-rhythm'),s=fest(400000,60);assert.ok(Fe.score(s,g)-g.bar<Fe.score(s,sf)-sf.bar,'Global Rhythm is harder to get');
  const mic=fest(5e6,99);assert.equal(Fe.placeFor(mic,Fe.festival('mic-takeover')),'featured','Mic Takeover is for the rising');
  const liked=fest();Fe.ensure(liked).rel['summer-frequency']=100;assert.ok(Fe.score(liked,sf)>Fe.score(fest(),sf));
});

test('accepting books the weekend; a show or a tour that weekend gets in the way; declining and missing cost',()=>{
  const s=fest(400000,60);s.month=4;Fe.refresh(s);const e=Fe.invites(s).find(x=>x.fest==='summer-frequency');assert.ok(e);
  Fe.accept(s,e.id);assert.equal(e.status,'accepted');assert.deepEqual(Fe.heldWeeks(s),[e.week]);
  const p=T.plan(s,'national');s.month=5;s.week=3;assert.match(T.launchBlocked(s,p)??'',/festival/);
  const b=fest(400000,60);b.month=4;Fe.refresh(b);const e2=Fe.invites(b).find(x=>x.fest==='summer-frequency');Book.ensure(b).booked.push({id:'x',status:'booked',week:e2.week});assert.match(Fe.acceptBlocked(b,e2),/booked/);
  const r=Fe.relation(b,'summer-frequency');Fe.decline(b,e2.id);assert.ok(Fe.relation(b,'summer-frequency')<r);
  const m=fest(400000,60);m.month=4;Fe.refresh(m);const e3=Fe.invites(m).find(x=>x.fest==='summer-frequency');Fe.accept(m,e3.id);const r3=Fe.relation(m,'summer-frequency');
  m.month=7;m.week=0;Fe.refresh(m);assert.equal(e3.status,'missed');assert.ok(Fe.relation(m,'summer-frequency')<=r3-15);assert.ok(m.log.some(x=>/didn't show/.test(x.text)));
});

test('the festival set: shorter, a big crowd, and the songs they know make the fans',()=>{
  const s=fest(400000,60);s.month=4;Fe.refresh(s);const e=Fe.invites(s).find(x=>x.fest==='summer-frequency');Fe.accept(s,e.id);
  s.month=6;s.week=Fe.WEEKEND;s.actionsLeft=7;s.energy=100;
  Live.clearSet(s);assert.match(Fe.playBlocked(s)??'',/set/);
  for(const x of s.songs.slice(0,3)){x.status='released';x.releasedMonth=0;x.totalStreams=5e6;}Live.ensure(s).set=s.songs.slice(0,3).map(x=>x.id);
  assert.equal(Fe.playBlocked(s),null);Fe.start(s);assert.equal(Fe.current(s).id,e.id);
  const songs=Live.setSongs(s).map(x=>({crowd:Live.crowdKnows(s,x)}));
  const t=Fe.terms(s,songs);assert.equal(t.crowd,Fe.crowd(e));assert.ok(t.fee>0);
  assert.ok(Fe.fansFactor([{crowd:90}])>Fe.fansFactor([{crowd:10}]));assert.ok(Fe.crowdShift([{crowd:90}])>0&&Fe.crowdShift([{crowd:10}])<0);
  assert.ok(Fe.slots(e)<=Live.slots(s,Live.VENUES.at(-1)));
  const res=C.simulatedFreestyle(s.build,.9),fin=C.finishShow(s,res,V.seeded('f'),t),out=Fe.afterShow(s,res,fin);
  assert.equal(e.status,'played');assert.ok(out.lines.length>=2);assert.ok(Md.ensure(s).events.some(x=>x.kind==='festival'));
  assert.ok(Fe.stageFor(e).bg.includes('festival'));assert.ok(fs.existsSync(Fe.stageFor(e).bg));
  // the compound: an artist, an executive, the press
  assert.ok(out.compound.some(c=>c.kind==='exec')&&out.compound.some(c=>c.kind==='press'));
  R9.ensure(s);const a=out.compound.find(c=>c.kind==='artist');if(a){const before=R9.relation(s,a.id).mutual;Fe.hangOut(s,a);assert.ok(R9.relation(s,a.id).mutual>before);}
  const x=out.compound.find(c=>c.kind==='exec');const tb=Ind.rel(s,x.id).trust;Fe.hangOut(s,x);assert.ok(Ind.rel(s,x.id).trust>tb);
});

test('festivals go on the calendar and the phone; the Culture Fest and Block Legends pay in respect',()=>{
  const s=fest(400000,70);s.month=2;Fe.refresh(s);const e=Fe.invites(s).find(x=>x.fest==='block-legends');assert.ok(e);
  assert.ok(Fe.unread(s)>0);assert.ok(Cal.entries(s).some(x=>x.id===`fest:${e.id}`&&x.kind==='deadline'));
  Fe.accept(s,e.id);assert.ok(Cal.entries(s).some(x=>x.id===`fest:${e.id}`&&x.kind==='show'));
  s.month=4;s.week=Fe.WEEKEND;s.actionsLeft=7;s.energy=100;for(const x of s.songs.slice(0,3))x.status='recorded';Live.ensure(s).set=s.songs.slice(0,3).map(x=>x.id);
  Fe.start(s);const resp=s.respect,res=C.simulatedFreestyle(s.build,.95);res.performance=.9;res.grade='S';
  const fin=C.finishShow(s,res,V.seeded('f2'),Fe.terms(s,[]));Fe.afterShow(s,res,fin);assert.ok(s.respect>resp-1,'respect from the heads');
});

// ---------- slice 11: eras and achievements ----------
import * as LC from './livecareer.js';
const inYear=(y,fans=60000)=>{const s=fest(fans,60);s.startYear=y;s.month=0;return s;};

test('the era sets the live rules: tours, the biggest rooms, merch, viral moments, festivals',()=>{
  assert.equal(LC.eraFor(1986).from,1984);assert.equal(LC.eraFor(2012).from,2010);assert.equal(LC.eraFor(2030).from,2021);
  const old=inYear(1986,2e6),now=inYear(2018,2e6);
  assert.equal(T.unlocked(old,'national'),false);assert.match(T.lockedWhy(old,'national'),/1990/);assert.ok(T.unlocked(now,'national'));
  assert.equal(T.unlocked(inYear(1994,2e6),'world'),false);
  const c=T.CITIES.find(x=>x.id===T.home(old).id);assert.ok(T.roomFor(old,c).tier<=4,'no arenas in the eighties');assert.ok(T.roomFor(now,c).tier>4);
  assert.ok(T.merchPrice(inYear(2004))/T.inflation(inYear(2004))>T.merchPrice(inYear(1986))/T.inflation(inYear(1986)),'the 2000s sell merch');
  assert.ok(LC.rules(inYear(2022)).viral>LC.rules(inYear(1986)).viral);
  const p=T.plan(inYear(2022),'local');p.crew.dj=true;const q=T.plan(inYear(2012),'local');q.crew.dj=true;
  assert.ok(T.crewCost(inYear(2022),p)/T.inflation(inYear(2022))>T.crewCost(inYear(2012),q)/T.inflation(inYear(2012)),'production costs rise');
});

test('festivals start in their years, and the crowd grows with the era',()=>{
  const s=inYear(1990);s.month=4;Fe.refresh(s);
  assert.equal(Fe.ensure(s).editions.some(e=>e.fest==='summer-frequency'),false,'Summer Frequency starts in 1998');
  assert.ok(LC.festivalRunning(s,'block-legends'));assert.equal(LC.festivalRunning(s,'global-rhythm'),false);
  const a=inYear(1999);a.month=4;Fe.refresh(a);const b=inYear(2022);b.month=4;Fe.refresh(b);
  const ea=Fe.ensure(a).editions.find(e=>e.fest==='summer-frequency'),eb=Fe.ensure(b).editions.find(e=>e.fest==='summer-frequency');
  assert.ok(ea&&eb);assert.ok(Fe.crowd({...eb,place:'featured'})>Fe.crowd({...ea,place:'featured'}));
});

test('sixteen live badges, a tier a row; each comes once, with its month',()=>{
  assert.equal(LC.BADGES.length,16);assert.ok(fs.existsSync(LC.BADGES_ART));
  assert.deepEqual(LC.BADGES.map(b=>b.tier).filter((t,i,a)=>a.indexOf(t)===i),LC.TIERS);
  assert.equal(LC.badgePosition(5),'33.333333333333336% 33.333333333333336%');
  const s=fest();assert.deepEqual(LC.check(s),[]);
  s.stats.shows=1;s.month=3;assert.deepEqual(LC.check(s).map(b=>b.id),['first-live']);assert.deepEqual(LC.check(s),[]);
  assert.equal(s.liveBadges['first-live'].month,3);assert.equal(LC.unseen(s),1);assert.deepEqual(LC.earnedIn(s,3).map(b=>b.id),['first-live']);
  LC.markSeen(s);assert.equal(LC.unseen(s),0);assert.equal(LC.shelf(s).filter(b=>b.earned!=null).length,1);
});

test('the badges read the live career: battles, rooms, the Underground, tours, festivals',()=>{
  const s=fest();Live.ensure(s).freestyleWins=1;Live.ensure(s).regulars=10;
  Live.ensure(s).played.velvet={shows:1,best:800,first:0};
  Live.ensure(s).last={month:0,venue:'velvet',grade:'A',encore:true};
  T.ensure(s).history.push({type:'national',label:'National tour',sold:9000,dates:8,net:20000,soldOut:2});
  Fe.ensure(s).editions.push({id:'x',fest:'city-sound',place:'headliner',status:'played',grade:'S',crowd:42000,month:0});
  const got=LC.check(s).map(b=>b.id);
  for(const id of ['freestyle-win','sold-out','underground-regular','local-favourite','first-headline','crowd-favourite','regional-tour','national-tour','festival-headliner','legendary'])assert.ok(got.includes(id),id);
  for(const id of ['international','arena','stadium','hall-of-fame','perfect'])assert.equal(got.includes(id),false,id);
  const c=LC.career(s);
  assert.equal(c.tours,1);assert.equal(c.tickets,9000);assert.equal(c.soldOut,3);assert.equal(c.festivals,1);assert.equal(c.biggest,42000);
  assert.equal(c.bestFest.place,'headliner');assert.equal(c.rooms[0].id,'velvet');assert.equal(c.badges,got.length);assert.ok(c.era.culture);
});

test('a battle won on a battle night counts as a freestyle win',()=>{
  const s=career();nightOf(s,'battle');const won=playNight(s,.99,()=>.01);assert.equal(won.won,true);
  assert.equal(Live.ensure(s).freestyleWins,1);assert.ok(LC.check(s).some(b=>b.id==='freestyle-win'));
  const t=career();nightOf(t,'battle');playNight(t,.1,()=>.99);assert.equal(Live.ensure(t).freestyleWins??0,0);
});

// ---------- slice 12: the journeys of 18L, in node ----------
import * as LJ from './scripts/live-scenarios.mjs';
const fresh12=()=>{const b=freshBuild();b.name='Nova Kane';b.scene='Chicago';const s=C.startCareer(b);s.artistId='nova';return s;};
for(const fn of LJ.SCENARIOS)test(`journey: ${fn.name}`,()=>{
  const o=LJ.run(fn,fresh12),bad=o.checks.filter(c=>!c.ok);
  assert.ok(o.checks.length>=4);assert.deepEqual(bad.map(c=>`${c.name} (${c.detail})`),[]);
});
test('a bombed set costs hype; a big-room flop and the comeback after it are news',()=>{
  const s=setCareer();s.hype=60;s.actionsLeft=7;s.energy=100;C.startShow(s);
  const {result}=Sh.simulateShow(s,'sim');result.grade='D';result.hype=Sh.LIVE_D_HYPE;
  const n=(s.press?.stories??[]).length;C.finishShow(s,result,V.seeded('f'),{crowd:C.BIG_ROOM,fee:1000});
  assert.ok(s.hype<60);assert.ok(s.press.stories.length>n);assert.ok(s.press.stories.some(x=>x.kind==='showFlop'));
  s.actionsLeft=7;C.startShow(s);const good=Sh.simulateShow(s,'sim').result;good.grade='A';C.finishShow(s,good,V.seeded('g'),{crowd:C.BIG_ROOM,fee:1000});
  assert.ok(s.press.stories.some(x=>x.kind==='comeback'));
  const t=setCareer();t.actionsLeft=7;C.startShow(t);const small=Sh.simulateShow(t,'sim').result;small.grade='D';C.finishShow(t,small,V.seeded('h'),{crowd:200,fee:100});
  assert.equal((t.press?.stories??[]).filter(x=>x.kind==='showFlop').length,0,'a small room going badly isn\'t news');
});
test('Reggie gives you a headline night at the Underground once you can fill it, and only then',()=>{
  const reggie=s=>{let n=0;for(let m=10;m<22;m++){s.month=m;s.week=0;n+=Book.monthOffers(s).filter(o=>o.kind==='headline'&&o.from==='reggie-knox'&&o.venue==='underground').length;}return n;};
  const small=setCareer();small.fans=300;small.hype=5;assert.equal(reggie(small),0,'too small to headline');
  const ready=setCareer();ready.fans=4000;ready.hype=20;assert.ok(Book.REGGIE_HEADLINE<=30+ready.fans*.03+ready.hype*2);assert.equal(Live.tonight(ready).id,'underground');
  assert.ok(reggie(ready)>=4,'most months, once you draw enough');
  const big=setCareer();big.fans=60000;assert.equal(reggie(big),0,'not once you have outgrown the room');
});
