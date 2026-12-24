// The character standard (docs/character-system) says what the code and the art really do. If one changes, this says so.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {ANCHORS,MID as CAST_MID} from './artist-art.js';
import {BODY_MID,BODY_ANCHORS} from './body-art.js';
import {SPRITE,SPRITE_SIZE,PORTRAIT_SIZE,EXPRESSIONS,LOOKS} from './looks.js';
import {ITEMS,HAIRS,FACES} from './wardrobe.js';
import {CUTS,READY,HAT_SHAPES,hatsFor} from './appearance.js';
import {HEADS,HATS,HAIR} from './head-anchors.js';
const MID={...CAST_MID,...BODY_MID},each=t=>typeof t.art==='object'?Object.values(t.art):null;
const D='docs/character-system/',read=f=>JSON.parse(readFileSync(D+f,'utf8')),A=read('CHARACTER_ANCHORS.json'),K=read('CLOTHING_COMPATIBILITY.json'),wear=readFileSync('artist-wear.js','utf8'),art=readFileSync('look-art.js','utf8');

test('sheet, portrait and timing are what the engine uses',()=>{
  const s=A.sheet;assert.deepEqual([s.width,s.height,s.frameWidth,s.frameHeight,s.columns],[SPRITE_SIZE.width,SPRITE_SIZE.height,SPRITE.frameWidth,SPRITE.frameHeight,SPRITE.columns]);assert.deepEqual(s.directions,SPRITE.rows);
  assert.deepEqual([A.portrait.width,A.portrait.height],[PORTRAIT_SIZE.width,PORTRAIT_SIZE.height]);assert.deepEqual(A.portrait.frames,EXPRESSIONS);assert.ok(art.includes(`frameRate:${s.frameRate}`));
  for(const l of LOOKS)assert.equal(A.characters[l.id].feetY,l.feetY);
});
test('neck and waist joins are the ones the renderer lines up by',()=>{
  for(const [id,c]of Object.entries(A.characters)){assert.equal(c.frames.length,16);c.frames.forEach((f,i)=>assert.deepEqual([...f.join.neck,...f.join.waist],ANCHORS[id][i],`${id} ${i}`));}
});
test('every anchor is inside its frame, and the body is in order from top to floor',()=>{
  for(const [id,c]of Object.entries(A.characters))for(const f of c.frames){const at=`${id} ${f.index}`;for(const [x,y]of [...Object.values(f.face),...Object.values(f.join),...f.shoulders,...f.hands,...f.feet])assert.ok(x>=0&&x<256&&y>=0&&y<384,at);
    assert.ok(f.crown<f.join.neck[1]&&f.join.neck[1]<f.shoulders[0][1]&&f.shoulders[0][1]<f.join.waist[1]&&f.join.waist[1]<f.baseline,at);assert.ok(f.hands.length&&f.feet.length,at);}
});
test('layers are drawn in the order written down',()=>{
  const line=wear.split('\n').find(l=>l.includes("put('shoes')")),order=[...line.matchAll(/put\('(\w+)'/g)].map(m=>m[1]);assert.deepEqual([...new Set(order)],K.layerOrder);
  assert.deepEqual(CUTS.filter(c=>c.hangs).map(c=>c.id).sort(),Object.entries(K.hair).filter(([,h])=>h.hangs).map(([id])=>id).sort());assert.deepEqual(Object.keys(K.layers).sort(),[...K.layerOrder].sort());
});
test('everything called working has its art, and everything in the wardrobe is in the table',()=>{
  const has=n=>assert.ok(existsSync(`assets/artist/${n}.webp`)&&n in MID,n);
  for(const [id,t]of Object.entries(K.tops))if(each(t))for(const b of each(t)){has(`${b}-top`);has(`${b}-hands`);has(`${b}-top-p`);has(`${b}-back-p`);}else if(t.status==='working'){has(id==='plain'?'flannel-plain':`${id}-top`);has(`${t.art}-back`);has(`${t.art}-hands`);}
  for(const [id,t]of Object.entries(K.legs))if(each(t))for(const b of each(t)){has(`${b}-legs`);has(`${b}-skin`);has(`${b}-shoes`);}else if(t.status==='working'){has(`${id}-legs`);has(`${id}-shoes`);assert.equal(t.feetY,LOOKS.find(l=>l.id===id).feetY);}
  for(const [id,h]of Object.entries(K.hair))if(id==='buzz')for(const [f,x]of Object.entries(K.faces)){if(x.plain)has(`${f}-hair-p`);if(x.plain)has(`${f}-hair`);}else if(h.status==='working'&&id!=='shaved'){has(`${id}-hair`);has(`${id}-hair-p`);}
  for(const h of Object.values(K.hats)){assert.equal(h.status==='working',Object.keys(h.art).length>0);for(const n of Object.values(h.art)){has(n);has(`${n}-p`);}}
  for(const x of ITEMS){if(x.kind==='top')assert.equal(K.tops[x.shape]?.status,'working',x.id);if(x.kind==='legs')assert.equal(K.legs[x.shape]?.status,'working',x.id);}
  for(const h of HAIRS)assert.equal(K.hair[h.id]?.status,'working');for(const f of FACES){assert.equal(K.faces[f.id]?.status,'working');assert.ok(K.heads[K.faces[f.id].head].characters.includes(f.id));assert.equal(!!K.faces[f.id].plain,f.plain);assert.equal(K.fits[f.fit].status,'working');}
});
test('hair and hat rules name things that exist',()=>{
  const knit=s=>s==='-'?'knit':s;assert.deepEqual(Object.keys(HAT_SHAPES).map(knit),Object.keys(K.hats));
  for(const [id,h]of Object.entries(K.hair))assert.ok(K.hatModes[h.hatMode],id);
  for(const c of CUTS){assert.equal(K.hair[c.id].hatMode,c.under??'none',c.id);assert.equal(hatsFor('m1',c.id).length,c.under?5:0);}
  for(const [id,r]of Object.entries(READY)){assert.deepEqual({hair:r.hair,hats:r.hats.map(knit),...(r.always?{always:true}:{})},K.ready[id]);assert.equal(K.hair[r.hair].hatMode,'own');}
  for(const t of [...Object.values(K.tops),...Object.values(K.legs)])assert.ok(t.fit==='each'||K.fits[t.fit]);for(const f of Object.values(K.fits)){assert.equal(f.status==='working',f.masters.length>0);for(const h of f.heads)assert.ok(K.heads[h]);}
});
test('the documents are there, and the pictures they show exist',()=>{
  for(const f of ['MASTER_SPRITE_SPEC.md','ASSET_GENERATION_GUIDE.md','SPRITE_VALIDATION_GUIDE.md','CHARACTER_CREATOR.md']){const t=readFileSync(D+f,'utf8');for(const [,p]of t.matchAll(/\]\((?!http|#)([^)#]+)/g))assert.ok(existsSync(D+p),`${f}: ${p}`);}
});

test('every head, cut and hat has its anchors from each side and close up',()=>{
  const from=['down','left','right','up','portrait'];
  for(const f of FACES)for(const d of from){const e=HEADS[f.id][d];assert.ok(e.crown<e.temples[1]&&e.temples[0]<e.temples[1],`${f.id} ${d}`);if(d!=='up'){assert.ok(e.crown<e.brow&&e.brow<e.eyes[1]&&e.eyes[1]<e.eyes[3],`${f.id} ${d}`);if(e.neck)assert.ok(e.eyes[3]<e.neck[1]);}}
  for(const c of CUTS.filter(c=>c.on))for(const d of from)assert.ok(HAIR[c.id][d].crown<HAIR[c.id][d].tip,`${c.id} ${d}`);
  for(const s of Object.keys(HAT_SHAPES))for(const d of from)assert.ok(HATS[s][d].hem.length>4,`${s} ${d}`);
  for(const c of CUTS.filter(c=>c.hangs||c.wide))for(const p of ['rear','rear-p'])assert.ok(existsSync(`assets/artist/${c.id}-${p}.webp`),c.id);
});
