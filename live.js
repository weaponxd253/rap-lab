// Live performances (phase 7.7, docs/career-mode.md section 18): the venues, the ladder and the Underground.
// Slice 1: where a show happens. The crowd and the money still come from career.js (expectedCrowd, finishShow);
// this module says which room that crowd fills, who booked it, and what the next room takes.
import {expectedCrowd,manager,managerShort} from './career.js';
import * as Ind from './industry.js';
import * as V from './voice.js';

// The ladder. min–max is the room's size; the crowd you draw picks the room (venueFor), and who books for you
// sets how big a room you can get (ceiling). The numbers behind the crowd are the ones the game always used:
// 400 on your own, 1,200 with Julian and 2,500 with Voss (section 18B: the balance pass comes in slice 12).
export const VENUES=[
  {id:'community',tier:1,name:'the community center',label:'Community center',min:50,max:150,art:'assets/venues/community-center.webp',
    books:'You, or a friend',blurb:'Folding chairs, streamers and two turntables. Block parties and community nights.'},
  {id:'underground',tier:2,name:'the Underground',label:'The Underground',min:150,max:300,art:'assets/venues/underground-lounge.webp',
    books:'Reggie Knox',blurb:'The scene\'s home. Brick, a low stage and a crowd that knows the difference.'},
  {id:'velvet',tier:3,name:'the Velvet Room',label:'The Velvet Room',min:300,max:800,art:'assets/venues/nightclub.webp',
    books:'Marcus Vega, or a manager',blurb:'A real club: truss lights, balconies and a bar that pays the bills.'},
  {id:'majestic',tier:4,name:'the Majestic Theater',label:'The Majestic Theater',min:800,max:3000,art:'assets/venues/theater.webp',
    books:'Vega, Julian or Voss',blurb:'Gold leaf, red curtains and three balconies. People dress up.'},
  {id:'meridian',tier:5,name:'Meridian Hall',label:'Meridian Hall',min:3000,max:8000,art:'assets/venues/concert-hall.webp',
    books:'Curtis, Voss, or a label tour',blurb:'LED walls and a barricade. A production, not a gig.'},
  {id:'summit',tier:6,name:'the Summit Arena',label:'The Summit Arena',min:15000,max:25000,art:'assets/venues/arena.webp',
    books:'Curtis or a major label',blurb:'A runway into the crowd and twenty thousand phones in the air.'},
  {id:'stadium',tier:7,name:'Victory Field',label:'Victory Field',min:50000,max:90000,art:'assets/venues/stadium.webp',
    books:'Headliners only',blurb:'A stadium on a summer night. Very few ever get here.'}
];
export const venue=id=>VENUES.find(v=>v.id===id)??null;
// The rooms the regular show uses: the Underground is home, and the community center is for block parties (slice 5).
export const FLOOR=2;
// How many people you can draw on your own: Vega's early nights at the Velvet Room hold 400.
export const OWN_CEILING=400;
// How big a room whoever books for you can get. A manager's rooms are in career.js (MANAGERS).
export const ceiling=state=>manager(state)?.capacity??OWN_CEILING;
// The room a crowd of this size fills: the smallest from the Underground up that holds it.
export function venueFor(crowd){
  return VENUES.find(v=>v.tier>=FLOOR&&crowd<=v.max)??VENUES.at(-1);
}
// Tonight's room, for the crowd you'd draw now.
export const tonight=state=>venueFor(expectedCrowd(state));
// Who books tonight's room: Reggie at home, Vega or your manager above it.
export function booker(state,v=tonight(state)){
  if(v.tier<=FLOOR)return 'reggie-knox';
  return state.manager?.id??'marcus-vega';
}
// What the next room up takes, in words, or null at the top of what's built.
export function nextStep(state){
  const v=tonight(state),up=VENUES.find(x=>x.tier===v.tier+1);
  if(!up)return null;
  if(up.min>=ceiling(state))return {venue:up,text:manager(state)?`${managerShort(state)} can't get you a room that big yet.`:`Bigger rooms need someone to book them: a manager, or a promoter who trusts you.`};
  return {venue:up,text:`Draw more than ${v.max.toLocaleString('en-US')} people and ${up.name} is yours.`};
}
// The ladder as the player sees it: each room, whether you've played it, and where you are.
export function ladder(state){
  const now=tonight(state),played=ensure(state).played;
  return VENUES.map(v=>({...v,current:v.id===now.id,played:!!played[v.id],best:played[v.id]?.best??0}));
}

