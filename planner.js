// The weekly planner (docs/career-flow.md): what stage the career is at, what you're in the middle of, what's worth
// doing about it, and the list of things you mean to do this week with what they'll cost. It suggests; you decide.
// Pure rules on the career state. week.js keeps the list and ticks things off as actions are spent.
import * as C from './career.js';
import * as G from './guide.js';
import * as Nx from './next.js';
import * as Box from './inbox.js';
import * as D from './deals.js';
import * as I from './interview.js';
import * as B from './beats.js';
import * as Nights from './nights.js';
import * as Live from './live.js';
import * as Music from './music-world.js';
import * as Album from './album-studio.js';
import * as Roll from './rollout.js';
import * as Tour from './tour.js';
import * as Fest from './festivals.js';
import * as Spon from './sponsors.js';
import * as House from './house.js';
import * as Hold from './holdings.js';
import * as Living from './living.js';
import * as Team from './team.js';
import * as Standing from './standing.js';
import * as Cal from './calendar.js';
import * as R from './rivals.js';
import * as Week from './week.js';
import {label as labelOf} from './labels.js';
import {runsOwn} from './deal-types.js';

const quote=t=>`"${t}"`;
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
export const ensure=Week.ensure;

// ---------- where the career is ----------
export const STAGES={
  beginner:{label:'Beginner',line:'Write, get better and play anywhere that will have you.'},
  underground:{label:'Underground artist',line:'Build a catalog, work with people and win your own region first.'},
  emerging:{label:'Emerging artist',line:'Give every release a campaign, do the interviews and keep good producers close.'},
  established:{label:'Established artist',line:'Think in albums, tours, sponsors and better contracts.'},
  superstar:{label:'Superstar',line:'Fewer, bigger projects. Pick your appearances and let your team carry the rest.'},
  mogul:{label:'Mogul',line:'Run the label, bring artists up and look after what you own.'},
  veteran:{label:'Veteran',line:'Make the records you want remembered, help the next ones up and play when it\'s worth it.'}
};
export const VETERAN_MONTHS=180;
export function stage(state){
  const fans=state.fans,peak=Math.max(fans,state.stats?.peakFans??0),roster=state.imprint?.roster?.length??0;
  if((roster>=2||(state.holdings?.owned?.length??0)>=3)&&peak>=250000)return 'mogul';
  if(state.month>=VETERAN_MONTHS&&peak>=25000)return 'veteran';
  if(fans>=3e6)return 'superstar';
  if(fans>=250000)return 'established';
  if(fans>=25000)return 'emerging';
  return (state.stats?.releases??0)>0&&fans>=1000?'underground':'beginner';
}

