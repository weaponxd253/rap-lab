import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as W from './wardrobe.js';
import * as F from './fashion.js';
import * as S from './shops.js';
import * as Img from './image.js';
import * as Spon from './sponsors.js';
import * as Biz from './business.js';
import {freshBuild} from './model.js';
const career=(year=2004,o={},id='fashion')=>{const s=C.startCareer(freshBuild(),{artistId:id,startYear:year,difficulty:'normal'});Object.assign(s,{cash:50000,fans:2e5,respect:60,month:6},o);if(o.scene)s.build.scene=o.scene;Img.ensure(s);Spon.audience(s);return s;};
const dress=(s,ids,occ='everyday')=>{let o=W.starting(s);for(const id of ids){if(W.hatBlocked(s,id))continue;if(!W.owns(s,id))W.receive(s,id);o=W.withItem(o,id);}W.wear(s,o,occ);return o;};
const live=(s,n,each)=>{for(let i=0;i<n;i++){each?.(i);F.appear(s,'performance');F.appear(s,'media');s.month++;F.monthly(s);}return s;};

test('a career that never opens the wardrobe has no fashion at all, and looking makes none',()=>{
  const s=career();const before=JSON.stringify(s);F.view(s);F.trends(s);F.weekBlocked(s);F.scores(s);assert.equal(F.appear(s,'performance'),null);assert.equal(F.monthly(s),null);assert.equal(F.prestige(s),0);assert.equal(JSON.stringify(s),before);
});
test('clothes move your image, never your talent, and cheap and dear both get there',()=>{
  const cheap=career(1996),dear=career(2017,{fans:2e6}),skill=JSON.stringify(cheap.build.attributes??cheap.build.stats);
  dress(cheap,['baggy-denim','wheat-shoe'].filter(W.item));dress(dear,['satin-bomber','tailored-jogger','lux-runner','curb-chain']);live(cheap,30);live(dear,30);
  assert.equal(F.view(cheap).identity.id,'streetwear');assert.equal(F.view(dear).identity.id,'luxury');assert.ok(F.prestige(cheap)>=60);assert.equal(JSON.stringify(cheap.build.attributes??cheap.build.stats),skill);
  for(const x of Object.values(F.IDENTITIES))assert.ok(Math.abs(Object.values(x.moves).reduce((a,b)=>a+b,0)-.6)<1e-9);
  for(const v of Object.values(cheap.fashion.metrics))assert.ok(v>=0&&v<=100);
});
test('each of the nine images can be reached by dressing and living that way',()=>{
  const songs=type=>Array.from({length:10},()=>({status:'released',type})),got={};
  const go=(id,s,n=30,each)=>{live(s,n,each);got[id]=F.view(s).identity?.id;};
  let s=career(1994,{respect:90,fans:20000});s.songs=songs('lyrical');s.build.look='flannel';dress(s,['canvas']);Img.shift(s,{street:60});go('traditionalist',s);
  s=career(1996);dress(s,['baggy-denim']);go('streetwear',s);s=career(2017,{fans:2e6});dress(s,['satin-bomber','tailored-jogger','lux-runner','curb-chain']);go('luxury',s);
  s=career(2016);dress(s,['suede-zip','rope-chain','court-white']);go('vintage',s);s=career(2012,{fans:3e4});dress(s,['chambray','slim-denim','silver-fine']);go('minimalist',s);
  s=career(2012);Img.shift(s,{industry:80});dress(s,['cashmere-over','dress-trouser','polished']);go('mogul',s);
  s=career(2012,{fans:3e6,respect:80});dress(s,['quilted','colour-pop','slim-denim']);go('trendsetter',s);
  s=career(2017,{fans:3e4,respect:40});s.songs=songs('experimental');const bold=W.ITEMS.filter(x=>x.price&&x.from<=2017&&x.reads.bold>=3&&['top','shoes','legs'].includes(x.kind)&&x.reads.luxury<4);
  go('experimental',s,36,i=>dress(s,['top','legs','shoes'].map(k=>{const l=bold.filter(x=>x.kind===k);return l[i%l.length]?.id;}).filter(Boolean)));
  s=career(1996,{scene:'New York',fans:3e4});const ny=W.ITEMS.filter(x=>x.brand==='Corner Stitch'&&x.from<=1996&&!W.HELD[x.id]);dress(s,[...new Map(ny.map(x=>[x.kind,x.id])).values()]);Img.shift(s,{street:50});s.musicWorld.markets['new-york'].rating=85;go('regional',s);
  assert.deepEqual(got,Object.fromEntries(Object.keys(got).map(k=>[k,k])));assert.equal(Object.keys(got).length,9);
});
test('trends hold for six months, come from their time, and differ between careers',()=>{
  const seen=new Set();for(let y=1984;y<=2028;y+=2){const s=career(y,{month:0},`t${y}`),t=F.trends(s);s.month=5;assert.deepEqual(F.trends(s),t);assert.ok(t.piece.from<=y&&W.READS[t.read]&&W.COLOURS[t.colour]);if(t.back){assert.ok(t.back.to+W.VINTAGE<=y);assert.ok(F.demand(s,t.back.id)>1);}seen.add(t.piece.id);}
  assert.ok(seen.size>8);const a=career(2004,{scene:'New York'}),b=career(2004,{scene:'Atlanta'});assert.notEqual(F.tastes(a)[0].read,F.tastes(b)[0].read);
});
test('a signature is one piece worn for months, whatever it cost, and 1984\'s chain still counts in 2026',()=>{
  const s=career(1984,{month:3});s.build.look='beanie';dress(s,['rope-chain']);live(s,8);assert.equal(F.signature(s).item.id,'rope-chain');
  s.month=(2026-1984)*12;live(s,2);assert.equal(F.signature(s).item.id,'rope-chain');assert.ok(W.outfit(s).chain);
});
test('an outfit that suits the moment helps; one that doesn\'t costs nothing by itself',()=>{
  const s=career(2012);dress(s,['cashmere-over','dress-trouser','polished'],'business');const i=s.image.industry;const a=F.appear(s,'business');assert.ok(a.score>=4.5);assert.ok(s.image.industry>i);
  const t=career(2012);dress(t,['start-hoodie']);const j=JSON.stringify(t.image);assert.ok(F.appear(t,'business').score<4.5);assert.equal(JSON.stringify(t.image),j);
});
test('events come one at a time, wait for you, answer themselves, and never pile up',()=>{
  const kinds=new Set();for(let k=0;k<14;k++){const s=career(1996,{month:30},`e${k}`);dress(s,['baggy-denim','rope-chain']);if(k%3===0)dress(s,['quilted','bright-runner','heirloom'],'performance');if(k%3===1)dress(s,['fine-tee','start-slim'],'media');
    live(s,60,()=>{const e=F.ask(s);if(e){assert.ok(e.title&&e.text&&e.options.length>=2);assert.ok(Biz.open(s).some(x=>x.id===`fashion:${e.kind}`));if(k%2)F.answer(s,e.options.at(-1).id);}});
    for(const e of s.fashion.past){kinds.add(e.kind);assert.ok(!/undefined|null/.test(e.title+e.said));}}
  for(const k of ['image','copied','covered'])assert.ok(kinds.has(k),k);
});
test('aiming for another image and getting there is a reinvention',()=>{
  const s=career(2017,{fans:1e6});dress(s,['start-hoodie']);live(s,20);assert.equal(F.view(s).identity.id,'streetwear');F.setAim(s,'luxury');s.build.look='beanie';dress(s,['satin-bomber','tailored-jogger','lux-runner','curb-chain']);live(s,24);
  assert.equal(F.view(s).identity.id,'luxury');assert.equal(s.fashion.reinventions,1);assert.equal(s.fashion.aim,null);
});
test('fashion week: twice a year, two actions, twenty energy, once',()=>{
  const s=career(2012,{month:14});assert.match(F.weekBlocked(s),/February|wear/);s.month=13;assert.match(F.weekBlocked(s),/wear/);dress(s,['cashmere-over','dress-trouser','polished','heirloom'],'awards');const a=s.actionsLeft,e=s.energy;
  F.attend(s);assert.equal(s.actionsLeft,a-2);assert.equal(s.energy,e-20);assert.match(F.weekBlocked(s),/were there/);s.month=14;assert.match(F.weekBlocked(s),/February/);const t=career(2012,{month:13,fans:500});dress(t,['chino'],'awards');assert.match(F.weekBlocked(t),/invitation/);
});
