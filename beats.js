// Beats: producers, the Beat Library, leases and exclusives, compatibility and the Production part of a song.
// Pure rules on the career state (state.beats), like the rest of career mode. See docs/career-mode.md, section 14, step 2.
import {rating,skill} from './freestyle.js';
import {addLog,discounted,milestone,blocked as actionBlocked,spend,weekIndex,WEEKS_PER_MONTH} from './career.js';
import {CAST,news} from './rivals.js';
import {STYLES,PRODUCERS,HOUSE_BEAT,LABEL_BEATS,NAME_A,NAME_B} from './beat-data.js';
import {STYLE_FROM,queryInstrumentals,instrumentals,loadCatalogue} from './audio-catalogue.js';
export {loadCatalogue};
export {STYLES,PRODUCERS,HOUSE_BEAT};

// How much of a song's quality comes from its production, by song type (the rest is the pen and the take).
export const PRODUCTION_WEIGHT={lyrical:.15,commercial:.25,experimental:.25,diss:.1,storytelling:.15};
export const PER_PRODUCER=5;          // beats on offer from each producer each month
export const NEED=[0,0,10,25,45];     // relationship each slot needs: the best beats are for people they know
export const STASH=6;                 // unused beats you can hold
export const LEASE_CLASH=.12;         // chance a rival drops a song on the same leased beat
export const OFF_STYLE=.9;            // production kept on a beat that doesn't suit the song type
export const REL={lease:4,exclusive:10,hit:6,breakout:12,discount:40,bonus:60};

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
export const producer=id=>PRODUCERS.find(p=>p.id===id);
export const producerName=b=>b.producerName??producer(b.producer)?.name??'Unknown';
const year=state=>(state.startYear??2026)+Math.floor((state.month??0)/12);
export const eraStyle=(state,style)=>year(state)>=(STYLE_FROM[style]??1984)?style:'old-school';
// Real-file offers have permanent ids, so a second click or a later month cannot buy them twice.
export function library(state,id,filters={}){
  const b=ensure(state);
  return queryInstrumentals(year(state),{...filters,producer:id}).map(row=>({...row,name:row.title,producer:row.producerId,
    quality:row.productionQuality,difficulty:row.rhythmicComplexity/100,pace:STYLES[row.style].pace,
    lease:price(state,id,row.price),exclusive:price(state,id,row.price*producer(id).exclusive),need:0,
    sold:b.bought.includes(row.id)||b.owned.some(x=>x.id===row.id),locked:false}));
}

// A random number generator seeded from a string, so a month's catalogue is the same every time you open it.
export function seeded(text){
  let h=1779033703^text.length;
  for(let i=0;i<text.length;i++){h=Math.imul(h^text.charCodeAt(i),3432918353);h=h<<13|h>>>19;}
  let a=h>>>0;
  return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}

export function ensure(state){
  state.beats??={owned:[],rel:{},bought:[],nextId:1};
  for(const p of PRODUCERS)state.beats.rel[p.id]??=p.startRel;
  return state.beats;
}
export const relationship=(state,id)=>ensure(state).rel[id]??0;
function bond(state,id,n){const b=ensure(state);if(id in b.rel)b.rel[id]=clamp(b.rel[id]+n,0,100);}

// Why a producer won't work with you yet, or null.
export function access(state,id){
  if(id==='otis'){
    const strong=state.songs.some(s=>s.status==='released'&&(s.critic??0)>=70);
    return state.respect>=30||strong?null:'Otis works with people who have something. Reach 30 respect, or put out a song critics score 70+.';
  }
  if(id==='metro')return state.fans>=5e4||(state.deal&&state.deal.type!=='distribution')?null:'Metro District doesn\'t take calls from nobodies. 50K fans or a label deal.';
  return null;
}

function beatName(random,taken=new Set()){let name;do name=`${NAME_A[Math.floor(random()*NAME_A.length)]} ${NAME_B[Math.floor(random()*NAME_B.length)]}`;while(taken.has(name));taken.add(name);return name;}
function makeBeat(random,{id,producer:pid,style,quality,t,taken}){
  const st=STYLES[style],bpm=round(st.bpm[0]+(st.bpm[1]-st.bpm[0])*random());
  return {id,name:beatName(random,taken),producer:pid,style,bpm,quality:round(clamp(quality,30,99)),
    difficulty:+clamp(.2+.6*t+(random()-.5)*.2,.1,.95).toFixed(2),
    pace:+clamp(st.pace+(bpm-(st.bpm[0]+st.bpm[1])/2)/150+(random()-.5)*.16,.05,.95).toFixed(2)};
}

