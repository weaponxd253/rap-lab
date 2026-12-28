// Hiring somebody to write with you, and who wrote what (docs/career-mode.md, "Who wrote it"). Rules only: no DOM.
// Assist, a drafted section and Quick write are your artist's own work. Only a person hired here counts as an outside writer.
// The work itself lives on the draft: draft.hires (who, which sections, the terms, when it's due) and draft.consult.
import * as C from './career.js';
import * as D from './song-drafts.js';
import * as Library from './lyric-library.js';
import * as Books from './finance.js';
import * as Ind from './industry.js';
import * as B from './beats.js';
import * as Rights from './rights.js';
import * as R from './rivals.js';
import {level} from './difficulty.js';
import {sectionNames,bars} from './writing-guide.js';
import {WRITERS,HIRING,HELP,TERMS,writer,working,ratingFor,writerLevel,verseFee,UNKNOWN} from './writer-data.js';
export {WRITERS,HIRING,HELP,TERMS,writer};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),year=state=>(state.startYear??2026)+Math.floor((state.month??0)/12);
const money=n=>`$${Math.round(n).toLocaleString('en-US')}`,short=w=>w.name.split(' ')[0];
export const ensure=state=>{const s=state.writers??={asked:{},nextId:1};s.asked??={};s.nextId??=1;return s;};
export const jobs=state=>D.ensure(state).drafts.flatMap(d=>(d.hires??[]).map(h=>({...h,draftId:d.id})));

// ---------- who will talk to you ----------
export const around=state=>WRITERS.filter(w=>working(w,year(state)));
// Why they won't take your call yet, or null. An introduction counts as much as a reputation.
export function closed(state,w){
  const fans=n=>n>=1e6?`${n/1e6} million`:`${n/1000},000`;
  if(w.tier==='respect'){
    if(state.respect>=w.respect||(Ind.rel(state,w.intro)?.trust??0)>=55)return null;
    return `Wants ${w.respect} respect first, or a good word from ${Ind.person(w.intro).short}.`;
  }
  if(w.tier==='label')return state.deal||state.imprint||state.fans>=50000?null:'Works through labels. Sign with one, start your own or reach 50,000 fans.';
  if(w.tier==='producer')return Object.values(state.industry?.producers??{}).filter(p=>p.collaborations>=2).length?null:'Producers pass the number on. Finish two songs with the same one.';
  if(w.tier==='top')return state.fans>=w.fans&&state.respect>=w.respect?null:`Takes calls from artists with ${fans(w.fans)} fans and ${w.respect} respect.`;
  return null;
}
export function busy(state,w){
  const on=jobs(state).find(h=>h.writerId===w.id&&h.status==='working');
  if(on)return `Writing ${on.part} for you.`;
  return B.seeded(`writer-busy:${state.artistId??''}:${w.id}:${state.month}`)()<.12?'Booked this month.':null;
}

// ---------- the terms ----------
const trust=(state,w)=>Ind.rel(state,w.id)?.trust??35;
const quote=(state,w)=>{const q=state.writers?.asked?.[w.id];return q?.month===state.month?q:null;};
// Their fee for a part of this song. It follows how good they are, how big you are, and how you get on.
export function fee(state,w,kind,{type='lyrical'}={},terms='usual'){
  const n=ratingFor(w,{type},kind==='hook'),x=verseFee(n)*(w.tier==='open'?UNKNOWN:1)*HELP[kind].rate*level(state).cost*Math.sqrt(C.stature(state))*(trust(state,w)>=60?.9:1)*(quote(state,w)?.won?.8:1)*(kind==='consultant'?1:TERMS[terms].x);
  const step=x<500?10:50;return Math.max(kind==='consultant'?20:50,Math.round(x/step)*step);
}
export const share=(kind,terms='usual')=>kind==='consultant'?0:Math.max(0,HELP[kind].share+TERMS[terms].share);
export const askOdds=(state,w)=>clamp(.3+.4*C.bizSkill(state)-(w.bargain-50)/125+(trust(state,w)-35)/150,.05,.85);
export function askBlocked(state,w){
  const q=quote(state,w);return q?q.won?'They already came down for you this month.':'They said no. Ask again next month.':closed(state,w)??busy(state,w);
}
// Ask for a better price: a fifth off if they agree, for the rest of the month. They don't love being asked.
export function ask(state,writerId){
  const w=writer(writerId),why=!HIRING.on?'Nobody is taking calls.':askBlocked(state,w);if(why)throw new Error(why);
  const won=B.seeded(`writer-ask:${state.artistId??''}:${writerId}:${state.month}`)()<askOdds(state,w);
  ensure(state).asked[writerId]={month:state.month,won};if(!won)Ind.change(state,writerId,{trust:-3},'Turned down a lower price.');
  return {won,line:won?`${short(w)} comes down a fifth, this month only.`:`${short(w)} isn't moving on the price.`};
}

