// The books (docs/finance.md). Every dollar that moves in a career goes through post(), which changes the balance and
// writes the entry in one step, so the ledger always adds up to the cash on the screen.
// Two accounts: yours (state.cash) and, once you have a label, the company's (state.finance.company.cash).
// Also here: money owed to you, loans, taxes, statements, reports, net worth and the forecast. Pure rules on the career.
import * as C from './career.js';
import * as Music from './music-world.js';
import * as Rights from './rights.js';
import * as Team from './team.js';
import * as Merch from './merch.js';
import * as Spon from './sponsors.js';
import * as Hold from './holdings.js';
import * as Living from './living.js';
import {level} from './difficulty.js';
import {runsOwn,costsOffTop} from './deal-types.js';

const round=Math.round,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const cash=n=>`${n<0?'−':''}$${Math.abs(round(n)).toLocaleString('en-US')}`;
const sum=(list,f)=>list.reduce((n,x)=>n+f(x),0);

// What money can be for. side: where it sits in a report ('move' is money changing pockets, neither earned nor spent).
// tax: 1 counts as income for tax, -1 can be claimed against it. icon: assets/business/money.
const K=(label,side,icon,tax=0)=>({label,side,icon,tax});
export const KINDS={
  streaming:K('Records and streams','in','streaming',1),'live-show':K('Shows','in','live-show',1),touring:K('Touring','in','touring',1),merchandise:K('Merchandise','in','merchandise',1),
  endorsement:K('Brand deals','in','endorsement',1),advance:K('Label advances','in','advance',1),settlement:K('Recovered money','in','legal',1),'catalog-sale':K('Rights sold','in','licensing',1),
  publishing:K('Publishing','in','publishing',1),licensing:K('Licences and samples','in','licensing',1),'publishing-advance':K('Publishing advances','in','advance',1),
  'brand-sales':K('Your clothing company','in','endorsement',1),'brand-sale':K('Selling a company','in','wealth',1),
  feature:K('Features, favours and songs for others','in','manager',1),prize:K('Prizes','in','wealth',1),refund:K('Refunds','in','wealth',-1),'label-revenue':K('Label releases','in','physical-sales',1),'other-income':K('Other income','in','wealth',1),
  'catalog-income':K('Catalogs you own','in','licensing',1),'holding-income':K('Companies and studios you own','in','wealth',1),'backed-artists':K('Artists you backed','in','advance',1),'investment-gain':K('Profit on things you sold','in','wealth',1),
  'holding-costs':K('Looking after what you own','out','overhead',-1),backing:K('Backing new artists','out','advance',-1),
  living:K('Rent and living','out','living'),clothes:K('Clothes and jewelry','out','merchandise'),housing:K('Moving and buying a home','out','living'),'home-rent':K('Renting out a home','in','wealth',1),'home-gain':K('Profit on a home','in','wealth',1),studio:K('Studio time','out','studio',-1),beats:K('Beats','out','beats',-1),marketing:K('Marketing','out','marketing',-1),equipment:K('Equipment','out','studio',-1),
  manager:K('Manager\'s cut','out','manager',-1),'label-cut':K('Label\'s cut of shows and brands','out','recoupment',-1),'royalties-paid':K('Royalties you pay','out','royalties-paid',-1),'tour-costs':K('Tour and show costs','out','tour-costs',-1),
  'merch-costs':K('Making merchandise','out','merchandise',-1),'brand-costs':K('Running your clothing company','out','overhead',-1),
  writers:K('Writers','out','publishing',-1),
  legal:K('Legal and audits','out','legal',-1),buyout:K('Contract buyouts','out','recoupment',-1),'rights-bought':K('Rights bought','out','licensing',-1),'artist-advance':K('Advances to your artists','out','advance',-1),
  overhead:K('Company overhead','out','overhead',-1),distribution:K('Distributor\'s cut','out','physical-sales',-1),'label-staff':K('The label\'s staff','out','payroll',-1),recording:K('Recording your artists','out','studio',-1),scouting:K('Looking for artists','out','touring',-1),setup:K('Starting the company','out','overhead',-1),staff:K('Keeping people','out','payroll',-1),team:K('Your team','out','payroll',-1),leak:K('Loose spending','out','low-funds'),'other-cost':K('Other costs','out','low-funds'),
  interest:K('Loan interest','out','recoupment',-1),taxes:K('Taxes','out','taxes'),
  opening:K('Balance brought forward','move','wealth'),adjust:K('Correction','move','wealth'),loan:K('Loan received','move','wealth'),repayment:K('Loan repaid','move','recoupment'),
  invested:K('Investments you bought','move','wealth'),divested:K('Investments sold: what you paid','move','wealth'),
  'home-bought':K('Homes you bought','move','wealth'),'home-sold':K('Homes sold: what you paid','move','wealth'),
  invest:K('Put into the company','move','overhead'),draw:K('Taken from the company','move','wealth')
};
export const icon=kind=>`assets/business/money/${KINDS[kind]?.icon??'wealth'}.webp`;
export const KEEP=12000;            // entries kept one by one: a whole ordinary career, or the last fifteen years of an empire. Older ones become each year's totals by kind.
const KEEP_STATEMENTS=36,KEEP_KEYS=300;