// ---------- what you're in the middle of ----------
// One thing, read from the state: {id, title, detail, now, of, wants}. wants: the suggestions that move it along.
export function aim(state){
  const step=G.current(state);
  if(step){const p=G.progress(state);return {id:'guide',title:'Your first steps',detail:step.goal,now:p.step,of:p.total,wants:[]};}
  const ro=state.rollout;
  if(ro){const n=Roll.left(state),of=ro.release-ro.start;return {id:'rollout',title:`Rolling out ${quote(ro.title)}`,detail:n<=1?'It comes out next week.':`It comes out in ${n} weeks.`,now:Math.max(0,of-n),of,wants:['roll:','interview','perform','invite:']};}
  if(state.tour?.status==='road'){const d=state.tour.dates,n=d.filter(x=>x.status!=='planned'&&x.grade!=null).length;return {id:'tour',title:`On the road: ${state.tour.label}`,detail:'Write on the bus. The studio waits until you\'re back.',now:n,of:d.length,wants:['tour','write','rest']};}
  const owed=(state.deal?D.life(state)?.open??[]:[]).filter(o=>['album','single'].includes(o.kind)&&o.left<=3).sort((a,b)=>a.left-b.left)[0];
  const p=albums(state).map(p=>({p,n:p.items.filter(i=>i.kind!=='interlude').length})).sort((a,b)=>b.n-a.n)[0];
  if(p&&(p.n||owed?.kind==='album')){const of=C.ALBUM_MIN;return {id:'album',title:`Making ${p.p.title?quote(p.p.title):'the album'}`,detail:p.n<of?`${plural(of-p.n,'more song')} for a full album.`:'There\'s enough here for an album. Order it, then plan the release.',now:Math.min(p.n,of),of,wants:p.n<of?['write','record:','album']:['album','rollout']};}
  if(owed)return {id:'owed',title:`Delivering to ${labelOf(state.deal.label)?.short??'your label'}`,detail:`${owed.label}: ${owed.left<=0?'due this month':owed.left===1?'due next month':`due in ${owed.left} months`}.`,now:0,of:0,wants:['deal:','write','record:','release:','album']};
  const beef=R.rivalries(state).find(c=>c.incoming);
  if(beef)return {id:'answer',who:beef.name,title:`Answering ${beef.name}`,detail:'Answer fast and the timing counts for you.',now:0,of:0,wants:['answer','record:']};
  const st=stage(state),out=state.stats?.releases??0;
  if(st==='mogul'&&state.imprint){const n=House.ensure(state).projects?.length??0;return {id:'label',title:`Building ${state.imprint.name}`,detail:n?`${plural(n,'project')} under way.`:'Nobody is making a record right now.',now:0,of:0,wants:['house','artist:','project:']};}
  if(st==='beginner')return {id:'start',title:'Getting your name out',detail:out?`${Math.max(0,1000-state.fans).toLocaleString('en-US')} more fans and the underground knows you.`:'Put one song out into the world.',now:Math.min(state.fans,1000),of:1000,wants:['write','record:','release:','night','perform']};
  if(st==='underground'){const of=6,n=state.songs.filter(s=>s.status==='released').length;if(n<of)return {id:'catalog',title:'Building a catalog',detail:`${n} of ${of} songs out. People need more than one reason to stay.`,now:n,of,wants:['write','record:','release:','session','radio']};}
  const next={underground:[25000,'Growing past your region'],emerging:[250000,'Breaking out'],established:[3e6,'Becoming a household name']}[st];
  if(next)return {id:'grow',title:next[1],detail:`${short(state.fans)} of ${short(next[0])} fans.`,now:state.fans,of:next[0],wants:{underground:['perform','radio','session'],emerging:['rollout','interview','session'],established:['album','tour','sponsor']}[st]};
  if(st==='superstar')return {id:'big',title:'Making the big ones count',detail:'One major project at a time, and only the appearances that matter.',now:0,of:0,wants:['album','rollout','festival','team']};
  return {id:'legacy',title:st==='veteran'?'What you\'ll be remembered for':'Looking after what you built',detail:STAGES[st].line,now:0,of:0,wants:['album','mentor','holdings']};
}
const albums=state=>state.artistry?Album.drafts(state):[];
const short=n=>n>=1e6?`${+(n/1e6).toFixed(1)}M`:n>=1e3?`${+(n/1e3).toFixed(n<1e4?1:0)}K`:String(Math.round(n));

// What you can tell the planner to lean towards. Auto reads it from the state.
export const FOCUS={auto:{label:'Whatever matters most',wants:[]},music:{label:'Making music',wants:['write','record:','session','album']},live:{label:'Playing live',wants:['perform','night','tour','festival','rehearse']},
  fame:{label:'Getting known',wants:['release:','rollout','interview','radio','invite:','roll:']},business:{label:'Business',wants:['deal:','sponsor','team','house','holdings','contract','dispute:']}};
export function setFocus(state,id){if(FOCUS[id])ensure(state).focus=id;}

