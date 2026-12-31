// Career mode rules, step 1: monthly turns, songs, shows and a legacy score at retirement.
// Pure functions on a plain JSON state, so careers can be saved, tested and simulated without a browser.
import {ERAS} from './model.js';
import {quickLevel} from './take-rules.js';
import {skill,rating,recipeScore,GRADES,PLAY_WEIGHT,RATING_WEIGHT} from './freestyle.js';
import * as B from './beats.js';
import * as M from './mixing.js';
import * as Rel from './release.js';
import * as Audience from './audience.js';
import * as E from './era.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Merch from './merch.js';
import * as House from './house.js';
import * as Hold from './holdings.js';
import * as Disputes from './disputes.js';
import * as Standing from './standing.js';
import * as Spon from './sponsors.js';
import * as Feed from './feed.js';
import * as Camp from './campaigns.js';
import * as Charts from './charts.js';
import * as Seasons from './seasons.js';
import * as Tech from './tech.js';
import * as Comms from './comms.js';
import * as Print from './print.js';
import {label as LabelsOf,execOf as execOfLabel} from './labels.js';
import * as Money from './money.js';
import * as Pol from './politics.js';
import * as Egos from './egos.js';
import * as Live from './live.js';
import * as Production from './production.js';
import * as SongDrafts from './song-drafts.js';
import * as Music from './music-world.js';
import * as Art from './artistry.js';
import * as Arc from './career-arc.js';
import * as Profile from './legacy-profile.js';
import * as Dialogue from './dialogue.js';
import * as Replies from './replies.js';
import {DIFFICULTIES,DEFAULT as NORMAL,level} from './difficulty.js';
import {projectType} from './artistry-data.js';
import * as Books from './finance.js';
import * as Week from './week.js';
import * as Living from './living.js';
import * as Shops from './shops.js';
import * as Fashion from './fashion.js';
import * as Rights from './rights.js';
import * as Writers from './writers.js';
import * as Auth from './authenticity.js';
import * as Scandal from './scandal.js';
import * as Pen from './pen.js';
import * as Team from './team.js';
import {runsOwn,clause,costsOffTop,DEAL_TYPES,CAMPAIGN_MONTHS,advanceLeft} from './deal-types.js';

// Time moves in weeks, four to a month (docs/career-mode.md 16K). Money, streams and reports stay monthly.
export const WEEKS_PER_MONTH=4;
export const ACTIONS_PER_WEEK=7;
// What each activity costs in actions. Looking at messages, charts and news is free.
export const ACTION_COST={write:1,beat:1,record:2,mix:1,release:1,perform:2,interview:1,negotiate:1,rest:1,rehearse:1,night:1,tour:2,merch:1,promo:1,label:1,invest:1,move:1,appointment:1,fashionweek:2,design:2};
export const actionCost=action=>ACTION_COST[action]??1;
export const WEEK_RECOVERY=45;   // energy back at the end of every week, without spending an action on it
export const RETIRE_AFTER_MONTHS=36;
export const START_CASH=1500;
export const LIVING_COST=150;  // still living at home
export const HOME_RECORDING_COST=75;
export const PAYOUT_PER_STREAM=.0035;  // independent, after the distributor's cut
export const GROSS_PER_STREAM=.004;    // what a stream earns before anyone's cut; a deal's royalty is a share of this
export const MASTERS_VALUE_PER_STREAM=.003;  // catalogue value of a stream on a master you own, for the legacy
export const VENUE_CAPACITY=400;      // the most you draw on your own (live.js OWN_CEILING: Vega's early nights)
export const BOOKED_CAPACITY=1200;    // the rooms a manager can book
export const PRO_SESSION_COST=1000;    // a day in the pro studio, before Business IQ
export const ELITE_SESSION_COST=3000;  // a day in the elite studio
export const MANAGER_CUT=.15;          // Julian's share of streaming and show money
// The two managers (phase 7.6 slice 8): Julian takes what he says. Voss gets you into bigger rooms, agrees to 20%
// and takes 24%; the difference is in state.manager.skimmed, for whoever reads the statements (politics.js).
export const MANAGERS={'julian-hale':{short:'Julian',cut:MANAGER_CUT,take:MANAGER_CUT,capacity:1200,fill:1.25},'ray-voss':{short:'Voss',cut:.2,take:.24,capacity:2500,fill:1.4}};
export const manager=state=>state.manager?MANAGERS[state.manager.id]??MANAGERS['julian-hale']:null;
export const managerShort=state=>manager(state)?.short??'Your manager';
// A manager's share of some income: what they take, and what of it you never agreed to.
function managerTake(state,income){const m=manager(state);if(!m)return 0;const cut=Math.round(income*m.take),extra=Math.round(income*(m.take-m.cut));state.manager.earned+=cut;if(extra)state.manager.skimmed=(state.manager.skimmed??0)+extra;return cut;}
export const BROKE_MONTHS_LIMIT=6;
export const brokeLimit=state=>level(state).broke;
export const livingCost=state=>Arc.upkeep(state)+Living.monthlyCost(state);   // plus the rent or the bills of a home of your own (living.js)
export const ENERGY={write:20,beat:0,record:25,mix:10,release:10,perform:30,interview:15,negotiate:5,rest:-30,rehearse:10,night:15,tour:20,merch:5,promo:10,label:5,invest:5,move:10,appointment:5,fashionweek:20,design:15};

// Attribute recipes from docs/career-mode.md.
export const SONG_TYPES={
  commercial:{label:'Commercial',recipe:{hitmaking:.4,flow:.2,delivery:.2,versatility:.2},critic:-6,breakout:1.6,loyalty:0,blurb:'Hooks first. Built for reach.'},
  lyrical:{label:'Lyrical',recipe:{lyricism:.35,wordplay:.25,storytelling:.25,technical:.15},critic:8,breakout:.4,loyalty:2,blurb:'Bars first. Built for respect.'},
  storytelling:{label:'Storytelling',recipe:{storytelling:.45,lyricism:.2,delivery:.2,versatility:.15},critic:10,breakout:.5,loyalty:3,blurb:'Your life, in order. Built to last.'},
  experimental:{label:'Experimental',recipe:{creativity:.45,versatility:.3,flow:.25},critic:4,breakout:1,loyalty:1,blurb:'A swing. Could land anywhere.',variance:.2}
};
// Diss tracks are written against a rival with a strategy (rivals.js), so their recipe comes from the strategy.
export const DISS_TYPE={label:'Diss track',critic:0,breakout:.8,loyalty:1,blurb:'Aimed at someone.'};
export const songType=song=>SONG_TYPES[song.type]??DISS_TYPE;
// A quick record: the level your ratings give, give or take, with nobody at the pad.
export const quickStrength=build=>Math.round(100*quickLevel(strength(build,RECORD_RECIPE)/100));
const quickTake=(build,random)=>clamp(quickLevel(Object.entries(RECORD_RECIPE).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0))+normal(random)*.12,0,1);
export const RECORD_RECIPE={flow:.35,delivery:.35,technical:.3};
export const SHOW_RECIPE={stage:.5,delivery:.3,freestyle:.2};
// How far an independent release travels, and how easily it goes viral, by era.
// market: how many potential listeners there are, so growth slows as you approach it.
// Era rules come from the era engine, by the current year (era.js). ERA_RULES is the starting-era table, kept for old callers.
export {ERA_RULES} from './era.js';
// What you set out to do, scored on the six kinds of greatness (legacy-profile.js).
export const AMBITIONS={
  balanced:{label:'Balanced',weights:{commercial:.2,acclaim:.2,influence:.15,originality:.1,financial:.15,longevity:.2},blurb:'A bit of everything.'},
  superstar:{label:'Superstar',weights:{commercial:.6,financial:.2,longevity:.2},blurb:'Everyone knows your name.'},
  goat:{label:'Greatest of all time',weights:{acclaim:.3,influence:.3,originality:.2,longevity:.2},blurb:'The culture ranks you first.'},
  mogul:{label:'Mogul',weights:{business:.55,financial:.25,commercial:.1,longevity:.1},blurb:'Get paid, and own it.'},
  underground:{label:'Underground king',weights:{acclaim:.45,longevity:.3,influence:.25},blurb:'Respected, loyal, uncompromised.'}
};
export {GREATNESS as TIERS} from './legacy-profile.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function normal(random){let u=0,v=0;while(!u)u=random();while(!v)v=random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function roll(build,recipe,random,variance=.12,level=n=>n){
  const score=Object.entries(recipe).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0);
  return clamp(level(score)+normal(random)*variance,0,1);
}
const TITLE_A=['Midnight','Concrete','Velvet','Paper','Golden','Northside','Broken','Quiet','Electric','Rooftop','Last','Cold','Borrowed','Neon','Heavy'];
const TITLE_B=['Ledger','Signals','Prayers','Weather','Gospel','Static','Letters','Crowns','Summer','Promises','Mirrors','Avenue','Chapter','Engines','Season'];
function title(random){return `${TITLE_A[Math.floor(random()*TITLE_A.length)]} ${TITLE_B[Math.floor(random()*TITLE_B.length)]}`;}

