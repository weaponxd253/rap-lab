// What people say to you, from written content (docs/content-pipeline.md). Lines are picked by who is speaking, what just
// happened, the year, the place, how you get on, and what they've said lately. The career keeps an ID and the names in it,
// never a copy of the line. With no approved lines the game says what it always said. It never uses the game's dice.
import * as C from './career.js';
import * as E from './era.js';
import * as V from './voice.js';
import * as Arc from './career-arc.js';
import * as Music from './music-world.js';
import {CAST,rival} from './rivals.js';
import {producer as producerOf} from './beats.js';
import {relationship} from './producer-relations.js';
import {label as labelOf,execOf} from './labels.js';
import {person,head,orgOf,rel as standing} from './industry.js';
import {venue as room} from './live.js';
import {ENCORE_AT} from './show.js';
import {earnedIn} from './finance.js';
import {score as leverage} from './leverage.js';
import {cost as campaign} from './campaigns.js';
import {dnaOf,themeFamily,toneFamily} from './song-dna.js';
import {writer as writerOf} from './writer-data.js';
import {COUNT,MEMORIES,recall} from './memories.js';
import FACTS,* as Studio from './studio-facts.js';
import {ENGINEERS} from './mixing.js';
import {playable} from './content-format.js';
import {LYRIC_CONFIG,isLyricDevelopmentHost} from './lyric-config.js';

// ---------- what a line can be about ----------
export const KINDS={
  producer:{label:'Producer feedback',folder:'producers',situations:['weak-hook','strong-hook','strong-verse','weak-delivery','worn-out','repeating','great-record','rough-record']},
  studio:{label:'Studio conversation',folder:'producers',situations:['late-night','first-time','new-direction','small-talk','remember','clash','made-up','opening-up']},
  rivalry:{label:'Rivalry exchange',folder:'rivals',situations:['taunt','respect','you-won','they-won','remember']},
  interview:{label:'Interview opening',folder:'interviews',situations:['welcome','after-hit','after-slump','new-direction','comeback','remember','held-kept','held-broke','caught','turned-off','too-humble','dodged','denied','landed','landed-joke','landed-bold','landed-real','missed']},
  label:{label:'Label conversation',folder:'executives',situations:['pleased','worried','patient','remember']},
  management:{label:'Management discussion',folder:'executives',situations:['money','overwork','plateau','good-year']},
  collab:{label:'Collaboration request',folder:'rivals',situations:['interested','not-yet']},
  promoter:{label:'Promoter conversation',folder:'promoters',situations:['good-night','bad-night','come-back']},
  fans:{label:'Fan reaction',folder:'fans',situations:['love','repeating','new-direction','slump','comeback']},
  social:{label:'Social post',folder:'fans',situations:['release','album','show','anniversary']},
  friends:{label:'Friendship and loyalty',folder:'friends',situations:['check-in','proud','distance','worn-out','remember']},
  secrets:{label:'Keeping a secret',folder:'secrets',situations:['kept','asked','in-the-room','out']},
  turns:{label:'Setback or breakthrough',folder:'friends',situations:['decline','failed-direction','direction-landed','resurgence','first-hit','signed','first-show','award']},
  business:{label:'The business side',folder:'business',situations:['advice','good-room','bad-room','scouting','courting','mix']},
  answers:{label:'What they say back',folder:'answers',situations:['thanks','took-note','stood-firm','sorry','not-sorry','heard','confided','promised','kept','broke','fired-back','let-go','asked-after']}
};
export const KIND_IDS=Object.keys(KINDS);
// What a line can call things. A line whose names don't exist yet in this career is never picked.
export const VARIABLES={stage:'Your stage name',producer:'The producer\'s name',rival:'The rival\'s name',song:'The song it is about',album:'Your latest album',city:'Your home city',label:'Your label',manager:'Your manager',venue:'The last venue you played',years:'Years since you started',genre:'Your sound now',fans:'How many fans you have',old:'One of your older songs',direction:'The new direction',score:'The last review score',
  then:'The older song they remember',ago:'How long ago it was',quote:'What you said on air',show:'The show you said it on',told:'What you told them, when they ask about it later',since:'What you did after you said it'};
export const PLACEHOLDER=/\{([a-z]+)\}/g;
export const placeholders=text=>[...text.matchAll(PLACEHOLDER)].map(m=>m[1]);
// How somebody talks. A line written for a trait suits everyone who has it.
export const TRAITS=['blunt','formal','playful','warm','veteran','young','patient','ambitious','experimental','exacting'];
// Hand-set where the numbers in voice.js would miss who they are.
const PEOPLE={tez:['warm','playful','patient'],otis:['veteran','playful','patient'],metro:['ambitious','exacting','formal'],'dj-echo':['experimental','playful'],'leon-mercer':['veteran','exacting','formal'],'mara-vale':['experimental','patient'],
  'damon-daylight':['veteran','patient','warm'],'malik-redline':['ambitious','young','blunt'],'jules-low-tide':['patient','warm'],'imani-offgrid':['experimental','blunt'],'marcus-vega':['playful','ambitious'],'curtis-walker':['blunt','ambitious'],'reggie-knox':['veteran','warm'],saint:['exacting','formal','blunt'],ray:['veteran','warm','patient'],kai:['playful','warm','young'],'malcolm-ellis':['warm','patient','veteran'],'marcus-reid':['formal','veteran','exacting']};
// Who is really talking: a label's messages come from whoever runs it now.
export const personOf=(state,id)=>id?.startsWith('exec:')?head(id.slice(5),state)??id:id;
export function traitsOf(id){
  if(PEOPLE[id])return PEOPLE[id];const p=V.PROFILES[id],w=!p&&writerOf(id);if(w)return [w.loyalty>=70?'warm':w.bargain>=55?'blunt':'playful',...(w.discretion>=80?['formal']:[])];if(!p)return [];
  return [[p.directness>=75,'blunt'],[p.formality>=65,'formal'],[p.humor>=55,'playful'],[p.expressiveness>=70,'warm'],[p.gen<=-10,'veteran'],[p.gen>=0,'young'],[p.confidence>=85,'ambitious'],[p.professionalism>=85,'exacting']].filter(([yes])=>yes).map(([,t])=>t);
}

