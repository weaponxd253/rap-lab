// What you own that isn't your own music (docs/holdings.md): catalogs of other people's records and songs, independent
// labels, recording studios, stakes in the companies that carry and collect music, and artists you put money behind.
// Everything is bought with your own money and pays you, never the label. Prices follow the years: music was worth
// little when nobody paid for it, and a lot when everybody did again. Pure rules on state.holdings, seeded, so the
// game's own dice are never touched. Buying is money changing pockets (finance.js 'invested'); only what a thing
// makes, and what you sell it for above what you paid, is earned.
import * as C from './career.js';
import * as Books from './finance.js';
import * as Music from './music-world.js';
import * as Rights from './rights.js';
import * as Money from './money.js';
import * as Press from './media.js';
import * as E from './era.js';
import * as House from './house.js';
import * as P from './imprint.js';
import * as Team from './team.js';
import {label as labelOf} from './labels.js';
import {CAST,rival,relation,change,news,history,message} from './rivals.js';
import {REGIONAL_MARKETS} from './music-data.js';
import {seeded} from './voice.js';
import {inflation} from './tour.js';
import {level as hard} from './difficulty.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round,sum=(l,f)=>l.reduce((n,x)=>n+f(x),0);
const usd=n=>`$${round(n).toLocaleString('en-US')}`,nice=n=>{const s=n>=1e7?1e5:n>=1e6?25000:n>=1e5?5000:n>=1e4?500:50;return Math.max(s,round(n/s)*s);};
const roll=(state,...key)=>seeded(`hold:${state.artistId??''}:${key.join(':')}`)(),pick=(l,r)=>l[Math.floor(r()*l.length)];
const curve=(points,y)=>{if(y<=points[0][0])return points[0][1];for(let i=1;i<points.length;i++){const [a,p]=points[i-1],[b,q]=points[i];if(y<=b)return p+(q-p)*(y-a)/(b-a);}return points.at(-1)[1];};

// ---------- the years ----------
// What people pay for a dollar a year of music income, and how much old music makes, by year. A slow swing of its own on top.
const MULTIPLE=[[1980,6],[1990,8],[1999,10],[2003,8],[2009,6.2],[2013,6.8],[2017,8.8],[2021,12.5],[2024,11],[2050,10.5]];
const INCOME={recordings:[[1980,.8],[1990,1],[1999,1.25],[2006,.8],[2013,.65],[2018,.85],[2024,1.05],[2050,1.15]],songs:[[1980,.85],[1999,1.1],[2006,.95],[2013,.9],[2020,1.05],[2050,1.2]]};
const swing=(state,m,name,size)=>{const q=Math.floor(m/9),t=m%9/9,at=i=>(roll(state,'swing',name,i)-.5)*2*size;return 1+at(q)*(1-t)+at(q+1)*t;};
export const multiple=(state,at=state.month)=>curve(MULTIPLE,state.startYear+at/12)*swing(state,at,'market',.08);
export const works=(state,kind,at=state.month)=>curve(INCOME[kind],state.startYear+at/12);
// How prices stand, in words, next to what they usually are; and where they went over the last two years.
export function climate(state){
  const n=multiple(state),was=multiple(state,Math.max(0,state.month-24));
  return {n,word:n<7?'Low':n<9.3?'Normal':n<11.5?'High':'Very high',way:n>was*1.08?'up':n<was*.92?'down':'flat',line:n<7?'Few people want to own music right now, so it goes cheap.':n<9.3?'Buyers and sellers mostly agree on what things are worth.':n<11.5?'More people want to own music than want to sell it.':'Everybody wants to own music. Somebody will pay more than it makes.'};
}

// ---------- the state ----------
export const MOST_OWNED=24;
export const FROM=20000,EVERY=4,YEARS=60;   // the money it takes before anyone shows you anything; months between lists; months you back an artist for
export function ensure(state){return state.holdings??={version:1,next:1,refresh:0,market:[],owned:[],asks:[],history:[],seen:[],made:0,gained:0,spent:0,months:[],out:[]};}
export const started=state=>!!state.holdings;
export const open=state=>started(state)||state.cash>=FROM;
export const get=(state,id)=>state.holdings?.owned.find(x=>x.id===id)??null;
const fix=(state,id)=>{const x=get(state,id);if(!x)throw new Error('You don\'t own that.');return x;};
export const wealth=state=>Math.max(FROM,state.cash+Books.companyCash(state)+worth(state));

// ---------- what a thing makes and what it's worth ----------
// A year of a catalog, at this moment. trend: how much it gains or loses each year.
export const yearly=(state,x)=>x.type==='catalog'?x.base*works(state,x.kind):x.type==='label'?x.base*(.5+.5*works(state,'recordings'))*(x.policy==='squeeze'?1.35:x.policy==='grow'?.8:1):x.type==='studio'?rent(state,x)*12:x.type==='stake'?profit(state,x.co)*PAYS:x.type==='artist'?artistMonth(state,x)*12:0;
const fair=(state,x,shown=x.base)=>x.type==='catalog'?shown*works(state,x.kind)*multiple(state)*clamp(1+x.trend*4,.35,1.25):x.type==='label'?shown*(.5+.5*works(state,'recordings'))*multiple(state)*clamp(1+x.trend*3,.4,1.4):0;
// All of it, whatever part of it is yours.
export function whole(state,x){
  if(x.type==='studio')return x.price*(.45+.55*x.condition/100)*inflation(state)/x.at;
  if(x.type==='stake')return company(state,x.co).value;
  if(x.type==='artist')return artistMonth(state,x)*Math.max(0,x.ends-state.month)*.55;
  return fair(state,x);
}
export const value=(state,x)=>round(whole(state,x)*(x.type==='artist'?1:x.share));
export const worth=state=>round(sum(state.holdings?.owned??[],x=>value(state,x)));
export const expected=state=>round(sum(state.holdings?.owned??[],x=>yearly(state,x)*x.share/12-(x.type==='studio'?upkeep(state,x):0)));

