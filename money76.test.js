// Phase 7.6 slice 6 (section 17D): the money side. Statements, audits, masters, the vault, buyouts and the 360 deal.
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as D from './deals.js';
import * as Ind from './industry.js';
import * as Money from './money.js';

function career({fans=100000,year=2024}={}){
  const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b);s.artistId='nova';s.startYear=year;R.ensure(s);L.ensure(s);s.fans=fans;s.respect=50;s.hype=50;s.month=24;s.cash=50000;return s;
}
function signed(id='sterling',opts){const s=career(opts);s.labels.rel[id].interest=80;const o=L.makeOffer(s,id);s.labels.offers.push(o);K.sign(s,o.id);return s;}
const released=(s,o={})=>{const x={id:s.nextSongId++,title:`Song ${s.nextSongId}`,type:'commercial',quality:70,critic:70,status:'released',releasedMonth:s.month,monthlyStreams:0,totalStreams:1e6,masters:'artist',...o};s.songs.push(x);return x;};
// A quarter of streams, paid and closed.
function quarter(s,streams,random=()=>.5){for(let i=0;i<3;i++){C.payout(s,streams);s.month++;}return D.monthly(s,random);}

test('a royalty statement every quarter: an honest head pays it all',()=>{
  const s=signed('freehold');   // Mack: integrity 90
  quarter(s,100000,()=>0);
  const st=s.deal.statements[0];
  assert.ok(st,'a statement arrived');assert.equal(st.streams,300000);assert.equal(st.reported,300000);assert.equal(st.short,0);
  assert.equal(st.share,Math.round(300000*C.GROSS_PER_STREAM*s.deal.royalty/100));
  assert.equal(s.deal.owed,0);assert.equal(s.deal.period.from,s.month);
});

test('a low-integrity head keeps some back; the statement shows fewer streams than you had',()=>{
  const s=signed('dynasty-cash');   // Big Bank: integrity 30, greed 95
  s.deal.period.skim=Money.skimFor(s,()=>0);
  assert.ok(s.deal.period.skim>=.05);
  quarter(s,100000,()=>.99);
  const st=s.deal.statements[0];
  assert.ok(st.short>0);assert.ok(st.reported<st.streams);assert.equal(s.deal.owed,st.short);
  // Victoria: no skimming, Mack: none.
  const honest=signed('freehold');assert.equal(Money.skimFor(honest,()=>0),0);
});

test('the statement dispute: an audit gets it all back and stops the skimming',()=>{
  const s=signed('dynasty-cash');s.deal.owed=4000;s.deal.lastMeeting=s.month-3;s.deal.meeting=null;
  D.monthly(s,()=>.99);
  assert.equal(s.deal.meeting?.kind,'royalty');
  const view=D.meeting(s);assert.equal(view.options.find(o=>o.id==='audit').fee,Money.auditFee(s));
  const cash=s.cash,owed=s.deal.owed;D.attend(s,'audit');
  assert.equal(s.cash,cash+owed-Money.auditFee(s));assert.equal(s.deal.owed,0);assert.ok(s.deal.audited!=null);
  assert.equal(Money.skimFor(s,()=>0),0,'nobody dares after an audit');
  // Legal action: damages, a lawsuit in the press, a grudge.
  const t=signed('dynasty-cash');t.deal.owed=4000;t.deal.meeting={kind:'royalty',month:t.month,expires:t.month+2,owed:4000};
  const c2=t.cash;D.attend(t,'legal');
  assert.equal(t.cash,c2+6000-Money.legalFee(t));assert.ok(t.press.events.some(e=>e.kind==='lawsuit'));
  assert.ok(Ind.rel(t,'darius-baptiste').resentment>0);
  // Letting it go: the money stays with them.
  const u=signed('dynasty-cash');u.deal.owed=4000;u.deal.meeting={kind:'royalty',month:u.month,expires:u.month+2,owed:4000};
  const c3=u.cash;D.attend(u,'refuse');assert.equal(u.cash,c3);assert.equal(u.deal.owed,0);
});

test('buying back your masters, and selling them',()=>{
  const s=career();for(let i=0;i<3;i++)released(s,{masters:'label',label:'sterling'});released(s);
  const m=Money.masters(s);assert.equal(m.yours,1);assert.equal(m.held.sterling.songs,3);
  const price=Money.buybackPrice(s,'sterling');assert.ok(price>=6000);
  s.cash=price-1;assert.match(Money.buybackBlocked(s,'sterling'),/want/);
  s.cash=price+10;const before=C.catalogue(s);Money.buyBack(s,'sterling');const owned=C.catalogue(s);
  assert.ok(C.catalogue(s)>before);assert.equal(Money.masters(s).yours,4);assert.equal(s.cash,10);
  assert.ok(s.press.events.some(e=>e.kind==='masters'));
  // Selling half, then the rest: cash now, less owned.
  s.labels.rel.crossline.interest=95;
  const half=Money.salePrice(s,true),full=Money.salePrice(s);assert.equal(half*2,full);
  const r=Money.sell(s,true);assert.equal(r.to,'crossline');assert.equal(s.cash,10+half);
  assert.equal(Money.masters(s).shared,4);assert.equal(Money.masters(s).held.crossline.shared,4);
  assert.equal(C.catalogue(s),owned/2,'half the rights, half the value');
});

