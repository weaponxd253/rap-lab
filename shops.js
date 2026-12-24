// The six places clothes come from (docs/fashion.md), and the people behind the counters. Plain rules on `state`; shops-ui.js draws them.
//   state.shops: {standing: {shop: 0–100}, talked: {shop: month}, order: {metal, engraving, due}, styled: {month, occasion, outfit}, gifts}
// Looking, talking, buying and a haircut are free of actions and energy. An appointment with the jeweler or the stylist takes one action.
import * as C from './career.js';
import * as Books from './finance.js';
import * as Img from './image.js';
import * as W from './wardrobe.js';
import * as Fashion from './fashion.js';
import {seeded} from './voice.js';

const usd=n=>`$${Math.round(n).toLocaleString('en-US')}`,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const APPOINTMENT='appointment';
const npc=(name,title,art)=>({name,title,portraits:art?`assets/npcs/${art}/portraits.webp`:null});
export const SHOPS={
  street:{label:'Corner Stitch',kind:'Streetwear shop',line:'Hoodies, denim and jackets, stacked to the ceiling.',keeper:npc('Malik Easton','Owner','street-owner'),sells:x=>!['shoes','chain'].includes(x.kind)&&x.brand!=='Maison Verrin'},
  sneakers:{label:'Court & Lace',kind:'Sneaker shop',line:'A wall of shoes, and boxes to the back door.',keeper:null,sells:x=>x.kind==='shoes'&&x.brand!=='Maison Verrin'},
  designer:{label:'Maison Verrin',kind:'Designer boutique',line:'Marble floors. Nothing has a price on it, so you ask.',keeper:npc('Elena Marchetti','Luxury fashion consultant','consultant'),sells:x=>x.brand==='Maison Verrin'},
  jeweler:{label:'Castellan Jewelers',kind:'Jeweler',line:'Chains off the shelf, or one made for you.',keeper:npc('Marco Castellan','Jeweler','jeweler'),sells:x=>x.kind==='chain'},
  barber:{label:'Freeman\'s Chair',kind:'Barbershop',line:'Three chairs, and an opinion about everything.',keeper:npc('Walter Freeman','Barber','barber'),sells:()=>false},
  studio:{label:'The Cutting Room',kind:'Fashion design studio',line:'Pattern paper, sample racks and a stylist with a waiting list.',keeper:npc('Nia Laurent','Stylist','stylist'),sells:()=>false}
};
const EMPTY={standing:{},talked:{},order:null,styled:null};
const see=state=>state.shops??EMPTY;
function book(state){return state.shops??=structuredClone(EMPTY);}
export const standing=(state,id)=>see(state).standing[id]??0;
export const standingWord=n=>n>=70?'Family':n>=45?'Regular':n>=20?'They know you':n>0?'Seen you around':'New face';
function know(state,id,n){const b=book(state);b.standing[id]=clamp((b.standing[id]??0)+n,0,100);}
export const shopOf=x=>Object.keys(SHOPS).find(id=>SHOPS[id].sells(x))??null;

// ---------- on the shelves ----------
// Off the price, for people they know.
export const discount=(state,id)=>standing(state,id)>=70?.1:standing(state,id)>=30?.05:0;
export const shelf=(state,id)=>W.forSale(state).filter(x=>SHOPS[id].sells(x));
const PRESENT=50000;   // fans. Shops give clothes to people who are seen in them
// This month's offer in a shop: a piece marked down, or, for somebody people look at, one on the house. The same all month.
export function offer(state,id){
  const r=seeded(`${state.artistId??state.build?.name}:offer:${id}:${state.month}`),roll=r(),list=shelf(state,id).filter(x=>!W.HELD[x.id]);if(!list.length)return null;
  const pick=l=>l.length?l[Math.floor(r()*l.length)]:null;
  if(roll<.12&&state.fans>=PRESENT&&standing(state,id)>=20&&(see(state).gift??-99)<state.month-3){const x=pick(list.filter(x=>x.rarity==='common'));if(x)return {id:x.id,off:1,why:'On the house. Just be seen in it.'};}
  if(roll<.4){const x=pick(list);return {id:x.id,off:.25,why:'A quarter off this month.'};}
  return null;
}
export function price(state,x){
  const id=shopOf(x),o=id?offer(state,id):null;if(o?.id===x.id&&o.off===1)return 0;
  const p=W.price(state,x)*Fashion.demand(state,x.id)*(1-(o?.id===x.id?o.off:0))*(1-discount(state,id)),step=p<100?1:p<1000?5:50;return Math.max(1,Math.round(p/step)*step);
}
export const buyBlocked=(state,id)=>W.buyBlocked(state,id,W.item(id)?price(state,W.item(id)):null);
export function buy(state,id){
  const x=W.item(id),shop=x&&shopOf(x);if(!shop)throw new Error('No shop sells that.');
  const p=price(state,x),r=W.buy(state,id,p);if(!p)book(state).gift=state.month;know(state,shop,x.rarity==='common'?4:7);return {...r,shop,gift:!p};
}
// What's still on its way to your city, and what the shop keeps for people it knows.
export const coming=(state,id)=>W.ITEMS.filter(x=>SHOPS[id].sells(x)&&x.price&&!W.owns(state,x.id)&&year(state)>=x.from&&year(state)<W.arrives(state,x)).map(x=>({item:x,year:W.arrives(state,x),city:W.homeOf(x)}));
const year=state=>state.startYear+Math.floor(state.month/12);
export const kept=(state,id)=>Object.entries(W.HELD).filter(([k,[shop,at]])=>shop===id&&!W.owns(state,k)&&year(state)>=W.item(k).from&&standing(state,id)<at).map(([k,[,at]])=>({item:W.item(k),at}));

