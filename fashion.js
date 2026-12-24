// What's in fashion, and what your clothes say about you over time (docs/fashion.md). Plain rules on `state`; fashion-ui.js draws them.
//   state.fashion: {metrics, months, worn: {item: months}, seen: [{month, occasion, score, outfit}], identity: {id, since, chosen: you aimed for it}, lead: {id, months}, aim, icon: months at 80 standing or more,
//                   reinventions, starts, trend: the one you started, ask: an event waiting for an answer, past: [events], week}
// It begins with the first thing you do in the wardrobe. A career that never opens it has none of this and plays as before.
// Every roll is seeded from the career and the month. Nothing here touches how well you write, rap or perform.
import * as C from './career.js';
import * as W from './wardrobe.js';
import * as Makeup from './makeup.js';
import * as Img from './image.js';
import * as Spon from './sponsors.js';
import * as Merch from './merch.js';
import * as Money from './money.js';
import * as Books from './finance.js';
import * as Music from './music-world.js';
import * as Press from './media.js';
import {REGIONAL_MARKETS,MUSICAL_ERAS} from './music-data.js';
import {rival} from './rivals.js';
import {seeded} from './voice.js';

const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n)),r1=n=>Math.round(n*10)/10,year=(s,ahead=0)=>s.startYear+Math.floor((s.month+ahead)/12);
const roll=(s,key)=>seeded(`${s.artistId??s.build?.name}:fashion:${key}`),pick=(l,r)=>l[Math.floor(r()*l.length)];
export const METRICS={street:['Streetwear identity','Hoodies, denim, sneakers: how much of the corner is in what you wear.'],culture:['Cultural authenticity','Street credibility, classic pieces and your own city\'s taste.'],luxury:['Luxury prestige','How dear it looks.'],
  original:['Visual originality','Bold pieces, a deep closet, and not dressing like everybody else this season.'],sharp:['Professional presentation','How well it holds up across a table.'],influence:['Trend influence','How many people dress with you in mind.'],
  era:['Era authenticity','How much of it belongs to these years. Vintage brings it down on purpose.'],signature:['Signature style','One piece, worn month after month, until it\'s yours.']};
const EMPTY=()=>({metrics:Object.fromEntries(Object.keys(METRICS).map(k=>[k,k==='era'?50:20])),months:0,worn:{},seen:[],identity:null,lead:null,aim:null,reinventions:0,starts:0,trend:null,ask:null,past:[],week:null});
const see=s=>s.fashion??EMPTY();
export const on=s=>!!s.wardrobe;
const book=s=>s.fashion??=EMPTY();

// ---------- what's in fashion ----------
// Regions and generations like different things. Which read each leans to.
const AREA={'East Coast':'classic','West Coast':'street',South:'bold',Midwest:'street',Northwest:'classic'};
export const AGES={teens:'bold',twenties:'street',older:'sharp'};
const AGE_WORDS={teens:'Teenagers',twenties:'People in their twenties',older:'Listeners over 30'};
export const region=s=>REGIONAL_MARKETS.find(m=>m.name===s.build?.scene)??null;
export const tastes=s=>{const a=Spon.audience(s),m=region(s);return [...(m?[{who:m.name,read:AREA[m.area]??'street',share:1}]:[]),...Object.entries(AGES).map(([k,read])=>({who:AGE_WORDS[k],read,share:a[k]/100}))];};
const LEAN=[[1984,'classic'],[1990,'street'],[2000,'bold'],[2010,'sharp'],[2016,'luxury'],[2021,'classic']];
const half=s=>Math.floor((s.startYear*12+s.month)/6);
// Half a year at a time: a feeling, a piece and a color, and some years an old piece on its way back.
export function trends(s){
  const y=year(s),r=roll(s,`trend:${half(s)}`),lean=LEAN.findLast(([f])=>y>=f)?.[1]??'classic',keys=Object.keys(W.READS);
  const read=r()<.45?lean:pick(keys,r),fresh=W.ITEMS.filter(x=>x.price&&!W.HELD[x.id]&&x.to<9999&&x.from<=y&&x.to>=y),piece=pick(fresh.length?fresh:W.ITEMS.filter(x=>x.price&&x.from<=y),r);
  const colour=pick([...new Set(fresh.filter(x=>x.kind!=='chain').flatMap(x=>x.colours))],r)??'black',old=W.ITEMS.filter(x=>x.price&&!W.HELD[x.id]&&x.to+W.VINTAGE<=y),back=old.length&&r()<.4?pick(old,r):null;
  const mine=see(s).trend;return {read,piece:mine&&mine.until>s.month?W.item(mine.item):piece,yours:!!mine&&mine.until>s.month,colour,back:back??(see(s).back&&see(s).back.until>s.month?W.item(see(s).back.item):null)};
}
const parts=o=>Object.values(o).filter(Boolean);
export const inFashion=(s,id)=>{const t=trends(s);return t.piece?.id===id||t.back?.id===id;};
// An old piece everybody suddenly wants costs more.
export const demand=(s,id)=>trends(s).back?.id===id?1.4:1;