// This month's beats from one producer, best last. Each has lease and exclusive prices, and the relationship it needs.
export function catalogue(state,id){
  const p=producer(id);if(!p)return [];
  const b=ensure(state),random=seeded(`${id}:${state.month}:${state.artistId??''}`),rel=b.rel[id]??0,bonus=rel>=REL.bonus?3:0,taken=new Set();
  return Array.from({length:PER_PRODUCER},(_,i)=>{
    const t=clamp(i/(PER_PRODUCER-1)+(random()-.5)*.16,0,1),styles=p.styles.filter(s=>year(state)>=(STYLE_FROM[s]??1984)),style=styles.length?styles[Math.floor(random()*styles.length)]:'old-school';
    const beat=makeBeat(random,{id:`${id}-${state.month}-${i}`,producer:id,style,quality:p.quality[0]+(p.quality[1]-p.quality[0])*t+bonus+(random()-.5)*4,t,taken});
    const base=p.price[0]+(p.price[1]-p.price[0])*t;
    beat.lease=price(state,id,base);beat.exclusive=price(state,id,base*p.exclusive);beat.need=NEED[i];
    if(invited(state,id))beat.lease=Math.max(50,round(beat.lease*INVITE.discount));   // the studio session's price
    beat.sold=b.bought.includes(beat.id);beat.locked=rel<beat.need;
    return beat;
  });
}
// Business IQ (or a manager) and a good relationship both bring the price down.
function price(state,id,base){
  const rel=relationship(state,id),n=base*(rel>=REL.discount?.85:1);
  return Math.max(50,discounted(state,n,n>=2000?250:50));
}

// How well a beat suits an artist, 0–1: the style against their ratings, its pace against Flow, its difficulty against Delivery.
export function compatibility(build,beat){
  const st=STYLES[beat.style],fit=clamp(Object.entries(st.recipe).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0),0,1);
  const flow=skill(rating(build,'flow')),delivery=skill(rating(build,'delivery'));
  return +clamp(.6*fit+.2*(1-1.5*Math.max(0,beat.pace-flow))+.2*(1-1.5*Math.max(0,beat.difficulty-delivery)),0,1).toFixed(3);
}
export const suits=(beat,type)=>STYLES[beat.style]?.suits.includes(type)??false;
// The song's Production part, 0–100: beat quality × (0.7 + 0.3 × compatibility), a little less on a beat that doesn't suit the song.
export function production(build,beat,type){
  return round(clamp(beat.quality*(.7+.3*compatibility(build,beat))*(type&&!suits(beat,type)?OFF_STYLE:1),0,100));
}
// What the parts make together: the pen and the take, blended with the production.
export function blend(type,performance,prod){const w=PRODUCTION_WEIGHT[type]??.15;return (1-w)*performance+w*prod/100;}

// Why you can't buy this beat on these terms, or null.
export function buyBlocked(state,beat,terms){
  if(!beat)return 'That beat is gone.';
  if((beat.eraFrom??STYLE_FROM[beat.style]??1984)>year(state))return 'This production is not available in your year.';
  const p=producer(beat.producer),b=ensure(state);
  const why=access(state,beat.producer);if(why)return why;
  if(beat.sold||b.bought.includes(beat.id)||b.owned.some(x=>x.id===beat.id))return 'Already sold.';
  if(beat.locked||relationship(state,beat.producer)<beat.need)return `${p.short} saves this one for people they know (relationship ${beat.need}).`;
  if(terms==='exclusive'&&relationship(state,beat.producer)<p.exclusiveRel)return `${p.short} only sells exclusives to artists they trust (relationship ${p.exclusiveRel}).`;
  if(unused(state).length>=STASH)return `You're sitting on ${STASH} beats. Use one first.`;
  const cost=beat[terms];if(state.cash<cost)return `It costs ${'$'+cost.toLocaleString('en-US')}.`;
  return actionBlocked(state,'beat');
}
export function buy(state,beatId,terms='lease'){
  if(terms!=='lease'&&terms!=='exclusive')throw new Error('Lease or exclusive?');
  const beat=PRODUCERS.flatMap(p=>[...library(state,p.id),...catalogue(state,p.id)]).find(x=>x.id===beatId);
  const why=buyBlocked(state,beat,terms);if(why)throw new Error(why);
  const b=ensure(state),cost=beat[terms];
  spend(state,'beat');state.cash-=cost;(state.stats.beats??=0);state.stats.beats+=cost;
  b.bought.push(beat.id);if(b.bought.length>60)b.bought.splice(0,b.bought.length-60);
  const {lease,exclusive,need,sold,locked,...kept}=beat;
  const owned={...kept,terms,cost,boughtMonth:state.month,songId:null};
  b.owned.push(owned);bond(state,beat.producer,REL[terms]);
  const v=invite(state);if(v&&v.producer===beat.producer){v.status='went';v.wentWeek=weekIndex(state);bond(state,beat.producer,INVITE.went);}
  addLog(state,`Bought "${beat.name}" from ${producer(beat.producer).name}: ${terms==='exclusive'?'an exclusive, yours alone':'a lease'} for $${cost.toLocaleString('en-US')}.`,'info');
  return owned;
}

