// The live career (phase 7.7 slice 11). Pure functions with no Phaser or browser code, so they run under `node --test`.
// Two things: the era rules for live music (18J), and the sixteen live badges (18K) with the live career on the profile.
//   Eras        the same career plays differently in 1984 and in 2024: which tours exist and how big the rooms get, how
//               much merch earns, how far a moment from a show travels, whether ticket demand follows streams, what
//               production costs, and which festivals are running and how big they are. Bookings arrive by the era's
//               device and posters use the era's template already (booking.js).
//   Badges      four tiers of four, from your first live show to the Underground hall of fame. Earned once, kept for
//               good, with a moment in the month report.
import * as E from './era.js';
import * as Live from './live.js';

// ---------- eras ----------
// tours: the tour types that exist. maxTier: the biggest room a tour can book (live.js tiers). merch: what the table
// earns. viral: how far a moment from a show travels. streams: how much a city's streams move its ticket demand.
// production: what a crew costs. festivals: how big the festivals are.
export const ERAS=[
  {from:1984,label:'1984–1989',culture:'Community centers, block parties and DJ showcases. Tours are rare and small, and the flyers go up by hand.',
    tours:['local','regional','album','anniversary'],maxTier:4,merch:.5,viral:.3,streams:0,production:1,festivals:.5},
  {from:1990,label:'1990–1999',culture:'Hip-hop clubs, theaters and radio-sponsored concerts. The station\'s big show is the date everyone wants.',
    tours:['local','regional','national','international','album','anniversary'],maxTier:6,merch:.8,viral:.5,streams:0,production:1,festivals:.6},
  {from:2000,label:'2000–2009',culture:'Major tours, arena concerts and mixtape showcases. Merch and DVDs sell at every show.',
    tours:'all',maxTier:7,merch:1.3,viral:.7,streams:.5,production:1,festivals:.8},
  {from:2010,label:'2010–2015',culture:'Social media promotion and the first big festivals. A clip from a show travels.',
    tours:'all',maxTier:7,merch:1,viral:1.2,streams:1,production:1,festivals:1},
  {from:2016,label:'2016–2020',culture:'Streaming-driven tours: ticket demand follows streams city by city. A viral moment matters more.',
    tours:'all',maxTier:7,merch:1,viral:1.5,streams:2,production:1.1,festivals:1.1},
  {from:2021,label:'2021 onward',culture:'Short-form clips, big stage production and global festivals. Production costs rise.',
    tours:'all',maxTier:7,merch:1.2,viral:1.8,streams:2,production:1.25,festivals:1.2}
];
export const eraFor=year=>[...ERAS].reverse().find(e=>year>=e.from)??ERAS[0];
export const rules=state=>eraFor(E.year(state));
export const tourAllowed=(state,type)=>{const t=rules(state).tours;return t==='all'||t.includes(type);};
// The year each festival started. Before then it isn't on the calendar.
export function tourEraWhy(state,type){
  const next=ERAS.find(e=>e.tours==='all'||e.tours.includes(type));
  return next?`Not in these years: tours like this start around ${next.from}.`:'Not in these years.';
}
export const FESTIVAL_FROM={'block-legends':1984,'city-sound':1986,'mic-takeover':1992,'summer-frequency':1998,'culture-fest':2004,'global-rhythm':2010};
export const festivalRunning=(state,id)=>E.year(state)>=(FESTIVAL_FROM[id]??1984);

// ---------- what the career has done ----------
const battleWins=state=>Object.values(state.rivals?.rel??{}).reduce((n,r)=>n+(r.rounds??[]).filter(x=>x.by==='battle'&&x.winner==='you').length,0);
const played=state=>Live.ensure(state).played??{};
const playedTier=(state,tier)=>Object.entries(played(state)).some(([id,p])=>p.shows>0&&(Live.venue(id)?.tier??0)>=tier);
const tours=state=>state.tours?.history??[];
const toured=(state,types)=>tours(state).some(t=>types.includes(t.type));
const festivals=state=>(state.festivals?.editions??[]).filter(e=>e.status==='played');
const bookings=state=>(state.booking?.history??[]);
// A room you filled: the night's crowd at the room's capacity, or a tour date that sold out.
export function soldOuts(state){
  const rooms=Object.entries(played(state)).filter(([id,p])=>{const v=Live.venue(id);return v&&p.best>=v.max;}).length;
  const road=tours(state).reduce((n,t)=>n+(t.soldOut??0),0)+(state.tour?.status==='road'?state.tour.dates.filter(d=>d.status==='played'&&d.sold>=d.capacity).length:0);
  return rooms+road;
}
const marks=state=>Live.ensure(state).marks??={};

