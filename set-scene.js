// Phaser scene for a show with a setlist (phase 7.7 slice 3), on the freestyle stage (stage-scene.js).
// The rules live in show.js; this file draws the night: song after song, the meters, the freestyle break and the encore.
import {FreestyleScene,W,H,C,FONT,css,reducedMotion} from './stage-scene.js';
import {expressionForGrade} from './looks.js';
import * as S from './show.js';

const METERS=[['stamina','STAMINA',0x86c5f0],['confidence','CONFIDENCE',C.orange],['crowd','CROWD',C.lime]];
const sign=n=>(n>=0?'+':'−')+Math.abs(n);

export class SetScene extends FreestyleScene{
  constructor(){super('show');}
  init(data){super.init(data);this.show=data.show;this.kind=null;this.quietUntil=0;}
  create(){
    super.create();this.makeMeters();
    // Space, Enter or 1 takes the first choice, 2 the second (the base handler ignores presses while choosing).
    // Not Escape: in a show that walks you off stage (play.js).
    this.choiceKeys=e=>{
      if(this.state!=='choice'||e.repeat)return;
      if(['Space','Enter','Digit1','Numpad1'].includes(e.code))this.pick(0);else if(['Digit2','Numpad2'].includes(e.code))this.pick(1);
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
    if(performance.now()<this.quietUntil)return;
    if(this.state==='playing')return this.judge(timeStamp);
    if(this.state==='choice'||this.state==='entering')return;
    if(this.state==='done'){if(performance.now()-this.endedAt>=700&&this.once)this.onDone(this.result);return;}
    if(this.state==='between'&&performance.now()-this.endedAt<500)return;
    if(this.state==='ready'&&this.show.mode==='sim'){S.simulateRest(this.show);return this.finishShow();}
    this.nextStep();
  }
  nextStep(){
    const sh=this.show;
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
    this.kind=kind;this.current=song;
    const n=this.show.songs.length,i=this.show.index;
    this.songText.setText(kind==='encore'?`ENCORE · ${song.title.toUpperCase()}`:`SONG ${i+1} / ${n} · ${song.title.toUpperCase()}`);
    this.start(S.songRound(this.build,song,this.show.meters));
  }
  playFreestyle(){this.kind='freestyle';this.current=null;this.songText.setText('FREESTYLE BREAK');this.start(S.freestyleRound(this.build));}
  start(round){this.quietUntil=performance.now()+250;super.start(round);}

  // The crowd sings the hook back in the answer bar.
  onBeat(beat){
    super.onBeat(beat);
    if(this.kind==='freestyle'||!this.current)return;
    const bar=Math.floor(beat/4)-this.round.settings.countInBeats/4;
    if(S.RESPONSE_BARS.includes(bar)){
      if(beat%4===0)this.caption.setText(`“${this.current.title.toUpperCase()}!”`).setColor(css(C.lime));
      for(const p of this.crowd)p.setTexture('crowd-hands');
    }else if(beat%4===0)this.caption.setColor(css(C.text));
  }
  // A round is over: score it, move the meters, show the card.
  finish(){
    this.state='between';this.endedAt=performance.now();this.caption.setText('').setColor(css(C.text));this.feedback.setAlpha(0);this.setHudVisible(false);
    const sh=this.show;let res,delta,title;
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
      ]);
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
  choose(title,text,options){
    this.state='choice';this.options=options;this.songText.setText('');
    this.setOverlay('neutral',[[250,title,'80px',C.lime],[380,text,'32px',C.text,{lineSpacing:8}],[620,'SPACE OR 1 FOR THE FIRST  ·  2 FOR THE SECOND','22px',C.muted,{letterSpacing:2}]]);
    options.forEach(([label],i)=>{
      const x=1120+(i?190:-190),y=500;
      const box=this.add.rectangle(x,y,340,84,i?C.dark:C.lime,i?.9:1).setStrokeStyle(3,C.lime).setInteractive({useHandCursor:true});
      const text=this.add.text(x,y,label,{fontFamily:FONT,fontSize:'32px',fontStyle:'700',color:css(i?C.lime:C.dark)}).setOrigin(.5).setLetterSpacing(3);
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
