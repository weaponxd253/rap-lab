// Masters, publishing, licences and getting them back (Phase 10, slice 3): who is paid, how much, and never twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as F from './finance.js';
import * as Money from './money.js';
import * as T from './deal-types.js';
import * as Rt from './rights.js';
import * as Biz from './business.js';
import * as W from './world.js';
import * as Codec from './save-codec.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function career({fans=300000,cash=5e6}={}){
  const b=freshBuild();b.picks.business=1;const s=C.startCareer(b,{artistId:'rights'});R.ensure(s);L.ensure(s);Object.assign(s,{fans,respect:60,hype:40,month:60,manager:null});Rt.ensure(s);F.ensure(s);F.post(s,cash,'other-income');return s;
}
const song=(s,extra={})=>{const x={id:s.nextSongId++,title:`Song ${s.nextSongId}`,type:'lyrical',pen:.7,quality:75,critic:78,status:'released',releasedMonth:20,launchStreams:1e6,totalStreams:4e6,monthlyStreams:1e5,fanStreams:1e5,discoveryStreams:0,decay:.7,breakout:false,...extra};s.songs.push(x);return x;};
const sum=(s,kind)=>F.entries(s,{kind}).reduce((n,e)=>n+e.amount,0);
const deal=(s,id,type)=>{s.labels.rel[id].interest=80;const o=L.makeOffer(s,id,type);s.labels.offers.push(o);K.sign(s,o.id,seeded(3));s.deal.period.skim=0;return s.deal;};

test('a deal pays for what came out under it; older songs are paid by who owns them',()=>{
  const s=career(),mine=song(s),d=deal(s,'sterling','traditional');d.balance=0;
  const under=song(s,{label:'sterling',masters:'label',releasedMonth:s.month}),old=song(s,{label:'neon',masters:'label',royalty:20}),half=song(s,{label:'crossline',masters:'shared'}),sold=song(s,{label:null,masters:'label',owner:'crown',sold:1});
  const one=x=>C.payout(s,1e6,{[x.id]:1e6}),gross=1e6*C.GROSS_PER_STREAM*(one(mine).income/(1e6*C.PAYOUT_PER_STREAM));
  assert.ok(Math.abs(one(under).income-gross*d.royalty/100)<=1);assert.ok(Math.abs(one(old).income-gross*.2)<=1);assert.ok(Math.abs(one(half).income-one(mine).income/2)<=1);assert.equal(one(sold).income,0);
  // Together they come to the same as one by one, and the label's advance only takes from its own.
  d.balance=1e9;const all=C.payout(s,5e6,Object.fromEntries([mine,under,old,half,sold].map(x=>[x.id,1e6])));
  assert.ok(Math.abs(all.recouped-gross*d.royalty/100)<=1);assert.ok(Math.abs(all.income-(gross*(.875+.2+.4375)))<=2);
  assert.ok(Math.abs(Object.values(all.songs).reduce((a,b)=>a+b,0)-all.income-all.recouped)<=2,'the songs add up to the whole');
});

test('the usual split, asking for more of it, and giving some away',()=>{
  const s=career(),pal=R.CAST[0].id,x=song(s,{status:'recorded',producerCredits:[{producerId:'otis',name:'Otis',role:'producer'}],productionRights:{beatId:'b1',licenseType:'exclusive'},lyricDraft:{collaborators:[pal]}});
  assert.deepEqual(Rt.splitOf(s,x).map(y=>y.share),[55,25,20]);
  Rt.settleSplit(s,x.id,pal,'give');assert.deepEqual(Rt.splitOf(s,x).map(y=>y.share),[45,25,30]);assert.throws(()=>Rt.settleSplit(s,x.id,pal,'less'),/already/);
  const r=Rt.settleSplit(s,x.id,'otis','less');assert.equal(Rt.splitOf(s,x)[1].share,r.won?15:25);
  assert.equal(Rt.splitFor(s,{productionRights:{beatId:'house'},producerCredits:[{producerId:'otis'}]})[0].share,100,'the house loop is free of strings');
  const crowd=Rt.splitFor(s,{lyricDraft:{collaborators:R.CAST.slice(0,4).map(c=>c.id)},producerCredits:[{producerId:'otis'}],productionRights:{beatId:'z',licenseType:'partnership'}});
  assert.ok(crowd[0].share>=Rt.LEAST);assert.equal(crowd.reduce((n,y)=>n+y.share,0),100);
  x.status='released';assert.match(Rt.splitBlocked(s,x,'otis','give'),/settled/);
});

