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
import * as Production from './production.js';
import * as WR from './songwriting.js';
import * as Auth from './authenticity.js';
import * as R from './rivals.js';
import {level} from './difficulty.js';
import {sectionNames,bars} from './writing-guide.js';
import {WRITERS,HELP,TERMS,AGREEMENT,TAPE,writer,working,ratingFor,writerLevel,verseFee,UNKNOWN} from './writer-data.js';
import * as Scandal from './scandal.js';
export {WRITERS,HELP,TERMS,writer};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),year=state=>(state.startYear??2026)+Math.floor((state.month??0)/12);
const money=n=>`$${Math.round(n).toLocaleString('en-US')}`,short=w=>w.name.split(' ')[0];
export const ensure=state=>{const s=state.writers??={asked:{},nextId:1};s.asked??={};s.nextId??=1;return s;};
export const jobs=state=>[...D.ensure(state).drafts,...D.ensure(state).legacySessions].flatMap(d=>(d.hires??[]).map(h=>({...h,draftId:d.id})));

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
// more: {sections, agreement, tape, open}. A secret costs a quarter extra; whoever writes more than a verse is paid for each part.
export function fee(state,w,kind,{type='lyrical',sections=[]}={},terms='usual',more={}){
  const rate=hook=>verseFee(ratingFor(w,{type},hook)),mine=kind==='ghost'||kind==='full'?sections.filter(s=>writes(s,kind,more.sectionId)):[];
  const work=kind==='diss'?2*rate(false):mine.length?mine.filter(s=>!D.isHook(s)).reduce((n,s)=>n+Math.max(.5,s.target/4)*rate(false),0)+(mine.some(D.isHook)?HELP.hook.rate*rate(true):0):rate(kind==='hook');
  const x=work*(w.tier==='open'?UNKNOWN:1)*(more.open?1:HELP[kind].rate)*(more.agreement&&!more.open?AGREEMENT.x:1)*(more.tape&&!more.open?TAPE.x:1)*level(state).cost*Math.sqrt(C.stature(state))*(trust(state,w)>=60?.9:1)*(quote(state,w)?.won?.8:1)*(kind==='consultant'?1:TERMS[terms].x);
  const step=x<500?10:50;return Math.max(kind==='consultant'?20:50,Math.round(x/step)*step);
}
export const share=(kind,terms='usual')=>kind==='consultant'?0:Math.max(0,HELP[kind].share+TERMS[terms].share);
export const askOdds=(state,w)=>clamp(.3+.4*C.bizSkill(state)-(w.bargain-50)/125+(trust(state,w)-35)/150,.05,.85);
export function askBlocked(state,w){
  const q=quote(state,w);return q?q.won?'They already came down for you this month.':'They said no. Ask again next month.':closed(state,w)??busy(state,w);
}
// Ask for a better price: a fifth off if they agree, for the rest of the month. They don't love being asked.
export function ask(state,writerId){
  const w=writer(writerId),why=askBlocked(state,w);if(why)throw new Error(why);
  const won=B.seeded(`writer-ask:${state.artistId??''}:${writerId}:${state.month}`)()<askOdds(state,w);
  ensure(state).asked[writerId]={month:state.month,won};if(!won)Ind.change(state,writerId,{trust:-3},'Turned down a lower price.');
  return {won,line:won?`${short(w)} comes down a fifth, this month only.`:`${short(w)} isn't moving on the price.`};
}