// ---------- the ledger ----------
export function ensure(state){
  if(state.finance)return state.finance;
  state.finance={version:1,since:state.month,before:state.month?state.stats?.earnings??0:0,nextId:1,balance:0,ledger:[],keys:[],years:{},track:[],due:[],loans:[],statements:[],tax:{bills:[]},company:null};
  if(state.imprint)openCompany(state);
  reconcile(state,'opening',state.month?'What you had when the books were opened':'Starting money');
  return state.finance;
}
function write(state,account,kind,amount,note,ref){
  const f=state.finance,e={id:f.nextId++,month:state.month,week:state.week??0,kind,amount,note,account,ref};
  f.ledger.push(e);
  // Only the very oldest entries are ever folded away, into a total for their year.
  if(f.ledger.length>KEEP)for(const old of f.ledger.splice(0,f.ledger.length-KEEP)){const y=f.years[Math.floor(old.month/12)]??={},k=`${old.account}:${old.kind}`;y[k]=(y[k]??0)+old.amount;}
  return e;
}
// Cash that changed without an entry gets one, so nothing is ever missing from the books. In normal play this only runs once, to open them.
export function reconcile(state,kind='adjust',note='Changed outside the books'){
  const f=ensure(state),off=state.cash-f.balance;if(Math.abs(off)<.5)return null;
  f.balance=state.cash;return write(state,'personal',kind,round(off),note,null);
}
// Move money. earn: what it adds to career earnings (income counts in full unless told otherwise). key: something that can only be paid once.
// Returns the entry, or null if there was nothing to move or it was already paid.
export function post(state,amount,kind,note='',{account='personal',earn=null,ref=null,key=null}={}){
  if(!KINDS[kind])throw new Error(`Unknown kind of money: ${kind}`);
  if(!Number.isFinite(amount))throw new Error('That isn\'t an amount of money.');
  const f=ensure(state),n=round(amount);
  if(key){if(f.keys.includes(key))return null;f.keys.push(key);if(f.keys.length>KEEP_KEYS)f.keys.splice(0,f.keys.length-KEEP_KEYS);}
  if(!n)return null;
  if(account==='company'){if(!f.company)throw new Error('There is no company account.');f.company.cash+=n;}
  else{reconcile(state);state.cash+=n;f.balance=state.cash;}
  state.stats.earnings+=round(earn??(account==='personal'&&n>0&&KINDS[kind].side==='in'&&kind!=='refund'?n:0));
  return write(state,account,kind,n,note,ref);
}
export const entries=(state,{account=null,from=-1,to=Infinity,kind=null}={})=>ensure(state).ledger.filter(e=>(!account||e.account===account)&&e.month>=from&&e.month<=to&&(!kind||e.kind===kind));
// Whether the books match the money. For tests and the checks behind the screens.
export function check(state){
  const f=ensure(state),old=a=>sum(Object.values(f.years),y=>sum(Object.entries(y).filter(([k])=>k.startsWith(`${a}:`)),([,n])=>n)),all=a=>old(a)+sum(entries(state,{account:a}),e=>e.amount);
  return {personal:round(state.cash-all('personal')),company:f.company?round(f.company.cash-all('company')):0,loose:entries(state,{kind:'adjust'}).length};
}

