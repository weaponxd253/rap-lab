// Negotiating and signing record deals. Pure rules on the career state; labels.js makes the offers.
// docs/career-mode.md section 5 has the plan. A signed deal lives in state.deal, and career.js applies it
// to recording, releases and payouts.
import {skill,rating} from './freestyle.js';
import {addLog,changeRespect,milestone,blocked as actionBlocked,spend} from './career.js';
import {label,DEAL_TYPES,temperament,ensure as ensureLabels,execOf,WRITES,typeBlocked,rewrite} from './labels.js';
import {CLAUSES,clause,runsOwn,labelStudio,advanceParts,offerProceeds,crossover} from './deal-types.js';
import {seeded} from './voice.js';
import {start as startLife} from './deals.js';
import * as Press from './media.js';
import * as Fashion from './fashion.js';
import * as Img from './image.js';
import {onSign,passedOver,crossBishop,mentorBonus} from './roster.js';
import * as Ind from './industry.js';
import {level} from './difficulty.js';
import * as Lev from './leverage.js';
import * as Team from './team.js';
import * as Money from './money.js';
import * as Books from './finance.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;

// The lawyer who reads the fine print.
export const LAWYER={id:'andrea-wells',name:'Andrea Wells',role:'Entertainment lawyer',portraits:'assets/execs/andrea-wells/portraits.webp',room:'assets/backgrounds/attorney-office.webp'};

// The six main terms, then the clauses (deal-types.js). Choices run from worst for you to best.
export const MAIN=[
  {id:'advance',label:'Advance',kind:'money'},
  {id:'royalty',label:'Royalty',kind:'percent'},
  {id:'commit',label:'Owed',kind:'count'},
  {id:'masters',label:'Masters',kind:'choice',options:['label','shared','artist']},
  {id:'marketing',label:'Marketing per release',kind:'money'},
  {id:'control',label:'Creative control',kind:'choice',options:['low','medium','high']}
];
export const TERMS=[...MAIN,...CLAUSES];
const termOf=id=>TERMS.find(t=>t.id===id);
export const CHOICE_LABEL={label:'Label',shared:'Shared',artist:'Artist',low:'Low',medium:'Medium',high:'High'};

// Clauses that can hide in an offer. A high Business IQ spots them; otherwise the lawyer finds them.
export const TRAPS={
  option:{label:'Label-only option',text:'The label can extend the deal by 12 months while you still owe them money. You can\'t.'},
  recoupMarketing:{label:'Recoupable marketing',text:'Twice a year, half of a marketing budget is added to what you owe.'},
  shelve:{label:'Right to shelve',text:'The label can sit on a finished release instead of putting it out.'}
};

