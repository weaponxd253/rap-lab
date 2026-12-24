import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as W from './wardrobe.js';
import * as S from './shops.js';
import * as Biz from './business.js';
import * as Books from './finance.js';
import {freshBuild} from './model.js';
const career=(year=2004,o={})=>{const s=C.startCareer(freshBuild(),{artistId:'shops',startYear:year,difficulty:'normal'});s.cash=50000;return Object.assign(s,o);};
const cost=s=>[s.actionsLeft,s.energy];

test('looking in every shop changes nothing in the save',()=>{
  for(const y of [1984,1998,2024]){const s=career(y),before=JSON.stringify(s);
    for(const id of Object.keys(S.SHOPS)){S.shelf(s,id).forEach(x=>S.price(s,x));S.offer(s,id);S.coming(s,id);S.kept(s,id);S.topic(s,id);}S.styleBlocked(s);S.orderBlocked(s,'gold');S.cutPrice(s,'flannel',null);assert.equal(JSON.stringify(s),before);}
});
test('every shop with shelves has something on them in every year, and only from its time',()=>{
  for(let y=1984;y<=2030;y+=2)for(const id of ['street','sneakers','designer','jeweler']){const s=career(y),l=S.shelf(s,id);assert.ok(l.length,`${id} ${y}`);assert.ok(l.every(x=>x.from<=y));}
  for(const x of W.ITEMS.filter(x=>x.price))assert.equal(Object.values(S.SHOPS).filter(s=>s.sells(x)).length,1,x.id);
});
test('buying is free of actions, goes through the books at the price shown, and they get to know you',()=>{
  const s=career(),x=S.shelf(s,'street')[0],p=S.price(s,x),c=cost(s),cash=s.cash;S.buy(s,x.id);
  assert.deepEqual(cost(s),c);assert.equal(s.cash,cash-p);assert.ok(W.owns(s,x.id));assert.ok(S.standing(s,'street')>0);assert.equal(Books.ensure(s).ledger?.at?.(-1)?.kind??'clothes','clothes');
  s.cash=0;const y=S.shelf(s,'street').find(x=>S.price(s,x)>0);assert.throws(()=>S.buy(s,y.id),/need/);
});
test('offers hold all month, and nobody gives clothes to someone unknown',()=>{
  let gifts=0;for(let m=0;m<200;m++){const s=career(1998,{month:m}),a=S.offer(s,'street');assert.deepEqual(S.offer(s,'street'),a);assert.notEqual(a?.off,1);
    s.fans=80000;s.shops={standing:{street:30},talked:{},order:null,styled:null};const o=S.offer(s,'street');if(o?.off===1){gifts++;assert.equal(S.price(s,W.item(o.id)),0);const cash=s.cash;S.buy(s,o.id);assert.equal(s.cash,cash);assert.notEqual(S.offer(s,'street')?.off,1);}}
  assert.ok(gifts>5&&gifts<50,String(gifts));
});
test('a conversation a month, and regulars see what\'s in the back',()=>{
  const s=career();assert.ok(!S.shelf(s,'street').some(x=>x.id==='stitch-ten'));assert.equal(S.kept(s,'street')[0].item.id,'stitch-ten');
  for(let i=0;i<9;i++){const t=S.topic(s,'street'),c=cost(s);S.talk(s,'street',t.say.findIndex(a=>a.n===Math.max(...t.say.map(q=>q.n))));assert.deepEqual(cost(s),c);assert.throws(()=>S.talk(s,'street',0),/this month/);s.month++;}
  assert.ok(S.standing(s,'street')>=45);assert.ok(S.shelf(s,'street').some(x=>x.id==='stitch-ten'));assert.ok(S.discount(s,'street')>0);
});
test('a limited piece reaches its own city first',()=>{
  const x=W.item('leather-short'),home=W.homeOf(x);if(!home)return;const near=career(x.from),far=career(x.from);near.build.scene=home;far.build.scene=home==='Miami'?'Detroit':'Miami';
  assert.equal(W.arrives(near,x),x.from);assert.equal(W.arrives(far,x),x.from+2);assert.ok(S.coming(far,'street').some(c=>c.item.id===x.id));assert.ok(!S.coming(near,'street').some(c=>c.item.id===x.id));
});
test('a haircut costs money and nothing else, and only when something changes',()=>{
  const s=career();assert.match(S.cutBlocked(s,'taper',null),/another head/);W.setBody(s,{face:'m1'});const hair=W.ownHair(s),other=W.cutChoices(s).find(h=>h.id!==hair).id,c=cost(s),cash=s.cash;
  assert.match(S.cutBlocked(s,hair,null),/Pick/);const p=S.cut(s,other,W.HAIR_COLOURS[4].hex);assert.ok(p>0);assert.equal(s.cash,cash-p);assert.deepEqual(cost(s),c);assert.equal(W.body(s).hair,other);assert.match(S.cutBlocked(s,other,W.HAIR_COLOURS[4].hex),/Pick/);
});
test('a chain made for you: one action, five energy, a month, and your words on it',()=>{
  const s=career(),[a,e]=cost(s),cash=s.cash,p=S.orderPrice(s,'gold');S.commission(s,'gold','  For   Mama  ');
  assert.deepEqual(cost(s),[a-1,e-5]);assert.equal(s.cash,cash-p);assert.throws(()=>S.collect(s),/ready/);assert.match(S.orderBlocked(s,'silver'),/still working/);
  s.month++;S.monthly(s);assert.ok(Biz.open(s).some(x=>x.id==='chain'));S.collect(s);assert.equal(W.engraving(s,'custom-gold'),'For Mama');assert.ok(!Biz.open(s).some(x=>x.id==='chain'));assert.match(S.orderBlocked(s,'gold'),/have yours/);
});
test('the stylist: one action, five energy, a better outfit, a small change in how people see you, never talent',()=>{
  const s=career();assert.match(S.styleBlocked(s),/fans/);s.fans=20000;const [a,e]=cost(s),skills=JSON.stringify(s.build.attributes??s.build),was=W.suits(W.suggest(s,'performance'),'performance').score,main=s.image?.mainstream;
  const r=S.style(s,'performance');assert.deepEqual(cost(s),[a-1,e-5]);assert.ok(W.suits(r.outfit,'performance').score>=was);assert.ok(W.missing(s,r.outfit).length<=3);assert.equal(JSON.stringify(s.build.attributes??s.build),skills);
  assert.ok(s.image.mainstream>(main??0));assert.match(S.styleBlocked(s),/months/);for(const x of W.missing(s,r.outfit))S.buy(s,x.id);W.wear(s,r.outfit,'performance');assert.ok(W.hasOwn(s,'performance'));
});
test('the stylist never sells you something worse, or charges for nothing',()=>{
  let sold=0;for(const y of [1986,1996,2006,2016,2024])for(const look of ['hoodie','beanie','flannel'])for(const cash of [800,30000,900000])for(const occ of Object.keys(W.OCCASIONS)){
    const s=career(y);s.build.look=look;s.fans=20000;s.cash=cash;const was=W.suits(W.outfit(s,occ),occ).score,why=S.styleBlocked(s,occ);
    if(why){assert.match(why,/dressed for that/);assert.throws(()=>S.style(s,occ));assert.equal(s.cash,cash);continue;}
    const r=S.style(s,occ);sold++;assert.ok(W.suits(r.outfit,occ).score>was,`${y} ${look} ${occ}`);const need=W.missing(s,r.outfit);assert.ok(need.length<=3&&need.reduce((n,x)=>n+S.price(s,x),0)<=cash*.1);
    if(W.covers(r.outfit))assert.ok(!need.some(x=>x.kind==='chain'));}
  assert.ok(sold>200,String(sold));
});
