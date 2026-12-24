// Sponsorships and endorsements (Phase 10, slice 6). docs/merch.md.
// Every brand wants a certain crowd, a certain image and somebody who turns up. A barbershop chain and a watchmaker look at
// the same artist and see different things. A deal pays every month and asks for something back; how you keep your word follows you.
// Rolls are seeded from the career and the month, so they never use the game's dice. Pure rules on state.sponsors.
import * as C from './career.js';
import * as E from './era.js';
import * as V from './voice.js';
import * as Img from './image.js';
import * as Music from './music-world.js';
import * as Money from './money.js';
import * as Books from './finance.js';
import * as Press from './media.js';
import * as Team from './team.js';
import * as Rights from './rights.js';
import * as Merch from './merch.js';
import * as W from './wardrobe.js';
import * as Fashion from './fashion.js';
import {news,CAST} from './rivals.js';
import {level} from './difficulty.js';
import {inflation} from './tour.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),round=Math.round,cash=n=>`$${round(n).toLocaleString('en-US')}`;
export const MAX_DEALS=3,MAX_RUNS=3,PITCH_GAP=6,ACTION='promo',OFFER_MONTHS=2;
export const LEVELS={local:{label:'Local',fans:1500,top:400000,floor:150,cap:1200},national:{label:'National',fans:25000,floor:1500},star:{label:'Worldwide',fans:750000,floor:25000}};

