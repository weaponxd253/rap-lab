// The money side of a deal (docs/career-mode.md section 17D, phase 7.6 slice 6): royalty statements and what a
// label keeps back, audits, buying back and selling masters, the vault, other labels buying you out, and the 360 deal.
// Pure rules on the career state. career.js fills the statement period as streams are paid (payout), deals.js
// calls the royalty meeting, contracts.js signs a buyout offer.
import {addLog,endDeal,changeRespect,MASTERS_VALUE_PER_STREAM} from './career.js';
import {label,makeOffer,message,LABELS} from './labels.js';
import * as Ind from './industry.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Books from './finance.js';
import {exitCost} from './deal-types.js';
import * as Rights from './rights.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const cash=n=>`$${round(n).toLocaleString('en-US')}`;

export const QUARTER=3;            // a statement every three months
export const KEEP_STATEMENTS=8;
export const POACH_FROM=6;         // months into a deal before another label tries to buy you out
export const POACH_INTEREST=75;
export const YEAR_360=2006;

const head=state=>Ind.head(state.deal?.label,state);
const trait=(state,id,t,fallback=50)=>Ind.traits(state,id)?.[t]??fallback;

// ---------- royalty statements ----------
// How much of your royalty this quarter's statement quietly keeps back. Honest heads keep nothing; middling ones
// make "mistakes" now and then; low-integrity heads skim most quarters, more the greedier they are. After an audit
// or a lawsuit nobody dares for the rest of the deal.
export function skimFor(state,random){
  const d=state.deal,id=head(state);if(!d||!id||d.audited)return 0;
  const integrity=trait(state,id,'integrity',55),greed=trait(state,id,'greed');
  if(integrity<45)return random()<.75?clamp((greed-integrity)/400,.05,.2):0;
  if(integrity<65)return random()<.25?.04:0;
  return 0;
}
export function newPeriod(state,random){state.deal.period={from:state.month,streams:0,gross:0,share:0,recouped:0,paid:0,withheld:0,skim:skimFor(state,random)};return state.deal.period;}
// Called from career.js payout: your royalty on this month's streams, less what the statement keeps back.
export function royalty(deal,streams,gross,costs=0){
  const p=deal.period??={from:null,streams:0,gross:0,share:0,recouped:0,paid:0,withheld:0,skim:0};
  const share=(gross-costs)*deal.royalty/100,held=round(share*(p.skim??0));
  p.streams+=streams;p.gross+=round(gross);if(costs)p.costs=(p.costs??0)+costs;p.share+=round(share);p.withheld+=held;
  return share-held;
}
export function paid(deal,recouped,income){const p=deal.period;if(p){p.recouped+=recouped;p.paid+=income;}}
// The quarter closes: the statement arrives, and what it kept back is now owed to you, if you notice.
function statement(state,random){
  const d=state.deal,p=d.period;
  if(!p||p.from===null){newPeriod(state,random);return null;}
  if(state.month-p.from<QUARTER)return null;
  const share=p.share-p.withheld,s={from:p.from,to:state.month-1,streams:p.streams,reported:round(p.streams*(share/Math.max(1,p.share))),
    gross:p.gross,share,recouped:p.recouped,paid:p.paid,balance:d.balance,short:p.withheld,...(p.costs?{costs:p.costs}:{})};
  (d.statements??=[]).unshift(s);d.statements.length=Math.min(d.statements.length,KEEP_STATEMENTS);
  if(s.short>0)d.owed=(d.owed??0)+s.short;
  payOut(state,d);newPeriod(state,random);
  if(p.streams)addLog(state,`${label(d.label).short}'s royalty statement: ${cash(s.paid)} ${d.pays==='quarter'?'on its way':'paid'}${s.recouped?`, ${cash(s.recouped)} against your advance`:''}.${s.short?' The numbers don\'t match your dashboard.':''}`,s.short?'bad':'info');
  return s;
}
// Labels that pay by the quarter send the money the month after the statement. finance.js keeps the invoice.
function payOut(state,d){
  if(!(d.unpaid>0))return;const from=label(d.label).short;
  Books.invoice(state,{kind:'streaming',amount:d.unpaid,from,note:`Royalties from ${from}`,earn:d.unpaid,key:`royalty:${d.label}:${d.signed}:${state.month}`});d.unpaid=0;
}
export const auditFee=state=>clamp(round((state.deal?.advance??0)*.015/500)*500,2500,25000);
export const legalFee=state=>auditFee(state)*2;

