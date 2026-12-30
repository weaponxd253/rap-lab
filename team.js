// The people who work for you (docs/team.md): ten seats, what each one is good at, what they cost, and what you let them do.
// A member of staff makes something you already do go better, brings you ideas, and does the tasks you've approved.
// Every task has three settings: 'off', 'ask' (they bring it to you, you say yes) and 'do' (they do it and write it down).
// Nothing is ever done that you didn't approve, and everything they did is in team.done.
// Pure rules on the career state. Dice are seeded from the person and the week, so nothing here moves the game's own.
import * as C from './career.js';
import * as Books from './finance.js';
import * as Arc from './career-arc.js';
import * as Book from './booking.js';
import * as Camp from './campaigns.js';
import * as Img from './image.js';
import * as K from './contracts.js';
import * as N from './indie.js';
import * as Rel from './release.js';
import * as Rights from './rights.js';
import * as Ind from './industry.js';
import * as I from './interview.js';
import {label} from './labels.js';
import {seeded} from './beats.js';
import {level} from './difficulty.js';
import * as Roll from './rollout.js';
import * as Merch from './merch.js';
import * as Spon from './sponsors.js';

const round=Math.round,clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const cash=n=>`$${round(n).toLocaleString('en-US')}`;
const luck=(state,text)=>seeded(`team:${state.artistId??''}:${text}`)();
const steps=n=>n>=5000?round(n/500)*500:round(n/50)*50;

// ---------- what makes somebody good ----------
export const RATINGS={experience:'Experience',negotiation:'Negotiation',connections:'Connections',reliability:'Reliability',loyalty:'Loyalty',judgment:'Money sense',reputation:'Reputation'};
// You only find out whether somebody is reliable and loyal by working with them.
export const LEARN=3,HIDDEN=['reliability','loyalty'];
const R=(experience,negotiation,connections,reliability,loyalty,judgment,reputation)=>({experience,negotiation,connections,reliability,loyalty,judgment,reputation});

