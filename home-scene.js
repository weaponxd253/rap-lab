// The artist's home base: the bedroom studio, as a small walkable hub.
// Walk with WASD or the arrow keys, or click the floor. Objects are hotspots: click one, or stand by it and press E.
// Purely visual: the scene tells the page which hotspot was chosen, and career rules live in career.js.
import * as Phaser from 'phaser';
import {lookFor} from './looks.js';
import {W,H,ROOMS,room} from './rooms.js';
import {preloadLook,prepareLook,spriteKey,frameIndex,walkKey,feetOrigin} from './look-art.js';

export {W,H};
// Which objects, by default. apartment.js gives each its words for the year through setObjects(); rooms.js says where they stand in
// the home you live in, which place() copies in here: rect [x, y, width, height] and stand, where you use it and which way you face.
const spot=(id,label,verb)=>({id,label,verb,rect:[0,0,1,1],stand:{x:0,y:0,face:'up'}});
export const HOTSPOTS=[spot('bed','Bed','Rest'),spot('phone','Phone','Messages'),spot('wardrobe','Wardrobe','Outfits'),spot('magazines','Magazines','Reviews and press'),spot('notebook','Notebook','Write'),spot('laptop','Laptop','Music and stats'),
  spot('radio','Radio','News and the countdown'),spot('calendar','Calendar','This month'),spot('mic','Mic','Record'),spot('plaques','Plaques','Achievements'),spot('exit','Door','The city')];