// ---------- the month ----------
export function monthly(state,random=Math.random){
  if(state.deal){statement(state,random);poach(state,random);}
}

// ---------- other labels buying you out ----------
// Partway into a deal, a label that wants you can offer to pay part of your buyout. Its share follows the head's
// generosity. Signing the offer pays your part and ends your deal (contracts.js calls release).
function poach(state,random){
  const d=state.deal,L=state.labels,m=state.month;
  if(!L||m-d.signed<POACH_FROM||d.ends-m<=6||L.offers.some(o=>o.buyout))return null;
  for(const l of LABELS){
    const r=L.rel[l.id];if(l.id===d.label||!r||r.interest<POACH_INTEREST||r.cooldown||L.offers.some(o=>o.label===l.id))continue;
    if(random()>=.12)continue;
    const o=makeOffer(state,l.id),share=clamp(.3+trait(state,Ind.head(l.id,state),'generosity')/200,.3,.7),cost=buyoutCost(state);
    o.buyout={share:round(share*100)/100,pays:round(cost*share/500)*500};o.expires=m+2;
    o.benefits=[`They pay ${cash(o.buyout.pays)} of your ${cash(cost)} buyout`,...o.benefits];
    L.offers.push(o);r.stage='offered';
    message(state,l.id,`We know you're signed. We don't care. Come over and we'll pay ${cash(o.buyout.pays)} of what it costs to get you out. ${o.summary}`);
    addLog(state,`${l.short} wants to buy you out of your deal.`,'good');
    return o;
  }
  return null;
}
// What it costs to leave early (deal-types.js: the way-out clause sets it).
export const buyoutCost=state=>exitCost(state.deal);
export function yourPart(state,offer){return Math.max(0,buyoutCost(state)-round(buyoutCost(state)*offer.buyout.share/500)*500);}
export function releaseBlocked(state,offer){const n=yourPart(state,offer);return state.cash<n?`Your part of the buyout is ${cash(n)}.`:null;}
// Pay your part, and leave. The label you leave holds it against you.
export function release(state,offer){
  const why=releaseBlocked(state,offer);if(why)throw new Error(why);
  const d=state.deal,old=label(d.label),n=yourPart(state,offer),them=buyoutCost(state)-n;
  Books.post(state,-n,'buyout',`Your part of leaving ${old.short}`);d.balance=0;
  const r=state.labels.rel[d.label];if(r){r.cooldown=24;r.interest=clamp(r.interest-30,0,100);r.showcased=null;}
  if(head(state))Ind.change(state,head(state),{trust:-8,resentment:10},`${label(offer.label).short} bought you out.`);
  endDeal(state,'poached');Img.onDeal(state,'bought',old.id);Press.event(state,'poached',{label:old.short,buyer:label(offer.label).short});
  addLog(state,`${label(offer.label).short} paid ${cash(them)} and you paid ${cash(n)} to get you out of ${old.short}.`,'info');
  return {paid:n,theyPaid:them};
}

