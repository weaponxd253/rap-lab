// The mogul endgame: your own label. Found it, sign artists (your day one, new faces, even a former rival),
// and negotiate from the other side of the desk. Pure rules on state.imprint. docs/career-mode.md section 5 (slice 5).
import {addLog,changeRespect,bizSkill,MASTERS_VALUE_PER_STREAM} from './career.js';
import {rival,relation,change,news,history as note,message,overall,CAST,DAY_ONE} from './rivals.js';
import {LOOKS,NPCS,baseLook} from './looks.js';
import {crossBishop,bishopStatus} from './roster.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Books from './finance.js';
import {runsOwn,clause} from './deal-types.js';
import * as House from './house.js';
import * as Music from './music-world.js';
import {seeded} from './voice.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const pick=(list,random)=>list[Math.floor(random()*list.length)];

export const IMPRINT_COST=100000,START_CASH=50000;   // half sets the company up, half starts its account
export const NEEDS={fans:250000,respect:50};
export const OVERHEAD=500;
const TERM=36,REFUSED_COOLDOWN=6;
// New faces from the city: names and sounds. Portraits come from the looks you didn't pick.
// Some people everybody in the business has heard about: a name, a sound, where they're from.
const HEARD=[['Marcus Saint','lyrical','New York','Writes on the train and records in one take.'],['Jade Monroe','melodic','Atlanta','A voice you remember after one line.'],['Southside Theory','southern','Houston','Two cousins, one microphone.'],['Vinyl Ghost','experimental','Seattle','Nobody has seen their face. Everybody has heard the tape.'],
  ['Della Cruz','commercial','Miami','Writes a chorus while you\'re still talking.'],['Porch Light','story','Memphis','Tells you about one street until you feel you lived there.'],['Rell Hundred','battle','Philadelphia','Has never lost on that corner.'],['Oak & Ivory','melodic','Oakland','One sings, one raps, and they finish each other\'s lines.'],
  ['Tamika Blaze','southern','New Orleans','The whole block knows the words already.'],['Professor Low','lyrical','Detroit','Teaches by day. Really.'],['Kid Meridian','experimental','Chicago','Built the studio, then the songs.'],['Sol Ramirez','story','Los Angeles','Funny until the last verse.']];
