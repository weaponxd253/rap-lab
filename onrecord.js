// What you said on air, and what you did next (docs/dialogue-plan.md, slice 5). Some answers are claims: you'd never sign, you'd
// battle anybody, the album is coming. The game keeps the claim, and later a host can hold you to it, once, when there's
// something to hold you to. Hosts only bring up what the public could see. Pure rules on the career state.
import * as Dialogue from './dialogue.js';
import * as E from './era.js';
import {label as labelOf} from './labels.js';
import {rival} from './rivals.js';
import {ago} from './memories.js';

export const RECORD={on:false};  // switched off until it's been played with and approved
export const KEEP=12,GAP=6;      // claims kept, and months between two times somebody holds you to one
export const SETTLED=18;         // months before nothing happening counts as an answer
const later=(s,c)=>s.month-c.month,songs=(s,c)=>s.songs.filter(x=>x.status==='released'&&x.releasedMonth>c.month);
const kept=since=>({how:'kept',since}),broke=since=>({how:'broke',since});
const LOCAL=['corner','offrecord'];   // small shows: before the internet only their own listeners heard you

// label: for the docs and tests. judge: what came of it, in words that finish "since then ...", or null while it's open.
export const CLAIMS={
  alone:{label:'You said you\'d never sign',judge:(s,c)=>s.deal&&s.deal.signed>c.month?broke(`you signed with ${labelOf(s.deal.label)?.short??'a label'}`):!s.deal&&!(s.pastDeals??[]).some(d=>d.signed>c.month)&&later(s,c)>=SETTLED?kept('you never signed with anybody'):null},
  radio:{label:'You said you\'d never change for radio',judge:(s,c)=>{const x=songs(s,c).find(x=>x.type==='commercial');return x?broke(`you made "${x.title}", and that one was built for the radio`):later(s,c)>=SETTLED&&songs(s,c).length>=2?kept('you never made one for the radio'):null;}},
  year:{label:'You said to ask again in a year',judge:(s,c)=>later(s,c)<12||later(s,c)>30?null:s.fans>=25000?kept('a year went by, and people know your name'):s.fans<5000?broke('a year went by, and it\'s still quiet out there'):null},
  smoke:{label:'You said you\'d battle anybody',judge:(s,c)=>{const all=Object.values(s.rivals?.rel??{});if(all.some(r=>(r.history??[]).some(h=>h.month>c.month&&/Declined the battle|Never answered the challenge|Walked off before/.test(h.text))))return broke('somebody called you out, and you didn\'t show up for it');
    return Object.entries(s.rivals?.rel??{}).some(([,r])=>(r.rounds??[]).some(x=>x.by==='battle'&&x.month>c.month&&x.yours!=null))?kept('you got up there and battled'):null;}},
  album:{label:'You said an album was coming',judge:(s,c)=>{const a=(s.albums??[]).find(a=>a.month>c.month&&a.type!=='compilation');return a?kept(`"${a.title}" came out`):later(s,c)>=SETTLED?broke('there\'s been no album'):null;}},
  peace:{label:'You said you didn\'t want trouble with a rival',judge:(s,c)=>{const n=rival(c.rival)?.name;if(!n)return null;const x=songs(s,c).find(x=>x.type==='diss'&&x.target===c.rival);return x?broke(`you put out "${x.title}", and it's all about ${n}`):later(s,c)>=SETTLED&&(s.rivals?.rel?.[c.rival]?.intensity??0)<30?kept(`you and ${n} left it alone`):null;}},
  forever:{label:'You said rap would last',judge:(s,c)=>later(s,c)>=120?kept('nobody calls it a fad anymore'):null}
};
// An answer that was a claim, kept when the show is over.
export function note(state,outlet,answers){
  const m=state.media;if(!m)return;
  for(const a of answers)if(CLAIMS[a.claim]&&!(a.claim==='alone'&&state.deal)){const x={id:a.claim,month:state.month,outlet,say:a.say,...(a.rival?.id?{rival:a.rival.id}:{})};m.claims=[x,...(m.claims??[]).filter(c=>c.id!==x.id||c.rival!==x.rival)].slice(0,KEEP);}
}
// What this show could hold you to today, the broken ones first.
export function open(state,outlet){
  const online=E.year(state)>=2004;
  return (state.media?.claims??[]).filter(c=>!c.asked&&later(state,c)>=1&&c.say.length<=110&&(c.outlet===outlet||online||!LOCAL.includes(c.outlet)))
    .map(c=>({c,...CLAIMS[c.id]?.judge(state,c)})).filter(x=>x.how).sort((a,b)=>(b.how==='broke')-(a.how==='broke')||b.c.month-a.c.month);
}
// The question, as this host would put it, or null: nothing to ask, asked lately, or nothing written that fits.
export function question(state,outlet,host,showName){
  if(!RECORD.on||(state.media?.claims??[]).some(c=>c.asked!=null&&state.month-c.asked<GAP))return null;
  for(const {c,how,since}of open(state,outlet)){
    const line=Dialogue.pick(state,'interview',`held-${how}`,{speaker:host,outlet,vars:{quote:`"${c.say}"`,show:c.outlet===outlet?'this show':showName(c.outlet),since,ago:ago(later(state,c))}});
    const text=line&&Dialogue.render(line);
    if(text){c.asked=state.month;return {how,line,text};}   // the words are kept: a show reopened from a save can't wait for the library
  }
  return null;
}
// How you can take it. bonus: respect on top of the answer's own, landed and missed. harder: they have the tape.
export const ANSWERS={
  kept:[{approach:'credit',label:()=>'Stay humble',say:()=>'I just did what I said. My mother would have called me if I hadn\'t.',bonus:[2,0]},
    {approach:'bold',label:()=>'Told you so',say:()=>'I told you. I told everybody. Play the tape back.',bonus:[2,0]},
    {approach:'witty',label:()=>'Make a joke of it',say:()=>'I\'m as surprised as you are. Don\'t tell them that.',bonus:[1,0]}],
  broke:[{approach:'story',label:()=>'Own it',say:()=>'I said it and I meant it. Then I lived a little longer and changed my mind.',bonus:[1,0]},
    {approach:'polished',label:()=>'Explain what changed',say:()=>'I knew less when I said that. I\'d rather be right today than match what I said back then.',bonus:[0,-1]},
    {approach:'dismiss',label:()=>'Say you never said it',say:()=>'That\'s not what I said. You\'re leaving half of it out.',bonus:[0,-3],harder:.2}]
};
