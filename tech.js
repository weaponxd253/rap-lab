// Technology you own (docs/career-mode.md section 16C). era.js's TECH is the world's timeline: channels and
// formats that arrive on their own. This is the other half: devices you buy, one phone and one computer at a time.
// Pure rules: no DOM, and nothing here imports the systems that use it.
import * as E from './era.js';
import * as Books from './finance.js';

// A device: its slot, the year it's in the shops, its price, the year most people have one (`standard`),
// and what it can do. `tier` orders the phones and computers. Prices and years are game values.
export const DEVICES=[
  {id:'landline',slot:'phone',from:0,price:0,standard:0,tier:0,label:'Landline and answering machine',short:'Landline',art:'phone-landline',
    can:'Calls at home, and a tape for the ones you miss.'},
  {id:'pager',slot:'phone',from:1987,price:150,standard:1990,tier:1,label:'Pager',short:'Pager',art:'phone-pager',
    can:'Numbers only, but people can reach you when you\'re out.',offer:'Pagers are everywhere now. People can\'t book you if they can\'t reach you.'},
  {id:'brick',slot:'phone',from:1993,price:900,standard:null,tier:2,label:'Mobile phone',short:'Cellphone',art:'phone-brick',
    can:'Calls anywhere. Heavy, and it costs a fortune.',offer:'The rich kids have mobile phones the size of a brick.'},
  {id:'flip',slot:'phone',from:1999,price:250,standard:2002,tier:3,label:'Flip phone',short:'Flip phone',art:'phone-flip',
    can:'Calls and texts in your pocket.',offer:'Everyone texts now. A flip phone does it.'},
  {id:'keyboard',slot:'phone',from:2005,price:300,standard:null,tier:4,label:'Keyboard phone',short:'Keyboard phone',art:'phone-keyboard',
    can:'Email on the move. The business people swear by them.',offer:'The business side carries keyboard phones. Email follows you everywhere now.'},
  {id:'smartphone',slot:'phone',from:2009,price:500,standard:2012,tier:5,label:'Smartphone',short:'Smartphone',art:'phone-smartphone',online:true,
    can:'Apps, the internet and the feed in your hand.',offer:'The new phones do everything: apps, the internet, the feed.'},
  {id:'modern',slot:'phone',from:2017,price:800,standard:2020,tier:6,label:'Phone',short:'Phone',art:'phone-modern',online:true,
    can:'Everything, all the time.',offer:'The new phones are all screen. Everything runs through them now.'},
  {id:'retro-pc',slot:'computer',from:1990,price:1500,standard:null,tier:1,label:'Home computer',short:'Computer',art:'computer-retro-pc',
    can:'Production software, and your numbers in a spreadsheet. Not online.',offer:'Home computers have come down in price. Musicians are making beats on them.'},
  {id:'net-pc',slot:'computer',from:1996,price:1200,standard:2000,tier:2,label:'Computer with a modem',short:'Computer',art:'computer-net-pc',online:true,
    can:'Dial-up home internet: email, and the forums from 1998.',offer:'Home internet is here: a computer with a modem can go online.'},
  {id:'laptop-2000s',slot:'computer',from:2004,price:1000,standard:2008,tier:3,label:'Laptop',short:'Laptop',art:'computer-laptop-2000s',online:true,
    can:'Online anywhere there\'s a connection. Blogs, sites and digital sales.',offer:'Laptops are cheap enough now. The studio fits in a backpack.'},
  {id:'laptop-2010s',slot:'computer',from:2012,price:1100,standard:2014,tier:4,label:'Laptop',short:'Laptop',art:'computer-laptop-2010s',online:true,
    can:'Fast enough for a full session. Streaming analytics from 2014.',offer:'The new laptops are thin and fast. Everyone serious has one.'},
  {id:'laptop-modern',slot:'computer',from:2020,price:1300,standard:2022,tier:5,label:'Laptop',short:'Laptop',art:'computer-laptop-modern',online:true,
    can:'A creator dashboard and every number there is.',offer:'The new laptops come with the creator tools built in.'}
];
export const SLOTS=['phone','computer'];
export const device=id=>DEVICES.find(d=>d.id===id)??null;
// How long an interview invite stays open with a phone people can reach, and with one behind the year.
export const REACH_WEEKS=6,BEHIND_WEEKS=3;

