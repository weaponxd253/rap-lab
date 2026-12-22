// Whose music is this? How many people could ever become your fans, from the music you make (docs/balance.md).
// The world has one number of listeners (era.js market), but a dense lyrical record and a radio hook don't share it.
// Growth slows as you near your own part of it, never the world's. Nothing here takes away fans you already have.
import * as E from './era.js';
import {level} from './difficulty.js';
import {songParts} from './career.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// The part of the world's listeners each kind of song can speak to.
export const SHARE={commercial:.17,storytelling:.07,diss:.06,lyrical:.035,experimental:.03};
export const RECENT=16;          // your last songs say what you are now
export const WIDER={hit:.008,hits:10,turn:.2,turns:4,region:.03,strong:45};
const START=.05;

// What you make now: {share, hits, turns, regions, ceiling}. share is before what has widened it.
export function audience(state){
  const out=(state.songs??[]).filter(s=>s.status==='released'),last=out.slice(-RECENT);
  let share=START;
  if(last.length)share=last.reduce((n,s)=>{const p=songParts(s),catchy=.5*(s.quality??60)+.3*p.hook+.2*p.production,open=(s.dna?.attributes?.commercial??65)/70;
    // How well it lands, and how easily a stranger gets into it: a party anthem travels further than a hometown one.
    return n+(SHARE[s.type]??.05)*clamp((catchy/80)**2,.3,1.4)*clamp(open**1.5,.5,1.6);},0)/last.length;
  const hits=Math.min(WIDER.hits,state.stats?.breakouts??0),turns=Math.min(WIDER.turns,state.musicWorld?.reinventions?.length??0),
    regions=Object.values(state.musicWorld?.markets??{}).filter(m=>m.rating>=WIDER.strong).length;
  // A hit reaches people who came for nothing else. A new direction, or a region that claims you, brings a crowd the last one didn't.
  const ceiling=E.rules(state).market*level(state).crowd*(share*(1+WIDER.turn*turns+WIDER.region*regions)+WIDER.hit*hits);
  return {share,hits,turns,regions,ceiling:Math.round(ceiling)};
}
// Word of mouth: the bigger the crowd, the more your fans are telling people who already know.
export const OVERLAP=5e5;
export const talkers=fans=>fans/(1+Math.sqrt(fans/OVERLAP));
// What that means for you, in words: where you stand and what would widen it.
export function outlook(state){
  const a=audience(state),left=clamp(1-state.fans/Math.max(1,a.ceiling),0,1),filled=Math.round(100*(1-left));
  const next=a.hits<1?'A breakout hit would reach people who came for nothing else.':a.turns<1&&filled>=40?'A new direction would bring in a crowd this sound never will.':a.regions<3?'Winning over more regions would widen it.':'More accessible songs would widen it. Staying with your crowd is a career too.';
  return {...a,filled,line:filled<10?'Most of the people who would like your music have never heard it.':filled<50?'There is still plenty of room to grow with the music you make.':filled<85?'Most people who would like your music already know you, so growth is slowing.':'Nearly everyone who would like this music already follows you.',next};
}
// How much room is left, 1 (nobody has heard you) to 0 (everyone who would like this already does).
export const room=(state,a=audience(state))=>clamp(1-state.fans/Math.max(1,a.ceiling),0,1);
