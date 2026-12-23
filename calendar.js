// The calendar: everything with a date, in one place (docs/career-mode.md section 16H). The stores stay where they
// are (invites, the labels, the deal, the brands, the rivals, your releases); the calendar reads them by week.
// Appointments are the dates with someone waiting on you: an interview, a showcase, a meeting at your label.
// You can say yes (it goes on the plan, and missing it costs more) or cancel (a little goodwill, and it's gone).
// Pure rules: no DOM.
import * as Spon from './sponsors.js';
import * as House from './house.js';
import * as Hold from './holdings.js';
import * as Disputes from './disputes.js';
import * as Roll from './rollout.js';
import * as C from './career.js';
import * as Box from './inbox.js';
import * as I from './interview.js';
import * as L from './labels.js';
import * as D from './deals.js';
import * as R from './rivals.js';
import * as Img from './image.js';
import * as Nx from './next.js';
import * as S from './seasons.js';
import * as B from './beats.js';
import * as Fest from './festivals.js';
import {runsOwn} from './deal-types.js';

const WPM=C.WEEKS_PER_MONTH;
export const VIEW_MONTHS=3;            // this month and the next two
export const SHOWCASE_MONTHS=2;        // a showcase invite lasts two months (labels.js)
export const BUSINESS_WEEK=2;          // labels run their month at the end of week 3 (world.js)
export const KEEP=24;                  // missed and cancelled appointments remembered
// What cancelling costs, and what saying yes and not showing up costs on top of the usual lapse. Game values.
export const CANCEL={producer:{},interview:{respect:-1},showcase:{interest:-4,cooldown:2},meeting:{satisfaction:-4}};
export const NO_SHOW={producer:{bond:-3},interview:{respect:-2,hype:-3},showcase:{interest:-4},meeting:{satisfaction:-4}};

export function ensure(state){
  state.calendar??={accepted:{},missed:[],cancelled:[]};
  const c=state.calendar;c.accepted??={};c.missed??=[];c.cancelled??=[];
  return c;
}
const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
export const monthOfWeek=w=>Math.floor(w/WPM);

// ---------- appointments ----------
// Each: {id, kind, title, who, last (the last week you can go), action (what it costs), detail, accepted}.
export function appointments(state){
  const out=[],c=ensure(state);
  for(const x of Box.openInvites(state))if(x.kind==='interview'){
    const o=I.outlet(x.from);if(!o)continue;const h=I.HOSTS[x.host];
    out.push({id:`iv:${x.id}`,kind:'interview',ref:x.from,invite:x.id,title:`Interview on ${o.name}`,what:`the interview on ${o.name}`,who:h?.name??o.name,place:o.name,
      last:x.expiresWeek??(x.expires+1)*WPM-1,action:'interview',blocked:I.outletBlocked(state,x.from)});
  }
  for(const [id,r] of Object.entries(state.labels?.rel??{}))if(r.invite!=null){
    const l=L.label(id);if(!l)continue;
    out.push({id:`showcase:${id}:${r.invite}`,kind:'showcase',ref:id,title:`Showcase at ${l.short}`,what:`the showcase at ${l.short}`,who:L.execOf(state,l).name,place:l.short,
      last:(r.invite+SHOWCASE_MONTHS)*WPM+BUSINESS_WEEK,action:'perform',blocked:L.showcaseBlocked(state,id)});
  }
  const v=B.invite(state);
  if(v){const p=B.producer(v.producer);
    out.push({id:`producer:${v.producer}:${v.month}`,kind:'producer',ref:v.producer,title:`Studio session with ${p.short}`,what:`the studio session with ${p.name}`,who:p.name,place:p.short,
      last:v.last,action:'beat',blocked:B.access(state,v.producer)});}
  const d=state.deal;
  if(d?.meeting){
    const l=L.label(d.label);
    if(l)out.push({id:`meeting:${d.label}:${d.meeting.month}:${d.meeting.kind}`,kind:'meeting',ref:d.label,title:`Meeting at ${l.short}`,what:`the meeting at ${l.short}`,who:L.execOf(state,l).name,place:l.short,
      last:d.meeting.expires*WPM-1,action:'phone',blocked:null});
  }
  return out.map(a=>({...a,accepted:c.accepted[a.id]!=null,cost:Nx.cost(state,a.action)})).sort((a,b)=>a.last-b.last);
}
export const appointment=(state,id)=>appointments(state).find(a=>a.id===id)??null;

