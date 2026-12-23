// The mogul endgame: your own label. Found it, sign artists (your day one, new faces, even a former rival),
// and negotiate from the other side of the desk. Pure rules on state.imprint. docs/career-mode.md section 5 (slice 5).
import {addLog,changeRespect,bizSkill,GROSS_PER_STREAM,MASTERS_VALUE_PER_STREAM} from './career.js';
import {rival,relation,change,news,history as note,message,overall,CAST,DAY_ONE} from './rivals.js';
import {LOOKS,NPCS,lookFor} from './looks.js';
import {crossBishop,bishopStatus} from './roster.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Books from './finance.js';
import {runsOwn,clause} from './deal-types.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const pick=(list,random)=>list[Math.floor(random()*list.length)];

export const IMPRINT_COST=100000,START_CASH=50000;   // half sets the company up, half starts its account
export const NEEDS={fans:250000,respect:50};
const TERM=36,OVERHEAD=800,SCOUT_EVERY=6,REFUSED_COOLDOWN=6;
// New faces from the city: names and sounds. Portraits come from the looks you didn't pick.
const NAMES=['Lil Verse','Mara Gold','JaySun','Tiny Phantom','Dex Rivera','Queen Static','Bo Lowkey','Nova Reign','Saber','Cash Quietly','Indigo Mae','Rook'];
const SOUNDS=[['lyrical','A lyricist with notebooks full of bars.'],['commercial','Hooks for days. Built for radio.'],['battle','Came up in the cyphers. Quick and mean.'],['experimental','Nobody sounds like them. That\'s the point.']];
// How each kind of artist negotiates: royalty they start at, and how much of their market value they want up front.
const KIND={new:{royalty:20,advance:1},rival:{royalty:30,advance:1.2},kade:{royalty:15,advance:.3}};
// Your three ways to make an offer. base: the odds before your reputation.
export const OFFERS={
  low:{label:'Lowball',blurb:'Less money, a smaller royalty.',advance:.6,royalty:-5,base:.2},
  fair:{label:'Meet their ask',blurb:'What they asked for.',advance:1,royalty:0,base:.6},
  generous:{label:'Go big',blurb:'More than they asked. Hard to say no to.',advance:1.3,royalty:5,base:.82}
};

// ---------- founding ----------
export function foundBlocked(state){
  if(state.imprint)return 'You already have a label.';
  if(!runsOwn(state.deal)&&clause(state.deal,'exclusive')!=='side')return 'Your contract is exclusive. Not while you\'re signed to someone else\'s label.';
  if(state.fans<NEEDS.fans)return `You need ${NEEDS.fans.toLocaleString('en-US')} fans.`;
  if(state.respect<NEEDS.respect)return `You need ${NEEDS.respect} respect.`;
  if(state.cash<IMPRINT_COST)return `Starting a label costs $${IMPRINT_COST.toLocaleString('en-US')}.`;
  return null;
}
export function found(state,name,random=Math.random){
  const why=foundBlocked(state);if(why)throw new Error(why);
  const title=(name??'').trim().slice(0,40)||`${(state.build.name.trim()||'Unknown').split(' ')[0]} Records`;
  Books.post(state,-(IMPRINT_COST-START_CASH),'setup',`Setting up ${title}`);Books.openCompany(state);Books.invest(state,START_CASH,`Starting money for ${title}`);
  state.imprint={name:title,founded:state.month,roster:[],past:[],prospects:[],nextScout:state.month,refused:{},value:0,earned:0,spent:IMPRINT_COST,faces:0};
  addLog(state,`You started your own label: ${title}. Now you're on the other side of the desk.`,'good');
  Press.event(state,'imprint',{imprint:title});Img.onDeal(state,'imprint');
  if(state.rivals){
    news(state,`${state.build.name.trim()||'A local artist'} launched ${title}.`);
    const b=bishopStatus(state);
    if(b==='mentor'){note(state,'bishop','them','Now you\'re on my side of the desk. Don\'t make me regret teaching you.');addLog(state,'Bishop called to congratulate you. "Now you\'re on my side of the desk."','good');}
    else if(b==='rival'&&state.rivals.rel.bishop.intensity>=30)crossBishop(state,'competing');
  }
  scout(state,random);
  return state.imprint;
}