// ---------- what's worth doing ----------
// Things that suit the stage and aren't already pressing (next.js has those). Each: {id, goal, detail, action, go, urgency}.
// action null: looking and planning, which is free. go: where the page takes you (hub.js).
const STAGE_IDEAS={
  beginner:['night','rehearse','session'],underground:['session','radio','night','interview','rehearse'],emerging:['rollout','interview','session','tour','radio','home'],
  established:['album','rollout','tour','sponsor','contract','interview','home'],superstar:['album','rollout','festival','team','tour','sponsor','home'],
  mogul:['house','holdings','album','team','sponsor','home'],veteran:['album','mentor','tour','rollout','holdings']
};
const IDEAS={
  night(s){if(Live.tonight(s).tier>Live.FLOOR||Nights.nightBlocked(s)&&Nights.played(s))return null;const n=Nights.tonightNight(s);if(Nights.played(s))return null;
    return {goal:`Play the ${n.label.toLowerCase()}`,detail:'This week only. Small room, and a good way to get better.',action:'night',go:'venue:office',urgency:34,expires:true};},
  rehearse(s){if(Live.setSongs(s).length<2||Live.prepared(s))return null;return {goal:'Rehearse the set',detail:'The next show goes better when you know the songs.',action:'rehearse',go:'venue:green',urgency:22};},
  session(s){const list=B.PRODUCERS.filter(p=>!B.access(s,p.id)).sort((a,b)=>B.relationship(s,b.id)-B.relationship(s,a.id)),inv=B.invite(s),p=inv?B.producer(inv.producer):list[0];if(!p)return null;
    return {goal:`Spend time with ${p.short??p.name}`,detail:inv?'They asked you over. Beats are half price while you\'re there.':'Hear what they\'re making. Beats get better as they get to know you.',action:null,go:`beats:${p.id}`,urgency:inv?48:26,expires:!!inv};},
  radio(s){const id=Music.hometown(s).id;if(Music.radioBlocked(s,id))return null;return {goal:'Get on local radio',detail:'Your own region is the easiest place to grow.',action:'interview',go:'history',urgency:32};},
  interview(s){if(Box.openInvites(s).some(x=>x.kind==='interview'))return null;const o=[...I.OUTLETS].reverse().find(o=>!I.outletBlocked(s,o.id));return o?{goal:`Talk to ${o.name}`,detail:`About ${short(o.audience)} people listen. ${o.purpose}.`,action:'interview',go:'media',urgency:27}:null;},
  rollout(s){if(s.rollout)return null;const x=s.songs.filter(x=>x.status==='recorded'&&x.type!=='diss').sort((a,b)=>(b.quality??0)-(a.quality??0))[0];
    return x?{goal:`Plan a campaign for ${quote(x.title)}`,detail:'Build up to it over a few weeks, so people are waiting.',action:null,go:`rollout:${x.id}`,urgency:42,song:x.id}:null;},
  album(s){const p=albums(s)[0],n=s.songs.filter(x=>x.status==='recorded').length;if(!p&&n<3)return null;
    return {goal:p?`Work on ${p.title?quote(p.title):'the album'}`:'Start an album',detail:p?'Choose the songs and put them in order.':`${plural(n,'recorded song')} to choose from.`,action:null,go:'album',urgency:33};},
  tour(s){if(s.tour&&s.tour.status!=='done')return null;const t=Object.keys(Tour.TYPES).filter(t=>Tour.unlocked(s,t)).at(-1);return t?{goal:'Plan a tour',detail:`You could sell a ${Tour.TYPES[t].label.toLowerCase()} now.`,action:null,go:'tour',urgency:30}:null;},
  festival(s){const n=Fest.invites(s).length;return n?{goal:'Answer the festival',detail:`${n===1?'An invitation is':`${n} invitations are`} waiting in the ticket office.`,action:null,go:'venue:office',urgency:45,expires:true}:null;},
  sponsor(s){const o=Spon.ensure(s).offers[0];if(o)return {goal:`Answer ${Spon.sponsor(o.id).name}`,detail:'They want to work with you.',action:null,go:'sponsors',urgency:40};
    const b=Spon.SPONSORS.find(b=>Spon.fit(s,b)>=Spon.SUITS&&!Spon.pitchBlocked(s,b.id));return b?{goal:`Pitch ${b.name}`,detail:'They\'d suit you. Ask before they ask someone else.',action:'promo',go:'sponsors',urgency:26}:null;},
  contract(s){const o=s.labels?.offers?.[0];if(o)return {goal:`Read the offer from ${labelOf(o.label).short}`,detail:'Go over the terms, or let Andrea read them first.',action:null,go:`offer:${o.id}`,urgency:55};
    return s.deal&&D.life(s)?.bidding?{goal:'Compare your next deal',detail:'Yours is nearly up. See what the others would pay.',action:null,go:'compare',urgency:36}:null;},
  team(s){const x=Team.proposals(s);if(x.length)return {goal:'Hear your team out',detail:`${plural(x.length,'idea')} waiting for a yes or a no.`,action:null,go:'team',urgency:38};
    const role=Object.keys(Team.ROLES).find(r=>!Team.on(s,r)&&Team.candidates(s,r).some(c=>!Team.hireBlocked(s,r,c.id)));return role?{goal:`Hire ${/^[aeiou]/i.test(Team.ROLES[role].label)?'an':'a'} ${Team.ROLES[role].label.toLowerCase()}`,detail:'Hand off the work that doesn\'t need you.',action:'negotiate',go:'team',urgency:24}:null;},
  house(s){if(!s.imprint)return null;const idle=(House.ensure(s).roster??[]).find(a=>!House.active(s,a.id)&&!a.rival);return idle?{goal:`Start a record with ${idle.name}`,detail:'They have nothing on the way.',action:House.running(s)?null:'label',go:'house',urgency:39}:{goal:'Look for new artists',detail:'See who your scouts have found.',action:null,go:'house',urgency:25};},
  mentor(s){const c=s.imprint?.roster?.[0];return c?{goal:`Check in on ${c.name}`,detail:'You\'ve been where they are.',action:null,go:'house',urgency:28}:Hold.open(s)?{goal:'Back a new artist',detail:'Put a little money and your name behind someone coming up.',action:null,go:'holdings',urgency:26}:null;},
  home(s){const k=Living.better(s);return k?{goal:'Look for a better place',detail:`You could manage ${Living.kind(k).short} now.`,action:null,go:'living:find',urgency:23}:null;},
  holdings(s){return Hold.open(s)?{goal:'Look over your investments',detail:'What it earned, and what\'s for sale.',action:null,go:'holdings',urgency:20}:null;}
};
// Where each of next.js's candidates happens.
function where(state,x){
  const [k,a]=String(x.id).split(':');
  if(k==='invite'){const v=Box.openInvites(state).find(i=>`invite:${i.id}`===x.id);return v?.kind==='interview'?`interview:${v.from}`:'venue';}
  if(k==='deal')return a==='meeting'?'meeting':a==='interview'?'media':a==='show'?'venue':a==='album'?'album':'release';
  if(k==='release'||k==='record')return x.song!=null?`${k}:${x.song}`:k;
  if(k==='duty')return x.action==='perform'?'venue':x.action==='interview'?'media':'sponsors';
  return {write:'write',perform:'venue',roll:a==='show'?'venue':'media',rest:'rest',arc:a==='burnout'?'rest':'career',artist:'house',project:'house',dispute:'disputes',holding:'holdings',drop:'campaign',phone:'phone',end:'end'}[k]??'phone';
}
const gigGoal=t=>/^Opening for /.test(t)?t.replace(/^Opening/,'Open'):/^Co-headlining /.test(t)?t.replace(/^Co-headlining/,'Co-headline'):/'s tour$/.test(t)?`Play a night on ${t}`:`Play ${t.replace(/^Your/,'your')}`;
const matches=(x,wants)=>wants.some(w=>w.endsWith(':')?x.id.startsWith(w):x.id===w||x.id===`idea:${w}`||x.id.startsWith(`${w}:`));
// Everything worth doing, best first. Unread messages are left out: the phone counts its own.
export function suggestions(state,{all=false}={}){
  if(state.ended)return [];
  const p=ensure(state),st=stage(state),am=aim(state),focus=FOCUS[p.focus]??FOCUS.auto,step=G.current(state),wrote=p.done.filter(d=>d.action==='write').length;
  // Runs out this week or next: worth saying. Five weeks away isn't.
  const ending=new Set(Box.openInvites(state).filter(v=>v.weeksLeft<=1).map(v=>`invite:${v.id}`));
  const list=Nx.candidates(state).filter(x=>x.id!=='phone'&&x.id!=='end').map(x=>({...x,go:where(state,x),action:x.action==='phone'?null:x.action,expires:/^(roll|duty)/.test(x.id)||ending.has(x.id)||x.due!=null&&x.due<=state.month}));
  // A room of a few hundred stops mattering once you fill bigger ones.
  if(!['beginner','underground'].includes(st))for(const x of list)if(x.action==='perform'&&x.id.startsWith('invite:'))x.urgency=26;
  // A show you agreed to play this week comes before nearly everything. You can't play it next week.
  for(const x of Cal.shows(state).filter(x=>x.week===C.weekIndex(state)))list.push({id:x.id,goal:gigGoal(x.title),detail:'You said you\'d play it, and it\'s this week.',action:x.action,go:x.go,urgency:88,expires:true});
  if(am.id==='answer')list.push({id:'idea:answer',goal:`Write your answer to ${am.who}`,detail:'It lands hardest while people are still talking about theirs.',action:'write',go:'diss',urgency:52});
  for(const [i,k] of STAGE_IDEAS[st].entries()){const x=IDEAS[k](state);if(x)list.push({id:`idea:${k}`,...x,urgency:x.urgency+Math.max(0,6-2*i)});}
  for(const x of list){
    let n=x.urgency;
    if(matches(x,am.wants))n+=14;if(matches(x,focus.wants))n+=18;
    // Another song isn't always the answer: less so once you've written one this week, or when the career has moved past it.
    if(x.id==='write'){n-=14*wrote;if(!matches(x,am.wants)&&p.focus!=='music'&&!['beginner','underground'].includes(st))n-=14;}
    if(x.id==='perform'&&(state.showsThisMonth??0)>1)n-=12;
    if(x.id==='perform'&&['superstar','veteran'].includes(st))n-=8;
    x.rank=n;x.fits=matches(x,am.wants);
  }
  list.sort((a,b)=>b.rank-a.rank);
  if(step){list.unshift({id:`guide:${step.id}`,goal:step.goal,detail:step.detail(state),action:step.id==='show'?'perform':step.id,go:{write:'write',record:'record',release:(id=>id==null?'release':`release:${id}`)(state.songs.find(s=>s.status==='recorded')?.id),show:'venue'}[step.id],guide:true,rank:999,fits:true,
    song:step.id==='record'?state.songs.find(s=>s.status==='written')?.id:step.id==='release'?state.songs.find(s=>s.status==='recorded')?.id:undefined});
    const act=list[0].action;for(let i=list.length-1;i>0;i--)if(list[i].action===act&&(list[i].rank<70||act!=='interview'))list.splice(i,1);}
  if(all)return list;
  const have=new Set(p.queue.map(q=>q.key));
  return list.filter(x=>!have.has(x.id)&&!(x.song!=null&&p.queue.some(q=>q.song===x.song&&q.action===x.action)));
}