// Say yes: it goes on your plan, the calendar warns you before it runs out, and missing it now costs more.
export function accept(state,id){
  const a=appointment(state,id);if(!a)throw new Error('That appointment is gone.');
  ensure(state).accepted[id]=C.weekIndex(state);
  return a;
}
// Cancel: a little goodwill with the contact, and the chance is gone.
export function cancel(state,id){
  const a=appointment(state,id);if(!a)throw new Error('That appointment is gone.');
  const c=ensure(state),k=CANCEL[a.kind];
  if(a.kind==='producer')B.closeInvite(state,'cancelled');
  if(a.kind==='interview'){const x=Box.ensure(state).invites.find(i=>i.id===a.invite);if(x){x.used=true;x.cancelled=true;}C.changeRespect(state,k.respect);}
  if(a.kind==='showcase'){const r=state.labels.rel[a.ref];r.invite=null;r.interest=clamp(r.interest+k.interest);r.cooldown=Math.max(r.cooldown??0,k.cooldown);}
  if(a.kind==='meeting'){const d=state.deal;D.changeSat(d,k.satisfaction,`You cancelled ${a.who}'s meeting`,state.month);d.meeting=null;d.lastMeeting=state.month;}
  delete c.accepted[id];
  c.cancelled.unshift({id,title:a.title,what:a.what,who:a.who,month:state.month,week:C.weekIndex(state)});c.cancelled.length=Math.min(c.cancelled.length,KEEP);
  C.addLog(state,`You cancelled ${a.what}. ${a.who} took note.`,'bad');
  return a;
}
// What cancelling would cost, as words.
export function cancelCost(kind){
  return {producer:'A little of the relationship, less than not showing up.',interview:'−1 respect. The invite is gone.',showcase:'The label cools on you a little, and the invite is gone.',meeting:'Costs a little satisfaction, less than not showing up.'}[kind];
}

// Called as each week ends, before the rest of the world moves: any appointment in its last week that you
// haven't been to is missed. One you said yes to costs more. Returns the missed ones.
export function weekly(state){
  const c=ensure(state),w=C.weekIndex(state),live=appointments(state),out=[];
  for(const id of Object.keys(c.accepted))if(!live.some(a=>a.id===id))delete c.accepted[id];   // done, or gone some other way
  for(const a of live)if(a.last<=w){
    if(a.accepted){
      const k=NO_SHOW[a.kind];
      if(k.respect)C.changeRespect(state,k.respect);if(k.hype)state.hype=clamp(state.hype+k.hype);
      if(k.interest){const r=state.labels.rel[a.ref];r.interest=clamp(r.interest+k.interest);}
      if(k.bond){const b=B.ensure(state);b.rel[a.ref]=Math.max(0,b.rel[a.ref]+k.bond);}
      if(k.satisfaction)D.changeSat(state.deal,k.satisfaction,`You said yes to ${a.who} and didn't show`,state.month);
      C.addLog(state,`You told ${a.who} you'd be there and never showed: ${a.what}.`,'bad');
      delete c.accepted[a.id];
    }
    if(a.kind==='producer')B.closeInvite(state,'missed');   // the producer's own lapse: a little of the relationship
    const m={id:a.id,kind:a.kind,title:a.title,what:a.what,who:a.who,accepted:a.accepted,month:state.month,week:w};
    c.missed=[m,...c.missed.filter(x=>x.id!==a.id)].slice(0,KEEP);out.push(m);
  }
  return out;
}
// Missed appointments in a month, for the report.
export const missedIn=(state,month)=>ensure(state).missed.filter(x=>x.month===month);

// Before End week: what runs out if you end it now. null when nothing does.
export function warning(state){
  const w=C.weekIndex(state),open=appointments(state).filter(a=>a.last<=w&&!a.blocked);
  if(!open.length)return null;
  // Name them all, the one you said yes to first: "Your interview with Big Mook and your studio session with Tez run out this week."
  open.sort((x,y)=>(y.accepted?1:0)-(x.accepted?1:0));
  const one=a=>`${a.kind==='interview'?'interview with':a.kind==='showcase'?'showcase for':a.kind==='producer'?'studio session with':'meeting with'} ${a.kind==='interview'||a.kind==='producer'?a.who:a.place}`;
  const names=open.map(one),list=names.length<3?names.join(' and your '):`${names.slice(0,-1).join(', your ')} and your ${names.at(-1)}`;
  return `Your ${list} ${open.length>1?'run':'runs'} out this week.${open[0].accepted?(open.length>1?' You said yes to the first.':' You said yes.'):''} End anyway?`;
}

