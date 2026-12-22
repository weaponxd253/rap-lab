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
import {person} from './industry.js';
import {playable} from './content-format.js';
import {LYRIC_CONFIG,isLyricDevelopmentHost} from './lyric-config.js';

// ---------- what a line can be about ----------
export const KINDS={
  producer:{label:'Producer feedback',folder:'producers',situations:['weak-hook','strong-hook','strong-verse','weak-delivery','worn-out','repeating','great-record','rough-record']},
  studio:{label:'Studio conversation',folder:'producers',situations:['late-night','first-time','new-direction','small-talk']},
  rivalry:{label:'Rivalry exchange',folder:'rivals',situations:['taunt','respect','you-won','they-won']},
  interview:{label:'Interview opening',folder:'interviews',situations:['welcome','after-hit','after-slump','new-direction','comeback']},
  label:{label:'Label conversation',folder:'executives',situations:['pleased','worried','patient']},
  management:{label:'Management discussion',folder:'executives',situations:['money','overwork','plateau','good-year']},
  collab:{label:'Collaboration request',folder:'rivals',situations:['interested','not-yet']},
  promoter:{label:'Promoter conversation',folder:'promoters',situations:['good-night','bad-night','come-back']},
  fans:{label:'Fan reaction',folder:'fans',situations:['love','repeating','new-direction','slump','comeback']},
  social:{label:'Social post',folder:'fans',situations:['release','album','show','anniversary']},
  friends:{label:'Friendship and loyalty',folder:'friends',situations:['check-in','proud','distance','worn-out']},
  turns:{label:'Setback or breakthrough',folder:'friends',situations:['decline','failed-direction','direction-landed','resurgence','first-hit']}
};
export const KIND_IDS=Object.keys(KINDS);
// What a line can call things. A line whose names don't exist yet in this career is never picked.
export const VARIABLES={stage:'Your stage name',producer:'The producer\'s name',rival:'The rival\'s name',song:'The song it is about',album:'Your latest album',city:'Your home city',label:'Your label',manager:'Your manager',venue:'The last venue you played',years:'Years since you started',genre:'Your sound now',fans:'How many fans you have',old:'One of your older songs',direction:'The new direction',score:'The last review score'};
export const PLACEHOLDER=/\{([a-z]+)\}/g;
export const placeholders=text=>[...text.matchAll(PLACEHOLDER)].map(m=>m[1]);
// How somebody talks. A line written for a trait suits everyone who has it.
export const TRAITS=['blunt','formal','playful','warm','veteran','young','patient','ambitious','experimental','exacting'];
const PEOPLE={tez:['warm','playful','patient'],otis:['veteran','playful','patient'],metro:['ambitious','exacting','formal'],'dj-echo':['experimental','playful'],'leon-mercer':['veteran','exacting','formal'],'mara-vale':['experimental','patient'],
  'damon-daylight':['veteran','patient','warm'],'malik-redline':['ambitious','young','blunt'],'jules-low-tide':['patient','warm'],'imani-offgrid':['experimental','blunt'],'marcus-vega':['playful','ambitious'],'curtis-walker':['blunt','ambitious'],'reggie-knox':['veteran','warm']};
export function traitsOf(id){
  if(PEOPLE[id])return PEOPLE[id];const p=V.PROFILES[id];if(!p)return [];
  return [[p.directness>=75,'blunt'],[p.formality>=65,'formal'],[p.humor>=55,'playful'],[p.expressiveness>=70,'warm'],[p.gen<=-10,'veteran'],[p.gen>=0,'young'],[p.confidence>=85,'ambitious'],[p.professionalism>=85,'exacting']].filter(([yes])=>yes).map(([,t])=>t);
}

