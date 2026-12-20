// Festivals (phase 7.7 slice 10). Pure functions with no Phaser or browser code, so they run under `node --test`.
// Six fictional festivals, each in its month every year. Two months before, the lineup is announced, and if the
// organisers want you there's an invitation with your place on the bill: the emerging artist stage, the early main
// stage, a featured slot, co-headliner or headliner. Who gets asked depends on how many people you draw, your
// respect (Block Legends and The Culture Fest care about it more than fans), how the organisers feel about you and
// your buzz. Accept and the weekend goes on the calendar; play it like a show (career.js finishShow takes the terms):
// a shorter set in front of a huge crowd that doesn't all know you, so the songs they know matter most. After the set
// there's the artist compound, where you can spend the evening with an artist on the bill, an executive or the press.
import {addLog,changeRespect,weekIndex,WEEKS_PER_MONTH,blocked,spend} from './career.js';
import * as Live from './live.js';
import * as R from './rivals.js';
import * as Ind from './industry.js';
import * as E from './era.js';
import * as Media from './media.js';
import * as V from './voice.js';
import * as LC from './livecareer.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const round50=n=>Math.round(n/50)*50;

// ---------- the festivals ----------
// month: 0 is January. logo: the panel of live/festival-logos.webp (3×2). size: how big the crowds are.
// w: what the organisers look at (draw, respect, buzz). bar: how much harder (or easier) a place is to get.
// top: the best place they'll offer you.
export const FESTIVALS=[
  {id:'mic-takeover',name:'Mic Takeover',month:2,logo:4,size:.5,w:{draw:.35,respect:.35,buzz:.3},bar:-4,top:'featured',identity:'Competitive rap, battles and emerging artists.'},
  {id:'block-legends',name:'Block Legends',month:4,logo:2,size:.45,w:{draw:.25,respect:.6,buzz:.15},bar:-2,top:'headliner',identity:'Grassroots, underground and lyrical.'},
  {id:'summer-frequency',name:'Summer Frequency',month:6,logo:0,size:1,w:{draw:.6,respect:.15,buzz:.25},bar:0,top:'headliner',identity:'The major summer showcase.'},
  {id:'global-rhythm',name:'Global Rhythm',month:7,logo:3,size:1.4,w:{draw:.7,respect:.2,buzz:.1},bar:10,top:'headliner',identity:'The prestigious international festival.'},
  {id:'culture-fest',name:'The Culture Fest',month:8,logo:1,size:.8,w:{draw:.3,respect:.55,buzz:.15},bar:2,top:'headliner',identity:'Hip-hop heritage, veterans and legends.'},
  {id:'city-sound',name:'City Sound Festival',month:9,logo:5,size:.7,w:{draw:.55,respect:.2,buzz:.25},bar:-6,top:'headliner',identity:'The festival in your own city.'}
];
export const festival=id=>FESTIVALS.find(f=>f.id===id)??null;
export const LOGOS_ART='assets/live/festival-logos.webp';
export const logoPosition=i=>`${(i%3)*50}% ${Math.floor(i/3)*100}%`;
export const COMPOUND_ART='assets/venues/festival-compound.webp';
// The festival's name in your city: City Sound takes the scene's name.
export const nameFor=(state,f)=>f.id==='city-sound'&&state.build?.scene&&state.build.scene!=='Global / Other'?`${state.build.scene} City Sound`:f.name;

// ---------- places on the bill ----------
// score: what it takes; crowd: people in front of that stage; fee before the year's prices; slots: songs in the set.
export const PLACES=[
  {id:'emerging',label:'Emerging artist stage',short:'emerging stage',score:34,crowd:1500,fee:300,slots:3},
  {id:'early',label:'Early main stage',short:'early main stage',score:48,crowd:6000,fee:1500,slots:4},
  {id:'featured',label:'Featured performer',short:'featured slot',score:62,crowd:15000,fee:6000,slots:5},
  {id:'co-headliner',label:'Co-headliner',short:'co-headline slot',score:76,crowd:35000,fee:20000,slots:6},
  {id:'headliner',label:'Headliner',short:'headline slot',score:88,crowd:60000,fee:60000,slots:8}
];
export const place=id=>PLACES.find(p=>p.id===id)??null;
const placeIndex=id=>PLACES.findIndex(p=>p.id===id);
export function inflation(state){const y=E.year(state);return y<1990?.6:y<2000?1:y<2010?1.4:y<2020?1.9:2.3;}