// ---------- the company account ----------
export const RESERVE=50000;
export function openCompany(state){const f=state.finance??ensure(state);return f.company??={cash:0,opened:state.month,payout:true,reserve:RESERVE};}
export const companyCash=state=>state.finance?.company?.cash??0;
export function invest(state,amount,note='Your money into the company'){
  const n=round(amount);ensure(state);openCompany(state);if(!(n>0))throw new Error('Choose an amount.');
  post(state,-n,'invest',note);post(state,n,'invest',note,{account:'company'});return n;
}
export function putIn(state,amount){if(state.cash<amount)throw new Error('You don\'t have that much.');return invest(state,amount);}
// What you were paid for work and records in a month, before costs. Your own account only.
export function earnedIn(state,month){
  const l=ensure(state).ledger;let n=0;for(let i=l.length-1;i>=0&&l[i].month>=month;i--)if(l[i].month===month&&l[i].account==='personal'&&WORK.has(l[i].kind))n+=l[i].amount;return n;
}
const WORK=new Set(['streaming','live-show','touring','merchandise','endorsement','advance','publishing','licensing','publishing-advance','feature','prize']);
// Company money you take out was already counted as earned when the company made it, so it isn't earned twice.
export function takeOut(state,amount,note='Paid out to you'){
  const n=round(amount);if(!(n>0))throw new Error('Choose an amount.');if(companyCash(state)<n)throw new Error('The company doesn\'t have that much.');
  post(state,-n,'draw',note,{account:'company'});post(state,n,'draw',note);return n;
}
// The company pays; if it can't cover all of it, you put in the difference first.
export const covers=(state,amount)=>Math.max(0,companyCash(state))+state.cash>=amount;
export function companyPays(state,amount,kind,note,options={}){
  const short=amount-Math.max(0,companyCash(state));if(short>0)invest(state,short,'You covered what the company couldn\'t');
  return post(state,-amount,kind,note,{...options,account:'company'});
}
export function setPayout(state,on){ensure(state).company.payout=!!on;}
export function setReserve(state,n){if(!(n>=0))throw new Error('Choose an amount.');ensure(state).company.reserve=round(n);}
export function companyMonth(state){
  const c=ensure(state).company;if(!c)return 0;
  if(c.cash<0){invest(state,-c.cash,'You covered the company\'s shortfall');return 0;}
  return c.payout&&c.cash>c.reserve?takeOut(state,c.cash-c.reserve,'This month\'s profit, paid out to you'):0;
}

// ---------- money owed to you ----------
export function invoice(state,{kind,amount,from,note=from,months=1,earn=null,key=null}){
  const f=ensure(state);if(!(amount>0)||key&&(f.keys.includes(key)||f.due.some(x=>x.key===key)))return null;
  const x={id:f.nextId++,kind,amount:round(amount),from,note,month:state.month,due:state.month+months,earn,key,late:0};f.due.push(x);return x;
}
// Everything someone owes you: invoices, a promoter's promise, and what a label's statement left out.
export function receivables(state){
  const f=ensure(state),flags=state.politics?.flags??{},out=f.due.map(x=>({from:x.from,note:x.note,amount:x.amount,due:x.due,state:x.late?'late':'coming'}));
  if(state.rights?.pending>=1)out.push({from:'Publishing',note:'What your songs made since the last statement',amount:round(state.rights.pending),due:state.rights.since+3,state:'coming'});
  if(flags.curtisLate)out.push({from:'Curtis Walker',note:'A show he hasn\'t paid for',amount:flags.curtisLate.fee,due:flags.curtisLate.month,state:'late'});
  if(flags.curtisBounced)out.push({from:'Curtis Walker',note:'His check bounced',amount:flags.curtisBounced.fee,due:null,state:'disputed'});
  if(state.deal?.unpaid>0)out.push({from:'Your label',note:'Royalties since the last statement',amount:state.deal.unpaid,due:Math.max(state.month,(state.deal.period?.from??state.month)+3)+1,state:'coming'});
  if(state.deal?.owed>0)out.push({from:'Your label',note:'Missing from your royalty statements',amount:state.deal.owed,due:null,state:'disputed'});
  return out;
}
function collect(state){
  const f=ensure(state);let paid=0;
  for(const x of f.due.filter(x=>x.due<=state.month)){
    // Now and then somebody pays a month late. Never twice.
    if(!x.late&&luck(`${state.artistId}:${x.id}`)<.1){x.late=1;x.due++;C.addLog(state,`${x.from} is late with ${cash(x.amount)}. It should come next month.`,'info');continue;}
    f.due=f.due.filter(y=>y!==x);post(state,x.amount,x.kind,x.note,{earn:x.earn,key:x.key});paid+=x.amount;
  }
  return paid;
}
// A steady coin toss that never uses the game's own dice.
function luck(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return (h>>>0)/4294967296;}