// How each executive negotiates. give: how far they can move each term at full interest.
// care: how much each term matters to them. patience: failed counters before they walk.
export const STYLES={
  sterling:{patience:3,difficulty:'Hard',give:{advance:.6,royalty:3,commit:1,masters:0,marketing:.5,control:1},
    care:{advance:.12,royalty:.22,commit:.14,masters:.32,marketing:.1,control:.1},traps:{option:.6,recoupMarketing:.5,shelve:.3},
    lines:{yes:'Done. Welcome to the big leagues.',counter:'I can meet you partway. Here\'s where I land.',firm:'That\'s not how this building works.',walk:'We\'re done here. Good luck out there.'}},
  crown:{patience:2,difficulty:'Hard',give:{advance:.35,royalty:3,commit:1,masters:1,marketing:.3,control:1},
    care:{advance:.2,royalty:.2,commit:.2,masters:.2,marketing:.1,control:.1},traps:{option:.5,shelve:.25},
    lines:{yes:'Fair is fair. Let\'s build something.',counter:'I respect the ask. This is what I can do.',firm:'Don\'t get greedy in my house.',walk:'I told you once. I don\'t do this dance.'}},
  crossline:{patience:3,difficulty:'Fair',give:{advance:.2,royalty:4,commit:1,masters:1,marketing:.25,control:0},
    care:{advance:.32,royalty:.2,commit:.14,masters:.14,marketing:.15,control:.05},traps:{option:.3},
    lines:{yes:'Love it. Let\'s make something nobody\'s heard.',counter:'Money\'s tight here. Freedom isn\'t. Try this.',firm:'We can\'t spend like Sterling.',walk:'I don\'t think we see the same thing. That\'s okay.'}},
  neon:{patience:3,difficulty:'Fair',give:{advance:.35,royalty:3,commit:1,masters:1,marketing:.4,control:1},
    care:{advance:.2,royalty:.15,commit:.15,masters:.25,marketing:.1,control:.15},traps:{recoupMarketing:.6,shelve:.3},
    lines:{yes:'LET\'S GO. Announcement drops tonight.',counter:'Okay okay, meet me here.',firm:'Bro. Be serious.',walk:'Moment\'s gone. I\'m on to the next one.'}},
  foundation:{patience:4,difficulty:'Easy',give:{advance:.25,royalty:5,commit:1,masters:0,marketing:.3,control:0},
    care:{advance:.36,royalty:.24,commit:.14,masters:.06,marketing:.15,control:.05},traps:{option:.2},
    lines:{yes:'Glad to have you. Now go write.',counter:'We\'re small. This is honestly the best I\'ve got.',firm:'I can\'t pay what we don\'t have.',walk:'I don\'t think we\'re the right home. No hard feelings.'}},
  // Titan moves on money and holds on control and the length of the deal. Big Bank throws money at it and never
  // touches the paper. Mack has nothing to hide and little to give.
  'iron-crown':{patience:2,difficulty:'Hard',give:{advance:.5,royalty:2,commit:1,masters:0,marketing:.4,control:0},
    care:{advance:.1,royalty:.15,commit:.25,masters:.25,marketing:.05,control:.2},traps:{option:.7,shelve:.3},
    lines:{yes:'Then you\'re Iron Crown now. Nobody touches my people.',counter:'Here\'s what I do for family.',firm:'I said what I said.',walk:'You had a seat at my table. Remember that.'}},
  'dynasty-cash':{patience:3,difficulty:'Fair',give:{advance:.7,royalty:2,commit:1,masters:0,marketing:.6,control:1},
    care:{advance:.05,royalty:.3,commit:.1,masters:.4,marketing:.05,control:.1},traps:{recoupMarketing:.8,option:.4,shelve:.2},
    lines:{yes:'Welcome to the Dynasty! We celebrating tonight.',counter:'I\'ll put more money on it. The paper stays how it is.',firm:'Money talk, baby. Not that.',walk:'Somebody else gonna wear this chain.'}},
  freehold:{patience:5,difficulty:'Easy',give:{advance:.2,royalty:5,commit:0,masters:0,marketing:.2,control:0},
    care:{advance:.4,royalty:.2,commit:.1,masters:.05,marketing:.2,control:.05},traps:{},
    lines:{yes:'Then we\'re partners. Your name stays on your music.',counter:'Every dollar I\'ve got is on the table. Here\'s where it lands.',firm:'I won\'t promise money I don\'t have.',walk:'Go do it your way. My door stays open.'}}
};
const TRAP_STRAIN=.07;
// How far each label moves on the clauses, and how much it minds being asked. The big machines hold the paper; a label
// that has less money to give has more room here.
const CLAUSE_GIVE={
  sterling:{months:.15,approval:0,recoup:0,exclusive:0,renew:1,exit:1,after:1},'iron-crown':{months:.15,approval:0,recoup:1,exclusive:0,renew:0,exit:1,after:0},
  'dynasty-cash':{months:.25,approval:0,recoup:0,exclusive:1,renew:1,exit:0,after:1},crown:{months:.25,approval:1,recoup:1,exclusive:0,renew:1,exit:0,after:1},
  default:{months:.25,approval:1,recoup:1,exclusive:1,renew:1,exit:1,after:1}
};
const CLAUSE_CARE={months:.1,approval:.12,recoup:.12,exclusive:.08,renew:.1,exit:.08,after:.12};
const careOf=(labelId,id)=>STYLES[labelId].care[id]??CLAUSE_CARE[id]*(STYLES[labelId].difficulty==='Hard'?1.3:1);
// Some kinds of deal have their own room, whoever writes them.
const TYPE_GIVE={
  distribution:{advance:.5,royalty:5,commit:0,masters:0,marketing:0,control:0},licensing:{advance:.4,royalty:6,commit:0,masters:0,marketing:.3,control:0},
  joint:{advance:.4,royalty:5,commit:1,masters:0,marketing:.3,control:1},partnership:{advance:0,royalty:6,commit:1,masters:0,marketing:.4,control:0}
};
const TOP_ROYALTY={distribution:90,partnership:85,licensing:72};

