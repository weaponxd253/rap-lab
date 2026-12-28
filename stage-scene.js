// Phaser scene for the freestyle minigame, set in the underground venue.
// Game rules live in freestyle.js; this file only loads art, draws and handles input.
import * as Phaser from 'phaser';
import {createRound,press,expire,finishRound,roundLength,secondsPerBeat,rating} from './freestyle.js';
import {scheduleBeat} from './beat.js';
import {audioEngine} from './audio-engine.js';
import {FreestyleAudio} from './freestyle-audio.js';
import {lookFor,expressionForGrade} from './looks.js';
import {preloadLook,prepareLook,spriteKey,portraitKey,frameIndex,walkKey,feetOrigin} from './look-art.js';
import {stageLayout,upSize,upText} from './stage-layout.js';
import {performanceStage,stageRoom,audienceLayout,STAGE_ART,STAGE_FX as FX} from './performance-visuals.js';

// Logical size matches the background art, so rooms and characters draw at 1:1.
export const W=1672,H=941;
const FEET_Y=538,MIC_X=840,WALK_FROM=430;
export const C={line:0x2c302b,muted:0x8d948b,text:0xf1f1e8,lime:0xd8f780,orange:0xec8853,dark:0x0b0c0b};
export const FONT='"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
export const css=n=>'#'+n.toString(16).padStart(6,'0');
// The system setting, or the game's own Reduce motion (display.js puts .reduce-motion on <html>).
export const reducedMotion=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;

export class FreestyleScene extends Phaser.Scene{
  constructor(key='freestyle'){super(key);}
  init(data){
    this.audioSession=new FreestyleAudio();this.startSerial=0;this.playback=null;this.currentInstrumental=null;this.pendingRound=null;
    this.freestyleAudio=data.freestyleAudio??{context:'underground'};this.onInstrumental=data.onInstrumental??(()=>{});
    this.onAudioError=data.onAudioError??(()=>{});this.onLoading=data.onLoading??(()=>{});
    this.onReady=data.onReady??(()=>{});
    this.build=data.build;this.look=lookFor(this.build);this.onResult=data.onResult||(()=>{});this.onStart=data.onStart||(()=>{});
    this.once=!!data.once;this.introTitle=data.introTitle||'STEP IN THE CYPHER';this.practice=data.practice??0;this.onDone=data.onDone||(()=>{});this.venueLine=data.venueLine||'LIVE AT THE UNDERGROUND';this.doneLine=data.doneLine||null;this.hideRewards=!!data.hideRewards;
    // room: freestyle somewhere other than the venue, e.g. on air at a radio station. {key, url, feetY, micX}
    this.stage=data.room?null:data.stage??performanceStage();
    this.room=data.room??(this.stage?stageRoom(this.stage):null);this.bgKey=this.room?.key??'bg-venue';
    this.artistScale=this.room?.scale??1;this.feetY=this.room?.feetY??FEET_Y;this.micX=this.room?.micX??MIC_X;this.walkFrom=this.room?.walkFrom??WALK_FROM;
    this.state='entering';this.noteObjects=[];this.energy=.3;this.redraw=null;this.fit();
  }
  // Take the shape of the box on the page: sideways, or upright on a phone. True if it changed.
  fit(){
    this.scale?.getParentBounds?.();const box=this.scale?.parentSize,old=this.L;
    if(!old||box?.width>0&&box.height>0)this.L=stageLayout(box?.width,box?.height,{micX:this.micX,feetY:this.feetY,meters:this.hasMeters()});
    if(this.scale&&(this.scale.gameSize?.width!==this.L.W||this.scale.gameSize?.height!==this.L.H))this.scale.setGameSize?.(this.L.W,this.L.H);
    return !old||old.W!==this.L.W||old.H!==this.L.H;
  }
  hasMeters(){return false;}
  preload(){
    const where=this.room?.loading??(this.room?'THE STUDIO':'THE VENUE');
    const loading=this.add.text(this.L.W/2,this.L.H/2,`LOADING ${where}…`,{fontFamily:FONT,fontSize:'32px',fontStyle:'700',color:css(C.muted)}).setOrigin(.5).setLetterSpacing(3);
    const progress=p=>loading.setText(`LOADING ${where}… ${Math.round(p*100)}%`);
    const loaded=()=>{this.load.off('progress',progress);this.load.off('complete',loaded);if(loading.scene)loading.destroy();};
    this.load.on('progress',progress);this.load.once('complete',loaded);this.events.once('shutdown',loaded);
    if(this.room){if(!this.textures.exists(this.room.key))this.load.image(this.room.key,this.room.url);}
    else{if(!this.textures.exists('bg-venue'))this.load.image('bg-venue','assets/backgrounds/venue.webp');
      if(!this.textures.exists('venue-mic'))this.load.image('venue-mic','assets/backgrounds/venue-mic.webp');}
    if(this.stage)for(const [key,url,w,h] of STAGE_ART)if(!this.textures.exists(key))this.load.spritesheet(key,url,{frameWidth:w,frameHeight:h});
    preloadLook(this,this.look);
  }
  spriteKey(){return spriteKey(this.look);}
  portraitKey(){return portraitKey(this.look);}
  frame(direction,step=0){return frameIndex(direction,step);}

