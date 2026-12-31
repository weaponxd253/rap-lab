// Answering back (docs/dialogue-plan.md, slice 4). A line somebody says to you can get a short answer, once, while it's fresh:
// thanks, a note taken, an apology, something true about yourself, or a promise. What it does goes through the relationships
// the game already keeps. A promise is one real thing, by a date, and the game notices whether you did it.
import {addLog,MANAGERS} from './career.js';
import * as Dialogue from './dialogue.js';
import * as Arc from './career-arc.js';
import * as B from './beats.js';
import * as D from './deals.js';
import * as E from './era.js';
import * as Ind from './industry.js';
import * as PR from './producer-relations.js';
import * as R from './rivals.js';

export const REPLY={on:true};    // the switch, for tests and measuring
export const FRESH=1;            // months a line can still be answered
export const WARM=2,YEAR=12;     // kind words count this many times a year with each person
export const OPEN=3;             // promises you can have out at once
export const KEPT={trust:5,loyalty:4},BROKEN={trust:-7,resentment:6};
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const rivalOf=id=>R.rival(id)?id:null,labelOf=id=>id?.startsWith('exec:')?id.slice(5):null;

// Each promise: what you say you'll do, how long you have, and what makes it impossible (then nobody holds it against you).
export const PROMISES={
  rest:{label:'Promise to rest',what:'rest',months:2,moot:()=>false},
  song:{label:'Promise them another song',what:'record another song together',months:6,moot:(s,who)=>!!B.access(s,who)},
  feature:{label:'Promise them the record',what:'put them on a record',months:12,moot:(s,who)=>(s.rivals?.rel?.[who]?.intensity??0)>=50},
  room:{label:'Promise to come back',what:'play the Underground again',months:6,moot:()=>false},
  release:{label:'Promise them a record',what:'put something out',months:6,moot:(s,who)=>s.deal?.label!==labelOf(who)}
};
// Each answer. warm: it only counts twice a year with each person, however often you say it. answer: what they say back.
export const REPLIES={
  thanks:{label:'Thank them',detail:'A little trust.',did:'You thanked them.',warm:true,give:{trust:2},answer:'thanks'},
  both:{label:'Say it was both of you',detail:'A little loyalty.',did:'You said it was both of you.',warm:true,give:{trust:1,loyalty:2},answer:'thanks'},
  note:{label:'Take the note',detail:'They respect people who listen.',did:'You took the note.',warm:true,give:{respect:2,trust:1},answer:'took-note'},
  stand:{label:'Stand by it',detail:'Some people respect that. Some don\'t.',did:'You stood by it.',warm:true,
    give:(s,who)=>Dialogue.traitsOf(Dialogue.personOf(s,who)).some(t=>['blunt','exacting','ambitious','experimental'].includes(t))?{respect:2}:{trust:-2},answer:'stood-firm'},
  sorry:{label:'Say sorry',detail:'It clears the air. The second time in a year is worth less.',did:'You said sorry.',give:{},answer:'sorry'},
  meant:{label:'Say you meant it',detail:'They respect you more and trust you less.',did:'You said you meant it.',give:{respect:3,trust:-3,resentment:2},answer:'not-sorry'},
  listen:{label:'Listen',detail:'A little trust.',did:'You listened.',warm:true,give:{trust:2,loyalty:1},answer:'heard'},
  share:{label:'Tell them something true',detail:s=>`You say ${mind(s).say}. They'll remember it.`,did:'You told them something true.',warm:true,give:{trust:4,loyalty:2},answer:'confided',tells:true},
  back:{label:'Fire back',detail:'More heat, and a little hype.',did:'You fired back.',give:{},answer:'fired-back'},
  calm:{label:'Let it go',detail:'It cools things down.',did:'You let it go.',give:{},answer:'let-go'},
  nod:{label:'Say you respect them too',detail:'It cools things down, and they remember it.',did:'You said it back.',give:{},answer:'let-go'}
};
for(const [k,p]of Object.entries(PROMISES))REPLIES[`promise-${k}`]={label:p.label,detail:`You have ${p.months} months to ${p.what}. Keep it and they trust you more. Break it and they won't forget.`,did:`You promised to ${p.what}.`,promise:k,give:{},answer:'promised'};