// ---------- prospects ----------
const fansOf=(state,a)=>a.rival?state.rivals.cast[a.rival].fans:a.fans;
const setFans=(state,a,n)=>{if(a.rival)state.rivals.cast[a.rival].fans=round(n);else a.fans=round(n);};
// What an artist wants: up front, from their fans and talent, and their royalty.
export function ask(state,p){
  const k=KIND[p.kind],fans=fansOf(state,p);
  const advance=Math.max(1000,round((3000+15000*(fans/1e4)**.7*(p.talent/70))*k.advance/1000)*1000);
  return {advance,royalty:k.royalty};
}
const signedSomewhere=(state,id)=>!!state.rivals?.cast[id]?.label||state.rivals?.cast[id]?.imprint;
// Former rivals who might sign: no label, and the beef is over or they respect you.
function rivalsAvailable(state){
  if(!state.rivals)return [];
  return CAST.filter(r=>r.id!==DAY_ONE&&!signedSomewhere(state,r.id)).filter(r=>{
    const rel=state.rivals.rel[r.id];if(!rel)return false;
    if(r.id==='king-dre')return rel.mutual>=70;   // he's never signed to anyone. Maybe a partner.
    return rel.status==='settled'||(rel.mutual>=55&&rel.intensity<20);
  });
}
function kadeAvailable(state){
  const rel=state.rivals?.rel[DAY_ONE];if(!rel||signedSomewhere(state,DAY_ONE))return false;
  return rel.status==='friend'||rel.mutual>=50;
}
// Who you could sign this season. Refreshes every six months.
export function scout(state,random=Math.random){
  const I=state.imprint,m=state.month,list=[],cooling=id=>(I.refused[id]??-99)>m-REFUSED_COOLDOWN;
  if(kadeAvailable(state)&&!cooling(DAY_ONE))list.push({id:DAY_ONE,kind:'kade',rival:DAY_ONE,name:rival(DAY_ONE).name,portraits:rival(DAY_ONE).portraits,talent:overall(rival(DAY_ONE)),blurb:rival(DAY_ONE).blurb});
  for(const r of rivalsAvailable(state).filter(r=>!cooling(r.id)).slice(0,2))list.push({id:r.id,kind:'rival',rival:r.id,name:r.name,portraits:r.portraits,talent:overall(r),blurb:r.blurb});
  const mine=lookFor(state.build).id,faces=[...LOOKS.filter(l=>l.id!==mine),NPCS.find(n=>n.id==='leather-jacket')];
  const taken=new Set([...I.roster,...I.past].map(a=>a.name));
  for(let i=0;list.length<4&&i<8;i++){
    const name=pick(NAMES.filter(n=>!taken.has(n)&&!list.some(p=>p.name===n)),random);if(!name)break;
    const [sound,blurb]=pick(SOUNDS,random),look=faces[I.faces++%faces.length];
    list.push({id:`new-${m}-${i}`,kind:'new',name,portraits:look.portraits,sound,talent:round(55+random()*30),fans:round(500+random()*4500),blurb});
  }
  I.prospects=list;I.nextScout=m+SCOUT_EVERY;
  return list;
}
// How much artists want to be with you: your name, your numbers, your business sense, and history.
export function appeal(state,p){
  let a=(state.respect-50)/100+Math.log10(Math.max(1,state.fans)/1e5)/5+.2*(bizSkill(state)-.5);
  const rel=p.rival&&state.rivals?.rel[p.rival];
  if(p.kind==='kade'&&rel?.status==='friend')a+=.3;
  else if(rel)a+=(rel.mutual-50)/100;
  const b=bishopStatus(state);if(b==='mentor')a+=.1;else if(b==='rival'&&state.rivals.rel.bishop.intensity>=30)a-=.15;   // he tells people not to sign with you
  return clamp(a,-.3,.3);
}
export function terms(state,p,offer){
  const o=OFFERS[offer],q=ask(state,p);
  return {advance:round(q.advance*o.advance/500)*500,royalty:clamp(q.royalty+o.royalty,5,60)};
}
export const chance=(state,p,offer)=>clamp(OFFERS[offer].base+appeal(state,p),.05,.97);
export function offerBlocked(state,p,offer){
  if(state.imprint.roster.length>=5)return 'Five artists is all you can run.';
  const t=terms(state,p,offer);return !Books.covers(state,t.advance)?`The advance is $${t.advance.toLocaleString('en-US')}.`:null;
}
// Make an offer. They sign, or they walk and won't hear from you for six months.
export function offer(state,prospectId,offerKind,random=Math.random){
  const I=state.imprint,p=I?.prospects.find(x=>x.id===prospectId);if(!p)throw new Error('They\'re not on your list.');
  const why=offerBlocked(state,p,offerKind);if(why)throw new Error(why);
  const c=chance(state,p,offerKind),t=terms(state,p,offerKind),rel=p.rival&&state.rivals?.rel[p.rival];
  I.prospects=I.prospects.filter(x=>x!==p);
  if(random()>=c){
    I.refused[p.id]=state.month;
    if(rel){change(rel,{mutual:p.kind==='kade'&&offerKind==='low'?-12:-4});note(state,p.rival,'them',p.kind==='kade'&&offerKind==='low'?'That\'s what I\'m worth to you?':'Passed on your label.');}
    addLog(state,`${p.name} turned down ${I.name}.${offerKind==='low'?' The offer was too low.':''}`,'bad');
    return {signed:false,chance:c,name:p.name};
  }
  Books.companyPays(state,t.advance,'artist-advance',`${p.name}'s advance`);I.spent+=t.advance;
  const a={id:p.id,kind:p.kind,rival:p.rival??null,name:p.name,portraits:p.portraits,sound:p.sound??null,talent:p.talent,fans:p.rival?null:p.fans,
    signed:state.month,ends:state.month+TERM,advance:t.advance,royalty:t.royalty,balance:t.advance,startFans:fansOf(state,p),monthly:0,streams:0,earned:0,releases:0};
  I.roster.push(a);
  if(p.rival){
    const c_=state.rivals.cast[p.rival];c_.imprint=true;const r=relation(state,p.rival);r.status='artist';r.pending=null;r.intensity=0;change(r,{mutual:offerKind==='generous'?15:8});
    note(state,p.rival,'news',`Signed to ${I.name}.`);
    news(state,p.kind==='kade'?`Young Kade signed with ${I.name}. Day ones.`:`${p.name} signed with ${I.name}. Nobody saw that coming.`);
    if(p.kind==='kade')message(state,DAY_ONE,'You remembered. Day ones, for real. Let\'s get it.');
    if(p.kind==='rival')changeRespect(state,2);
  }
  addLog(state,`${p.name} signed with ${I.name}: $${t.advance.toLocaleString('en-US')} advance, ${t.royalty}% royalty.`,'good');
  return {signed:true,chance:c,name:p.name,artist:a};
}