// ---------- how an outfit goes over ----------
// Suiting the occasion comes first; being in step with the season and the crowd helps a little. Money isn't in it.
// Bold makeup is seen where there are lights and cameras. It never counts against you.
const LIGHTS=['performance','video','awards','media'],painted=s=>Makeup.bold(W.makeupOn(s));
export function appeal(s,o,occasion){
  const base=W.suits(o,occasion).score,t=trends(s),r=W.reads(o),why=[],ids=parts(o).map(x=>x.id);let add=0;
  if(t.piece&&ids.includes(t.piece.id)){add+=.5;why.push(t.yours?'your own trend':`the ${t.piece.name.toLowerCase()}`);}
  if(t.back&&ids.includes(t.back.id)){add+=.5;why.push(`the ${t.back.name.toLowerCase()} is back`);}
  if(parts(o).some(x=>x.c===t.colour)){add+=.3;why.push(W.colourName(t.colour).toLowerCase());}
  if(r[t.read]>=5){add+=.4;why.push(`${W.READS[t.read].toLowerCase()} is in`);}
  if(LIGHTS.includes(occasion)&&painted(s)){add+=t.read==='bold'?.6:.3;why.push('the makeup');}
  const crowd=tastes(s);const like=crowd.reduce((n,x)=>n+x.share*r[x.read]/10,0)/crowd.reduce((n,x)=>n+x.share,0);add+=like;
  const score=r1(Math.min(10,base+add));return {score,base,why,word:score>=6.5?'people talked about it':score>=4.5?'it went over well':score>=2.5?'nobody minded':'it looked out of place'};
}
const EFFECT={performance:{mainstream:.5},media:{sentiment:.5},business:{industry:1},awards:{}};
export const prestigeOf=m=>Math.round(clamp(.4*Math.max(m.street,m.luxury,m.culture,m.original,m.sharp)+.35*m.influence+.25*m.signature));
export const prestige=s=>on(s)?prestigeOf(see(s).metrics):0;
export const standingWord=n=>n>=80?'An icon':n>=60?'Watched':n>=40?'Known for it':n>=25?'Getting noticed':'Just clothes';
// You were seen: on stage, in an interview, across a table. A good fit helps a little, and more once people watch what you wear. A bad one costs nothing by itself.
export function appear(s,occasion){
  if(!on(s))return null;const o=W.outfit(s,occasion),a=appeal(s,o,occasion),f=book(s);
  f.seen.unshift({month:s.month,occasion,score:a.score,outfit:o});f.seen.length=Math.min(f.seen.length,12);
  Spon.seen(s,o,occasion==='performance');Merch.seen(s,o);
  const k=(a.score>=6.5?1:a.score>=4.5?.5:0)*(1+prestige(s)/100);
  if(k&&EFFECT[occasion])Img.shift(s,Object.fromEntries(Object.entries(EFFECT[occasion]).map(([m,n])=>[m,n*k])));
  if(occasion==='performance'&&a.score>=6.5)s.hype=clamp(s.hype+1);
  return a;
}

