// Phaser scene for a show with a setlist (phase 7.7 slices 3 and 4), on the freestyle stage (stage-scene.js).
// The rules live in show.js; this file draws the night: song after song, the meters, the freestyle break and the encore,
// in tonight's room (live.js STAGES): its stage art, spotlights and haze, DJ Echo at the decks, the crowd from behind,
// the rhythm pieces on the lane, and the crowd's faces on the cards between songs.
// Slice 6: a night's event (incidents.js) can stop the show between songs with a card and a choice.
import * as Phaser from 'phaser';
import {FreestyleScene,W,H,C,FONT,css,reducedMotion,HIT_X,LANE_Y} from './stage-scene.js';
import {STAGES} from './live.js';
import {feetOrigin} from './look-art.js';
import {expressionForGrade} from './looks.js';
import * as S from './show.js';
import * as Inc from './incidents.js';

const METERS=[['stamina','STAMINA',0x86c5f0],['confidence','CONFIDENCE',C.orange],['crowd','CROWD',C.lime]];
const sign=n=>(n>=0?'+':'−')+Math.abs(n);
// Atlases (ASSETS.md). fx-add.webp is fx.webp keyed onto black, drawn additively.
const SHEETS=[['audience','assets/live/audience.webp',256,256],['reactions','assets/live/reactions.webp',384,341],
  ['dj-echo','assets/live/dj-echo-set.webp',384,256],['fx','assets/live/fx-add.webp',313,313],['rhythm','assets/live/rhythm-ui.webp',313,313],
  ['situations','assets/live/situations.webp',443,443]];
const FX={amber:0,red:1,blue:2,purple:3,green:4,white:5,wisp:6,cloud:7,sparkle:8,flare:9,confetti:12,floor:13,starburst:14};
const DJ_CUT=205;   // dj-echo-set.webp: the line just above her hands and her own controller
const RHYTHM={tap:0,burst:1,call:5,perfect:6,ring:7,miss:8,chevron:3,hand:14};
// The crowd's faces on the card after a song, by how far the crowd moved (reactions.webp, 4×3).
const REACTIONS=[[10,[3,10,11,0]],[4,[5,4,9]],[0,[9,1]],[-6,[6,7]],[-Infinity,[8]]];
export const reactionFor=(d,random=Math.random)=>{const list=REACTIONS.find(([min])=>d>=min)[1];return list[Math.floor(random()*list.length)];};

export class SetScene extends FreestyleScene{
  constructor(){super('show');}
  init(data){
    const st=this.stage=data.stage??{id:'underground',...STAGES.underground};
    const room=st.bg?{key:`stage-${st.id}`,url:st.bg,feetY:st.feetY,micX:st.micX,scale:st.scale,walkFrom:st.micX-420*st.scale,loading:'THE STAGE'}:null;
    super.init({...data,room});this.show=data.show;this.kind=null;this.quietUntil=0;
  }
  preload(){
    super.preload();
    for(const [key,url,w,h] of SHEETS)if(!this.textures.exists(key))this.load.spritesheet(key,url,{frameWidth:w,frameHeight:h});
  }