// ---------- the month ----------
// Your artists grow with your co-sign, release music and make the label money. Contracts end; some re-sign.
export function monthly(state,random=Math.random){
  const I=state.imprint;if(!I)return null;
  const m=state.month,cosign=.02*clamp(Math.log10(Math.max(1,state.fans)/1e4),0,3);
  let net=0;const books={gross:0,paid:0,overhead:0};
  for(const a of [...I.roster]){
    let f=fansOf(state,a);
    // Growth: new faces on talent and your co-sign. Rivals already have careers; you add the co-sign.
    const g=(a.rival?cosign:.02+.07*(a.talent-50)/50+cosign)*Math.max(0,1-f/5e6);
    f*=1+g;
    const out=random()<.25;
    if(out){a.releases++;f+=f*.03*a.talent/70;news(state,`${a.name} dropped a new single on ${I.name}.`);}
    setFans(state,a,f);
    // Streams: the catalogue keeps playing, a new single spikes it.
    a.monthly=round(a.monthly*.6+f*1.5+(out?f*4*(a.talent/70)**2:0));a.streams+=a.monthly;
    const gross=a.monthly*GROSS_PER_STREAM,theirs=gross*a.royalty/100,recouped=Math.min(a.balance,theirs);
    a.balance=round(a.balance-recouped);
    const yours=gross-theirs+recouped-OVERHEAD;books.gross+=gross;books.paid+=theirs-recouped;books.overhead+=OVERHEAD;a.earned+=round(yours);net+=yours;
    if(m>=a.ends)endContract(state,a,random);
  }
  net=round(net);
  // The company's books. The month's profit counts as earned here, once, whether or not you take it out.
  const paid=round(books.paid),gross=net+paid+books.overhead,key=k=>`label:${k}:${m}`;Books.openCompany(state);
  Books.post(state,gross,'label-revenue','Your artists\' plays',{account:'company',earn:Math.max(0,net),key:key('in')});
  Books.post(state,-paid,'royalties-paid','Royalties to your artists',{account:'company',key:key('royalties')});Books.post(state,-books.overhead,'overhead','Running the label',{account:'company',key:key('overhead')});
  I.earned+=net;I.lastNet=net;
  I.value=round([...I.roster,...I.past].reduce((n,a)=>n+a.streams*MASTERS_VALUE_PER_STREAM,0));
  if(m>=I.nextScout)scout(state,random);
  return net;
}
// Three years up: a growing artist who's paid fairly re-signs most of the time. Otherwise they go.
function endContract(state,a,random){
  const I=state.imprint,grew=fansOf(state,a)>=a.startFans*1.5,fair=a.royalty>=KIND[a.kind].royalty;
  if(grew&&fair&&random()<.7){a.ends=state.month+TERM;a.royalty+=3;addLog(state,`${a.name} re-signed with ${I.name} for three more years, at ${a.royalty}%.`,'good');return;}
  leave(state,a,grew?'left':'released');
}
function leave(state,a,how){
  const I=state.imprint;I.roster=I.roster.filter(x=>x!==a);I.past.push({...a,ended:state.month,how});
  if(a.rival){
    state.rivals.cast[a.rival].imprint=false;const r=state.rivals.rel[a.rival];
    if(r){r.status=a.kind==='kade'&&how!=='dropped'?'friend':'rival';if(how==='dropped')change(r,{mutual:a.kind==='kade'?-35:-15,intensity:a.kind==='kade'?20:10});note(state,a.rival,'them',how==='dropped'?'Got dropped. Remember that.':`Left ${I.name}.`);}
    if(a.kind==='kade'&&how==='dropped'&&r){r.personality='grudge';message(state,DAY_ONE,'You dropped me. From YOUR label. Wow.');}
  }
  news(state,how==='dropped'?`${I.name} dropped ${a.name}.`:`${a.name} left ${I.name}.`);
  addLog(state,how==='dropped'?`You dropped ${a.name} from ${I.name}.`:`${a.name}'s contract with ${I.name} is over. ${how==='left'?'They\'re moving on.':'You let it run out.'}`,'info');
}
export function drop(state,id){
  const a=state.imprint?.roster.find(x=>x.id===id);if(!a)throw new Error('Not on your label.');
  leave(state,a,'dropped');
}

// ---------- for the screens ----------
export function view(state){
  const I=state.imprint;
  if(!I)return {founded:false,cost:IMPRINT_COST,needs:NEEDS,blocked:foundBlocked(state)};
  return {founded:true,name:I.name,since:I.founded,value:I.value,earned:I.earned,lastNet:I.lastNet??0,
    roster:I.roster.map(a=>({...a,fans:fansOf(state,a),left:a.ends-state.month,recouped:a.balance<=0})),
    prospects:I.prospects.map(p=>({...p,fans:fansOf(state,p),ask:ask(state,p),offers:Object.keys(OFFERS).map(k=>({id:k,...OFFERS[k],...terms(state,p,k),chance:chance(state,p,k),blocked:offerBlocked(state,p,k)}))})),
    nextScout:I.nextScout-state.month,past:I.past.slice(-4).reverse()};
}