let FLOOR=ROOMS.apartment.floor;
function place(r){FLOOR=r.floor;for(const h of HOTSPOTS){const [x,y,w,hh,sx,sy,face]=r.spots[h.id];h.rect=[x,y,w,hh];h.stand={x:sx,y:sy,face};}}
place(ROOMS.apartment);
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
  init(data){this.homeId=ROOMS[data.home]?data.home:'apartment';this.room=room(this.homeId);place(this.room);this.out=this.room.door?{x:this.room.door[0],y:this.room.door[1]}:OFFSTAGE;this.build=data.build;this.look=lookFor(this.build);this.startSpot=data.spot||'idle';this.guests=data.guests??[];this.goalId=data.goal??null;this.objects=data.objects??null;this.badges=data.badges??{};this.plaque=data.plaque??null;this.devices=data.devices??null;this.guest=null;if(this.startSpot==='outside')this.controls=false;this.controls=true;this.walking=null;this.near=null;this.hovered=null;this.facing='down';}
  preload(){const r=this.room;this.load.image(`room-${this.homeId}`,r.art);if(r.front)this.load.image(`front-${this.homeId}`,r.front[0]);if(r.notebook)this.load.image('prop-notebook','assets/homes/props/notebook.webp');if(r.records)this.load.image('prop-records','assets/homes/props/records.webp');this.load.image('wall-calendar','assets/ui/activities/calendar.webp');
    for(const p of PLAQUES)this.load.image(`plaque-${p}`,`assets/ui/plaques/${p}.webp`);
    for(const d of DEVICE_ART)this.load.image(`dev-${d}`,`assets/devices/${d}.webp`);preloadLook(this,this.look);for(const g of this.guests)preloadLook(this,g);}
  create(){
    prepareLook(this,this.look);for(const g of this.guests)prepareLook(this,g);
    this.add.image(0,0,`room-${this.homeId}`).setOrigin(0).setInteractive().on('pointerdown',p=>this.clickFloor(p));
    this.drawExit();
    // The calendar on the wall, and the best plaque over the framed record once there is one.
    const r=this.room,[cx,cy,cs]=r.calendar;this.add.image(cx,cy,'wall-calendar').setDisplaySize(cs,cs).setDepth(2);
    this.plaqueArt=this.add.image(r.plaque[0],r.plaque[1],'plaque-gold-single').setDepth(2).setVisible(false);
    this.badgeLayer=this.add.container(0,0).setDepth(28);
    // What you own: the phone on the nightstand and the computer (or the tapes) on the desk, over the laptop in the art.
    this.deskArt=this.add.image(r.desk[0],r.desk[1],'dev-desk-tapes').setOrigin(.5,1).setDepth(2);this.phoneArt=this.add.image(r.phone[0],r.phone[1],'dev-phone-landline').setOrigin(.5,1).setDepth(2);
    // What the bigger homes don't have painted in, and the chair, which stands in front of the computer.
    const prop=(key,[x,y,w])=>{const p=this.add.image(x,y,key).setOrigin(.5,1).setDepth(2);if(w)p.setDisplaySize(w,w*p.height/p.width);};
    if(r.notebook)prop('prop-notebook',r.notebook);if(r.records)prop('prop-records',r.records);
    if(r.front)this.add.image(r.front[1],r.front[2],`front-${this.homeId}`).setOrigin(0).setDepth(3);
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
    const start=['door','outside'].includes(this.startSpot)?this.out:IDLE;
    this.artist=this.add.sprite(start.x,start.y,spriteKey(this.look),frameIndex('down')).setOrigin(.5,feetOrigin(this.look)).setScale(depthScale(start.y)).setDepth(10);
    if(this.room.door&&this.startSpot==='door')this.fade(this.artist,true);if(this.room.door&&this.startSpot==='outside')this.artist.setAlpha(0);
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
    const k=this.room.desk[2];const show=(img,name,size)=>{if(!name||!DEVICE_ART.includes(name)){img.setVisible(false);return;}img.setTexture(`dev-${name}`).setVisible(true);const t=img.texture.getSourceImage();
      if(size.w)img.setDisplaySize(size.w,size.w*t.height/t.width);else img.setDisplaySize(size.h*t.width/t.height,size.h);};
    const desk=d?.desk;show(this.deskArt,desk,desk==='desk-tapes'?{w:140*k}:/-pc$/.test(desk??'')?{h:118*k}:{w:132*k});
    const ph=d?.phone;show(this.phoneArt,ph,ph==='phone-landline'?{h:58}:{h:40});
  }
  // The best plaque on the wall: one of PLAQUES, or null for the plain framed record.
  setPlaque(id){
    this.plaque=id;if(!this.plaqueArt)return;
    if(!id||!PLAQUES.includes(id)){this.plaqueArt.setVisible(false);return;}
    this.plaqueArt.setTexture(`plaque-${id}`).setVisible(true);const tex=this.plaqueArt.texture.getSourceImage();
    this.plaqueArt.setDisplaySize(this.room.plaque[2]*tex.width/tex.height,this.room.plaque[2]);
  }
  // Coming in or going out by a real door: you appear in it, or go through it.
  fade(who,arriving){
    if(!this.room.door)return Promise.resolve();who.setAlpha(arriving?0:1);
    if(reducedMotion()){who.setAlpha(arriving?1:0);return Promise.resolve();}
    // On a counter of its own: walking off stops every other movement of a person.
    return new Promise(r=>this.tweens.addCounter({from:arriving?0:1,to:arriving?1:0,duration:260,onUpdate:t=>who.active&&who.setAlpha(t.getValue()),onComplete:()=>r()}));
  }
  drawExit(){
    // A door you can see needs only the word.
    if(this.room.door){const [x,y,w]=this.room.spots.exit;this.add.text(x+w/2,y-34,'EXIT',{fontFamily:FONT,fontSize:'26px',fontStyle:'700',color:'#d8f780',stroke:'#0b0c0b',strokeThickness:6}).setOrigin(.5,0).setDepth(3);return;}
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
  enter(){if(this.room.door)this.fade(this.artist,true);return this.walkTo(IDLE.x,IDLE.y,IDLE.face);}
  goToHotspot(id){this.byKeys=false;const h=HOTSPOTS.find(h=>h.id===id)??HOTSPOTS.at(-1);return this.walkTo(h.stand.x,h.stand.y,h.stand.face);}
  // The player chose a hotspot: walk there, then tell the page (through the game's event bus).
  async use(id){if(await this.goToHotspot(id)&&this.controls)this.game.events.emit('home-hotspot',id);}
  // Turn player control on or off, e.g. while a panel is open.
  setControls(on){this.controls=on;if(!on){this.hovered=null;if(this.keyWalking){this.keyWalking=false;this.artist.stop();this.artist.setFrame(frameIndex(this.facing));}}this.refreshHighlight();}
  // Animate the artist doing an action: walk to the right object (out the door for a show).
  // Change clothes on the spot.
  async dress(look){
    if(look.id===this.look.id||!this.artist)return;preloadLook(this,look);
    if(this.load.list.size){await new Promise(ok=>{this.load.once('complete',ok);this.load.start();});}
    if(!this.artist?.scene)return;this.stopWalk();prepareLook(this,look);this.look=look;this.artist.stop();this.artist.setTexture(spriteKey(look),frameIndex(this.facing)).setOrigin(.5,feetOrigin(look));this.breathe();
  }
  async act(action){
    await this.goToHotspot(ACTION_SPOT[action]??'laptop');
    if(action==='perform'){await this.walkTo(this.out.x,this.out.y,this.room.door?'up':'right');await this.fade(this.artist,false);}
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
    this.guest=this.add.sprite(this.out.x,this.out.y,spriteKey(look),frameIndex('left')).setOrigin(.5,feetOrigin(look)).setScale(depthScale(this.out.y));this.fade(this.guest,true);
    this.guestLook=look;this.sortDepth();
    this.facing=side<0?'left':'right';a.setFrame(frameIndex(this.facing));
    await this.moveGuest(x,y,side<0?'right':'left');
  }
  async leaveVisit(){
    if(!this.guest)return;
    await this.moveGuest(this.out.x,this.out.y,this.room.door?'up':'right');await this.fade(this.guest,false);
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
