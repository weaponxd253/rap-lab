// Release day: cover art, the release date, features, and what everyone says afterwards.
// Pure rules on the career state. docs/career-mode.md section 14 (step 5) has the plan.
import * as Team from './team.js';
import * as C from './career.js';
import {rival,relation,change,news,history,level,CAST,message,DAY_ONE} from './rivals.js';
import {labelmates} from './roster.js';
import {LABELS,SCOUT,execOf} from './labels.js';
import {seeded} from './beats.js';
import * as V from './voice.js';
import * as E from './era.js';
import * as M from './media.js';
import * as Img from './image.js';
import * as Music from './music-world.js';
import * as Books from './finance.js';
import * as Disputes from './disputes.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const pick=(list,r)=>list[Math.floor(r()*list.length)];

// ---------- cover art ----------
// Generated covers: a palette, an icon from studio/icons.webp (4×4, index 0–15) and a layout.
export const PALETTES=[
  {id:'ember',label:'Ember',colors:['#2b0f0a','#c2410c','#fbbf24']},
  {id:'midnight',label:'Midnight',colors:['#0b1026','#3730a3','#a5b4fc']},
  {id:'mint',label:'Mint',colors:['#04201a','#0f766e','#d9f99d']},
  {id:'rose',label:'Rose',colors:['#2a0a1a','#be185d','#fbcfe8']},
  {id:'chrome',label:'Chrome',colors:['#111111','#52525b','#f4f4f5']},
  {id:'gold',label:'Gold',colors:['#1c1405','#a16207','#fde68a']},
  {id:'acid',label:'Acid',colors:['#0f1405','#4d7c0f','#e5ff6b']},
  {id:'ocean',label:'Ocean',colors:['#03141f','#0369a1','#7dd3fc']}
];
const ICONS=[2,3,6,7,9,10,11,8,4,5];   // mic, headphones, vinyl, waveform, EQ, metronome, tape, mixer, pads, keys
export const LAYOUTS=['center','corner','band','tile'];
// Commissioned covers: a photo from the city, duotoned in a palette, with real type.
export const SCENES=['venue','city-map','bedroom','booth','radio-local','label-loft','studio-elite','podcast-red','beat-lab','writing-desk'];
export const GENERATED_HYPE=1,COMMISSIONED_HYPE=4,COMMISSION_COST=800;
export const commissionCost=state=>C.discounted(state,COMMISSION_COST*C.stature(state)**.5*(1-.5*Team.power(state,'creative')));
// Four generated covers for a song, the same every time you look.
export function covers(song){
  const r=seeded(`cover:${song.id}:${song.title}`),out=[],used=new Set();
  while(out.length<4){
    const palette=pick(PALETTES,r).id,icon=pick(ICONS,r),layout=LAYOUTS[out.length%LAYOUTS.length];
    if(used.has(palette))continue;used.add(palette);
    out.push({kind:'generated',palette,icon,layout});
  }
  return out;
}
export function commissioned(song){
  const r=seeded(`commission:${song.id}:${song.title}`);
  return {kind:'commissioned',palette:pick(PALETTES,r).id,scene:pick(SCENES,r),layout:pick(['bottom','top'],r)};
}
export const palette=id=>PALETTES.find(p=>p.id===id)??PALETTES[0];

// ---------- release dates ----------
// Rivals plan their drops a month or more ahead, so you can see who you'd be up against.
export function drops(state,month){
  if(!state.rivals)return [];
  return CAST.filter(r=>{const c=state.rivals.cast[r.id];if(!c)return false;c.nextDrop??=state.month+gap(r.releaseChance,seeded(`drop:${r.id}:${state.month}`));return c.nextDrop===month;})
    .map(r=>({id:r.id,name:r.name,portraits:r.portraits,fans:state.rivals.cast[r.id].fans,labelmate:labelmates(state).includes(r.id)}));
}
// Months until a rival's next drop.
export function gap(chance,random){return Math.floor(Math.log(1-random()*.999)/Math.log(1-chance));}
// Sharing a month with a bigger drop costs you new listeners: up to a quarter for each, at most 40% in all.
export function clash(state,month){
  let keep=1;const who=[];
  for(const d of drops(state,month)){
    const share=d.fans/(d.fans+state.fans+500);if(share<.34)continue;
    keep*=1-.25*share;who.push(d.name);
  }
  return {keep:Math.max(.6,keep),who};
}
export const PRESAVE=.2;   // announcing a date: fans pre-save it, +20% fan streams in the first month