// ---------- what has to be true ----------
// A line that states a fact names it in `needs`, and is only said when the career bears it out. Lines never carry code:
// they can only use the checks written here.
const sessions=(s,id)=>s.songs.filter(x=>x.status!=='written'&&x.beat?.producer===id).length;
// The round a rival is talking about: the one they remember, or the last you two had. Either of you can lose by never answering.
const lastRound=(s,c)=>c.memory?.round??s.rivals?.rel?.[c.speaker]?.rounds?.at(-1)??null;
const lastNight=(s,months)=>s.live?.last&&s.month-s.live.last.month<=months?s.live.last:null;
// The show they're talking about, when it was yours and tonight's. `people` came; `crowd` is how loud they were, out of 100.
const tonight=(s,c)=>{const n=lastNight(s,0);return n&&n.where===c.venue?n:null;};
// What the song is made of (song-dna.js). An older song without a profile gets one worked out, never saved.
const dna=(s,x)=>x?.dna?.attributes??dnaOf(s,x);
const moving=(s,x)=>!!x&&x.type!=='diss'&&(dna(s,x).emotional>=72||['struggle','bonds'].includes(themeFamily(x))&&['inward','warm'].includes(toneFamily(x)));
// How like the six before it a record sounds, 0 to 1: genre, kind of song, direction, producer and profile.
const alike=(s,x)=>{if(!x)return 0;const b=s.songs.filter(q=>q.status==='released'&&q.id!==x.id).sort((p,q)=>p.releasedMonth-q.releasedMonth||p.id-q.id).slice(-6);return b.length<3?0:b.reduce((n,q)=>n+Arc.likeness(x,q),0)/b.length;};
// Months you were gone before you came back: out of the conversation, or with nothing out. Older saves only say it in words.
function goneFor(s){
  const h=s.arc?.history?.findLast(x=>x.kind==='resurgence'),said=Number(/^After (\d+) years/.exec(h?.text??'')?.[1]??0),m=s.songs.filter(x=>x.status==='released').map(x=>x.releasedMonth).sort((a,b)=>b-a);
  return Math.max(h?h.away??(said>=3?said*12-6:0):0,m.length>1&&s.month-m[0]<=3?m[0]-m[1]:0);
}
// Who runs your label, and since when: whoever took over (moves.js), or the person who was always there.
const headSince=s=>s.moves?.heads?.[s.deal?.label]?.month??-Infinity;
const madeHere=s=>s.songs.filter(x=>x.status==='released'&&x.label===s.deal?.label&&(x.breakout||(x.critic??0)>=82));
// A whole year of the same crowd: never more than 8% from today's, and about where it was twelve months ago.
const flat=s=>{const t=s.arc?.track??[];return t.length>=13&&Math.abs(s.fans/Math.max(1,t[0])-1)<.04&&t.every(n=>Math.abs(n/Math.max(1,s.fans)-1)<=.08);};
const fell=s=>{const a=s.arc??{},t=a.track??[];return t.length>=13&&s.fans<t[0]*.96||a.low!=null&&s.month-a.low>=12;};
// A stronger hand (leverage.js, 0 to 100): under "enough" six months ago and over it now, by this much, with a year's money to wait on.
// When thanks is for kind words about your work.
const PRAISED=['producer:strong-hook','producer:strong-verse','producer:great-record','friends:proud','turns:first-hit','turns:award','turns:first-show','turns:direction-landed','turns:resurgence','label:pleased','management:good-year','promoter:good-night','business:good-room','business:scouting'];
// Under this trust, a writer starts talking (scandal.js). Past this much resentment nobody covers for you. A producer you
// barely know isn't sore, so for them it's only whether you've fallen out.
export const SORE={trust:25,resentment:40,producer:10};
export const HAND={enough:60,better:5,cash:18000};
export const CHECKS={
  'their-single':['The single they mean is the last thing you put out for them, in the last six months, and it sold above plan',(s,c)=>{const x=c.song,d=s.deal;return !!x&&!!d&&x.label===d.label&&!x.album&&s.month-x.releasedMonth<=6&&(d.lastRatio??0)>=1&&!(s.albums??[]).some(a=>a.label===d.label&&a.month>=x.releasedMonth);}],
  'signed-you':['The person talking is the one who signed you',s=>!!s.deal&&headSince(s)<=s.deal.signed],
  'their-watch':['You said it while you were on their label, and while they ran it',(s,c)=>!!s.deal&&c.memory?.month>=Math.max(s.deal.signed,headSince(s))],
  'sharp-words':['What you said was the kind of thing that starts arguments',(s,c)=>!!c.memory?.sharp],
  'big-seller':['The record was a commercial hit',(s,c)=>!!s.songs.find(x=>`song:${x.id}`===c.memory?.key)?.breakout],
  'newest-hit':['You haven\'t had a hit for this label since',(s,c)=>c.memory?.month!=null&&!madeHere(s).some(x=>x.releasedMonth>c.memory.month)],
  'quarter-open':['The quarter has at least a month left',s=>s.month%3<2],
  'fallen':['You were big, you\'ve been slipping for a year, and they\'ve had you for a year',s=>!!s.deal&&s.month-s.deal.signed>=12&&((s.stats?.peakFans??0)>=1e5||s.songs.some(x=>x.breakout))&&fell(s)],
  'backed-you':['They pushed for you in the last two years, and it was this person',s=>{const b=s.deal?.backed;return !!b&&s.month>b.month&&s.month-b.month<=24&&b.by===personOf(s,`exec:${s.deal.label}`);}],
  'earning':['Good money came in over the last three months',s=>[0,1,2].reduce((n,i)=>n+earnedIn(s,s.month-i),0)>=15000],
  'flat-year':['Twelve months of the same crowd',s=>flat(s)],
  'growing':['A quarter more fans than a year ago',s=>{const t=s.arc?.track??[];return t.length>=13&&s.fans>=t[0]*1.25;}],
  'year-together':['They have managed you for a year',s=>s.month-(s.manager?.since??Infinity)>=12],
  'half-year-together':['They have managed you for six months',s=>s.month-(s.manager?.since??Infinity)>=6],
  'cash-falling':['You have less in the bank than three months ago',s=>{const t=s.finance?.track?.findLast(x=>x[0]<=s.month-3);return !!t&&s.cash<t[1];}],
  'can-spend':['There is money for a real campaign three times over',s=>s.cash>=campaign(s,['radio','street'])*3],
  'stronger-hand':['Six months ago you had to take what was offered. Now you could walk away',s=>{const was=s.dialogue?.hand?.find(x=>x[0]===s.month-6),now=leverage(s);return !!was&&was[1]<HAND.enough&&now>=HAND.enough&&now-was[1]>=HAND.better&&s.cash>=HAND.cash;}],
  'went-over':['You came back out for an encore, past the end of the set',(s,c)=>!!c.night?.encore],
  'room-awake':['The crowd was with you: energy 50 or more',(s,c)=>(c.night?.crowd??0)>=50],
  'room-loud':['The crowd was loud enough to call you back out',(s,c)=>(c.night?.crowd??0)>=ENCORE_AT],
  'room-gone':['The crowd was about as loud as a crowd gets: energy 90 or more',(s,c)=>(c.night?.crowd??0)>=90],
  'went-well':['A good night: a B or better',(s,c)=>['S','A','B'].includes(c.night?.grade)],
  'new-here':['One of your first five nights in the room',(s,c)=>(c.night?.shows??99)<=5],
  'being-asked':['Somebody is asking who wrote it, right now',(s,c)=>!!c.memory?.asking],
  'never-asked':['Nobody has ever asked who wrote it',(s,c)=>!!c.memory&&!c.memory.asked],
  'good-terms':['You haven\'t treated them badly',(s,c)=>{const r=person(c.speaker)&&standing(s,c.speaker);return !r||(producerOf(c.speaker)?r.resentment<SORE.producer:r.trust>=SORE.trust&&r.resentment<SORE.resentment);}],
  'nothing-owed':['No argument over money is open between you',(s,c)=>!(s.disputes?.open??[]).some(x=>x.who===c.speaker)],
  'signed-quiet':['They signed to say nothing',(s,c)=>!!c.memory?.agreed],
  'not-from-you':['It came out some other way than you saying so',(s,c)=>!!c.memory&&!c.memory.owned],
  'praised':['You\'re thanking them for liking what you did',(s,c)=>PRAISED.includes(`${c.to?.kind}:${c.to?.situation}`)],
  'advised':['You\'re taking advice on the music or the business',(s,c)=>['producer','management'].includes(c.to?.kind)||c.to?.situation==='advice'],
  'about-the-music':['It\'s about the music, not about resting or staying in touch',(s,c)=>c.to?.kind==='producer'&&c.to.situation!=='worn-out'||c.to?.situation==='failed-direction'],
  'first-told':['You haven\'t told them something like this before',(s,c)=>!!c.to&&!c.knew],
  'same-room':['You\'re in the studio together',(s,c)=>c.to?.kind==='studio'],
  'counted-on':['They were waiting on you, not just hoping you\'d rest',(s,c)=>!!c.promise&&c.promise.k!=='rest'],
  'statement-in':['You\'ve been signed long enough to have had a statement',s=>!!s.deal&&s.month-(s.deal.signed??s.month)>=3],
  'never-signed':['No label has signed you yet',s=>!s.deal&&!s.pastDeals?.length],
  'billed-under':['He put you on under somebody else\'s name',(s,c)=>c.night?.from==='curtis-walker'&&['opening','support'].includes(c.night.bill)],
  'not-out-yet':['The song he mixed isn\'t out yet',(s,c)=>c.song?.status==='recorded'],
  'first-year-manager':['Your manager joined in your first year',s=>(s.manager?.since??99)<12],
  'sales-good':['The last record sold above plan',s=>(s.deal?.lastRatio??0)>=1],
  'sales-low':['The last record sold below plan',s=>(s.deal?.lastRatio??1)<.9],
  'big-label':['The label is big enough to have a board',s=>['sterling','crossline'].includes(s.deal?.label)],
  'early-manager':['Your manager joined in your first two years',s=>!!s.manager&&(s.manager.since??99)<=24],
  'had-sound':['The sound you left had worked: three releases before the change, and a hit or two good reviews',s=>{const b=s.arc?.bet,x=b?s.songs.filter(q=>q.status==='released'&&q.releasedMonth<=b.month&&q.musicReception?.genre!==b.genre):[];return x.length>=3&&(x.some(q=>q.breakout)||x.filter(q=>(q.critic??0)>=70).length>=2);}],
  'new-work':['Something in the new direction is out',s=>{const b=s.arc?.bet;return !!b&&s.songs.some(q=>q.status==='released'&&q.releasedMonth>=b.month&&q.musicReception?.genre===b.genre);}],
  'has-staff':['Somebody answers your phone',s=>!!s.manager||Object.values(s.team?.staff??{}).some(Boolean)],
  'coming-up':['Fewer than 100,000 fans',s=>s.fans<1e5],
  'not-famous':['Fewer than 20,000 fans',s=>s.fans<2e4],
  'three-years':['Three years in or more',s=>s.month>=36],
  'half-empty':['A show in the last six months was half empty',s=>{const n=lastNight(s,6),v=n&&room(n.venue);return !!v&&n.people!=null&&n.people*2<=v.max;}],
  'small-room':['The room held 3,000 or fewer',s=>(lastNight(s,1)?.people??Infinity)<=3000],
  'sold-shirts':['You have sold merch',s=>(s.merch?.sold??0)>0],
  'had-press':['Three interviews or more',s=>(s.media?.press?.length??0)>=3],
  'been-here':['You have been on this show before',(s,c)=>!!c.outlet&&(s.media?.press??[]).some(p=>p.outlet===c.outlet)],
  'four-tracks':['The album has four tracks or more',s=>(s.albums?.at(-1)?.tracks??0)>=4],
  'second-verse':['The song has a second verse',(s,c)=>(c.song?.lyricDraft?.sections??[]).filter(x=>x.kind==='verse').length>=2],
  'angry-words':['The words are angry',(s,c)=>c.song?.type==='diss'||['defiant','tense'].includes(c.song?.lyricDraft?.tone)],
  'worked-before':['Two songs together or more',(s,c)=>sessions(s,c.speaker)>=2],
  'three-together':['Three songs together or more',(s,c)=>sessions(s,c.speaker)>=3],
  'rival-record':['Their next record is close',(s,c)=>{const n=s.rivals?.cast?.[c.speaker]?.nextDrop;return n!=null&&n-s.month<=2;}],
  'you-answered':['You put something out in that round',(s,c)=>{const x=lastRound(s,c);return !!x&&x.yours!=null;}],
  'never-answered':['You never answered in that round',(s,c)=>{const x=lastRound(s,c);return !!x&&x.yours==null;}],
  'they-answered':['They put something out in that round',(s,c)=>{const x=lastRound(s,c);return !!x&&x.theirs!=null;}],
  'on-record':['The round was songs, not a live battle',(s,c)=>{const x=lastRound(s,c);return !!x&&x.by!=='battle';}],
  'have-record':['You have a record out',s=>s.songs.some(x=>x.status==='released')],
  'no-song-together':['You two have never made a song together',(s,c)=>!s.songs.some(x=>x.feature?.id===c.speaker)],
  'loud-crowd':['The crowd was loud enough to call you back out',(s,c)=>(tonight(s,c)?.crowd??0)>=ENCORE_AT],
  'moving':['The song means something: an emotional record, or heavy words said gently',(s,c)=>moving(s,c.song)],
  'words-land':['A moving song with strong words',(s,c)=>moving(s,c.song)&&(dna(s,c.song).lyrical>=75||dna(s,c.song).narrative>=70)],
  'for-dancing':['A song a wedding could dance to',(s,c)=>{if(!c.song||c.song.type==='diss'||themeFamily(c.song)==='struggle'||toneFamily(c.song)==='inward')return false;const d=dna(s,c.song);return d.energy>=50&&(d.hook>=65||d.melodic>=70);}],
  'same-sound':['The last few records sound alike',(s,c)=>alike(s,c.song)>=.6],
  'influence':['Three artists have named you as an influence',s=>(s.artistry?.influence??[]).filter(x=>x.from==='player').length>=3],
  'well-ordered':['The running order is strong',s=>(s.albums?.at(-1)?.marks?.sequencing??0)>=90],
  'holds-together':['The album holds together as one piece',s=>(s.albums?.at(-1)?.cohesion?.score??0)>=72],
  'long-gone':['Two years or more out of the conversation, or with nothing out, before this',s=>goneFor(s)>=24],
  'fans-20k':['20,000 fans or more',s=>s.fans>=2e4],
  'fans-100k':['100,000 fans or more',s=>s.fans>=1e5],
  'was-big':['You once had 100,000 fans',s=>Math.max(s.stats?.peakFans??0,s.fans)>=1e5],
  'well-liked':['The song is a hit, or critics gave it 70 or more',(s,c)=>!!c.song&&(!!c.song.breakout||(c.song.critic??0)>=70)],
  'good-album':['Critics gave the album 70 or more',s=>(s.albums?.at(-1)?.critic??0)>=70],
  'not-a-diss':['The song isn\'t a diss track',(s,c)=>!!c.song&&c.song.type!=='diss'],
  'tiny-room':['The crowd was 500 or fewer',(s,c)=>(tonight(s,c)?.people??Infinity)<=500],
  'holds-in-hand':['Records come out on vinyl, tape or CD this year',s=>E.physical(E.year(s))],
  'first-year-done':['A year in or more',s=>s.month>=12],
  'first-deal':['It is your first deal',s=>!!s.deal&&!s.pastDeals?.length],
  'on-a-copy':['Records came out on vinyl, tape or CD the year it was released',(s,c)=>c.memory?.month!=null&&E.physical(s.startYear+Math.floor(c.memory.month/12))],
  'years-ago':['It came out three years ago or more',(s,c)=>c.memory?.month!=null&&s.month-c.memory.month>=36],
  ...FACTS   // what a producer can say in the studio
};
// Something they wouldn't tell just anybody. Said once, by somebody who trusts you.
export const personal=e=>!!e.needs?.includes('trusted');
export const holds=(state,entry,ctx={})=>(entry.needs??[]).every(n=>!!CHECKS[n]?.[1](state,ctx));

