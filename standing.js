// Where you stand (docs/standing.md): how the music is doing and how the business is doing, which are not the same thing.
// Somebody can fill arenas and be broke, or be unknown on the street and own the building. Six ways a career turns out,
// and what running your own companies takes out of you when nobody helps. Pure rules, no dice.
import * as C from './career.js';
import * as Books from './finance.js';
import * as House from './house.js';
import * as Hold from './holdings.js';
import * as Merch from './merch.js';
import * as Team from './team.js';
import * as Press from './media.js';
import * as Disputes from './disputes.js';
import {dimensions} from './legacy-profile.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round,sum=(l,f)=>l.reduce((n,x)=>n+f(x),0),log=n=>Math.log10(Math.max(1,n));
export const scale=(n,lo,hi)=>clamp(100*(log(n)-lo)/(hi-lo));
export const money=worth=>round(scale(worth,4.3,9.2));   // $20,000 is nothing yet, $1.5 billion is everything

// ---------- what you own ----------
// Companies, investments and other people's songs: what would go on without you.
export function built(state){
  const w=Books.netWorth(state),brand=state.merch?.brand?Merch.brandValue(state):0;
  return {worth:w.total,companies:w.label+w.company+brand,holdings:w.holdings,own:w.masters+w.songs,cash:w.cash,debts:-w.debts};
}
const part=s=>(s.masters==='label'?0:s.masters==='shared'?.5:1)*(1-(s.sold??0));
// How much of your recordings is yours, by what people have played.
export function ownership(state){
  const l=(state.songs??[]).filter(s=>s.status==='released'),all=sum(l,s=>(s.totalStreams??0)+1);
  return l.length?sum(l,s=>((s.totalStreams??0)+1)*part(s))/all:1;
}
// The last twelve months: what came in without a new record or a night on stage, and what it all cost you.
const QUIET=new Set(['publishing','licensing','catalog-income','holding-income','backed-artists','home-rent','draw','brand-sales']);
export function year(state){
  const from=state.month-12,out={quiet:0,worked:0,catalog:0,costs:0,all:0},l=Books.ensure(state).ledger;
  for(let i=l.length-1;i>=0&&l[i].month>=from;i--){const e=l[i];if(e.account!=='personal'||e.month>=state.month)continue;const k=Books.KINDS[e.kind];
    if(k.side==='in'||e.kind==='draw'){out.all+=e.amount;if(QUIET.has(e.kind))out.quiet+=e.amount;if(['streaming','publishing','licensing','catalog-income'].includes(e.kind))out.catalog+=e.amount;}else if(e.kind==='brand-costs')out.quiet+=e.amount;else if(e.kind==='living'||e.kind==='team'||e.kind==='repayment'||e.kind==='interest')out.costs-=e.amount;}
  out.quiet=Math.max(0,out.quiet);return out;
}
// Business, 0–100: what you've built, whether the music is yours, and how much comes in while you sleep.
export function business(state,b=built(state)){
  const y=state.finance?year(state):null;
  return round(.45*scale(b.companies+b.holdings,4.7,8.6)+.2*scale(b.own,4.7,8.6)+.2*100*ownership(state)*Math.min(1,(state.songs??[]).filter(s=>s.status==='released').length/8)+.15*100*clamp(y?.all?y.quiet/y.all*1.6:0,0,1));
}
// Music, 0–100: who listens, what they think of it, and whether it changed anything.
export const music=(state,d=dimensions(state))=>round(.5*d.commercial+.3*d.acclaim+.2*Math.max(d.influence,d.originality));