// ---------- hiring ----------
const writes=(s,kind,sectionId='all')=>!s.repeatOf&&s.kind!=='instrumental-break'&&(kind==='full'||HELP[kind].part?.includes(s.kind)&&(sectionId==='all'||sectionId==null||s.id===sectionId));
export const partsFor=(draft,kind)=>draft.sections.filter(s=>(kind==='full'?s.kind!=='instrumental-break':HELP[kind].part?.includes(s.kind))&&!s.repeatOf);
const hooksOf=draft=>draft.sections.filter(s=>s.kind==='hook');
const live=h=>h.status!=='called-off'&&h.status!=='refunded';
export const hiresOf=draft=>(draft.hires??[]).filter(live);
// Why this kind of help can't be had on this song, whoever it is.
export function helpBlocked(draft,kind){
  if(!draft)return 'Start a song in the notebook first.';
  if(['recorded','archived'].includes(draft.status))return draft.status==='recorded'?'This one is recorded.':'Restore this draft first.';
  if(kind==='consultant')return ownLines(draft).length<2?'Write a couple of lines first, so there\'s something to read.':null;
  if(draft.type==='diss')return 'For a diss, hire a diss writer. They start from a blank page.';
  if(kind==='full'&&hiresOf(draft).length)return 'Somebody else is already part of this song.';
  if(hiresOf(draft).some(h=>h.kind==='full'||h.kind==='ghost'&&kind==='cowriter'||h.kind==='cowriter'&&kind==='ghost'))return 'Somebody is already writing for you on this song.';
  if(!partsFor(draft,kind).length)return `There's no ${kind==='hook'?'hook':'verse'} in this song.`;
  if(hiresOf(draft).some(h=>h.kind===kind))return `You already have a ${HELP[kind].label.toLowerCase()} on this song.`;
  return null;
}
export function hireBlocked(state,draft,{writerId,kind,sectionId=null,terms='usual',target=null,strategy=null,...more}){
  const w=writer(writerId);if(!w||!HELP[kind]||!TERMS[terms])return 'Choose a writer and what you need.';
  const why=(kind==='diss'?draft?null:!R.canTarget(state,target)||!R.STRATEGIES[strategy]||R.STRATEGIES[strategy].live?'Choose who it\'s about and how to go at them.':null:helpBlocked(draft,kind))??(working(w,year(state))?null:`${short(w)} isn't working.`)??closed(state,w)??busy(state,w);if(why)return why;
  if(kind!=='consultant'){
    if(state.pendingTake?.songId!=null&&state.pendingTake.songId===draft?.songId)return 'Finish the open recording session first.';
    if(kind==='cowriter'&&!partsFor(draft,kind).some(s=>s.id===sectionId))return 'Choose which verse.';
    if(kind==='ghost'&&sectionId!=='all'&&!partsFor(draft,kind).some(s=>s.id===sectionId))return 'Choose which verse.';
    const act=C.blocked(state,'negotiate');if(act)return act;
  }else if(state.ended)return 'This career has ended.';
  const cost=fee(state,w,kind,draft??{type:'diss'},terms,{...more,sectionId});return !covered(state)&&state.cash<cost?`${short(w)} wants ${money(cost)}.`:null;
}
const partName=(draft,kind,sectionId)=>kind==='hook'?'the hook':kind==='full'||kind==='diss'?'the whole song':sectionId==='all'?'the verses':sectionNames(draft)[sectionId];
// The label offered to pay for a writer: the next one goes on what you owe them, not out of your pocket.
export const COVER=6;
export const covered=state=>{const c=state.writers?.covered;return !!c&&state.deal?.label===c.label&&state.month<=c.until;};
// Agree the terms: one action, paid now, and the section is theirs until it's due.
export function hire(state,draftId,deal,options={}){
  if(deal.kind==='consultant')return consult(state,draftId,deal.writerId,options);
  if(deal.kind==='diss')return hireDiss(state,deal,options);
  return D.edit(state,draftId,(copy,d)=>{const why=hireBlocked(copy,d,deal);if(why)throw new Error(why);return sign(copy,d,deal);},options);
}
// A diss writer starts from nothing: who it's about and how to go at them. Disses have a notebook of their own
// (songwriting.js), so what they send waits there, all of it theirs.
function hireDiss(state,deal,options){
  return Production.atomic(state,copy=>{
    const why=hireBlocked(copy,null,deal);if(why)throw new Error(why);
    const data=D.ensure(copy),n=data.nextId++,s=WR.start(copy,'diss',{target:deal.target,strategy:deal.strategy},B.seeded(`diss-writer:${copy.artistId??''}:${n}`)),now=C.weekIndex(copy);
    s.id=s.persistentId=`legacy-writing:${copy.artistId}:${n}`;Object.assign(s,{title:`Diss at ${R.rival(deal.target).name}`,status:'draft',createdWeek:now,updatedWeek:now});data.legacySessions.push(s);
    return {...sign(copy,s,deal),draftId:s.id};
  },options);
}
function sign(copy,d,{writerId,kind,sectionId=null,terms='usual',agreement=false,tape=false,open=false}){
  const w=writer(writerId),secret=!!HELP[kind].secret&&!open;tape&&=secret;const more={sectionId,agreement:secret&&agreement,tape,open},cost=fee(copy,w,kind,d,terms,more),s=ensure(copy),part=partName(d,kind,sectionId);C.spend(copy,'negotiate');
  const paid=covered(copy);if(paid){C.payLater(copy.deal,cost);s.covered=null;}else Books.post(copy,-cost,'writers',secret?`${w.company}, services`:`${w.name}, ${part}`);
  const now=C.weekIndex(copy),weeks=weeksFor(w,kind,tape),sections=kind==='hook'?hooksOf(d).map(x=>x.id):kind==='cowriter'?[sectionId]:kind==='diss'?[`${d.id}:verse`]:d.sections.filter(x=>kind==='full'?x.kind!=='instrumental-break':writes(x,kind,sectionId)).map(x=>x.id);
  const h={id:s.nextId++,writerId,kind,part,sections,fee:cost,share:share(kind,terms),credited:!secret,week:now,due:now+weeks,status:'working',...(more.agreement?{agreement:true}:{}),...(paid?{covered:copy.deal.label}:{}),...(tape?{tape:true}:{})};
  (d.hires??=[]).push(h);Ind.know(copy,writerId);if(kind!=='diss')D.markChanged(copy,d,'writer-hired',{writerId});
  C.addLog(copy,`${w.name} is writing ${part} of "${d.title}"${secret?', and nobody knows':''}. ${money(cost)}${h.share?` and ${h.share}% of the song`:''}, due ${weeks===1?'next week':`in ${weeks} weeks`}.`,'info');return h;
}
export const weeksFor=(w,kind,tape=false)=>Math.max(1,w.weeks+(kind==='full'?1:0)-(tape?TAPE.weeks:0));
// Take the section back before it's done. The fee is spent.
export function callOff(state,draftId,hireId,options={}){
  const session=D.ensure(state).legacySessions.find(s=>s.id===draftId);
  // Nothing is left of a diss they never finished.
  if(session)return Production.atomic(state,copy=>{
    const list=D.ensure(copy).legacySessions,s=list.find(x=>x.id===draftId),h=s.hires?.find(x=>x.id===hireId);if(h?.status!=='working')throw new Error('There\'s nothing to call off.');
    h.status='called-off';list.splice(list.indexOf(s),1);Ind.change(copy,h.writerId,{trust:-4},'You called them off a song halfway.');return h;
  },options);
  return D.edit(state,draftId,(copy,d)=>{
    const h=(d.hires??[]).find(x=>x.id===hireId);if(h?.status!=='working')throw new Error('There\'s nothing to call off.');
    h.status='called-off';Ind.change(copy,h.writerId,{trust:-4},'You called them off a song halfway.');D.markChanged(copy,d,'writer-called-off',{writerId:h.writerId});return h;
  },options);
}