// On tour it's the same clothes every night: one night a month stands for all of them.
export const tourNight=s=>on(s)&&!see(s).seen.some(x=>x.month===s.month&&x.occasion==='performance')?appear(s,'performance'):null;
// A shoot everybody remembers (sponsors.js).
export function campaign(s,name){bump(s,{influence:5});Img.shift(s,{mainstream:1});C.addLog(s,`The ${name} campaign did better than anybody expected.`,'good');Press.event(s,'outfit',{good:true,piece:W.item(W.outfit(s,'video').top.id).name.toLowerCase(),where:`in the ${name} campaign`});}

// ---------- made together ----------
// Two brands put your name on something they make. Some money now, then a share of what it sells for eight months.
export const COLLABS={shoe:{brand:'stride',item:'sig-shoe',what:'a shoe with your name on it',share:.55},capsule:{brand:'verrin',item:'capsule',what:'a small collection you design with them',share:.7,action:'design'}};
export const RUN=8,upfront=(s,k)=>Spon.fee(s,Spon.sponsor(COLLABS[k].brand),undefined,60)*(k==='shoe'?2:3);
const usd=n=>`$${Math.round(n).toLocaleString('en-US')}`;
export function collab(s,k){
  const K=COLLABS[k],b=Spon.sponsor(K.brand),f=book(s);if(K.action){const why=C.blocked(s,K.action);if(why)throw new Error(why);C.spend(s,K.action);}
  const n=upfront(s,k),taken=Money.take(s,n);Books.post(s,n-taken,'endorsement',`${b.name}: ${W.item(K.item).name}`,{ref:`collab:${k}:${s.month}`});if(!W.owns(s,K.item))W.receive(s,K.item);
  (f.collabs??=[]).unshift({kind:k,since:s.month,ends:s.month+RUN,earned:n-taken,rate:n/(k==='shoe'?2:3)*K.share});f.collabs.length=Math.min(f.collabs.length,8);
  bump(s,{influence:6,[k==='shoe'?'street':'luxury']:3});Img.shift(s,k==='shoe'?{mainstream:2,street:1}:{industry:3},{why:`Made something with ${b.name}.`});Press.event(s,'sponsor',{brand:b.name});return n-taken;
}
function collabMonth(s,f){
  for(const x of f.collabs??[]){if(s.month>x.ends||x.since===s.month)continue;const K=COLLABS[x.kind],b=Spon.sponsor(K.brand),worn=[W.outfit(s),W.outfit(s,'performance')].some(o=>Object.values(o).some(p=>p?.id===K.item)),pay=Math.round(x.rate*.9**(s.month-x.since-1)*(.7+prestige(s)/200)*(worn?1.2:1)/50)*50,taken=Money.take(s,pay);
    if(pay)Books.post(s,pay-taken,'endorsement',`${W.item(K.item).name}: your share`,{key:`collab:${x.kind}:${x.since}:${s.month}`});x.earned+=pay-taken;if(s.month===x.ends)C.addLog(s,`The last of the ${W.item(K.item).name.replace(/^Your /,'')} is sold. It made you ${usd(x.earned)}.`,'good');}
}
const busy=(s,k)=>(see(s).collabs??[]).some(x=>x.kind===k&&x.ends+12>s.month),open=(s,k)=>{const b=Spon.sponsor(COLLABS[k].brand),y=year(s);return y>=b.from&&y<=b.to&&!busy(s,k)&&Img.ensure(s).controversy<=b.calm+20;};