// Fictional brands. cat: one deal per kind of thing. pay: a share of your fans each month. calm: how much controversy they can live with.
// wants: what they look for, and how much each part matters. deal: how it pays.
const B=(id,name,kind,cat,lvl,from,to,pay,months,calm,deal,art,wants,line)=>({id,name,kind,cat,level:lvl,from,to,pay,months,calm,deal,art,wants,line});
export const SPONSORS=[
  B('fadehouse','Fadehouse Barbershops','barbershops','grooming','local',1980,2099,.02,6,70,'campaign','signing',{home:3,street:2,rely:1},'Every chair in this city has somebody in it talking about music. We want them talking about you.'),
  B('bassline','Bassline Car Audio','car speakers','audio-car','local',1983,2014,.024,6,80,'campaign','store',{street:3,twenties:1,home:1},'If the trunk doesn\'t rattle, it isn\'t ours. Your records rattle.'),
  B('kerbside','Kerbside Skate Co.','skateboards','sport','local',1986,2099,.018,6,85,'collab','fashion',{street:2,teens:2,loyal:2},'We don\'t do famous. We do people our riders already listen to.'),
  B('blackbook','Blackbook Markers','paint and markers','art','local',1982,2099,.015,8,95,'campaign','signing',{street:2,loyal:2,craft:2},'You take the words seriously. We take the walls seriously.'),
  B('northline','Northline Apparel','clothing','clothing','national',1980,2099,.012,6,45,'collab','fashion',{street:2,twenties:2,mainstream:1},'Our customers know who you are. We\'d like you in the next campaign.'),
  B('stride','Stride Athletics','sneakers','footwear','national',1980,2099,.018,12,45,'campaign','footwear',{mainstream:2,street:1,teens:2,rely:1},'Kids look at your feet before they look at your face. Let\'s use that.'),
  B('fizzwell','Fizzwell Soda','soda','drink','national',1980,2099,.017,6,25,'campaign','commercial',{mainstream:3,sentiment:3,teens:1},'We sell to families, so we need somebody the whole room likes.'),
  B('volt','Volt Energy','an energy drink','drink','national',1995,2099,.015,6,60,'tour','commercial',{teens:2,twenties:2,mainstream:1},'We go where the crowd is loud. Wear the logo on stage and we pay by the night.'),
  B('halden','Halden Mobile','phones','tech','national',1993,2099,.016,12,35,'campaign','commercial',{mainstream:2,industry:1,twenties:2,rely:2},'We plan a year ahead, so we need somebody who shows up.'),
  B('polybit','Polybit Games','video games','games','national',1990,2099,.014,6,65,'campaign','commercial',{teens:3,loyal:1,mainstream:1},'Our players would lose their minds. In a good way.'),
  B('pulse-audio','Pulse Audio','headphones','audio','national',2006,2099,.02,6,50,'campaign','commercial',{mainstream:2,craft:2,twenties:1},'People buy these to hear records the way they were made. Yours are made well.'),
  B('verrin','Maison Verrin','high fashion','clothing','star',1998,2099,.018,12,40,'collab','fashion',{industry:3,mainstream:2,craft:1,older:1},'The house has dressed actors and athletes. It\'s time we dressed a writer.'),
  B('castellan','Castellan Motors','cars','cars','star',1996,2099,.02,12,30,'campaign','commercial',{mainstream:3,older:2,rely:2,sentiment:1},'The car takes two years to design. We can\'t have a surprise in the newspaper the week it comes out.'),
  B('aldmoor','Aldmoor Watches','watches','watches','star',1990,2099,.018,12,25,'campaign','handshake',{legacy:4,industry:2,older:2,rely:2},'We don\'t follow what\'s popular this year. We look for careers that lasted.'),
  B('streamline','Streamline','a video app','app','star',2015,2099,.024,6,75,'campaign','commercial',{teens:3,mainstream:2,loyal:1},'Our people can already do your verses word for word. Make it official.'),
  // These come for how you look, so they wait until there's something to see (fashion.js).
  B('cornerstitch','Corner Stitch','streetwear','clothing','local',1984,2099,.02,6,75,'collab','fashion',{look:3,street:2,home:1},'You were buying from us before anybody knew your name. Let\'s put it on a tag.'),
  B('blockwork','Blockwork','workwear','clothing','national',1990,2099,.013,6,60,'campaign','store',{look:2,street:2,loyal:1},'Our jackets were made for building sites. Then your crowd got hold of them.'),
  B('castellan-jewels','Castellan Jewelers','jewelry','jewelry','national',1986,2099,.015,6,55,'campaign','handshake',{look:3,street:1,mainstream:1},'A chain needs a neck people are looking at. They\'re looking at yours.'),
  B('alder','The Alder Hotels','hotels','lifestyle','star',1990,2099,.016,12,30,'campaign','commercial',{look:3,industry:2,older:1,rely:2},'One face for the whole house, all year. You\'d have a room in every city we\'re in.')
];
// The brands whose clothes are in the shops, and what of yours they have an opinion on. kinds: the pieces that would be somebody else's.
export const DRESS={cornerstitch:['Corner Stitch',['top','legs','hat','tee']],blockwork:['Blockwork',['top','legs','hat','tee']],northline:['Northline Apparel',['top','legs','hat','tee']],verrin:['Maison Verrin',['top','legs','hat','tee']],stride:['Stride Athletics',['shoes']],'castellan-jewels':['Castellan Jewelers',['chain']]};
const pieces=o=>Object.values(o).filter(Boolean).map(p=>W.item(p.id));
export const wears=(o,id)=>!!DRESS[id]&&pieces(o).some(x=>x.brand===DRESS[id][0]&&!(x.kind==='chain'&&W.covers(o)));
export const rivalPiece=(o,id)=>pieces(o).find(x=>x.brand!==DRESS[id]?.[0]&&DRESS[id]?.[1].includes(x.kind)&&!['Yours already','Your own label'].includes(x.brand)&&!(x.kind==='chain'&&W.covers(o)))??null;
export const EXCLUSIVE=1.25;   // what wearing nobody else is worth
export const sponsor=id=>SPONSORS.find(x=>x.id===id)??null;
export const picture=x=>`assets/business/brand/${x.art}.webp`;
export const WANTS={home:'fans at home',street:'street credibility',mainstream:'mainstream appeal',industry:'industry reputation',sentiment:'a public that likes you',teens:'teenagers',twenties:'people in their twenties',older:'listeners over 30',loyal:'loyal fans',craft:'respect for the music',legacy:'a long career',look:'a look people know',rely:'somebody reliable'};
export const DEALS={campaign:'A fee every month',collab:'A share of what the collection sells',tour:'Paid for every night you play'};

