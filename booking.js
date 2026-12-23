// Booking (phase 7.7 slice 7). Pure functions with no Phaser or browser code, so they run under `node --test`.
// Offers come in every month by phone, page, text or email, as the year allows. Each waits in the ticket office
// and on the phone's invites until you answer it or it runs out. There are six kinds:
//   opening      a bigger artist's crowd, a short set, a small fee: the best way to grow early;
//   support      three dates on someone else's tour (weeks on the road are slice 8);
//   co-headline  a shared bill with an artist who likes you: both crowds, half the money;
//   headline     your own concert in a bigger room: the whole door, the whole risk;
//   private      a private or corporate booking: good money, no fans, and respect lost if you do too many;
//   hometown     once a year in your own city: a bigger crowd, loyalty and hype.
// Who asks follows your relationships: Reggie at home, Vega for the club and theater, Curtis for the halls and
// arenas, your label head for a label tour, and artists who like you. Reggie's word moves Vega's, and Vega's moves
// Curtis's. Anyone you're beefing with, and any promoter you burned, stays quiet, but you can always book yourself
// into a smaller room. A booked date is played like a show (career.js finishShow takes its terms); miss it and
// whoever booked it remembers.
import {addLog,changeRespect,expectedCrowd,weekIndex,WEEKS_PER_MONTH,blocked,spend} from './career.js';
import * as Live from './live.js';
import * as Ind from './industry.js';
import * as R from './rivals.js';
import * as V from './voice.js';
import * as E from './era.js';
import * as Pol from './politics.js';
import * as Books from './finance.js';
import * as Team from './team.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const pick=(list,r)=>list[Math.floor(r()*list.length)];

export const KINDS={
  opening:{label:'Opening slot',blurb:'Their crowd, a short set, a small fee. The best way to grow early.'},
  support:{label:'Tour support',blurb:'Three dates on someone else\'s tour, one a week.'},
  'co-headline':{label:'Co-headline',blurb:'A shared bill: both crowds, half the money.'},
  headline:{label:'Your own concert',blurb:'The whole door, the whole risk. Sell it out or eat the hire.'},
  private:{label:'Private booking',blurb:'Good money, nobody who matters sees it. Do too many and people talk.'},
  hometown:{label:'Hometown show',blurb:'A special night in your own city. Once a year at most.'}
};
// The promoters on the ladder, and the biggest room each can put you in.
export const PROMOTERS={
  'reggie-knox':{cap:300,from:0},
  'marcus-vega':{cap:3000,from:120},
  'curtis-walker':{cap:25000,from:800}
};
export const REGGIE_HEADLINE=180;   // the draw at which Reggie gives you a night of your own
export const OFFER_WEEKS=2;          // how long an offer stays open
export const PRIVATE_LIMIT=2;        // private bookings in twelve months before people talk
export const SUPPORT_DATES=3;
// Ticket prices by room tier, and the share of a full house a room costs to hire.
export const TICKET=[0,8,10,15,25,40,60,80],HIRE=.35;

// ---------- the poster ----------
// posters.webp: six era templates, 3×2. 1984–89 photocopy, 1990s brick, 2000s gloss, 2010–15 neon, 2016–20 minimal, 2021 on gold.
export const POSTERS_ART='assets/live/posters.webp';
export function posterFrame(year){return year<1990?0:year<2000?1:year<2010?2:year<2016?3:year<2021?4:5;}
export const posterPosition=i=>`${(i%3)*50}% ${Math.floor(i/3)*100}%`;

