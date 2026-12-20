// Everything that reaches you, in one place (docs/career-mode.md section 16D). The stores stay where they are
// (Tez's tips, the rivals', the labels', Julian's and the brands' messages, and the invites); comms reads them
// as one list of events. It adds calls: some events ring, and a call you don't answer goes to the answering
// machine, to voicemail, or arrives as a page to call back. Pure rules: no DOM.
import * as Box from './inbox.js';
import * as I from './interview.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as N from './indie.js';
import * as T from './tech.js';
import * as G from './guide.js';
import {weekIndex} from './career.js';
import * as B from './beats.js';

export const KEEP=30;
export function ensure(state){state.comms??={calls:[],seen:[],sent:[]};state.comms.sent??=[];return state.comms;}

// How a call reaches you with the phone you own: a call, or a page (a number to call back).
// A call nobody answers goes to the machine at home before mobiles, and to voicemail after.
export function mode(state){
  const p=T.phone(state).id;
  return p==='pager'?'page':p==='landline'?'call':'mobile';
}
export const missedTo=state=>mode(state)==='mobile'?'voicemail':'machine';
// A number for each caller, the same every time: what a pager shows.
export function number(id){let h=7;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return `555-0${String(100+h%900).padStart(3,'0')}`;}

// ---------- what rings ----------
// The events that come as a call, each once: who, what they say, and what you can do about it.
export function candidates(state){
  const out=[],m=state.month;
  // A host calls with an interview invite.
  for(const x of Box.openInvites(state))if(x.kind==='interview'&&x.unread){
    const o=I.outlet(x.from),h=I.HOSTS[x.host];if(!o||!h)continue;
    out.push({key:`iv:${x.id}`,from:`host:${x.host}`,name:h.name,role:o.name,portraits:h.portraits,
      text:`${h.name} from ${o.name}. We want you on the show. The slot's open for a few weeks.`,act:{kind:'interview',outlet:o.id,invite:x.id},priority:2});
  }
  // A rival calls you out over a diss.
  for(const [id,rel] of Object.entries(state.rivals?.rel??{}))if(rel.incoming&&rel.incoming.month===m){
    const r=R.rival(id);if(!r)continue;
    out.push({key:`diss:${id}:${m}`,from:id,name:r.name,role:'Rival',portraits:r.portraits,
      text:`You heard "${rel.incoming.title}"? That one's for you. The whole city's waiting on your answer.`,act:{kind:'rival',id},priority:3});
  }
  // Theo with an offer, or a label that wants to see you.
  for(const o of state.labels?.offers??[])if(o.month===m){
    const l=L.label(o.label);if(!l)continue;
    out.push({key:`offer:${o.id}`,from:L.SCOUT.id,name:L.SCOUT.name,role:L.SCOUT.role,portraits:L.SCOUT.portraits,
      text:`It's Theo. ${l.short} just put an offer on the table: ${o.summary} Don't sit on it.`,act:{kind:'offer',id:o.id},priority:3});
  }
  for(const [id,r] of Object.entries(state.labels?.rel??{}))if(r.invite===m){
    const l=L.label(id);if(!l)continue;
    out.push({key:`showcase:${id}:${m}`,from:L.SCOUT.id,name:L.SCOUT.name,role:L.SCOUT.role,portraits:L.SCOUT.portraits,
      text:`Theo here. ${l.short} wants to see you in person. ${L.execOf(state,l).name} is asking for you.`,act:{kind:'labels'},priority:2});
  }
  // A producer calls you in for a studio session (beats.js).
  const v=B.invite(state);
  if(v){const p=B.producer(v.producer);
    out.push({key:`producer:${v.producer}:${v.month}`,from:`producer:${v.producer}`,name:p.name,role:'Producer',portraits:p.portraits,
      text:`${p.short} here. New beats just came off the board. Come through the studio this week or next, first pick, half price on a lease.`,act:{kind:'beats',producer:v.producer},priority:2});}
  // Your label calls you in.
  const d=state.deal;
  if(d?.meeting&&!d.meetingSeen){
    const l=L.label(d.label);
    if(l)out.push({key:`meet:${d.label}:${d.meeting.month}:${d.meeting.kind}`,from:`exec:${l.id}`,name:L.execOf(state,l).name,role:`${L.execOf(state,l).title} · ${l.short}`,portraits:L.execOf(state,l).portraits,
      text:`${L.execOf(state,l).name}. Come by the office. We need to talk.`,act:{kind:'meeting'},priority:3});
  }
  // Kade asks a favour; Julian wants to manage you.
  const ask=R.kadeAsk(state);
  if(ask){const r=R.rival(R.DAY_ONE);out.push({key:`kade:${ask.month}`,from:R.DAY_ONE,name:r.name,role:'Your day one',portraits:r.portraits,text:ask.text,act:{kind:'thread',id:R.DAY_ONE},priority:2});}
  const j=(state.indie?.messages??[]).find(x=>x.choice==='hire'&&!x.answered);
  if(j&&!state.manager)out.push({key:`julian:${j.month}`,from:N.MANAGER.id,name:N.MANAGER.name,role:N.MANAGER.role,portraits:N.MANAGER.portraits,text:j.text,act:{kind:'thread',id:N.MANAGER.id},priority:2});
  return out.sort((a,b)=>b.priority-a.priority);
}

