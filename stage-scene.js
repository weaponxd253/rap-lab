// Phaser scene for the freestyle minigame. Game rules live in freestyle.js; this file only draws and handles input.
import * as Phaser from 'phaser';
import {createRound,press,expire,finishRound,roundLength,secondsPerBeat,rating} from './freestyle.js';
import {scheduleBeat} from './beat.js';

export const W=960,H=540;
const HIT_X=130,LANE_Y=508,SPEED=320;
const C={wall:0x151814,floor:0x0f110e,line:0x2c302b,muted:0x8d948b,text:0xf1f1e8,lime:0xd8f780,orange:0xec8853,dark:0x0b0c0b};
const FONT='"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
const css=n=>'#'+n.toString(16).padStart(6,'0');
const deg=Phaser.Math.DegToRad;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let audioCtx;

export class FreestyleScene extends Phaser.Scene{
  constructor(){super('freestyle');}
  init(data){this.build=data.build;this.onResult=data.onResult||(()=>{});this.onStart=data.onStart||(()=>{});this.state='ready';this.noteObjects=[];this.energy=.3;}
  create(){
    this.makeTextures();this.drawStage();this.drawHud();this.showIntro();
    this.keyHandler=e=>{
      if(e.repeat||!['Space','Enter'].includes(e.code)||e.target.closest?.('select,input,button,a,textarea'))return;
      e.preventDefault();this.hit(e.timeStamp);
    };
    window.addEventListener('keydown',this.keyHandler);
    this.input.on('pointerdown',pointer=>this.hit(pointer.event?.timeStamp??performance.now()));
    this.events.once('shutdown',()=>{this.stopBeat?.();window.removeEventListener('keydown',this.keyHandler);});
  }

  // ---------- placeholder art, drawn once into textures ----------
  makeTextures(){
    if(this.textures.exists('avatar'))return;
    const draw=(key,w,h,paint)=>{const g=this.add.graphics();paint(g);g.generateTexture(key,w,h);g.destroy();};
    draw('avatar',240,310,g=>{
      g.fillStyle(0x20241e);g.fillRoundedRect(20,170,200,140,{tl:90,tr:90,bl:0,br:0});
      g.lineStyle(3,C.lime,.5);g.beginPath();g.arc(110,260,90,deg(195),deg(255));g.strokePath();
      g.fillStyle(0x2a3026);g.fillCircle(120,110,74);
      g.lineStyle(4,C.lime,.85);g.beginPath();g.arc(120,110,74,deg(195),deg(285));g.strokePath();
      g.fillStyle(0x0f110e);g.fillEllipse(120,122,90,104);
      g.lineStyle(3,C.muted,.7);g.lineBetween(100,192,96,240);g.lineBetween(140,192,144,240);
      g.lineStyle(3,0xe3c873,.9);g.beginPath();g.arc(120,180,46,deg(20),deg(160));g.strokePath();
      g.fillStyle(0xe3c873);g.fillCircle(120,234,7);
      g.lineStyle(26,0x262b23);g.lineBetween(205,300,172,194);
      g.fillStyle(0x1a1d18);g.fillCircle(168,184,16);
      g.lineStyle(9,0x2b2d29);g.lineBetween(168,184,154,156);
      g.fillStyle(0x9aa094);g.fillCircle(150,146,14);g.lineStyle(2,C.lime,.8);g.strokeCircle(150,146,14);
    });
    const person=(g,top)=>{g.fillStyle(C.dark);g.fillCircle(40,top+26,20);g.fillRoundedRect(6,top+48,68,42,{tl:30,tr:30,bl:0,br:0});g.lineStyle(2,C.line);g.strokeCircle(40,top+26,20);};
    draw('crowd',80,90,g=>person(g,0));
    draw('crowd-hands',80,130,g=>{g.lineStyle(10,C.dark);g.lineBetween(16,95,6,12);g.lineBetween(64,95,74,12);person(g,40);});
    draw('note',44,44,g=>{g.fillStyle(0x111311);g.fillCircle(22,22,19);g.lineStyle(3,C.lime);g.strokeCircle(22,22,19);});
    draw('note-rhyme',44,44,g=>{g.fillStyle(C.orange);g.fillCircle(22,22,19);g.lineStyle(3,0xffd2b5);g.strokeCircle(22,22,19);});
    draw('ring',64,64,g=>{g.lineStyle(4,C.lime);g.strokeCircle(32,32,26);g.lineStyle(1,C.lime,.4);g.strokeCircle(32,32,30);});
    draw('spark',8,8,g=>{g.fillStyle(C.lime);g.fillCircle(4,4,4);});
    draw('speaker',120,200,g=>{g.fillStyle(0x1b1e1a);g.fillRoundedRect(0,0,120,200,8);g.fillStyle(0x0d0f0c);g.fillCircle(60,60,38);g.fillCircle(60,150,30);g.lineStyle(2,C.line);g.strokeCircle(60,60,38);g.strokeCircle(60,150,30);g.fillStyle(C.line);g.fillCircle(60,60,10);g.fillCircle(60,150,8);});
  }

