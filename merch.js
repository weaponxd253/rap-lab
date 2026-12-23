// Merchandise and your own clothing line (Phase 10, slice 6). docs/merch.md.
// You order a run of something, pay for it up front, and it sells month by month: to the crowd at your shows, in record
// stores, by mail or online. What's left stays yours, in boxes. A clothing line is a company that has to outlive the songs.
// Signed records are keepsakes: they never count as plays, so no record is paid for twice. Pure rules on state.merch.
import * as C from './career.js';
import * as Books from './finance.js';
import * as Img from './image.js';
import * as Music from './music-world.js';
import * as Press from './media.js';
import * as E from './era.js';
import * as Team from './team.js';
import * as Rights from './rights.js';
import {ROSTER,level as heatOf} from './rivals.js';
import * as W from './wardrobe.js';
import {inflation} from './tour.js';
import {projectType} from './artistry-data.js';
import {level} from './difficulty.js';
import {seeded} from './voice.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),round=Math.round,cash=n=>`$${round(n).toLocaleString('en-US')}`,count=n=>round(n).toLocaleString('en-US');
const latest=(state,list)=>list.reduce((n,[from,x])=>E.year(state)>=from?x:n,list[0][1]);

// ---------- what you can make ----------
// cost and price in 1990s money. want: how many of the people who'd buy a shirt would buy this. project: made from one of your records.
export const PRODUCTS={
  tee:{names:[[1980,'T-shirts']],from:1980,cost:6,price:20,want:1,blurb:'The thing people ask for first.'},
  poster:{names:[[1980,'Posters']],from:1980,cost:1.5,price:7,want:.6,blurb:'Cheap to print. For bedroom walls.'},
  cap:{names:[[1980,'Caps']],from:1984,cost:5,price:18,want:.45,blurb:'Small to store and they last.'},
  sweat:{names:[[1980,'Sweatshirts'],[1995,'Hoodies']],from:1980,cost:15,price:45,want:.4,blurb:'More money in each one, and more money to make them.'},
  jacket:{names:[[1980,'Jackets']],from:1986,cost:60,price:170,want:.06,fans:100000,blurb:'For the people who have everything else.'},
  record:{names:[[1980,'Signed cassettes'],[1992,'Signed CDs'],[2008,'Signed vinyl']],from:1980,cost:4,price:15,want:.4,project:true,blurb:'A copy with your name on it, straight from you.'},
  box:{names:[[1980,'Box sets']],from:1990,cost:22,price:70,want:.1,project:true,only:true,fans:50000,blurb:'The record, the notes and the photos. Always a limited run.'}
};
export const productName=(state,id)=>latest(state,PRODUCTS[id].names);
export const products=state=>Object.keys(PRODUCTS).filter(id=>E.year(state)>=PRODUCTS[id].from);
// What goes on it. keep: how much of the interest is left a month later.
export const DESIGNS={
  name:{label:'Your name',keep:.95,blurb:'Always works, never surprises anyone.'},
  city:{label:'Your city',keep:.95,blurb:'As strong as you are at home.'},
  cover:{label:'A cover',keep:.88,blurb:'The artwork from one of your records. Best while the record is new.'},
  line:{label:'A line everyone knows',keep:.92,blurb:'From your biggest song.'},
  feud:{label:'A shot at a rival',keep:.7,blurb:'Everybody wants one this month. Some controversy comes with it.'},
  classic:{label:'A classic, again',keep:.97,blurb:'An early record, for the people who were there.'}
};
export const QUALITY={cheap:{label:'Cheap',cost:.6,want:.85,blurb:'Some people will feel it.'},good:{label:'Good',cost:1,want:1,blurb:'What people expect.'},heavy:{label:'Heavyweight',cost:1.6,want:1.18,blurb:'They notice, and they pay.'}};
export const PRICES={low:{label:'Low',f:.75,want:1.45},fair:{label:'Fair',f:1,want:1},high:{label:'High',f:1.4,want:.55}};
export const RUNS=[50,100,250,500,1000,2500,5000,10000,25000,50000,100000];
export const LIMITED=1.5,FIRST_WEEKS=4;     // a limited run costs more to buy, and sells fast at first
export const MAX_LINES=8,ACTION='merch',DESIGN='design';

// Where it sells. reach: how much of the demand it can serve. take: their part. setup: what opening it costs.
export const PLACES={
  stores:{label:'Record stores',from:1980,to:2099,setup:0,take:.4,reach:y=>y<2005?.5:y<2015?.3:.2,blurb:'They keep 40% of the price.'},
  mail:{label:'Mail order',from:1980,to:2004,setup:1500,take:.15,reach:()=>.35,blurb:'A form in the back of the record. Postage and handling take 15%.'},
  web:{label:'Your own online store',from:1999,to:2099,setup:4000,take:.1,reach:y=>clamp(.3+(y-1999)*.04,.3,.9),blurb:'Fans buy straight from you. Payments and postage take 10%.'}
};
export const TABLE_TAKE=.2;   // what a venue keeps, as on tour

