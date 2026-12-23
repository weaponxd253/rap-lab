// Rollouts and surprise drops (Phase 10, slice 5): what each era allows, how a plan builds, and what it does on release day.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as F from './finance.js';
import * as W from './world.js';
import * as Camp from './campaigns.js';
import * as Art from './artistry.js';
import * as Rel from './release.js';
import * as Cal from './calendar.js';
import * as Biz from './business.js';
import * as Music from './music-world.js';
import * as T from './team.js';
import * as Codec from './save-codec.js';
import * as V from './voice.js';
import * as Ro from './rollout.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function career({year=2024,fans=300000,cash=2e6}={}){
  const s=C.startCareer(freshBuild(),{artistId:'roll'});R.ensure(s);L.ensure(s);Object.assign(s,{startYear:year-5,month:60,week:0,fans,cash:0,respect:50,hype:40,loyalty:60,energy:100});s.stats.peakFans=fans;Art.ensure(s);F.ensure(s);F.post(s,cash,'other-income');return s;
}
const song=(s,extra={})=>{const id=s.nextSongId++,x={id,title:`Song ${id}`,type:'lyrical',pen:.7,quality:78,status:'recorded',writtenMonth:s.month,monthlyStreams:0,totalStreams:0,decay:.7,...extra};s.songs.push(x);return x;};
const project=(s,n=8,quality=78)=>{const p=Art.Album.create(s,{type:'studio',title:'Long Way Up'});for(let i=0;i<n;i++)Art.Album.addSong(s,p.id,song(s,{quality}).id);return Art.Album.project(s,p.id);};
const go=(s,n=1)=>{for(let i=0;i<n;i++){s.energy=100;W.endWeek(s,seeded(s.month*4+s.week+3));}};
const plan=(steps,extra={})=>({kind:'song',weeks:5,steps,...extra});

test('every step has a picture, a name that fits its year, and belongs to its era',()=>{
  for(const [id,x]of Object.entries(Ro.STEPS)){assert.ok(existsSync(Ro.picture(id)),id);for(const y of [1984,1994,2004,2012,2017,2024]){const s=career({year:y});if(Ro.open(s,id))for(const t of [Ro.name(s,id),x.blurb])assert.ok(V.fits(s,t),`${id} ${y}: ${t}`);}}
  const at=y=>Ro.available(career({year:y}),'project');
  assert.ok(['tapes','street','radio'].every(x=>at(1984).includes(x)));assert.ok(!at(1984).some(x=>['video','social','blog','clips','tv'].includes(x)));
  assert.ok(['tapes','dvd','tv','video'].every(x=>at(2004).includes(x)));assert.ok(at(2012).includes('blog'));assert.ok(['playlist','creators'].every(x=>at(2017).includes(x)));assert.ok(at(2024).includes('clips')&&!at(2024).includes('magazine')&&!at(2024).includes('dvd'));
});

test('the suggested plan fits every year and every length, and leaves no gaps when there\'s money',()=>{
  for(const y of [1984,1994,2004,2012,2017,2024])for(const weeks of Ro.LENGTHS){const s=career({year:y}),x=song(s),p=Ro.suggest(s,'song',x.id,weeks);assert.equal(Ro.planBlocked(s,p),null,`${y} ${weeks}`);assert.equal(new Set(p.steps.map(q=>q.w)).size,weeks-1,`${y} ${weeks}`);assert.ok(Ro.forecast(s,p).cost<=s.cash*.25);}
  const s=career(),p=project(s),r=Ro.suggest(s,'project',p.id,6);assert.ok(r.steps.some(x=>x.id==='single'));assert.equal(Ro.planBlocked(s,r),null);
});

test('six weeks: the single comes out, each step is paid once, and the album follows on its date',()=>{
  const s=career(),p=project(s),r=Ro.suggest(s,'project',p.id,6),a=s.actionsLeft,cash=s.cash,cost=Ro.forecast(s,r).cost;Ro.start(s,r);assert.equal(s.actionsLeft,a-1);assert.equal(s.cash,cash,'paid as it happens');
  assert.match(Art.Album.releaseBlocked(s,p),/rolling out/);assert.throws(()=>Art.Album.remove(s,p.id),/Call that off/);assert.match(Camp.blocked(s,['social']),/rolling out/);
  assert.ok(Cal.entries(s).some(x=>x.id==='rollout'));assert.ok(Biz.open(s).some(x=>x.id==='rollout'));
  const single=r.steps.find(x=>x.id==='single').song;go(s,2);assert.equal(s.songs.find(x=>x.id===single).status,'released');assert.equal((s.albums??[]).length,0);
  go(s,3);assert.equal(s.albums.length,1);assert.equal(s.albums[0].title,'Long Way Up');assert.equal(s.rollout,null);assert.equal(s.rolling,undefined);
  const e=Ro.past(s)[0];assert.ok(e.aware>30&&e.push>5);assert.ok(e.spent>0&&e.spent<=cost*1.05);assert.equal(e.spent,-F.entries(s,{kind:'marketing'}).reduce((n,x)=>n+x.amount,0));assert.equal(F.check(s).personal,0);
});