test('publishing is paid by the quarter, once, whoever owns the master',()=>{
  const s=career(),x=song(s,{masters:'label',owner:'crown',sold:1,decay:.99,monthlyStreams:5e6,fanStreams:5e6});let owed=0;
  while(!s.finance.due.some(d=>d.kind==='publishing')){C.endMonth(s);owed=Math.max(owed,s.rights.pending);assert.ok(s.month<70);}
  const inv=s.finance.due.find(d=>d.kind==='publishing');assert.ok(inv.amount>1000);assert.equal(sum(s,'streaming'),0,'the master is sold');assert.equal(s.rights.pending,0);
  assert.ok(Math.abs(x.publishing-inv.amount)<=2);const st=s.rights.statements[0];assert.equal(st.paid,inv.amount);assert.ok(st.paid<st.made,'alone you miss some of it');
  C.endMonth(s);C.endMonth(s);assert.equal(F.entries(s,{kind:'publishing'}).filter(e=>e.amount===inv.amount).length,1);assert.equal(F.check(s).personal,0);
});

test('publishers: collecting more, paying up front, and only being paid back from songs written with them',()=>{
  const s=career(),old=Array.from({length:20},()=>song(s));assert.match(Rt.publishingBlocked({...s,songs:[]},'ledger-lane'),/three/);
  const before=s.cash,d=Rt.signPublisher(s,'meridian-house');assert.ok(d.advance>0);assert.equal(s.cash,before+d.advance);assert.match(Rt.publishingBlocked(s,'ledger-lane'),/with Meridian/);
  const fresh=song(s,{releasedMonth:s.month,publisher:{id:d.id,keep:d.keep,until:d.ends+144}});
  assert.equal(Rt.collects(s,old[0]).part,.85);assert.equal(Rt.collects(s,fresh).part,.5);
  const owe=d.balance,quiet=Rt.monthPlays(s,{[old[0].id]:1e6},1);assert.ok(quiet>0);assert.equal(d.balance,owe,'old songs don\'t pay off the advance');
  assert.equal(Rt.monthPlays(s,{[fresh.id]:1e6},1),0);assert.ok(d.balance<owe);
  // Not earned back: two more years. Then it's over, and they keep their part until it runs out or you buy it.
  s.month=d.ends;Rt.monthly(s);assert.ok(s.rights.publisher.extended);s.month=d.ends;Rt.monthly(s);assert.equal(s.rights.publisher,null);
  assert.equal(Rt.collects(s,fresh).held,true);const [h]=Rt.heldByPublishers(s);assert.equal(h.songs.length,1);Rt.buySongsBack(s,h.id);assert.equal(Rt.collects(s,fresh).held,false);assert.equal(F.check(s).personal,0);
});

test('a song put out with a publisher is theirs in part; one put out before isn\'t',()=>{
  const s=career();for(let i=0;i<20;i++)song(s);const a=song(s,{status:'recorded'});C.release(s,a.id,seeded(4));assert.equal(a.publisher,undefined);assert.equal(a.split[0].id,'you');
  s.actionsLeft=7;Rt.signPublisher(s,'brass-lantern');const b=song(s,{status:'recorded'});s.energy=100;C.release(s,b.id,seeded(4));assert.equal(b.publisher.id,'brass-lantern');assert.equal(b.publisher.keep,.75);
});