// ---------- who's listening ----------
// Age: hooks pull it younger, dense writing and a long career pull it older. Fans grow up with you.
export function audience(state){
  const last=(state.songs??[]).filter(s=>s.status==='released').slice(-16),part=f=>last.length?last.filter(f).length/last.length:0,years=state.month/12;
  const raw={teens:1+1.2*part(s=>s.type==='commercial'||s.type==='diss')+.35*(state.hype/100)-Math.min(.75,years*.04),twenties:1.5,older:.35+.7*part(s=>['lyrical','storytelling'].includes(s.type))+Math.min(1.8,years*.09)},all=raw.teens+raw.twenties+raw.older;
  const teens=round(100*raw.teens/all),older=round(100*raw.older/all),home=Music.hometown(state),here=Music.regionalFans(state,home.id)??0;
  return {teens,twenties:100-teens-older,older,home:round(100*clamp(here/Math.max(1,state.fans),0,1)),town:home.name};
}
export function ensure(state){
  if(state.sponsors)return state.sponsors;
  const s=state.sponsors={version:1,deals:[],offers:[],past:[],asked:{},reliability:60,kept:0,missed:0,last:null},img=state.image;
  // Before there were sponsors there was one brand deal, on the public image. It carries on, on the terms it was signed on.
  if(img?.brand&&sponsor(img.brand.id)){const b=sponsor(img.brand.id);s.deals.push({id:b.id,cat:b.cat,type:'campaign',since:img.brand.since,ends:img.brand.ends,rate:b.pay,monthly:null,earned:img.brand.earned??0,duties:[],mood:60,old:true});}
  if(img){for(const o of img.offers??[]){const b=sponsor(o.id);if(b)s.offers.push(terms(state,b,{month:o.month,expires:o.expires}));}img.brand=null;img.offers=[];}
  return s;
}
// What they look at, 0–100 each.
function measure(state,k,a=audience(state)){
  const img=Img.ensure(state);
  return k==='home'?Music.regionalRating(state,Music.hometown(state).id):k==='sentiment'?clamp(50+img.sentiment*1.6,0,100):k==='teens'||k==='twenties'||k==='older'?clamp(a[k]*1.7,0,100)
    :k==='look'?Fashion.prestige(state):k==='loyal'?state.loyalty:k==='craft'?state.respect:k==='legacy'?clamp(state.month/12*3.4+state.respect*.35,0,100):k==='rely'?round(ensure(state).reliability*.75+img.industry*.25):img[k];
}
// How well you suit them: {score 0–100, best, worst}. A small name can be too big for a small brand.
export function fit(state,b,a=audience(state)){
  const parts=Object.entries(b.wants).map(([k,w])=>({k,w,n:measure(state,k,a)})),all=parts.reduce((n,x)=>n+x.w,0),img=Img.ensure(state),over=Math.max(0,img.controversy-b.calm),L=LEVELS[b.level];
  let score=parts.reduce((n,x)=>n+x.w*x.n,0)/all-over*.8;if(b.level==='local')score-=Math.max(0,img.mainstream-65)*.6;
  score+=4*clamp(Math.log10(Math.max(1,state.fans/L.fans)),0,2);
  if(DRESS[b.id]&&Fashion.on(state))score+=.06*Fashion.prestige(state)+(wears(W.outfit(state),b.id)||wears(W.outfit(state,'performance'),b.id)?4:0);
  const sorted=[...parts].sort((x,y)=>y.n-x.n);return {score:round(clamp(score,0,100)),best:sorted[0],worst:sorted.at(-1),over:over>0};
}
export const SUITS=46;   // from here they'd consider you
// Why there's no talking to them now, or null.
export function outOfReach(state,b){
  const s=ensure(state),y=E.year(state),L=LEVELS[b.level];if(y<b.from||y>b.to)return 'Not in business this year.';
  if(state.fans<L.fans)return `They look at artists with ${L.fans.toLocaleString('en-US')} fans or more.`;if(L.top&&state.fans>L.top)return 'You\'re too big for them now.';
  if(s.deals.some(d=>d.id===b.id))return 'You\'re working with them.';if(s.deals.some(d=>d.cat===b.cat))return `You already have a deal for ${s.deals.find(d=>d.cat===b.cat).cat==='clothing'?'clothes':'that kind of thing'}.`;
  if(b.cat==='clothing'&&state.merch?.brand)return 'You have your own clothes to sell.';if((state.sponsors.banned?.[b.id]??-1)>state.month)return 'They haven\'t forgotten how the last deal ended.';
  if(b.wants.look&&!Fashion.on(state))return 'They want to see how you dress. Start with your wardrobe.';
  if(s.deals.length>=MAX_DEALS)return `${MAX_DEALS} sponsors at once is the most anyone will believe.`;return null;
}

