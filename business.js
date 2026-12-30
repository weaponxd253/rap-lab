// What's open between you and the business, and what the business says about you (phase 7.6 slice 10, section 17H).
// Pure reads over the state; the HUD, the open-business panel, the Career tab and the month report draw them.
import * as Writers from './writers.js';
import * as Ind from './industry.js';
import * as L from './labels.js';
import * as R from './rivals.js';
import * as Pol from './politics.js';
import * as Moves from './moves.js';
import * as Lev from './leverage.js';
import * as Rights from './rights.js';
import * as Team from './team.js';
import * as Roll from './rollout.js';
import * as Spon from './sponsors.js';
import * as House from './house.js';
import * as Hold from './holdings.js';
import * as Living from './living.js';
import * as Shops from './shops.js';
import * as Fashion from './fashion.js';
import * as Disputes from './disputes.js';
import * as Scandal from './scandal.js';
import * as Pen from './pen.js';

const round=Math.round;
const cash=n=>`$${round(n).toLocaleString('en-US')}`;
const short=id=>Ind.person(id)?.short??R.rival(id)?.name??id;
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
// The cut pieces of the 7.6 atlases.
export const icon={
  doc:n=>`assets/ui/docs/${n}.webp`,power:n=>`assets/ui/power/${n}.webp`,kind:n=>`assets/ui/industry/${n}.webp`,
  mark:n=>`assets/ui/marks/${n}.webp`,rel:n=>`assets/ui/rel/${n}.webp`
};