// ---------- the state ----------
export function ensure(state){return state.merch??={version:1,next:1,lines:[],places:{stores:true},crowd:0,sold:0,made:0,revenue:0,spent:0,history:[],brand:null,last:null};}
export const places=state=>Object.entries(PLACES).filter(([,p])=>E.year(state)>=p.from&&E.year(state)<=p.to).map(([id,p])=>({id,...p,on:!!ensure(state).places[id],cost:round(p.setup*inflation(state)),serves:p.reach(E.year(state))}));
export function openPlace(state,id,on=true){
  const p=places(state).find(x=>x.id===id);if(!p)throw new Error('That isn\'t possible this year.');const m=ensure(state);
  if(on&&!(id in m.places)&&p.cost){if(state.cash<p.cost)throw new Error(`Setting that up costs ${cash(p.cost)}.`);Books.post(state,-p.cost,'merch-costs',`Setting up: ${p.label.toLowerCase()}`);m.spent+=p.cost;}
  m.places[id]=!!on;
}
// A released record with its own title, newest first.
export const records=state=>[...(state.albums??[])].filter(a=>!projectType(a.type)?.catalogue).sort((a,b)=>b.month-a.month);
const famous=state=>(state.songs??[]).filter(s=>s.status==='released').sort((a,b)=>b.totalStreams-a.totalStreams)[0]??null;
const enemy=state=>ROSTER.filter(r=>state.rivals?.rel?.[r.id]&&heatOf(state.rivals.rel[r.id]).n>=2).sort((a,b)=>state.rivals.rel[b.id].intensity-state.rivals.rel[a.id].intensity)[0]??null;
const albumFit=a=>.75+((a.critic??60)-50)/100;
// How well a design would do right now, 0.4–1.6, and what it's about. null when there's nothing to print.
export function design(state,id,ref=null){
  if(id==='name')return {fit:.85+Math.min(.15,state.respect/600),about:null};
  if(id==='city'){const home=Music.hometown(state),n=Music.regionalRating(state,home.id);return {fit:clamp(.7+n/160,.7,1.3),about:home.name};}
  if(id==='line'){const s=famous(state);return s&&(s.breakout||s.totalStreams>=5e5)?{fit:clamp(.8+(s.quality-60)/100+(s.breakout?.2:0),.7,1.35),about:s.title,ref:s.id}:null;}
  if(id==='feud'){const r=enemy(state);return r?{fit:1.4,about:r.name,ref:r.id}:null;}
  const list=records(state),old=a=>state.month-a.month>=120;
  if(id==='cover'){const a=list.find(x=>x.id===ref)??list[0];return a?{fit:clamp(albumFit(a)*(1.25*.97**(state.month-a.month)),.4,1.5),about:a.title,ref:a.id}:null;}
  const a=list.find(x=>x.id===ref&&old(x))??list.filter(old).sort((x,y)=>(y.critic??0)-(x.critic??0))[0];return a?{fit:clamp(albumFit(a)+.25,.7,1.45),about:a.title,ref:a.id}:null;
}
export const designs=state=>Object.keys(DESIGNS).map(id=>({id,...DESIGNS[id],now:design(state,id)}));

