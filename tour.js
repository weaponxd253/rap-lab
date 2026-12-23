// Touring, part one (phase 7.7 slice 8). Pure functions with no Phaser or browser code, so they run under `node --test`.
// Plan a tour on one screen, then take it on the road:
//   the type     local, regional, national, international or world, each unlocked by how many people you draw;
//   the cities   from the destination atlas (more cities share its pictures). Each city's demand comes from your fans
//                there (your home city most), the city's taste against your songs, your streams, and the fans earlier
//                tours won there;
//   the price    cheap, fair, high or premium: higher prices sell fewer tickets;
//   the route    the order of the cities: long legs cost money and stamina, and an ocean means flying;
//   transport    van, tour bus or flights; lodging, motels or hotels. Better costs more and saves stamina.
// On the road, three dates a week. Each week you play the biggest date yourself (a show, career.js finishShow with
// the date's terms) and the others resolve from how you've been playing and how tired you are. Every date settles:
// tickets, the promoter's share, travel and lodging. While you're out you can write on the bus, but you can't record,
// release or play at home.
// Part two (slice 9): an opener and a crew (DJ, tour manager, security, sound engineer), rehearsal days before the first
// date, rest days between dates, merch ordered before you go and sold at every date, and the album and anniversary tours.
import * as Merch from './merch.js';
import * as Team from './team.js';
import {addLog,weekIndex,WEEKS_PER_MONTH,spend,blocked} from './career.js';
import * as R from './rivals.js';
import {seeded} from './voice.js';
import * as Live from './live.js';
import * as E from './era.js';
import * as Media from './media.js';
import {GRADES} from './freestyle.js';
import * as LC from './livecareer.js';
import * as Fashion from './fashion.js';
import * as Music from './music-world.js';
import * as Books from './finance.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const round50=n=>Math.round(n/50)*50;

// ---------- cities ----------
// art: the panel of destinations.webp (4×2: New York, Los Angeles, Atlanta, Chicago; Houston, London, Paris, Tokyo).
// taste: what the city's crowd leans to (lyrical, party, street, trend). area: na (North America), eu, asia.
export const DESTINATIONS_ART='assets/live/destinations.webp';
export const CITIES=[
  {id:'new-york',name:'New York',region:'East Coast',area:'na',lat:40.7,lon:-74,art:0,taste:'lyrical'},
  {id:'philadelphia',name:'Philadelphia',region:'East Coast',area:'na',lat:40,lon:-75.2,art:0,taste:'street'},
  {id:'boston',name:'Boston',region:'East Coast',area:'na',lat:42.4,lon:-71.1,art:0,taste:'lyrical'},
  {id:'los-angeles',name:'Los Angeles',region:'West Coast',area:'na',lat:34,lon:-118.2,art:1,taste:'party'},
  {id:'oakland',name:'Oakland',region:'West Coast',area:'na',lat:37.8,lon:-122.3,art:1,taste:'street'},
  {id:'atlanta',name:'Atlanta',region:'South',area:'na',lat:33.7,lon:-84.4,art:2,taste:'trend'},
  {id:'miami',name:'Miami',region:'South',area:'na',lat:25.8,lon:-80.2,art:2,taste:'party'},
  {id:'chicago',name:'Chicago',region:'Midwest',area:'na',lat:41.9,lon:-87.6,art:3,taste:'lyrical'},
  {id:'detroit',name:'Detroit',region:'Midwest',area:'na',lat:42.3,lon:-83,art:3,taste:'street'},
  {id:'memphis',name:'Memphis',region:'South',area:'na',lat:35.15,lon:-90.05,art:4,taste:'street'},
  {id:'seattle',name:'Seattle',region:'Northwest',area:'na',lat:47.6,lon:-122.3,art:1,taste:'lyrical'},
  {id:'toronto',name:'Toronto',region:'Canada',area:'na',lat:43.7,lon:-79.4,art:3,taste:'trend'},
  {id:'houston',name:'Houston',region:'South',area:'na',lat:29.8,lon:-95.4,art:4,taste:'street'},
  {id:'new-orleans',name:'New Orleans',region:'South',area:'na',lat:29.95,lon:-90.1,art:4,taste:'party'},
  {id:'london',name:'London',region:'Europe',area:'eu',lat:51.5,lon:-.1,art:5,taste:'trend'},
  {id:'amsterdam',name:'Amsterdam',region:'Europe',area:'eu',lat:52.4,lon:4.9,art:5,taste:'party'},
  {id:'paris',name:'Paris',region:'Europe',area:'eu',lat:48.9,lon:2.35,art:6,taste:'lyrical'},
  {id:'berlin',name:'Berlin',region:'Europe',area:'eu',lat:52.5,lon:13.4,art:6,taste:'street'},
  {id:'tokyo',name:'Tokyo',region:'Asia',area:'asia',lat:35.7,lon:139.7,art:7,taste:'trend'}
];
export const city=id=>CITIES.find(c=>c.id===id)??null;
export const cityPosition=i=>`${(i%4)*100/3}% ${Math.floor(i/4)*100}%`;
export const home=state=>CITIES.find(c=>c.name===state.build?.scene)??city('new-york');
export function km(a,b){
  const r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lon-a.lon)*r;
  const h=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;
  return Math.round(12742*Math.asin(Math.sqrt(h)));
}