// ---------- the work ----------
const attributes=w=>({lyricism:w.lyrics,wordplay:w.rhyme,technical:w.rhyme,flow:w.rhyme,storytelling:w.story,hitmaking:w.hooks,creativity:Math.max(w.lyrics,w.hooks),versatility:75,delivery:70,freestyle:70});
// Their lines come from the same library as yours, picked with their skills. Returns the entries, or null if it can't fill the section.
function linesFor(state,draft,w,section,seed,used=[]){
  const d=structuredClone(draft),s=d.sections.find(x=>x.id===section.id),drop=new Set();s.entries=[];
  for(let i=0;i<24&&D.sectionLines(s)<s.target;i++){
    const found=Library.selectLyrics(D.contextFor(state,d,s.id,{attributes:attributes(w)}),{seed:`${seed}:${i}`,count:12,exclude:[...used,...s.entries.map(e=>e.id),...drop]}).options;
    if(!found.length){const last=s.entries.pop();if(!last)return null;drop.add(last.id);continue;}   // a dead end: try another way
    const best=found.map(({entry})=>({entry,score:D.lineCraft(d,s.id,entry).score})).sort((a,b)=>b.score-a.score)[0].entry;
    s.entries.push({...D.snapshot(best),by:w.id});
  }
  return D.sectionLines(s)===s.target?s.entries:null;
}
function handInDiss(state,s,h){
  const w=writer(h.writerId);WR.simulate(s,state.build,1,B.seeded(`writer:${s.id}`));if(s.step!=='done')return false;
  h.status='delivered';h.done=s.updatedWeek=C.weekIndex(state);
  Ind.change(state,h.writerId,{trust:4,respect:2,loyalty:2},`Wrote "${s.title}".`);C.addLog(state,`${w.name} sent the diss at ${R.rival(s.ctx.target).name}. Read it in the notebook.`,'good');return true;
}
function handIn(state,d,h){
  const w=writer(h.writerId),parts=d.sections.filter(s=>h.sections.includes(s.id)),written=[];
  // Every hook gets the same hook, and a section you repeated stays a repeat. Verses are all different.
  for(const s of parts){
    const same=written.find(x=>x.target===s.target&&(s.kind==='hook'&&x.s.kind==='hook'||s.repeatOf===x.s.id)),used=written.flatMap(x=>x.entries.map(e=>e.id)),seed=`writer:${d.id}:${h.id}:${s.id}`;
    const entries=same?structuredClone(same.entries):linesFor(state,d,w,s,seed,used)??linesFor(state,d,w,s,seed);if(!entries)return false;written.push({s,target:s.target,entries});
  }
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
  for(const d of [...state.songwriting?.drafts??[],...state.songwriting?.legacySessions??[]])for(const h of d.hires??[]){
    if(h.status!=='working'||h.due>now||state.ended)continue;
    if(d.status!=='recorded'&&(h.kind==='diss'?handInDiss:handIn)(state,d,h))continue;
    if(d.status!=='recorded'&&(h.tries=(h.tries??0)+1)<3){h.due=now+1;continue;}
    h.status='refunded';if(h.covered){if(state.deal?.label===h.covered)C.payLater(state.deal,-h.fee);}else Books.post(state,h.fee,'refund',`${writer(h.writerId).name}, ${h.part}`);C.addLog(state,`${writer(h.writerId).name} couldn't make ${h.part} of "${d.title}" work, and gave you your money back.`,'info');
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
  if(kind==='diss')return {theirs:Math.round(100*WR.dissLevel(w)),...WR.dissRange(state.build,draft.strategy)};
  const f=D.evaluateDraft(state,draft),k=kind==='hook'?'hook':'lyrics';
  return {theirs:Math.round(100*writerLevel(ratingFor(w,draft,kind==='hook'))),drafted:f.assist[k],best:f.best[k],...(kind==='full'&&draft.sections.some(D.isHook)?{hook:{theirs:Math.round(100*writerLevel(ratingFor(w,draft,true))),drafted:f.assist.hook,best:f.best.hook}}:{})};
}

// ---------- keeping it quiet ----------
// Once a song is out, a secret can get out too. Mostly it's down to how well they keep one: a 96 has about a 5% chance in
// three years, a 50 more than half. more: {agreement, tape}; song: null while you're still talking terms.
export function yearlyRisk(state,w,{agreement=false,tape=false}={},song=null){
  const t=trust(state,w),fight=song&&Object.values(state.rivals?.rel??{}).some(x=>x.intensity>=60&&x.status!=='settled');
  return clamp(.0046*(100-w.discretion)*(agreement?AGREEMENT.risk:1)*(tape?TAPE.risk:1)*(t>=60?.75:t<25?1.6:1)*(song?.breakout?1.5:1)*(fight?1.3:1),0,.9);
}
export const within=(yearly,years)=>1-(1-yearly)**years;
export const riskWord=three=>three<.06?'Very safe':three<.2?'Safe enough':three<.36?'A real risk':three<.55?'Could well come out':'A matter of time';
const LISTEN=2,APART=3,CALM=.5;   // months to answer a warning, months between them, what settling does to the odds after
export const secretsOf=song=>(song.lyricDraft?.hires??[]).filter(h=>!h.credited);
const fileOf=(state,h)=>state.writers?.secrets?.[h.id]??{};
const file=(state,h)=>(ensure(state).secrets??={})[h.id]??={};
export const isOut=(state,h)=>fileOf(state,h).out!=null;
export const hasTape=(state,h)=>!!h.tape&&!fileOf(state,h).tape;
export const songRisk=(state,song,h)=>yearlyRisk(state,writer(h.writerId),{agreement:h.agreement,tape:hasTape(state,h)},song)*(fileOf(state,h).calm?CALM:1);
export const tapePrice=h=>Math.max(100,Math.round(h.fee*TAPE.back/50)*50);
export const quietPrice=(state,h)=>Math.max(1000,Math.round(2*h.fee*Math.sqrt(C.stature(state))/50)*50);
const released=state=>state.songs.filter(s=>s.status==='released');
// Everything still secret, one line each however many versions of the song there are.
export function secrets(state){const seen=new Set();return released(state).flatMap(song=>secretsOf(song).filter(h=>!seen.has(h.id)&&seen.add(h.id)).map(h=>({song,h,...fileOf(state,h)}))).filter(x=>x.out==null);}
export const warnings=state=>secrets(state).filter(x=>x.warned!=null);
const cost=h=>h.kind==='full'||h.kind==='diss'?25:Math.min(25,12*h.sections.length);
export function monthly(state){
  if(state.ended||Scandal.current(state)||!state.songs.some(s=>secretsOf(s).length))return;
  const open=secrets(state),asked=open.find(x=>x.warned!=null);
  if(asked){if(state.month-asked.warned>=LISTEN)expose(state,asked.song,asked.h);return;}   // one at a time
  if(state.month-(state.writers?.heard??-99)<APART)return;
  for(const {song,h}of open){
    const yearly=songRisk(state,song,h);if(song.releasedMonth>=state.month||B.seeded(`secret:${state.artistId??''}:${h.id}:${state.month}`)()>=1-(1-yearly)**(1/12))continue;
    file(state,h).warned=state.month;ensure(state).heard=state.month;
    C.addLog(state,`Somebody is asking who wrote "${song.title}". It could be out within two months. You can still settle it.`,'bad');return;
  }
}
// It's public that they wrote it, or it's blown over and is half as likely to come up again (scandal.js).
export function reveal(state,h){const f=file(state,h);f.out=state.month;delete f.warned;ensure(state).heard=state.month;return f;}
export function calm(state,h){const f=file(state,h);delete f.warned;f.calm=true;ensure(state).heard=state.month;return f;}
export function expose(state,song,h){
  if(Scandal.SCANDAL.on){delete file(state,h).warned;return Scandal.begin(state,song,h);}
  const w=writer(h.writerId);reveal(state,h);
  Auth.move(state,-cost(h),`It came out that ${w.name} wrote ${h.part} of "${song.title}".`);
  if(state.rivals?.news)R.news(state,`${w.name} wrote ${h.part} of ${state.build.name}'s "${song.title}". Nobody was told.`,{kind:'ghostwriter',song:song.title});
  C.addLog(state,`It's out: ${w.name} wrote ${h.part} of "${song.title}", and you never said.`,'bad');
}
const held=(state,songId,hireId)=>{const song=state.songs.find(s=>s.id===songId),h=song&&secretsOf(song).find(x=>x.id===hireId);if(!h||isOut(state,h))throw new Error('There\'s nothing to keep quiet.');return {song,h};};
// Pay whoever is asking to stop. It ends this one, and makes another half as likely.
export function settleBlocked(state,h){return fileOf(state,h).warned==null?'Nobody is asking.':state.cash<quietPrice(state,h)?`It takes ${money(quietPrice(state,h))}.`:null;}
export function settle(state,songId,hireId){
  const {song,h}=held(state,songId,hireId),why=settleBlocked(state,h);if(why)throw new Error(why);
  Books.post(state,-quietPrice(state,h),'legal','A private settlement');const f=file(state,h);delete f.warned;f.calm=true;C.addLog(state,`Nobody is asking about "${song.title}" any more.`,'good');return f;
}
export function tapeBlocked(state,h){return !hasTape(state,h)?'There\'s no tape.':state.cash<tapePrice(h)?`They want ${money(tapePrice(h))}.`:null;}
export function buyTape(state,songId,hireId){
  const {song,h}=held(state,songId,hireId),why=tapeBlocked(state,h);if(why)throw new Error(why);
  Books.post(state,-tapePrice(h),'writers',`${writer(h.writerId).company}, one tape`);file(state,h).tape=true;C.addLog(state,`The tape of ${writer(h.writerId).name} doing "${song.title}" is yours now.`,'good');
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
    credits:[{id:'you',name:you,what:'Writer'},...mates.map(id=>({id,name:R.rival(id).name,what:'Wrote with you'})),...hires.filter(h=>h.credited||isOut(state,h)).map(h=>({id:h.writerId,name:writer(h.writerId)?.name??'A writer',what:`${HELP[h.kind]?.label??'Writer'}, ${h.part}`,fee:h.fee}))],
    // Only you see these.
    secrets:hires.filter(h=>!h.credited&&!isOut(state,h)).map(h=>{const w=writer(h.writerId),three=within(songRisk(state,song,h),3);
      return {h,name:w.name,company:w.company,part:h.part,three,word:riskWord(three),agreement:!!h.agreement,tape:hasTape(state,h),warned:fileOf(state,h).warned??null,knows:[w.name,...(song.producerCredits??[]).filter(c=>c.producerId&&song.productionRights?.beatId!=='house').map(c=>c.name).filter(Boolean)]};}),
    shares:Rights.splitOf(state,song)};
}