// ---------- catalogs for sale ----------
export const KINDS={recordings:{label:'The recordings',line:'Paid each time a record is sold or played. Goes up and down with how people buy music.'},songs:{label:'The songs',line:'Paid each time a song is used, whoever is singing it. Steadier.'}};
export const ACTS=['The Velvet Eighty','Odessa Crane','Sugar and Slate','Brother Calloway','The Paper Lanterns','Lorna Bright','Midnight Assembly','Delroy Finch','The Corner Quartet','Etta Marlowe','Golden Hour Band','The Ninth Street Horns','Ruby Lamar','The Low Tide Five','Crystal Avenue','DJ Halftime','Sister Monroe','The Understudies','Cassius Bell','The Porchlight Three','Winnie Dupree','Little Emperor','The Sunday Drivers','Marva Sinclair','Big Lonnie Tate','The Glass Orchard','Professor Lyle','Queen of Diamonds','The Late Edition','Harlan Swift'];
const SOUNDS=[[1950,'Soul'],[1950,'Jazz'],[1950,'Blues'],[1965,'Funk'],[1968,'Reggae'],[1974,'Disco'],[1980,'Rap'],[1982,'Rap'],[1986,'R&B'],[1990,'Southern rap']];
const REACH=[[10,'Almost everybody knows one of these.'],[6,'People of a certain age know every word.'],[0,'A small crowd that never left.']];
const LABELS=['Lantern Hill Records','Cold Spring Sound','Redbrick Recordings','Tall Grass Music','Second Avenue Tapes','Harbor Lights Records','Pinewood Street Records','Night Bus Records','Blue Door Music','Marble Stoop Records','Twelve Steps Up','Copper Kettle Records'];
const ROOMS=['Tin Roof Studio','Studio Nine','Cedar House','Glass Floor Studio','Quarry Lane Studio','Tape House','Northlight Studio','Room Four','The Coal Room','Harbor Sound','Second Floor Studio','Old Bank Studio'];
export const FOUNDERS=['Adrian Foy','Bea Kwan','Corey Lyle','Dana Boateng','Gale Ingram','Harper Maddox','Imani Crane','Jules Hollis','Logan Ames','Noor Delgado','Odell Grant','Priya Eastman'];
// Somebody new on the list: not twice in a while.
function fresh(H,list,r,taken){const free=list.filter(n=>!H.seen.includes(n)&&!H.owned.some(x=>x.name===n)&&!taken.includes(n)),n=pick(free.length?free:list.filter(n=>!H.owned.some(x=>x.name===n)),r);if(n){taken.push(n);H.seen.push(n);if(H.seen.length>30)H.seen.shift();}return n;}
const city=r=>pick(REGIONAL_MARKETS,r).name;
function catalog(state,H,r,i,taken){
  const y=E.year(state),size=clamp(wealth(state)*Math.exp(Math.log(.03)+r()*Math.log(.6/.03)),8000*inflation(state),6e7*inflation(state)),to=y-round(1+r()**1.3*Math.min(40,y-1957)),from=Math.max(1955,to-round(2+r()*14)),age=y-to,kind=r()<.55?'recordings':'songs';
  const good=r(),trend=round((age<4?-.2:age<10?-.1:-.05)*1000+good*(age<4?120:85)+(kind==='songs'?10:0))/1000,x={type:'catalog',kind,name:fresh(H,ACTS,r,taken),sound:pick(SOUNDS.filter(([a])=>a<=from+2),r)[1],region:city(r),from,to,songs:round(12+(to-from+1)*(3+r()*9)),trend,base:1,share:1};
  if(!x.name)return null;x.base=size/fair(state,x,1);
  // One in three has something in it you'd want to know first. Somebody who reads books for a living will find it.
  const f=r();x.flaw=f<.17?'padded':f<.33?'claim':null;x.shown=x.base;if(x.flaw==='padded')x.base/=1.4;
  x.ask=nice(fair(state,x,x.shown)*(.86+.36*r()));x.line=REACH.find(([n])=>age>=20&&good>.5?n<=10:n<=(good>.35?6:0))[1];return x;
}
// A rival whose records are for sale: whoever owned them wants the money, and nobody asked the artist.
function rivalCatalog(state,H,r){
  if(!state.rivals||state.month<36||r()>.3)return null;
  const c=CAST.filter(q=>q.id!=='young-kade'&&!H.owned.some(x=>x.rival===q.id)&&!H.sold?.includes(q.id)&&!state.rivals.cast[q.id]?.imprint&&(state.rivals.cast[q.id]?.fans??0)>=1e5&&state.rivals.cast[q.id].fans*.9<wealth(state));if(!c.length)return null;
  const q=pick(c,r),fans=state.rivals.cast[q.id].fans,x={type:'catalog',kind:'recordings',name:q.name,rival:q.id,portraits:q.portraits,sound:'Rap',region:null,from:E.year(state)-8,to:E.year(state)-1,songs:round(30+r()*50),trend:round((-.09+r()*.05)*1000)/1000,base:fans*.16,share:1,flaw:null,line:'Somebody else owns these records and wants to sell. Nobody has told the artist.'};
  x.shown=x.base;x.ask=nice(fair(state,x)*(.98+.2*r()));return x;
}
function indie(state,H,r,taken){
  const size=clamp(wealth(state)*(.12+r()*.6),40000*inflation(state),4e7*inflation(state)),good=r(),x={type:'label',name:fresh(H,LABELS,r,taken),region:city(r),founder:pick(FOUNDERS,r),founded:E.year(state)-round(4+r()*20),acts:round(3+r()*6),trend:round((-.08+good*.15)*1000)/1000,base:1,share:1,mood:62,policy:'theirs'};
  if(!x.name)return null;x.base=size/fair(state,x,1);x.shown=x.base;x.ask=nice(size*(.9+.3*r()));x.line=good>.6?'Small, busy, and everybody there knows why.':good>.3?'Pays its bills and never quite broke through.':'Had a good few years. That was a few years ago.';return x;
}
export const GRADES={local:{label:'Neighborhood studio',price:45000,line:'One room, a good microphone and a queue on Saturdays.'},pro:{label:'Professional studio',price:300000,line:'Two rooms, an engineer who knows both, and bookings all year.'},elite:{label:'Elite studio',price:2000000,line:'The room people fly in for.'}};
function room(state,H,r,taken){
  const rich=wealth(state)/inflation(state),grade=rich>=3e6&&r()<.6?'elite':rich>=5e5&&r()<.65?'pro':'local',x={type:'studio',grade,name:fresh(H,ROOMS,r,taken),region:city(r),condition:round(45+r()*50),price:GRADES[grade].price,at:inflation(state),share:1,mode:'rent'};
  if(!x.name)return null;x.price=x.price*x.at;x.ask=nice(whole(state,x)*(.92+.2*r()));x.line=GRADES[grade].line;return x;
}
export const FUND={small:{label:'Studio money',part:10,times:1,push:0,line:'Pays for the next few songs.'},real:{label:'A real start',part:20,times:2.5,push:.012,line:'A record, a video and a van.'},big:{label:'All the way in',part:30,times:6,push:.024,line:'A year of not worrying about anything but the music.'}};
function hopeful(state,H,r,i,taken){
  const p={id:`act-${state.month}-${i}`,name:fresh(H,P.UNKNOWNS,r,taken),sound:pick(Object.keys(House.SOUNDS),r),talent:round(52+r()*34)};if(!p.name)return null;House.person(state,p);
  return {type:'artist',...p,fans:round((400+r()**2*14000)*House.market(state)),cost:nice((2500+3500*r())*inflation(state)*(p.talent/68)**2*(House.market(state)/House.market({...state,startYear:1985,month:0}))**.45)};
}
export function refresh(state){
  const H=ensure(state),r=seeded(`hold:${state.artistId??''}:list:${state.month}`),taken=[],list=[];
  for(let i=0;i<3;i++)list.push(catalog(state,H,r,i,taken));list.push(rivalCatalog(state,H,r));if(r()<.75)list.push(indie(state,H,r,taken));if(r()<.7)list.push(room(state,H,r,taken));for(let i=0;i<3;i++)list.push(hopeful(state,H,r,i,taken));
  H.market=list.filter(Boolean).map((x,i)=>({...x,id:x.type==='artist'?x.id:`${x.type}:${state.month}:${i}`,key:x.id??null}));H.refresh=state.month+EVERY;return H.market;
}
const listing=(state,id)=>{const x=state.holdings?.market.find(y=>y.id===id);if(!x)throw new Error('That\'s off the market.');return x;};
// The last five years of what it made, as they'd show it to you. The years themselves are in it, not only the music.
export function past(state,x){
  if(x.type!=='catalog'&&x.type!=='label')return [];const y=E.year(state);
  return [5,4,3,2,1].map(k=>({year:y-k,amount:round((k===1?x.shown:x.flaw==='padded'&&!x.checked?x.shown/1.1/(1+x.trend)**(k-1):x.base/(1+x.trend)**(k-1))*(x.type==='catalog'?curve(INCOME[x.kind],y-k+.5):.5+.5*curve(INCOME.recordings,y-k+.5))*(.94+.12*roll(state,'past',x.id,k)))})).filter(p=>p.year>=(x.from??x.founded)+1);
}

