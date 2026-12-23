// Where you live (docs/homes.md): the first apartment, and five kinds of home to rent or buy. A better one gives you more
// back each week, the room you walk around in changes, and it costs you every month. Prices and rents follow the years.
// Pure rules on state.living, which a career only has once it looks. Seeded, so the game's own dice are never touched.
// Buying is money changing pockets (finance.js 'home-bought'). Rent and bills go out with the month's living costs.
import * as C from './career.js';
import * as Books from './finance.js';
import * as E from './era.js';
import {level as hard} from './difficulty.js';
import {seeded} from './voice.js';
import {REGIONAL_MARKETS} from './music-data.js';

const round=Math.round,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),sum=(l,f)=>l.reduce((n,x)=>n+f(x),0),usd=n=>`$${round(n).toLocaleString('en-US')}`;
const nice=n=>{const s=n>=1e7?1e5:n>=1e6?25000:n>=1e5?5000:n>=1e4?500:n>=1000?50:10;return Math.max(s,round(n/s)*s);};
const curve=(points,y)=>{if(y<=points[0][0])return points[0][1];for(let i=1;i<points.length;i++){const [a,p]=points[i-1],[b,q]=points[i];if(y<=b)return p+(q-p)*(y-a)/(b-a);}return points.at(-1)[1];};

// ---------- the homes ----------
// price and rent in 1997 money. comfort: energy you get back each week on top of everyone's. talk: the hype of moving in, the first time. moving: what the move costs.
export const HOMES={
  apartment:{label:'Your first apartment',short:'the old apartment',rank:0,comfort:0,talk:0,moving:0,line:'Small, loud and yours. It costs next to nothing.'},
  loft:{label:'Loft',short:'a loft',rank:1,price:160000,rent:1050,comfort:2,talk:2,moving:600,line:'Brick, big windows and room to make noise.'},
  townhouse:{label:'Townhouse',short:'a townhouse',rank:2,price:420000,rent:2500,comfort:3,talk:3,moving:1500,line:'Three floors on a quiet street, with neighbors who nod.'},
  hills:{label:'House in the hills',short:'a house in the hills',rank:3,price:1500000,rent:8000,comfort:4,talk:5,moving:4000,line:'The whole city from the sofa, and nobody next door.'},
  penthouse:{label:'Penthouse',short:'a penthouse',rank:4,price:3800000,rent:18000,comfort:5,talk:6,moving:7000,line:'The top of the building. The elevator opens into your home.'},
  estate:{label:'Estate',short:'an estate',rank:5,price:11000000,rent:null,comfort:6,talk:8,moving:15000,line:'Gates, gardens and a fountain. These are only ever sold.'}
};
export const KINDS=Object.keys(HOMES);
export const kind=id=>HOMES[id]??HOMES.apartment;
export const picture=id=>`assets/homes/${HOMES[id]?id:'apartment'}-exterior.webp`;
const AREAS={loft:['the Old Mill','Canal Yards','the Print Works','Foundry Row'],townhouse:['Linden Street','Garden Row','St. Clair Place','Maple Terrace'],hills:['Ridgeline Road','Canyon Crest','Overlook Drive','Cedar Heights'],penthouse:['the Meridian','Crown Tower','the Alcott','Harbor Point'],estate:['Willowmere','Stonegate','Fairhaven','Bellwood']};
const EXTRAS=['The seller wants it done quickly.','Freshly painted.','The last owner looked after it.','Quiet at night, which is rare.','A short drive from the studios.','It gets the light all morning.'];

// ---------- the years ----------
const PRICES=[[1980,.5],[1989,.85],[1997,1],[2006,2],[2011,1.4],[2016,1.8],[2022,2.7],[2050,4.6]],RENTS=[[1980,.5],[1990,.8],[2000,1.1],[2010,1.6],[2020,2.2],[2050,4]],RATES=[[1980,.13],[1990,.1],[1998,.07],[2004,.06],[2012,.04],[2020,.032],[2024,.068],[2050,.06]];
const when=(state,at=state.month)=>state.startYear+at/12;
export const market=(state,at=state.month)=>curve(PRICES,when(state,at));
const rents=state=>curve(RENTS,when(state))*Math.sqrt(hard(state).rent);
export const rate=state=>curve(RATES,when(state))+.01*(hard(state).pressure-1);
// Where prices are going, in words.
export function climate(state){const now=market(state),was=market(state,Math.max(0,state.month-24));return now>was*1.12?'Prices have been climbing fast.':now>was*1.02?'Prices have been going up.':now<was*.97?'Prices have been falling.':'Prices haven\'t moved much.';}