const biz=state=>skill(rating(state.build,'business'));
// Offers made before the clauses existed get them filled in the way those deals always worked, with no hidden room.
function complete(o){
  if(!o)return o;const t=o.terms;
  for(const {id} of CLAUSES)if(id!=='months')t[id]??=clause({...t,type:o.type},id);
  if(o.neg?.ceiling)for(const {id} of CLAUSES)o.neg.ceiling[id]??=t[id];
  return o;
}
const findOffer=(state,id)=>complete(ensureLabels(state).offers.find(o=>o.id===id));
// How long the deal runs if only the number of albums changes.
export const naturalMonths=(offer,commit)=>round(offer.terms.months*commit/offer.terms.commit.n);
// One step for money terms, by size.
export function moneyStep(n){return n>=1e6?50000:n>=2e5?10000:n>=5e4?5000:n>=1e4?1000:500;}
// Where a term stands, as a number where higher is better for you.
function value(term,v){const t=termOf(term);return t.kind==='choice'?t.options.indexOf(v):term==='commit'||term==='months'?-v:v;}

// The first time you sit down: the hidden ceilings, the clauses and the executive's patience.
export function open(state,offerId,random=Math.random){
  const o=findOffer(state,offerId);if(!o)throw new Error('That offer is gone.');
  if(o.neg)return o;
  // Sitting down to negotiate takes an action; the rounds after that are free.
  const why=actionBlocked(state,'negotiate');if(why)throw new Error(why);spend(state,'negotiate');
  sitDown(state,o,random);
  // Your own attorney reads it straight away, if you've told them to.
  if(Team.on(state,'attorney')?.tasks.read==='do')staffReads(state,offerId,Team.reader(state));
  return o;
}
function sitDown(state,o,random){
  const st=STYLES[o.label],L=state.labels,rival=L.offers.some(x=>x!==o);
  // How far they'll go: more with interest, more again with another offer on the table.
  // Leverage against the head's influence (17G) moves both: how far they'll go, and how long they'll listen.
  const edge=Lev.edge(state,Ind.head(o.label,state));
  const g=clamp(.4+.6*(L.rel[o.label].interest-60)/40,.4,1)+(rival?.25:0)+clamp(edge*.4,-.25,.3)+momentum(state);
  const t=o.terms,give={...(CLAUSE_GIVE[o.label]??CLAUSE_GIVE.default),...(TYPE_GIVE[o.type]??st.give)};
  const step=(options,v,n)=>options[clamp(options.indexOf(v)+n,0,options.length-1)];
  const ceiling={
    advance:t.advance+round(t.advance*give.advance*g/moneyStep(t.advance))*moneyStep(t.advance),
    royalty:Math.min(TOP_ROYALTY[o.type]??60,t.royalty+round(give.royalty*g)),
    commit:Math.max(1,t.commit.n-round(give.commit*g)),
    masters:step(termOf('masters').options,t.masters,give.masters?Math.floor(give.masters*g+.3):g>=1.2&&o.label==='sterling'&&!TYPE_GIVE[o.type]?1:0),
    marketing:t.marketing+round(t.marketing*give.marketing*g/moneyStep(t.marketing||1))*moneyStep(t.marketing||1),
    control:step(termOf('control').options,t.control,Math.floor(give.control*g+.3)),
    months:Math.max(6,t.months-round(t.months*give.months*g/4)*4)
  };
  for(const c of CLAUSES)if(c.kind==='choice')ceiling[c.id]=step(c.options,t[c.id],Math.floor(give[c.id]*g+.3));
  const greed=temperament(state,o.label).traps,onPaper={option:t.renew==='label',recoupMarketing:t.recoup==='all',shelve:t.approval==='artist'};
  // What the contract already says out loud (or rules out) can't also be hidden in it.
  const traps=runsOwn(o)?[]:Object.entries(st.traps).filter(([,p])=>random()<p*greed).map(([k])=>k).filter(k=>!onPaper[k]);
  // A sharp business mind reads the fine print on the spot.
  const spotted=traps.filter(()=>random()<biz(state)*1.2-.2);
  const patience=Math.max(1,st.patience+(edge>=.2?1:edge<=-.4?-1:0));
  o.neg={ceiling,traps,revealed:spotted,lawyer:false,patience,rounds:0,agreed:false,history:[],competing:rival,tone:Lev.tone(state,Ind.head(o.label,state)).key};
  return o;
}
// The ask you start from: what's on the table now.
export function startingAsk(offer){const t=offer.terms;return {advance:t.advance,royalty:t.royalty,commit:t.commit.n,masters:t.masters,marketing:t.marketing,control:t.control,
  // months: null means as long as the albums take.
  months:null,...Object.fromEntries(CLAUSES.filter(c=>c.kind==='choice').map(c=>[c.id,t[c.id]])),strike:[]};}