const yearOf=state=>E.year(state);
export const inShops=(state,y=yearOf(state))=>DEVICES.filter(d=>d.from<=y&&d.price>0);
// What most people have in a year: the newest device of each slot whose standard year has come (or nothing).
export function standard(y,slot){let best=null;for(const d of DEVICES)if(d.slot===slot&&d.standard!=null&&d.standard<=y&&(!best||d.tier>best.tier))best=d;return best;}

// The state: {owned:{phone,computer}, seen:[device ids whose arrival you've been told], notices:[{id,month,seen}]}.
// A new career, or a save from before devices, starts with what the year makes standard. A device from a later year
// than now (a save moved back in time) is swapped for the year's standard too.
export function ensure(state){
  const y=yearOf(state);
  if(!state.tech){
    state.tech={owned:{phone:standard(y,'phone')?.id??'landline',computer:standard(y,'computer')?.id??null},
      seen:DEVICES.filter(d=>d.from<=y).map(d=>d.id),notices:[]};
  }
  const t=state.tech;
  for(const slot of SLOTS){const d=device(t.owned[slot]);if(d&&d.from>y)t.owned[slot]=standard(y,slot)?.id??(slot==='phone'?'landline':null);}
  t.owned.phone??='landline';
  return t;
}
export const owned=(state,slot)=>device(ensure(state).owned[slot]);
export const phone=state=>owned(state,'phone');
export const computer=state=>owned(state,'computer');
// Online at home or in your hand: what the forums and the feed need.
export const online=state=>!!(computer(state)?.online||phone(state)?.online);
export const onlineComputer=state=>!!computer(state)?.online;
// Behind: your phone is older than the one most people carry this year.
export function phoneBehind(state){const s=standard(yearOf(state),'phone');return !!s&&phone(state).tier<s.tier;}
export const reachWeeks=state=>phoneBehind(state)?BEHIND_WEEKS:REACH_WEEKS;

// ---------- buying ----------
export function buyBlocked(state,id){
  const d=device(id);if(!d)return 'Unknown device.';
  if(d.from>yearOf(state))return `Not out until ${d.from}.`;
  const have=owned(state,d.slot);
  if(have?.id===id)return 'You have it.';
  if(have&&have.tier>d.tier)return `Your ${have.short.toLowerCase()} already does more.`;
  if(state.cash<d.price)return `It costs $${d.price.toLocaleString('en-US')}.`;
  return null;
}
// Buy a device: it replaces the old one in its slot. Returns the device.
export function buy(state,id){
  const why=buyBlocked(state,id);if(why)throw new Error(why);
  const d=device(id),t=ensure(state);
  Books.post(state,-d.price,'equipment',d.label);t.owned[d.slot]=id;(state.stats.tech??=0);state.stats.tech+=d.price;
  for(const n of t.notices)if(n.id===id)n.seen=true;
  return d;
}
// A gift: the newest phone there is, from your label. Returns the device, or null when yours is already as good.
export function gift(state,slot){
  const best=inShops(state).filter(d=>d.slot===slot).sort((a,b)=>b.tier-a.tier)[0];
  const have=owned(state,slot);if(!best||(have&&have.tier>=best.tier))return null;
  ensure(state).owned[slot]=best.id;return best;
}

// ---------- arrivals ----------
// At the turn of each year: devices out this year become notices, each told once. Returns the new ones.
export function arrivals(state){
  const t=ensure(state),y=yearOf(state),out=[];
  for(const d of DEVICES)if(d.from<=y&&d.price>0&&!t.seen.includes(d.id)){
    t.seen.push(d.id);
    const have=owned(state,d.slot);if(have&&have.tier>=d.tier)continue;
    t.notices.unshift({id:d.id,month:state.month,seen:false});out.push(d);
  }
  t.notices.length=Math.min(t.notices.length,12);
  return out;
}
// New things you haven't looked at yet, for the HUD.
export const unseen=state=>ensure(state).notices.filter(n=>!n.seen).map(n=>({...n,device:device(n.id)}));
export function markSeen(state){for(const n of ensure(state).notices)n.seen=true;}

// The words for a device's arrival: "New: pagers. $150 at the electronics store."
export const noticeText=d=>`New: ${d.label.toLowerCase()}. ${d.offer} $${d.price.toLocaleString('en-US')} at the electronics store.`;

// The desk in the room: what's on it and what it's called.
export function desk(state){
  const c=computer(state);
  return c?{label:c.short,verb:c.online?'Music, stats and online':'Music and stats',art:c.art}:{label:'Desk',verb:'Tapes, numbers and the log',art:'desk-tapes'};
}
