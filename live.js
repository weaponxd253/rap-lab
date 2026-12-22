// Live performances (phase 7.7, docs/career-mode.md section 18): the venues, the ladder and the Underground.
// Slice 1: where a show happens. The crowd and the money still come from career.js (expectedCrowd, finishShow);
// this module says which room that crowd fills, who booked it, and what the next room takes.
import {effects} from './song-dna.js';
import {expectedCrowd,manager,managerShort,weekIndex} from './career.js';
import * as Ind from './industry.js';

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

// ---------- the stage (slice 4) ----------
// Where you stand in each room's stage art (1672×941): the mic's x, the stage floor under it, and how far away
// the stage is (the artist's scale). bg null is the Underground's own stage (assets/backgrounds/venue.webp).
// dj: DJ Echo behind the room's own DJ booth, to one side of you: x, the top edge of the booth's turntables (she's cut
// off there, so the room's decks are hers), and her scale. lights: the spotlights over the stage, more as the rooms grow.
// crowd: people across the front; rows: how many rows deep. smoke: a haze over the stage.
export const STAGES={
  community:{bg:'assets/venues/community-center.webp',micX:833,feetY:548,scale:.98,dj:{x:960,y:377,scale:.55},lights:['amber','red','blue'],crowd:11,rows:1,smoke:false},
  underground:{bg:null,micX:840,feetY:538,scale:1,dj:{x:962,y:385,scale:.55},lights:['purple','red','blue','purple'],crowd:14,rows:1,smoke:false},
  velvet:{bg:'assets/venues/nightclub.webp',micX:840,feetY:594,scale:.55,dj:{x:915,y:422,scale:.32},lights:['purple','blue','amber','purple','red'],crowd:15,rows:2,smoke:true},
  majestic:{bg:'assets/venues/theater.webp',micX:840,feetY:625,scale:.58,dj:{x:915,y:502,scale:.32},lights:['red','purple','amber','purple','red'],crowd:16,rows:2,smoke:true},
  meridian:{bg:'assets/venues/concert-hall.webp',micX:838,feetY:636,scale:.36,dj:{x:892,y:520,scale:.2},lights:['blue','red','white','red','blue','white'],crowd:17,rows:2,smoke:true},
  summit:{bg:'assets/venues/arena.webp',micX:836,feetY:560,scale:.32,dj:{x:880,y:506,scale:.18},lights:['purple','blue','amber','white','amber','blue','purple'],crowd:18,rows:3,smoke:true},
  stadium:{bg:'assets/venues/stadium.webp',micX:836,feetY:628,scale:.42,dj:{x:885,y:467,scale:.22},lights:['amber','purple','white','amber','white','purple','amber'],crowd:18,rows:3,smoke:true}
};
export const stageFor=(state,v=tonight(state))=>({id:v.id,...STAGES[v.id]});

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

// The Underground's regular acts: on its nights (nights.js), in the cypher circle and on the sign-up sheet.
export const ACTS=['Kode Dialect','The Bronze Poets','Lady Cypher','Static Crown'];
// What Reggie says on the way in, by how you stand with him.
export function reggieLine(state){
  const st=ensure(state),n=st.regulars,v=tonight(state);
  if(v.tier>FLOOR)return `You've outgrown my room. Go fill ${v.name}. Just don't forget whose stage you learned on.`;
  if(!n)return 'First time? Stage is through the lounge. Sound check\'s at eight. Don\'t be late, don\'t be loud before you\'re on.';
  if(n<5)return 'You again. Good. People are starting to ask who you are.';
  if(n<15)return 'The regulars know your name now. That\'s how it starts in here.';
  return 'Half this room comes for you now. I\'ve seen a lot of people walk through that door. Not many like this.';
}