// ---------- loans ----------
export const LOAN_MONTHS=24;
export const loanRate=state=>.08+.04*level(state).pressure;   // a year
export const lastYear=state=>sum(entries(state,{account:'personal',from:state.month-12}).filter(e=>KINDS[e.kind].side==='in'&&!['advance','publishing-advance','catalog-sale','refund'].includes(e.kind)),e=>e.amount);
export function borrowLimit(state){return Math.max(0,round((C.catalogue(state)*.3+lastYear(state)*.25-sum(ensure(state).loans.filter(l=>!l.home),l=>l.left))/500)*500);}
export const payment=(amount,yearly,months=LOAN_MONTHS)=>{const r=yearly/12;return Math.ceil(amount*r/(1-(1+r)**-months));};
export function loanTerms(state,amount){const rate=loanRate(state),monthly=payment(amount,rate);return {amount,rate,monthly,months:LOAN_MONTHS,total:monthly*LOAN_MONTHS};}
export function loanBlocked(state,amount){
  if(state.ended)return 'Your career is over.';if(ensure(state).loans.filter(l=>!l.home).length>=3)return 'Pay one off first. Three loans is the most a bank will carry.';
  const max=borrowLimit(state);if(max<1000)return 'The bank wants to see income or music you own first.';
  return !(amount>=500)?'Choose an amount.':amount>max?`The most they\'ll lend you is ${cash(max)}.`:null;
}
export function borrow(state,amount){
  const why=loanBlocked(state,amount);if(why)throw new Error(why);
  const f=ensure(state),t=loanTerms(state,amount),l={id:f.nextId++,month:state.month,amount,left:amount,rate:t.rate,monthly:t.monthly};f.loans.push(l);
  post(state,amount,'loan','Bank loan',{ref:`loan:${l.id}`});C.addLog(state,`You borrowed ${cash(amount)}. ${cash(t.monthly)} a month for two years.`,'info');return l;
}
export function repay(state,id){
  const f=ensure(state),l=f.loans.find(x=>x.id===id);if(!l)throw new Error('That loan is paid.');if(state.cash<l.left)throw new Error(`Paying it off takes ${cash(l.left)}.`);
  post(state,-l.left,'repayment','Loan paid off early',{ref:`loan:${l.id}`});f.loans=f.loans.filter(x=>x!==l);C.addLog(state,l.home?'You paid off a mortgage early. That home is yours outright.':'You paid off a loan early.','good');
}
function loanMonth(state){
  const f=ensure(state);
  for(const l of [...f.loans]){
    if(l.month===state.month)continue;
    const interest=round(l.left*l.rate/12),part=Math.min(l.left,Math.max(1,l.monthly-interest));
    if(!post(state,-part,'repayment',l.home?'Mortgage payment':'Loan payment',{ref:`loan:${l.id}`,key:`loan:${l.id}:${state.month}`}))continue;
    post(state,-interest,'interest',l.home?'Interest on your mortgage':'Interest on your loan',{ref:`loan:${l.id}`});l.left-=part;
    if(l.left<=0){f.loans=f.loans.filter(x=>x!==l);C.addLog(state,l.home?'Your mortgage is paid off. The home is yours outright.':'Your loan is paid off.','good');}
  }
}