// ---------- the terms ----------
// What a month pays: your fans, how well you suit them, and what the times pay a small name.
// Past a million fans, twice the crowd is no longer twice the money: they're buying a face, and there's only so much for one.
export const crowdWorth=fans=>fans<=1e6?fans:1e6*(fans/1e6)**.45;
export function fee(state,b,rate=b.pay,score=fit(state,b).score){const L=LEVELS[b.level];return round(Math.max(Math.min(crowdWorth(state.fans)*rate*(.65+score/120),(L.cap??Infinity)*inflation(state)*rate/b.pay),L.floor*inflation(state))*level(state).pay**.5/50)*50;}
export const how=(d,x)=>x.k==='wear'&&d?.dress?`Wear something by ${d.dress} on stage before it's due.`:DUTY[x.k].how;
const DUTY={shoot:{label:'The photo shoot',how:'You spend an action on it.'},visit:{label:'Meet the customers',how:'You spend an action on it. A few new fans at home.'},song:{label:'Give them a song for the commercial',how:'Pick one you\'ve released. More people hear it; the purists don\'t love it.'},
  wear:{label:'Wear it on stage',how:'Play a show before it\'s due.'},talk:{label:'Mention them in an interview',how:'Do an interview before it\'s due.'}};
export const duty=k=>DUTY[k];
function duties(b,months,dressed=false){
  const list=b.deal==='collab'?['shoot','wear']:b.deal==='tour'?['shoot']:[['shoot'],['shoot','visit'],['shoot','song','visit']][['local','national','star'].indexOf(b.level)];if(b.id==='halden'||b.id==='pulse-audio')list.push('talk');
  if(dressed&&!list.includes('wear'))list.push('wear');
  return list.map((k,i)=>({k,at:1+round((months-2)*i/Math.max(1,list.length-.5))}));
}
function terms(state,b,extra={}){return {id:b.id,month:state.month,expires:state.month+OFFER_MONTHS,rate:b.pay,months:b.months,duties:duties(b,b.months,!!DRESS[b.id]&&Fashion.on(state)),asked:null,score:fit(state,b).score,...extra};}
export const offerPay=(state,o)=>fee(state,sponsor(o.id),o.rate*(o.exclusive?EXCLUSIVE:1),o.score);
function write(state,b,text){const img=Img.ensure(state);img.messages.unshift({month:state.month,text,unread:true,brand:b.id});img.messages.length=Math.min(img.messages.length,20);}

// ---------- looking for one ----------
export function pitchOdds(state,b){return clamp((fit(state,b).score-SUITS+12)/80+.1*C.bizSkill(state)+.15*Math.max(Team.power(state,'publicist'),Team.power(state,'business')),.03,.9);}
export function pitchBlocked(state,id){
  const b=sponsor(id),s=ensure(state);if(!b)return 'Pick a brand.';const why=outOfReach(state,b);if(why)return why;if(s.offers.some(o=>o.id===id))return 'They already made you an offer.';
  if(s.asked[id]!=null&&state.month-s.asked[id]<PITCH_GAP)return `They passed. Ask again in ${PITCH_GAP-(state.month-s.asked[id])} months.`;return C.blocked(state,ACTION);
}
export function pitch(state,id){
  const why=pitchBlocked(state,id);if(why)throw new Error(why);const b=sponsor(id),s=ensure(state),f=fit(state,b);C.spend(state,ACTION);
  const yes=V.seeded(`pitch:${state.artistId??''}:${id}:${state.month}`)()<pitchOdds(state,b);
  if(yes){s.offers.push(terms(state,b));write(state,b,`Thanks for coming by. ${b.line} The terms are on your desk.`);C.addLog(state,`${b.name} wants to work with you.`,'good');}
  else{s.asked[id]=state.month;write(state,b,f.over?'We like the music. We can\'t have the headlines. Maybe when it\'s quieter.':`We talked about it for a while. We're looking for ${WANTS[f.worst.k]}, and that isn't you yet.`);C.addLog(state,`${b.name} passed.`,'info');}
  return yes;
}