test('a planned release does better than the same record put out cold, and better still than a sloppy plan',()=>{
  const out=steps=>{const s=career({year:1994}),x=song(s);if(steps)Ro.start(s,plan(steps,{id:x.id}));go(s,4);if(!steps){s.actionsLeft=7;C.release(s,x.id,()=>.9);}return Ro.past(s)[0]??{push:0};};
  const good=out([{w:0,id:'announce'},{w:1,id:'magazine'},{w:2,id:'radio',city:'atlanta'},{w:3,id:'listening'},{w:3,id:'video'}]),sloppy=out([{w:0,id:'listening'},{w:0,id:'video'},{w:1,id:'radio',city:'atlanta'},{w:3,id:'announce'}]);
  assert.ok(good.push>sloppy.push+5,`${good.push} ${sloppy.push}`);assert.ok(good.want>sloppy.want+20);assert.ok(out(null).push<sloppy.push);
});

test('your own parts need you: play the show, or it never happened',()=>{
  const run=played=>{const s=career(),x=song(s);Ro.start(s,plan([{w:0,id:'announce'},{w:0,id:'show'}],{id:x.id}));assert.deepEqual(Ro.yours(s).map(y=>y.what),['shows']);if(played){C.startShow(s);C.finishShow(s,C.simulatedFreestyle(s.build,.8),seeded(2));assert.deepEqual(Ro.yours(s),[]);}go(s);return s.rollout;};
  assert.ok(run(true).want>run(false).want);assert.ok(run(false).steps.find(x=>x.id==='show').missed);
});

test('a weak single hurts the rest, and a big promise on a weak record costs you',()=>{
  assert.equal(Ro.reception({quality:85}),'hit');assert.equal(Ro.reception({quality:45}),'flat');
  assert.equal(Ro.letdown(90,85),0);assert.equal(Ro.letdown(20,40),0);assert.ok(Ro.letdown(90,50)>.8);
  const run=want=>{const s=career(),x=song(s,{quality:45});Ro.start(s,plan([{w:0,id:'announce'}],{id:x.id}));go(s,3);s.rollout.want=want;go(s);return s;};
  const hot=run(95),cold=run(20);assert.ok(Ro.past(hot)[0].letdown);assert.ok(!Ro.past(cold)[0].letdown);assert.ok(hot.loyalty<cold.loyalty);
});

test('a radio tour makes you known where you went',()=>{
  const s=career({year:1994}),x=song(s),before=Music.regionalRating(s,'atlanta');Ro.start(s,plan([{w:0,id:'announce'},{w:0,id:'radio',city:'atlanta'}],{id:x.id}));go(s);assert.ok(Music.regionalRating(s,'atlanta')>before);
});

test('the date can move, twice; it can come early, or be called off',()=>{
  const s=career(),x=song(s);Ro.start(s,plan([{w:0,id:'announce'},{w:3,id:'listening'}],{id:x.id}));go(s);const at=s.rollout.release,w=s.rollout.want;Ro.delay(s);assert.equal(s.rollout.release,at+2);assert.ok(s.rollout.want<w);assert.equal(x.prep.month,Math.floor(s.rollout.release/4));Ro.delay(s);assert.throws(()=>Ro.delay(s),/twice/);
  Ro.early(s);assert.equal(Ro.left(s),1);go(s);assert.equal(x.status,'released');
  const y=song(s);s.actionsLeft=7;Ro.start(s,plan([{w:0,id:'announce'}],{id:y.id}));go(s);const l=s.loyalty;Ro.cancel(s);assert.equal(y.status,'recorded');assert.equal(y.prep,undefined);assert.ok(s.loyalty<l);
  // The label or a rival can push it too.
  s.energy=100;s.actionsLeft=7;Ro.start(s,plan([{w:0,id:'announce'}],{id:y.id}));const was=s.rollout.release;y.prep.month++;go(s);assert.equal(s.rollout.release,was+4);
});