// ---------- tour types ----------
// draw: the people you'd pull on your own with no ceiling (career.js expectedCrowd before the room caps it).
export const TYPES={
  local:{label:'Local mini-tour',min:3,max:5,draw:120,reach:(s,c)=>c.area==='na'&&km(home(s),c)<=1000,blurb:'Three to five dates near home. Van territory.'},
  regional:{label:'Regional tour',min:4,max:8,draw:400,reach:(s,c)=>c.area==='na'&&km(home(s),c)<=2500,blurb:'Your part of the country, and the cities around it.'},
  national:{label:'National tour',min:6,max:12,draw:1500,reach:(s,c)=>c.area==='na',blurb:'Coast to coast.'},
  international:{label:'International tour',min:6,max:12,draw:4000,reach:(s,c)=>c.area!=='asia',blurb:'Home and Europe. Somebody needs a passport.'},
  world:{label:'World tour',min:8,max:16,draw:12000,reach:()=>true,blurb:'Every continent that knows your name.'},
  // boost: more people want in; elasticity: how much the price puts them off; needs: the album it's built on.
  album:{label:'Album tour',min:5,max:12,draw:400,needs:'album',boost:1.2,reach:(s,c)=>c.area==='na'||c.area==='eu'&&draw(s)>=4000,blurb:'Built around the new album. Every date sells it.'},
  anniversary:{label:'Anniversary tour',min:4,max:10,draw:300,needs:'anniversary',boost:1.3,elasticity:.8,reach:(s,c)=>c.area!=='asia',blurb:'Years after a classic, the people who grew up on it come back, and they pay for it.'}
};
export const draw=state=>Math.round(30+state.fans*.03+state.hype*2);
// The album a tour is built on: one out in the last year, or a classic (critics 75+) ten years old or more.
export const ALBUM_RECENT=12,ANNIVERSARY_MONTHS=120,CLASSIC=75;
export function albumFor(state,type){
  const list=state.albums??[];
  if(type==='album')return [...list].reverse().find(a=>state.month-a.month<=ALBUM_RECENT)??null;
  if(type==='anniversary')return list.filter(a=>state.month-a.month>=ANNIVERSARY_MONTHS&&(a.critic??0)>=CLASSIC).sort((a,b)=>b.critic-a.critic)[0]??null;
  return null;
}
const regionalAccess=(state,type)=>type==='regional'&&Music.opportunities(state,Music.hometown(state).id).includes('touring')||type==='national'&&draw(state)>=800&&Music.opportunities(state,Music.hometown(state).id).includes('national');
export const unlocked=(state,type)=>LC.tourAllowed(state,type)&&(draw(state)>=TYPES[type].draw||regionalAccess(state,type))&&(!TYPES[type].needs||!!albumFor(state,type));
export function lockedWhy(state,type){
  const t=TYPES[type];
  if(!LC.tourAllowed(state,type))return LC.tourEraWhy(state,type);
  if(t.needs==='album'&&!albumFor(state,type))return 'Release an album first: the tour runs for a year after it.';
  if(t.needs==='anniversary'&&!albumFor(state,type))return 'Needs a classic (critics 75 or more) ten years old.';
  return draw(state)<t.draw&&!regionalAccess(state,type)?`Draw about ${t.draw.toLocaleString('en-US')} people to unlock, or build a strong regional following.`:null;
}
export const DATES_PER_WEEK=3;

