// The legacy engine: what the years do to a record. Every release, yours or a rival's, is looked at again
// once a year is out and every six months after. Reviews at release never change; how people feel about them does.
import * as C from './career.js';
import * as Arc from './career-arc.js';
import * as B from './beats.js';
import * as E from './era.js';
import * as Charts from './charts.js';
import * as Music from './music-world.js';
import {LEGACY_STATUSES,legacyStatus} from './artistry-data.js';
import {SONG_ATTRIBUTES} from './artistry-data.js';
import {dnaOf} from './song-dna.js';
import {CAST,news} from './rivals.js';
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0,round=Math.round;
export const FIRST=12,EVERY=6,REDISCOVERY_AGE=24,REDISCOVERY_REST=24,CLASSICS=40;
export const index=id=>LEGACY_STATUSES.findIndex(s=>s.id===id);
const PRESTIGE=new Set(['cult','acclaimed','hit','influential','era','legendary']);
const LOVED=['favorite','underground','anthem','cult','acclaimed','hit','rediscovered','influential','era','legendary'];
export const loved=id=>LOVED.includes(id),classic=id=>PRESTIGE.has(id);
export const recordOf=x=>x.legacyRecord??={status:null,since:null,last:null,resonance:0,retro:0,influence:0,history:[]};
// 0–100 on the units of its own year: a hit in 1988 and a hit in 2024 both read as a hit.
export function popularity(state,total,month){return clamp(20*(Math.log10(1+total/Charts.playsPerUnit(state,month))-1.5));}

// Every status is a reading of the same facts. Pure, so rivals and albums use it too.
export function assess(f){
  const {age,critic:c,pop,dna:d,loyalty=50,regional=0,home=false,resonance=0,influence=0,breakout=false,shows=0,innovative=false,revived=null,rough=null,standing=1}=f,remembered=standing>=.8,known=standing>=.55,craft=mean([d.originality,d.lyrical,d.timeless]),lasting=resonance+shows*1.5;
  if(standing>=.93&&age>=60&&c>=87&&pop>=66&&d.timeless>=68&&(influence>=1||resonance>=8||breakout))return 'legendary';
  if(standing>=.9&&age>=36&&c>=79&&(pop>=88||breakout&&pop>=76)&&d.cultural>=55)return 'era';
  if(age>=24&&c>=72&&(influence>=2||remembered&&innovative&&(pop>=60&&c>=80||influence>=1)))return 'influential';
  if(revived!=null&&revived<=24&&['forgotten','underrated',null].includes(rough))return 'rediscovered';
  if(known&&age>=36&&pop>=80&&(d.replay>=60||c>=66))return 'hit';
  if(remembered&&c>=88)return 'acclaimed';
  if(known&&age>=24&&pop<62&&c>=70&&craft>=66&&(lasting>=5||loyalty>=62)&&Math.max(d.originality,d.experimentation,d.authenticity)>=68)return 'cult';
  if(home&&age>=12&&known&&regional>=70&&d.regional>=66&&pop>=35)return 'anthem';
  if(known&&age>=18&&pop<62&&c>=74&&(d.lyrical>=70||d.authenticity>=70))return 'underground';
  if(loyalty>=66&&mean([d.emotional,d.authenticity])>=66&&(known&&c>=62||shows>=2))return 'favorite';
  if(c>=70&&pop<48)return 'underrated';
  if(age>=24&&(pop<42&&c<68||standing<.25&&c<72&&pop<80)&&lasting<5)return 'forgotten';
  return null;
}
// Critics come back to records. Original, lasting work rises; work that chased the moment slips.
const reappraise=(rec,critic,d,n=.22)=>{const target=mean([d.originality,d.timeless,d.cultural])+2;rec.retro=Math.round(clamp(rec.retro+clamp((target-(critic+rec.retro))*n,-1.5,1.5),-7,8)*10)/10;return rec.retro;};
export const critically=x=>clamp(round((x.critic??x.quality??50)+(x.legacyRecord?.retro??0)));