// ---------- everything with a date ----------
// Each: {id, week, kind, title, detail, spot?, appointment?}. Sorted by week.
export function entries(state){
  const out=[],now=C.weekIndex(state),m=state.month,end=(m+VIEW_MONTHS)*WPM;
  const add=x=>{if(x.week>=now-(C.weekOf(state))&&x.week<end)out.push(x);};
  for(const a of appointments(state))add({id:a.id,week:Math.max(now,a.last),kind:a.kind,title:a.title,detail:`${a.who} · the last week to go · ${a.cost}`,appointment:a,spot:a.kind==='interview'?'phone':a.kind==='showcase'?'labels':a.kind==='producer'?'beats':'meeting'});
  for(const x of Box.openInvites(state))if(x.kind==='gig')add({id:`gig:${x.id}`,week:x.expiresWeek??now,kind:'show',title:'Open slot at the Underground',detail:`This week only · ${Nx.cost(state,'perform')}`,spot:'exit'});
  for(const s of state.songs??[])if(s.status==='scheduled'&&!s.prep?.rollout){const rm=s.prep?.month??m;add({id:`release:${s.id}`,week:rm*WPM,kind:'release',title:`"${s.title}" comes out`,detail:'On the first day of the month.',spot:'laptop'});}
  const ro=state.rollout;if(ro){add({id:'rollout',week:ro.release,kind:'release',title:`"${ro.title}" comes out`,detail:'The last day of the rollout.',spot:'laptop'});
    for(const x of ro.steps)if(!x.done)add({id:`roll:${x.w}:${x.id}`,week:ro.start+x.w,kind:'release',title:`${Roll.name(state,x.id)}: "${ro.title}"`,detail:Roll.STEPS[x.id].own?'You do this one yourself.':'Part of the rollout.',spot:Roll.STEPS[x.id].own==='shows'?'exit':Roll.STEPS[x.id].own?'phone':'laptop'});}
  const life=state.deal?D.life(state):null,l=state.deal?L.label(state.deal.label):null;
  for(const o of life?.open??[])add({id:`deal:${o.kind}:${o.n??o.created}`,week:o.due*WPM+WPM-1,kind:'deadline',title:`Due to ${l?.short??'your label'}: ${o.label.toLowerCase()}`,detail:'Missing it costs satisfaction.',spot:'laptop'});
  if(state.deal?.ends!=null)add({id:'deal:ends',week:state.deal.ends*WPM,kind:'deadline',title:`Your deal with ${l?.short??'your label'} ends`,detail:life?.bidding?'Other labels can bid now.':'Renew, or go your own way.',spot:'phone'});
  if(state.imprint){const I=House.ensure(state);for(const p of I.projects)if(p.stage==='recording')add({id:`project:${p.id}`,week:p.due*WPM+2,kind:'deadline',title:`${p.name}: "${p.title}" is due`,detail:`${House.KINDS[p.kind].label} for ${I.name}.`,spot:'laptop'});
    for(const a of I.roster)add({id:`contract:${a.id}`,week:a.ends*WPM+2,kind:'deadline',title:`${a.name}'s contract runs out`,detail:'They\'ll talk to you about it before then.',spot:'laptop'});}
  for(const x of Disputes.view(state).open)add({id:`dispute:${x.id}`,week:(x.court?.until??x.by??state.month)*WPM+(x.court?0:2),kind:'deadline',title:x.title,detail:x.court?'A judge decides.':'They want an answer by then.',spot:'laptop'});
  for(const x of Hold.asks(state))add({id:`holding:${x.id}`,week:x.by*WPM+2,kind:'deadline',title:x.title,detail:'They want an answer by then.',spot:'laptop'});
  for(const o of Spon.ensure(state).offers)add({id:`brand:${o.id}`,week:o.expires*WPM-1,kind:'brand',title:`${Spon.sponsor(o.id).name} offer runs out`,detail:'Answer it from the merch shop.',spot:'laptop'});
  for(const x of Spon.open(state))add({id:`duty:${x.deal}:${x.n}`,week:x.due*WPM+WPM-1,kind:'deadline',title:`${x.name}: ${Spon.duty(x.k).label.toLowerCase()}`,detail:Spon.duty(x.k).how,spot:x.k==='wear'?'exit':x.k==='talk'?'phone':'laptop'});
  for(const r of R.CAST){const c=state.rivals?.cast?.[r.id];if(c?.nextDrop==null)continue;const w=c.nextDrop*WPM+(c.dropWeek??0);
    add({id:`drop:${r.id}`,week:Math.max(w,now),kind:'rival',title:`${r.name} drops a new ${R.dropKind(r.id,(c.releases??0)+1)}`,detail:'Word around the city. Releasing the same week splits the attention.'});}
  for(let k=1;k<=VIEW_MONTHS;k++){const mm=m+k;
    if(mm%3===0)add({id:`season:${mm}`,week:mm*WPM,kind:'season',title:'A new season: the trend changes',detail:!runsOwn(state.deal)?'Your label reviews you.':'What the city wants shifts.'});
    if(mm%12===0)add({id:`awards:${mm}`,week:mm*WPM,kind:'season',title:`${S.AWARDS.name} and the year in review`,detail:'The year is scored.'});}
  for(const e of Fest.ensure(state).editions){const name=Fest.nameFor(state,Fest.festival(e.fest)),p=Fest.place(e.place);
    if(e.status==='accepted')add({id:`fest:${e.id}`,week:e.week,kind:'show',title:`${name}: the ${p.short}`,detail:`${Fest.crowd(e).toLocaleString('en-US')} people · $${Fest.fee(state,e).toLocaleString('en-US')} · play it from the venue`,spot:'exit'});
    else if(e.status==='open')add({id:`fest:${e.id}`,week:Math.max(now,e.week-1),kind:'deadline',title:`${name} invitation: the ${p.short}`,detail:'Answer it in the ticket office before the weekend.',spot:'exit'});}
  for(let k=0;k<VIEW_MONTHS;k++)add({id:`month:${m+k}`,week:(m+k)*WPM+WPM-1,kind:'money',title:`Rent and bills, $${C.livingCost(state).toLocaleString('en-US')}; ${k===0?'this':'that'} month's plays pay out`,detail:'The month report comes with it.'});
  return out.sort((a,b)=>a.week-b.week||(b.appointment?1:0)-(a.appointment?1:0));
}
// The month view: each month's four weeks with what falls in them.
export function months(state){
  const all=entries(state),now=C.weekIndex(state);
  return Array.from({length:VIEW_MONTHS},(_,k)=>{const m=state.month+k;
    return {month:m,weeks:Array.from({length:WPM},(_,i)=>{const w=m*WPM+i;return {week:w,n:i+1,past:w<now,now:w===now,items:all.filter(x=>x.week===w)};})};});
}
// This week: what falls in it.
export const thisWeek=state=>entries(state).filter(x=>x.week===C.weekIndex(state));