// ---------- state ----------
// {editions:[{id, fest, month, week, lineup, place, status: open|none|accepted|declined|played|missed}], rel:{fest:0–100}}
export function ensure(state){
  state.festivals??={editions:[],rel:{}};
  const s=state.festivals;s.editions??=[];s.rel??={};return s;
}
export const relation=(state,id)=>ensure(state).rel[id]??50;
function moveRel(state,id,d){const s=ensure(state);s.rel[id]=clamp((s.rel[id]??50)+d);}
export const ANNOUNCE=2;   // months ahead the lineup comes out
export const WEEKEND=2;    // the festival is the third week of its month
export const draw=state=>Math.round(30+state.fans*.03+state.hype*2);
// How the organisers see you, 0–100 and a little over.
export function score(state,f){
  const d=clamp(100*Math.log10(Math.max(1,draw(state)))/Math.log10(40000));
  let s=f.w.draw*d+f.w.respect*state.respect+f.w.buzz*state.hype+(relation(state,f.id)-50)*.2;
  if(f.id==='culture-fest'&&state.month>=120)s+=8;        // ten years in: the heritage crowd knows you
  if(f.id==='mic-takeover')s+=Math.min(10,2*battleWins(state));
  return Math.round(s);
}
const battleWins=state=>Object.values(state.rivals?.rel??{}).flatMap(r=>r.rounds??[]).filter(x=>x.by==='battle'&&x.winner==='you').length;
// The place they'd offer you, or null.
export function placeFor(state,f){
  const s=score(state,f)-f.bar,top=placeIndex(f.top);
  let i=-1;PLACES.forEach((p,k)=>{if(s>=p.score)i=k;});
  if(i<0)return null;
  return PLACES[Math.min(i,top)].id;
}
// The edition's next month for a festival, from this month on.
export function nextMonth(state,f){let m=state.month;while(m%12!==f.month)m++;return m;}

// The bill: the cast's biggest names on top (veterans at the Culture Fest, the underground at Block Legends, new
// names at Mic Takeover), with the venue's own acts and you in your place.
export function lineup(state,f,yours){
  const fans=id=>state.rivals?.cast?.[id]?.fans??R.rival(id)?.fans??0;
  const by=f.id==='culture-fest'?r=>r.respect*1000+fans(r.id)*.001:f.id==='block-legends'?r=>r.respect*1000-fans(r.id)*.002:f.id==='mic-takeover'?r=>-fans(r.id):r=>fans(r.id);
  const cast=[...R.CAST].sort((a,b)=>by(b)-by(a)).map(r=>({name:r.name,artist:r.id}));
  const extra=Live.ACTS.map(name=>({name}));
  const order=[...cast,...extra],slots=['headliner','co-headliner','featured','featured','early','early','emerging','emerging'];
  const bill=slots.map((slot,i)=>({...order[i],slot}));
  if(yours){const at=bill.findIndex(x=>placeIndex(x.slot)<=placeIndex(yours));bill.splice(at<0?bill.length:at,0,{name:'you',you:true,slot:yours});bill.pop();}
  return bill;
}