// ---------- setlists (slice 2, section 18C) ----------
// Every recorded song carries three live numbers, 0–100:
//   familiarity: how well you know it live. Each show it's in adds FAM_SHOW, each rehearsal FAM_REHEARSE,
//     and it slips FAM_FADE a month while you leave it alone.
//   crowd: how well this crowd knows it, from its plays against your audience and how long it's been out.
//     An unreleased song is a surprise: nobody knows it yet.
//   energy: how hard it hits live, from the kind of song and its hook.
export const FAM_SHOW=12,FAM_REHEARSE=15,FAM_FADE=3;
export const PERFORMABLE=['recorded','scheduled','released'];
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
export const performable=state=>state.songs.filter(s=>PERFORMABLE.includes(s.status));
// The song's own record of the stage: {fam, at} (familiarity and the month it was last set).
function rec(song){return song.live??={fam:0,at:null,shows:0};}
export function familiarity(state,song){
  const r=song.live;if(!r||r.at==null)return 0;
  return Math.round(clamp(r.fam-FAM_FADE*Math.max(0,state.month-r.at)));
}
export function addFamiliarity(state,song,n){const r=rec(song),now=familiarity(state,song);r.fam=clamp(now+n);r.at=state.month;}
export function crowdKnows(state,song){
  if(song.status!=='released')return 0;
  const plays=Math.max(0,song.totalStreams??0),audience=Math.max(1000,state.fans*40);
  const reach=Math.log10(1+plays)/Math.log10(1+audience);
  const age=state.month-(song.releasedMonth??state.month),settle=age<1?.6:age<3?.8:age<6?.92:1;
  const party=song.live?.party!=null&&state.month-song.live.party<3?PARTY_KNOWS:0;   // a release party (nights.js)
  return Math.round(clamp(100*Math.min(1,reach)*settle+(song.breakout?15:0)+party));
}
export const PARTY_KNOWS=20;
export const TYPE_ENERGY={commercial:78,experimental:62,storytelling:48,lyrical:45,diss:82};
export function energy(song){
  const hook=(song.parts?.hook??song.quality??50);
  const dna=song.dna?effects(song,song.dna.attributes).live:0;   // a song made to move a room does (song-dna.js)
  return Math.round(clamp(.6*(TYPE_ENERGY[song.type]??TYPE_ENERGY.diss)+.4*hook+dna));
}
export function numbers(state,song){return {familiarity:familiarity(state,song),crowd:crowdKnows(state,song),energy:energy(song)};}
// How many songs tonight's set holds: a short set in small rooms, a full one at the top.
export function slots(state,v=tonight(state)){return v.tier<=2?4:v.tier===3?6:v.tier===4?8:10;}
export const MAX_SLOTS=10;   // the clipboard's lines

// The set: song ids in order. Songs that went away (or aren't recorded) drop out; the set never runs past the room.
export function setlist(state){
  const s=ensure(state),have=new Set(performable(state).map(x=>x.id));
  s.set=(s.set??[]).filter((id,i,a)=>have.has(id)&&a.indexOf(id)===i).slice(0,MAX_SLOTS);
  return s.set;
}
const songOf=(state,id)=>state.songs.find(x=>x.id===id);
export function setSongs(state){return setlist(state).slice(0,slots(state)).map(id=>songOf(state,id));}
export function addToSet(state,id){
  const set=setlist(state);
  if(!performable(state).some(x=>x.id===id))return 'Only recorded songs can go in the set.';
  if(set.includes(id))return 'Already in the set.';
  if(set.length>=slots(state))return `Tonight's set holds ${slots(state)} songs.`;
  set.push(id);return null;
}
export function removeFromSet(state,id){const s=ensure(state);s.set=setlist(state).filter(x=>x!==id);}
// Move a song to a new position (drag on the clipboard, or the arrows).
export function moveInSet(state,id,to){
  const set=setlist(state),i=set.indexOf(id);if(i<0)return;
  set.splice(i,1);set.splice(Math.max(0,Math.min(set.length,to)),0,id);
}
export function clearSet(state){ensure(state).set=[];}
// A sensible set from the catalogue: the best-known songs, a high-energy opener and the biggest song last.
export function suggest(state){
  const n=slots(state),pool=performable(state).map(s=>({s,...numbers(state,s)}));
  const pick=pool.sort((a,b)=>(b.crowd*.5+b.familiarity*.3+b.energy*.2)-(a.crowd*.5+a.familiarity*.3+a.energy*.2)).slice(0,n);
  if(!pick.length){ensure(state).set=[];return [];}
  const closer=pick.reduce((a,b)=>b.crowd+b.energy>a.crowd+a.energy?b:a);
  const rest=pick.filter(x=>x!==closer).sort((a,b)=>b.energy-a.energy);
  // Open hot, then alternate so no three slow songs sit together, and close with the big one.
  const opener=rest.shift(),middle=[];
  while(rest.length){middle.push(rest.pop());if(rest.length)middle.push(rest.shift());}
  ensure(state).set=[opener,...middle,closer].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).map(x=>x.s.id);
  return ensure(state).set;
}