// ---------- the image ----------
const isOld=(s,x)=>x.price&&year(s)>x.to+3,CITY_BRANDS={'New York':'Corner Stitch',Detroit:'Blockwork',Chicago:'Ridgeway Leather',Atlanta:'Crownline'};
// Where each number is heading, from everything you were seen in this month.
export function targets(s){
  const f=see(s),img=Img.ensure(s),outs=[W.outfit(s),...f.seen.filter(x=>x.month===s.month).map(x=>x.outfit)],avg={};
  for(const k of Object.keys(W.READS))avg[k]=outs.reduce((n,o)=>n+W.reads(o)[k],0)/outs.length;
  const all=outs.flatMap(parts).map(p=>W.item(p.id)),share=t=>all.filter(t).length/all.length,t=trends(s),home=region(s),mainPieces=Object.keys(f.worn).filter(id=>f.worn[id]>=1).length;
  const sig=signature(s),taste=home?avg[AREA[home.area]]??avg.street:avg.street,fame=clamp((Math.log10(s.fans+1)-3)*25);
  const old=share(x=>isOld(s,x)),base=share(x=>x.brand==='Yours already');
  const original=clamp(6*avg.bold+(share(x=>x.id===t.piece?.id)?0:15)+Math.min(35,mainPieces*2.2)*(1-base));
  const signatureTo=sig?clamp(100*(1-Math.exp(-sig.months/9))):10;
  return {to:{street:clamp(avg.street*10),culture:clamp(.45*img.street+3*avg.classic+2.5*taste+(home&&share(x=>x.brand===CITY_BRANDS[home.name])?10:0)),luxury:clamp(avg.luxury*11),original,sharp:clamp(avg.sharp*11),
    influence:clamp(.35*fame+.2*original+.25*signatureTo+.2*s.respect+Math.min(15,f.starts*7)),era:clamp(100*(1-old)-30*base),signature:signatureTo},avg,old,base,home:!home?0:CITY_BRANDS[home.name]?share(x=>x.brand===CITY_BRANDS[home.name]):taste*.04};
}
// The piece you're known for: worn most, for six months or more, and still on you.
export function signature(s){
  const f=see(s),now=new Set(Object.keys(W.OCCASIONS).filter(o=>o==='everyday'||W.hasOwn(s,o)).flatMap(o=>parts(W.outfit(s,o)).map(x=>x.id)));
  const best=Object.entries(f.worn).filter(([id])=>now.has(id)&&W.item(id)&&W.item(id).kind!=='tee').sort((a,b)=>b[1]-a[1]||rank(b[0])-rank(a[0]))[0];
  return best&&best[1]>=6?{item:W.item(best[0]),months:best[1]}:null;
}
const rank=id=>({chain:5,hat:4,top:3,shoes:2,legs:1})[W.item(id).kind]??0;

// Nine ways to be known. None is worth more than another: each moves how people see you by the same amount, in its own direction.
export const IDENTITIES={
  traditionalist:{label:'Underground traditionalist',line:'You dress like the music came first.',how:'Classic and street pieces, nothing dear, and respect for the writing.',moves:{street:.6}},
  streetwear:{label:'Streetwear icon',line:'The corner, done better than the corner does it.',how:'Strong streetwear of these years, with one piece you keep.',moves:{street:.4,mainstream:.2}},
  luxury:{label:'Luxury superstar',line:'Every picture of you looks expensive.',how:'Designer pieces and jewelry, on stage and off.',moves:{mainstream:.4,industry:.2}},
  vintage:{label:'Vintage revivalist',line:'You wear what other people threw out, and then they want it back.',how:'Pieces from years gone by.',moves:{street:.3,sentiment:.3}},
  experimental:{label:'Experimental fashion artist',line:'Nobody knows what you\'ll have on next.',how:'Bold pieces, a deep closet and adventurous music.',moves:{street:.2,mainstream:.2,industry:.2}},
  minimalist:{label:'Minimalist',line:'Nothing extra, ever.',how:'Sharp, quiet pieces, worn often.',moves:{industry:.4,sentiment:.2}},
  mogul:{label:'Business mogul',line:'You look like you own the building.',how:'Sharp clothes for business, and an industry that respects you.',moves:{industry:.6}},
  regional:{label:'Regional representative',line:'Anybody can tell where you\'re from.',how:'What your city likes, from its own brands if it has any, and a name at home.',moves:{street:.4,sentiment:.2}},
  trendsetter:{label:'Trendsetter',line:'What you wear this year, they wear next year.',how:'A signature, originality, and people watching.',moves:{mainstream:.6}}
};
export function scores(s){
  const f=see(s),m=f.metrics,T=targets(s),img=Img.ensure(s),songs=s.songs.filter(x=>x.status==='released').slice(-12),part=t=>songs.length?songs.filter(t).length/songs.length:0,home=region(s),at=home?Music.regionalRating(s,home.id):0;
  const craft=100*part(x=>['lyrical','storytelling'].includes(x.type)),odd=100*part(x=>x.type==='experimental'),bold=T.avg.bold*10;
  const v={traditionalist:.35*m.culture+.25*m.street+.2*(100-m.luxury)+.1*craft+.1*s.respect-.25*m.luxury,streetwear:.62*m.street+.2*m.signature+.18*m.era-.2*m.luxury,luxury:1.05*m.luxury+.15*m.influence,
    vintage:115*T.old+.2*m.signature,experimental:.85*m.original+.2*odd,minimalist:.6*m.sharp+.35*(100-bold)+.15*m.signature-.25*m.street-.4*m.luxury,mogul:.7*m.sharp+.35*img.industry+.05*m.luxury-.15*m.street,
    regional:45*Math.min(1,T.home*2.5)+.3*m.culture+.4*at,trendsetter:.7*m.influence+.2*m.original+Math.min(16,8*f.starts)};
  return Object.fromEntries(Object.entries(v).map(([k,n])=>[k,Math.round(clamp(n))]));
}
export const KNOWN=55,HOLD=3;
export const setAim=(s,id)=>{if(id&&!IDENTITIES[id])throw new Error('No such image.');if(!on(s))throw new Error('Get dressed first.');book(s).aim=id?{id,since:s.month}:null;};