// ---------- the seats ----------
// from: the fans at which this kind of person will work for you. pay: a month, for somebody decent and an artist under 100K fans.
// commission: a share of what they bring in instead. weights: which ratings decide how well they do it.
export const ROLES={
  manager:{label:'Artist manager',art:'manager',from:3000,does:'Runs the business side: bigger rooms, better prices, and the routine while you skip ahead.'},
  attorney:{label:'Entertainment attorney',art:'attorney',from:8000,pay:700,weights:{negotiation:.5,judgment:.3,experience:.2},does:'Reads every contract without a bill each time, and sits next to you when you negotiate.'},
  booking:{label:'Booking agent',art:'booking-agent',from:2000,commission:.1,weights:{connections:.5,negotiation:.3,reputation:.2},does:'Promoters take the call. Better money on booked dates and more of them.'},
  publicist:{label:'Publicist',art:'publicist',from:10000,pay:700,weights:{connections:.4,reputation:.4,experience:.2},does:'Bad news fades faster and the public hears your side.'},
  business:{label:'Business manager',art:'business-manager',from:10000,pay:600,weights:{judgment:.6,experience:.4},does:'Watches where the money goes, and claims more against tax.'},
  anr:{label:'A&R representative',art:'a-and-r',from:15000,pay:600,weights:{connections:.4,judgment:.3,reputation:.3},does:'Knows who needs a song. More requests, better splits, better prices when you write for others.'},
  assistant:{label:'Personal assistant',art:'assistant',from:2000,pay:350,weights:{reliability:.7,experience:.3},does:'Takes the errands. You recover more each week and work wears you down less.'},
  tour:{label:'Tour manager',art:'tour-manager',from:8000,pay:500,weights:{reliability:.5,experience:.5},does:'On every tour without a day rate. Less goes wrong and the road takes less out of you.'},
  marketing:{label:'Marketing director',art:'marketing-director',from:20000,pay:800,weights:{experience:.4,judgment:.3,connections:.3},does:'Campaigns cost less and reach more people.'},
  creative:{label:'Creative director',art:'creative-director',from:20000,pay:650,weights:{experience:.5,reputation:.3,judgment:.2},does:'Covers cost less and land harder, and people tire of you more slowly.'}
};
// The people with a name in the business. fans: when they'd consider you.
export const PEOPLE=[
  {id:'andrea-wells',role:'attorney',name:K.LAWYER.name,portraits:K.LAWYER.portraits,fans:8000,r:R(85,78,65,92,75,88,86),line:'Thorough, careful and never late. She\'d rather lose a deal than sign a bad one.'},
  {id:'clifton-hargrove',role:'attorney',name:'Clifton Hargrove',portraits:'assets/staff/staff-04/portraits.webp',fans:60000,r:R(96,94,88,72,55,74,92),line:'Forty years across the table from every label there is. He pushes hard and charges for it.'},
  {id:'nico-santoro',role:'booking',name:'Nico Santoro',portraits:'assets/staff/staff-02/portraits.webp',fans:15000,r:R(74,86,92,58,60,62,78),line:'Knows every promoter by first name. Not always on time.'},
  {id:'simone-fontaine',role:'publicist',name:'Simone Fontaine',portraits:'assets/staff/staff-03/portraits.webp',fans:40000,r:R(82,70,93,84,70,66,90),line:'Editors pick up when she calls. She has talked bigger names out of worse trouble.'},
  {id:'yvette-coles',role:'business',name:'Yvette Coles',portraits:'assets/staff/staff-01/portraits.webp',fans:40000,r:R(88,76,60,95,82,96,84),line:'Every receipt, every month. She will ask you about the hotel in June.'},
  {id:'camila-torres',role:'marketing',name:'Camila Torres',portraits:'assets/staff/staff-06/portraits.webp',fans:80000,r:R(84,72,86,80,58,78,85),line:'She has sold harder records than yours. Ambitious, and she knows what she\'s worth.'},
  {id:'daniel-seo',role:'creative',name:'Daniel Seo',portraits:'assets/staff/staff-05/portraits.webp',fans:80000,r:R(86,60,74,70,72,58,93),line:'You\'ve seen his covers. He says no to most people.'}
];
// The two managers live where they always did (indie.js, politics.js). This is only how they read on the page.
export const MANAGERS={
  'julian-hale':{r:R(78,70,72,90,84,82,76),line:'Does what he says for what he says.'},
  'ray-voss':{r:R(84,90,92,62,30,64,70),line:'Bigger rooms, bigger talk. Read the statements.'}
};
const FIRST=['Alex','Jordan','Casey','Morgan','Robin','Sam','Taylor','Jamie','Drew','Kim','Lee','Pat','Quinn','Reese','Terry','Val'];
const LAST=['Abbott','Barros','Chandler','Dunn','Ellery','Fisk','Greer','Holloway','Iverson','Keane','Lomax','Mercado','Nolan','Okoro','Pruitt','Rowe','Sandoval','Tate','Whitlock','Yates'];

// ---------- the state ----------
export function ensure(state){return state.team??={version:1,staff:{},left:{},no:{},done:[]};}
// Whoever is in the seat. The manager's seat is state.manager.
export const on=(state,role)=>state.team?.staff?.[role]??null;
export const known=(state,m)=>state.month-(m.since??state.month)>=LEARN;
// How well they do it, 0–1. Somebody who has stopped caring does it worse.
export function power(state,role){
  const m=on(state,role);if(!m)return 0;
  return clamp(Object.entries(ROLES[role].weights).reduce((n,[k,w])=>n+w*m.r[k],0)/100*(.6+.4*Math.min(1,m.loyalty/60)),0,1);
}