// ---------- demand and money ----------
// Prices and costs move with the years.
export function inflation(state){const y=E.year(state);return y<1990?.6:y<2000?1:y<2010?1.4:y<2020?1.9:2.3;}
export const PRICES={cheap:{label:'Cheap',f:.75},fair:{label:'Fair',f:1},high:{label:'High',f:1.35},premium:{label:'Premium',f:1.8}};
export const ELASTICITY=1.4;
export const TICKET=[0,8,10,15,25,40,60,80];
export const PROMOTER_SHARE=.25;
// Where your fans are: a big share at home, some in your region, less across the country, and abroad once
// the music travels (more in the streaming years). Fans earlier tours won in a city add to it.
export function cityFans(state,c){
  const local=Music.regionalFans(state,c.id);if(local!=null)return local;
  const h=home(state),y=E.year(state);
  let w=c.id===h.id?.3:c.region===h.region?.12:c.area==='na'&&h.area==='na'?.06:c.area==='eu'?(y>=2008?.05:.025):(y>=2010?.03:.012);
  if(h.area!=='na'&&c.area===h.area&&c.id!==h.id)w=.12;
  return Math.round(state.fans*w+(state.tours?.cities?.[c.id]??0));
}
// How well your songs fit the city's taste, 0–1.
export function tasteFit(state,c){
  const out=state.songs.filter(s=>s.status==='released');if(!out.length)return .5;
  if(Music.region(c.id))return out.reduce((n,s)=>n+(s.musicReception?.regions?.[c.id]??Music.evaluate(state,s).regions[c.id])/100,0)/out.length;
  const fit={lyrical:s=>['lyrical','storytelling'].includes(s.type),party:s=>s.type==='commercial',street:s=>s.type==='diss'||s.type==='experimental',trend:s=>(s.monthlyStreams??0)>=1e5||s.breakout};
  return out.filter(fit[c.taste]).length/out.length;
}
// Tickets the city wants at a fair price. With a plan: an album or anniversary tour, and the opener's fans, add to it.
export function demand(state,c,p=null){
  const streams=state.songs.reduce((n,s)=>n+(s.status==='released'?s.monthlyStreams??0:0),0);
  const share=cityFans(state,c)/Math.max(1,state.fans);
  return Math.round((20+cityFans(state,c)*.05+state.hype*3+streams*share*.002*LC.rules(state).streams)*(.85+.3*tasteFit(state,c))*boost(state,p));
}
export const boost=(state,p)=>p?(TYPES[p.type]?.boost??1)*(1+openerLift(state,p.crew?.opener)):1;
// The room for a city: the smallest that holds what it wants, from a club up.
// A room a little smaller than the demand sells out; much smaller turns too many away.
export const OVERSELL=1.4;
export function roomFor(state,c,p=null){
  const d=demand(state,c,p),top=LC.rules(state).maxTier,rooms=Live.VENUES.filter(v=>v.tier>=2&&v.tier<=top);
  return rooms.find(v=>d<=v.max*OVERSELL)??rooms.at(-1);
}
export const ROOM_KIND={2:'club',3:'nightclub',4:'theater',5:'concert hall',6:'arena',7:'stadium'};
export function fairPrice(state,v){return Math.round(TICKET[v.tier]*inflation(state));}
export function ticketsSold(state,c,v,price,p=null){
  const f=PRICES[price]?.f??1,el=p?TYPES[p.type]?.elasticity??ELASTICITY:ELASTICITY;
  return Math.round(Math.min(v.max,demand(state,c,p)*f**-el));
}

