import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as C from './career.js';
import * as W from './world.js';
import * as B from './beats.js';
import * as P from './production.js';
import * as Charts from './charts.js';
import * as Drafts from './song-drafts.js';
import * as A from './artistry.js';
import {freshBuild} from './model.js';
import {ART,ACHIEVEMENT_INFO,COHESION_WEIGHTS,DIRECTIONS,PROJECT_TYPES,SONG_ATTRIBUTES,STUDIO_EVENTS,LEGACY_STATUSES,TRACK_ROLES} from './artistry-data.js';
const {Album,Dna,Chem,Studio,Sound,Legacy}=A;
const career=()=>{const b=freshBuild();b.name='Nova Kane';b.era='2020s';const s=C.startCareer(b,{startYear:2022});s.cash=1e6;A.ensure(s);return s;};
const free=s=>{s.actionsLeft=7;s.energy=100;};
const r=()=>.5;
function song(s,{type='lyrical',direction=null,parts=null,concept=null,tone=null,title=null}={}){
  free(s);const x=C.write(s,type,r,{direction});if(title)x.title=title;if(concept)x.lyricDraft={...x.lyricDraft,concept,tone:tone??'reflective',style:'introspective-rap'};
  free(s);C.record(s,x.id,r);s.artistry.studio.pending=null;if(parts){x.parts={...x.parts,...parts};x.quality=C.songQuality(x);x.dna=null;Dna.provisional(s,x);}free(s);return x;
}
const strong={lyrics:86,hook:82,delivery:84,production:85,mix:84};

test('the supplied art is there and every index is on its sheet',()=>{
  for(const [,[file]]of Object.entries(ART))assert.ok(existsSync(`assets/artistry/${file}.webp`),file);
  for(const f of ['workstation','track-cards'])assert.ok(existsSync(`assets/artistry/${f}.webp`));
  const on=(kind,list,key='art')=>{const [,c,n]=ART[kind],seen=list.map(x=>x[key]);assert.equal(new Set(seen).size,seen.length,`${kind} repeats`);assert.ok(seen.every(i=>i>=0&&i<c*n),kind);};
  on('attribute',SONG_ATTRIBUTES);on('direction',DIRECTIONS);on('event',STUDIO_EVENTS);on('legacy',LEGACY_STATUSES);on('achievement',ACHIEVEMENT_INFO,'artistryArt');
  assert.deepEqual([SONG_ATTRIBUTES.length,DIRECTIONS.length,STUDIO_EVENTS.length,LEGACY_STATUSES.length,ACHIEVEMENT_INFO.length,TRACK_ROLES.length],[16,12,8,12,12,8]);
});