export function startCareer(build,{ambition='balanced',artistId='draft',startYear=null,difficulty=NORMAL}={}){
  const era=ERAS.find(e=>e.id===build.era)??ERAS[4];
  const firstYear=startYear??build.startYear??era.year;
  if(!Number.isInteger(firstYear)||firstYear<1984||firstYear>2099)throw new Error('Choose a starting year from 1984 to 2099.');
  const state={version:1,artistId,build:structuredClone(build),ambition:AMBITIONS[ambition]?ambition:'balanced',difficulty:DIFFICULTIES[difficulty]?difficulty:NORMAL,startYear:firstYear,month:0,
    fans:0,hype:5,respect:10,loyalty:40,cash:DIFFICULTIES[difficulty]?.cash??START_CASH,energy:100,week:0,actionsLeft:ACTIONS_PER_WEEK,showsThisMonth:0,monthsBroke:0,nextSongId:1,
    songs:[],log:[],pendingShow:false,ended:null,legacy:null,
    stats:{peakFans:0,peakRespect:10,lifetimeStreams:0,earnings:0,releases:0,shows:0,breakouts:0,releaseYears:[],bestGrade:null}};
  addLog(state,`Day one. ${build.name.trim()||'THE UNKNOWN'} sets up in a bedroom studio in ${build.scene.includes('/')?'the city':build.scene}, ${firstYear}.`,'info');
  Seasons.ensure(state);Tech.ensure(state);
  state.build.era=E.eraOf(firstYear);
  Music.ensure(state);Arc.ensure(state);Books.ensure(state);
  return state;
}
export const weekOf=state=>state.week??0;
// Saves from before weekly turns: the month starts at its first week with a fresh week of actions,
// and released songs remember their week.
export function ensureWeeks(state){
  if(state.week!=null)return false;
  state.week=0;state.actionsLeft=ACTIONS_PER_WEEK;state.showsThisMonth=0;
  for(const s of state.songs??[])if(s.status==='released'&&s.releasedMonth!=null)s.releasedWeek=s.releasedMonth*WEEKS_PER_MONTH;
  return true;
}
// Weeks since the career began: four to a month.
export const weekIndex=state=>state.month*WEEKS_PER_MONTH+weekOf(state);
export const weekLabel=state=>`Week ${weekOf(state)+1} of ${WEEKS_PER_MONTH}`;
export const lastWeek=state=>weekOf(state)>=WEEKS_PER_MONTH-1;
export function dateLabel(state){const d=new Date(Date.UTC(state.startYear,state.month,1));return d.toLocaleString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});}
export function age(state){return 18+Math.floor(state.month/12);}
// Respect is hard to earn at the top: gains shrink as it rises. Losses land in full.
export function changeRespect(state,n){state.respect=clamp(state.respect+(n>0?n*(1-state.respect/110):n),0,100);}
export function addLog(state,text,tone='info'){state.log.unshift({month:state.month,text,tone});state.log.length=Math.min(state.log.length,80);}
// Moments the state wouldn't otherwise keep, for storytelling songs (story.js).
export function milestone(state,kind,data={}){(state.milestones??=[]).push({kind,month:state.month,...data});if(state.milestones.length>40)state.milestones.splice(1,1);}

// How good you are at business: your Business IQ, or a manager's if you have one and he's better.
export function bizSkill(state){return Math.max(skill(rating(state.build,'business')),state.manager?.7:0);}
// Business IQ (or Julian) gets a better price on studio time and marketing: up to 30% off.
export const discounted=(state,n,step=50)=>Math.round(n*level(state).cost*(1-.3*bizSkill(state))/step)*step;
// Prices grow with you: a bigger artist needs a bigger studio, a bigger campaign. 1× up to 100K fans, about 16× at 10M.
export const stature=state=>Math.max(1,(state.fans/1e5)**.6);
export const proSessionCost=state=>discounted(state,PRO_SESSION_COST*stature(state)**.8);
// The label's studio, or one you can book yourself.
export const labelStudio=state=>state.deal?.studio==='pro';

// ---------- where you record ----------
// Each room sets a soft ceiling on a song's quality: above it, every point counts for a third (docs/career-mode.md, section 14).
export const ROOMS={
  home:{label:'Bedroom studio',short:'at home',ceiling:75,art:'bedroom'},
  local:{label:'Otis\'s studio',short:'at Otis\'s',ceiling:92,art:'booth'},
  pro:{label:'Pro studio',short:'in the pro studio',ceiling:97,art:'booth'},
  elite:{label:'Elite studio',short:'in the elite studio',ceiling:100,art:'booth-elite'}
};
export const LOCAL_SESSION_COST=200;
export const ELITE_LABELS=['sterling','crown','crossline','iron-crown','dynasty-cash'];
// Home equipment, bought from the laptop. Each step lifts the bedroom ceiling, from 75 up to 85.
export const GEAR=[
  {id:'interface',label:'Audio interface',cost:300,step:1,blurb:'Clean signal in. No more hiss.'},
  {id:'headphones',label:'Studio headphones',cost:350,step:1,blurb:'Hear what you\'re actually saying.'},
  {id:'mic',label:'Condenser microphone',cost:900,step:2,blurb:'The single biggest jump from a bedroom sound.'},
  {id:'treatment',label:'Acoustic treatment',cost:1200,step:2,blurb:'Foam and bass traps. The room stops talking back.'},
  {id:'monitors',label:'Studio monitors',cost:1800,step:2,blurb:'Flat speakers. Mixes that travel.'},
  {id:'software',label:'Production software',cost:2500,step:2,blurb:'A real session, plugins and all.',computer:true}
];
export const homeCeiling=state=>ROOMS.home.ceiling+GEAR.filter(g=>(state.gear??[]).includes(g.id)).reduce((n,g)=>n+g.step,0);
export function gearBlocked(state,id){const g=GEAR.find(x=>x.id===id);if(!g)return 'Unknown gear.';if((state.gear??[]).includes(id))return 'You have it.';if(g.computer&&!Tech.computer(state))return 'Needs a computer.';return state.cash<discounted(state,g.cost)?`It costs $${discounted(state,g.cost).toLocaleString('en-US')}.`:null;}
export function buyGear(state,id){
  const why=gearBlocked(state,id);if(why)throw new Error(why);
  const g=GEAR.find(x=>x.id===id),cost=discounted(state,g.cost);Books.post(state,-cost,'equipment',g.label);(state.gear??=[]).push(id);(state.stats.gear??=0);state.stats.gear+=cost;
  addLog(state,`Bought ${g.label.toLowerCase()} for $${cost.toLocaleString('en-US')}. Home recordings now top out around ${homeCeiling(state)}.`,'good');
  return g;
}
// Signed to a label with its own studio: the label books the room. The majors and the boutique labels book an elite one.
export const labelRoom=state=>labelStudio(state)?(ELITE_LABELS.includes(state.deal.label)?'elite':'pro'):null;
export const roomCeiling=(state,room)=>room==='home'?homeCeiling(state):ROOMS[room].ceiling;
export const eliteSessionCost=state=>discounted(state,ELITE_SESSION_COST*stature(state)**.8,250);
export function roomCost(state,room){
  if(labelRoom(state)===room)return 0;
  return Math.round((room==='home'?HOME_RECORDING_COST:room==='local'?discounted(state,LOCAL_SESSION_COST):room==='pro'?proSessionCost(state):eliteSessionCost(state))*Hold.roomPrice(state,room));   // your own studio costs you less, or nothing
}
// The rooms you could record in, best last.
export function rooms(state){const l=labelRoom(state);return l?[l]:['home','local','pro','elite'];}
// Why you can't record this song in this room, or null.
export function roomBlocked(state,songId,room){
  if(!ROOMS[room])return 'Pick a room.';
  const lyrics=SongDrafts.recordingBlocked(state,state.songs.find(s=>s.id===songId));if(lyrics)return lyrics;
  const l=labelRoom(state);if(l&&room!==l)return 'Your label books the studio.';
  const why=blocked(state,'record',songId);if(why&&!/^Recording costs/.test(why))return why;
  if(room==='elite'&&!l&&!Hold.elite(state)&&state.fans<1e5&&state.respect<50)return 'The elite studio books stars: 100K fans or 50 respect.';
  const cost=roomCost(state,room);return cost&&state.cash<cost?`${room==='home'?'Recording':'A session'} costs $${cost.toLocaleString('en-US')}.`:null;
}
const softCeiling=(raw,ceiling)=>raw<=ceiling?raw:ceiling+(raw-ceiling)/3;

