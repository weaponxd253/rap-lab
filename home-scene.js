// The artist's home base: the bedroom studio. Purely visual; career rules live in career.js.
import * as Phaser from 'phaser';
import {lookFor} from './looks.js';
import {preloadLook,prepareLook,spriteKey,frameIndex,walkKey,feetOrigin} from './look-art.js';

export const W=1672,H=941;
// Where the artist stands for each activity: feet position and which way they face on arrival.
const SPOTS={
  idle:{x:780,y:760,face:'down'},
  desk:{x:1140,y:690,face:'up'},
  mic:{x:1330,y:700,face:'right'},
  bed:{x:470,y:690,face:'left'},
  door:{x:W+140,y:780,face:'right'}
};
const ACTION_SPOT={write:'desk',record:'mic',rest:'bed',release:'idle',perform:'door'};
const FONT='"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
const SPEED=420; // pixels a second
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Characters further from the camera draw a little smaller.
const depthScale=y=>.8+(y-600)*.0012;

export class HomeScene extends Phaser.Scene{
  constructor(){super('home');}
  init(data){this.build=data.build;this.look=lookFor(this.build);this.startSpot=data.spot||'idle';}
  preload(){this.load.image('bg-bedroom','assets/backgrounds/bedroom.webp');preloadLook(this,this.look);}
  create(){
    prepareLook(this,this.look);
    this.add.image(0,0,'bg-bedroom').setOrigin(0);
    const spot=SPOTS[this.startSpot==='door'?'idle':this.startSpot];
    this.artist=this.add.sprite(spot.x,spot.y,spriteKey(this.look),frameIndex(spot.face)).setOrigin(.5,feetOrigin(this.look)).setScale(depthScale(spot.y));
    if(this.startSpot==='door')this.enterFromDoor();else this.breathe();
  }
  breathe(){
    this.tweens.killTweensOf(this.artist);const base=this.artist.scaleY;
    if(!reducedMotion)this.tweens.add({targets:this.artist,scaleY:{from:base,to:base*1.012},duration:1400,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
  }
  // Walk to a spot, then face the way the spot says. Resolves when they arrive.
  goTo(name){
    const spot=SPOTS[name],a=this.artist;
    this.tweens.killTweensOf(a);a.setScale(depthScale(a.y));
    const dx=spot.x-a.x,dy=spot.y-a.y,distance=Math.hypot(dx,dy);
    if(reducedMotion||distance<4){a.setPosition(spot.x,spot.y).setScale(depthScale(spot.y)).setFrame(frameIndex(spot.face));this.breathe();return Promise.resolve();}
    a.play(walkKey(this.look,Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')));
    return new Promise(resolve=>this.tweens.add({targets:a,x:spot.x,y:spot.y,scale:depthScale(spot.y),duration:distance/SPEED*1000,onComplete:()=>{a.stop();a.setFrame(frameIndex(spot.face));this.breathe();resolve();}}));
  }
  enterFromDoor(){this.artist.setPosition(SPOTS.door.x,SPOTS.door.y);return this.goTo('idle');}
  act(action){return this.goTo(ACTION_SPOT[action]??'idle');}
  // A short floating message above the artist's head.
  pop(text,color='#d8f780'){
    const t=this.add.text(this.artist.x,this.artist.y-this.artist.displayHeight*.95,text,{fontFamily:FONT,fontSize:'38px',fontStyle:'700',color,stroke:'#0b0c0b',strokeThickness:8,align:'center'}).setOrigin(.5).setDepth(20);
    this.tweens.add({targets:t,y:t.y-70,alpha:{from:1,to:0},delay:900,duration:900,onComplete:()=>t.destroy()});
  }
}
