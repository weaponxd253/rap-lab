// How a recording session becomes a song's Delivery (docs/career-mode.md, section 14, step 3). Pure numbers.
// Your ratings set the level; how you play it moves the result. s: recording strength, play and par: 0–1.
// A quick record levels off near the top (above LEVEL only EASE of the rest counts): autopilot is good, never great.
// A perfect take is worth up to LIFT more than your strength, and hitting nothing leaves FLOOR of a quick record.
export const LIFT=.18,LEVEL=.7,EASE=.6,FLOOR=.6;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// What one click gets you, about: the same as a decent session in the booth.
export const quickLevel=s=>s>LEVEL?LEVEL+(Math.min(s,1)-LEVEL)*EASE:Math.max(0,s);
export function takeLevel(s,play,par){
  const base=quickLevel(s),top=Math.min(1,s+LIFT);
  return clamp(play>=par?base+(top-base)*(play-par)/(1-par):base*(FLOOR+(1-FLOOR)*play/par),0,1);
}
