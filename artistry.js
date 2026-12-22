// Artistic identity: the one place the career, the rivals and the page meet the creative engines.
// song-dna.js, producer-chemistry.js, studio-events.js, album-studio.js, signature-sound.js and catalog-legacy.js do the work.
import * as C from './career.js';
import * as Arc from './career-arc.js';
import * as B from './beats.js';
import * as Dna from './song-dna.js';
import * as Chem from './producer-chemistry.js';
import * as Studio from './studio-events.js';
import * as Sound from './signature-sound.js';
import * as Legacy from './catalog-legacy.js';
import * as Album from './album-studio.js';
import * as Music from './music-world.js';
import {ACHIEVEMENT_INFO,DIRECTIONS,PERFECT_SEQUENCING,SOUND_TRAITS} from './artistry-data.js';
import {CAST,news} from './rivals.js';
import {PRODUCERS,producerDefinition} from './producer-data.js';
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
const PLAYER='player';
export function ensure(state){
  const a=state.artistry??={version:1};
  a.projects??=[];a.nextProjectId??=1;a.sounds??={};a.classics??=[];a.influence??=[];
  a.studio??={last:{},lastWeek:null,pending:null,log:[]};
  if(!a.migrated){a.migrated=true;backfill(state);}
  return a;
}
// An older career already has a history: give each released song its profile and grow the sound from it, quietly.
function backfill(state){
  const out=(state.songs??[]).filter(s=>s.status==='released').sort((x,y)=>(x.releasedMonth??0)-(y.releasedMonth??0));
  for(const s of out){Dna.lock(state,s,{month:s.releasedMonth});Sound.absorb(soundOf(state),inputs(state,s));}
  for(const s of [...(state.rivals?.songs??[])].reverse()){const r=CAST.find(x=>x.id===s.by);if(!r)continue;npcProfile(state,s,r);Sound.absorb(soundOf(state,s.by),npcInputs(state,s));}
}
export const soundOf=(state,id=PLAYER)=>state.artistry.sounds[id]??=Sound.emptySound();
export const identity=(state,id=PLAYER)=>Sound.standing(state.artistry?.sounds?.[id]);
export const coreTraits=(state,id=PLAYER)=>identity(state,id).traits.filter(t=>t.strength>=40).slice(0,3).map(t=>t.id);
const versatility=state=>Dna.actorRatings(state).versatility??65;
const inputs=(state,s)=>({song:s,dna:s.dna.attributes,quality:s.quality??50,critic:s.critic??50,recognition:clamp(12*Math.log10(1+(state.fans??0))),month:s.releasedMonth??state.month,producer:s.beat?.id&&s.beat.id!=='house'?s.beat.producer:null});

// ---------- direction ----------
export const directionsFor=type=>DIRECTIONS.filter(d=>type==='diss'?d.type==='diss':!d.type);
export function setDirection(state,songId,id){
  const s=state.songs.find(x=>x.id===songId);if(!s||s.status!=='written')throw new Error('Set the direction before you record.');
  if(id&&!directionsFor(s.type).some(d=>d.id===id))throw new Error('Choose a direction that fits this song.');
  if(id)s.direction=id;else delete s.direction;return s;
}

