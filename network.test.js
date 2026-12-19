// Phase 7.6 slice 2 (section 17C): the ties between people, how word of you spreads, the year's speed, and the
// industry's own fallings-out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as World from './world.js';
import * as V from './voice.js';
import * as Ind from './industry.js';
import * as Net from './network.js';
import * as K from './contracts.js';

const career=(era='2020s',id='nova')=>{const b=freshBuild();b.era=era;b.name='Nova Kane';const s=C.startCareer(b);s.artistId=id;R.ensure(s);L.ensure(s);return s;};
const tie=(s,a,b)=>Net.ties(s).find(t=>t.key===Net.key(a,b));

test('every tie joins people, labels or artists the game knows, with a kind and a strength',()=>{
  const s=career();
  for(const t of Net.ties(s)){
    assert.ok(Net.node(t.a)&&Net.node(t.b),t.key);
    assert.ok(Net.KINDS[t.kind],t.kind);
    assert.ok(t.strength>0&&t.strength<=1,t.key);
  }
  for(const o of Net.ORGS){assert.ok(Ind.person(o.head),`${o.id} has a head`);if(o.logo)assert.ok(fs.existsSync(o.logo),o.logo);}
  for(const k of Object.values(Net.KINDS))assert.ok(fs.existsSync(`assets/ui/rel/${k.icon}.webp`),k.icon);
  assert.equal(tie(s,'naomi-cross','victor-sterling').kind,'colleague','people at one label work together');
  assert.ok(Net.ties(s).some(t=>t.a==='artist:rico-v'&&t.b==='label:sterling'&&t.kind==='signed-to'),'signings come from the rosters');
  assert.equal(tie(s,'curtis-walker','marcellus-graves').kind,'owes');
  assert.ok(!Net.knownTie(s,tie(s,'curtis-walker','marcellus-graves')),'what Curtis owes Titan is private');
  assert.ok(Net.knownTie(s,tie(s,'marcellus-graves','darius-baptiste')),'their rivalry is public');
});

test('beef with Big Bank cools Metro District on you; the independent-minded barely move; his rival warms up',()=>{
  const s=career();
  s.fans=0;s.hype=0;s.respect=0;s.beats={owned:[],rel:{tez:0,otis:0,metro:40},bought:[],nextId:1};
  const before=id=>Ind.rel(s,id);
  const metro=before('metro').trust,titan=before('marcellus-graves').trust,voss=before('ray-voss').trust;
  Ind.change(s,'darius-baptiste',{trust:-20,resentment:30},'You called him out.');
  const ripples=Net.weekly(s);
  assert.ok(Ind.rel(s,'metro').trust<metro,'his producer hears about it');
  assert.ok(Ind.rel(s,'metro').resentment>0);
  assert.ok(Ind.rel(s,'ray-voss').trust<voss,'his ally too');
  assert.ok(Ind.rel(s,'marcellus-graves').trust>titan,'the enemy of my enemy');
  assert.ok(Ind.rel(s,'marcellus-graves').trust-titan<metro-Ind.rel(s,'metro').trust,'rivals take the other side more weakly');
  assert.ok(ripples.every(r=>r.step<=Net.STEPS),'two steps at most');
  assert.ok(!ripples.some(r=>r.id==='darius-baptiste'),'it never comes back to him');
  assert.equal(Ind.ensure(s).outbox.length,0);
  // The same falling-out when Metro already rates your records: the share is cut by what they think on their own.
  const t=career();t.fans=0;t.hype=0;t.respect=0;
  t.beats={owned:[],rel:{tez:0,otis:0,metro:75},bought:[],nextId:1};
  const m=Ind.rel(t,'metro').trust;
  Ind.change(t,'darius-baptiste',{trust:-20,resentment:30});Net.weekly(t);
  assert.ok(m-Ind.rel(t,'metro').trust<metro-Ind.rel(s,'metro').trust,'respect for your music makes them their own judge');
});

test('word weakens at each step and nobody inherits every rivalry',()=>{
  const s=career();s.fans=0;s.hype=0;s.respect=0;
  Ind.change(s,'darius-baptiste',{trust:-30});
  const r=Net.weekly(s);
  const first=r.filter(x=>x.step===1),second=r.filter(x=>x.step===2);
  assert.ok(first.length&&second.length,'it reaches friends of friends');
  const mx=l=>Math.max(...l.map(x=>Math.abs(x.delta.trust??0)));
  assert.ok(mx(second)<mx(first));
  const touched=new Set(r.map(x=>x.id));
  assert.ok(touched.size<Ind.PEOPLE.length-3,'most of the industry never hears of it');
  assert.ok(!touched.has('tez'),'Tez is three steps away');
  // Small things don't travel at all.
  const t=career();Ind.change(t,'darius-baptiste',{trust:-1});assert.deepEqual(Net.weekly(t),[]);
});

