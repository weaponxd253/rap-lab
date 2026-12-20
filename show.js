// The show with a setlist (phase 7.7 slice 3). Pure functions with no Phaser or browser code, so they run under `node --test`.
// Each song in the set is a short rhythm sequence on the freestyle engine (freestyle.js press/expire):
//   verse bars of taps, a hook call you hit while the crowd answers in the next bar, and a crowd prompt at the end.
// Three meters run through the night, each 0–100:
//   stamina     starts from your energy; every song and every miss drains it. Empty, the timing windows shrink.
//   confidence  starts from your hype, your last show and your rehearsal; streaks raise it, misses lower it.
//   crowd       the room's energy. It rises with clean songs (more for songs they know) and decides most of the grade.
// After the songs: an optional freestyle break (the plain freestyle round), and an encore if the crowd is still loud.
// The grade (result) mixes how you played with Stage, Flow and charisma (Stage and Delivery), what you and the crowd
// know and whether you rehearsed. Quick play resolves songs without playing them; a fully simulated show can't earn an S.
// With no setlist, a show is still the plain freestyle round (career.js finishShow takes either result).
import {rating,skill,freestyleSettings,secondsPerBeat,createRound,finishRound,GRADES} from './freestyle.js';
import * as Live from './live.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const avg=(list,f)=>list.length?list.reduce((n,x)=>n+f(x),0)/list.length:0;

// How you take the stage: play every song, play the opener and the freestyle (the rest resolves from how the opener went),
// or simulate the night.
export const MODES={
  all:{label:'Play the whole set',blurb:'Every song, the freestyle break and the encore.'},
  first:{label:'Play the opener',blurb:'The first song and the freestyle. The rest plays out from how you started.'},
  sim:{label:'Simulate it',blurb:'The night plays out from your skills and the set. No S grade.'}
};
export const mode=state=>MODES[Live.ensure(state).quick]?Live.ensure(state).quick:'all';
export function setMode(state,m){if(!MODES[m])throw new Error('Unknown mode');Live.ensure(state).quick=m;}

// ---------- the night's numbers ----------
export const ENCORE_AT=70;      // crowd energy at the end of the set that calls you back out
export const BARS=8;            // a song: about 20–25 seconds at these tempos
const LAST_GRADE={S:15,A:10,B:5,C:-5,D:-10};
// What the scene needs to know about you and the songs, taken when the show starts.
export function ratings(build){
  const stage=skill(rating(build,'stage')),flow=skill(rating(build,'flow')),delivery=skill(rating(build,'delivery'));
  return {stage,flow,charisma:(stage+delivery)/2,freestyle:skill(rating(build,'freestyle'))};
}
export function startMeters(state){
  const prep=Live.prepared(state);
  return {
    stamina:Math.round(clamp(35+.65*(state.energy??50))),
    confidence:Math.round(clamp(45+.2*(state.hype??0)+(LAST_GRADE[state.lastShow?.grade]??0)+(prep?10:0)+(state.live?.boost??0))),
    crowd:Math.round(clamp(30+.15*(state.hype??0)))
  };
}
// A new show. mode: 'all', 'first' or 'sim'.
export function createShow(state,m=mode(state)){
  const songs=Live.setSongs(state).map(s=>({id:s.id,title:s.title,type:s.type,...Live.numbers(state,s)}));
  return {mode:m,songs,index:0,meters:startMeters(state),prepared:Live.prepared(state),ratings:ratings(state.build),
    results:[],freestyle:null,encore:null};
}