// ---------- masters ----------
// Who owns your released music: you, you and a partner, or a label. A song's owner is the label it came out on,
// unless the masters were sold since.
export const ownerOf=song=>song.masters==='artist'||!song.masters?null:song.owner??song.label??null;
const worth=song=>(song.totalStreams??0)*MASTERS_VALUE_PER_STREAM*(song.masters==='shared'?.5:1);
export function masters(state){
  const released=state.songs.filter(s=>s.status==='released'),out={yours:0,shared:0,held:{}};
  for(const s of released){
    if(!s.masters||s.masters==='artist'){out.yours++;continue;}
    if(s.masters==='shared')out.shared++;
    const o=ownerOf(s);if(o){(out.held[o]??={label:o,songs:0,shared:0,price:0}).songs++;if(s.masters==='shared')out.held[o].shared++;}
  }
  for(const o of Object.keys(out.held))out.held[o].price=buybackPrice(state,o);
  return out;
}
// What a label asks for your masters: three times what they'd add to your catalogue, at least $2,000 a song,
// more from a greedy head, and half again while you're still signed to them.
// What you sold costs more than you got for it (four times its worth), so selling and buying back is never free money.
// They come cheaper as the day they'd return to you anyway gets closer. id: one song instead of all of them.
const heldBy=(state,owner,id=null)=>state.songs.filter(s=>s.status==='released'&&ownerOf(s)===owner&&(id==null||s.id===id));
export function buybackPrice(state,owner,id=null){
  const songs=heldBy(state,owner,id);if(!songs.length)return 0;
  const base=Math.max(2000*songs.length,songs.reduce((n,s)=>n+(s.sold?Math.max(3,5*s.sold):3)*(s.totalStreams??0)*MASTERS_VALUE_PER_STREAM*(s.reverts==null?1:clamp(.3+.7*(s.reverts-state.month)/120,.3,1)),0));
  const greed=trait(state,Ind.head(owner,state),'greed');
  return round(base*Math.max(songs.some(s=>s.sold)?1:0,1+(greed-50)/100)*(state.deal?.label===owner?1.5:1)/500)*500;
}
export function buybackBlocked(state,owner,id=null){
  const price=buybackPrice(state,owner,id);if(!price)return 'They don\'t own any of your music.';
  if(state.deal?.label===owner&&(state.deal.satisfaction??60)<50)return 'Not while they\'re unhappy with you.';
  if(trait(state,Ind.head(owner,state),'vindictiveness')>=80&&Ind.rel(state,Ind.head(owner,state))?.resentment>=30)return `${Ind.person(Ind.head(owner,state))?.short??'They'} won't sell to you.`;
  return state.cash<price?`They want ${cash(price)}.`:null;
}
export function buyBack(state,owner,id=null){
  const why=buybackBlocked(state,owner,id);if(why)throw new Error(why);
  const price=buybackPrice(state,owner,id),l=label(owner),songs=heldBy(state,owner,id);
  Books.post(state,-price,'rights-bought',id==null?`Your masters back from ${l.short}`:`The master of "${songs[0].title}" back from ${l.short}`);
  for(const s of songs){Rights.yoursAgain(s);s.boughtFor=round(price/songs.length);s.boughtMonth=state.month;}
  if(id==null&&state.deal?.label===owner)state.deal.masters='artist';
  if(Ind.head(owner,state))Ind.change(state,Ind.head(owner,state),{trust:2},'Sold you back your masters.');
  changeRespect(state,1);Press.event(state,'masters',{label:l.short,songs:songs.length});
  addLog(state,`You bought back ${songs.length} master${songs.length===1?'':'s'} from ${l.short} for ${cash(price)}. They're yours.`,'good');
  return {price,songs:songs.length};
}
// Selling your own masters: cash now, and less of what you own. A catalogue sells for four times its value
// (half of it for half the rights) to the label that wants you most.
export function buyer(state){
  const L=state.labels;if(!L)return null;
  return LABELS.filter(l=>L.rel[l.id]).sort((a,b)=>L.rel[b.id].interest-L.rel[a.id].interest)[0]?.id??null;
}
const yours=state=>state.songs.filter(s=>s.status==='released'&&(!s.masters||s.masters==='artist'));
export function salePrice(state,half=false){
  // What you bought back lately sells for less than you paid: nobody makes money by carrying records across the street.
  const v=yours(state).reduce((n,s)=>{const four=4*(s.totalStreams??0)*MASTERS_VALUE_PER_STREAM;return n+(s.boughtFor!=null&&state.month-s.boughtMonth<24?Math.min(four,s.boughtFor*.9):four);},0);
  return round(v*(half?.5:1)/500)*500;
}
export function saleBlocked(state){
  if(yours(state).length<3)return 'You need at least three released songs you own.';
  if(salePrice(state,true)<1000)return 'Your catalogue isn\'t worth much yet.';
  return buyer(state)?null:'Nobody is buying.';
}
export function sell(state,half=false){
  const why=saleBlocked(state);if(why)throw new Error(why);
  const to=buyer(state),price=salePrice(state,half),songs=yours(state),l=label(to);
  Books.post(state,price,'catalog-sale',`${half?'Half your':'Your'} masters, sold to ${l.short}`);
  for(const s of songs){s.masters=half?'shared':'label';s.owner=to;Rights.onSale(state,s,half?.5:1);}
  if(!half)changeRespect(state,-2);
  if(state.media?.stances?.label?.side==='independent'){changeRespect(state,-3);addLog(state,'You said on air you\'d never sell your masters. People remember.','bad');}
  Press.event(state,'catalogue',{label:l.short,price:cash(price),half});
  addLog(state,`You sold ${half?'half the rights to':''} ${songs.length} master${songs.length===1?'':'s'} to ${l.short} for ${cash(price)}.`,'info');
  return {price,songs:songs.length,to};
}

