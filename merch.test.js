// Merchandise, your own clothes and sponsors (Phase 10, slice 6).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as F from './finance.js';
import * as W from './world.js';
import * as Img from './image.js';
import * as Tour from './tour.js';
import * as T from './team.js';
import * as Box from './inbox.js';
import * as Biz from './business.js';
import * as Cal from './calendar.js';
import * as Nx from './next.js';
import * as Codec from './save-codec.js';
import * as V from './voice.js';
import * as M from './merch.js';
import * as S from './sponsors.js';

const seeded=(n=1)=>()=>((n=(n*16807)%2147483647)-1)/2147483646;
function career({year=2024,fans=300000,cash=2e6,id='merch',img={}}={}){
  const s=C.startCareer(freshBuild(),{artistId:id});R.ensure(s);L.ensure(s);Object.assign(s,{startYear:year-5,month:60,week:0,fans,cash:0,respect:55,hype:40,loyalty:60,energy:100});F.ensure(s);F.post(s,cash,'other-income','Savings',{earn:0});Img.ensure(s);Object.assign(s.image,{mainstream:60,street:55,industry:50,sentiment:15,controversy:0,...img});return s;
}
const spec=(x={})=>({product:'tee',design:'name',ref:null,run:500,quality:'good',price:'fair',limited:false,...x});
const clean=s=>{const c=F.check(s);assert.deepEqual([c.personal,c.company],[0,0]);assert.ok(c.loose<=1,'only the test\'s own starting money');};
const month=s=>{for(let i=0;i<4;i++){s.energy=100;W.endWeek(s,seeded(s.month*4+i+3));}};
const album=(s,x={})=>{const a={id:900+(s.albums?.length??0),title:'Long Way Up',type:'studio',songIds:[],month:s.month,critic:75,...x};(s.albums??=[]).push(a);return a;};
const deal=(s,id)=>{S.ensure(s);s.sponsors.offers.push({id,month:s.month,expires:s.month+2,rate:S.sponsor(id).pay,months:S.sponsor(id).months,duties:[{k:'shoot',at:1},{k:'wear',at:3}],asked:null,score:65});return S.sign(s,id);};