const fullAsk=(offer,ask)=>{const a={...startingAsk(offer),...ask};return {...a,months:a.months??naturalMonths(offer,a.commit)};};

// How far each term pushes past the offer, toward or beyond the hidden ceiling. 0 is the offer, 1 the ceiling.
export function pushes(offer,ask){
  complete(offer);ask=fullAsk(offer,ask);
  // Length is judged against what the albums you're asking for would take.
  const scale=ask.commit/offer.terms.commit.n,c={...offer.neg.ceiling,months:round(offer.neg.ceiling.months*scale)},base={...startingAsk(offer),months:naturalMonths(offer,ask.commit)};
  return Object.fromEntries(TERMS.map(({id})=>{
    const a=value(id,ask[id]),o=value(id,base[id]),top=value(id,c[id]);
    if(a===o)return [id,0];
    if(a<o)return [id,(a-o)/Math.max(1,Math.abs(o)||1)*2];   // giving something back
    return [id,top>o?(a-o)/(top-o):2+(a-o)/Math.max(1,Math.abs(o)||1)];
  }));
}
// The real odds they say yes to this counter.
export function chance(state,offerId,ask){
  const o=findOffer(state,offerId),st=STYLES[o.label],p=pushes(o,ask);
  let strain=0;
  for(const {id} of TERMS){const x=p[id],w=careOf(o.label,id);strain+=x<=0?Math.max(-.4,x)*.3*w:x<=1?.55*x*w:(.55+1.6*Math.min(3,x-1))*w;}
  strain+=(ask.strike??[]).filter(k=>o.neg.traps.includes(k)).length*TRAP_STRAIN;
  const tired=o.neg.rounds*.05;
  // Bishop's mentoring: he taught you how these rooms work.
  const edge=Lev.edge(state,Ind.head(o.label,state));
  return clamp(.9-strain-tired+.12*biz(state)+mentorBonus(state)*.5+.15*edge+level(state).bargain+(reads(o)?.odds??0),.03,.97);
}
// Who holds the cards across this desk, and how they open (17G).
export function tone(state,offerId){
  const o=findOffer(state,offerId);if(!o)return null;
  const t=Lev.tone(state,Ind.head(o.label,state));
  return {...t,line:t.deal[o.month%t.deal.length]};
}
// What you can see of those odds: a Business IQ read.
export function estimate(state,c){
  const b=biz(state);
  if(b<.4)return {text:'Hard to say',exact:false};
  if(b<.7)return {text:c>=.75?'Likely':c>=.5?'Even odds':c>=.25?'Unlikely':'Long shot',exact:false};
  return {text:`~${round(c*100)}%`,exact:true,value:c};
}
// Terms a sharp negotiator can tell won't move.
export function firmTerms(state,offerId){
  const o=findOffer(state,offerId);if(biz(state)<.7)return [];
  const base=fullAsk(o,{});return TERMS.filter(({id})=>value(id,o.neg.ceiling[id])===value(id,base[id])).map(t=>t.id);
}

