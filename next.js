// What to do next: the objectives card, the one recommended action, the alerts on the HUD and on the objects,
// and what every activity costs. Pure functions on the career state, like career.js.
// docs/career-mode.md section 16A.
import * as Roll from './rollout.js';
import * as Spon from './sponsors.js';
import * as House from './house.js';
import * as Hold from './holdings.js';
import * as Disputes from './disputes.js';
import * as C from './career.js';
import * as G from './guide.js';
import * as Box from './inbox.js';
import * as D from './deals.js';
import * as I from './interview.js';
import {label as labelOf} from './labels.js';
import * as Arc from './career-arc.js';
import {runsOwn} from './deal-types.js';

// Which object (or HUD control) each activity happens at. 'phone' and 'end' aren't apartment objects.
export const SPOT={write:'notebook',record:'mic',release:'laptop',rest:'bed',perform:'exit',interview:'phone',phone:'phone',end:'end',calendar:'phone'};
export const LOW_ENERGY=Math.min(...['write','record','release','perform','interview'].map(a=>C.ENERGY[a]));   // the cheapest of the main activities
const quote=s=>`"${s}"`;
const months=n=>n<=0?'this month':n===1?'next month':`in ${n} months`;
const weeks=n=>n<=0?'this week':n===1?'next week':`in ${n} weeks`;

// What an activity costs, as words: "1 action · −20 energy · $75".
export function cost(state,action,{cash=null}={}){
  if(action==='end')return C.lastWeek(state)?'Ends the month: pay, rent and the report':`Next week: ${C.ACTIONS_PER_WEEK} actions, +${C.recovery(state)} energy`;
  if(action==='phone')return 'Free';
  const a=C.actionCost(action),e=C.ENERGY[action],parts=[a===1?'1 action':`${a} actions`];
  if(e)parts.push(e<0?`+${-e} energy`:`−${e} energy`);
  const c=cash??(action==='record'&&!C.labelStudio(state)?C.HOME_RECORDING_COST:0);
  if(c)parts.push(`$${c.toLocaleString('en-US')}`);
  return parts.join(' · ');
}

// Why an activity can't be done, and what to do about it. null when it can.
export function why(state,action,songId){
  const r=C.blocked(state,action,songId);if(!r)return null;
  return {reason:r,fix:/No actions left|Not enough actions/.test(r)?'end':/Not enough energy/.test(r)?(state.actionsLeft?'rest':'end'):null};
}

