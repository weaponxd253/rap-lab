// The Perfect Take: the recording minigame (docs/career-mode.md, section 14, step 3).
// The chart comes from the song's own lyrics. It reuses the freestyle's timing (press, expire) and adds held words,
// breath marks, emphasis and a level meter. Pure rules, no browser code, so takes can be simulated and tested.
import {press as pressNote,expire as expireNotes,rating,skill} from './freestyle.js';
import * as C from './career.js';
import * as B from './beats.js';
import {syllables} from './songwriting.js';
import {LINES,HOOKS} from './lyrics-data.js';
import {rhythmTiming} from './rhythm.js';
import * as Books from './finance.js';
import {takeLevel} from './take-rules.js';

export const FREE_TAKES=2;           // takes of each section included; more cost energy, and a fee at a paid studio
export const RETAKE_ENERGY=4;
export const RETAKE_FEE=.15;         // of the session's cost, per extra take at a paid studio
export const SECTION_WEIGHT={verse:.35,hook:.3};
const LIGHT=new Set(['a','an','the','i','to','my','in','of','and','it','on','you','me','is','at','for','but','so','or','we','be','was','im','i\'m']);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const recipeSkill=build=>Object.entries(C.RECORD_RECIPE).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0);

// ---------- the song's sections ----------
const VERSE=/^(Verse|The verse|Your story)/,HOOK=/^(Hook|Chorus)$/;
// Verse 1, hook, verse 2, from what was written in the notebook. Anything missing (a quick write, a chorus-only session)
// is filled with lines from the bank, seeded by the song so it's the same every take.
export function sections(song){
  if(song.lyricDraft?.completed&&!song.lyricDraft.legacyAssisted){
    return song.lyricDraft.sections.filter(s=>s.kind!=='instrumental-break'&&s.entries.length).map((s,i)=>({id:s.id,label:`${i+1}. ${s.kind.replaceAll('-',' ')}`,kind:['verse','guest-verse'].includes(s.kind)?'verse':['hook','pre-chorus'].includes(s.kind)?'hook':s.kind,
      lines:s.entries.flatMap(e=>e.lines.map(text=>({text,punch:e.devices?.includes('punch')??false})))}));
  }
  const random=B.seeded(`song:${song.id}:${song.title}`),rows=(song.lines??[]).filter(r=>r.text);
  const verses=rows.filter(r=>VERSE.test(r.section)).map(r=>({text:r.text,punch:!!r.punch}));
  let hook=rows.filter(r=>HOOK.test(r.section)).map(r=>({text:r.text,punch:false}));
  const fill=n=>{
    const pool=LINES.filter(l=>l.tier<=1&&l.end!=='free'&&(!song.subject||l.subject===song.subject||!l.subject)),out=[];
    while(out.length<n){const a=pool[Math.floor(random()*pool.length)],mates=pool.filter(l=>l.end===a.end&&l!==a),b=mates[Math.floor(random()*mates.length)]??a;out.push({text:a.text,punch:a.devices.includes('punch')},{text:b.text,punch:b.devices.includes('punch')});}
    return out.slice(0,n);
  };
  while(verses.length<8)verses.push(...fill(Math.min(4,8-verses.length)));
  if(!hook.length){const h=HOOKS.filter(x=>x.tier<=1&&(!song.subject||x.subject===song.subject||!x.subject));hook=[{text:(h[Math.floor(random()*h.length)]??HOOKS[0]).text,punch:false}];}
  if(hook.length<2)hook=[...hook,...hook];
  return [{id:'v1',label:'Verse 1',kind:'verse',lines:verses.slice(0,4)},{id:'hook',label:'Hook',kind:'hook',lines:hook.slice(0,4)},{id:'v2',label:'Verse 2',kind:'verse',lines:verses.slice(4,8)}];
}