// ---------- announcements, invitations and the weekend ----------
// Called whenever festivals are looked at and at the end of each week: lineups come out two months ahead with your
// invitation (if any); an invitation not answered by the weekend lapses; a weekend you agreed to and didn't play is missed.
export function refresh(state){
  const s=ensure(state),now=weekIndex(state);
  for(const f of FESTIVALS){
    const m=nextMonth(state,f),id=`${f.id}:${m}`;
    if(m-state.month>ANNOUNCE||s.editions.some(e=>e.id===id)||!LC.festivalRunning(state,f.id))continue;
    const p=placeFor(state,f);
    s.editions.push({id,fest:f.id,month:m,week:m*WEEKS_PER_MONTH+WEEKEND,place:p,lineup:lineup(state,f,p),status:p?'open':'none',seen:false,scale:LC.rules(state).festivals});
    if(p)addLog(state,`${nameFor(state,f)} wants you: the ${place(p).short}, ${monthLabel(state,m)}.`,'good');
  }
  for(const e of s.editions){
    if(e.status==='open'&&now>=e.week){e.status='lapsed';moveRel(state,e.fest,-3);}
    if(e.status==='accepted'&&now>e.week){
      e.status='missed';moveRel(state,e.fest,-15);
      addLog(state,`You didn't show at ${nameFor(state,festival(e.fest))}. The organisers won't forget it.`,'bad');
    }
  }
  // Old editions go, except the ones you played: the live career counts those (livecareer.js). Their lineups don't need to stay.
  s.editions=s.editions.filter(e=>e.status==='played'||state.month-e.month<24);
  for(const e of s.editions)if(e.status==='played'&&state.month-e.month>=24)delete e.lineup;
  return s;
}
const monthLabel=(state,m)=>new Date(Date.UTC(state.startYear,m,1)).toLocaleString('en-US',{month:'long',timeZone:'UTC'});
export const invites=state=>refresh(state).editions.filter(e=>e.status==='open');
export const upcoming=state=>refresh(state).editions.filter(e=>e.status==='accepted').sort((a,b)=>a.week-b.week);
export const announced=state=>refresh(state).editions.filter(e=>e.month>=state.month&&['open','none','accepted','declined'].includes(e.status)).sort((a,b)=>a.week-b.week);
export const unread=state=>invites(state).filter(e=>!e.seen).length;
export function markSeen(state){for(const e of ensure(state).editions)e.seen=true;}
export const edition=(state,id)=>ensure(state).editions.find(e=>e.id===id)??null;
export const thisWeekend=state=>upcoming(state).find(e=>e.week===weekIndex(state))??null;
export const fee=(state,e)=>round50(place(e.place).fee*inflation(state)*Math.sqrt(festival(e.fest).size));
export const crowd=e=>Math.round(place(e.place).crowd*festival(e.fest).size*(e.scale??1));
// What would stop you saying yes: a show or the road that weekend.
export function acceptBlocked(state,e){
  if(!e||e.status!=='open')return 'That invitation is gone.';
  if((state.booking?.booked??[]).some(x=>x.status==='booked'&&x.week===e.week))return 'You have a booked show that weekend.';
  const t=state.tour;if(t?.status==='road'&&e.week>=t.start&&e.week<t.start+t.weeks)return 'You\'re on tour that weekend.';
  return null;
}
export function accept(state,id){
  const e=edition(state,id),why=acceptBlocked(state,e);if(why)throw new Error(why);
  e.status='accepted';moveRel(state,e.fest,2);
  addLog(state,`Confirmed: ${nameFor(state,festival(e.fest))}, ${place(e.place).short}, ${monthLabel(state,e.month)}.`,'info');
  return e;
}
export function decline(state,id){
  const e=edition(state,id);if(!e||e.status!=='open')return;
  e.status='declined';moveRel(state,e.fest,-3);
}
// The weeks a festival holds (for booking.js and tour.js).
export const heldWeeks=state=>(state.festivals?.editions??[]).filter(e=>e.status==='accepted').map(e=>e.week);

// ---------- playing it ----------
export function playBlocked(state){
  const e=thisWeekend(state);if(!e)return 'No festival this week.';
  if(!Live.setSongs(state).length)return 'Put a set together first: a festival wants songs.';
  return blocked(state,'perform');
}
export function start(state){
  const why=playBlocked(state);if(why)throw new Error(why);
  const e=thisWeekend(state);spend(state,'perform');state.pendingShow=true;state.pendingFestival=e.id;return e;
}
export const current=state=>state.pendingFestival?edition(state,state.pendingFestival):null;
export function cancel(state){const e=current(state);state.pendingFestival=null;return e;}
export const slots=e=>place(e.place).slots;
// The festival crowd doesn't all know you: the songs they know set where the crowd meter starts and how many become fans.
export const known=songs=>songs.length?songs.reduce((n,s)=>n+(s.crowd??0),0)/songs.length:0;
export const crowdShift=songs=>Math.round((known(songs)-50)*.3);
export const fansFactor=songs=>.25+.5*known(songs)/100;
export function terms(state,songs=[]){
  const e=current(state);if(!e)return null;
  return {crowd:crowd(e),fee:fee(state,e),fans:fansFactor(songs),where:{id:`festival-${e.fest}`,name:nameFor(state,festival(e.fest))}};
}
// The stage: the summer stage in daylight on the way up, the headline stage at night from a featured slot.
// The positions are on the 1672×941 pictures, as in live.js STAGES.
export const STAGES={
  summer:{bg:'assets/venues/festival-summer.webp',micX:700,feetY:574,scale:.4,dj:{x:860,y:490,scale:.24},lights:['amber','red','purple','amber','red','purple'],crowd:18,rows:3,smoke:false},
  headline:{bg:'assets/venues/festival-headline.webp',micX:836,feetY:612,scale:.42,dj:{x:880,y:512,scale:.22},lights:['purple','amber','white','purple','amber','white','purple'],crowd:18,rows:3,smoke:true}
};
export function stageFor(e){const k=placeIndex(e.place)>=placeIndex('featured')?'headline':'summer';return {id:`festival-${k}`,...STAGES[k]};}
export const stageVenue=(state,e)=>({id:`festival-${e.fest}`,tier:placeIndex(e.place)>=3?7:placeIndex(e.place)>=1?6:5,name:nameFor(state,festival(e.fest)),max:crowd(e)});

