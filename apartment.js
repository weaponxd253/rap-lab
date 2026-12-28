// The apartment (docs/career-mode.md section 16B): which objects are in the room in a given year, what each one
// needs from you, the city's places, and achievements. Pure rules: the scene and the page draw them.
import * as E from './era.js';
import * as Box from './inbox.js';
import * as Press from './media.js';
import * as Nx from './next.js';
import * as Tech from './tech.js';
import * as Co from './comms.js';
import * as Book from './booking.js';
import * as Fest from './festivals.js';
import * as Print from './print.js';
import * as Music from './music-world.js';
import {ACHIEVEMENTS as ARTISTRY_ACHIEVEMENTS} from './artistry.js';
import {ACHIEVEMENTS as FASHION_ACHIEVEMENTS} from './fashion-badges.js';
import {ACHIEVEMENTS as WRITING_ACHIEVEMENTS} from './writing-badges.js';

// Every object, in the order of the object bar. `icon` is a cut of ui/activities.webp (or a plaque or a pin).
// Where it stands in the room is home-scene.js's business.
export const OBJECTS=[
  {id:'bed',label:'Bed',verb:'Rest',icon:'activities/rest'},
  {id:'phone',label:'Phone',verb:'Messages',icon:'activities/message'},
  {id:'wardrobe',label:'Wardrobe',verb:'Outfits',icon:'pins/merch'},
  {id:'magazines',label:'Magazines',verb:'Reviews and press',icon:'activities/contract'},
  {id:'notebook',label:'Notebook',verb:'Write',icon:'activities/write'},
  {id:'laptop',label:'Laptop',verb:'Music and stats',icon:'activities/release'},
  {id:'radio',label:'Radio',verb:'News and the countdown',icon:'activities/interview'},
  {id:'calendar',label:'Calendar',verb:'This month',icon:'activities/calendar'},
  {id:'mic',label:'Mic',verb:'Record',icon:'activities/record'},
  {id:'plaques',label:'Plaques',verb:'Achievements',icon:'plaques/gold-single'},
  {id:'exit',label:'Door',verb:'The city',icon:'activities/travel'}
];
export const STREAMING_YEAR=2014,PRINT_FADES=2012,MACHINE_UNTIL=1999;

// The room in a year: each object with its words for that year, and whether it's there yet.
export function objects(state){
  const y=E.year(state),dev=Box.device(state);
  return OBJECTS.map(o=>{
    const x={...o,present:true};
    if(o.id==='phone'){x.label=dev.id==='landline'?'Phone':dev.label;x.verb=y<MACHINE_UNTIL?'Messages and the answering machine':'Messages';x.art=Tech.phone(state).art;}
    if(o.id==='laptop'){const d=Tech.desk(state);x.label=d.label;x.verb=d.verb;x.art=d.art;}
    if(o.id==='radio'&&y>=STREAMING_YEAR){x.label='Speaker';x.verb='Streams, charts and news';}
    if(o.id==='magazines'&&y>=PRINT_FADES)x.verb='Reviews, mostly online now';
    if(o.id==='plaques')x.present=(state.plaques??[]).length>0;
    return x;
  });
}
export const present=state=>objects(state).filter(o=>o.present);

// The phone's count: unread messages and invites, booking offers, press calls, rivalry developments and a meeting to go to.
export function phoneCount(state){
  return Box.badge(state)+Book.unread(state)+Fest.unread(state)+Co.waiting(state).length+Press.unread(state)+Object.values(state.rivals?.rel??{}).filter(r=>!r.seen).length+(state.deal?.meeting&&!state.deal.meetingSeen?1:0);
}
// What needs you, object by object: a count for a badge. The bed's is a warning, not a number.
export function attention(state){
  const al=Nx.alerts(state),out={...al.spots,phone:phoneCount(state),calendar:al.appointments};
  const note=state.chart?.note;if(note&&note.week===weekNow(state)&&!note.seen)out.radio=1;   // you climbed the chart this week
  if(Print.unseen(state))out.magazines=1;   // a new issue is out
  out.plaques=(state.plaques??[]).filter(p=>!p.seen).length+Object.values(state.achievements??{}).filter(a=>!a.seen).length;
  for(const k of Object.keys(out))if(!out[k])delete out[k];
  return out;
}
const weekNow=state=>state.month*4+(state.week??0);

