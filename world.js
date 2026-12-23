// The week turning over for the whole world, and skipping ahead. docs/career-mode.md section 16K.
// - Every week: your streams and fans (career.js), the rivals' fans and drops, the charts, the week's invites.
// - On a fixed week of each month, the systems that still think in months: the rivals' moves mid-month,
//   the business (labels, Julian, the roster, the imprint) in week 3, the label's month on the last week.
// - The month's money and report on its last week; quarters and years after that (seasons.js).
// Skipping: a month, or to the next thing that needs you, stopping early for anything new.
// A manager can play the routine shows and take the rest in the weeks you skip.
import * as C from './career.js';
import * as R from './rivals.js';
import * as X from './roster.js';
import * as N from './indie.js';
import * as P from './imprint.js';
import * as D from './deals.js';
import * as L from './labels.js';
import * as Box from './inbox.js';
import * as Cal from './calendar.js';
import * as Press from './media.js';
import * as Ind from './industry.js';
import * as Net from './network.js';
import * as Pol from './politics.js';
import * as Moves from './moves.js';
import * as Rights from './rights.js';
import * as Team from './team.js';
import * as Roll from './rollout.js';
import * as Spon from './sponsors.js';
import * as House from './house.js';
import * as Hold from './holdings.js';
import * as Disputes from './disputes.js';
import * as Week from './week.js';

export const RIVALS_WEEK=1,BUSINESS_WEEK=2;   // 0-based: the end of week 2 and week 3
export const MAX_SKIP=12;                      // weeks "the next event" looks ahead
export const MANAGER_ACCURACY=.7;              // a steady set, not your best

// The numbers the month report compares against, taken when a month starts.
export function snapshot(state){
  return {label:C.dateLabel(state),month:state.month,fans:state.fans,cash:state.cash,hype:state.hype,respect:state.respect,streams:state.stats.lifetimeStreams,
    earnings:state.stats.earnings,recouped:state.deal?.recouped??null,satisfaction:state.deal?.satisfaction??null,deal:state.deal?.label??null,
    managerEarned:state.manager?.earned??null,followers:state.feed?.followers??null};
}
// The start of this month, for the report; a save from before weekly turns starts it now.
export function monthStart(state){
  if(!state.monthStart||state.monthStart.month!==state.month)state.monthStart=snapshot(state);
  return state.monthStart;
}

// End the week for everyone. Returns {month: the report's snapshot if a month ended, else null}.
export function endWeek(state,random=Math.random){
  if(state.ended)return {month:null};
  const w=C.weekOf(state),before=monthStart(state);
  Team.weekly(state);  // what you've told your people to do without asking
  Cal.weekly(state);   // appointments in their last week that you never went to
  if(w===RIVALS_WEEK)R.monthly(state,random);
  if(w===BUSINESS_WEEK){X.monthly(state,random);N.monthly(state,random);P.monthly(state,random);L.monthly(state,random);Ind.monthly(state);Net.monthly(state);Moves.monthly(state);}
  Net.weekly(state);   // word of what happened between you and people gets around, at the speed of the year
  Pol.weekly(state);   // at most one industry event a week (politics.js)
  if(C.lastWeek(state)){D.monthly(state,random);Team.monthly(state);}
  R.weekly(state,random);
  const ended=C.endWeek(state);
  Roll.weekly(state,random);   // last week's step of a rollout, and the record itself when its day comes
  Spon.check(state);           // shows and interviews that kept a promise to a sponsor
  Box.refresh(state);
  if(ended)state.monthStart=snapshot(state);
  Week.begin(state);           // a clean week to plan and to measure
  return {month:ended?before:null};
}

// What would make you stop skipping: new messages and invites (not the weekly open slot), press,
// a rival's new move, an offer, the label calling you in, a release going out, a deadline this month.
export function signals(state){
  const invites=Box.openInvites(state).filter(x=>x.unread&&x.kind!=='gig').length;
  return {
    messages:Box.unreadMessages(state)+invites,
    press:Press.unread(state),
    rivals:Object.values(state.rivals?.rel??{}).filter(r=>!r.seen).length,
    offers:state.labels?.offers?.length??0,
    rights:Rights.ensure(state).requests.length,
    team:Team.asking(state).length,
    leak:state.rollout?.leaked?1:0,
    sponsors:(state.sponsors?.offers.length??0)+(state.sponsors?.deals??[]).filter(d=>d.duties.some(x=>!x.done&&x.due<=state.month)).length,
    dispute:Disputes.waitingOnYou(state).length,holding:state.holdings?.asks.length??0,label:state.imprint?.asks?.length??0,record:House.ready(state)?.length??0,
    meeting:state.deal?.meeting&&!state.deal.meetingSeen?1:0,
    released:(state.songs??[]).filter(s=>s.status==='released').length,
    due:(D.life(state)?.open??[]).filter(o=>o.left<=0).length,
    ended:state.ended?1:0
  };
}
// Most specific first: a release brings press with it, and the release is the news.
const REASONS={ended:'The career is over',released:'Your release is out',meeting:'Your label called you in',offers:'A new offer',rights:'Somebody wants to use a song of yours',team:'Somebody on your team wants a word',dispute:'Somebody has a problem with you',holding:'Somebody wants something you own',sponsors:'A sponsor needs an answer',label:'One of your artists wants to talk',record:'One of your artists finished a record',due:'A deadline this month',leak:'Your record leaked',
  rivals:'A rival made a move',messages:'A new message',press:'The press wrote about you'};
// The most important thing that went up between two readings, as words; null when nothing did.
export function interrupt(before,after){
  for(const k of Object.keys(REASONS))if((after[k]??0)>(before[k]??0))return {kind:k,text:REASONS[k]};
  return null;
}

// While you skip, a manager plays one show a month when there's energy for it and takes rest when you're tired.
export function delegating(state){return !!state.manager&&state.manager.delegate!==false;}
export function delegate(state,random=Math.random){
  const done=[];
  if(!delegating(state))return done;
  if(!(state.showsThisMonth??0)&&state.energy>=C.ENERGY.perform+25&&!C.blocked(state,'perform')){
    C.startShow(state);const r=C.finishShow(state,C.simulatedFreestyle(state.build,MANAGER_ACCURACY),random);
    C.addLog(state,`${C.managerShort(state)} booked a show while you were heads-down: ${r.crowd} people, +${r.newFans} fans.`,'info');done.push('show');
  }
  while(state.energy<60&&!C.blocked(state,'rest')){C.rest(state);if(!done.includes('rest'))done.push('rest');}
  return done;
}

// Skip ahead week by week. mode 'month': to the end of this month. mode 'event': until something
// needs you (at most MAX_SKIP weeks). Always stops when something new comes in.
// Returns {weeks, reason, months: the report snapshots of the months that ended, delegated}.
export function advance(state,{mode='month',random=Math.random}={}){
  const out={weeks:0,reason:null,months:[],delegated:[]};
  const limit=mode==='month'?C.WEEKS_PER_MONTH-C.weekOf(state):MAX_SKIP;
  while(out.weeks<limit&&!state.ended){
    const before=signals(state);
    for(const d of delegate(state,random))if(!out.delegated.includes(d))out.delegated.push(d);
    const r=endWeek(state,random);out.weeks++;
    if(r.month)out.months.push(r.month);
    const why=interrupt(before,signals(state));
    if(why){out.reason=why;break;}
  }
  if(!out.reason&&mode==='month')out.reason={kind:'month',text:'The month is over'};
  if(!out.reason)out.reason={kind:'quiet',text:`Nothing came up in ${out.weeks} weeks`};
  return out;
}
