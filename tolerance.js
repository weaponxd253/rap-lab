// What each host puts up with (docs/dialogue-plan.md). Hosts used to like or dislike a whole kind of answer, all by the same
// amount. Here each has their own taste, by the answer you give: how much they like it (up to 1) or mind it (down to -1.5).
// Pure rules. Switched off, hosts judge by the likes and dislikes in interview.js, as they always did.
export const TOLERANCE={on:true};   // on since December 30, 2026
export const HARD=-1.25;   // from here on a host is really put out, and cools on you for the rest of the show
export const TASTE={
  // Authenticity and respect. A jab at somebody who came at you first is fair; going after people for nothing isn't.
  ray:{story:1,craft:1,credit:1,mediate:1,diplomatic:.5,shots:-1},
  // Humor and bold claims. Corporate answers put him to sleep.
  mook:{witty:1,bold:1,vision:1,challenge:1,side:1,polished:-1,promote:-1,diplomatic:-1},
  // Honesty and self-awareness. What gets to Kai is saying one thing here and another there.
  kai:{story:1,craft:1,credit:.5},
  // Controversy and confidence. He lets one humble answer go. Not two.
  danny:{shots:1,confront:1,bold:1,challenge:1,side:1,witty:.5,credit:-.5,mediate:-.5},
  // Personality and entertainment. Dodge her and she'll say so.
  tasha:{witty:1,shots:1,confront:1,bold:.5,deflect:-1,dismiss:-1},
  // Substance and accountability. She minds a dodge, and an insult ends the friendly part of the morning.
  dana:{craft:1,story:1,polished:1,diplomatic:.5,deflect:-1,dismiss:-1,confront:-1,shots:-1.5}
};
const HUMBLE=['credit','mediate'];
// How this answer sits with this host. before: how you've already answered them today. denies: you're saying you never said
// something they have on tape. cold: they've already been put out.
export function lean(host,approach,{before=[],denies=false,cold=false}={}){
  if(denies&&['kai','dana'].includes(host))return -1.5;
  const w=TASTE[host]?.[approach]??0;
  if(host==='danny'&&HUMBLE.includes(approach)&&before.some(a=>HUMBLE.includes(a)))return HARD;
  return cold&&w>0?w/2:w;
}
// Respect lost on top when they catch you saying the opposite of last time.
export const contradiction=host=>host==='kai'?-2:0;
// What it does to the odds, and to what the answer is worth. A like or dislike of 1 is what it always was.
export const oddsOf=w=>w>0?.08*w:.12*w;
export const worth=(w,success)=>success?1+.5*w:w<0?1-.5*w:1;
// The words on the button.
export const hint=w=>w>0?'likes this':w<=HARD?'really won\'t like this':w<=-1?'won\'t like this':w<0?'isn\'t big on this':null;
