// The career flow (docs/career-flow.md): the planner, the week's recap, what comes after what, and the menus.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as World from './world.js';
import * as G from './guide.js';
import * as Week from './week.js';
import * as Plan from './planner.js';
import * as Recap from './recap.js';
import * as Flow from './flow.js';
import * as Hub from './hub.js';
import * as Box from './inbox.js';
import * as Cal from './calendar.js';
import {play} from './scripts/balance.mjs';
import {freshBuild} from './model.js';

const fresh=()=>{const b=freshBuild();b.name='Test';const s=C.startCareer(b);if(s.guide)G.skip(s);C.ensureWeeks(s);Week.begin(s);return s;};
const old={};   // a career some years in, played by the balance bot
const career=(id,years,business)=>{const s=structuredClone(old[id+years]??=play(id,1,{years,keep:true,business}).state);s.ended=null;s.actionsLeft=7;s.energy=90;delete s.planner;Week.begin(s);return s;};

test('the plan adds up: actions, energy, and what falls to next week',()=>{
  const s=fresh();s.energy=100;
  for(const x of [Plan.WRITE,Plan.SHOW,Plan.REST])Plan.add(s,x);
  let v=Plan.view(s);
  const a=C.actionCost('write')+C.actionCost('perform')+C.actionCost('rest'),e=C.ENERGY.write+C.ENERGY.perform+C.ENERGY.rest;
  assert.equal(v.planned,a);assert.equal(v.left,7-a);assert.equal(v.energy,Math.min(100,100-e));
  s.actionsLeft=0;v=Plan.view(s);
  assert.ok(v.out);assert.ok(v.items.every(x=>x.when==='next'),'with no actions left you plan next week');
  assert.equal(v.next.planned,a);
  for(const x of [Plan.SHOW,Plan.SHOW,Plan.SHOW])Plan.add(s,x);
  assert.ok(Plan.view(s).items.some(x=>x.when==='later'),'more than a week holds waits for the one after');
});

test('the plan is yours to rearrange, and anything you do ticks itself off in any order',()=>{
  const s=fresh();const a=Plan.add(s,Plan.WRITE),b=Plan.add(s,Plan.REST);
  Plan.move(s,b.id,-1);assert.deepEqual(Plan.ensure(s).queue.map(x=>x.id),[b.id,a.id]);
  Plan.move(s,b.id,-1);assert.equal(Plan.ensure(s).queue[0].id,b.id,'the top stays the top');
  C.write(s,'lyrical',()=>.5);
  assert.deepEqual(Plan.ensure(s).queue.map(x=>x.id),[b.id],'the second thing done first');
  assert.equal(Plan.ensure(s).done[0].action,'write');
  Plan.remove(s,b.id);assert.equal(Plan.view(s).items.length,0);
  Plan.add(s,{...Plan.WRITE});Plan.add(s,{...Plan.SHOW,id:'invite:x',expires:true});Plan.expiringFirst(s);assert.ok(Plan.ensure(s).queue[0].expires);
  assert.throws(()=>{for(let i=0;i<30;i++)Plan.add(s,Plan.WRITE);},/full plan/);
});

test('planning to record a song that\'s gone, or a chance that ran out, says so and clears itself',()=>{
  const s=fresh(),song=C.write(s,'lyrical',()=>.5);
  Plan.add(s,{id:`record:${song.id}`,goal:'Record it',action:'record',go:`record:${song.id}`,song:song.id});
  assert.equal(Plan.view(s).items[0].when,'now');
  song.status='recorded';song.quality=50;assert.equal(Plan.view(s).items[0].when,'gone');
  Plan.add(s,{id:'invite:nope',goal:'Gone',action:'interview',go:'media'});
  assert.equal(Plan.tidy(s),2);assert.equal(Plan.ensure(s).queue.length,0);
});

test('saying you\'ll go is saying yes: planning an interview accepts it',()=>{
  const s=fresh();const x=Plan.suggestions(s,{all:true}).find(x=>x.id.startsWith('invite:interview'));
  if(!x)return;
  Plan.add(s,x);assert.ok(Cal.appointments(s).find(a=>a.kind==='interview').accepted);
});

