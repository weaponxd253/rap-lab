// How hard the industry is on you (docs/career-pressure.md). Chosen when a career starts and kept with it.
// growth: new listeners. pressure: how fast the career's own problems build. cost: studios and marketing. rent: living costs.
// crowd: how many people could ever care. pay: what a play is worth to you. bar: what critics and fans expect.
// bargain: added to every offer you make in a negotiation. swing: how far the market moves each quarter.
export const DIFFICULTIES={
  casual:{label:'Casual',blurb:'Money is forgiving, and problems build slowly.',growth:1.2,pressure:.5,cost:.8,cash:3000,bargain:.08,broke:9,swing:0,rent:.8,crowd:1.3,pay:1.15,bar:-3},
  normal:{label:'Normal',blurb:'Good stretches and setbacks, with time to respond.',growth:1,pressure:1,cost:1,cash:1500,bargain:0,broke:6,swing:.5,rent:1,crowd:1,pay:1,bar:0},
  realistic:{label:'Realistic',blurb:'Slower growth, higher costs and a crowded industry.',growth:.7,pressure:1.35,cost:1.3,cash:1200,bargain:-.07,broke:5,swing:1.2,rent:1.7,crowd:.55,pay:.7,bar:3},
  hardcore:{label:'Hardcore',blurb:'Tough negotiations, a market that turns, and little room for mistakes.',growth:.5,pressure:1.7,cost:1.5,cash:1000,bargain:-.14,broke:4,swing:2.2,rent:2.6,crowd:.3,pay:.5,bar:6}
};
export const DEFAULT='normal';
export const level=state=>DIFFICULTIES[state?.difficulty]??DIFFICULTIES[DEFAULT];
