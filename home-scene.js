// The artist's home base: the bedroom studio, as a small walkable hub.
// Walk with WASD or the arrow keys, or click the floor. Objects are hotspots: click one, or stand by it and press E.
// Purely visual: the scene tells the page which hotspot was chosen, and career rules live in career.js.
import * as Phaser from 'phaser';
import {lookFor} from './looks.js';
import {preloadLook,prepareLook,spriteKey,frameIndex,walkKey,feetOrigin} from './look-art.js';

export const W=1672,H=941;
// The open floor in front of the furniture, where feet can go.
export const FLOOR={left:100,right:1600,top:700,bottom:915};
// rect: the object in the art [x, y, width, height]. stand: where the artist stands to use it, and which way they face.
// Labels here are defaults: apartment.js gives each object its words for the year, through setObjects().
export const HOTSPOTS=[
  {id:'bed',label:'Bed',verb:'Rest',rect:[40,430,325,225],stand:{x:430,y:720,face:'left'}},
  {id:'phone',label:'Phone',verb:'Messages',rect:[368,470,104,140],stand:{x:420,y:712,face:'up'}},
  {id:'wardrobe',label:'Wardrobe',verb:'Outfits',rect:[485,330,215,300],stand:{x:595,y:715,face:'up'}},
  {id:'magazines',label:'Magazines',verb:'Reviews and press',rect:[748,500,135,128],stand:{x:815,y:712,face:'up'}},
  {id:'notebook',label:'Notebook',verb:'Write',rect:[960,440,110,85],stand:{x:1015,y:715,face:'up'}},
  {id:'laptop',label:'Laptop',verb:'Music and stats',rect:[1072,395,123,100],stand:{x:1135,y:715,face:'up'}},
  {id:'radio',label:'Radio',verb:'News and the countdown',rect:[1197,400,54,80],stand:{x:1225,y:712,face:'up'}},
  {id:'calendar',label:'Calendar',verb:'This month',rect:[1338,182,84,96],stand:{x:1395,y:722,face:'up'}},
  {id:'mic',label:'Mic',verb:'Record',rect:[1362,318,140,372],stand:{x:1330,y:735,face:'right'}},
  {id:'plaques',label:'Plaques',verb:'Achievements',rect:[1480,192,80,122],stand:{x:1505,y:730,face:'up'}},
  {id:'exit',label:'Door',verb:'The city',rect:[1590,640,82,290],stand:{x:1590,y:800,face:'right'}}
];
export const DEVICE_ART=['desk-tapes','computer-retro-pc','computer-net-pc','computer-laptop-2000s','computer-laptop-2010s','computer-laptop-modern',
  'phone-landline','phone-pager','phone-brick','phone-flip','phone-keyboard','phone-smartphone','phone-modern'];
export const PLAQUES=['gold-single','platinum-single','multi-platinum','gold-album','platinum-album','diamond'];
const IDLE={x:780,y:770,face:'down'},OFFSTAGE={x:W+140,y:800};
const ACTION_SPOT={write:'notebook',record:'mic',release:'laptop',rest:'bed',perform:'exit',rehearse:'mic'};
const NEAR=95,SPEED=400; // pixels, pixels a second
const FONT='"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
// The system setting, or the game's own Reduce motion (display.js puts .reduce-motion on <html>).
const reducedMotion=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
// Characters further from the camera draw a little smaller.
const depthScale=y=>.8+(y-600)*.0012;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// Keys belong to the page while the player types or uses a panel.
const inPanel=el=>!!el?.closest?.('input,select,textarea,dialog,.spot-panel');