// Submit a counter. They agree, meet you partway, hold firm, or walk away.
export function counter(state,offerId,ask,random=Math.random){
  const o=findOffer(state,offerId);if(!o?.neg)throw new Error('Open the offer first.');
  if(o.neg.agreed)throw new Error('You already have a deal on the table. Sign it or walk.');
  const st=STYLES[o.label],l=label(o.label),c=chance(state,offerId,ask),r=random(),start=fullAsk(o,{}),full=fullAsk(o,ask),same=TERMS.every(({id})=>full[id]===start[id])&&!(ask.strike??[]).length;
  if(same)return {result:'same',chance:c,line:'That\'s the offer. You can sign it.',expression:'neutral'};
  o.neg.rounds++;
  const ask_=clean(full,o);
  if(r<c){
    applyTerms(o,ask_);o.neg.agreed=true;o.neg.traps=o.neg.traps.filter(k=>!ask_.strike.includes(k));
    o.neg.history.push({round:o.neg.rounds,ask:ask_,result:'accepted'});
    return {result:'accepted',chance:c,line:st.lines.yes,expression:'pleased'};
  }
  o.neg.patience-=c<.2?2:1;
  if(o.neg.patience<=0){
    withdraw(state,o,12);
    addLog(state,`${execOf(state,l).name} walked away from the table. ${l.short}'s offer is gone.`,'bad');
    passedOver(state,o.label,'walked',random);
    Ind.change(state,Ind.head(o.label,state),{resentment:3},'Walked out of a negotiation with you.');
    return {result:'walked',chance:c,line:st.lines.walk,expression:'skeptical'};
  }
  // They come back halfway on what they can give, and hold on what they can't.
  const p=pushes(o,ask_),base=startingAsk(o),next={...base,strike:[]};let moved=false,gave=false;
  for(const t of TERMS){
    const {id}=t;if(p[id]<=0){next[id]=ask_[id];continue;}
    const target=p[id]>1?o.neg.ceiling[id]:ask_[id];
    if(id==='months'){const goal=p[id]>1?round(o.neg.ceiling.months*ask_.commit/o.terms.commit.n):ask_.months,mid=naturalMonths(o,next.commit)-Math.floor((naturalMonths(o,ask_.commit)-goal)/2);if(mid<naturalMonths(o,next.commit)){next.months=mid;moved=true;}continue;}
    // One clause a round. They don't rewrite the whole contract because you frowned at it.
    if(t.icon){if(p[id]<=1&&!gave){next[id]=target;gave=moved=true;}continue;}
    // A choice they can give and don't care much about, they give. The rest they hold.
    if(t.kind==='choice'){if(p[id]<=1&&st.care[id]<.2){next[id]=target;moved=true;}continue;}
    if(id==='commit'){next[id]=base[id]-Math.floor((base[id]-target)/2);moved||=next[id]!==base[id];continue;}
    const step=id==='royalty'?1:moneyStep(base[id]||1),mid=base[id]+Math.floor((target-base[id])/2/step)*step;
    next[id]=mid;moved||=mid!==base[id];
  }
  o.neg.history.push({round:o.neg.rounds,ask:ask_,result:moved?'countered':'held'});
  if(moved)applyTerms(o,next);
  return {result:moved?'countered':'held',chance:c,line:moved?st.lines.counter:st.lines.firm,expression:moved?'neutral':'skeptical',patience:o.neg.patience};
}
function clean(ask,o){return {...ask,months:ask.months===naturalMonths(o,ask.commit)?null:clamp(round(ask.months),6,96),advance:Math.max(0,round(ask.advance)),royalty:clamp(round(ask.royalty),1,95),commit:Math.max(1,round(ask.commit)),masters:ask.masters,marketing:Math.max(0,round(ask.marketing)),control:ask.control,strike:[...(ask.strike??[])]};}
function applyTerms(o,a){
  const t=o.terms,months=a.months??naturalMonths(o,a.commit);Object.assign(t,{advance:a.advance,royalty:a.royalty,masters:a.masters,marketing:a.marketing,control:a.control});
  t.commit={...t.commit,n:a.commit};t.months=months;
  for(const c of CLAUSES)if(c.kind==='choice')t[c.id]=a[c.id]??t[c.id];
}
function withdraw(state,o,cooldown){
  const L=state.labels;L.offers=L.offers.filter(x=>x!==o);
  const r=L.rel[o.label];r.cooldown=cooldown;r.interest=clamp(r.interest-15,0,100);r.showcased=null;r.stage='watching';
}
// Walk away from an offer yourself.
export function decline(state,offerId){
  const o=findOffer(state,offerId);if(!o)return;
  withdraw(state,o,8);addLog(state,`You turned down ${label(o.label).short}.`,'info');milestone(state,'declined',{label:o.label});
  Press.event(state,'declined',{label:label(o.label).short,labelId:o.label});Img.onDeal(state,'declined',o.label);
  passedOver(state,o.label,'rejected');
  Ind.change(state,Ind.head(o.label,state),{trust:-4,resentment:6},'You turned down their offer.');
}