// ---------- crew, opener, rehearsals, rest days and merch (slice 9) ----------
// Each crew member costs money a date. The DJ and the sound engineer lift the dates you don't play; the tour manager
// keeps things from going wrong; security and the sound engineer stop the trouble that's theirs to stop.
// staff: the panel of live/staff.webp; icon: the panel of live/touring-icons.webp.
export const CREW={
  dj:{label:'DJ',cost:120,icon:5,form:.03,blurb:'Somebody on the decks who knows your records. The nights you don\'t play go better.'},
  manager:{label:'Tour manager',cost:250,icon:7,blurb:'Keeps the days on time. Without one, more goes wrong.'},
  security:{label:'Security',cost:150,icon:6,blurb:'Trouble in the crowd and hands on the merch table stop at them.'},
  sound:{label:'Sound engineer',cost:180,icon:8,form:.03,blurb:'Your own ears at the desk: no dead mics, no wrong instrumental, better nights.'}
};
// What each crew member keeps from happening at the shows you play (incidents.js ids), and a rest day before a date
// protects the voice.
export const SHIELD={manager:['promoter-dispute'],security:['rival-shows-up'],sound:['mic-fails','instrumental-switch']};
export const crewOn=(p,k)=>!!p?.crew?.[k];
export function crewCost(state,p){
  const per=Object.keys(CREW).filter(k=>crewOn(p,k)&&!(k==='manager'&&Team.on(state,'tour'))).reduce((n,k)=>n+CREW[k].cost,0);   // your own tour manager is on a salary
  return Math.round(per*inflation(state)*LC.rules(state).production)+openerFee(state,p?.crew?.opener);
}
// The opener: an artist from the cast, smaller than you, who isn't at war with you. Their fans come to the shows.
const fansOf=(state,id)=>state.rivals?.cast?.[id]?.fans??R.rival(id)?.fans??0;
const hostile=(state,id)=>(state.rivals?.rel?.[id]?.intensity??0)>=50;
export function openers(state){
  return R.CAST.filter(r=>!hostile(state,r.id)&&fansOf(state,r.id)<=state.fans*1.2&&fansOf(state,r.id)>=Math.min(2000,state.fans*.05))
    .sort((a,b)=>fansOf(state,b.id)-fansOf(state,a.id)).slice(0,4).map(r=>r.id);
}
export function openerFee(state,id){return id?round50((60+fansOf(state,id)*.004)*inflation(state)):0;}
export function openerLift(state,id){return id?Math.min(.25,.05+.3*fansOf(state,id)/Math.max(1,state.fans)):0;}
// Rehearsal days before the first date: a hired room, the set comes easier, the first week is prepared.
export const REHEARSAL=200,MAX_REHEARSAL=3;
export const rehearsalCost=(state,p)=>Math.round((p?.rehearse??0)*REHEARSAL*inflation(state));
// A rest day after a date: a night with no show, one more night's lodging, stamina back and the voice saved.
export const REST_DAY=10;
// Merch: order stock as a share of the tickets you expect, pay for it up front, sell it at the table every night.
export const MERCH={none:{label:'None',f:0},small:{label:'A few boxes',f:.08},medium:{label:'A van load',f:.16},large:{label:'Everything',f:.3}};
export const MERCH_UNIT=6,MERCH_PRICE=20,MERCH_VENUE=.2;
export const merchPrice=state=>Math.round(MERCH_PRICE*inflation(state)*LC.rules(state).merch);
export const merchBuyers=(d,perf,album=false)=>Math.round(d.sold*(.08+.12*perf)*(album?1.2:1));

// What can go wrong on a date. stop: the crew member who stops it. The tour manager makes all of it rarer.
export const MISHAPS=[
  {id:'gear',text:'Gear left at the last venue. Rentals for the night',cost:250},
  {id:'breakdown',text:'A breakdown on the way in. The repair',cost:400,road:true},
  {id:'loadin',text:'A late load-in and no soundcheck.',perf:-.06,stop:'sound'},
  {id:'damage',text:'Trouble in the crowd. The venue billed for the damage',cost:500,stop:'security'},
  {id:'stolen',text:'Half the night\'s merch walked off the table.',merch:.5,stop:'security'}
];
export const mishapChance=(p,state=null)=>crewOn(p,'manager')?.06*(1-.7*(state?Team.power(state,'tour'):0)):.2;
export function mishap(state,p,d,random=Math.random){
  if(random()>=mishapChance(p,state))return null;
  const list=MISHAPS.filter(m=>!(m.stop&&crewOn(p,m.stop))&&!(m.road&&d.mode==='flights'));
  if(!list.length)return null;
  const m=list[Math.floor(random()*list.length)];
  return {id:m.id,text:m.text,cost:m.cost?Math.round(m.cost*inflation(state)):0,perf:m.perf??0,merch:m.merch??0};
}

// Transport and lodging: cost per date and the stamina each takes.
export const TRANSPORT={
  van:{label:'Van',icon:4,cost:km=>60+km*.5,stamina:6,maxKm:1500,blurb:'Cheap, cramped and slow. No oceans.'},
  bus:{label:'Tour bus',icon:0,cost:km=>350+km*1.2,stamina:2,maxKm:5000,blurb:'Bunks, a lounge, a driver. You can write on it.'},
  flights:{label:'Flights',icon:1,cost:km=>4*(150+km*.12),stamina:3,blurb:'Fast and expensive. Airports wear on you too.'}
};
export const LODGING={
  motel:{label:'Cheap motels',icon:2,cost:90,stamina:3,blurb:'Thin walls, early checkout.'},
  hotel:{label:'Good hotels',icon:2,cost:320,stamina:-3,blurb:'You actually sleep.'}
};
export const BASE_DRAIN=5,REST=25;   // stamina a date takes before travel and beds; what the days between weeks give back
const ocean=(a,b)=>a.area!==b.area;
// How each leg travels: an ocean, or a leg too long for the van or bus, flies.
export function legMode(plan,a,b){const t=TRANSPORT[plan.transport];return !a?plan.transport:ocean(a,b)||(t.maxKm&&km(a,b)>t.maxKm)?'flights':plan.transport;}