// Beats you can record on now: the house loop, then what you've bought or been given and not used yet.
export function unused(state){return ensure(state).owned.filter(x=>x.songId==null);}
export function available(state,type){return [house(type,state),...unused(state)];}
// Tez flips the house loop for whatever you're writing, so it always suits the song.
export const HOUSE_STYLE={lyrical:'boombap',storytelling:'soul',commercial:'melodic',experimental:'experimental',diss:'boombap'};
export function house(type,state){
  const style=state?eraStyle(state,HOUSE_STYLE[type]??'boombap'):HOUSE_STYLE[type]??'boombap';
  const base=style===HOUSE_BEAT.style?HOUSE_BEAT:{...HOUSE_BEAT,style,bpm:Math.round((STYLES[style].bpm[0]+STYLES[style].bpm[1])/2),pace:STYLES[style].pace};
  const recording=state&&instrumentals().find(b=>b.style===style&&b.eraFrom<=year(state));
  return recording?{...base,file:recording.file,audioId:recording.id,bpm:recording.bpm,beatOffsetSeconds:recording.beatOffsetSeconds,
    loopStartSeconds:recording.loopStartSeconds,loopEndSeconds:recording.loopEndSeconds,timingStatus:recording.timingStatus,previewDurationSeconds:20}:base;
}
export function find(state,id,type){return id==null||id==='house'?house(type,state):unused(state).find(x=>x.id===id)??null;}
// The best beat you have for this song: the highest production.
export function bestFor(state,song){return available(state,song.type).reduce((best,x)=>production(state.build,x,song.type)>production(state.build,best,song.type)?x:best);}
// Put a song on a beat at recording time. Returns the snapshot kept on the song.
export function use(state,song,beatId){
  const beat=find(state,beatId,song.type);if(!beat)throw new Error('You don\'t have that beat.');
  if(beat.id!=='house')beat.songId=song.id;
  const prod=production(state.build,beat,song.type);
  song.beat={...beat,compat:compatibility(state.build,beat)};
  song.parts={...(song.parts??{}),production:prod};
  return prod;
}

// After a release: a hit on someone's beat brings you closer, and a lease can turn up on a rival's song too.
export function afterRelease(state,song,random=Math.random,{clash=true}={}){
  const beat=song.beat;if(!beat)return null;
  const p=producer(beat.producer);
  if(p&&beat.id!=='house'){
    const n=(song.quality>=75?REL.hit:0)+(song.breakout?REL.breakout:0);
    if(n){bond(state,p.id,n);addLog(state,`${p.short} heard "${song.title}". ${song.breakout?'Their phone hasn\'t stopped ringing.':'They want to work again.'}`,'good');}
  }
  if(!clash||beat.terms!=='lease'||random()>=LEASE_CLASH)return null;
  const names=CAST.map(r=>r.name),who=names[Math.floor(random()*names.length)];
  song.discoveryStreams=round(song.discoveryStreams*.8);song.monthlyStreams=song.fanStreams+song.discoveryStreams;song.leaseClash=who;
  addLog(state,`${who} put out a song on "${beat.name}" too. It was a lease. Fewer new listeners for "${song.title}".`,'bad');
  if(state.rivals)news(state,`Same beat, two songs: ${who} and a newcomer both leased "${beat.name}".`);
  return who;
}