// ---------- fashion week ----------
export const WEEKS={1:'winter',8:'fall'};
export const weekOn=s=>WEEKS[s.month%12]?`${s.month}`:null;
export function weekBlocked(s){
  if(!weekOn(s))return 'It\'s in February and September.';if(!on(s))return 'Sort out something to wear first.';if(see(s).week===s.month)return 'You were there.';
  if(s.fans<1e5&&!(s.fans>=1e4&&prestige(s)>=35))return 'By invitation. They ask people with 100,000 fans, or 10,000 and a look people know.';
  return C.blocked(s,'fashionweek');
}
export function attend(s){
  const why=weekBlocked(s);if(why)throw new Error(why);C.spend(s,'fashionweek');const f=book(s);f.week=s.month;const a=appear(s,'awards'),k=a.score/10;
  bump(s,{influence:2+6*k,original:2*k});Img.shift(s,{industry:r1(1+2*k),mainstream:r1(3*k)},{why:'Seen at fashion week.'});if(a.score>=6.5||a.score<2.5)cover(s,'awards',a);
  C.addLog(s,`Fashion week: ${a.word}${a.why.length?` (${a.why.join(', ')})`:''}.`,a.score>=4.5?'good':'info');return a;
}
const bump=(s,d)=>{const m=book(s).metrics;for(const [k,n]of Object.entries(d))m[k]=r1(clamp(m[k]+n));};
function cover(s,occasion,a){const o=see(s).seen[0]?.outfit??W.outfit(s,occasion),x=W.item((o.chain&&!W.covers(o)?o.chain:o.top).id);Press.event(s,'outfit',{good:a.score>=4.5,piece:x.name.toLowerCase(),where:{performance:'on stage',media:'to an interview',awards:'to fashion week',business:'to a meeting'}[occasion]??'out'});}

