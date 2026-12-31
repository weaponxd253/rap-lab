// The communication hub: one inbox over everyone who can reach you, delivered the way the year allows.
// Tez, Kade and the rivals, Theo and the label executives, and Julian keep writing where they always
// have (state.messages, rivals.messages, labels.messages, indie.messages). The inbox reads them as
// threads, one per contact. Invites with an expiry date live here in state.inbox.
import * as Spon from './sponsors.js';
import * as Dialogue from './dialogue.js';
import * as Replies from './replies.js';
import * as E from './era.js';
import * as Tech from './tech.js';
import {PRODUCER} from './guide.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as N from './indie.js';
import * as Img from './image.js';
import * as B from './beats.js';
import * as M from './mixing.js';
import * as I from './interview.js';
import * as Ind from './industry.js';
import * as Pol from './politics.js';
import {weekIndex,WEEKS_PER_MONTH} from './career.js';

export const VERSION=1;
export const INVITE_WEEKS={gig:1,interview:6};    // how long an invite stays open, counting the week it arrives
export const INVITE_MONTHS={gig:1,interview:2};   // before weekly turns: still read on old saves' invites

// ---------- the device and how messages arrive ----------
// The phone in your hand, by year: the art (a cell of comms/devices.webp, or the landline) and its words.
export const DEVICES=[
  {from:0,id:'landline',label:'Landline',hud:'Phone',cell:null,inbox:'Answering machine'},
  {from:1987,id:'pager',label:'Pager',hud:'Pager',cell:0,inbox:'Pages'},
  {from:1993,id:'brick',label:'Cellphone',hud:'Cell',cell:1,inbox:'Voicemail'},
  {from:1999,id:'flip',label:'Flip phone',hud:'Phone',cell:2,inbox:'Texts'},
  {from:2005,id:'keyboard',label:'Keyboard phone',hud:'Phone',cell:3,inbox:'Messages'},
  {from:2009,id:'smartphone',label:'Smartphone',hud:'Phone',cell:4,inbox:'Messages'},
  {from:2017,id:'modern',label:'Phone',hud:'Phone',cell:5,inbox:'Inbox'}
];
const yearAt=(state,month)=>state.startYear+Math.floor(month/12);
// The phone you own (tech.js); given a year, the one that year's phones look like.
export function device(state,at=null){
  if(at==null){const id=Tech.phone(state)?.id;const own=DEVICES.find(d=>d.id===id);if(own)return own;at=E.year(state);}
  let d=DEVICES[0];for(const x of DEVICES)if(at>=x.from)d=x;return d;
}
// How one message reached you in the year it was sent. Business mail goes to email once there is email.
export function via(state,month,business=false){
  const y=yearAt(state,month);
  if(business&&y>=1996&&y<2023)return 'Email';
  return y<1987?'Answering machine':y<1990?'Page':y<1999?'Voicemail':y<2009?'Text':y<2023?'DM':'Notification';
}

// ---------- contacts ----------
const SCOUT_ID=L.SCOUT.id,MANAGER_ID=N.MANAGER.id,TEZ='tez';
const execId=label=>`exec:${label}`;
// The word for a number from 0 to 100.
export function word(n){return n>=80?'Tight':n>=60?'Good terms':n>=40?'Cordial':n>=20?'Cool':n>0?'Barely know you':'Strangers';}
const rivalWord=c=>c.levelLabel;

