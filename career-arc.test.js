// What happens after the climb (docs/career-pressure.md): every problem is caused, warned about, and can be answered.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as Arc from './career-arc.js';
import * as Profile from './legacy-profile.js';
import * as K from './contracts.js';
import {DIFFICULTIES} from './difficulty.js';
import {freshBuild} from './model.js';
import {play} from './scripts/balance.mjs';

const career=(o={})=>C.startCareer({...freshBuild(),name:'Test'},{startYear:2024,...o});
const attributes={originality:50,experimentation:40,lyrical:50,commercial:50,emotional:50,replay:50};
let n=0;const song=(extra={})=>({id:++n,title:`Song ${n}`,type:'commercial',direction:'party-anthem',quality:75,critic:75,status:'released',releasedMonth:0,totalStreams:1e5,parts:{lyrics:75,hook:75,delivery:75,production:75,mix:75},beat:{producer:'tez'},musicReception:{genre:'trap',score:60},dna:{attributes:{...attributes}},...extra});
const put=(s,x)=>{x.releasedMonth=s.month;s.songs.push(x);s.stats.releases++;Arc.onRelease(s,x);return x;};
const has=(s,id)=>Arc.conditions(s).find(c=>c.id===id);

test('burnout comes from work without rest, warns first, costs quality, and a week off helps',()=>{
  const s=career();for(let m=0;m<4;m++){s.arc.load=16;Arc.monthly(s);s.month++;}
  assert.equal(has(s,'burnout').at,'watch');assert.equal(Arc.worn(s),0,'a warning costs nothing');
  for(let m=0;m<4;m++){s.arc.load=16;Arc.monthly(s);s.month++;}
  assert.equal(has(s,'burnout').at,'now');assert.ok(Arc.worn(s)>=3);
  const before=s.arc.strain;s.actionsLeft=7;Arc.takeBreak(s);assert.ok(s.arc.strain<=before-20);assert.equal(s.actionsLeft,0);assert.ok(Arc.breakBlocked(s));
});
test('working at a steady pace never burns anyone out',()=>{const s=career();for(let m=0;m<60;m++){s.arc.load=Arc.PACE;Arc.monthly(s);}assert.equal(s.arc.strain,0);});

test('the same record over and over tires people; a varied run does not',()=>{
  const same=career(),varied=career();const types=['commercial','lyrical','storytelling','experimental'],dirs=['party-anthem','timeless-classic','personal-statement','experimental-record'],genres=['trap','boombap','soul','electro'];
  for(let i=0;i<12;i++){same.month=varied.month=i*3;put(same,song());
    put(varied,song({type:types[i%4],direction:dirs[i%4],musicReception:{genre:genres[i%4],score:60},beat:{producer:`p${i%4}`},dna:{attributes:{...attributes,lyrical:30+i%4*20,commercial:80-i%4*18,experimentation:20+i%4*22}}}));}
  assert.equal(has(same,'fatigue').at,'now');assert.equal(has(varied,'fatigue'),undefined);assert.ok(Arc.interest(same)<Arc.interest(varied)&&Arc.reach(same)<Arc.reach(varied));
  for(let i=0;i<6;i++){same.month+=3;put(same,song({type:types[1+i%3],direction:dirs[1+i%3],musicReception:{genre:genres[1+i%3],score:60}}));}
  assert.notEqual(has(same,'fatigue')?.at,'now','a change of direction answers it');
});