// ---------- your time ----------
export const ACTION='invest';
export const running=state=>!!Team.on(state,'business');   // a business manager handles the paperwork
export const workBlocked=state=>running(state)?state.ended?'This career has ended.':null:C.blocked(state,ACTION);
const work=state=>{const why=workBlocked(state);if(why)throw new Error(why);if(!running(state))C.spend(state,ACTION);};
const pay=(state,n,kind,note,x)=>Books.post(state,-n,kind,note,{ref:`hold:${x?.id??''}`});

// ---------- looking closer ----------
export const checkCost=(state,x)=>running(state)||Team.on(state,'attorney')?0:nice(Math.max(250,x.ask*.008));
export function checkBlocked(state,id){const x=listing(state,id);return x.checked?'Already done.':state.cash<checkCost(state,x)?`They charge ${usd(checkCost(state,x))}.`:null;}
export function check(state,id){
  const x=listing(state,id),why=checkBlocked(state,id);if(why)throw new Error(why);const n=checkCost(state,x);if(n)pay(state,n,'legal',`Checking the books: ${x.name}`,x);x.checked=true;
  x.found=x.flaw==='padded'?`Last year had a one-time payment in it. A normal year is about ${usd(x.base*works(state,x.kind))}.`:x.flaw==='claim'?'Somebody else says part of this is theirs. It never went to court.':'Clean. What they told you is what it is.';
  if(x.flaw)x.ask=nice(x.ask*(x.flaw==='padded'?.76:.86));return x.found;
}
// Asking for less, once. They say yes, stay where they are, or sell to somebody who didn't ask.
export const HAGGLE={little:{label:'Ask for 8% off',off:.08,odds:.55},lot:{label:'Ask for 20% off',off:.2,odds:.12}};
export const haggleOdds=(state,k)=>clamp(HAGGLE[k].odds+.25*C.bizSkill(state)+.1*Team.power(state,'attorney')+hard(state).bargain,.03,.92);
export function haggle(state,id,k){
  const H=ensure(state),x=listing(state,id);if(x.haggled)throw new Error('That\'s their last price.');const r=roll(state,'haggle',id,k),odds=haggleOdds(state,k);x.haggled=true;
  if(r<odds){x.ask=nice(x.ask*(1-HAGGLE[k].off));return {result:'yes',say:`Fine. ${usd(x.ask)}, and we're done talking.`};}
  if(k==='lot'&&r>1-.4*(1-odds)){H.market=H.market.filter(y=>y!==x);return {result:'gone',say:'They sold it to somebody else that afternoon.'};}
  return {result:'no',say:'That\'s the price. Somebody will pay it.'};
}

// ---------- buying ----------
export const SHARES={catalog:[.25,.5,1],label:[.3,1],studio:[1]};
export const priceOf=(x,share=1)=>nice(x.ask*share);
export function buyBlocked(state,id,share=1){
  const H=ensure(state),x=H.market.find(y=>y.id===id);if(state.ended)return 'This career has ended.';if(!x)return 'That\'s off the market.';if(!SHARES[x.type]?.includes(share)||x.rival&&share!==1)return 'They won\'t split it that way.';
  if(H.owned.length>=MOST_OWNED)return 'That\'s as much as one person can look after. Sell something first.';return state.cash<priceOf(x,share)?`It costs ${usd(priceOf(x,share))}.`:workBlocked(state);
}
export function buy(state,id,share=1){
  const why=buyBlocked(state,id,share);if(why)throw new Error(why);const H=ensure(state),x=listing(state,id),cost=priceOf(x,share);work(state);
  const {ask,shown,haggled,found,key,...rest}=x,o={...rest,share,paid:cost,since:state.month,earned:0};H.market=H.market.filter(y=>y!==x);H.owned.push(o);
  pay(state,cost,'invested',share<1?`${round(share*100)}% of ${title(o)}`:title(o),o);H.spent+=cost;
  C.addLog(state,`You bought ${share<1?`${round(share*100)}% of `:''}${title(o)} for ${usd(cost)}.`,'good');
  if(x.rival)rivalBought(state,o);else if(x.type==='label'&&share===1)Press.event(state,'labelBought',{label:x.name,city:x.region});else if(x.type==='catalog'&&cost>=250000*inflation(state))Press.event(state,'catalogBought',{artist:x.name});
  return o;
}
export const title=x=>x.type==='catalog'?`${x.name}${/s$/.test(x.name)?'\'':'\'s'} ${x.kind==='songs'?'songs':'recordings'}`:x.type==='stake'?companyOf(x.co).name:x.name;
function rivalBought(state,x){
  const rel=relation(state,x.rival);change(rel,{mutual:-14,intensity:rel.status==='friend'?4:14});history(state,x.rival,'you','Bought their records.');news(state,`${state.build.name} owns ${x.name}'s records now. ${x.name} found out from a newspaper.`,{kind:'label'});
  message(state,x.rival,'So you own my records now. Every time somebody plays me, you get paid. Think about how that sounds.');Press.event(state,'rivalCatalog',{artist:x.name});
}