// ---------- taxes ----------
// Simplified on purpose: one bill a year on what you made, less what it cost to make it. No real country's rules.
export const BANDS=[[10000,0],[50000,.1],[200000,.2],[1000000,.28],[Infinity,.33]];
export const COMPANY_RATE=.21,TAX_MONTHS=12,TAX_DUE=3;
export function taxOn(profit){let tax=0,from=0;for(const [to,rate]of BANDS){if(profit<=from)break;tax+=(Math.min(profit,to)-from)*rate;from=to;}return round(tax);}
export const claimShare=state=>Math.min(1,.75+.25*C.bizSkill(state)+.15*Team.power(state,'business'));   // a head for business (or a manager) finds more of what you can claim
export function taxable(state,account,from,to){
  const list=entries(state,{account,from,to}),income=sum(list.filter(e=>KINDS[e.kind].tax>0),e=>e.amount),costs=-sum(list.filter(e=>KINDS[e.kind].tax<0),e=>e.amount);
  const claimed=round(Math.max(0,costs)*(account==='company'?1:claimShare(state)));return {income,costs,claimed,profit:Math.max(0,income-claimed)};
}
const yearStart=state=>state.month-state.month%12;
export function taxSoFar(state){
  const from=yearStart(state),mine=taxable(state,'personal',from,state.month),theirs=state.finance?.company?taxable(state,'company',from,state.month):{profit:0};
  return {...mine,you:taxOn(mine.profit),company:round(theirs.profit*COMPANY_RATE)};
}
const TAX_PAYER={personal:'you',company:'the company'};
// New year: the bill for the last one. It is due in April, and what you can't pay then is spread over a year.
function taxMonth(state){
  const f=ensure(state),m=state.month;
  if(m&&m%12===0&&f.tax.year!==m/12-1){
    f.tax.year=m/12-1;
    for(const account of ['personal','company']){
      if(account==='company'&&!f.company)continue;
      const t=taxable(state,account,m-12,m-1),amount=account==='company'?round(t.profit*COMPANY_RATE):taxOn(t.profit);if(!amount)continue;
      f.tax.bills.push({id:f.nextId++,account,year:state.startYear+m/12-1,amount,left:amount,due:m+TAX_DUE,plan:0,...t});
      C.addLog(state,`Tax for ${state.startYear+m/12-1}: ${TAX_PAYER[account]} owe${account==='company'?'s':''} ${cash(amount)}, due in April.`,'info');
    }
  }
  for(const b of [...f.tax.bills]){
    if(b.plan)takeTax(state,b,Math.min(b.left,b.plan));
    else if(m>=b.due){if(canPay(state,b))takeTax(state,b,b.left);else spreadTax(state,b.id,.1);}
  }
}
const canPay=(state,b)=>b.account==='company'?covers(state,b.left):state.cash>=b.left;
function takeTax(state,b,n){
  const note=`Tax for ${b.year}`,key=`tax:${b.id}:${b.left}`;
  if(b.account==='company'){if(!state.finance.keys.includes(key))companyPays(state,n,'taxes',note,{key});}else post(state,-n,'taxes',note,{key});
  b.left-=n;if(b.left<=0)state.finance.tax.bills=state.finance.tax.bills.filter(x=>x!==b);
}
export function payTax(state,id){const b=ensure(state).tax.bills.find(x=>x.id===id);if(!b)throw new Error('That bill is paid.');if(!canPay(state,b))throw new Error(`It comes to ${cash(b.left)}.`);takeTax(state,b,b.left);}
export function spreadTax(state,id,extra=.05){
  const b=ensure(state).tax.bills.find(x=>x.id===id);if(!b)throw new Error('That bill is paid.');if(b.plan)throw new Error('You\'re already paying it monthly.');
  b.left=round(b.left*(1+extra));b.plan=Math.ceil(b.left/TAX_MONTHS);C.addLog(state,`Your ${b.year} tax is spread over a year: ${cash(b.plan)} a month, ${round(extra*100)}% more in all.`,'info');return b;
}