// ---------- the library ----------
let entries=[],byId=new Map(),drafts=false,clean=false;
// Strong language can be switched off. The line is skipped and somebody says something else.
export const setClean=on=>{clean=!!on;};
export const isClean=()=>clean;
export function install(list,{allowDrafts=false}={}){
  const ids=new Set();for(const e of list){if(ids.has(e.id))throw new Error(`Duplicate dialogue ID: ${e.id}`);ids.add(e.id);}
  drafts=allowDrafts;byId=new Map(list.map(e=>[e.id,Object.freeze(e)]));entries=list.filter(e=>playable(e,{drafts:allowDrafts}));return entries.length;
}
export const status=()=>({count:entries.length,drafts});
// Players get the released pack. On a developer's own machine the drafts are there too, to be heard in place.
export async function load({fetcher=globalThis.fetch,location=globalThis.location,allowDrafts=LYRIC_CONFIG.allowDraftContentInDevelopment}={}){
  const read=async f=>{const r=await fetcher(f,{cache:'no-cache'});if(!r.ok)throw new Error(`Content unavailable: ${f}`);return r.json();};
  if(allowDrafts&&isLyricDevelopmentHost(location)){try{const m=await read('content/manifests/manifest.json'),packs=await Promise.all(m.packs.filter(p=>p.type==='dialogue').map(p=>read(`content/${p.path}`)));return install(packs.flatMap(p=>p.entries),{allowDrafts:true});}catch{/* no working files here: use the released pack */}}
  const pack=await read('assets/content/dialogue.json');
  if(pack.entries.some(e=>!['released','archived'].includes(e.status)))throw new Error('The released dialogue contains unapproved lines.');
  return install(pack.entries);
}