// Why an action can't be taken right now, or null if it can.
export function blocked(state,action,songId){
  if(state.ended)return 'This career has ended.';
  if(state.pendingShow)return 'Finish the show first.';
  if(state.pendingInterview)return 'Finish the interview first.';
  if(state.pendingBattle)return 'Finish the battle first.';
  if(state.pendingShowcase)return 'Finish the showcase first.';
  if(state.pendingNight)return 'Finish the night first.';
  if(state.pendingTake)return 'Finish the recording session first.';
  // On tour (tour.js): you can write on the bus, but the studio, releases and shows at home wait.
  if(state.tour?.status==='road'&&weekIndex(state)>=state.tour.start&&['record','release','perform','night','rehearse','mix'].includes(action))return 'You\'re on tour. No studio, releases or shows at home until you\'re back.';
  if(state.actionsLeft<=0)return 'No actions left this week. End the week to start fresh.';
  if(state.actionsLeft<actionCost(action))return `Not enough actions: needs ${actionCost(action)}, you have ${state.actionsLeft}. End the week to start fresh.`;
  if(action!=='rest'&&state.energy<ENERGY[action])return `Not enough energy: needs ${ENERGY[action]}, you have ${Math.round(state.energy)}. Rest at the bed first.`;
  if(action==='rest'&&state.energy>=100)return 'Already fully rested (100 energy).';
  if(action==='release'&&Disputes.frozen(state)&&state.songs.find(s=>s.id===songId)?.type!=='diss')return Disputes.frozenWhy(state);
  if((action==='record'||action==='release')&&songId!==undefined){
    const song=state.songs.find(s=>s.id===songId);
    if(!song)return 'Pick a song.';
    if(action==='record'&&song.status!=='written')return 'Already recorded.';
    if(action==='record'&&!labelStudio(state)&&state.cash<HOME_RECORDING_COST)return `Recording costs $${HOME_RECORDING_COST}.`;
    if(action==='release'&&song.status!=='recorded')return 'Record it first.';
  }
  return null;
}
export function spend(state,action){
  const reason=blocked(state,action,arguments[2]);if(reason)throw new Error(reason);
  state.actionsLeft-=actionCost(action);state.energy=clamp(state.energy-ENERGY[action],0,100);Arc.onAction(state,action);Week.note(state,action,arguments[2]);
}

