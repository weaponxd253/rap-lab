// Where you live (Phase 11, slice 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as F from './finance.js';
import * as L from './living.js';
import * as Biz from './business.js';
import * as Codec from './save-codec.js';
import {ROOMS,SPOTS,W,H} from './rooms.js';
import {OBJECTS} from './apartment.js';

function career({cash=5e6,year=1998,id='home',difficulty='normal'}={}){const s=C.startCareer(freshBuild(),{artistId:id,startYear:year,difficulty});F.ensure(s);F.post(s,cash-s.cash,'adjust','Test money');return s;}
const fresh=s=>{s.actionsLeft=7;s.energy=100;},of=(s,t)=>L.listings(s).find(x=>x.type===t),clean=s=>{const c=F.check(s);assert.deepEqual([c.personal,c.company],[0,0]);assert.ok(c.loose<=5);};

test('a career that never looks is unchanged, and looking uses none of the game\'s dice',()=>{
  const s=career();assert.equal(L.home(s),'apartment');assert.equal(L.monthlyCost(s),0);assert.equal(L.comfort(s),0);assert.equal(L.monthly(s),null);assert.equal(s.living,undefined);assert.equal(C.livingCost(s),C.LIVING_COST);
  const real=Math.random;Math.random=()=>{throw new Error('dice');};try{const a=s.actionsLeft,e=s.energy;L.listings(s);assert.deepEqual([s.actionsLeft,s.energy],[a,e],'looking is free');L.rent(s,of(s,'loft').id);}finally{Math.random=real;}
});
test('every home has its pictures, and every room a place for everything, inside the picture and never on top of each other',()=>{
  assert.deepEqual(Object.keys(ROOMS),L.KINDS);assert.deepEqual(new Set(SPOTS),new Set(OBJECTS.map(o=>o.id)));
  for(const [id,r]of Object.entries(ROOMS)){
    assert.ok(existsSync(new URL(r.art,import.meta.url)),r.art);assert.ok(existsSync(new URL(L.picture(id),import.meta.url)));if(r.front)assert.ok(existsSync(new URL(r.front[0],import.meta.url)));
    assert.deepEqual(Object.keys(r.spots),SPOTS,id);const all=Object.entries(r.spots);
    for(const [k,[x,y,w,h,sx,sy]]of all){assert.ok(x>=0&&y>=0&&x+w<=W&&y+h<=H,`${id} ${k}`);assert.ok(sx>=r.floor.left&&sx<=r.floor.right&&sy>=r.floor.top&&sy<=r.floor.bottom,`${id} ${k}: you can stand there`);}
    if(id!=='apartment')for(const [a,p]of all)for(const [b,q]of all)if(a<b){const ox=Math.min(p[0]+p[2],q[0]+q[2])-Math.max(p[0],q[0]),oy=Math.min(p[1]+p[3],q[1]+q[3])-Math.max(p[1],q[1]);assert.ok(ox<=0||oy<=0||ox*oy<.35*Math.min(p[2]*p[3],q[2]*q[3]),`${id}: ${a} and ${b}`);}
  }
});
test('renting: money in the bank first, one action, a bigger monthly bill and better rest',()=>{
  const poor=career({cash:2000});assert.match(L.rentBlocked(poor,of(poor,'loft').id),/three months' rent/);assert.throws(()=>L.rent(poor,of(poor,'loft').id));
  const flush=career({cash:9000});assert.match(L.rentBlocked(flush,of(flush,'loft').id),/4 times the rent/,'a little saved up isn\'t enough');F.post(flush,60000,'live-show','Shows');F.post(flush,-58000,'adjust','Spent');assert.equal(L.rentBlocked(flush,of(flush,'loft').id),null,'but making it is');
  const s=career(),x=of(s,'townhouse'),was=C.livingCost(s),back=C.recovery(s);L.rent(s,x.id);
  assert.equal(L.home(s),'townhouse');assert.equal(C.livingCost(s),was+x.rent);assert.equal(C.recovery(s),back+3);assert.equal(s.actionsLeft,6);assert.equal(s.energy,90);assert.ok(!s.living.market.includes(x));clean(s);
  assert.equal(L.rentBlocked(s,of(s,'estate').id),'It\'s only for sale.');
  const cash=s.cash;C.endMonth(s);assert.ok(cash-s.cash>=x.rent);clean(s);
});
test('buying outright: worth what you paid, and a sale gives back what the market says less the fees',()=>{
  const s=career(),x=of(s,'loft'),net=F.netWorth(s).total;L.buy(s,x.id);const o=L.owned(s)[0];
  assert.equal(L.home(s),'apartment','moving in is a separate step');assert.ok(Math.abs(F.netWorth(s).total-net+x.price*L.CLOSING)<x.price*.02);clean(s);
  L.moveTo(s,o.id);assert.equal(L.home(s),'loft');s.month+=84;fresh(s);const v=L.value(s,o);assert.ok(v>x.price*1.5,'1998 to 2005 was a good time to own');
  const sale=L.sell(s,o.id);assert.equal(sale.price,v);assert.equal(L.home(s),'apartment');assert.equal(L.owned(s).length,0);clean(s);
  const l=s.finance.ledger;assert.equal(-l.find(e=>e.kind==='home-bought').amount,l.find(e=>e.kind==='home-sold').amount);assert.equal(l.find(e=>e.kind==='home-gain').amount,sale.gain);
});
test('a mortgage: the bank wants income, takes its part each month, and is paid first when you sell',()=>{
  const s=career({cash:60000}),x=of(s,'loft');assert.match(L.buyBlocked(s,x.id,.2),/bank says no/);F.post(s,120000,'live-show','Shows');F.post(s,-110000,'adjust','Spent');
  const t=L.terms(s,x,.2);L.buy(s,x.id,.2);const o=L.owned(s)[0],l=L.loan(s,o);assert.equal(l.left,t.borrow);assert.ok(t.monthly*180>t.borrow);assert.equal(F.borrowLimit(s)>0,true,'a mortgage doesn\'t use up what else you can borrow');clean(s);
  F.post(s,200000,'adjust','More');s.month++;F.monthly(s);assert.ok(l.left<t.borrow);clean(s);fresh(s);const owe=l.left,sale=L.sell(s,o.id);assert.equal(sale.owe,owe);assert.equal(s.finance.loans.length,0);clean(s);
});
test('a mortgage runs out after fifteen years',()=>{
  const s=career();L.buy(s,of(s,'loft').id,.4);for(let i=0;i<181;i++){s.month++;F.monthly(s);}assert.equal(s.finance.loans.length,0);assert.equal(L.owned(s).length,1);clean(s);
});
test('three homes at most; one you don\'t live in can be rented out',()=>{
  const s=career({cash:9e7});for(const k of ['loft','townhouse','hills']){fresh(s);L.buy(s,of(s,k).id);}fresh(s);assert.match(L.buyBlocked(s,of(s,'estate').id),/Three homes/);
  const [a,b]=L.owned(s);L.moveTo(s,a.id);assert.throws(()=>L.setLet(s,a.id,true),/live here/);L.setLet(s,b.id,true);assert.match(L.moveBlocked(s,b.id),/renting it/);const cash=s.cash,got=L.rentIn(s);assert.ok(got>L.bills(s,b));L.monthly(s);assert.equal(s.cash-cash,got);clean(s);
});
test('three months in the red and the home goes, not the career',()=>{
  const s=career({cash:60000});F.post(s,120000,'live-show','Shows');L.rent(s,of(s,'loft').id);F.post(s,-s.cash-50000,'adjust','Gone');s.monthsBroke=1;assert.equal(L.risk(s),2);assert.ok(Biz.open(s).some(x=>x.id==='home'&&x.urgent));
  assert.equal(L.monthly(s),null);s.monthsBroke=3;assert.equal(L.monthly(s),'landlord');assert.equal(L.home(s),'apartment');assert.equal(L.risk(s),null);
  const m=career();L.buy(m,of(m,'hills').id,.2);const o=L.owned(m)[0];L.moveTo(m,o.id);F.post(m,-m.cash-1000,'adjust','Gone');m.monthsBroke=3;assert.equal(L.monthly(m),'bank');assert.equal(L.owned(m).length,0);assert.equal(m.finance.loans.length,0);assert.equal(L.home(m),'apartment');clean(m);
  for(const d of ['casual','normal','realistic','hardcore'])assert.ok(C.brokeLimit(career({difficulty:d}))>L.BEHIND,d);
});
test('people talk about a move once, and a save comes back the same',()=>{
  const s=career();s.hype=20;L.rent(s,of(s,'loft').id);assert.equal(s.hype,22);fresh(s);L.moveTo(s,'apartment');s.month+=5;fresh(s);L.rent(s,of(s,'loft').id);assert.equal(s.hype,22);
  assert.deepEqual(Codec.decode(Codec.encode(s)),s);
});
test('rent goes up with the years, and the list keeps to a home you don\'t have',()=>{
  const s=career();L.rent(s,of(s,'loft').id);const r=s.living.renting.rent;for(let i=0;i<60;i++){L.monthly(s);s.month++;}assert.ok(s.living.renting.rent>r);
  for(let i=0;i<20;i++){s.month+=4;assert.notEqual(of(s,'loft').area,s.living.renting.area);}
});