test('news travels at the speed of the year',()=>{
  const at=(era)=>{const s=career(era);s.fans=0;s.hype=0;s.respect=0;Ind.change(s,'darius-baptiste',{trust:-20});return s;};
  const now=at('2020s');assert.ok(Net.weekly(now).length,'from 2012: the same week');
  const blogs=at('2000s');
  assert.deepEqual(Net.weekly(blogs),[],'2004–2011: not yet');
  assert.ok(Net.weekly(blogs).length,'within the week');
  const print=at('1990s');
  for(let w=0;w<C.WEEKS_PER_MONTH-1;w++){assert.deepEqual(Net.weekly(print),[],`week ${w}: print hasn't come out`);C.endWeek(print);}
  assert.ok(C.lastWeek(print));assert.ok(Net.weekly(print).length,'the month\'s end');
});

test('a ripple between people you know shows you the tie, and their card says what they heard',()=>{
  const s=career();s.fans=0;s.hype=0;s.respect=0;
  Ind.know(s,'curtis-walker');Ind.know(s,'marcellus-graves');
  const k=Net.key('curtis-walker','marcellus-graves');
  Ind.change(s,'marcellus-graves',{trust:-25,resentment:20});Net.weekly(s);
  assert.ok(Net.ensure(s).revealed.includes(k),'now you know Curtis owes Titan');
  assert.match(Ind.seen(s,'curtis-walker')[0].text,/Titan/);
  assert.ok(!Ind.ensure(s).known.includes('ray-voss'),'word reaching someone doesn\'t mean you\'ve met');
});

test('the industry has relationships of its own: ties drift, friends fall out, rivals make peace, in the year\'s words',()=>{
  const s=career('1990s');
  let fallout=null,peace=null,moved=0;
  for(let m=0;m<240&&!(fallout&&peace);m++){
    s.month=m;const r=Net.monthly(s);if(!r)continue;moved++;
    if(r.what==='fallout')fallout=r;if(r.what==='peace')peace=r;
  }
  assert.ok(moved>20&&moved<200,'some months, not every month');
  assert.ok(fallout&&peace,'both happen over twenty years');
  assert.equal(tie(s,fallout.a,fallout.b).kind!=='colleague',true);
  for(const n of Net.recent(s)){
    const y=s.startYear+Math.floor(n.month/12);
    assert.deepEqual(V.anachronisms(n.text,y),[],n.text);
  }
  assert.equal(Net.channel(1994),'In the magazines');assert.equal(Net.channel(2024),'On the feed');
  // Deterministic per career and month, and it leaves the game's own dice alone.
  const a=career('1990s','x'),b=career('1990s','x');a.month=b.month=7;assert.deepEqual(Net.monthly(a),Net.monthly(b));
});

test('disputes list the public rivalries; label business moves the heads and the word spreads',()=>{
  const s=career();
  const d=Net.disputes(s).map(t=>t.key);
  assert.ok(d.includes(Net.key('marcellus-graves','darius-baptiste')));
  assert.ok(!Net.disputes(s).some(t=>!Net.knownTie(s,t)));
  assert.equal(Ind.head('sterling'),'victoria-sterling','Victoria runs the meetings');assert.equal(Ind.head('iron-crown'),'marcellus-graves');
  // Turning down an offer stings the head and their staff hear about it.
  L.ensure(s);s.labels.offers=[{id:1,label:'sterling',type:'traditional',terms:{},neg:{patience:3}}];
  K.decline(s,1);
  assert.ok(Ind.rel(s,'victoria-sterling').resentment>0,'Victoria remembers');
  assert.match(Ind.seen(s,'victoria-sterling')[0].text,/turned down/);
});

test('the week spreads what happened; old saves load',()=>{
  const s=career();s.fans=0;s.hype=0;s.respect=0;
  Ind.change(s,'darius-baptiste',{trust:-20});
  World.endWeek(s,()=>.5);
  assert.equal(Ind.ensure(s).outbox.length,0);
  assert.ok(Ind.rel(s,'metro').resentment>=0&&Ind.ensure(s).adj.metro,'it went round in the week');
  const old=career();delete old.network;delete old.industry;
  assert.doesNotThrow(()=>{World.endWeek(old,()=>.5);Net.disputes(old);Net.visible(old,'leon-mercer');});
});