// ---------- an offer ----------
export const ASKS={more:{label:'More money',blurb:'A fifth more every month.'},less:{label:'Less to do',blurb:'One thing fewer to turn up for.'},short:{label:'A shorter deal',blurb:'Half as long, in case something better comes along.'},upfront:{label:'Money up front',blurb:'Two months\' pay when you sign, and a fifth less every month.'}};
export function askOdds(state,o){return clamp(.2+.3*C.bizSkill(state)+.2*Math.max(Team.power(state,'business'),Team.power(state,'attorney'))+(o.score-55)/120+(o.renewal?.12:0)+level(state).bargain,.08,.9);}
export function askBlocked(state,id,what){const o=ensure(state).offers.find(x=>x.id===id);return !o?'That offer is gone.':o.asked?'You already asked once.':!ASKS[what]?'Pick something to ask for.':what==='less'&&o.duties.length<2?'There\'s hardly anything to do as it is.':null;}
// You get to ask once. Somebody who was never sure about you can walk away.
export function ask(state,id,what){
  const why=askBlocked(state,id,what);if(why)throw new Error(why);const s=ensure(state),o=s.offers.find(x=>x.id===id),b=sponsor(id),r=V.seeded(`ask:${state.artistId??''}:${id}:${what}:${o.month}`),yes=r()<askOdds(state,o);
  if(yes){if(what==='upfront'){o.upfront=true;o.rate*=.8;}if(what==='more')o.rate*=1.2;if(what==='less')o.duties.pop();if(what==='short'){o.months=Math.max(3,round(o.months/2));o.duties=o.duties.filter(d=>d.at<o.months);}o.asked={what,yes};return 'yes';}
  if(o.score<56&&r()<.35){s.offers=s.offers.filter(x=>x!==o);s.asked[id]=state.month;C.addLog(state,`${b.name} took their offer back.`,'bad');return 'gone';}
  o.asked={what,yes};return 'no';
}
// Only theirs, wherever people see you. More money, and a brand that watches what you wear.
// They have to have something for you to wear this year, or there's nothing to promise.
const theirs=(state,id)=>{const [brand,kinds]=DRESS[id],y=E.year(state);return W.ITEMS.filter(x=>x.brand===brand&&kinds.includes(x.kind)&&!W.hatBlocked(state,x.id)&&(W.owns(state,x.id)||x.price&&!W.HELD[x.id]&&x.rarity!=='rare'&&x.from<=y&&x.to>=y));};
export const canExclude=(state,o)=>!!DRESS[o.id]&&Fashion.on(state)&&theirs(state,o.id).length>0;
export function exclude(state,id,on){const o=ensure(state).offers.find(x=>x.id===id);if(!o||!canExclude(state,o))throw new Error('They aren\'t asking for that.');o.exclusive=!!on;return o;}
export const upfrontOf=(state,o)=>o.upfront?offerPay(state,o)*2:0;
// A box from the brand, so there's something to wear. Nothing comes for somebody who never opened the wardrobe.
function outfitted(state,id){
  if(!DRESS[id]||!Fashion.on(state))return null;const [brand,kinds]=DRESS[id],all=theirs(state,id),got=[];
  for(const k of kinds){const x=all.find(x=>x.kind===k&&!W.owns(state,x.id));if(x&&got.length<2){W.receive(state,x.id);got.push(x.name);}}
  return all.some(x=>W.owns(state,x.id))?{brand,got}:null;
}
export function signBlocked(state,id){const s=ensure(state),o=s.offers.find(x=>x.id===id);if(!o)return 'That offer is gone.';return outOfReach(state,sponsor(id));}
export function sign(state,id){
  const why=signBlocked(state,id);if(why)throw new Error(why);const s=ensure(state),o=s.offers.find(x=>x.id===id),b=sponsor(id),pay=offerPay(state,o);
  s.offers=s.offers.filter(x=>x!==o);
  const d={id,cat:b.cat,type:b.deal,since:state.month,ends:state.month+o.months,rate:o.rate*(o.exclusive?EXCLUSIVE:1),score:o.score,...(o.exclusive?{exclusive:true}:{}),monthly:pay,earned:0,duties:o.duties.map((x,i)=>({n:i+1,k:x.k,due:Math.min(state.month+o.months-1,state.month+x.at),done:null,from:null})),mood:65,shows:state.stats.shows??0,renewed:o.renewal?(o.renewal+1):0};
  s.deals.push(d);
  {const first=upfrontOf(state,o);if(first){const taken=Money.take(state,first);Books.post(state,first-taken,'endorsement',`${b.name}: signing`,{ref:`sign:${id}:${state.month}`});d.earned+=first-taken;d.first=first;}}
  {const box=outfitted(state,id);if(box){d.dress=box.brand;if(box.got.length)C.addLog(state,`${b.name} sent you clothes: ${box.got.join(' and ').toLowerCase()}. They're in your wardrobe.`,'good');}}
  if(b.level==='local')Img.shift(state,{street:1},{why:`Signed with ${b.name}.`});else Img.shift(state,{mainstream:b.level==='star'?5:4,street:-1-(s.deals.length-1)},{why:`Signed with ${b.name}.`});
  C.addLog(state,`Signed with ${b.name}: about ${cash(pay)} a month for ${o.months} months.`,'good');if(b.level!=='local')Press.event(state,'sponsor',{brand:b.name});mark(state);return d;
}
// Somebody else is happy to take what you turn down.
export function pass(state,id){
  const s=ensure(state),o=s.offers.find(x=>x.id===id),b=sponsor(id);if(!o)return null;s.offers=s.offers.filter(x=>x!==o);s.asked[id]=state.month;if(b.level!=='local')Img.shift(state,{street:1});
  return replaced(state,b);
}
function replaced(state,b){
  if(!state.rivals||b.level==='local')return null;const list=CAST.map(r=>({r,f:state.rivals.cast?.[r.id]?.fans??0})).filter(x=>x.f>=LEVELS[b.level].fans&&!state.rivals.cast?.[x.r.id]?.retired).sort((x,y)=>Math.abs(x.f-state.fans)-Math.abs(y.f-state.fans))[0];
  if(!list)return null;news(state,`${list.r.name} is the new face of ${b.name}.`);return list.r;
}