// ---------- state ----------
export function ensure(state){
  state.booking??={offers:[],booked:[],months:{},history:[]};
  const b=state.booking;b.offers??=[];b.booked??=[];b.months??={};b.history??=[];return b;
}
const rawDraw=state=>30+state.fans*.03+state.hype*2;
const drawOf=fans=>Math.round(30+fans*.03);
const trust=(state,id)=>Ind.rel(state,id)?.trust??50;
// Reggie's word moves Vega's, and Vega's moves Curtis's.
export function standing(state,id){
  const own=trust(state,id);
  const agent=PROMOTERS[id]?12*Team.power(state,'booking'):0;   // a promoter takes your agent's call
  if(id==='marcus-vega')return Math.round(own+agent+.3*(trust(state,'reggie-knox')-50));
  if(id==='curtis-walker')return Math.round(own+agent+.3*(standing(state,'marcus-vega')-50));
  return Math.round(own+agent);
}
export const burned=(state,id)=>standing(state,id)<30||(Ind.rel(state,id)?.resentment??0)>=50;
const hostile=(state,id)=>(state.rivals?.rel?.[id]?.intensity??0)>=50;
const friendly=(state,id)=>['friend','artist'].includes(state.rivals?.rel?.[id]?.status)||(state.rivals?.rel?.[id]?.mutual??0)>=60;
const fansOf=(state,id)=>state.rivals?.cast?.[id]?.fans??R.rival(id)?.fans??0;
// Artists who could put you on their bill: bigger than you, and not at war with you.
function headliners(state){
  return R.CAST.filter(r=>r.id!==R.DAY_ONE||friendly(state,r.id)).filter(r=>!hostile(state,r.id)&&fansOf(state,r.id)>=state.fans*1.5).map(r=>r.id);
}
const partners=state=>R.CAST.filter(r=>friendly(state,r.id)&&!hostile(state,r.id)).map(r=>r.id);
const capFor=(id,state)=>id==='self'?Live.tonight(state).max:id==='label'?25000:PROMOTERS[id]?.cap??Live.tonight(state).max;
const room=crowd=>Live.venueFor(crowd);
export const hometownDue=state=>{const l=ensure(state).history.filter(h=>h.kind==='hometown').at(-1);return !l||state.month-l.month>=12;};
export const privatesThisYear=state=>ensure(state).history.filter(h=>h.kind==='private'&&state.month-h.month<12).length;
const city=state=>state.build?.scene&&state.build.scene!=='Global / Other'?state.build.scene:'your city';