test('a moment passes, and a new direction that lands brings it back',()=>{
  const s=career();s.fans=5e5;s.stats.peakFans=5e5;s.loyalty=60;
  for(let m=0;m<150;m++){s.month=m;if(m%4===0)put(s,song({critic:66,quality:66,direction:`d${m%5}`,type:['commercial','lyrical','storytelling'][m%3]}));Arc.monthly(s);}
  assert.equal(has(s,'decline').at,'now');assert.ok(s.fans<5e5,'people drift off');assert.ok(s.arc.low!=null);
  const fans=s.fans;Arc.onReinvent(s,{genre:'soul'});assert.ok(has(s,'bet'));
  for(let i=0;i<Arc.BET_RELEASES;i++){s.month+=3;put(s,song({quality:92,critic:92,musicReception:{genre:'soul',score:85}}));}
  assert.equal(s.arc.bet.status,'connected');for(let m=0;m<12;m++){s.month++;if(m%4===0)put(s,song({quality:90,critic:90,musicReception:{genre:'soul',score:80}}));Arc.monthly(s);}
  assert.equal(s.arc.resurgences,1);assert.ok(!has(s,'decline')&&fans>0);
});
test('a new direction can fail, says what it needed, and one strong record can turn it around',()=>{
  const s=career();s.fans=1e5;s.loyalty=80;Arc.onReinvent(s,{genre:'soul'});assert.match(has(s,'bet').why,/average about \d+/);
  for(let i=0;i<3;i++){s.month++;put(s,song({quality:45,critic:45}));}
  assert.equal(s.arc.bet.status,'failed');assert.equal(s.fans,96000);assert.match(has(s,'failed').todo,/turn it around/);
  s.month+=2;put(s,song({quality:95,critic:95,musicReception:{genre:'soul',score:90}}));assert.equal(s.arc.bet.status,'turned');assert.equal(has(s,'failed'),undefined);
});
test('money leaks when nobody watches it, and going through the books stops it',()=>{
  const s=career();s.cash=1e6;for(let m=0;m<30;m++){Arc.monthly(s,{income:20000});s.month++;}
  assert.equal(has(s,'money').at,'now');assert.ok(s.arc.lost>0);s.actionsLeft=7;Arc.reviewBooks(s);assert.equal(s.arc.leak,0);assert.equal(has(s,'money'),undefined);assert.ok(Arc.booksBlocked(s));
});
test('every condition explains itself and says what helps',()=>{
  const s=career();Object.assign(s.arc,{strain:80,fatigue:80,moment:20,leak:.3});s.songs.push(song());const list=Arc.conditions(s);
  assert.deepEqual(new Set(list.map(c=>c.id)),new Set(['burnout','fatigue','decline','money']));assert.ok(list.every(c=>c.at==='now'&&c.why.length>20&&c.todo.length>10));
});

test('difficulty changes money, growth and negotiation; an old career is normal',()=>{
  const by=Object.keys(DIFFICULTIES).map(d=>career({difficulty:d}));
  for(const f of [s=>s.cash,Arc.reach,s=>-Arc.bar(s),s=>-C.livingCost(s),C.brokeLimit]){const v=by.map(f);for(let i=1;i<4;i++)assert.ok(v[i]<v[i-1],`${f} ${v}`);}
  const old=career();delete old.difficulty;delete old.arc;assert.equal(C.brokeLimit(old),6);assert.equal(C.livingCost(old),C.LIVING_COST);assert.equal(career({difficulty:'nonsense'}).difficulty,'normal');
  old.month=300;Arc.ensure(old);assert.equal(old.arc.renewed,300);assert.ok(old.arc.moment>60,'a loaded career starts its story today, not twenty years ago');
});

test('six kinds of greatness: an experimental artist can be influential without selling, a star can sell without it',()=>{
  const make=()=>{const s=career();s.month=180;for(let i=0;i<40;i++)s.songs.push(song());s.stats.releaseYears=Array.from({length:15},(_,i)=>i);return s;};
  const inn=make();for(const x of inn.songs){x.dna.attributes={...attributes,originality:92,experimentation:92};x.critic=88;}inn.stats.peakFans=6e5;inn.fans=6e5;inn.stats.peakRespect=95;inn.stats.earnings=3e6;
  for(let i=0;i<60;i++)inn.musicWorld.contributions.push({songId:i,year:2024,signature:`s${i}`});inn.artistry??={};inn.artistry.influence=['a','b','c','d','e'].map(to=>({from:'player',to}));inn.songs.slice(0,12).forEach(x=>{x.legacyRecord={status:'influential'};});
  const star=make();star.stats.peakFans=9e7;star.fans=9e7;star.stats.lifetimeStreams=3e10;star.stats.breakouts=14;star.stats.earnings=2e8;star.stats.peakRespect=70;
  const I=C.legacy(inn),S=C.legacy(star);
  assert.equal(I.path,'innovator',JSON.stringify([I.dimensions,I.paths]));assert.equal(S.path,'superstar');assert.ok(I.dimensions.influence>S.dimensions.influence+25);assert.ok(S.dimensions.commercial>I.dimensions.commercial+25);
  assert.ok(I.dimensions.commercial<65&&I.paths[0].score>=78,'greatness without sales');assert.equal(Profile.DIMENSIONS.length,6);
});
test('twenty years alone is not greatness: ignoring every warning ends smaller than acting on them',()=>{
  // Three careers: whether a slump shows, or the last years still draw a crowd, varies from one to the next.
  const pairs=[1,3,4].map(run=>[play('diss',run,{years:14,effort:.7}),play('diss',run,{years:14,effort:.7,careful:false})]);
  for(const [on,off] of pairs){assert.ok(on.peak>off.fans);assert.ok(on.greatest>off.greatest&&on.money>off.money);assert.ok(off.greatest<78);}
  assert.ok(pairs.filter(([on,off])=>off.months.decline>0||off.slump<on.slump).length>=2,'and most of them fade');
});