export function write(state,type,random=Math.random,{direction=null}={}){
  const t=SONG_TYPES[type];if(!t)throw new Error('Unknown song type');
  if(direction&&!Art.directionsFor(type).some(d=>d.id===direction))throw new Error('Choose a direction that fits this song.');
  spend(state,'write');
  const song=draft(state,type,t.recipe,random,{variance:t.variance,...(direction?{direction}:{})}),pen=song.pen;
  SongDrafts.attachAssistedLyrics(state,song);
  addLog(state,`Wrote "${song.title}" (${t.label.toLowerCase()}). ${pen>.75?'This one feels special.':pen>.5?'Solid draft.':'Rough, but it is a start.'}`,pen>.75?'good':'info');
  return song;
}
// A new written song: the pen roll against the recipe. extra fields (a diss track's target...) are kept on the song.
export function draft(state,type,recipe,random=Math.random,{variance,...extra}={}){
  const pen=roll(state.build,recipe,random,variance,quickLevel);
  const song={id:state.nextSongId++,title:extra.title??title(random),type,pen,quality:null,critic:null,status:'written',writtenMonth:state.month,monthlyStreams:0,totalStreams:0,decay:0,breakout:false,musicIntent:state.musicWorld?.identity?{...state.musicWorld.identity}:null,...extra};
  state.songs.push(song);
  return song;
}
// Why you can't book the pro studio yourself for this song, or null.
export function sessionBlocked(state,songId){return labelStudio(state)?'Your label books the studio.':roomBlocked(state,songId,'pro');}
// Recording, step one: pick the room and the beat, pay, and spend the action. The take comes after (takes.js, or a quick roll).
// booked: the old way to ask for the pro studio. Signed to a label with its own studio, it's always the label's room.
export function startRecord(state,songId,{booked=false,beat=null,room=null}={}){
  room=labelRoom(state)??(booked?'pro':room??'home');
  const song=state.songs.find(s=>s.id===songId);
  const draftWhy=SongDrafts.recordingBlocked(state,song);if(draftWhy)throw new Error(draftWhy);
  if(beat==null&&song?.instrumental)beat=song.instrumental.id;
  if(!B.find(state,beat,song?.type))throw new Error('You don\'t have that beat.');
  const why=roomBlocked(state,songId,room);if(why)throw new Error(why);
  state.actionsLeft-=actionCost('record');state.energy=clamp(state.energy-ENERGY.record,0,100);Arc.onAction(state,'record');Week.note(state,'record',songId);
  const cost=roomCost(state,room);
  // Signed: the label books its studio and adds the cost to what you owe. Independent: you pay the room.
  if(labelRoom(state)&&clause(state.deal,'recoup')!=='advance')payLater(state.deal,state.deal.recording);
  else{Books.post(state,-cost,'studio',`Recording "${song.title}" ${ROOMS[room].short}`);if(room!=='home'){(state.stats.studio??=0);state.stats.studio+=cost;}}
  return {song,room,beat,cost};
}
// How far a take can go on this beat: a beat that fits you lets you reach further.
export const takeCeiling=(state,beat,type)=>.75+.25*B.compatibility(state.build,B.find(state,beat,type)??B.house(type));
// ---------- a song's five parts ----------
// Lyrics and Hook come from the notebook (a quick write's pen counts for both), Delivery from the take, Production from the
// beat and Mix from the console or an engineer. Quality is their blend by song type, under the room's soft ceiling.
export const PART_WEIGHTS={
  lyrical:{lyrics:.4,hook:.1,delivery:.2,production:.15,mix:.15},
  commercial:{lyrics:.1,hook:.4,delivery:.15,production:.25,mix:.1},
  experimental:{lyrics:.25,hook:.2,delivery:.15,production:.25,mix:.15},
  diss:{lyrics:.45,hook:.1,delivery:.25,production:.1,mix:.1},
  storytelling:{lyrics:.45,hook:.1,delivery:.2,production:.15,mix:.1}
};
export const PART_LABEL={lyrics:'Lyrics',hook:'Hook',delivery:'Delivery',production:'Production',mix:'Mix'};
// Every part, 0–100. Songs from older saves fall back on their single quality.
export function songParts(song){
  const p=song.parts??{},q=song.quality??Math.round(100*(song.pen??.5)),pen=song.pen!=null?Math.round(100*song.pen):q;
  return {lyrics:p.lyrics??pen,hook:p.hook??pen,delivery:p.delivery??q,production:p.production??q,mix:p.mix??q};
}
export function songQuality(song){
  const p=songParts(song),w=PART_WEIGHTS[song.type]??PART_WEIGHTS.diss;
  return Math.round(softCeiling(Object.entries(w).reduce((n,[k,v])=>n+v*p[k],0),song.ceiling??100)+M.polish(song))-(song.worn??0);
}
// Recording, step two: the take (0–1) becomes the song's Delivery part, the room mixes it, and its soft ceiling caps the quality.
export function finishRecord(state,song,{take,room,beat,takes=0,session=null}){
  // What you and the producer already have between you is heard on the record; tonight counts toward the next one.
  const chemistry=Art.chemistryBonus(state,{beat:B.find(state,beat,song.type)}),prod=Math.round(clamp(B.use(state,song,beat)+chemistry,0,100));song.parts.production=prod;
  const delivery=Math.max(0,Math.min(take,takeCeiling(state,beat,song.type))),pen=Math.round(100*song.pen);
  song.parts={lyrics:pen,hook:pen,...(song.parts??{}),delivery:Math.round(100*delivery),mix:Math.round(100*M.roomMix(state,room))};
  song.mix={by:'room'};song.ceiling=roomCeiling(state,room);song.status='recorded';song.room=room;
  SongDrafts.onRecorded(state,song);
  song.worn=Arc.worn(state);song.quality=songQuality(song);
  song.musicReception=Music.evaluate(state,song);
  Egos.onRecorded(state,song);Art.onRecorded(state,song,{takes});Dialogue.onRecorded(state,song,{session});if(song.beat?.producer&&song.beat.id!=='house')Replies.did(state,'song',song.beat.producer);
  if(room==='pro'||room==='elite')song.studio=room;
  addLog(state,`Recorded "${song.title}" on "${song.beat.name}" ${labelRoom(state)?'in the label\'s studio':ROOMS[room].short}. Delivery ${song.parts.delivery}, production ${prod}, quality ${song.quality}.`,song.quality>=70?'good':'info');
  return song;
}
// Quick record: one click, the take rolls around your recording strength (about a 60% session in the booth).
export function record(state,songId,random=Math.random,options={}){
  const {song,room,beat}=startRecord(state,songId,options);
  return finishRecord(state,song,{take:quickTake(state.build,random),room,beat});
}
// Critics read mostly the lyrics, plus originality: an experimental song, or an experimental beat.
// What the critics expect from you by now. The higher you stand, the better a record has to be to lift you further.
export const expected=state=>34+state.respect*.53;
export const CRITIC_HIGH=88;
export function criticScore(song,random){
  const t=songType(song),p=songParts(song),original=song.beat?.style==='experimental'?3:0;
  const said=.5*song.quality+.5*p.lyrics+t.critic+(song.authentic??0)+original+normal(random)*6;
  // Praise gets harder to come by near the top, so a perfect review stays an event.
  return Math.round(clamp(said>CRITIC_HIGH?CRITIC_HIGH+(said-CRITIC_HIGH)*.5:said,0,100));
}
// scheduled: announced last month (release.js), so the action was already spent.
export function release(state,songId,random=Math.random,{scheduled=false}={}){
  if(!scheduled)spend(state,'release',songId);
  const song=state.songs.find(s=>s.id===songId),t=songType(song);
  // Critics compare the song with what they now expect from you.
  song.critic=Math.round(clamp(criticScore(song,random)+Rel.criticBonus(state,song)+Camp.critic(state)+(state.rolling?.critic??0)+Art.launchEffects(state,song).critic+Arc.critics(state)+Auth.critic(state,song.type),0,100));Auth.onRelease(state,song);Scandal.onRelease(state,song);
  // A release crowded by others gets less of the critics' attention too.
  const att=attention(state),expectation=expected(state),respectChange=clamp((song.critic-expectation)/8,-6,8)*att;
  changeRespect(state,respectChange);
  song.releasedWeek=weekIndex(state);
  recoupPush(state,launch(state,song,random,{fans:att,discovery:att,odds:att}));Camp.spend(state,song.title,[song]);B.afterRelease(state,song,random);Rel.onRelease(state,song);
  state.hype=clamp(state.hype+song.quality/100*15*att,0,100);state.loyalty=clamp(state.loyalty+Arc.bond(state,(t.loyalty+loyaltyPull(song))*att),0,100);
  Art.onReleased(state,song,{share:att});Arc.onRelease(state,song,{share:att});Dialogue.onReleased(state,song);Replies.did(state,'release');if(song.feature)Replies.did(state,'feature',song.feature.id);
  if(state.deal?.commit.unit==='single')state.deal.delivered++;
  countRelease(state);
  addLog(state,song.breakout?`"${song.title}" is blowing up. It's everywhere.`:`Released "${song.title}". Critics: ${song.critic}. Respect ${respectChange>=0?'+':''}${respectChange.toFixed(1)}.`,song.breakout||respectChange>2?'good':respectChange<-2?'bad':'info');
  Rel.afterRelease(state,song);
  return song;
}
// What the label spends and wants back: out of your share, or in a joint venture out of the shared money before the split.
export function payLater(d,n){if(costsOffTop(d))d.pot=(d.pot??0)+n;else d.balance+=n;}
// With recoupable marketing in the contract, half of a marketing budget goes on what you owe twice a year. In a partnership you pay your half
// yourself; what you don't have, they cover and take back.
function recoupPush(state,push){
  const d=state.deal,partner=DEAL_TYPES[d?.type]?.halfMarketing;if(!push||!d?.marketing||!(partner||clause(d,'recoup')==='all'||d.traps.includes('recoupMarketing')))return;
  // One bill for the season, however many records you put out in it. Charged per release, a busy artist could never clear it.
  if(d.billed!=null&&state.month-d.billed<CAMPAIGN_MONTHS)return;d.billed=state.month;const half=Math.round(d.marketing/2);
  if(partner){const now=Math.min(half,Math.max(0,Math.round(state.cash)));if(now)Books.post(state,-now,'marketing','Your half of the campaign');d.balance+=half-now;}
  else payLater(d,half);
}
// Releases close together split the audience: each other song out in the last eight weeks takes a share.
export const ATTENTION_WINDOW=2*WEEKS_PER_MONTH;   // about the gap between singles in the real business
export function attention(state){
  const now=weekIndex(state),recent=state.songs.filter(s=>s.status==='released'&&now-(s.releasedWeek??s.releasedMonth*WEEKS_PER_MONTH)<ATTENTION_WINDOW).length;
  return 1/(1+recent);
}
function countRelease(state){state.stats.releases++;const year=Math.floor(state.month/12);if(!state.stats.releaseYears.includes(year))state.stats.releaseYears.push(year);}
// A song's first month out: fan streams, new listeners, the label's push and a chance to break out.
// share scales both for tracks on an album, which split attention; breakout:false skips the roll.
// What new listeners hear: half the song, half its hook and production.
const reach=(song,p)=>.5*song.quality+.3*p.hook+.2*p.production;
// Loyal fans stay for the words and the way you say them.
const loyaltyPull=song=>{const p=songParts(song);return clamp(((p.lyrics+p.delivery)/2-60)/20,-1,2);};
function launch(state,song,random,{fans:fanShare=1,discovery:discShare=1,breakout=true,odds=1,side=false}={}){
  const t=songType(song),era=E.rules(state),q=song.quality,p=songParts(song),art=Art.launchEffects(state,song);
  // First-month streams come from two places. Fans stream it, but only new listeners can become new fans.
  // New listeners hear the hook and the production first; fans hear the whole song.
  const quality=(q/70)**2,catchy=(reach(song,p)/70)**2;
  const live=state.rolling;   // a rollout's last day, or a surprise (rollout.js)
  const fanStreams=(live?.fans??1)*state.fans*state.loyalty/100*(.5+state.hype/100)*3*quality*fanShare*Arc.interest(state);
  // New listeners: local and playlist reach, plus word of mouth from your fans.
  let discovery=(2000*(1+state.hype/25)*era.reach+Audience.talkers(state.fans)*.25*(1+state.hype/50))*catchy*discShare;
  // A label's marketing budget puts the song in front of more people. Low creative control means they only push the commercial ones.
  const deal=side?null:state.deal,push=deal?marketingPush(deal,song):0;
  discovery*=Arc.reach(state)*House.reach(state)*Auth.reach(state,song.type);   // how fresh you still are to people, and how hard the industry is
  discovery*=Img.reception(state)*Feed.teaser(song)*Live.favourite(song)*Seasons.trendBoost(state,song);   // the quarter's trend   // the public's mood: ±12.5% at the extremes
  discovery*=Music.evaluate(state,song).commercialMultiplier*art.reach;   // what the song is, and whether it did what it set out to do
  if(deal){discovery*=1+push+(deal.reviewBoost??0);deal.reviewBoost=0;song.masters=deal.masters;song.label=deal.label;}
  // Independent (or distributed): a campaign you paid for, and a manager pitching playlists.
  if(side)Object.assign(song,{masters:'artist',label:null});
  if(runsOwn(deal)){const cp=Camp.push(state,song);discovery*=1+cp+(state.manager?.05:0);if(cp)song.campaignPush=cp;}
  if(live&&!side){discovery*=1+live.push;if(runsOwn(deal)&&live.push>0)song.campaignPush=live.push;}
  // A breakout puts the song in front of a huge new audience. Hitmaking drives the odds.
  const breakoutChance=breakout?skill(rating(state.build,'hitmaking'))**2*.05*t.breakout*era.virality*(reach(song,p)/80)*Camp.breakout(state,song)*(live?.breakout??1)*Arc.luck(state)*odds:0;
  if(random()<breakoutChance){discovery+=1e5*10**random()*era.virality*catchy;song.breakout=true;state.stats.breakouts++;state.hype=clamp(state.hype+20,0,100);}
  song.fanStreams=Math.round(fanStreams);song.discoveryStreams=Math.round(discovery);song.monthlyStreams=song.fanStreams+song.discoveryStreams;song.launchStreams=song.monthlyStreams;
  song.decay=.55+.3*q/100+art.decay;song.status='released';song.releasedMonth=state.month;
  Music.onRelease(state,song);Rights.onRelease(state,song);
  return push;
}