// ---------- song DNA ----------
test('DNA is sixteen numbers, provisional until release and permanent after',()=>{
  const s=career(),x=song(s);assert.equal(Object.keys(x.dna.attributes).length,16);assert.equal(x.dna.locked,false);
  C.release(s,x.id,r);assert.equal(x.dna.locked,true);const before=structuredClone(x.dna);
  x.parts={lyrics:1,hook:1,delivery:1,production:1,mix:1};x.quality=1;x.direction='party-anthem';s.build.picks={...s.build.picks};
  assert.deepEqual(Dna.dnaOf(s,x),before.attributes);assert.throws(()=>A.setDirection(s,x.id,'love-song'));
  for(let i=0;i<30;i++){free(s);W.endWeek(s,r);}assert.deepEqual(x.dna,before);
});
test('a remix has a profile of its own and leaves the original alone',()=>{
  const s=career(),x=song(s);C.release(s,x.id,r);const before=structuredClone(x.dna);assert.ok(Dna.versionBlocked(s,x));s.month+=Dna.VERSION_GAP;free(s);
  const v=Dna.newVersion(s,x.id,'remix');assert.equal(v.remixOf,x.id);assert.equal(v.status,'written');free(s);C.record(s,v.id,r);v.parts.production=99;v.dna=null;Dna.provisional(s,v);free(s);C.release(s,v.id,r);
  assert.deepEqual(x.dna,before);assert.notDeepEqual(v.dna.attributes,before.attributes);
});
test('a direction moves its own attributes, and no direction is worth more than the rest',()=>{
  const s=career(),parts={lyrics:70,hook:70,delivery:70,production:70,mix:70},gain=[];
  for(const d of DIRECTIONS.filter(d=>!d.type)){const base={id:1,type:'lyrical',quality:70,parts},a=Dna.profileSong(base,{ratings:Dna.actorRatings(s)}),b=Dna.profileSong({...base,direction:d.id},{ratings:Dna.actorRatings(s)});
    for(const id of Object.keys(d.priority))assert.ok(b[id]>a[id],`${d.id} ${id}`);const e=Dna.effects({...base,direction:d.id},b);gain.push(e.critic);assert.ok(Math.abs(e.critic)<=8&&e.reach>.7&&e.reach<1.4,d.id);}
  assert.ok(Math.max(...gain)-Math.min(...gain)<8,gain.join());
});
test('the direction goes from the notebook draft to the song',()=>{
  const s=career();free(s);const d=Drafts.createDraft(s,{type:'lyrical',direction:'lyrical-showcase'});assert.equal(d.direction,'lyrical-showcase');Drafts.updateBrief(s,d.id,{direction:'personal-statement'});assert.equal(d.direction,'personal-statement');
  assert.throws(()=>Drafts.updateBrief(s,d.id,{direction:'nonsense'}));
});

// ---------- producers ----------
test('chemistry grows with sessions, falls with friction, and the producers are not interchangeable',()=>{
  const s=career(),x=song(s);x.beat={id:'b1',producer:'otis',style:'boombap',genre:'boombap',quality:70};const start=Chem.stage(s,'otis').chemistry;
  for(let i=0;i<6;i++)Chem.onSession(s,{...x,id:900+i,type:'experimental',quality:78});const up=Chem.stage(s,'otis').chemistry;assert.ok(up>start);Chem.onSession(s,{...x,id:950,quality:30});assert.ok(Chem.stage(s,'otis').chemistry<up);assert.ok(Chem.bonus(s,'otis')<=8);
  const fits=B.PRODUCERS.map(p=>Dna.producerFit(s,p.id,{direction:'experimental-record'}).score);assert.ok(Math.max(...fits)-Math.min(...fits)>=10,fits.join());
});

// ---------- studio events ----------
test('every studio event opens, offers a real choice, and each choice lands',()=>{
  for(const e of STUDIO_EVENTS){const n=(()=>{const s=career(),x=song(s);x.beat={id:'b1',producer:'otis',style:'boombap',genre:'boombap',quality:70};Studio.open(s,x,e.id);return Studio.pending(s).choices;})();assert.ok(n.length>=2,e.id);
    for(const c of n){const s=career(),x=song(s);x.beat={id:'b1',producer:'otis',style:'boombap',genre:'boombap',quality:70};Studio.open(s,x,e.id);const out=Studio.choose(s,c.id);assert.ok(out.text&&!/undefined|NaN/.test(out.text),`${e.id} ${c.id}`);assert.ok(x.quality>=0&&x.quality<=100);assert.equal(Studio.pending(s),null);assert.throws(()=>Studio.choose(s,c.id));}}
});
test('the same studio event does not come back within months, and no two come close together',()=>{
  const s=career(),seen=[];s.artistry.studio={...s.artistry.studio,pending:null,last:{},lastWeek:null};const x=song(s);
  for(let w=0;w<400;w++){s.week=w%4;s.month=Math.floor(w/4);const e=Studio.roll(s,{...x,id:x.id,title:`take ${w}`});if(e){seen.push([w,s.artistry.studio.pending.id]);s.artistry.studio.pending=null;}}
  assert.ok(seen.length>10);seen.forEach(([w,id],i)=>{if(i)assert.ok(w-seen[i-1][0]>=Studio.GAP_WEEKS);const p=seen.slice(0,i).findLast(y=>y[1]===id);if(p)assert.ok(w-p[0]>=Studio.REPEAT_WEEKS,`${id} after ${w-p[0]}`);});
});

