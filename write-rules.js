// How a writing session becomes a song's Lyrics and Hook (docs/career-mode.md, "Choosing lines"). Pure numbers.
// The same shape as recording (take-rules.js): your ratings set the level, the lines you pick move the result, and one
// click levels off near the top. s: recipe strength 0-1, craft: how good the lines are together 0-1 (lyric-craft.js).
import {quickLevel,takeLevel} from './take-rules.js';
// Off until the balance is agreed: the old rules stay exactly as they were while this is false.
export const WRITING={choosing:false};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),HALF=.5;
// What a line picked without thinking is worth, and the best a careful writer finds. A rookie's library has fewer good
// lines in it, so less is asked of them.
export const verseRange=s=>{const par=.36+.12*clamp((s-.3)/.35,0,1);return {par,top:par+.2};};
export const HOOK_RANGE={par:.55,top:.78};
export function writeLevel(s,craft,{par,top}){
  const play=craft>=par?HALF+(1-HALF)*clamp((craft-par)/(top-par),0,1):HALF*craft/par;
  return takeLevel(s,play,HALF);
}
// What the artist writes for you in one click, about: the same as picking without thinking.
export const assistLevel=quickLevel;