// ---------- the vault ----------
// A record the label shelved goes in its vault. When the deal ends, it comes back to you if you owned your masters;
// otherwise the label keeps it, and will sell it back.
export function onEnd(state,d){
  payOut(state,d);Rights.onDealEnd(state,d);
  for(const s of state.songs){
    if(s.held&&s.status==='shelved'){s.status='recorded';s.held=false;}
    if(s.vault===d.label&&s.status==='shelved'&&d.masters==='artist'){s.status='recorded';s.vault=null;}
  }
}
export const vault=state=>state.songs.filter(s=>s.status==='shelved'&&s.vault);
export function vaultPrice(state,song){
  const greed=trait(state,Ind.head(song.vault,state),'greed');
  return round(4000*(song.quality??60)/70*(1+(greed-50)/100)/500)*500;
}
export function vaultBlocked(state,song){
  if(!song?.vault)return 'It isn\'t in a vault.';
  if(state.deal?.label===song.vault)return 'Not while you\'re on their label.';
  return state.cash<vaultPrice(state,song)?`They want ${cash(vaultPrice(state,song))}.`:null;
}
export function freeSong(state,songId){
  const song=state.songs.find(s=>s.id===songId),why=vaultBlocked(state,song);if(why)throw new Error(why);
  const price=vaultPrice(state,song),l=label(song.vault);
  Books.post(state,-price,'rights-bought',`"${song.title}" out of ${l.short}'s vault`);song.status='recorded';song.vault=null;song.masters='artist';
  addLog(state,`You bought "${song.title}" out of ${l.short}'s vault for ${cash(price)}.`,'good');
  return price;
}

// ---------- the 360 deal ----------
// From 2006 the labels with the biggest machines offer a 360 deal: a bigger advance and push, and a cut of shows
// and brand deals, 10–30% by the head's greed.
export const OFFERS_360={'dynasty-cash':2006,sterling:2010,'iron-crown':2012};
export function cut360(state,labelId){return clamp(round((10+trait(state,Ind.head(labelId,state),'greed')/5)/5)*5,10,30);}
// A show or a brand payment under a 360 deal: what the label takes.
export function take(state,amount){
  const d=state.deal;if(!d?.cut||!amount)return 0;
  const n=round(amount*d.cut/100);d.taken=(d.taken??0)+n;return n;
}

// ---------- for the screens ----------
export function view(state){
  const d=state.deal;
  return {statements:d?.statements??[],owed:d?.owed??0,period:d?.period??null,cut:d?.cut??0,taken:d?.taken??0,masters:masters(state),
    sale:{blocked:saleBlocked(state),full:salePrice(state),half:salePrice(state,true),buyer:buyer(state)},vault:vault(state)};
}