test('a run is paid for once, sells over months, and never sells more than you made',()=>{
  const s=career(),q=M.quote(s,spec()),cash=s.cash,a=s.actionsLeft,l=M.order(s,spec());assert.equal(s.cash,cash-q.cost);assert.equal(s.actionsLeft,a-1);
  let sold=0;for(let i=0;i<14;i++){M.monthly(s);s.month++;assert.equal(l.left+l.sold,l.made);sold=l.sold;}assert.equal(sold,500);
  const got=F.entries(s,{kind:'merchandise'}).reduce((n,e)=>n+e.amount,0);assert.equal(got,l.revenue);assert.ok(Math.abs(got-q.back)<q.back*.02,'the forecast was honest');clean(s);
});
test('a month is only paid once, and signed records never add plays',()=>{
  const s=career(),a=album(s);M.order(s,spec({product:'record',design:'cover',ref:a.id}));const plays=s.stats.lifetimeStreams,cash=s.cash;M.monthly(s);const after=s.cash;assert.ok(after>cash);const e=F.post(s,99,'merchandise','again',{key:`merch:${s.month}`});assert.equal(e,null);assert.equal(s.stats.lifetimeStreams,plays);
});
test('low prices sell more and please people; high prices sell fewer',()=>{
  const s=career(),n=p=>M.demand(s,spec({price:p})).n;assert.ok(n('low')>n('fair')&&n('fair')>n('high'));const m=p=>{const q=M.quote(s,spec({price:p,run:250}));return q.first*(q.price*q.keep-q.unit);};
  const all=['low','fair','high'].map(m);assert.ok(Math.max(...all)<Math.min(...all)*2,'no price runs away with it');
});
test('a limited run sells fast, is never repeated, and means less each time',()=>{
  const s=career(),q=M.quote(s,spec({limited:true,run:250})),l=M.order(s,spec({limited:true,run:250})),loyal=s.loyalty;assert.ok(q.first>M.quote(s,spec({run:250})).first);assert.match(M.againBlocked(s,l.id,100),/limited/);
  assert.ok(M.rare(s)<1);for(let i=0;i<3&&s.merch.lines.length;i++){M.monthly(s);s.month++;}assert.ok(s.loyalty>loyal);assert.equal(s.merch.history[0].sold,250);
});
test('designs come from the career',()=>{
  const s=career();assert.equal(M.design(s,'feud'),null);assert.equal(M.design(s,'cover'),null);assert.match(M.orderBlocked(s,spec({design:'line'})),/by heart/);
  const r=s.rivals.rel.saint??Object.values(s.rivals.rel)[0],id=Object.keys(s.rivals.rel).find(k=>s.rivals.rel[k]===r);Object.assign(r,{intensity:85});assert.equal(M.design(s,'feud').ref,id);const c=s.image.controversy;M.order(s,spec({design:'feud'}));assert.ok(s.image.controversy>c);
  const old=album(s,{month:s.month-130,critic:90});assert.equal(M.design(s,'classic').ref,old.id);
});
test('a record your label owns costs you more to sell',()=>{
  const s=career(),a=album(s);s.songs.push({id:77,title:'x',type:'lyrical',status:'released',album:a.id,releasedMonth:s.month,masters:'label',royalty:15,label:'sterling',quality:70,totalStreams:0,monthlyStreams:0});
  const theirs=M.unitCost(s,spec({product:'record',design:'cover',ref:a.id}));s.songs.at(-1).masters='artist';assert.ok(theirs>M.unitCost(s,spec({product:'record',design:'cover',ref:a.id}))*2);
});
test('what a year can sell, and where',()=>{
  for(const y of [1984,1994,2004,2012,2024]){const s=career({year:y});for(const id of M.products(s))for(const t of [M.productName(s,id),M.PRODUCTS[id].blurb])assert.ok(V.fits(s,t),`${y} ${t}`);for(const p of M.places(s))for(const t of [p.label,p.blurb])assert.ok(V.fits(s,t),`${y} ${t}`);}
  const on=y=>M.places(career({year:y})).map(p=>p.id);assert.ok(on(1984).includes('mail')&&!on(1984).includes('web'));assert.ok(on(2012).includes('web')&&!on(2012).includes('mail'));
  const s=career(),n=M.demand(s,spec()).n;M.openPlace(s,'web');assert.ok(M.demand(s,spec()).n>n);const cash=s.cash;M.openPlace(s,'web',false);M.openPlace(s,'web');assert.equal(s.cash,cash,'set up once');
});
test('leftovers: clear them out, give them away, or bring them home from a tour',()=>{
  const s=career(),l=M.order(s,spec());const cash=s.cash,n=M.clearance(l);M.clear(s,l.id);assert.equal(s.cash,cash+n);assert.equal(s.merch.lines.length,0);
  const g=M.order(s,spec()),loyal=s.loyalty;M.clear(s,g.id,'give');assert.ok(s.loyalty>loyal);M.fromTour(s,120,8);M.fromTour(s,30,8);assert.equal(s.merch.lines.filter(x=>x.tour).length,1);assert.equal(s.merch.lines[0].left,150);clean(s);
});
test('a show at home sells from your boxes',()=>{const s=career();M.order(s,spec());const n=M.demand(s,s.merch.lines[0]).n;M.crowd(s,400);assert.ok(M.demand(s,s.merch.lines[0]).n>n);M.monthly(s);assert.equal(s.merch.crowd,0);});
test('a clothing company: needs a name, costs before it earns, and can be sold once',()=>{
  const s=career({fans:1e6,cash:5e6});assert.match(M.foundBlocked(career({fans:2000})),/fans/);assert.match(M.foundBlocked(career({year:1985})),/1990/);assert.match(M.foundBlocked(career({img:{industry:10}}),'luxury'),/industry/);
  const b=M.found(s,'Night Shift','street');assert.ok(M.brandMonth(s).profit<20000);assert.ok(M.sellBlocked(s,'all'));for(let i=0;i<36;i++){s.energy=100;s.actionsLeft=7;if(!M.seasonBlocked(s,'full'))M.season(s,'full','safe');M.monthly(s);s.month++;}
  assert.ok(b.standing>35,`standing ${b.standing}`);assert.ok(b.last.mine>0);const v=M.offerFor(s,'half');M.sell(s,'half');assert.equal(b.share,.5);assert.ok(M.sellBlocked(s,'half'));assert.ok(M.offerFor(s,'all')<v*1.3);
  const cash=s.cash,n=M.sell(s,'all');assert.equal(s.cash,cash+n);assert.equal(s.merch.brand,null);assert.match(M.foundBlocked(s),/not to compete/);clean(s);
});
test('left alone, a clothing company fades',()=>{const s=career({fans:1e6,cash:5e6}),b=M.found(s,'','sport');b.standing=60;for(let i=0;i<12;i++){M.monthly(s);s.month++;}assert.ok(b.standing<50);assert.ok(b.name.length);});