// ---------- the month's offers ----------
// What one offer would be: its terms, worked out when it arrives.
export function offer(state,kind,from,{artist=null,week},r=Math.random){
  const cap=capFor(from,state),mine=rawDraw(state),o={id:`${kind}:${from}:${week}`,kind,from,artist,week,month:state.month};
  const theirs=artist?drawOf(fansOf(state,artist)):0;
  if(kind==='opening'||kind==='support'){o.crowd=Math.round(Math.min(cap,Math.max(theirs,mine*1.5)));o.fee=Math.round(50+o.crowd*.4);o.fans=.6;}
  if(kind==='co-headline'){o.crowd=Math.round(Math.min(cap,mine+theirs*.7));o.share=.5;o.fans=.9;}
  if(kind==='headline'){
    const tonight=Live.tonight(state);let up=from==='self'?tonight:Live.VENUES.find(v=>v.tier===tonight.tier+1&&v.max<=cap)??tonight;
    // Nobody puts you in a room you'd leave half empty: the hire would sink you.
    if(up.tier>tonight.tier&&mine*(1.1+state.hype/200)<up.max*.5)up=tonight;
    o.venue=up.id;o.capacity=up.max;o.ticket=TICKET[up.tier];o.hire=Math.round(up.max*o.ticket*HIRE);o.fans=1.1;
    o.expected=Math.round(Math.min(up.max,mine*(1.1+state.hype/200)));
  }
  if(kind==='private'){o.crowd=Math.round(80+r()*240);o.fee=Math.round((1500*Live.tonight(state).tier+state.fans*.01)/50)*50;o.fans=0;}
  if(kind==='hometown'){o.crowd=Math.round(Math.min(Math.max(cap,Live.tonight(state).max),mine*1.3));o.fans=1.2;}
  // Your agent gets more for the same night.
  const better=.2*Team.power(state,'booking');
  if(better){if(o.fee)o.fee=Math.round(o.fee*(1+better));if(o.share)o.share=Math.round(o.share*(1+better)*100)/100;if(o.hire)o.hire=Math.round(o.hire*(1-better*.75));}
  o.venue??=room(o.crowd).id;
  o.expiresWeek=Math.min(week-1,weekIndex(state)+OFFER_WEEKS-1);
  return o;
}
// Who sends what this month. Seeded, so looking twice changes nothing.
export function monthOffers(state){
  const r=V.seeded(`booking77:${state.artistId??''}:${state.month}`),now=weekIndex(state),start=state.month*WEEKS_PER_MONTH;
  const date=()=>Math.max(now+1,start+1+Math.floor(r()*5));
  const out=[],add=(kind,from,extra={})=>out.push(offer(state,kind,from,{week:date(),...extra},r));
  const mine=rawDraw(state),chance=id=>.25+standing(state,id)/160;
  const big=headliners(state),pals=partners(state);
  // Reggie: touring acts at the Underground and the odd private party, while you still play there;
  // and once you can fill the room, your own headline night in it (18L).
  const ownNight=mine>=REGGIE_HEADLINE&&Live.tonight(state).id==='underground';
  if(ownNight&&!burned(state,'reggie-knox')&&r()<.4+standing(state,'reggie-knox')/250)add('headline','reggie-knox');
  else if(mine<400&&!burned(state,'reggie-knox')&&r()<chance('reggie-knox')){
    if(big.length)add('opening','reggie-knox',{artist:pick(big,r)});else add('private','reggie-knox');
  }
  // Vega: the club and the theater, once he knows your name or you draw enough.
  const vegaKnows=Ind.known(state).some(p=>p.id==='marcus-vega')||mine>=PROMOTERS['marcus-vega'].from;
  if(vegaKnows&&!burned(state,'marcus-vega')&&r()<chance('marcus-vega')){
    const k=pick(big.length?['opening','headline','headline','private']:['headline','private'],r);
    add(k,'marcus-vega',k==='opening'?{artist:pick(big,r)}:{});
  }
  // Curtis: the halls and the arenas, and tours.
  if(mine>=PROMOTERS['curtis-walker'].from&&!burned(state,'curtis-walker')&&r()<chance('curtis-walker')){
    const k=pick(big.length?['support','headline','opening']:['headline','private'],r);
    add(k,'curtis-walker',['support','opening'].includes(k)?{artist:pick(big,r)}:{});
  }
  // Your label: a spot on a label tour, if the head likes you.
  const head=state.deal?Ind.head(state.deal.label,state):null;
  if(head&&big.length&&trust(state,head)>=45&&r()<.35)add('support','label',{artist:pick(big,r),head});
  // Artists who like you: a shared bill.
  if(pals.length&&mine>=80&&r()<.35)add('co-headline','artist',{artist:pick(pals,r)});
  // Home, once a year.
  if(hometownDue(state)&&state.stats.shows>=3&&r()<.3)add('hometown',vegaKnows&&!burned(state,'marcus-vega')?'marcus-vega':'self');
  // Nobody calling? You can always book yourself a smaller room.
  if(!out.length)add('headline','self');
  return out;
}
// Called whenever bookings are looked at: the month's offers arrive, old ones run out, missed dates are counted.
export function refresh(state){
  const b=ensure(state),now=weekIndex(state);
  if(!b.months[state.month]){b.months[state.month]=true;for(const o of monthOffers(state))if(!b.offers.some(x=>x.id===o.id))b.offers.unshift({...o,status:'open',via:via(state)});}
  for(const o of b.offers)if(o.status==='open'&&now>o.expiresWeek)o.status='expired';
  b.offers=b.offers.filter(o=>o.status==='open'||now-o.week<WEEKS_PER_MONTH*2);
  for(const x of b.booked)if(x.status==='booked'&&x.week<now)miss(state,x);
  b.booked=b.booked.filter(x=>x.status==='booked'||now-x.week<WEEKS_PER_MONTH*3);
  return b;
}
const via=state=>{const y=E.year(state);return y>=1996&&y<2023?'Email':y<1987?'Phone call':y<1990?'Page':y<1999?'Voicemail':y<2009?'Text':'DM';};
export const openOffers=state=>refresh(state).offers.filter(o=>o.status==='open');
export const upcoming=state=>refresh(state).booked.filter(x=>x.status==='booked').sort((a,b)=>a.week-b.week);
export const tonightBooking=state=>upcoming(state).find(x=>x.week===weekIndex(state))??null;
export const unread=state=>openOffers(state).filter(o=>!o.seen).length;
export function markSeen(state){for(const o of ensure(state).offers)o.seen=true;}

// ---------- answering ----------
const weeksOf=o=>o.kind==='support'?Array.from({length:SUPPORT_DATES},(_,i)=>o.week+i):[o.week];
export function acceptBlocked(state,id){
  const b=refresh(state),o=b.offers.find(x=>x.id===id);
  if(!o||o.status!=='open')return 'That offer is gone.';
  const weeks=weeksOf(o);
  const clash=weeks.find(w=>b.booked.some(x=>x.status==='booked'&&x.week===w));
  if(clash!=null)return 'You already have a show that week.';
  const t=state.tour;if(t?.status==='road'&&weeks.some(w=>w>=t.start&&w<t.start+t.weeks))return 'You\'re on tour that week.';
  if((state.festivals?.editions??[]).some(e=>e.status==='accepted'&&weeks.includes(e.week)))return 'You\'re playing a festival that week.';
  return null;
}
export function accept(state,id){
  const why=acceptBlocked(state,id);if(why)throw new Error(why);
  const b=refresh(state),o=b.offers.find(x=>x.id===id),weeks=weeksOf(o);
  o.status='accepted';
  weeks.forEach((w,i)=>b.booked.push({...o,id:`${o.id}:${i}`,offer:o.id,week:w,date:i+1,dates:weeks.length,status:'booked'}));
  addLog(state,`Booked: ${title(state,o)}, ${when(state,o.week)}.`,'info');
  return o;
}
export function decline(state,id){
  const o=refresh(state).offers.find(x=>x.id===id);if(!o||o.status!=='open')return;
  o.status='declined';
  if(PROMOTERS[o.from])Ind.change(state,o.from,{respect:-1},null,{spread:false});
}
// A booked date nobody played.
function miss(state,x){
  x.status='missed';
  if(PROMOTERS[x.from])Ind.change(state,x.from,{trust:-6,resentment:4},'You missed a date they booked.');
  if(x.from==='label'&&x.head)Ind.change(state,x.head,{trust:-4},'You missed a label tour date.');
  if(x.artist&&state.rivals?.rel?.[x.artist])R.change(state.rivals.rel[x.artist],{mutual:-8});
  changeRespect(state,-2);
  addLog(state,`You missed your booked date: ${title(state,x)}. People noticed.`,'bad');
}