// ---------- the player's songs ----------
// Before the parts are counted: the chemistry in the room.
export function chemistryBonus(state,song){return song.beat?.id&&song.beat.id!=='house'?Chem.bonus(state,song.beat.producer):0;}
export function onRecorded(state,song,{takes=0}={}){ensure(state);Dna.provisional(state,song);Chem.onSession(state,song,{traits:coreTraits(state)});Studio.roll(state,song,{takes});}
export function onMixed(state,song){if(!song.dna?.locked){song.dna=null;Dna.provisional(state,song);}}
// The moment a song is final: its profile is locked, and what it does to the release is worked out once.
export function launchEffects(state,song){ensure(state);if(!song.dna?.locked)Dna.lock(state,song);return Dna.effects(song,song.dna.attributes);}
// After critics have spoken: the record joins the sound, and fans compare it with what they came for.
export function onReleased(state,song,{share=1,announced=null}={}){
  const a=ensure(state),e=Dna.effects(song,song.dna.attributes),result=Sound.absorb(soundOf(state),inputs(state,song)),reinvented=state.musicWorld?.reinventions?.at(-1);
  const told=announced??(['comeback','experimental-record'].includes(song.direction)||reinvented&&state.month-reinvented.month<=12),fans=Sound.fanResponse(result,{quality:song.quality,announced:told,versatility:versatility(state)});
  state.loyalty=clamp(state.loyalty+Arc.bond(state,(e.loyalty+fans.loyalty)*share));if(e.respect)C.changeRespect(state,e.respect*share);
  if(e.regional){const m=state.musicWorld?.markets?.[Music.hometown(state).id];if(m)m.rating=Math.round(clamp(m.rating+e.regional*share)*100)/100;}
  if(fans.streams!==1){song.fanStreams=Math.round(song.fanStreams*fans.streams);song.monthlyStreams=song.fanStreams+song.discoveryStreams;}
  song.soundNote=fans.note;song.soundTraits=result.traits;
  if(fans.note==='off-sound'&&share===1)C.addLog(state,`"${song.title}" isn't the sound people know you for. ${song.quality>=75?'They\'re curious.':'Some of your fans need time.'}`,'info');
  if(result.era)newEra(state,result.era);
  if(a.studio.pending?.songId===song.id)a.studio.pending=null;
  return {effects:e,fans,result};
}
function newEra(state,era){
  const second=!!era.from;C.milestone(state,second?'sound-reinvented':'signature-sound',{name:era.name});
  C.addLog(state,second?`You're not who you were. Now they call you a ${era.name}.`:`People can tell it's you in four bars. ${era.name}: that's your signature sound.`,'good');
  Music.record(state,`sound:${PLAYER}:${state.month}`,second?'reinvention':'identity',`${state.build.name} ${second?`moves from ${era.from} to ${era.name}`:`is known as a ${era.name}`}.`,{traits:era.traits});
}
export function onAlbum(state,album){
  const a=ensure(state),parts=Object.fromEntries((album.cohesion?.parts??[]).map(p=>[p.id,p.score]));
  album.marks={sequencing:parts.sequencing??0,emotional:parts.emotional??0};if(album.cohesion)a.bestCohesion=Math.max(a.bestCohesion??0,album.cohesion.score);
}