// ---------- planning ----------
// A plan for the rest of the week from next.js: the most pressing things that fit the actions and energy left,
// with a rest where you'd run dry. Each step: {goal, action, spot, cost, actions}.
export function plan(state){
  let actions=state.actionsLeft,energy=state.energy;const out=[],used=new Set();
  const fits=a=>C.actionCost(a)<=actions&&(C.ENERGY[a]??0)<=energy;
  const take=(x,a)=>{actions-=C.actionCost(a);energy=Math.min(100,energy-(C.ENERGY[a]??0));out.push({goal:x.goal,action:a,spot:x.spot,cost:Nx.cost(state,a),actions:C.actionCost(a),song:x.song??null});};
  // What you said yes to comes first.
  for(const a of appointments(state).filter(a=>a.accepted&&!a.blocked)){
    const act=a.action==='phone'?null:a.action;if(act&&!fits(act))continue;
    used.add(a.kind==='interview'?`invite:${a.invite}`:a.id);
    if(act)take({goal:a.title,spot:a.kind==='interview'?'phone':'labels'},act);else out.push({goal:a.title,action:'meeting',spot:'meeting',cost:'Free',actions:0,song:null});
  }
  const list=Nx.candidates(state).filter(x=>!x.info&&!['end','phone'].includes(x.action)&&x.action);
  for(let guard=0;guard<12&&actions>0;guard++){
    const x=list.find(c=>!used.has(c.id)&&c.action!=='rest'&&fits(c.action));
    if(x){used.add(x.id);take(x,x.action);continue;}
    if(fits('rest')&&energy<90){take({goal:'Rest',spot:'bed'},'rest');continue;}
    break;
  }
  return {steps:out,left:actions,energy:Math.round(energy)};
}

// ---------- the month report ----------
// What's coming in the month that's starting: appointments, releases, deadlines and rival drops.
export function upcoming(state,n=5){
  const end=(state.month+1)*WPM;
  return entries(state).filter(x=>x.week<end&&x.kind!=='money'&&x.kind!=='show').slice(0,n);
}