// ---------- companies you can own a part of ----------
// Made when first asked for: these files import each other, and the names live in the other two.
let COMPANIES=null;
const makeCompanies=(D=House.PARTNERS)=>[
  {id:'regional',kind:'distribution',name:D.regional.label,art:'warehouse',line:D.regional.line,size:260000,pe:7,years:[[1980,.8],[1994,1.2],[2002,.8],[2008,.35],[2014,0]],to:2014},
  {id:'digital',kind:'distribution',name:D.digital.label,art:'digital-distribution',line:D.digital.line,size:9e6,pe:14,years:[[2006,.03],[2009,.12],[2013,.45],[2018,1.4],[2024,2.4],[2050,3]],from:2006},
  {id:'national',kind:'distribution',name:D.national.label,art:'warehouse',line:D.national.line,size:7e6,pe:8,years:[[1980,.7],[1999,1.4],[2008,.7],[2016,.55],[2050,.7]]},
  {id:'major',kind:'distribution',name:D.major.label,art:'major-label',line:D.major.line,size:5e7,pe:9,years:[[1980,.6],[1999,1.4],[2010,.75],[2022,1.5],[2050,1.9]]},
  ...Rights.PUBLISHERS.map((p,i)=>({id:p.id,kind:'publishing',name:p.name,art:'publishing-company',line:['They find the money songs make and send it on.','They look after writers and pitch their songs.','Half of the songs you grew up with are in this building.'][i],size:[5e5,4e6,2.5e7][i],pe:9,years:[[1980,.7],[1999,1.1],[2010,.95],[2022,1.5],[2050,1.8]]}))
];
const allCompanies=()=>COMPANIES??=makeCompanies();
export const companyOf=id=>allCompanies().find(c=>c.id===id);
export const PAYS=.5,STEP=[.02,.05,.1],MOST=.25,PERK=.1;   // half the profit goes to the owners; what you can buy at once; the most they'll let you have; the part that gets you treated like family
const profit=(state,id)=>companyOf(id).size*curve(companyOf(id).years,E.when(state));
export function company(state,id){const c=companyOf(id),y=E.year(state),p=profit(state,id),mine=get(state,`stake:${id}`);return {...c,profit:p,value:p*c.pe*clamp(curve(c.years,E.when(state)+4)/Math.max(.001,curve(c.years,E.when(state))),.12,2.2)**.8*swing(state,state.month,id,.05)*(multiple(state)/8)**.35,here:y>=(c.from??0)&&y<=(c.to??9999)&&p>0,share:mine?.share??0,mine};}
export function outlook(state,id){const c=companyOf(id),y=E.when(state),n=curve(c.years,y+4)/Math.max(.001,curve(c.years,y));return c.to&&c.to-y<=5?'It may not be here in a few years':n>1.6?'Growing fast':n>1.12?'Growing':n<.6?'Shrinking fast':n<.9?'Shrinking':'Steady';}
export const companies=state=>allCompanies().map(c=>company(state,c.id)).filter(c=>c.here);
export const stake=(state,id)=>get(state,`stake:${id}`)?.share??0;
export const perk=(state,id)=>stake(state,id)>=PERK-.001;
export const stakePrice=(state,id,part)=>nice(company(state,id).value*part*1.03);
export function stakeBlocked(state,id,part){
  const c=company(state,id);if(state.ended)return 'This career has ended.';if(!c.here)return 'There\'s nothing to buy.';if(!STEP.includes(part))return 'Choose how much.';if(!c.mine&&ensure(state).owned.length>=MOST_OWNED)return 'That\'s as much as one person can look after. Sell something first.';if(c.share+part>MOST+.001)return `Nobody outside the company can have more than ${MOST*100}%.`;
  return state.cash<stakePrice(state,id,part)?`It costs ${usd(stakePrice(state,id,part))}.`:workBlocked(state);
}
export function buyStake(state,id,part){
  const why=stakeBlocked(state,id,part);if(why)throw new Error(why);const H=ensure(state),cost=stakePrice(state,id,part);work(state);let x=get(state,`stake:${id}`);const had=x?.share??0;
  if(!x){x={id:`stake:${id}`,type:'stake',co:id,share:0,paid:0,since:state.month,earned:0};H.owned.push(x);}
  x.share=round((x.share+part)*1000)/1000;x.paid+=cost;x.since=state.month;H.spent+=cost;pay(state,cost,'invested',`${round(part*100)}% of ${companyOf(id).name}`,x);
  C.addLog(state,`You own ${round(x.share*100)}% of ${companyOf(id).name} now.${had<PERK&&perk(state,id)?companyOf(id).kind==='distribution'?' Your label gets a better price from them from the next contract on.':' They\'ll offer you a bigger part of your own songs.':''}`,'good');return x;
}

// ---------- artists you put money behind ----------
export const MAX_ACTS=6;
export const fundCost=(x,k)=>nice(x.cost*FUND[k].times);
export function fundBlocked(state,id,k){
  const x=ensure(state).market.find(y=>y.id===id);if(state.ended)return 'This career has ended.';if(!x)return 'Somebody else got there first.';if(!FUND[k])return 'Choose how much.';if(state.holdings.owned.filter(y=>y.type==='artist').length>=MAX_ACTS)return `You can look after ${MAX_ACTS} at a time.`;if(state.holdings.owned.length>=MOST_OWNED)return 'That\'s as much as one person can look after. Sell something first.';
  return state.cash<fundCost(x,k)?`It takes ${usd(fundCost(x,k))}.`:workBlocked(state);
}
export function fund(state,id,k){
  const why=fundBlocked(state,id,k);if(why)throw new Error(why);const H=ensure(state),x=listing(state,id),cost=fundCost(x,k);work(state);
  const {cost:_,key,...rest}=x,o={...rest,share:FUND[k].part/100,level:k,paid:cost,since:state.month,ends:state.month+YEARS,earned:0,first:x.fans,top:x.fans};H.market=H.market.filter(y=>y!==x);H.owned.push(o);H.spent+=cost;
  // Money behind somebody is spent, not kept: it comes back only if they do well.
  pay(state,cost,'backing',`Backing ${x.name}`,o);C.addLog(state,`You put ${usd(cost)} behind ${x.name}, for ${FUND[k].part}% of what they make for five years.`,'good');return o;
}
// What an artist makes in a month, from everything: records, shows, shirts.
export const artistMonth=(state,x)=>x.fans*.085*inflation(state)*(.6+.4*works(state,'recordings'));
const top=(state,x)=>10**(4.3+2.5*x.potential**1.8)*House.market(state);
export function word(state,x){const up=x.fans/Math.max(1,x.first),m=House.market(state);return x.fans>=1e6*m?'A star':x.fans>=1.5e5*m?'Broke through':up>=3?'Taking off':up>=1.3?'Growing':state.month-x.since<6?'Just started':'Not moving';}
export function introBlocked(state,id){const x=get(state,id);if(x?.type!=='artist')return 'You don\'t back them.';if(x.helped!=null&&state.month-x.helped<12)return `You did that this year. Again in ${12-(state.month-x.helped)} months.`;return C.blocked(state,ACTION);}
export function introduce(state,id){const why=introBlocked(state,id);if(why)throw new Error(why);const x=fix(state,id);C.spend(state,ACTION);const n=round(Math.min(state.fans*.004,x.fans*.35+500));x.fans+=n;x.helped=state.month;C.addLog(state,`You told people about ${x.name}. ${n.toLocaleString('en-US')} of them listened.`,'good');return n;}
// Bring somebody you backed to your own label's table. They come warm, and you give up your part when they sign.
export function bringBlocked(state,id){const x=get(state,id),I=state.imprint;return x?.type!=='artist'?'You don\'t back them.':!I?'You need a label of your own first.':I.prospects.some(p=>p.id===x.id)?'They\'re on your scouting list.':null;}
export function bring(state,id){const why=bringBlocked(state,id);if(why)throw new Error(why);const x=fix(state,id);House.ensure(state).prospects.unshift({id:x.id,kind:'new',name:x.name,portraits:null,sound:x.sound,region:x.region,temper:x.temper,potential:x.potential,talent:x.talent,fans:x.fans,blurb:'You were there first, and they know it.',backed:true});C.addLog(state,`${x.name} will sit down with ${state.imprint.name}.`,'good');}