// ---------- albums ----------
export const ALBUM_MIN=6,ALBUM_MAX=12;
const ALBUM_WORDS=['Testament','Blueprint','Long Way Home','Rooftop Hymns','Paper Crowns','Night Shift','Ledger','Northside Gospel','The Waiting Room','Concrete Psalms','Signal Fire','Late Bloom'];
export function albumBlocked(state,songIds){
  const why=blocked(state,'release');if(why)return why;
  const songs=songIds.map(id=>state.songs.find(s=>s.id===id));
  if(songs.some(s=>!s||s.status!=='recorded'))return 'Pick recorded songs.';
  if(songs.length<ALBUM_MIN)return `An album needs at least ${ALBUM_MIN} songs.`;
  if(songs.length>ALBUM_MAX)return `No more than ${ALBUM_MAX} songs.`;
  return null;
}
// What critics will make of these songs together: the best tracks carry it, and a clear sound helps.
export function albumPreview(state,songIds){
  const songs=songIds.map(id=>state.songs.find(s=>s.id===id)).filter(Boolean);if(!songs.length)return null;
  const q=songs.map(s=>s.quality).sort((a,b)=>b-a),top=q.slice(0,Math.min(5,q.length)),avg=q.reduce((a,b)=>a+b,0)/q.length;
  const types=new Set(songs.map(s=>s.type)),main=Math.max(...[...types].map(t=>songs.filter(s=>s.type===t).length))/songs.length;
  const cohesion=main>=.75?4:main>=.5?1:-2,length=songs.length>=8&&songs.length<=10?2:0;
  return {quality:Math.round(.6*top.reduce((a,b)=>a+b,0)/top.length+.4*avg),cohesion,length,tracks:songs.length};
}
// Put out an album: one action, every track out at once. Fans stream the whole thing, critics review it as one,
// and a label counts it toward what you owe.
export function releaseAlbum(state,songIds,random=Math.random,title=null){
  const why=albumBlocked(state,songIds);if(why)throw new Error(why);
  const songs=songIds.map(id=>state.songs.find(s=>s.id===id)),p=albumPreview(state,songIds);
  Art.ensure(state);
  return putOut(state,songs,random,{title,critic:p.quality+p.cohesion+p.length,cohesion:Art.Album.evaluateSongs(state,songs),loyalty:3,decay:.06,reach:1,commit:true});
}
// Put out a project from the album studio: its order, its singles and how well it holds together all count (album-studio.js).
// paid: it was rolled out (rollout.js), and the release was paid for when the plan was made.
export function releaseProject(state,projectId,random=Math.random,{paid=false}={}){
  Art.ensure(state);const p=Art.Album.project(state,projectId);if(!p||p.status!=='draft')throw new Error('That project is gone.');
  const why=paid?Art.Album.contentBlocked(state,p):Art.Album.releaseBlocked(state,p);if(why)throw new Error(why);
  const type=projectType(p.type),report=Art.Album.evaluate(state,p),order=p.items.filter(i=>i.kind==='song').map(i=>state.songs.find(s=>s.id===i.songId)),q=albumPreview(state,order.map(s=>s.id)),gain=Art.Album.rewards(report,q.quality);
  const sweet=order.length>=type.sweet[0]&&order.length<=type.sweet[1]?2:0,fresh=order.filter(s=>s.status==='recorded');
  const album=putOut(state,order,random,{title:p.title||null,critic:q.quality+gain.critic+sweet,cohesion:report,loyalty:gain.loyalty,decay:gain.decay,reach:type.reach,respect:gain.respect,singles:p.singles,paid,
    // A label counts a full album of mostly new songs. A mixtape, an EP and a compilation are yours to give away.
    commit:type.commit&&order.length>=ALBUM_MIN&&fresh.length>=order.length/2,side:!type.commit&&sideProjects(state),compilation:!!type.catalogue,
    extra:{type:type.id,vision:p.vision,partner:p.partner,sequence:report.tracks.map(t=>t.kind==='interlude'?{interlude:t.interlude,title:t.title}:{songId:t.songId,role:t.role}),singles:[...p.singles],depth:Math.round(report.tracks.filter(t=>t.kind==='song').reduce((n,t)=>n+t.emotion,0)/order.length)}});
  p.status='released';p.albumId=album.id;state.artistry.projects=state.artistry.projects.filter(x=>x.id!==p.id);
  // A song can sit on more than one draft. Once it's out, the others let it go.
  if(!type.catalogue)for(const d of state.artistry.projects){d.items=d.items.filter(i=>i.kind!=='song'||!order.some(s=>s.id===i.songId));d.singles=d.singles.filter(id=>!order.some(s=>s.id===id));}
  return album;
}
// A label deal that leaves room for side projects: mixtapes and EPs are yours, and the label doesn't push them.
const sideProjects=state=>!runsOwn(state.deal)&&clause(state.deal,'exclusive')==='side';
function putOut(state,songs,random,{title,critic:base,cohesion,loyalty,decay,reach=1,respect=0,singles=[],commit=false,compilation=false,side=false,paid=false,extra={}}){
  if(!paid)spend(state,'release');
  const critic=Math.round(clamp(base+(state.rolling?.critic??0)+normal(random)*5,0,100));
  const expectation=expected(state),respectChange=clamp((critic-expectation)/6,-8,11)*(compilation?.35:1)+respect;
  changeRespect(state,respectChange);
  // The single you chose can break out; without one, it's the strongest commercial track.
  const fresh=songs.filter(s=>s.status==='recorded'),lead=fresh.find(s=>s.id===singles[0])??[...fresh].sort((a,b)=>(b.type==='commercial')-(a.type==='commercial')||b.quality-a.quality)[0];
  const id=(state.albums??=[]).length+1,before=songs.reduce((n,s)=>n+(s.monthlyStreams??0),0);
  // Singles already out bring people to the album.
  const heard=1+.03*Math.min(2,songs.length-fresh.length);
  for(const s of fresh){
    s.critic=Math.round(clamp(criticScore(s,random)+Art.launchEffects(state,s).critic+Arc.critics(state)+Auth.critic(state,s.type),0,100));if(!compilation){Auth.onRelease(state,s);Scandal.onRelease(state,s);}
    // Fans play the whole album, and it keeps getting played longer than a single.
    const push=launch(state,s,random,{fans:.75*reach,discovery:(s===lead?1:singles.includes(s.id)?.8:.6)*reach*heard,breakout:s===lead,side});s.album=id;s.decay=Math.min(.92,s.decay+decay);
    if(s===lead)recoupPush(state,push);
    B.afterRelease(state,s,random,{clash:false});Art.onReleased(state,s,{share:1.5/fresh.length});
  }
  // A collection sends people back to songs they already know. It doesn't launch them again.
  if(compilation)for(const s of songs){const n=Math.round((s.launchStreams??(s.totalStreams??0)*.3)*.06);s.discoveryStreams=(s.discoveryStreams??0)+n;s.monthlyStreams=(s.fanStreams??0)+s.discoveryStreams;}
  state.hype=clamp(state.hype+critic/100*(compilation?10:25*Math.min(1,.4+songs.length/10)),0,100);state.loyalty=clamp(state.loyalty+Arc.bond(state,compilation?Math.min(1.5,loyalty):loyalty),0,100);
  const album={id,title:title??ALBUM_WORDS[Math.floor(random()*ALBUM_WORDS.length)],songIds:songs.map(s=>s.id),month:state.month,critic,tracks:songs.length,label:side?null:state.deal?.label??null,
    streams:songs.reduce((n,s)=>n+s.monthlyStreams,0)-(compilation?before:0),...extra,...(cohesion?{cohesion:{score:cohesion.score,tier:cohesion.tier,parts:cohesion.parts,arc:cohesion.arc?.label??null,line:cohesion.line}}:{})};
  album.cover=Rel.covers({id:`album${id}`,title:album.title})[0];for(const x of fresh)x.cover=album.cover;
  album.reactions=Rel.reactAlbum(state,album,songs);
  Press.onAlbum(state,album);
  state.albums.push(album);Camp.spend(state,album.title,songs);Art.onAlbum(state,album);Arc.onRelease(state,fresh);if(fresh.length)Dialogue.onReleased(state,fresh.find(s=>s===lead)??fresh[0],{album:true});if(fresh.length)Replies.did(state,'release');
  if(commit&&state.deal?.commit.unit==='album'){state.deal.delivered++;advancePart(state);}
  countRelease(state);
  const kind=album.type&&album.type!=='studio'?projectType(album.type).label.replace(/^[A-Z](?![A-Z])/,c=>c.toLowerCase()):'album';
  addLog(state,`Released the ${kind} "${album.title}" (${album.tracks} tracks). Critics: ${critic}. Respect ${respectChange>=0?'+':''}${respectChange.toFixed(1)}.`,respectChange>2||songs.some(s=>s.breakout&&fresh.includes(s))?'good':respectChange<-2?'bad':'info');
  return album;
}
// How much a label's marketing adds to a release's reach: about +12% on $60K, approaching +50% on a huge budget.
export function marketingPush(deal,song){
  const reach=runsOwn(deal)?.15:0;if(!deal.marketing)return reach;   // their distribution alone
  const full=deal.control!=='low'||songType(song)===SONG_TYPES.commercial;
  // A labelmate the label is backing over you takes a third of the push.
  return reach+.5*deal.marketing/(deal.marketing+2e5)*(full?1:.4)*(deal.priority&&deal.priority!=='you'?.67:1);
}
// What streams pay you this month: everything after the distributor independent, or your royalty under a deal, which first pays back what you owe.
// plays: the month's plays by song. A deal pays for what came out under it; older songs are paid by who owns them (rights.js).
export function payout(state,streams,plays=null){
  if(plays){
    const rate=GROSS_PER_STREAM*Music.revenueFactor(state)*level(state).pay,by={},older={};let mine=0,rest=0;
    for(const s of state.songs){const n=plays[s.id];if(!n)continue;
      if(Rights.covered(state.deal,s))mine+=by[s.id]=n*(1-(s.sold??0));else rest+=older[s.id]=n*rate*Rights.recordingShare(s);}
    const deal=state.deal?payout(state,Math.round(mine)):{income:0,recouped:0},cut=state.manager&&rest?managerTake(state,Math.round(rest)):0,outside={income:Math.round(rest)-cut,cut};
    // What each song brought in for you, before your manager and your advance.
    const share=deal.income+(deal.cut??0)+deal.recouped,songs={},paid={};
    for(const id in by){songs[id]=mine?share*by[id]/mine:0;paid[id]=mine?deal.income*by[id]/mine:0;}
    for(const id in older){songs[id]=older[id];paid[id]=rest?outside.income*older[id]/rest:0;}
    return {income:deal.income+outside.income,recouped:deal.recouped,cut:(deal.cut??0)+cut,deal,outside,songs,paid};
  }
  const deal=state.deal;
  const musicalRevenue=Music.revenueFactor(state)*level(state).pay;
  // A manager takes his cut of independent and distributed money.
  const manage=r=>{if(!state.manager||!runsOwn(deal))return r;const cut=managerTake(state,r.income);return {...r,income:r.income-cut,cut};};
  if(!deal)return manage({income:Math.round(streams*PAYOUT_PER_STREAM*musicalRevenue),recouped:0});
  // The statement may keep some back (money.js).
  // In a joint venture the shared costs come off the top first, and the split is on what's left.
  const gross=streams*GROSS_PER_STREAM*musicalRevenue,off=costsOffTop(deal)?Math.min(deal.pot??0,Math.round(gross)):0;if(off)deal.pot-=off;
  const share=Money.royalty(deal,streams,gross,off),recouped=Math.min(deal.balance,share);
  deal.balance=Math.round(deal.balance-recouped);deal.recouped+=Math.round(recouped);deal.earned+=Math.round(share-recouped);
  Money.paid(deal,Math.round(recouped),Math.round(share-recouped));
  return manage({income:Math.round(share-recouped),recouped:Math.round(recouped)});
}
// An album delivered brings the part of the advance that was waiting for it. It has to be earned back like the first part.
function advancePart(state){
  const d=state.deal,due=(d.later??[]).filter(x=>x.album<=d.delivered);if(!due.length)return;
  d.later=d.later.filter(x=>x.album>d.delivered);
  for(const x of due){d.balance+=x.amount;Books.post(state,x.amount,'advance',`Advance for delivering album ${x.album}`,{key:`advance:${d.label}:${d.signed}:${x.album}`});
    addLog(state,`Album ${x.album} is in. The next part of your advance: $${x.amount.toLocaleString('en-US')}.`,'good');}
}
// The term runs out, or everything owed is delivered. An unrecouped deal with a label-only option gets extended once.
function dealMonth(state){
  const d=state.deal;if(!d)return;
  const done=d.delivered>=d.commit.n||state.month>=d.ends;
  if(!done)return;
  const written=clause(d,'renew')==='label';
  if((written||d.traps.includes('option'))&&!d.extended&&d.balance>0){
    d.extended=true;d.ends=state.month+12;if(!written&&!d.revealed.includes('option'))d.revealed.push('option');
    addLog(state,'The label used its option: your deal runs another 12 months. It was in the '+(written?'contract':'fine print')+'.','bad');return;
  }
  endDeal(state,d.delivered>=d.commit.n?'fulfilled':'expired');
  addLog(state,d.balance>0?`Your deal is over. You never recouped: $${d.balance.toLocaleString('en-US')} still on their books, which they write off.`:'Your deal is over. You\'re a free agent.','info');
}
// Close the current deal and keep a record of it. reason: fulfilled, expired, bought or dropped.
export function endDeal(state,reason){
  const d=state.deal;if(!d)return;
  (state.pastDeals??=[]).push({label:d.label,type:d.type,signed:d.signed,ended:state.month,reason,advance:d.advance-advanceLeft(d),earned:d.earned,recouped:d.recouped,balance:d.balance,satisfaction:d.satisfaction??null});
  // Records the label held come back to you; the vault keeps what it owns (money.js).
  Money.onEnd(state,d);
  state.deal=null;
}
// How many people come to a show right now. Whoever books for you sets how big a room you get (live.js ceiling):
// a manager books bigger rooms, and fills them.
// The same town only turns out so often: each show already played this month draws 35% fewer.
export const REPEAT_CROWD=.65;
export function expectedCrowd(state){const m=manager(state),local=Music.regionalFans(state,state.build.scene),draw=local==null?state.fans*.03:local*.1;return Math.round(Math.min(Live.ceiling(state),(30+draw+state.hype*2)*(1+Music.regionalRating(state,state.build.scene)*.002)*(m?m.fill:1))*REPEAT_CROWD**(state.showsThisMonth??0));}
// How strong the artist is at a recipe, 0–100, before the dice. The average of what a roll gives.
export function strength(build,recipe){return Math.round(100*Math.max(0,Math.min(1,Object.entries(recipe).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0))));}
// A show is two steps: start it (spends the action), then apply the freestyle result from the minigame.
export function startShow(state){spend(state,'perform');state.pendingShow=true;}
// terms: a booked date's (booking.js): its crowd, a fixed fee or a share of the usual one, and how many become fans.
export const BIG_ROOM=1500;
// A great night earns respect, but nobody reaches the top of the game on shows alone: the records have to do that,
// and a second great night in the same month tells people little they didn't know.
export const STAGE_RESPECT=100;
export const stageRespect=state=>clamp(1-state.respect/STAGE_RESPECT,0,1)/(1+2*(state.showsThisMonth??0));
export function finishShow(state,result,random=Math.random,terms=null){
  if(!state.pendingShow)throw new Error('No show in progress');
  const set=Live.setSongs(state);   // tonight's set, before the crowd changes the room
  const prevGrade=state.lastShow?.grade??null;
  state.pendingShow=false;state.stats.shows++;state.lastShow={month:state.month,grade:result.grade};
  Img.onShow(state,result.grade);Fashion.appear(state,'performance');
  const crowd=terms?.crowd??expectedCrowd(state),show=roll(state.build,SHOW_RECIPE,random);
  House.onShow(state,crowd);
  if(!state.pendingTour)Merch.crowd(state,crowd);   // a tour carries its own boxes
  if(state.stats.shows===1)milestone(state,'first-show',{crowd});
  let fee=Math.round((60+crowd*2)*(.6+.8*show)*(.8+.5*skill(rating(state.build,'business'))));
  if(terms?.fee!=null)fee=Math.round(terms.fee);else if(terms?.share)fee=Math.round(fee*terms.share);
  // A chosen set moves the fans a show wins (live.js setFactor); with no set, it's exactly as before.
  const newFans=Math.round(crowd*(.15+.5*result.performance)*(.5+show)*Live.setFactor(state)*Live.supportFactor(state)*(terms?.fans??1)*Audience.room(state)*Arc.pull(state));
  const cut=fee>0?managerTake(state,fee):0;
  const taken=fee>0?Money.take(state,fee):0;   // a 360 deal's cut
  const agent=state.pendingBooking?Team.commission(state,fee):0;   // your booking agent's share of a booked date
  const night=state.pendingTour?'touring':'live-show',where=state.tour?.dates?.find(d=>d.n===state.pendingTour)?.city??Live.tonight(state)?.name??'a show';
  Books.post(state,fee,fee<0?'tour-costs':night,where,{earn:fee-cut-taken-agent});if(cut)Books.post(state,-cut,'manager','Share of a show');if(agent)Books.post(state,-agent,'team','Your booking agent\'s share of a show');if(taken)Books.post(state,-taken,'label-cut','Share of a show');
  Music.onShow(state,state.tour?.dates?.find(d=>d.n===state.pendingTour)?.city??state.build.scene,newFans,result.grade);
  Pol.onShow(state,crowd);   // a date Curtis booked: his crowd, and whether he pays (politics.js)
  state.hype=clamp(state.hype+result.hype,0,100);changeRespect(state,result.respect>0?result.respect*stageRespect(state):result.respect);
  state.loyalty=clamp(state.loyalty+Arc.bond(state,result.performance>=.62?2:-1),0,100);
  const rank=g=>GRADES.findIndex(x=>x.grade===g);
  if(!state.stats.bestGrade||rank(result.grade)<rank(state.stats.bestGrade))state.stats.bestGrade=result.grade;
  state.showsThisMonth=(state.showsThisMonth??0)+1;
  // the room, and who remembers it (live.js); a festival field (terms.where) is nobody's room
  const {venue,met}=terms?.where?{venue:{id:terms.where.id,name:terms.where.name},met:null}:Live.onShow(state,crowd,result.grade);
  const played=Live.afterShow(state,set);   // the set's songs played live once more
  // A night played with a set (show.js): what the room felt, for the venue's last-show note.
  if(result.set)Live.ensure(state).last={month:state.month,venue:venue.id,where:venue.name,grade:result.grade,crowd:result.crowd,people:crowd,songs:result.set.length,encore:result.encore,simulated:!!result.simulated};
  // A big room with a set: a flop is news, and so is the night after it (18L).
  if(result.set&&crowd>=BIG_ROOM&&!terms?.where){
    if(result.grade==='D')Press.event(state,'show',{flop:true,venue:venue.name,crowd:crowd.toLocaleString('en-US')});
    else if(prevGrade==='D'&&rank(result.grade)<=1)Press.event(state,'show',{venue:venue.name,crowd:crowd.toLocaleString('en-US')});
  }
  const date=state.pendingBooking?state.booking?.booked?.find(x=>x.id===state.pendingBooking):null,road=!!(state.pendingTour||terms?.where||date?.kind==='private'),home=venue.id==='underground'&&!road;   // a small date on the road is somebody else's room, and a private party is nobody's business
  Dialogue.onShow(state,{grade:result.grade,venue:venue.name,...(home?{night:{grade:result.grade,crowd:result.crowd??null,people:crowd,encore:!!result.encore,shows:state.live.played.underground.shows}}:{}),...(road?{}:{play:{id:venue.id,where:venue.name,grade:result.grade,from:date?.from??null,bill:date?.kind??null}})});if(home)Replies.did(state,'room');
  addLog(state,`Show at ${venue.name}: ${crowd} people, grade ${result.grade}. +${newFans} fans, ${fee<0?"−":""}$${Math.abs(fee)}.`,rank(result.grade)<=1?'good':rank(result.grade)>=3?'bad':'info');
  return {crowd,fee:fee-cut-agent,cut,agent,newFans,venue:venue.id,met,played};
}
export function cancelShow(state){if(state.pendingShow){state.pendingShow=false;addLog(state,'You left before the show. The slot is gone.','bad');}}
// Rehearse tonight's set (live.js): one action, and the songs come easier on stage.
export function rehearse(state){
  const why=Live.rehearseBlocked(state);if(why)throw new Error(why);
  spend(state,'rehearse');const r=Live.rehearse(state);
  addLog(state,`Rehearsed the set: ${r.songs} song${r.songs===1?'':'s'}, front to back.`,'info');return r;
}
export function rest(state){spend(state,'rest');addLog(state,'Took time to rest and reset.','info');Replies.did(state,'rest');}
export function regionalRadio(state,id){const why=Music.radioBlocked(state,id);if(why)throw new Error(why);spend(state,'interview');const won=Music.radioEffect(state,id);addLog(state,`Local radio in ${Music.region(id).name}: ${won} new listeners stay with you.`,'good');return won;}
export function reinvent(state,request){
  if(request.mode==='cross-region'){const producer=B.producer(request.producerId);if(!producer)throw new Error('Choose a known regional producer.');const why=Production.availability(state,producer.id);if(why)throw new Error(why);request={...request,producerRegion:producer.marketId??Music.region(producer.region.split(' · ')[0])?.id};}
  const why=Music.reinventionBlocked(state,request);if(why)throw new Error(why);spend(state,'write');const result=Music.reinvent(state,request);Arc.onReinvent(state,request);addLog(state,`A new direction: ${Music.GENRES[request.genre].label}. The first fan response is ${result.net>=0?'+':''}${result.net}; the next releases will tell the longer story.`,'info');return result;
}