const praise=['both','thanks'],notes=['note','stand'];
const SAY={
  'producer:strong-hook':praise,'producer:strong-verse':praise,'producer:great-record':[...praise,'promise-song'],'producer:weak-hook':notes,'producer:weak-delivery':notes,'producer:repeating':notes,'producer:rough-record':notes,'producer:worn-out':['promise-rest','stand'],
  'studio:first-time':['thanks','promise-song'],'studio:made-up':['thanks','promise-song'],'studio:clash':['sorry','meant'],'studio:opening-up':['listen','share'],'studio:remember':['thanks'],'studio:new-direction':['thanks'],'studio:late-night':['share','promise-rest'],
  'friends:check-in':['share','thanks'],'friends:proud':['thanks'],'friends:distance':['sorry','stand'],'friends:worn-out':['promise-rest','thanks'],'friends:remember':['thanks'],
  'turns:decline':['share','thanks'],'turns:failed-direction':['share','stand'],'turns:direction-landed':['thanks'],'turns:resurgence':['thanks'],'turns:first-hit':['thanks'],'turns:signed':['thanks'],'turns:first-show':['thanks'],'turns:award':['thanks'],
  'rivalry:taunt':['back','calm'],'rivalry:they-won':['back','calm'],'rivalry:you-won':['nod','back'],'rivalry:respect':['nod'],
  'collab:interested':['promise-feature'],
  'label:pleased':['thanks'],'label:patient':['promise-release','stand'],'label:worried':['promise-release','stand'],
  'management:money':['note','stand'],'management:overwork':['promise-rest','stand'],'management:plateau':['note','stand'],'management:good-year':['both'],
  'promoter:good-night':['thanks','promise-room'],'promoter:come-back':['promise-room'],'promoter:bad-night':['promise-room','note'],
  'business:advice':['note'],'business:good-room':['thanks'],'business:bad-room':['note'],'business:scouting':['thanks'],'business:mix':['thanks'],
  'secrets:kept':['thanks'],'secrets:asked':['thanks'],'secrets:in-the-room':['thanks'],
  'answers:asked-after':['share','thanks']
};
export const answerable=Object.keys(SAY);

// What's on your mind, for telling somebody. say: how the button puts it. told: how they put it back to you.
const MIND={burnout:{say:'you\'re worn out',told:'you were worn out'},money:{say:'your money is getting away from you',told:'your money was getting away from you'},decline:{say:'you think people are moving on',told:'people were moving on'},fatigue:{say:'you keep making the same song',told:'you kept making the same song'},plateau:{say:'you feel stuck',told:'you felt stuck'},
  none:{say:'you\'re scared it won\'t last',told:'you were scared it wouldn\'t last'}};
const WAS={money:'money was tight'};   // how it was put in older saves, which kept only what it was about
function mind(state){return MIND[mindId(state)];}
function mindId(state){const c=Arc.conditions(state).find(x=>MIND[x.id]);return c?.id??'none';}

function ensure(state){const d=Dialogue.ensure(state);d.promises??=[];d.told??=[];d.warm??=[];return d;}
export const promises=state=>(state.dialogue?.promises??[]).filter(p=>!p.done);
const warmth=(state,who)=>ensure(state).warm.filter(([id,m])=>id===who&&state.month-m<YEAR).length;

// Between the two of you: the right scale for whoever it is. It stays between you, so no word of it travels.
function feel(state,who,give,note){
  const r=rivalOf(who),l=labelOf(who);
  if(r&&state.rivals){R.change(R.relation(state,r),{mutual:(give.trust??0)+(give.loyalty??0)/2-(give.resentment??0)/2,...(give.heat?{intensity:give.heat}:{})});return;}
  if(l){if(state.deal?.label===l)D.changeSat(state.deal,(give.trust??0)/2+(give.respect??0)/2,note,state.month);return;}
  const id=Dialogue.personOf(state,who);if(Ind.person(id))Ind.change(state,id,Object.fromEntries(Object.entries(give).filter(([k])=>k!=='heat')),note,{spread:false});
}

// What you could say to this line now: [{id,label,detail,blocked}], or none.
export function options(state,line){
  if(!REPLY.on||state.ended||!line||line.reply||state.month-line.month>FRESH||!line.from||!Dialogue.current(state,line))return [];
  return (SAY[`${line.kind}:${line.situation}`]??[]).filter(id=>{const p=REPLIES[id].promise;return !p||!promiseBlocked(state,line.from,p);})
    .map(id=>{const x=REPLIES[id],tired=x.warm&&id!=='stand'&&warmth(state,line.from)>=WARM;return {id,label:x.label,detail:tired&&!x.tells?'They know by now. It won\'t change anything this year.':typeof x.detail==='function'?x.detail(state):x.detail};});
}
function promiseBlocked(state,who,k){
  const all=ensure(state).promises;
  return promises(state).length>=OPEN||all.some(p=>p.who===who&&(!p.done||state.month-p.month<YEAR))||k==='feature'&&!rivalOf(who)||PROMISES[k].moot(state,who);
}
// The newest thing they said that's still waiting.
export const waiting=(state,who)=>{const x=(state.dialogue?.lines??[]).findLast(l=>l.from===who&&['phone','studio'].includes(l.where)&&l.kind!=='answers'||l.from===who&&l.situation==='asked-after');return x&&options(state,x).length&&Dialogue.render(x)?x:null;};