// Who reads the contract for you, and what they're worth. finds: the odds they catch each hidden clause. odds: what they
// add to every counter you make afterwards.
export const ATTORNEYS=[
  {id:'clinic',name:'The musicians\' legal clinic',short:'The clinic',blurb:'Volunteers. They catch the obvious traps, and miss some.',finds:.6,odds:0},
  {id:'andrea-wells',name:LAWYER.name,short:LAWYER.name,blurb:'Finds every hidden clause and tells you where they\'ll move.',finds:1,odds:.03,room:true},
  {id:'team',name:`${LAWYER.name} and her partners`,short:'Andrea\'s team',blurb:'All of that, and they sit next to you while you negotiate.',finds:1,odds:.1,room:true,patience:1}
];
export const attorney=id=>ATTORNEYS.find(a=>a.id===id);
// Whoever read this offer: one you paid for the hour, or your own (team.js), kept with the offer as they were that day.
export const reads=o=>o?.neg?.lawyer?.staff??attorney(o?.neg?.lawyer?.who);
export function staffReads(state,offerId,staff){
  const o=findOffer(state,offerId);if(!staff)throw new Error('You don\'t have an attorney.');if(!o?.neg)throw new Error('Open the offer first.');if(o.neg.lawyer)return o.neg.lawyer;
  read(state,o,{who:'staff',fee:0,staff});addLog(state,`${staff.short} read ${label(o.label).short}'s contract.`,'info');return o.neg.lawyer;
}
export function lawyerFee(offer,who='andrea-wells'){
  if(who==='clinic')return 400;const n=offer.terms.advance;
  return who==='team'?clamp(round(n*.05/500)*500,6000,75000):clamp(round(n*.02/100)*100,1500,20000);
}
export function hireLawyer(state,offerId,who='andrea-wells'){
  const o=findOffer(state,offerId);if(!o?.neg)throw new Error('Open the offer first.');
  if(o.neg.lawyer)return o.neg.lawyer;
  const a=attorney(who);if(!a)throw new Error('Pick a lawyer.');
  const fee=lawyerFee(o,who);if(state.cash<fee)throw new Error(`${a.short} charges $${fee.toLocaleString('en-US')}.`);
  Books.post(state,-fee,'legal',`${a.short} read ${label(o.label).short}'s contract`);
  if(a.patience&&!o.neg.agreed)o.neg.patience+=a.patience;
  read(state,o,{who,fee});
  addLog(state,`${a.short} reviewed ${label(o.label).short}'s contract for $${fee.toLocaleString('en-US')}.`,'info');
  return o.neg.lawyer;
}
// What they found and what they think. The clinic's luck is fixed by the offer, so asking again changes nothing.
function read(state,o,{who,fee,staff=null}){
  const a=staff??attorney(who),n=o.neg,found=n.traps.filter(k=>seeded(`clause:${state.artistId??''}:${o.id}:${k}`)()<a.finds);
  n.revealed=[...new Set([...n.revealed,...found])];
  // Room on each term, relative to where it starts. A step on a choice counts as a lot of room.
  const base=fullAsk(o,{}),gap=t=>{const d=value(t.id,n.ceiling[t.id])-value(t.id,base[t.id]);return t.kind==='choice'||t.id==='commit'?d*.5:d/Math.max(1,Math.abs(value(t.id,base[t.id])));};
  const room=MAIN.map(t=>[t.id,gap(t)]).filter(([,x])=>x>0).sort((x,y)=>y[1]-x[1]),soft=CLAUSES.filter(t=>gap(t)>0).map(t=>t.label.toLowerCase());
  const firm=MAIN.filter(t=>value(t.id,n.ceiling[t.id])===value(t.id,base[t.id])).map(t=>t.label.toLowerCase());
  const lines=[n.revealed.length?`I found ${n.revealed.length===1?'one clause':`${n.revealed.length} clauses`} you should strike: ${n.revealed.map(k=>TRAPS[k].label.toLowerCase()).join(', ')}.`:a.finds<1?'We didn\'t find anything. We had an hour with it.':'The fine print is clean. That\'s rare.',
    ...(a.room?[room.length?`They have the most room on ${termOf(room[0][0]).label.toLowerCase()}.`:'Honestly, they\'re near their limit on the money.',
      soft.length?`On paper they'd bend on ${soft.slice(0,3).join(', ')}.`:null,firm.length?`Don't waste a round on ${firm.join(' or ')}. They won't move.`:null]:[])].filter(Boolean);
  n.lawyer={who,fee,lines,...(staff?{staff}:{})};
}

// ---------- your leverage ----------
// How your last three releases did against what your following would usually give you. 1 is as expected.
export function recentForm(state){
  const list=state.songs.filter(s=>s.status==='released'&&s.launchStreams&&state.month-s.releasedMonth<=18).slice(-3);
  return list.length?list.reduce((n,s)=>n+s.launchStreams,0)/list.length/Math.max(5000,state.fans*1.4):null;
}
const momentum=state=>{const r=recentForm(state);return r===null?0:clamp((r-1)*.12,-.12,.15);};
// The four things you bring to the table, 0 to 1, in words.
export function leverage(state,offerId){
  const o=findOffer(state,offerId),p=Lev.parts(state),form=recentForm(state),rivals=state.labels.offers.filter(x=>x.id!==offerId).length,who=reads(o),name=clamp((state.respect/100+p.connections+p.critics)/3*1.3,0,1);
  return [
    {id:'reputation',label:'Reputation',value:name,text:name>=.6?'People in this business vouch for you.':name>=.3?'They know your name.':'They\'re taking a chance on you.'},
    {id:'form',label:'Recent releases',value:form===null?.2:clamp(form/2,.05,1),text:form===null?'Nothing recent to point to.':form>=1.2?'Your last records beat what anyone expected.':form>=.8?'Your last records did about what they should.':'Your last records came up short.'},
    {id:'offers',label:'Other offers',value:[0,.6][rivals]??1,text:rivals?`${rivals===1?'One other label wants':`${rivals} other labels want`} you, and they know it.`:'Nobody else is bidding.'},
    {id:'attorney',label:'Your lawyer',value:who?{clinic:.3,'andrea-wells':.65,team:1}[who.id]??clamp(who.odds*10,.3,1):0,text:who?`${who.short} has read it.`:'Nobody has read this for you.'}
  ];
}

