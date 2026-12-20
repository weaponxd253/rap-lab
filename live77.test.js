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

test('the month\'s posters are the same all month and change with the month; Reggie warms up',()=>{
  const s=career(),a=Live.nights(s);assert.equal(a.length,4);assert.deepEqual(Live.nights(s),a);
  assert.equal(new Set(a.map(n=>n.act)).size,4);
  s.month=5;assert.notDeepEqual(Live.nights(s),a);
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