// A session left open when the week ends is finished with quick takes.
function closeWeek(state){
  cancelShow(state);state.pendingNight=null;
  if(state.pendingTake){const t=state.pendingTake,song=state.songs.find(x=>x.id===t.songId);state.pendingTake=null;if(song&&song.status==='written')finishRecord(state,song,{take:t.take??quickTake(state.build,Math.random),room:t.room,beat:t.beat});}
}
// What share of a song's monthly rate it earns in a week, so that four weeks of weekly decay add up
// to exactly one month at the old monthly rate (and the song's lifetime total is unchanged).
export const weekShare=decay=>decay>=1?1/WEEKS_PER_MONTH:(1-decay**(1/WEEKS_PER_MONTH))/(1-decay);
// The week's streams: every released song plays, new listeners become fans, and the numbers ease off.
// Streams pile up until the month pays them out.
function weekTick(state){
  let streams=0,newListeners=0;
  for(const s of state.songs){
    if(s.status!=='released')continue;
    // However long ago it came out, a few people still play it. They already know you, so nobody new comes of it.
    const least=Rights.tail(state,s);if(s.monthlyStreams<least){s.fanStreams=least-Math.min(least,s.discoveryStreams??0);s.monthlyStreams=least;}
    if(!(s.monthlyStreams>=1))continue;
    const d=s.decay??.7,w=weekShare(d),f=d**(1/WEEKS_PER_MONTH),played=Math.round(s.monthlyStreams*w);
    streams+=played;s.totalStreams=(s.totalStreams??0)+played;newListeners+=s.discoveryStreams*w*(.004+.02*s.quality/100);
    Production.trackPlays(state,s,played);const plays=state.monthPlays??={};plays[s.id]=(plays[s.id]??0)+played;
    s.fanStreams=Math.round(s.fanStreams*f);s.discoveryStreams=Math.round(s.discoveryStreams*f);s.monthlyStreams=s.fanStreams+s.discoveryStreams;
  }
  const newFans=newListeners*Audience.room(state)**2;   // the fewer left who'd like this, the fewer you win
  state.fans+=Math.round(newFans);state.monthStreams=(state.monthStreams??0)+streams;
  Music.syncFans(state);
  state.hype=Math.round(state.hype*HYPE_WEEK*10)/10;state.energy=clamp(state.energy+recovery(state),0,100);
  state.stats.peakFans=Math.max(state.stats.peakFans,state.fans);
  return streams;
}
// Energy that comes back by itself when a week ends: more with people looking after you, less with a business to look after.
export const recovery=state=>Math.max(0,WEEK_RECOVERY+Living.comfort(state)+Team.recovery(state)-Standing.desk(state).energy);
export const HYPE_WEEK=.85**(1/WEEKS_PER_MONTH);   // hype cools 15% a month, a little every week
// End the week: its streams and fans, then the next week, or on the last week the whole month.
// Returns true when a month ended.
export function endWeek(state){
  if(state.ended)return false;
  closeWeek(state);weekTick(state);
  if(lastWeek(state)){closeMonth(state);chartWeek(state);return true;}
  state.week=weekOf(state)+1;state.actionsLeft=ACTIONS_PER_WEEK;
  chartWeek(state);
  return false;
}
// Skip straight to the next month: the rest of this month's weeks, then the month. The sims and tests use it.
export function endMonth(state){
  if(state.ended)return;
  closeWeek(state);
  while(!lastWeek(state)){weekTick(state);state.week=weekOf(state)+1;}
  weekTick(state);closeMonth(state);chartWeek(state);
}
// The charts move every week.
function chartWeek(state){Production.advance(state);Writers.weekly(state);Pen.weekly(state);const n=Charts.weekly(state);if(n)addLog(state,`You're number ${n.rank} on ${n.name}'s trending list.`,'good');}
// The month's money and the turn of the month: pay for the month's streams, rent, and everything monthly.
function closeMonth(state){
  if(state.ended)return;
  const streams=state.monthStreams??0,plays=state.monthPlays??{},rate=Music.revenueFactor(state)*level(state).pay;state.monthStreams=0;
  const pay=payout(state,streams,plays),{income,recouped}=pay;
  Books.royalties(state,{streams,pay,rate});Rights.monthPlays(state,plays,rate);
  Music.recordRevenue(state,income,streams);
  const rent=livingCost(state);Books.post(state,-rent,'living','Rent and bills',{key:`rent:${state.month}`});state.stats.lifetimeStreams+=streams;
  Merch.monthly(state);Hold.monthly(state);Disputes.monthly(state);Writers.monthly(state);Scandal.monthly(state);Pen.monthly(state);
  const {lost}=Arc.monthly(state,{income});
  Books.producersPaid(state,Production.settleRoyalties(state,{period:state.month,artistIncome:income,streams,paid:pay.paid}).total);
  const lastRelease=Math.max(-99,...state.songs.filter(s=>s.status==='released').map(s=>s.releasedMonth));
  if(state.month-lastRelease>3)state.fans=Math.round(state.fans*(.97+.02*state.loyalty/100));
  // Too many commercial releases in a row wears down respect, less so for versatile artists.
  const recent=state.songs.filter(s=>s.status==='released').slice(-8);
  if(recent.length>=5&&recent.filter(s=>s.type==='commercial').length/recent.length>.7)state.respect=clamp(state.respect-(1-skill(rating(state.build,'versatility'))*.8),0,100);
  state.stats.peakFans=Math.max(state.stats.peakFans,state.fans);state.stats.peakRespect=Math.max(state.stats.peakRespect,state.respect);
  state.monthsBroke=state.cash<0?state.monthsBroke+1:0;
  Living.monthly(state);Shops.monthly(state);
  if(state.monthsBroke===1&&!(state.milestones??[]).some(m=>m.kind==='broke'&&state.month-m.month<12))milestone(state,'broke');
  // Plaques: certifications counted in the units of the year.
  for(const p of Charts.certify(state)){milestone(state,'certified',{title:p.title,level:p.level,of:p.kind});addLog(state,`"${p.title}" is certified ${p.label}: ${Math.round(p.units).toLocaleString('en-US')} ${p.word}.`,'good');}
  addLog(state,`${dateLabel(state)} wrap-up: ${streams.toLocaleString('en-US')} streams, $${income} in${recouped?`, $${recouped} to the label`:''}, $${rent.toLocaleString('en-US')} rent and bills${lost?`, $${lost.toLocaleString('en-US')} lost to loose spending`:''}.`,'month');
  // The month's magazine and newspaper go to print with everything above in them (print.js).
  Print.publish(state);
  state.month++;state.week=0;state.actionsLeft=ACTIONS_PER_WEEK;state.showsThisMonth=0;
  Books.monthly(state);Rights.monthly(state);Standing.monthly(state);
  Music.advance(state);Art.monthly(state);
  dealMonth(state);B.monthly(state);Dialogue.monthly(state);Replies.monthly(state);
  Img.monthly(state);Fashion.monthly(state);Spon.monthly(state);Feed.monthly(state);
  // New technology and a new era arrive with the new year.
  eraNews(state);
  // Devices: arrivals told once, and a label wants to be able to reach you.
  techMonth(state);
  // A new quarter brings the label's review and a new trend; a new year, the awards and the year in review.
  seasonTurn(state);
  // Songs announced last month come out on the first day.
  for(const s of Rel.dueNow(state))release(state,s.id,Math.random,{scheduled:true});
  if(state.month%12===0)addLog(state,`Birthday. You're ${age(state)}.`,'info');
  if(state.monthsBroke>=brokeLimit(state)){state.ended='broke';state.legacy=legacy(state);addLog(state,`Broke for ${brokeLimit(state)} months straight. The career is over.`,'bad');}
  else if(state.monthsBroke===brokeLimit(state)-3)addLog(state,`${state.monthsBroke===1?'A month':`${state.monthsBroke} months`} in the red. Three more and it is over.`,'bad');
}
function seasonTurn(state){
  const said=t=>{addLog(state,t,'info');if(state.rivals){state.rivals.news.unshift({month:state.month,text:t});state.rivals.news.length=Math.min(state.rivals.news.length,30);}};
  const out=Seasons.monthly(state,said);
  if(out.review)addLog(state,`${out.review.name}'s quarterly review: ${out.review.mood==='good'?'they\'re happy, and they\'ll push the next single harder':out.review.mood==='bad'?'they want more next quarter':'steady'}.`,out.review.mood==='bad'?'bad':out.review.mood==='good'?'good':'info');
  for(const a of out.awards??[]){
    addLog(state,a.win?`You won ${a.label} at ${Seasons.AWARDS.name}${a.song?` for "${a.song}"`:''}.`:`Nominated for ${a.label} at ${Seasons.AWARDS.name}. It went to someone else.`,a.win?'good':'info');
    if(a.win)milestone(state,'award',{category:a.category,year:a.year});
  }
  state.seasons.last={month:state.month,...out};
}
function techMonth(state){
  for(const d of Tech.arrivals(state)){const t=Tech.noticeText(d);addLog(state,t,'info');if(state.rivals){state.rivals.news.unshift({month:state.month,text:t});state.rivals.news.length=Math.min(state.rivals.news.length,30);}}
  const d=state.deal;
  if(!runsOwn(d)&&Tech.phoneBehind(state)){const p=Tech.gift(state,'phone');if(p){
    addLog(state,`Your label sent over a ${p.label.toLowerCase()}. They need to be able to reach you.`,'good');
    const l=LabelsOf(d.label);if(l)Comms.send(state,{from:`exec:${l.id}`,name:execOfLabel(state,l).name,role:`${execOfLabel(state,l).title} · ${l.short}`,portraits:execOfLabel(state,l).portraits,kind:'email',priority:2,text:`We sent over a ${p.label.toLowerCase()}. When we call, pick up.`});
  }}
}
function eraNews(state){
  const a=E.arrivals(state),y=E.year(state),said=t=>{addLog(state,t,'info');if(state.rivals){state.rivals.news.unshift({month:state.month,text:t});state.rivals.news.length=Math.min(state.rivals.news.length,30);}};
  if(a.era){const e=E.current(state);said(`${y}. A new era: ${e.label}, ${e.name.toLowerCase()}. The rules are changing.`);}
  for(const t of a.tech)said(t.news);
}
export function canRetire(state){return !state.ended&&state.month>=RETIRE_AFTER_MONTHS;}
export function retire(state){if(!canRetire(state))throw new Error(`You can retire after ${RETIRE_AFTER_MONTHS/12} years.`);state.ended='retired';state.legacy=legacy(state);addLog(state,!state.stats.releases&&Pen.career(state)?'You put the pen down.':'You stepped away from the mic.','info');return state.legacy;}