// ---------- keeping your word ----------
export const DUTY_SONGS=state=>(state.songs??[]).filter(s=>s.status==='released'&&s.type!=='diss'&&Rights.recordingShare(s)>0).sort((a,b)=>(b.type==='commercial')-(a.type==='commercial')||b.quality-a.quality).slice(0,8);
export const open=state=>ensure(state).deals.flatMap(d=>d.duties.filter(x=>!x.done).map(x=>({...x,deal:d.id,name:sponsor(d.id).name,left:x.due-state.month,own:['shoot','visit','song'].includes(x.k)})));
export function doBlocked(state,id,n){
  const d=ensure(state).deals.find(x=>x.id===id),x=d?.duties.find(y=>y.n===n);if(!x||x.done)return 'That\'s done.';if(x.k==='wear')return d.dress?`Wear something by ${d.dress} on stage and it's done.`:'Play a show and it\'s done.';if(x.k==='talk')return 'Do an interview and it\'s done.';
  if(x.k==='song')return DUTY_SONGS(state).length?null:'You need a song out that isn\'t a diss.';return C.blocked(state,ACTION);
}
function finish(state,d,x,why){x.done='kept';const s=ensure(state);s.kept++;s.reliability=clamp(s.reliability+3,0,100);d.mood=clamp(d.mood+10,0,100);C.addLog(state,why,'good');}
export function perform(state,id,n,{song=null}={}){
  const why=doBlocked(state,id,n);if(why)throw new Error(why);const d=ensure(state).deals.find(x=>x.id===id),x=d.duties.find(y=>y.n===n),b=sponsor(id);
  if(x.k==='song'){const list=DUTY_SONGS(state),t=list.find(y=>y.id===song)??list[0],plays=round(state.fans*.12);t.monthlyStreams=(t.monthlyStreams??0)+plays;x.song=t.id;Img.shift(state,{mainstream:2,street:['lyrical','storytelling'].includes(t.type)?-3:-1},{why:`"${t.title}" is in a ${b.name} commercial.`});finish(state,d,x,`"${t.title}" is in the ${b.name} commercial.`);return x;}
  C.spend(state,ACTION);
  if(x.k==='visit'){const n2=round(40+Math.min(state.fans*.0015,4000));state.fans+=n2;finish(state,d,x,`Met the customers for ${b.name}. +${n2.toLocaleString('en-US')} fans.`);}
  else{Img.shift(state,{mainstream:b.level==='local'?0:1});finish(state,d,x,`Shot the campaign for ${b.name}.`);
    // A brand that sells clothes notices how you carry them. The picture everybody remembers pays half a month more.
    if(d.dress){const o=W.outfit(state,'video'),score=Fashion.appeal(state,o,'video').score+(wears(o,id)?1:0);x.score=Math.round(score*10)/10;
      if(score>=6.5){const more=round((d.monthly??0)/2/50)*50,taken=Money.take(state,more);if(more)Books.post(state,more-taken,'endorsement',`${b.name}: the campaign took off`,{ref:`shoot:${id}:${n}:${state.month}`});d.earned+=more-taken;d.mood=clamp(d.mood+10,0,100);x.hit=true;Fashion.campaign(state,b.name);}}}
  return x;
}
// Shows and interviews count by themselves.
const mark=state=>{for(const d of state.sponsors.deals)for(const x of d.duties)if(!x.done&&x.from==null)x.from={shows:state.stats.shows??0,talks:state.stats.interviews??0};};
export function check(state){
  if(!state.sponsors)return;for(const d of state.sponsors.deals)for(const x of d.duties){if(x.done||!x.from)continue;
    if(x.k==='wear'&&!d.dress&&(state.stats.shows??0)>x.from.shows)finish(state,d,x,`Wore ${sponsor(d.id).name} on stage.`);
    if(x.k==='talk'&&(state.stats.interviews??0)>x.from.talks)finish(state,d,x,`Mentioned ${sponsor(d.id).name} in an interview.`);}
}
// People saw you in this. Wearing theirs keeps your word; in an exclusive deal, somebody else's gets noticed.
export function seen(state,o,stage){
  for(const d of state.sponsors?.deals??[]){if(!d.dress)continue;const b=sponsor(d.id),x=d.duties.find(x=>x.k==='wear'&&!x.done);
    if(stage&&x&&wears(o,d.id))finish(state,d,x,`Wore ${b.name} on stage.`);
    const other=d.exclusive?rivalPiece(o,d.id):null;if(other&&d.caught!==state.month){d.caught=state.month;d.other=other.id;d.mood=clamp(d.mood-12,0,100);write(state,b,`We saw the ${other.name.toLowerCase()}. It isn't ours, and the contract says it should be.`);C.addLog(state,`${b.name} saw you in somebody else's ${other.name.toLowerCase()}.`,'bad');}}
}
export const sponsored=(state,x)=>(state.sponsors?.deals??[]).some(d=>d.dress===x.brand);
// Leave early: you give back the last month, and people hear about it.
// Money you had up front goes back too, unless you've worked at least half the deal.
export const leaveCost=(d,month=d.since)=>(d.last??d.monthly??0)+(d.first&&(month-d.since)*2<d.ends-d.since?d.first:0);
export function leave(state,id){
  const s=ensure(state),d=s.deals.find(x=>x.id===id);if(!d)throw new Error('That deal is over.');const n=leaveCost(d,state.month);if(state.cash<n)throw new Error(`Getting out costs ${cash(n)}.`);
  Books.post(state,-n,'legal',`Leaving ${sponsor(id).name} early`);s.reliability=clamp(s.reliability-10,0,100);end(state,d,'left');C.addLog(state,`You walked away from ${sponsor(id).name}.`,'info');return n;
}
// Ended in a conversation instead (disputes.js). Friends can work together again next year.
export function part(state,id,how='friends'){const d=ensure(state).deals.find(x=>x.id===id);if(!d)return;end(state,d,how);if(how==='friends')state.sponsors.banned[id]=state.month+12;}
function end(state,d,how){
  const s=ensure(state),b=sponsor(d.id);s.deals=s.deals.filter(x=>x!==d);s.past.unshift({id:d.id,since:d.since,ended:state.month,how,earned:d.earned});s.past.length=Math.min(20,s.past.length);
  if(how!=='done')(s.banned??={})[d.id]=state.month+24;return b;
}