// ---------- talking ----------
// One conversation a month in each place. ask: what they say. Each answer: your words, what they make of it, and theirs.
const T=(ask,...say)=>({ask,say:say.map(([text,n,back])=>({text,n,back}))});
const TALK={
  street:[
    T('People come in asking for whatever they saw on somebody famous. What about you?',['I wear what we wore on my block.',6,'That\'s who I opened this place for.'],['I want something nobody else has.',4,'Then come early. The odd ones go first.'],['Whatever costs the most.',-3,'You\'re in the wrong shop, friend.']),
    T('I print the shirts in the back myself. My mother did the first fifty by hand. You ever make something and hate to sell it?',['Every song.',6,'Ha. Then you know.'],['It\'s business. Sell it.',2,'It is. Doesn\'t mean it can\'t sting.'],['Can I get one for free?',-2,'There it is. They always ask.']),
    T('A big store wants to carry my line. Double the money, half the say. What would you do?',['Keep it yours and grow slow.',6,'That\'s what my gut says too.'],['Take it, but put your name in the contract.',5,'Now that\'s an idea.'],['Not my problem.',-3,'No. I suppose it isn\'t.'])],
  designer:[
    T('Most people dress for the photograph. You could dress for the room. Which do you want?',['The room.',6,'Good. Then we start with how it fits, not with the label.'],['Both, if you can manage it.',4,'I can. It takes longer.'],['The photograph. Nobody remembers the room.',1,'Then we\'ll want something louder.']),
    T('The house doesn\'t send clothes to musicians. Not yet. Why should it start with you?',['Because I\'d wear it my way, not yours.',6,'That\'s the first good answer I\'ve heard.'],['Because I pay for mine.',4,'Refreshing, honestly.'],['Because I\'m famous.',-2,'So is the soap on the television.']),
    T('Somebody told me hip-hop would never look right in a jacket like this.',['Hand me the jacket.',6,'I hoped you\'d say that.'],['They said that about everything we do.',5,'They always do.'],['Maybe they\'re right.',-2,'Then why did you come in?'])],
  jeweler:[
    T('Before I sell anybody a chain I ask them who it\'s for.',['It\'s for my mother, really. She saw the hard years.',6,'Then we\'ll make sure it lasts.'],['It\'s for me. I earned it.',5,'A fine reason.'],['It\'s for people to look at.',1,'They will. For a week or two.']),
    T('I had a man in here last year who bought six. This year I bought them back. What do you make of that?',['One good piece is enough.',6,'I\'ll sell you less and like you more.'],['He needed a better accountant.',4,'That too.'],['I\'d have bought seven.',-2,'And I\'d have bought back seven.']),
    T('Gold is just weight. The work is what I charge for. Does that bother you?',['No. I charge for the work too.',6,'Then we understand each other.'],['Show me the difference.',4,'Look at the clasp. Always look at the clasp.'],['I\'ll take the heavy one.',-1,'They usually do.'])],
  barber:[
    T('My chair\'s heard everything. Half of it was even true. What\'s new with you?',['Working. Always working.',4,'Rest that head too. I\'m the one who sees it up close.'],['Tell me what the neighborhood\'s saying.',6,'That you still come home. That counts for more than you think.'],['Can\'t talk. Busy.',-2,'Then sit still, at least.']),
    T('Young man in here yesterday said the old records can\'t keep up with the new ones. I nearly cut him crooked.',['Play him the old ones. Loud.',6,'That\'s just what I did.'],['Every few years somebody says that.',5,'And every few years I nearly cut them crooked.'],['He might have a point.',1,'You\'re lucky I like you.']),
    T('I was cutting hair on this corner before you were born. Know what I learned? Everybody\'s got a side they\'d rather not show.',['Which one\'s mine?',6,'The left. Don\'t worry, nobody sees it but me.'],['That\'s most of my songs.',5,'I know. I listen.'],['Just the cut, please.',-1,'Just the cut it is.'])],
  studio:[
    T('I don\'t dress people up. I find out who they are and take away the rest. Who are you this year?',['Same as ever. I just want it to show.',6,'Then we\'re halfway there.'],['Somebody new. The last record\'s done.',5,'Good. We\'ll clear the rail and start again.'],['Whoever sells.',-2,'That person\'s wardrobe is always the dullest.']),
    T('Your last three pictures: three different people. Was that on purpose?',['No. That\'s why I\'m here.',6,'Honest. I can work with honest.'],['Yes. I get bored.',4,'Then let\'s at least keep one thing the same. A color, a chain.'],['Nobody noticed.',-1,'I noticed.']),
    T('Everyone wants to start a trend. Nobody wants to wear it for the first six months, when it looks silly.',['I\'ll look silly.',6,'I\'ll hold you to that.'],['Let somebody else go first.',2,'Sensible. A little sad, but sensible.'],['I don\'t follow trends.',4,'No. But you\'d know one when you saw it.'])]
};
export const topic=(state,id)=>TALK[id]?.[Math.floor(seeded(`${state.artistId??state.build?.name}:talk:${id}`)()*3+state.month)%3]??null;
export const talkBlocked=(state,id)=>!TALK[id]?'Nobody\'s at the counter.':see(state).talked[id]===state.month?'You\'ve talked this month.':null;
export function talk(state,id,i){
  const why=talkBlocked(state,id);if(why)throw new Error(why);const a=topic(state,id).say[i];if(!a)throw new Error('Say something else.');
  const b=book(state);know(state,id,a.n);b.talked[id]=state.month;return {back:a.back,pleased:a.n>=4,tip:a.n>=4?tip(state,id):null};
}
// Someone who likes you tells you what's coming in.
function tip(state,id){
  const next=3-state.month%3,x=W.ITEMS.find(x=>SHOPS[id].sells(x)&&x.rarity!=='common'&&!W.HELD[x.id]&&!W.owns(state,x.id)&&!W.stock(state,x)&&W.stock(state,x,next));
  return x?`Between us: the ${x.name.toLowerCase()} comes in ${next===1?'next month':`in ${next} months`}.`:null;
}