// ---------- the rivals, on the same engines ----------
const TEMPER={purist:['lyrical-showcase','personal-statement','timeless-classic','community-message'],strategist:['commercial-hit','love-song','party-anthem'],opportunist:['commercial-hit','party-anthem','experimental-record'],grudge:['street-record','hometown-anthem','personal-statement'],loyalist:['hometown-anthem','personal-statement','street-record']};
const SONG_FOR={'commercial-hit':'commercial','love-song':'commercial','party-anthem':'commercial','experimental-record':'experimental','personal-statement':'storytelling','community-message':'lyrical','lyrical-showcase':'lyrical','timeless-classic':'lyrical','street-record':'lyrical','hometown-anthem':'storytelling',comeback:'experimental'};
export function career(state,id){const s=ensure(state)&&soundOf(state,id);return s.career??={form:0,slump:0,turns:0,mode:'steady'};}
// What a rival sets out to do with this record: temper first, then where their career is.
export function npcPlan(state,r,n){
  const c=career(state,r.id),random=B.seeded(`direction:${r.id}:${n}`),options=TEMPER[r.personality]??TEMPER.grudge;
  const direction=c.mode==='reinventing'?(random()<.5?'comeback':'experimental-record'):random()<.12?'experimental-record':options[Math.floor(random()*options.length)];
  return {direction,type:SONG_FOR[direction]??'lyrical',form:c.form,mode:c.mode};
}
// The genre list a rival works from: a new direction follows what is emerging instead of what they always do.
export function npcGenres(state,r,genres){
  const c=career(state,r.id);if(c.mode!=='reinventing')return genres;
  const rising=Music.trends(state).filter(t=>['emerging','rising','revival'].includes(t.phase)).map(t=>Music.GENRES[t.id].style);return [...new Set([...rising.slice(0,2),...genres])];
}
// How drawn a rival is to a producer they already have a history with.
export function partnerPull(state,artistId,producerId){const a=state.production?.producers?.[producerId]?.artists?.[artistId];return a?Math.min(16,a.collaborations*3+a.hits*2):0;}
function npcProfile(state,song,r){
  if(song.dna?.locked)return song.dna;song.region??=Music.artistRegion(state,r.id);
  return Dna.lock(state,song,{ratings:r.ratings,home:song.region,month:song.month});
}
const npcInputs=(state,s)=>({song:s,dna:s.dna.attributes,quality:s.critic,critic:s.critic,recognition:clamp(12*Math.log10(1+(state.rivals?.cast?.[s.by]?.fans??0))),month:s.month,producer:s.beat?.producer??null});
// Before the critics: form moves the score a little, and an album is judged by the engine that judges yours.
export function npcCritics(state,song,r){
  ensure(state);const c=career(state,r.id),d=npcProfile(state,song,r).attributes,e=Dna.effects(song,d);let score=song.critic+c.form*.6+clamp(e.critic,-3,3);
  if(song.kind==='album'){const craft=clamp(mean([r.ratings.creativity,r.ratings.storytelling,r.ratings.versatility])),report=Album.evaluateTracks(Album.rivalTracks(song,d,{craft}),{type:r.personality==='purist'?'concept':'studio'});song.cohesion={score:report.score,tier:report.tier};score+=clamp((report.score-62)/7,-4,5);}
  song.critic=Math.round(clamp(score,30,98));return song.critic;
}
export function npcReleased(state,song,r){
  ensure(state);const c=career(state,r.id),before=c.mode,result=Sound.absorb(soundOf(state,r.id),npcInputs(state,song));
  // Decline is a run of records that don't land. It ends in a new direction, or in one good record.
  const expected=mean(Object.values(r.ratings))-1;c.slump=song.critic<expected-3?c.slump+1:Math.max(0,c.slump-1);
  if(c.mode==='steady'&&c.slump>=3){c.mode='declining';news(state,`Three quiet records in a row for ${r.name}. People are asking what's next.`,{by:r.id,kind:'career'});}
  else if(c.mode==='declining'&&(c.slump>=4||state.month%2===0)){c.mode='reinventing';c.turns=0;Music.record(state,`npc-reinvent:${r.id}:${state.month}`,'reinvention',`${r.name} goes looking for a new sound.`,{npc:true,artistId:r.id});news(state,`${r.name} says the next record won't sound like the last one.`,{by:r.id,kind:'career'});}
  else if(c.mode==='reinventing'&&++c.turns>=4){c.mode='steady';c.slump=0;c.form=clamp(c.form+4,-8,8);}
  if(result.era){Music.record(state,`sound:${r.id}:${state.month}`,result.era.from?'reinvention':'identity',result.era.from?`${r.name} is reborn as a ${result.era.name}.`:`${r.name} is known as a ${result.era.name}.`,{npc:true,artistId:r.id,traits:result.era.traits});if(result.era.from)news(state,`${r.name} pulled it off. Nobody expected this sound from them.`,{by:r.id,kind:'career'});}
  const id=song.beat?.producer,shared=state.production?.producers?.[id]?.artists?.[r.id];
  if(shared&&[4,10].includes(shared.collaborations)){const p=producerDefinition(id);Music.record(state,`npc-partners:${r.id}:${id}:${shared.collaborations}`,'producer',`${r.name} and ${p.short} have made ${shared.collaborations} records together.`,{npc:true,artistId:r.id,producerId:id});if(shared.collaborations===4)news(state,`${r.name} and ${p.short} again. That's a partnership now.`,{by:r.id,kind:'career'});}
  return {result,mode:c.mode,changed:before!==c.mode};
}
// Form drifts over the years: some rise late, some cool off.
function npcForm(state){for(const r of CAST){if(!state.rivals?.cast?.[r.id])continue;const c=career(state,r.id),n=B.seeded(`form:${r.id}:${Math.floor(state.month/6)}`)();c.form=Math.round(clamp(c.form*.86+(n-.52)*7+(c.mode==='reinventing'?1:0),-8,8)*10)/10;}}
// Once a year, somebody with an unmistakable sound changes how somebody else works. It can be you, either way.
function influence(state){
  const a=state.artistry,known=[{id:PLAYER,name:state.build.name,weight:state.respect},...CAST.filter(r=>state.rivals?.cast?.[r.id]).map(r=>({id:r.id,name:r.name,weight:state.rivals.cast[r.id].respect??r.respect}))].map(x=>({...x,...identity(state,x.id)}));
  const random=B.seeded(`influence:${state.artistId??''}:${state.month}`);
  let told=0;
  for(const from of known.filter(x=>x.strength>=Sound.SIGNATURE&&x.weight>=48&&x.releases>=6).map(x=>({...x,pull:random()*(.6+x.strength/100+x.weight/200)})).sort((x,y)=>y.pull-x.pull)){
    if(told>=1||from.pull<.75)continue;const trait=from.traits[0],to=known.filter(x=>x.id!==from.id&&x.id!==PLAYER&&!x.traits.slice(0,2).some(t=>t.id===trait.id)).sort((x,y)=>x.strength-y.strength)[Math.floor(random()*2)];if(!to)continue;
    const s=soundOf(state,to.id);const t=s.traits[trait.id]??={s:0,n:0,quality:0,critics:0,producers:{}};t.s=Math.min(60,t.s+14);
    told++;a.influence.push({from:from.id,to:to.id,trait:trait.id,month:state.month});a.influence.splice(0,Math.max(0,a.influence.length-60));
    const text=from.id===PLAYER?`${to.name} names you as an influence: ${trait.label.toLowerCase()}.`:`${to.name} has been studying ${from.name}: ${trait.label.toLowerCase()}.`;
    Music.record(state,`influence:${from.id}:${to.id}:${state.month}`,'influence',from.id===PLAYER?`${to.name} names ${state.build.name} as an influence.`:text,{artistId:from.id,npc:from.id!==PLAYER,trait:trait.id});
    // An influential sound pulls its genre along.
    const songs=from.id===PLAYER?state.songs.filter(x=>x.status==='released'):(state.rivals.songs??[]).filter(x=>x.by===from.id),best=[...songs].filter(x=>x.dna?.attributes).sort((x,y)=>(y.critic??0)-(x.critic??0))[0],genre=best?.musicReception?.genre;
    if(genre&&state.musicWorld?.trends?.[genre])state.musicWorld.trends[genre].innovation+=1.2;if(best)Legacy.recordOf(best).influence++;
    if(from.id===PLAYER){C.addLog(state,text,'good');C.changeRespect(state,1);news(state,`${to.name}, asked about influences, said your name first.`,{by:to.id,kind:'influence'});}
  }
}
export function monthly(state){
  ensure(state);Studio.expire(state);Chem.monthly(state);if(state.rivals){if(state.month%6===0)npcForm(state);if(state.month%12===6)influence(state);}
  const out=Legacy.monthly(state),me=identity(state);
  // How long an iconic sound has held, for the last badge.
  const a=state.artistry;if(me.strength>=Sound.ICONIC)a.iconicSince??=state.month;else if(me.strength<Sound.SIGNATURE)a.iconicSince=null;
  return out;
}