// ---------- one song ----------
// The tempo follows the song's energy; your familiarity widens the timing windows; an empty tank narrows them.
export function songSettings(build,song,meters){
  const base=freestyleSettings(build);
  const widen=1+.35*(song.familiarity??0)/100,tired=meters.stamina<=0?.75:meters.stamina<20?.9:1;
  return {...base,bpm:Math.round(clamp(base.bpm+(song.energy-55)*.25,78,106)),
    goodMs:Math.round(base.goodMs*widen*tired),perfectMs:Math.round(base.perfectMs*widen*tired),bars:BARS,countInBeats:4};
}
const VERSE_EASY=[[1,0,1,0,1,0,1,0],[1,0,0,0,1,0,1,0]];
const VERSE_HARD=[[1,0,1,1,0,0,1,0],[1,1,1,0,1,0,1,0],[1,0,1,0,1,1,1,0]];
const FILLERS=['yeah','come on','city','lights','up','go','let\'s go','loud','now','one time','hey','ho','all night','run it'];
const PROMPTS=['HANDS UP','MAKE NOISE','JUMP','SAY IT'];
// Bars 0–1 and 4–5 are verse, 2 and 6 the hook call, 3 the crowd's answer, 7 the crowd prompt.
export const HOOK_BARS=[2,6],RESPONSE_BARS=[3],PROMPT_BAR=7;
export function songChart(settings,song,random=Math.random){
  const spb=secondsPerBeat(settings),pick=list=>list[Math.floor(random()*list.length)],notes=[];
  const words=String(song.title||'yeah').toLowerCase().replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean);
  const at=(bar,slot)=>(settings.countInBeats+bar*4+slot/2)*spb;
  const push=(bar,slot,word,kind)=>notes.push({time:at(bar,slot),bar,word,kind,rhyme:kind==='hook',result:null,offsetMs:null});
  const hard=song.energy>=60;
  for(let bar=0;bar<BARS;bar++){
    if(HOOK_BARS.includes(bar)){[0,2,4,6].forEach((slot,i)=>push(bar,slot,words[i%words.length],'hook'));continue;}
    if(RESPONSE_BARS.includes(bar))continue;
    if(bar===PROMPT_BAR){push(bar,0,pick(PROMPTS).toLowerCase(),'crowd');continue;}
    const pattern=pick(bar<2||!hard?VERSE_EASY:VERSE_HARD);
    pattern.forEach((on,slot)=>{if(on)push(bar,slot,pick(FILLERS),'tap');});
  }
  return notes;
}
export function songRound(build,song,meters,random=Math.random){
  const settings=songSettings(build,song,meters);
  return {settings,notes:songChart(settings,song,random),strays:0,combo:0,maxCombo:0,song:song.id};
}
// A played song's numbers. Hook notes count 1.5, the crowd prompt 2.
const WEIGHT={tap:1,hook:1.5,crowd:2};
export function scoreSong(round){
  for(const n of round.notes)if(!n.result)n.result='miss';
  const count=r=>round.notes.filter(n=>n.result===r).length;
  const total=round.notes.reduce((s,n)=>s+(WEIGHT[n.kind]??1),0);
  const earned=round.notes.reduce((s,n)=>s+(WEIGHT[n.kind]??1)*(n.result==='perfect'?1:n.result==='good'?.6:0),0);
  return {accuracy:Math.max(0,Math.min(1,earned/total-round.strays*.02)),perfect:count('perfect'),good:count('good'),miss:count('miss'),
    strays:round.strays,maxCombo:round.maxCombo,prompt:round.notes.find(n=>n.kind==='crowd')?.result??null};
}
// How a song moves the meters. A song the crowd knows lands harder; a high-energy song costs more stamina;
// Stage softens the drain; confidence leans the room your way.
export function songEffect(meters,song,res,r){
  const known=.7+.6*(song.crowd??0)/100;
  const stamina=-(8+.6*res.miss+Math.max(0,song.energy-55)*.1)*(1-.3*r.stage);
  const confidence=(res.accuracy-.6)*40+(res.maxCombo>=8?4:0)-(res.miss>=5?4:0);
  const crowd=(res.accuracy-.65)*45*known+(song.energy-55)*.08+(meters.confidence-50)*.03+(res.prompt==='perfect'?4:res.prompt==='good'?2:res.prompt==='miss'?-3:0);
  return {stamina:Math.round(stamina),confidence:Math.round(confidence),crowd:Math.round(crowd)};
}
function apply(show,d){for(const k of ['stamina','confidence','crowd'])show.meters[k]=Math.round(clamp(show.meters[k]+d[k]));return d;}
export const currentSong=show=>show.songs[show.index]??null;
// Record a song (played, or resolved with simulated:true) and move on to the next.
export function songDone(show,res,simulated=false){
  const song=currentSong(show);if(!song)throw new Error('No song left in the set');
  const delta=apply(show,songEffect(show.meters,song,res,show.ratings));
  show.results.push({id:song.id,title:song.title,accuracy:res.accuracy,miss:res.miss??0,simulated,delta});
  show.index++;
  return delta;
}
export const setOver=show=>show.index>=show.songs.length;

// ---------- quick play ----------
// The accuracy a song resolves at without playing: from your skills, what you know of it, how tired you are.
// After you've played some (the opener), it follows how those went.
export function autoAccuracy(show,song){
  const played=show.results.filter(x=>!x.simulated);
  const base=played.length?avg(played,x=>x.accuracy):.5+.2*show.ratings.stage+.1*show.ratings.flow;
  const tired=show.meters.stamina<=0?.12:show.meters.stamina<20?.05:0;
  return clamp(base+.08*((song.familiarity??0)/100-.4)+(show.meters.confidence-50)*.001-tired,0,1);
}
function simulatedSong(show,song){
  const accuracy=autoAccuracy(show,song);
  return {accuracy,miss:Math.round((1-accuracy)*12),maxCombo:accuracy>.8?8:4,prompt:accuracy>.85?'perfect':accuracy>.6?'good':'miss'};
}
// Resolve every song left in the set.
export function resolveRest(show){
  const out=[];
  while(!setOver(show))out.push(songDone(show,simulatedSong(show,currentSong(show)),true));
  return out;
}