test('when a deal ends its records keep the deal\'s royalty, and come back when the contract says',()=>{
  for(const [after,back,again]of [['theirs',null,60],['standard',120,36],['early',60,12]]){
    const s=career(),d=deal(s,'crown','traditional');d.after=after;const x=song(s,{label:'crown',masters:'label',releasedMonth:s.month});C.endDeal(s,'expired');const end=s.month;
    assert.equal(x.royalty,d.royalty);assert.equal(x.reverts,back==null?undefined:end+back);assert.equal(x.again,end+again);
    s.energy=100;s.month=x.again-1;assert.match(Rt.againBlocked(s,x),/not before/);s.month=x.again;assert.equal(Rt.againBlocked(s,x),null);
    if(back){const dear=Money.buybackPrice(s,'crown');s.month=end+back-1;assert.ok(Money.buybackPrice(s,'crown')<=dear);Rt.monthly(s);assert.equal(x.masters,'label');s.month=end+back;Rt.monthly(s);assert.equal(x.masters,'artist');assert.equal(Rt.recordingShare(x),Rt.INDEPENDENT);}
  }
  assert.equal(T.clause({type:'traditional'},'after'),'standard','an old contract gives them back in ten years');
});

test('recording it again makes a master of your own and moves the audience over',()=>{
  const s=career(),x=song(s,{label:'crown',masters:'label',royalty:18,again:0,split:[{id:'you',name:'You',role:'you',share:75},{id:'otis',name:'Otis',role:'producer',share:25}]}),was=Rt.tail(s,x);
  const copy=Rt.recordAgain(s,x.id);assert.match(Rt.againBlocked(s,x),/already recorded/);C.record(s,copy.id,seeded(2));s.actionsLeft=7;s.energy=100;C.release(s,copy.id,seeded(2));
  assert.ok(!copy.masters||copy.masters==='artist');assert.deepEqual(copy.split.map(y=>y.share),[75,25],'the same people wrote it');assert.ok(Rt.tail(s,x)<was*.5);assert.ok(Rt.tail(s,copy)>was*.5);assert.equal(x.masters,'label','the old one stays theirs');
  const c=song(s);assert.match(Rt.againBlocked(s,c),/already own/);
});

test('selling the masters ends their income, and buying them back starts it again',()=>{
  const s=career();for(let i=0;i<4;i++)song(s);const x=s.songs[0];Money.sell(s,true);assert.equal(Rt.recordingShare(x),Rt.INDEPENDENT/2);
  for(const half of [true,false]){const q=career();for(let i=0;i<4;i++)song(q);const got=Money.sell(q,half);assert.ok(Money.buybackPrice(q,got.to)>got.price,'no profit in selling and buying back');}
  Money.buyBack(s,x.owner,x.id);assert.equal(Rt.recordingShare(x),Rt.INDEPENDENT);assert.equal(x.sold,undefined);assert.equal(s.songs[1].sold,.5,'only the one');
  const t=career();for(let i=0;i<4;i++)song(t);Money.sell(t,false);assert.equal(Rt.recordingShare(t.songs[0]),0);assert.equal(F.check(t).personal,0);
});

test('licences: half for the recording, half for the song, paid once, and you can say no or ask for more',()=>{
  const s=career(),x=song(s,{split:[{id:'you',share:80},{id:'otis',name:'Otis',role:'producer',share:20}]}),theirs=song(s,{label:'crown',masters:'label',royalty:20});
  assert.ok(Math.abs(Rt.licenceShare(s,x).total-.9)<1e-9);assert.ok(Math.abs(Rt.licenceShare(s,theirs).total-.6)<1e-9,'a song you wrote pays even when they own the recording');
  const ask=(extra={})=>{const q={id:s.rights.nextId++,type:'sync',medium:'film',songId:x.id,who:'Paper Kings',fee:10000,month:s.month,expires:s.month+2,...extra};s.rights.requests.push(q);return q;};
  const q=ask();assert.ok(Biz.open(s).some(b=>b.go.panel==='rights'));assert.equal(W.signals(s).rights,1);const was=x.monthlyStreams;Rt.answer(s,q.id,'yes');assert.throws(()=>Rt.answer(s,q.id,'yes'),/moved on/);
  const inv=s.finance.due.find(d=>d.kind==='licensing');assert.equal(inv.amount,9000);assert.ok(x.monthlyStreams>was);
  const other=ask(),r=Rt.answer(s,other.id,'more');if(!r.gone){assert.equal(other.fee,r.won?14000:10000);assert.throws(()=>Rt.answer(s,other.id,'more'),/already/);Rt.answer(s,other.id,'no');}
  assert.equal(s.finance.due.filter(d=>d.kind==='licensing').length,1);const ad=ask({medium:'ad',who:'a bank commercial'}),respect=s.respect;Rt.answer(s,ad.id,'yes');assert.ok(s.respect<respect);
  const late=ask();s.month=late.expires;Rt.monthly(s);assert.ok(!s.rights.requests.includes(late));
});