// ---------- the plan ----------
export function ensure(state){state.tours??={cities:{},history:[]};state.tours.cities??={};state.tours.history??=[];return state.tours;}
// A first plan for a type: the cities in reach with the most demand, routed from home.
export function plan(state,type){
  const t=TYPES[type],list=CITIES.filter(c=>t.reach(state,c)).sort((a,b)=>demand(state,b)-demand(state,a)).slice(0,Math.max(t.min,Math.min(t.max,6+Math.floor(draw(state)/4000))));
  const p={type,cities:list.map(c=>c.id),price:'fair',transport:type==='local'?'van':'bus',lodging:'motel',crew:{opener:null,dj:false,manager:!!Team.on(state,'tour'),security:false,sound:false},rehearse:0,rest:[],merch:'none'};
  p.cities=bestRoute(state,p.cities);return p;
}
// Nearest city next, starting from home.
export function bestRoute(state,ids){
  let at=home(state),left=[...ids],out=[];
  while(left.length){left.sort((a,b)=>km(at,city(a))-km(at,city(b)));const n=left.shift();out.push(n);at=city(n);}
  return out;
}
export function addCity(state,p,id){if(!p.cities.includes(id)&&p.cities.length<TYPES[p.type].max&&TYPES[p.type].reach(state,city(id)))p.cities.push(id);return p;}
export function removeCity(p,id){if(p.cities.length>TYPES[p.type].min){p.cities=p.cities.filter(x=>x!==id);p.rest=(p.rest??[]).filter(x=>x!==id);}return p;}
export function toggleRest(p,id){p.rest??=[];p.rest=p.rest.includes(id)?p.rest.filter(x=>x!==id):[...p.rest,id];return p;}
export function toggleCrew(p,k){p.crew??={};p.crew[k]=!p.crew[k];return p;}
export function move(p,id,d){const i=p.cities.indexOf(id),j=i+d;if(i<0||j<0||j>=p.cities.length)return p;[p.cities[i],p.cities[j]]=[p.cities[j],p.cities[i]];return p;}
// One date's numbers before it's played.
function dateFigures(state,p,c,prev){
  const v=roomFor(state,c,p),price=Math.round(fairPrice(state,v)*PRICES[p.price].f),sold=ticketsSold(state,c,v,p.price,p);
  const from=prev??home(state),leg=km(from,c),mode=legMode(p,from,c),inf=inflation(state);
  const gross=sold*price,share=Math.round(gross*PROMOTER_SHARE);
  const rest=(p.rest??[]).includes(c.id),travel=Math.round(TRANSPORT[mode].cost(leg)*inf),lodging=Math.round(LODGING[p.lodging].cost*inf*(rest?2:1)),crew=crewCost(state,p);
  const drain=BASE_DRAIN+TRANSPORT[mode].stamina+LODGING[p.lodging].stamina+(leg>1500?3:0)-Team.roadEase(state);
  return {city:c.id,venue:v.id,capacity:v.max,price,sold,gross,share,travel,lodging,crew,net:gross-share-travel-lodging-crew,leg,mode,drain,rest,demand:demand(state,c,p)};
}
// The whole plan, date by date, with totals and the stamina it would leave you.
export function estimate(state,p){
  let prev=null,stamina=startStamina(state),low=stamina;const dates=[];
  for(const id of p.cities){const c=city(id),d=dateFigures(state,p,c,prev);d.rested=!!dates.at(-1)?.rest;stamina=clamp(stamina-d.drain);low=Math.min(low,stamina);d.stamina=stamina;
    stamina=clamp(stamina+(d.rest?REST_DAY:0)+(dates.length%DATES_PER_WEEK===DATES_PER_WEEK-1?REST:0));dates.push(d);prev=c;}
  const sum=k=>dates.reduce((n,d)=>n+d[k],0),sold=sum('sold');
  const stock=Math.round(sold*(MERCH[p.merch??'none']?.f??0)),merchCost=Math.round(stock*MERCH_UNIT*inflation(state)),album=p.type==='album';
  const merchSold=Math.min(stock,dates.reduce((n,d)=>n+merchBuyers(d,.7,album),0)),merch=Math.round(merchSold*merchPrice(state)*(1-MERCH_VENUE));
  const rehearse=rehearsalCost(state,p),upfront=merchCost+rehearse;
  return {dates,weeks:Math.ceil(dates.length/DATES_PER_WEEK),sold,capacity:sum('capacity'),gross:sum('gross'),share:sum('share'),travel:sum('travel'),lodging:sum('lodging'),crew:sum('crew'),
    stock,merchCost,merchSold,merch,rehearse,upfront,net:sum('net')+merch-upfront,lowStamina:low,km:sum('leg'),album:albumFor(state,p.type)?.id??null};
}
export const startStamina=state=>Math.round(clamp((state.energy??60)+25));
// What stands in the way of going.
export function launchBlocked(state,p){
  if(state.tour&&state.tour.status==='road')return 'You\'re already on tour.';
  if(!unlocked(state,p.type))return `You need to draw about ${TYPES[p.type].draw.toLocaleString('en-US')} people for a ${TYPES[p.type].label.toLowerCase()}.`;
  if(p.cities.length<TYPES[p.type].min)return `A ${TYPES[p.type].label.toLowerCase()} needs at least ${TYPES[p.type].min} dates.`;
  const e=estimate(state,p),float=Math.round((e.travel+e.lodging+e.crew)*.25)+e.upfront;
  if(state.cash<float)return `You need $${float.toLocaleString('en-US')} up front for the road (a quarter of travel, lodging and crew${e.upfront?', plus merch and rehearsals':''}).`;
  const start=weekIndex(state)+1,end=start+e.weeks-1;
  if((state.booking?.booked??[]).some(x=>x.status==='booked'&&x.week>=start&&x.week<=end))return 'You have a booked show while you\'d be away. Play it or let it go first.';
  if((state.festivals?.editions??[]).some(e=>e.status==='accepted'&&e.week>=start&&e.week<=end))return 'You\'re booked for a festival while you\'d be away. Plan around it.';
  if(state.pendingShow)return 'Finish the show first.';
  return null;
}
// Hit the road: from next week, three dates a week.
export function launch(state,p){
  const why=launchBlocked(state,p);if(why)throw new Error(why);
  const e=estimate(state,p),start=weekIndex(state)+1;
  const dates=e.dates.map((d,i)=>({...d,n:i+1,week:start+Math.floor(i/DATES_PER_WEEK),status:'pending'}));
  for(let w=start;w<start+e.weeks;w++){const week=dates.filter(d=>d.week===w);week.reduce((a,b)=>b.gross>a.gross?b:a).featured=true;}
  state.tour={type:p.type,label:TYPES[p.type].label,price:p.price,transport:p.transport,lodging:p.lodging,start,weeks:e.weeks,dates,stamina:startStamina(state),status:'road',month:state.month,
    crew:{...(p.crew??{})},rehearse:p.rehearse??0,merch:{order:p.merch??'none',stock:e.stock,left:e.stock,cost:e.merchCost,sold:0,revenue:0},album:e.album};
  Books.post(state,-e.upfront,'tour-costs','Merch and rehearsals before the tour');
  if(state.tour.rehearse){
    Live.ensure(state).prep=weekIndex(state);   // the first week's show counts as prepared
    for(const s of Live.setSongs(state))Live.addFamiliarity(state,s,5*state.tour.rehearse);
  }
  const al=e.album?(state.albums??[]).find(a=>a.id===e.album):null;
  addLog(state,`${TYPES[p.type].label}${al?` for "${al.title}"`:''} booked: ${dates.length} dates from ${city(dates[0].city).name} to ${city(dates.at(-1).city).name}, starting next week.${e.upfront?` $${e.upfront.toLocaleString('en-US')} up front for merch and rehearsals.`:''}`,'info');
  return state.tour;
}
export const onRoad=state=>state.tour?.status==='road'&&weekIndex(state)>=state.tour.start;
export const tourBlock='You\'re on tour. No studio, releases or hometown shows until you\'re back.';