// ---------- hiring ----------
export const partsFor=(draft,kind)=>draft.sections.filter(s=>HELP[kind].part?.includes(s.kind)&&!s.repeatOf);
const hooksOf=draft=>draft.sections.filter(s=>s.kind==='hook');
const live=h=>h.status!=='called-off'&&h.status!=='refunded';
export const hiresOf=draft=>(draft.hires??[]).filter(live);
// Why this kind of help can't be had on this song, whoever it is.
export function helpBlocked(draft,kind){
  if(!draft)return 'Start a song in the notebook first.';
  if(['recorded','archived'].includes(draft.status))return draft.status==='recorded'?'This one is recorded.':'Restore this draft first.';
  if(kind==='consultant')return ownLines(draft).length<2?'Write a couple of lines first, so there\'s something to read.':null;
  if(draft.type==='diss')return 'A diss is yours to write.';
  if(!partsFor(draft,kind).length)return `There's no ${kind==='hook'?'hook':'verse'} in this song.`;
  if(hiresOf(draft).some(h=>h.kind===kind))return `You already have a ${HELP[kind].label.toLowerCase()} on this song.`;
  return null;
}
export function hireBlocked(state,draft,{writerId,kind,sectionId=null,terms='usual'}){
  const w=writer(writerId);if(!HIRING.on)return 'Nobody is taking calls.';if(!w||!HELP[kind]||!TERMS[terms])return 'Choose a writer and what you need.';
  const why=helpBlocked(draft,kind)??(working(w,year(state))?null:`${short(w)} isn't working.`)??closed(state,w)??busy(state,w);if(why)return why;
  if(kind!=='consultant'){
    if(state.pendingTake?.songId!=null&&state.pendingTake.songId===draft.songId)return 'Finish the open recording session first.';
    if(kind==='cowriter'&&!partsFor(draft,kind).some(s=>s.id===sectionId))return 'Choose which verse.';
    const act=C.blocked(state,'negotiate');if(act)return act;
  }else if(state.ended)return 'This career has ended.';
  const cost=fee(state,w,kind,draft,terms);return state.cash<cost?`${short(w)} wants ${money(cost)}.`:null;
}
const partName=(draft,kind,sectionId)=>kind==='hook'?'the hook':sectionNames(draft)[sectionId];
// Agree the terms: one action, paid now, and the section is theirs until it's due.
export function hire(state,draftId,{writerId,kind,sectionId=null,terms='usual'},options={}){
  if(kind==='consultant')return consult(state,draftId,writerId,options);
  return D.edit(state,draftId,(copy,d)=>{
    const deal={writerId,kind,sectionId,terms},why=hireBlocked(copy,d,deal);if(why)throw new Error(why);
    const w=writer(writerId),cost=fee(copy,w,kind,d,terms),s=ensure(copy),part=partName(d,kind,sectionId);C.spend(copy,'negotiate');
    Books.post(copy,-cost,'writers',`${w.name}, ${part}`);
    const now=C.weekIndex(copy),h={id:s.nextId++,writerId,kind,part,sections:kind==='hook'?hooksOf(d).map(x=>x.id):[sectionId],fee:cost,share:share(kind,terms),credited:true,week:now,due:now+w.weeks,status:'working'};
    (d.hires??=[]).push(h);Ind.know(copy,writerId);D.markChanged(copy,d,'writer-hired',{writerId});
    C.addLog(copy,`${w.name} is writing ${part} of "${d.title}". ${money(cost)}${h.share?` and ${h.share}% of the song`:''}, due ${w.weeks===1?'next week':`in ${w.weeks} weeks`}.`,'info');return h;
  },options);
}
// Take the section back before it's done. The fee is spent.
export function callOff(state,draftId,hireId,options={}){
  return D.edit(state,draftId,(copy,d)=>{
    const h=(d.hires??[]).find(x=>x.id===hireId);if(h?.status!=='working')throw new Error('There\'s nothing to call off.');
    h.status='called-off';Ind.change(copy,h.writerId,{trust:-4},'You called them off a song halfway.');D.markChanged(copy,d,'writer-called-off',{writerId:h.writerId});return h;
  },options);
}

