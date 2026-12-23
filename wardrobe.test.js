import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as F from './finance.js';
import * as W from './wardrobe.js';
import {freshBuild} from './model.js';
import {LOOKS,lookFor,wearKey} from './looks.js';
import {MID,ANCHORS} from './artist-art.js';

function career({year=1997,cash=5000,look='hoodie'}={}){const s=C.startCareer({...freshBuild(),look},{artistId:'test',startYear:year,difficulty:'normal'});F.ensure(s);if(cash!==s.cash)F.post(s,cash-s.cash,'adjust','Test');return s;}
const at=(s,year)=>{s.month=(year-s.startYear)*12;return s;};

test('an untouched career looks and saves exactly as before',()=>{
  for(const l of LOOKS){const s=career({look:l.id}),before=JSON.stringify(s);
    for(const k of Object.keys(W.OCCASIONS)){W.outfit(s,k);assert.equal(W.buildFor(s,k).wear,undefined);W.suits(W.outfit(s,k),k);}
    W.forSale(s);assert.equal(JSON.stringify(s),before);assert.equal(lookFor(W.buildFor(s)),l);}
});
test('every era sells something for every part of an outfit, and nothing before its year',()=>{
  for(const e of W.ERAS){const items=W.ITEMS.filter(x=>x.from>=e.from&&x.from<=e.to);
    for(const k of ['top','legs','shoes'])assert.ok(items.some(x=>x.kind===k),`${e.label} ${k}`);assert.ok(items.length>=6,e.label);}
  for(const year of [1984,1995,2004,2012,2018,2025]){const s=at(career({year:1984,cash:1e6}),year);
    for(let m=0;m<12;m++){s.month++;const y=s.startYear+Math.floor(s.month/12);for(const x of W.forSale(s)){assert.ok(x.from<=y,x.id);if(W.stock(s,x)==='new')assert.ok(x.to>=y,x.id);else assert.ok(y>=x.to+W.VINTAGE,x.id);}}
    assert.ok(['top','legs','shoes'].every(k=>W.forSale(s).some(x=>x.kind===k)),`${year}`);}
  const s=career({year:1986});assert.throws(()=>W.buy(s,'shell'),/shops/);
});
test('what you bought stays wearable for good, and old clothes come back as vintage at a higher price',()=>{
  const s=at(career({year:1984,cash:1e5}),1984);W.buy(s,'boom-fleece');at(s,2030);W.wear(s,W.withItem(W.outfit(s),'boom-fleece','navy'));assert.equal(s.build.wear.top[0],'hoodie');
  const x=W.item('stone-jeans'),t=career({year:1984});at(t,1998);assert.equal(W.stock(t,x),null);
  assert.ok([...Array(20)].some((_,i)=>{t.month=(2004-1984)*12+i*3;return W.stock(t,x)==='vintage';}));at(t,2004);const old=W.price(t,x);t.startYear=1984;t.month=0;assert.ok(old>W.price(t,x)*2);
});
test('clothes cost money and nothing else, and never touch talent',()=>{
  const s=career({cash:5000}),before={a:s.actionsLeft,e:s.energy,h:s.hype,r:s.respect,f:s.fans,p:JSON.stringify(s.build.picks)},x=W.item('big-hood'),p=W.price(s,x);
  W.buy(s,x.id);W.wear(s,W.withItem(W.outfit(s),x.id,'grey'));W.wear(s,W.suggest(s,'performance'),'performance');W.saveOutfit(s,'Night',W.outfit(s));W.setBody(s,{skin:W.SKINS[2]});
  assert.equal(s.cash,5000-p);assert.deepEqual({a:s.actionsLeft,e:s.energy,h:s.hype,r:s.respect,f:s.fans,p:JSON.stringify(s.build.picks)},before);
  const l=F.entries(s,{kind:'clothes'});assert.equal(l.length,1);assert.equal(l[0].amount,-p);
  assert.throws(()=>W.buy(s,x.id),/own/);const poor=career({cash:3});assert.throws(()=>W.buy(poor,'big-hood'),/need/);assert.equal(poor.cash,3);
});
test('you can only wear what you own, where it goes, in a colour it comes in',()=>{
  const s=career(),o=W.outfit(s);
  assert.throws(()=>W.wear(s,W.withItem(o,'varsity')),/own/);assert.throws(()=>W.wear(s,{...o,legs:null}),/something on/);assert.throws(()=>W.wear(s,{...o,top:{id:'start-cargo',c:null}}),/go there/);
  assert.throws(()=>W.wear(s,{...o,tee:{id:'start-tee',c:'pink'}}),/colour/);assert.throws(()=>W.wear(s,o,'gym'),/occasion/);assert.throws(()=>W.setBody(s,{skin:'#123456'}));
});
test('outfits survive the save, with every occasion, favourite and saved outfit',()=>{
  const s=career({cash:9000});for(const id of ['duck-jacket','baggy-denim','wheat-shoe'])W.buy(s,id);
  let o=W.outfit(s);for(const id of ['duck-jacket','baggy-denim','wheat-shoe'])o=W.withItem(o,id);
  W.wear(s,o);W.wear(s,W.withItem(o,'start-hat'),'performance');W.saveOutfit(s,'Work',o);W.favourite(s,'duck-jacket');W.setBody(s,{hair:'flannel',hairColor:'#c9a45c'});
  const t=JSON.parse(JSON.stringify(s));for(const k of Object.keys(W.OCCASIONS))assert.deepEqual(W.buildFor(t,k),W.buildFor(s,k));
  assert.equal(wearKey(t.build.wear),wearKey(W.buildFor(t).wear),'the menu shows the everyday outfit');assert.notEqual(wearKey(W.buildFor(t,'performance').wear),wearKey(t.build.wear));
  assert.ok(W.isFav(t,'duck-jacket'));assert.ok(W.same(W.view(t).saved[0].outfit,o));
  W.wear(t,W.view(t).saved[0].outfit,'performance');assert.ok(W.same(W.outfit(t,'performance'),o));
  W.restore(t);W.setBody(t,{hair:null,hairColor:null});assert.equal(t.build.wear,undefined);assert.ok(W.owns(t,'duck-jacket'),'going back keeps the clothes');
});
test('saved outfits: a name each, room for eight, and none with things you don\'t own',()=>{
  const s=career(),o=W.outfit(s);assert.throws(()=>W.saveOutfit(s,'  ',o),/name/);assert.throws(()=>W.saveOutfit(s,'x',W.withItem(o,'varsity')),/Buy/);
  for(let i=0;i<W.SAVED;i++)W.saveOutfit(s,`Look ${i}`,o);assert.throws(()=>W.saveOutfit(s,'One more',o),/room/);W.saveOutfit(s,'look 1',W.without(o,'hat'));assert.equal(W.view(s).saved.length,W.SAVED);W.dropOutfit(s,'Look 1');assert.equal(W.view(s).saved.length,W.SAVED-1);
});
test('a suggestion uses only what you own, and dearer isn\'t better everywhere',()=>{
  const s=career({year:2018,cash:1e6});for(const id of ['satin-bomber','lux-hood','chino','tailored-jogger','lux-runner','curb-chain','slim-hood'])if(W.stock(s,W.item(id)))W.buy(s,id);
  for(const k of Object.keys(W.OCCASIONS)){const o=W.suggest(s,k);assert.deepEqual(W.missing(s,o),[]);assert.deepEqual(o,W.suggest(s,k));W.wear(s,o,k);}
  const base=W.starting(s),lux={...base,top:{id:'satin-bomber',c:'gold'},chain:{id:'curb-chain',c:'gold'},shoes:{id:'lux-runner',c:'white'}},street={...base,top:{id:'big-hood',c:'black'},shoes:{id:'wheat-shoe',c:'wheat'}};
  assert.ok(W.suits(lux,'awards').score>W.suits(street,'awards').score);assert.ok(W.suits(street,'studio').score>W.suits(lux,'studio').score);assert.ok(W.suits(lux,'formal').score>=W.suits(W.withItem(lux,'start-hat'),'formal').score);
});
test('everything there is to wear has its layers, for walking and for portraits',()=>{
  const has=n=>assert.ok(n in MID&&fs.existsSync(`assets/artist/${n}.webp`),n);
  for(const f of W.FACES){has(`${f.id}-face`);has(`${f.id}-face-p`);assert.equal(ANCHORS[f.id].length,16);}for(const h of W.HAIRS){has(`${h.id}-hair`);has(`${h.id}-hair-p`);}
  for(const x of W.ITEMS){for(const c of x.colours)assert.ok(W.COLOURS[c],`${x.id} ${c}`);if(x.kind==='top'){const t=x.shape==='plain'?'flannel':x.shape,g=x.shape==='plain'?'plain':'top';for(const p of ['','-p']){has(`${t}-${g}${p}`);has(`${t}-back${p}`);has(`${t}-tee${p}`);}}if(x.kind==='legs'){has(`${x.shape}-legs`);has(`${x.shape}-shoes`);}}
  assert.equal(new Set(W.ITEMS.map(x=>x.id)).size,W.ITEMS.length);for(const k of Object.keys(W.OCCASIONS))assert.ok(fs.existsSync(`assets/fashion/occasions/${k}.webp`),k);
});
test('a new career never starts in someone else\'s clothes',()=>{assert.equal(freshBuild().wear,undefined);assert.ok(fs.readFileSync('create.js','utf8').includes('wear:undefined'));});