// ---------- looking after what you own ----------
// Letting a catalog be used. Only with half of it or more, and once a year: too often and people get tired of it.
export const USES={film:{label:'A film',fee:.25,trend:.006,icon:'sync',line:'Less money. People go and find the song afterwards.'},ad:{label:'A commercial',fee:.75,trend:-.03,icon:'catalog-income',line:'The most money. The song wears out a little.'},sample:{label:'Other artists, to sample',fee:.18,trend:.008,icon:'sample',line:'Small money now, and new songs that lead back to old ones.'}};
const controls=x=>x.share>=.5;
export function useBlocked(state,id){const x=get(state,id);if(x?.type!=='catalog')return 'You don\'t own that.';if(!controls(x))return 'Whoever has the bigger part decides. You need half of it.';const left=(x.used??-99)+12-state.month;return left>0?`You did that this year. Again in ${left} ${left===1?'month':'months'}.`:workBlocked(state);}
export const useFee=(state,x,k)=>nice(yearly(state,x)*x.share*USES[k].fee);
export function use(state,id,k){
  const why=useBlocked(state,id);if(why)throw new Error(why);const x=fix(state,id),u=USES[k],n=useFee(state,x,k);work(state);x.used=state.month;x.trend=clamp(x.trend+u.trend,-.3,Math.max(x.trend,.015));if(k==='sample')x.base*=1.01;if(k==='film')x.base*=1.02;x.earned+=n;ensure(state).made+=n;
  Books.post(state,n,'licensing',`${title(x)}, used in ${k==='film'?'a film':k==='ad'?'a commercial':'new songs'}`,{ref:`hold:${x.id}`});C.addLog(state,`${title(x)}: ${u.label.toLowerCase()} paid you ${usd(n)}.`,'good');return n;
}
// New pressings, a proper booklet, somebody telling the story. How well it goes depends on what was there to find.
export const REISSUE=36;
export const reissueCost=(state,x)=>nice(yearly(state,x)*x.share*.6);
export function reissueBlocked(state,id){const x=get(state,id);if(x?.type!=='catalog')return 'You don\'t own that.';if(!controls(x))return 'Whoever has the bigger part decides. You need half of it.';if(E.year(state)-x.to<5)return 'It\'s too new to bring back.';const left=(x.reissued??-99)+REISSUE-state.month;return left>0?`Again in ${left} ${left===1?'month':'months'}.`:state.cash<reissueCost(state,x)?`It costs ${usd(reissueCost(state,x))}.`:workBlocked(state);}
export function reissue(state,id){
  const why=reissueBlocked(state,id);if(why)throw new Error(why);const x=fix(state,id),n=reissueCost(state,x),r=roll(state,'reissue',id,state.month),up=.03+.2*r**1.5;work(state);pay(state,n,'holding-costs',`A new edition of ${title(x)}`,x);x.base*=1+up;x.trend=clamp(x.trend+.015*r,-.3,Math.max(x.trend,.015));x.reissued=state.month;
  C.addLog(state,`A new edition of ${title(x)} is out. ${up>.14?'A lot of people found it for the first time.':up>.07?'It found some new people.':'The people who already had it bought it again.'}`,'good');return {up,cost:n};
}
export const POLICIES={theirs:{label:'Leave them to it',line:'They know what they\'re doing. Steady.'},grow:{label:'Let them grow',line:'A fifth of the profit goes back in. Pays later.'},squeeze:{label:'Take what you can',line:'A third more money now. It shrinks, and people start leaving.'}};
export function setPolicy(state,id,k){const x=fix(state,id);if(x.type!=='label'||!POLICIES[k])throw new Error('Choose how it runs.');if(x.share<1)throw new Error('You own a part of it. They decide.');x.policy=k;}
export const FOLD_ACTS=2;
export function foldBlocked(state,id){
  const x=get(state,id),I=state.imprint;if(x?.type!=='label')return 'You don\'t own that.';if(x.share<1)return 'You\'d have to own all of it.';if(!I)return 'You need a label of your own first.';if(House.ensure(state).level<2)return 'Your label has to be established first: level 2.';
  if(I.roster.length>=House.tier(state).artists)return 'Your label is full.';return state.month-x.since<6?`They need time to get used to you. In ${6-(state.month-x.since)} months.`:workBlocked(state);
}
// Two labels become one: the best of its artists come to yours, its old records stay with you, and the name goes on a shelf.
export function fold(state,id){
  const why=foldBlocked(state,id);if(why)throw new Error(why);const H=ensure(state),x=fix(state,id),I=House.ensure(state),n=Math.min(FOLD_ACTS,House.tier(state).artists-I.roster.length),came=[];work(state);
  const r=seeded(`hold:${state.artistId??''}:fold:${id}`),size=clamp(yearly(state,x)/inflation(state)*.5,4000,6e5*House.market(state));
  const taken=[...I.roster,...I.past].map(a=>a.name);for(let i=0;i<n;i++){const name=fresh(H,P.UNKNOWNS.filter(q=>!taken.includes(q)),r,taken);if(!name)break;const p=House.person(state,{id:`fold-${x.since}-${state.month}-${i}`,kind:'new',name,portraits:null,sound:pick(Object.keys(House.SOUNDS),r),region:x.region,talent:round(60+r()*24),fans:round(size*(i?.4:1))});came.push(P.sign(state,p,{advance:0,royalty:22,term:36,owes:2,masters:'label'},{warm:x.mood>=60}).name);}
  H.owned=H.owned.filter(y=>y!==x);const y=E.year(state);H.owned.push({id:`catalog:${state.month}:fold${H.next++}`,type:'catalog',kind:'recordings',name:x.name,sound:'Rap',region:x.region,from:Math.min(y-1,x.founded),to:y-1,songs:x.acts*14,trend:Math.min(-.02,x.trend),base:x.base*.55,share:1,paid:x.paid,since:x.since,earned:x.earned,flaw:null,line:`Everything ${x.name} ever put out.`});
  C.addLog(state,`${x.name} is part of ${I.name} now.${came.length?` ${came.join(' and ')} came with it.`:''}`,'good');news(state,`${I.name} took over ${x.name}.`,{kind:'label'});Press.event(state,'labelFolded',{label:x.name,imprint:I.name});return came;
}
// Studios. Rented out it makes money; kept for yourself it saves you money. It wears either way.
export const MODES={rent:{label:'Rent it out',line:'Full bookings. Your own sessions cost half.'},own:{label:'Keep it for you',line:'A third of the bookings. You and your label record there for nothing, or nearly.'}};
export const rent=(state,x)=>x.price*inflation(state)/x.at*.21/12*clamp(x.condition/75,0,1.15)*curve([[1980,1.1],[1999,1.1],[2008,.8],[2016,.7],[2050,.75]],E.when(state))*(x.mode==='own'?.33:1);
export const upkeep=(state,x)=>round(x.price*inflation(state)/x.at*.035/12);
export function setMode(state,id,k){const x=fix(state,id);if(x.type!=='studio'||!MODES[k])throw new Error('Choose how you use it.');x.mode=k;}
export const renovateCost=(state,x)=>nice(x.price*inflation(state)/x.at*.0022*(100-x.condition)*hard(state).cost);
export function renovateBlocked(state,id){const x=get(state,id);if(x?.type!=='studio')return 'You don\'t own that.';if(x.condition>=90)return 'It\'s in great shape.';return state.cash<renovateCost(state,x)?`It costs ${usd(renovateCost(state,x))}.`:null;}
export function renovate(state,id){const why=renovateBlocked(state,id);if(why)throw new Error(why);const x=fix(state,id);pay(state,renovateCost(state,x),'holding-costs',`Fixing up ${x.name}`,x);x.condition=100;C.addLog(state,`${x.name} looks and sounds new again.`,'good');}
export const shape=x=>x.condition>=80?'In great shape':x.condition>=55?'In good shape':x.condition>=30?'Worn':'Falling apart';
// What owning a room does to the price of recording in one like it (career.js, house.js).
const RANK={local:1,pro:2,elite:3};
export function roomPrice(state,room){const l=(state.holdings?.owned??[]).filter(x=>x.type==='studio'&&RANK[x.grade]>=RANK[room]&&x.condition>=20);return !RANK[room]||!l.length?1:l.some(x=>x.mode==='own')?0:.5;}
export const labelRooms=state=>(state.holdings?.owned??[]).some(x=>x.type==='studio'&&RANK[x.grade]>=2&&x.condition>=20&&x.mode==='own')?.75:1;
export const elite=state=>roomPrice(state,'elite')<1;