// ---------- the plan ----------
export function add(state,x,{first=false}={}){
  const p=ensure(state);if(p.queue.length>=Week.KEEP_QUEUE)throw new Error('That\'s a full plan already. Finish something first.');
  const item={id:p.next++,key:x.id,goal:x.goal,detail:x.detail??'',action:x.action??null,go:x.go,song:x.song??null,expires:!!x.expires};
  first?p.queue.unshift(item):p.queue.push(item);
  const ap=Cal.appointments(state).find(a=>a.kind==='interview'&&`invite:${a.invite}`===x.id||x.id==='deal:meeting'&&a.kind==='meeting');
  if(ap&&!ap.accepted)Cal.accept(state,ap.id);   // planning to go is saying yes
  return item;
}
export function remove(state,id){const p=ensure(state);p.queue=p.queue.filter(x=>x.id!==id);}
export function move(state,id,by){const q=ensure(state).queue,i=q.findIndex(x=>x.id===id),to=Math.max(0,Math.min(q.length-1,i+by));if(i<0||to===i)return;q.splice(to,0,...q.splice(i,1));}
// Put what's about to run out at the top; the rest keeps its order.
export function expiringFirst(state){const p=ensure(state);p.queue=[...p.queue.filter(x=>x.expires),...p.queue.filter(x=>!x.expires)];}
export const setAuto=(state,on)=>{ensure(state).auto=!!on;};
// Gone: the song moved on without the plan, or the chance ran out.
function gone(state,x,open){
  if(x.song!=null){const s=state.songs.find(s=>s.id===x.song);if(!s)return true;if(x.action==='record')return s.status!=='written';if(x.action==='release'||String(x.go).startsWith('rollout'))return s.status!=='recorded';}
  if(/^(booked|fest|tourdate):/.test(x.key))return !Cal.shows(state).some(s=>s.id===x.key&&s.week===C.weekIndex(state));
  if(/^(invite|deal|roll|duty|arc|artist|project|dispute|holding|drop):/.test(x.key))return !open.has(x.key);
  return false;
}
export function tidy(state){const p=ensure(state),open=new Set(Nx.candidates(state).map(c=>c.id));const before=p.queue.length;p.queue=p.queue.filter(x=>!gone(state,x,open));return before-p.queue.length;}