// New calls since the last look, and a call left ringing past its week goes to the machine (or voicemail,
// or stays a page). Nothing rings while Tez's tips run. Returns the call that's ringing now, if any.
export function ring(state){
  const c=ensure(state),w=weekIndex(state);
  for(const x of c.calls)if(x.status==='ringing'&&x.week<w)miss(state,x);
  const guiding=state.guide&&!state.guide.skipped&&G.current(state);
  if(!guiding)for(const x of candidates(state))if(!c.seen.includes(x.key)){
    c.seen.push(x.key);
    c.calls.unshift({...x,id:x.key,month:state.month,week:w,status:'ringing',mode:mode(state),number:number(x.from),heard:false});
  }
  if(c.calls.length>KEEP)c.calls.length=KEEP;if(c.seen.length>200)c.seen.splice(0,c.seen.length-200);
  return ringing(state);
}
// The call on the line now: the most urgent of those ringing.
export function ringing(state){let best=null;for(const x of ensure(state).calls)if(x.status==='ringing'&&(!best||x.priority>best.priority))best=x;return best;}
const find=(state,id)=>ensure(state).calls.find(x=>x.id===id)??null;
function miss(state,x){x.status=x.mode==='page'?'paged':'missed';x.to=x.mode==='page'?'page':missedTo(state);}

// Answer: the call is taken, and what it was about counts as read. Returns the call.
export function answer(state,id){
  const x=find(state,id);if(!x)throw new Error('No such call.');
  x.status='answered';x.heard=true;x.answered={month:state.month,week:weekIndex(state)};
  markRead(state,x);return x;
}
// Let it ring: it goes to the machine or voicemail, or on a pager it's a number to call back.
export function decline(state,id){const x=find(state,id);if(!x)throw new Error('No such call.');if(x.status==='ringing')miss(state,x);return x;}
// Call back a page or a missed call: the same conversation, now.
export const callBack=(state,id)=>answer(state,id);
function markRead(state,x){
  const a=x.act;
  if(a.kind==='interview'){const v=Box.ensure(state).invites.find(i=>i.id===a.invite);if(v)v.unread=false;}
  if(a.kind==='rival'){const r=state.rivals?.rel?.[a.id];if(r)r.seen=true;}
  if(a.kind==='meeting'&&state.deal)state.deal.meetingSeen=true;
  if(a.kind==='thread')Box.read(state,a.id);
  if(a.kind==='offer'||a.kind==='labels')L.readMessages?.(state);
}

// ---------- the machine, voicemail and pages ----------
// Messages waiting: missed calls on the machine or in voicemail, and pages, not yet listened to.
export const waiting=state=>ensure(state).calls.filter(x=>(x.status==='missed'||x.status==='paged')&&!x.heard);
// Play the machine (or voicemail): every waiting message counts as heard. Returns them, oldest first.
export function play(state){const list=waiting(state).filter(x=>x.status==='missed').reverse();for(const x of list){x.heard=true;markRead(state,x);}return list;}
export const pages=state=>waiting(state).filter(x=>x.status==='paged');
// The call history: answered, missed and paged, newest first.
export function history(state){
  return ensure(state).calls.filter(x=>x.status!=='ringing').map(x=>({...x,
    line:x.status==='answered'?'Answered':x.status==='paged'?`Page · ${x.number}`:x.to==='machine'?'Missed · on the machine':'Missed · voicemail'}));
}
// When you last heard from each contact, by call.
export function lastCall(state,from){const x=ensure(state).calls.find(c=>c.from===from);return x?x.month:null;}
// Your contacts (inbox.js), each with when you were last in touch: their latest message or call.
export function contacts(state){
  const latest=new Map(Box.threads(state).map(t=>[t.id,t.latest?.month??null]));
  return Box.contacts(state).map(c=>{
    const ms=[latest.get(c.id),lastCall(state,c.id)].filter(x=>x!=null);
    return {...c,last:ms.length?Math.max(...ms):null};
  });
}

// ---------- sending ----------
// The one way to send a new kind of message: who, what, how urgent, when it runs out, and an appointment.
// The inbox shows these as a thread of their own sender.
export function send(state,{from,name,role=null,portraits=null,text,kind='message',priority=1,expiresWeek=null,appointment=null}){
  const c=ensure(state);
  const m={id:`sent:${state.month}:${c.sent.length}`,from,name,role,portraits,text,kind,priority,expiresWeek,appointment,month:state.month,week:weekIndex(state),unread:true};
  c.sent.unshift(m);if(c.sent.length>KEEP)c.sent.length=KEEP;return m;
}

// ---------- one list ----------
// Everything that reached you, newest first: messages, invites, calls and what was sent through comms.
// Each has a kind, a sender, a priority, an expiry and an optional appointment.
export function events(state){
  const out=[];
  for(const t of Box.threads(state))for(const m of t.messages)out.push({kind:'message',from:t.id,name:t.name,month:m.month,text:m.text,unread:m.unread,via:m.via,priority:m.unread?1:0,expiresWeek:null,appointment:null});
  for(const x of Box.invites(state))if(!x.used&&!x.expired)out.push({kind:'invite',from:x.from,name:x.kind==='gig'?'The Underground':I.HOSTS[x.host]?.name??x.from,month:x.month,text:x.kind,unread:x.unread,priority:x.weeksLeft<=1?2:1,expiresWeek:x.expiresWeek,appointment:{week:x.expiresWeek,what:x.kind}});
  for(const x of ensure(state).calls)out.push({kind:x.status==='paged'?'page':x.status==='missed'?x.to:'call',from:x.from,name:x.name,month:x.month,text:x.text,unread:!x.heard,priority:x.priority,expiresWeek:null,appointment:null});
  return out.sort((a,b)=>b.month-a.month||b.priority-a.priority);
}
// The month in calls, for the report: how many rang, and how many you missed.
export function monthSummary(state,month){
  const list=ensure(state).calls.filter(x=>x.month===month);
  return {calls:list.length,missed:list.filter(x=>x.status==='missed'||x.status==='paged').length,waiting:waiting(state).length};
}
