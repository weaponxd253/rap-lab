// Procedural interface sounds, routed through the shared engine (section 16I).
// the phone's ring, a pager's beep, a dial-up handshake, a page turn and a quiet room tone.
// Nothing plays until the first click or key (browsers require it). The settings live in localStorage.
import {audioEngine} from './audio-engine.js';
const KEY='raplab-sound-v1';
let ctx=null,master=null,room=null;
// The previous global on/off preference has moved to the engine's master mute.
const read=()=>{try{return {room:false,...JSON.parse(localStorage.getItem(KEY)??'{}'),on:true};}catch{return {on:true,room:false};}};
let prefs=read();
export const settings=()=>({...prefs});
export function set(change){
  prefs={...prefs,...change};try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}
  if('on' in change)audioEngine.set({channels:{sfx:prefs.on?1:0}});
  roomTone(prefs.on&&prefs.room&&roomWanted);
  return settings();
}
// Made on the first gesture; null when the browser has no WebAudio (or before any gesture).
function audio(){
  if(ctx)return ctx;
  try{ctx=audioEngine.context();master=audioEngine.bus('sfx');}catch{return null;}
  return ctx;
}
let unlocked=false;
export function unlock(){if(unlocked)return;unlocked=true;const a=audio();a?.resume?.();if(roomWanted)roomTone(prefs.on&&prefs.room);}
if(typeof addEventListener==='function'){for(const ev of ['pointerdown','keydown'])addEventListener(ev,unlock,{once:true,capture:true});}
const ready=()=>unlocked&&prefs.on&&audio()&&ctx.state!=='closed';

// A tone with a quick attack and release.
function tone(freq,start,dur,{type='sine',gain=.12,to=null}={}){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+start;
  o.type=type;o.frequency.setValueAtTime(freq,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.01);g.gain.setValueAtTime(gain,t+Math.max(.01,dur-.03));g.gain.linearRampToValueAtTime(0,t+dur);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02);
}
// A burst of noise through a filter: hiss, a swish, the modem's static.
function noise(start,dur,{gain=.08,filter='bandpass',freq=1800,q=.8,sweep=null}={}){
  const n=Math.ceil(ctx.sampleRate*dur),buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+start;
  src.buffer=buf;f.type=filter;f.frequency.setValueAtTime(freq,t);f.Q.value=q;if(sweep)f.frequency.exponentialRampToValueAtTime(sweep,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+dur*.2);g.gain.linearRampToValueAtTime(0,t+dur);
  src.connect(f);f.connect(g);g.connect(master);src.start(t);src.stop(t+dur+.02);
}

// The sounds. Each returns true if it played.
export const SOUNDS={
  // A phone ringing: two close tones warbling, twice. A landline is a bell; a mobile is a cleaner trill.
  ring(kind='call'){
    const cell=kind==='mobile';
    for(const s of [0,.55])for(let k=0;k<(cell?6:10);k++){const t=s+k*(cell?.07:.04);tone(k%2?(cell?1320:480):(cell?1180:440),t,cell?.06:.04,{type:cell?'sine':'triangle',gain:.07});}
  },
  // A pager: three short high beeps.
  pager(){for(let k=0;k<3;k++)tone(3100,k*.16,.09,{type:'square',gain:.035});},
  // The dial-up handshake, shortened: dial tones, the answer tone, the screech and the static.
  dialup(){
    const digits=[[697,1209],[770,1336],[852,1477],[697,1336],[941,1336]];
    digits.forEach(([a,b],i)=>{tone(a,i*.11,.08,{gain:.05});tone(b,i*.11,.08,{gain:.05});});
    tone(2100,.7,.5,{gain:.05});
    tone(980,1.25,.25,{type:'square',gain:.025,to:1650});tone(1650,1.5,.3,{type:'sawtooth',gain:.02,to:1200});
    noise(1.55,.9,{gain:.05,freq:2400,q:.5});tone(1200,1.9,.35,{type:'square',gain:.018,to:2400});
  },
  // A page turning: a short swish of filtered noise rising.
  page(){noise(0,.22,{gain:.06,freq:900,q:.6,sweep:4200});},
  // A soft click for buttons that commit something (not used for every click).
  tick(){tone(1800,0,.03,{type:'triangle',gain:.03});}
};
export function play(name,...args){if(!ready()||!SOUNDS[name])return false;try{
  audioEngine.synth('sfx',(a,out)=>{const oldCtx=ctx,oldMaster=master;ctx=a;master=out;
    try{SOUNDS[name](...args);}finally{ctx=oldCtx;master=oldMaster;}return {length:3};});return true;
}catch{return false;}}

// The room tone: very quiet brown noise through a low filter, looped while you're at home.
let roomWanted=false;
export function home(on){roomWanted=!!on;roomTone(prefs.on&&prefs.room&&roomWanted);}
function roomTone(on){
  if(!on){room?.stop();room=null;return;}
  if(room||!unlocked||!audio())return;
  room=audioEngine.synth('ambient',(ctx,out)=>{
  const n=ctx.sampleRate*4,buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);let last=0;
  for(let i=0;i<n;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.5;}
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=buf;src.loop=true;f.type='lowpass';f.frequency.value=420;g.gain.value=0;
  src.connect(f);f.connect(g);g.connect(out);src.start();g.gain.setTargetAtTime(.05,ctx.currentTime,1);
  return {length:Infinity};},{scope:'apartment'});
}
export const roomPlaying=()=>!!room;