// ---------- the album studio ----------
const six=s=>[['Before the Sunrise',70,48],['Pressure',88,40],['Corner Stories',55,66],['Midnight Reflections',38,90],['City Lights',80,55],['The Long Road Home',50,78]].map(([title])=>song(s,{title,parts:strong,concept:'struggle'}));
const project=(s,songs,type='studio')=>{const p=Album.create(s,{type,title:'The Long Road Home'});for(const x of songs)Album.addSong(s,p.id,x.id);return Album.project(s,p.id);};
test('the weights are the ones in the design, and add up',()=>{
  assert.deepEqual(COHESION_WEIGHTS,{thematic:.25,sequencing:.2,emotional:.15,production:.15,bookends:.1,variety:.1,direction:.05});
  const s=career(),e=Album.evaluate(s,project(s,six(s)));assert.ok(Math.abs(e.parts.reduce((n,p)=>n+p.weight,0)-100)<=2);assert.ok(e.score>=0&&e.score<=100);
});
test('a draft can be built, reordered, trimmed and put back, and survives a save',()=>{
  const s=career(),x=six(s),p=project(s,x),ids=()=>Album.project(s,p.id).items.map(i=>i.songId??i.interlude);
  Album.move(s,p.id,0,5);assert.equal(ids()[5],x[0].id);Album.addInterlude(s,p.id,'skit',2);assert.equal(ids()[2],'skit');Album.removeItem(s,p.id,0);assert.equal(ids().length,6);
  Album.toggleSingle(s,p.id,x[4].id);Album.setRole(s,p.id,0,'story');assert.throws(()=>Album.addSong(s,p.id,x[4].id));assert.throws(()=>Album.move(s,p.id,0,99));
  const copy=JSON.parse(JSON.stringify(s));assert.deepEqual(copy.artistry.projects,s.artistry.projects);A.ensure(copy);assert.equal(Album.drafts(copy).length,1);
  Album.reset(s,p.id);assert.deepEqual(ids(),[...ids()].sort((a,b)=>a-b));
});
test('moving a song past an interlude keeps both (published through a transaction)',()=>{
  const s=career(),x=six(s),p=project(s,x);P.atomic(s,c=>Album.addInterlude(c,p.id,'message'));const at=()=>Album.project(s,p.id).items.map(i=>i.kind==='song'?i.songId:i.interlude);
  P.atomic(s,c=>Album.move(c,p.id,6,5));assert.deepEqual(at(),[...x.slice(0,5).map(y=>y.id),'message',x[5].id]);P.atomic(s,c=>Album.move(c,p.id,5,0));assert.deepEqual(at(),['message',...x.map(y=>y.id)]);
  assert.equal(new Set(Album.project(s,p.id).items).size,7);
});
test('the order matters: the best running order clearly beats the worst',()=>{
  const s=career(),x=six(s);x.forEach((y,i)=>{y.dna.attributes.energy=[70,88,55,38,80,50][i];y.dna.attributes.emotional=[48,40,66,90,55,78][i];y.dna.locked=true;y.dna.fulfilment=80;});
  const p=project(s,x),scores=[];const walk=(left,done)=>{if(!left.length){p.items=done;scores.push(Album.evaluate(s,p).score);return;}left.forEach((i,k)=>walk(left.filter((_,n)=>n!==k),[...done,i]));};walk([...p.items],[]);
  assert.ok(Math.max(...scores)-Math.min(...scores)>=12,`${Math.min(...scores)} to ${Math.max(...scores)}`);
});
test('a deliberately wide album is not marked down for sounding different',()=>{
  const s=career(),concepts=['struggle','celebration','community','love','ambition','identity'],types=['lyrical','commercial','storytelling','experimental','lyrical','commercial'];
  const x=concepts.map((concept,i)=>song(s,{type:types[i],concept,parts:strong,direction:['personal-statement','party-anthem','community-message','experimental-record','street-record','commercial-hit'][i]})),p=project(s,x),focused=Album.evaluate(s,p);
  p.vision='diverse';const wide=Album.evaluate(s,p);assert.ok(wide.score>focused.score,`${focused.score} → ${wide.score}`);
});
test('every project type can be released, and its commitments and permanence are right',()=>{
  for(const t of PROJECT_TYPES){const s=career(),x=six(s);if(t.catalogue){for(const y of x){free(s);C.release(s,y.id,r);}s.month+=24;}if(t.partner)for(const y of x)y.beat={id:`b${y.id}`,producer:'tez',quality:70,style:'boombap',genre:'boombap'};
    const use=x.slice(0,Math.min(t.max,6)),p=project(s,use,t.id);if(t.partner)Album.update(s,p.id,{partner:'tez'});if(!t.catalogue)Album.addInterlude(s,p.id,'spoken',1);
    const locked=x.map(y=>JSON.stringify(y.dna)),total=s.songs.reduce((n,y)=>n+(y.totalStreams??0),0);free(s);assert.equal(Album.releaseBlocked(s,p),null,t.id);const al=C.releaseProject(s,p.id,r);
    assert.equal(al.type,t.id);assert.equal(al.tracks,use.length);assert.ok(al.cohesion.score>0);assert.equal(Album.drafts(s).length,0);assert.ok(use.every(y=>y.dna.locked));assert.equal(al.sequence.length,t.catalogue?use.length:use.length+1);
    if(t.catalogue){assert.deepEqual(x.map(y=>JSON.stringify(y.dna)),locked);assert.ok(x.every(y=>!y.album));assert.equal(s.songs.reduce((n,y)=>n+(y.totalStreams??0),0),total);}
    assert.ok(Charts.discography(s).some(d=>d.kind==='album'&&d.total>=0));JSON.parse(JSON.stringify(s));}
});
test('cohesion is worth something in the reviews',()=>{
  const s=career(),p=project(s,six(s)),e=Album.evaluate(s,p),hi=Album.rewards({...e,score:95},70),lo=Album.rewards({...e,score:35},70);assert.ok(hi.critic>lo.critic&&hi.loyalty>lo.loyalty&&hi.decay>lo.decay);
});