export class HomeScene extends Phaser.Scene{
  constructor(){super('home');}
  init(data){this.build=data.build;this.look=lookFor(this.build);this.startSpot=data.spot||'idle';this.guests=data.guests??[];this.goalId=data.goal??null;this.objects=data.objects??null;this.badges=data.badges??{};this.plaque=data.plaque??null;this.devices=data.devices??null;this.guest=null;if(this.startSpot==='outside')this.controls=false;this.controls=true;this.walking=null;this.near=null;this.hovered=null;this.facing='down';}
  preload(){this.load.image('bg-bedroom','assets/backgrounds/bedroom.webp');this.load.image('wall-calendar','assets/ui/activities/calendar.webp');
    for(const p of PLAQUES)this.load.image(`plaque-${p}`,`assets/ui/plaques/${p}.webp`);
    for(const d of DEVICE_ART)this.load.image(`dev-${d}`,`assets/devices/${d}.webp`);preloadLook(this,this.look);for(const g of this.guests)preloadLook(this,g);}
  create(){
    prepareLook(this,this.look);for(const g of this.guests)prepareLook(this,g);
    this.add.image(0,0,'bg-bedroom').setOrigin(0).setInteractive().on('pointerdown',p=>this.clickFloor(p));
    this.drawExit();
    // The calendar on the wall, and the best plaque over the framed record once there is one.
    this.add.image(1380,230,'wall-calendar').setDisplaySize(84,84).setDepth(2);
    this.plaqueArt=this.add.image(1520,253,'plaque-gold-single').setDepth(2).setVisible(false);
    this.badgeLayer=this.add.container(0,0).setDepth(28);
    // What you own: the phone on the nightstand and the computer (or the tapes) on the desk, over the laptop in the art.
    this.deskArt=this.add.image(1133,494,'dev-desk-tapes').setOrigin(.5,1).setDepth(2);this.phoneArt=this.add.image(428,502,'dev-phone-landline').setOrigin(.5,1).setDepth(2);
    this.outline=this.add.graphics().setDepth(5);
    // The current objective: a lime arrow bobbing over the object.
    this.goal=this.add.graphics().setDepth(29).fillStyle(0xd8f780,1).fillTriangle(-22,-30,22,-30,0,0).lineStyle(4,0x0b0c0b,1).strokeTriangle(-22,-30,22,-30,0,0).setVisible(false);
    this.setGoal(this.goalId);
    this.label=this.add.text(0,0,'',{fontFamily:FONT,fontSize:'22px',fontStyle:'600',color:'#f1f3ea',backgroundColor:'#0b0c0bd9'}).setOrigin(.5,1).setDepth(30).setVisible(false);
    this.hints=this.add.graphics().setDepth(4);
    this.zones={};
    for(const h of HOTSPOTS){
      const [x,y,w,hh]=h.rect;
      this.zones[h.id]=this.add.zone(x,y,w,hh).setOrigin(0).setInteractive({useHandCursor:true})
        .on('pointerover',()=>{this.hovered=h;this.refreshHighlight();})
        .on('pointerout',()=>{if(this.hovered===h){this.hovered=null;this.refreshHighlight();}})
        .on('pointerdown',(p,lx,ly,e)=>{e?.stopPropagation?.();if(this.controls)this.use(h.id);});
    }
    // door: walk in now. outside: wait off screen until enter() is called.
    const start=['door','outside'].includes(this.startSpot)?OFFSTAGE:IDLE;
    this.artist=this.add.sprite(start.x,start.y,spriteKey(this.look),frameIndex('down')).setOrigin(.5,feetOrigin(this.look)).setScale(depthScale(start.y)).setDepth(10);
    this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT',false);
    const onKey=e=>{
      if(!this.controls||e.repeat||inPanel(e.target)||!this.near)return;
      // Enter and Space still press a focused button; E always uses the nearby object.
      if(e.code==='KeyE'||(['Enter','Space'].includes(e.code)&&!e.target?.closest?.('button,a'))){e.preventDefault();this.use(this.near.id);}
    };
    this.input.keyboard.on('keydown',onKey);
    this.events.once('shutdown',()=>{this.input.keyboard.off('keydown',onKey);this.stopWalk();});
    this.setObjects(this.objects);this.setBadges(this.badges);this.setPlaque(this.plaque);this.setDevices(this.devices);
    if(this.startSpot==='door')this.walkTo(IDLE.x,IDLE.y,IDLE.face);else this.breathe();
  }
  // ---------- what's in the room ----------
  // objects: [{id,label,verb}] from apartment.js, for this year; an object left out isn't in the room.
  setObjects(list){
    this.objects=list;const here=new Map((list??HOTSPOTS).map(o=>[o.id,o]));
    for(const h of HOTSPOTS){const o=here.get(h.id);h.present=!!o;if(o){h.label=o.label;h.verb=o.verb;}this.zones?.[h.id]?.setVisible(!!o);if(this.zones?.[h.id]?.input)this.zones[h.id].input.enabled=!!o;}
    if(this.hovered&&!this.hovered.present)this.hovered=null;
    this.refreshHighlight?.();this.drawOutlines();
  }
  // A badge on each object that needs you: a count, or "!" on the bed when you're too tired.
  setBadges(map={}){
    this.badges=map;if(!this.badgeLayer)return;this.badgeLayer.removeAll(true);
    for(const h of HOTSPOTS){
      const n=map[h.id];if(!n||!h.present)continue;
      const [x,y,w]=h.rect,warn=h.id==='bed',cx=Math.min(W-30,x+w-4),cy=Math.max(30,y+4);
      const c=this.add.circle(cx,cy,22,warn?0xff9a4d:0xd8f780).setStrokeStyle(4,0x0b0c0b);
      const t=this.add.text(cx,cy,warn?'!':String(Math.min(n,9)),{fontFamily:FONT,fontSize:'30px',fontStyle:'700',color:'#0b0c0b'}).setOrigin(.5);
      this.badgeLayer.add([c,t]);
    }
  }
  // devices: {phone, desk}: art names from tech.js (files in assets/devices/). Null keeps the room as drawn.
  setDevices(d){
    this.devices=d;if(!this.deskArt)return;
    const show=(img,name,size)=>{if(!name||!DEVICE_ART.includes(name)){img.setVisible(false);return;}img.setTexture(`dev-${name}`).setVisible(true);const t=img.texture.getSourceImage();
      if(size.w)img.setDisplaySize(size.w,size.w*t.height/t.width);else img.setDisplaySize(size.h*t.width/t.height,size.h);};
    const desk=d?.desk;show(this.deskArt,desk,desk==='desk-tapes'?{w:140}:/-pc$/.test(desk??'')?{h:118}:{w:132});
    const ph=d?.phone;show(this.phoneArt,ph,ph==='phone-landline'?{h:58}:{h:40});
  }
  // The best plaque on the wall: one of PLAQUES, or null for the plain framed record.
  setPlaque(id){
    this.plaque=id;if(!this.plaqueArt)return;
    if(!id||!PLAQUES.includes(id)){this.plaqueArt.setVisible(false);return;}
    this.plaqueArt.setTexture(`plaque-${id}`).setVisible(true);const tex=this.plaqueArt.texture.getSourceImage();
    this.plaqueArt.setDisplaySize(118*tex.width/tex.height,118);
  }
  drawExit(){
    // Light spilling in from the hallway, so the way out reads at a glance.
    const g=this.add.graphics().setDepth(2);
    for(let i=0;i<14;i++){g.fillStyle(0xffd59a,.035*(14-i)/14);g.fillRect(W-12-i*7,600,12+i*7,330);}
    this.add.text(W-30,606,'EXIT ›',{fontFamily:FONT,fontSize:'26px',fontStyle:'700',color:'#d8f780',stroke:'#0b0c0b',strokeThickness:6}).setOrigin(1,0).setDepth(3);
  }