// ---------- an order ----------
// spec: {product, design, ref, run, quality, price, limited}
const owned=(state,ref)=>{const s=(state.songs??[]).find(x=>x.album===ref);return !s||Rights.recordingShare(s)>=.5;};
export function unitCost(state,x){
  const p=PRODUCTS[x.product],bulk=clamp(1.1-.1*Math.log10(x.run/50),.7,1.1);
  // A record your label owns has to be bought from the label.
  return Math.max(.01,round(100*p.cost*QUALITY[x.quality].cost*bulk*inflation(state)*(p.project&&!owned(state,x.ref)?2.5:1)*(x.limited?1.15:1))/100);
}
export const unitPrice=(state,x)=>Math.max(1,round(PRODUCTS[x.product].price*PRICES[x.price].f*(x.quality==='heavy'?1.15:1)*(x.limited||PRODUCTS[x.product].only?LIMITED:1)*inflation(state)));
export function title(state,x){const d=design(state,x.design,x.ref);const about=d?.about;return `${productName(state,x.product)}: ${PRODUCTS[x.product].project?`"${records(state).find(a=>a.id===x.ref)?.title??about}"`:x.design==='name'?'your name':x.design==='city'?about:x.design==='feud'?`a shot at ${about}`:`"${about}"`}`;}
// People who'd buy a shirt this month if it were everywhere, before the design and the price.
export const buyers=state=>30*(Math.min(1e6,Math.max(0,state.fans))/1e4)**.8*Math.max(1,state.fans/1e6)**.55*(.55+.9*state.loyalty/100)*(1+state.hype/250);
// The same thing on two racks sells less than twice as much.
// "Limited" means less every time you say it in a year.
export const rare=(state,x={})=>.75**[...ensure(state).lines,...ensure(state).history].filter(l=>l.limited&&!l.tour&&(x.id==null||l.id!==x.id)&&state.month-l.first<12&&l.first<=(x.month??state.month)).length;
const crowded=(state,x)=>{const others=ensure(state).lines.filter(l=>l.left>0&&l.id!==x.id),same=others.filter(l=>l.product===x.product).length;return 1/(1+.5*same+.08*(others.length-same));};
// What one line would sell this month, and where.
export function demand(state,x,{crowd=ensure(state).crowd}={}){
  const p=PRODUCTS[x.product],fit=x.fit??design(state,x.design,x.ref)?.fit??0,age=x.month==null?0:state.month-x.month,limited=x.limited||p.only;
  const each=p.want*fit*DESIGNS[x.design].keep**age*QUALITY[x.quality].want*PRICES[x.price].want*(limited?(age?.5:FIRST_WEEKS)*.7*(x.rare??rare(state,x)):1)*crowded(state,x);
  const open=places(state).filter(q=>q.on),reach=open.reduce((n,q)=>n+q.serves,0),scale=reach>1?1/reach:1,n=buyers(state)*each;
  const where=open.map(q=>({id:q.id,label:q.label,n:n*q.serves*scale,take:q.take}));if(crowd)where.unshift({id:'table',label:'Your shows',n:crowd*.09*each,take:TABLE_TAKE});
  return {n:where.reduce((k,q)=>k+q.n,0),where};
}
export function quote(state,x){
  const run=x.run,unit=unitCost(state,x),price=unitPrice(state,x),d=demand(state,{...x,id:null,month:null}),keep=d.n?d.where.reduce((n,q)=>n+q.n*(1-q.take),0)/d.n:0,first=Math.min(run,d.n);
  let left=run,months=0;while(left>=1&&months<36){const n=demand(state,{...x,id:null,fit:design(state,x.design,x.ref)?.fit,month:state.month-months}).n;if(n<1)break;left-=Math.min(left,n);months++;}
  const sells=round(run-left);
  return {unit,price,cost:round(unit*run),keep,first:round(first),months,sells,left:round(left),back:round(sells*price*keep),profit:round(sells*price*keep-unit*run)};
}
export function orderBlocked(state,x){
  const p=PRODUCTS[x.product],m=ensure(state);if(!p||E.year(state)<p.from)return 'Nobody makes those yet.';
  if(p.fans&&state.fans<p.fans)return `Makes sense from ${count(p.fans)} fans.`;
  if(p.project&&!records(state).some(a=>a.id===x.ref))return 'You need a project out first.';
  if(!DESIGNS[x.design]||!design(state,x.design,x.ref))return {line:'You need a song people know by heart.',feud:'You aren\'t fighting with anyone.',cover:'You need a project out first.',classic:'You need a project that\'s at least ten years old.'}[x.design]??'Pick a design.';
  if(!RUNS.includes(x.run)||!QUALITY[x.quality]||!PRICES[x.price])return 'Pick how many, how good and how much.';
  if(m.lines.filter(l=>l.left>0).length>=MAX_LINES)return `${MAX_LINES} things on sale is plenty. Clear something out first.`;
  const n=round(unitCost(state,x)*x.run);if(state.cash<n)return `That order costs ${cash(n)}.`;
  return C.blocked(state,ACTION);
}
export function order(state,spec){
  const x={...spec,limited:!!(spec.limited||PRODUCTS[spec.product]?.only)},why=orderBlocked(state,x);if(why)throw new Error(why);
  const m=ensure(state),d=design(state,x.design,x.ref),unit=unitCost(state,x),price=unitPrice(state,x),cost=round(unit*x.run);C.spend(state,ACTION);
  const l={id:m.next++,...x,ref:PRODUCTS[x.product].project?x.ref:d.ref??null,title:title(state,x),fit:d.fit,rare:x.limited?rare(state):1,unit,sells:price,made:x.run,left:x.run,sold:0,revenue:0,cost,month:state.month,first:state.month};
  Books.post(state,-cost,'merch-costs',`${count(x.run)} × ${l.title}`,{ref:l.id});m.spent+=cost;m.made+=x.run;m.lines.unshift(l);
  if(x.design==='feud'){Img.shift(state,{controversy:5,street:1},{kind:'merch-feud',why:`You put a shot at ${d.about} on a ${x.product==='tee'?'shirt':'product'}.`});const rel=state.rivals?.rel?.[l.ref];if(rel)rel.intensity=clamp(rel.intensity+4,0,100);}
  C.addLog(state,`Ordered ${count(x.run)} × ${l.title}. ${cash(cost)}.`,'info');return l;
}
export const line=(state,id)=>ensure(state).lines.find(l=>l.id===id)??null;
// More of the same: no new design, so it takes no action. Interest carries on fading from when it was new.
export function again(state,id,run){const l=line(state,id);return l?round(unitCost(state,{...l,run})*run):0;}
export function againBlocked(state,id,run){
  const l=line(state,id);if(!l)return 'That one is gone.';if(l.limited)return 'You said it was limited. Keep your word.';if(!RUNS.includes(run))return 'Pick how many.';
  if(!l.left&&ensure(state).lines.filter(x=>x.left>0).length>=MAX_LINES)return 'You have enough on sale.';const n=again(state,id,run);return state.cash<n?`That order costs ${cash(n)}.`:null;
}
export function reorder(state,id,run){
  const why=againBlocked(state,id,run);if(why)throw new Error(why);const l=line(state,id),m=ensure(state),n=again(state,id,run);
  Books.post(state,-n,'merch-costs',`${count(run)} more × ${l.title}`,{ref:l.id});l.unit=(l.unit*l.left+n)/(l.left+run);l.left+=run;l.made+=run;l.cost+=n;m.spent+=n;m.made+=run;return n;
}
export const PER_BOX=.35;   // what a liquidator pays, as a part of what each one cost you
export const clearance=l=>round(l.left*l.unit*PER_BOX);
// Get rid of what's left: sell the boxes for a fraction, or give them to fans.
export function clear(state,id,how='sell'){
  const l=line(state,id);if(!l?.left)throw new Error('Nothing left to clear.');const n=l.left,m=ensure(state);let got=0;
  if(how==='give'){state.loyalty=clamp(state.loyalty+Math.min(4,4*n/Math.max(50,buyers(state))),0,100);C.addLog(state,`Gave away ${count(n)} × ${l.title}. Fans will remember it.`,'good');}
  else{got=clearance(l);Books.post(state,got,'merchandise',`Cleared out ${count(n)} × ${l.title}`,{ref:l.id});l.revenue+=got;m.revenue+=got;C.addLog(state,`Cleared out ${count(n)} × ${l.title} for ${cash(got)}.`,'info');}
  l.left=0;l.cleared=how;file(state);return got;
}
function file(state){const m=ensure(state),done=m.lines.filter(l=>!l.left&&(l.limited||l.cleared||state.month-(l.out??state.month)>=6));if(!done.length)return;m.lines=m.lines.filter(l=>!done.includes(l));m.history=[...done.map(l=>({title:l.title,product:l.product,sold:l.sold,made:l.made,revenue:l.revenue,cost:l.cost,first:l.first,limited:l.limited,cleared:l.cleared??null})),...m.history].slice(0,20);}