// ---------- selling ----------
export const SELL={quick:.9,early:.8,stake:.96};
export const sellPrice=(state,x)=>x.type==='artist'?0:nice(value(state,x)*(x.type==='stake'?SELL.stake:state.month-x.since<12?SELL.early:SELL.quick));
export function sellBlocked(state,id){const x=get(state,id);return !x?'You don\'t own that.':x.type==='artist'?'That\'s a promise, not a thing. It runs until it runs out.':null;}
// What you paid comes back as your own money; only the rest is a gain.
function settle(state,x,n){
  const H=ensure(state),back=Math.min(n,x.paid),gain=n-x.paid,ref=`hold:${x.id}`;if(back)Books.post(state,back,'divested',`${title(x)}: what you paid`,{ref});if(gain>0)Books.post(state,gain,'investment-gain',`${title(x)}: more than you paid`,{ref});
  H.gained+=gain;H.owned=H.owned.filter(y=>y!==x);H.asks=H.asks.filter(a=>a.ref!==x.id);file(state,x,{sold:n});return {price:n,gain};
}
function file(state,x,more){const H=ensure(state);H.history.unshift({type:x.type,name:title(x),paid:x.paid,earned:round(x.earned),from:x.since,to:state.month,share:x.share,...more});H.history.length=Math.min(H.history.length,40);}
export function sell(state,id,price=null){
  const why=sellBlocked(state,id);if(why)throw new Error(why);const x=fix(state,id),n=price??sellPrice(state,x),out=settle(state,x,n);if(x.rival)(state.holdings.sold??=[]).push(x.rival);
  C.addLog(state,`You sold ${title(x)} for ${usd(n)}${out.gain?`, ${usd(Math.abs(out.gain))} ${out.gain>0?'more':'less'} than you paid`:''}.`,out.gain>=0?'good':'info');if(n>=1e6*inflation(state))Press.event(state,'holdingSold',{what:title(x)});return out;
}

// ---------- your own recordings ----------
// Letting somebody else run them for five years: they pay now, keep what comes in, and hand them back.
export const LEASE=60,LEASE_ROYALTY=15,LEASE_PAYS=.72;
export const mine=state=>state.songs.filter(s=>s.status==='released'&&(!s.masters||s.masters==='artist')&&!Rights.covered(state.deal,s));
function ahead(state,s){let n=0,m=s.monthlyStreams??0;const d=s.decay??.7,tail=Rights.tail(state,s);for(let i=0;i<LEASE;i++){m*=d;n+=Math.max(m,tail*.99**i);}return n;}
export const leasePrice=(state,ids)=>{const n=sum(mine(state).filter(s=>ids.includes(s.id)),s=>Math.min(ahead(state,s)*C.GROSS_PER_STREAM*Music.revenueFactor(state)*hard(state).pay*Rights.INDEPENDENT*LEASE_PAYS,(s.totalStreams??0)*C.MASTERS_VALUE_PER_STREAM*1.2));return n<100?0:round(n/50)*50;};
export function leaseBlocked(state,ids){if(!ids.length)return 'Choose at least one song.';if(ids.some(id=>!mine(state).some(s=>s.id===id)))return 'Only recordings you own.';if(!Money.buyer(state))return 'Nobody is asking.';return leasePrice(state,ids)<500?'Nobody would pay much for that yet.':workBlocked(state);}
export function lease(state,ids){
  const why=leaseBlocked(state,ids);if(why)throw new Error(why);const to=Money.buyer(state),n=leasePrice(state,ids),songs=mine(state).filter(s=>ids.includes(s.id));work(state);
  for(const s of songs)Object.assign(s,{masters:'label',owner:to,royalty:LEASE_ROYALTY,reverts:state.month+LEASE,again:state.month+LEASE});
  Books.post(state,n,'licensing',`${songs.length} ${songs.length===1?'recording':'recordings'}, licensed for five years`,{ref:`lease:${state.month}`});C.addLog(state,`${labelOf(to).short} runs ${songs.length===1?`"${songs[0].title}"`:`${songs.length} of your recordings`} for five years. They paid ${usd(n)}, and then it all comes back.`,'good');return n;
}