// ---------- the barber ----------
const CUT=15,DYE=45,nice=n=>Math.round(n/(n<100?1:n<1000?10:50))*(n<100?1:n<1000?10:50);
const now=state=>{const b=W.body(state);return {hair:b.hair??W.ownHair(state,b),hairColor:b.hairColor};};
// What this change costs: the cut, and the color if that's new. Going back to your own is a cut too.
export function cutPrice(state,hair,hairColor){const b=now(state);return nice(((hair!==b.hair?CUT:0)+(hairColor!==b.hairColor?DYE:0))*W.times(state)*(1-discount(state,'barber')));}
export function cutBlocked(state,hair,hairColor){const no=W.cutBlocked(state,hair);if(no)return no;const p=cutPrice(state,hair,hairColor),b=now(state);return hair===b.hair&&hairColor===b.hairColor?'Pick a cut or a color first.':state.ended?'This career is over.':state.cash<p?`That's ${usd(p)}.`:null;}
export function cut(state,hair,hairColor){
  const why=cutBlocked(state,hair,hairColor);if(why)throw new Error(why);const p=cutPrice(state,hair,hairColor);W.setBody(state,{hair,hairColor});Books.post(state,-p,'clothes','Haircut');know(state,'barber',5);return p;
}

// ---------- made to order ----------
export const METALS={silver:{label:'Silver',price:650},gold:{label:'Gold',price:3600},platinum:{label:'Platinum',price:9500}};
export const orderPrice=(state,metal)=>nice(METALS[metal].price*W.times(state)*(1-discount(state,'jeweler')));
export const order=state=>see(state).order;
export function orderBlocked(state,metal){
  if(!METALS[metal])return 'Pick a metal.';if(order(state))return 'He\'s still working on your last one.';if(W.owns(state,`custom-${metal}`))return `You have yours in ${metal}.`;
  const p=orderPrice(state,metal);return C.blocked(state,APPOINTMENT)??(state.cash<p?`That's ${usd(p)}.`:null);
}
export function commission(state,metal,words=''){
  const why=orderBlocked(state,metal);if(why)throw new Error(why);const p=orderPrice(state,metal),text=String(words??'').replace(/\s+/g,' ').trim().slice(0,18);
  C.spend(state,APPOINTMENT);Books.post(state,-p,'clothes',`A chain made for you, in ${metal}`);book(state).order={metal,engraving:text||null,due:state.month+1,paid:p};know(state,'jeweler',12);return state.shops.order;
}
export const orderReady=state=>!!order(state)&&state.month>=order(state).due;
// Once a month: word that it's done.
export function monthly(state){const o=state.shops?.order;if(o&&o.due===state.month)C.addLog(state,'Marco Castellan has your chain ready. Pick it up any time.','good');}
export function collect(state){
  const o=order(state);if(!orderReady(state))throw new Error('It isn\'t ready yet.');const x=W.receive(state,`custom-${o.metal}`,{paid:o.paid,...(o.engraving?{engraving:o.engraving}:{})});state.shops.order=null;return {item:x,engraving:o.engraving};
}