  drawStage(){
    const g=this.add.graphics();
    g.fillStyle(C.wall);g.fillRect(0,0,W,400);g.lineStyle(1,0x1d211c);for(let x=16;x<W;x+=32)g.lineBetween(x,0,x,400);
    g.fillStyle(C.floor);g.fillRect(0,400,W,H-400);g.lineStyle(2,C.lime,.5);g.lineBetween(0,400,W,400);
    this.lights=this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.lights.fillStyle(C.lime,.08);this.lights.fillTriangle(330,0,190,400,470,400);this.lights.fillTriangle(630,0,490,400,770,400);this.lights.setAlpha(.6);
    this.add.text(W/2,26,'FREESTYLE CYPHER  •  LIVE',{fontFamily:FONT,fontSize:'15px',color:css(C.muted)}).setOrigin(.5).setLetterSpacing(3);
    this.add.text(W/2,70,(this.build.name.trim()||'THE UNKNOWN').toUpperCase(),{fontFamily:FONT,fontSize:'54px',fontStyle:'800',color:css(C.lime)}).setOrigin(.5).setShadow(0,0,css(C.lime),16,false,true);
    this.speakers=[this.add.image(100,400,'speaker').setOrigin(.5,1),this.add.image(860,400,'speaker').setOrigin(.5,1)];
    this.avatar=this.add.image(W/2,442,'avatar').setOrigin(.5,1);this.avatarY=this.avatar.y;
    this.crowd=[];
    for(let i=0;i<12;i++){
      const x=40+i*80+Phaser.Math.Between(-14,14),y=494+Phaser.Math.Between(0,10);
      this.crowd.push(this.add.image(x,y,'crowd').setOrigin(.5,1).setScale(Phaser.Math.FloatBetween(.9,1.15)).setData('baseY',y));
    }
    const lane=this.add.graphics();lane.fillStyle(C.dark,.94);lane.fillRoundedRect(20,480,920,56,10);lane.lineStyle(1,C.line);lane.strokeRoundedRect(20,480,920,56,10);
    this.ring=this.add.image(HIT_X,LANE_Y,'ring');
    this.sparks=this.add.particles(0,0,'spark',{speed:{min:80,max:240},lifespan:450,scale:{start:1,end:0},emitting:false,blendMode:'ADD'}).setDepth(20);
  }

  drawHud(){
    const style=(size,color=C.text)=>({fontFamily:FONT,fontSize:size,fontStyle:'700',color:css(color)});
    this.barText=this.add.text(24,18,'',style('18px',C.muted)).setLetterSpacing(2);
    this.comboText=this.add.text(W-24,18,'',style('22px',C.lime)).setOrigin(1,0).setLetterSpacing(2);
    this.accText=this.add.text(W-24,44,'',style('16px',C.muted)).setOrigin(1,0).setLetterSpacing(2);
    this.caption=this.add.text(W/2,452,'',{...style('22px'),stroke:css(C.dark),strokeThickness:6}).setOrigin(.5).setDepth(15);
    this.feedback=this.add.text(HIT_X,452,'',{...style('26px'),stroke:css(C.dark),strokeThickness:6}).setOrigin(.5).setDepth(16).setAlpha(0);
    this.countText=this.add.text(W/2,250,'',{...style('140px',C.lime),stroke:css(C.dark),strokeThickness:10}).setOrigin(.5).setDepth(30).setAlpha(0);
    this.overlay=this.add.container(0,0).setDepth(100);
  }