// ---------- shows ----------
export function crowd(state,n){if(state.merch?.lines.length)state.merch.crowd+=n;}     // a night at home sells from your stock
// What a tour didn't sell comes home with you.
export function fromTour(state,left,unit){
  if(!(left>0))return;const m=ensure(state),old=m.lines.find(l=>l.tour);
  if(old){old.unit=(old.unit*old.left+unit*left)/(old.left+left);old.left+=left;old.made+=left;old.month=state.month;old.cleared=null;}
  else m.lines.unshift({id:m.next++,product:'tee',design:'name',ref:null,run:100,quality:'good',price:'fair',limited:false,tour:true,title:'T-shirts: from the tour',fit:.85,unit,sells:unitPrice(state,{product:'tee',quality:'good',price:'fair'}),made:left,left,sold:0,revenue:0,cost:0,month:state.month,first:state.month});
}

// ---------- your own clothing line ----------
export const STYLES={
  street:{label:'Streetwear',metric:'street',margin:.34,blurb:'Rises and falls with your name on the street.'},
  sport:{label:'Sportswear',metric:'mainstream',margin:.3,blurb:'Sells to everyone, if everyone knows you.'},
  luxury:{label:'High fashion',metric:'industry',margin:.42,blurb:'Small numbers, big prices, and the right people have to take you seriously.'}
};
export const COLLECTIONS={small:{label:'A few pieces',cost:10000,lift:9},full:{label:'A full collection',cost:35000,lift:16},show:{label:'A collection and a show',cost:80000,lift:23}};
export const TAKES={safe:{label:'Play it safe',swing:.5,lift:.8,blurb:'What sold last time.'},bold:{label:'Try something new',swing:1.6,lift:1.3,blurb:'It could make the brand, or sit in the warehouse.'}};
// How far the company has got. 1 is a table of shirts with your name on them, 2 is founding one. Each step after that is bought when it's ready.
// needs: what has to be true. sales, rent: what a month becomes. margin: what's left of each sale on top.
export const STAGES=[null,
  {label:'Independent merchandise',line:'Shirts with your name on them.',sales:1,rent:1,margin:0},
  {label:'Streetwear collection',line:'Clothes that go together, with a name of their own.',sales:1,rent:1,margin:0},
  {label:'Regional brand',line:'Shops around your city keep a rail for you.',needs:{standing:30,seasons:2},cost:40000,sales:1.12,rent:1.2,margin:0},
  {label:'National brand',line:'In every mall, and in other people\'s videos.',needs:{standing:48,seasons:4,fans:500000},cost:150000,sales:1.3,rent:1.4,margin:0},
  {label:'Luxury label',line:'Fewer pieces, higher prices, a waiting list.',needs:{standing:62,seasons:6,industry:55},cost:400000,sales:1.4,rent:1.7,margin:.06},
  {label:'Global fashion house',line:'People who never heard a song of yours wear it in cities you\'ve never been to.',needs:{standing:78,seasons:8,fans:3000000},cost:1200000,sales:1.8,rent:2.4,margin:.06}];