// ---------- features ----------
// Who might jump on the song: friends, your mentor, your artists, labelmates, and rivals who like you. Never someone you're beefing with.
export function featureOptions(state,song){
  if(!state.rivals||song.type==='diss')return [];
  const mates=labelmates(state),out=[];
  for(const id of Object.keys(state.rivals.cast)){
    const r=rival(id);if(!r)continue;
    const rel=state.rivals.rel[id],status=rel?.status??'rival',mate=mates.includes(id);
    const close=['friend','mentor','artist'].includes(status);
    const fans=state.rivals.cast[id].fans;
    if(!close&&!mate&&!(rel&&rel.mutual>=50)&&!Music.localCollaboration(state,id))continue;
    out.push({id,name:r.name,portraits:r.portraits,fans,respect:r.respect,status,labelmate:mate,fee:fee(state,id),blocked:featureBlocked(state,song,id)});
  }
  return out.sort((a,b)=>!!a.blocked-!!b.blocked||b.fans-a.fans);
}
function fee(state,id){
  const rel=state.rivals.rel[id];
  if(['friend','mentor','artist'].includes(rel?.status)||labelmates(state).includes(id))return 0;
  const base=Math.max(300,state.rivals.cast[id].fans*.01);
  return C.discounted(state,base*(rel?.mutual>=70?.5:1));
}
export function featureBlocked(state,song,id){
  const rel=state.rivals.rel[id],r=rival(id);
  if(song.type==='diss')return 'Not on a diss track.';
  if(rel&&(level(rel).n>=2||rel.incoming||rel.open||rel.pending))return 'You\'re beefing.';
  if(song.target===id)return 'It\'s about them.';
  const close=['friend','mentor','artist'].includes(rel?.status)||labelmates(state).includes(id);
  if(!close&&!Music.localCollaboration(state,id)&&state.rivals.cast[id].fans>(state.fans+200)*30)return `${r.name} doesn't know you yet.`;
  const f=fee(state,id);if(f>state.cash)return `${r.name} wants $${f.toLocaleString('en-US')}.`;
  return null;
}

// ---------- the plan ----------
// What you've picked for a song's release: stored on song.prep until it comes out.
export function prepare(state,songId,{cover=null,month=state.month,feature=null}={}){
  const song=state.songs.find(s=>s.id===songId);
  if(!song||song.status!=='recorded')throw new Error('Record it first.');
  if(month!==state.month&&month!==state.month+1)throw new Error('This month or next.');
  if(song.type==='diss'&&month!==state.month)throw new Error('A diss can\'t wait.');
  if(feature){const why=featureBlocked(state,song,feature);if(why)throw new Error(why);}
  cover??=covers(song)[0];
  const price=(cover.kind==='commissioned'?commissionCost(state):0)+(feature?fee(state,feature):0);
  if(price>state.cash)throw new Error(`It costs $${price.toLocaleString('en-US')}.`);
  song.prep={cover,month,feature,price};
  return song;
}
// Announce it for next month: the release action is spent today, the song comes out when the month turns.
// (Releasing this month is prepare() and then the usual release, rivals.releaseDiss.)
export function schedule(state,songId,plan){
  const song=prepare(state,songId,{...plan,month:state.month+1});
  C.spend(state,'release',songId);
  payFor(state,song);song.status='scheduled';song.prep.announced=state.month;
  C.addLog(state,`Announced "${song.title}" for next month. Fans are pre-saving it.`,'good');
  return song;
}
export function payFor(state,song){
  const p=song.prep;if(!p||p.paid)return;
  Books.post(state,-p.price,'marketing',`Release plan for "${song.title}"`);p.paid=true;if(p.price)state.stats.marketing=(state.stats.marketing??0)+p.price;
}
// Called by career.release once the song is out: what the plan adds.
export function onRelease(state,song){
  const p=song.prep??{cover:covers(song)[0],month:state.month,feature:null,price:0};
  payFor(state,song);song.cover=p.cover;
  state.hype=clamp(state.hype+(p.cover.kind==='commissioned'?COMMISSIONED_HYPE:GENERATED_HYPE)+4*Team.power(state,'creative'),0,100);
  if(p.announced!=null){const extra=round(song.fanStreams*PRESAVE);song.fanStreams+=extra;song.monthlyStreams+=extra;song.presaved=true;}
  if(state.rolling?.want>=30)song.presaved=true;   // a rollout brings its own fans (rollout.js)
  const c=clash(state,state.month);
  if(c.who.length){const lost=round(song.discoveryStreams*(1-c.keep));song.discoveryStreams-=lost;song.monthlyStreams-=lost;song.dropClash=c.who;}
  if(p.feature){
    const id=p.feature,r=rival(id),cast=state.rivals.cast[id],rel=relation(state,id),catchy=(song.quality/70)**2;
    const extra=round(cast.fans*.05*catchy);song.discoveryStreams+=extra;song.monthlyStreams+=extra;
    cast.fans+=round(state.fans*.02);change(rel,{mutual:6,intensity:-4});rel.touched=state.month;
    history(state,id,'you',`Featured on "${song.title}".`);news(state,`${r.name} is on ${you(state)}'s new one, "${song.title}".`);
    song.feature={id,name:r.name};
  }
  delete song.prep;
  return song;
}
// Critics like a respected guest verse and a little ambition.
export function criticBonus(state,song){
  const id=song.prep?.feature;return id?clamp(round((rival(id).respect-50)/10),-2,4):0;
}
// Songs announced last month come out now.
// A label holding your release holds the announced ones too, and they come out when it lets go (disputes.js).
export function dueNow(state){return Disputes.frozen(state)?[]: state.songs.filter(s=>s.status==='scheduled'&&!s.prep?.rollout&&s.prep?.month<=state.month);}
const you=s=>s.build.name.trim()||'THE UNKNOWN';