// Fill the week from the suggestions: what fits the actions and energy, with a rest where you'd run dry.
export function suggestPlan(state){
  // Not worth a slot: a release that would step on your last one, or something you'd only do to fill the time.
  const pool=suggestions(state).filter(x=>x.action&&!x.info&&x.rank>=26&&!(x.id.startsWith('release:')&&Nx.spotlight(state)>0));let guard=12;const taken=new Set(),kinds={};
  while(guard--){
    const v=view(state);if(v.left<=0)break;
    const fits=a=>C.actionCost(a)<=v.left&&C.ENERGY[a]<=v.energy;
    const x=pool.find(x=>!taken.has(x.id)&&x.action!=='rest'&&fits(x.action)&&(kinds[x.action]??0)<(x.song!=null?3:1));
    if(x){
      taken.add(x.id);kinds[x.action]=(kinds[x.action]??0)+1;add(state,x);
      // A new song is worth recording while it's fresh.
      if(x.action==='write'&&!state.songs.some(s=>s.status==='written')){const w=view(state);if(C.actionCost('record')<=w.left&&C.ENERGY.record<=w.energy)add(state,RECORD);}
      continue;
    }
    // Rest only to make room for something that's worth it.
    const tired=pool.find(x=>!taken.has(x.id)&&x.action!=='rest'&&(kinds[x.action]??0)<1&&C.actionCost(x.action)<v.left&&C.ENERGY[x.action]>v.energy);
    if(tired){add(state,REST);continue;}
    break;
  }
  return view(state);
}
export const REST={id:'rest',goal:'Creative downtime',detail:'Step away and come back fresh.',action:'rest',go:'rest'};
export const RECORD={id:'record',goal:'Record the new song',detail:'Lay it down while it\'s fresh.',action:'record',go:'record'};
export const WRITE={id:'write',goal:'Write a new song',detail:'Start something at the notebook.',action:'write',go:'write'};
export const SHOW={id:'perform',goal:'Play a show',detail:'Fans, hype and cash on the night.',action:'perform',go:'venue'};