// Everyone in your phone: a number from 0 to 100 where there is one, and a word for where you stand.
export function contacts(state){
  const out=[];
  const add=(c)=>{if(!out.some(x=>x.id===c.id))out.push(c);};
  // Producers you've worked with; Tez is always there.
  for(const p of B.PRODUCERS){
    const n=Math.round(B.relationship(state,p.id));
    if(p.id===TEZ||n>0)add({id:p.id===TEZ?TEZ:p.id,name:p.name,role:p.id===TEZ?'Producer · two floors down':'Producer',portraits:p.portraits,n,word:word(n),group:'Music'});
  }
  const ken=Math.round(M.relationship(state,'ken'));
  if(ken>0)add({id:'ken',name:M.ENGINEERS.ken.name,role:'Mix engineer',portraits:M.ENGINEERS.ken.portraits,n:ken,word:word(ken),group:'Music'});
  // The rivals you've crossed, your day one first.
  for(const c of R.rivalries(state).sort((a,b)=>(b.id===R.DAY_ONE)-(a.id===R.DAY_ONE)))
    add({id:c.id,name:c.name,role:c.id===R.DAY_ONE?'Your day one':c.archetype,portraits:c.portraits,expression:c.expression,n:c.mutual,word:rivalWord(c),group:'Scene'});
  // The business.
  if(state.labels){
    const top=Math.max(0,...Object.values(state.labels.rel).map(r=>r.interest));
    if(state.labels.messages.length||top>0)add({id:SCOUT_ID,name:L.SCOUT.name,role:L.SCOUT.role,portraits:L.SCOUT.portraits,n:top>0?Math.round(top):null,word:top>=50?'Pushing for you':top>=15?'Watching':'Heard the name',group:'Business'});
  }
  if(state.deal){
    const l=L.label(state.deal.label),s=Math.round(state.deal.satisfaction??60);
    if(l)add({id:execId(l.id),name:L.execOf(state,l).name,role:`${L.execOf(state,l).title} · ${l.short}`,portraits:L.execOf(state,l).portraits,n:s,word:s<35?'About to drop you':s>=70?'Happy with you':'Watching the numbers',group:'Business'});
  }
  if(state.indie?.messages.length||state.manager){
    const j=N.managerCard(state);
    add({id:MANAGER_ID,name:j.name,role:j.hired?'Your manager':j.role,portraits:j.portraits,n:j.hired?Math.min(100,60+Math.round((state.month-j.since)/2)):null,word:j.hired?'Your manager':j.offer?'Wants to manage you':'Keeps in touch',group:'Business'});
  }
  // The industry people you know (industry.js): a word for where you stand, never a number.
  if(state.industry)for(const p of Ind.known(state)){
    const id=p.contact??p.id;if(out.some(x=>x.id===id))continue;
    add({id,name:p.name,role:Ind.roleOf(state,p.id),portraits:p.portraits,n:null,word:Ind.standing(state,p.id).label,group:'Business'});
  }
  // The hosts who've had you on.
  for(const [id,month] of Object.entries(state.media?.last??{})){
    const o=I.outlet(id);if(!o)continue;
    for(const h of o.hosts){const host=I.HOSTS[h];if(host)add({id:`host:${h}`,name:host.name,role:o.name,portraits:host.portraits,n:null,word:`Had you on in ${yearAt(state,month)}`,group:'Media'});}
  }
  return out;
}