// ---------- the words ----------
export const promoterName=(state,o)=>o.from==='self'?'You':o.from==='label'?Ind.person(o.head)?.name??'Your label':o.from==='artist'?R.rival(o.artist)?.name:Ind.person(o.from)?.name??o.from;
export function title(state,o){
  const a=o.artist?R.rival(o.artist)?.name:null,v=Live.venue(o.venue)?.name;
  return {opening:`opening for ${a} at ${v}`,support:`${a}'s tour`,'co-headline':`co-headlining with ${a} at ${v}`,
    headline:`your own concert at ${v}`,private:`a private booking`,hometown:`your hometown show in ${city(state)}`}[o.kind];
}
export function when(state,week){const now=weekIndex(state),d=week-now;return d<=0?'this week':d===1?'next week':`in ${d} weeks`;}
// What a night of your own should leave you, after the hire.
export const expectedDoor=o=>Math.round(o.expected*o.ticket-o.hire);
const doorLine=o=>{const n=expectedDoor(o),m=`$${Math.abs(n).toLocaleString('en-US')}`;return n>=0?`around ${m} for you after the hire`:`you'd lose around ${m}`;};
// What the offer says, in the sender's voice.
export function pitch(state,o){
  const a=o.artist?R.rival(o.artist)?.name:'',v=Live.venue(o.venue)?.name;
  switch(o.kind){
    case 'opening':return `${a} needs an opener at ${v}. About ${o.crowd.toLocaleString('en-US')} people who've never heard you. $${o.fee.toLocaleString('en-US')}, and a short set.`;
    case 'support':return `${a} is going out on the road and wants you on it: ${SUPPORT_DATES} dates, one a week. Around ${o.crowd.toLocaleString('en-US')} a night, $${o.fee.toLocaleString('en-US')} a date.`;
    case 'co-headline':return o.from==='artist'?`Let's split a bill at ${v}. Your people and mine, about ${o.crowd.toLocaleString('en-US')}, money down the middle. You in?`
      :`${a} wants to split a bill with you at ${v}. Both crowds, about ${o.crowd.toLocaleString('en-US')} people, and the money down the middle.`;
    case 'headline':return o.from==='self'?`You can always book a room yourself: ${v}, ${o.capacity.toLocaleString('en-US')} capacity. Hire $${o.hire.toLocaleString('en-US')}, tickets $${o.ticket}. Expect about ${o.expected.toLocaleString('en-US')} people: ${doorLine(o)}.`
      :`${v} has a free night. Your name on the marquee: ${o.capacity.toLocaleString('en-US')} capacity, $${o.ticket} tickets, the hire is $${o.hire.toLocaleString('en-US')}. Expect about ${o.expected.toLocaleString('en-US')} people, so ${doorLine(o)}. You keep the door.`;
    case 'private':return `A private party. Somebody's birthday, somebody's company. About ${o.crowd} guests, $${o.fee.toLocaleString('en-US')}, no cameras.`;
    case 'hometown':return `${city(state)} wants you home. A special night, about ${o.crowd.toLocaleString('en-US')} people who knew you first.`;
  }
}