// ---------- signature sound ----------
const dna=o=>({...Object.fromEntries(SONG_ATTRIBUTES.map(a=>[a.id,50])),...o});
const soul={song:{id:1,type:'storytelling',beat:{style:'soul',mood:[]},lyricDraft:{concept:'struggle',tone:'reflective',style:'storytelling'}},dna:dna({narrative:86,emotional:88}),quality:82,critic:82,recognition:75};
const party={song:{id:2,type:'commercial',direction:'party-anthem',beat:{style:'crunk',mood:[]},lyricDraft:{concept:'celebration',tone:'celebratory',style:'commercial-rap'}},dna:dna({hook:86,energy:92}),quality:82,critic:82,recognition:75};
test('a sound grows from releases, faster from good ones, and becomes recognizable',()=>{
  const good=Sound.emptySound(),poor=Sound.emptySound();for(let m=0;m<10;m++){Sound.absorb(good,{...soul,month:m});Sound.absorb(poor,{...soul,quality:40,critic:40,recognition:20,month:m});}
  const a=Sound.standing(good),b=Sound.standing(poor);assert.ok(a.strength>=Sound.SIGNATURE,a.strength);assert.ok(a.strength>b.strength+10);assert.ok(a.name);assert.equal(Sound.standing(Sound.emptySound()).name,null);
});
test('leaving a known sound costs fans for a while, less if it is announced, then a new era starts',()=>{
  const x=Sound.emptySound();for(let m=0;m<12;m++)Sound.absorb(x,{...soul,month:m});assert.equal(x.eras.length,1);const costs=[];
  for(let m=0;m<20;m++){const res=Sound.absorb(x,{...party,month:30+m*2});costs.push(Sound.fanResponse(res,{quality:70}).loyalty);if(!m)assert.ok(Sound.fanResponse(res,{quality:70,announced:true}).loyalty>costs[0]);}
  assert.ok(costs[0]<0);assert.ok(costs.at(-1)>=0);assert.equal(x.eras.length,2);assert.equal(x.eras[1].from,x.eras[0].name);
});