export const DESIGNERS=[{id:'teo',name:'Teo Marsh',fee:1500,eye:.15,line:'Two years out of school, and draws on everything.'},{id:'ines',name:'Ines Calloway',fee:5000,eye:.3,line:'Ran the sample room at a big house for a decade.'},{id:'odette',name:'Odette Lindqvist',fee:14000,eye:.5,line:'Editors sit down when she walks in.'}];
export const REINVEST=[0,.25,.5];
export const stage=state=>{const b=state.merch?.brand;return b?b.stage??2:state.merch?.sold||state.merch?.lines.length?1:0;};
export const LINE_NEEDS={year:1990,fans:100000,metric:40,cost:40000},SEASON=5,SELL_GAP=36,SELL_FROM=30;
export const lineCost=state=>round(LINE_NEEDS.cost*inflation(state)*level(state).cost/1000)*1000;
export function foundBlocked(state,style='street'){
  const m=ensure(state),s=STYLES[style],n=Math.round(Img.ensure(state)[s?.metric]??0);if(m.brand)return 'You already have one.';if(!s)return 'Pick a style.';
  if(E.year(state)<LINE_NEEDS.year)return `Rappers don't own clothing companies yet. Wait for ${LINE_NEEDS.year}.`;
  if(m.soldAt!=null&&state.month-m.soldAt<SELL_GAP)return `You agreed not to compete with the one you sold until ${C.dateLabel({startYear:state.startYear,month:m.soldAt+SELL_GAP})}.`;
  if((state.sponsors?.deals??[]).some(d=>d.cat==='clothing'))return 'You\'re the face of somebody else\'s clothes until that deal ends.';
  if(state.fans<LINE_NEEDS.fans)return `You need ${count(LINE_NEEDS.fans)} fans.`;
  if(n<LINE_NEEDS.metric)return `${s.label} needs ${LINE_NEEDS.metric} ${Img.METRICS[s.metric].toLowerCase()}. You have ${n}.`;
  if(state.cash<lineCost(state))return `Starting one costs ${cash(lineCost(state))}.`;return C.blocked(state,ACTION);
}
export function found(state,name,style){
  const why=foundBlocked(state,style);if(why)throw new Error(why);const m=ensure(state),n=lineCost(state);C.spend(state,ACTION);
  const t=(name??'').trim().slice(0,30)||`${(state.build.name.trim()||'Unknown').split(' ')[0]} Clothing`;
  Books.post(state,-n,'brand-costs',`Starting ${t}`);m.brand={name:t,style,since:state.month,standing:18,share:1,seasons:[],earned:0,spent:n,peak:18,last:null};
  C.addLog(state,`You started a clothing company: ${t}.`,'good');Img.shift(state,{industry:2,mainstream:2},{why:`You started ${t}.`});Press.event(state,'clothing',{brand:t});return m.brand;
}
// A month of the company: what it sells, what that costs, and what it owes just for being open.
export function brandMonth(state,b=ensure(state).brand,at=b.stage??2){
  const T=STAGES[at],D=DESIGNERS.find(x=>x.id===b.designer);
  const k=inflation(state),s=STYLES[b.style],pull=.6+.8*(Img.ensure(state)[s.metric]/100),own=(b.standing/100)**2.2*260000,names=(Math.min(state.fans,5e6)/1e4)**.55*b.standing*7;
  const sales=round((own+names)*pull*k*Music.revenueFactor(state)**.3*T.sales),goods=round(sales*(1-s.margin-T.margin)),rent=round((1800+b.standing*110)*k*T.rent+(D?D.fee*k:0));return {sales,goods,rent,profit:sales-goods-rent};
}
export const stageCost=(state,n)=>round(STAGES[n].cost*inflation(state)*level(state).cost/1000)*1000;
export function stageNeeds(state,n){
  const b=ensure(state).brand,q=STAGES[n]?.needs??{},have={standing:Math.round(b?.standing??0),seasons:b?.made??b?.seasons.length??0,fans:state.fans,industry:Math.round(Img.ensure(state).industry)},word={standing:x=>`a standing of ${x}`,seasons:x=>`${x} collections`,fans:x=>`${count(x)} fans`,industry:x=>`${x} industry reputation`};
  return Object.entries(q).map(([k,x])=>({k,need:x,have:have[k],met:have[k]>=x,text:word[k](x)}));
}
export function growBlocked(state){
  const b=ensure(state).brand,n=stage(state)+1;if(!b)return 'You have no clothing company.';if(!STAGES[n])return 'There\'s nowhere bigger to go.';const miss=stageNeeds(state,n).filter(x=>!x.met);
  if(miss.length)return `Needs ${miss.map(x=>x.text).join(' and ')}.`;const c=stageCost(state,n);return state.cash<c?`That costs ${cash(c)}.`:C.blocked(state,ACTION);
}
export function grow(state){
  const why=growBlocked(state);if(why)throw new Error(why);const b=ensure(state).brand,n=stage(state)+1,c=stageCost(state,n);C.spend(state,ACTION);Books.post(state,-c,'brand-costs',`${b.name}: ${STAGES[n].label.toLowerCase()}`);
  // before: the step a buyer still sees. Two quick steps don't hide the first.
  b.before=b.grown!=null&&state.month-b.grown<12?b.before:n-1;b.spent+=c;b.stage=n;b.grown=state.month;C.addLog(state,`${b.name} is a ${STAGES[n].label.toLowerCase()} now. ${STAGES[n].line}`,'good');Img.shift(state,n>=5?{industry:4,mainstream:2}:{industry:2},{why:`${b.name} grew.`});return n;
}
export function setDesigner(state,id){const b=ensure(state).brand;if(!b)throw new Error('You have no clothing company.');if(id&&!DESIGNERS.some(d=>d.id===id))throw new Error('Nobody by that name.');if(id)b.designer=id;else delete b.designer;}
export function setReinvest(state,n){const b=ensure(state).brand;if(!b||!REINVEST.includes(n))throw new Error('Pick one of the amounts.');b.reinvest=n;}
// A record or a tour people are talking about carries the clothes with it.
export function tieIn(state){const a=records(state)[0];return state.tour?.status==='road'?{with:'your tour'}:a&&state.month-(a.month??-99)<=2?{with:`"${a.title}"`}:null;}
// Two pieces of your own, for somebody who dresses (wardrobe.js). Being seen in them is the cheapest advertising there is.
function ownPieces(state,b){if(!state.wardrobe||!b.seasons.length)return;const good=b.seasons.some(x=>x.mark>=.55);for(const id of ['own-hood',...(good?['own-jacket']:[])])if(!W.owns(state,id))W.receive(state,id);}
export function seen(state,o){const b=state.merch?.brand;if(b&&Object.values(o).some(p=>p&&W.item(p.id).brand==='Your own label'))b.worn=state.month;}
export function seasonBlocked(state,size){
  const b=ensure(state).brand,c=COLLECTIONS[size];if(!b)return 'You have no clothing company.';if(!c)return 'Pick a size.';const last=b.seasons[0];
  if(last&&state.month-last.month<SEASON)return `The last one is still in the shops. ${SEASON-(state.month-last.month)} more ${SEASON-(state.month-last.month)===1?'month':'months'}.`;
  const n=seasonCost(state,size);return state.cash<n?`That costs ${cash(n)}.`:C.blocked(state,DESIGN);
}
export const seasonCost=(state,size)=>round(COLLECTIONS[size].cost*inflation(state)*(.7+(ensure(state).brand?.standing??0)/60)/500)*500;
export function season(state,size,take='safe'){
  const why=seasonBlocked(state,size);if(why)throw new Error(why);const m=ensure(state),b=m.brand,c=COLLECTIONS[size],t=TAKES[take],n=seasonCost(state,size),tie=tieIn(state);C.spend(state,DESIGN);
  const r=seeded(`season:${state.artistId??''}:${state.month}:${b.seasons.length}`)(),eye=(Img.ensure(state)[STYLES[b.style].metric]-50)/100+.2*Team.power(state,'creative')+(DESIGNERS.find(x=>x.id===b.designer)?.eye??0),mark=clamp(.58+eye*.4+(tie?.06:0)+(r-.5)*t.swing*.9,0,1);
  // The better known the clothes are, the harder they are to improve on.
  const moved=mark>=.35?c.lift*t.lift*(.4+mark*1.1)*(1-b.standing/115)*(tie?1.15:1):-c.lift*(take==='bold'?.7:.4),word=mark>=.8?'Sold out in days':mark>=.55?'Good reviews, good sales':mark>=.35?'It did its job':'Nobody wanted it';
  Books.post(state,-n,'brand-costs',`${b.name}: ${c.label.toLowerCase()}`);b.spent+=n;b.standing=clamp(b.standing+moved,1,100);b.peak=Math.max(b.peak,b.standing);
  const out={month:state.month,size,take,cost:n,mark,moved:round(moved*10)/10,word,...(tie?{with:tie.with}:{})};b.made=(b.made??b.seasons.length)+1;b.seasons.unshift(out);ownPieces(state,b);b.seasons.length=Math.min(12,b.seasons.length);
  C.addLog(state,`${b.name}, the new collection: ${word.toLowerCase()}.`,mark>=.35?'good':'bad');if(mark>=.8&&b.standing>=40)Press.event(state,'collection',{brand:b.name});return out;
}
// Buyers want a year of books: a step taken lately doesn't count yet.
export const brandValue=(state,b=ensure(state).brand)=>b?round(Math.max(0,brandMonth(state,b,b.grown!=null&&state.month-b.grown<12?b.before:b.stage??2).profit)*26*b.share):0;
export function sellBlocked(state,part){const b=ensure(state).brand;return !b?'You have nothing to sell.':b.standing<SELL_FROM?`Buyers start calling at a standing of ${SELL_FROM}.`:part==='half'&&b.share<1?'You already have a partner.':brandValue(state)<=0?'It has to make money first.':null;}
export const offerFor=(state,part)=>round(brandValue(state)*(part==='half'?.5:1)*(.9+.2*C.bizSkill(state))/1000)*1000;
// Half: a partner who shares the profit and gets the clothes into more shops. All of it: the money now, and your name on somebody else's clothes.
export function sell(state,part){
  const why=sellBlocked(state,part);if(why)throw new Error(why);const m=ensure(state),b=m.brand,n=offerFor(state,part);Books.post(state,n,'brand-sale',part==='half'?`Half of ${b.name}`:`${b.name}`);b.earned+=n;
  if(part==='half'){b.share=.5;C.addLog(state,`Sold half of ${b.name} for ${cash(n)}. A partner gets it into more shops.`,'good');}
  else{m.brands=[{name:b.name,since:b.since,sold:state.month,for:n,earned:b.earned,spent:b.spent},...(m.brands??[])].slice(0,6);m.brand=null;m.soldAt=state.month;C.addLog(state,`Sold ${b.name} for ${cash(n)}.`,'good');Img.shift(state,{street:-2,industry:3},{why:`You sold ${b.name}.`});}
  Press.event(state,'brandSold',{brand:b.name});return n;
}
export function close(state){const m=ensure(state),b=m.brand;if(!b)return;m.brands=[{name:b.name,since:b.since,closed:state.month,earned:b.earned,spent:b.spent},...(m.brands??[])].slice(0,6);m.brand=null;C.addLog(state,`${b.name} closed its doors.`,'info');}

