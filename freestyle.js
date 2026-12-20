// Freestyle minigame rules. Pure functions with no Phaser or browser code, so they run under `node --test`.
import {ATTRIBUTES} from './model.js';

// Attribute recipe from docs/career-mode.md: radio freestyle = Freestyle 50, Wordplay 25, Delivery 25.
export const RECIPE = {freestyle:.5, wordplay:.25, delivery:.25};
// Final score = how well you played + how good the artist is on paper.
export const PLAY_WEIGHT = .7, RATING_WEIGHT = .3;
export const GRADES = [
  {grade:'S',min:.9,hype:20,respect:5,caption:'Clip of the week. The booth went silent, then exploded.'},
  {grade:'A',min:.78,hype:15,respect:3,caption:'Bars on bars. The host is already asking when you are back.'},
  {grade:'B',min:.62,hype:10,respect:1,caption:'Solid. A few heads turned, nobody looked away.'},
  {grade:'C',min:.45,hype:6,respect:-3,caption:'You lost the pocket a few times. The chat noticed.'},
  {grade:'D',min:0,hype:10,respect:-8,caption:'It is a meme now. People are sharing it for the wrong reasons.'}
];
const EASY=[[1,0,1,0,1,0,1,0]];
const MEDIUM=[[1,0,1,0,1,0,1,0],[1,0,1,1,0,0,1,0],[0,0,1,0,1,0,1,0],[1,0,1,0,1,1,1,0]];
const HARD=[[1,1,1,0,1,1,1,0],[1,0,1,1,0,1,1,0],[1,1,0,1,1,0,1,0]];
const FILLERS=['yeah','city','lights','keep','moving','late','night','pen','fire','mic','check','we','up','next','real','talk','fresh','off','top','block','bars','deck','cold','run','it','back','all','day','hold','tight'];
const RHYMES=[['flow','show','glow','go'],['night','light','bright','fight'],['game','fame','name','flame'],['beat','street','heat','seat'],['crown','town','sound','down'],['cold','gold','bold','told']];

export function rating(build,id){const a=ATTRIBUTES.find(a=>a.id===id);return a.options[build.picks[id]].rating;}
export function skill(r){return Math.max(0,Math.min(1,(r-50)/50));}
export function recipeScore(build){return Object.entries(RECIPE).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0);}

// A higher Freestyle rating slows the beat and widens the timing window.
// practice: cyphers at the Underground (nights.js), 0–10, widen the window a little more.
export function freestyleSettings(build,practice=0){
  const s=skill(rating(build,'freestyle'));
  return {bpm:Math.round(96-12*s),goodMs:Math.round(70+110*s+4*practice),perfectMs:Math.round(30+40*s+2*practice),bars:8,countInBeats:4};
}
export function secondsPerBeat(settings){return 60/settings.bpm;}

// Note times are in seconds from the first count-in click. Each bar ends on a rhyme; bars rhyme in couplets.
export function makeChart(settings,random=Math.random){
  const spb=secondsPerBeat(settings),pick=list=>list[Math.floor(random()*list.length)],notes=[];
  let family;
  for(let bar=0;bar<settings.bars;bar++){
    if(bar%2===0)family=[...pick(RHYMES)].sort(()=>random()-.5);
    const pattern=pick(bar<2?EASY:bar<5?MEDIUM:HARD),slots=pattern.flatMap((on,i)=>on?[i]:[]);
    slots.forEach((slot,i)=>{
      const rhyme=i===slots.length-1;
      notes.push({time:(settings.countInBeats+bar*4+slot/2)*spb,bar,word:rhyme?family[bar%2]:pick(FILLERS),rhyme,result:null,offsetMs:null});
    });
  }
  return notes;
}
export function createRound(build,random=Math.random,practice=0){const settings=freestyleSettings(build,practice);return {settings,notes:makeChart(settings,random),strays:0,combo:0,maxCombo:0};}
export function roundLength(round){return round.notes.at(-1).time+secondsPerBeat(round.settings)*2;}

// Judge a press at song time t (seconds) against the nearest note that has not been judged yet.
export function press(round,t){
  let note=null,offset=Infinity;
  for(const n of round.notes){if(n.result)continue;const dt=(t-n.time)*1000;if(Math.abs(dt)<Math.abs(offset)){note=n;offset=dt;}}
  if(!note||Math.abs(offset)>round.settings.goodMs){round.strays++;round.combo=0;return {grade:'stray'};}
  note.result=Math.abs(offset)<=round.settings.perfectMs?'perfect':'good';note.offsetMs=Math.round(offset);
  round.combo++;round.maxCombo=Math.max(round.maxCombo,round.combo);
  return {grade:note.result,note,offsetMs:note.offsetMs};
}
// Mark notes whose window has passed as missed. Returns the notes missed by this call.
export function expire(round,t){
  const missed=[];
  for(const n of round.notes)if(!n.result&&(t-n.time)*1000>round.settings.goodMs){n.result='miss';missed.push(n);}
  if(missed.length)round.combo=0;
  return missed;
}

export function finishRound(round,build){
  expire(round,Infinity);
  const count=r=>round.notes.filter(n=>n.result===r).length,weight=n=>n.rhyme?1.5:1;
  const total=round.notes.reduce((s,n)=>s+weight(n),0);
  const earned=round.notes.reduce((s,n)=>s+weight(n)*(n.result==='perfect'?1:n.result==='good'?.6:0),0);
  const accuracy=Math.max(0,Math.min(1,earned/total-round.strays*.02));
  const ratings=recipeScore(build),performance=PLAY_WEIGHT*accuracy+RATING_WEIGHT*ratings;
  const outcome=GRADES.find(g=>performance>=g.min);
  const hits=round.notes.filter(n=>n.offsetMs!==null);
  const meanOffsetMs=hits.length?Math.round(hits.reduce((s,n)=>s+n.offsetMs,0)/hits.length):0;
  return {perfect:count('perfect'),good:count('good'),miss:count('miss'),strays:round.strays,notes:round.notes.length,maxCombo:round.maxCombo,accuracy,ratings,performance,meanOffsetMs,...outcome};
}