// Everything worth doing now, most pressing first. Each: {id, goal, detail, spot, action, urgency, due?}.
export function candidates(state){
  const list=[],m=state.month,songs=state.songs??[];
  const add=x=>list.push(x);
  // The label's deadlines.
  if(state.deal){
    const life=D.life(state);
    for(const o of life?.open??[])if(o.left<=2)add({id:`deal:${o.kind}:${o.n}`,goal:o.label,detail:`${labelOf(state.deal.label)?.name??'Your label'} wants it ${months(o.left)}.`,
      spot:o.kind==='interview'?'phone':o.kind==='show'?'phone':o.kind==='album'?'laptop':'laptop',action:o.kind==='interview'?'interview':o.kind==='show'?'perform':'release',urgency:o.left<=0?95:80-o.left*10,due:o.due});
    if(life?.meeting&&!state.deal.meetingSeen)add({id:'deal:meeting',goal:'Go to the label meeting',detail:`${labelOf(state.deal.label)?.name??'Your label'} called you in.`,spot:'phone',action:'negotiate',urgency:75});
  }
  // Invites that run out.
  for(const x of Box.openInvites(state)){
    if(x.kind==='interview'&&I.outletBlocked(state,x.from))continue;
    const w=C.weekIndex(state),left=(x.expiresWeek??(x.expires+1)*C.WEEKS_PER_MONTH-1)-w,name=x.kind==='gig'?'the Underground':I.outlet(x.from)?.name??'an outlet';
    add({id:`invite:${x.id}`,goal:x.kind==='gig'?'Play the Underground':`Do the interview on ${name}`,detail:`The invite runs out ${weeks(left)}.`,
      spot:x.kind==='gig'?'exit':'phone',action:x.kind==='gig'?'perform':'interview',urgency:x.kind==='gig'&&!(state.stats?.releases>0)?20:left<=0?72:52,due:x.expires});
  }
  // Releases coming up.
  for(const s of songs.filter(x=>x.status==='scheduled')){const left=(s.prep?.month??m)-m;
    if(left<=1)add({id:`drop:${s.id}`,goal:`${quote(s.title)} comes out ${months(left)}`,detail:'Push it: promo, a show, an interview.',spot:'laptop',action:'phone',urgency:30,info:true,due:s.prep?.month});}
  // Energy.
  if(state.actionsLeft&&state.energy<LOW_ENERGY+10)add({id:'rest',goal:'Rest',detail:`Energy is ${Math.round(state.energy)}. Most things need ${LOW_ENERGY} or more.`,spot:'bed',action:'rest',urgency:state.energy<LOW_ENERGY?85:35});
  // What the career itself is telling you (career-arc.js). The Career tab has all of it.
  for(const c of Arc.conditions(state))if(c.at==='now')add({id:`arc:${c.id}`,goal:c.label,detail:c.todo,spot:c.id==='burnout'?'bed':'laptop',action:c.id==='burnout'?'rest':'phone',urgency:c.id==='burnout'?58:44,info:c.id!=='burnout'});
  // The music.
  const recorded=songs.filter(s=>s.status==='recorded'),written=songs.filter(s=>s.status==='written');
  const att=C.attention(state),wait=spotlight(state);
  if(recorded.length)add({id:`release:${recorded[0].id}`,goal:`Release ${quote(recorded[0].title)}`,
    detail:att<1?`Your last single is still out there: wait ${wait===1?'a week':`${wait} weeks`} for the full spotlight.`:recorded.length>1?`${recorded.length} recorded songs are waiting.`:'Recorded and ready. Pick a cover and a date.',
    spot:'laptop',action:'release',song:recorded[0].id,urgency:att<1?24:50});
  if(written.length){const best=[...written].sort((a,b)=>(b.quality??0)-(a.quality??0))[0];
    add({id:`record:${best.id}`,goal:`Record ${quote(best.title)}`,detail:written.length>1?`${written.length} written songs are waiting.`:'Written. Lay it down at the mic.',spot:'mic',action:'record',song:best.id,urgency:46});}
  const sent=[...state.songwriting?.drafts??[],...state.songwriting?.legacySessions??[]].find(d=>d.status==='draft'&&(d.hires??[]).some(h=>h.status==='delivered'));
  if(sent)add({id:`read:${sent.id}`,goal:`Read what came in for ${quote(sent.title)}`,detail:'Your writer is done. Finish the song in the notebook.',spot:'notebook',action:'write',urgency:52});
  if(written.length+recorded.length<2)add({id:'write',goal:'Write a song',detail:songs.length?'Keep the pipeline full.':'Start at the notebook.',spot:'notebook',action:'write',urgency:songs.length?40:60});
  if((state.stats?.releases??0)>0)add({id:'perform',goal:'Play a show',detail:`About ${C.expectedCrowd(state)} people. Fans, hype and cash.`,spot:'exit',action:'perform',urgency:28});
  // This week's part of a rollout, if it's one only you can do.
  for(const x of Roll.yours(state))add(x.what==='shows'?{id:'roll:show',goal:'Play a show this week',detail:`The rollout for ${quote(state.rollout.title)} counts on it.`,spot:'exit',action:'perform',urgency:58}:{id:'roll:talk',goal:'Do an interview this week',detail:`The rollout for ${quote(state.rollout.title)} counts on it.`,spot:'phone',action:'interview',urgency:57});
  // Your label: somebody on it needs you.
  if(state.imprint?.roster){const x=House.asks(state).sort((a,b)=>a.left-b.left)[0],p=House.ready(state)[0];if(x)add({id:`artist:${x.id}`,goal:x.title,detail:'They want to hear it from you. Open your label.',spot:'laptop',action:'phone',urgency:x.left<=1?54:34});else if(p)add({id:`project:${p.id}`,goal:`Listen to "${p.title}"`,detail:`${p.name} finished it. Choose how it comes out.`,spot:'laptop',action:'phone',urgency:32});}
  // A dispute doesn't wait for long.
  {const x=Disputes.waitingOnYou(state).sort((a,b)=>a.left-b.left)[0];if(x)add({id:`dispute:${x.id}`,goal:x.title,detail:'Open Disputes in the Money tab and choose what you say.',spot:'laptop',action:'phone',urgency:x.left<=1?56:34});}
  // What you own: somebody is waiting for an answer.
  {const x=Hold.asks(state).sort((a,b)=>a.left-b.left)[0];if(x)add({id:`holding:${x.id}`,goal:x.title,detail:'Answer it from your investments, in the Money tab.',spot:'laptop',action:'phone',urgency:x.left<=1?53:30});}
  // What you owe a sponsor this month.
  for(const x of Spon.open(state))if(x.left<=0)add({id:`duty:${x.deal}:${x.n}`,goal:`${x.name}: ${Spon.duty(x.k).label.toLowerCase()}`,detail:'Due this month. Miss it and they hold back the money.',spot:x.k==='wear'?'exit':x.k==='talk'?'phone':'laptop',action:x.k==='wear'?'perform':x.k==='talk'?'interview':'phone',urgency:56,info:x.own});
  // The phone.
  const unread=Box.unreadMessages(state);
  if(unread)add({id:'phone',goal:'Check your messages',detail:`${unread} unread.`,spot:'phone',action:'phone',urgency:33});
  // Out of moves.
  if(!state.actionsLeft)add({id:'end',goal:'End the week',detail:C.lastWeek(state)?'No actions left. The month ends: you get paid.':'No actions left. A new week brings seven more.',spot:'end',action:'end',urgency:90});
  return list.sort((a,b)=>b.urgency-a.urgency);
}