// The crowd's energy through the set, song by song (the line on the clipboard). Starts at 50.
// A song lifts it by its energy and by how well they know it; three slow songs in a row lose the room.
export const SLOW=50;
export function energyLine(state,songs=setSongs(state)){
  let e=50,slow=0;const out=[];
  for(const s of songs){
    const n=numbers(state,s);
    slow=n.energy<SLOW?slow+1:0;
    e=clamp(e+(n.energy-55)*.35+(n.crowd-40)*.2+(n.familiarity-40)*.1-(slow>=3?12:0));
    out.push({id:s.id,title:s.title,energy:Math.round(e),slow:slow>=3,...n});
  }
  return out;
}
// What's good and bad about the set's shape, in words.
export function shapeNotes(state,line=energyLine(state)){
  const notes=[];if(!line.length)return notes;
  if(line[0].energy<50)notes.push('The opener is slow. The room starts cold.');
  if(line.some(x=>x.slow))notes.push('Three slow songs in a row. You\'ll lose them in the middle.');
  const best=line.reduce((a,b)=>b.crowd>a.crowd?b:a);
  if(line.length>2&&best!==line.at(-1)&&best.crowd>=40)notes.push(`"${best.title}" is the one they know best. Save it for last.`);
  const unknown=line.filter(x=>x.crowd<15).length;
  if(unknown>line.length/2)notes.push('Most of this set is new to them. A risk, and a chance.');
  if(line.some(x=>x.familiarity<25))notes.push('You don\'t know some of these live yet. Rehearse.');
  return notes;
}
// The set as one number, 0–1: what you know, what they know, and the shape (the end of the energy line).
// Preparation (a rehearsal this week or last) adds a little.
export function setScore(state){
  const line=energyLine(state);if(!line.length)return null;
  const avg=k=>line.reduce((n,x)=>n+x[k],0)/line.length;
  const shape=line.at(-1).energy/100-(line.some(x=>x.slow)?.1:0);
  return Math.round(clamp(.35*avg('familiarity')+.35*avg('crowd')+30*Math.max(0,shape)+(prepared(state)?6:0))*10)/1000;
}
// The set's effect on the night: none without a set (shows play as they always have);
// with one, the fans a show wins move from 90% (a weak set) to 110% (a strong one).
// A support slot won at a talent competition (nights.js): a quarter more fans at the next show.
// A song that became a fan favourite at a show before it was out (incidents.js) starts warm.
export const favourite=song=>song?.live?.favourite?1.15:1;
export const supportFactor=state=>state.live?.support?1.25:1;
export function setFactor(state){const s=setScore(state);return s==null?1:.9+.2*s;}

// ---------- rehearsal ----------
// One action: every song in tonight's set gets FAM_REHEARSE closer to second nature, and the next show this week
// or next counts as prepared.
export const REHEARSE_WEEKS=2;
export function rehearseBlocked(state){return setSongs(state).length?null:'Put songs in the set first.';}
export function prepared(state){const p=ensure(state).prep;return p!=null&&weekNow(state)-p<REHEARSE_WEEKS;}
const weekNow=state=>weekIndex(state);
export function rehearse(state){
  const why=rehearseBlocked(state);if(why)throw new Error(why);
  const songs=setSongs(state);
  for(const s of songs)addFamiliarity(state,s,FAM_REHEARSE);
  ensure(state).prep=weekNow(state);
  return {songs:songs.length};
}
// After a show: every song in the set was played live once more, and the preparation is used up.
export function afterShow(state,songs=setSongs(state)){
  for(const s of songs){addFamiliarity(state,s,FAM_SHOW);rec(s).shows++;}
  const s=ensure(state);s.prep=null;
  s.boost=0;s.support=false;   // an open mic's or cypher's confidence and a support slot are used up (nights.js)
  return songs.length;
}
