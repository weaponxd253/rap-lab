// Artist–producer chemistry: where a creative relationship stands, and what it does to the music.
// The relationship itself lives in producer-relations.js; this reads it and feeds it from the studio.
import * as Relations from './producer-relations.js';
import {CHEMISTRY_STAGES} from './artistry-data.js';
import {producerFit} from './song-dna.js';
import {PRODUCERS,producerDefinition} from './producer-data.js';
import {milestone,addLog} from './career.js';
export const BASE=35,LEGENDARY={chemistry:85,collaborations:6,hits:3,months:24};
export function shared(state,id){
  const songs=(state.songs??[]).filter(s=>s.status==='released'&&s.beat?.producer===id&&s.beat.id!=='house'),r=state.industry?.producers?.[id];
  const first=r?.firstMonth??(r?.collaborations?Math.min(state.month,...(r.history??[]).map(h=>h.month)):null);
  return {releases:songs.length,hits:songs.filter(s=>(s.critic??0)>=75||s.breakout).length,months:first==null?0:state.month-first};
}
export function stage(state,id){
  const r=Relations.relationship(state,id),s=shared(state,id),c=r.chemistry,last=r.history[0],sour=last&&['disagreement','ambition','friction','commitment'].includes(last.kind)&&state.month-last.month<=2;
  const key=c>=LEGENDARY.chemistry&&r.collaborations>=LEGENDARY.collaborations&&s.hits>=LEGENDARY.hits&&s.months>=LEGENDARY.months?'legendary'
    :Relations.unlocks(state,id).signature&&s.hits>=2?'signature':c>=80&&r.collaborations>=5?'loyal'
    :c<15?'broken':c<30||sour&&c<50?'tension':!r.collaborations?'new':last&&['synergy','experiment'].includes(last.kind)&&state.month-last.month<=1&&c<75?'spark'
    :c>=75?'sync':c>=65?'vision':c>=55?'respect':c>=45?'growing':'language';
  const [label,art]=CHEMISTRY_STAGES[key];return {key,label,art,chemistry:Math.round(c),collaborations:r.collaborations,...s};
}
// Points on the Production part: nothing for a new relationship, +4 at the top, −3 when it has gone wrong.
export function bonus(state,id){
  if(!producerDefinition(id)||!state.industry?.producers?.[id])return 0;
  const c=Relations.relationship(state,id).chemistry;return Math.round((c>=BASE?(c-BASE)/(100-BASE)*4:-(BASE-c)/BASE*3)*10)/10;
}
// A finished session: did the choices fit the people in the room? Reads quality after the take.
export function onSession(state,song,{traits=[]}={}){
  const id=song.beat?.producer;if(!id||song.beat.id==='house'||!producerDefinition(id))return null;
  const fit=producerFit(state,id,{direction:song.direction,type:song.type,traits}),key=`song:${song.id}`;
  if(song.quality>=65&&fit.score>=62)Relations.event(state,id,'compatible',key,`"${song.title}" suited you both.`);
  if(fit.reasons.some(r=>r.startsWith('They don\'t believe')))Relations.event(state,id,'ambition',key,`Wanted a different record than "${song.title}".`);
  if(song.quality<45)Relations.event(state,id,'friction',key,`The session for "${song.title}" never found its feet.`);
  if(song.quality>=70&&(song.type==='experimental'||song.direction==='experimental-record'))Relations.event(state,id,'experiment',key,`The experiment on "${song.title}" worked.`);
  return fit;
}
export function monthly(state){
  for(const p of PRODUCERS){
    const r=state.industry?.producers?.[p.id];if(!r?.collaborations)continue;const s=shared(state,p.id);
    for(const n of [3,6,12,20])if(r.collaborations>=n&&!r.seen[`milestone:records:${n}`]){Relations.event(state,p.id,'milestone',`records:${n}`,`${n} records made together.`);break;}
    if(stage(state,p.id).key==='legendary'&&!r.legendary){r.legendary=state.month;milestone(state,'legendary-partnership',{producer:p.id});
      addLog(state,`You and ${p.short}: ${r.collaborations} records, ${s.hits} hits, ${Math.floor(s.months/12)} years. People say your names together now.`,'good');}
  }
}
export const partners=state=>PRODUCERS.filter(p=>state.industry?.producers?.[p.id]?.collaborations>0||state.industry?.producers?.[p.id]?.history?.length)
  .map(p=>({id:p.id,name:p.name,short:p.short,portraits:p.portraits,...stage(state,p.id)})).sort((a,b)=>b.chemistry-a.chemistry);