// ---------- the state ----------
export const EVERY=4,MOST=3,FEE=.06,EARLY=.12,CLOSING=.02,DOWN=[.2,.4],MORTGAGE=180,BEHIND=3;
export function ensure(state){return state.living??={version:1,next:1,at:null,renting:null,owned:[],market:[],refresh:0,been:[],history:[]};}
export const owned=state=>state.living?.owned??[];
export const get=(state,id)=>owned(state).find(x=>x.id===id)??null;
// The home you live in: {type, area, rent?|id?}. The first apartment is part of everyone's living costs.
export function current(state){const L=state.living;if(L?.renting)return {...L.renting,renting:true};const x=L?.at!=null?get(state,L.at):null;return x?{...x,owned:true}:{type:'apartment',area:null};}
export const home=state=>current(state).type;
export const comfort=state=>kind(home(state)).comfort;
export const value=(state,x)=>nice(x.base*market(state));
export const worth=state=>sum(owned(state),x=>value(state,x));
export const loan=(state,x)=>state.finance?.loans.find(l=>l.home===x.id)??null;
export const bills=(state,x)=>round(value(state,x)*.012/12);
export const letFor=(state,x)=>round(kind(x.type).rent==null?value(state,x)*.0035:kind(x.type).rent*(x.base/kind(x.type).price)*curve(RENTS,when(state))*.8);
export const rentIn=state=>sum(owned(state).filter(x=>x.let),x=>letFor(state,x));
// What homes add to a month's rent and bills. A mortgage is paid with your other loans.
export const monthlyCost=state=>(state.living?.renting?.rent??0)+sum(owned(state),x=>bills(state,x));

// ---------- what's going ----------
export function refresh(state){
  const L=ensure(state);
  L.market=KINDS.slice(1).map((type,i)=>{const r=seeded(`home:${state.artistId??''}:${state.month}:${type}`),h=HOMES[type],scale=.85+r()*.35,taken=new Set([...L.owned.map(x=>x.area),L.renting?.area]),areas=AREAS[type].filter(a=>!taken.has(a));
    return {id:L.next+i,type,area:(areas.length?areas:AREAS[type])[Math.floor(r()*(areas.length||AREAS[type].length))],base:round(h.price*scale),scale,price:nice(h.price*scale*market(state)),rent:h.rent==null?null:nice(h.rent*scale*rents(state)),note:EXTRAS[Math.floor(r()*EXTRAS.length)]};});
  L.next+=KINDS.length;L.refresh=state.month+EVERY;return L.market;
}
export function listings(state){const L=ensure(state);if(!state.ended&&(!L.market.length||L.refresh<=state.month))refresh(state);return L.market;}
const listed=(state,id)=>state.living?.market.find(x=>x.id===id)??null;
export const city=state=>REGIONAL_MARKETS.find(c=>c.name===state.build?.scene)?.name??state.build?.scene??'the city';
export const title=x=>`${kind(x.type).label}${x.area?`, ${x.area}`:''}`;
const place=x=>x.type==='apartment'?'your first apartment':`the ${kind(x.type).label.toLowerCase()} ${/(Street|Row|Place|Terrace|Road|Drive|Crest)$/.test(x.area)?'on':'at'} ${x.area}`;
export const moveCost=(state,type)=>round(kind(type).moving*curve(RENTS,when(state)));

