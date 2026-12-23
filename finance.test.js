import test from 'node:test';import assert from 'node:assert/strict';
import * as C from './career.js';import * as Team from './team.js';
import * as F from './finance.js';import * as P from './imprint.js';import * as K from './save-codec.js';import * as Tour from './tour.js';import * as Production from './production.js';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {PRESETS} from './model.js';import {ensure as rivals} from './rivals.js';import {ensure as labels} from './labels.js';import {seeded} from './beats.js';
import {play} from './scripts/balance.mjs';
const career=(extra={})=>{const s=C.startCareer({name:'Ledger',picks:{...PRESETS[0].picks},scene:'Atlanta',era:'2020s'},{startYear:2020,artistId:'books'});rivals(s);labels(s);Object.assign(s,extra);return s;};
const clean=s=>{const c=F.check(s);assert.equal(c.personal,0);assert.equal(c.company,0);return c;};
const song=(s,streams=100000)=>{const x={id:s.nextSongId++,title:'Interest',type:'commercial',status:'released',releasedMonth:s.month,quality:70,critic:70,monthlyStreams:streams,fanStreams:streams/2,discoveryStreams:streams/2,totalStreams:0,decay:.7,masters:'artist'};s.songs.push(x);return x;};

test('only the ledger changes the money: no other file touches cash directly',()=>{
  for(const f of readdirSync('.').filter(f=>f.endsWith('.js')&&!f.endsWith('.test.js')&&f!=='finance.js'))
    assert.doesNotMatch(readFileSync(f,'utf8'),/\.cash\s*(\+=|-=|=[^=>])/,`${f} moves cash without the ledger`);
});
test('every payment is written down and the books always match the cash',()=>{
  const s=career();assert.equal(s.finance.ledger[0].kind,'opening');clean(s);
  F.post(s,500,'live-show','A night');F.post(s,-120,'studio','A room');assert.equal(s.cash,F.entries(s).reduce((n,e)=>n+e.amount,0));assert.equal(s.stats.earnings,500);
  assert.equal(F.post(s,0,'studio'),null);assert.throws(()=>F.post(s,5,'luck'),/Unknown/);assert.throws(()=>F.post(s,NaN,'studio'),/amount/);
  s.cash+=77;F.post(s,1,'prize');assert.equal(F.check(s).loose,1,'money from nowhere gets its own entry');clean(s);
});
test('ten years of three different careers leave nothing unexplained',()=>{
  for(const [id,difficulty]of [['regional','normal'],['superstar','realistic'],['diss','hardcore']]){const r=play(id,2,{years:10,keep:true,difficulty}),s=r.state;
    assert.equal(clean(s).loose,0,id);assert.notEqual(s.ended,'broke',`${id} survives its taxes`);assert.ok(F.entries(s,{kind:'taxes'}).length,'pays tax');
    assert.ok(new Set(F.entries(s).map(e=>e.kind)).size>=7);assert.equal(JSON.stringify(K.decode(K.encode(s))),JSON.stringify(s));
    for(const y of F.years(s)){const a=F.yearReport(s,y);assert.equal(a.open+a.net+a.moves.reduce((n,x)=>n+x.amount,0),a.close,`${id} ${y} adds up`);}}
});
test('royalties and rent are paid once a month, and songs share one total',()=>{
  const s=career(),a=song(s),b=song(s,50000);C.endMonth(s);const st=s.finance.statements[0];
  assert.ok(st.plays>0);assert.equal(st.month,0);assert.ok(Math.abs(st.songs.reduce((n,x)=>n+x.amount,0)-st.paid-st.producers-st.manager)<=2);assert.ok(a.royalties>b.royalties);
  const before=s.cash;s.month--;s.monthPlays={};assert.equal(F.post(s,999,'streaming','again',{key:'streams:0'}),null);assert.equal(s.cash,before);
  assert.equal(F.entries(s,{kind:'streaming'}).length,1);assert.equal(F.entries(s,{kind:'living'}).length,1);
});
test('a label deal: the statement shows what the label kept and what paid off the advance',()=>{
  const s=career();song(s,4e6).label='neon';s.deal={label:'neon',type:'traditional',signed:0,ends:36,months:36,royalty:20,advance:1000,balance:1000,recouped:0,earned:0,marketing:0,control:'high',traps:[],revealed:[],commit:{n:2},delivered:0,masters:'label',statements:[],owed:0,satisfaction:60,period:{from:0,streams:0,gross:0,share:0,recouped:0,paid:0,withheld:0,skim:0}};
  C.endMonth(s);const st=s.finance.statements[0];assert.equal(st.recouped,1000);assert.ok(st.kept>st.gross*.7);assert.equal(st.kept+st.recouped+st.manager+st.producers+st.paid,st.gross);
  const k=F.whoKeeps(s);assert.ok(Math.abs(k.kept+k.recouped+k.manager+k.producers+k.you-1)<1e-9);assert.equal(F.debts(s).advance,0);
});
test('invoices are paid when they fall due, once',()=>{
  const s=career();F.invoice(s,{kind:'endorsement',amount:3000,from:'Fresh Kicks',key:'k'});assert.equal(F.invoice(s,{kind:'endorsement',amount:3000,from:'Fresh Kicks',key:'k'}),null);
  assert.equal(F.receivables(s)[0].amount,3000);const worth=F.netWorth(s).total;s.month++;F.monthly(s);s.month++;F.monthly(s);
  assert.equal(F.entries(s,{kind:'endorsement'}).length,1);assert.equal(s.stats.earnings,3000);assert.equal(F.receivables(s).length,0);assert.ok(F.netWorth(s).total<=worth,'being paid what you were owed doesn\'t make you richer');clean(s);
});
test('loans: a limit, a payment each month, and an end',()=>{
  const s=career();assert.match(F.loanBlocked(s,1000),/income/);song(s,0).totalStreams=2e7;const max=F.borrowLimit(s);assert.ok(max>5000);assert.throws(()=>F.borrow(s,max+500),/most/);
  s.cash=100000;const earned=s.stats.earnings,worth=F.netWorth(s).total;F.borrow(s,5000);assert.equal(s.cash,105000);assert.equal(s.stats.earnings,earned,'a loan is not income');assert.equal(F.netWorth(s).total,worth);
  for(let m=0;m<30;m++){s.month++;F.monthly(s);}assert.equal(s.finance.loans.length,0);
  assert.equal(-F.entries(s,{kind:'repayment'}).reduce((n,e)=>n+e.amount,0),5000);assert.ok(F.entries(s,{kind:'interest'}).length>=22);clean(s);
});
test('taxes: one bill a year, on profit, that never ends a career by surprise',()=>{
  assert.equal(F.taxOn(10000),0);assert.equal(F.taxOn(50000),4000);assert.ok(F.taxOn(1e6)<1e6*.33);
  const s=career();F.post(s,100000,'live-show');F.post(s,-40000,'studio');const t=F.taxable(s,'personal',0,11);assert.ok(t.profit>=60000&&t.profit<=70000);
  s.month=12;F.monthly(s);F.monthly(s);assert.equal(s.finance.tax.bills.length,1);const bill=s.finance.tax.bills[0];assert.equal(bill.year,2020);
  s.cash=10;F.reconcile(s);s.month=15;F.monthly(s);assert.ok(bill.plan>0,'can\'t pay in April: spread over the year');assert.equal(s.cash,10);
  s.cash=1e6;for(let m=0;m<14;m++){s.month++;F.monthly(s);}assert.equal(s.finance.tax.bills.length,0);assert.equal(-F.entries(s,{kind:'taxes'}).reduce((n,e)=>n+e.amount,0),Math.round(bill.amount*1.1));clean(s);
});
test('the company has its own money, and its profit is only earned once',()=>{
  const s=career({fans:3e5,respect:60,cash:900000});F.reconcile(s);P.found(s,'Night Desk',seeded(4));assert.equal(s.cash,800000);assert.equal(F.companyCash(s),F.companyCash(s));assert.equal(F.companyCash(s),50000);
  const p=s.imprint.prospects.find(p=>p.kind==='new');p.fans=400000;assert.equal(P.offer(s,p.id,'fair',()=>.01).signed,true);const advance=s.imprint.roster[0].advance;assert.ok(advance>50000);
  assert.equal(F.companyCash(s),0);assert.equal(s.cash,800000-(advance-50000),'you cover what the company can\'t');
  s.finance.company.payout=false;const mine=s.cash,earned=s.stats.earnings;for(let m=0;m<4;m++){s.month++;P.monthly(s,()=>.5);}
  assert.equal(s.cash,mine,'label money stays in the label');const made=s.stats.earnings-earned,has=F.companyCash(s);assert.ok(has>1000);assert.equal(made,has);
  F.takeOut(s,1000);assert.equal(s.stats.earnings-earned,made);assert.equal(s.cash,mine+1000);assert.throws(()=>F.takeOut(s,1e9),/doesn't have/);clean(s);
});
test('a career from before the ledger opens its books with what it has',()=>{
  const s=career({month:50,cash:43210});s.stats.earnings=5e5;s.imprint={name:'Old',founded:10,roster:[],past:[],prospects:[],nextScout:90,refused:{},value:0,earned:0,spent:1,faces:0};delete s.finance;
  F.ensure(s);assert.equal(s.finance.before,5e5);assert.equal(s.finance.ledger.length,1);assert.equal(s.finance.ledger[0].amount,43210);assert.ok(s.finance.company);assert.equal(s.cash,43210);assert.equal(s.stats.earnings,5e5);
  assert.equal(F.report(s,50).made,0);clean(s);
});
test('the oldest entries fold into yearly totals and still add up',()=>{
  const s=career();for(let i=0;i<F.KEEP+500;i++){s.month=Math.floor(i/40);F.post(s,i%3?7:-5,i%3?'live-show':'studio');}
  assert.equal(s.finance.ledger.length,F.KEEP);assert.ok(Object.keys(s.finance.years).length);clean(s);assert.deepEqual(K.decode(K.encode(s)).finance,s.finance);
});
test('the forecast sees the bills coming',()=>{
  const s=career({cash:300});F.reconcile(s);const p=F.forecast(s);assert.equal(p.months.length,6);assert.ok(p.short);assert.ok(p.months.every((m,i,a)=>!i||m.end<=a[i-1].end));
  song(s,2e6);assert.equal(F.forecast(s).short,null);
});
test('a forecast month is close to the month that follows',()=>{
  const s=play('regional',3,{years:4,keep:true}).state;if(s.booking)s.booking.booked=[];const p=F.forecast(s).months[0],before=s.cash;
  Team.monthly(s);C.endMonth(s,seeded(1));// Now and then somebody pays a month late. No plan can know that.
  const late=s.finance.due.filter(x=>x.late).reduce((n,x)=>n+x.amount,0),off=Math.abs((s.cash-before)+late-p.net);assert.ok(off<=Math.max(1500,Math.abs(p.net)*.2),`${p.net} planned, ${s.cash-before} happened`);
});
test('every kind of money has its picture',()=>{for(const k of Object.keys(F.KINDS))assert.ok(existsSync(F.icon(k)),k);});
