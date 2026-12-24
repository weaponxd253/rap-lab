import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as C from './career.js';
import * as W from './wardrobe.js';
import * as F from './fashion.js';
import * as A from './apartment.js';
import * as B from './fashion-badges.js';
import * as Img from './image.js';
import * as Spon from './sponsors.js';
import * as M from './merch.js';
import {freshBuild} from './model.js';
const career=(year=2004,o={},id='badges')=>{const s=C.startCareer(freshBuild(),{artistId:id,startYear:year,difficulty:'normal'});Object.assign(s,{cash:5e6,fans:2e5,respect:60,month:6},o);Img.ensure(s);Spon.audience(s);return s;};
const got=s=>B.ACHIEVEMENTS.filter(a=>a.test(s)).map(a=>a.id.slice(8));
const has=(s,id)=>got(s).includes(id);
const own=(s,ids,paid=100)=>ids.forEach(id=>W.receive(s,id,{paid}));
const best=(s,occ)=>{let o=W.suggest(s,occ),at=F.appeal(s,o,occ).score;for(let i=0;i<3;i++)for(const x of W.ITEMS)if(W.owns(s,x.id)&&!W.hatBlocked(s,x.id))for(const c of x.colours){const q=W.withItem(o,x.id,c),n=F.appeal(s,q,occ).score;if(n>at){o=q;at=n;}}W.wear(s,o,occ);return at;};

