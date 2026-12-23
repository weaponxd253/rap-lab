import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as W from './wardrobe.js';
import * as F from './fashion.js';
import * as S from './sponsors.js';
import * as M from './merch.js';
import * as Img from './image.js';
import * as Books from './finance.js';
import {freshBuild} from './model.js';
const career=(o={},year=2004,id='endorse')=>{const s=C.startCareer(freshBuild(),{artistId:id,startYear:year,difficulty:'normal'});Object.assign(s,{cash:5e6,fans:1e6,respect:70,month:6},o);const i=Img.ensure(s);Object.assign(i,{street:70,mainstream:60,industry:60,sentiment:10});S.audience(s);M.ensure(s);return s;};
const dressed=s=>{W.wear(s,W.starting(s));F.monthly(s);Object.assign(s.fashion.metrics,{street:85,influence:80,signature:80,original:60});return s;};
const offer=(s,id,x={})=>{const b=S.sponsor(id);S.ensure(s).offers.push({id,month:s.month,expires:s.month+2,rate:b.pay,months:b.months,duties:[{k:'shoot',at:1},{k:'wear',at:3}],asked:null,score:70,...x});return s.sponsors.offers.at(-1);};
const put=(s,id,occ='performance')=>W.wear(s,W.withItem(W.outfit(s,occ),id),occ);