// ---------- threads ----------
// Every message, sorted into a thread per contact. Each message keeps a pointer to where it is stored.
export function threads(state){
  const map=new Map(),info=new Map(contacts(state).map(c=>[c.id,c]));
  const thread=(id,fallback)=>{
    if(!map.has(id))map.set(id,{...(info.get(id)??fallback),id,messages:[]});
    return map.get(id);
  };
  const push=(id,fallback,m,src,business=false,text=m.text)=>thread(id,fallback).messages.push({month:m.month,text,unread:!!m.unread,choice:m.choice??null,answered:m.answered??null,via:via(state,m.month,business),src,ref:m});
  // Tez: his tips, and whatever he has still to say.
  const tez=(state.messages??[]).filter(m=>m.from===PRODUCER.id),pending=!!state.guide?.unread;
  tez.forEach((m,i)=>push(TEZ,{name:PRODUCER.name,role:PRODUCER.role},{...m,unread:!!m.unread||pending&&i===0},'guide',false,m.text));
  const tezMsgs=map.get(TEZ)?.messages??[];tezMsgs.forEach((x,i)=>{x.ref=tez[i];});
  // Kade and the rivals.
  for(const m of state.rivals?.messages??[]){const r=R.rival(m.from);if(r)push(m.from,{name:r.name,role:'Rival',portraits:r.portraits},m,'rivals');}
  // Theo texts; your label's executive, where the message is theirs, emails.
  for(const m of state.labels?.messages??[]){
    const l=m.label?L.label(m.label):null,exec=l&&m.text.startsWith(`${L.execOf(state,l).name}: `);
    if(exec)push(execId(l.id),{name:L.execOf(state,l).name,role:`${L.execOf(state,l).title} · ${l.short}`,portraits:L.execOf(state,l).portraits},m,'labels',true,m.text.slice(L.execOf(state,l).name.length+2));
    else push(SCOUT_ID,{name:L.SCOUT.name,role:L.SCOUT.role,portraits:L.SCOUT.portraits},m,'labels');
  }
  // Julian.
  for(const m of state.indie?.messages??[])push(MANAGER_ID,{name:N.MANAGER.name,role:N.MANAGER.role,portraits:N.MANAGER.portraits},m,'indie',true);
  // The new faces in the business, by email once there is email.
  for(const m of state.industry?.messages??[]){const p=Ind.person(m.from);if(p)push(p.contact??p.id,{name:p.name,role:Ind.roleOf(state,p.id),portraits:p.portraits},m,'industry',true);}
  // Brands: the partnerships team, by email once there is email.
  for(const m of state.image?.messages??[]){const b=Spon.sponsor(m.brand);if(b)push(`brand:${b.id}`,{name:b.name,role:'Brand partnerships'},m,'image',true);}
  // Whatever was sent through comms.js (comms.send), under its sender.
  for(const m of state.comms?.sent??[])push(m.from,{name:m.name,role:m.role,portraits:m.portraits},m,'comms',m.kind==='email');
  // Written lines (dialogue.js): the career keeps who, when and about what, the words come from the library.
  for(const m of [...Dialogue.lines(state,'phone'),...Dialogue.lines(state,'studio')].sort((a,b)=>b.n-a.n)){const was=Dialogue.former(state,m),who=was?Dialogue.sender(state,was):info.get(m.from)??Dialogue.sender(state,m.from);if(who)push(was?`was:${was}`:m.from,who,m,'dialogue',false,m.where==='studio'?`In the studio: ${m.text}`:m.text);}
  return [...map.values()].map(t=>{t.messages.sort((a,b)=>b.month-a.month);return {...t,unread:t.messages.filter(m=>m.unread).length,latest:t.messages[0]};})
    .sort((a,b)=>(b.unread>0)-(a.unread>0)||b.latest.month-a.latest.month);
}
export const thread=(state,id)=>threads(state).find(t=>t.id===id)??null;
// Reading is free. Opening a thread marks it read where it is stored.
export function read(state,id){
  const t=thread(state,id);if(!t)return;
  for(const m of t.messages){if(m.src==='guide'&&m.unread&&state.guide)state.guide.unread=null;if(m.ref)(m.src==='dialogue'?state.dialogue.lines.find(x=>x.n===m.ref.n):m.ref).unread=false;}
}
export function unreadMessages(state){return threads(state).reduce((n,t)=>n+t.unread,0);}

// What you can say back, by contact. The game acts on the id; the inbox only says what's on offer.
export function replies(state,id){
  const first=asked(state,id);if(first)return first;
  // Then whatever they said last, if it can still be answered (replies.js), and the usual business after it.
  const line=Replies.waiting(state,id);
  return [...(line?Replies.options(state,line).map(o=>({...o,id:`say:${line.n}:${o.id}`})):[]),...usual(state,id)];
}
// Somebody waiting for a decision: nothing else is on offer until it's made.
function asked(state,id){
  // An industry event waiting on you (politics.js): its choices are the replies.
  const ev=Pol.pending(state);
  if(ev&&ev.thread===id)return ev.choices.map(c=>({id:`event:${c.id}`,label:c.label,detail:`${c.detail}${c.chance!=null?` ${c.leans??'Business IQ'}: ${I.odds(c.chance).toLowerCase()}.`:''}`,blocked:c.blocked}));
  if(id===R.DAY_ONE&&R.kadeAsk(state))return [{id:'kade-yes',label:'You\'re on',detail:'He opens your next show at the Underground.'},{id:'kade-no',label:'Not right now',detail:'He won\'t take it well.',confirm:'Tell Kade no? Your day one will remember it.'}];
  return null;
}
function usual(state,id){
  if(id===MANAGER_ID){
    const j=N.managerCard(state);
    if(j.offer)return [{id:'hire',label:'Hire Julian',detail:`He takes ${j.cut*100}% of streaming and show money.`},{id:'decline',label:'Not now',detail:'He\'ll ask again in a year.'}];
    if(j.hired)return [{id:'fire',label:'Let him go',detail:'Run your own business again.',confirm:'Let Julian go?'}];
    return [];
  }
  if(id.startsWith('brand:')){
    const bid=id.slice(6),o=Spon.ensure(state).offers.find(x=>x.id===bid);
    if(o)return [{id:'sponsors',label:'See the terms',detail:`${Spon.DEALS[Spon.sponsor(bid).deal]}, for ${o.months} months. You can ask for better.`},{id:'brand-no',label:'Pass',detail:'They\'ll ask somebody else.'}];
    return [{id:'sponsors',label:'Your sponsors',detail:'What each deal pays, and what you owe them.'}];
  }
  if(id===SCOUT_ID)return [{id:'labels',label:'Open the labels',detail:'Who\'s watching, and how close they are.'}];
  if(id.startsWith('exec:'))return state.deal?.meeting?[{id:'meeting',label:'Go to the meeting',detail:'Costs no action.'}]:[{id:'deal',label:'Your deal',detail:'Time left, what you owe, the fine print.'}];
  if(state.rivals?.rel[id]&&id!==R.DAY_ONE){
    const why=R.reachOutBlocked(state,id);
    return [{id:'reach',label:'Reach out',detail:why??'A private call to settle it.',blocked:why},{id:'rivals',label:'The rivalry card',detail:'Where it stands, and what you can do.'}];
  }
  return [];
}