// ---------- side by side ----------
// What your music brings in over a year before anybody's share: the last year's statements, or a guess from your following.
export function yearlyGross(state){
  const list=(state.finance?.statements??[]).filter(s=>s.month>=state.month-12),sum=list.reduce((n,s)=>n+s.gross,0);
  return Math.max(2000,round(list.length>=3?sum*12/Math.min(12,state.month-Math.min(...list.map(s=>s.month))+1):state.fans*.35));
}
// Every offer on the table, and staying independent, at the same yearly income. Deals run for different lengths, so the
// answer is what each pays you for a year of it.
const perYear=(type,t,size)=>rate=>{const years=(t.months??12)/12;return round(offerProceeds(type,t,rate*years,size*years).proceeds/years);};
export function compareOffers(state,yearly=yearlyGross(state)){
  const size=yearlyGross(state),alone={advance:0,royalty:87.5,commit:{n:1,unit:'album'},masters:'artist',marketing:0,control:'high',months:12,approval:'artist',recoup:'advance',exclusive:'side',renew:'artist',exit:'fair'};
  const rows=[{id:'independent',type:'independent',name:'Stay independent',terms:alone},...ensureLabels(state).offers.map(o=>(complete(o),{id:o.id,type:o.type,label:o.label,name:label(o.label).short,terms:o.terms,offer:o}))]
    .map(r=>{const pay=perYear(r.type,r.terms,size);return {...r,pay,proceeds:pay(yearly)};});
  const top=[...rows].sort((a,b)=>b.proceeds-a.proceeds)[0],rich=[...rows].sort((a,b)=>b.terms.advance-a.terms.advance)[0],lines=[],money=n=>`$${n.toLocaleString('en-US')}`;
  if(rich.terms.advance&&rows.length>1){
    if(top!==rich)lines.push(`${rich.name}'s advance is the biggest, but at this income ${top.id==='independent'?'staying independent':top.name} pays you more.`);
    else{const next=rows.filter(r=>r!==rich).map(r=>({r,at:crossover(rich.pay,r.pay,1e3,2e8)})).filter(x=>x.at&&x.at>yearly).sort((a,b)=>a.at-b.at)[0];
      lines.push(next?`${rich.name} pays the most at this income, because the advance is yours however the music sells. Past about ${money(Number(next.at.toPrecision(2)))} a year, ${next.r.id==='independent'?'staying independent':next.r.name} pays more.`:`${rich.name} pays the most here at any income worth planning for.`);}
    if(rich.terms.masters==='label'){const keeps=rows.find(r=>r.offer&&r.terms.masters==='artist');lines.push(`${rich.name} would own the masters.${keeps?` With ${keeps.name} they stay yours.`:''} Masters are what you can keep, or sell, after the deal is over.`);}
  }
  return {rows,top,size,yearly,lines};
}