// ---------- moving ----------
function arrive(state,type){
  const L=ensure(state),h=kind(type);
  if(!L.been.includes(type)&&h.talk){L.been.push(type);state.hype=clamp(state.hype+h.talk,0,100);return ` People are talking about it.`;}
  return '';
}
function leave(state){const L=ensure(state),was=current(state);if(was.renting)L.history.unshift({type:was.type,area:was.area,from:was.since,to:state.month,how:'rented'});L.history.length=Math.min(L.history.length,20);L.renting=null;L.at=null;return was;}
const settled=state=>state.ended?'This career has ended.':null;
export const RENT_AHEAD=3,INCOME=4;
export function rentBlocked(state,id){
  const x=listed(state,id),why=settled(state)??C.blocked(state,'move');if(!x)return 'Somebody else took it.';if(x.rent==null)return 'It\'s only for sale.';if(why)return why;
  const need=x.rent*RENT_AHEAD+moveCost(state,x.type);if(state.cash<need)return `They want to see three months' rent in the bank. With the move, that's ${usd(need)}.`;
  // A landlord asks what you make. Two years of rent in the bank settles it either way.
  return Books.lastYear(state)/12<x.rent*INCOME&&state.cash<x.rent*24?`They want somebody who makes ${INCOME} times the rent, or has two years of it in the bank.`:null;
}
export function rent(state,id){
  const why=rentBlocked(state,id);if(why)throw new Error(why);const L=ensure(state),x=listed(state,id);C.spend(state,'move');leave(state);
  Books.post(state,-moveCost(state,x.type),'housing',`Moving to ${place(x)}`);L.renting={type:x.type,area:x.area,rent:x.rent,scale:x.scale,since:state.month,raise:state.month+12};L.market=L.market.filter(y=>y!==x);
  C.addLog(state,`You moved to ${place(x)}. ${usd(x.rent)} a month.${arrive(state,x.type)}`,'good');return L.renting;
}
export function moveBlocked(state,id){
  const here=current(state),why=settled(state)??C.blocked(state,'move');
  if(id==='apartment'){if(here.type==='apartment')return 'You live here.';return why;}
  const x=get(state,id);if(!x)return 'You don\'t own that.';if(here.owned&&here.id===id)return 'You live here.';if(x.let)return 'Somebody is renting it. Take it back first.';if(why)return why;
  return state.cash<moveCost(state,x.type)?`Moving costs ${usd(moveCost(state,x.type))}.`:null;
}
// Into a home you own, or back to the first apartment, which is always there.
export function moveTo(state,id){
  const why=moveBlocked(state,id);if(why)throw new Error(why);
  if(id==='apartment'){C.spend(state,'move');leave(state);C.addLog(state,'You moved back to your first apartment. It\'s smaller than you remember, and so are the bills.','info');return;}
  const x=get(state,id);C.spend(state,'move');leave(state);Books.post(state,-moveCost(state,x.type),'housing',`Moving to ${place(x)}`);state.living.at=x.id;
  C.addLog(state,`You moved into ${place(x)}.${arrive(state,x.type)}`,'good');return x;
}

// ---------- buying ----------
// down: 1 for all of it now, or a part and the bank carries the rest for fifteen years.
export function terms(state,x,down=1){
  const price=x.price,paid=down>=1?price:round(price*down),borrow=price-paid,r=rate(state),monthly=borrow?Books.payment(borrow,r,MORTGAGE):0,closing=round(price*CLOSING);
  return {price,down:paid,borrow,rate:r,monthly,closing,now:paid+closing,bills:round(price*.012/12)};
}
export function buyBlocked(state,id,down=1){
  const x=listed(state,id),why=settled(state)??C.blocked(state,'negotiate');if(!x)return 'Somebody else bought it.';if(down<1&&!DOWN.includes(down))return 'The bank won\'t do that.';
  if(owned(state).length>=MOST)return 'Three homes is as many as you can look after. Sell one first.';const t=terms(state,x,down);
  if(state.cash<t.now)return `You need ${usd(t.now)} now${down<1?`: ${round(down*100)}% down and the fees`:', with the fees'}.`;
  if(t.borrow){const others=sum(Books.ensure(state).loans,l=>l.monthly),can=Books.lastYear(state)/12*.35+(state.cash-t.now)/60;if(t.monthly+others>can)return `The bank says no. ${usd(t.monthly)} a month is too much for what you make.`;}
  return why;
}
export function buy(state,id,down=1){
  const why=buyBlocked(state,id,down);if(why)throw new Error(why);const L=ensure(state),x=listed(state,id),t=terms(state,x,down),f=Books.ensure(state),ref=`home:${x.id}`;C.spend(state,'negotiate');
  const o={id:x.id,type:x.type,area:x.area,base:x.base,paid:t.price,since:state.month,let:false};
  if(t.borrow){const l={id:f.nextId++,month:state.month,amount:t.borrow,left:t.borrow,rate:t.rate,monthly:t.monthly,home:x.id};f.loans.push(l);Books.post(state,t.borrow,'loan',`Mortgage on ${place(x)}`,{ref});}
  Books.post(state,-t.price,'home-bought',title(x),{ref});Books.post(state,-t.closing,'housing',`Fees on ${place(x)}`,{ref});
  L.owned.push(o);L.market=L.market.filter(y=>y!==x);C.addLog(state,`You bought ${place(x)} for ${usd(t.price)}${t.borrow?`, ${usd(t.down)} down and ${usd(t.monthly)} a month for fifteen years`:''}.`,'good');return o;
}
export function letBlocked(state,id){const x=get(state,id),here=current(state);return !x?'You don\'t own that.':here.owned&&here.id===id?'You live here.':settled(state);}
export function setLet(state,id,on){const why=letBlocked(state,id);if(why)throw new Error(why);const x=get(state,id);x.let=!!on;C.addLog(state,on?`${title(x)} is rented out for ${usd(letFor(state,x))} a month.`:`${title(x)} is empty and yours again.`,'info');}