// ---------- the work ----------
const attributes=w=>({lyricism:w.lyrics,wordplay:w.rhyme,technical:w.rhyme,flow:w.rhyme,storytelling:w.story,hitmaking:w.hooks,creativity:Math.max(w.lyrics,w.hooks),versatility:75,delivery:70,freestyle:70});
// Their lines come from the same library as yours, picked with their skills. Returns the entries, or null if it can't fill the section.
function linesFor(state,draft,w,section,seed){
  const d=structuredClone(draft),s=d.sections.find(x=>x.id===section.id),drop=new Set();s.entries=[];
  for(let i=0;i<24&&D.sectionLines(s)<s.target;i++){
    const found=Library.selectLyrics(D.contextFor(state,d,s.id,{attributes:attributes(w)}),{seed:`${seed}:${i}`,count:12,exclude:[...s.entries.map(e=>e.id),...drop]}).options;
    if(!found.length){const last=s.entries.pop();if(!last)return null;drop.add(last.id);continue;}   // a dead end: try another way
    const best=found.map(({entry})=>({entry,score:D.lineCraft(d,s.id,entry).score})).sort((a,b)=>b.score-a.score)[0].entry;
    s.entries.push({...D.snapshot(best),by:w.id});
  }
  return D.sectionLines(s)===s.target?s.entries:null;
}
function handIn(state,d,h){
  const w=writer(h.writerId),parts=d.sections.filter(s=>h.sections.includes(s.id)),written=[];
  for(const s of parts){const same=written.find(x=>x.target===s.target),entries=same?structuredClone(same.entries):linesFor(state,d,w,s,`writer:${d.id}:${h.id}:${s.id}`);if(!entries)return false;written.push({s,target:s.target,entries});}
  for(const {s,entries} of written){
    s.alternatives=[...s.entries.map((entry,index)=>({entry,index,revision:d.revision})),...s.alternatives].slice(0,8);s.entries=entries;for(const e of entries)D.remember(state,e);
  }
  const was=d.status;h.status='delivered';h.done=C.weekIndex(state);D.markChanged(state,d,'writer-delivered',{writerId:h.writerId});if(was==='archived')d.status=was;
  Ind.change(state,h.writerId,{trust:4,respect:2,loyalty:2},`Wrote ${h.part} of "${d.title}".`);
  C.addLog(state,`${w.name} sent ${h.part} of "${d.title}". Read it in the notebook.`,'good');return true;
}
// Once a week: whatever is due comes in. If the library can't fill a section they try again, then give the money back.
export function weekly(state){
  const now=C.weekIndex(state);
  for(const d of state.songwriting?.drafts??[])for(const h of d.hires??[]){
    if(h.status!=='working'||h.due>now||state.ended)continue;
    if(d.status!=='recorded'&&handIn(state,d,h))continue;
    if(d.status!=='recorded'&&(h.tries=(h.tries??0)+1)<3){h.due=now+1;continue;}
    h.status='refunded';Books.post(state,h.fee,'refund',`${writer(h.writerId).name}, ${h.part}`);C.addLog(state,`${writer(h.writerId).name} couldn't make ${h.part} of "${d.title}" work, and gave you your money back.`,'info');
  }
}