// ---------- things that happen ----------
// Each at most once every year and a half, three months apart. ask: you answer it on the Image page; the first answer stands if you never do.
const EVENTS={
  image:{when:s=>{const f=see(s),v=scores(s),id=Object.keys(v).filter(k=>k!==f.identity?.id&&k!==f.aim?.id).sort((a,b)=>v[b]-v[a])[0];return f.months>=6&&!f.aim&&v[id]>=35?{id}:null;},
    title:()=>'Nia Laurent has an idea',text:(s,d)=>`“I keep looking at your pictures. You're one step from being ${/^[aeiou]/i.test(IDENTITIES[d.id].label)?'an':'a'} ${IDENTITIES[d.id].label.toLowerCase()}. Let's take it.”`,
    options:{stay:['Stay the way I am','Your signature gets stronger.'],go:['Let\'s do it','Aim for it. If you get there, people will talk about the change.']},
    act:(s,d,o)=>{if(o==='go'){setAim(s,d.id);return `You're aiming for ${IDENTITIES[d.id].label.toLowerCase()}.`;}bump(s,{signature:4});return 'You know who you are.';}},
  copied:{when:s=>{const f=see(s),g=signature(s);return g&&g.months>=8&&f.metrics.influence>=45&&(s.fans>=5e4||s.fans>=1e4&&s.respect>=70)&&!(f.trend?.until>s.month)?{item:g.item.id}:null;},
    title:(s,d)=>`People are copying your ${W.item(d.item).name.toLowerCase()}`,text:(s,d)=>isOld(s,W.item(d.item))?'Kids are digging through their parents\' closets for one. You brought it back.':'It turned up in the crowd first. Now it\'s in shop windows.',
    go:(s,d)=>{const f=book(s);f.trend={item:d.item,from:s.month,until:s.month+12};f.starts++;bump(s,{influence:8,signature:5});Img.shift(s,{mainstream:2},{why:'You started a trend.'});}},
  covered:{when:s=>{const x=see(s).seen.find(x=>x.month>=s.month-1&&(x.score>=6.5||x.score<2.5));return x&&s.fans>=1e4?{occasion:x.occasion,score:x.score}:null;},
    title:(s,d)=>d.score>=4.5?'They wrote about your clothes':'They wrote about your clothes, unkindly',text:(s,d)=>d.score>=4.5?'A whole column, and barely a word on the music.':'It wasn\'t dressed for the occasion, they say. A column about nothing else.',
    go:(s,d)=>{const good=d.score>=4.5;Press.event(s,'outfit',{good,piece:W.item(W.outfit(s,d.occasion).top.id).name.toLowerCase(),where:{performance:'on stage',media:'to an interview',business:'to a meeting',awards:'to fashion week'}[d.occasion]??'out'});bump(s,{influence:good?4:1});Img.shift(s,{sentiment:good?1:-1});}},
  rival:{when:s=>{const id=Object.entries(s.rivals?.rel??{}).filter(([k,x])=>x.status!=='ally'&&x.intensity>=20&&rival(k)).sort((a,b)=>b[1].intensity-a[1].intensity)[0]?.[0];return id?{who:id}:null;},
    title:(s,d)=>`${rival(d.who).name} had something to say about your clothes`,text:(s)=>`“Somebody tell them the ${W.item(W.outfit(s,'performance').top.id).name.toLowerCase()} isn't working.”`,
    options:{laugh:['Laugh it off','The public likes you a little more.'],answer:['Answer back','Street credibility, and some controversy.'],again:['Wear it again','It becomes more yours.']},
    act:(s,d,o)=>{if(o==='answer'){Img.shift(s,{street:2,controversy:5},{kind:'fashion',why:`Traded words with ${rival(d.who).name} about clothes.`});return 'You said it better than they did.';}if(o==='again'){bump(s,{signature:6,original:3});return 'You wore it all week.';}Img.shift(s,{sentiment:2});return 'You laughed, and so did everybody else.';}},
  comeback:{when:s=>{const y=year(s),r=roll(s,`back:${s.month}`),l=W.ITEMS.filter(x=>x.price&&W.owns(s,x.id)&&x.to+W.VINTAGE<=y);return l.length?{item:pick(l,r).id}:null;},
    title:(s,d)=>`Your ${W.item(d.item).name.toLowerCase()} is back in fashion`,text:(s,d)=>`It left the shops in ${W.item(d.item).to}. You never threw yours out.`,go:(s,d)=>{book(s).back={item:d.item,until:s.month+12};bump(s,{culture:5});}},
  shoe:{when:s=>open(s,'shoe')&&s.fans>=2.5e5&&prestige(s)>=50?{}:null,title:()=>'Stride Athletics wants to make a shoe with you',text:()=>'“Not our shoe with your face on the box. Yours. Your colors, your name on the tongue.”',
    options:{no:['Not for me','They\'ll find somebody.'],yes:['Make the shoe',(s)=>`${usd(upfront(s,'shoe'))} now, then a share of the sales for ${RUN} months. More if you wear it.`]},act:(s,d,o)=>o==='yes'?`${usd(collab(s,'shoe'))} for you, and the first pair is in your wardrobe.`:'They thanked you and hung up.'},
  capsule:{when:s=>open(s,'capsule')&&s.fans>=5e5&&prestige(s)>=60&&(see(s).metrics.luxury>=45||see(s).metrics.original>=45)?{}:null,title:()=>'Maison Verrin asks you to design with them',text:()=>'“Eleven pieces. Our workroom, your eye.” Elena Marchetti wrote it by hand.',
    options:{no:['Not now','They\'ll wait for another season.'],yes:['Design it',(s)=>`2 actions, 15 energy. ${usd(upfront(s,'capsule'))} now, then a share of the sales for ${RUN} months.`]},why:(s,o)=>o==='yes'?C.blocked(s,'design'):null,act:(s,d,o)=>o==='yes'?`${usd(collab(s,'capsule'))} for you, and one jacket to keep.`:'Elena understands. She says so twice.'},
  conflict:{when:s=>{const d=(s.sponsors?.deals??[]).find(d=>d.exclusive&&d.caught>=s.month-1);return d?{deal:d.id,item:d.other}:null;},title:(s,d)=>`${Spon.sponsor(d.deal).name} wants a word about your ${W.item(d.item).name.toLowerCase()}`,text:()=>'“We pay so that people see you in ours. Somebody else got that picture for nothing.”',
    options:{sorry:['It won\'t happen again','They calm down. They\'ll be watching.'],stand:['I wear what I like','The street likes it. They don\'t.'],drop:['Then let\'s not be exclusive','A fifth less money, and you wear what you want.']},
    act:(s,d,o)=>{const x=(s.sponsors?.deals??[]).find(x=>x.id===d.deal);if(!x)return 'The deal is over anyway.';if(o==='sorry'){x.mood=clamp(x.mood+14);return 'They\'re satisfied, for now.';}if(o==='drop'){x.exclusive=false;x.rate/=Spon.EXCLUSIVE;x.mood=clamp(x.mood+5);return 'They crossed out the line and changed the number.';}x.mood=clamp(x.mood-15);Img.shift(s,{street:2});bump(s,{original:3});return 'You said it to their face.';}},
  era:{when:s=>{const f=see(s),n={};let all=0;for(const [id,m]of Object.entries(f.worn)){const x=W.item(id);if(!x?.price)continue;const e=MUSICAL_ERAS.find(e=>x.from>=e.from&&x.from<=(e.to??9999));n[e.id]=(n[e.id]??0)+m;all+=m;}const [id,m]=Object.entries(n).sort((a,b)=>b[1]-a[1])[0]??[];return s.month>=36&&f.months>=18&&all>=40&&m/all>=.6?{era:id}:null;},
    title:(s,d)=>`You are the ${eraWords(d.era)} to a lot of people`,text:()=>'When somebody pictures those years, they picture what you had on.',go:s=>{bump(s,{culture:6,signature:6});Img.shift(s,{sentiment:1});}}
};
const eraWords=id=>{const e=MUSICAL_ERAS.find(e=>e.id===id);return e.to?`${e.from===1984?'1980s':e.from===1990?'1990s':e.from===2000?'2000s':`years from ${e.from} to ${e.to}`}`:'2020s';};
export const GAP=3,AGAIN=18,WAIT=2;
const present=(s,e)=>{const K=EVENTS[e.kind];return {...e,title:K.title(s,e.d),text:K.text(s,e.d),options:Object.entries(K.options??{}).map(([id,[label,detail]])=>({id,label,detail:typeof detail==='function'?detail(s):detail,why:K.why?.(s,id)??null})),left:e.month+WAIT-s.month};};
export const ask=s=>see(s).ask?present(s,see(s).ask):null;
export function answer(s,id){
  const f=book(s),e=f.ask;if(!e)throw new Error('Nobody\'s asking.');const K=EVENTS[e.kind];if(!K.options[id])throw new Error('Pick one of the answers.');{const why=K.why?.(s,id);if(why)throw new Error(why);}
  const t=present(s,e).title,said=K.act(s,e.d,id);f.ask=null;f.past.unshift({kind:e.kind,month:s.month,title:t,said});f.past.length=Math.min(f.past.length,12);return said;
}
function happen(s){
  const f=book(s);if(f.ask){if(s.month>=f.ask.month+WAIT)answer(s,Object.keys(EVENTS[f.ask.kind].options)[0]);return;}
  if(s.month-(f.lastEvent??-99)<GAP)return;const r=roll(s,`event:${s.month}`);if(r()>.45)return;
  const able=Object.entries(EVENTS).filter(([k])=>s.month-(f.told?.[k]??-99)>=AGAIN).map(([k,K])=>[k,K.when(s)]).filter(([,d])=>d);if(!able.length)return;
  const [kind,d]=pick(able,r),e={kind,d,month:s.month};f.lastEvent=s.month;(f.told??={})[kind]=s.month;
  if(EVENTS[kind].options){f.ask=e;return;}
  const x=present(s,e);EVENTS[kind].go(s,d);f.past.unshift({kind,month:s.month,title:x.title,said:x.text});f.past.length=Math.min(f.past.length,12);C.addLog(s,`${x.title}. ${x.text}`,kind==='covered'&&d.score<4.5?'bad':'good');
}

