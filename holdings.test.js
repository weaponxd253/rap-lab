// What you own besides your own music (Phase 10, slice 8).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as F from './finance.js';
import * as Biz from './business.js';
import * as Cal from './calendar.js';
import * as Nx from './next.js';
import * as W from './world.js';
import * as Codec from './save-codec.js';
import * as Money from './money.js';
import * as Rt from './rights.js';
import * as House from './house.js';
import * as P from './imprint.js';
import * as H from './holdings.js';

const seeded=(n=1)=>()=>((n=(n*16807)%2147483647)-1)/2147483646;
function career({year=2010,cash=5e7,id='hold',fans=900000}={}){const s=C.startCareer(freshBuild(),{artistId:id});R.ensure(s);L.ensure(s);Object.assign(s,{startYear:year-5,month:60,week:0,fans,cash:0,respect:65,energy:100});F.ensure(s);F.post(s,cash,'other-income','Savings',{earn:0});return s;}
const fresh=s=>{s.actionsLeft=7;s.energy=100;},clean=s=>{const c=F.check(s);assert.deepEqual([c.personal,c.company],[0,0]);assert.ok(c.loose<=1);};
const month=(s,n=1)=>{for(let i=0;i<n;i++){H.monthly(s);s.month++;fresh(s);}};
// Looks through lists until one has what the test needs.
const find=(s,ok)=>{for(let i=0;i<60;i++){const x=H.refresh(s).find(ok);if(x)return x;s.artistId+='.';}throw new Error('Nothing like that came up');};
const get=(s,ok,share=1)=>{const x=find(s,ok);fresh(s);return H.buy(s,x.id,share);};
const song=(s,plays=4e6)=>{const x={id:s.nextSongId++,title:`Song ${s.nextSongId}`,type:'lyrical',pen:.7,quality:75,critic:78,status:'released',releasedMonth:20,launchStreams:plays/4,totalStreams:plays,monthlyStreams:plays/40,fanStreams:plays/40,discoveryStreams:0,decay:.7,breakout:false};s.songs.push(x);return x;};
const catalog=x=>x.type==='catalog'&&!x.rival;