// ---------- people who want something ----------
const ask=(state,kind,x,more={})=>{const H=ensure(state);if(H.asks.length>=3||H.asks.some(a=>a.ref===x.id))return null;const a={id:`${kind}:${x.id}:${state.month}`,kind,ref:x.id,month:state.month,by:state.month+2,...more};H.asks.push(a);return a;};
const cleared=x=>nice(Math.max(500,x.paid*.12));
export const ASKS={
  offer:{title:(s,a,x)=>`Somebody wants to buy ${title(x)}`,say:(s,a,x)=>`"${usd(a.price)}, this month. You paid ${usd(x.paid)}. Think about it."`,icon:'rights/sell',
    options:(s,a,x)=>[{id:'sell',label:`Sell · ${usd(a.price)}`,detail:a.price>=x.paid?`${usd(a.price-x.paid)} more than you paid.`:`${usd(x.paid-a.price)} less than you paid.`},...(a.pushed?[]:[{id:'more',label:'Ask for 15% more',detail:`About ${round(100*moreOdds(s))} in 100 say yes. They might walk.`}]),{id:'no',label:'Keep it',detail:`It makes about ${usd(yearly(s,x)*x.share)} a year.`}],
    go:(s,a,x,o)=>{if(o==='sell'){sell(s,x.id,a.price);return `Sold for ${usd(a.price)}.`;}if(o==='more'){const r=roll(s,'more',a.id);if(r<moreOdds(s)){a.price=nice(a.price*1.15);a.pushed=true;return {keep:true,say:`"${usd(a.price)}. Last word."`};}if(r>.75)return 'They found something else to buy.';a.pushed=true;return {keep:true,say:'"The price is the price."'};}return 'You\'re keeping it.';}},
  claim:{title:(s,a,x)=>`Somebody says part of ${title(x)} is theirs`,say:()=>'"I was in that room. I played on half of it. Nobody ever paid me."',icon:'dispute/company-talk',
    options:(s,a,x)=>[{id:'settle',label:`Pay them · ${usd(cleared(x))}`,detail:'It\'s over, and it\'s fair.',cost:cleared(x)},{id:'share',label:'Give them a part of it',detail:'10% of everything it makes from now on.'},{id:'court',label:`Let a judge decide · ${usd(cleared(x)*.4)}`,detail:`You\'d win about ${round(100*courtOdds(s))} times in 100. Lose, and it costs you a quarter.`,cost:cleared(x)*.4}],
    go:(s,a,x,o)=>{x.flaw=null;if(o==='settle'){pay(s,cleared(x),'legal',`A claim on ${title(x)}`,x);C.changeRespect(s,1);return 'They signed. It\'s all yours, properly this time.';}if(o==='share'){x.base*=.9;C.changeRespect(s,1);return 'They get their part now. People heard about it, and thought well of you.';}
      pay(s,cleared(x)*.4,'legal',`Going to court over ${title(x)}`,x);if(roll(s,'court',a.id)<courtOdds(s))return 'The judge said it was yours.';x.base*=.75;return 'The judge believed them. A quarter of it is theirs.';}},
  back:{title:(s,a,x)=>`${x.name} wants their records back`,say:()=>'"You know what those songs are to me. Name a price I can say out loud."',icon:'rights/reversion',
    options:(s,a,x)=>[{id:'sell',label:`Sell them back · ${usd(backPrice(s,x))}`,detail:'What they\'re worth. No more.'},{id:'half',label:'Give them half',detail:'For nothing. It changes things between you.'},{id:'no',label:'Business is business',detail:'You keep it all, and they won\'t let it go.'}],
    go:(s,a,x,o)=>{const rel=relation(s,x.rival);if(o==='sell'){change(rel,{mutual:14,intensity:-12});history(s,x.rival,'them','Bought their records back from you.');sell(s,x.id,backPrice(s,x));return `${x.name} has their records back.`;}
      if(o==='half'){x.paid=round(x.paid*.5);x.share=.5;x.calm=true;change(rel,{mutual:28,intensity:-25});history(s,x.rival,'you','Gave them half of their records.');news(s,`${s.build.name} gave ${x.name} half of their own records back. Nobody does that.`,{kind:'label'});C.changeRespect(s,3);Press.event(s,'recordsBack',{artist:x.name});return `${x.name} didn't say anything for a while. Then: "Thank you."`;}
      x.calm=true;change(rel,{mutual:-15,intensity:18});history(s,x.rival,'you','Wouldn\'t sell them their own records.');message(s,x.rival,'Keep them, then. I\'ll make better ones about you.');return `${x.name} hung up.`;}},
  founder:{title:(s,a,x)=>`${x.founder} is ready to walk out of ${x.name}`,say:()=>'"I built this with my own hands. You\'re selling the furniture."',icon:'dispute/company-talk',
    options:(s,a,x)=>[{id:'promise',label:'Give them the keys back',detail:'They run it their way again. Less money for you now.'},{id:'pay',label:`Pay them to stay · ${usd(cleared(x))}`,detail:'It buys some time.',cost:cleared(x)},{id:'go',label:'Let them go',detail:'A fifth of the label goes with them.'}],
    go:(s,a,x,o)=>{if(o==='promise'){x.policy='theirs';x.mood=66;return `${x.founder} is back at the desk.`;}if(o==='pay'){pay(s,cleared(x),'holding-costs',`Keeping ${x.founder} at ${x.name}`,x);x.mood=48;return `${x.founder} stays. For now.`;}return gone(s,x);}},
  buyout:{title:(s,a,x)=>`${x.name} wants to buy you out`,say:()=>'"You believed in me when it was me and a bus ticket. Let me make it right and own myself again."',icon:'dispute/renegotiation',
    options:(s,a,x)=>[{id:'take',label:`Take ${usd(a.price)}`,detail:`You put in ${usd(x.paid)}. They\'re free, and grateful.`},{id:'keep',label:'Hold on to it',detail:`Your ${round(x.share*100)}% runs until ${C.dateLabel({startYear:s.startYear,month:x.ends})}.`},{id:'gift',label:'Let them go for nothing',detail:'People will talk about it for years.'}],
    go:(s,a,x,o)=>{if(o==='keep'){x.told=true;return 'They nodded. They\'ll wait.';}const H=ensure(s);if(o==='take'){Books.post(s,a.price,'backed-artists',`${x.name} bought you out`,{ref:`hold:${x.id}`});x.earned+=a.price;H.made+=a.price;}else{C.changeRespect(s,3);news(s,`${s.build.name} tore up ${x.name}'s contract and wished them luck.`,{kind:'label'});}
      H.owned=H.owned.filter(y=>y!==x);file(s,x,{how:'free',fans:x.fans});return o==='take'?`${x.name} owns themselves again.`:`${x.name} cried on the phone. You might have too.`;}}
};
const moreOdds=s=>clamp(.35+.3*C.bizSkill(s)+hard(s).bargain,.1,.8),courtOdds=s=>clamp(.45+.35*Team.power(s,'attorney')+.1*C.bizSkill(s),.2,.9),backPrice=(s,x)=>nice(value(s,x));
function gone(state,x){x.base*=.8;x.trend=clamp(x.trend-.04,-.3,.1);x.mood=55;const n=x.founder;x.founder=FOUNDERS[Math.floor(roll(state,'founder',x.id,state.month)*FOUNDERS.length)];if(x.founder===n)x.founder=FOUNDERS[(FOUNDERS.indexOf(n)+1)%FOUNDERS.length];return `${n} left. ${x.founder} runs ${x.name} now.`;}
export const asks=state=>(state.holdings?.asks??[]).filter(a=>get(state,a.ref)).map(a=>{const x=get(state,a.ref),k=ASKS[a.kind];return {...a,name:title(x),left:a.by-state.month,title:k.title(state,a,x),say:a.reply??k.say(state,a,x),icon:`assets/business/${k.icon}.webp`,options:k.options(state,a,x).map(o=>({...o,why:o.cost>state.cash?`It costs ${usd(o.cost)}.`:null}))};});
export function answer(state,id,option){
  const H=ensure(state),a=H.asks.find(y=>y.id===id),x=a&&get(state,a.ref);if(!x)throw new Error('That\'s settled.');const o=asks(state).find(y=>y.id===id).options.find(y=>y.id===option);if(!o)throw new Error('Pick an answer.');if(o.why)throw new Error(o.why);
  const said=ASKS[a.kind].go(state,a,x,option);if(said?.keep){a.reply=said.say;return said.say;}H.asks=H.asks.filter(y=>y!==a);return said;
}
// Not answering is an answer.
function lapse(state,a,x){
  if(a.kind==='claim'){x.flaw=null;x.base*=.75;C.addLog(state,`You never answered the claim on ${title(x)}. A quarter of it isn't yours any more.`,'bad');}
  if(a.kind==='back'){x.calm=true;change(relation(state,x.rival),{mutual:-10,intensity:10});C.addLog(state,`${x.name} never heard back from you about their records.`,'bad');}
  if(a.kind==='founder')C.addLog(state,gone(state,x),'bad');if(a.kind==='buyout')x.told=true;
}