// What the masters you own are worth: streams on songs you own outright, half for shared ones.
export function catalogue(state){
  return Math.round(state.songs.filter(s=>s.status==='released'&&s.masters!=='label').reduce((n,s)=>n+s.totalStreams*MASTERS_VALUE_PER_STREAM*Art.Legacy.worth(s)*(s.masters==='shared'?.5:1),0));
}
// Four pillars, each 0–100 against fixed benchmarks, weighted by the ambition.
// Six kinds of greatness, the path they add up to, and how you did against what you set out to do.
// score is that last one. A career's title comes from its best path, not from the ambition.
export function legacy(state){
  const p=Profile.profile(state),rivalries=state.rivals?.endings??[];
  // A songwriter is measured as one, not by the records they never made.
  return {...p,score:p.path==='pen'?p.paths[0].score:Profile.weigh(AMBITIONS[state.ambition].weights,{...p.dimensions,business:p.business}),tier:p.greatness,years:Math.floor(state.month/12),months:state.month,resurgences:Arc.ensure(state).resurgences,
    rivalries:rivalries.map(e=>({name:e.name,label:e.label,record:e.record}))};
}

// For simulations and tests: a freestyle result for a player who hits `accuracy` of the notes.
export function simulatedFreestyle(build,accuracy){
  const performance=PLAY_WEIGHT*accuracy+RATING_WEIGHT*recipeScore(build);
  return {performance,...GRADES.find(g=>performance>=g.min)};
}