test('the vault: a shelved record stays with a label that owns your masters, and can be bought out after',()=>{
  const s=signed('sterling');assert.equal(s.deal.masters,'label');
  const song={id:s.nextSongId++,title:'Locked',type:'story',quality:70,status:'recorded',totalStreams:0};s.songs.push(song);
  s.deal.traps=['shelve'];s.deal.meeting={kind:'shelve',month:s.month,expires:s.month+2,song:song.id,title:song.title};
  D.attend(s,'comply');assert.equal(song.status,'shelved');assert.equal(song.vault,'sterling');
  assert.match(Money.vaultBlocked(s,song),/on their label/);
  C.endDeal(s,'expired');
  assert.equal(song.status,'shelved','the label keeps it');assert.equal(Money.vault(s).length,1);
  s.cash=1e5;const price=Money.freeSong(s,song.id);assert.ok(price>0);assert.equal(song.status,'recorded');assert.equal(song.masters,'artist');
  // Owning your masters: it comes back when the deal ends.
  const t=signed('freehold');const own={id:t.nextSongId++,title:'Mine',type:'story',quality:70,status:'shelved',vault:'freehold'};t.songs.push(own);
  C.endDeal(t,'expired');assert.equal(own.status,'recorded');
});

test('another label buys you out: they pay their part, you pay yours, and you sign',()=>{
  const s=signed('sterling');const d=s.deal;d.signed=s.month-8;d.ends=s.month+20;d.balance=100000;
  s.labels.rel['dynasty-cash'].interest=90;s.labels.rel['dynasty-cash'].cooldown=0;s.labels.offers=[];
  Money.monthly(s,()=>0);
  const o=s.labels.offers.find(x=>x.buyout);assert.ok(o,'Big Bank calls');assert.equal(o.label,'dynasty-cash');
  assert.ok(o.buyout.share>=.3&&o.buyout.share<=.7);assert.match(o.benefits[0],/of your/);
  const part=Money.yourPart(s,o);assert.ok(part<Money.buyoutCost(s));
  s.cash=part+5000;
  K.sign(s,o.id);
  assert.equal(s.deal.label,'dynasty-cash');assert.equal(s.pastDeals.at(-1).reason,'poached');
  assert.equal(s.cash,5000+s.deal.balance);assert.equal(s.deal.balance+s.deal.later.reduce((n,x)=>n+x.amount,0),o.terms.advance);
  assert.ok(Ind.rel(s,'victoria-sterling').resentment>0);
  // An ordinary offer still can't be signed while you're under contract.
  s.labels.rel.neon.interest=80;const n=L.makeOffer(s,'neon');s.labels.offers.push(n);
  assert.throws(()=>K.sign(s,n.id),/already signed/);
});

test('the 360 deal: from 2006, more money up front, and a cut of shows and brand deals',()=>{
  const early=career({fans:60000,year:2000});early.labels.rel['dynasty-cash'].interest=80;
  assert.equal(L.makeOffer(early,'dynasty-cash').type,'traditional');
  const s=career({fans:60000,year:2008});s.labels.rel['dynasty-cash'].interest=80;
  const o=L.makeOffer(s,'dynasty-cash');assert.equal(o.type,'360');
  assert.equal(o.terms.cut,Money.cut360(s,'dynasty-cash'));assert.ok(o.terms.cut>=25,'Big Bank is greedy');
  assert.match(o.benefits[0],/shows and brand deals/);
  const plain=career({fans:60000,year:2000});plain.labels.rel['dynasty-cash'].interest=80;plain.startYear=2000;
  assert.ok(o.terms.advance>L.makeOffer(plain,'dynasty-cash').terms.advance);
  s.labels.offers.push(o);K.sign(s,o.id);assert.equal(s.deal.cut,o.terms.cut);
  // A show: the label takes its cut.
  C.startShow(s);const cash=s.cash;C.finishShow(s,{grade:'B',performance:.7,hype:2,respect:1},()=>.5);
  assert.ok(s.deal.taken>0);
  const fee=s.cash-cash+s.deal.taken;assert.equal(s.deal.taken,Math.round(fee*s.deal.cut/100));
  // Mack never offers one.
  assert.equal(Money.OFFERS_360.freehold,undefined);
});