// ---------- the badges ----------
// frame: the panel of live/badges.webp (4×4, a tier a row).
export const BADGES_ART='assets/live/badges.webp';
export const badgePosition=i=>`${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%`;
export const TIERS=['bronze','silver','gold','platinum'];
export const BADGES=[
  {id:'first-live',label:'First live performance',detail:'Play your first show.',test:s=>s.stats.shows>0},
  {id:'freestyle-win',label:'First freestyle victory',detail:'Win a freestyle battle, on a battle night or against a rival.',test:s=>battleWins(s)>0||(Live.ensure(s).freestyleWins??0)>0},
  {id:'sold-out',label:'First sold-out show',detail:'Fill a room to capacity, or sell out a tour date.',test:s=>soldOuts(s)>0},
  {id:'underground-regular',label:'Underground regular',detail:'Ten nights at the Underground.',test:s=>(Live.ensure(s).regulars??0)>=10},
  {id:'local-favourite',label:'Local favourite',detail:'Play a hometown show, or your city\'s festival.',test:s=>bookings(s).some(h=>h.kind==='hometown')||festivals(s).some(e=>e.fest==='city-sound')},
  {id:'first-headline',label:'First headline show',detail:'Put on your own concert, or headline your own tour.',test:s=>bookings(s).some(h=>h.kind==='headline')||tours(s).length>0||(s.tour?.dates??[]).some(d=>d.status==='played')},
  {id:'crowd-favourite',label:'Crowd favourite',detail:'Get called back for an encore.',test:s=>marks(s).encore!=null},
  {id:'perfect',label:'Perfect performance',detail:'An S on stage.',test:s=>s.stats.bestGrade==='S'},
  {id:'regional-tour',label:'First regional tour',detail:'Finish a regional tour or bigger.',test:s=>toured(s,['regional','national','international','world','album','anniversary'])},
  {id:'national-tour',label:'First national tour',detail:'Finish a national tour or bigger.',test:s=>toured(s,['national','international','world'])},
  {id:'international',label:'International touring artist',detail:'Finish an international or world tour.',test:s=>toured(s,['international','world'])},
  {id:'arena',label:'Arena headliner',detail:'Headline an arena.',test:s=>playedTier(s,6)},
  {id:'festival-headliner',label:'Festival headliner',detail:'Headline a festival.',test:s=>festivals(s).some(e=>e.place==='headliner')},
  {id:'stadium',label:'Stadium superstar',detail:'Play a stadium.',test:s=>playedTier(s,7)},
  {id:'legendary',label:'Legendary concert',detail:'An S in an arena, a stadium, or at the top of a festival bill.',test:s=>marks(s).legendary!=null||festivals(s).some(e=>e.grade==='S'&&['co-headliner','headliner'].includes(e.place))},
  {id:'hall-of-fame',label:'Underground hall of fame',detail:'Fifty nights at the Underground and the respect of the scene (60).',test:s=>(Live.ensure(s).regulars??0)>=50&&s.respect>=60}
].map((b,i)=>({...b,frame:i,tier:TIERS[Math.floor(i/4)]}));
export const badge=id=>BADGES.find(b=>b.id===id)??null;

// The night's moments that the badges remember (the room keeps only its last show): an encore, an S in a big room.
export function noteShow(state){
  const l=Live.ensure(state).last;if(!l)return;
  const m=marks(state);
  if(l.encore)m.encore??=l.month;
  if(l.grade==='S'&&(Live.venue(l.venue)?.tier??0)>=6)m.legendary??=l.month;
}
// New badges since the last look, each recorded with the month it came. Returns them.
export function check(state){
  noteShow(state);
  const got=state.liveBadges??={},out=[];
  for(const b of BADGES)if(!got[b.id]&&b.test(state)){got[b.id]={month:state.month,seen:false};out.push(b);}
  return out;
}
export const earnedIn=(state,month)=>BADGES.filter(b=>state.liveBadges?.[b.id]?.month===month);
export function shelf(state){const got=state.liveBadges??{};return BADGES.map(b=>({...b,earned:got[b.id]?.month??null,fresh:!!got[b.id]&&!got[b.id].seen}));}
export function markSeen(state){for(const b of Object.values(state.liveBadges??{}))b.seen=true;}
export const unseen=state=>Object.values(state.liveBadges??{}).filter(b=>!b.seen).length;

// ---------- the live career on the profile ----------
const PLACE_ORDER=['emerging','early','featured','co-headliner','headliner'];
const PLACE_LABEL={emerging:'emerging stage',early:'early main stage',featured:'featured slot','co-headliner':'co-headliner',headliner:'headliner'};
export function career(state){
  const p=played(state),rooms=Live.VENUES.filter(v=>p[v.id]?.shows).map(v=>({id:v.id,label:v.label,shows:p[v.id].shows,best:p[v.id].best}));
  const biggest=Math.max(0,...Object.values(p).map(x=>x.best??0),...festivals(state).map(e=>e.crowd??0),...tours(state).map(t=>Math.round((t.sold??0)/Math.max(1,t.dates??1))));
  const t=tours(state),bestTour=[...t].sort((a,b)=>b.sold-a.sold)[0]??null;
  const f=festivals(state),bestFest=[...f].sort((a,b)=>PLACE_ORDER.indexOf(b.place)-PLACE_ORDER.indexOf(a.place))[0]??null;
  return {
    shows:state.stats.shows,best:state.stats.bestGrade??null,biggest,rooms,soldOut:soldOuts(state),regulars:Live.ensure(state).regulars??0,
    tours:t.length,tickets:t.reduce((n,x)=>n+(x.sold??0),0),tourNet:t.reduce((n,x)=>n+(x.net??0),0),bestTour,
    festivals:f.length,bestFest:bestFest?{fest:bestFest.fest,place:bestFest.place,label:PLACE_LABEL[bestFest.place],grade:bestFest.grade}:null,
    badges:Object.keys(state.liveBadges??{}).length,era:rules(state)
  };
}