// ---------- legacy ----------
test('the legacy rules reach every status',()=>{
  const d=(o={})=>dna({...o}),base={age:40,critic:60,pop:50,dna:d(),loyalty:50,standing:.6},cases={
    legendary:{age:70,critic:92,pop:80,dna:d({timeless:80}),influence:2,standing:.97},era:{age:40,critic:84,pop:92,dna:d({cultural:70}),standing:.95},influential:{critic:80,influence:2},rediscovered:{revived:3,rough:'forgotten'},hit:{pop:85,critic:68},acclaimed:{critic:91,standing:.9},
    cult:{critic:75,pop:45,dna:d({originality:80,lyrical:75,timeless:70}),loyalty:70},anthem:{home:true,regional:80,dna:d({regional:75})},underground:{critic:76,dna:d({lyrical:80,originality:40,timeless:40}),loyalty:40},favorite:{loyalty:70,critic:65,dna:d({emotional:75,authenticity:75})},underrated:{critic:72,pop:30},forgotten:{pop:20,critic:50}};
  assert.deepEqual(Object.keys(cases).sort(),LEGACY_STATUSES.map(x=>x.id).sort());for(const [id,c]of Object.entries(cases))assert.equal(Legacy.assess({...base,...c}),id);
});
test('a comeback brings listeners, a timeline entry and no change to the song itself',()=>{
  const s=career(),x=song(s,{parts:strong});C.release(s,x.id,r);s.month+=60;const plays=x.monthlyStreams,d=structuredClone(x.dna),t=Legacy.triggers(s,x);assert.ok(t.some(y=>y.id==='anniversary'));
  Legacy.rediscover(s,x,t[0]);assert.ok(x.monthlyStreams>plays);assert.deepEqual(x.dna,d);assert.ok(s.musicWorld.history.some(h=>h.kind==='rediscovery'));assert.ok(!Legacy.triggers(s,x).length);
});

// ---------- everyone else, and old saves ----------
test('rivals run on the same systems, and a decade stays small, finite and repeatable',()=>{
  const run=()=>{const s=career();s.artistId='fixed';const rng=B.seeded('decade');for(let w=0;w<480&&!s.ended;w++){free(s);W.endWeek(s,rng);}return s;},s=run(),json=JSON.stringify(s.artistry);
  assert.ok(!/NaN|Infinity/.test(json));assert.ok(json.length<120e3,`${json.length}`);const peers=A.overview(s).peers;assert.ok(peers.filter(p=>p.sound).length>=4);assert.ok(peers.some(p=>p.partner));assert.ok(new Set(peers.map(p=>p.sound)).size>=4);
  assert.ok(s.rivals.songs.every(x=>x.kind==='album'||x.dna));assert.ok(Legacy.npcRecords(s).some(x=>x.legacyRecord?.status));assert.equal(JSON.stringify(run().artistry),json);
});
test('an older save gets profiles for what is already out, once',()=>{
  const s=career(),x=song(s);C.release(s,x.id,r);delete s.artistry;delete x.dna;delete x.direction;A.ensure(s);assert.ok(x.dna.locked);const before=JSON.stringify(s);A.ensure(s);assert.equal(JSON.stringify(s),before);assert.ok(A.overview(s).shelf.length);
});
test('an existing career without a direction still passes through a month and a release',()=>{const s=career(),x=song(s);assert.equal(x.direction??null,null);assert.ok(C.release(s,x.id,r).critic>=0);});
