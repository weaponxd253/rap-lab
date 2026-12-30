// The era engine: what the industry looks like in the current in-game year. The single place that answers
// "what's possible right now". docs/career-mode.md section 15A has the plan.
// Two ideas, kept apart: the starting era (the build's, chosen at creation) and the current era (from the calendar).
import {ERAS} from './model.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// Each era from its first year. reach, virality and market are the rules the career already used for the starting era;
// marketReach, radio, physical and digital (0–100) weight channels and formats. Game-balance values, not history.
// news: how many months a story takes to travel.
export const TABLE={
  '1980s':{from:1980,marketReach:30,radio:95,physical:100,digital:0,reach:.5,virality:.3,market:20e6,news:3,
    formats:['vinyl','cassette'],channels:['radio','bulletin','flyers'],revenue:['records','shows'],recording:'Four-track tape and drum machines'},
  '1990s':{from:1990,marketReach:55,radio:90,physical:95,digital:0,reach:.6,virality:.5,market:40e6,news:2,
    formats:['vinyl','cassette','cd','mixtape'],channels:['radio','magazines','flyers','video'],revenue:['records','shows','features'],recording:'Samplers and DAT'},
  '2000s':{from:2000,marketReach:80,radio:80,physical:85,digital:30,reach:.7,virality:.7,market:60e6,news:1,
    formats:['cd','mixtape','download'],channels:['radio','magazines','video','forums','blogs'],revenue:['records','shows','ringtones','features'],recording:'Pro Tools rigs'},
  '2010s':{from:2010,marketReach:90,radio:55,physical:60,digital:80,reach:.9,virality:1.1,market:120e6,news:.5,
    formats:['download','streaming','mixtape'],channels:['radio','blogs','social','podcasts','video'],revenue:['streams','shows','brands'],recording:'Laptop studios'},
  '2020s':{from:2020,marketReach:100,radio:35,physical:30,digital:100,reach:1,virality:1.4,market:250e6,news:.25,
    formats:['streaming','vinyl'],channels:['social','podcasts','short-video','livestreams','playlists','radio'],revenue:['streams','shows','brands','merch'],recording:'Home studios that sound like the real thing'},
  future:{from:2030,marketReach:100,radio:20,physical:15,digital:100,reach:1.1,virality:1.8,market:400e6,news:.1,
    formats:['streaming','immersive'],channels:['social','short-video','livestreams','immersive'],revenue:['streams','shows','immersive','merch'],recording:'AI-assisted sessions'}
};
const ORDER=ERAS.map(e=>e.id);
const NUMBERS=['marketReach','radio','physical','digital','reach','virality','market','news'];
// The old per-era rules, for anything that still wants the starting era's numbers.
export const ERA_RULES=Object.fromEntries(ORDER.map(id=>[id,{reach:TABLE[id].reach,virality:TABLE[id].virality,market:TABLE[id].market}]));

// Rules change over three years around each decade, never on one New Year's Day.
export const BLEND=3;

// ---------- the calendar ----------
export const year=state=>state.startYear+Math.floor(state.month/12);
// The year as a number with the month in it (1994.5 is July 1994).
export const when=state=>state.startYear+state.month/12;
export function eraOf(y){let id=ORDER[0];for(const e of ORDER)if(y>=TABLE[e].from)id=e;return id;}
// Whether records came out on something you could hold that year: vinyl, a tape or a disc.
export const physical=y=>TABLE[eraOf(y)].formats.some(f=>['vinyl','cassette','cd'].includes(f));
export const starting=state=>ERAS.find(e=>e.id===state.build.era)??ERAS[4];
export function current(state){const id=eraOf(year(state));return {...ERAS.find(e=>e.id===id),...TABLE[id]};}

// The numbers for right now: the current era's, blended toward the next one across the boundary.
export function rules(state,at=when(state)){
  const out={},i=ORDER.indexOf(eraOf(at));
  const here=TABLE[ORDER[i]];
  // Near a boundary: blend from the previous era (just after it) or toward the next (just before).
  let a=here,b=here,t=0;
  const next=ORDER[i+1]&&TABLE[ORDER[i+1]],prev=i>0?TABLE[ORDER[i-1]]:null;
  if(next&&at>next.from-BLEND/2){a=here;b=next;t=(at-(next.from-BLEND/2))/BLEND;}
  else if(prev&&at<here.from+BLEND/2){a=prev;b=here;t=(at-(here.from-BLEND/2))/BLEND;}
  t=clamp(t,0,1);
  for(const k of NUMBERS)out[k]=a[k]+(b[k]-a[k])*t;
  out.era=ORDER[i];
  return out;
}
// A channel's weight against the 2020s, which the game was balanced on: 1 there, more or less elsewhere.
// Used as .6 + .4 × relative, so the 2020s stay exactly as they were.
export function relative(state,key){const base=TABLE['2020s'][key];return base?rules(state)[key]/base:1;}
export const weight=(state,key)=>.6+.4*relative(state,key);