// ---------- the ways it turns out ----------
export const KNOWN=1e5,MILLION=1e6;
export const OUTCOMES={
  struggling:{label:'Famous and broke',line:'Everybody knows your name, and nobody knows where the money went.',art:'badges/wealth',next:'Go through the books and let somebody watch them. Selling your songs would fix this month, not next year.'},
  owner:{label:'Retired on the catalog',line:'You don\'t need to make another record. The old ones pay for everything.',art:'badges/catalog-owned',next:'Look after what you own.'},
  mogul:{label:'Industry mogul',line:'Other people\'s records pay you too.',art:'badges/empire',next:'Keep good people in charge of what you own.'},
  superstar:{label:'Commercial superstar',line:'Everyone knows the songs.',art:'badges/star-artist',next:'Own more of it. Fame passes, masters don\'t.'},
  underground:{label:'Respected underground artist',line:'Not the biggest name. One of the best.',art:'badges/network',next:'Keep your masters, and let the few who care find you.'},
  independent:{label:'Independent millionaire',line:'Nobody owns you, and it paid.',art:'badges/own-masters',next:'A label or somebody else\'s catalog could make it grow without you.'},
  working:{label:'Working artist',line:'It pays some of the bills, some of the time.',art:'badges/first-royalty',next:'Make better records, play more shows, and keep what you make.'}
};
// Famous, and nothing in the bank: less than a year of living left, companies and investments included. The songs may
// still be worth plenty.
export function strapped(state,b=built(state)){
  const cost=C.livingCost(state)+Team.wages(state);if((state.stats.peakFans??0)<KNOWN||state.month<36)return false;
  return b.cash+b.companies+b.holdings-b.debts<cost*12;
}
export const quietFor=state=>state.month-Math.max(-99,...(state.songs??[]).filter(s=>s.status==='released').map(s=>s.releasedMonth??0));
// Every outcome with how well it describes you. Those that don't fit at all score nothing.
export function outcomes(state){
  const d=dimensions(state),b=built(state),biz=business(state,b),own=ownership(state),m=money(b.worth),released=(state.songs??[]).filter(s=>s.status==='released').length,y=year(state),apart=b.companies+b.holdings;
  const fit={
    struggling:strapped(state,b)?120:0,
    owner:released>=8&&(quietFor(state)>=18||state.ended==='retired'&&quietFor(state)>=6)&&y.catalog+y.quiet>=y.costs*1.5&&b.own+b.holdings>=b.worth*.4&&b.worth>=MILLION?110:0,
    mogul:apart>=2e7&&biz>=music(state,d)+3?.55*biz+.45*m+10:0,
    superstar:d.commercial>=70?.85*d.commercial+.15*m+4:0,
    underground:d.acclaim>=70&&d.commercial<72&&d.acclaim-d.commercial>=8&&released>=8?d.acclaim+.3*(d.acclaim-d.commercial)-5:0,
    independent:own>=.75&&b.worth>=MILLION&&released>=5?.6*m+30*own:0,
    working:20
  };
  return Object.entries(fit).filter(([,n])=>n>0).map(([id,score])=>({id,score:round(score),...OUTCOMES[id]})).sort((x,z)=>z.score-x.score);
}

// ---------- the desk ----------
// Hours of a month that go to running things instead of making music, and who takes them off you.
export function desk(state){
  const list=[],add=(id,label,n,helper=0,who=null)=>{if(n>.05)list.push({id,label,hours:n,left:round(n*(1-clamp(helper,0,.9))*10)/10,who:helper>.05?who:null});},I=state.imprint?House.ensure(state):null;
  if(I)add('label',I.name,2+I.roster.length*.7,.9*(I.staff.gm?.skill??0)/100,'your general manager');
  const owned=(state.holdings?.owned??[]).filter(x=>x.type!=='stake'),biz=Team.power(state,'business');if(owned.length)add('holdings','What you invested in',Math.min(6,owned.length*.5),.85*biz,'your business manager');
  if(state.merch?.brand)add('brand',state.merch.brand.name,3,.8*Math.max(Team.power(state,'creative'),Team.power(state,'marketing')),'your directors');
  const lines=(state.merch?.lines??[]).filter(l=>l.left>0).length;if(lines)add('merch','Things you sell',lines*.4,.8*Team.power(state,'marketing'),'your marketing director');
  const deals=state.sponsors?.deals?.length??0;if(deals)add('sponsors','Sponsors',deals*.6,.6*Team.power(state,'publicist'),'your publicist');
  const open=state.disputes?.open?.length??0;if(open)add('disputes','Disputes',open*1.5,.7*Team.power(state,'attorney'),'your attorney');
  const staff=Object.keys(state.team?.staff??{}).length;if(staff)add('team','Looking after your team',staff*.3,.5*Team.power(state,'assistant'),'your assistant');
  const left=round(sum(list,x=>x.left)*10)/10;return {list,hours:round(sum(list,x=>x.hours)*10)/10,left,energy:Math.min(8,round(left*.3)),load:round(left*.45*10)/10};
}
export const deskWord=n=>n<1?'Runs without you':n<4?'A few calls a week':n<8?'Most mornings':'A second job';

// ---------- the month ----------
// Told once it has lasted a season, so a slow month doesn't change who you are.
export function monthly(state){
  if(state.ended||state.month%3||state.month<6)return null;const s=state.standing??={id:null,since:0,next:null,seen:{},told:0},now=outcomes(state)[0].id;
  if(now===s.id){s.next=null;return null;}if(s.next!==now&&s.id){s.next=now;return null;}
  const was=s.id;s.id=now;s.since=state.month;s.next=null;s.seen[now]??=state.month;if(!was&&now==='working')return null;
  const o=OUTCOMES[now];C.addLog(state,`People have a new way to describe you: ${o.label.toLowerCase()}. ${o.line}`,now==='struggling'?'bad':'good');
  if(now==='struggling')Press.event(state,'moneyTrouble',{});else if(was==='struggling')Press.event(state,'backOnFeet',{});return now;
}
export function view(state){
  const d=dimensions(state),b=built(state),list=outcomes(state);
  return {music:music(state,d),business:business(state,b),worth:b.worth,ownership:ownership(state),now:list[0],others:list.slice(1).filter(o=>o.id!=='working').slice(0,2),desk:desk(state),kept:(state.stats.earnings??0)>0?b.worth/state.stats.earnings:null,parts:b,open:Disputes.view(state).open.length};
}