  // ---------- movement ----------
  update(time,delta){
    if(!this.artist)return;
    const k=this.keys,a=this.artist;
    let dx=0,dy=0;
    if(this.controls&&!inPanel(document.activeElement)){
      dx=(k.D.isDown||k.RIGHT.isDown?1:0)-(k.A.isDown||k.LEFT.isDown?1:0);
      dy=(k.S.isDown||k.DOWN.isDown?1:0)-(k.W.isDown||k.UP.isDown?1:0);
    }
    if(dx||dy){
      this.byKeys=true;
      if(this.walking)this.stopWalk();
      const len=Math.hypot(dx,dy),step=SPEED*delta/1000;
      a.x=clamp(a.x+dx/len*step,FLOOR.left,FLOOR.right);a.y=clamp(a.y+dy/len*step,FLOOR.top,FLOOR.bottom);
      a.setScale(depthScale(a.y));
      const dir=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
      if(a.anims.currentAnim?.key!==walkKey(this.look,dir)||!a.anims.isPlaying){this.tweens.killTweensOf(a);a.play(walkKey(this.look,dir));}
      this.facing=dir;this.keyWalking=true;
    }else if(this.keyWalking){this.keyWalking=false;a.stop();a.setFrame(frameIndex(this.facing));this.breathe();}
    this.updateNear();
    if(this.guest)this.sortDepth();
  }
  updateNear(){
    const a=this.artist;let best=null,bestD=NEAR;
    for(const h of HOTSPOTS){if(h.present===false)continue;const d=Math.hypot(h.stand.x-a.x,(h.stand.y-a.y)*.6);if(d<bestD){best=h;bestD=d;}}
    if(best!==this.near){this.near=best;this.refreshHighlight();this.events.emit('near',best?.id??null);}
  }
  refreshHighlight(){
    // The object you're next to gets a tag only while you walk with the keys, where E would use it. A mouse has the hover.
    const h=this.controls?(this.hovered??(this.byKeys?this.near:null)):null;
    this.outline.clear();this.tweens.killTweensOf(this.outline);
    if(!h){this.label.setVisible(false);return;}
    const [x,y,w,hh]=h.rect,k=this.unit();
    this.outline.lineStyle(Math.max(2,1.5*k),0xd8f780,.8).strokeRoundedRect(x-4,y-4,w+8,hh+8,12);
    this.outline.setAlpha(1);if(!reducedMotion())this.tweens.add({targets:this.outline,alpha:{from:1,to:.4},duration:700,yoyo:true,repeat:-1});
    // A small tag over the object, the same size on every screen however far the room is scaled down.
    const key=h===this.near&&!this.sys.game.device.input.touch?'  E':'';
    this.label.setFontSize(Math.round(13*k)).setPadding(Math.round(7*k),Math.round(3*k)).setText(`${h.label} · ${h.verb}${key}`);
    const half=this.label.width/2+6;
    this.label.setPosition(clamp(x+w/2,half,W-half),Math.max(this.label.height+6,y-8)).setVisible(true);
  }
  // Canvas pixels to one on the page.
  unit(){const c=this.sys.game.canvas.getBoundingClientRect().width;return c?W/c:1;}
  // A thin line round everything you can use, for anyone who turns it on in Settings.
  setOutlines(on){if(this.outlinesOn===on)return;this.outlinesOn=on;this.drawOutlines();}
  drawOutlines(){
    if(!this.hints)return;this.hints.clear();if(!this.outlinesOn)return;
    this.hints.lineStyle(Math.max(2,this.unit()),0xf1f3ea,.45);
    for(const h of HOTSPOTS)if(h.present!==false){const [x,y,w,hh]=h.rect;this.hints.strokeRoundedRect(x,y,w,hh,10);}
  }
  clickFloor(p){
    if(!this.controls)return;
    this.byKeys=false;this.refreshHighlight();
    this.walkTo(clamp(p.worldX,FLOOR.left,FLOOR.right),clamp(p.worldY,FLOOR.top,FLOOR.bottom));
  }
  stopWalk(){this.tweens.killTweensOf(this.artist);this.walking?.resolve(false);this.walking=null;}
  // Walk to a point, then face `face`. Resolves true on arrival, false if interrupted.
  walkTo(x,y,face){
    const a=this.artist;this.stopWalk();this.tweens.killTweensOf(a);
    const dx=x-a.x,dy=y-a.y,distance=Math.hypot(dx,dy);
    const arrive=()=>{a.stop();this.facing=face??this.facing;a.setFrame(frameIndex(this.facing));this.breathe();};
    if(reducedMotion()||distance<4){a.setPosition(x,y).setScale(depthScale(y));arrive();return Promise.resolve(true);}
    this.facing=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
    a.play(walkKey(this.look,this.facing));
    return new Promise(resolve=>{
      this.walking={resolve};
      this.tweens.add({targets:a,x,y,scale:depthScale(y),duration:distance/SPEED*1000,onComplete:()=>{this.walking=null;arrive();resolve(true);}});
    });
  }
  breathe(){
    const a=this.artist;this.tweens.killTweensOf(a);a.setScale(depthScale(a.y));const base=a.scaleY;
    if(!reducedMotion())this.tweens.add({targets:a,scaleY:{from:base,to:base*1.012},duration:1400,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
  }

  // ---------- hotspots ----------
  enter(){return this.walkTo(IDLE.x,IDLE.y,IDLE.face);}
  goToHotspot(id){this.byKeys=false;const h=HOTSPOTS.find(h=>h.id===id)??HOTSPOTS.at(-1);return this.walkTo(h.stand.x,h.stand.y,h.stand.face);}
  // The player chose a hotspot: walk there, then tell the page (through the game's event bus).
  async use(id){if(await this.goToHotspot(id))this.game.events.emit('home-hotspot',id);}
  // Turn player control on or off, e.g. while a panel is open.
  setControls(on){this.controls=on;if(!on){this.hovered=null;if(this.keyWalking){this.keyWalking=false;this.artist.stop();this.artist.setFrame(frameIndex(this.facing));}}this.refreshHighlight();}
  // Animate the artist doing an action: walk to the right object (out the door for a show).
  async act(action){
    await this.goToHotspot(ACTION_SPOT[action]??'laptop');
    if(action==='perform')await this.walkTo(OFFSTAGE.x,OFFSTAGE.y,'right');
  }
  setGoal(id){
    this.goalId=id;const h=HOTSPOTS.find(h=>h.id===id);
    this.tweens.killTweensOf(this.goal);
    if(!h){this.goal.setVisible(false);return;}
    const [x,y,w]=h.rect,top=Math.max(70,y-(id==='exit'?60:70));
    this.goal.setPosition(x+w/2,top).setVisible(true);
    if(!reducedMotion())this.tweens.add({targets:this.goal,y:top-16,duration:600,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
  }

  // ---------- visitors ----------
  // Someone comes in through the door and stops beside the artist, facing them.
  async visit(look){
    if(this.guest)return;
    const a=this.artist,side=a.x-170<FLOOR.left?1:-1,x=a.x+side*170,y=clamp(a.y+30,FLOOR.top,FLOOR.bottom);
    this.guest=this.add.sprite(OFFSTAGE.x,OFFSTAGE.y,spriteKey(look),frameIndex('left')).setOrigin(.5,feetOrigin(look)).setScale(depthScale(OFFSTAGE.y));
    this.guestLook=look;this.sortDepth();
    this.facing=side<0?'left':'right';a.setFrame(frameIndex(this.facing));
    await this.moveGuest(x,y,side<0?'right':'left');
  }
  async leaveVisit(){
    if(!this.guest)return;
    await this.moveGuest(OFFSTAGE.x,OFFSTAGE.y,'right');
    this.guest?.destroy();this.guest=null;
  }
  moveGuest(x,y,face){
    const g=this.guest,look=this.guestLook,dx=x-g.x,dy=y-g.y,distance=Math.hypot(dx,dy);
    const done=()=>{g.stop();g.setFrame(frameIndex(face));};
    if(reducedMotion()||distance<4){g.setPosition(x,y).setScale(depthScale(y));done();return Promise.resolve();}
    g.play(walkKey(look,Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')));
    return new Promise(r=>this.tweens.add({targets:g,x,y,scale:depthScale(y),duration:distance/SPEED*1000,onUpdate:()=>this.sortDepth(),onComplete:()=>{done();r();}}));
  }
  // Whoever stands nearer the camera draws in front.
  sortDepth(){this.artist.setDepth(10+this.artist.y/1000);this.guest?.setDepth(10+this.guest.y/1000);}

  // A short floating message above the artist's head.
  pop(text,color='#d8f780'){
    const a=this.artist,t=this.add.text(a.x,a.y-a.displayHeight*.95,text,{fontFamily:FONT,fontSize:'38px',fontStyle:'700',color,stroke:'#0b0c0b',strokeThickness:8,align:'center'}).setOrigin(.5).setDepth(20);
    this.tweens.add({targets:t,y:t.y-70,alpha:{from:1,to:0},delay:900,duration:900,onComplete:()=>t.destroy()});
  }
}
