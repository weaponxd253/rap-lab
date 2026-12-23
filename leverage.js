// Leverage (docs/career-mode.md section 17G): how much power you bring into a room, from 0 to 100. Worked out from your
// situation each time it's asked for, never stored. Shown as a word, never a number. Pure rules: no DOM.
// - Against a person's influence it sets the odds and the tone of negotiations and label meetings.
import * as Ind from './industry.js';
import {runsOwn} from './deal-types.js';

const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
export const BURN=1500;   // what a working artist spends in a month to keep making music
// What goes into it, and how much each counts.
export const PARTS=[
  {id:'chart',weight:.15,name:'Charts'},
  {id:'fans',weight:.25,name:'Fans'},
  {id:'critics',weight:.1,name:'Critics'},
  {id:'connections',weight:.15,name:'Connections'},
  {id:'money',weight:.1,name:'Money'},
  {id:'contract',weight:.07,name:'Contract'},
  {id:'ownership',weight:.08,name:'Ownership'},
  {id:'offers',weight:.1,name:'Offers'}
];
export const WORDS=[[80,'Untouchable'],[60,'A power'],[40,'In demand'],[20,'On the rise'],[0,'Unknown']];

const released=state=>(state.songs??[]).filter(s=>s.status==='released');
// Each part from 0 to 1.
export function parts(state){
  // Charts: your best place this week on the singles (top 20) or album (top 10) chart.
  const lists=state.chart?.lists??{},best=(id,size)=>{const r=lists[id]?.rows?.find(x=>x.you);return r?1-(r.rank-1)/size:0;};
  const chart=Math.max(best('singles',20),best('albums',10));
  // Fans: 100 is nothing, about three million is everything.
  const fans=clamp((Math.log10(Math.max(1,state.fans))-2)/4.5);
  // Critics: your last three reviewed releases.
  const rated=released(state).filter(s=>s.critic!=null).slice(-3);
  const critics=rated.length?clamp((rated.reduce((n,s)=>n+s.critic,0)/rated.length-40)/50):0;
  // Connections: the three people who trust you most, weighted by how much pull they have.
  const ties=Ind.known(state).map(p=>Ind.rel(state,p.id).trust/100*(Ind.traits(state,p.id).influence/100)).sort((a,b)=>b-a).slice(0,3);
  const connections=ties.length?clamp(ties.reduce((a,b)=>a+b,0)/3/.6):0;
  // Money: the months you could keep going without anyone's advance. Two years is all the way.
  const money=clamp(Math.max(0,state.cash)/BURN/24);
  // Contract: free to talk, or how much of a deal is still ahead of you. The last months are a free agent's.
  const d=state.deal;let contract=.7;
  if(d){const left=Math.max(0,(d.ends??state.month)-state.month),total=Math.max(1,(d.ends??state.month)-(d.signed??state.month));
    contract=left<=4?.8:runsOwn(d)?.6:.1+.3*(1-left/total);}
  // Ownership: the share of your released music whose masters are yours (half for shared).
  const out=released(state),ownership=out.length?out.reduce((n,s)=>n+(s.masters==='label'?0:s.masters==='shared'?.5:1),0)/out.length:0;
  // Offers on the table right now.
  const n=state.labels?.offers?.length??0,offers=n>=2?1:n===1?.6:0;
  return {chart,fans,critics,connections,money,contract,ownership,offers};
}
export function score(state){
  const p=parts(state);
  return Math.round(100*PARTS.reduce((n,x)=>n+x.weight*p[x.id],0));
}
export const word=n=>WORDS.find(([at])=>n>=at)[1];
// What's behind it, in words: what's carrying you and what's holding you back.
const STRONG={chart:'on the charts',fans:'a real following',critics:'the critics behind you',connections:'people with pull in your corner',
  money:'money in the bank',contract:'free to talk to anyone',ownership:'you own your masters',offers:'offers on the table'};
const WEAK={chart:'not on the charts',fans:'not many fans yet',critics:'no critical weight',connections:'nobody powerful vouching for you',
  money:'you need the money',contract:'locked into a deal',ownership:'you own little of your music',offers:'no other offers'};
export function view(state){
  const p=parts(state),n=score(state);
  // The parts that lift you most against what they could, and the ones that cost you most.
  const ranked=PARTS.map(x=>({id:x.id,name:x.name,v:p[x.id],gain:x.weight*p[x.id],loss:x.weight*(1-p[x.id])}));
  const strong=ranked.filter(x=>x.v>=.5).sort((a,b)=>b.gain-a.gain).slice(0,2).map(x=>STRONG[x.id]);
  const weak=ranked.filter(x=>x.v<.35).sort((a,b)=>b.loss-a.loss).slice(0,2).map(x=>WEAK[x.id]);
  return {score:n,word:word(n),strong,weak};
}

// ---------- you against them ----------
// Your leverage against a person's influence, from -1 (they hold every card) to 1 (you do). Influence counts at
// PULL against leverage: an untouchable artist can face down even the most powerful executive, barely.
export const PULL=.85;
export function edge(state,personId){
  const t=Ind.traits(state,personId);if(!t)return 0;
  return clamp((score(state)-t.influence*PULL)/100,-1,1);
}
// Who holds the cards, as the screens say it, and how the other side opens.
export const TONES={
  theirs:{word:'They hold the cards',deal:['This is the deal.','This is the deal. Take it or leave it.'],meet:['I\'ll keep this short.']},
  even:{word:'Even footing',deal:['Let\'s see where we can meet.'],meet:['Let\'s talk.']},
  yours:{word:'You hold the cards',deal:['What would it take?','Tell me what it would take.'],meet:['I know you have options, so I\'ll be straight with you.']}
};
export function tone(state,personId){
  const e=edge(state,personId),key=e<=-.25?'theirs':e>=.15?'yours':'even';
  return {key,edge:e,...TONES[key]};
}