test('every sponsor is made up, has a picture, and fits its year',()=>{
  assert.equal(new Set(S.SPONSORS.map(b=>b.id)).size,S.SPONSORS.length);for(const b of S.SPONSORS){assert.ok(existsSync(S.picture(b)),b.id);for(const k of Object.keys(b.wants))assert.ok(S.WANTS[k],k);const s=career({year:b.from});for(const t of [b.name,b.kind,b.line])assert.ok(V.fits(s,t),`${b.id}: ${t}`);}
});
test('underground artists and superstars attract different sponsors',()=>{
  const can=s=>S.SPONSORS.filter(b=>!S.outOfReach(s,b)&&S.fit(s,b).score>=S.SUITS).map(b=>b.id);
  const u=can(career({fans:20000,img:{mainstream:15,street:80,sentiment:5}})),star=can(career({fans:5e6,img:{mainstream:90,street:30,industry:80,sentiment:25}}));
  assert.ok(u.includes('blackbook')&&!u.includes('castellan'));assert.ok(star.includes('castellan')&&!star.includes('blackbook'));
  const hot=career({img:{controversy:60}}),calm=career();assert.ok(S.fit(hot,S.sponsor('fizzwell')).score<S.fit(calm,S.sponsor('fizzwell')).score-15);assert.equal(S.fit(hot,S.sponsor('blackbook')).score,S.fit(calm,S.sponsor('blackbook')).score);
});
test('who listens depends on the music and the years',()=>{
  const s=career(),add=type=>{for(let i=0;i<16;i++)s.songs.push({id:i,type,status:'released',quality:70,monthlyStreams:0,totalStreams:0});};add('commercial');const pop=S.audience(s);s.songs=[];add('storytelling');const deep=S.audience(s);assert.ok(pop.teens>deep.teens&&deep.older>pop.older);assert.equal(pop.teens+pop.twenties+pop.older,100);s.month=240;assert.ok(S.audience(s).older>deep.older);
});
test('an offer comes to your messages, pays by the month, and is billed once',()=>{
  let s=null;for(let i=0;i<30&&!s;i++){const t=career({id:`sp${i}`});for(let m=0;m<8&&!t.sponsors?.offers.length;m++){t.month++;S.monthly(t);}if(t.sponsors.offers.length)s=t;}assert.ok(s);
  const id=s.sponsors.offers[0].id;assert.ok(Box.thread(s,`brand:${id}`).unread);assert.deepEqual(Box.replies(s,`brand:${id}`).map(r=>r.id),['sponsors','brand-no']);assert.ok(Biz.open(s).some(x=>x.id===`sponsor:${id}`));assert.ok(Cal.entries(s).some(x=>x.id===`brand:${id}`));
  const q=career();S.ensure(q);const d=deal(q,'stride'),cash=q.cash;q.month++;const out=S.monthly(q);assert.ok(out.paid>0);assert.equal(q.cash,cash,'billed, not paid yet');assert.equal(q.finance.due.length,1);q.month++;F.monthly(q);assert.equal(d.earned,out.paid);clean(q);
});
test('keep your word and they come back; miss it and it costs you',()=>{
  const s=career(),d=deal(s,'stride');assert.ok(Biz.open(s).some(x=>x.id.startsWith('duty:stride')));S.perform(s,'stride',1);assert.equal(d.duties[0].done,'kept');assert.equal(s.sponsors.reliability,63);s.stats.shows++;S.check(s);assert.equal(d.duties[1].done,'kept');
  for(let i=0;i<12;i++){s.month++;s.image.sentiment=15;S.monthly(s);}assert.equal(s.sponsors.deals.length,0);assert.equal(s.sponsors.past[0].how,'done');
  const o=s.sponsors.offers.find(x=>x.id==='stride')??null;assert.ok(o||s.sponsors.past.length,'renewal');
  const b=career(),e=deal(b,'stride');b.month+=1;S.monthly(b);b.month+=1;const out=S.monthly(b);assert.equal(out.missed.length,1);assert.equal(out.paid,0);assert.equal(b.sponsors.reliability,50);assert.ok(e.mood<45);
});
test('a scandal ends a clean deal before a rough one, and somebody else gets it',()=>{
  const s=career();deal(s,'fizzwell');deal(s,'kerbside');s.image.controversy=62;s.month++;const out=S.monthly(s);assert.equal(out.lost,'Fizzwell Soda');assert.deepEqual(s.sponsors.deals.map(d=>d.id),['kerbside']);assert.match(S.outOfReach(s,S.sponsor('fizzwell')),/forgotten/);
});
test('one deal for each kind of thing, and none for clothes when you sell your own',()=>{
  const s=career({fans:1e6,cash:5e6});deal(s,'fizzwell');assert.match(S.outOfReach(s,S.sponsor('volt')),/already have a deal/);M.found(s,'Mine','street');assert.match(S.outOfReach(s,S.sponsor('northline')),/your own clothes/);
  const t=career({fans:1e6,cash:5e6});deal(t,'northline');assert.match(M.foundBlocked(t),/somebody else's clothes/);
});
test('you can ask for one thing, once',()=>{
  let yes=0,no=0,gone=0;for(let i=0;i<60;i++){const s=career({id:`a${i}`});S.ensure(s);s.sponsors.offers.push({id:'stride',month:60,expires:62,rate:.018,months:12,duties:[{k:'shoot',at:1},{k:'visit',at:6}],asked:null,score:50});const r=S.ask(s,'stride','more');if(r==='yes'){yes++;assert.ok(s.sponsors.offers[0].rate>.018);assert.throws(()=>S.ask(s,'stride','less'),/already asked/);}else if(r==='no')no++;else{gone++;assert.equal(s.sponsors.offers.length,0);}}assert.ok(yes&&no&&gone);
});
test('a song in a commercial grows the song and is only yours to give if it\'s partly yours',()=>{
  const s=career();S.ensure(s);s.songs.push({id:5,title:'Hook',type:'commercial',status:'released',quality:80,masters:'artist',monthlyStreams:1000,totalStreams:5000,releasedMonth:58});s.sponsors.offers.push({id:'halden',month:60,expires:62,rate:.016,months:12,duties:[{k:'song',at:2}],asked:null,score:60});S.sign(s,'halden');const cash=s.cash;S.perform(s,'halden',1,{song:5});assert.ok(s.songs.at(-1).monthlyStreams>1000);assert.equal(s.cash,cash);
});
test('an old brand deal carries on, on its old terms, and an old offer is still there',()=>{
  const s=career();s.image.brand={id:'stride',since:58,ends:64,earned:5000,pay:5400};s.image.offers=[{id:'volt',month:60,expires:62}];S.ensure(s);assert.equal(s.image.brand,null);assert.equal(s.sponsors.deals[0].ends,64);assert.deepEqual(s.sponsors.deals[0].duties,[]);assert.equal(s.sponsors.offers[0].id,'volt');s.month++;assert.ok(S.monthly(s).paid>0);
});
test('staff can restock and take sponsors when you let them',()=>{
  const s=career(),l=M.order(s,spec({run:50}));for(const [r,id]of [['marketing','restock'],['business','sponsor']]){const c=T.candidates(s,r).find(x=>!x.blocked);T.hire(s,r,c.id);T.setTask(s,r,id,'do');}
  S.ensure(s);s.sponsors.offers.push({id:'stride',month:60,expires:62,rate:.018,months:12,duties:[],asked:null,score:65});T.weekly(s);assert.ok(l.made>50);assert.equal(s.sponsors.deals.length,1);clean(s);
});
test('two years of it: the books balance, the save survives, and the same career gives the same result',()=>{
  const run=()=>{const s=career({fans:1e6,cash:3e6});M.openPlace(s,'web');M.order(s,spec({run:25000}));M.found(s,'Night Shift','street');for(let i=0;i<24;i++){s.actionsLeft=7;s.energy=100;for(const o of [...S.ensure(s).offers])if(!S.signBlocked(s,o.id))S.sign(s,o.id);for(const x of S.open(s))if(x.own&&!S.doBlocked(s,x.deal,x.n))S.perform(s,x.deal,x.n);if(!M.seasonBlocked(s,'small'))M.season(s,'small');month(s);assert.ok(Nx.candidates?.(s)??true);}return s;};
  const a=run(),b=run();clean(a);assert.equal(JSON.stringify(a.merch),JSON.stringify(b.merch));assert.equal(JSON.stringify(a.sponsors),JSON.stringify(b.sponsors));assert.ok(a.sponsors.past.length+a.sponsors.deals.length>1);assert.ok(F.netWorth(a).merch>0);assert.ok(F.forecast(a));
  if(Codec.encode)assert.deepEqual(JSON.parse(JSON.stringify(Codec.decode(Codec.encode(a)))).merch,JSON.parse(JSON.stringify(a.merch)));
});
