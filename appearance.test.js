// Ready-made and modular artists never share a part, and every screen gives the same answer about hair and hats.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from './appearance.js';
import * as W from './wardrobe.js';
import * as S from './shops.js';
import * as C from './career.js';
import {freshBuild} from './model.js';
import {HEADS,HATS} from './head-anchors.js';
import {BODY_ANCHORS} from './body-art.js';
const shapes=[null,...Object.keys(L.HAT_SHAPES)],hat=s=>W.BASICS.find(x=>x.kind==='hat'&&x.shape===s);
const make=(body,o=x=>x,look='hoodie')=>{const b={...freshBuild(),name:'T',look};return C.startCareer(W.startBuild(b,o(W.starting({build:b})),body),{artistId:'t',startYear:1997});};
const modular=(hair='taper',shape=null)=>make({face:'m2',hair},o=>shape?W.withItem(o,hat(shape).id):W.without(o,'hat'));

test('whatever is asked for, a head only ever gets its own parts',()=>{
  for(const f of L.FACES)for(const hair of [null,'nonsense',...L.HAIRS.map(h=>h.id)])for(const shape of shapes){const h=L.resolveHead({face:f.id,hair,shape}),at=`${f.id} ${hair} ${shape}`;
    assert.equal(h.face,f.id);if(f.plain){assert.ok(L.cutOf(h.hair),at);if(L.cutOf(hair))assert.equal(h.hair,hair);}else assert.equal(h.hair,f.id,at);
    assert.ok(h.shape===null||L.hatFits(f.id,h.hair,h.shape),at);if(shape===null&&!L.READY[f.id]?.always)assert.equal(h.shape,null,at);}
});
test('ready-made artists keep the hair and hat they were checked with',()=>{
  for(const l of ['hoodie','beanie','flannel']){const s=make({skin:W.SKINS[1]},undefined,l);assert.equal(s.build.wear.hair,l);assert.deepEqual(W.cutsFor(l).map(h=>h.id),[l]);assert.deepEqual(W.facesLike(l).map(f=>f.id),['hoodie','beanie','flannel']);assert.match(W.cutBlocked(s,'taper'),/another head/);
    for(const k of ['cap','flat','bucket','field']){assert.ok(W.hatBlocked(s,hat(k).id));assert.throws(()=>W.wear(s,W.withItem(W.outfit(s),hat(k).id)));}
    s.cash=1e7;for(let m=0;m<24;m++){s.month++;assert.ok(W.forSale(s).every(x=>x.kind!=='hat'||l==='beanie'&&x.shape==='-'));}
    for(const o of Object.keys(W.OCCASIONS))W.wear(s,W.suggest(s,o),o);for(const o of Object.keys(W.OCCASIONS)){const w=W.buildFor(s,o).wear;assert.equal(w.hair,l,o);assert.equal('hat'in w,l==='beanie',o);}}
  const b=make({},undefined,'beanie');W.wear(b,W.without(W.outfit(b),'hat'));assert.ok(W.outfit(b).hat,'the knit cap stays on');
});
test('a cut that no hat goes over hides every hat, and the barber says why',()=>{
  for(const id of ['bun','bigafro','flattop']){const s=modular(id);for(const k of shapes.filter(Boolean)){assert.match(W.hatBlocked(s,hat(k).id),/No hat goes over/);assert.throws(()=>W.wear(s,W.withItem(W.outfit(s),hat(k).id)),/No hat/);}
    s.month+=30;assert.ok(!W.forSale(s).some(x=>x.kind==='hat'));for(const o of Object.keys(W.OCCASIONS))assert.equal(W.suggest(s,o).hat,null);
    const h=modular('taper','cap');assert.equal(h.build.wear.cap,'cap');assert.match(S.cutBlocked(h,id,null),/out of your outfits/);W.wear(h,W.without(W.outfit(h),'hat'));assert.doesNotMatch(S.cutBlocked(h,id,null)??'',/outfits/);}
  for(const c of L.CUTS.filter(c=>c.under))for(const k of shapes.filter(Boolean)){const w=modular(c.id,k).build.wear;assert.equal(w.hair,c.id);assert.ok('hat'in w);assert.equal(w.cap??'-',k);}
});
test('careers from before look exactly as they did',()=>{
  const old=(body,o=x=>x,look='hoodie')=>{const s=make(body,o,look);if(s.build.start)delete s.build.start.kit;W.restore(s);return s;};
  // These were allowed: a cap on a ready-made head, another artist's hair, a hat over a bun.
  let s=old({skin:W.SKINS[1],hair:'flannel'},o=>W.withItem(o,hat('cap').id));assert.deepEqual([s.build.wear.face,s.build.wear.hair,s.build.wear.cap],['hoodie','flannel','cap']);assert.equal(W.hatBlocked(s,hat('cap').id),null);W.wear(s,W.outfit(s),'studio');
  s=old({face:'m1',hair:'hoodie'});assert.deepEqual([s.build.wear.face,s.build.wear.hair],['m1','hoodie']);
  s=old({face:'f1',hair:'bun'},o=>W.withItem(o,hat('flat').id));assert.deepEqual([s.build.wear.hair,s.build.wear.cap],['bun','flat']);
  s=old({skin:W.SKINS[2]},o=>W.without(o,'hat'),'beanie');assert.equal(s.build.wear.hair,'flannel');assert.ok(!('hat'in s.build.wear));assert.equal(W.hatStays(s),false);
});
test('from the anchors: no hat reaches the eyes of any plain head once it is lifted',()=>{
  const wear=fs.readFileSync('artist-wear.js','utf8');assert.ok(wear.includes('Math.min(12,Math.max(...over)-e.eyes[1]+2)'));
  for(const f of L.FACES.filter(f=>f.plain))for(const s of Object.keys(L.HAT_SHAPES))['down','left','right'].forEach((d,i)=>{const e=HEADS[f.id][d],[nx,ny]=BODY_ANCHORS[f.id[0]+'1'][i*4].map(Math.round),low=Math.max(...HATS[s][d].hem.filter(([x])=>x+nx>=e.eyes[0]-3&&x+nx<=e.eyes[2]+3).map(([,y])=>y+ny));assert.ok(low-Math.max(0,Math.min(12,low-e.eyes[1]+2))<e.eyes[1],`${f.id} ${s} ${d}: ${low} over ${e.eyes[1]}`);});
});
test('nothing outside appearance.js decides about hair and hats for itself',()=>{
  for(const f of ['create.js','shops-ui.js','wardrobe-ui.js','artist-wear.js','shops.js'])assert.doesNotMatch(fs.readFileSync(f,'utf8'),/bigafro|'bun'|'longlocs'/,f);
});

test('every garment has had its cutting crumbs taken off, and every fade is drawn with the artist\'s own skin',()=>{
  for(const g of ['hoodie','beanie','flannel','m1','f1'])assert.ok(fs.readFileSync(`assets/artist/${g}-top.webp`).includes('cleaned'),`${g}: run scripts/clean-clothes.py`);
  assert.deepEqual(L.CUTS.filter(c=>c.fades).map(c=>c.id),['taper','flattop','cornrows']);
});