// ---------- the library ----------
let entries=[],byId=new Map(),drafts=false;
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
export const KEEP=60,REST=12,QUIET=24,SAME=30;   // months before a line is heard again, from a crowd, and from the same person
export function ensure(state){const d=state.dialogue??={version:1};d.used??={};d.lines??=[];d.nextId??=1;return d;}
export function names(state,ctx={}){
  const released=state.songs.filter(s=>s.status==='released'),song=ctx.song??released.at(-1),old=released.find(s=>s!==song&&state.month-s.releasedMonth>=36&&(s.critic??0)>=70),q=t=>t&&`"${t}"`;
  const all={stage:state.build.name?.trim(),producer:ctx.producer&&producerOf(ctx.producer)?.short,rival:ctx.rival&&rival(ctx.rival)?.name,song:q(song?.title),album:q(state.albums?.at(-1)?.title),city:state.build.scene,label:state.deal&&labelOf(state.deal.label)?.short,
    manager:state.manager&&C.managerShort(state),venue:ctx.venue??state.live?.last?.where,years:state.month>=24?String(Math.floor(state.month/12)):null,genre:Music.GENRES[song?.musicReception?.genre]?.label.toLowerCase(),fans:state.fans>=1000?short(state.fans):null,old:q(old?.title),direction:state.arc?.bet?.label?.toLowerCase(),score:song?.critic!=null?String(song.critic):null};
  return Object.fromEntries(Object.entries(all).filter(([,v])=>v));
}
const short=n=>n>=1e6?`${+(n/1e6).toFixed(1)} million`:`${Math.round(n/1000)},000`;
export function eligible(entry,state,{kind,situation,speaker=null,region=null,bond=50,known={}}){
  const year=E.year(state);
  return entry.kind===kind&&entry.situations.includes(situation)&&year>=entry.eraFrom&&(entry.eraTo==null||year<=entry.eraTo)&&V.fits(state,entry.text)&&(!entry.speakers?.length||entry.speakers.includes(speaker))
    &&(!entry.regions?.length||entry.regions.includes(region))&&(!entry.bond||bond>=entry.bond[0]&&bond<=entry.bond[1])&&placeholders(entry.text).every(v=>known[v]);
}
// One line, or null when nothing written fits. It is remembered, so nobody repeats themselves.
export function pick(state,kind,situation,{speaker=null,region=null,bond=50,skill=50,...ctx}={}){
  const d=ensure(state),known=names(state,ctx),traits=traitsOf(speaker),place=region??producerOf(speaker)?.marketId??Music.hometown(state).id,now=state.month;
  const pool=entries.map(e=>{if(!eligible(e,state,{kind,situation,speaker,region:place,bond,known}))return null;
    const last=d.used[e.id],mine=d.used[`${speaker}|${e.id}`];if(last!=null&&now-last<(speaker?REST:QUIET)||mine!=null&&now-mine<SAME)return null;
    const suits=(e.voices??[]).filter(t=>traits.includes(t)).length;if(e.voices?.length&&speaker&&traits.length&&!suits)return null;
    return {e,w:1+suits*2+(e.speakers?.length?4:0)+(e.regions?.length?2:0)+(e.bond?1:0)+placeholders(e.text).length*.3+(e.level?1-Math.abs(e.level-skill)/100:0)-(last!=null?.6:0)};}).filter(Boolean);
  if(!pool.length)return null;
  const r=V.seeded(`say:${state.artistId??''}:${kind}:${situation}:${speaker??''}:${now}:${d.nextId}`);let at=r()*pool.reduce((n,x)=>n+x.w,0);const {e}=pool.find(x=>(at-=x.w)<=0)??pool.at(-1);
  d.used[e.id]=now;if(speaker)d.used[`${speaker}|${e.id}`]=now;for(const k in d.used)if(now-d.used[k]>SAME)delete d.used[k];
  const vars=Object.fromEntries(placeholders(e.text).map(v=>[v,known[v]]));
  return {id:e.id,vars,kind,situation,speaker};
}
export const render=line=>{const e=byId.get(line.id);return e?e.text.replace(PLACEHOLDER,(_,v)=>line.vars[v]??''):null;};
function keep(state,line,extra={}){if(!line)return null;const d=ensure(state),x={n:d.nextId++,month:state.month,...line,...extra};d.lines.push(x);d.lines.splice(0,Math.max(0,d.lines.length-KEEP));return x;}
const quiet=(state,kind,months)=>!ensure(state).lines.some(x=>x.kind===kind&&state.month-x.month<months);