// ---------- the month ----------
// Called once as a month closes, before the date moves on. Every payment has a key, so a month is never paid twice.
export function monthly(state){
  if(!state.holdings&&state.cash<FROM)return null;const H=ensure(state),m=state.month;if(H.last===m)return null;H.last=m;let all=0;
  for(const a of [...H.asks]){const x=get(state,a.ref);if(!x||a.by<=m){H.asks=H.asks.filter(y=>y!==a);if(x)lapse(state,a,x);}}
  for(const x of [...H.owned]){
    if(x.type==='artist'){grow(state,x);if(state.imprint?.roster.some(a=>a.id===x.id)){H.owned=H.owned.filter(y=>y!==x);file(state,x,{how:'signed',fans:x.fans});continue;}}
    if(x.type==='stake'&&!company(state,x.co).here){const n=nice(x.paid*.05);C.addLog(state,`${companyOf(x.co).name} closed its doors. Your part was worth ${usd(n)} in the end.`,'bad');settle(state,x,n);continue;}
    const n=round(yearly(state,x)*x.share/12*(.88+.24*roll(state,'month',x.id,m))),kind=x.type==='catalog'?'catalog-income':x.type==='artist'?'backed-artists':'holding-income';
    if(n>0&&Books.post(state,n,kind,x.type==='artist'?`Your ${round(x.share*100)}% of ${x.name}`:x.type==='stake'?`${title(x)}: your part of the profit`:title(x),{ref:`hold:${x.id}`,key:`hold:${x.id}:${m}`})){x.earned+=n;all+=n;}
    if(x.type==='studio'){const u=upkeep(state,x);Books.post(state,-u,'holding-costs',`Keeping ${x.name} running`,{ref:`hold:${x.id}`,key:`holdcost:${x.id}:${m}`});x.earned-=u;all-=u;x.condition=round(clamp(x.condition-(x.mode==='own'?.35:.6))*100)/100;}
    age(state,x);
    if(x.type==='artist'&&m>=x.ends){H.owned=H.owned.filter(y=>y!==x);file(state,x,{how:'done',fans:x.fans});C.addLog(state,`Your five years with ${x.name} are up. You put in ${usd(x.paid)} and got ${usd(x.earned)}.`,x.earned>=x.paid?'good':'info');}
  }
  H.made+=all;H.months.push([m,all]);if(H.months.length>36)H.months.shift();
  if(!state.ended){callers(state);if(m+1>=H.refresh){refresh(state);}}
  return all;
}
function age(state,x){
  const drift=t=>{x.trend=round((x.trend+(t-x.trend)*.02)*1e5)/1e5;};
  if(x.type==='catalog'){x.base*=(1+x.trend)**(1/12);drift(-.025);}
  if(x.type==='label'){x.base*=(1+x.trend)**(1/12);if(x.share<1){drift(.005);return;}x.mood=clamp(x.mood+(x.policy==='squeeze'?-2.4:x.policy==='grow'?.4:.3),0,85);x.trend=round((x.trend+((x.policy==='squeeze'?-.16:x.policy==='grow'?.075:.01)-x.trend)*.05)*1e5)/1e5;}
}
function grow(state,x){
  const f=x.fans,up=(.012+.05*(x.talent-50)/50+FUND[x.level].push+(roll(state,'luck',x.id)-.6)*.07+(roll(state,'grow',x.id,state.month)-.5)*.05)*Math.max(-.2,1-f/top(state,x))*(state.month-x.since>36&&f<x.first*2?.3:1);x.fans=Math.max(100,round(f*(1+up)));
  if(x.fans>=1.5e5*House.market(state)&&!x.broke){x.broke=true;C.addLog(state,`${x.name} broke through. You were in the room before anybody.`,'good');news(state,`Everybody is asking who paid for ${x.name}'s first record. It was ${state.build.name}.`,{kind:'label'});Press.event(state,'backedBroke',{artist:x.name});C.changeRespect(state,1);}
  x.top=Math.max(x.top,x.fans);
}
// At most one new caller a month.
function callers(state){
  const H=state.holdings,m=state.month;
  for(const x of H.owned){
    const held=m-x.since;
    if(x.flaw==='claim'&&held>=4&&roll(state,'claim',x.id,m)<.05&&ask(state,'claim',x))return;
    if(x.rival&&!x.calm&&held>=6&&roll(state,'back',x.id,m)<.12&&ask(state,'back',x))return;
    if(x.type==='label'&&x.share===1&&x.mood<25&&ask(state,'founder',x))return;
    if(x.type==='artist'&&x.broke&&!x.told&&x.ends-m>=10&&roll(state,'buyout',x.id,m)<.08&&ask(state,'buyout',x,{price:nice(artistMonth(state,x)*x.share*(x.ends-m)*(.5+.25*roll(state,'price',x.id,m)))}))return;
  }
  const big=H.owned.filter(x=>['catalog','label','studio'].includes(x.type)&&m-x.since>=12&&!x.rival);if(!big.length||roll(state,'caller',m)>.05+.02*Math.min(4,big.length))return;
  const x=big[Math.floor(roll(state,'which',m)*big.length)];ask(state,'offer',x,{price:nice(value(state,x)*(.95+.4*roll(state,'bid',m)))});
}
// Everything in one line, for the Money tab, the reports and the end of a career.
export function view(state){const H=state.holdings;if(!H)return {n:0,worth:0,month:0,asks:0};return {n:H.owned.length,worth:worth(state),month:H.months.at(-1)?.[1]??0,asks:H.asks.length};}