// ---------- playing a date ----------
export function playBlocked(state){const x=tonightBooking(state);if(!x)return 'No booked show this week.';return blocked(state,'perform');}
export function start(state){
  const why=playBlocked(state);if(why)throw new Error(why);
  const x=tonightBooking(state);spend(state,'perform');state.pendingShow=true;state.pendingBooking=x.id;return x;
}
export const current=state=>state.pendingBooking?ensure(state).booked.find(x=>x.id===state.pendingBooking)??null:null;
// Walking off before the set counts as missing the date.
export function cancel(state){const x=current(state);state.pendingBooking=null;if(x&&x.status==='booked')miss(state,x);return x;}
// What career.js finishShow plays: the crowd, the fee (or the share of it) and how many of the crowd become fans.
export function terms(state,result=null,random=Math.random){
  const x=current(state);if(!x)return null;
  if(x.kind==='headline'){
    // The door: a good night and a buzz fill it; nobody knows on the night how many walk in.
    const att=Math.round(clamp(x.expected*(.85+.3*random()),0,x.capacity));
    x.attendance=att;
    return {crowd:Math.max(20,att),fee:att*x.ticket-x.hire,fans:x.fans,venue:x.venue};
  }
  return {crowd:x.crowd,fee:x.fee,share:x.share,fans:x.fans,venue:x.venue};
}
export const stageVenue=state=>Live.venue(current(state)?.venue)??Live.tonight(state);
// After career.js finishShow: what the kind of night gave you. fin: its return.
export function afterShow(state,result,fin,random=Math.random){
  const x=current(state);if(!x)return null;
  state.pendingBooking=null;x.status='played';x.grade=result.grade;
  const b=ensure(state),lines=[],g=['S','A','B','C','D'].indexOf(result.grade);
  b.history.push({kind:x.kind,month:state.month,from:x.from,artist:x.artist??null,grade:result.grade});
  b.history=b.history.slice(-40);
  lines.push(`${fin.crowd.toLocaleString('en-US')} people · ${fin.fee>=0?'+':'−'}$${Math.abs(fin.fee).toLocaleString('en-US')}${fin.newFans?` · +${fin.newFans.toLocaleString('en-US')} fans`:''}`);
  const artist=x.artist&&R.rival(x.artist);
  if(x.kind==='opening'||x.kind==='support'){
    if(artist){const rel=state.rivals?.rel?.[x.artist];if(rel)R.change(rel,{mutual:g<=1?6:g<=2?3:-2});lines.push(g<=1?`${artist.name}'s crowd was chanting your name before they came on.`:g<=2?`${artist.name}'s crowd warmed to you.`:`${artist.name}'s crowd talked through your set.`);}
  }
  if(x.kind==='co-headline'&&artist){const rel=state.rivals?.rel?.[x.artist];if(rel)R.change(rel,{mutual:g<=2?5:-3});lines.push(`You and ${artist.name} split the night.`);}
  if(x.kind==='headline'){const full=x.attendance/x.capacity;lines.push(full>=.98?'Sold out.':`${Math.round(full*100)}% full.${fin.fee<0?' The hire cost more than the door.':''}`);}
  if(x.kind==='private'){
    const n=privatesThisYear(state);
    if(n>PRIVATE_LIMIT){changeRespect(state,-2);lines.push('Word gets around: another private party. −2 respect.');}
    else lines.push('Nobody posted about it. That was the point.');
  }
  if(x.kind==='hometown'){state.loyalty=clamp((state.loyalty??50)+6);state.hype=clamp(state.hype+6);lines.push(`${city(state)} came out for you: +6 loyalty, +6 hype.`);}
  // Whoever booked it remembers how it went.
  if(PROMOTERS[x.from])Ind.change(state,x.from,{trust:g<=2?2:g>=4?-2:0,respect:g<=1?2:0},g<=1?'Packed a room they booked.':g>=4?'A flat night in a room they booked.':null);
  if(x.from==='label'&&x.head)Ind.change(state,x.head,{trust:g<=2?2:0});
  // Curtis's money is never certain (politics.js): sometimes it comes next month.
  if(x.from==='curtis-walker'&&fin.fee>0){
    const integrity=Ind.traits(state,'curtis-walker')?.integrity??50;
    if(random()<(100-integrity)/200){Books.post(state,-fin.fee,'live-show','Curtis kept the fee until next month',{earn:-fin.fee});Pol.ensure(state).flags.curtisLate={fee:fin.fee,month:state.month+1};lines.push(`Curtis says the money is "coming next month".`);}
  }
  addLog(state,`${KINDS[x.kind].label}: ${title(state,x)}, grade ${result.grade}.`,g<=1?'good':g>=3?'bad':'info');
  return {kind:x.kind,label:KINDS[x.kind].label,title:title(state,x),grade:result.grade,lines,poster:posterFrame(E.year(state)),venue:x.venue,artist:artist?.name??null,artistId:x.artist??null,date:x.date,dates:x.dates};
}