  setOverlay(lines){
    this.overlay.removeAll(true);
    this.overlay.add(this.add.rectangle(0,0,W,H,0x000000,.78).setOrigin(0));
    for(const [y,text,size,color,extra] of lines)this.overlay.add(this.add.text(W/2,y,text,{fontFamily:FONT,fontSize:size,fontStyle:'700',color:css(color),align:'center',wordWrap:{width:720},...extra}).setOrigin(.5));
    const prompt=this.overlay.list.at(-1);this.tweens.add({targets:prompt,alpha:.35,duration:700,yoyo:true,repeat:-1});
    this.overlay.setVisible(true);
  }
  showIntro(){
    const s=this.settings(),r=rating(this.build,'freestyle');
    this.setOverlay([
      [150,'STEP IN THE CYPHER','64px',C.lime],
      [230,'Hit each word as it crosses the ring, right on the beat.\nOrange words are rhymes and count extra.','24px',C.text,{lineSpacing:6}],
      [310,`${s.bpm} BPM  ·  ±${s.goodMs} MS TIMING WINDOW  ·  FROM FREESTYLE ${r}`,'20px',C.muted,{letterSpacing:2}],
      [400,'TAP, CLICK OR PRESS SPACE TO START','26px',C.text,{letterSpacing:3}]
    ]);
  }
  settings(){return createRound(this.build).settings;}