// The facts about one of your songs or albums.
function songFacts(state,s){
  const rec=recordOf(s),d=dnaOf(state,s),home=Music.hometown(state).id;
  return {age:state.month-s.releasedMonth,critic:critically(s),pop:popularity(state,s.totalStreams??0,s.releasedMonth),dna:d,loyalty:state.loyalty,regional:s.musicReception?.regions?.[home]??0,home:Music.regionalRating(state,home)>=20,
    resonance:rec.resonance,influence:rec.influence,breakout:!!s.breakout,shows:s.live?.shows??0,innovative:state.musicWorld?.contributions?.some(c=>c.songId===s.id)??false,revived:rec.revived==null?null:state.month-rec.revived,rough:rec.rough??null};
}
export const albumSongs=(state,a)=>a.songIds.map(id=>state.songs.find(s=>s.id===id)).filter(Boolean);
export function albumDna(state,a){const list=albumSongs(state,a).map(s=>dnaOf(state,s));return Object.fromEntries(SONG_ATTRIBUTES.map(({id})=>[id,round(mean(list.map(d=>d[id])))]));}
function albumFacts(state,a){
  const songs=albumSongs(state,a),rec=recordOf(a),d=albumDna(state,a),total=songs.reduce((n,s)=>n+(s.totalStreams??0),0)/2,c=a.cohesion?.score;
  // Holding together is what makes an album outlast its singles.
  if(c!=null)d.timeless=clamp(d.timeless+(c-62)/5);
  return {age:state.month-a.month,critic:critically(a),pop:popularity(state,total,a.month),dna:d,loyalty:state.loyalty+(c!=null?(c-62)/10:0),regional:mean(songs.map(s=>s.musicReception?.regions?.[Music.hometown(state).id]??0)),home:Music.regionalRating(state,Music.hometown(state).id)>=20,
    resonance:rec.resonance,influence:rec.influence,breakout:songs.some(s=>s.breakout),shows:mean(songs.map(s=>s.live?.shows??0)),innovative:songs.filter(s=>state.musicWorld?.contributions?.some(x=>x.songId===s.id)).length>=2,revived:rec.revived==null?null:state.month-rec.revived,rough:rec.rough??null};
}
function npcFacts(state,s){
  const c=state.rivals.cast[s.by]??{},rec=recordOf(s),d=s.dna?.attributes;if(!d)return null;
  const total=(s.launch??0)*3.2*clamp((state.month-s.month)/12,.3,1);
  return {age:state.month-s.month,critic:critically(s),pop:popularity(state,total,s.month),dna:d,loyalty:clamp(40+(c.respect??50)*.35),regional:s.musicReception?.regions?.[s.region]??0,home:(c.respect??0)>=60,resonance:rec.resonance,influence:rec.influence,breakout:false,shows:2,innovative:s.musicReception?.originality>=80&&s.critic>=76,revived:rec.revived==null?null:state.month-rec.revived,rough:rec.rough??null};
}
// Look at one record again. A prestigious reputation, once earned, is not lost; it can only grow.
function settle(state,x,facts){
  const rec=recordOf(x),before=rec.status;reappraise(rec,x.critic??50,facts.dna);rec.resonance=Math.round(rec.resonance*.9*10)/10;rec.last=state.month;
  let next=assess({...facts,critic:critically(x)});
  if(PRESTIGE.has(before)&&(next==null||index(next)<index(before)))next=before;
  if(next===before)return null;
  if(next==='forgotten'||next==='underrated'||next==null)rec.rough=next;
  rec.status=next;rec.since=state.month;rec.history.push({month:state.month,status:next});rec.history.splice(0,Math.max(0,rec.history.length-12));
  return next?{x,from:before,to:next}:null;
}
// Where a record sits in the catalog it comes from, 0–1. People keep a few records from anybody, not all of them:
// a catalog eight times the size leaves about three times as many behind, not eight.
export const KEPT=40;
export function ranking(list,value){const sorted=[...list].sort((a,b)=>value(a)-value(b)),n=sorted.length,span=n<=KEPT?n:Math.sqrt(KEPT*n),out=new Map();
  sorted.forEach((x,i)=>out.set(x,n<8?Math.max(.8,(i+1)/n):clamp(1-(n-1-i)/span,0,1)));return out;}
const weight=(x,plays)=>(x.critic??50)+(x.legacyRecord?.retro??0)+5*Math.log10(1+plays);
const due=(state,x,month)=>{const age=state.month-month;return age>=FIRST&&(x.legacyRecord?.last==null||state.month-x.legacyRecord.last>=EVERY);};
const NOTE={forgotten:t=>`"${t}" has slipped out of the conversation.`,underrated:t=>`People are starting to say "${t}" deserved better.`,favorite:t=>`"${t}" is the one your fans keep asking for.`,underground:t=>`"${t}" is an underground classic now.`,anthem:t=>`Home has claimed "${t}" as its own.`,
  cult:t=>`"${t}" has become a cult classic.`,acclaimed:t=>`Critics still hold up "${t}" as essential.`,hit:t=>`"${t}" has never really gone away.`,rediscovered:t=>`A new audience has found "${t}".`,influential:t=>`You can hear "${t}" in other people's records now.`,era:t=>`"${t}" is what those years sounded like.`,legendary:t=>`"${t}" is spoken of as a masterpiece.`};
