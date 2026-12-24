import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from './makeup.js';
import * as W from './wardrobe.js';
import * as F from './fashion.js';
import * as C from './career.js';
import {wearKey} from './looks.js';
import {freshBuild} from './model.js';
import {paintMakeup,maskOf} from './artist-wear.js';
const career=()=>C.startCareer(freshBuild(),{artistId:'t',startYear:1999}),RED={lips:['red','matte'],liner:'black'};
test('makeup is checked, kept in one order, and nothing on is null',()=>{
  for(const l of M.LOOKS)assert.ok(M.valid(l.makeup),l.label);
  for(const bad of [{},[],'red',{lips:'red'},{lips:['red','wet']},{lips:['beige','matte']},{paint:['red','skull']},{liner:['black']},{hat:'red'}])assert.ok(!M.valid(bad),JSON.stringify(bad));
  assert.ok(M.same({liner:'black',lips:['red','matte']},RED));assert.equal(M.put(M.put(RED,'lips',null),'liner',null),null);
  assert.deepEqual(M.put(null,'paint','blue','band'),{paint:['blue','band']});assert.deepEqual(M.put({paint:['blue','band']},'paint','red'),{paint:['red','band']},'a new color keeps the kind');
  assert.equal(M.describe({lips:['red','gloss'],paint:['white','half']}),'glossy red lipstick, white face paint (half face)');
});
test('a built artist keeps makeup through saving, and everybody else looks as they did',()=>{
  const s=career();W.setBody(s,{face:'f1',makeup:RED});assert.deepEqual(s.build.wear.makeup,M.tidy(RED));const t=JSON.parse(JSON.stringify(s));assert.deepEqual(W.body(t).makeup,RED);
  const {makeup,...bare}=s.build.wear;assert.notEqual(wearKey(s.build.wear),wearKey(bare));
  W.setBody(s,{makeup:null});assert.ok(!('makeup'in s.build.wear));assert.equal(wearKey(s.build.wear),wearKey(bare));
  W.setBody(s,{face:'flannel',makeup:RED});assert.ok(!s.build.wear?.makeup,'a ready-made artist isn\'t fitted for it');assert.equal(W.makeupOn(s),null);
  assert.throws(()=>W.setBody(s,{makeup:{paint:['red','skull']}}));
  const plain=freshBuild(),b=W.startBuild(plain,W.starting({build:plain}),{face:'m3',skin:null,hair:'buzz',hairColor:null,makeup:{paint:['black','bars']}}),made=C.startCareer(JSON.parse(JSON.stringify(b)),{artistId:'t',startYear:1999});
  assert.deepEqual(W.body(made).makeup,{paint:['black','bars']});assert.deepEqual(made.build.wear.makeup,{paint:['black','bars']});
  const bad={...freshBuild(),start:{outfit:W.starting({build:plain}),body:{face:'m3',makeup:{paint:['black','skull']}}}};assert.equal(W.makeupOn({build:bad}),null,'a broken choice is no makeup');
});
test('bold makeup helps under lights and never hurts',()=>{
  const s=career();W.setBody(s,{face:'f1'});const o=W.outfit(s),at=(m,k)=>{W.setBody(s,{makeup:m});return F.appeal(s,o,k).score;};
  assert.ok(at({paint:['red','band']},'performance')>at(null,'performance'));assert.equal(at({paint:['red','band']},'business'),at(null,'business'));assert.equal(at({lips:['nude','matte']},'performance'),at(null,'performance'));
});
test('makeup goes where its mask is and never on eyes or teeth, in any skin tone',()=>{
  const px=(r,g,b,a=255)=>[r,g,b,a],n=60;
  for(const [r,g,b]of [[70,45,35],[150,90,55],[240,205,175]])for(const [part,p]of Object.entries(M.PARTS))for(const s of p.shades)for(const [style]of p.styles??[[null]]){
    const d=Uint8ClampedArray.from([...px(230,226,220,252),...px(40,92,60,253),...px(228,224,218,254),...Array.from({length:n},(_,i)=>px(r+i%9,g+i%7,b+i%5)).flat()]),was=d.slice(),k=new Uint8ClampedArray(d.length).fill(255);k.fill(0,d.length-40);
    paintMakeup(d,{1:k,2:k,3:k},M.put(null,part,s.id,style));
    assert.deepEqual(d.slice(0,12),was.slice(0,12),`${part} ${s.id}: eyes and teeth`);assert.deepEqual(d.slice(-40),was.slice(-40),'outside the mask');assert.notDeepEqual(d.slice(12,-40),was.slice(12,-40),`${part} ${s.id} shows on ${r}`);
    for(let i=3;i<d.length;i+=4)assert.equal(d[i],was[i]);
  }
});
test('every built face has all its makeup masks',()=>{
  for(const f of W.FACES.filter(f=>f.plain))for(const i of [1,2,3])for(const p of ['','-p'])assert.ok(fs.existsSync(`assets/artist/${f.id}-mk${i}${p}.webp`),`${f.id} ${i}${p}`);
  for(const k of ['lips','shadow','cheeks','liner','light',...M.PARTS.paint.styles.map(([s])=>s)])assert.ok(maskOf(k)[0]>0&&maskOf(k)[1]>=0,k);
  assert.match(fs.readFileSync('scripts/cut-bodies.py','utf8'),/makeup-masks\.py/);
});