// ---------- hiring ----------
// What they'd expect today: better people cost more, and a bigger artist is a bigger job.
export function expects(state,role,r){
  const p=ROLES[role].pay;if(!p)return 0;const good=(r.experience+r.reputation+r.negotiation)/300;
  return Math.max(100,steps(p*(.35+1.3*good)*C.stature(state)**.85*level(state).cost));
}
// Who is around for a seat this half-year: the name, and two people nobody has heard of.
export function candidates(state,role){
  const t=ensure(state),half=Math.floor(state.month/6),out=[];
  for(const p of PEOPLE.filter(p=>p.role===role))out.push({...p,known:true,blocked:state.fans<p.fans?`Works with artists over ${p.fans.toLocaleString('en-US')} fans.`:t.left[p.id]!=null&&state.month-t.left[p.id]<24?'Not ready to work with you again.':null});
  for(const [i,mid]of [[0,44],[1,60]]){
    const r=seeded(`cand:${state.artistId??''}:${role}:${half}:${i}`),n=()=>round(clamp(mid+(r()-.5)*44,20,86)),id=`${role}:${half}:${i}`;
    out.push({id,role,name:`${FIRST[Math.floor(r()*FIRST.length/2)+i*FIRST.length/2]} ${LAST[Math.floor(r()*LAST.length)]}`,portraits:null,r:R(n(),n(),n(),n(),n(),n(),n()),line:i?'Has done this for a few years. Wants a bigger name on the list.':'New to it, and cheap.',blocked:t.left[id]!=null?'Not ready to work with you again.':null});
  }
  return out.map(p=>({...p,pay:expects(state,role,p.r),commission:ROLES[role].commission??0}));
}
export function hireBlocked(state,role,id=null){
  if(role==='manager')return 'Managers find you.';
  if(on(state,role))return 'That seat is taken.';
  if(state.fans<ROLES[role].from)return `Nobody good will take this job until you have ${ROLES[role].from.toLocaleString('en-US')} fans.`;
  if(id){const p=candidates(state,role).find(x=>x.id===id);if(!p)return 'They took another job.';if(p.blocked)return p.blocked;if(state.cash<p.pay*2)return `Have two months' pay in the bank first: ${cash(p.pay*2)}.`;}
  return C.blocked(state,'negotiate');
}
export function hire(state,role,id){
  const why=hireBlocked(state,role,id);if(why)throw new Error(why);
  const p=candidates(state,role).find(x=>x.id===id);C.spend(state,'negotiate');
  const m=ensure(state).staff[role]={id,role,name:p.name,portraits:p.portraits,r:{...p.r},line:p.line,since:state.month,pay:p.pay,commission:p.commission,raised:state.month,loyalty:round(35+p.r.loyalty*.35),earned:0,tasks:{},limits:{},ask:null,behind:0};
  for(const x of tasksOf(role))m.tasks[x.id]=x.start??'ask';
  if(Ind.person(id))Ind.change(state,id,{trust:4,loyalty:6},'You put them on the payroll.');
  C.addLog(state,`${p.name} is your ${ROLES[role].label.toLowerCase()} now. ${p.commission?`They take ${round(p.commission*100)}% of the dates they book.`:`${cash(p.pay)} a month.`}`,'good');return m;
}
function goodbye(state,role){const t=ensure(state),m=t.staff[role];delete t.staff[role];t.left[m.id]=state.month;return m;}
// Gone at once, without the last month: they left, or you had a reason (disputes.js).
export const sack=(state,role)=>goodbye(state,role);
// Letting somebody go costs a month's pay.
export function letGo(state,role){
  if(role==='manager'){N.fire(state);return;}
  const m=on(state,role);if(!m)throw new Error('Nobody has that job.');goodbye(state,role);
  if(m.pay)Books.post(state,-m.pay,'team',`${m.name}, a last month`);
  if(Ind.person(m.id))Ind.change(state,m.id,{trust:-6,loyalty:-8,resentment:6},'You let them go.');
  C.addLog(state,`You let ${m.name} go${m.pay?`, with a month's pay (${cash(m.pay)})`:''}.`,'info');
}

// ---------- what they can do for you ----------
// find: the next thing worth doing, or null: {key, title, why, go}. go does it and returns what to write down.
const recorded=state=>state.songs.filter(s=>['recorded','scheduled'].includes(s.status)&&s.type!=='diss').sort((a,b)=>(b.status==='scheduled')-(a.status==='scheduled')||b.quality-a.quality);
const TASKS=[
  {id:'read',role:'attorney',label:'Read contracts you sit down with',start:'do',find:state=>{
    const o=(state.labels?.offers??[]).find(x=>x.neg&&!x.neg.lawyer);if(!o)return null;const n=label(o.label).short;
    return {key:`read:${o.id}`,title:`Read ${n}'s contract`,why:'It costs nothing: that\'s what the retainer is for.',go:()=>{K.staffReads(state,o.id,reader(state));return `Read ${n}'s contract`;}};}},
  {id:'dates',role:'booking',label:'Take good dates',limit:{label:'Least a night should pay',options:[[0,'Anything fair'],[1000,'$1,000'],[10000,'$10,000'],[50000,'$50,000']],start:0},find:(state,m)=>{
    // Two dates ahead is enough for anybody, and none while you're running on empty.
    if(Book.upcoming(state).length>=2||Arc.conditions(state).some(c=>c.id==='burnout'))return null;
    const worth=o=>o.kind==='headline'?Book.expectedDoor(o):o.fee??0,min=m.limits.dates??0;
    const o=Book.openOffers(state).filter(o=>!Book.acceptBlocked(state,o.id)&&(o.kind==='private'?Book.privatesThisYear(state)<Book.PRIVATE_LIMIT:true)&&(o.kind==='headline'?worth(o)>o.hire*.1:true)&&(o.fee==null&&o.kind!=='headline'?min===0:worth(o)>=min)).sort((a,b)=>worth(b)-worth(a))[0];
    return o?{key:`dates:${o.id}`,title:`Take the date: ${Book.title(state,o)}`,why:`${worth(o)?`About ${cash(worth(o))} for you, `:''}${Book.when(state,o.week)}.`,go:()=>{Book.accept(state,o.id);return `Took the date: ${Book.title(state,o)}`;}}:null;}},
  {id:'statement',role:'publicist',label:'Put out a statement when things get ugly',find:state=>{
    if(Img.apologyBlocked(state)||Img.ensure(state).controversy<40)return null;
    return {key:`statement:${state.month}`,title:'Put out a statement',why:'The talk is bad enough to turn into a backlash. A statement costs a little respect.',go:()=>{Img.apologize(state,n=>C.changeRespect(state,n));return 'Put out a statement';}};}},
  {id:'books',role:'business',label:'Go through the books',find:state=>{
    const n=Arc.ensure(state).leak;if(n<.05)return null;
    return {key:`books:${state.month}`,title:'Go through the books',why:`About ${round(n*100)}% of what comes in is slipping away. It won't cost you an action.`,go:()=>{Arc.ensure(state).leak=0;return `Closed a ${round(n*100)}% leak in your spending`;}};}},
  {id:'loans',role:'business',label:'Pay off loans early',find:state=>{
    const l=Books.ensure(state).loans.find(x=>state.cash>x.left*3);
    return l?{key:`loans:${l.id}`,title:'Pay off a loan',why:`${cash(l.left)} clears it, and you stop paying interest.`,go:()=>{Books.repay(state,l.id);return `Paid off a loan: ${cash(l.left)}`;}}:null;}},
  {id:'requests',role:'anr',label:'Say yes to films, TV and samples',limit:{label:'Least your part should be',options:[[0,'Any amount'],[5000,'$5,000'],[25000,'$25,000'],[100000,'$100,000']],start:0},find:(state,m)=>{
    // Commercials and people you're fighting with are always your call.
    const q=Rights.ensure(state).requests.find(q=>q.medium!=='ad'&&!(q.type==='sample'&&Rights.beefing(state,q.artistId))&&Rights.cutOf(state,q)>=(m.limits.requests??0));if(!q)return null;const s=state.songs.find(x=>x.id===q.songId);
    return {key:`requests:${q.id}`,title:`Say yes to ${q.type==='sample'?q.who:`"${q.who}"`}`,why:`${cash(Rights.cutOf(state,q))} for you, for "${s.title}".`,go:()=>{Rights.answer(state,q.id,'yes');return `Said yes to ${q.type==='sample'?q.who:`"${q.who}"`} for "${s.title}"`;}};}},
  {id:'rest',role:'assistant',label:'Use spare actions to rest you',start:'do',choices:['off','do'],find:state=>state.energy>=70||C.blocked(state,'rest')?null:{key:`rest:${C.weekIndex(state)}`,title:'Clear your evening',why:'You\'re tired and there\'s time left this week.',go:()=>{let n=0;while(state.energy<70&&!C.blocked(state,'rest')){C.rest(state);n++;}return `Cleared your calendar: rested ${n===1?'once':`${n} times`}`;}}},
  {id:'campaign',role:'marketing',label:'Book a campaign for the next release',limit:{label:'Most to spend',options:[[.03,'3% of your cash'],[.08,'8% of your cash'],[.15,'15% of your cash']],start:.08},find:(state,m)=>{
    if(!Camp.independent(state)||state.campaign)return null;const s=recorded(state)[0];if(!s)return null;
    // Somebody with less money sense spends more than you said.
    const max=state.cash*(m.limits.campaign??.08)*(1+Math.max(0,60-m.r.judgment)/150),p=plan(state,s,max);if(!p)return null;
    return {key:`campaign:${s.id}`,title:`Book a campaign for "${s.title}"`,why:`${p.channels.map(c=>Camp.CHANNELS[c].label).join(', ')}: ${cash(p.cost)}. About ${round(Camp.pushFor(state,s,p.channels,p.level)*100)}% more new listeners.`,go:()=>{Camp.book(state,p.channels,p.level);return `Booked a campaign for your next release: ${cash(p.cost)}`;}};}},
  {id:'rollout',role:'marketing',label:'Fill empty weeks of a rollout',limit:{label:'Most to spend on one week',options:[[.02,'2% of your cash'],[.05,'5% of your cash'],[.1,'10% of your cash']],start:.05},find:(state,m)=>{
    const w=Roll.empty(state)[0];if(w==null)return null;const s=Roll.fill(state,w,state.cash*(m.limits.rollout??.05)*(1+Math.max(0,60-m.r.judgment)/150));if(!s)return null;
    return {key:`rollout:${state.rollout.start}:${w}`,title:`${Roll.name(state,s.id)} in week ${w+1} of the rollout`,why:`Nothing is planned that week. ${cash(Roll.price(state,s.id))}.`,go:()=>{Roll.add(state,s);return `Added to the rollout: ${Roll.name(state,s.id).toLowerCase()}`;}};}},
  {id:'restock',role:'marketing',label:'Order more of what\'s selling',limit:{label:'Most to spend on one order',options:[[.02,'2% of your cash'],[.05,'5% of your cash'],[.1,'10% of your cash']],start:.05},find:(state,m)=>{
    const x=state.merch?.lines.length?Merch.low(state):null;if(!x)return null;const max=state.cash*(m.limits.restock??.05)*(1+Math.max(0,60-m.r.judgment)/150),run=Merch.RUNS.filter(r=>r<=x.n*3&&Merch.again(state,x.l.id,r)<=max).at(-1);if(!run||Merch.againBlocked(state,x.l.id,run))return null;
    return {key:`restock:${x.l.id}:${state.month}`,title:`Order ${run.toLocaleString('en-US')} more: ${x.l.title}`,why:`${cash(Merch.again(state,x.l.id,run))}. There are ${x.l.left.toLocaleString('en-US')} left and about ${round(x.n).toLocaleString('en-US')} sell in a month.`,go:()=>{Merch.reorder(state,x.l.id,run);return `Ordered ${run.toLocaleString('en-US')} more: ${x.l.title}`;}};}},
  {id:'sponsor',role:'business',label:'Take sponsors that suit you',limit:{label:'Least it should pay a month',options:[[0,'Any amount'],[5000,'$5,000'],[25000,'$25,000'],[100000,'$100,000']],start:0},find:(state,m)=>{
    // They get you the money first, if they can. Two at a time leaves you room to say yes yourself.
    const s=Spon.ensure(state);if(s.deals.length>=2)return null;const o=s.offers.filter(o=>o.score>=Spon.SUITS&&!Spon.signBlocked(state,o.id)&&Spon.offerPay(state,o)>=(m.limits.sponsor??0)).sort((a,b)=>Spon.offerPay(state,b)-Spon.offerPay(state,a))[0];if(!o)return null;const n=Spon.sponsor(o.id).name;
    return {key:`sponsor:${o.id}:${o.month}`,title:`Sign with ${n}`,why:`About ${cash(Spon.offerPay(state,o))} a month for ${o.months} months. You\'ll still have to turn up.`,go:()=>{Spon.sign(state,o.id);return `Signed with ${n}`;}};}},
  {id:'cover',role:'creative',label:'Get a real cover made for announced songs',find:state=>{
    const s=state.songs.find(x=>x.status==='scheduled'&&x.prep&&x.prep.cover?.kind!=='commissioned'),n=Rel.commissionCost(state);if(!s||state.cash<n*3)return null;
    return {key:`cover:${s.id}`,title:`Commission a cover for "${s.title}"`,why:`${cash(n)}. People notice.`,go:()=>{Books.post(state,-n,'marketing',`Cover for "${s.title}"`);s.prep.cover=Rel.commissioned(s);return `Commissioned the cover for "${s.title}": ${cash(n)}`;}};}}
];
export const tasksOf=role=>TASKS.filter(t=>t.role===role);
export const MODES={off:'Off',ask:'Ask me',do:'Do it'};
export const choices=t=>t.choices??['off','ask','do'];
export function setTask(state,role,id,mode){const m=on(state,role),t=tasksOf(role).find(x=>x.id===id);if(!m||!t||!choices(t).includes(mode))throw new Error('Pick a setting.');m.tasks[id]=mode;}
export function setLimit(state,role,id,v){const m=on(state,role),t=tasksOf(role).find(x=>x.id===id);if(!m||!t?.limit?.options.some(([x])=>x===v))throw new Error('Pick a limit.');m.limits[id]=v;}
// The two channels that suit a song best for the money, as much of them as the budget buys.
function plan(state,s,max){
  const best=Camp.available(state).sort((a,b)=>Camp.pushFor(state,s,[b])/Camp.channelCost(state,b)-Camp.pushFor(state,s,[a])/Camp.channelCost(state,a));
  for(const [n,level]of [[2,'heavy'],[2,'standard'],[1,'standard'],[2,'light'],[1,'light']]){const channels=best.slice(0,n),cost=Camp.cost(state,channels,level);if(channels.length===n&&cost<=max&&!Camp.blocked(state,channels,level))return {channels,level,cost};}
  return null;
}
// How your own attorney reads a contract (contracts.js).
export function reader(state){const m=on(state,'attorney');return m?{id:'staff',name:m.name,short:m.name,portraits:m.portraits,finds:clamp(.5+.55*m.r.judgment/100,0,1),odds:round(12*power(state,'attorney'))/100,room:true}:null;}

// Ideas only you can act on. go: where in the game to do it.
export function advice(state){
  const out=[],add=(role,key,title,why,go)=>{if(role==='manager'?state.manager:on(state,role))out.push({role,key,title,why,go});};
  const worst=Arc.conditions(state).find(c=>c.at==='now'&&!['bet','failed'].includes(c.id));
  if(worst)add('manager',`now:${worst.id}`,worst.label,worst.todo,{panel:'laptop',tab:'stats'});
  const r=Rights.ensure(state);
  if(!r.publisher&&!Rights.PUBLISHERS[0].need({songs:state.songs.filter(s=>s.status==='released').length}))add('business','publisher','Let somebody collect your publishing',`Alone you find about ${round(Rights.alone(state)*100)}% of it. An administrator finds all of it for 15%.`,{panel:'rights',page:'publishing'});
  const tax=Books.ensure(state).tax.bills.find(b=>!b.plan&&b.account==='personal'&&b.left>state.cash*.6);
  if(tax)add('business',`tax:${tax.id}`,'Your tax bill is close to everything you have',`${cash(tax.left)} is due. Spread it over a year, or hold off spending.`,{panel:'laptop',tab:'money'});
  const top=state.songs.filter(s=>s.status==='recorded'&&s.type!=='diss').sort((a,b)=>b.quality-a.quality)[0];
  if(top&&top.quality>=75)add('anr',`best:${top.id}`,`"${top.title}" is the best thing you haven't put out`,`Quality ${top.quality}. Lead with it.`,{panel:'laptop',tab:'music'});
  const spare=state.songs.find(s=>s.status==='written'&&s.pen>=.6&&state.month-(s.writtenMonth??state.month)>=6&&!Rights.placeBlocked(state,s));
  if(spare)add('anr',`spare:${spare.id}`,`Give "${spare.title}" to somebody else`,'You wrote it months ago. Somebody would pay for it, and you keep half.',{panel:'rights',page:'write'});
  const free=I.OUTLETS.filter(o=>!I.outletBlocked(state,o.id));
  if(free.length&&Math.max(-99,...Object.values(state.media?.last??{}))<state.month-3)add('publicist',`talk:${Math.floor(state.month/3)}`,'Go and talk to somebody','You haven\'t done an interview in months, and people want to hear from you.',{panel:'media'});
  if(Arc.ensure(state).fatigue>=Arc.WATCH.fatigue)add('creative',`tired:${Math.floor(state.month/6)}`,'Change how the next one looks and sounds','The last few records feel like the same record.',{panel:'laptop',tab:'identity'});
  const q=Arc.market(state).factor;
  if(q<=.94&&top)add('marketing',`hold:${Math.floor(state.month/3)}`,'Hold the big release a few weeks','It\'s a slow quarter for everybody. It will reach more people in the next one.',null);
  if(state.tour?.status==='road'&&state.tour.stamina<35)add('tour',`worn:${state.month}`,'You\'re worn out','Better beds, or a rest day on the next tour. Let the small dates go by.',{panel:'tour'});
  return out.filter(x=>!hidden(state,x.key));
}
const hidden=(state,key)=>state.month-(ensure(state).no[key]??-99)<4;
// What they're bringing you to say yes to.
export function proposals(state){
  const out=[];
  for(const [role,m]of Object.entries(ensure(state).staff))for(const t of tasksOf(role)){if(m.tasks[t.id]!=='ask')continue;const p=t.find(state,m);if(p&&!hidden(state,p.key))out.push({...p,role,task:t.id,name:m.name});}
  return out;
}
export function approve(state,key){
  const p=proposals(state).find(x=>x.key===key);if(!p)throw new Error('That\'s no longer on the table.');
  const what=p.go(),m=on(state,p.role);write(state,m,what,true);m.loyalty=clamp(m.loyalty+.5);return what;
}
export function dismiss(state,key){ensure(state).no[key]=state.month;}
function write(state,m,text,asked=false){const t=ensure(state);t.done.unshift({month:state.month,week:state.week??0,role:m.role,name:m.name,text,asked});t.done.length=Math.min(t.done.length,60);}

// ---------- the week ----------
// The approved work. Somebody unreliable lets a week slip now and then; it's written down too.
export function weekly(state){
  const t=ensure(state),done=[];if(state.ended)return done;
  for(const [role,m]of Object.entries(t.staff))for(const x of tasksOf(role)){
    if(m.tasks[x.id]!=='do')continue;const p=x.find(state,m);if(!p)continue;
    if(luck(state,`slip:${m.id}:${x.id}:${C.weekIndex(state)}`)<(100-m.r.reliability)/300){if(x.id!=='rest')write(state,m,`Didn't get to it this week: ${p.title}`);continue;}
    try{const text=p.go();write(state,m,text);done.push({role,text});}catch{/* it fell through between finding it and doing it */}
  }
  return done;
}

// ---------- the month ----------
export function wages(state){return Object.values(ensure(state).staff).reduce((n,m)=>n+m.pay,0);}
export const RAISE=1.35,NOTICE=2;
export function monthly(state){
  const t=ensure(state);if(state.ended)return;
  for(const k of Object.keys(t.no))if(state.month-t.no[k]>=4)delete t.no[k];
  for(const [role,m]of Object.entries(t.staff)){
    if(m.pay){
      if(state.cash>=m.pay){Books.post(state,-m.pay,'team',`${m.name}, ${ROLES[role].label.toLowerCase()}`,{key:`team:${role}:${m.id}:${state.month}`});m.earned+=m.pay;m.behind=0;m.loyalty=clamp(m.loyalty+(m.loyalty<m.r.loyalty?.6:-.2));}
      else{m.behind++;m.loyalty=clamp(m.loyalty-15);C.addLog(state,`You couldn't pay ${m.name} this month.`,'bad');}
      // The job grew with you. Once a year they say so.
      const want=expects(state,role,m.r);
      if(m.ask&&m.ask.by<=state.month){m.ask=null;m.raised=state.month;m.loyalty=clamp(m.loyalty-15);C.addLog(state,`${m.name} asked for a raise and never got an answer.`,'bad');}
      else if(!m.ask&&want>=m.pay*RAISE&&state.month-m.raised>=12){m.ask={want,by:state.month+NOTICE};C.addLog(state,`${m.name} wants ${cash(want)} a month. The job is bigger than it was.`,'info');}
      else if(want>=m.pay*RAISE)m.loyalty=clamp(m.loyalty-.4);
    }else m.loyalty=clamp(m.loyalty+(m.loyalty<m.r.loyalty?.4:-.2));
    if(m.behind>=2||(m.loyalty<20&&luck(state,`quit:${m.id}:${state.month}`)<.3)){goodbye(state,role);C.addLog(state,m.behind>=2?`${m.name} quit. Two months without pay is enough.`:`${m.name} quit. They found somebody who listens.`,'bad');}
  }
  // What being looked after is worth, month by month.
  const pr=power(state,'publicist'),img=pr?Img.ensure(state):null;if(img){img.controversy=round(img.controversy*(1-.25*pr)*10)/10;if(img.sentiment<25)img.sentiment=round((img.sentiment+pr)*10)/10;}
  const cr=power(state,'creative');if(cr){const a=Arc.ensure(state);a.fatigue=clamp(a.fatigue-1.5*cr);}
}
// A raise: yes, meet in the middle, or no.
export function answerRaise(state,role,choice){
  const m=on(state,role);if(!m?.ask)throw new Error('They aren\'t asking.');const {want}=m.ask;let line;
  if(choice==='yes'){m.pay=want;m.loyalty=clamp(m.loyalty+12);line=`${m.name} is happy. ${cash(want)} a month.`;}
  else if(choice==='half'){
    m.pay=steps((m.pay+want)/2);const ok=luck(state,`raise:${m.id}:${m.raised}`)<clamp(.45+m.loyalty/200+.2*C.bizSkill(state),.2,.95);m.loyalty=clamp(m.loyalty+(ok?3:-8));line=ok?`${m.name} takes it. ${cash(m.pay)} a month.`:`${m.name} takes it, and isn't thrilled. ${cash(m.pay)} a month.`;}
  else if(choice==='no'){m.loyalty=clamp(m.loyalty-14);line=`${m.name} nods and leaves the room.`;}
  else throw new Error('Yes, half or no.');
  m.ask=null;m.raised=state.month;C.addLog(state,line,'info');return line;
}
export const asking=state=>Object.values(ensure(state).staff).filter(m=>m.ask);
export const mood=m=>m.loyalty>=70?'Would follow you anywhere':m.loyalty>=50?'Happy here':m.loyalty>=35?'Getting on with it':m.loyalty>=20?'Looking around':'Halfway out of the door';

// ---------- what they change elsewhere ----------
// The agent's share of a date they had a hand in.
export function commission(state,fee){const m=on(state,'booking');if(!m||!(fee>0))return 0;const n=round(fee*m.commission);m.earned+=n;return n;}
export const recovery=state=>round(8*power(state,'assistant'));    // extra energy back each week
export const load=state=>1-.2*power(state,'assistant');            // how much of the work you feel
export const roadEase=state=>round(3*power(state,'tour'));         // stamina a date doesn't take