test('no money: the step doesn\'t happen, and nothing goes below zero',()=>{
  const s=career({cash:1000}),x=song(s);F.post(s,-900,'living');Ro.start(s,plan([{w:0,id:'announce'},{w:0,id:'video'}],{id:x.id}));go(s);assert.ok(s.rollout.steps.every(q=>q.missed));assert.ok(s.cash>=0);
});

test('a project that stopped being ready is a week late, not lost',()=>{
  const s=career(),p=project(s,6);Ro.start(s,{kind:'project',id:p.id,weeks:4,steps:[{w:0,id:'announce'}]});go(s,2);Art.Album.removeItem(s,p.id,0);go(s);assert.equal((s.albums??[]).length,0);assert.ok(s.rollout);Art.Album.addSong(s,p.id,song(s).id);go(s);assert.equal(s.albums.length,1);
});

test('a label pays for part of it',()=>{
  const s=career({year:1994});s.labels.rel.sterling.interest=80;const o=L.makeOffer(s,'sterling');s.labels.offers.push(o);K.sign(s,o.id,()=>.99);s.energy=100;s.actionsLeft=7;s.deal.marketing=300000;const x=song(s),cash=s.cash;Ro.start(s,plan([{w:0,id:'announce'},{w:0,id:'video'}],{id:x.id}));go(s);assert.equal(s.cash,cash);assert.ok(s.rollout.labelPaid>0);assert.equal(s.rollout.spent,0);
});

test('a surprise needs people listening and a year where word travels fast',()=>{
  const at=(year,fans)=>{const s=career({year,fans}),x=song(s);return Ro.surprise(s,'song',x.id);};
  const star=at(2024,5e6),small=at(2024,5e3),old=at(1986,5e6);assert.ok(star.power>.6&&star.push>.15);assert.ok(small.power<.15);assert.ok(old.fans<1&&old.push<0);
  const s=career({fans:5e6}),x=song(s),y=song(s);Ro.surpriseDrop(s,'song',x.id,()=>.9);assert.equal(x.status,'released');assert.ok(s.press.stories.some(q=>q.kind==='surprise'));assert.equal(s.rolling,undefined);assert.ok(Ro.surprise(s,'song',y.id).power<star.power*.5,'not twice');
  s.energy=100;s.actionsLeft=7;const p=project(s,7);Ro.surpriseDrop(s,'project',p.id,()=>.9);assert.equal(s.albums.length,1);
});

test('guards: a diss can\'t wait, one plan at a time, no two things for the same crowd in one week',()=>{
  const s=career(),x=song(s),d=song(s,{type:'diss',target:'crash'});assert.match(Ro.planBlocked(s,plan([{w:0,id:'announce'}],{id:d.id})),/can't wait/);assert.match(Ro.planBlocked(s,plan([{w:0,id:'social'},{w:0,id:'live'},{w:0,id:'clips'}],{id:x.id})),/plenty/);assert.match(Ro.planBlocked(s,plan([{w:0,id:'dvd'}],{id:x.id})),/isn't possible/);assert.match(Ro.planBlocked(s,plan([{w:4,id:'social'}],{id:x.id})),/after the release/);
  Ro.start(s,plan([{w:0,id:'announce'}],{id:x.id}));assert.match(Ro.planBlocked(s,plan([{w:0,id:'announce'}],{id:song(s).id})),/already rolling/);assert.equal(Rel.dueNow({...s,month:s.month+9}).length,0,'the rollout decides the day');
});

test('your marketing director fills a week you left empty',()=>{
  const s=career(),x=song(s);s.actionsLeft=7;T.hire(s,'marketing','camila-torres');s.energy=100;Ro.start(s,plan([{w:0,id:'announce'}],{id:x.id}));const p=T.proposals(s).find(q=>q.key.startsWith('rollout:'));assert.ok(p);const n=s.rollout.steps.length;T.approve(s,p.key);assert.equal(s.rollout.steps.length,n+1);
});

test('a rollout survives a save, and an old career simply has none',()=>{
  const s=career(),p=project(s);Ro.start(s,Ro.suggest(s,'project',p.id,6));go(s,2);const t=Codec.decode(Codec.encode(s));assert.equal(JSON.stringify(t),JSON.stringify(s));go(t,3);assert.equal(t.albums.length,1);
  const old=career();go(old,8);assert.equal(old.rollout??null,null);
});