// The set is done: the organisers, respect (more at Block Legends and The Culture Fest), buzz and the press.
export function afterShow(state,result,fin){
  const e=current(state);if(!e)return null;
  state.pendingFestival=null;
  const f=festival(e.fest),p=place(e.place),perf=result.performance,g=result.grade,name=nameFor(state,f),lines=[];
  e.status='played';e.grade=g;e.performance=perf;e.fans=fin.newFans;e.fee=fin.fee;e.crowd=fin.crowd;
  moveRel(state,f.id,perf>=.7?8:perf>=.55?3:-5);
  const heritage=['block-legends','culture-fest'].includes(f.id);
  if(heritage&&perf>=.6){changeRespect(state,perf>=.8?3:1.5);lines.push(f.id==='culture-fest'?'The heritage crowd nodded along. That respect travels.':'The underground heads approved. That counts for more than numbers.');}
  state.hype=clamp(state.hype+(perf>=.6?2+placeIndex(e.place)*2:-3));
  lines.push(perf>=.8?`The ${p.short} was a moment. The organisers want you back higher up the bill.`:perf>=.6?`A solid set on the ${p.short}. People who didn't know you do now.`:`The field drifted to the next stage halfway through. The organisers noticed.`);
  const k=known(Live.setSongs(state).slice(0,p.slots).map(s=>({crowd:Live.crowdKnows(state,s)})));
  lines.push(k>=60?'They knew the words.':k>=30?'They knew a couple of the songs.':'Most of the field had never heard your songs.');
  Media.event(state,'festival',{festival:name,slot:p.short,big:placeIndex(e.place)>=3,heritage,bad:perf<.55});
  addLog(state,`${name}: the ${p.short}, grade ${g}. ${fin.crowd.toLocaleString('en-US')} people, +${fin.newFans.toLocaleString('en-US')} fans, $${fin.fee.toLocaleString('en-US')}.`,perf>=.6?'good':'bad');
  return {id:e.id,fest:f.id,name,place:p.id,label:p.label,grade:g,lines,compound:compound(state,e)};
}

// ---------- the artist compound ----------
// Three people you could spend the evening with: an artist on the bill, an executive, and the press.
const EXECS=['naomi-cross','celeste-moreau','victoria-sterling','theo-banks','rafi-ortiz','marcus-reid','malcolm-ellis','curtis-walker'];
export function compound(state,e,random=V.seeded(`compound:${e.id}`)){
  const artists=e.lineup.filter(x=>x.artist&&(state.rivals?.rel?.[x.artist]?.intensity??0)<50);
  const a=artists[Math.floor(random()*artists.length)]??null,x=EXECS[Math.floor(random()*EXECS.length)];
  return [
    a&&{kind:'artist',id:a.artist,name:a.name,text:`Trade stories with ${a.name} by their trailer.`},
    {kind:'exec',id:x,name:Ind.person(x)?.name??x,text:`Get a drink with ${Ind.person(x)?.name}, ${Ind.person(x)?.role}.`},
    {kind:'press',name:'The press tent',text:'Sit down with the writers covering the weekend.'}
  ].filter(Boolean);
}
export function hangOut(state,c){
  if(c.kind==='artist'){if(!state.rivals)R.ensure(state);const rel=R.relation(state,c.id);R.change(rel,{mutual:6});return `You and ${c.name} talked until the lights went down. They'll remember it.`;}
  if(c.kind==='exec'){Ind.change(state,c.id,{trust:4,respect:3},'Met at a festival.');return `${c.name} knows your name now, and liked what they heard.`;}
  state.hype=clamp(state.hype+4);return 'The writers got their quotes. Expect your name in the weekend round-ups.';
}
export const title=(state,e)=>`${nameFor(state,festival(e.fest))} · ${place(e.place).label}`;