// ---------- the freestyle break and the encore ----------
export function freestyleEffect(res){
  return {stamina:-6,confidence:Math.round((res.accuracy-.6)*20),crowd:Math.round((res.accuracy-.6)*30)};
}
export function freestyleDone(show,res,simulated=false){
  const delta=apply(show,freestyleEffect(res));
  show.freestyle={accuracy:res.accuracy,simulated,delta};return delta;
}
export function skipFreestyle(show){show.freestyle={skipped:true};}
// A crowd that started chanting early (incidents.js) calls you back whatever the meter says.
export const encoreReady=show=>setOver(show)&&!show.encore&&(show.meters.crowd>=ENCORE_AT||!!show.encoreCalled)&&show.songs.length>0;
// The encore is the song the crowd knows best.
export function encoreSong(show){return show.songs.length?show.songs.reduce((a,b)=>b.crowd>a.crowd?b:a):null;}
export function encoreDone(show,res,simulated=false){
  const song=encoreSong(show);
  const delta=apply(show,{stamina:-6,confidence:0,crowd:Math.round((res.accuracy-.5)*20)});
  show.encore={id:song.id,title:song.title,accuracy:res.accuracy,simulated,delta};return delta;
}
export function skipEncore(show){show.encore={skipped:true};}

// ---------- the grade ----------
// play 35%, crowd energy 30%, Stage/Flow/charisma 20%, your familiarity, theirs and rehearsal 5% each.
// A clean encore adds a little. Fully simulated nights stop at A.
const LIVE_CAPTIONS={
  S:'They sang every hook back. Nobody left before the lights came up.',
  A:'The room was yours. People are already asking when you play next.',
  B:'A good night. The front rows were with you the whole way.',
  C:'Some songs landed, some didn\'t. The bar was louder than the crowd.',
  D:'The room thinned out by the third song. People will talk, not kindly.'
};
// A bombed set costs hype: the freestyle booth's D is a meme, a paid crowd walking out is not (18L).
export const LIVE_D_HYPE=-8;
export function result(show){
  const songs=show.results,played=[...songs.map(x=>x.accuracy),...(show.freestyle?.accuracy!=null?[show.freestyle.accuracy]:[])];
  const play=played.length?played.reduce((a,b)=>a+b,0)/played.length:0;
  const r=show.ratings,skills=(r.stage+r.flow+r.charisma)/3;
  const fam=avg(show.songs,s=>s.familiarity)/100,known=avg(show.songs,s=>s.crowd)/100;
  const encore=show.encore?.accuracy!=null?(show.encore.accuracy>=.7?.03:.01):0;
  let performance=Math.min(1,.35*play+.3*show.meters.crowd/100+.2*skills+.05*fam+.05*known+.05*(show.prepared?1:0)+encore);
  const simulated=show.mode==='sim';
  if(simulated)performance=Math.min(performance,GRADES[0].min-.001);
  const g=GRADES.find(x=>performance>=x.min);
  return {grade:g.grade,performance,hype:g.grade==='D'?LIVE_D_HYPE:g.hype,respect:g.respect,caption:LIVE_CAPTIONS[g.grade],accuracy:play,
    crowd:show.meters.crowd,meters:{...show.meters},set:songs.map(x=>({title:x.title,accuracy:x.accuracy,simulated:x.simulated})),
    freestyle:show.freestyle?.accuracy??null,encore:show.encore?.title??null,simulated,event:show.event??null};
}
// The whole night without playing: every song, the freestyle, the encore if they call for it.
export function simulateRest(show){
  resolveRest(show);
  if(!show.freestyle)freestyleDone(show,{accuracy:autoAccuracy(show,{familiarity:40})},true);
  if(encoreReady(show))encoreDone(show,{accuracy:autoAccuracy(show,encoreSong(show))},true);
  return result(show);
}
export function simulateShow(state,m='sim'){const show=createShow(state,m);return {show,result:simulateRest(show)};}
// The freestyle break's round: the plain freestyle (freestyle.js).
export const freestyleRound=(build,random,practice=0)=>createRound(build,random,practice);
export {finishRound};
