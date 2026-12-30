// Difficult producers (docs/dialogue-plan.md, "Difficult producers"). A few of the best ones know it. Now and then one of them
// has a beat better than anything they sell, and it comes with a catch: something they want that costs you. You take it on
// their terms, push back, or walk away. When a record with them does well, they may tell people it was all them.
// The moments are industry events (politics.js); this file is who, what they want, and what it does to the song.
import * as B from './beats.js';
import * as Books from './finance.js';
import * as Production from './production.js';
import * as Relations from './producer-relations.js';
import {producerDefinition} from './producer-data.js';
import {rating,skill} from './freestyle.js';
import {addLog} from './career.js';

export const EGO={on:false};     // switched off until it's been played with and approved
export const FRICTION=.9;        // how much likelier a disagreement is in the studio with one of them
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),money=n=>`$${Math.round(n).toLocaleString('en-US')}`;
// ask: how they put it. cost: what it does, in plain words. over: how far past their best beat this one is.
// pay: times the price. energy: taken when you record. color: what it does to the song's character.
export const DIFFICULT={
  metro:{over:4,color:{authenticity:-8},cost:'Their tag opens the song and they pick the final hook. Authenticity −8 on this song.',
    ask:t=>`I made something you're not ready for. "${t}". My tag goes first and I choose the hook that stays. You'll complain, and then it'll be the biggest thing you've ever done.`,
    brag:t=>`I'm on the cover of a magazine explaining how I built "${t}" from nothing. Your name comes up near the end.`},
  'leon-mercer':{over:1,energy:25,cost:'Thirty takes until he\'s happy. 25 extra energy when you record it.',
    ask:t=>`"${t}". Six people have asked me for it and I told them no. You'll sing it until I say stop, and I don't say stop early. If that insults you, I'll call the seventh.`,
    brag:t=>`They asked me who made "${t}". I told them the truth. I made it, and you were in the room.`},
  'malik-redline':{over:5,pay:2,cost:'He doubles the price after you shake on it.',
    ask:t=>`Told you one price for "${t}". Then I played it again. It's double now. Don't look at me like that, I'm the one who has to let it go.`,
    brag:t=>`I've been telling everybody "${t}" was done before you showed up. I mean, it was. You just talked on it.`},
  'imani-offgrid':{over:5,color:{commercial:-8},cost:'You can\'t touch the arrangement, and it has no room for radio. Accessibility −8 on this song.',
    ask:t=>`"${t}" is finished. I don't mean almost. If you move one drum, or ask me where the hook goes, I'm taking it home.`,
    brag:t=>`I did an interview about "${t}". I said the beat was the song and the rest was company. They printed it.`}
};
export const difficult=id=>EGO.on&&!!DIFFICULT[id];

// The beat: better than anything on their list, the same one every time you load the month.
export function specialBeat(state,id){
  const p=producerDefinition(id),best=B.catalogue(state,id,{}).at(-1);if(!p||!best)return null;
  const {locked,sold,need,exclusive,lease,...beat}=best,D=DIFFICULT[id];
  return {...beat,id:`catch-${id}-${state.month}`,quality:Math.min(99,p.quality[1]+D.over),price:Math.max(lease,B.catalogue(state,id,{}).reduce((n,x)=>Math.max(n,x.lease),0))};
}
export const priceOf=(e,terms)=>Math.round(e.beat.price*(terms==='theirs'?DIFFICULT[e.from].pay??1:1));
// The offer, or null: they'd have to work with you, you'd have to have room for it, and be able to pay what they ask.
export function offer(state){
  if(!EGO.on||B.unused(state).length>=B.STASH||(state.month??0)<6)return null;
  const who=Object.keys(DIFFICULT).filter(id=>!B.access(state,id)&&Relations.relationship(state,id).chemistry>=10);if(!who.length)return null;
  const id=who[Math.floor(B.seeded(`ego:${state.artistId??''}:${state.month}`)()*who.length)],beat=specialBeat(state,id);if(!beat)return null;
  const e={from:id,beat};return state.cash>=priceOf(e,'theirs')*2?e:null;
}
// Pushing back: your Business IQ, and what they think of you.
export const odds=(state,id)=>clamp(.12+.5*skill(rating(state.build,'business'))+(Relations.relationship(state,id).respect??0)/300,.1,.8);
export const short=(state,e,terms)=>state.cash<priceOf(e,terms)?`It costs ${money(priceOf(e,terms))}.`:B.unused(state).length>=B.STASH?`You're sitting on ${B.STASH} beats. Use one first.`:null;
// Yours, on their terms or on yours. It goes in the stash like any other beat.
export function take(state,e,terms){
  const {price,...beat}=e.beat,cost=priceOf(e,terms),owned={...beat,terms:'lease',cost,boughtMonth:state.month,songId:null,...(terms==='theirs'?{catch:e.from}:{})};
  if(!Production.grantGift(state,owned))throw new Error('That beat is gone.');
  Books.post(state,-cost,'beats',`${beat.name}: ${producerDefinition(e.from).short}`,{ref:beat.id});state.stats.beats=(state.stats.beats??0)+cost;
  const b=B.ensure(state);b.owned.push(owned);b.bought.push(beat.id);return owned;
}
// When it's recorded, the catch comes due.
export function onRecorded(state,song){
  const D=DIFFICULT[song.beat?.catch];if(!D||song.catchPaid)return null;song.catchPaid=true;
  if(D.color){song.dnaBoosts??={};for(const [k,n]of Object.entries(D.color))song.dnaBoosts[k]=clamp((song.dnaBoosts[k]??0)+n,-12,14);}
  if(D.energy)state.energy=clamp(state.energy-D.energy,0,100);
  addLog(state,`"${song.title}" was made on ${producerDefinition(song.beat.catch).short}'s terms. ${D.cost}`,'info');return D;
}
// A record with one of them that did well, while people are still talking about it.
export const boasted=state=>!EGO.on?null:state.songs.filter(s=>s.status==='released'&&DIFFICULT[s.beat?.producer]&&state.month-s.releasedMonth>=1&&state.month-s.releasedMonth<=4&&(s.breakout||(s.critic??0)>=80)&&!s.boasted).at(-1)??null;