// ---------- on the road ----------
const PERF={S:.92,A:.82,B:.7,C:.58,D:.45};
export const ROAD_BEST=.86;   // a night you don't play never grades better than an A
// How the dates you don't play go: how you've been playing lately, less what the road has taken.
export function form(state){
  const played=(state.tour?.dates??[]).filter(d=>d.grade).slice(-3).map(d=>d.performance);
  const base=played.length?played.reduce((a,b)=>a+b,0)/played.length:PERF[state.lastShow?.grade]??.62;
  const t=state.tour,st=t?.stamina??70;
  const crew=Object.keys(CREW).filter(k=>t?.crew?.[k]).reduce((n,k)=>n+(CREW[k].form??0),0);
  const prep=(t?.rehearse??0)*(weekIndex(state)<=(t?.start??0)?.02:.01);
  return clamp(base-(st<25?.12:st<45?.05:0)+crew+prep,0,ROAD_BEST);
}
// The events the crew and a rest day keep away from the show you play tonight.
export function shield(state){
  const t=state.tour,d=current(state);if(!t||!d)return [];
  const out=Object.entries(SHIELD).filter(([k])=>t.crew?.[k]).flatMap(([,ids])=>ids);
  if(d.rested)out.push('vocal-exhaustion');
  return out;
}
const gradeFor=p=>GRADES.find(g=>p>=g.min)?.grade??'D';
export const thisWeek=state=>(state.tour?.dates??[]).filter(d=>d.week===weekIndex(state));
export const featured=state=>thisWeek(state).find(d=>d.featured&&d.status==='pending')??null;
export function playBlocked(state){
  if(!onRoad(state))return 'You\'re not on the road.';
  if(!featured(state))return 'This week\'s featured date is done.';
  return blocked(state,'tour');
}
export function start(state){
  const why=playBlocked(state);if(why)throw new Error(why);
  const d=featured(state);spend(state,'tour');state.pendingShow=true;state.pendingTour=d.n;return d;
}
export const current=state=>state.pendingTour?state.tour?.dates.find(d=>d.n===state.pendingTour)??null:null;
export function cancel(state){const d=current(state);state.pendingTour=null;if(d){d.walked=true;}return d;}
// career.js finishShow plays the date: the tickets sold, the settlement as the fee, and the fans.
export function terms(state){
  const d=current(state);if(!d)return null;
  return {crowd:d.sold,fee:d.net,fans:1,venue:d.venue};
}
export const stageVenue=state=>Live.venue(current(state)?.venue)??Live.tonight(state);
// A date is done: its grade, the stamina it took, the fans the city remembers.
// Then the merch table and anything that went wrong; extra is what they add to (or take from) the night's net.
function settle(state,d,performance,simulated,random=seeded(`${state.build?.name}|${state.tour.start}|${d.n}`)){
  const t=state.tour,T=ensure(state);
  const m=simulated?mishap(state,t,d,random):d.mishap??mishap(state,t,d,random);
  if(m&&simulated)performance=clamp(performance+m.perf,0,1);
  d.mishap=m;
  d.performance=performance;d.grade=gradeFor(performance);d.status='played';d.simulated=simulated;
  t.stamina=clamp(t.stamina-d.drain+(d.rest?REST_DAY:0));
  const won=Math.round(d.sold*(.1+.3*performance));d.fans=won;
  T.cities[d.city]=(T.cities[d.city]??0)+Math.round(won*.6);
  const mt=t.merch;let sold=0;
  if(mt?.left>0){sold=Math.min(mt.left,merchBuyers(d,performance,t.type==='album'));mt.left-=sold;
    const lost=m?.merch?Math.round(sold*m.merch):0;sold-=lost;mt.sold+=sold;}
  const revenue=Math.round(sold*merchPrice(state)*(1-MERCH_VENUE));if(mt)mt.revenue+=revenue;
  d.merch={sold,revenue};d.extra=revenue-(m?.cost??0);d.total=d.net+d.extra;
  if(t.album){const songs=state.songs.filter(s=>s.album===t.album);for(const s of songs){const n=Math.round(d.sold*1.5/songs.length);s.monthlyStreams=(s.monthlyStreams??0)+n;s.totalStreams=(s.totalStreams??0)+n;}}
  return d;
}
// A date's merch table, and what went wrong that night.
function merchMoney(state,d,earn){Books.post(state,d.merch.revenue,'merchandise',`The table in ${d.city}`,{earn});Books.post(state,d.extra-d.merch.revenue,'tour-costs',`Trouble in ${d.city}`);}
// The featured date was played (after finishShow). Then the week's other dates play out.
export function afterShow(state,result,fin){
  const d=current(state);if(!d)return null;
  state.pendingTour=null;settle(state,d,result.performance,false);d.fans=fin.newFans;
  merchMoney(state,d,Math.max(0,d.extra));
  const rest=resolveWeek(state);
  return {date:d,rest,end:finishIfDone(state)};
}
// The rest of this week's dates (and a featured one nobody played): money and fans straight to you.
export function resolveWeek(state,week=weekIndex(state)){
  const out=[];
  for(const d of state.tour.dates.filter(x=>x.week===week&&x.status==='pending')){
    const p=form(state)-(d.featured?.08:0);
    settle(state,d,p,true);
    Books.post(state,d.gross,'touring',d.city,{earn:Math.max(0,d.total)});Books.post(state,d.net-d.gross,'tour-costs',`The night in ${d.city}`);merchMoney(state,d,0);Fashion.tourNight(state);Music.onShow(state,d.city,d.fans,d.grade);state.stats.shows++;
    out.push(d);
  }
  return out;
}
// Called whenever the tour is looked at: weeks gone by resolve, rest days between weeks give stamina back.
export function refresh(state){
  const t=state.tour;if(!t||t.status!=='road')return t;
  const now=weekIndex(state);
  for(let w=t.start;w<now;w++)if(t.dates.some(d=>d.week===w&&d.status==='pending')){
    const missed=t.dates.find(d=>d.week===w&&d.featured&&d.status==='pending');
    resolveWeek(state,w);if(missed)addLog(state,`You phoned in ${city(missed.city).name}. The road played it for you.`,'bad');
  }
  if(t.restedWeek!==now&&now>t.start){t.restedWeek=now;t.stamina=clamp(t.stamina+REST);}
  finishIfDone(state);
  return t;
}
// The last date settled: the tour's totals, the log, the press.
function finishIfDone(state){
  const t=state.tour;if(!t||t.status!=='road'||t.dates.some(d=>d.status==='pending'))return null;
  t.status='done';
  const sum=k=>t.dates.reduce((n,d)=>n+(d[k]??0),0),best=[...t.dates].sort((a,b)=>b.performance-a.performance)[0];
  const mt=t.merch??{sold:0,revenue:0,left:0,cost:0};
  const out={type:t.type,label:t.label,month:state.month,dates:t.dates.length,sold:sum('sold'),capacity:sum('capacity'),gross:sum('gross'),net:sum('total')-mt.cost-Math.round((t.rehearse??0)*REHEARSAL*inflation(state)),fans:sum('fans'),best:best.city,
    soldOut:t.dates.filter(d=>d.sold>=d.capacity).length,km:sum('leg'),merch:{sold:mt.sold,revenue:mt.revenue,left:mt.left},mishaps:t.dates.filter(d=>d.mishap).length,album:t.album,opener:t.crew?.opener??null};
  const op=t.crew?.opener,rel=op&&state.rivals?.rel?.[op],avg=sum('performance')/t.dates.length;
  Merch.fromTour(state,mt.left,mt.stock?mt.cost/mt.stock:0);
  if(rel){R.change(rel,{mutual:avg>=.6?5:-2});out.openerWent=avg>=.6?'good':'bad';}
  if(t.type==='anniversary')state.respect=Math.min(100,state.respect+2);
  t.summary=out;t.seen=false;
  ensure(state).history.push(out);state.tours.history=state.tours.history.slice(-20);
  state.energy=clamp(Math.min(state.energy,t.stamina));
  addLog(state,`${t.label} done: ${out.dates} dates, ${out.sold.toLocaleString('en-US')} tickets, ${out.net>=0?'+':'−'}$${Math.abs(out.net).toLocaleString('en-US')} after costs, +${out.fans.toLocaleString('en-US')} fans.`,out.net>=0?'good':'bad');
  Media.event(state,'tour',{tour:t.label.toLowerCase(),sold:out.sold.toLocaleString('en-US'),city:city(out.best).name,dates:out.dates,big:out.sold>=20000,loss:out.net<0});
  return out;
}
export const summary=state=>state.tour?.status==='done'&&!state.tour.seen?state.tour.summary:null;
export function seen(state){if(state.tour)state.tour.seen=true;}
export const title=(state,d)=>`${city(d.city).name} · ${ROOM_KIND[Live.venue(d.venue)?.tier]??'room'}`;
export {round50};