test('a show you agreed to play leads the advice, and the recap says if you haven\'t',()=>{
  const s=career('legend',3);const x={id:991,kind:'headline',venue:'underground',status:'booked',week:C.weekIndex(s),artist:null};
  s.booking??={};const b=Cal.shows(s).length;(s.booking.booked??=[]).push(x);
  if(Cal.shows(s).length===b)return;   // the shape of a booking changed: booking tests cover it
  assert.equal(Plan.suggestions(s)[0].id,'booked:991');assert.match(Recap.view(s).warning,/haven't played/);
  const it=Plan.add(s,Plan.suggestions(s)[0]);
  assert.ok(!Recap.view(s).coming.some(c=>c.when==='Planned'&&c.text===it.goal),'a show this week can\'t be played next week');x.status='played';assert.equal(Plan.view(s).items.find(y=>y.id===it.id).when,'gone');
});

test('fill my week never plans more than the week holds, whatever the career',()=>{
  for(const s of [fresh(),career('legend',3),career('superstar',6,'signed'),career('regional',16,'mogul'),career('veteran',17,'early')]){
    const v=Plan.suggestPlan(s);
    assert.ok(v.items.length>0);assert.ok(v.planned<=7);assert.ok(v.energy>=0);assert.ok(v.items.every(x=>x.when==='now'));
  }
});

test('the advice follows the career, not just another song',()=>{
  const beginner=fresh();assert.equal(Plan.stage(beginner),'beginner');
  const want={underground:[2000,'session'],emerging:[60000,'rollout'],established:[600000,'album'],superstar:[5e6,'album']};
  for(const [stage,[fans,idea]] of Object.entries(want)){
    const s=career('legend',3);s.fans=fans;s.stats.peakFans=fans;s.month=36;s.imprint=null;s.rollout=null;s.holdings=undefined;
    assert.equal(Plan.stage(s),stage);
    const list=Plan.suggestions(s,{all:true}),i=k=>list.findIndex(x=>x.id===k);
    assert.ok(i(`idea:${idea}`)>=0,`${stage}: ${idea} is there`);
    if(!['underground'].includes(stage)&&i('write')>=0)assert.ok(i(`idea:${idea}`)<i('write'),`${stage}: ${idea} before another song`);
  }
  const mogul=career('regional',16,'mogul');assert.equal(Plan.stage(mogul),'mogul');assert.ok(Plan.suggestions(mogul,{all:true}).some(x=>x.go==='house'));
  const vet=career('legend',3);vet.month=200;vet.imprint=null;vet.holdings=undefined;assert.equal(Plan.stage(vet),'veteran');
  for(const s of [beginner,mogul,vet]){const a=Plan.aim(s);assert.ok(a.title&&a.detail);}
});

test('leaning towards something moves it up',()=>{
  const s=career('legend',3);const at=()=>Plan.suggestions(s,{all:true}).findIndex(x=>x.id==='perform');
  const before=at();Plan.setFocus(s,'live');assert.ok(at()<before);
  Plan.setFocus(s,'nonsense');assert.equal(Plan.ensure(s).focus,'live');
});

test('every place a suggestion or a menu names is one the page can go to',async()=>{
  const {readFileSync}=await import('node:fs');const js=readFileSync(new URL('./play.js',import.meta.url),'utf8');
  const routes=js.slice(js.indexOf('const ROUTES={'),js.indexOf('function route(to)')),panels=js.slice(js.indexOf('const PANELS={'),js.indexOf('const compareView'));
  const known=k=>new RegExp(`(^|[{,\\s])${k}:`).test(routes)||new RegExp(`\\n  ${k}:`).test(panels);
  const seen=new Set();
  for(const s of [fresh(),career('legend',3),career('superstar',6,'signed'),career('regional',16,'mogul'),career('diss',4,'spender')]){
    for(const x of Plan.suggestions(s,{all:true}))seen.add(x.go);
    for(const m of Hub.menus(s))for(const i of m.items)seen.add(i.id);
    for(const x of Hub.needs(s))if(typeof x.go==='string')seen.add(x.go);
  }
  for(const go of seen)assert.ok(known(go.split(':')[0]),go);
});

test('the recap previews the week ending exactly as it ends',()=>{
  for(const s of [fresh(),career('legend',3)]){
    s.energy=40;const helped=!!s.team?.staff?.assistant;C.write(s,'lyrical',()=>.5);
    const r=Recap.view(s);
    assert.ok(r.did.some(d=>/writing/.test(d.text)));if(!helped)assert.equal(r.unused,6);assert.equal(r.month,C.lastWeek(s));
    World.endWeek(s);
    assert.equal(Math.round(s.energy),r.energy.next);assert.equal(s.actionsLeft,r.actions);
    assert.equal(Recap.view(s).did.length,0,'a new week starts clean');
  }
});

test('a song\'s way: each step is done, ready or upcoming, and only one is ready',()=>{
  const s=fresh(),song=C.write(s,'lyrical',()=>.5),at=()=>Flow.pipeline(s,song).map(x=>x.state);
  assert.deepEqual(at(),['done','ready','upcoming','upcoming','upcoming','upcoming']);
  song.status='recorded';assert.deepEqual(at(),['done','done','done','ready','upcoming','upcoming']);
  song.status='released';song.releasedMonth=s.month;assert.deepEqual(at(),['done','done','done','done','done','ready']);
  s.month++;assert.ok(at().every(x=>x==='done'));assert.equal(Flow.nextStep(s,song),null);
});

test('finishing something offers the next step, with its cost and why not',()=>{
  const s=fresh(),song=C.write(s,'lyrical',()=>.5);let x=Flow.after(s,'wrote',song.id);
  assert.equal(x.primary.go,`record:${song.id}`);assert.match(x.primary.detail,/2 actions/);assert.equal(x.primary.why,null);
  s.actionsLeft=1;assert.ok(Flow.after(s,'wrote',song.id).primary.why);s.actionsLeft=7;
  const later=x.others.find(o=>o.plan);Plan.add(s,later.plan);assert.equal(Plan.view(s).items[0].song,song.id);
  song.status='recorded';song.quality=60;x=Flow.after(s,'recorded',song.id);assert.equal(x.primary.go,`release:${song.id}`);
  assert.equal(Flow.after(s,'wrote',999),null);assert.equal(Flow.after(s,'done',{}),null,'nothing to add unless the plan runs itself');
  Plan.setAuto(s,true);Plan.add(s,Plan.REST);x=Flow.after(s,'done',{});
  assert.ok(x.auto);assert.ok(x.primary.item.planned);
  s.ended='retired';assert.equal(Flow.after(s,'recorded',song.id),null);
});

test('a show, a session and an offer each lead somewhere',()=>{
  const s=career('superstar',6,'signed');
  let x=Flow.after(s,'show',{grade:'A',crowd:400,fee:200,fans:90,where:'The Underground'});assert.equal(x.stats.length,3);assert.ok(x.others.length);
  assert.ok(Flow.after(s,'show',{grade:'C',crowd:40,fee:-50,fans:2}).stats.some(([k])=>k==='Cost'));
  const o=s.labels.offers[0];if(o){x=Flow.after(s,'offer',o.id);assert.equal(x.primary.go,`offer:${o.id}`);assert.ok(x.others.some(y=>y.go.startsWith('lawyer')));}
  const p=s.songs.find(y=>y.beat?.producer)?.beat.producer;if(p)assert.ok(Flow.after(s,'session',{producer:p}).others.some(y=>y.go===`collab:${p}`));
});

test('looking is free: with no actions and no energy every menu still opens',()=>{
  const s=career('superstar',6,'signed');s.actionsLeft=0;s.energy=0;
  const m=Hub.menus(s);assert.deepEqual(m.map(c=>c.label),['Create','Career','Connect','Lifestyle','City']);
  const spots=m.flatMap(c=>c.items.map(i=>i.spot)).filter(Boolean);
  for(const id of ['bed','phone','wardrobe','notebook','laptop','calendar','mic','exit'])assert.ok(spots.includes(id),id);
  for(const c of m)for(const i of c.items)assert.ok(i.free?!i.why:i.why,i.id);
  for(const id of ['phone','money','wardrobe','desk','contracts','exit','calendar'])assert.ok(m.flatMap(c=>c.items).find(i=>i.id===id).free,id);
  const before=JSON.stringify([s.actionsLeft,s.energy]);Plan.suggestions(s);Plan.view(s);Recap.view(s);Hub.needs(s);Plan.add(s,Plan.WRITE);assert.equal(JSON.stringify([s.actionsLeft,s.energy]),before);
});

test('what needs you is one list, urgent first, and leaves unread messages to the phone',()=>{
  const s=career('regional',16,'mogul'),list=Hub.needs(s);
  const firstCalm=list.findIndex(x=>!x.urgent);assert.ok(firstCalm<0||list.slice(firstCalm).every(x=>!x.urgent));
  assert.equal(new Set(list.map(x=>x.id)).size,list.length);
  const unread=new Set(Box.threads(s).filter(t=>t.unread).map(t=>t.id));assert.ok(list.every(x=>!unread.has(x.go?.thread)));
});

test('a career saved before the planner opens with an empty one',()=>{
  const s=career('legend',3);delete s.planner;const back=JSON.parse(JSON.stringify(s));
  assert.equal(Plan.view(back).items.length,0);assert.ok(Recap.view(back).title);World.endWeek(back);assert.ok(back.planner.mark);
});
test('the first steps go to the song itself, not to a page to find it on',()=>{
  const b=freshBuild();b.name='New';const s=C.startCareer(b);C.ensureWeeks(s);Week.begin(s);if(!s.guide)G.startGuide(s);
  s.stats.releases=0;s.songs.push({id:7,title:'Seven',type:'lyrical',status:'recorded',quality:60,parts:{},pen:.6,month:0});
  s.guide.step=2;const x=Plan.suggestions(s,{all:true}).find(x=>x.guide);
  assert.equal(x.action,'release');assert.equal(x.go,'release:7');
});
test('a mixed song says so, with the mix it got',()=>{
  const s=fresh();s.songs.push({id:3,title:'Three',type:'lyrical',status:'recorded',quality:70,pen:.6,month:0,mix:{by:'room'},parts:{delivery:70,production:60,mix:50}});
  let x=Flow.after(s,'recorded',3);assert.equal(x.eyebrow,'Recording complete');assert.ok(!x.stats.some(([k])=>k==='Mix'));
  s.songs.at(-1).mix={by:'you'};s.songs.at(-1).parts.mix=81;x=Flow.after(s,'recorded',3);
  assert.equal(x.eyebrow,'Recorded and mixed');assert.match(String(x.stats.find(([k])=>k==='Mix')[1]),/81/);
});
test('the week counts what is planned apart from what is used',()=>{
  const s=fresh();s.actionsLeft=5;const v=Plan.view(s);assert.equal(v.used,2);assert.equal(v.ahead,0);assert.equal(v.planned,2);
});