// ---------- the stylist ----------
export const FEE=300,WAIT=3,TAKES=10000;
export const styleFee=state=>nice(FEE*W.times(state)*(1-discount(state,'studio')));
// What a session does for how people see you. Small, and in the direction you asked for.
const MOVES={everyday:{street:2},studio:{street:2},performance:{mainstream:2},video:{mainstream:2},media:{mainstream:1,sentiment:1},business:{industry:2},awards:{industry:1,mainstream:1},formal:{industry:2}};
export const moves=occasion=>MOVES[occasion];
// She works from your own rail and adds up to three pieces that are out now and that you can comfortably pay for, one change at a time,
// and only while the whole outfit gets better for the occasion. Null when she can't beat what you wear already.
export function plan(state,occasion){
  const now=W.outfit(state,occasion),score=o=>W.suits(o,occasion).score,room=(state.cash-styleFee(state))*.1,pool=W.ITEMS.filter(x=>!W.hatBlocked(state,x.id)&&(W.owns(state,x.id)||shopOf(x)&&W.stock(state,x))),cost=o=>W.missing(state,o).reduce((n,x)=>n+price(state,x),0);
  const fits=o=>{const m=W.missing(state,o);return m.length<=3&&(!m.length||cost(o)<=room);};
  let o=[W.suggest(state,occasion),now].sort((a,b)=>score(b)-score(a))[0];
  for(let i=0;i<8;i++){
    let best=null,at=score(o)+.05,paid=Infinity;
    for(const x of pool){if(o[x.kind]?.id===x.id||x.kind==='chain'&&W.covers(o))continue;const q=W.withItem(o,x.id),n=score(q);if(n<at||!fits(q))continue;const c=cost(q);if(n>at||c<paid){best=q;at=n;paid=c;}}
    if(o.hat&&!W.hatStays(state)){const q=W.without(o,'hat');if(score(q)>at){best=q;at=score(q);}}
    if(!best)break;o=best;
  }
  if(W.covers(o)&&o.chain&&!now.chain)o=W.without(o,'chain');
  return score(o)>score(now)?o:null;
}
export function styleBlocked(state,occasion=null){
  if(state.fans<TAKES&&standing(state,'studio')<20)return `She takes people with ${TAKES.toLocaleString('en-US')} fans, or people she likes.`;
  const s=see(state).styled;if(s&&state.month<s.month+WAIT)return `She can see you again in ${s.month+WAIT-state.month===1?'a month':`${s.month+WAIT-state.month} months`}.`;
  return C.blocked(state,APPOINTMENT)??(state.cash<styleFee(state)?`That's ${usd(styleFee(state))}.`:occasion&&!plan(state,occasion)?'You\'re dressed for that as well as anybody could be this season. She won\'t charge you for it.':null);
}
export function style(state,occasion){
  if(!W.OCCASIONS[occasion])throw new Error('No such occasion.');const why=styleBlocked(state,occasion);if(why)throw new Error(why);
  const outfit=plan(state,occasion),fee=styleFee(state);C.spend(state,APPOINTMENT);Books.post(state,-fee,'clothes','A session with your stylist');
  book(state).styled={month:state.month,occasion,outfit};know(state,'studio',12);Img.shift(state,MOVES[occasion],{why:'Nia Laurent reworked how you dress.'});return {occasion,outfit,fee};
}
export const styled=state=>see(state).styled;
