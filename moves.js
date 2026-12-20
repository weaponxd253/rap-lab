// A world that moves on its own (phase 7.6 slice 9, docs/career-mode.md sections 17E, 17F and 17I). Pure rules.
// - Executives leave: Victoria for her own company, Celeste for film once Naomi can take Crossline, Marcus to retire.
//   Whoever takes over runs the label from then on: offers, meetings, statements and events all follow the new head.
// - Labels are bought: Neon District, Crossline and Foundation can be bought by a bigger label, whose head then runs
//   them. The name and the roster stay; the person across the desk changes.
// - NPC artists fight their labels. What they fight over and how it gets out depend on the era (17F).
// Kept in state.moves: {heads:{label:{id,title,month}}, people:{id:{org,role}}, owners:{label:buyer},
//   history:[{month,kind,text}], disputes:[{artist,label,issue,month,public,ends,status,backed}], last}.
// Seeded by the career and month, so the game's own dice aren't touched. At most one move a year.
import * as Ind from './industry.js';
import * as L from './labels.js';
import * as R from './rivals.js';
import * as X from './roster.js';
import * as E from './era.js';
import * as V from './voice.js';
import * as Net from './network.js';
import * as Press from './media.js';
import {addLog} from './career.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
export const GAP=12;            // months between moves at least
export const KEEP=30;
const T=(state,id,k,d=50)=>Ind.traits(state,id)?.[k]??d;

export function ensure(state){
  state.moves??={heads:{},people:{},owners:{},history:[],disputes:[],last:-GAP};
  const m=state.moves;m.heads??={};m.people??={};m.owners??={};m.history??=[];m.disputes??=[];m.last??=-GAP;
  return m;
}
const short=id=>Ind.person(id)?.short??id;
function note(state,kind,text,meta={}){
  const m=ensure(state);m.history.unshift({month:state.month,kind,text,...meta});m.history.length=Math.min(m.history.length,KEEP);
  Net.news(state,`${Net.channel(E.year(state))}: ${text}`,{kind,...meta});
}
// Someone's job changes. org: a label id or null.
export function move(state,id,org,role){ensure(state).people[id]={org,role};}

// ---------- executives leave ----------
// Who can leave, from when, and who takes over. chance: a month, before the person's own loyalty.
export const DEPARTURES=[
  {who:'victoria-sterling',label:'sterling',from:1990,chance:.006,why:'to start her own company',
    next:s=>Ind.orgOf(s,'naomi-cross')==='sterling'?{id:'naomi-cross',title:'President'}:{id:'victor-sterling',title:'Chairman'}},
  // Celeste goes only once Naomi is at Crossline to take over (event 16).
  {who:'celeste-moreau',label:'crossline',from:1990,chance:.008,why:'for a job in film',
    when:s=>Ind.orgOf(s,'naomi-cross')==='crossline',next:()=>({id:'naomi-cross',title:'President'})},
  // Otis was Marcus's friend for thirty years. Foundation stays what it was.
  {who:'marcus-reid',label:'foundation',from:1995,chance:.003,why:'to retire',next:()=>({id:'otis',title:'Owner'})}
];
// ---------- labels are bought ----------
export const SALES=[
  {label:'neon',from:1998,chance:.004,buyers:['dynasty-cash','sterling']},    // Rafi's appetite for risk catches up
  {label:'crossline',from:1995,chance:.002,buyers:['sterling','iron-crown']},
  {label:'foundation',from:2005,chance:.002,buyers:['sterling']}
];

