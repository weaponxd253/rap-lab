import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {performanceStage,stageRoom,audienceLayout,STAGE_ART} from './performance-visuals.js';
import {VENUES} from './live.js';
import * as Fest from './festivals.js';
import * as Tour from './tour.js';
import {freshBuild} from './model.js';
import * as C from './career.js';

// Run the actual scene init/preload/draw paths with a small display adapter. Node tests need
// no DOM, GPU or installed browser; Phaser's runtime is checked separately in the browser.
const hooks=registerHooks({resolve(specifier,context,next){
  if(specifier==='phaser')return {url:'data:text/javascript,export class Scene{};export const BlendModes={ADD:1};',shortCircuit:true};
  return next(specifier,context);
}});
const {FreestyleScene}=await import('./stage-scene.js');
const {SetScene}=await import('./set-scene.js');hooks.deregister();
globalThis.document={documentElement:{classList:{contains:()=>false}}};
globalThis.matchMedia=()=>({matches:false});
function sceneFor(Scene,options={}){
  const scene=new Scene();scene.init({build:freshBuild(),...options});scene.drawn=[];scene.loaded=[];
  function item(kind,args){const data={},obj={kind,args,anims:{},destroyed:false};
    for(const name of ['setOrigin','setScale','setBlendMode','setAlpha','setAngle','setDisplaySize','setCrop','setTint','setDepth','setText','setLetterSpacing','on','play','add'])obj[name]=()=>obj;
    obj.setData=(k,v)=>(data[k]=v,obj);obj.getData=k=>data[k];obj.setFrame=n=>(obj.frame=n,obj);obj.destroy=()=>obj.destroyed=true;
    scene.drawn.push(obj);return obj;
  }
  scene.add={};for(const kind of ['image','sprite','container','particles','text'])scene.add[kind]=(...args)=>item(kind,args);
  scene.add.graphics=()=>{const g={};for(const k of ['fillStyle','fillRoundedRect','lineStyle','strokeRoundedRect'])g[k]=()=>g;return g;};
  scene.textures={exists:()=>false};scene.load={on(){},once(){},off(){},image:(...args)=>scene.loaded.push(['image',...args]),spritesheet:(...args)=>scene.loaded.push(['spritesheet',...args])};scene.events={once(){}};
  scene.anims={exists:()=>true};scene.tweens={add(){}};return scene;
}

