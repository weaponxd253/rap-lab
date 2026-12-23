// The kinds of deal and their clauses (Phase 10, slice 2): what each pays, what each allows, and that the books still match.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as D from './deals.js';
import * as R from './rivals.js';
import * as W from './world.js';
import * as F from './finance.js';
import * as P from './imprint.js';
import * as Money from './money.js';
import * as T from './deal-types.js';
import * as Pol from './politics.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function career(ids=[],{fans=300000,respect=60,hype=60}={}){
  const b=freshBuild();for(const id of ids)b.picks[id]=1;
  const s=C.startCareer(b);R.ensure(s);L.ensure(s);s.fans=fans;s.respect=respect;s.hype=hype;s.month=24;
  s.songs=Array.from({length:4},(_,i)=>({id:900+i,title:`Old ${i}`,type:'lyrical',status:'released',releasedMonth:2,quality:60,totalStreams:1000,monthlyStreams:0,fanStreams:0,discoveryStreams:0,decay:.7}));return s;
}
const put=(s,id,type)=>{s.labels.rel[id].interest=80;const o=L.makeOffer(s,id,type);s.labels.offers.push(o);return o;};
const signed=(id,type,opts)=>{const s=career(['business'],opts),o=put(s,id,type);K.sign(s,o.id);return s;};
const HOME={distribution:'foundation',licensing:'freehold',joint:'crossline',partnership:'neon',single:'neon',traditional:'crown','360':'dynasty-cash'};
const never=()=>.99,always=()=>0;

test('the example project gives the numbers in the spec, and says it is only a model',()=>{
  assert.deepEqual(T.examples(1e6,T.FIRST_FOUR).map(x=>[x.id,x.share,x.advance,x.cost,x.proceeds]),
    [['independent',85,0,100000,750000],['distribution',75,0,60000,690000],['traditional',20,200000,0,200000],['joint',50,100000,0,500000]]);
  assert.equal(T.NOTE,'Simplified illustrative game model. Actual contract structures vary.');
  // A flop turns the order around: the advance is yours either way.
  const small=T.examples(1e5);assert.equal([...small].sort((a,b)=>b.proceeds-a.proceeds)[0].id,'360');assert.ok(small.find(x=>x.id==='independent').proceeds<0);
  for(const r of [5e4,1e6,5e6])assert.ok(Math.abs(T.stepRevenue(T.revenueStep(r))/r-1)<.06,'the slider lands where it says');
});

test('every kind of deal can be offered, signed and lived through, and the books match to the dollar',()=>{
  for(const [type,id]of Object.entries(HOME)){
    const s=signed(id,type),r=seeded(7),d=s.deal;assert.equal(d.type,type);for(const c of T.CLAUSES)if(c.kind==='choice')assert.ok(c.options.includes(d[c.id]),`${type} ${c.id}`);
    F.post(s,50000,'catalog-sale','Starting money');
    for(let i=0;i<14;i++){s.energy=100;if(!C.blocked(s,'write')){const song=C.write(s,'commercial',r);if(!C.blocked(s,'record',song.id))C.record(s,song.id,r);if(song.status==='recorded'&&!C.blocked(s,'release',song.id))C.release(s,song.id,r);}for(let w=0;w<4;w++)W.endWeek(s,r);}
    const c=F.check(s);assert.deepEqual([c.personal,c.loose],[0,0],type);assert.ok(s.songs.some(x=>x.label===id),`${type}: released through the label`);
  }
});

test('a joint venture takes shared costs off the top, then splits; a recording deal takes them out of your part',()=>{
  const j=signed('crossline','joint').deal,joint=signed('crossline','joint');joint.deal.balance=0;joint.deal.pot=1000;joint.manager=null;
  const gross=1e6*C.GROSS_PER_STREAM*1,pay=C.payout(joint,1e6);
  assert.equal(joint.deal.pot,0);assert.ok(Math.abs(pay.income-(gross-1000)*.5)<=1,`${pay.income}`);assert.equal(j.royalty,50);assert.equal(j.masters,'shared');
  const t=signed('crown','traditional');t.deal.balance=1000;const p=C.payout(t,1e6);assert.equal(p.recouped+p.income,Math.round(gross*t.deal.royalty/100));
});