export function reply(state,n,id){
  const line=ensure(state).lines.find(x=>x.n===n);if(!line||!options(state,line).some(o=>o.id===id))throw new Error('That moment has passed.');
  const x=REPLIES[id],who=line.from,d=ensure(state),count=x.warm&&warmth(state,who)<WARM;line.reply=id;line.unread=false;
  if(x.warm&&count)d.warm.push([who,state.month]);d.warm=d.warm.filter(([,m])=>state.month-m<YEAR);
  const give=typeof x.give==='function'?x.give(state,who):x.give;
  if(!x.warm||count||Object.values(give).some(v=>v<0))feel(state,who,give,x.did);
  if(id==='sorry'){const again=d.sorry?.[who]!=null&&state.month-d.sorry[who]<YEAR;(d.sorry??={})[who]=state.month;
    if(B.producer(who))PR.event(state,who,'apology',`line:${line.n}`,'You said sorry.');feel(state,who,again?{trust:1,resentment:-2}:{trust:3,resentment:-6},'You said sorry.');}
  if(id==='back'){feel(state,who,{heat:4});state.hype=clamp(state.hype+1);}
  if(id==='calm')feel(state,who,{heat:-3,trust:2});
  if(id==='nod')feel(state,who,{heat:-3,trust:4});
  if(id==='listen')(d.listened??={})[who]=state.month;
  const knew=d.told.some(t=>t.who===who);if(x.tells){d.told=[{who,k:mindId(state),told:mind(state).told,month:state.month},...d.told.filter(t=>t.who!==who)].slice(0,12);}
  if(x.promise)d.promises.unshift({id:d.nextId++,k:x.promise,who,month:state.month,due:state.month+PROMISES[x.promise].months,line:n,by:Dialogue.personOf(state,who)});
  const said=Dialogue.speak(state,'answers',x.answer,who,{to:line,knew},{where:'phone',unread:false});
  if(x.promise&&said)d.promises[0].said=said.id;   // what they said to it, for when it's kept or broken
  return {note:x.did,said:said&&Dialogue.render(said),settled:!x.warm||count};
}

// ---------- keeping your word ----------
const nameOf=(state,who)=>Dialogue.sender(state,who)?.name??'They';
// Whether the person you promised still has the job you promised it to them in.
const gone=(state,p)=>p.who.startsWith('exec:')?state.deal?.label!==p.who.slice(5)||p.by!=null&&p.by!==Dialogue.personOf(state,p.who):!!MANAGERS[p.who]&&state.manager?.id!==p.who;
function settle(state,p,how){
  if(gone(state,p))how='moot';
  p.done=how;p.settled=state.month;const name=nameOf(state,p.who),what=PROMISES[p.k].what;
  if(how==='moot')return;
  feel(state,p.who,how==='kept'?KEPT:BROKEN,how==='kept'?'Kept a promise.':'Broke a promise.');
  addLog(state,how==='kept'?`You promised ${name} you would ${what}, and you did.`:`You promised ${name} you would ${what}. You didn't, and they noticed.`,how==='kept'?'good':'bad');
  Dialogue.speak(state,'answers',how,p.who,{promise:p},{where:'phone',unread:true});
}
// Something you did that somebody may have been promised. what: a promise's id. who: the person it was done with, if it matters.
export function did(state,what,who=null){
  for(const p of promises(state))if(p.k===what&&(who==null||[who].flat().includes(p.who)))settle(state,p,'kept');
}
export function monthly(state){
  if(!state.dialogue?.promises?.length&&!state.dialogue?.told?.length)return;
  const d=ensure(state);
  for(const p of promises(state))if(PROMISES[p.k].moot(state,p.who)||gone(state,p))settle(state,p,'moot');else if(state.month>p.due)settle(state,p,'broke');
  d.promises=d.promises.filter(p=>!p.done||state.month-p.month<YEAR*2).slice(0,24);
  // Somebody you told comes back to it, once, a few months on.
  const t=d.told.find(x=>!x.asked&&!((state.rivals?.rel?.[x.who]?.intensity??0)>=50)&&state.month-x.month>=4&&state.month-x.month<=10);
  if(t&&REPLY.on&&Dialogue.speak(state,'answers','asked-after',t.who,{told:t.told??WAS[t.k]??MIND[t.k].told},{where:'phone',unread:true}))t.asked=true;
}
// For the phone: what you still owe people.
export const owed=(state,who=null)=>promises(state).filter(p=>!who||p.who===who).map(p=>({...p,name:nameOf(state,p.who),what:PROMISES[p.k].what,left:Math.max(0,p.due-state.month)}));
