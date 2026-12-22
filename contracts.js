// Negotiating and signing record deals. Pure rules on the career state; labels.js makes the offers.
// docs/career-mode.md section 5 has the plan. A signed deal lives in state.deal, and career.js applies it
// to recording, releases and payouts.
import {skill,rating} from './freestyle.js';
import {addLog,changeRespect,milestone,blocked as actionBlocked,spend} from './career.js';
import {label,DEAL_TYPES,termMonths,temperament,ensure as ensureLabels,execOf} from './labels.js';
import {start as startLife} from './deals.js';
import * as Press from './media.js';
import * as Img from './image.js';
import {onSign,passedOver,crossBishop,mentorBonus} from './roster.js';
import * as Ind from './industry.js';
import {level} from './difficulty.js';
import * as Lev from './leverage.js';
import * as Money from './money.js';
import * as Books from './finance.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;

// The lawyer who reads the fine print.
export const LAWYER={id:'andrea-wells',name:'Andrea Wells',role:'Entertainment lawyer',portraits:'assets/execs/andrea-wells/portraits.webp',room:'assets/backgrounds/attorney-office.webp'};

// The six terms you can negotiate. better: which way is good for you.
export const TERMS=[
  {id:'advance',label:'Advance',kind:'money'},
  {id:'royalty',label:'Royalty',kind:'percent'},
  {id:'commit',label:'Owed',kind:'count'},
  {id:'masters',label:'Masters',kind:'choice',options:['label','shared','artist']},
  {id:'marketing',label:'Marketing per release',kind:'money'},
  {id:'control',label:'Creative control',kind:'choice',options:['low','medium','high']}
];
export const CHOICE_LABEL={label:'Label',shared:'Shared',artist:'Artist',low:'Low',medium:'Medium',high:'High'};

