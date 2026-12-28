// Do hip-hop fans believe it's you? One number, 0 to 100 (docs/career-mode.md, "Authenticity"). Respect is what the
// industry thinks of you; this is whether the words are yours. It only moves for a reason you can read, and at 60 or more
// it changes nothing: standing above that is what you have to lose.
import {CONFIDENTIAL} from './writer-data.js';
export const START=60,REACH=.08,CRITICS=4,LANDS=75;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),HARD=new Set(['lyrical','storytelling','diss']);
export const value=state=>state.authenticity?.n??START;
const short=state=>clamp((START-value(state))/START,0,1);
// n: up is harder the higher you are. why: shown to the player.
export function move(state,n,why){
  if(!CONFIDENTIAL.on||!n)return 0;
  const a=state.authenticity??={n:START,log:[]},was=a.n;a.n=Math.round(clamp(was+(n>0?n*(1-was/110):n),0,100)*10)/10;
  a.log.unshift({month:state.month,n:Math.round((a.n-was)*10)/10,why});a.log.length=Math.min(a.log.length,12);return a.n-was;
}
export const word=n=>n>=85?'Nobody questions it':n>=70?'They know it\'s you':n>=50?'Taken at your word':n>=30?'People have doubts':'Hardly anyone believes it';
// New listeners you reach, and what critics take off, for a kind of song. 1 and 0 at the start and above.
export const reach=(state,type)=>CONFIDENTIAL.on?1-REACH*short(state)*(HARD.has(type)?1:.5):1;
export const critic=(state,type)=>CONFIDENTIAL.on&&HARD.has(type)&&short(state)?-CRITICS*short(state):0;
// A record that's all yours, and good, is the best answer to anybody.
export function onRelease(state,song){
  if(song.remixOf!=null||song.againOf!=null||song.lyricDraft?.hires?.length||song.lyricDraft?.collaborators?.length||!(song.critic>=LANDS))return 0;
  return move(state,HARD.has(song.type)?3:1.5,`"${song.title}" is good, and every word is yours.`);
}
export const onBattle=(state,won,name)=>won?move(state,4,`Beat ${name} face to face.`):0;