// ---------- a second pair of eyes ----------
const ownLines=draft=>draft.sections.filter(s=>!s.repeatOf).flatMap(s=>s.entries.map((entry,index)=>({s,entry,index}))).filter(x=>!x.entry.by&&!D.writingNow(draft,x.s.id));
// The two lines holding the song back, with up to three better ones each, all of them lines your artist could write.
export function readThrough(state,draft){
  const notes=[];
  for(const x of ownLines(draft).map(x=>({...x,score:D.lineCraft(draft,x.s.id,x.entry,x.index).score})).sort((a,b)=>a.score-b.score)){
    const context=D.contextFor(state,draft,x.s.id,{replaceIndex:x.index}),here=new Set(draft.sections.flatMap(s=>s.entries.map(e=>e.id)));
    const options=Library.selectLyrics(context,{seed:`read:${draft.id}:${x.s.id}:${x.index}`,count:40,exclude:[...here]}).options.map(o=>o.entry).filter(e=>e.lines.length===x.entry.lines.length)
      .map(e=>({id:e.id,score:D.lineCraft({...draft,sections:draft.sections.map(s=>s===x.s?{...s,entries:s.entries.map((y,i)=>i===x.index?e:y)}:s)},x.s.id,e,x.index).score})).filter(o=>o.score>x.score+.05).sort((a,b)=>b.score-a.score).slice(0,3);
    if(options.length)notes.push({sectionId:x.s.id,index:x.index,lyricId:x.entry.id,options:options.map(o=>o.id)});
    if(notes.length===2)break;
  }
  return notes;
}
export function consult(state,draftId,writerId,options={}){
  return D.edit(state,draftId,(copy,d)=>{
    const w=writer(writerId),why=hireBlocked(copy,d,{writerId,kind:'consultant'});if(why)throw new Error(why);
    const notes=readThrough(copy,d);if(!notes.length)throw new Error(`${short(w)} read it and wouldn't change a line. No charge.`);
    const cost=fee(copy,w,'consultant',d);Books.post(copy,-cost,'writers',`${w.name}, notes on "${d.title}"`);
    d.consult={writerId,week:C.weekIndex(copy),notes};Ind.know(copy,writerId);Ind.change(copy,writerId,{trust:1},`Read "${d.title}" for you.`);
    return {kind:'consultant',writerId,notes};
  },options);
}
// Their notes that still apply: the line they marked is still there.
export const notesOn=draft=>(draft.consult?.notes??[]).filter(n=>draft.sections.find(s=>s.id===n.sectionId)?.entries[n.index]?.id===n.lyricId);

// What a section would come to from them, and from you: how the hiring page answers "is it worth it?"
export function worth(state,draft,w,kind){
  const f=D.evaluateDraft(state,draft),k=kind==='hook'?'hook':'lyrics';
  return {theirs:Math.round(100*writerLevel(ratingFor(w,draft,kind==='hook'))),drafted:f.assist[k],best:f.best[k]};
}

// ---------- who wrote it ----------
// Every song's record, worked out from the song itself: older songs and Quick write read as your own work.
export function record(state,song){
  const l=song.lyricDraft,you=state.build?.name?.trim()||'You',hires=l?.hires??[],mates=(l?.collaborators??[]).filter(id=>R.rival(id)),names=l?.sections?.length?sectionNames(l):{},total={};
  const parts=(l?.sections??[]).filter(s=>s.entries?.length).map(s=>{
    const by={};for(const e of s.entries){const id=e.by??'you';by[id]=(by[id]??0)+e.lines.length;total[id]=(total[id]??0)+e.lines.length;}
    return {name:names[s.id],who:Object.entries(by).map(([id,n])=>({id,name:id==='you'?you:writer(id)?.name??'A writer',bars:n,text:bars(n)}))};
  });
  const all=Object.values(total).reduce((a,b)=>a+b,0);
  return {parts,yours:all?Math.round(100*(total.you??0)/all):100,concept:you,
    credits:[{id:'you',name:you,what:'Writer'},...mates.map(id=>({id,name:R.rival(id).name,what:'Wrote with you'})),...hires.filter(h=>h.credited).map(h=>({id:h.writerId,name:writer(h.writerId)?.name??'A writer',what:`${HELP[h.kind]?.label??'Writer'}, ${h.part}`,fee:h.fee}))],
    shares:Rights.splitOf(state,song)};
}