test('brands that come for your look wait until you have one, and nothing else changes for a career without a wardrobe',()=>{
  const s=career();for(const id of ['cornerstitch','blockwork','castellan-jewels','alder'])assert.match(S.outOfReach(s,S.sponsor(id))??'',/how you dress|too big/);
  offer(s,'stride');const d=S.sign(s,'stride');assert.equal(d.dress,undefined);assert.equal(s.wardrobe,undefined);s.stats.shows++;S.check(s);assert.equal(d.duties[1].done,'kept');
  dressed(s);assert.equal(S.outOfReach(s,S.sponsor('castellan-jewels')),null);
});
test('a brand sends clothes, and wearing them on stage keeps your word',()=>{
  const s=dressed(career());offer(s,'northline');const d=S.sign(s,'northline');assert.equal(d.dress,'Northline Apparel');const mine=W.ITEMS.filter(x=>x.brand===d.dress&&W.owns(s,x.id));assert.ok(mine.length>=1);
  s.stats.shows++;S.check(s);assert.equal(d.duties[1].done,null);F.appear(s,'performance');assert.equal(d.duties[1].done,null);put(s,mine[0].id);F.appear(s,'performance');assert.equal(d.duties[1].done,'kept');
});
test('an exclusive deal pays a quarter more and minds other brands, once a month',()=>{
  const s=dressed(career());const o=offer(s,'northline'),pay=S.offerPay(s,o);S.exclude(s,'northline',true);assert.ok(Math.abs(S.offerPay(s,o)/pay-1.25)<.02);const d=S.sign(s,'northline');
  const other=W.ITEMS.find(x=>x.kind==='top'&&x.price&&x.brand==='Maison Verrin');W.receive(s,other.id);put(s,other.id);const mood=d.mood;F.appear(s,'performance');F.appear(s,'performance');assert.equal(d.mood,mood-12);assert.equal(d.other,other.id);
  const w=dressed(career({},2004,'free'));offer(w,'northline');const e=S.sign(w,'northline');W.receive(w,other.id);put(w,other.id);F.appear(w,'performance');assert.equal(e.mood,65);
  s.fashion.ask={kind:'conflict',d:{deal:'northline',item:other.id},month:s.month};assert.match(F.ask(s).title,/Northline/);const rate=d.rate;F.answer(s,'drop');assert.equal(d.exclusive,false);assert.ok(Math.abs(d.rate-rate/1.25)<1e-9);
});
test('money up front is two months, through the books, and less every month after',()=>{
  const s=career();const o=offer(s,'stride');o.upfront=true;const n=S.upfrontOf(s,o),cash=s.cash;assert.equal(n,2*S.offerPay(s,o));S.sign(s,'stride');assert.equal(s.cash,cash+n);
  assert.ok(S.leave(s,'stride')>n);assert.ok(s.cash<cash);
});
test('a shoot in the right clothes can beat what anybody expected',()=>{
  const s=dressed(career({},2016));offer(s,'stride');const d=S.sign(s,'stride');for(const x of W.ITEMS)if(x.price&&x.from<=2016&&!W.owns(s,x.id))W.receive(s,x.id);W.wear(s,W.suggest(s,'video'),'video');
  const cash=s.cash;S.perform(s,'stride',1);assert.equal(d.duties[0].hit,true);assert.ok(s.cash>cash);const t=career();offer(t,'stride');S.sign(t,'stride');const c=t.cash;S.perform(t,'stride',1);assert.equal(t.cash,c);
});
test('a shoe and a collection made together: money now, a share for eight months, a piece to keep',()=>{
  for(const [k,item,acts]of [['shoe','sig-shoe',0],['capsule','capsule',2]]){const s=dressed(career()),cash=s.cash,a=s.actionsLeft;const n=F.collab(s,k);assert.equal(s.cash,cash+n);assert.equal(s.actionsLeft,a-acts);assert.ok(W.owns(s,item));
    let got=0;for(let i=0;i<10;i++){const c=s.cash;s.month++;F.monthly(s);got+=s.cash-c;}assert.ok(got>0&&got<n*4,`${k} ${got} ${n}`);const x=s.fashion.collabs[0];assert.equal(x.earned,n+got);}
  const s=dressed(career());s.actionsLeft=1;s.fashion.ask={kind:'capsule',d:{},month:s.month};assert.ok(F.ask(s).options.find(o=>o.id==='yes').why);assert.throws(()=>F.answer(s,'yes'));F.answer(s,'no');
});
test('the company climbs six steps, each earned and paid for',()=>{
  const s=career({fans:5e6,cash:5e7});assert.equal(M.stage(s),0);s.merch.sold=10;assert.equal(M.stage(s),1);s.energy=100;M.found(s,'Night Shift','street');assert.equal(M.stage(s),2);assert.match(M.growBlocked(s),/collections/);const b=s.merch.brand;
  const profit=[];b.standing=85;const worth=M.brandValue(s,b);for(let n=3;n<=6;n++){b.made=8;s.image.industry=80;s.energy=100;s.actionsLeft=7;const cash=s.cash,c=M.stageCost(s,n);M.grow(s);assert.equal(M.stage(s),n);assert.equal(s.cash,cash-c);assert.equal(M.brandValue(s,b),worth);profit.push(M.brandMonth(s,b).profit);}
  s.month+=12;assert.ok(M.brandValue(s,b)>worth);
  assert.deepEqual([...profit].sort((x,y)=>x-y),profit);assert.match(M.growBlocked(s),/nowhere bigger/);
});
test('growing and selling the same day never pays, at any size',()=>{
  for(const year of [1996,2010,2020])for(const standing of [48,65,80,95])for(let n=3;n<=6;n++){const s=career({fans:5e6,cash:5e7},year);M.found(s,'X','street');const b=s.merch.brand;Object.assign(b,{standing,stage:n-1,made:9});s.image.industry=80;s.actionsLeft=7;s.energy=100;const before=M.brandValue(s,b);if(M.growBlocked(s))continue;M.grow(s);assert.ok(M.brandValue(s,b)<=before*1.001);}
});
test('a designer, a record to ride on and money put back all help; an old company reads as it did',()=>{
  const mk=()=>{const s=career({fans:2e6,cash:5e7},2010);M.found(s,'X','street');s.merch.brand.standing=50;s.actionsLeft=7;s.energy=100;return s;};
  const a=mk(),b=mk();M.setDesigner(b,'odette');assert.ok(M.season(b,'full').mark>M.season(a,'full').mark);assert.ok(M.brandMonth(b,{...b.merch.brand,standing:50}).profit<M.brandMonth(a,{...a.merch.brand,standing:50}).profit);
  const c=mk();c.albums=[{id:1,title:'Third Rail',type:'album',month:c.month}];const r=M.season(c,'full');assert.equal(r.with,'"Third Rail"');assert.ok(r.moved>a.merch.brand.seasons[0].moved);assert.equal(c.actionsLeft,5);
  const d=mk(),e=mk();M.setReinvest(e,.5);for(const s of [d,e]){s.merch.brand.standing=60;for(let i=0;i<12;i++){M.monthly(s);s.month++;}}assert.ok(e.merch.brand.standing>d.merch.brand.standing);assert.ok(e.cash<d.cash);
  const old={style:'street',standing:50,share:1};assert.deepEqual(M.brandMonth(a,old),M.brandMonth(a,{...old,stage:2}));assert.equal(a.wardrobe,undefined);
});
test('nobody pays for wearing only theirs when they have nothing to wear',()=>{
  for(const year of [1984,1988,1994,2004,2016,2026])for(const id of Object.keys(S.DRESS)){const b=S.sponsor(id);if(year<b.from||year>b.to)continue;const s=dressed(career({},year)),o=offer(s,id);if(!S.canExclude(s,o)){assert.throws(()=>S.exclude(s,id,true));continue;}S.exclude(s,id,true);if(!S.signBlocked(s,id))assert.ok(S.sign(s,id).dress,`${id} ${year}`);}
});