// The plan with its sums. Each item falls in this week if it fits what's left, otherwise next week, otherwise later,
// so with no actions left you're planning next week. {items, used, planned, left, energy, next:{…}, done, idle}
export function view(state){
  const p=ensure(state),open=new Set(Nx.candidates(state).map(c=>c.id)),back=C.recovery(state);
  const now={left:state.actionsLeft,energy:state.energy},next={left:C.ACTIONS_PER_WEEK,energy:null};
  const take=(b,x)=>{const a=C.actionCost(x.action),e=C.ENERGY[x.action]??0;if(a>b.left||e>b.energy)return false;b.left-=a;b.energy=Math.min(100,b.energy-e);return true;};
  const rows=p.queue.map(x=>({...x,actions:x.action?C.actionCost(x.action):0,energy:x.action?-(C.ENERGY[x.action]??0):0,cost:x.action?Nx.cost(state,x.action):'Free',gone:gone(state,x,open)}));
  for(const r of rows){if(r.gone){r.when='gone';continue;}if(!r.action||take(now,r))r.when='now';}
  next.energy=Math.min(100,now.energy+back);
  for(const r of rows)if(!r.when)r.when=take(next,r)?'next':'later';
  // Why it can't be started this minute, if it can't. Something later in the plan (a rest) may fix it.
  for(const r of rows)if(r.when!=='gone')r.why=!r.action?null:C.blocked(state,r.action,r.song??undefined)??(r.action==='record'&&r.song==null&&!state.songs.some(s=>s.status==='written')?'Write it first.':null);
  const planned=rows.filter(r=>r.when==='now').reduce((n,r)=>n+r.actions,0),used=C.ACTIONS_PER_WEEK-state.actionsLeft;
  return {items:rows,used,ahead:planned,planned:used+planned,left:now.left,energy:Math.round(now.energy),next:{planned:C.ACTIONS_PER_WEEK-next.left,energy:Math.round(next.energy)},done:p.done,auto:p.auto,out:state.actionsLeft<=0};
}
// The next thing to start: the first of the plan you can do now, else the best suggestion you can do now, else rest or the end of the week.
export function next(state){
  if(state.ended)return null;
  const v=view(state),q=v.items.find(x=>x.when!=='gone'&&!x.why);if(q)return {...q,planned:true};
  if(!state.actionsLeft)return {id:'end',goal:C.lastWeek(state)?'End the month':'End the week',action:'end',go:'end',cost:Nx.cost(state,'end')};
  const list=suggestions(state),x=list.find(x=>!x.info&&(!x.action||!C.blocked(state,x.action,x.song)));
  if(x)return {...x,cost:x.action?Nx.cost(state,x.action):'Free'};
  return C.blocked(state,'rest')?{id:'end',goal:'End the week',action:'end',go:'end',cost:Nx.cost(state,'end')}:{...REST,cost:Nx.cost(state,'rest')};
}
// The object in the room that goes with a place, for the arrow over it.
export function spot(go){
  const k=String(go??'').split(':')[0];
  return {write:'notebook',beats:'laptop',record:'mic',release:'laptop',rollout:'laptop',campaign:'laptop',album:'laptop',career:'laptop',history:'laptop',team:'laptop',house:'laptop',holdings:'laptop',living:'exit',disputes:'laptop',money:'laptop',
    rest:'bed',venue:'exit',tour:'exit',media:'exit',sponsors:'exit',compare:'exit',offer:'exit',interview:'phone',meeting:'phone',phone:'phone'}[k]??null;
}
