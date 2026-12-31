// What a producer can truthfully say in the studio (docs/dialogue-plan.md, "Producer lines and the facts"). Lines that claim
// something, an argument, a missed beat, a chair in the corner, name the fact in `needs`; the answers are here.
// Pure reads of the career. `c.speaker` is who's talking, `c.song` what was just recorded, `c.session` how the takes went when
// you recorded it by hand (nothing for a quick record: nobody timed it), `c.memory` the old song they bring up.
import {relationship} from './producer-relations.js';

const with_=(s,id)=>s.songs.filter(x=>x.status!=='written'&&x.beat?.producer===id&&x.beat.id!=='house');
const parts=c=>c.song?.parts??{};
const n=v=>v??null;
const more=(c,a,b,by)=>n(parts(c)[a])!=null&&n(parts(c)[b])!=null&&parts(c)[a]-parts(c)[b]>=by;

// ---------- arguments ----------
// A real falling-out, newest first. A session that just went badly, or a beat that wasn't to their taste, is not an argument.
export const quarrels=(s,id)=>(relationship(s,id).history??[]).filter(x=>x.kind==='disagreement'||x.kind==='friction'&&!String(x.id??'').startsWith('friction:song:'));
const GOOD=['success','synergy','compatible','suggestion','experiment','apology'];
export function row(s,id){const all=relationship(s,id).history??[],x=quarrels(s,id)[0];if(!x)return null;const i=all.indexOf(x);return {...x,since:s.month-x.month,good:all.slice(0,i).some(y=>GOOD.includes(y.kind))};}
export const sore=(s,id)=>{const r=row(s,id);return !!r&&!r.good&&r.since<=4;};
export const healed=(s,id)=>{const r=row(s,id);return !!r&&r.good&&r.since<=18;};
// The studio arguments are kept by the song they were about.
const overASong=x=>/ on "/.test(x?.note??''),overruled=x=>/^(Overruled them|Turned down a note) on "/.test(x?.note??'');

// ---------- trust ----------
export const TRUSTED={trust:55,chemistry:50,songs:3,months:12};
export function trusted(s,id){
  const r=relationship(s,id),mine=with_(s,id),first=Math.min(...mine.map(x=>x.writtenMonth??s.month));
  return (r.trust??0)>=TRUSTED.trust&&r.chemistry>=TRUSTED.chemistry&&mine.length>=TRUSTED.songs&&s.month-first>=TRUSTED.months&&!sore(s,id);
}
// Something personal is told once. It can come up one more time, years later, and only if you two have fallen out and made
// up since: that changes what it means between you. A hit record doesn't.
export const AGAIN=60;
export function toldBefore(s,id,line){
  const x=s.dialogue?.shared?.[`${id}|${line}`];if(!x)return false;const [at,times]=x,r=row(s,id);
  return times>1||s.month-at<AGAIN||!(r&&r.good&&r.since<s.month-at);
}
export function told(s,d,id,line){const k=`${id}|${line}`;(d.shared??={})[k]=[s.month,(d.shared[k]?.[1]??0)+1];}

// ---------- the facts ----------
export const EARLY=-25;   // milliseconds ahead of the beat, on average, before anybody would call it rushing
const FACTS={
  'rushed':['You came in ahead of the beat (recorded by hand)',(s,c)=>(c.session?.offset??0)<=EARLY],
  'out-of-breath':['You ran out of breath (recorded by hand)',(s,c)=>(c.session?.breathless??0)>0],
  'many-takes':['Three takes or more of one part',(s,c)=>(c.session?.most??0)>=3],
  'retook':['You went back and did a part again',(s,c)=>(c.session?.most??0)>=2],
  'early-best':['The take you kept was an earlier one',(s,c)=>!!c.session?.early],
  'few-takes':['No part took more than two takes',(s,c)=>(c.session?.most??0)<=2],
  'good-words':['The words are stronger than the take',(s,c)=>(parts(c).lyrics??0)>=60&&more(c,'lyrics','delivery',8)],
  'better-verse':['The verse is stronger than the hook',(s,c)=>more(c,'lyrics','hook',6)||more(c,'delivery','hook',6)],
  'tight-verse':['The delivery is good',(s,c)=>(parts(c).delivery??0)>=60],
  'no-weak-part':['No part of the song is weak',(s,c)=>['lyrics','hook','delivery','production','mix'].every(k=>(parts(c)[k]??0)>=62)],
  'better-beat':['The beat is stronger than the hook',(s,c)=>more(c,'production','hook',8)],
  'long-hook':['The hook has more than six words',(s,c)=>{const h=(c.song?.lyricDraft?.sections??[]).find(x=>x.kind==='hook'),t=(h?.entries??[]).flatMap(e=>e.lines??[]);return !t.join('').trim()||Math.max(...t.map(x=>x.trim().split(/\s+/).length))>6||t.filter(x=>x.trim()).length>1;}],
  'rough-mix':['The mix is weak',(s,c)=>(parts(c).mix??100)<60],
  'flat-verse':['The delivery is weak',(s,c)=>(parts(c).delivery??100)<60],
  'decent':['The song came out all right',(s,c)=>(c.song?.quality??0)>=52],
  'not-special':['The song is good, not great',(s,c)=>(c.song?.quality??100)<78],
  'at-home':['Recorded at home',(s,c)=>c.song?.room==='home'],
  'away':['Recorded in a studio, not at home',(s,c)=>!!c.song?.room&&c.song.room!=='home'],
  'small-room':['Recorded at home or at Otis\'s',(s,c)=>['home','local'].includes(c.song?.room)],
  'otis-place':['Otis is talking, in his own studio',(s,c)=>c.speaker==='otis'&&c.song?.room==='local'],
  'regular':['Two songs together in the last two months',(s,c)=>with_(s,c.speaker).filter(x=>s.month-(x.writtenMonth??-99)<=2).length>=2],
  'known-for':['Three releases or more',s=>s.songs.filter(x=>x.status==='released').length>=3],
  'had-success':['A record that did well',s=>s.songs.some(x=>x.status==='released'&&(x.breakout||(x.critic??0)>=70))],
  'overruled':['The last argument was you overruling them on a song',(s,c)=>overruled(quarrels(s,c.speaker)[0])],
  'song-argument':['The last argument was about a song',(s,c)=>overASong(quarrels(s,c.speaker)[0])],
  'argued-then':['You argued about the song they remember',(s,c)=>{const t=c.memory?.vars?.then;return !!t&&quarrels(s,c.speaker).some(x=>(x.note??'').includes(t));}],
  'trusted':['You trust each other: three songs, a year, and no bad blood',(s,c)=>trusted(s,c.speaker)],
  'last-winter':['You worked together early this year, after last winter',(s,c)=>{const now=s.month%12;return now>=3&&with_(s,c.speaker).some(x=>x.writtenMonth<s.month&&Math.floor(x.writtenMonth/12)===Math.floor(s.month/12)&&x.writtenMonth%12<=4);}],
  'you-listened':['You have listened to them open up before',(s,c)=>s.dialogue?.listened?.[c.speaker]!=null]
};
export default FACTS;