const ONE=['Young','Big','Miss','Sir','Tone','Rue','Ace','Velvet','Copper','North','Silk','Ghost'],TWO=['Lennox','Parable','Vega','Marlow','Seven','Okafor','Bright','Cassidy','Domino','Hayes','Quill','Santana'];
export const UNKNOWNS=['Lil Harbor','Mina Voss','Tre Lantern','Yaya Stone','Deacon Lee','Pilot Grey','June Kestrel','Big Ferris','Ola Winter','Slim Cartography','Nettie Blue','Rafe Holloway','Zuri Lane','Mister Tuesday','Cleo Banks','Wes Paperboy','Ines Marrow','Dutch Avenue','Kit Solace','Moses Wray'];   // people nobody has heard of yet (holdings.js)
const NAMES=['Lil Verse','Mara Gold','JaySun','Tiny Phantom','Dex Rivera','Queen Static','Bo Lowkey','Nova Reign','Saber','Cash Quietly','Indigo Mae','Rook'];
const SOUNDS=[['melodic','Sings half of it. The right half.'],['story','Every song is somebody you know.'],['southern','Slow, heavy and sure of it.'],['lyrical','A lyricist with notebooks full of bars.'],['commercial','Hooks for days. Built for radio.'],['battle','Came up in the cyphers. Quick and mean.'],['experimental','Nobody sounds like them. That\'s the point.']];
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
  House.ensure(state);scout(state);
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
export function scout(state){
  const I=House.ensure(state),plan=House.SCOUTING[I.budgets.scouting],size=4+plan.more,random=seeded(`scout:${state.artistId??''}:${state.month}`),m=state.month,list=[],cooling=id=>(I.refused[id]??-99)>m-REFUSED_COOLDOWN;
  if(kadeAvailable(state)&&!cooling(DAY_ONE))list.push({id:DAY_ONE,kind:'kade',rival:DAY_ONE,name:rival(DAY_ONE).name,portraits:rival(DAY_ONE).portraits,talent:overall(rival(DAY_ONE)),blurb:rival(DAY_ONE).blurb});
  for(const r of rivalsAvailable(state).filter(r=>!cooling(r.id)).slice(0,2))list.push({id:r.id,kind:'rival',rival:r.id,name:r.name,portraits:r.portraits,talent:overall(r),blurb:r.blurb});
  const mine=baseLook(state.build).id,faces=[...LOOKS.filter(l=>l.id!==mine),NPCS.find(n=>n.id==='leather-jacket')];
  const all=[...I.roster,...I.past],taken=new Set([...all.map(a=>a.name),...(I.seen??=[])]),worn=new Set([...I.roster,...list].map(a=>a.portraits)),lift=plan.lift+4*((I.staff.ar?.skill??0)/100)+I.level-1;
  for(let i=0;list.length<size&&i<12;i++){
    const free=n=>!taken.has(n)&&!list.some(p=>p.name===n),known=HEARD.filter(h=>free(h[0])),who=known.length&&random()<.6?pick(known,random):null,made=`${pick(ONE,random)} ${pick(TWO,random)}`,left=NAMES.filter(free);
    const name=who?.[0]??pick(left,random)??(free(made)?made:null);if(!name)continue;
    // A face if there's one nobody on the label is wearing; otherwise the screen draws a record with their initials.
    const [sound,blurb]=who?[who[1],who[3]]:pick(SOUNDS,random),look=faces.find(f=>!worn.has(f.portraits));if(look)worn.add(look.portraits);
    list.push(House.person(state,{id:`new-${m}-${i}`,kind:'new',name,portraits:look?.portraits??null,sound,...(who?{region:who[2]}:{}),talent:round(Math.min(92,55+random()*30+lift)),fans:round((500+random()*4500)*(1+(I.level-1)*.6)),blurb}));
  }
  for(const p of I.prospects)if(p.kind==='new')I.seen.push(p.name);I.seen.splice(0,Math.max(0,I.seen.length-24));   // the same faces don't come round again for a while
  for(const p of list)House.person(state,p);I.prospects=list;I.nextScout=m+plan.every;
  return list;
}
// How much artists want to be with you: your name, your numbers, your business sense, and history.
export function appeal(state,p){
  let a=(state.respect-50)/100+Math.log10(Math.max(1,state.fans)/1e5)/5+.2*(bizSkill(state)-.5);
  const rel=p.rival&&state.rivals?.rel[p.rival];
  if(p.kind==='kade'&&rel?.status==='friend')a+=.3;
  else if(rel)a+=(rel.mutual-50)/100;
  const b=bishopStatus(state);if(b==='mentor')a+=.1;else if(b==='rival'&&state.rivals.rel.bishop.intensity>=30)a-=.15;   // he tells people not to sign with you
  a+=(Music.regionalRating(state,p.region)-30)/600+(House.running(state)&&state.imprint?.exec?.05:0);   // your name in their city
  return clamp(a,-.3,.3);
}
export function terms(state,p,offer){
  const o=OFFERS[offer],q=ask(state,p);
  return {advance:round(q.advance*o.advance/500)*500,royalty:clamp(q.royalty+o.royalty,5,60)};
}
export const chance=(state,p,offer)=>clamp(OFFERS[offer].base+appeal(state,p),.05,.97);
export function offerBlocked(state,p,offer){
  const most=House.tier(state).artists;House.ensure(state);if(state.imprint.roster.length>=most)return `${most===5?'Five':most} artists is all you can run.`;
  const t=terms(state,p,offer);return !Books.covers(state,t.advance)?`The advance is $${t.advance.toLocaleString('en-US')}.`:null;
}
// Make an offer. They sign, or they walk and won't hear from you for six months.
export function offer(state,prospectId,offerKind,random=Math.random){
  const I=state.imprint,p=I?.prospects.find(x=>x.id===prospectId);if(!p)throw new Error('They\'re not on your list.');
  const why=offerBlocked(state,p,offerKind);if(why)throw new Error(why);
  const c=chance(state,p,offerKind),t=terms(state,p,offerKind);
  I.prospects=I.prospects.filter(x=>x!==p);
  if(random()>=c){refuse(state,p,offerKind);return {signed:false,chance:c,name:p.name};}
  return {signed:true,chance:c,name:p.name,artist:sign(state,p,t,{warm:offerKind==='generous'})};
}
export function refuse(state,p,offerKind='fair'){
    const I=state.imprint,rel=p.rival&&state.rivals?.rel[p.rival];I.refused[p.id]=state.month;
    if(rel){change(rel,{mutual:p.kind==='kade'&&offerKind==='low'?-12:-4});note(state,p.rival,'them',p.kind==='kade'&&offerKind==='low'?'That\'s what I\'m worth to you?':'Passed on your label.');}
    addLog(state,`${p.name} turned down ${I.name}.${offerKind==='low'?' The offer was too low.':''}`,'bad');
}
// Put them on the roster and pay the advance. t: {advance, royalty} and, from the table, {term, owes, masters}.
export function sign(state,p,t,{warm=false}={}){
  const I=House.ensure(state);
  Books.companyPays(state,t.advance,'artist-advance',`${p.name}'s advance`);I.spent+=t.advance;
  const a={id:p.id,kind:p.kind,rival:p.rival??null,name:p.name,portraits:p.portraits,sound:p.sound??null,talent:p.talent,fans:p.rival?null:p.fans,
    region:p.region,temper:p.temper,potential:p.potential,masters:t.masters??'label',projects:t.owes??0,delivered:0,mood:warm?72:62,signed:state.month,ends:state.month+(t.term??TERM),advance:t.advance,royalty:t.royalty,balance:t.advance,startFans:fansOf(state,p),monthly:0,streams:0,earned:0,releases:0};
  House.person(state,a);Object.assign(a,{track:[],lastOut:state.month,records:0,made:0,top:a.startFans});I.roster.push(a);
  if(p.rival){
    const c_=state.rivals.cast[p.rival];c_.imprint=true;const r=relation(state,p.rival);r.status='artist';r.pending=null;r.intensity=0;change(r,{mutual:warm?15:8});
    note(state,p.rival,'news',`Signed to ${I.name}.`);
    news(state,p.kind==='kade'?`Young Kade signed with ${I.name}. Day ones.`:`${p.name} signed with ${I.name}. Nobody saw that coming.`);
    if(p.kind==='kade')message(state,DAY_ONE,'You remembered. Day ones, for real. Let\'s get it.');
    if(p.kind==='rival')changeRespect(state,2);
  }
  addLog(state,`${p.name} signed with ${I.name}: $${t.advance.toLocaleString('en-US')} advance, ${t.royalty}% royalty.`,'good');
  return a;
}