// ---------- what it adds up to ----------
const projects=state=>(state.albums??[]).filter(a=>a.type&&a.type!=='compilation');
const TESTS={
  'cohesive-project':s=>projects(s).some(a=>a.cohesion?.score>=80),
  'producer-chemistry':s=>Object.values(s.industry?.producers??{}).some(r=>r.chemistry>=75&&r.collaborations>=3),
  'concept-album':s=>projects(s).some(a=>a.type==='concept'&&a.cohesion?.score>=75&&a.critic>=75),
  'signature-sound':s=>{const i=identity(s);return i.releases>=5&&(i.strength>=Sound.SIGNATURE||i.eras.length>0);},
  'experimental-success':s=>s.songs.some(x=>x.status==='released'&&x.direction==='experimental-record'&&x.critic>=78)||projects(s).some(a=>a.vision==='diverse'&&a.critic>=78),
  'perfect-sequencing':s=>projects(s).some(a=>a.marks?.sequencing>=PERFECT_SEQUENCING),
  'emotional-masterpiece':s=>projects(s).some(a=>a.marks?.emotional>=82&&a.critic>=78&&a.depth>=68),
  'legendary-partnership':s=>Object.values(s.industry?.producers??{}).some(r=>r.legendary!=null),
  'cult-classic':s=>[...s.songs,...(s.albums??[])].some(x=>x.legacyRecord?.history?.some(h=>h.status==='cult')),
  'artistic-reinvention':s=>identity(s).eras.length>=2,
  'acclaimed-discography':s=>projects(s).filter(a=>a.critic>=80).length>=3,
  'legendary-identity':s=>{const a=s.artistry;return !!a&&a.iconicSince!=null&&s.month-a.iconicSince>=60&&identity(s).releases>=20&&a.influence.some(x=>x.from===PLAYER);}
};
export const ACHIEVEMENTS=ACHIEVEMENT_INFO.map(a=>({...a,test:s=>!!TESTS[a.id](s)}));

// Everything the identity page shows, in one read.
export function overview(state){
  const me=identity(state),lead=me.traits[0];
  return {sound:{...me,producerName:lead?.producer?producerDefinition(lead.producer)?.short:null},partners:Chem.partners(state),shelf:Legacy.shelf(state),
    influence:state.artistry.influence.filter(x=>x.from===PLAYER).map(x=>({...x,name:CAST.find(r=>r.id===x.to)?.name,label:SOUND_TRAITS.find(t=>t.id===x.trait)?.label})).reverse(),
    peers:CAST.filter(r=>state.rivals?.cast?.[r.id]).map(r=>{const i=identity(state,r.id),pairs=PRODUCERS.map(p=>({p,n:state.production?.producers?.[p.id]?.artists?.[r.id]?.collaborations??0})).sort((x,y)=>y.n-x.n)[0];
      return {id:r.id,name:r.name,portraits:r.portraits,sound:i.name,label:i.label,strength:i.strength,art:i.traits[0]?.art??null,mode:career(state,r.id).mode,partner:pairs?.n>=3?pairs.p.short:null,classics:Legacy.npcRecords(state).filter(s=>s.by===r.id&&Legacy.loved(s.legacyRecord?.status)).map(s=>({title:s.title,status:s.legacyRecord.status,month:s.month})).slice(0,3)};})};
}
export {Album,Dna,Chem,Studio,Sound,Legacy};