test('nothing happens until there is money to put somewhere, and the game\'s own dice are never touched',()=>{
  const s=career({cash:900});assert.equal(H.open(s),false);assert.equal(H.monthly(s),null);assert.equal(s.holdings,undefined);
  const real=Math.random;Math.random=()=>{throw new Error('dice');};try{const t=career();H.refresh(t);H.buy(t,t.holdings.market.find(catalog).id);month(t,14);}finally{Math.random=real;}
});
test('the list is sized to what you have, stays put until it changes, and names nobody twice',()=>{
  const poor=career({cash:30000}),rich=career({cash:2e8});H.refresh(poor);H.refresh(rich);
  assert.ok(poor.holdings.market.some(x=>x.ask<=30000));assert.ok(Math.max(...rich.holdings.market.map(x=>x.ask??0))>1e6);
  const names=rich.holdings.market.map(x=>x.name);assert.equal(new Set(names).size,names.length);const before=JSON.stringify(rich.holdings.market);month(rich,2);assert.equal(JSON.stringify(rich.holdings.market),before);month(rich,3);assert.notEqual(JSON.stringify(rich.holdings.market),before);
});
test('music is cheap when nobody pays for it and dear when everybody does',()=>{
  const at=y=>H.climate(career({year:y})).n;assert.ok(at(2010)<at(1999)&&at(2010)<at(2021));assert.equal(H.climate(career({year:2009})).word,'Low');assert.ok(H.works(career({year:1999}),'recordings')>H.works(career({year:2013}),'recordings'));
  const swing=k=>H.works(career({year:1999}),k)/H.works(career({year:2013}),k);assert.ok(swing('songs')<swing('recordings'),'songs are steadier');
});
test('buying is money changing pockets; what it pays is income, once a month, to the dollar',()=>{
  const s=career(),cash=s.cash,earned=s.stats.earnings,worth=F.netWorth(s).total,x=get(s,catalog);
  assert.equal(s.cash,cash-x.paid);assert.equal(s.stats.earnings,earned);assert.ok(F.netWorth(s).total>worth-x.paid,'it still counts as yours');
  const before=s.cash;const n=H.monthly(s);assert.ok(n>0);assert.equal(s.cash,before+n);assert.equal(s.stats.earnings,earned+n);assert.equal(H.monthly(s),null,'never twice in a month');assert.equal(s.cash,before+n);clean(s);
});
test('a part of a catalog costs and pays that part, and leaves the decisions to somebody else',()=>{
  const s=career(),x=find(s,catalog),all=H.priceOf(x),o=H.buy(s,x.id,.25);assert.ok(Math.abs(o.paid-all/4)<=all*.05+500);assert.match(H.useBlocked(s,o.id),/half/);assert.match(H.reissueBlocked(s,o.id),/half/);
  assert.throws(()=>H.buy(s,x.id,.25),/off the market/);
});
test('checking the books finds what they left out, and the price comes down',()=>{
  for(const flaw of ['padded','claim']){const s=career(),x=find(s,y=>catalog(y)&&y.flaw===flaw),was=x.ask;assert.doesNotMatch(JSON.stringify(H.past(s,x)),/NaN/);const said=H.check(s,x.id);assert.match(said,flaw==='padded'?/one-time/:/theirs/);assert.ok(x.ask<was);assert.throws(()=>H.check(s,x.id),/Already/);}
  const s=career(),x=find(s,y=>catalog(y)&&!y.flaw),was=x.ask;assert.match(H.check(s,x.id),/Clean/);assert.equal(x.ask,was);clean(s);
});
test('you can ask for less once, and it can go either way',()=>{
  const seen=new Set();for(let i=0;i<40;i++){const s=career({id:`h${i}`}),x=H.refresh(s).find(catalog),was=x.ask,r=H.haggle(s,x.id,'lot');seen.add(r.result);if(r.result==='yes')assert.ok(x.ask<was*.85);if(r.result==='no'){assert.equal(x.ask,was);assert.throws(()=>H.haggle(s,x.id,'little'),/last price/);}if(r.result==='gone')assert.throws(()=>H.buy(s,x.id),/off the market/);}
  assert.deepEqual([...seen].sort(),['gone','no','yes']);
});
test('selling brings back what you paid, and only the rest is a gain; there is no money in buying and selling at once',()=>{
  const s=career();for(let i=0;i<12;i++){const x=get(s,y=>catalog(y)||y.type==='studio'),had=s.cash,earned=s.stats.earnings,r=H.sell(s,x.id);assert.equal(s.cash,had+r.price);assert.equal(s.stats.earnings-earned,Math.max(0,r.gain));assert.ok(r.price<=x.paid*1.05,`${r.price} for ${x.paid}`);}
  assert.ok(s.holdings.gained<0);clean(s);
  const x=get(s,catalog);const had=s.cash,earned=s.stats.earnings;H.sell(s,x.id,x.paid*3);assert.equal(s.stats.earnings-earned,x.paid*2);assert.equal(s.cash-had,x.paid*3);clean(s);
});
test('letting it be used pays once a year, and a commercial wears it out',()=>{
  const s=career(),x=get(s,catalog),t=x.trend,n=H.use(s,x.id,'ad');assert.ok(n>0&&x.trend<t);assert.match(H.useBlocked(s,x.id),/this year/);month(s,12);assert.equal(H.useBlocked(s,x.id),null);clean(s);
});
test('a claim nobody mentioned turns up later, with real choices; saying nothing costs a quarter',()=>{
  const make=()=>{const s=career(),x=get(s,y=>catalog(y)&&y.flaw==='claim');for(let i=0;i<200&&!s.holdings.asks.some(a=>a.kind==='claim');i++){s.holdings.asks=[];month(s);}s.holdings.asks=s.holdings.asks.filter(a=>a.kind==='claim');assert.ok(s.holdings.asks.length);return {s,x};};
  let {s,x}=make();const a=H.asks(s)[0],base=x.base;assert.equal(a.options.length,3);H.answer(s,a.id,'share');assert.ok(Math.abs(x.base-base*.9)<1);assert.equal(H.asks(s).length,0);assert.equal(x.flaw,null);
  ({s,x}=make());const was=x.base;month(s,3);assert.ok(x.base<was*.8);clean(s);
});
test('owning a rival\'s records changes things between you, and they want them back',()=>{
  const setup=()=>{const s=career({cash:2e8});for(const q of Object.values(s.rivals.cast))q.fans=6e5;const x=find(s,y=>y.rival),rel=R.relation(s,x.rival),was=rel.mutual;fresh(s);const o=H.buy(s,x.id);assert.ok(rel.mutual<was);assert.ok(s.rivals.cast[x.rival]);
    for(let i=0;i<80&&!s.holdings.asks.some(a=>a.kind==='back');i++)month(s);return {s,x:o,rel,a:H.asks(s).find(a=>a.kind==='back')};};
  let {s,x,rel,a}=setup();assert.equal(a.options.length,3);let m=rel.mutual,r=s.respect;H.answer(s,a.id,'half');assert.equal(x.share,.5);assert.ok(rel.mutual>m&&s.respect>=r);
  ({s,x,rel,a}=setup());H.answer(s,a.id,'sell');assert.equal(H.get(s,x.id),null);clean(s);({s,x,rel,a}=setup());m=rel.intensity;H.answer(s,a.id,'no');assert.ok(rel.intensity>m);
});
test('a label you squeeze pays more now and loses its founder; one you let grow is worth more later',()=>{
  const run=k=>{const s=career({year:2014}),x=get(s,y=>y.type==='label');H.setPolicy(s,x.id,k);const first=H.monthly(s);s.month++;let left=false;for(let i=0;i<47;i++){H.monthly(s);s.month++;left||=s.holdings.asks.some(a=>a.kind==='founder');s.holdings.asks=s.holdings.asks.filter(a=>a.kind==='founder');}return {first,left,base:x.base};};
  const sq=run('squeeze'),gr=run('grow');assert.ok(sq.first>gr.first);assert.ok(sq.left&&!gr.left);assert.ok(gr.base>sq.base*1.4);
  const s=career(),x=get(s,y=>y.type==='label',.3);assert.throws(()=>H.setPolicy(s,x.id,'grow'),/They decide/);
});
test('a label you own can become part of yours, with its artists and its records',()=>{
  const s=career({year:2016}),x=get(s,y=>y.type==='label');assert.match(H.foldBlocked(s,x.id),/label of your own/);P.found(s,'Crownside Records',seeded(4));F.putIn(s,1e6);House.ensure(s).level=3;s.month+=7;fresh(s);assert.equal(H.foldBlocked(s,x.id),null);
  const n=s.imprint.roster.length,came=H.fold(s,x.id);assert.equal(s.imprint.roster.length,n+came.length);assert.ok(came.length);assert.equal(H.get(s,x.id),null);const old=s.holdings.owned.find(y=>y.name===x.name);assert.equal(old.type,'catalog');assert.equal(old.paid,x.paid,'what you paid moves with the records');clean(s);
});
test('your own studio makes sessions cheaper, or free, and opens the best room',()=>{
  const s=career({cash:4e7,fans:1000});s.respect=5;const full=C.roomCost(s,'pro');C.write(s,'lyrical',seeded(2));fresh(s);const id=s.songs.at(-1).id;assert.match(C.roomBlocked(s,id,'elite')??'',/books stars/);const x=get(s,y=>y.type==='studio'&&y.grade==='elite');assert.equal(C.roomCost(s,'pro'),Math.round(full/2));assert.equal(C.roomBlocked(s,id,'elite'),null);
  const rent=H.rent(s,x);H.setMode(s,x.id,'own');assert.equal(C.roomCost(s,'elite'),0);assert.ok(H.rent(s,x)<rent/2);const c=x.condition;month(s,6);assert.ok(x.condition<c);x.condition=40;H.renovate(s,x.id);assert.equal(x.condition,100);clean(s);
});
test('a part of a company pays you, gets you better terms, and has a limit',()=>{
  const s=career({cash:2e9}),cut=House.cutOf(s,'national'),keep=Rt.publishingTerms(s,'brass-lantern').keep;fresh(s);H.buyStake(s,'national',.1);fresh(s);H.buyStake(s,'brass-lantern',.1);
  assert.ok(House.cutOf(s,'national')<cut);assert.ok(Rt.publishingTerms(s,'brass-lantern').keep>keep);fresh(s);H.buyStake(s,'national',.1);fresh(s);assert.match(H.stakeBlocked(s,'national',.1),/25%/);const n=s.stats.earnings;month(s);assert.ok(s.stats.earnings>n);clean(s);
});
test('the companies follow the years: one isn\'t there yet, and one closes with your money in it',()=>{
  const ids=y=>H.companies(career({year:y})).map(c=>c.id);assert.ok(!ids(1995).includes('digital')&&ids(2012).includes('digital')&&!ids(2016).includes('regional'));
  const s=career({year:2013});fresh(s);H.buyStake(s,'regional',.1);const x=H.get(s,'stake:regional'),had=x.paid;month(s,36);assert.equal(H.get(s,'stake:regional'),null);assert.ok(s.holdings.history[0].sold<had*.1);clean(s);
});
test('backing somebody nobody knows: most lose, some pay for the rest, and five years is five years',()=>{
  let won=0,lost=0,spent=0,got=0;for(let i=0;i<60;i++){const s=career({id:`act${i}`,year:2012}),x=H.refresh(s).find(y=>y.type==='artist');fresh(s);const o=H.fund(s,x.id,'big');for(let m=0;m<60&&H.get(s,o.id);m++){s.holdings.asks=[];month(s);}month(s);assert.equal(H.get(s,o.id),null);o.earned>o.paid?won++:lost++;spent+=o.paid;got+=o.earned;}
  assert.ok(lost>won&&won>=8,`${won} of 60 paid back`);assert.ok(got/spent>.5&&got/spent<2.5,`${got/spent}`);
});
test('somebody you backed can sign to your label, and your part ends there',()=>{
  const s=career({year:2016});P.found(s,'Crownside Records',seeded(4));F.putIn(s,1e6);const x=find(s,y=>y.type==='artist');fresh(s);H.fund(s,x.id,'small');assert.equal(H.introBlocked(s,x.id),null);const f=H.get(s,x.id).fans;H.introduce(s,x.id);assert.ok(H.get(s,x.id).fans>f);assert.match(H.introBlocked(s,x.id),/this year/);
  H.bring(s,x.id);const p=s.imprint.prospects.find(q=>q.id===x.id);assert.ok(p);P.sign(s,p,{advance:0,royalty:25,term:36,owes:2,masters:'label'});month(s);assert.equal(H.get(s,x.id),null);assert.equal(s.holdings.history[0].how,'signed');
});
test('your recordings can go out for five years and come back, for less than buying them back would cost',()=>{
  const s=career(),x=song(s),y=song(s),n=H.leasePrice(s,[x.id]);assert.ok(n>0);assert.ok(n<Math.max(2000,C.MASTERS_VALUE_PER_STREAM*x.totalStreams*3));fresh(s);const had=s.cash,share=Rt.recordingShare(x);H.lease(s,[x.id]);
  assert.equal(s.cash,had+n);assert.ok(Rt.recordingShare(x)<share);assert.ok(Rt.recordingShare(y)===share);assert.ok(!H.mine(s).includes(x));assert.throws(()=>H.lease(s,[x.id]),/Only recordings you own/);
  s.month+=H.LEASE;Rt.monthly(s);assert.equal(Rt.recordingShare(x),share);assert.ok(H.mine(s).includes(x));clean(s);
});
test('there is no profit in licensing a recording out and buying it straight back',()=>{for(const plays of [4e6,2e7,3e8]){const s=career();for(let i=0;i<4;i++)song(s,plays);const x=s.songs[0];fresh(s);const got=H.lease(s,[x.id]);assert.ok(Money.buybackPrice(s,x.owner,x.id)>got,`${plays}: ${Money.buybackPrice(s,x.owner,x.id)} against ${got}`);}});
test('people waiting for an answer show up everywhere else',()=>{
  const s=career(),x=get(s,catalog);s.holdings.asks=[{id:'offer:z',kind:'offer',ref:x.id,month:s.month,by:s.month+1,price:9000}];
  assert.ok(Biz.open(s).some(o=>o.go.panel==='holdings'));assert.match(JSON.stringify(Cal.entries?Cal.entries(s):Cal.upcoming(s)),/holding:offer/);assert.equal(W.signals(s).holding,1);
  const r=H.answer(s,'offer:z','sell');assert.match(r,/9,000/);assert.equal(H.asks(s).length,0);
});
test('it survives saving and loading, and an old career opens without it',()=>{
  const s=career();get(s,catalog);month(s,3);const t=Codec.decode(Codec.encode(s));assert.deepEqual(t.holdings,s.holdings);assert.equal(H.worth(career()),0);assert.equal(H.view(career()).n,0);
});
test('every picture exists, and every company and question has its words',()=>{
  for(const n of ['catalog-acquisition','catalog-up','catalog-down','indie-label','studio','partnership','joint-venture'])assert.ok(existsSync(`assets/business/holdings/${n}.webp`),n);for(const a of Object.values(H.ASKS))assert.ok(existsSync(`assets/business/${a.icon}.webp`),a.icon);
  for(const y of [1990,2012,2024])for(const c of H.companies(career({year:y}))){assert.ok(c.line&&c.name);assert.ok(existsSync(`assets/business/holdings/${c.art}.webp`),c.art);assert.ok(H.outlook(career({year:y}),c.id));}
});