// ---------- invites that run out ----------
export function ensure(state){
  state.inbox??={version:VERSION,invites:[]};
  return state.inbox;
}
// The week's invites: the Underground's open slot every week, and the biggest show that would have you,
// at most one a month and open for six weeks.
// Called whenever the hub is looked at; anything past its date is marked expired, and dropped later.
// Old saves' invites have only a month (expires); new ones also have the week they run out (expiresWeek).
const past=(x,m,w)=>x.expiresWeek!=null?w>x.expiresWeek:m>x.expires;
const stale=(x,m,w)=>x.expiresWeek!=null?w-x.expiresWeek>2*WEEKS_PER_MONTH:m-x.expires>2;
// An interview invite stays open as long as people can reach you: shorter with a phone behind the year (tech.js).
const invite=(kind,m,w,extra,weeks=INVITE_WEEKS[kind])=>{const end=w+weeks-1;return {kind,month:m,week:w,expiresWeek:end,expires:Math.floor(end/WEEKS_PER_MONTH),used:false,expired:false,unread:true,...extra};};
export function refresh(state){
  const box=ensure(state),m=state.month,w=weekIndex(state);
  for(const x of box.invites)if(!x.used&&!x.expired&&past(x,m,w))x.expired=true;
  box.invites=box.invites.filter(x=>!stale(x,m,w));
  if(!box.invites.some(x=>x.kind==='gig'&&(x.week??x.month*WEEKS_PER_MONTH)===w))
    box.invites.unshift(invite('gig',m,w,{id:`gig:${w}`,from:'underground'}));
  const live=box.invites.find(x=>x.kind==='interview'&&!x.used&&!x.expired);
  if(!live){
    const o=[...I.OUTLETS].reverse().find(o=>!I.outletBlocked(state,o.id));
    if(o&&!box.invites.some(x=>x.kind==='interview'&&x.month===m))
      box.invites.unshift(invite('interview',m,w,{id:`interview:${m}:${o.id}`,from:o.id,host:o.hosts[0],short:Tech.phoneBehind(state)},Tech.reachWeeks(state)));
  }
  return box.invites;
}
export function invites(state){
  const w=weekIndex(state);
  return refresh(state).map(x=>({...x,left:x.expires-state.month,weeksLeft:(x.expiresWeek??(x.expires+1)*WEEKS_PER_MONTH-1)-w,via:via(state,x.month),blocked:x.kind==='interview'&&!x.used&&!x.expired?I.outletBlocked(state,x.from):null}));
}
export const openInvites=state=>refresh(state).filter(x=>!x.used&&!x.expired);
export function useInvite(state,id){const x=ensure(state).invites.find(i=>i.id===id);if(!x)throw new Error('No such invite.');if(x.expired)throw new Error('That invite has run out.');x.used=true;x.unread=false;return x;}
export function readInvites(state){for(const x of ensure(state).invites)x.unread=false;}
// Book the gig or the interview elsewhere and its invite is spent too.
export function spend(state,kind,from=null){for(const x of ensure(state).invites)if(x.kind===kind&&!x.used&&!x.expired&&(from==null||x.from===from))x.used=true;}

// The number on the phone: new messages and invites you haven't seen.
export function badge(state){return unreadMessages(state)+refresh(state).filter(x=>x.unread&&!x.used&&!x.expired).length;}