// ---------- the month ----------
export function monthly(state){
  const s=ensure(state),img=Img.ensure(state),r=V.seeded(`sponsors:${state.artistId??''}:${state.month}`),out={month:state.month,paid:0,names:[],offer:null,lost:null,missed:[],warned:null};
  check(state);
  for(const d of [...s.deals]){
    const b=sponsor(d.id);
    // Something you said you'd do and didn't. They hold back the month's money for it.
    const late=d.duties.filter(x=>!x.done&&x.due<state.month);
    for(const x of late){x.done='missed';s.missed++;s.reliability=clamp(s.reliability-10,0,100);d.mood=clamp(d.mood-28,0,100);out.missed.push({name:b.name,what:DUTY[x.k].label});C.addLog(state,`${b.name} waited for you and you didn't come: ${DUTY[x.k].label.toLowerCase()}. No money this month.`,'bad');}
    const over=Math.max(0,img.controversy-b.calm);d.mood=clamp(d.mood-over*.6+(img.sentiment>=10?2:img.sentiment<0?-3:0)+(over?0:1),0,100);
    if(!(d.talking>=state.month)&&(img.sentiment<=-15||img.controversy>=Math.min(98,b.calm+30)||d.mood<=12)){
      end(state,d,'dropped');out.lost=b.name;Img.shift(state,{sentiment:-1},{why:`${b.name} ended your deal.`});C.addLog(state,`${b.name} ended your deal.`,'bad');write(state,b,late.length?'You said you\'d be there. We\'re going another way.':'We can\'t be next to this right now. We\'re ending the deal. No hard feelings.');if(b.level!=='local')Press.event(state,'brandLost',{brand:b.name});replaced(state,b);continue;}
    if(d.mood<40&&!d.warned){d.warned=true;out.warned=b.name;write(state,b,over?'People upstairs are asking questions about the headlines. Please keep it quiet for a while.':'We need more from you than this. Please keep the dates we agreed.');}else if(d.mood>=55)d.warned=false;
    const nights=(state.stats.shows??0)-(d.shows??state.stats.shows??0);d.shows=state.stats.shows??0;let pay=0;
    if(!late.length){
      const base=fee(state,b,d.rate,d.score??60),age=state.month-d.since;d.monthly=base;
      // A tour sponsor pays by the night; a collection sells like clothes do, best when it's new and you're wanted.
      pay=d.type==='tour'?base*.45*Math.min(8,nights):d.type==='collab'?base*(1.5*.93**age)*(.6+img[b.level==='star'?'industry':'street']/125)*(.85+.3*r()):base;pay=round(pay/50)*50;}
    if(pay){const taken=Money.take(state,pay);Books.invoice(state,{kind:'endorsement',amount:pay-taken,from:b.name,note:`${b.name}${taken?', after your label\'s cut':''}`,key:`brand:${b.id}:${state.month}`});d.earned+=pay-taken;out.paid+=pay-taken;out.names.push(b.name);}d.last=pay;
    // Being everybody's face is nobody's idea of credible.
    if(b.level!=='local'&&s.deals.length>1)Img.shift(state,{street:-.3});
    if(state.month>=d.ends){end(state,d,'done');C.addLog(state,`Your deal with ${b.name} is done. It paid ${cash(d.earned)}.`,'good');
      if((d.renewed??0)>=MAX_RUNS-1){s.asked[d.id]=state.month+12;write(state,b,'Three in a row is as long as we keep one face. Thank you. Let\'s talk again some day.');}
      else if(d.mood>=70&&!outOfReach(state,b)){s.offers.push(terms(state,b,{renewal:(d.renewed??0)+1,rate:Math.min(b.pay*1.3,d.rate*1.1)}));write(state,b,'That went better than we hoped. We\'d like to do it again, for more.');out.offer??=b.name;}}
  }
  // Who's been watching. The better you suit them, the sooner they call.
  if(s.offers.length<2){
    const a=audience(state),list=SPONSORS.filter(b=>!outOfReach(state,b)&&!s.offers.some(o=>o.id===b.id)&&state.month-(s.asked[b.id]??-99)>=PITCH_GAP).map(b=>({b,score:fit(state,b,a).score})).filter(x=>x.score>=SUITS+4);
    const chance=Math.min(.18,.05+.015*list.length)*(1+.4*Team.power(state,'publicist'));
    if(list.length&&r()<chance){const all=list.reduce((n,x)=>n+(x.score-SUITS)**1.5,0);let k=r()*all;const {b}=list.find(x=>(k-=(x.score-SUITS)**1.5)<=0)??list[0];
      s.offers.push(terms(state,b));out.offer??=b.name;write(state,b,`${b.name} here. ${b.line} Interested?`);}
  }
  s.offers=s.offers.filter(o=>o.expires>state.month||o.month===state.month);mark(state);s.last=out;return out;
}
// For the forecast: what each deal should bring in a month from now, after a label's cut.
export const expected=(state,at)=>(state.sponsors?.deals??[]).filter(d=>at<d.ends).reduce((n,d)=>n+(d.last??0),0)*(1-(state.deal?.cut??0)/100);
export const mood=d=>d.mood>=70?'Very happy':d.mood>=50?'Happy':d.mood>=40?'Fine':d.mood>=25?'Worried':'About to leave';
export const reliable=n=>n>=80?'Always turns up':n>=60?'Turns up':n>=40?'Sometimes late':'Known for not turning up';