// ---------- the month ----------
export function monthly(s){
  if(!on(s))return null;const f=book(s),seen=f.seen.filter(x=>x.month===s.month-1).map(x=>x.outfit);
  for(const id of new Set([W.outfit(s),...seen].flatMap(parts).map(x=>x.id)))f.worn[id]=(f.worn[id]??0)+1;f.months++;
  // The month that just ended is what counts.
  const {to}=targets({...s,month:s.month-1});for(const k of Object.keys(METRICS))f.metrics[k]=r1(f.metrics[k]+(to[k]-f.metrics[k])*.16);
  if(prestige(s)>=80)f.icon=(f.icon??0)+1;
  const v=scores(s),top=Object.keys(v).sort((a,b)=>v[b]-v[a]||(a===f.identity?.id?-1:1))[0],cur=f.identity;
  if(v[top]>=KNOWN&&top!==cur?.id&&(!cur||v[top]>=v[cur.id]+4)){f.lead=f.lead?.id===top?{id:top,months:f.lead.months+1}:{id:top,months:1};
    if(f.lead.months>=HOLD){f.identity={id:top,since:s.month,chosen:!!cur&&f.aim?.id===top};f.lead=null;const I=IDENTITIES[top];
      if(cur&&f.aim?.id===top){f.reinventions++;Img.shift(s,{sentiment:3,mainstream:2},{why:`A new image: ${I.label.toLowerCase()}.`});s.hype=clamp(s.hype+3);C.addLog(s,`You changed how people see you: ${I.label.toLowerCase()}. ${I.line}`,'good');}
      else C.addLog(s,`People have a word for how you dress: ${I.label.toLowerCase()}. ${I.line}`,'good');
      if(f.aim?.id===top)f.aim=null;}
  }else f.lead=null;
  // Being known for something moves how people see you, a little each month, up to a point.
  if(f.identity&&v[f.identity.id]>=KNOWN-10){const img=Img.ensure(s),d={};for(const [k,n]of Object.entries(IDENTITIES[f.identity.id].moves))if(img[k]<(k==='sentiment'?25:75))d[k]=n;if(Object.keys(d).length)Img.shift(s,d);}
  if(f.trend&&f.trend.until<=s.month)f.trend=null;collabMonth(s,f);happen(s);return f;
}
export function view(s){
  const f=see(s),v=scores(s),order=Object.keys(v).sort((a,b)=>v[b]-v[a]),p=prestige(s);
  return {on:on(s),months:f.months,metrics:Object.entries(METRICS).map(([id,[label,how]])=>({id,label,how,value:Math.round(f.metrics[id])})),identity:f.identity?{...IDENTITIES[f.identity.id],...f.identity}:null,aim:f.aim?{...IDENTITIES[f.aim.id],...f.aim,score:v[f.aim.id]}:null,
    near:order.filter(id=>id!==f.identity?.id).slice(0,3).map(id=>({id,score:v[id],...IDENTITIES[id]})),prestige:p,word:standingWord(p),signature:signature(s),seen:f.seen.slice(0,4),past:f.past.slice(0,5),trends:trends(s),tastes:tastes(s),starts:f.starts,ask:ask(s),collabs:(f.collabs??[]).filter(x=>x.ends>=s.month).map(x=>({...x,item:W.item(COLLABS[x.kind].item),left:x.ends-s.month}))};
}