// Clauses that can hide in an offer. A high Business IQ spots them; otherwise the lawyer finds them.
export const TRAPS={
  option:{label:'Label-only option',text:'The label can extend the deal by 12 months while you still owe them money. You can\'t.'},
  recoupMarketing:{label:'Recoupable marketing',text:'Half of every marketing budget is added to what you owe.'},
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

const biz=state=>skill(rating(state.build,'business'));
const findOffer=(state,id)=>ensureLabels(state).offers.find(o=>o.id===id);
// One step for money terms, by size.
export function moneyStep(n){return n>=1e6?50000:n>=2e5?10000:n>=5e4?5000:n>=1e4?1000:500;}
// Where a term stands, as a number where higher is better for you.
function value(term,v){const t=TERMS.find(x=>x.id===term);return t.kind==='choice'?t.options.indexOf(v):term==='commit'?-v:v;}

// The first time you sit down: the hidden ceilings, the clauses and the executive's patience.
export function open(state,offerId,random=Math.random){
  const o=findOffer(state,offerId);if(!o)throw new Error('That offer is gone.');
  if(o.neg)return o;
  // Sitting down to negotiate takes an action; the rounds after that are free.
  const why=actionBlocked(state,'negotiate');if(why)throw new Error(why);spend(state,'negotiate');
  const st=STYLES[o.label],L=state.labels,rival=L.offers.some(x=>x!==o);
  // How far they'll go: more with interest, more again with another offer on the table.
  // Leverage against the head's influence (17G) moves both: how far they'll go, and how long they'll listen.
  const edge=Lev.edge(state,Ind.head(o.label,state));
  const g=clamp(.4+.6*(L.rel[o.label].interest-60)/40,.4,1)+(rival?.25:0)+clamp(edge*.4,-.25,.3);
  const t=o.terms,give=o.type==='distribution'?{advance:.5,royalty:5,commit:0,masters:0,marketing:0,control:0}:st.give;
  const step=(options,v,n)=>options[clamp(options.indexOf(v)+n,0,options.length-1)];
  const ceiling={
    advance:t.advance+round(t.advance*give.advance*g/moneyStep(t.advance))*moneyStep(t.advance),
    royalty:Math.min(o.type==='distribution'?90:60,t.royalty+round(give.royalty*g)),
    commit:Math.max(1,t.commit.n-round(give.commit*g)),
    masters:step(TERMS[3].options,t.masters,give.masters?Math.floor(give.masters*g+.3):g>=1.2&&o.label==='sterling'?1:0),
    marketing:t.marketing+round(t.marketing*give.marketing*g/moneyStep(t.marketing||1))*moneyStep(t.marketing||1),
    control:step(TERMS[5].options,t.control,Math.floor(give.control*g+.3))
  };
  const greed=temperament(state,o.label).traps,traps=o.type==='distribution'?[]:Object.entries(st.traps).filter(([,p])=>random()<p*greed).map(([k])=>k);
  // A sharp business mind reads the fine print on the spot.
  const spotted=traps.filter(()=>random()<biz(state)*1.2-.2);
  const patience=Math.max(1,st.patience+(edge>=.2?1:edge<=-.4?-1:0));
  o.neg={ceiling,traps,revealed:spotted,lawyer:false,patience,rounds:0,agreed:false,history:[],competing:rival,tone:Lev.tone(state,Ind.head(o.label,state)).key};
  return o;
}
// The ask you start from: what's on the table now.
export function startingAsk(offer){const t=offer.terms;return {advance:t.advance,royalty:t.royalty,commit:t.commit.n,masters:t.masters,marketing:t.marketing,control:t.control,strike:[]};}

// How far each term pushes past the offer, toward or beyond the hidden ceiling. 0 is the offer, 1 the ceiling.
export function pushes(offer,ask){
  const t=offer.terms,c=offer.neg.ceiling,base={...startingAsk(offer)};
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
  for(const {id} of TERMS){const x=p[id],w=st.care[id];strain+=x<=0?Math.max(-.4,x)*.3*w:x<=1?.55*x*w:(.55+1.6*Math.min(3,x-1))*w;}
  strain+=(ask.strike??[]).filter(k=>o.neg.traps.includes(k)).length*TRAP_STRAIN;
  const tired=o.neg.rounds*.05;
  // Bishop's mentoring: he taught you how these rooms work.
  const edge=Lev.edge(state,Ind.head(o.label,state));
  return clamp(.9-strain-tired+.12*biz(state)+mentorBonus(state)*.5+.15*edge+level(state).bargain,.03,.97);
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
  const base=startingAsk(o);return TERMS.filter(({id})=>value(id,o.neg.ceiling[id])===value(id,base[id])).map(t=>t.id);
}

// Submit a counter. They agree, meet you partway, hold firm, or walk away.
export function counter(state,offerId,ask,random=Math.random){
  const o=findOffer(state,offerId);if(!o?.neg)throw new Error('Open the offer first.');
  if(o.neg.agreed)throw new Error('You already have a deal on the table. Sign it or walk.');
  const st=STYLES[o.label],l=label(o.label),c=chance(state,offerId,ask),r=random(),same=TERMS.every(({id})=>ask[id]===startingAsk(o)[id])&&!(ask.strike??[]).length;
  if(same)return {result:'same',chance:c,line:'That\'s the offer. You can sign it.',expression:'neutral'};
  o.neg.rounds++;
  const ask_=clean(ask);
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
  const p=pushes(o,ask_),base=startingAsk(o),next={...base,strike:[]};let moved=false;
  for(const t of TERMS){
    const {id}=t;if(p[id]<=0){next[id]=ask_[id];continue;}
    const target=p[id]>1?o.neg.ceiling[id]:ask_[id];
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
function clean(ask){return {advance:Math.max(0,round(ask.advance)),royalty:clamp(round(ask.royalty),1,95),commit:Math.max(1,round(ask.commit)),masters:ask.masters,marketing:Math.max(0,round(ask.marketing)),control:ask.control,strike:[...(ask.strike??[])]};}
function applyTerms(o,a){
  const t=o.terms;Object.assign(t,{advance:a.advance,royalty:a.royalty,masters:a.masters,marketing:a.marketing,control:a.control});
  t.commit={...t.commit,n:a.commit};t.months=termMonths(o.type,t.commit.unit,a.commit);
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

// The lawyer: a fee for reading the contract. Finds every hidden clause and says where the label has room.
export function lawyerFee(offer){return clamp(round(offer.terms.advance*.02/100)*100,1500,20000);}
export function hireLawyer(state,offerId){
  const o=findOffer(state,offerId);if(!o?.neg)throw new Error('Open the offer first.');
  if(o.neg.lawyer)return o.neg.lawyer;
  const fee=lawyerFee(o);if(state.cash<fee)throw new Error(`${LAWYER.name} charges $${fee.toLocaleString('en-US')}.`);
  Books.post(state,-fee,'legal',`${LAWYER.name} read ${label(o.label).short}'s contract`);o.neg.revealed=[...o.neg.traps];
  // Room on each term, relative to where it starts. A step on a choice counts as a lot of room.
  const base=startingAsk(o),gap=t=>{const d=value(t.id,o.neg.ceiling[t.id])-value(t.id,base[t.id]);return t.kind==='choice'||t.id==='commit'?d*.5:d/Math.max(1,value(t.id,base[t.id]));};
  const room=TERMS.map(t=>[t.id,gap(t)]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
  const firm=TERMS.filter(t=>value(t.id,o.neg.ceiling[t.id])===value(t.id,base[t.id])).map(t=>t.label.toLowerCase());
  const lines=[o.neg.traps.length?`I found ${o.neg.traps.length===1?'one clause':`${o.neg.traps.length} clauses`} you should strike: ${o.neg.traps.map(k=>TRAPS[k].label.toLowerCase()).join(', ')}.`:'The fine print is clean. That\'s rare.',
    room.length?`They have the most room on ${TERMS.find(t=>t.id===room[0][0]).label.toLowerCase()}.`:'Honestly, they\'re near their limit.',
    firm.length?`Don't waste a round on ${firm.join(' or ')}. They won't move.`:null].filter(Boolean);
  o.neg.lawyer={fee,lines};
  addLog(state,`${LAWYER.name} reviewed ${label(o.label).short}'s contract for $${fee.toLocaleString('en-US')}.`,'info');
  return o.neg.lawyer;
}

// ---------- signing ----------
const PRO_RECORDING=2500;
export function sign(state,offerId,random=Math.random){
  const o=findOffer(state,offerId);if(!o)throw new Error('That offer is gone.');
  // Another label buying you out: pay your part, leave, then sign (money.js).
  if(state.deal&&!o.buyout)throw new Error('You\'re already signed.');
  if(state.deal)Money.release(state,o);
  const l=label(o.label),t=o.terms,traps=o.neg?.traps??[];
  const labelPays=o.type!=='distribution';
  state.deal={label:o.label,type:o.type,signed:state.month,ends:state.month+t.months,months:t.months,
    advance:t.advance,royalty:t.royalty,commit:{...t.commit},delivered:0,masters:t.masters,marketing:t.marketing,control:t.control,
    balance:t.advance,recording:labelPays?PRO_RECORDING:0,studio:labelPays?'pro':'home',traps,revealed:o.neg?.revealed.filter(k=>traps.includes(k))??[],
    recouped:0,earned:0,extended:false,cut:t.cut??0,taken:0,statements:[],owed:0,
    period:{from:state.month,streams:0,gross:0,share:0,recouped:0,paid:0,withheld:0,skim:0}};
  startLife(state);
  Books.post(state,t.advance,'advance',`Advance from ${l.short}`);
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
  Press.onSigned(state,l,DEAL_TYPES[o.type].label,t,traps.length);Img.onDeal(state,'signed',o.label);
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