test('recording and marketing land where the contract says',()=>{
  const run=recoup=>{const s=signed('crown','traditional');s.deal.recoup=recoup;s.deal.traps=[];s.energy=100;const r=seeded(4),b=s.deal.balance,song=C.write(s,'commercial',r);C.record(s,song.id,r);const rec=s.deal.balance-b;C.release(s,song.id,r);return [rec,s.deal.balance-b-rec,Math.round(s.deal.marketing/2)];};
  let [rec,mark,half]=run('all');assert.equal(rec,2500);assert.equal(mark,half);
  [rec,mark]=run('recording');assert.deepEqual([rec,mark],[2500,0]);[rec,mark]=run('advance');assert.deepEqual([rec,mark],[0,0]);
  // A partner pays half of the campaign, and what they can't pay is added to what they owe.
  for(const cash of [1e6,3000]){const s=signed('neon','partnership'),r=seeded(4);s.energy=100;const song=C.write(s,'commercial',r);C.record(s,song.id,r);s.cash=cash;F.reconcile?.(s);const m=Math.round(s.deal.marketing/2),b=s.deal.balance;C.release(s,song.id,r);
    assert.equal(cash-s.cash,Math.min(cash,m));assert.equal(s.deal.balance-b,m-Math.min(cash,m));assert.equal(song.masters,'artist');}
});

test('a label that pays by the quarter owes you until the statement, then pays once',()=>{
  const s=signed('foundation','traditional');Object.assign(s.deal,{balance:0,audited:true});s.manager=null;D.monthly(s,never);const song=s.songs[0];Object.assign(song,{monthlyStreams:4e6,fanStreams:4e6,decay:.999,label:'foundation',releasedMonth:s.month});s.deal.nextAsk=999;
  const got=()=>F.entries(s,{kind:'streaming'}).reduce((n,e)=>n+e.amount,0);let owed=0;
  for(let i=0;i<3;i++){C.endMonth(s);D.monthly(s,never);owed=Math.max(owed,s.deal.unpaid);}
  assert.ok(got()<100,'only the old songs, which were never theirs');assert.equal(s.deal.unpaid,0,'the statement closed the quarter');const inv=s.finance.due.find(x=>x.kind==='streaming');assert.ok(inv.amount>owed*.9);
  assert.ok(F.netWorth(s).owed>=inv.amount);const f=F.forecast(s);assert.ok(f.months.slice(0,1).some(m=>m.owed>=inv.amount),'the forecast knows when it lands');
  C.endMonth(s);C.endMonth(s);assert.equal(F.entries(s,{kind:'streaming'}).filter(e=>e.amount===inv.amount).length,1);assert.equal(F.check(s).personal,0);
  // The last quarter isn't lost when the deal ends.
  s.deal.unpaid=777;C.endDeal(s,'expired');assert.ok(s.finance.due.some(x=>x.amount===777));
});

test('exclusivity: side projects stay yours, and leave room for your own label',()=>{
  const full=signed('crown','traditional',{fans:400000});full.cash=1e6;assert.match(P.foundBlocked(full),/exclusive/);
  full.deal.exclusive='side';assert.equal(P.foundBlocked(full),null);
  for(const id of ['distribution','partnership'])assert.ok(T.runsOwn(signed(HOME[id],id).deal));
  assert.ok(T.runsOwn(null));assert.ok(!T.runsOwn(signed('freehold','licensing').deal));assert.equal(C.labelStudio(signed('freehold','licensing')),false);
});

test('the way out: the clause sets the price, and being paid short can open the door',()=>{
  const s=signed('crown','traditional'),d=s.deal;d.balance=10000;d.advance=100000;d.later=[];
  const at=exit=>{d.exit=exit;return D.buyoutCost(s);};assert.deepEqual(['costly','standard','fair'].map(at),[60000,35000,10000]);
  d.owed=5000;assert.equal(D.buyoutCost(s),0);assert.equal(Money.buyoutCost(s),0);d.exit='standard';assert.equal(D.buyoutCost(s),35000);
});

test('a renewal option on paper works like the hidden one, and is never both',()=>{
  const s=signed('sterling','traditional');assert.equal(s.deal.renew,'label');assert.ok(!s.deal.traps.includes('option'));
  s.cash=1e6;s.month=s.deal.ends-1;C.endMonth(s);assert.ok(s.deal?.extended);assert.ok(!s.deal.revealed.includes('option'));
  const o=put(career(),'sterling','traditional');const c=career();c.labels.offers.push(o);K.open(c,o.id,always);assert.ok(!o.neg.traps.includes('option'));assert.ok(o.neg.traps.includes('shelve'));
});