test('twelve badges with pictures, on the wall once each, and a career that never opens the wardrobe is untouched',()=>{
  assert.equal(B.ACHIEVEMENTS.length,12);assert.equal(new Set(A.ACHIEVEMENTS.map(a=>a.id)).size,A.ACHIEVEMENTS.length);
  for(const a of B.ACHIEVEMENTS){assert.ok(existsSync(a.art),a.art);assert.ok(A.ACHIEVEMENTS.includes(a));assert.ok(a.label&&a.detail&&['bronze','silver','gold','platinum'].includes(a.tier));}
  const s=career(),before=JSON.stringify(s);assert.deepEqual(got(s),[]);B.shelf(s);assert.equal(JSON.stringify(s),before);
  // A save from before any of this: nothing it lacks can break the wall.
  s.wardrobe={items:{},fav:[],looks:{},saved:[],body:{}};s.fashion={metrics:{influence:0},months:1,worn:{},seen:[],identity:null};s.merch={brand:null};s.sponsors={past:[]};assert.deepEqual(got(s),[]);
});
test('buying the whole shop earns nothing until you wear it, and wearing it badly earns little',()=>{
  const s=career(2016,{cash:1e9});own(s,W.ITEMS.filter(x=>x.price&&x.from<=2016).map(x=>x.id));own(s,['custom-platinum']);assert.deepEqual(got(s),[]);
  // Money can't reach the last six, whatever you put on.
  W.dressAll(s);best(s,'performance');for(const o of ['performance','media','business'])F.appear(s,o);
  for(const id of ['reinvention','identity','designer','collection','trendsetter','icon','sponsor'])assert.ok(!has(s,id),id);
  const t=career(2016);own(t,['satin-bomber']);t.month++;F.appear(t,'performance');assert.ok(!has(t,'luxury'));
});
test('the first five come from wearing the right things, in any year',()=>{
  for(const year of [1984,1988,1996,2004,2010,2016,2021,2028]){
    let done=new Set();
    for(let k=0;k<36;k++){const s=career(year,{month:k},`y${year}`);own(s,W.ITEMS.filter(x=>x.price&&!W.HELD[x.id]&&W.stock(s,x)).map(x=>x.id));own(s,['custom-gold']);
      let o=W.starting(s);for(const kind of ['top','legs','shoes'])o=W.withItem(o,W.ITEMS.find(x=>x.kind===kind&&x.price&&W.owns(s,x.id)).id);W.wear(s,o);
      for(const occ of ['performance','media','business']){best(s,occ);F.appear(s,occ);}got(s).forEach(x=>done.add(x));
      // The chain shows over anything that isn't closed.
      const open=W.ITEMS.find(x=>x.kind==='top'&&W.owns(s,x.id)&&!['hoodie','tee'].includes(x.shape));W.wear(s,W.withItem(W.withItem(o,open.id),'custom-gold'),'media');F.appear(s,'media');
      const lux=W.ITEMS.find(x=>x.price&&x.kind==='top'&&x.reads.luxury>=4&&W.owns(s,x.id));if(lux){W.wear(s,W.withItem(W.outfit(s,'business'),lux.id),'business');F.appear(s,'business');}
      got(s).forEach(x=>done.add(x));if(done.size>=5)break;}
    for(const id of ['outfit','wardrobe','luxury','custom','stage'])assert.ok(done.has(id),`${id} in ${year}`);
  }
});
test('gifts and starting clothes are not a purchase, and a chain under a closed hoodie is not seen',()=>{
  const s=career(1996);W.wear(s,W.starting(s));assert.ok(!has(s,'outfit'));W.dressAll(s);assert.ok(!has(s,'wardrobe'));
  own(s,['custom-silver']);const hood=W.ITEMS.find(x=>x.kind==='top'&&x.shape==='hoodie');own(s,[hood.id]);W.wear(s,W.withItem(W.withItem(W.starting(s),hood.id),'custom-silver'),'performance');F.appear(s,'performance');assert.ok(!has(s,'custom'));
});
test('a sponsor counts when the deal is seen through, and only for something you wear',()=>{
  const s=career();Spon.ensure(s).past=[{id:'northline',how:'left'},{id:'fizzwell',how:'done'}];assert.ok(!has(s,'sponsor'));s.sponsors.past.push({id:'northline',how:'done'});assert.ok(has(s,'sponsor'));
});
test('designing with a brand counts, and so does a collection people wanted, but not one they left on the rail',()=>{
  const s=career(2004,{fans:1e6});W.wear(s,W.starting(s));F.monthly(s);assert.ok(!has(s,'designer'));F.collab(s,'shoe');assert.ok(has(s,'designer'));
  s.image.street=70;M.found(s,'Night Shift','street');s.actionsLeft=7;s.energy=100;const r=M.season(s,'full');r.mark=.5;assert.ok(!has(s,'collection'));r.mark=.55;assert.ok(has(s,'collection'));
});
test('a new image counts when you aimed for it and it held; drifting into one does not',()=>{
  const go=aim=>{const s=career(1996);own(s,['baggy-denim']);W.wear(s,W.withItem(W.starting(s),'baggy-denim'));const live=n=>{for(let i=0;i<n;i++){F.appear(s,'performance');F.appear(s,'media');s.month++;F.monthly(s);s.fashion.ask=null;}};
    live(20);assert.ok(s.fashion.identity);assert.ok(!has(s,'reinvention'));const old=s.fashion.identity.id;s.startYear=2012;s.fashion.aim=null;own(s,['cashmere-over','dress-trouser','polished']);let o=W.starting(s);for(const id of ['cashmere-over','dress-trouser','polished'])o=W.withItem(o,id);
    W.wear(s,o);for(const k of ['performance','media'])W.wear(s,o,k);Img.shift(s,{industry:80});if(aim)F.setAim(s,'mogul');let early=false;for(let i=0;i<40&&s.fashion.identity.id===old;i++)live(1);assert.notEqual(s.fashion.identity.id,old);early=has(s,'reinvention');live(8);return {s,early};};
  const a=go(true);assert.equal(a.s.fashion.identity.id,'mogul');assert.equal(a.early,false);assert.ok(has(a.s,'reinvention'));assert.ok(!has(go(false).s,'reinvention'));
});
test('the last two take years, and can be reached by dressing well and being copied, on modest clothes',()=>{
  const s=career(2010,{fans:3e6,respect:85},'long');const ids=['slim-denim','colour-pop'].filter(W.item);own(s,ids);let o=W.starting(s);for(const id of ids)o=W.withItem(o,id);W.wear(s,o);
  const when={};for(let i=0;i<180;i++){best(s,'performance');F.appear(s,'performance');F.appear(s,'media');s.month++;F.monthly(s);for(const id of got(s))when[id]??=i;}
  assert.ok(when.trendsetter>=12,`trendsetter ${when.trendsetter}`);assert.ok(when.icon>=59,`icon ${when.icon}`);assert.ok(when.icon>=when.trendsetter);assert.ok(when.identity>=11);
});
