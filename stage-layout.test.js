import test from 'node:test';
import assert from 'node:assert/strict';
import {stageLayout,WIDE,upSize,upText} from './stage-layout.js';
import {performanceStage} from './performance-visuals.js';
import {ROOMS} from './labels.js';
import {VENUES} from './live.js';
import * as Show from './show.js';
import * as F from './freestyle.js';
import {freshBuild} from './model.js';

test('sideways and desktop keep the art\'s own layout',()=>{
  for(const [w,h] of [[1440,900],[844,390],[1024,768],[700,700],[0,0],[undefined,undefined]])assert.equal(stageLayout(w,h),WIDE);
});
const PHONES=[[390,844],[390,664],[360,560],[320,480],[430,932],[768,1024],[412,1200]];
test('upright fills the screen, with the room covering its part and the artist in it',()=>{
  for(const [w,h] of PHONES)for(const v of VENUES)for(const meters of [true,false]){
    const micX=performanceStage({venueId:v.id}).micX,L=stageLayout(w,h,{micX,meters}),{x,y,scale}=L.world,at=`${w}x${h} ${v.id}`;
    assert.ok(L.up,at);assert.ok(Math.abs(L.H/L.W-Math.min(h/w,2.4))<.01,at);
    assert.ok(x<=0&&x+1672*scale>=L.W-.01,at);assert.ok(y<=0&&y+941*scale>=L.art-.01,at);
    const artist=x+micX*scale;assert.ok(artist>L.W*.2&&artist<L.W*.8,at);
    assert.ok(L.laneTop>=L.art&&L.hit.y>L.laneTop+200&&L.hit.y<L.H-100,at);
    // You see a word at least 0.8 seconds before it is due.
    assert.ok((L.hit.y-L.laneTop-96)/L.speed>=.8,`${at} ${(L.hit.y-L.laneTop-96)/L.speed}`);
  }
});
test('an artist who stands low in a room keeps their shoes',()=>{
  for(const [w,h] of PHONES)for(const room of Object.values(ROOMS)){const L=stageLayout(w,h,room),feet=L.world.y+room.feetY*L.world.scale;assert.ok(feet<L.art-8,`${w}x${h} ${room.url} ${feet} ${L.art}`);assert.ok(L.world.y+941*L.world.scale>=L.art-.01);}
});
test('words never sit on top of each other upright',()=>{
  const build=freshBuild(),song={id:1,title:'Paper',type:'lyrical',quality:70,energy:60,parts:{}};
  for(const [w,h] of PHONES){const L=stageLayout(w,h,{meters:true});
    for(const r of [F.createRound(build,()=>.5),Show.songRound(build,song,{stamina:50,confidence:50,crowd:50})]){
      const t=r.notes.map(n=>n.time).sort((a,b)=>a-b);for(let i=1;i<t.length;i++)assert.ok((t[i]-t[i-1])*L.speed>=52,`${w}x${h} ${((t[i]-t[i-1])*L.speed).toFixed(0)}`);}}
});
test('upright cards speak about tapping, in readable type',()=>{
  assert.equal(upText('TAP, CLICK OR PRESS SPACE TO HIT THE STAGE'),'TAP TO HIT THE STAGE');assert.equal(upText('TAP OR PRESS SPACE TO RETRY · ESC TO LEAVE'),'TAP TO RETRY');
  assert.equal(upText('SPACE OR 1 FOR THE FIRST  ·  2 FOR THE SECOND'),'TAP YOUR CHOICE');assert.equal(upText('TAP, SPACE OR 1'),'TAP YOUR CHOICE');assert.equal(upText('HIT 90%'),'HIT 90%');
  assert.ok(parseFloat(upSize('22px'))*360/940>=11.8);
});
