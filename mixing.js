// Mixing: the console, engineers and the Mix part of a song (docs/career-mode.md, section 14, step 4).
// Pure rules on the career state. Mixing is free: it happens inside the recording action, and you can redo it until release.
import * as Art from './artistry.js';
import * as C from './career.js';
import * as B from './beats.js';
import * as Books from './finance.js';

export const CHANNELS=[
  {id:'vocal',label:'Vocal'},
  {id:'drums',label:'Drums'},
  {id:'bass',label:'Bass'},
  {id:'keys',label:'Hook & melody'}
];
export const SWING=.5;          // your mix = the room's quick mix + (play − par) × swing
// Off until the balance is agreed. On: a perfect mix is worth LIFT over the room's quick one, and a mix that gets all
// the room has in it adds POLISH points outside the room's ceiling (a careless one loses them), so great mixes get past a
// bedroom and better rooms stay better.
export const MIXING={counts:false},LIFT=.25,FLOOR=.6,POLISH=4;
export const BANDS=8;           // the reference shape, low to high
// What each style wants: [level, tone] per channel (tone 0 dark, 1 bright) and the master level.
export const TARGETS={
  boombap:{vocal:[.8,.5],drums:[.75,.4],bass:[.6,.3],keys:[.5,.5],master:.8},
  soul:{vocal:[.78,.45],drums:[.6,.35],bass:[.65,.3],keys:[.65,.4],master:.75},
  trap:{vocal:[.75,.6],drums:[.7,.75],bass:[.85,.2],keys:[.6,.6],master:.85},
  melodic:{vocal:[.72,.6],drums:[.6,.6],bass:[.7,.25],keys:[.75,.65],master:.8},
  pop:{vocal:[.85,.7],drums:[.65,.65],bass:[.6,.4],keys:[.7,.7],master:.85},
  drill:{vocal:[.75,.55],drums:[.7,.7],bass:[.8,.15],keys:[.5,.45],master:.82},
  experimental:{vocal:[.6,.4],drums:[.65,.8],bass:[.7,.5],keys:[.7,.3],master:.78}
};
// The quick mix you get without touching the console: the room's engineer, or you at home with your gear.
export const ROOM_MIX={home:.5,local:.68,pro:.78,elite:.85};
export const GEAR_MIX={headphones:.04,monitors:.08,treatment:.05,software:.08};
// Who else can mix: Ken Aoki at the pro and elite studios, or the producer of the beat.
export const ENGINEERS={
  ken:{name:'Ken Aoki',short:'Ken',portraits:'assets/producers/ken-aoki/portraits.webp',skill:.92,fee:1500,blurb:'The pro studio\'s mix engineer. Quiet, exact, expensive.'},
  tez:{name:'Tez Morrow',short:'Tez',portraits:'assets/npcs/producer/portraits.webp',skill:.7,fee:150,blurb:'Mixes his own beats. Loud and warm.'},
  otis:{name:'Otis "Unc" Grant',short:'Otis',portraits:'assets/producers/otis-grant/portraits.webp',skill:.8,fee:600,blurb:'Mixes his own beats on a desk older than you.'},
  metro:{name:'Metro District',short:'Metro District',portraits:'assets/producers/nia-brooks/portraits.webp',skill:.9,fee:3000,blurb:'Nia mixes her own beats. Radio-ready.'}
};
export const KEN_REL=6;

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// A beat's target, nudged by its id so no two mixes are quite the same.
export function target(beat){
  const base=TARGETS[beat?.style]??TARGETS.boombap,r=B.seeded(`mix:${beat?.id??'house'}:${beat?.style}`),j=()=>(r()-.5)*.16,t={};
  for(const c of CHANNELS)t[c.id]={level:clamp(base[c.id][0]+j(),.1,.95),tone:clamp(base[c.id][1]+j(),.05,.95)};
  t.master=clamp(base.master+j()/2,.6,.9);
  return t;
}
// Where the console starts: everything at half, the master a little low.
export function flat(){const s={master:.7};for(const c of CHANNELS)s[c.id]={level:.5,tone:.5,mute:false,solo:false};return s;}