// ---------- a different kind of deal ----------
// Ask for the same partnership on other paper. They hear it once per offer; a no costs a point of patience.
export function structures(state,offerId){
  const o=findOffer(state,offerId);if(!o?.neg)return [];
  const b=clamp(.4+.35*Lev.edge(state,Ind.head(o.label,state))+.2*biz(state)+(o.neg.competing?.1:0)+(STYLES[o.label].difficulty==='Hard'?-.08:.08)+(reads(o)?.odds??0),.08,.9);
  const wait=o.neg.agreed?'You already agreed on this one.':o.neg.switched?'You already asked once.':o.neg.patience<=1?'They\'re out of patience for that.':null;
  return WRITES[o.label].filter(t=>t!==o.type).map(type=>({type,...DEAL_TYPES[type],blocked:wait??typeBlocked(state,o.label,type),chance:type==='single'?Math.max(b,.6):b}));
}
export function restructure(state,offerId,type,random=Math.random){
  const o=findOffer(state,offerId),s=structures(state,offerId).find(x=>x.type===type);if(!s)throw new Error('They don\'t write that kind of deal.');
  if(s.blocked)throw new Error(s.blocked);
  const n=o.neg;
  if(random()>=s.chance){n.switched=true;n.patience--;return {ok:false,line:'That\'s not the deal I brought you. This is.',expression:'skeptical'};}
  rewrite(state,o,type);const lawyer=n.lawyer;delete o.neg;sitDown(state,o,random);
  Object.assign(o.neg,{switched:true,patience:n.patience,rounds:n.rounds,history:n.history});if(lawyer)read(state,o,lawyer);
  return {ok:true,line:`Fine. A ${DEAL_TYPES[type].label.toLowerCase().replace('360 deal','360')}, then. Here\'s how I'd write it.`,expression:'neutral'};
}

// ---------- signing ----------
const PRO_RECORDING=2500;
export function sign(state,offerId,random=Math.random){
  const o=findOffer(state,offerId);if(!o)throw new Error('That offer is gone.');
  // Another label buying you out: pay your part, leave, then sign (money.js).
  if(state.deal&&!o.buyout)throw new Error('You\'re already signed.');
  if(state.deal)Money.release(state,o);
  const l=label(o.label),t=o.terms,traps=o.neg?.traps??[];
  const labelPays=labelStudio(o.type),parts=advanceParts(t.advance,t.commit.unit,t.commit.n);
  state.deal={label:o.label,type:o.type,signed:state.month,ends:state.month+t.months,months:t.months,
    advance:t.advance,royalty:t.royalty,commit:{...t.commit},delivered:0,masters:t.masters,marketing:t.marketing,control:t.control,
    balance:parts.now,later:parts.later,pot:0,pays:t.pays??'month',unpaid:0,...Object.fromEntries(CLAUSES.filter(c=>c.kind==='choice').map(c=>[c.id,t[c.id]])),recording:labelPays?PRO_RECORDING:0,studio:labelPays?'pro':'home',traps,revealed:o.neg?.revealed.filter(k=>traps.includes(k))??[],
    recouped:0,earned:0,extended:false,cut:t.cut??0,taken:0,statements:[],owed:0,
    period:{from:state.month,streams:0,gross:0,share:0,recouped:0,paid:0,withheld:0,skim:0}};
  startLife(state);
  Books.post(state,parts.now,'advance',parts.later.length?`Advance from ${l.short}, on signing`:`Advance from ${l.short}`);
  // Every other offer is off the table.
  const L=state.labels;
  // The ones you passed over remember it, Bishop most of all.
  const passed=L.offers.filter(x=>x!==o).map(x=>x.label);
  for(const id of passed){L.rel[id].cooldown=6;L.rel[id].interest=Math.max(0,L.rel[id].interest-10);}
  L.offers=[];L.rel[o.label].stage='signed';for(const r of Object.values(L.rel))r.invite=null;
  // Saying "I own my masters" on air and then signing them away gets noticed.
  const said=state.media?.stances?.label?.side;
  let called=null;
  if(said==='independent'&&t.masters!=='artist'){changeRespect(state,-4);called='You said on air you\'d never sell your masters. People remember.';}
  addLog(state,`Signed a ${DEAL_TYPES[o.type].label.toLowerCase()} with ${l.name}${t.advance?` for a $${t.advance.toLocaleString('en-US')} advance`:''}.`,'good');
  if(called)addLog(state,called,'bad');
  Press.onSigned(state,l,DEAL_TYPES[o.type].label,t,traps.length);Img.onDeal(state,'signed',o.label);Fashion.appear(state,'business');
  if(passed.includes('crown'))crossBishop(state,'rejected');
  Ind.change(state,Ind.head(o.label,state),{trust:6,respect:4},'Signed you.');
  for(const id of passed)Ind.change(state,Ind.head(id,state),{resentment:4},'Watched you sign somewhere else.');
  const reactions=onSign(state,random);
  return {deal:state.deal,called,reactions};
}
// The deal card: what you signed and where it stands.
export function dealCard(state){
  const d=state.deal;if(!d)return null;
  const l=label(d.label);
  return {...d,name:l.name,short:l.short,exec:execOf(state,l),logo:l.logo,typeLabel:DEAL_TYPES[d.type].label,left:d.ends-state.month,
    traps:d.traps.map(k=>({id:k,...TRAPS[k],known:d.revealed.includes(k)}))};
}