  // ---------- the room ----------
  drawVenue(){
    const st=this.stage,ADD=Phaser.BlendModes.ADD,still=reducedMotion();
    this.add.image(0,0,this.bgKey).setOrigin(0);
    // Spotlights from the rig, swaying toward the mic.
    const n=st.lights.length;
    this.lights=st.lights.map((c,i)=>{
      const x=W*(.16+.68*(n>1?i/(n-1):.5)),aim=(x-this.micX)/W*55;
      const l=this.add.image(x,-30,'fx',FX[c]).setOrigin(.5,.06).setScale(1.25,1.9).setBlendMode(ADD).setAlpha(.32).setAngle(aim);
      if(!still)this.tweens.add({targets:l,angle:{from:aim-7,to:aim+7},duration:2400+i*370,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
      return l;
    });
    if(st.smoke)for(const [x,frame] of [[this.micX-360*st.scale-120,FX.cloud],[this.micX+380*st.scale+120,FX.wisp]]){
      const s=this.add.image(x,this.feetY-120*st.scale,'fx',frame).setScale(1.4).setBlendMode(ADD).setAlpha(.16);
      if(!still)this.tweens.add({targets:s,x:x+60,alpha:.24,duration:5200,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    }
    this.pool=this.add.image(this.micX,this.feetY+4,'fx',FX.floor).setDisplaySize(620*this.artistScale,120*this.artistScale).setBlendMode(ADD).setAlpha(.25);
    // DJ Echo at the room's decks, behind you; a fist pump when the room pops.
    if(!this.anims.exists('dj-loop')){
      this.anims.create({key:'dj-loop',frames:this.anims.generateFrameNumbers('dj-echo',{start:0,end:11}),frameRate:7,repeat:-1});
      this.anims.create({key:'dj-pump',frames:this.anims.generateFrameNumbers('dj-echo',{start:12,end:15}),frameRate:7});
    }
    // Her own decks are cut off at DJ_CUT, and she stands behind the room's booth with the cut on its turntables.
    this.dj=this.add.sprite(st.dj.x,st.dj.y,'dj-echo',0).setOrigin(.5,DJ_CUT/256).setCrop(0,0,384,DJ_CUT).setScale(st.dj.scale);
    if(!still)this.dj.play('dj-loop');
    this.dj.on('animationcomplete-dj-pump',()=>this.dj.play('dj-loop'));
    this.artist=this.add.sprite(this.walkFrom,this.feetY,this.spriteKey(),this.frame('right')).setOrigin(.5,feetOrigin(this.look)).setScale(this.artistScale);
    if(!this.room)this.add.image(800,300,'venue-mic').setOrigin(0);
    // The crowd from behind (audience.webp): rows deep in bigger rooms, the back rows smaller and darker.
    this.crowd=[];
    for(let r=st.rows-1;r>=0;r--){
      const count=st.crowd+r*2,y0=872-r*46,scale=.57-r*.06,tint=[0xffffff,0x9a9a9a,0x6a6a6a][r];
      for(let i=0;i<count;i++){
        const x=(i+.5)*W/count+Phaser.Math.Between(-18,18)+(r%2)*W/count/2,y=y0+Phaser.Math.Between(0,16),col=Phaser.Math.Between(0,5);
        this.crowd.push(this.add.image(x,y,'audience',col).setOrigin(.5,1).setScale(scale*Phaser.Math.FloatBetween(.92,1.04)).setTint(tint).setData('baseY',y).setData('col',col));
      }
    }
    const lane=this.add.graphics();lane.fillStyle(C.dark,.94);lane.fillRoundedRect(30,852,W-60,80,14);lane.lineStyle(2,C.line);lane.strokeRoundedRect(30,852,W-60,80,14);
    this.ring=this.add.container(HIT_X,LANE_Y,[this.add.image(0,0,'rhythm',RHYTHM.ring).setScale(.42)]);
    this.sparks=this.add.particles(0,0,'spark',{speed:{min:140,max:420},lifespan:480,scale:{start:1,end:0},emitting:false,blendMode:'ADD'}).setDepth(20);
  }
  // The crowd's pose on a beat: idle and swaying, one fist, both fists, by the room's energy.
  crowdPose(person,force=null){
    const e=this.energy,roll=Math.random();
    const row=force??(e>.75&&roll<e-.35?3:e>.5&&roll<e?2:(this.lastBeat%2));
    person.setFrame(row*6+person.getData('col'));
  }
  noteImage(n){
    if(n.kind==='crowd')return this.add.image(0,0,'rhythm',RHYTHM.hand).setScale(.34);
    if(n.kind==='hook')return this.add.image(0,0,'rhythm',RHYTHM.call).setScale(.3);
    const img=this.add.image(0,0,'rhythm',RHYTHM.tap).setScale(.26);
    return n.rhyme?img.setTint(C.orange):img;
  }
  // A small piece over the ring with each judgement.
  flash(text,color){
    super.flash(text,color);
    const frame=text==='MISS'?RHYTHM.miss:text==='PERFECT'?RHYTHM.perfect:text.startsWith('GOOD')?RHYTHM.burst:null;
    if(frame==null||reducedMotion())return;
    const icon=this.add.image(HIT_X,LANE_Y-4,'rhythm',frame).setScale(.2).setDepth(18);
    this.tweens.add({targets:icon,scale:frame===RHYTHM.miss?.24:.34,alpha:0,duration:380,ease:'Quad.easeOut',onComplete:()=>icon.destroy()});
  }
  judge(timeStamp){
    super.judge(timeStamp);
    if(this.state!=='playing')return;
    const prompt=this.round.notes.find(n=>n.kind==='crowd'&&n.result&&n.result!=='miss'&&!n.cheered);
    if(prompt){prompt.cheered=true;this.cheer(prompt.result==='perfect');}
    if(this.round.combo>0&&this.round.combo%10===0)this.burst(FX.flare,this.micX,this.feetY-150*this.artistScale,1.4);
  }
  // The room pops: hands up, Echo's fist pump, a starburst at the mic.
  cheer(big){
    for(const p of this.crowd)this.crowdPose(p,big?3:2);
    if(this.dj.anims&&!reducedMotion())this.dj.play('dj-pump');
    this.burst(FX.starburst,this.micX,this.feetY-170*this.artistScale,big?1.6:1.1);
  }
  burst(frame,x,y,scale){
    if(reducedMotion())return;
    const b=this.add.image(x,y,'fx',frame).setBlendMode(Phaser.BlendModes.ADD).setScale(scale*.5).setDepth(9);
    this.tweens.add({targets:b,scale,alpha:0,duration:700,ease:'Quad.easeOut',onComplete:()=>b.destroy()});
  }
  confetti(){
    if(reducedMotion())return;
    for(let i=0;i<7;i++){
      const c=this.add.image(W*(.1+.8*i/6),-120,'fx',FX.confetti).setBlendMode(Phaser.BlendModes.ADD).setScale(Phaser.Math.FloatBetween(.9,1.3)).setDepth(9);
      this.tweens.add({targets:c,y:H*.7,angle:Phaser.Math.Between(-60,60),alpha:{from:1,to:0},duration:Phaser.Math.Between(2200,3200),delay:i*90,ease:'Sine.easeIn',onComplete:()=>c.destroy()});
    }
  }
  create(){
    super.create();this.makeMeters();
    // Space, Enter or 1 takes the first choice, 2 the second (the base handler ignores presses while choosing).
    // Not Escape: in a show that walks you off stage (play.js).
    this.choiceKeys=e=>{
      if(this.state!=='choice'||e.repeat)return;
      if(['Space','Enter','Digit1','Numpad1'].includes(e.code))this.pick(0);else if(['Digit2','Numpad2'].includes(e.code))this.pick(1);else if(['Digit3','Numpad3'].includes(e.code))this.pick(2);
    };
    window.addEventListener('keydown',this.choiceKeys);
    this.events.once('shutdown',()=>window.removeEventListener('keydown',this.choiceKeys));
  }

  // ---------- the meters ----------
  makeMeters(){
    const style=(size,color)=>({fontFamily:FONT,fontSize:size,fontStyle:'700',color:css(color)});
    this.meterPlate=this.add.rectangle(24,24,300,118,C.dark,.62).setOrigin(0).setStrokeStyle(1,C.line).setDepth(12);
    this.meterRows=METERS.map(([key,label,color],i)=>{
      const y=48+i*34;
      return {key,label:this.add.text(42,y,label,style('18px',C.muted)).setOrigin(0,.5).setLetterSpacing(2).setDepth(13),
        back:this.add.rectangle(158,y,110,12,0x2c302b).setOrigin(0,.5).setDepth(13),
        fill:this.add.rectangle(158,y,0,12,color).setOrigin(0,.5).setDepth(14),
        value:this.add.text(306,y,'',style('18px',C.text)).setOrigin(1,.5).setDepth(13)};
    });
    this.songText=this.add.text(W/2,146,'',{...style('26px',C.text),stroke:css(C.dark),strokeThickness:6}).setOrigin(.5).setLetterSpacing(3).setDepth(11);
    this.updateMeters(true);
  }
  updateMeters(instant=false){
    for(const r of this.meterRows){
      const v=this.show.meters[r.key],w=110*v/100;r.value.setText(String(v));
      if(instant||reducedMotion())r.fill.width=w;else this.tweens.add({targets:r.fill,width:w,duration:500,ease:'Quad.easeOut'});
    }
  }
  // The freestyle HUD (bar, combo, hit %) sits where the meters are during a song; move it below them.
  setHudVisible(visible){
    super.setHudVisible(visible);
    if(this.hudPlates){this.hudPlates[0].setY(150);this.barText?.setY(178);}
  }

  // ---------- flow ----------
  showIntro(){
    const sh=this.show,titles=sh.songs.map((s,i)=>`${i+1}. ${s.title}`).join('    ');
    this.setOverlay('neutral',[
      [210,'TONIGHT\'S SET','80px',C.lime],
      [330,titles,'30px',C.text,{lineSpacing:8}],
      [440,`${S.MODES[sh.mode].label.toUpperCase()}  ·  ${sh.prepared?'REHEARSED':'NOT REHEARSED'}`,'26px',C.muted,{letterSpacing:2}],
      [500,'Hit the words on the beat. Orange is the hook: the crowd sings it back.\nThe big green note is the crowd prompt.','28px',C.text,{lineSpacing:8}],
      [660,sh.mode==='sim'?'TAP, CLICK OR PRESS SPACE TO PLAY OUT THE NIGHT':'TAP, CLICK OR PRESS SPACE TO HIT THE STAGE','32px',C.text,{letterSpacing:3}]
    ]);
  }
  hit(timeStamp){
    if(this.state==='loading'||this.state==='shutdown')return;
    if(this.state==='audio-error')return this.start(this.pendingRound);
    if(performance.now()<this.quietUntil)return;
    if(this.state==='playing')return this.judge(timeStamp);
    if(this.state==='choice'||this.state==='entering')return;
    if(this.state==='done'){if(performance.now()-this.endedAt>=700&&this.once)this.onDone(this.result);return;}
    if(this.state==='between'&&performance.now()-this.endedAt<500)return;
    if(this.state==='ready'&&this.show.mode==='sim'){if(this.show.event)Inc.simulateDuring(this.show.event,this.show);S.simulateRest(this.show);return this.finishShow();}
    this.nextStep();
  }
  nextStep(){
    const sh=this.show;
    if(Inc.duringDue(sh.event,sh))return this.incident();
    if(!S.setOver(sh)){
      if(sh.mode==='first'&&sh.results.length>=1){S.resolveRest(sh);return this.restCard();}
      return this.playSong(S.currentSong(sh),'song');
    }
    if(!sh.freestyle)return this.choose('FREESTYLE BREAK','The DJ cuts the track. Eight bars off the top, or straight on.',
      [['FREESTYLE',()=>this.playFreestyle()],['SKIP IT',()=>{S.skipFreestyle(sh);this.nextStep();}]]);
    if(S.encoreReady(sh)){const song=S.encoreSong(sh);return this.choose('THEY WANT MORE',`The crowd won't let you go. "${song.title}" one more time?`,
      [['ENCORE',()=>this.playSong(song,'encore')],['CALL IT A NIGHT',()=>{S.skipEncore(sh);this.nextStep();}]]);}
    this.finishShow();
  }
  playSong(song,kind){
    if(kind==='encore'){this.confetti();this.cheer(true);}
    this.kind=kind;this.current=song;
    const n=this.show.songs.length,i=this.show.index;
    this.songText.setText(kind==='encore'?`ENCORE · ${song.title.toUpperCase()}`:`SONG ${i+1} / ${n} · ${song.title.toUpperCase()}`);
    this.start(S.songRound(this.build,song,this.show.meters));
  }
  // Tonight's event, between songs: its picture, what's happening, and the choice.
  incident(){
    const ev=this.show.event,d=Inc.describe(ev);
    if(d.good)this.cheer(false);
    this.choose(d.title.toUpperCase(),d.text,d.options.map((label,i)=>[label,()=>this.incidentPick(i)]),this.eventFace(d.art));
  }
  eventFace(art){return art.sheet==='reactions'?{key:'reactions',frame:art.frame,w:440,h:391}:{key:'situations',frame:art.frame,w:440,h:440};}
  incidentPick(i){
    const ev=this.show.event,out=Inc.during(ev,i,this.show);
    this.updateMeters();
    if(out.freestyle){this.kind='switch';this.current=null;this.songText.setText('THE BEAT SWITCH');return this.start(S.freestyleRound(this.build,Math.random,this.practice));}
    this.incidentCard(out);
  }
  incidentCard(out){
    this.state='between';this.endedAt=performance.now();
    const d=Inc.describe(this.show.event),dl=out.delta;
    this.setOverlay('neutral',[
      [230,d.title.toUpperCase(),'64px',C.lime],
      [340,out.line,'32px',C.text,{lineSpacing:8}],
      [460,`CROWD ${sign(dl.crowd)}      STAMINA ${sign(dl.stamina)}      CONFIDENCE ${sign(dl.confidence)}`,'30px',dl.crowd<0?C.orange:C.lime,{letterSpacing:2}],
      [640,'TAP TO CONTINUE','32px',C.text,{letterSpacing:3}]
    ],this.eventFace(d.art));
    if(dl.crowd>=8){this.cheer(true);for(const p of this.crowd??[])this.crowdPose(p,3);}
  }
  playFreestyle(){this.kind='freestyle';this.current=null;this.songText.setText('FREESTYLE BREAK');this.start(S.freestyleRound(this.build,Math.random,this.practice));}
  start(round){this.quietUntil=performance.now()+250;return super.start(round,{instrumental:this.kind==='freestyle'||this.kind==='switch'});}

  // The crowd sings the hook back in the answer bar.
  onBeat(beat){
    super.onBeat(beat);
    if(this.kind==='freestyle'||!this.current)return;
    const bar=Math.floor(beat/4)-this.round.settings.countInBeats/4;
    if(S.RESPONSE_BARS.includes(bar)){
      if(beat%4===0)this.caption.setText(`“${this.current.title.toUpperCase()}!”`).setColor(css(C.lime));
      for(const p of this.crowd)this.crowdPose(p,3);
    }else if(beat%4===0)this.caption.setColor(css(C.text));
  }
  // A round is over: score it, move the meters, show the card.
  finish(){
    if(this.playback)this.audioSession.stopRound(.15);else this.stopBeat?.();
    this.state='between';this.endedAt=performance.now();this.caption.setText('').setColor(css(C.text));this.feedback.setAlpha(0);this.setHudVisible(false);
    const sh=this.show;let res,delta,title;
    if(this.kind==='switch'){res=S.finishRound(this.round,this.build);this.songText.setText('');this.setHudVisible(false);return this.incidentCard(Inc.switchDone(sh.event,sh,res));}
    if(this.kind==='freestyle'){res=S.finishRound(this.round,this.build);delta=S.freestyleDone(sh,res);title='FREESTYLE BREAK';}
    else{res=S.scoreSong(this.round);delta=this.kind==='encore'?S.encoreDone(sh,res):S.songDone(sh,res);title=this.current.title.toUpperCase();}
    this.songText.setText('');this.updateMeters();
    const pct=Math.round(res.accuracy*100),expression=res.accuracy>=.8?'pleased':res.accuracy<.55?'skeptical':'neutral';
    const next=!S.setOver(sh)?(sh.mode==='first'?'TAP TO LET THE REST OF THE SET PLAY OUT':`TAP FOR SONG ${sh.index+1}: ${S.currentSong(sh).title.toUpperCase()}`):'TAP TO CONTINUE';
    this.react(expression,()=>{
      if(this.state!=='between')return;
      this.breathe();
      this.setOverlay(expression,[
        [220,title,'70px',C.lime],
        [320,`HIT ${pct}%`,'40px',C.text,{letterSpacing:3}],
        [390,`${res.perfect} perfect  ·  ${res.good} good  ·  ${res.miss} missed${res.strays?`  ·  ${res.strays} off beat`:''}`,'27px',C.muted],
        [470,`CROWD ${sign(delta.crowd)}      STAMINA ${sign(delta.stamina)}      CONFIDENCE ${sign(delta.confidence)}`,'32px',delta.crowd<0?C.orange:C.lime,{letterSpacing:2}],
        [540,this.crowdLine(delta.crowd),'30px',C.text],
        [680,next,'32px',C.text,{letterSpacing:3}]
      ],{key:'reactions',frame:reactionFor(delta.crowd),w:440,h:391});
    });
  }
  crowdLine(d){
    const m=this.show.meters;
    if(m.stamina<=0)return 'You\'re running on empty. The beat feels faster than it is.';
    return d>=10?'The room is jumping.':d>=4?'Heads nodding all the way to the back.':d>=0?'They\'re with you, for now.':d>-6?'A few people drift to the bar.':'You\'re losing them.';
  }
  restCard(){
    this.state='between';this.endedAt=performance.now();this.updateMeters();
    const rest=this.show.results.filter(x=>x.simulated);
    this.setOverlay('neutral',[
      [220,'THE REST OF THE SET','70px',C.lime],
      [340,rest.map(x=>`${x.title}  ${Math.round(x.accuracy*100)}%`).join('\n'),'30px',C.text,{lineSpacing:8}],
      [560,`CROWD ${this.show.meters.crowd}  ·  STAMINA ${this.show.meters.stamina}  ·  CONFIDENCE ${this.show.meters.confidence}`,'28px',C.muted,{letterSpacing:2}],
      [680,'TAP TO CONTINUE','32px',C.text,{letterSpacing:3}]
    ]);
  }
  // Two buttons on the overlay. Space, Enter or 1 takes the first, 2 the second.
  choose(title,text,options,face=null){
    this.state='choice';this.options=options;this.songText.setText('');
    const n=options.length,keys=n===1?'TAP, SPACE OR 1':n===2?'SPACE OR 1 FOR THE FIRST  ·  2 FOR THE SECOND':'SPACE OR 1  ·  2  ·  3';
    const long=title.length>14;
    this.setOverlay('neutral',[[long?240:250,title,long?'64px':'80px',C.lime],[long?350:380,text,long?'28px':'32px',C.text,{lineSpacing:8}],[620,keys,'22px',C.muted,{letterSpacing:2}]],face);
    const w=n===3?260:340,gap=n===3?280:380,cx=n===3?1140:1120;
    options.forEach(([label],i)=>{
      const x=cx+(i-(n-1)/2)*gap,y=n===3?520:500;
      const box=this.add.rectangle(x,y,w,84,i?C.dark:C.lime,i?.9:1).setStrokeStyle(3,C.lime).setInteractive({useHandCursor:true});
      const text=this.add.text(x,y,label,{fontFamily:FONT,fontSize:label.length>14||n===3?'22px':'32px',fontStyle:'700',color:css(i?C.lime:C.dark),align:'center',wordWrap:{width:w-24}}).setOrigin(.5).setLetterSpacing(label.length>14||n===3?1:3);
      box.on('pointerdown',()=>this.pick(i));this.overlay.add([box,text]);
    });
  }
  pick(i){
    if(this.state!=='choice'||!this.options?.[i])return;
    const fn=this.options[i][1];this.options=null;this.state='between';this.endedAt=performance.now();
    this.quietUntil=performance.now()+250;this.overlay.setVisible(false);fn();
  }
  finishShow(){
    this.state='done';this.endedAt=performance.now();this.songText.setText('');this.setHudVisible(false);this.updateMeters();
    const r=this.result=S.result(this.show),m=r.meters,expression=expressionForGrade(r.grade);
    this.onResult(r);
    if(r.grade==='S'||r.grade==='A')this.confetti();
    const extras=[`${r.set.length} song${r.set.length===1?'':'s'}`,r.freestyle!=null?`freestyle ${Math.round(r.freestyle*100)}%`:'no freestyle',r.encore?`encore: ${r.encore}`:'no encore'].join('  ·  ');
    this.react(expression,()=>{
      if(this.state!=='done')return;
      this.breathe();
      this.setOverlay(expression,[
        [200,r.grade,'190px',r.grade==='D'?C.orange:C.lime],
        [340,`PERFORMANCE ${Math.round(r.performance*100)}${r.simulated?'  ·  SIMULATED':''}`,'34px',C.text,{letterSpacing:3}],
        [405,`Crowd energy ${m.crowd}  ·  Stamina ${m.stamina}  ·  Confidence ${m.confidence}\n${extras}`,'27px',C.muted,{lineSpacing:8}],
        [505,`HYPE ${sign(r.hype)}      RESPECT ${sign(r.respect)}`,'40px',r.respect<0?C.orange:C.lime,{letterSpacing:3}],
        [580,r.caption,'30px',C.text],
        [720,this.doneLine??'TAP OR PRESS SPACE TO HEAD HOME','32px',C.text,{letterSpacing:3}]
      ]);
    });
  }
}
export {W,H};