// ---------- the month ----------
// Your artists grow with your co-sign, release music and make the label money. Contracts end; some re-sign.
export function monthly(state,random=Math.random){
  const I=House.ensure(state);if(!I)return null;
  const m=state.month,cosign=.02*clamp(Math.log10(Math.max(1,state.fans)/1e4),0,3);
  House.before(state);   // projects that are finished, and what your artists want to talk about
  const each=House.perPlay(state),partner=House.partner(state),reach=partner.reach**.5;let gross=0,paid=0,kept=0;
  const pay=(a,share)=>{   // what the plays made, the distributor's part, then theirs until the advance is paid back
    const all=a.monthly*each,left=all*(1-partner.cut),theirs=left*a.royalty/100,recouped=Math.min(a.balance,theirs);
    a.balance=round(a.balance-recouped);a.streams+=a.monthly;gross+=all*share;paid+=(theirs-recouped)*share;const yours=(left-theirs+recouped)*share;kept+=yours;a.earned+=round(yours);
  };
  for(const a of [...I.roster]){
    let f=fansOf(state,a);
    f*=1+House.growth(state,a,f,cosign);
    // Between projects they put out singles of their own. Something you paid for is on its way out through House.take.
    const loose=random()<.25&&!House.active(state,a.id)&&!a.holding,wave=House.take(state,a);
    if(loose){a.releases++;a.lastSingle=m;f+=f*.03*a.talent/70;news(state,`${a.name} dropped a new single on ${I.name}.`);}
    f+=Math.max(0,Math.min(wave.fans,House.ceiling(state,a)*1.15-f));
    setFans(state,a,Math.max(50,f));
    // Plays: the catalogue keeps going, and a new record spikes it.
    a.monthly=round(a.monthly*.6+(f*House.HUM+(loose?f*3*(a.talent/70)**2:0))*reach+wave.plays);
    pay(a,1);
    if(m>=a.ends)endContract(state,a,random);
  }
  // People who left: their old records still sell, for as long as they're yours.
  for(const a of I.past){a.monthly=round((a.monthly??0)*.9);if(a.monthly>50&&stillPays(state,a))pay(a,a.masters==='shared'?.5:1);}
  // The company's books. The month's profit counts as earned here, once, whether or not you take it out.
  // What projects cost was paid when it was spent, so it comes off the profit here and isn't paid again.
  gross=round(gross);paid=round(paid);const cut=round(gross*partner.cut),b=House.bills(state),run=round(OVERHEAD*I.roster.length+b.office),key=k=>`label:${k}:${m}`;Books.openCompany(state);
  const day=gross-cut-paid-run-b.staff-b.scouting-b.names,spent=I.spentNow,net=day-spent,sum=net+I.carry,earn=Math.max(0,sum);I.carry=Math.min(0,sum);I.spentNow=0;
  Books.post(state,gross,'label-revenue','Your artists\' plays',{account:'company',earn,key:key('in')});
  const bill=(n,kind,note,k)=>n&&Books.post(state,-n,kind,note,{account:'company',key:key(k)});
  bill(cut,'distribution',`${partner.label}'s cut`,'cut');bill(paid,'royalties-paid','Royalties to your artists','royalties');bill(run,'overhead','Running the label','overhead');
  bill(b.staff,'label-staff','The label\'s staff','staff');bill(b.scouting,'scouting','Looking for artists','scouting');bill(b.names,'marketing','Keeping your artists seen','names');
  I.earned+=net;I.made+=gross;I.lastNet=net;I.lastEarn=earn;I.lastGross=gross;
  // Worth what the label keeps of them, after the artist and the distributor.
  I.value=round([...I.roster,...I.past].reduce((n,a)=>n+a.streams*MASTERS_VALUE_PER_STREAM*(1-a.royalty/100)*(1-partner.cut)*(a.masters==='shared'?.5:1)*(owned(state,a)?1:0),0));
  House.after(state,{gross,net,out:gross-net,fans:round(I.roster.reduce((n,a)=>n+fansOf(state,a),0))});
  if(m>=I.nextScout)scout(state);
  return net;
}
// Masters that go back to the artist do so ten years after they sign off the label.
const owned=(state,a)=>a.masters!=='artist'||a.ended==null||state.month<a.ended+House.MASTERS_BACK;
export const stillPays=(state,a)=>owned(state,a);
// Three years up: a growing artist who's paid fairly re-signs most of the time. Otherwise they go.
function endContract(state,a,random){
  const I=state.imprint,grew=fansOf(state,a)>=a.startFans*1.5,fair=a.royalty>=KIND[a.kind].royalty;
  // They still owe you records: nobody walks away from that. Six months at a time, a year at most.
  if(a.projects>a.delivered&&!a.quits&&(a.extra??0)<2){a.extra=(a.extra??0)+1;a.ends=state.month+6;addLog(state,`${a.name} still owes ${I.name} ${a.projects-a.delivered} ${a.projects-a.delivered===1?'project':'projects'}. The contract runs six months more.`,'info');return;}
  if(!a.quits&&grew&&fair&&(a.mood??60)>=35&&random()<.7){a.ends=state.month+TERM;a.royalty=Math.min(60,a.royalty+3);a.talked=false;a.extra=0;addLog(state,`${a.name} re-signed with ${I.name} for three more years, at ${a.royalty}%.`,'good');return;}
  leave(state,a,grew||a.quits?'left':'released');
}
export function leave(state,a,how){
  const I=House.ensure(state),f=fansOf(state,a),own=how==='left'&&!a.rival&&(a.venture==='alone'||a.temper==='strategist'||(a.mood??60)<30)&&f>=2e5*House.market(state);
  // The records they were making stay in a drawer. Somebody who grew big enough may put their own name on a door.
  I.projects=I.projects.filter(p=>p.artist!==a.id);I.asks=I.asks.filter(x=>x.artist!==a.id);if(I.opener===a.id)I.opener=null;
  I.roster=I.roster.filter(x=>x!==a);const {track,wave,newFans,...rest}=a;I.past.push({...rest,lastFans:f,ended:state.month,how,own:own||undefined});I.past.splice(0,Math.max(0,I.past.length-40));
  if(a.rival){
    state.rivals.cast[a.rival].imprint=false;const r=state.rivals.rel[a.rival];
    if(r){r.status=a.kind==='kade'&&how!=='dropped'?'friend':'rival';if(how==='dropped')change(r,{mutual:a.kind==='kade'?-35:-15,intensity:a.kind==='kade'?20:10});note(state,a.rival,'them',how==='dropped'?'Got dropped. Remember that.':`Left ${I.name}.`);}
    if(a.kind==='kade'&&how==='dropped'&&r){r.personality='grudge';message(state,DAY_ONE,'You dropped me. From YOUR label. Wow.');}
  }
  news(state,how==='dropped'?`${I.name} dropped ${a.name}.`:own?`${a.name} left ${I.name} and started a label of their own.`:`${a.name} left ${I.name}.`);
  addLog(state,how==='dropped'?`You dropped ${a.name} from ${I.name}.`:`${a.name}'s contract with ${I.name} is over. ${how==='left'?'They\'re moving on.':'You let it run out.'}`,'info');
}
export function drop(state,id){
  const a=state.imprint?.roster.find(x=>x.id===id);if(!a)throw new Error('Not on your label.');
  leave(state,a,'dropped');
}

// ---------- for the screens ----------
export function view(state){
  const I=House.ensure(state);
  if(!I)return {founded:false,cost:IMPRINT_COST,needs:NEEDS,blocked:foundBlocked(state)};
  return {founded:true,name:I.name,since:I.founded,value:I.value,earned:I.earned,lastNet:I.lastNet??0,
    roster:I.roster.map(a=>({...a,fans:fansOf(state,a),left:a.ends-state.month,recouped:a.balance<=0})),
    prospects:I.prospects.map(p=>({...p,fans:fansOf(state,p),ask:ask(state,p),offers:Object.keys(OFFERS).map(k=>({id:k,...OFFERS[k],...terms(state,p,k),chance:chance(state,p,k),blocked:offerBlocked(state,p,k)}))})),
    nextScout:I.nextScout-state.month,past:I.past.slice(-4).reverse()};
}