// ---------- when people talk ----------
const repeating=state=>(state.arc?.fatigue??0)>=Arc.WATCH.fatigue;
// The producer, after a take. What they noticed most.
export function onRecorded(state,song){
  const id=song.beat?.producer;if(!id||!producerOf(id)||song.beat.id==='house')return null;const p=C.songParts(song),r=relationship(state,id),bond=Math.round((r.trust+r.chemistry)/2);
  const first=state.songs.filter(s=>s.status!=='written'&&s.beat?.producer===id).length===1;
  const list=[[song.worn>=3,'producer','worn-out'],[first,'studio','first-time'],[state.arc?.bet?.status==='open'&&state.arc.bet.results.length===0,'studio','new-direction'],[song.quality>=84,'producer','great-record'],[repeating(state),'producer','repeating'],[p.hook!=null&&p.hook<50,'producer','weak-hook'],[p.delivery<48,'producer','weak-delivery'],[p.hook>=78,'producer','strong-hook'],[p.lyrics>=80,'producer','strong-verse'],[song.quality<52,'producer','rough-record'],[song.id%3===0,'studio','late-night'],[true,'studio','small-talk']];
  for(const [yes,kind,situation]of list){if(!yes)continue;const line=pick(state,kind,situation,{speaker:id,producer:id,song,bond,skill:p.lyrics});if(line)return keep(state,line,{from:id,where:'studio',songId:song.id});}
  return null;
}
// Listeners, after a release. They show up in the feed.
export function onReleased(state,song,{album=false}={}){
  const a=state.arc??{},situation=a.resurgences&&a.history?.at(-1)?.kind==='resurgence'&&state.month-a.history.at(-1).month<3?'comeback':a.bet&&['open','connected'].includes(a.bet.status)&&state.month-a.bet.month<12?'new-direction':repeating(state)?'repeating':(a.moment??72)<45?'slump':(song.critic??0)>=70?'love':null;
  if(situation)keep(state,pick(state,'fans',situation,{song}),{where:'feed'});
  if(quiet(state,'social',2))keep(state,pick(state,'social',album?'album':'release',{song}),{where:'feed'});
}
export function onShow(state,{grade,venue}){
  if(quiet(state,'social',3)&&['S','A'].includes(grade))keep(state,pick(state,'social','show',{venue}),{where:'feed'});
}
// The opening of an interview: what the host says before the first question.
export function onInterview(state,hostId){
  const a=state.arc??{},recent=state.songs.some(s=>s.breakout&&state.month-s.releasedMonth<8),h=a.history?.at(-1);
  for(const [yes,s]of [[h?.kind==='resurgence'&&state.month-h.month<8,'comeback'],[recent,'after-hit'],[a.bet&&state.month-a.bet.month<10,'new-direction'],[(a.moment??72)<45,'after-slump'],[true,'welcome']]){if(!yes)continue;const line=pick(state,'interview',s,{speaker:hostId});if(line)return line;}
  return null;
}
// Once a month at most one person reaches out, and only when there's something to say.
export function monthly(state){
  if(!entries.length||state.ended)return null;const a=state.arc??{},last=a.history?.at(-1),news=last&&state.month-last.month<=1?last.kind:null,worst=Arc.conditions(state)[0],say=(kind,situation,from,ctx={},extra={})=>{const line=pick(state,kind,situation,{speaker:from,...ctx});return line&&keep(state,line,{from,where:'phone',unread:true,...extra});};
  const kade=state.rivals?.rel?.['young-kade'],friend=kade&&kade.status!=='rival'&&(kade.mutual??0)>=20?'young-kade':'tez',mgr=state.manager?.id==='julian-hale'?'julian-hale':null,first=state.stats.breakouts===1&&state.songs.some(s=>s.breakout&&state.month-s.releasedMonth<=1);
  const feud=Object.entries(state.rivals?.rel??{}).filter(([id,r])=>CAST.some(x=>x.id===id)&&(r.intensity??0)>=30).sort((x,y)=>y[1].intensity-x[1].intensity)[0],round=feud?.[1].rounds?.at(-1);
  const turn={decline:'decline',failed:'failed-direction',connected:'direction-landed',turned:'direction-landed',resurgence:'resurgence'}[news]??(first?'first-hit':null);
  if(turn&&quiet(state,'turns',3)){const x=say('turns',turn,friend);if(x)return x;}
  if(!quiet(state,'friends',2)||!quiet(state,'management',2)||!quiet(state,'label',2)||!quiet(state,'rivalry',2)||!quiet(state,'promoter',2)||!quiet(state,'collab',2))return null;
  const tries=[];
  if(mgr&&quiet(state,'management',5))tries.push(['management',worst?.id==='money'?'money':worst?.id==='burnout'?'overwork':worst?.id==='plateau'?'plateau':state.fans>=(state.stats.peakFans??0)&&state.fans>1e5?'good-year':null,mgr]);
  if(state.deal&&quiet(state,'label',6)){const m=state.deal.satisfaction??50;tries.push(['label',m>=65?'pleased':m<40?'worried':'patient',`exec:${state.deal.label}`]);}
  if(feud&&quiet(state,'rivalry',4))tries.push(['rivalry',round?.winner==='you'?'you-won':round?.winner==='them'?'they-won':'taunt',feud[0],{rival:feud[0]}]);
  if(state.live?.last&&state.month-state.live.last.month<=1&&quiet(state,'promoter',6))tries.push(['promoter',['S','A'].includes(state.live.last.grade)?'good-night':state.live.last.grade==='D'?'bad-night':'come-back','reggie-knox',{venue:state.live.last.where}]);
  if(state.respect>=35&&quiet(state,'collab',9)){const c=CAST.find(x=>(state.rivals?.rel?.[x.id]?.intensity??0)<15&&(state.rivals?.rel?.[x.id]?.mutual??0)>=30);if(c)tries.push(['collab',state.respect>=55?'interested':'not-yet',c.id,{rival:c.id}]);}
  if(quiet(state,'friends',5))tries.push(['friends',worst?.id==='burnout'?'worn-out':(state.stats.releases>=3&&(state.songs.filter(s=>s.status==='released').at(-1)?.critic??0)>=78)?'proud':state.hype>=80&&state.month>36?'distance':'check-in',friend]);
  const r=V.seeded(`talk:${state.artistId??''}:${state.month}`);tries.sort(()=>r()-.5);
  if(r()<.45)for(const [kind,s,from,ctx]of tries)if(s){const x=say(kind,s,from,ctx);if(x)return x;}
  return null;
}
// Who a line is from, for the phone.
export function sender(state,from){
  if(from?.startsWith('exec:')){const l=labelOf(from.slice(5)),x=l&&execOf(state,l);return x&&{name:x.name,role:`${x.title} · ${l.short}`,portraits:x.portraits};}
  const p=producerOf(from);if(p)return {name:p.name,role:'Producer',portraits:p.portraits};const r=rival(from);if(r)return {name:r.name,role:'Rival',portraits:r.portraits};const x=person(from);return x?{name:x.name,role:x.role??'',portraits:x.portraits}:null;
}
export const lines=(state,where)=>(state.dialogue?.lines??[]).filter(x=>x.where===where).map(x=>({...x,text:render(x),ref:x})).filter(x=>x.text);
