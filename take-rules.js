// How a recording session becomes a song's Delivery (docs/career-mode.md, section 14, step 3). Pure numbers.
// Your ratings set the level; how you play it moves the result. s: recording strength, play and par: 0–1.
// EARNED false: the first rules, delivery = strength + (play − par) × 0.3, and a quick record is your full strength.
// EARNED true: a quick record levels off near the top, a great take is worth up to 18 points, and a bad one really costs you.
export const EARNED=false;
export const SWING=.3,LIFT=.18,LEVEL=.7,EASE=.6,FLOOR=.6;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// What one click gets you, about: the same as a decent session in the booth.
export const quickLevel=(s,earned=EARNED)=>earned&&s>LEVEL?LEVEL+(s-LEVEL)*EASE:clamp(s,0,1);
export function takeLevel(s,play,par,earned=EARNED){
  if(!earned)return clamp(s+(play-par)*SWING,0,1);
  const base=quickLevel(s,true),top=Math.min(1,s+LIFT);
  return clamp(play>=par?base+(top-base)*(play-par)/(1-par):base*(FLOOR+(1-FLOOR)*play/par),0,1);
}