// ---------- the month ----------
// career.js closes the month's royalties here. plays: this month's plays by song.
// pay: what career.js payout says each part comes to.
export function royalties(state,{streams,pay,rate}){
  const {income,recouped,cut,deal,outside,songs:earned}=pay;
  const f=ensure(state),gross=round(streams*C.GROSS_PER_STREAM*rate),share=income+cut+recouped,plays=state.monthPlays??{};state.monthPlays={};
  const d=state.deal,later=d?.pays==='quarter';
  // A label that pays by the quarter owes it to you until the statement (money.js payOut).
  if(later)d.unpaid=(d.unpaid??0)+deal.income+(deal.cut??0);
  else if(d)post(state,deal.income+(deal.cut??0),'streaming','Royalties on this month\'s plays',{earn:deal.income,key:`streams:${state.month}`});
  post(state,outside.income+outside.cut,'streaming',d?'Older songs, outside your deal':'This month\'s plays, after the distributor',{earn:outside.income,key:`streams:${state.month}${d?':older':''}`});
  if(cut)post(state,-cut,'manager','Share of royalties');
  // Each song's part, so one play is never counted twice: a song on an album is still one song.
  const songs=streams?Object.entries(plays).map(([id,n])=>({id,plays:n,amount:round(earned[id]??0)})).sort((a,b)=>b.amount-a.amount):[];
  for(const x of songs){const s=state.songs.find(s=>String(s.id)===x.id);if(s)s.royalties=(s.royalties??0)+x.amount;}
  if(!streams)return null;
  const s={month:state.month,plays:streams,gross,kept:Math.max(0,gross-share),recouped,manager:cut,producers:0,paid:income,older:d?outside.income+outside.cut:0,label:state.deal?.label??null,rate:state.deal?.royalty??null,songs:songs.slice(0,10)};
  f.statements.unshift(s);f.statements.length=Math.min(f.statements.length,KEEP_STATEMENTS);return s;
}
export function producersPaid(state,total){const s=ensure(state).statements[0];if(s?.month===state.month&&total){s.producers=total;s.paid-=total;}}
// The first thing in a new month: who owes you, what you owe, and the running record of what you're worth.
export function monthly(state){
  collect(state);loanMonth(state);taxMonth(state);companyMonth(state);
  const f=state.finance;f.track.push([state.month,round(state.cash),round(companyCash(state)),netWorth(state).total]);
}