// Weeks until a release gets the whole spotlight (0 when it already would).
export function spotlight(state){
  const now=C.weekIndex(state),last=Math.max(-99,...(state.songs??[]).filter(s=>s.status==='released').map(s=>s.releasedWeek??s.releasedMonth*C.WEEKS_PER_MONTH));
  return Math.max(0,C.ATTENTION_WINDOW-(now-last));
}
// Can this candidate be done right now? Rest, the phone and ending the week always can.
const doable=(state,x)=>x.info||['phone','end'].includes(x.action)||!C.blocked(state,x.action==='interview'?'interview':x.action,x.song);

// The objectives card: one main objective and up to two optional ones.
// While Tez's guide runs, his step is the main one and only urgent things show beside it.
export function objectives(state){
  const all=candidates(state),step=G.current(state);
  if(step){const p=G.progress(state);
    return {main:{id:`guide:${step.id}`,goal:step.goal,detail:step.detail(state),spot:step.spot,guide:{step:p.step+1,total:p.total}},
      optional:all.filter(x=>x.urgency>=70&&x.spot!==step.spot&&x.id!=='end').slice(0,2).map(x=>({...x,locked:doable(state,x)?null:C.blocked(state,x.action,x.song)}))};}
  const ready=all.filter(x=>!x.info&&doable(state,x)),main=ready[0]??all[0]??null;
  const lock=x=>({...x,locked:doable(state,x)?null:C.blocked(state,x.action,x.song)});
  return {main,optional:all.filter(x=>x!==main&&x.spot!==main?.spot).slice(0,2).map(lock)};
}

// The one thing to do next, with its cost: {text, cost, spot, action}. Leads past what's blocked:
// no actions → end the week; too tired → rest.
export function next(state){
  if(state.ended)return null;
  if(!state.actionsLeft)return {text:'End the week',cost:cost(state,'end'),spot:'end',action:'end'};
  const o=objectives(state).main;if(!o)return null;
  const action=o.action??({notebook:'write',mic:'record',laptop:'release',exit:'perform',bed:'rest'}[o.spot]??'phone');
  const w=['phone','end'].includes(action)?null:why(state,action,o.song);
  if(w?.fix==='rest')return {text:'Rest',cost:cost(state,'rest'),spot:'bed',action:'rest',because:w.reason};
  if(w?.fix==='end')return {text:'End the week',cost:cost(state,'end'),spot:'end',action:'end',because:w.reason};
  const verb={write:'Write a song',record:'Record',release:'Release',perform:'Play a show',rest:'Rest',interview:'Do the interview',negotiate:'Go to the meeting',phone:'Check the phone',end:'End the week'}[action];
  const song=o.song!=null?state.songs.find(s=>s.id===o.song):null;
  return {text:song?`${verb} ${quote(song.title)}`:o.guide?o.goal:verb,cost:cost(state,action),spot:o.spot,action,song:o.song??null};
}

// Counts for the HUD and the apartment's objects.
export function alerts(state){
  const m=state.month,songs=state.songs??[],c=candidates(state);
  const appointments=c.filter(x=>x.due!=null&&x.due<=m).length;
  const spots={
    mic:songs.filter(s=>s.status==='written').length,
    laptop:songs.filter(s=>s.status==='recorded').length,
    exit:Box.openInvites(state).filter(x=>x.kind==='gig').length,
    bed:state.actionsLeft&&state.energy<LOW_ENERGY?1:0
  };
  return {messages:Box.badge(state),appointments,spots};
}

// The status words for the HUD: unsigned, signed or independent.
export function status(state){
  const d=state.deal,imp=state.imprint;
  if(!runsOwn(d))return {word:`Signed · ${labelOf(d.label)?.name??'a label'}`,kind:'signed'};
  if(d)return {word:`Independent · ${labelOf(d.label)?.name??'distribution'}${imp?` · ${imp.name}`:''}`,kind:'independent'};
  if(imp)return {word:`Independent · ${imp.name}`,kind:'independent'};
  if(state.manager)return {word:'Independent · managed',kind:'independent'};
  return {word:'Unsigned',kind:'unsigned'};
}