test('each venue resolves its existing art, geometry, DJ and audience independently of the setlist',()=>{
  for(const v of VENUES){
    const stage=performanceStage({venueId:v.id});assert.equal(stage.id,v.id);assert.ok(stage.scale>0);assert.ok(stage.dj&&stage.rows>=1);
    assert.ok(existsSync(stage.bg??'assets/backgrounds/venue.webp'));
    for(const Scene of [FreestyleScene,SetScene]){
      const scene=sceneFor(Scene,{stage,show:{}});scene.preload();scene.drawVenue();
      const bg=scene.loaded.find(x=>x[0]==='image'&&x[1]===scene.bgKey);assert.equal(bg[2],stage.bg??'assets/backgrounds/venue.webp');
      assert.equal(scene.artistScale,stage.scale);assert.equal(scene.micX,stage.micX);assert.equal(scene.feetY,stage.feetY);
      assert.ok(scene.crowd.length>0);assert.ok(scene.crowd.every(p=>p.args[2]==='audience'));assert.ok(scene.dj);
      assert.ok(!scene.drawn.some(p=>['crowd','crowd-hands'].includes(p.args[2])));
    }
  }
});
test('a no-setlist local tour date uses a generic club instead of the Underground',()=>{
  const s=C.startCareer(freshBuild());s.tour={dates:[{n:1,venue:'underground',city:'new-york',sold:175,capacity:300}]};s.pendingTour=1;
  const v=Tour.stageVenue(s),stage=performanceStage({venueId:v.id,touring:true,attendance:Tour.current(s).sold,capacity:v.max});
  assert.equal(stage.id,'tour-club');assert.equal(stage.bg,'assets/venues/nightclub.webp');
  const scene=sceneFor(FreestyleScene,{stage});scene.preload();scene.drawVenue();assert.equal(scene.bgKey,'stage-tour-club');assert.ok(scene.crowd.length>0);
  s.tour.dates[0].venue='summit';const arena=performanceStage({venueId:Tour.stageVenue(s).id,touring:true});assert.equal(arena.bg,'assets/venues/arena.webp');
});
test('festival slots resolve summer or headline art for both freestyle and full-set scenes',()=>{
  for(const place of ['emerging','headliner']){
    const stage=performanceStage({venueId:'festival-any',festivalStage:Fest.stageFor({place})});
    assert.match(stage.bg,new RegExp(place==='emerging'?'festival-summer':'festival-headline'));
    for(const Scene of [FreestyleScene,SetScene]){const scene=sceneFor(Scene,{stage,show:{}});scene.preload();scene.drawVenue();assert.equal(scene.room.url,stage.bg);assert.equal(scene.crowd.length,audienceLayout(stage).length);}
  }
});
test('radio and label office interiors remain private rooms without a stage crowd or DJ',()=>{
  for(const room of [{key:'radio',url:'assets/backgrounds/radio-classic.webp',feetY:800,micX:836},
    {key:'label',url:'assets/backgrounds/label-office.webp',feetY:810,micX:820}]){
    const scene=sceneFor(FreestyleScene,{room,stage:performanceStage({venueId:'summit'})});scene.preload();scene.drawVenue();
    assert.equal(scene.stage,null);assert.equal(scene.bgKey,room.key);assert.equal(scene.feetY,room.feetY);assert.deepEqual(scene.crowd,[]);assert.equal(scene.dj,null);
  }
});
test('attendance changes visible crowd density; date seeds vary the faces and positions consistently',()=>{
  const full=performanceStage({venueId:'summit',attendance:25000,capacity:25000,seed:'new-york:1'}),thin={...full,attendance:200};
  assert.ok(audienceLayout(full).length>audienceLayout(thin).length);assert.deepEqual(audienceLayout({...full,attendance:0}),[]);
  const a=audienceLayout(full);assert.deepEqual(a,audienceLayout(full));assert.notDeepEqual(a,audienceLayout({...full,seed:'london:2'}));
  for(const p of a){assert.ok(p.col>=0&&p.col<6);assert.ok(p.y<852+12);assert.ok(p.scale>0);}
});
test('audience reactions choose illustrated idle, fist and cheering frames; reduced motion skips lighting tweens',()=>{
  const scene=sceneFor(FreestyleScene,{stage:performanceStage()});scene.drawVenue();scene.energy=.9;scene.lastBeat=2;
  for(const p of scene.crowd){scene.crowdPose(p,3);assert.equal(p.frame,18+p.getData('col'));}
  let tweens=0;globalThis.matchMedia=()=>({matches:true});
  const still=sceneFor(FreestyleScene,{stage:performanceStage({venueId:'summit'})});still.tweens={add(){tweens++;}};still.drawVenue();assert.equal(tweens,0);
  globalThis.matchMedia=()=>({matches:false});
});
test('unknown venues fall back safely and shared stage sheets exist with the expected frame sizes',()=>{
  assert.equal(performanceStage({venueId:'unrecognized'}).id,'underground');assert.equal(stageRoom(performanceStage()),null);
  for(const [key,path,w,h] of STAGE_ART){assert.ok(existsSync(path),key);assert.ok(w>0&&h>0);}
});
test('returning to an already loaded venue reuses its background, audience, DJ and character textures',()=>{
  const scene=sceneFor(FreestyleScene,{stage:performanceStage({venueId:'velvet'})});scene.textures.exists=()=>true;scene.preload();
  assert.deepEqual(scene.loaded,[]);
});