// ---------- the month ----------
// Called once as a month closes, before the date moves on.
export function monthly(state){
  if(!state.merch)return null;const m=state.merch,out={month:state.month+1,sold:0,revenue:0,storage:0,out:[],brand:null},plan=m.lines.filter(l=>l.left>0).map(l=>({l,d:demand(state,l)}));
  for(const {l,d}of plan){
    const luck=.85+.3*seeded(`merch:${state.artistId??''}:${l.id}:${state.month}`)(),n=Math.min(l.left,round(d.n*luck));if(!n)continue;
    const got=round(n*l.sells*d.where.reduce((k,q)=>k+q.n*(1-q.take),0)/d.n);l.left-=n;l.sold+=n;l.revenue+=got;out.sold+=n;out.revenue+=got;
    if(!l.left){l.out=state.month;out.out.push(l.title);
      if(l.limited&&!l.tour&&state.month-l.month<=2){state.loyalty=clamp(state.loyalty+1.5,0,100);state.hype=clamp(state.hype+3,0,100);Img.shift(state,{street:1});C.addLog(state,`${l.title}: the limited run is gone.`,'good');if(l.made>=250)Press.event(state,'soldout',{what:l.title.split(':')[0].toLowerCase()});}
      else C.addLog(state,`${l.title}: sold out.`,'good');}
  }
  // A fair price is remembered.
  if(plan.some(({l})=>l.price==='low'&&l.sold))state.loyalty=clamp(state.loyalty+.3,0,100);
  // Cheap ones come back to you, one way or another.
  const cheap=plan.filter(({l})=>l.quality==='cheap'&&l.sold>=100&&!l.felt);for(const {l}of cheap){l.felt=true;state.loyalty=clamp(state.loyalty-2,0,100);Img.shift(state,{sentiment:-1},{why:`People say the ${l.title.split(':')[0].toLowerCase()} fell apart.`});C.addLog(state,`People say the ${l.title.split(':')[0].toLowerCase()} fell apart after one wash.`,'bad');}
  if(out.revenue)Books.post(state,out.revenue,'merchandise',`${count(out.sold)} sold`,{key:`merch:${state.month}`});
  const boxes=m.lines.reduce((n,l)=>n+l.left,0);out.storage=boxes>300?round((boxes-300)*.06*inflation(state)):0;if(out.storage)Books.post(state,-out.storage,'merch-costs','Storage',{key:`boxes:${state.month}`});
  m.sold+=out.sold;m.revenue+=out.revenue;m.spent+=out.storage;m.crowd=0;
  const b=m.brand;if(b){const n=brandMonth(state,b),img=Img.ensure(state),mine=round(n.profit*b.share);
    // Yours to post is your share: a partner carries theirs.
    Books.post(state,round(n.sales*b.share),'brand-sales',b.name,{key:`brand:${state.month}`,earn:Math.max(0,mine)});Books.post(state,mine-round(n.sales*b.share),'brand-costs',`${b.name}: making it, shipping it, rent`,{key:`brandcost:${state.month}`});
    b.earned+=Math.max(0,mine);if(mine<0)b.spent-=mine;
    // Profit put back in keeps the name up. The bigger the name, the more it takes.
    let back=0;if(b.reinvest&&mine>0){const put=round(mine*b.reinvest);Books.post(state,-put,'brand-costs',`${b.name}: put back in`,{key:`brandback:${state.month}`});b.spent+=put;back=Math.min(1,put/(9000*inflation(state)*(1+b.standing/40)));}
    const drift=(b.share<1?.5:0)-.8-b.standing*.007-(img.controversy>=60&&img.sentiment<0?2:0)+back+(b.worn===state.month?.5:0);ownPieces(state,b);b.standing=clamp(b.standing+drift,1,100);b.last={month:state.month+1,...n,mine};out.brand=b.last;}
  file(state);m.last=out;return out;
}
// For the forecast: what a coming month should bring in, before anything new is made.
export function expected(state,i=0){
  if(!state.merch)return 0;const m=state.merch,b=m.brand,sales=m.lines.filter(l=>l.left>0).reduce((n,l)=>{const d=demand(state,l,{crowd:i?0:m.crowd}),sold=Math.max(0,Math.min(l.left-d.n*i,d.n));return n+(d.n?sold*l.sells*d.where.reduce((k,q)=>k+q.n*(1-q.take),0)/d.n:0);},0);
  return round(sales+(b?brandMonth(state,b).profit*b.share*(1-(b.reinvest??0)):0));
}
export const stock=state=>round((state.merch?.lines??[]).reduce((n,l)=>n+l.left*l.unit*PER_BOX,0));   // what the boxes would fetch
export const worth=state=>stock(state)+(state.merch?.brand?brandValue(state):0);
// The run that is about to be gone and could be made again.
export function low(state){
  return ensure(state).lines.filter(l=>!l.limited&&!l.tour&&!l.cleared).map(l=>({l,n:demand(state,l).n})).filter(({l,n})=>n>=10&&l.left<n*.8&&l.sells*.6>l.unit*1.3).sort((a,b)=>b.n*b.l.sells-a.n*a.l.sells)[0]??null;
}
export const runFor=n=>RUNS.filter(r=>r<=n*3).at(-1)??RUNS[0];