// ---------- the chart ----------
// Timing windows grow with Flow and Delivery and shrink on a hard beat. Fast beats are charted in half time.
export function settings(build,beat){
  const s=(skill(rating(build,'flow'))+skill(rating(build,'delivery')))/2,d=beat?.difficulty??.3,squeeze=1.15-.35*d;
  const flow=beat?.flow??((beat?.bpm??90)>115?'half':'normal'),timing=rhythmTiming({...beat,flow});
  return {bpm:timing.bpm,sourceBpm:timing.sourceBpm,flow,half:flow==='half',beatOffsetSeconds:timing.beatOffsetSeconds,
    goodMs:Math.round((80+100*s)*squeeze),perfectMs:Math.round((32+38*s)*squeeze),countInBeats:4,difficulty:d};
}
const words=text=>text.replace(/[^A-Za-z' -]/g,' ').split(/[\s-]+/).filter(Boolean);
// Notes are in seconds from the first count-in beat. Each line is a bar: its words are spread by syllable over the bar
// and snapped to 16ths; the last word lands on the rhyme. Light words ride along on an easy beat.
export function chart(section,st){
  const spb=60/st.bpm,step=spb/4,offset=st.beatOffsetSeconds??0,notes=[],breaths=[],hook=section.kind==='hook';
  section.lines.forEach((line,bar)=>{
    const start=offset+(st.countInBeats+bar*4)*spb,span=hook?2.5:3.25,ws=words(line.text),syl=ws.map(w=>syllables(w));
    const total=syl.reduce((a,b)=>a+b,0)||1;let before=0,last=-Infinity;const placed=[];
    ws.forEach((w,i)=>{
      const end=i===ws.length-1,light=!end&&st.difficulty<.6&&LIGHT.has(w.toLowerCase());
      let t=start+Math.round(before/total*span*4)*step;before+=syl[i];
      if(light){const p=placed.at(-1);if(p&&p.pre!=null)p.pre+=` ${w}`;else if(p)p.word+=` ${w}`;else placed.push({pre:w});return;}
      if(t<last+step-1e-6)t=last+step;last=t;
      const pre=placed.length&&placed.at(-1).pre?placed.pop().pre+' ':'';
      placed.push({time:t,word:pre+w,bar,kind:end?(line.punch?'punch':hook?'hold':'emph'):'tap',end:end&&hook?t+spb:undefined,result:null,offsetMs:null});
    });
    notes.push(...placed.filter(n=>n.time!=null));
    breaths.push({time:start+3.75*spb,passed:false});
  });
  return {notes,breaths};
}
export function createTake(build,beat,section){
  const st=settings(build,beat),{notes,breaths}=chart(section,st);
  return {settings:st,section:section.id,notes,breaths,strays:0,combo:0,maxCombo:0,level:0,clips:0,outOfBreath:0,holding:null,down:false};
}
export const takeLength=take=>Math.max(...take.notes.map(n=>n.end??n.time),...take.breaths.map(b=>b.time))+60/take.settings.bpm;

// ---------- input ----------
// A press: judged like the freestyle, then the level meter. Sloppy hits push it toward the red; a clean one settles it.
export function press(take,t){
  take.down=true;
  const r=pressNote(take,t);
  if(r.grade==='stray')bump(take,.35);
  else if(r.grade==='good')bump(take,Math.abs(r.offsetMs)>take.settings.perfectMs*1.6?.18:.05);
  else take.level=Math.max(0,take.level-.12);
  if(r.note?.kind==='hold')take.holding=r.note;
  return r;
}
function bump(take,n){take.level+=n;if(take.level>=1){take.clips++;take.level=.5;}}
// Letting go: a held word scores on how close to its end you release.
export function release(take,t){
  take.down=false;const n=take.holding;if(!n)return null;take.holding=null;
  const early=(n.end-t)*1000;
  n.held=early<=take.settings.goodMs*1.5?1:clamp((t-n.time)/(n.end-n.time),0,1)*.7;
  return {note:n,held:n.held};
}
// Time passing: missed notes, and breath marks. Still holding when a breath mark passes runs you out of breath.
export function expire(take,t){
  const missed=expireNotes(take,t),breathless=[];
  for(const b of take.breaths){if(b.passed||t<b.time)continue;b.passed=true;
    if(take.down){take.outOfBreath++;breathless.push(b);if(take.holding){take.holding.held=0;take.holding=null;}take.down=false;}}
  return {missed,breathless};
}
const WEIGHT={tap:1,emph:1.5,punch:2,hold:1.5};
// How the take went, 0–1. Emphasised words only pay in full dead on.
export function scoreTake(take){
  expire(take,Infinity);if(take.holding){take.holding.held??=1;take.holding=null;}
  let total=0,earned=0;
  for(const n of take.notes){
    const w=WEIGHT[n.kind]??1,hit=n.result==='perfect'?1:n.result==='good'?(n.kind==='emph'||n.kind==='punch'?.45:.6):0;
    total+=w;earned+=n.kind==='hold'?w*(.6*hit+.4*(n.result&&n.result!=='miss'?(n.held??0):0)):w*hit;
  }
  const play=clamp(earned/total-.02*take.strays-.04*take.clips-.05*take.outOfBreath+.05*take.maxCombo/take.notes.length,0,1);
  const count=r=>take.notes.filter(n=>n.result===r).length;
  return {play,perfect:count('perfect'),good:count('good'),miss:count('miss'),strays:take.strays,clips:take.clips,outOfBreath:take.outOfBreath,maxCombo:take.maxCombo,notes:take.notes.length,
    // studio/waveforms.webp, thin to clipped: 0 thin, 1 even, 2 uneven, 3 smooth, 4 full, 5 clipped.
    waveform:take.clips>1?5:play>=.85?4:play>=.7?1:play>=.5?3:play>=.3?2:0};
}

// ---------- simulated takes, par and delivery ----------
// With chance `accuracy` each word is hit, and hit dead on with the same chance; holds are let go on time with it too.
export function simulateTake(take,accuracy,random=Math.random){
  for(const n of take.notes){
    if(random()<accuracy){n.result=random()<accuracy?'perfect':'good';n.offsetMs=0;take.combo++;take.maxCombo=Math.max(take.maxCombo,take.combo);if(n.kind==='hold')n.held=random()<accuracy?1:.4;}
    else{n.result='miss';take.combo=0;}
  }
  take.strays=Math.round(take.notes.length*(1-accuracy)*.12);take.clips=random()<(1-accuracy)*.5?1:0;
  take.outOfBreath=take.breaths.filter(()=>random()<(1-accuracy)*.08).length;
  return scoreTake(take);
}
// A build's par on a beat: what a decent take (60%) scores, measured once on typical lines and cached.
const pars=new Map();
export function parFor(build,beat){
  const st=settings(build,beat),key=`${st.goodMs}:${st.perfectMs}:${Math.round(st.difficulty*10)}:${Math.round(st.bpm)}`;
  if(pars.has(key))return pars.get(key);
  const random=B.seeded(`par:${key}`);let sum=0;const n=40;
  for(let i=0;i<n;i++){const secs=sections({id:`par${i}`,title:''});for(const s of secs)sum+=simulateTake(createTake(build,beat,s),.6,random).play*(SECTION_WEIGHT[s.kind]);}
  const par=sum/n;pars.set(key,par);return par;
}
// The session's Delivery, 0–1: the best take of each section against par, around your recording strength.
export function delivery(build,beat,plays,authoredSections=null){
  const weights=authoredSections?.map(s=>({id:s.id,weight:SECTION_WEIGHT[s.kind]??.2})),total=weights?.reduce((n,s)=>n+s.weight,0);
  const par=parFor(build,beat),play=weights?weights.reduce((n,s)=>n+(plays[s.id]??0)*s.weight,0)/total:(plays.v1*SECTION_WEIGHT.verse+plays.hook*SECTION_WEIGHT.hook+plays.v2*SECTION_WEIGHT.verse);
  return {take:takeLevel(recipeSkill(build),play,par),play,par};
}
export function simulatedDelivery(build,beat,song,accuracy,random=Math.random){
  const plays={};for(const s of sections(song))plays[s.id]=simulateTake(createTake(build,beat,s),accuracy,random).play;
  return delivery(build,beat,plays,song.lyricDraft&&!song.lyricDraft.legacyAssisted?sections(song):null);
}

// ---------- the session ----------
// Book the room and step in: one action, paid now. The session stays open until you finish it (state.pendingTake).
export function startSession(state,songId,options={}){
  if(state.pendingTake)throw new Error('You\'re already in a session.');
  const {song,room,beat,cost}=C.startRecord(state,songId,options);
  state.pendingTake={songId:song.id,room,beat:beat??null,cost,sections:sections(song).map(s=>({id:s.id,label:s.label,takes:0,best:null}))};
  return state.pendingTake;
}
export const sessionSong=state=>state.pendingTake&&state.songs.find(s=>s.id===state.pendingTake.songId);
export const sessionBeat=state=>{const t=state.pendingTake,song=sessionSong(state);return t?B.find(state,t.beat,song.type)??B.house(song.type):null;};
// The booth estimate uses the same authored section weights as the final take.
export function sessionDelivery(state){
  const t=state.pendingTake,song=sessionSong(state),beat=sessionBeat(state);
  if(!t||!song)return null;
  const of=fill=>delivery(state.build,beat,Object.fromEntries(t.sections.map(s=>[s.id,s.best??fill])),song.lyricDraft&&!song.lyricDraft.legacyAssisted?sections(song):null);
  // cap: how far this beat lets a take go. best: with a perfect take of everything still to record.
  const now=of(parFor(state.build,beat)),cap=C.takeCeiling(state,t.beat,song.type);
  return {...now,cap,best:Math.min(cap,of(1).take)};
}
// A run-through: the same words on the same beat, scored but never kept. It costs nothing.
export function practiceTake(state,i){
  const t=state.pendingTake;if(!t?.sections[i])throw new Error('Pick a section.');
  return createTake(state.build,sessionBeat(state),sections(sessionSong(state))[i]);
}
export function retakeCost(state,i){
  const t=state.pendingTake,s=t?.sections[i];if(!s||s.takes<FREE_TAKES)return {energy:0,cash:0};
  return {energy:RETAKE_ENERGY,cash:t.cost&&!C.labelRoom(state)?Math.round(t.cost*RETAKE_FEE/5)*5:0};
}
export function takeBlocked(state,i){
  const t=state.pendingTake;if(!t)return 'No session open.';if(!t.sections[i])return 'Pick a section.';
  const c=retakeCost(state,i);
  if(state.energy<c.energy)return 'Too tired for another take.';
  if(state.cash<c.cash)return `Another take costs $${c.cash}.`;
  return null;
}
// Start a take of section i: the chart for it, after paying for a retake if it is one.
export function beginTake(state,i){
  const why=takeBlocked(state,i);if(why)throw new Error(why);
  const t=state.pendingTake,c=retakeCost(state,i);
  state.energy=clamp(state.energy-c.energy,0,100);Books.post(state,-c.cash,'studio','Another take');if(c.cash){(state.stats.studio??=0);state.stats.studio+=c.cash;}
  t.sections[i].takes++;
  const song=sessionSong(state);return createTake(state.build,sessionBeat(state),sections(song)[i]);
}
// Keep the take if it's the best of that section so far.
export function submitTake(state,i,take){
  const r=scoreTake(take),s=state.pendingTake.sections[i];
  if(s.best==null||r.play>s.best){s.best=r.play;s.kept=s.takes;const hits=take.notes.filter(n=>n.result&&n.result!=='miss'&&n.offsetMs!=null);   // what a producer would have heard on it
    s.offset=hits.length?Math.round(hits.reduce((k,n)=>k+n.offsetMs,0)/hits.length):0;s.breathless=take.outOfBreath;}
  return {...r,best:s.best,kept:s.best===r.play};
}
// What the kept takes sounded like: how many it took, how far ahead of or behind the beat, and whether you ran out of breath.
function heard(all){const done=all.filter(s=>s.best!=null&&s.takes);if(!done.length)return null;const timed=done.filter(s=>s.offset!=null);
  return {most:Math.max(...done.map(s=>s.takes)),early:done.some(s=>s.takes>=3&&s.kept<s.takes),offset:timed.length?Math.round(timed.reduce((n,s)=>n+s.offset,0)/timed.length):null,breathless:timed.reduce((n,s)=>n+(s.breathless??0),0)};}
// Finish: the best take of each section makes the Delivery part. A section never recorded gets a quick take.
export function finishSession(state,random=Math.random){
  const t=state.pendingTake;if(!t)throw new Error('No session open.');
  const song=sessionSong(state),beat=sessionBeat(state),plays={},quick=[];
  for(const s of t.sections){if(s.best==null){quick.push(s.label);plays[s.id]=simulateTake(createTake(state.build,beat,sections(song).find(x=>x.id===s.id)),.6,random).play;}else plays[s.id]=s.best;}
  const d=delivery(state.build,beat,plays,song.lyricDraft&&!song.lyricDraft.legacyAssisted?sections(song):null);
  state.pendingTake=null;
  C.finishRecord(state,song,{take:d.take,room:t.room,beat:t.beat,takes:Math.max(...t.sections.map(s=>s.takes??0)),session:heard(t.sections)});
  song.take={play:Math.round(100*d.play),par:Math.round(100*d.par),takes:t.sections.reduce((n,s)=>n+s.takes,0),quick};
  return song;
}
