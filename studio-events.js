// Creative studio events: now and then a session turns into something else. Who is in the room decides which way.
// Seeded by the song, so the game's dice are untouched and a reload tells the same story. Nothing here blocks play:
// an encounter waits until the song is released or the month after it happened ends.
import * as C from './career.js';
import * as B from './beats.js';
import * as Relations from './producer-relations.js';
import * as Chem from './producer-chemistry.js';
import * as Drafts from './song-drafts.js';
import * as Music from './music-world.js';
import {STUDIO_EVENTS,SOUND_TRAITS,directionOf} from './artistry-data.js';
import {rating,skill} from './freestyle.js';
import {producerDefinition} from './producer-data.js';
import {provisional,producerFit} from './song-dna.js';
import {traitsOf} from './signature-sound.js';
import {difficult,FRICTION} from './egos.js';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const CHANCE=.34,GAP_WEEKS=3,REPEAT_WEEKS=24;
export const definition=id=>STUDIO_EVENTS.find(e=>e.id===id)??null;
const studio=state=>state.artistry.studio;
// Lines changed after they were chosen. History keeps the last thirty edits, plenty to tell polishing from picking at it.
export function revisions(state,song){
  const d=song.lyricDraft&&Drafts.find(state,song.lyricDraft.id);
  return (d?.history??[]).filter(h=>['passage-revised','passage-crossed-out','alternative-restored'].includes(h.kind)).length;
}
const roomProducer=song=>song.beat&&song.beat.id!=='house'&&producerDefinition(song.beat.producer)?song.beat.producer:null;
// How likely each encounter is, for this song and these people.
export function weights(state,song,{takes=0}={}){
  const s=id=>skill(rating(state.build,id)),producerId=roomProducer(song),p=producerId&&producerDefinition(producerId),chem=producerId?Relations.relationship(state,producerId).chemistry:0;
  const fit=producerId?producerFit(state,producerId,{direction:song.direction,type:song.type}).score:50,parts=C.songParts(song),d=directionOf(song.direction),exacting=/exacting|selective|uncompromising/i.test(p?.personality??''),rev=revisions(state,song);
  const w={
    breakthrough:.5+1.3*s('creativity')+(d&&['experimental-record','comeback','personal-statement'].includes(d.id)?.5:0),
    revisions:p?.7+(exacting?.8:0)+(parts.lyrics<65?.5:0):0,
    'guest-hook':(parts.hook<72?.9:.4)+(['commercial-hit','love-song','party-anthem'].includes(song.direction)||song.type==='commercial'?.6:0),
    disagreement:p?.25+clamp((55-fit)/25,0,1.4)+(chem<35?.6:0)+(difficult(producerId)?FRICTION:0):0,
    discovery:(song.type==='experimental'||['experimental','electro','breakbeats'].includes(song.beat?.style)?1.2:.25)+(p?.creativity>=90?.5:0),
    performance:parts.delivery>=70?.5+1.4*s('delivery'):0,
    fatigue:rev>=5||takes>=4?1.5+rev*.1+takes*.15:0,
    synergy:p&&chem>=60?.4+(chem-60)/28:0
  };
  const now=C.weekIndex(state);for(const id of Object.keys(w))if(now-(studio(state).last[id]??-999)<REPEAT_WEEKS)w[id]=0;
  return w;
}
export function roll(state,song,options={}){
  const st=studio(state),now=C.weekIndex(state);if(st.pending||now-(st.lastWeek??-999)<GAP_WEEKS||song.type==='diss'&&!song.beat)return null;
  const random=B.seeded(`studio-event:${state.artistId??''}:${song.id}:${song.title}`);
  const w=weights(state,song,options),total=Object.values(w).reduce((a,b)=>a+b,0);
  if(!total||random()>=CHANCE+(w.fatigue?.25:0))return null;
  let pick=random()*total,id=null;for(const [k,n]of Object.entries(w)){if(n<=0)continue;id=k;if((pick-=n)<=0)break;}
  return open(state,song,id);
}
export function open(state,song,id){
  const st=studio(state),now=C.weekIndex(state),producerId=roomProducer(song);
  st.last[id]=now;st.lastWeek=now;st.pending={id,songId:song.id,producerId,month:state.month,week:now,seen:false};
  return st.pending;
}
const fill=(text,state,e)=>text.replaceAll('{producer}',producerDefinition(e.producerId)?.short??'The engineer');
export function pending(state){
  const e=state.artistry?.studio?.pending;if(!e)return null;const song=state.songs.find(s=>s.id===e.songId);
  if(!song||song.status!=='recorded')return null;const d=definition(e.id);
  return {...e,...d,text:fill(d.text,state,e),song,choices:choices(state,e,song).map(({apply,...c})=>c)};
}
const lift=(song,part,n)=>{const p=C.songParts(song);song.parts={...song.parts,[part]:Math.round(clamp(p[part]+n*(p[part]>85?.5:1),0,100))};};
const color=(song,changes)=>{song.dnaBoosts??={};for(const [id,n]of Object.entries(changes))song.dnaBoosts[id]=clamp((song.dnaBoosts[id]??0)+n,-12,14);};
const tire=(state,n)=>{state.energy=clamp(state.energy-n,0,100);};
// Whether a risk comes off: seeded, and better odds for the skill it leans on. The odds are shown before you choose.
const odds=(state,id,base=.35)=>clamp(base+.5*skill(rating(state.build,id)),.15,.92);
const comesOff=(state,e,p)=>B.seeded(`studio-choice:${state.artistId??''}:${e.songId}:${e.id}`)()<p;
const percent=p=>`${Math.round(p*100)}% chance`;
function bond(state,e,kind,note){if(e.producerId)Relations.event(state,e.producerId,kind,`studio:${e.id}:${e.songId}`,note);}
function choices(state,e,song){
  const who=producerDefinition(e.producerId)?.short??'the engineer',p=(id,base)=>odds(state,id,base);
  switch(e.id){
    case'breakthrough':{const chance=p('creativity',.4);return [
      {id:'chase',label:'Rebuild the song around it',detail:`Originality +9 if it works, leaning on Creativity (${percent(chance)}). Costs 8 energy.`,apply(){tire(state,8);if(comesOff(state,e,chance)){color(song,{originality:9,experimentation:4,timeless:3});lift(song,'lyrics',3);return 'It works. The song has a center now.';}color(song,{originality:3});return 'Half of it works. That half is good.';}},
      {id:'verse',label:'Keep it to one verse',detail:'Originality +4, for certain.',apply(){color(song,{originality:4});return 'One verse nobody will see coming.';}}];}
    case'revisions':return [
      {id:'accept',label:`Rewrite it with ${who}`,detail:'Lyrics +4 and better chemistry. Costs 8 energy.',apply(){tire(state,8);lift(song,'lyrics',4);bond(state,e,'suggestion',`Took a note on "${song.title}".`);return `The verse is better. ${who} doesn't say so, but nods.`;}},
      {id:'meet',label:'Change two lines, keep the rest',detail:'Lyrics +2 and a little chemistry.',apply(){lift(song,'lyrics',2);bond(state,e,'compromise',`Met halfway on "${song.title}".`);return 'Two lines. Turns out those were the two.';}},
      {id:'refuse',label:'Leave it exactly as it is',detail:'Authenticity +5. It costs some chemistry.',apply(){color(song,{authenticity:5});bond(state,e,'disagreement',`Turned down a note on "${song.title}".`);return 'It stays. It\'s yours, every word.';}}];
    case'guest-hook':return [
      {id:'keep',label:'Keep her version',detail:'Hook +6 and more melody. A little less of it is you.',apply(){lift(song,'hook',6);color(song,{melodic:6,authenticity:-3});song.guestHook=true;return 'The hook belongs to both of you now.';}},
      {id:'blend',label:'Blend the two takes',detail:'Hook +3, melody +3.',apply(){lift(song,'hook',3);color(song,{melodic:3});return 'Her voice sits under yours, and it lifts.';}},
      {id:'own',label:'Thank her and use your own',detail:'Authenticity +4.',apply(){color(song,{authenticity:4});return 'Your voice, your chorus.';}}];
    case'disagreement':{const chance=clamp(p('versatility',.3)+(Relations.relationship(state,e.producerId).trust??0)/400,.15,.92);return [
      {id:'talk',label:'Find the version you both hear',detail:`Production +3 and chemistry if it works, leaning on Versatility (${percent(chance)}).`,apply(){if(comesOff(state,e,chance)){lift(song,'production',3);bond(state,e,'suggestion',`Worked through a disagreement on "${song.title}".`);return 'Two hours of arguing, then the beat drops out in the right place.';}bond(state,e,'friction',`Never agreed on "${song.title}".`);return 'You leave it there, and neither of you is happy.';}},
      {id:'yield',label:`Go with what ${who} hears`,detail:'Production +2 and chemistry. Authenticity −4.',apply(){lift(song,'production',2);color(song,{authenticity:-4});bond(state,e,'suggestion',`Followed their ear on "${song.title}".`);return `${who} was right about the drums, at least.`;}},
      {id:'insist',label:'It\'s your name on the cover',detail:'Authenticity +6. It costs trust and chemistry.',apply(){color(song,{authenticity:6});bond(state,e,'disagreement',`Overruled them on "${song.title}".`);return 'You get your record. The room is quiet.';}}];}
    case'discovery':{const t=discoverable(state,song),trait=SOUND_TRAITS.find(x=>x.id===t);return [
      {id:'explore',label:'Follow the accident',detail:`Experimentation +8, accessibility −4. "${trait.label}" becomes part of your sound on this record. Costs 8 energy.`,apply(){tire(state,8);color(song,{experimentation:8,originality:6,commercial:-4});song.discovery=t;bond(state,e,'experiment',`Found something new on "${song.title}".`);return 'You save the setting under a name only you will understand.';}},
      {id:'texture',label:'Tuck it under the drums',detail:'Production +2, originality +3.',apply(){lift(song,'production',2);color(song,{originality:3});return 'Most people won\'t notice it. They\'ll just play the song again.';}}];}
    case'performance':return [
      {id:'keep',label:'Keep the take, breaths and all',detail:'Delivery +5, emotional depth +5.',apply(){lift(song,'delivery',5);color(song,{emotional:5,energy:2});return 'Nobody touches the faders. That\'s the one.';}},
      {id:'polish',label:'Comp it into something perfect',detail:'Delivery +3, mix +3.',apply(){lift(song,'delivery',3);lift(song,'mix',3);return 'Clean, close and exactly in the pocket.';}}];
    case'fatigue':{const chance=p('technical',.2);return [
      {id:'stop',label:'Put the pen down',detail:'Get 8 energy back. Emotional depth +3 for trusting the early version.',apply(){tire(state,-8);color(song,{emotional:3});return 'You go home. In the morning it sounds finished.';}},
      {id:'push',label:'One more pass',detail:`Lyrics +3 if it comes (${percent(chance)}), −2 if it doesn't. Costs 12 energy either way.`,apply(){tire(state,12);if(comesOff(state,e,chance)){lift(song,'lyrics',3);return 'Four in the morning, and there it is.';}lift(song,'lyrics',-2);color(song,{authenticity:-2});return 'You sanded the best line off it.';}}];}
    case'synergy':return [
      {id:'ride',label:'Stay until sunrise',detail:'Production +3, hook +3 and stronger chemistry. Costs 12 energy.',apply(){tire(state,12);lift(song,'production',3);lift(song,'hook',3);bond(state,e,'synergy',`An all-night session for "${song.title}".`);return 'You walk out into daylight with the song done.';}},
      {id:'bottle',label:'Stop while it\'s good',detail:'Production +2 and stronger chemistry.',apply(){lift(song,'production',2);bond(state,e,'synergy',`Everything clicked on "${song.title}".`);return `"Same time next week?" ${who} is already packing up.`;}}];
  }
  return [];
}
// The strongest trait this song could plausibly stumble into that isn't already part of it.
function discoverable(state,song){
  const now=traitsOf(song,provisional(state,song).attributes),r=B.seeded(`discovery:${song.id}:${song.title}`);
  return ['fusion','experimental','cinematic','minimal','soul','dark'].filter(id=>now[id]<.5).sort((a,b)=>now[b]+r()*.3-now[a]-r()*.3)[0]??'fusion';
}
export function choose(state,choiceId){
  const e=state.artistry?.studio?.pending,view=pending(state);if(!view)throw new Error('That moment has passed.');
  const song=state.songs.find(s=>s.id===e.songId),choice=choices(state,e,song).find(c=>c.id===choiceId);if(!choice)throw new Error('Choose one of the options.');
  const before=song.quality,text=choice.apply();
  song.quality=C.songQuality(song);song.dna=null;provisional(state,song);song.musicReception=Music.evaluate(state,song);
  const st=studio(state);st.pending=null;st.log.unshift({id:e.id,choice:choiceId,songId:song.id,producerId:e.producerId,month:state.month,text});st.log.length=Math.min(24,st.log.length);
  C.addLog(state,`${definition(e.id).label}, "${song.title}": ${text}`,'info');
  return {text,event:e.id,song,quality:song.quality,change:song.quality-before,stage:e.producerId?Chem.stage(state,e.producerId):null};
}
export function expire(state){const st=studio(state),e=st.pending;if(e&&(state.month-e.month>1||!pending(state)))st.pending=null;}