function announce(state,change,kind){
  const {x,to,from}=change,t=x.title;C.addLog(state,NOTE[to](t),index(to)>=2?'good':'info');
  Music.record(state,`legacy:${kind}:${x.id}:${to}`,'legacy',`${state.build.name} · ${kind==='album'?'The album ':''}"${t}" · ${legacyStatus(to).label}.`,{status:to,...(kind==='album'?{albumId:x.id}:{songId:x.id})});
  if(PRESTIGE.has(to)){
    // A record earns this once, however far its name grows after.
    if(!PRESTIGE.has(from)){C.changeRespect(state,kind==='album'?2:1.2);state.stats.classics=(state.stats.classics??0)+1;}
    if(['era','legendary'].includes(to))C.milestone(state,'classic',{title:t,status:to});}
}

// ---------- rediscovery ----------
const old=(state,s,months)=>state.month-s.releasedMonth>=months;
// Why a record might come back this month. Each needs its real cause to have happened.
export function triggers(state,s){
  const d=dnaOf(state,s),age=state.month-s.releasedMonth,rec=s.legacyRecord??{},out=[],q=s.quality??50;if(age<REDISCOVERY_AGE||rec.revived!=null&&state.month-rec.revived<REDISCOVERY_REST)return out;
  const add=(id,w,text)=>out.push({id,w,text});
  if(age%60===0&&q>=60)add('anniversary',1+(d.timeless-50)/60,`${age/12} years of "${s.title}". The anniversary has people playing it again.`);
  const genre=s.musicReception?.genre;if(genre&&Music.trends(state).some(t=>t.id===genre&&t.phase==='revival'))add('revival',.5,`${Music.GENRES[genre].label} is back, and "${s.title}" with it.`);
  const version=state.songs.find(x=>x.remixOf===s.id&&x.status==='released'&&state.month-x.releasedMonth<=1);if(version)add('remix',2.4,`The new version sent people back to the original "${s.title}".`);
  if(s.live?.party==null&&(s.live?.shows??0)>=3&&s.live.at!=null&&state.month-s.live.at<=1&&age>=36)add('live',.45,`"${s.title}" keeps stopping the show. People are going home and looking it up.`);
  if(state.respect>=55&&(state.stats.interviews??0)>=3&&d.narrative>=62&&age>=36)add('documentary',.22,`A documentary segment about "${s.title}" tells the story behind it.`);
  if(E.has(state,'social')&&E.year(state)>=2016&&d.hook>=66&&age>=36)add('viral',.3,`A clip of "${s.title}" is everywhere, and most of them were kids when it came out.`);
  if((rec.retro??0)>=4&&age>=36)add('reappraisal',.35,`Critics are writing about "${s.title}" again, and this time they get it.`);
  if((rec.influence??0)>=1&&age>=36)add('influence',.35,`Younger artists keep naming "${s.title}". Their fans came to hear why.`);
  return out;
}
export const BUMP=.22;
export function rediscover(state,s,cause){
  const rec=recordOf(s),d=dnaOf(state,s),market=E.rules(state).market,n=Math.round(Math.min(market*.02,Math.max(800,(s.launchStreams??s.totalStreams*.3??0)*BUMP*(.6+d.timeless/125))));
  s.discoveryStreams=(s.discoveryStreams??0)+n;s.monthlyStreams=(s.fanStreams??0)+s.discoveryStreams;s.decay=Math.max(s.decay??.7,.72);
  if(rec.rough===undefined&&['forgotten','underrated',null].includes(rec.status))rec.rough=rec.status;
  rec.revived=state.month;rec.cause=cause.id;rec.resonance+=6;rec.comebacks=(rec.comebacks??0)+1;
  state.hype=clamp(state.hype+3);C.addLog(state,cause.text,'good');Arc.onRediscovery(state);
  Music.record(state,`rediscovery:${s.id}:${state.month}`,'rediscovery',`${state.build.name} · ${cause.text}`,{songId:s.id,cause:cause.id});
  if(state.rivals)news(state,cause.text,{song:s.title,kind:'rediscovery'});
  if(!PRESTIGE.has(rec.status)){rec.status='rediscovered';rec.since=state.month;rec.history.push({month:state.month,status:'rediscovered'});}
  return n;
}
// One comeback a season at most, so each one is an event.
function comebacks(state){
  const a=state.artistry;if(a.lastComeback!=null&&state.month-a.lastComeback<6)return null;
  const random=B.seeded(`rediscovery:${state.artistId??''}:${state.month}`),list=state.songs.filter(s=>s.status==='released'&&old(state,s,REDISCOVERY_AGE)).flatMap(s=>triggers(state,s).map(t=>({s,...t}))).filter(x=>random()<x.w*.2);
  const x=list.sort((p,q)=>q.w-p.w)[0];if(!x)return null;a.lastComeback=state.month;rediscover(state,x.s,x);return x;
}
// Your masters are worth more when people still care.
export const CATALOGUE_WORTH={forgotten:.9,underrated:1,favorite:1.1,underground:1.1,anthem:1.12,cult:1.18,acclaimed:1.2,hit:1.3,rediscovered:1.15,influential:1.3,era:1.45,legendary:1.6};
export const worth=s=>CATALOGUE_WORTH[s.legacyRecord?.status]??1;