  create(){
    this.fit();   // the box may have changed while the room was loading
    this.makeTextures();this.makeLookFrames();this.drawVenue();this.drawHud();this.place();this.walkIn();
    // A turned phone: same moment, new layout.
    const turned=()=>{if(this.state!=='shutdown'&&this.fit())this.place(true);};this.scale.on('resize',turned);
    this.keyHandler=e=>{
      if(e.repeat||!['Space','Enter'].includes(e.code)||e.target.closest?.('select,input,button,a,textarea'))return;
      e.preventDefault();this.hit(e.timeStamp);
    };
    window.addEventListener('keydown',this.keyHandler);
    this.input.on('pointerdown',pointer=>this.hit(pointer.event?.timeStamp??performance.now()));
    this.events.once('shutdown',()=>{this.startSerial++;this.state='shutdown';this.stopBeat?.();this.audioSession.dispose();window.removeEventListener('keydown',this.keyHandler);
      this.scale.off('resize',turned);this.scale.setGameSize(W,H);});   // the other rooms are always sideways
    this.onReady();
  }

  // ---------- art ----------
  makeTextures(){
    const draw=(key,w,h,paint)=>{if(this.textures.exists(key))return;const g=this.add.graphics();paint(g);g.generateTexture(key,w,h);g.destroy();};
    draw('note',76,76,g=>{g.fillStyle(0x111311);g.fillCircle(38,38,32);g.lineStyle(5,C.lime);g.strokeCircle(38,38,32);});
    draw('note-rhyme',76,76,g=>{g.fillStyle(C.orange);g.fillCircle(38,38,32);g.lineStyle(5,0xffd2b5);g.strokeCircle(38,38,32);});
    draw('note-crowd',96,96,g=>{g.fillStyle(C.lime);g.fillCircle(48,48,42);g.lineStyle(6,C.text);g.strokeCircle(48,48,42);});
    draw('ring',110,110,g=>{g.lineStyle(6,C.lime);g.strokeCircle(55,55,45);g.lineStyle(2,C.lime,.4);g.strokeCircle(55,55,51);});
    draw('spark',12,12,g=>{g.fillStyle(C.lime);g.fillCircle(6,6,6);});
    if(this.textures.exists('glow'))return;
    const glow=this.textures.createCanvas('glow',256,256),ctx=glow.getContext(),grad=ctx.createRadialGradient(128,128,0,128,128,128);
    grad.addColorStop(0,'rgba(255,220,160,1)');grad.addColorStop(1,'rgba(255,220,160,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);glow.refresh();
  }
  makeLookFrames(){prepareLook(this,this.look);}
  // The room and everyone in it live in one container, so upright can crop in on them.
  inRoom(o){this.world.add(o);return o;}
  drawVenue(){
    this.world=this.add.container(0,0);
    if(this.stage)this.drawPerformanceStage();else this.drawInterior();
    this.drawLane();
  }
  drawInterior(){
    this.inRoom(this.add.image(0,0,this.bgKey).setOrigin(0));
    this.pool=this.inRoom(this.add.image(this.micX,this.feetY+8,'glow').setDisplaySize(560,110).setBlendMode(Phaser.BlendModes.ADD).setAlpha(.25));
    this.artist=this.inRoom(this.add.sprite(this.walkFrom,this.feetY,this.spriteKey(),this.frame('right')).setOrigin(.5,feetOrigin(this.look)).setScale(this.artistScale));
    this.crowd=[];this.dj=null;
  }
  drawPerformanceStage(){
    const st=this.stage,ADD=Phaser.BlendModes.ADD,still=reducedMotion();
    this.inRoom(this.add.image(0,0,this.bgKey).setOrigin(0));
    const n=st.lights.length;
    this.lights=st.lights.map((c,i)=>{
      const x=W*(.16+.68*(n>1?i/(n-1):.5)),aim=(x-this.micX)/W*55;
      const l=this.inRoom(this.add.image(x,-30,'fx',FX[c]).setOrigin(.5,.06).setScale(1.25,1.9).setBlendMode(ADD).setAlpha(.32).setAngle(aim));
      if(!still)this.tweens.add({targets:l,angle:{from:aim-7,to:aim+7},duration:2400+i*370,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
      return l;
    });
    if(st.smoke)for(const [x,frame] of [[this.micX-360*st.scale-120,FX.cloud],[this.micX+380*st.scale+120,FX.wisp]]){
      const smoke=this.inRoom(this.add.image(x,this.feetY-120*st.scale,'fx',frame).setScale(1.4).setBlendMode(ADD).setAlpha(.16));
      if(!still)this.tweens.add({targets:smoke,x:x+60,alpha:.24,duration:5200,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    }
    this.pool=this.inRoom(this.add.image(this.micX,this.feetY+4,'fx',FX.floor).setDisplaySize(620*this.artistScale,120*this.artistScale).setBlendMode(ADD).setAlpha(.25));
    if(!this.anims.exists('dj-loop')){
      this.anims.create({key:'dj-loop',frames:this.anims.generateFrameNumbers('dj-echo',{start:0,end:11}),frameRate:7,repeat:-1});
      this.anims.create({key:'dj-pump',frames:this.anims.generateFrameNumbers('dj-echo',{start:12,end:15}),frameRate:7});
    }
    // Cut Echo's own decks off where she meets the venue's painted turntables.
    const cut=205;
    this.dj=this.inRoom(this.add.sprite(st.dj.x,st.dj.y,'dj-echo',0).setOrigin(.5,cut/256).setCrop(0,0,384,cut).setScale(st.dj.scale));
    if(!still)this.dj.play('dj-loop');
    this.dj.on('animationcomplete-dj-pump',()=>{if(!reducedMotion())this.dj.play('dj-loop');});
    this.artist=this.inRoom(this.add.sprite(this.walkFrom,this.feetY,this.spriteKey(),this.frame('right')).setOrigin(.5,feetOrigin(this.look)).setScale(this.artistScale));
    if(!this.room)this.inRoom(this.add.image(800,300,'venue-mic').setOrigin(0));
    this.crowd=audienceLayout(st).map(p=>this.inRoom(this.add.image(p.x,p.y,'audience',p.col).setOrigin(.5,1).setScale(p.scale).setTint(p.tint).setData('baseY',p.y).setData('col',p.col)));
  }
  drawLane(){
    this.lane=this.add.graphics();this.ring=this.add.image(this.L.hit.x,this.L.hit.y,'ring');
    this.sparks=this.add.particles(0,0,'spark',{speed:{min:140,max:420},lifespan:480,scale:{start:1,end:0},emitting:false,blendMode:'ADD'}).setDepth(20);
  }
  walkIn(){
    this.artist.setPosition(this.walkFrom,this.feetY).setAlpha(0);
    if(reducedMotion()){this.artist.setPosition(this.micX,this.feetY).setAlpha(1).setFrame(this.frame('down'));this.arrived();return;}
    this.artist.play(walkKey(this.look,'right'));
    this.tweens.add({targets:this.artist,alpha:1,duration:250});
    this.tweens.add({targets:this.artist,x:this.micX,duration:(this.micX-this.walkFrom)/260*1000,onComplete:()=>{this.artist.stop();this.artist.setFrame(this.frame('down'));this.arrived();}});
  }
  arrived(){if(this.state==='entering'){this.state='ready';this.showIntro();}this.breathe();}
  breathe(){if(!reducedMotion())this.tweens.add({targets:this.artist,scaleY:{from:this.artistScale,to:this.artistScale*1.012},duration:1400,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});}

  drawHud(){
    const style=(size,color=C.text)=>({fontFamily:FONT,fontSize:size,fontStyle:'700',color:css(color)});
    const plate=(x,y,w,h)=>this.add.rectangle(x,y,w,h,C.dark,.62).setOrigin(0).setStrokeStyle(1,C.line);
    const name=this.add.text(W/2,48,(this.build.name.trim()||'THE UNKNOWN').toUpperCase(),style('46px',C.lime)).setOrigin(.5).setLetterSpacing(2).setDepth(11);
    const sub=this.add.text(W/2,88,this.venueLine,style('18px',C.muted)).setOrigin(.5).setLetterSpacing(4).setDepth(11);
    this.nameText=name;this.subText=sub;this.namePlate=plate(W/2-Math.max(name.width,sub.width)/2-40,16,Math.max(name.width,sub.width)+80,98).setDepth(10);
    // The combo sits below the corner the leave button uses.
    this.hudPlates=[plate(24,24,250,56),plate(W-324,150,300,96)];
    this.barText=this.add.text(44,52,'',style('30px',C.muted)).setOrigin(0,.5).setLetterSpacing(2);
    this.comboText=this.add.text(W-44,176,'',style('38px',C.lime)).setOrigin(1,.5).setLetterSpacing(2);
    this.accText=this.add.text(W-44,218,'',style('24px',C.muted)).setOrigin(1,.5).setLetterSpacing(2);
    this.setHudVisible(false);
    this.caption=this.add.text(W/2,800,'',{...style('36px'),stroke:css(C.dark),strokeThickness:8}).setOrigin(.5).setDepth(15);
    this.feedback=this.add.text(this.L.hit.x,800,'',{...style('42px'),stroke:css(C.dark),strokeThickness:8}).setOrigin(.5).setDepth(16).setAlpha(0);
    this.countText=this.add.text(W/2,690,'',{...style('170px',C.lime),stroke:css(C.dark),strokeThickness:14}).setOrigin(.5).setDepth(30).setAlpha(0);
    this.overlay=this.add.container(0,0).setDepth(100).setVisible(false);
  }
  // Put everything where this layout wants it. again: the phone was turned, so whatever is up is drawn anew.
  place(again=false){
    const L=this.L,up=L.up,g=this.lane,fitTo=(t,max)=>t.setScale(1).setScale(Math.min(1,max/Math.max(1,t.width)));
    this.world.setPosition(L.world.x,L.world.y).setScale(L.world.scale);
    g.clear();
    if(up){
      g.fillStyle(C.dark,1);g.fillRect(0,L.art,L.W,L.H-L.art);g.lineStyle(3,C.line);g.lineBetween(0,L.art,L.W,L.art);
      g.fillStyle(0x161816,1);g.fillRect(L.hit.x-62,L.laneTop+66,124,L.H-L.laneTop-66);
      g.lineStyle(3,C.lime,.35);g.lineBetween(30,L.hit.y,L.W-30,L.hit.y);
    }else{g.fillStyle(C.dark,.94);g.fillRoundedRect(30,852,W-60,80,14);g.lineStyle(2,C.line);g.strokeRoundedRect(30,852,W-60,80,14);}
    this.ring.setPosition(L.hit.x,L.hit.y).setScale(L.mark);
    // Upright, the top right corner is the leave button's.
    this.nameText.setOrigin(up?0:.5,.5).setPosition(up?36:W/2,48);fitTo(this.nameText,up?500:900);
    this.subText.setFontSize(up?30:18).setLetterSpacing(up?2:4).setOrigin(up?0:.5,.5).setPosition(up?36:W/2,up?100:88);fitTo(this.subText,up?500:900);
    this.subText.setVisible(!L.short);if(L.short)fitTo(this.nameText,330);
    const wide=Math.max(this.nameText.displayWidth,L.short?0:this.subText.displayWidth);
    this.namePlate.setPosition(up?16:W/2-wide/2-40,16).setSize(wide+(up?40:80),up?L.short?64:112:98);
    const row=L.laneTop+36;
    this.barText.setFontSize(up?34:30).setPosition(up?36:44,up?row:52);
    this.comboText.setFontSize(up?40:38).setOrigin(up?.5:1,.5).setPosition(up?L.W/2:W-44,up?row:176);
    this.accText.setFontSize(up?34:24).setOrigin(1,.5).setPosition(up?L.W-36:W-44,up?row:218);
    if(up)for(const p of this.hudPlates)p.setVisible(false);
    this.caption.setFontSize(up?46:36).setOrigin(.5,up?1:.5).setPosition(L.W/2,up?L.art-24:800).setWordWrapWidth(up?L.W-60:null);
    this.feedback.setFontSize(up?60:42).setPosition(up?L.W/2:L.hit.x,up?L.H-62:800);
    this.countText.setPosition(up?(L.W+L.hit.x)/2:W/2,up?(L.laneTop+L.hit.y)/2:690);
    if(!again)return;
    this.noteObjects.forEach((o,i)=>this.placeNote(o,this.round.notes[i]));
    if(this.state==='playing'||!this.overlay.visible)this.setHudVisible(this.state==='playing');
    else{this.setHudVisible(false);this.turning=true;this.redraw?.();this.turning=false;}
  }
  // Sideways the word rides over its note; upright it sits beside it, so close words never cover each other.
  placeNote(obj,n){
    const up=this.L.up,crowd=n.kind==='crowd',[mark,word]=obj.list;
    mark.setData('size',mark.getData('size')??mark.scale).setScale(mark.getData('size')*(up?1.4:1));
    word.setFontSize(up?(crowd||n.rhyme?56:50):(crowd||n.rhyme?32:26)).setOrigin(up?0:.5,.5).setPosition(up?88:0,up?0:crowd?-62:-52);
    if(up)word.setScale(Math.min(1,(this.L.W-this.L.hit.x-120)/Math.max(1,word.width)));else word.setScale(1);
  }
  setHudVisible(visible){for(const o of [...this.hudPlates,this.barText,this.comboText,this.accText])o.setVisible(visible);if(this.L.up)for(const p of this.hudPlates)p.setVisible(false);}

  // An overlay with the artist's portrait on the left and lines of text on the right.
  // face: another picture in place of the artist's portrait, {key, frame, w, h} (a crowd reaction, say).
  setOverlay(expression,lines,face=null,below=0){
    this.redraw=()=>this.setOverlay(expression,lines,face,below);
    this.overlay.list.forEach(o=>this.tweens.killTweensOf(o));this.overlay.removeAll(true);
    this.overlay.add(this.add.rectangle(0,0,this.L.W,this.L.H,0x000000,this.L.up?.84:.74).setOrigin(0));
    if(this.L.up)this.overlay.add(this.add.rectangle(0,this.L.art,this.L.W,this.L.H-this.L.art,C.dark,1).setOrigin(0));   // nothing of the lane behind a card
    if(this.L.up)this.upOverlay(expression,lines,face,below);
    else{
    this.overlay.add(face?this.add.image(470,470,face.key,face.frame).setDisplaySize(face.w??440,face.h??440):this.add.image(470,470,this.portraitKey(),expression).setDisplaySize(440,440));
    for(const [y,text,size,color,extra] of lines)this.overlay.add(this.add.text(1120,y,text,{fontFamily:FONT,fontSize:size,fontStyle:'700',color:css(color),align:'center',wordWrap:{width:860},...extra}).setOrigin(.5));
    }
    const prompt=this.overlay.list.at(-1);this.tweens.add({targets:prompt,alpha:.35,duration:700,yoyo:true,repeat:-1});
    if(this.turning){this.overlay.setAlpha(1).setVisible(true);return;}
    this.overlay.setAlpha(0).setVisible(true);this.tweens.add({targets:this.overlay,alpha:1,duration:250});
  }
  // Upright: one column, the picture on top, what to tap at the foot. below: room kept under it for buttons.
  upOverlay(expression,lines,face,below){
    const L=this.L,top=150,gap=34,wrap=L.W-90;
    const made=lines.map(([,text,size,color,extra])=>this.add.text(L.W/2,0,upText(text),{fontFamily:FONT,fontSize:upSize(size),fontStyle:'700',color:css(color),align:'center',wordWrap:{width:wrap},...extra}).setOrigin(.5,0));
    for(const t of made)if(t.width>wrap)t.setScale(wrap/t.width);
    const prompt=made.at(-1),body=made.slice(0,-1),tall=body.reduce((n,t)=>n+t.displayHeight+gap,0);
    const foot=L.H-below-130;prompt.setY(foot);
    const room=foot-40-top-tall,size=Math.min(520,room),pic=size>=170;
    let y=top+Math.max(0,(room-(pic?size:0))/2);
    if(pic){const img=face?this.add.image(0,0,face.key,face.frame):this.add.image(0,0,this.portraitKey(),expression),w=face?.w??440,h=face?.h??440,k=size/Math.max(w,h);
      this.overlay.add(img.setDisplaySize(w*k,h*k).setPosition(L.W/2,y+size/2));y+=size+gap/2;}
    for(const t of body){t.setY(y);y+=t.displayHeight+gap;}
    this.overlay.add(made);
  }
  showIntro(){
    const r=rating(this.build,'freestyle');
    this.setOverlay('neutral',[
      [270,this.introTitle,'84px',C.lime],
      [390,'Hit each word as it crosses the ring, right on the beat.\nOrange words are rhymes and count extra.','32px',C.text,{lineSpacing:8}],
      [490,`YOUR FREESTYLE RATING IS ${r}: THE HIGHER IT IS, THE MORE TIME YOU GET`,'26px',C.muted,{letterSpacing:2}],
      [640,'TAP, CLICK OR PRESS SPACE TO START','34px',C.text,{letterSpacing:3}]
    ]);
  }

  // ---------- round flow ----------
  hit(timeStamp){
    if(this.state==='loading'||this.state==='shutdown')return;
    if(this.state==='playing')return this.judge(timeStamp);
    if(this.state==='audio-error')return this.start(this.pendingRound);
    if(this.state==='done'&&performance.now()-this.endedAt<700)return;
    if(this.state==='done'&&this.once)return this.onDone(this.result);
    this.start();
  }
  // round: the freestyle round by default; a set's song (set-scene.js) passes its own.
  async start(round=createRound(this.build,Math.random,this.practice),{instrumental=true}={}){
    if(this.state==='loading')return;
    const request=++this.startSerial;this.pendingRound=round;
    this.stopBeat?.();this.noteObjects.forEach(o=>o.destroy());this.noteObjects=[];
    if(this.state==='entering'){this.tweens.killTweensOf(this.artist);this.artist.stop();this.artist.setPosition(this.micX,this.feetY).setAlpha(1);}
    this.tweens.killTweensOf(this.artist);this.artist.setFrame(this.frame('down')).setScale(this.artistScale).setY(this.feetY);
    this.state='loading';this.onLoading();this.setHudVisible(false);
    this.setOverlay('neutral',[[390,'LOADING THE INSTRUMENTAL…','48px',C.text],[640,'GET READY','28px',C.muted]]);
    if(instrumental){
      const result=await this.audioSession.start(round,{...this.freestyleAudio,onSelect:this.onInstrumental});
      if(request!==this.startSerial)return;
      if(!result){this.state='audio-error';this.onAudioError(this.audioSession.error);this.setOverlay('neutral',[[330,'INSTRUMENTAL UNAVAILABLE','46px',C.orange],
        [450,'Your activity is still open. No notes have been scored.','28px',C.text],[640,'TAP OR PRESS SPACE TO RETRY · ESC TO LEAVE','28px',C.muted]]);return;}
      this.round=result.round;this.playback=result.playback;this.currentInstrumental=result.instrumental;this.stopBeat=()=>this.audioSession.stopRound();
    }else{
      if(!await audioEngine.unlock()){if(request!==this.startSerial)return;this.state='audio-error';this.onAudioError(audioEngine.lastError);this.setOverlay('neutral',[[390,'AUDIO IS UNAVAILABLE','46px',C.orange],[640,'TAP TO RETRY · ESC TO LEAVE','28px',C.muted]]);return;}
      if(request!==this.startSerial)return;
      this.round=round;this.currentInstrumental=null;this.playback=null;this.startAt=audioEngine.context().currentTime+.3;
      const playback=audioEngine.synth('performance',(ctx,out)=>({stop:scheduleBeat(ctx,this.round.settings,this.startAt,out),length:roundLength(round)+.4}),{scope:'performance'});
      this.stopBeat=playback.stop;
    }
    this.spb=secondsPerBeat(this.round.settings);this.endAt=roundLength(this.round);
    if(this.playback)this.startAt=this.playback.startAt;
    this.noteObjects=this.round.notes.map(n=>{
      const big=n.rhyme||n.kind==='crowd',word=this.add.text(0,n.kind==='crowd'?-62:-52,n.word.toUpperCase(),{fontFamily:FONT,fontSize:big?'32px':'26px',fontStyle:'700',color:css(n.kind==='crowd'?C.lime:n.rhyme?C.orange:C.text),stroke:css(C.dark),strokeThickness:6}).setOrigin(.5);
      const obj=this.add.container(-200,-200,[this.noteImage(n),word]).setDepth(10).setVisible(false);this.placeNote(obj,n);return obj;
    });
    this.lastBeat=-1;this.energy=.3;this.words=[];this.wordsBar=null;this.caption.setText('');this.overlay.setVisible(false);this.setHudVisible(true);
    this.state='playing';this.onStart({instrumental:this.currentInstrumental,bpm:this.round.settings.bpm,flow:this.round.settings.flow??'normal'});
  }
  noteImage(n){return this.add.image(0,0,n.kind==='crowd'?'note-crowd':n.rhyme?'note-rhyme':'note');}
  // Song time as heard through the speakers, for a performance.now()-based timestamp.
  songTime(timeStamp=performance.now()){
    const elapsed=this.playback?this.playback.elapsed(true,timeStamp):audioEngine.clock(timeStamp)-this.startAt;
    return elapsed-audioEngine.settings().latencyMs/1000;
  }
  judge(timeStamp){
    const result=press(this.round,this.songTime(timeStamp));
    if(result.grade==='stray'){this.flash('OFF BEAT',C.orange);this.bumpEnergy(-.1);return;}
    const obj=this.noteObjects[this.round.notes.indexOf(result.note)];
    this.tweens.add({targets:obj,scale:1.6,alpha:0,duration:180,onComplete:()=>obj.setVisible(false)});
    this.tweens.add({targets:this.ring,scale:{from:1.35*this.L.mark,to:this.L.mark},duration:160});
    if(result.grade==='perfect'){this.flash('PERFECT',C.lime);this.bumpEnergy(.12);if(!reducedMotion())this.sparks.explode(16,this.L.hit.x,this.L.hit.y);}
    else{this.flash(result.offsetMs<0?'GOOD · EARLY':'GOOD · LATE',C.text);this.bumpEnergy(.06);}
    this.addWord(result.note);
  }
  update(){
    if(this.state!=='playing')return;
    const t=this.songTime(),s=this.round.settings,L=this.L;
    this.round.notes.forEach((n,i)=>{
      const obj=this.noteObjects[i];if(n.result&&n.result!=='miss')return;
      const away=(n.time-t)*L.speed;
      if(L.up){const y=L.hit.y-away;obj.setPosition(L.hit.x,y).setVisible(y>L.laneTop+96&&y<L.H+60);}
      else{const x=L.hit.x+away;obj.setPosition(x,L.hit.y).setVisible(x<W+60&&x>-60);}
    });
    for(const n of expire(this.round,t)){this.noteObjects[this.round.notes.indexOf(n)].setAlpha(.25);this.flash('MISS',C.muted);this.bumpEnergy(-.15);this.addWord(n);}
    const beat=Math.floor((t-(s.beatOffsetSeconds??0))/this.spb);
    if(beat!==this.lastBeat&&beat>=0){this.lastBeat=beat;this.onBeat(beat);}
    const bar=Math.min(s.bars,Math.max(0,Math.floor(beat/4)-s.countInBeats/4+1));
    this.barText.setText(bar?`BAR ${bar} / ${s.bars}`:'COUNT IN');
    const judged=this.round.notes.filter(n=>n.result);
    this.comboText.setText(this.round.combo>1?`COMBO ${this.round.combo}`:'');
    this.accText.setText(judged.length?`HIT ${Math.round(100*judged.filter(n=>n.result!=='miss').length/judged.length)}%`:'');
    // A device's output latency plus calibration may exceed the audio's short outro.
    // A completed source must still finish the round, even if the compensated clock trails it.
    if(t>this.endAt||this.playback?.state==='stopped')this.finish();
  }
  onBeat(beat){
    const {countInBeats}=this.round.settings;
    if(beat<countInBeats){this.countText.setText(String(countInBeats-beat)).setAlpha(1).setScale(1.2);this.tweens.add({targets:this.countText,alpha:0,scale:1,duration:this.spb*900});}
    this.tweens.add({targets:this.artist,scaleY:{from:this.artistScale*(reducedMotion()?.99:.97),to:this.artistScale},duration:150,ease:'Quad.easeOut'});
    this.tweens.add({targets:this.pool,alpha:{from:.25+this.energy*.35,to:.15},duration:this.spb*900});
    const lift=(reducedMotion()?3:6)+this.energy*(reducedMotion()?4:26);
    for(const person of this.crowd){
      this.crowdPose(person);
      this.tweens.add({targets:person,y:person.getData('baseY')-lift*Phaser.Math.FloatBetween(.6,1),duration:120,yoyo:true,ease:'Quad.easeOut'});
    }
    if(this.dj&&this.energy>.7&&beat%8===0&&!reducedMotion())this.dj.play('dj-pump');
  }
  // How one person in the crowd moves on a beat: hands up when the room is hot.
  crowdPose(person,force=null){
    const e=this.energy,roll=Math.random(),row=force??(e>.75&&roll<e-.35?3:e>.5&&roll<e?2:this.lastBeat%2);
    person.setFrame(Math.max(0,row)*6+person.getData('col'));
  }
  addWord(note){
    if(this.wordsBar!==note.bar){this.wordsBar=note.bar;this.words=[];}
    this.words.push(note.result==='miss'?'…':note.word);this.caption.setText(this.words.join(' '));
  }
  flash(text,color){
    this.tweens.killTweensOf(this.feedback);
    this.feedback.setText(text).setColor(css(color)).setAlpha(1).setScale(1.25);
    this.tweens.add({targets:this.feedback,scale:1,duration:120});
    this.tweens.add({targets:this.feedback,alpha:0,delay:260,duration:260});
  }
  bumpEnergy(n){this.energy=Phaser.Math.Clamp(this.energy+n,0,1);}
  // The artist reacts on stage, then the results overlay shows the matching portrait.
  react(expression,done){
    if(reducedMotion())return done();
    if(expression==='pleased')this.tweens.add({targets:this.artist,y:this.feetY-26*this.artistScale,duration:160,yoyo:true,repeat:1,ease:'Quad.easeOut',onComplete:done});
    else if(expression==='skeptical'){this.artist.setFrame(this.frame('left'));this.time.delayedCall(700,()=>{this.artist.setFrame(this.frame('down'));done();});}
    else this.tweens.add({targets:this.artist,scaleY:{from:this.artistScale*.95,to:this.artistScale},duration:220,onComplete:done});
  }
  finish(){
    if(this.playback)this.audioSession.stopRound(.15);else this.stopBeat?.();
    this.state='done';this.endedAt=performance.now();this.caption.setText('');this.feedback.setAlpha(0);this.setHudVisible(false);
    const r=this.result={...finishRound(this.round,this.build),instrumentalId:this.currentInstrumental?.id??null},sign=n=>(n>=0?'+':'')+n,expression=expressionForGrade(r.grade);
    const tendency=Math.abs(r.meanOffsetMs)<12?'right in the pocket':`${Math.abs(r.meanOffsetMs)} ms ${r.meanOffsetMs<0?'early':'late'} on average`;
    this.onResult(r);
    this.react(expression,()=>{
      if(this.state!=='done')return;
      this.breathe();
      this.setOverlay(expression,[
        [230,r.grade,'200px',r.grade==='D'?C.orange:C.lime],
        [380,`PERFORMANCE ${Math.round(r.performance*100)}`,'34px',C.text,{letterSpacing:3}],
        [452,`${r.perfect} perfect  ·  ${r.good} good  ·  ${r.miss} missed  ·  ${r.strays} off beat\nMax combo ${r.maxCombo}  ·  Timing: ${tendency}`,'27px',C.muted,{lineSpacing:8}],
        this.hideRewards?null:[548,`HYPE ${sign(r.hype)}      RESPECT ${sign(r.respect)}`,'40px',r.respect<0?C.orange:C.lime,{letterSpacing:3}],
        [620,r.caption,'30px',C.text],
        [740,this.doneLine??(this.once?'TAP OR PRESS SPACE TO HEAD HOME':'TAP OR PRESS SPACE TO RUN IT BACK'),'32px',C.text,{letterSpacing:3}]
      ].filter(Boolean));
    });
  }
}