test('clauses can be argued one by one, and the length follows the albums unless you name it',()=>{
  const s=career(['business']),o=put(s,'crossline','joint');K.open(s,o.id,never);const ask=K.startingAsk(o),base=K.chance(s,o.id,ask);
  assert.ok(K.chance(s,o.id,{...ask,exit:'fair',recoup:'advance'})<=base);assert.equal(K.counter(s,o.id,{...ask},never).result,'same');
  const months=o.terms.months,n=o.terms.commit.n;assert.equal(K.naturalMonths(o,n-1),Math.round(months*(n-1)/n));
  assert.equal(K.chance(s,o.id,{...ask,months}),base,'naming the same length asks for nothing');
  assert.ok(K.chance(s,o.id,{...ask,months:months-12})<base);
  const r=K.counter(s,o.id,{...ask,months:months-4,renew:'artist'},always);assert.equal(r.result,'accepted');assert.equal(o.terms.months,months-4);assert.equal(o.terms.renew,'artist');
  K.sign(s,o.id);assert.equal(s.deal.renew,'artist');assert.equal(s.deal.ends-s.deal.signed,months-4);
});

test('a refused counter gives up one clause at most',()=>{
  const s=career(['business']),o=put(s,'foundation','traditional');o.terms.approval='label';K.open(s,o.id,never);o.neg.patience=9;const t={...o.terms};
  K.counter(s,o.id,{...K.startingAsk(o),approval:'consult',recoup:'advance',exclusive:'side',exit:'fair'},never);
  assert.equal(['approval','recoup','exclusive','exit'].filter(k=>o.terms[k]!==t[k]).length,1);
});

test('asking for another kind of deal: once, for a price, with fresh terms',()=>{
  const s=career(['business']),o=put(s,'crossline','traditional');K.open(s,o.id,never);const p=o.neg.patience,list=K.structures(s,o.id);
  assert.ok(list.some(x=>x.type==='joint'&&!x.blocked));assert.ok(!list.some(x=>x.type==='360'));
  assert.equal(K.restructure(s,o.id,'joint',never).ok,false);assert.equal(o.neg.patience,p-1);assert.equal(o.type,'traditional');assert.throws(()=>K.restructure(s,o.id,'joint',always),/already asked/);
  const t=career(['business']),q=put(t,'crossline','traditional');K.open(t,q.id,never);t.cash=1e5;K.hireLawyer(t,q.id,'team');
  assert.ok(K.restructure(t,q.id,'joint',always).ok);assert.equal(q.type,'joint');assert.equal(q.terms.masters,'shared');assert.ok(q.neg.lawyer.lines.length,'your lawyer reads the new one too');
  const poor=career([],{fans:2000}),u=put(poor,'crossline','traditional');K.open(poor,u.id,never);assert.match(K.structures(poor,u.id).find(x=>x.type==='joint').blocked,/fans/);
});

test('leverage: a better lawyer, a hot streak and other bidders all help, and say so',()=>{
  const s=career(['business']),o=put(s,'crown','traditional');K.open(s,o.id,never);s.cash=1e6;const ask={...K.startingAsk(o),royalty:o.terms.royalty+1},c=K.chance(s,o.id,ask);
  assert.equal(K.leverage(s,o.id).length,4);assert.match(K.leverage(s,o.id)[3].text,/Nobody/);
  K.hireLawyer(s,o.id,'team');assert.ok(K.chance(s,o.id,ask)>c);assert.match(K.leverage(s,o.id)[3].text,/team/);
  const room=streams=>{const x=career();x.songs=[1,2,3].map(i=>({id:i,title:'x',type:'lyrical',status:'released',releasedMonth:22,launchStreams:streams,quality:70,totalStreams:0,monthlyStreams:0,decay:.7}));const y=put(x,'foundation','traditional');K.open(x,y.id,never);return y.neg.ceiling.advance/y.terms.advance;};
  assert.ok(room(1.5e6)>room(5e4));
  assert.ok(K.lawyerFee(o,'clinic')<K.lawyerFee(o)&&K.lawyerFee(o)<K.lawyerFee(o,'team'));
});

test('the biggest advance is not always the best offer, and the comparison says when',()=>{
  const s=career(['business']);put(s,'sterling','traditional');put(s,'freehold','distribution');
  const small=K.compareOffers(s,50000),big=K.compareOffers(s,5e6);
  assert.equal(small.top.label,'sterling');assert.match(small.lines[0],/the advance is yours however the music sells/);
  assert.notEqual(big.top.label,'sterling');assert.match(big.lines[0],/advance is the biggest, but/);assert.ok(big.lines.some(x=>/masters/.test(x)));
  // What it promises is what the game pays: a year of a deal, by career.js's own rule.
  const d=signed('freehold','distribution'),t=d.deal;d.manager=null;t.period.skim=0;t.balance=t.advance;t.later=[];let got=t.advance;for(let i=0;i<t.months;i++)got+=C.payout(d,1e6).income;
  const gross=1e6*C.GROSS_PER_STREAM*t.months,said=T.offerProceeds('distribution',t,gross);assert.ok(Math.abs(got-(said.proceeds+said.own))<=t.months,`${got} against ${said.proceeds+said.own}`);
});