// ---------- picking ----------
// Said where anybody can hear it. Nothing secret is ever said there.
export const ON_AIR=['fans','social','interview'];
export const RAISED=80;   // how many things people have already brought up are kept, so nobody tells the same story twice
export const KEEP=60,REST=12,QUIET=24,SAME=30,FEED_AGAIN=48;   // months before a line is heard again, from a crowd, and from the same person; and in the feed
export const FRIENDS=['friends','turns'],FEED=['fans','social'],BOSSES=['label','management'],NEW_FIRST=[...FRIENDS,...FEED,...BOSSES,'secrets','promoter','business','answers'];
export function ensure(state){const d=state.dialogue??={version:1};d.used??={};d.lines??=[];d.nextId??=1;d.raised??=[];
  d.heard??=[...new Set(d.lines.filter(x=>NEW_FIRST.includes(x.kind)).map(x=>x.id))];return d;}   // what friends, fans and the people you work for have said, for good: new things first
export function names(state,ctx={}){
  const released=state.songs.filter(s=>s.status==='released'),song=ctx.song??released.at(-1),old=released.find(s=>s!==song&&state.month-s.releasedMonth>=36&&(s.critic??0)>=70),q=t=>t&&`"${t.replace(/"/g,'\'')}"`;
  const all={stage:state.build.name?.trim(),producer:ctx.producer&&producerOf(ctx.producer)?.short,rival:ctx.rival&&rival(ctx.rival)?.name,song:q(song?.title),album:q(state.albums?.at(-1)?.title),city:state.build.scene?.includes('/')?null:state.build.scene,label:state.deal&&labelOf(state.deal.label)?.short,
    manager:state.manager&&C.managerShort(state),venue:ctx.venue??state.live?.last?.where,years:state.month>=24?COUNT[Math.floor(state.month/12)]??String(Math.floor(state.month/12)):null,genre:Music.GENRES[song?.musicReception?.genre]?.label.toLowerCase(),fans:state.fans>=1000?short(state.fans):null,old:q(old?.title),direction:state.arc?.bet?.label?.toLowerCase(),score:song?.critic!=null?String(song.critic):null,told:ctx.told,...ctx.vars};
  return Object.fromEntries(Object.entries(all).filter(([,v])=>v));
}
const short=n=>n>=1e6?`${+(n/1e6).toFixed(1)} million`:`${Math.round(n/1000)},000`;
export function eligible(entry,state,{kind,situation,speaker=null,region=null,bond=50,known={},ctx={}}){
  const year=E.year(state),who=personOf(state,speaker);
  return entry.kind===kind&&entry.situations.includes(situation)&&year>=entry.eraFrom&&(entry.eraTo==null||year<=entry.eraTo)&&V.fits(state,entry.text)&&(!entry.speakers?.length||entry.speakers.includes(speaker)||entry.speakers.includes(who))
    &&(!entry.regions?.length||entry.regions.includes(region))&&(!entry.bond||bond>=entry.bond[0]&&bond<=entry.bond[1])&&!(clean&&entry.explicit)&&placeholders(entry.text).every(v=>known[v])&&leads(entry,ctx)&&(!entry.follows||ctx.promise?.said===entry.follows)&&holds(state,entry,{...ctx,speaker:who});
}
// A host who opens with a question has to be on their way to the first one: `leads` names the questions it runs into, and
// "same" is the question your quoted answer was given to. Anything else would leave you with two questions and one answer.
export const leads=(entry,ctx)=>!entry.leads||ctx.lead!=null&&entry.leads.some(id=>id==='any'||(id==='same'?ctx.memory?.said!=null&&ctx.asked?.(ctx.memory.said)===ctx.lead:id===ctx.lead&&(id!=='rival'||!ctx.memory?.of||ctx.memory.of===ctx.rival)&&(id!=='breakout'||!ctx.memory||ctx.memory.key===ctx.big)));
// Everything they could say right now, and how well each line suits them.
function pool(state,kind,situation,{speaker=null,region=null,bond=50,skill=50,...ctx}={}){
  const d=ensure(state),known=names(state,ctx),who=personOf(state,speaker),traits=traitsOf(who),place=region??producerOf(speaker)?.marketId??Music.region(state.build.scene)?.id,now=state.month;
  // What they could bring up, newest first, less what they already have.
  const cache={},memory=e=>e.about?(cache[e.about]??=recall(state,e.about,who,{onAir:ON_AIR.includes(kind),outlet:ctx.outlet,song:ctx.song}).filter(m=>!d.raised.includes(`${who}|${m.key}`))).find(m=>holds(state,e,{...ctx,speaker:who,memory:m}))??false:null;
  return entries.map(e=>{if(e.kind!==kind||!e.situations.includes(situation)||e.once&&d.heard.includes(e.id))return null;const m=memory(e);if(e.about&&!m||personal(e)&&Studio.toldBefore(state,who,e.id)||!eligible(e,state,{kind,situation,speaker,region:place,bond,known:{...known,...m?.vars},ctx:{...ctx,memory:m||null}}))return null;
    const at=d.used[e.id],last=now-at>SAME?null:at,mine=d.used[`${speaker}|${e.id}`];if(last!=null&&now-last<(speaker?REST:QUIET)||mine!=null&&now-mine<SAME)return null;
    const suits=(e.voices??[]).filter(t=>traits.includes(t)).length;if(e.voices?.length&&speaker&&traits.length&&!suits)return null;
    return {e,m,speaker,situation,vars:{...known,...m?.vars},w:1+suits*2+(e.speakers?.length?4:0)+(e.regions?.length?2:0)+(e.bond?1:0)+placeholders(e.text).length*.3+(e.level?1-Math.abs(e.level-skill)/100:0)-(last!=null?.6:0)};}).filter(Boolean);
}
const toss=(state,list,key)=>{const r=V.seeded(`say:${state.artistId??''}:${key}:${state.month}:${ensure(state).nextId}`);let at=r()*list.reduce((n,x)=>n+x.w,0);return list.find(x=>(at-=x.w)<=0)??list.at(-1);};
// One line, or null when nothing written fits. It is remembered, so nobody repeats themselves.
export function pick(state,kind,situation,ctx={}){
  // A line that follows up on one of their own goes first: they remember what they told you.
  const all=pool(state,kind,situation,ctx),due=all.filter(x=>x.e.follows),unheard=all.filter(x=>!ensure(state).heard.includes(x.e.id)),list=due.length?due:kind==='answers'&&unheard.length?unheard:all;return list.length?utter(state,toss(state,list,`${kind}:${situation}:${ctx.speaker??''}`)):null;
}
function utter(state,{e,m,speaker,situation,vars:all}){
  const d=ensure(state),who=personOf(state,speaker),now=state.month,kind=e.kind;
  d.used[e.id]=now;if(speaker)d.used[`${speaker}|${e.id}`]=now;for(const k in d.used)if(now-d.used[k]>FEED_AGAIN)delete d.used[k];
  const vars=Object.fromEntries(placeholders(e.text).map(v=>[v,all[v]]));
  if(m){d.raised.push(`${who}|${m.key}`);d.raised.splice(0,Math.max(0,d.raised.length-RAISED));}
  if(personal(e))Studio.told(state,d,who,e.id);
  if((e.once||NEW_FIRST.includes(kind))&&!d.heard.includes(e.id))d.heard.push(e.id);
  return {id:e.id,vars,kind,situation,speaker};
}
export const render=line=>{const e=byId.get(line.id);return e?e.text.replace(PLACEHOLDER,(_,v,at)=>{let x=line.vars[v]??'';if(v==='quote'&&/^ [a-z]/.test(e.text.slice(at+7)))x=x.replace(/\.(['’]?)"$/,'$1"');   // no full stop when their sentence goes on
  return x&&/(^|[.?!] )$/.test(e.text.slice(0,at))&&['years','direction','genre'].includes(v)?x[0].toUpperCase()+x.slice(1):x;}):null;};
function keep(state,line,extra={}){if(!line)return null;const d=ensure(state),x={n:d.nextId++,month:state.month,...line,...extra};d.lines.push(x);d.lines.splice(0,Math.max(0,d.lines.length-KEEP));return x;}
// One line from somebody, kept: what replies.js uses.
export function speak(state,kind,situation,from,ctx={},extra={}){return entries.length?keep(state,pick(state,kind,situation,{speaker:from,...(producerOf(from)?{producer:from}:{}),...ctx}),{from,...extra}):null;}
const quiet=(state,kind,months)=>!ensure(state).lines.some(x=>x.kind===kind&&state.month-x.month<months);

// ---------- when people talk ----------
// Where things stand after an argument with a producer: still sore for four months, or over it when something has gone right since.
const said=(state,id,s)=>{const r=Studio.row(state,id);return ensure(state).lines.some(x=>x.situation===s&&x.from===id&&x.month>=(r?.month??0));};
const sore=(state,id)=>Studio.sore(state,id)&&!said(state,id,'clash');
const healed=(state,id)=>Studio.healed(state,id)&&!said(state,id,'made-up');
// Whether it has been long enough since they last talked about old times.
const spare=(state,from,months)=>!ensure(state).lines.some(x=>x.situation==='remember'&&(from?x.from===from:x.where==='phone')&&state.month-x.month<months);
const repeating=state=>(state.arc?.fatigue??0)>=Arc.WATCH.fatigue;
// The producer, after a take. What they noticed most.
export function onRecorded(state,song,{session=null}={}){
  const id=song.beat?.producer;if(!id||!producerOf(id)||song.beat.id==='house')return null;const p=C.songParts(song),r=relationship(state,id),bond=Math.round((r.trust+r.chemistry)/2);
  const first=state.songs.filter(s=>s.status!=='written'&&s.beat?.producer===id).length===1;
  const list=[[song.worn>=3,'producer','worn-out'],[first,'studio','first-time'],[state.arc?.bet?.status==='open'&&state.arc.bet.results.length===0,'studio','new-direction'],[song.quality>=84,'producer','great-record'],[repeating(state),'producer','repeating'],[p.hook!=null&&p.hook<50,'producer','weak-hook'],[p.delivery<48,'producer','weak-delivery'],[p.hook>=78,'producer','strong-hook'],[p.lyrics>=80,'producer','strong-verse'],[song.quality<52,'producer','rough-record'],[sore(state,id),'studio','clash'],[healed(state,id),'studio','made-up'],[Studio.trusted(state,id)&&!ensure(state).lines.some(x=>x.situation==='opening-up'&&x.from===id&&state.month-x.month<30),'studio','opening-up'],[spare(state,id,9),'studio','remember'],[(state.actionsLeft??7)<=1,'studio','late-night'],[true,'studio','small-talk']];
  for(const [yes,kind,situation]of list){if(!yes)continue;const line=pick(state,kind,situation,{speaker:id,producer:id,song,session,bond,skill:p.lyrics});if(line)return keep(state,line,{from:id,where:'studio',songId:song.id});}
  return null;
}
// Listeners, after a release. They show up in the feed.
export function onReleased(state,song,{album=false}={}){
  const a=state.arc??{},situation=a.bet&&['open','connected'].includes(a.bet.status)&&state.month-a.bet.month<12?'new-direction':repeating(state)?'repeating':(a.moment??72)<45?'slump':(song.critic??0)>=70?'love':null;
  welcomeBack(state,song);
  // One post a release. What it says about where you are comes first; otherwise somebody loves it, or it's all over town.
  const town=quiet(state,'social',2)&&['social',album?'album':'release'],love=['fans','love'],turn=album||V.seeded(`post:${state.artistId??''}:${song.id}`)()<.5;
  feedSays(state,(situation&&situation!=='love'?[['fans',situation],town]:situation?turn?[town,love]:[love,town]:[town]).filter(Boolean),{song});
}
// Coming back is its own moment: said once, on top of whatever the record gets, and even when an old song did it for you.
function welcomeBack(state,song){
  const h=state.arc?.history?.findLast(x=>x.kind==='resurgence');if(!h||state.month-h.month>=3||!since(state,'comeback',12))return null;
  return feedSays(state,[['fans','comeback']],{song});
}
// Fans post something you've never read before anything you have, and nothing comes back for four years: a stranger's story
// under somebody else's name gives the game away.
export function feedSays(state,tries,ctx={}){
  const d=ensure(state),lists=tries.map(([kind,s])=>pool(state,kind,s,ctx).filter(x=>!(state.month-d.used[x.e.id]<FEED_AGAIN)));
  const list=lists.map(l=>l.filter(x=>!d.heard.includes(x.e.id))).find(l=>l.length)??lists.find(l=>l.length);
  return list?keep(state,utter(state,toss(state,list,`${list[0].e.kind}:${list[0].situation}:feed`)),{where:'feed'}):null;
}
// night: how it went at the Underground, for the man who owns it. He writes that night, about that night, and not after every one.
export function onShow(state,{grade,venue,night=null,play=null}){
  if(since(state,'show',4)&&['S','A'].includes(grade))feedSays(state,[['social','show']],{venue});
  if(night&&quiet(state,'promoter',6)&&V.seeded(`reggie:${state.artistId??''}:${state.stats.shows}`)()<REGGIE&&again(state,'promoter',['S','A'].includes(grade)?'good-night':grade==='D'?'bad-night':'come-back','reggie-knox',{venue,night}))return;
  if(play)houseSays(state,play);
}
// Whoever else works the room, the same night: MC Showtime at the Underground, Marcus Vega in the rooms he books, Curtis Walker
// in the big ones, unless he still owes you for the last one.
function houseSays(state,play){
  if(!quiet(state,'business',5)||V.seeded(`house:${state.artistId??''}:${state.stats.shows}`)()>=REGGIE)return;
  const met=new Set(state.industry?.known??[]),good=['S','A'].includes(play.grade),bad=play.grade==='D',room=good?'good-room':bad?'bad-room':null,f=state.politics?.flags??{};
  // Freezing where only he could see it is an ordinary night, not one where the room walked out.
  const who=play.id==='underground'?(good||play.grade==='C')&&['mc-showtime',good?'good-room':'bad-room']:room&&(good&&['meridian','summit','stadium'].includes(play.id)&&met.has('curtis-walker')&&!f.curtisLate&&!f.curtisBounced&&play.from!=='marcus-vega'?['curtis-walker',room]:['velvet','majestic','meridian'].includes(play.id)&&!['curtis-walker','label'].includes(play.from)&&['marcus-vega',room]);
  if(who&&rested(state,who[0]))again(state,'business',who[1],who[0],{venue:play.where,night:play});
}
const rested=(state,id)=>!(state.dialogue?.lines??[]).some(l=>l.kind==='business'&&l.from===id&&state.month-l.month<12);   // a year between messages from the same person
// The opening of an interview: what the host says before the first question.
export const saidAboutSomebody=state=>MEMORIES['quote-somebody'].all(state).length>0;
// Why the host has you on, most pressing first: a comeback, a hit, a new sound, a quiet spell, something you did before, or nothing.
export function occasions(state,{old=true}={}){
  const a=state.arc??{},h=a.history?.at(-1);
  return [[h?.kind==='resurgence'&&state.month-h.month<8,'comeback'],[!!bigNow(state),'after-hit'],[a.bet&&state.month-a.bet.month<10,'new-direction'],[(a.moment??72)<45,'after-slump'],[old&&V.seeded(`old:${state.artistId??''}:${state.month}`)()<.6,'remember'],[true,'welcome']].filter(x=>x[0]).map(x=>x[1]);
}
const bigNow=state=>state.songs.findLast(s=>s.breakout&&state.month-s.releasedMonth<8);
export function onInterview(state,hosts,{outlet=null,old=true,lead=null,rival=null,asked=null}={}){
  const list=[hosts].flat(),hostId=list[Math.floor(V.seeded(`host:${state.artistId??''}:${outlet??''}:${state.month}`)()*list.length)];
  for(const s of occasions(state,{old})){const line=pick(state,'interview',s,{speaker:hostId,outlet,lead,asked,big:`song:${state.songs.findLast(x=>x.breakout)?.id}`,...(rival?{rival}:{}),...(s==='after-hit'?{song:bigNow(state)}:{})});if(line)return line;}
  return null;
}
// What the host says to an answer: caught saying the opposite, put off by it, or a reaction to the kind of answer it was.
const TOOK={witty:'landed-joke',bold:'landed-bold',shots:'landed-bold',confront:'landed-bold',challenge:'landed-bold',side:'landed-bold',story:'landed-real'};
export function onAnswer(state,host,{approach,trait=null,success,disliked=false,caught=null,denies=false}){
  for(const s of caught?['caught']:disliked?[denies&&'denied',{humble:'too-humble',mysterious:'dodged'}[trait]??'turned-off'].filter(Boolean):success?[TOOK[approach],'landed'].filter(Boolean):['missed']){const x=pick(state,'interview',s,{speaker:host,vars:caught?{show:caught}:{}});if(x)return render(x);}
  return null;
}
// ---------- friends ----------
// Kade, who grew up with you, while you two are good; and Tez, always. A line with `prefers` belongs to one of them, and the
// other says it less often: Kade has the personal things, Tez the music and the career. Something you've never heard comes
// first, over everything that fits, and nothing comes back inside SAME months, whoever says it.
export const PREFER=4,REST_WEEKS=52;
export function friendsOf(state){const k=state.rivals?.rel?.['young-kade'];return [...(k&&k.status!=='rival'&&(k.mutual??0)>=20?['young-kade']:[]),'tez'];}
export function friendSays(state,kind,situations,ctx={}){
  const d=ensure(state),who=friendsOf(state),lists=situations.map(s=>who.flatMap(p=>pool(state,kind,s,{speaker:p,...ctx}).filter(x=>!(state.month-d.used[x.e.id]<SAME)).map(x=>({...x,w:x.w*(who.length>1&&x.e.prefers?x.e.prefers===p?PREFER:1:1)}))));
  const list=lists.map(l=>l.filter(x=>!d.heard.includes(x.e.id))).find(l=>l.length)??lists.find(l=>l.length);if(!list)return null;
  const x=toss(state,list,`${kind}:${list[0].situation}:friends`),line=utter(state,x);if(x.situation==='worn-out')d.tired=C.weekIndex(state);
  return keep(state,line,{from:x.speaker,where:'phone',unread:true});
}
// Being told you look tired once a year is care. Every five months it's nagging. Either of them counts.
// Your manager keeps the same rule, and neither of them starts within half a year of the other.
export function mayWorry(state,who='friends'){
  const d=ensure(state),now=C.weekIndex(state),ok=(at,n)=>at==null||now-at>=n,friend=toldTired(state,'friends','worn-out','tired'),boss=toldTired(state,'management','overwork','fussed');
  return who==='friends'?ok(friend,REST_WEEKS)&&ok(boss,REST_WEEKS/2):ok(boss,REST_WEEKS)&&ok(friend,REST_WEEKS/2);
}
const toldTired=(state,kind,situation,key)=>{const d=state.dialogue,m=d.lines.findLast(x=>x.kind===kind&&x.situation===situation)?.month;return d[key]??(m==null?null:m*C.WEEKS_PER_MONTH);};

// ---------- the people you work for, and who works for you ----------
// Your label's head and your manager, while they still are. New things first, and nothing twice inside four years, whoever
// says it. The line keeps who said it, so a new head never gets the old one's words.
export const REGGIE=.6;   // how often he has something to say, once he's been quiet for half a year
// Said by somebody who doesn't repeat themselves: new things first, and nothing twice in four years.
function again(state,kind,situation,from,ctx={}){
  const d=ensure(state),list=pool(state,kind,situation,{speaker:from,...ctx}).filter(x=>!(state.month-d.used[x.e.id]<FEED_AGAIN)),fresh=list.filter(x=>!d.heard.includes(x.e.id)),turn=fresh.filter(x=>x.e.needs?.includes('stronger-hand')),from2=turn.length?turn:fresh.length?fresh:list;if(!from2.length)return null;
  const line=utter(state,toss(state,from2,`${kind}:${situation}:${from}`));if(situation==='overwork')d.fussed=C.weekIndex(state);
  return keep(state,line,{from,by:personOf(state,from),where:'phone',unread:true});
}
// Whether the person who said this still has the job. An older line without a name on it is judged by when it was said.
export function current(state,line){
  if(line.kind==='management')return state.manager?.id===line.from&&line.month>=(state.manager.since??0);
  if(!line.from?.startsWith('exec:'))return true;
  return state.deal?.label===line.from.slice(5)&&line.month>=(state.deal.signed??0)&&!former(state,line);
}
// Who said it, when it was whoever ran the label before.
export function former(state,line){
  const l=line.from?.startsWith('exec:')&&line.from.slice(5);if(!l)return null;const now=personOf(state,line.from);
  const by=line.by??(line.month<(state.moves?.heads?.[l]?.month??-1)?state.moves.history?.findLast(h=>h.kind==='exec'&&h.label===l&&h.month>=line.month)?.a??head(l,null):now);
  return by&&by!==now?by:null;
}

// How long since anybody said this kind of thing.
const since=(state,situation,n)=>!(state.dialogue?.lines??[]).some(x=>x.situation===situation&&state.month-x.month<n);
const won=state=>since(state,'award',24)&&state.seasons?.awards?.[0]&&state.month-(state.seasons.yearStart?.month??-99)<=1&&state.seasons.awards.some(a=>a.win&&a.year===state.seasons.awards[0].year);
// Your first show was this month or last, however many you've squeezed in since. An older save that didn't keep them all isn't guessed at.
const debut=state=>{const p=Object.values(state.live?.played??{}),n=state.stats.shows;return n===1||n>1&&p.reduce((k,x)=>k+x.shows,0)===n&&state.month-Math.min(...p.map(x=>x.first))<=1&&since(state,'first-show',12);};
// The people around the music, when they'd have a reason to call: [who, about what].
function business(state){
  const met=new Set(state.industry?.known??[]),rel=state.labels?.rel??{},mixed=state.songs.findLast(s=>s.mix?.by==='ken'&&(s.mix.month!=null?state.month-s.mix.month<=1:s.status==='recorded'));
  return [state.deal&&met.has('andrea-wells')&&['andrea-wells','advice'],
    !state.deal&&Object.values(rel).some(x=>(x.interest??0)>=30)&&['theo-banks','scouting'],
    // Only while she still looks for artists at Sterling: she can end up running a label.
    !state.deal&&(rel.sterling?.interest??0)>=30&&met.has('naomi-cross')&&orgOf(state,'naomi-cross')==='sterling'&&head('sterling',state)!=='naomi-cross'&&['naomi-cross','scouting'],
    !state.manager&&state.fans>=3000&&met.has('ray-voss')&&!state.indie?.past?.includes('ray-voss')&&['ray-voss','courting'],
    mixed&&['ken','mix',mixed]].filter(Boolean);
}
// Once a month at most one person reaches out, and only when there's something to say.
export function monthly(state){
  if(state.ended)return null;{const d=ensure(state);d.hand=[...(d.hand??[]).filter(x=>x[0]>state.month-7&&x[0]<state.month),[state.month,leverage(state)]];}   // how strong your hand has been, for who says so
  if(!entries.length)return null;const a=state.arc??{},last=a.history?.at(-1),news=last&&state.month-last.month<=1?last.kind:null,worst=Arc.conditions(state)[0],say=(kind,situation,from,ctx={},extra={})=>{if(BOSSES.includes(kind)||kind==='business'||kind==='secrets'&&['kept','in-the-room'].includes(situation))return again(state,kind,situation,from,ctx);const line=pick(state,kind,situation,{speaker:from,...ctx});return line&&keep(state,line,{from,where:'phone',unread:true,...extra});};
  const mgr=state.manager?.id??null,first=state.stats.breakouts===1?state.songs.find(s=>s.breakout&&state.month-s.releasedMonth<=1):null,newest=state.songs.filter(s=>s.status==='released').reduce((a,b)=>!a||b.releasedMonth>=a.releasedMonth?b:a,null);
  const feud=Object.entries(state.rivals?.rel??{}).filter(([id,r])=>CAST.some(x=>x.id===id)&&(r.intensity??0)>=30).sort((x,y)=>y[1].intensity-x[1].intensity)[0],fought=feud?.[1].rounds?.at(-1),round=fought&&state.month-fought.month<=3?fought:null,
    mine=state.songs.filter(s=>s.status==='released').at(-1),fresh=mine&&state.month-mine.releasedMonth<=3&&(mine.critic??0)>=75;
  // Somebody is asking about a hidden writer: the writer calls first.
  const hush=(about,situation)=>{for(const p of [...new Set(MEMORIES[about].all(state).flatMap(m=>m.who))]){const x=say('secrets',situation,p);if(x)return x;}return null;};
  // Then, another month, a producer who was there, if they came to them too. What people say while it's quiet never holds this up.
  const spoke=(l,n)=>(state.dialogue?.lines??[]).some(x=>x.kind==='secrets'&&l.includes(x.situation)&&state.month-x.month<n);
  if(!spoke(['asked','out'],2)){const x=hush('secret-asked','asked')??hush('secret-out','out');if(x)return x;}
  if(!spoke(['in-the-room'],3))for(const p of [...new Set(MEMORIES['secret-room'].all(state).filter(m=>m.asking).flatMap(m=>m.who))]){const x=say('secrets','in-the-room',p);if(x)return x;}
  // A record people still play turns ten, twenty or thirty.
  const old=state.songs.find(s=>s.status==='released'&&(s.breakout||(s.critic??0)>=80)&&state.month>s.releasedMonth&&(state.month-s.releasedMonth)%120===0);
  if(state.songs.some(s=>s.status==='released'))welcomeBack(state,newest);
  if(old&&since(state,'anniversary',18))feedSays(state,[['social','anniversary']],{song:old});
  const good=state.deal&&state.month-state.deal.signed<=1?'signed':debut(state)&&state.live?.last&&state.month-state.live.last.month<=1&&['S','A','B'].includes(state.live.last.grade)?'first-show':won(state)?'award':null;
  const turn={decline:'decline',failed:'failed-direction',connected:'direction-landed',turned:'direction-landed',resurgence:'resurgence'}[news]??(first?'first-hit':good);
  if(turn&&quiet(state,'turns',3)){const x=friendSays(state,'turns',[turn],turn==='first-hit'?{song:first}:{});if(x)return x;}
  if(!quiet(state,'friends',2)||!quiet(state,'management',2)||!quiet(state,'label',2)||!quiet(state,'rivalry',2)||!quiet(state,'promoter',2)||!quiet(state,'collab',2)||!quiet(state,'business',2))return null;
  const tries=[];
  if(mgr&&quiet(state,'management',5))tries.push(['management',worst?.id==='money'?'money':worst?.id==='burnout'?mayWorry(state,'management')&&'overwork':worst?.id==='plateau'?'plateau':state.fans>=(state.stats.peakFans??0)&&(state.fans>1e5||mgr==='ray-voss'&&CHECKS['stronger-hand'][1](state))&&since(state,'good-year',12)?'good-year':null,mgr]);
  // A new head finds their feet before they tell you how you're doing.
  const theirs=state.songs.filter(s=>s.status==='released'&&s.label===state.deal?.label).reduce((a,b)=>!a||b.releasedMonth>=a.releasedMonth?b:a,null)??undefined;
  if(state.deal&&quiet(state,'label',6)&&state.month-headSince(state)>=2){const m=state.deal.satisfaction??50;tries.push(['label',m>=65?'pleased':m<40?'worried':'patient',`exec:${state.deal.label}`,{song:theirs}]);}
  if(feud&&quiet(state,'rivalry',4))tries.push(['rivalry',round?.winner==='you'?'you-won':round?.winner==='them'?'they-won':fresh&&(feud[1].mutual??0)>=45?'respect':'taunt',feud[0],{rival:feud[0],bond:feud[1].mutual??0}]);
  if(state.respect>=35&&quiet(state,'collab',9)){   // whoever respects you, a different one each time
    const asked=new Set(ensure(state).lines.filter(x=>x.kind==='collab').slice(-2).map(x=>x.from)),open=CAST.filter(x=>{const q=state.rivals?.rel?.[x.id];return q&&q.status!=='artist'&&(q.intensity??0)<15&&(q.mutual??0)>=30;});
    const fair=open.filter(x=>!asked.has(x.id)),c=(fair.length?fair:open)[Math.floor(V.seeded(`collab:${state.artistId??''}:${state.month}`)()*(fair.length||open.length))];if(c)tries.push(['collab',state.respect>=55?'interested':'not-yet',c.id,{rival:c.id}]);}
  if(quiet(state,'friends',5))tries.push(['friends',[worst?.id==='burnout'&&mayWorry(state)&&'worn-out',state.stats.releases>=3&&(newest?.critic??0)>=78&&'proud',state.hype>=80&&state.month>36&&'distance','check-in'].filter(Boolean),null,{song:newest??undefined}]);
  if(spare(state,null,5)){tries.push(['friends',['remember'],null,{}]);if(feud)tries.push(['rivalry','remember',feud[0],{rival:feud[0]}]);if(state.deal)tries.push(['label','remember',`exec:${state.deal.label}`]);}
  if(quiet(state,'secrets',8))for(const [about,s]of [['secret-kept','kept'],['secret-room','in-the-room']])for(const p of new Set(MEMORIES[about].all(state).flatMap(m=>m.who)))tries.push(['secrets',s,p]);
  if(quiet(state,'business',5)){const b=business(state).filter(x=>rested(state,x[0])),x=b[Math.floor(V.seeded(`business:${state.artistId??''}:${state.month}`)()*b.length)];if(x)tries.push(['business',x[1],x[0],x[2]?{song:x[2]}:{}]);}
  const r=V.seeded(`talk:${state.artistId??''}:${state.month}`);tries.sort(()=>r()-.5);
  if(r()<.45)for(const [kind,s,from,ctx]of tries)if(s){const x=kind==='friends'?friendSays(state,kind,s,ctx):say(kind,s,from,ctx);if(x)return x;}
  return null;
}
// Who a line is from, for the phone.
export function sender(state,from){
  if(from?.startsWith('exec:')){const l=labelOf(from.slice(5)),x=l&&execOf(state,l);return x&&{name:x.name,role:`${x.title} · ${l.short}`,portraits:x.portraits};}
  const p=producerOf(from);if(p)return {name:p.name,role:'Producer',portraits:p.portraits};const r=rival(from);if(r)return {name:r.name,role:'Rival',portraits:r.portraits};if(from==='ken')return {name:ENGINEERS.ken.name,role:'Mix engineer',portraits:ENGINEERS.ken.portraits};const w=writerOf(from);if(w)return {name:w.name,role:'Writer',portraits:null};const x=person(from);return x?{name:x.name,role:x.role??'',portraits:x.portraitPending?null:x.portraits}:null;
}
export const lines=(state,where)=>(state.dialogue?.lines??[]).filter(x=>x.where===where).map(x=>({...x,text:render(x),ref:x})).filter(x=>x.text);