// ---------- technology ----------
// Each piece arrives in its own year. from: the year it's out. who/line: the message that announces it.
export const TECH=[
  {id:'landline',from:0,label:'Telephone and answering machine',kind:'comms'},
  {id:'radio',from:0,label:'Radio',kind:'media'},
  {id:'magazines',from:0,label:'Music magazines',kind:'media'},
  {id:'pager',from:1987,label:'Pagers',kind:'comms',news:'Everybody on the block is carrying a pager now.',line:'Get a pager. People can\'t book you if they can\'t reach you.'},
  {id:'voicemail',from:1990,label:'Voicemail',kind:'comms',news:'Voicemail is replacing the answering machine.'},
  {id:'video',from:1990,label:'Music video shows',kind:'media',news:'The music video shows have started playing rap after midnight.'},
  {id:'cellphone',from:1993,label:'Mobile phones',kind:'comms',news:'The rich kids have mobile phones the size of a brick.'},
  {id:'cd',from:1990,label:'CDs',kind:'format'},
  {id:'email',from:1996,label:'Email',kind:'comms',news:'The labels are sending emails now.'},
  {id:'forums',from:1998,label:'Forums',kind:'media',news:'The heads are arguing about you on internet forums.',line:'There\'s a forum online where they argue about the city\'s rappers all night. You\'re in it.'},
  {id:'texting',from:1999,label:'Text messages',kind:'comms',news:'Everyone texts now. Nobody calls back.'},
  {id:'download',from:2001,label:'Digital downloads',kind:'format',news:'Songs are selling one at a time online.'},
  {id:'blogs',from:2003,label:'Music blogs',kind:'media',news:'The music blogs are breaking new artists before the magazines can.',line:'The blogs decide who\'s next now. Get on them.'},
  {id:'podcasts',from:2005,label:'Podcasts',kind:'media',news:'People are recording radio shows at home and calling them podcasts.'},
  {id:'social',from:2008,label:'The social feed',kind:'media',news:'Rappers are talking to their fans directly online.',line:'Make a profile. Your fans want to hear from you, not from a magazine.'},
  {id:'smartphone',from:2009,label:'Smartphones',kind:'comms',news:'The new phones do everything. Everybody has one by next year.'},
  {id:'streaming',from:2011,label:'Streaming',kind:'format',news:'Streaming is how people listen now. The checks are smaller and there are more of them.'},
  {id:'playlists',from:2013,label:'Playlists',kind:'media',news:'Curated playlists are the new radio.'},
  {id:'video-podcasts',from:2014,label:'Video podcasts',kind:'media',news:'The podcasts are on camera now. Every interview is a clip.'},
  {id:'livestreams',from:2016,label:'Livestreams',kind:'media',news:'Artists are going live to thousands from their bedrooms.'},
  {id:'short-video',from:2019,label:'Short-form video',kind:'media',news:'Fifteen seconds of a song can make a hit now.'},
  {id:'immersive',from:2033,label:'Immersive concerts',kind:'media',news:'The first immersive concerts sold out in minutes.'}
];
export const FORMATS={vinyl:'vinyl',cassette:'cassettes',cd:'CDs',mixtape:'mixtapes',download:'downloads',streaming:'streaming',immersive:'immersive shows'};
export const has=(state,id)=>{const t=TECH.find(x=>x.id===id);return !!t&&year(state)>=t.from;};
export const available=state=>TECH.filter(t=>year(state)>=t.from);
export const upcoming=state=>TECH.filter(t=>year(state)<t.from).sort((a,b)=>a.from-b.from);
// What arrives as this month opens: technology on its year's first month, and a new era on its first year.
export function arrivals(state){
  if(state.month===0||(state.startYear*12+state.month)%12!==0)return {tech:[],era:null};
  const y=year(state);
  return {tech:TECH.filter(t=>t.from===y&&t.news),era:ORDER.find(id=>TABLE[id].from===y)??null};
}