// Hand a label to someone new. Whoever ran it before leaves, unless they now run another one.
export function takeOver(state,labelId,next,{why='',buyer=null}={}){
  const m=ensure(state),before=Ind.head(labelId,state),l=L.label(labelId);
  m.heads[labelId]={id:next.id,title:next.title,month:state.month};
  if(buyer){m.owners[labelId]=buyer;}
  else move(state,next.id,labelId,`${next.title} · ${l.name}`);
  // The labels this one owns change hands with it.
  for(const [k,o] of Object.entries(m.owners))if(o===labelId)m.heads[k]={id:next.id,title:`Owner · ${l.short}`,month:state.month};
  // Whoever ran it before is out, unless they run another label. Someone who came from elsewhere (Otis, a producer)
  // goes back to what they did.
  if(before&&before!==next.id&&!L.LABELS.some(x=>Ind.head(x.id,state)===before)){
    if(Ind.person(before)?.org===labelId)move(state,before,null,`Formerly ${Ind.person(before).role.split(' · ')[0]} · ${l.name}`);else delete m.people[before];
  }
  // Whatever you'd agreed with the old head that wasn't in writing is gone.
  const d=state.deal;
  if(d?.label===labelId){
    d.newHead={from:before,id:next.id,month:state.month};
    if(d.promise&&!d.promise.written){d.promise=null;d.priorityLock=null;}
    if(d.satisfaction!==undefined)d.satisfaction=round((d.satisfaction+50)/2);
    (d.history??=[]).unshift({month:state.month,n:0,why:`${short(next.id)} runs ${l.short} now`});
  }
  m.last=state.month;
  return {label:labelId,from:before,to:next.id,buyer};
}
function depart(state,dep){
  const next=dep.next(state),l=L.label(dep.label);
  const r=takeOver(state,dep.label,next,{why:dep.why});
  note(state,'exec',`${Ind.person(dep.who).name} leaves ${l.short} ${dep.why}. ${Ind.person(next.id).name} takes over.`,{label:dep.label,a:dep.who,b:next.id});
  if(state.deal?.label===dep.label)addLog(state,`${short(dep.who)} left ${l.short} ${dep.why}. ${short(next.id)} runs it now, and your deal with it.`,'info');
  if(state.deal?.label===dep.label)Press.event(state,'exec',{name:Ind.person(dep.who).name,label:l.short,next:Ind.person(next.id).name});
  return {...r,kind:'exec'};
}
function sell(state,sale,buyer){
  const l=L.label(sale.label),b=L.label(buyer),next={id:Ind.head(buyer,state),title:`Owner · ${b.short}`};
  const r=takeOver(state,sale.label,next,{buyer});
  note(state,'sale',`${b.short} buys ${l.short}. ${short(next.id)} runs it from now on.`,{label:sale.label,buyer});
  if(state.deal?.label===sale.label)addLog(state,`${b.short} bought ${l.short}. Your contract comes with it, and ${short(next.id)} is your boss now.`,'bad');
  if(state.deal?.label===sale.label)Press.event(state,'acquired',{label:l.short,buyer:b.short});
  return {...r,kind:'sale'};
}
const owned=(state,id)=>!!ensure(state).owners[id];

// ---------- NPC artists against their labels (17F) ----------
// What each era fights over, how it gets out, and how long that takes.
export const ERAS=[
  {until:1990,delay:2,issues:['publishing rights','money from a local promoter','the pressing plant bill','who owns the publishing'],
    out:(a,l,i)=>`${a} has been telling anyone who'll listen that ${l} cheated them on ${i}. Local radio picked it up, and now the magazines have it.`},
  {until:2000,delay:1,issues:['radio play','the owner\'s cut','regional distribution','unpaid royalties'],
    out:(a,l,i)=>`${a} called in to a radio show about ${l} and ${i}. A magazine interview followed, and a diss record is on the way.`},
  {until:2010,delay:0,issues:['an album stuck on the shelf','mixtape rights','a contract signed too young','a cut of the label\'s empire'],
    out:(a,l,i)=>`${a}'s DJ dropped a mixtape freestyle aimed at ${l}: ${i}. The forums and blogs had it by the weekend.`},
  {until:2020,delay:0,issues:['the 360 deal\'s cut','streaming royalties','an album held back from streaming','tour money'],
    out:(a,l,i)=>`${a} posted a video statement about ${l}: ${i}. It was everywhere in two days.`},
  {until:1e9,delay:0,issues:['their masters','going independent','a viral clip the label wants taken down','streaming leverage'],
    out:(a,l,i)=>`${a} started a thread about ${l} and ${i}. ${l} posted its side within hours.`}
];
export const eraOf=state=>ERAS.find(e=>E.year(state)<e.until);
export const DISPUTE_CHANCE=.008;   // a month, for a signed artist under an average head
export const openDisputes=state=>ensure(state).disputes.filter(d=>d.status==='open');
export const publicDisputes=state=>openDisputes(state).filter(d=>state.month>=d.public);
export const disputeOf=(state,artist)=>publicDisputes(state).find(d=>d.artist===artist)??null;