// ---------- state ----------
// {played:{venueId:{shows,best,first}}, regulars:n (shows at the Underground)}
export function ensure(state){
  state.live??={played:{},regulars:0};
  state.live.played??={};state.live.regulars??=0;
  return state.live;
}
// After a show: remember the room, and the Underground's people remember you.
// Returns the room, and the person who met you there for the first time, if any.
export function onShow(state,crowd,grade){
  const s=ensure(state),v=venueFor(crowd),p=s.played[v.id]??={shows:0,best:0,first:state.month};
  p.shows++;p.best=Math.max(p.best,crowd);
  let met=null;
  if(v.id==='underground')s.regulars++;
  // The Underground's people are there from your first night; Vega meets you the first time you outgrow Reggie's room.
  for(const id of v.tier<=FLOOR?HOUSE:['marcus-vega'])if(!Ind.ensure(state).known.includes(id)){Ind.know(state,id);met??=id;}
  // Reggie (or Vega) remembers how the night went. Small steps: a room's word is earned over many shows.
  const host=v.tier<=FLOOR?'reggie-knox':'marcus-vega',good='SA'.includes(grade),bad='D'===grade;
  if(good||bad)Ind.change(state,host,good?{trust:1,respect:2}:{respect:-2},good?`A ${grade} night at ${v.name}.`:`A rough night at ${v.name}.`);
  return {venue:v,met};
}
// Walking in: the house knows your face from the first visit.
export function visit(state){for(const id of HOUSE)Ind.know(state,id);}
// The Underground's house: Reggie owns it, DJ Echo plays it and MC Showtime hosts it.
export const HOUSE=['reggie-knox','dj-echo','mc-showtime'];

// ---------- the Underground ----------
// Four rooms (section 18B). Slice 1 shows them; the setlist comes to the green room in slice 2.
export const ROOMS=[
  {id:'outside',label:'Outside',art:'assets/venues/underground-exterior.webp'},
  {id:'lounge',label:'The lounge',art:'assets/venues/underground-lounge.webp'},
  {id:'office',label:'Ticket office',art:'assets/venues/underground-entrance.webp'},
  {id:'green',label:'Green room',art:'assets/venues/underground-green-room.webp'}
];
// The staff's faces (the 4×2 atlas): extras in show events and, later, the touring crew.
export const STAFF=['Security','Ticket attendant','Sound engineer','Journalist','Stage manager','Photographer','Merch seller','Lighting technician'];
export const STAFF_ART='assets/live/staff.webp';
export const staffPosition=i=>`${(i%4)*100/3}% ${Math.floor(i/4)*100}%`;

// The acts on the posters in the entrance, and the kinds of night the Underground puts on.
export const ACTS=['Kode Dialect','The Bronze Poets','Lady Cypher','Static Crown'];
const NIGHTS=['Open mic','Showcase','Beat cypher','Headline night'];
// The month's nights at the Underground, the same all month: four posters with dates and who's on.
export function nights(state){
  const r=V.seeded(`nights:${state.artistId??''}:${state.month}`),acts=[...ACTS].sort(()=>r()-.5);
  return [0,1,2,3].map(w=>({week:w+1,kind:NIGHTS[(w+Math.floor(r()*4))%4],act:acts[w]}));
}
// What Reggie says on the way in, by how you stand with him.
export function reggieLine(state){
  const st=ensure(state),n=st.regulars,v=tonight(state);
  if(v.tier>FLOOR)return `You've outgrown my room. Go fill ${v.name}. Just don't forget whose stage you learned on.`;
  if(!n)return 'First time? Stage is through the lounge. Sound check\'s at eight. Don\'t be late, don\'t be loud before you\'re on.';
  if(n<5)return 'You again. Good. People are starting to ask who you are.';
  if(n<15)return 'The regulars know your name now. That\'s how it starts in here.';
  return 'Half this room comes for you now. I\'ve seen a lot of people walk through that door. Not many like this.';
}