test('deals and offers from before the clauses keep working the way they did',()=>{
  const s=signed('sterling','traditional');for(const k of ['approval','recoup','exclusive','renew','exit','pays','pot','unpaid','later'])delete s.deal[k];s.deal.balance=s.deal.advance;
  s.deal.control='low';assert.ok(D.limits(s).canHold);s.deal.control='medium';assert.ok(!D.limits(s).canHold);
  assert.equal(D.buyoutCost(s),s.deal.balance+Math.round(s.deal.advance*.25/1000)*1000);assert.match(P.foundBlocked(s),/exclusive/);
  const before=s.finance.ledger.length;s.deal.balance=0;s.songs[0].monthlyStreams=s.songs[0].fanStreams=1e5;s.songs[0].decay=.9;C.endMonth(s);assert.ok(s.finance.ledger.slice(before).some(e=>e.kind==='streaming'),'an old deal still pays every month');
  const o=put(career(),'crown','traditional'),t=career();t.labels.offers.push(o);K.open(t,o.id,never);for(const c of T.CLAUSES){delete o.neg.ceiling[c.id];if(c.id!=='months')delete o.terms[c.id];}
  assert.ok(K.chance(t,o.id,K.startingAsk(o))>0);assert.ok(Number.isFinite(K.chance(t,o.id,{...K.startingAsk(o),renew:'artist'})));K.sign(t,o.id);assert.equal(t.deal.renew,'mutual');
});

test('a question about your deal goes away when the deal does, instead of breaking the week it runs out',()=>{
  const s=signed('sterling','traditional');Pol.open(s,'trouble',{from:'victoria-sterling'});assert.ok(Pol.pending(s));
  const d=s.deal;s.deal=null;s.politics.open.expires=0;assert.doesNotThrow(()=>Pol.weekly(s,never));assert.equal(Pol.pending(s),null);
  s.deal=d;Pol.open(s,'trouble',{from:'victoria-sterling'});s.deal={...d,label:'crown'};assert.equal(Pol.pending(s),null,'nor does it follow you to the next label');
});

test('an advance comes in parts: half on signing, the rest as each album is delivered, and never twice',()=>{
  for(const [total,n]of [[250500,3],[1000,2],[500,4],[95000,1],[3430000,4]]){const p=T.advanceParts(total,'album',n);assert.equal(p.now+p.later.reduce((a,x)=>a+x.amount,0),total);assert.ok(p.now<=total/2+500);}
  assert.deepEqual(T.advanceParts(20000,'single',2),{now:20000,later:[]});
  const s=signed('crown','traditional'),d=s.deal,total=d.advance,paid=()=>F.entries(s,{kind:'advance'}).reduce((n,e)=>n+e.amount,0),r=seeded(5);
  assert.equal(d.later.length,d.commit.n);assert.equal(paid(),d.balance);assert.equal(paid()+T.advanceLeft(d),total);
  const album=()=>{const ids=[];for(let i=0;i<6;i++){const id=s.nextSongId++;s.songs.push({id,title:`Cut ${id}`,type:'commercial',pen:.7,quality:75,critic:null,status:'recorded',writtenMonth:s.month,monthlyStreams:0,totalStreams:0,fanStreams:0,discoveryStreams:0,decay:0,breakout:false});ids.push(id);}s.actionsLeft=7;s.energy=100;C.releaseAlbum(s,ids,r);};
  for(let i=1;i<=d.commit.n;i++){const before=paid(),part=d.later[0].amount,owed=d.balance;album();assert.equal(paid()-before,part);assert.ok(d.balance>=owed+part);assert.equal(d.later.length,d.commit.n-i);}
  assert.equal(paid(),total);assert.equal(F.check(s).personal,0);
});

test('signing and never delivering keeps only what was paid, and leaving is priced on that',()=>{
  const s=signed('sterling','traditional'),d=s.deal,got=F.entries(s,{kind:'advance'}).reduce((n,e)=>n+e.amount,0);d.exit='costly';d.balance=0;
  assert.equal(D.buyoutCost(s),Math.round(got*.5/1000)*1000);C.endDeal(s,'dropped');assert.equal(s.pastDeals.at(-1).advance,got);assert.ok(got<d.advance*.51);
  const old=signed('sterling','traditional');old.deal.later=undefined;assert.equal(T.advanceLeft(old.deal),0,'a deal from before was paid in full');assert.doesNotThrow(()=>D.buyoutCost(old));
});