// ---------- open business ----------
// Each item: {id, title, detail, icon, urgent, go:{thread}|{panel}}. Most urgent first.
export function open(state){
  const out=[],add=(x)=>out.push(x),d=state.deal,m=state.month;
  // An event waiting for your answer.
  const ev=Pol.pending(state);
  if(ev)add({id:`event:${ev.id}`,title:`${short(ev.from)}: ${ev.title}`,detail:ev.weeksLeft<=1?'Answer this week, or they decide for you.':`Answer within ${plural(ev.weeksLeft,'week')}.`,
    icon:icon.mark('pending'),urgent:ev.weeksLeft<=1,go:{thread:ev.thread}});
  // A label meeting.
  if(d?.meeting){const left=d.meeting.expires-m;add({id:'meeting',title:`Meeting at ${L.label(d.label).short}`,detail:`${L.execOf(state,d.label).name} wants to see you${left<=1?' this month':` within ${plural(left,'month')}`}.`,
    icon:icon.kind('executive'),urgent:left<=1,go:{panel:'meeting'}});}
  {const x=Scandal.current(state);if(x&&!x.answer){const left=Scandal.ANSWER-(m-x.month);add({id:`scandal:${x.id}`,title:`${Scandal.KINDS[x.kind].title}: "${x.title}"`,detail:left<=1?'Answer this month, or your silence does.':'Answer within two months.',icon:icon.doc('warning'),urgent:left<=1,go:{panel:'scandal'}});}}
  // Songs you owe other people, and who else is asking.
  for(const j of state.pen?.jobs??[]){const left=Pen.left(state,j);add({id:`pen:${j.id}`,title:`A song for ${j.name}`,detail:left<0?'It\'s late. They won\'t wait much longer.':left===0?'It\'s due this week.':`Due in ${left===1?'1 week':`${left} weeks`}.`,icon:'assets/ui/pins/beat-lab.webp',urgent:left<=1,go:{panel:'pen'}});}
  if(state.pen?.offers.length)add({id:'pen-offers',title:state.pen.offers.length===1?`${state.pen.offers[0].name} wants a song from you`:`${state.pen.offers.length} artists want songs from you`,detail:'See what they pay.',icon:'assets/ui/pins/beat-lab.webp',go:{panel:'pen'}});
  // Somebody is asking who wrote a song.
  for(const x of Writers.warnings(state)){const left=2-(m-x.warned);add({id:`secret:${x.h.id}`,title:`Somebody is asking who wrote "${x.song.title}"`,detail:`Settle it${left<=1?' this month':' within two months'}, or it comes out.`,icon:icon.doc('warning'),urgent:left<=1,go:{song:x.song.id}});}
  // Money the label owes you after a statement.
  if(d?.owed>0)add({id:'owed',title:`${L.label(d.label).short} owes you ${cash(d.owed)}`,detail:'The statement came up short. Andrea can audit it.',icon:icon.doc('statement'),go:{panel:'laptop'}});
  // Records the label is holding.
  const held=state.songs.filter(s=>s.held&&s.status==='shelved');
  if(held.length)add({id:'held',title:`${plural(held.length,'record')} held by the label`,detail:held.length===1?`"${held[0].title}" until it's changed or the deal ends.`:'Until they\'re changed or the deal ends.',icon:icon.doc('warning'),go:{panel:'laptop'}});
  // Offers on the table.
  for(const o of state.labels?.offers??[]){const left=o.expires-m;add({id:`offer:${o.id}`,title:`An offer from ${L.label(o.label).short}`,detail:left<=1?'It runs out this month.':`It runs out in ${plural(left,'month')}.`,icon:icon.doc('offer'),urgent:left<=1,go:{panel:'labels'}});}
  // Somebody wants to use a song.
  for(const q of Rights.ensure(state).requests){const s=state.songs.find(x=>x.id===q.songId),left=q.expires-m;
    add({id:`rights:${q.id}`,title:q.type==='sample'?`${q.who} wants to sample "${s.title}"`:`${Rights.asked(q)} wants "${s.title}"`,detail:`${cash(Rights.cutOf(state,q))} for you. ${left<=1?'They need an answer this month.':`They'll wait ${plural(left,'month')}.`}`,icon:`assets/business/rights/${q.type==='sample'?'sample':'sync'}.webp`,urgent:left<=1,go:{panel:'rights',page:'requests'}});}
  // A rollout that's running.
  const ro=Roll.current(state);
  if(ro){const n=Roll.left(state),gap=Roll.empty(state).length;add({id:'rollout',title:`"${ro.title}" comes out ${n<=1?'next week':`in ${n} weeks`}`,detail:Roll.yours(state).length?'This week needs you: a show or an interview.':gap?`${plural(gap,'week')} with nothing planned.`:'Every week has something in it.',icon:'assets/business/campaigns/announce-icon.webp',urgent:!!Roll.yours(state).length,go:{panel:'rollout'}});}
  // Your own label: people who want an answer, and records waiting for one.
  for(const x of House.asks(state))add({id:`artist:${x.id}`,title:x.title,detail:x.left<=1?'They want an answer this month.':'They\'ll wait a while for an answer.',icon:`assets/business/${x.kind==='renew'||x.kind==='raise'?'dispute/renegotiation':x.kind==='late'?'dispute/release-delay':'dispute/company-talk'}.webp`,urgent:x.left<=1,go:{panel:'house',page:'overview'}});
  for(const p of House.ready(state))add({id:`project:${p.id}`,title:`"${p.title}" by ${p.name} is finished`,detail:'Hear it, choose how to launch it, or send it back.',icon:'assets/business/label/projects-icon.webp',go:{panel:'house',page:'projects'}});
  // Disputes: who's waiting for you, and what a judge will decide.
  for(const x of Disputes.waitingOnYou(state))add({id:`dispute:${x.id}`,title:x.title,detail:x.left<=1?'They want an answer this month.':'They\'re waiting for you.',icon:x.icon,urgent:x.left<=1,go:{panel:'disputes'}});
  // A home you could lose.
  {const n=Living.risk(state);if(n)add({id:'home',title:'You could lose your home',detail:`${n===1?'One more month':`${n} more months`} in the red and it goes. Bring money in, or move somewhere cheaper.`,icon:'assets/homes/icons/payment.webp',urgent:true,go:'living'});}
  {const e=Fashion.ask(state);if(e)add({id:`fashion:${e.kind}`,title:e.title,detail:e.left<=1?'They want an answer this month.':'It can wait until next month.',icon:'assets/ui/pins/merch.webp',urgent:e.left<=1,go:'wardrobe:image'});}
  if(Shops.orderReady(state))add({id:'chain',title:'Your chain is ready',detail:'Marco Castellan has it at the counter.',icon:'assets/ui/pins/merch.webp',urgent:false,go:'shops:jeweler'});
  // What you own: people who want something from it.
  for(const x of Hold.asks(state))add({id:`holding:${x.id}`,title:x.title,detail:x.left<=1?'They want an answer this month.':'They\'ll wait a while for an answer.',icon:x.icon,urgent:x.left<=1,go:{panel:'holdings'}});
  // Sponsors: what you owe them this month, and who's asking.
  for(const x of Spon.open(state).filter(x=>x.left<=1))add({id:`duty:${x.deal}:${x.n}`,title:`${x.name}: ${Spon.duty(x.k).label.toLowerCase()}`,detail:`${x.left<=0?'Due this month.':'Due next month.'} ${Spon.how(state.sponsors.deals.find(d=>d.id===x.deal),x)}`,icon:'assets/business/money/endorsement.webp',urgent:x.left<=0,go:{panel:'merch'}});
  for(const o of Spon.ensure(state).offers){const left=o.expires-m;add({id:`sponsor:${o.id}`,title:`${Spon.sponsor(o.id).name} wants to work with you`,detail:`About ${cash(Spon.offerPay(state,o))} a month. ${left<=1?'It runs out this month.':`It runs out in ${plural(left,'month')}.`}`,icon:'assets/business/money/endorsement.webp',urgent:left<=1,go:{panel:'merch'}});}
  // Your team: raises to answer, and what they'd like you to say yes to.
  for(const x of Team.asking(state))add({id:`raise:${x.role}`,title:`${x.name} wants a raise`,detail:`${cash(x.ask.want)} a month. It's ${cash(x.pay)} now.`,icon:`assets/business/roles/${Team.ROLES[x.role].art}.webp`,urgent:x.ask.by-m<=1,go:{panel:'team'}});
  const ideas=Team.proposals(state);
  if(ideas.length)add({id:'team',title:ideas.length===1?ideas[0].title:`Your team has ${ideas.length} things for you to approve`,detail:ideas.length===1?`${ideas[0].name}: ${ideas[0].why}`:ideas.map(x=>x.title).slice(0,2).join('. ')+'.',icon:'assets/business/badges/team.webp',go:{panel:'team'}});
  // Curtis's dates and his money.
  const f=Pol.ensure(state).flags;
  if(f.curtisShow)add({id:'curtis-show',title:'Curtis\'s date',detail:`Your next show is his: ${cash(f.curtisShow.fee)} promised.`,icon:icon.doc('settlement'),go:{panel:'exit'}});
  if(f.curtisLate)add({id:'curtis-late',title:`Curtis owes you ${cash(f.curtisLate.fee)}`,detail:'He says next month.',icon:icon.doc('settlement'),go:{thread:'curtis-walker'}});
  // Favours, both ways.
  for(const p of Ind.known(state)){const n=Ind.rel(state,p.id).favours;
    if(n<0)add({id:`owe:${p.id}`,title:`You owe ${p.short} ${n===-1?'a favour':`${-n} favours`}`,detail:p.id==='leon-mercer'?'He\'ll tell you which one when he needs it.':'They\'ll ask.',icon:icon.rel('favour'),go:{thread:p.contact??p.id}});
    else if(n>0)add({id:`owed:${p.id}`,title:`${p.short} owes you ${n===1?'a favour':`${n} favours`}`,detail:'Something to call in.',icon:icon.power('gift'),go:{thread:p.contact??p.id}});}
  if(f.leonClosed!=null)add({id:'leon-closed',title:'Leon\'s doors are closed',detail:'You refused him. Radio may pass on your records until you make peace.',icon:icon.mark('locked'),go:{thread:'leon-mercer'}});
  // Fights on your label.
  const fights=Moves.publicDisputes(state).filter((x,i,all)=>d&&x.label===d.label&&all.findIndex(y=>y.artist===x.artist)===i);
  for(const x of fights)
    add({id:`dispute:${x.artist}`,title:`${short(x.artist)} against ${L.label(x.label).short}`,detail:`Over ${x.issue}.${x.backed==='artist'?' You backed them.':x.backed==='label'?' You sided with the label.':''}`,icon:icon.mark('dispute'),go:{panel:'network'}});
  return out.sort((a,b)=>(b.urgent?1:0)-(a.urgent?1:0));
}

// ---------- what the business says about you ----------
// Trust and respect from the people you know, weighted by their influence; grudges and favours on top.
export const REPUTATIONS=[
  {min:55,word:'Trusted',icon:'protected',line:'Your word is good in this business.'},
  {min:42,word:'Respected',icon:'crown',line:'People take your calls.'},
  {min:26,word:'Unproven',icon:'chess',line:'The business is still making up its mind about you.'},
  {min:14,word:'Difficult',icon:'risk',line:'People are careful around you.'},
  {min:-Infinity,word:'Burned bridges',icon:'rejected',line:'Too many people have a story about you.'}
];
export function reputation(state){
  const known=Ind.known(state);
  if(!known.length)return {word:'Unknown',icon:icon.power('rejected'),line:'Nobody in the business knows your name yet.',says:[],known:0};
  let sum=0,weight=0;const rows=known.map(p=>{const r=Ind.rel(state,p.id),w=Ind.traits(state,p.id).influence/100;const score=r.trust*.6+r.respect*.4-r.resentment*.5;sum+=score*w;weight+=w;return {p,r,score};});
  const score=sum/weight,grudges=rows.filter(x=>x.r.resentment>=30);
  const rep=REPUTATIONS.find(x=>score>=x.min&&!(x.min>=42&&grudges.length>=3));
  const says=[];
  for(const x of [...rows].sort((a,b)=>b.score-a.score).slice(0,2).filter(x=>x.r.trust>=55))says.push({text:`${x.p.short} speaks well of you.`,icon:'handshake'});
  for(const x of grudges.sort((a,b)=>b.r.resentment-a.r.resentment).slice(0,2))says.push({text:`${x.p.short} holds a grudge.`,icon:'broken-handshake'});
  for(const x of rows.filter(x=>x.r.favours<0).slice(0,1))says.push({text:`You owe ${x.p.short} a favour, and people know it.`,icon:'favour'});
  for(const x of rows.filter(x=>x.r.favours>0).slice(0,1))says.push({text:`${x.p.short} owes you one.`,icon:'payment'});
  return {word:rep.word,icon:icon.power(rep.icon),line:rep.line,says,known:known.length,score:round(score)};
}
// Leverage words with a picture (17G).
export const LEVERAGE_ICON={unknown:'rejected','on the rise':'spotlight','in demand':'money','a power':'crown',untouchable:'throne'};
export const leverageIcon=state=>icon.power(LEVERAGE_ICON[Lev.view(state).word.toLowerCase()]??'chess');

// ---------- for the network screen ----------
// What someone does, as a picture from the industry atlas.
const KINDS={'andrea-wells':'lawyer','julian-hale':'manager','ray-voss':'manager','curtis-walker':'promoter','leon-mercer':'radio','theo-banks':'collective',tez:'producer',otis:'producer',metro:'producer'};
export function kindIcon(state,id){
  if(L.LABELS.some(l=>Ind.head(l.id,state)===id))return icon.kind('executive');
  return icon.kind(KINDS[id]??(Ind.orgOf(state,id)?'executive':'deal'));
}
export const MAJORS=['sterling','iron-crown','dynasty-cash','neon'];
export const labelIcon=id=>icon.kind(MAJORS.includes(id)?'major':'indie');
// Marks on a label's card: closed to you, something pending, a fight going on.
export function labelMarks(state,id){
  const r=state.labels?.rel?.[id],out=[];
  if(r?.cooldown>0)out.push({icon:icon.mark('locked'),text:'Not talking to you for now'});
  if(state.labels?.offers?.some(o=>o.label===id)||r&&r.invite!==null&&r.invite!==undefined&&state.deal?.label!==id)out.push({icon:icon.mark('pending'),text:state.labels.offers.some(o=>o.label===id)?'An offer is open':'A showcase invite is open'});
  if(Moves.publicDisputes(state).some(d=>d.label===id))out.push({icon:icon.mark('dispute'),text:'An artist is fighting them'});
  return out;
}
export const labelMoves=(state,id)=>Moves.history(state).filter(h=>h.label===id).slice(0,3);

// ---------- pictures for the business ----------
// Which illustration (assets/scenes/industry) fits each event, move and deal moment.
export const SCENES={
  bypass:'lounge',outselling:'presentation',sound:'bad-news',secret:'lounge',accuses:'radio',producers:'bad-news',mentor:'mentor',trouble:'bad-news',
  feud:'negotiation',passed:'pitch',skim:'statement',bounced:'statement',voss:'pitch',curtis:'lounge',leonOffer:'mentor',leonCalls:'lounge',
  dateTaken:'bad-news',champion:'presentation',feature:'presentation',poachProducer:'pitch',leak:'radio',hits:'bad-news',award:'presentation',
  penman:'presentation',dispute:'radio',radio:'radio',peace:'peace',newboss:'presentation',
  catch:'pitch',brag:'radio',exec:'presentation',sale:'signing',signed:'signing',free:'free',negotiation:'negotiation',lawyer:'lawyer'
};
export const scene=key=>`assets/scenes/industry/${SCENES[key]??'negotiation'}.webp`;
// The business of one month, for the report: the biggest moment first. [{key,text,image}]
export function month(state,monthN){
  const out=[];
  const signed=state.deal&&state.deal.signed===monthN?state.deal:null;
  if(signed)out.push({key:'signed',text:`You signed with ${L.label(signed.label).short}.`});
  const ended=(state.pastDeals??[]).find(x=>x.ended===monthN);
  if(ended)out.push({key:'free',text:`Your ${L.label(ended.label).short} deal is over. You're free.`});
  for(const h of Moves.history(state).filter(h=>h.month===monthN&&(h.kind==='exec'||h.kind==='sale')))out.push({key:h.kind,text:h.text});
  for(const h of Pol.ensure(state).history.filter(h=>h.month===monthN))out.push({key:h.id,text:`${Pol.EVENTS[h.id]?.title??'Business'}: ${h.lapsed?'you never answered. ':''}${h.note}`});
  const ev=Pol.ensure(state).open;if(ev&&ev.month===monthN)out.push({key:ev.id,text:`${Pol.EVENTS[ev.id].title}: ${short(ev.from)} is waiting for your answer.`});
  return out.map(x=>({...x,image:scene(x.key)}));
}