// The mix's shape across the spectrum, low to high, as the reference waveform shows it.
const SHAPES={vocal:[0,.1,.4,.9,1,.7,.35,.15],drums:[.9,.4,.3,.7,.35,.45,.8,.6],bass:[1,.85,.35,.1,0,0,0,0],keys:[.1,.3,.7,.8,.6,.6,.45,.25]};
export function bands(s){
  const out=Array(BANDS).fill(0);
  for(const c of CHANNELS){
    const ch=s[c.id],level=ch.mute?0:ch.level,tilt=(ch.tone-.5)*2;
    SHAPES[c.id].forEach((v,i)=>{out[i]+=level*v*(1+tilt*(i/(BANDS-1)-.5)*1.2);});
  }
  return out.map(v=>clamp(v*s.master/1.6,0,1.2));
}
// How close a mix is to its target, 0–1. Levels count most, then tone and the master; a master pushed past 0.92 clips.
export function score(s,t){
  let err=0,w=0;
  for(const c of CHANNELS){const ch=s[c.id];err+=Math.abs((ch.mute?0:ch.level)-t[c.id].level)*1+Math.abs(ch.tone-t[c.id].tone)*.6;w+=1.6;}
  err+=Math.abs(s.master-t.master)*.8;w+=.8;
  const clip=s.master>.92,play=clamp(1-err/w*4,0,1)-(clip?.15:0);
  return {play:clamp(play,0,1),clip,error:err/w};
}
// A simulated mix: each control lands near its target, closer with more accuracy.
export function simulateMix(t,accuracy,random=Math.random){
  const n=()=>{let u=0,v=0;while(!u)u=random();while(!v)v=random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
  const spread=(1-accuracy)*.22,s={master:clamp(t.master+n()*spread*.5,0,.92)};
  for(const c of CHANNELS)s[c.id]={level:clamp(t[c.id].level+n()*spread,0,1),tone:clamp(t[c.id].tone+n()*spread,0,1),mute:false,solo:false};
  return s;
}
// A decent mix (60%), measured once.
let par=null;
export function parMix(){
  if(par!=null)return par;
  const r=B.seeded('mix-par');let sum=0;const n=400;
  for(let i=0;i<n;i++){const t=target({id:`p${i}`,style:Object.keys(TARGETS)[i%7]});sum+=score(simulateMix(t,.6,r),t).play;}
  return par=sum/n;
}

// The quick mix in a room: the engineer's, or yours at home, where gear helps.
export function roomMix(state,room){
  if(room!=='home')return ROOM_MIX[room]??ROOM_MIX.home;
  return ROOM_MIX.home+Object.entries(GEAR_MIX).reduce((n,[id,v])=>n+((state.gear??[]).includes(id)?v:0),0);
}
export const bestMix=room=>MIXING.counts?Math.min(1,room+LIFT):clamp(room+(1-parMix())*SWING,0,1);
// What a mix that close to the reference is worth in this room, 0–1.
export function mixLevel(room,play,par=parMix()){
  if(!MIXING.counts)return clamp(room+(play-par)*SWING,0,1);
  return clamp(play>=par?room+(bestMix(room)-room)*(play-par)/(1-par):room*(FLOOR+(1-FLOOR)*play/par),0,1);
}
// Points of quality a finished mix adds on top of the blend. Songs mixed before this keep what they had.
export const polish=song=>POLISH*(song.mix?.reach??0);
// How far a mix gets between the room's quick one and the best it could be: 1 all the way, −1 as bad as it gets.
export const reach=(room,mix)=>Math.round(100*clamp(mix>=room?(mix-room)/(bestMix(room)-room||1):(mix-room)/(room*(1-FLOOR)),-1,1))/100;
// Your own mix on the console, 0–1.
export function ownMix(state,song,settings){
  const t=target(song.beat),{play}=score(settings,t);
  return {mix:mixLevel(roomMix(state,song.room??'home'),play),play};
}
// What the song would be with that mix (0–1): the same sum printing it does.
export function preview(state,song,mix){const copy={...song,parts:{...song.parts}};setMix(state,copy,mix,{});return {mix:copy.parts.mix,quality:copy.quality};}
// What an engineer would say about each channel, biggest problem first. [] when there's nothing left to fix.
export function notes(s,t){
  const out=[];
  for(const c of CHANNELS){const ch=s[c.id];
    if(ch.mute){out.push([1,`${c.label}: muted, so it's missing`]);continue;}
    const l=ch.level-t[c.id].level,n=ch.tone-t[c.id].tone;
    if(Math.abs(l)>.06)out.push([Math.abs(l),`${c.label}: ${Math.abs(l)<.15?'a little ':''}too ${l>0?'loud':'quiet'}`]);
    if(Math.abs(n)>.1)out.push([Math.abs(n)*.6,`${c.label}: ${Math.abs(n)<.22?'a little ':''}too ${n>0?'bright':'dark'}`]);}
  const m=s.master-t.master;if(s.master>.92)out.push([.5,'Master: clipping']);else if(Math.abs(m)>.06)out.push([Math.abs(m)*.8,`Master: too ${m>0?'loud':'quiet'}`]);
  return out.sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
}

// ---------- engineers ----------
export function engineers(state,song){
  const out=[];
  if(song.room==='pro'||song.room==='elite')out.push('ken');
  const p=song.beat?.producer==='label'?null:song.beat?.id==='house'?'tez':song.beat?.producer;
  if(p&&ENGINEERS[p])out.push(p);
  return out;
}
export const relationship=(state,id)=>id==='ken'?state.mixing?.ken??0:B.relationship(state,id);
export function fee(state,id){return C.discounted(state,ENGINEERS[id].fee*C.stature(state)**.5,50);}
export function engineerMix(state,id){return clamp(ENGINEERS[id].skill+.05*relationship(state,id)/100,0,1);}
export function mixBlocked(state,song){
  if(!song)return 'Pick a song.';
  if(song.status!=='recorded')return song.status==='written'?'Record it first.':'It\'s already out.';
  if(song.parts?.delivery==null)return 'Recorded before the console. It stays as it is.';
  return null;
}
export function hireBlocked(state,song,id){
  const why=mixBlocked(state,song);if(why)return why;
  if(!engineers(state,song).includes(id))return id==='ken'?'Ken mixes at the pro and elite studios.':'They only mix their own beats.';
  if(B.producer(id)&&B.access(state,id))return B.access(state,id);
  const f=fee(state,id);return state.cash<f?`It costs $${f.toLocaleString('en-US')}.`:C.blocked(state,'mix');
}
function setMix(state,song,mix,about){
  song.parts={...song.parts,mix:Math.round(100*mix)};song.mix={...about,...(MIXING.counts?{reach:reach(roomMix(state,song.room??'home'),mix)}:{})};
  song.quality=C.songQuality(song);
}
function apply(state,song,mix,by,play=null,settings=null){
  setMix(state,song,mix,{by,...(play!=null?{play:Math.round(100*play)}:{}),...(settings?{settings:structuredClone(settings)}:{})});Art.onMixed(state,song);
  return song;
}
export function hire(state,songId,id){
  const song=state.songs.find(s=>s.id===songId),why=hireBlocked(state,song,id);if(why)throw new Error(why);
  const f=fee(state,id),e=ENGINEERS[id];C.spend(state,'mix');Books.post(state,-f,'studio',`${e.name} mixing "${song.title}"`);(state.stats.studio??=0);state.stats.studio+=f;
  apply(state,song,engineerMix(state,id),id);
  if(id==='ken'){state.mixing??={};state.mixing.ken=clamp((state.mixing.ken??0)+KEN_REL,0,100);}
  C.addLog(state,`${e.name} mixed "${song.title}" for $${f.toLocaleString('en-US')}. Mix ${song.parts.mix}, quality ${song.quality}.`,'good');
  return song;
}
export function mixYourself(state,songId,settings){
  const song=state.songs.find(s=>s.id===songId),why=mixBlocked(state,song)??C.blocked(state,'mix');if(why)throw new Error(why);
  C.spend(state,'mix');
  const {mix,play}=ownMix(state,song,settings);
  apply(state,song,mix,'you',play,settings);
  C.addLog(state,`Mixed "${song.title}" yourself. Mix ${song.parts.mix}, quality ${song.quality}.`,mix>=.75?'good':'info');
  return song;
}