// ---------- reactions ----------
export const OUTLETS=['The Cipher Review','Static Magazine','Northside Weekly','Ledger Sound','Low End Journal'];
const BAND=[[85,'rave'],[72,'good'],[58,'mixed'],[42,'meh'],[0,'pan']];
const PART_WORDS={lyrics:'the writing',hook:'the hook',delivery:'the delivery',production:'the beat',mix:'the mix'};
const REVIEW={
  rave:['"{t}" is the best thing {y} has made. {Best} alone is worth the stream.','An instant classic. {Best} is the work of someone who knows exactly who they are.','{y} didn\'t come to play. "{t}" lands every blow, and {best} is untouchable.'],
  good:['A strong record. {Best} carries it; {worst} could go further.','"{t}" shows real growth. {Best} is the highlight.','Solid from front to back, with {best} leading the way.'],
  mixed:['There\'s a good song in "{t}", but {worst} holds it back.','{Best} works. {Worst} doesn\'t, yet.','Promising, uneven. {Best} is the reason to come back.'],
  meh:['"{t}" never quite arrives. {Worst} drags it down.','Forgettable, apart from {best}.','You can hear the effort. You can also hear {worst}.'],
  pan:['"{t}" is a misfire. {Worst} is hard to sit through.','Not ready. {Worst} needed another month.','It\'s hard to find much to like here.']
};
const PLACES=['Overheard at the record store','A DJ at the roller rink','Kid at the bus stop','At the barbershop','Block party','The corner store','Somebody\'s cousin uptown','At the skating rink','Lunch table, the high school'];
const HANDLES_A=['lil','big','its','real','north','the','yung','dj','mr','miss','only','just'];
const HANDLES_B=['beats','bars','vibes','tapes','808s','verses','cypher','stacks','waves','blocks','loops','corner'];
// What people say about a record, by year: overheard on the street, on the forums, on social media, then on the circuits.
const FEED={
  street:{
    hook:['that hook was stuck in everybody\'s head at the jam','everybody at the rink was singing the hook to "{t}"','my little sister won\'t stop singing that chorus'],
    lyrics:['you gotta rewind "{t}" to catch all the rhymes','{y} really WROTE that. no sucker MC stuff','every rhyme on "{t}" is a quote'],
    delivery:['{y} rides that beat like nobody','every word lands. no wasted breath','the flow switch on the second verse got me'],
    production:['who made that beat? I need names','that beat on "{t}" is def','the DJ played the beat by itself and the whole room went off'],
    mix:['sounds clean on a big system','sounds like a real record, not a basement tape'],
    weakHook:['nice record but I couldn\'t tell you the hook','where\'s the chorus at?'],
    weakLyrics:['the rhymes are kinda corny','beat is dope, rhymes need work'],
    weakDelivery:['{y} fell off beat on the first verse','sounded rushed'],
    weakProduction:['the beat is weak, that\'s all','that beat sounds like a tape of a tape'],
    weakMix:['can\'t hear the vocals on that tape','turn the vocals UP'],
    feature:['{f} on this? didn\'t see that coming','{f}\'s verse might be the best part'],
    clash:['coming out the same week as {c} is bold','everybody\'s talking {c}, but this deserves a listen'],
    breakout:['how is this on EVERY radio','heard "{t}" in three different stores today','the whole block party stopped for "{t}"'],
    diss:['{x} ain\'t recovering from this','{y} came out swinging at {x}'],
    cover:['that cover is going on my wall','cover is def. frame it'],
    presave:['been waiting on this since they said it was coming','had the store hold me a copy'],
    label:['{l} money is showing. sounds huge','{l} finally pushing somebody real'],
    plain:['wore my tape out already','this one\'s for the car','{y} keeps getting better','told y\'all first'],
    low:['skip it','{y} fell off','I wanted to like this']
  },
  forum:{
    hook:['this hook is stuck in my head lol','chorus on "{t}" is crazy catchy. heat.'],
    lyrics:['the bars on "{t}" need a rewind. quotable after quotable','{y} actually WRITES. respect'],
    delivery:['{y}\'s flow on this is crazy','every word lands. no filler'],
    production:['who produced this?? need the credits','the beat on "{t}" is heat'],
    mix:['sounds crazy on good headphones','clean mix, you can hear every word'],
    weakHook:['decent song, forgettable hook','where\'s the chorus tho'],
    weakLyrics:['lyrics are kinda corny tbh','beat bangs, lyrics need work'],
    weakDelivery:['{y} sounds off beat on the first verse','vocals sound rushed'],
    weakProduction:['beat is generic','sounds like a free beat off some forum'],
    weakMix:['mix is muddy, can barely hear the vocals','turn the vocals up'],
    feature:['{f} on this?? didn\'t see that coming','{f}\'s verse might be the best part'],
    clash:['dropping the same week as {c}? bold','everyone\'s on the {c} drop but this is heat too'],
    breakout:['this is on every mixtape and every station','heard "{t}" in three different stores today'],
    diss:['{x} is done after this','{y} went IN on {x}'],
    cover:['cover art goes hard','that cover is my wallpaper now'],
    presave:['been waiting on this since the announcement','preordered. worth the wait'],
    label:['{l} budget is showing. sounds huge','{l} finally pushing someone real'],
    plain:['on repeat','in the CD changer for good','{y} keeps getting better','been here since the first mixtape'],
    low:['skip','{y} fell off','wanted to like this']
  },
  social:{
  hook:['this hook has been in my head ALL day','the chorus on "{t}" is unfair','sang the hook at work. my manager sang it back'],
  lyrics:['the bars on "{t}" need a rewind every time','{y} really sat down and WROTE this','that second verse??? somebody check on the other rappers'],
  delivery:['the way {y} rides this beat is crazy','every word lands. no wasted breath','flow switch on the second verse got me'],
  production:['who made this beat. i need names','the beat on "{t}" is a whole movie','this instrumental alone would go'],
  mix:['sounds expensive on headphones','mixed so clean you can hear every word','this sounds like a real record. studio money'],
  weakHook:['nice song but i couldn\'t tell you the hook','where\'s the chorus tho'],
  weakLyrics:['the bars are kinda corny ngl','beat goes hard, lyrics need work'],
  weakDelivery:['why is {y} off beat on the first verse','the vocals sound rushed'],
  weakProduction:['the beat is mid. that\'s all','this beat sounds like a free download'],
  weakMix:['the mix is muddy. can barely hear the vocals','turn the vocals UP'],
  feature:['{f} on this?? didn\'t see that coming','{f} verse might be the best part','{y} and {f} need a whole tape'],
  clash:['dropping the same week as {c} is brave','everybody\'s on the {c} drop, but this deserves ears too'],
  breakout:['how is this EVERYWHERE','heard "{t}" in three different stores today'],
  diss:['{x} is not recovering from this','{y} chose violence','somebody tell {x} to log off'],
  cover:['that cover art is a whole poster','cover goes crazy. frame it'],
  presave:['pre-saved this a month ago. worth the wait','been waiting on this since the announcement'],
  label:['{l} money is showing. sounds huge','{l} finally pushing somebody real'],
  plain:['on repeat','this one\'s for the car','{y} keeps getting better','day one listener. told y\'all'],
  low:['skip','{y} fell off and they never got on','i wanted to like this']
},
  future:{
    breakout:['"{t}" is on every circuit I\'m on','"{t}" resonating in three cities at once'],
    plain:['on loop','{y} keeps getting better','been tuned in since day one'],
    presave:['queued this the day it was announced'],
    low:['phased out','{y} lost the signal','wanted to like this']
  }
};
function fill(text,vars){return text.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m);}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
// The review, the feed and the industry, for a song that's out. Seeded by the song so it never consumes the game's dice.
export function react(state,song){
  const r=seeded(`react:${song.id}:${song.title}:${song.releasedMonth}`),p=C.songParts(song);
  const ranked=Object.entries(p).sort((a,b)=>b[1]-a[1]),best=ranked[0][0],worst=ranked.at(-1)[0];
  const band=BAND.find(([min])=>song.critic>=min)[1];
  const vars={t:song.title,y:you(state),best:PART_WORDS[best],worst:PART_WORDS[worst],Best:cap(PART_WORDS[best]),Worst:cap(PART_WORDS[worst]),
    f:song.feature?.name,c:song.dropClash?.[0],x:song.target?rival(song.target)?.name:null,l:song.label?LABELS.find(l=>l.id===song.label)?.short:null};
  const review={outlet:pick(OUTLETS,r),score:Math.round(song.critic)/10,band,text:fill(V.choose(state,REVIEW[band],r,REVIEW[band][1]),vars)};
  // The feed: what people notice first.
  const topics=[];
  if(song.breakout)topics.push('breakout');
  if(song.type==='diss'&&vars.x)topics.push('diss');
  if(song.feature)topics.push('feature');
  if(song.dropClash)topics.push('clash');
  if(p[best]>=70)topics.push(best);
  if(p[worst]<55)topics.push('weak'+cap(worst));
  if(song.cover?.kind==='commissioned')topics.push('cover');
  if(song.presaved)topics.push('presave');
  if(vars.l&&song.quality>=70)topics.push('label');
  while(topics.length<5)topics.push(song.quality>=60?'plain':'low');
  const reach=song.monthlyStreams,kind=feedKind(state),set=FEED[kind];
  const handle=()=>kind==='street'?pick(PLACES,r):kind==='forum'?`${pick(HANDLES_A,r)}_${pick(HANDLES_B,r)}${Math.floor(r()*99)}`:`@${pick(HANDLES_A,r)}${pick(HANDLES_B,r)}${r()<.5?Math.floor(r()*99):''}`;
  const used=new Set();
  const say=topic=>{const lines=[...(set[topic]??[]),...(set[topic]?[]:FEED.social[topic])],fresh=lines.filter(t=>!used.has(t));
    const t=V.choose(state,fresh.length?fresh:lines,r,pick(FEED.forum[topic]??FEED.street[topic],r));used.add(t);return fill(t,vars);};
  const feed=topics.slice(0,5).map((topic,i)=>({handle:handle(),text:say(topic),likes:kind==='street'?null:Math.max(1,round(reach/(400+r()*900)/(i+1)))}));
  return {review,feed,feedLabel:V.term(state,'feedback'),voices:voices(state,song,review,r)};
}
// Where people talk about records this year.
export function feedKind(state){const y=E.year(state);return y>=2033?'future':E.has(state,'social')?'social':E.has(state,'forums')?'forum':'street';}
// Industry feedback: your label head, or Theo while labels are watching, and Danny Vance when there's noise.
function voices(state,song,review,r){
  const out=[],good=review.band==='rave'||review.band==='good';
  if(state.deal){
    const l=LABELS.find(x=>x.id===state.deal.label);
    const text=V.line(state,song.breakout?'exec_breakout':good?'exec_good':'exec_bad',{speaker:V.LABEL_EXECS[l.id],vars:{song:song.title},salt:song.id});
    out.push({who:execOf(state,l).name,role:`${execOf(state,l).title}, ${l.short}`,portraits:execOf(state,l).portraits,mood:good||song.breakout?'pleased':'skeptical',text});
  }else if(Object.values(state.labels?.rel??{}).some(x=>(x.interest??0)>=15)){
    const text=V.line(state,good?'scout_good':song.quality>=55?'scout_fine':'scout_bad',{speaker:'theo-banks',vars:{song:song.title},salt:song.id});
    out.push({who:SCOUT.name,role:SCOUT.role,portraits:SCOUT.portraits,mood:good?'pleased':'skeptical',text,scout:true});
  }
  if(song.breakout||state.hype>=45||song.type==='diss'||song.feature&&state.rivals.cast[song.feature.id].fans>state.fans){
    const text=song.type==='diss'?V.line(state,'danny_diss',{speaker:'danny',vars:{song:song.title,rival:rival(song.target)?.name},salt:song.id}):song.feature?`${song.feature.name} AND ${you(state)} on one record? My phones are melting.`:V.line(state,'danny_noise',{speaker:'danny',vars:{song:song.title},salt:song.id});
    out.push({who:'Danny Vance',role:'The Drop, Wave 97.1',portraits:'assets/npcs/interviewer/portraits.webp',mood:'pleased',text,danny:true});
  }
  return out;
}
// After a release: store the reactions and send the voices where they're heard.
export function afterRelease(state,song){
  song.reactions=react(state,song);
  for(const v of song.reactions.voices){
    if(v.scout||state.deal&&!v.danny)state.labels?.messages.unshift({month:state.month,label:state.deal?.label??null,text:v.scout?v.text:`${v.who}: ${v.text}`,unread:true});
    if(v.danny&&state.rivals)news(state,`Danny Vance on Wave 97.1: “${v.text.replace(/"([^"]*)"/g,'‘$1’')}”`);
  }
  if(song.breakout)breakout(state,song);
  peers(state,song);
  M.onRelease(state,song,song.target?rival(song.target)?.name:null);
  song.viral=Img.onRelease(state,song,song.target?rival(song.target)?.name:null);
  return song.reactions;
}
// A breakout makes the news in the words of its year, and Tez calls.
function breakout(state,song){
  const vars={song:song.title};
  if(state.rivals)news(state,V.say(state,'breakout_headline',{vars,salt:song.id}));
  state.messages??=[];
  state.messages.unshift({from:'producer',month:state.month,text:V.say(state,'breakout_producer',{speaker:'tez',vars,salt:song.id}),unread:true});
  state.messages.length=Math.min(state.messages.length,30);
}
// The people around you hear it too, each in their own voice: your day one, a rival who's paying attention, your manager.
function peers(state,song){
  if(!state.rivals||song.type==='album')return;
  const r=seeded(`peers:${song.id}:${song.title}`),b=song.reactions.review.band,vars={song:song.title};
  const good=b==='rave'||b==='good'||song.breakout,bad=b==='meh'||b==='pan';
  // Not every release: a few times a year at most, so the real conversations stay in the phone.
  const quiet=(who,months)=>{const v=state.voice??={recent:{}};v.said??={};if(state.month-(v.said[who]??-99)<months)return false;v.said[who]=state.month;return true;};
  const kade=state.rivals.rel[DAY_ONE];
  if(kade?.status==='friend'&&song.target!==DAY_ONE&&state.stats.releases>1&&r()<.6&&(good||bad||song.quality>=60)&&quiet(DAY_ONE,4))
    message(state,DAY_ONE,V.say(state,bad?'peer_song_bad':'peer_song_good',{speaker:DAY_ONE,vars,salt:song.id}));
  const watcher=Object.entries(state.rivals.rel).filter(([id,x])=>id!==DAY_ONE&&id!==song.target&&!['artist','settled'].includes(x.status)&&(x.mutual>=60||x.intensity>=40&&bad))
    .sort((a,c)=>c[1].attention-a[1].attention)[0];
  if(watcher&&(good||bad)&&r()<.4&&quiet('rival',6))message(state,watcher[0],V.say(state,bad?'peer_song_bad':'peer_song_good',{speaker:watcher[0],vars,salt:song.id}));
  if(state.manager&&state.indie&&(good||bad)&&r()<.5&&quiet('manager',4)){
    state.indie.messages.unshift({month:state.month,text:V.say(state,bad?'peer_song_bad':'peer_song_good',{speaker:'julian-hale',vars,salt:song.id}),unread:true,choice:null});
    state.indie.messages.length=Math.min(state.indie.messages.length,12);
  }
}
// An album gets a review and a feed too.
export function reactAlbum(state,album,songs){
  const fake={id:`album${album.title}`,title:album.title,critic:album.critic,quality:album.quality??Math.round(songs.reduce((n,s)=>n+s.quality,0)/songs.length),
    releasedMonth:state.month,monthlyStreams:songs.reduce((n,s)=>n+s.monthlyStreams,0),type:'album',
    parts:Object.fromEntries(['lyrics','hook','delivery','production','mix'].map(k=>[k,round(songs.reduce((n,s)=>n+C.songParts(s)[k],0)/songs.length)]))};
  const r=react(state,fake);r.voices=r.voices.filter(v=>!v.danny);
  return r;
}