test('samples: a part of the new song, influence for yours, and a yes cools a beef',()=>{
  const s=career(),x=song(s),who=R.CAST[1].id,rel=R.relation(s,who);rel.intensity=60;const hot=rel.intensity;
  const q={id:s.rights.nextId++,type:'sample',artistId:who,songId:x.id,who:'Them',fee:4000,share:30,month:s.month,expires:s.month+2};s.rights.requests.push(q);assert.ok(Rt.beefing(s,who));Rt.answer(s,q.id,'yes');
  assert.ok(rel.intensity<hot);assert.equal(x.legacyRecord.influence,1);const p=s.rights.placed.at(-1);assert.equal(p.share,30);s.month++;Rt.monthPlays(s,{},1);assert.ok(p.earned>0);assert.ok(s.rights.pending>0);
});

test('songs for other artists: keep half of it, or more now and nothing after',()=>{
  const s=career(),a=song(s,{status:'written',pen:.9,quality:null}),b=song(s,{status:'written',pen:.9,quality:null}),free=Rt.takers(s,a).filter(t=>!t.blocked);assert.ok(free.length>=2);
  const cash=s.cash,p=Rt.place(s,a.id,free[0].id,'share');assert.equal(s.cash,cash+p.fee);assert.equal(a.status,'placed');assert.match(Rt.placeBlocked(s,b,free[0].id),/just cut/);
  s.energy=100;s.actionsLeft=7;const o=Rt.place(s,b.id,free[1].id,'outright');assert.ok(o.fee>free[1].keep);s.month++;Rt.monthPlays(s,{},1);assert.ok(p.earned>0);assert.equal(o.earned,0);
  assert.throws(()=>Rt.place(s,a.id,free[1].id),/written/);assert.equal(F.check(s).personal,0);
});

test('five quiet years: the songs still pay, less each year, and more for the ones people love',()=>{
  const s=career();for(let i=0;i<30;i++)song(s,{launchStreams:3e6});const loved=s.songs[0];loved.legacyRecord={status:'hit',since:0,last:s.month,resonance:5,retro:0,influence:0,history:[]};
  assert.ok(Rt.tail(s,loved)>Rt.tail(s,s.songs[1])*2);const fans=s.fans,year=()=>{const from=s.month;for(let i=0;i<12;i++){s.rights.requests=[];C.endMonth(s);}return F.entries(s,{from}).filter(e=>['streaming','publishing'].includes(e.kind)).reduce((n,e)=>n+e.amount,0);};
  const pay=[1,2,3,4,5].map(year);assert.ok(pay[4]>1000,`the fifth year paid ${pay}`);assert.ok(pay[4]<pay[1]);assert.ok(s.fans<=fans,'and nobody new came of it');assert.equal(F.check(s).personal,0);
  assert.ok(F.forecast(s).months.every(m=>m.plays>0),'the forecast knows it');
});

test('a career from before this opens, and its songs get what they need',()=>{
  const s=career();const a=song(s),b=song(s,{label:'neon',masters:'label',releasedMonth:10}),c=song(s,{label:null,masters:'label',owner:'crown'});s.pastDeals=[{label:'neon',type:'traditional',signed:5,ended:30}];delete s.rights;
  Rt.ensure(s);assert.equal(a.split[0].share,100);assert.equal(b.royalty,Rt.OLD_ROYALTY);assert.equal(b.reverts,150);assert.equal(c.sold,1);
  assert.equal(JSON.stringify(Codec.decode(Codec.encode(s))),JSON.stringify(s));C.endMonth(s);assert.equal(F.check(s).personal,0);
});

test('every picture the pages ask for is there',()=>{
  const names=new Set([...readFileSync('rights-ui.js','utf8').matchAll(/art\('([a-z-]+)'/g)].map(m=>m[1]).concat(Rt.PUBLISHERS.map(p=>p.art),'masters-split','masters-label','sample','sync','reversion'));
  assert.ok(names.size>10);for(const n of names)assert.ok(existsSync(`assets/business/rights/${n}.webp`),n);
});