// ---------- reading the books ----------
export function report(state,from,to=from,account='personal'){
  const list=entries(state,{account,from,to}),by=side=>Object.entries(KINDS).filter(([,k])=>k.side===side).map(([kind,k])=>({kind,label:k.label,amount:sum(list.filter(e=>e.kind===kind),e=>e.amount)})).filter(x=>x.amount).sort((a,b)=>Math.abs(b.amount)-Math.abs(a.amount));
  const income=by('in'),costs=by('out'),moves=by('move').filter(x=>x.kind!=='opening'),opening=sum(list.filter(e=>e.kind==='opening'),e=>e.amount);
  const now=account==='company'?companyCash(state):state.cash,after=sum(entries(state,{account,from:to+1}),e=>e.amount),close=round(now-after);
  const made=sum(income,x=>x.amount),spent=-sum(costs,x=>x.amount);
  return {from,to,account,income,costs,moves,made,spent,net:made-spent,open:close-sum(list,e=>e.amount)+opening,close,entries:list.length};
}
export const yearOf=(state,month=state.month)=>state.startYear+Math.floor(month/12);
export function yearReport(state,year,account='personal'){const from=(year-state.startYear)*12;return report(state,from,from+11,account);}
export function years(state){const out=[];for(let y=yearOf(state);y>=yearOf(state,ensure(state).since);y--)out.push(y);return out;}
export function debts(state){
  const f=ensure(state),so=taxSoFar(state);
  return {loans:f.loans,bills:f.tax.bills,taxSoFar:so,overdrawn:Math.max(0,-state.cash),advance:state.deal?.balance??0,
    total:sum(f.loans,l=>l.left)+sum(f.tax.bills,b=>b.left)+so.you+so.company};
}
export function netWorth(state){
  const f=ensure(state),d=debts(state),owed=sum(f.due,x=>x.amount)+(state.deal?.unpaid??0)+round(state.rights?.pending??0),parts={cash:round(state.cash),company:round(companyCash(state)),owed,masters:C.catalogue(state),songs:Rights.songsWorth(state),label:state.imprint?.value??0,merch:Merch.worth(state),holdings:Hold.worth(state),homes:Living.worth(state),debts:-d.total};
  return {...parts,total:round(sum(Object.values(parts),x=>x))};
}
// The next months if you put out nothing new: plays fade, bills keep coming. A plan, not a promise.
export function forecast(state,months=6){
  const f=ensure(state),d=state.deal,rate=Music.revenueFactor(state)*level(state).pay,m=state.manager,rent=C.livingCost(state),out=[],released=state.songs.filter(s=>s.status==='released'&&(s.monthlyStreams>=1||Rights.tail(state,s)>=1)),r=Rights.ensure(state);
  const loans=f.loans.map(l=>({...l})),bills=f.tax.bills.map(b=>({...b}));let balance=state.cash,owe=d?.balance??0,pot=costsOffTop(d)?d.pot??0:0,held=d?.unpaid??0,from=d?.period?.from??state.month,coming=0;const later=d?.pays==='quarter';let songs=r.pending,since=r.since,due=0;
  for(let i=0;i<months;i++){
    const at=state.month+i,signed=d&&at<d.ends,rows={plays:0,owed:0,shows:0,merch:round(Merch.expected(state,i)),holdings:Hold.expected(state)+Living.rentIn(state),rent:-rent,team:-Team.wages(state),loans:0,tax:0};
    let plays=0,older=0,producers=0,all=0;
    for(const s of released){const n=Math.max(s.monthlyStreams*(s.decay??.7)**i,Rights.tail(state,s)),inside=signed&&Rights.covered(d,s);all+=n;producers+=n*sum(s.producerCredits??[],c=>c.royaltyRate??0);
      if(inside)plays+=n*(1-(s.sold??0));else older+=n*C.GROSS_PER_STREAM*rate*(Rights.covered(d,s)?s.masters==='artist'?Rights.INDEPENDENT:s.masters==='shared'?Rights.INDEPENDENT/2:d.royalty/100:Rights.recordingShare(s));
      songs+=n*Rights.PUBLISHING_PER_STREAM*rate*Rights.yourShare(state,s)*Rights.collects(state,s).part;}
    const off=signed?Math.min(pot,plays*C.GROSS_PER_STREAM*rate):0;pot-=off;
    let income=signed?(plays*C.GROSS_PER_STREAM*rate-off)*d.royalty/100:0;
    if(signed){const back=Math.min(owe,income);owe-=back;income-=back;}
    if(m){older*=1-m.take;if(runsOwn(d))income*=1-m.take;}
    // Paid by the quarter: it piles up until the statement and lands the month after.
    rows.owed+=round(coming);coming=0;if(later){if(signed){held+=income;income=0;}if(held&&(at+1-from>=3||at+1>=d.ends)){coming=held;held=0;from=at+1;}}
    income+=older;rows.owed+=round(due);due=0;if(at-since>=2){due=songs;songs=0;since=at+1;}
    rows.plays=round(income*(1-(all?producers/all:0)));
    rows.owed+=round(sum(f.due.filter(x=>Math.max(x.due-1,state.month)===at),x=>x.amount));
    if(i)rows.owed+=round(Spon.expected(state,at-1));   // each month's fee comes the month after
    rows.shows=round(sum((state.booking?.booked??[]).filter(x=>x.status==='booked'&&Math.floor(x.week/C.WEEKS_PER_MONTH)===at&&x.fee>0),x=>x.fee));
    // What lands on the first of next month is part of this month's closing balance, as in the reports.
    for(const l of loans){if(l.left<=0)continue;const n=Math.min(l.left*(1+l.rate/12),l.monthly);l.left=l.left*(1+l.rate/12)-n;rows.loans-=n;}
    for(const b of bills){if(b.account!=='personal'||b.left<=0)continue;const n=b.plan?Math.min(b.left,b.plan):at+1>=b.due?b.left:0;b.left-=n;rows.tax-=n;}
    rows.loans=round(rows.loans);
    rows.leak=-round((state.arc?.leak??0)*sum(['plays','owed','shows','merch'],k=>Math.max(0,rows[k])));   // it reaches everything you're paid
    const net=sum(Object.values(rows),x=>x);balance+=net;out.push({month:at,...rows,net,end:round(balance)});
  }
  return {months:out,short:out.find(x=>x.end<0)??null,setAside:taxSoFar(state).you};
}
// What you keep of what your music makes, from the last year of statements.
export function whoKeeps(state){
  const list=ensure(state).statements.filter(s=>s.month>state.month-13),gross=sum(list,s=>s.gross);if(!gross)return null;
  const p=k=>sum(list,s=>s[k])/gross;return {gross,months:list.length,kept:p('kept'),recouped:p('recouped'),manager:p('manager'),producers:p('producers'),you:p('paid')};
}