export const npcRecords=state=>{const seen=new Set();return [...(state.rivals?.songs??[]),...(state.artistry?.classics??[])].filter(s=>!seen.has(s.id)&&seen.add(s.id));};
const slim=s=>({...Object.fromEntries(['id','by','n','title','kind','month','critic','launch','region','direction','type','cover'].map(k=>[k,s[k]])),dna:s.dna,legacyRecord:s.legacyRecord,cohesion:s.cohesion,musicReception:s.musicReception&&{genre:s.musicReception.genre,regions:{[s.region]:s.musicReception.regions?.[s.region]},originality:s.musicReception.originality},beat:s.beat&&{producer:s.beat.producer}});
function npcMonth(state){
  const all=npcRecords(state),rank=ranking(all,s=>weight(s,s.launch??0)),list=state.artistry.classics;
  for(const s of all){
    if(!s.dna||!due(state,s,s.month))continue;const f=npcFacts(state,s),change=f&&settle(state,s,{...f,standing:rank.get(s)}),kept=list.findIndex(x=>x.id===s.id),who=CAST.find(r=>r.id===s.by)?.name??s.by;if(kept>=0)list[kept]=slim(s);if(!change||!loved(change.to))continue;
    if(kept<0){list.push(slim(s));if(list.length>CLASSICS)list.splice(list.reduce((low,x,i)=>index(x.legacyRecord.status)<index(list[low].legacyRecord.status)?i:low,0),1);}
    if(PRESTIGE.has(change.to)){Music.record(state,`legacy:npc:${s.id}:${change.to}`,'legacy',`${who} · "${s.title}" · ${legacyStatus(change.to).label}.`,{npc:true,artistId:s.by,songId:s.id,status:change.to});if(index(change.to)>=9)news(state,`${who}'s "${s.title}" keeps growing. ${legacyStatus(change.to).blurb}`,{by:s.by,kind:'legacy'});}
  }
}
export function monthly(state){
  const out={changes:[],comeback:comebacks(state)};
  const songs=state.songs.filter(s=>s.status==='released'),rank=songs.some(s=>due(state,s,s.releasedMonth))?ranking(songs,s=>weight(s,s.totalStreams??0)):null;
  for(const s of songs)if(due(state,s,s.releasedMonth)){const c=settle(state,s,{...songFacts(state,s),standing:rank.get(s)});if(c){out.changes.push(c);announce(state,c,'song');}}
  for(const a of state.albums??[])if(due(state,a,a.month)){const c=settle(state,a,albumFacts(state,a));if(c){out.changes.push(c);announce(state,c,'album');}}
  npcMonth(state);return out;
}
// The catalog for the page, most lasting first.
export function shelf(state){
  const row=(x,kind,month)=>({kind,id:x.id,title:x.title,month,critic:x.critic,now:critically(x),status:x.legacyRecord?.status??null,since:x.legacyRecord?.since??null,comebacks:x.legacyRecord?.comebacks??0,cause:x.legacyRecord?.cause??null,next:Math.max(month+FIRST,(x.legacyRecord?.last??-99)+EVERY)});
  return [...(state.albums??[]).map(a=>row(a,'album',a.month)),...state.songs.filter(s=>s.status==='released').map(s=>row(s,'song',s.releasedMonth))].sort((a,b)=>index(b.status)-index(a.status)||b.now-a.now);
}