// ---------- selling ----------
export const fee=(state,x)=>state.month-x.since<12?EARLY:FEE;
export function saleOf(state,x,part=1){const price=nice(value(state,x)*part),cost=round(price*fee(state,x)),owe=loan(state,x)?.left??0;return {price,fee:cost,gets:price-cost,owe,keep:price-cost-owe,gain:price-cost-x.paid};}
export function sellBlocked(state,id){
  const x=get(state,id);if(!x)return 'You don\'t own that.';const s=saleOf(state,x);
  return settled(state)??(s.keep<0&&state.cash+s.keep<0?`You'd still owe the bank ${usd(-s.keep)}, and you don't have it.`:C.blocked(state,'negotiate'));
}
// What you paid comes back as your own money, and only the rest is a gain. The bank is paid first, and in a forced sale it writes off what's missing.
function close(state,x,s,forced){
  const L=state.living,f=Books.ensure(state),l=loan(state,x),ref=`home:${x.id}`,back=Math.min(s.gets,x.paid);
  if(back)Books.post(state,back,'home-sold',`${title(x)}: what you paid`,{ref});if(s.gets>back)Books.post(state,s.gets-back,'home-gain',`${title(x)}: more than you paid`,{ref});
  if(l){Books.post(state,-(forced?Math.min(l.left,s.gets):l.left),'repayment','Mortgage paid off',{ref});f.loans=f.loans.filter(y=>y!==l);}
  if(L.at===x.id)L.at=null;L.owned=L.owned.filter(y=>y!==x);L.history.unshift({type:x.type,area:x.area,from:x.since,to:state.month,how:forced?'lost':'sold',paid:x.paid,sold:s.price});L.history.length=Math.min(L.history.length,20);
}
export function sell(state,id){
  const why=sellBlocked(state,id);if(why)throw new Error(why);const x=get(state,id),s=saleOf(state,x),lived=current(state).id===id;C.spend(state,'negotiate');close(state,x,s,false);
  C.addLog(state,`You sold ${place(x)} for ${usd(s.price)}, ${usd(Math.abs(s.gain))} ${s.gain>=0?'more':'less'} than you paid after fees.${lived?' You\'re back in your first apartment for now.':''}`,s.gain>=0?'good':'info');return s;
}

// ---------- the month ----------
// After the month's rent has gone out. Three months in the red and the home goes, never the career: the first apartment is always there.
export function monthly(state){
  const L=state.living;if(!L)return null;
  const got=rentIn(state);if(got)Books.post(state,got,'home-rent','Rent from your tenants',{key:`let:${state.month}`});
  if(L.renting&&L.renting.raise<=state.month+1){const r=L.renting,now=nice(kind(r.type).rent*r.scale*rents(state));r.raise+=12;if(now>r.rent){r.rent=now;C.addLog(state,`Your rent goes up to ${usd(now)} a month.`,'info');}}
  if((state.monthsBroke??0)<BEHIND)return null;
  const x=owned(state).find(x=>loan(state,x));
  if(x){const s=saleOf(state,x,.85),lived=L.at===x.id;close(state,x,s,true);C.addLog(state,`The bank took ${place(x)}.${lived?' You\'re back in your first apartment.':''}`,'bad');return 'bank';}
  if(L.renting){const was=leave(state);C.addLog(state,`You couldn't pay, so you're out of ${place(was)}. Your first apartment is still there.`,'bad');return 'landlord';}
  return null;
}
// Behind on a home you could lose: how many months are left, or null.
export function risk(state){const n=state.monthsBroke??0;return n>0&&n<BEHIND&&(state.living?.renting||owned(state).some(x=>loan(state,x)))?BEHIND-n:null;}

// ---------- what to show ----------
// Somewhere better you could carry without feeling it: a year and a half of the rent, or the whole price twice over.
export function better(state){
  if(state.ended)return null;const rank=kind(home(state)).rank;
  const list=KINDS.filter(k=>HOMES[k].rank>rank&&(HOMES[k].rent!=null&&state.cash>=HOMES[k].rent*rents(state)*18||state.cash>=HOMES[k].price*market(state)*2));return list.at(-1)??null;
}
export const year=state=>E.year(state);