// Each month: a signed artist gets a beat from the label, and producers who like you sometimes send one.
export function monthly(state){
  maybeInvite(state);
  const b=ensure(state),deal=state.deal,lb=deal&&deal.type!=='distribution'?LABEL_BEATS[deal.label]:null;
  const random=seeded(`gift:${state.month}:${state.artistId??''}`);
  if(lb&&b.owned.filter(x=>x.terms==='label'&&x.songId==null).length<2&&unused(state).length<STASH){
    const beat=makeBeat(random,{id:`label-${state.month}`,producer:'label',style:eraStyle(state,lb.style),quality:lb.quality+(random()-.5)*6,t:.6});
    b.owned.push({...beat,producerName:lb.producer,terms:'label',cost:0,boughtMonth:state.month,songId:null});
    addLog(state,`A beat from ${lb.producer}: "${beat.name}" (${STYLES[lb.style].label.toLowerCase()}). It's in your stash.`,'info');
  }
  for(const p of PRODUCERS){
    if(b.rel[p.id]<REL.bonus||access(state,p.id)||unused(state).length>=STASH||random()>=.25)continue;
    const beat=catalogue(state,p.id)[2],{lease,exclusive,need,sold,locked,...kept}=beat;
    b.bought.push(beat.id);b.owned.push({...kept,terms:'lease',cost:0,gift:true,boughtMonth:state.month,songId:null});
    addLog(state,`${p.short} sent you a beat for free: "${beat.name}". "Do something with it."`,'good');
    if(!(state.milestones??[]).some(m=>m.kind==='gift'))milestone(state,'gift',{producer:p.id});
  }
}

// ---------- a producer's invite (section 16J) ----------
// Now and then a producer you know calls you in for a studio session: first pick of the new beats and a lease at
// half price, this week and next. Buying a beat from them in time is going. Letting it lapse costs a little of the
// relationship; the calendar shows it as an appointment you can say yes to or cancel.
export const INVITE={chance:.3,minRel:20,weeks:2,discount:.5,lapse:-3,cancel:-2,went:3};
export function invite(state){const v=ensure(state).invite;return v&&v.status==='open'&&weekIndex(state)<=v.last?v:null;}
export const invited=(state,id)=>invite(state)?.producer===id;
// Called as each month starts (from monthly): at most one invite open, from the producer you know best.
function maybeInvite(state){
  const b=ensure(state);if(invite(state))return null;
  const r=seeded(`invite:${state.month}:${state.artistId??''}`);
  const who=PRODUCERS.filter(p=>b.rel[p.id]>=INVITE.minRel&&!access(state,p.id)).sort((a,c)=>b.rel[c.id]-b.rel[a.id])[0];
  if(!who||r()>=INVITE.chance||state.month<1)return null;
  const w=weekIndex(state);
  b.invite={producer:who.id,month:state.month,week:w,last:w+INVITE.weeks-1,status:'open'};
  addLog(state,`${who.name} invited you to a studio session: first pick of the new beats, a lease at half price. This week and next.`,'good');
  return b.invite;
}
// Cancel it, or let it lapse (the calendar does both).
export function closeInvite(state,how){
  const v=invite(state)??ensure(state).invite;if(!v||v.status!=='open')return null;
  v.status=how;bond(state,v.producer,how==='cancelled'?INVITE.cancel:INVITE.lapse);
  if(how==='missed')addLog(state,`You never made it to ${producer(v.producer).name}'s session. ${producer(v.producer).short} noticed.`,'bad');
  return v;
}

// For the balance sims: buy the beat that adds the most production for the money you can spare.
export function simulatedBuy(state,type,budget=state.cash*.25){
  const options=PRODUCERS.filter(p=>!access(state,p.id)).flatMap(p=>catalogue(state,p.id)).filter(x=>!buyBlocked(state,x,'lease')&&x.lease<=budget);
  const base=production(state.build,house(type),type);
  const best=options.map(x=>({x,gain:production(state.build,x,type)-base})).filter(o=>o.gain>0).sort((a,b)=>b.gain-a.gain)[0];
  return best?buy(state,best.x.id,'lease'):null;
}