function startDispute(state,artist,labelId,random){
  const era=eraOf(state),issue=era.issues[Math.floor(random()*era.issues.length)];
  const d={artist,label:labelId,issue,month:state.month,public:state.month+era.delay,ends:state.month+era.delay+3+Math.floor(random()*4),status:'open',backed:null,told:false};
  ensure(state).disputes.unshift(d);ensure(state).disputes.length=Math.min(ensure(state).disputes.length,KEEP);
  return d;
}
function tell(state,d){
  d.told=true;const a=R.rival(d.artist).name,l=L.label(d.label).short;
  note(state,'dispute',eraOf(state).out(a,l,d.issue),{artist:d.artist,label:d.label});
  R.news(state,`${a} is fighting ${l} over ${d.issue}.`);
  if(state.deal?.label===d.label)addLog(state,`${a}, on your label, is fighting ${l} over ${d.issue}.`,'info');
}
// How it ends: an honest head settles, a vindictive one shelves the artist, the rest let them walk. Your backing helps.
export function ending(state,d,random){
  const h=Ind.head(d.label,state),integrity=T(state,h,'integrity'),vindictive=T(state,h,'vindictiveness');
  const settle=clamp((integrity-20)/80+(d.backed==='artist'?.2:0)+(d.backed==='label'?-.1:0),.05,.85);
  const r=random();
  return r<settle?'settled':vindictive>=60&&r<settle+(1-settle)/2?'shelved':'left';
}
function endDispute(state,d,random){
  d.status=ending(state,d,random);
  const c=state.rivals.cast[d.artist],a=R.rival(d.artist).name,l=L.label(d.label).short;
  if(d.status==='settled')note(state,'settled',`${a} and ${l} settled. Nobody says for how much.`,{artist:d.artist,label:d.label});
  else if(d.status==='shelved'){c.fans=round(c.fans*.9);note(state,'shelved',`${l} shelved ${a}'s next record. They're stuck there until the contract runs out.`,{artist:d.artist,label:d.label});}
  else{
    if(state.deal?.label===d.label&&state.rivals.rel[d.artist])state.rivals.rel[d.artist].labelmate=null;
    c.formerLabel=c.label;c.label=null;note(state,'left',`${a} is out of their ${l} deal.`,{artist:d.artist,label:d.label});
    if(state.deal?.label===d.label)addLog(state,`${a} won their way out of ${l}. One less labelmate.`,'info');
  }
  return d.status;
}
function disputesMonth(state,random){
  if(!state.rivals)return null;
  for(const d of openDisputes(state)){
    if(X.labelOf(state,d.artist)!==d.label){d.status='left';continue;}
    if(!d.told&&state.month>=d.public)tell(state,d);
    if(state.month>=d.ends)endDispute(state,d,random);
  }
  // A new one now and then: greedy heads and heads who don't keep their word make more.
  const busy=new Set(openDisputes(state).map(d=>d.artist)),recent=new Set(ensure(state).disputes.filter(d=>state.month-d.month<24).map(d=>d.artist));
  for(const r of R.CAST){
    const labelId=X.labelOf(state,r.id);if(!labelId||busy.has(r.id)||recent.has(r.id))continue;
    const h=Ind.head(labelId,state),p=DISPUTE_CHANCE*(1+(60-T(state,h,'integrity'))/50+(T(state,h,'greed')-60)/80);
    if(random()<p)return startDispute(state,r.id,labelId,random);
  }
  return null;
}

// ---------- the month ----------
export function monthly(state,random=V.seeded(`moves:${state.artistId??state.build?.name??''}:${state.month}`)){
  const m=ensure(state),y=E.year(state),out={dispute:disputesMonth(state,random),move:null};
  if(state.month-m.last<GAP)return out;
  for(const dep of DEPARTURES){
    if(y<dep.from||Ind.head(dep.label,state)!==dep.who||owned(state,dep.label)||(dep.when&&!dep.when(state)))continue;
    if(random()<dep.chance*(1+(60-T(state,dep.who,'loyalty'))/60)){out.move=depart(state,dep);return out;}
  }
  for(const sale of SALES){
    if(y<sale.from||owned(state,sale.label))continue;
    const buyer=sale.buyers.find(b=>!owned(state,b));if(!buyer)continue;
    const risk=T(state,Ind.head(sale.label,state),'risk');
    if(random()<sale.chance*(.5+risk/100)){out.move=sell(state,sale,buyer);return out;}
  }
  return out;
}
export const history=state=>ensure(state).history;