  // ---------- round flow ----------
  hit(timeStamp){
    if(this.state==='playing')return this.judge(timeStamp);
    if(this.state==='done'&&performance.now()-this.endedAt<700)return;
    this.start();
  }
  start(){
    audioCtx??=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();
    this.stopBeat?.();this.noteObjects.forEach(o=>o.destroy());
    this.round=createRound(this.build);this.spb=secondsPerBeat(this.round.settings);this.endAt=roundLength(this.round);
    this.startAt=audioCtx.currentTime+.3;this.stopBeat=scheduleBeat(audioCtx,this.round.settings,this.startAt);
    this.noteObjects=this.round.notes.map(n=>{
      const word=this.add.text(0,-30,n.word.toUpperCase(),{fontFamily:FONT,fontSize:n.rhyme?'20px':'16px',fontStyle:'700',color:css(n.rhyme?C.orange:C.text)}).setOrigin(.5);
      return this.add.container(W+100,LANE_Y,[this.add.image(0,0,n.rhyme?'note-rhyme':'note'),word]).setDepth(10).setVisible(false);
    });
    this.lastBeat=-1;this.energy=.3;this.words=[];this.caption.setText('');this.overlay.setVisible(false);
    this.state='playing';this.onStart();
  }
  // Song time as heard through the speakers, for a performance.now()-based timestamp.
  songTime(timeStamp=performance.now()){
    const out=audioCtx.getOutputTimestamp?.();
    const heard=out&&out.performanceTime>0&&out.contextTime>0
      ?out.contextTime+(timeStamp-out.performanceTime)/1000
      :audioCtx.currentTime-(audioCtx.outputLatency||audioCtx.baseLatency||0)-(performance.now()-timeStamp)/1000;
    return heard-this.startAt;
  }
  judge(timeStamp){
    const result=press(this.round,this.songTime(timeStamp));
    if(result.grade==='stray'){this.flash('OFF BEAT',C.orange);this.bumpEnergy(-.1);return;}
    const index=this.round.notes.indexOf(result.note),obj=this.noteObjects[index];
    this.tweens.add({targets:obj,scale:1.6,alpha:0,duration:180,onComplete:()=>obj.setVisible(false)});
    this.tweens.add({targets:this.ring,scale:{from:1.35,to:1},duration:160});
    if(result.grade==='perfect'){this.flash('PERFECT',C.lime);this.bumpEnergy(.12);if(!reducedMotion)this.sparks.explode(14,HIT_X,LANE_Y);}
    else{this.flash(result.offsetMs<0?'GOOD · EARLY':'GOOD · LATE',C.text);this.bumpEnergy(.06);}
    this.addWord(result.note);
  }
  update(){
    if(this.state!=='playing')return;
    const t=this.songTime(),s=this.round.settings;
    this.round.notes.forEach((n,i)=>{
      const obj=this.noteObjects[i];if(n.result&&n.result!=='miss')return;
      const x=HIT_X+(n.time-t)*SPEED;obj.setPosition(x,LANE_Y).setVisible(x<W+40&&x>-40);
    });
    for(const n of expire(this.round,t)){this.noteObjects[this.round.notes.indexOf(n)].setAlpha(.25);this.flash('MISS',C.muted);this.bumpEnergy(-.15);this.addWord(n);}
    const beat=Math.floor(t/this.spb);
    if(beat!==this.lastBeat&&beat>=0){this.lastBeat=beat;this.onBeat(beat);}
    const bar=Math.min(s.bars,Math.max(0,Math.floor(beat/4)-s.countInBeats/4+1));
    this.barText.setText(bar?`BAR ${bar} / ${s.bars}`:'COUNT IN');
    const judged=this.round.notes.filter(n=>n.result);
    this.comboText.setText(this.round.combo>1?`COMBO ${this.round.combo}`:'');
    this.accText.setText(judged.length?`HIT ${Math.round(100*judged.filter(n=>n.result!=='miss').length/judged.length)}%`:'');
    if(t>this.endAt)this.finish();
  }
  onBeat(beat){
    const {countInBeats}=this.round.settings;
    if(beat<countInBeats){this.countText.setText(String(countInBeats-beat)).setAlpha(1).setScale(1.2);this.tweens.add({targets:this.countText,alpha:0,scale:1,duration:this.spb*900});}
    const bob=reducedMotion?2:7;
    this.tweens.add({targets:this.avatar,y:this.avatarY+bob,duration:110,yoyo:true,ease:'Quad.easeOut'});
    this.tweens.add({targets:this.lights,alpha:{from:1,to:.55},duration:this.spb*800});
    this.tweens.add({targets:this.speakers,scaleY:{from:1.03,to:1},scaleX:{from:1.02,to:1},duration:140});
    const lift=(reducedMotion?2:4)+this.energy*(reducedMotion?3:16);
    for(const person of this.crowd){
      const hands=this.energy>.7&&Math.random()<this.energy-.45;
      person.setTexture(hands?'crowd-hands':'crowd');
      this.tweens.add({targets:person,y:person.getData('baseY')-lift*Phaser.Math.FloatBetween(.6,1),duration:120,yoyo:true,ease:'Quad.easeOut'});
    }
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
  finish(){
    this.state='done';this.endedAt=performance.now();this.caption.setText('');this.feedback.setAlpha(0);
    const r=finishRound(this.round,this.build),sign=n=>(n>=0?'+':'')+n;
    const tendency=Math.abs(r.meanOffsetMs)<12?'right in the pocket':`${Math.abs(r.meanOffsetMs)} ms ${r.meanOffsetMs<0?'early':'late'} on average`;
    this.setOverlay([
      [118,r.grade,'150px',r.grade==='D'?C.orange:C.lime],
      [212,`PERFORMANCE ${Math.round(r.performance*100)}`,'26px',C.text,{letterSpacing:3}],
      [262,`${r.perfect} perfect  ·  ${r.good} good  ·  ${r.miss} missed  ·  ${r.strays} off beat\nMax combo ${r.maxCombo}  ·  Timing: ${tendency}`,'21px',C.muted,{lineSpacing:6}],
      [326,`HYPE ${sign(r.hype)}      RESPECT ${sign(r.respect)}`,'30px',r.respect<0?C.orange:C.lime,{letterSpacing:3}],
      [376,r.caption,'22px',C.text],
      [450,'TAP OR PRESS SPACE TO RUN IT BACK','24px',C.text,{letterSpacing:3}]
    ]);
    this.onResult(r);
  }
}