// ---------- the city map from the door ----------
// Places on assets/backgrounds/city-map.webp, in percent of the picture, each with a pin from ui/map-pins.webp.
// What each one does is the page's business; this says where it is, and when it opens.
export const PLACES=[
  {id:'underground',label:'The Underground',pin:'club',x:46,y:75},
  {id:'media',label:'Radio and podcasts',pin:'radio',x:20,y:32},
  {id:'labels',label:'Record labels',pin:'label-hq',x:41,y:19},
  {id:'electronics',label:'Electronics store',pin:'downtown',x:72,y:63},
  {id:'studio',label:'Pro studio',pin:'studio',x:15,y:77},
  {id:'beats',label:'Beat Lab',pin:'beat-lab',x:62,y:23},
  {id:'fashion',label:'Fashion district',pin:'merch',x:29,y:54},
  {id:'store',label:'Record store',pin:'record-store',x:56,y:49,later:'Coming later'},
  {id:'merch',label:'Merch shop',pin:'merch',x:89,y:79},
  {id:'arena',label:'The Arena',pin:'arena',x:81,y:33,locked:state=>state.fans<250000?'Opens at 250K fans':null,later:'Coming later'}
];

// ---------- achievements (ui/badges.webp) ----------
const battleWins=state=>Object.values(state.rivals?.rel??{}).reduce((n,r)=>n+(r.rounds??[]).filter(x=>x.by==='battle'&&x.winner==='you').length,0);
export const ACHIEVEMENTS=[
  {id:'first-song',label:'First song',detail:'Write a song.',tier:'bronze',test:s=>s.songs.length>0},
  {id:'first-recording',label:'On tape',detail:'Record a song.',tier:'bronze',test:s=>s.songs.some(x=>x.status!=='written')},
  {id:'first-release',label:'Out now',detail:'Release a song.',tier:'bronze',test:s=>s.stats.releases>0},
  {id:'first-show',label:'First show',detail:'Play the Underground.',tier:'bronze',test:s=>s.stats.shows>0},
  {id:'battle-win',label:'Battle tested',detail:'Win a battle.',tier:'silver',test:s=>battleWins(s)>0},
  {id:'first-interview',label:'On air',detail:'Do an interview.',tier:'silver',test:s=>(s.stats.interviews??0)>0},
  {id:'first-catalog',label:'Somebody else\'s songs',detail:'Buy a catalog of music you didn\'t make.',tier:'silver',art:'assets/business/badges/catalog-owned.webp',test:s=>!!s.holdings?.owned.some(x=>x.type==='catalog')||!!s.holdings?.history.some(x=>x.type==='catalog')},
  {id:'peacemaker',label:'Let\'s talk',detail:'Settle five disputes without a judge.',tier:'silver',art:'assets/business/dispute/renegotiation.webp',test:s=>(s.disputes?.past??[]).filter(x=>!['over','lost','won'].includes(x.ending)).length>=5},
  {id:'in-court',label:'So ordered',detail:'Win in front of a judge.',tier:'gold',art:'assets/business/dispute/masters.webp',test:s=>!!s.disputes?.past.some(x=>x.ending==='won')},
  {id:'my-own-boss',label:'Nobody owns you',detail:'Be known as an independent millionaire.',tier:'gold',art:'assets/business/badges/own-masters.webp',test:s=>s.standing?.seen?.independent!=null},
  {id:'industry-mogul',label:'Their records too',detail:'Be known as an industry mogul.',tier:'gold',art:'assets/business/badges/empire.webp',test:s=>s.standing?.seen?.mogul!=null},
  {id:'back-on-feet',label:'Back on solid ground',detail:'Be famous and broke, and get out of it.',tier:'gold',art:'assets/business/badges/wealth.webp',test:s=>s.standing?.seen?.struggling!=null&&s.standing.id!=='struggling'},
  {id:'investor',label:'It pays you back',detail:'Make $1M from things you own besides your music.',tier:'gold',art:'assets/business/badges/profit-growth.webp',test:s=>(s.holdings?.made??0)>=1e6},
  {id:'first-signing',label:'Talent scout',detail:'Sign an artist to your imprint.',tier:'silver',test:s=>(s.imprint?.roster?.length??0)>0},
  {id:'first-deal',label:'Signed',detail:'Sign a deal.',tier:'gold',test:s=>!!s.deal||(s.pastDeals?.length??0)>0},
  {id:'fans-10k',label:'10K fans',detail:'Reach 10,000 fans.',tier:'silver',test:s=>s.stats.peakFans>=10000},
  {id:'fans-100k',label:'100K fans',detail:'Reach 100,000 fans.',tier:'gold',test:s=>s.stats.peakFans>=100000},
  {id:'million-plays',label:'A million plays',detail:'One song played a million times.',tier:'gold',test:s=>s.songs.some(x=>(x.totalStreams??0)>=1e6)},
  {id:'breakout',label:'Breakout',detail:'A song breaks out.',tier:'gold',test:s=>(s.stats.breakouts??0)>0},
  {id:'chart-top',label:'Top of the chart',detail:'Number one on the trending chart.',tier:'gold',test:s=>s.chart?.best===1},
  {id:'battle-king',label:'Battle king',detail:'Win five battles.',tier:'gold',test:s=>battleWins(s)>=5},
  {id:'first-plaque',label:'Gold',detail:'A record goes gold.',tier:'gold',test:s=>(s.plaques??[]).length>0},
  {id:'award',label:'Award winner',detail:'Win a Static Award.',tier:'gold',test:s=>(s.stats.awards??0)>0},
  {id:'producer-collaborator',label:'In good company',detail:'Complete three producer collaborations and release a record.',tier:'silver',art:'assets/ui/badges/first-recording.webp',test:s=>!!s.production?.achievement},
  {id:'notebook-song',label:'The first page',detail:'Keep a completed song from a persistent notebook.',tier:'bronze',writingArt:0,test:s=>s.songs.some(song=>song.lyricDraft?.id?.startsWith('lyrics:')&&song.lyricDraft.completed)},
  {id:'lyric-revision',label:'Second thoughts',detail:'Save a completed song after revising a passage.',tier:'silver',writingArt:1,test:s=>(s.songwriting?.drafts??[]).some(d=>d.songId!=null&&d.history.some(h=>h.kind==='passage-revised'))},
  {id:'notebook-story',label:'A story to tell',detail:'Release a completed storytelling notebook song.',tier:'gold',writingArt:4,test:s=>s.songs.some(song=>song.status==='released'&&song.type==='storytelling'&&song.lyricDraft?.id?.startsWith('lyrics:'))},
  ...WRITING_ACHIEVEMENTS,
  ...ARTISTRY_ACHIEVEMENTS,
  ...Music.ACHIEVEMENTS.map((a,i)=>({...a,tier:i<4?'bronze':i<8?'silver':i<11?'gold':'platinum'})),
  ...FASHION_ACHIEVEMENTS
];
// New achievements since the last look, recorded with the month they came. Returns them.
export function check(state){
  const got=state.achievements??={},out=[];
  for(const a of ACHIEVEMENTS)if(!got[a.id]&&a.test(state)){got[a.id]={month:state.month,seen:false};out.push(a);}
  return out;
}
export function markSeen(state){for(const a of Object.values(state.achievements??{}))a.seen=true;for(const p of state.plaques??[])p.seen=true;}
// The wall: plaques best first, then every achievement, earned or not.
export function wall(state){
  const order={diamond:0,multi:1,platinum:2,gold:3};
  const plaques=[...(state.plaques??[])].sort((a,b)=>order[a.level]-order[b.level]||b.units-a.units);
  const got=state.achievements??{};
  return {plaques,achievements:ACHIEVEMENTS.map(a=>({...a,earned:got[a.id]?.month??null,fresh:got[a.id]&&!got[a.id].seen}))};
}
