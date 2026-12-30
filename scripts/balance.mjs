// Seven ways to have a career, played for twenty years by the game's own rules (docs/balance.md).
//   npm run balance                    12 careers of each, side by side on every core
//   RUNS=40 npm run balance            more careers, steadier numbers
//   ONLY=legend,diss npm run balance   some of them
//   EFFORT=.4 npm run balance         a casual player: fewer songs, fewer shows, one kind of promotion
//   DIFFICULTY=hardcore               casual, normal, realistic or hardcore
//   CARELESS=1                         players who never act on a warning
//   WRITING=secret                     every song by somebody else (none, notebook, picks, hook or secret)
//   REPLY=kind                         how they answer people (kind or careless), or nothing for never
//   EGO=take                           how they answer a difficult producer (take, push or walk), or off for none
//   DETAIL=1                           what each one did
// Nobody gets free money, free actions or a lucky roll. The policies are plain: a sensible player with a plan, not a perfect one.
import {fork} from 'child_process';import {fileURLToPath} from 'url';import os from 'os';
import * as C from '../career.js';
import * as W from '../world.js';
import * as B from '../beats.js';
import * as R from '../rivals.js';
import * as L from '../labels.js';
import * as K from '../contracts.js';
import * as Live from '../live.js';
import * as Sh from '../show.js';
import * as Book from '../booking.js';
import * as Camp from '../campaigns.js';
import * as Music from '../music-world.js';
import * as Art from '../artistry.js';
import * as Arc from '../career-arc.js';
import * as Rights from '../rights.js';
import * as Team from '../team.js';
import * as Roll from '../rollout.js';
import * as Merch from '../merch.js';
import * as Spon from '../sponsors.js';
import * as P from '../imprint.js';
import * as House from '../house.js';
import * as Hold from '../holdings.js';
import * as Living from '../living.js';
import * as Disputes from '../disputes.js';
import * as Standing from '../standing.js';
import * as Books from '../finance.js';
import * as W2 from '../writers.js';
import * as D from '../song-drafts.js';
import * as Scandal from '../scandal.js';
import * as Pen from '../pen.js';
import * as Pol from '../politics.js';
import {EGO as Ego} from '../egos.js';
import * as Rep from '../replies.js';
import * as Dialogue from '../dialogue.js';
import * as Auth from '../authenticity.js';
import {ratingFor} from '../writer-data.js';
import {ATTRIBUTES,PRESETS} from '../model.js';
import {installCatalogue} from '../audio-catalogue.js';
import fs from 'fs';
installCatalogue(JSON.parse(fs.readFileSync(new URL('../assets/audio/metadata/instrumentals.json',import.meta.url))));   // the beats the marketplace really sells
const preset=id=>PRESETS.find(p=>p.id===id).picks;
// types: what they write, in rotation. rate: finished songs a month they aim for. shows: gigs a month.
export const ARCHETYPES={
  legend:{label:'Underground lyrical legend',ambition:'underground',picks:preset('pen'),types:['lyrical','lyrical','storytelling'],directions:['lyrical-showcase','timeless-classic','personal-statement'],rate:1.5,shows:1,channels:['magazine','blog','street'],project:'studio',every:18},
  superstar:{label:'Mainstream superstar',ambition:'superstar',picks:preset('artistry'),types:['commercial','commercial','lyrical'],directions:['commercial-hit','party-anthem','personal-statement'],rate:2,shows:1.5,channels:['radio','social','viral'],project:'studio',every:16,signs:true},
  regional:{label:'Independent regional icon',ambition:'mogul',picks:preset('industry'),types:['commercial','storytelling'],directions:['hometown-anthem','street-record','community-message'],rate:1.5,shows:3.5,channels:['street','radio'],project:'mixtape',every:14},
  innovator:{label:'Experimental innovator',ambition:'goat',picks:{lyricism:1,flow:0,wordplay:0,storytelling:1,delivery:1,technical:1,hitmaking:0,creativity:3,freestyle:0,stage:1,business:0,versatility:3},types:['experimental','experimental','lyrical'],directions:['experimental-record','experimental-record','personal-statement'],rate:1.5,shows:1.5,channels:['blog','magazine'],project:'concept',every:16},
  melodic:{label:'Melodic hitmaker',ambition:'balanced',picks:{lyricism:0,flow:2,wordplay:0,storytelling:1,delivery:2,technical:0,hitmaking:3,creativity:1,freestyle:0,stage:1,business:0,versatility:2},types:['commercial','storytelling','commercial'],directions:['love-song','love-song','commercial-hit'],rate:2,shows:1.5,channels:['social','radio'],project:'ep',every:8,styles:['melodic','soul','pop']},
  diss:{label:'Controversial diss specialist',ambition:'balanced',picks:{lyricism:2,flow:1,wordplay:3,storytelling:0,delivery:2,technical:1,hitmaking:0,creativity:0,freestyle:2,stage:0,business:0,versatility:0},types:['lyrical','commercial'],directions:['street-record','commercial-hit'],rate:1.5,shows:1.5,channels:['street','social','blog'],project:'mixtape',every:16,diss:4},
  veteran:{label:'Veteran who reinvents',ambition:'goat',picks:preset('all-rounder'),types:['lyrical','commercial'],directions:['street-record','commercial-hit'],rate:1.5,shows:1.5,channels:['magazine','social','radio'],project:'studio',every:18,
    turns:[{types:['storytelling','lyrical'],directions:['personal-statement','timeless-classic'],styles:['soul','boombap']},{types:['experimental','lyrical'],directions:['experimental-record','lyrical-showcase'],styles:['experimental','electro']},{types:['commercial','storytelling'],directions:['love-song','hometown-anthem'],styles:['melodic','soul']}]}
};
for(const a of Object.values(ARCHETYPES)){const cost=ATTRIBUTES.reduce((n,x)=>n+x.options[a.picks[x.id]].cost,0);if(cost>36)throw new Error(`${a.label} spends ${cost} of 36 points`);}
// A purchase copies the career so it can be undone. Twenty years of songs don't take part, so they step aside: a purchase only reads the best review.
export function buyLight(s,id){
  const {songs,songwriting}=s,theirs=s.rivals?.songs;if(theirs)s.rivals.songs=[];s.songs=[...songs].filter(x=>x.status==='released').sort((a,b)=>(b.critic??0)-(a.critic??0)).slice(0,1);s.songwriting={drafts:[],favorites:[]};
  try{return B.buy(s,id);}finally{s.songs=songs;s.songwriting=songwriting;if(theirs)s.rivals.songs=theirs;}
}
// How a sensible owner runs a label: a manager first, fair offers to the people they like, a project for anyone idle, and the
// answer that keeps the peace when it can be paid for.
export function runLabel(s,attempt=(k,f)=>{try{f();return true;}catch{return false;}}){
  const I=House.ensure(s),cash=()=>s.finance.company.cash;I.auto=!!I.staff.gm;s.finance.company.reserve=Math.max(5e4,Math.min(2e6,(I.lastGross??0)*4+5e4));
  for(const role of ['gm','ar','marketing','creative','dev','affairs'])if(!House.hireBlocked(s,role)){const p=House.people(s,role).sort((a,b)=>b.skill-a.skill)[0];const spent=House.bills(s);if(p&&p.pay*20<cash()+s.cash*.02&&p.pay+spent.staff<Math.max(1e4,(I.lastGross??0)*.25))attempt('x',()=>House.hire(s,p.id));}
  for(const [k,l] of [['scouting',['clubs','national']],['names',['steady','heavy']]])for(const v of l){const t=(k==='scouting'?House.SCOUTING:House.NAMES)[v];if((t.level??1)<=I.level&&(I.lastGross??0)>t.cost*(k==='names'?I.roster.length*20:20)*4&&I.budgets[k]!==v)attempt('x',()=>House.setBudget(s,k,v));}
  const best=House.partners(s).filter(p=>!p.blocked&&!House.breakFee(s)).sort((a,b)=>b.reach-a.reach)[0];if(best&&best.reach>House.partner(s).reach)attempt('x',()=>House.setPartner(s,best.id));
  for(const x of House.asks(s)){const want={raise:['yes'],creative:['theirs'],late:['time'],promo:['pay','promise'],collab:['pair','no'],feud:['talk'],bigger:['proud'],company:['back','later'],out:['fix','free'],renew:['ask','same']}[x.kind];for(const o of want)if(x.options.some(y=>y.id===o&&!y.why)&&attempt('x',()=>House.answer(s,x.id,o)))break;}
  for(const p of [...I.prospects].sort((a,b)=>b.talent-a.talent).slice(0,2)){if(I.roster.length>=House.tier(s).artists-1||I.roster.length>=3+I.level*1.5)break;let o=House.opening(s,p);if(o.advance>s.cash*.05+cash()*.5)continue;for(let i=0;i<3&&I.prospects.includes(p);i++){let r;if(!attempt('x',()=>r=House.propose(s,p.id,o)))break;if(r.result!=='counter')break;o=r.counter;if(o.advance>s.cash*.08+cash()*.5)break;}}
  for(const p of [...House.ready(s)]){const a=House.artist(s,p.artist);attempt('x',()=>House.release(s,p.id,House.suggestPlan(s,a,p)));}
  for(const a of I.roster)if(!House.active(s,a.id)&&s.month-a.lastOut>=5){const x=House.suggest(s,a);if(House.cost(s,a,x)<cash()*.6+s.cash*.02)attempt('x',()=>House.start(s,a.id,x));}
}
// How a careful person invests: a part of what they have, checked first, a bit of everything, and nothing at silly prices.
export function invest(s,attempt=(k,f)=>{try{f();return true;}catch{return false;}}){
  if(!Hold.open(s))return;const H=Hold.ensure(s);if(!H.market.length&&H.refresh<=s.month)Hold.refresh(s);const spare=()=>s.cash*.35-Hold.worth(s)*.15;
  for(const x of Hold.asks(s)){const own=Hold.get(s,x.ref),o=x.kind==='offer'?x.price>Hold.value(s,own)*1.15?'sell':'no':{claim:'settle',back:'half',founder:'promise',buyout:'take'}[x.kind];attempt('x',()=>Hold.answer(s,x.id,o));}
  for(const x of H.owned)if(x.type==='studio'&&x.condition<45&&!Hold.renovateBlocked(s,x.id))attempt('x',()=>Hold.renovate(s,x.id));else if(x.type==='catalog'&&!Hold.useBlocked(s,x.id))attempt('x',()=>Hold.use(s,x.id,'film'));
  if(s.actionsLeft<3&&!Hold.running(s))return;
  for(const x of [...H.market].sort(()=>0)){
    if(x.type==='artist'){if(x.talent>=68&&Hold.fundCost(x,'small')<spare()*.2&&!Hold.fundBlocked(s,x.id,'small')){attempt('invest',()=>Hold.fund(s,x.id,'small'));return;}continue;}
    if(x.ask>spare()||x.ask<Hold.wealth(s)*.015)continue;if(!x.checked&&!Hold.checkBlocked(s,x.id))attempt('x',()=>Hold.check(s,x.id));if(x.flaw==='claim')continue;
    const back=x.ask/Math.max(1,x.type==='studio'?Hold.rent(s,x)*12-Hold.upkeep(s,x)*12:Hold.yearly(s,x));if(back<(x.type==='studio'?11:10)&&(x.trend??0)>-.06&&!Hold.buyBlocked(s,x.id)){attempt('invest',()=>Hold.buy(s,x.id));return;}
  }
}
// Where a sensible person lives: the best they can carry easily, bought when it's a small part of what they have. A careless one takes the best the landlord allows.
export function settleIn(s,careless,attempt=(k,f)=>{try{f();return true;}catch{return false;}}){
  const here=Living.current(s),rank=Living.kind(here.type).rank,list=[...Living.listings(s)].reverse().filter(x=>Living.kind(x.type).rank>rank);
  for(const x of Living.owned(s))if(here.id!==x.id&&!x.let){if(Living.kind(x.type).rank>rank&&!Living.moveBlocked(s,x.id)){attempt('x',()=>Living.moveTo(s,x.id));return;}attempt('x',()=>Living.setLet(s,x.id,true));}
  for(const x of list){
    if(!careless&&x.price<s.cash*.3&&!Living.buyBlocked(s,x.id)){attempt('x',()=>Living.buy(s,x.id));return;}
    if(x.rent!=null&&s.cash>x.rent*(careless?5:40)&&!Living.rentBlocked(s,x.id)){attempt('x',()=>Living.rent(s,x.id));return;}
  }
}
// How a sensible person answers: a fair price when it's affordable, a try at something better first, and hardly ever a judge.
const ANSWERS={delay:['ask','date','wait'],split:['half','once','give'],books:['audit','rules','back','sorry','second','fire'],advance:['bonus','pay','half','wait'],masters:['less','pay','best','leave'],freeagent:['fair','match','pass'],distributor:['cut','plan'],sample:['mine','clear','bargain','pull'],sponsor:['sorry','less','cut','end'],recruit:['better','match','sell'],staff:['talk','match','let']};
export function settle(s,attempt=(k,f)=>{try{f();return true;}catch{return false;}}){
  for(let i=0;i<4;i++)for(const c of Disputes.waitingOnYou(s)){const o=ANSWERS[c.kind].map(id=>c.options.find(x=>x.id===id&&!x.why&&!(x.cost>s.cash*.25))).find(Boolean);if(o)attempt('x',()=>Disputes.answer(s,c.id,o.id));}
  for(const x of Disputes.pulled(s))if(!Disputes.replaceBlocked(s,x.id)&&Disputes.replaceCost(s)<s.cash*.1)attempt('x',()=>Disputes.replace(s,x.id));
}
// What somebody does about business, whatever music they make. Without one, a careful player does everything there is to do.
export const BUSINESS={
  artist:{title:'Only makes music',team:false,label:false,invest:false,merch:false,brand:false,signs:false},
  signed:{title:'Signs what is offered',team:false,label:false,invest:false,merch:false,brand:false,signs:true},
  independent:{title:'Owns the masters, sells the shirts',label:false,invest:false,brand:false,signs:false},
  investor:{title:'Buys other people\'s songs',label:false,brand:false,signs:false},
  mogul:{title:'Builds a label',signs:false},
  spender:{title:'Never looks at the money',signs:false,careless:true},
  early:{title:'Stops after twelve years',label:false,brand:false,signs:false,stop:12}
};
// Each of the seven also goes about business in their own way: the money should look as different as the music does.
export const WAYS={legend:'independent',superstar:'signed',regional:'mogul',innovator:'artist',melodic:'investor',diss:'spender',veteran:'early'};
// Notebook steps copy the career so they can be undone. Nothing here is ever undone, so only the outside is copied. (It takes these runs from a minute to seconds.)
export function inPlace(s,f){const real=globalThis.structuredClone;globalThis.structuredClone=(x,...o)=>x&&x===s?{...x}:real(x,...o);try{return f();}finally{globalThis.structuredClone=real;}}
// Who writes the songs. 'none': the artist, as always. 'hook': a credited hook specialist on every song with one.
// 'secret': somebody else writes all of it and nobody is told, with an agreement signed. The best they can comfortably pay.
// 'notebook' and 'picks' have nobody hired, in the same notebook: the artist drafts it all, or you choose every line, the best of what's offered.
const EGO=process.env.EGO??'take';if(EGO==='off')Ego.on=false;
export const WRITING=['none','notebook','picks','hook','secret'];
export function commission(s,type,direction,how){
  const subjects=Pen.subjects(),concept=subjects[s.month%subjects.length],d=D.createDraft(s,{type,concept,...(direction&&Art.directionsFor(type).some(x=>x.id===direction)?{direction}:{})}),kind=how==='hook'?'hook':'full',deal={kind,agreement:true};
  if(how==='notebook'){D.fillDraft(s,d.id);return d.id;}
  if(how==='picks'){for(const x of d.sections)if(!x.repeatOf)for(let i=0;i<12;i++){const sec=d.sections.find(y=>y.id===x.id);if(D.sectionLines(sec)>=sec.target)break;const o=D.optionsFor(s,d,x.id).options.sort((p,q)=>D.lineCraft(d,x.id,q.entry).score-D.lineCraft(d,x.id,p.entry).score)[0];if(!o)break;D.choosePassage(s,d.id,x.id,o.entry.id);}D.fillDraft(s,d.id);return d.id;}
  const pick=W2.around(s).filter(w=>!W2.hireBlocked(s,d,{...deal,writerId:w.id})&&W2.fee(s,w,kind,d,'usual',{agreement:kind==='full'})<Math.max(400,s.cash*.08)).sort((a,b)=>score(b)-score(a))[0];
  function score(w){return kind==='hook'?ratingFor(w,d,true):ratingFor(w,d)+ratingFor(w,d,true)*.6;}
  if(!pick){D.ensure(s).drafts=D.ensure(s).drafts.filter(x=>x.id!==d.id);return null;}
  if(kind==='hook')for(const x of d.sections)if(!D.isHook(x))D.fillDraft(s,d.id,{sectionId:x.id});
  W2.hire(s,d.id,{...deal,writerId:pick.id});return d.id;
}
// Asked about it: pay to end it when that's easy, own up when it isn't. A warning gets bought off the same way.
export function face(s,attempt){
  for(const x of W2.warnings(s))if(W2.quietPrice(s,x.h)<s.cash*.05)attempt('x',()=>W2.settle(s,x.song.id,x.h.id));
  const x=Scandal.current(s);if(!x||x.answer)return;const o=Scandal.options(s).filter(y=>!y.why).map(y=>y.id),id=!x.real?'deny':o.includes('settle')&&Scandal.settlePrice(s,W2.secretsOf(s.songs.find(q=>q.id===x.songId)??{})[0]??{fee:1e9})<s.cash*.1?'settle':'admit';
  if(o.includes(id))attempt('x',()=>Scandal.answer(s,id));
}
// REPLY=kind answers everything warmly and keeps what it promises where the plan allows; REPLY=careless promises everything and makes no effort.
const REPLY=process.env.REPLY??null;Rep.REPLY.on=!!REPLY;
if(REPLY)Dialogue.install(fs.readdirSync('content/dialogue').flatMap(d=>fs.readdirSync(`content/dialogue/${d}`).flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/${d}/${f}`)).entries)),{allowDrafts:true});
function answer(s,r,attempt){
  for(const l of [...(s.dialogue?.lines??[])].slice(-6)){const o=Rep.options(s,l).map(x=>x.id);if(!o.length)continue;
    const id=REPLY==='careless'?o.find(x=>x.startsWith('promise'))??o.at(-1):o.find(x=>['share','sorry','both','thanks','calm','nod','note'].includes(x))??o[0];
    attempt('x',()=>Rep.reply(s,l.n,id));}
}
export function play(id,run,{years=20,effort=1,difficulty='normal',careful=true,track=false,keep=false,business=null,writing='none'}={}){
  const biz=BUSINESS[business]??{};if(biz.careless)careful=false;const does=k=>careful&&biz[k]!==false;
  const full=ARCHETYPES[id],a={...full,rate:full.rate*effort,shows:full.shows*effort,every:full.every/effort,channels:effort<1?full.channels.slice(0,1):full.channels},r=B.seeded(`balance:${id}:${run}`),start=[1988,1996,2004,2012,2020,2024][run%6],home=['New York','Atlanta','Houston','Los Angeles','Chicago','Memphis'][(run*5)%6];
  const s=C.startCareer({name:'Test Artist',picks:{...a.picks},scene:home,era:'2020s'},{ambition:a.ambition,artistId:`balance-${id}-${run}`,startYear:start,difficulty});R.ensure(s);L.ensure(s);
  const did={write:0,record:0,release:0,shows:0,projects:0,diss:0,rests:0,breaks:0,books:0,varied:0,campaigns:0,deals:0,turns:0,beats:0,hires:0,rollouts:0,surprises:0,merch:0,sponsors:0,duties:0,brand:0,label:0,invest:0,written:0,scandals:0};const out=[];let n=0,style=a,lastProject=0,lowest=s.cash;
  const attempt=(what,f)=>{try{const out=f();if(did[what]!=null)did[what]++;return out??true;}catch(e){if(!/action|energy|Costs|cash|\$|recover|month|week|record|release|studio|battle|offer|room/i.test(e.message))throw e;return null;}};
  const can=x=>!C.blocked(s,x);
  const gig=()=>{const booked=Book.tonightBooking(s);
    // Quick play, as the game itself does it: the set if there is one, a freestyle if not.
    if(booked)attempt('shows',()=>{Book.start(s);const res=result();const fin=C.finishShow(s,res,r,Book.terms(s,res,r)??null);R.afterShow(s,fin.crowd);Book.afterShow(s,res,fin,r);});
    else attempt('shows',()=>{C.startShow(s);const fin=C.finishShow(s,result(),r);R.afterShow(s,fin.crowd);});};
  const result=()=>Live.setSongs(s).length?Sh.simulateShow(s,`${id}${run}${s.month}${s.week}`).result:C.simulatedFreestyle(s.build,.8);
  // What the career went through: months spent in each condition, the worst stretch, and how far it fell and came back.
  const months={},line=[];let seen=-1,moment=[];
  const watch=()=>{if(s.month===seen)return;seen=s.month;const now=Arc.conditions(s);for(const c of now)if(c.at==='now'||c.id==='plateau')months[c.id]=(months[c.id]??0)+1;moment.push(s.arc.moment);
    if(track&&s.month%12===0)line.push({y:s.month/12,fans:s.fans,respect:s.respect,loyalty:s.loyalty,strain:s.arc.strain,fatigue:s.arc.fatigue,moment:s.arc.moment,leak:s.arc.leak,cash:s.cash,c:now.map(c=>`${c.id}${c.at==='now'?'!':''}`).join(' ')});};
  // A careful player reads the Career tab once a month and does what it says.
  const respond=()=>{for(const c of Arc.conditions(s)){
    if(c.id==='burnout'&&(c.at==='now'||s.arc.strain>50)&&!Arc.breakBlocked(s)){Arc.takeBreak(s);did.breaks++;return;}
    if(c.id==='money'&&!Arc.booksBlocked(s))attempt('books',()=>Arc.reviewBooks(s));
    if(c.id==='fatigue'){style={...style,types:[...style.types.slice(1),style.types[0]],directions:[...new Set([...style.directions.slice(1),'personal-statement',style.directions[0]])]};did.varied++;}
    if(c.id==='decline'&&!a.turns&&s.arc.bet?.status!=='open'&&s.month-(s.arc.bet?.month??-99)>24)for(const g of Music.trends(s).map(x=>x.id)){const mode=['personal','underground','commercial','earlier','emerging'].find(m=>!Music.reinventionBlocked(s,{mode:m,genre:g}));if(mode&&attempt('turns',()=>C.reinvent(s,{mode,genre:g}))){style={...style,styles:[Music.GENRES[g].style]};break;}}}};
  while(s.month<years*12&&!s.ended){
    const week=C.weekOf(s),due=k=>(s.month*4+week)*k/4;
    if(a.turns&&s.month>=48&&s.month%60===48&&week===0){const t=a.turns[did.turns%a.turns.length];for(const g of Music.trends(s).map(x=>x.id)){const mode=['personal','underground','commercial','earlier','emerging'].find(m=>!Music.reinventionBlocked(s,{mode:m,genre:g}));if(mode){if(attempt('turns',()=>C.reinvent(s,{mode,genre:g}))){style={...a,...t};break;}}}}
    if(careful&&week===0)respond();
    if(writing!=='none')face(s,attempt);
    if(REPLY)answer(s,r,attempt);
    {const e=Pol.pending(s);if(e?.id==='catch'){const c=e.choices.find(x=>x.id===EGO);if(!c.blocked){Pol.choose(s,EGO,r);did.catches=(did.catches??0)+1;}}else if(e?.id==='brag')Pol.choose(s,{take:'let',push:'public'}[EGO]??'call',r);}
    if(week===0&&s.month%6===3&&biz!==BUSINESS.artist)settleIn(s,!careful,attempt);
    // A team, one seat at a time, when two years of the salary is a small part of what's in the bank. They do what they can alone.
    if(does('team')&&week===0&&!s.ended){for(const m of Team.asking(s))Team.answerRaise(s,m.role,m.ask.want*24<s.cash*.3?'yes':'half');
      for(const role of Object.keys(Team.ROLES)){if(Team.hireBlocked(s,role))continue;const p=Team.candidates(s,role).filter(x=>!x.blocked&&(Team.wages(s)+x.pay)*24<s.cash*.3).sort((a,b)=>b.pay-a.pay)[0];
        if(p&&attempt('hires',()=>Team.hire(s,role,p.id))){for(const t of Team.tasksOf(role))Team.setTask(s,role,t.id,'do');break;}}}
    // A label once there's money for it: people first, then records, then everybody's opinions.
    if(does('label')&&week===0&&!s.ended){if(!s.imprint&&s.cash>P.IMPRINT_COST*4&&!P.foundBlocked(s))attempt('label',()=>P.found(s,''));if(s.imprint)runLabel(s,attempt);}
    if(careful&&week===1&&!s.ended){if(does('invest'))invest(s,attempt);settle(s,attempt);}
    // Something to sell, sponsors that suit, and what was promised to them. A clothing line once there's money to lose.
    if(does('merch')&&week===0&&!s.ended&&s.fans>=3000){const m=Merch.ensure(s),low=Merch.low(s);
      if(low&&s.cash>Merch.again(s,low.l.id,Merch.runFor(low.n))*5)attempt('x',()=>Merch.reorder(s,low.l.id,Merch.runFor(low.n)));
      if(m.lines.filter(l=>l.left).length<3){const best=Merch.products(s).filter(p=>!Merch.PRODUCTS[p].project&&!m.lines.some(l=>l.product===p)).map(product=>({product,design:Merch.designs(s).filter(d=>d.now&&d.id!=='feud').sort((x,y)=>y.now.fit-x.now.fit)[0].id,ref:null,quality:'good',price:'fair',limited:false,run:250})).map(x=>({...x,run:Merch.runFor(Merch.demand(s,x).n*1.4)})).filter(x=>Merch.quote(s,x).profit>0&&Merch.quote(s,x).cost<s.cash*.15)[0];if(best&&!Merch.orderBlocked(s,best))attempt('merch',()=>Merch.order(s,best));}
      for(const p of Merch.places(s))if(!p.on&&p.cost<s.cash*.05)attempt('x',()=>Merch.openPlace(s,p.id));
      for(const o of [...Spon.ensure(s).offers])if(!Spon.signBlocked(s,o.id)&&s.sponsors.deals.length<2)attempt('sponsors',()=>Spon.sign(s,o.id));
      for(const x of Spon.open(s))if(x.own&&!Spon.doBlocked(s,x.deal,x.n))attempt('duties',()=>Spon.perform(s,x.deal,x.n));
      if(does('brand')&&!m.brand&&s.cash>Merch.lineCost(s)*15&&!Merch.foundBlocked(s))attempt('brand',()=>Merch.found(s,'Test Clothes','street'));
      if(does('brand')&&m.brand&&s.cash>Merch.seasonCost(s,'full')*8&&!Merch.seasonBlocked(s,'full'))attempt('x',()=>Merch.season(s,'full'));}
    // Songs: say yes to people who want to use one, and let somebody collect the publishing.
    if(week===0){for(const q of [...Rights.ensure(s).requests])Rights.answer(s,q.id,'yes');if(careful&&!s.rights.publisher&&!Rights.publishingBlocked(s,'ledger-lane'))attempt('x',()=>Rights.signPublisher(s,'ledger-lane'));}
    // A deal, if that's the plan and one is on the table.
    if((biz.signs??a.signs)&&!s.deal)for(const o of [...(s.labels?.offers??[])]){if(attempt('deals',()=>{K.open(s,o.id??o.label,r);K.sign(s,o.id??o.label,r);}))break;}
    if(!(biz.stop&&s.month>=biz.stop*12))for(const o of Book.openOffers(s))if(o.kind==='headline'?Book.expectedDoor(o)>o.hire*.1:o.kind!=='private'||s.cash<2000)attempt('x',()=>Book.accept(s,o.id));
    for(const g of C.GEAR)if(s.cash>g.cost*4&&!C.gearBlocked(s,g.id))C.buyGear(s,g.id);
    if(biz.stop&&s.month>=biz.stop*12){W.endWeek(s,r);watch();continue;}
    for(let k=0;k<14&&s.actionsLeft>0;k++){
      const before=s.actionsLeft,held=new Set(s.rollout?.kind==='project'?Art.Album.project(s,s.rollout.id).items.map(i=>i.songId):[]),ready=s.songs.filter(x=>x.status==='recorded'&&!held.has(x.id)),written=s.songs.filter(x=>x.status==='written');
      if(Art.Studio.pending(s)){const c=Art.Studio.pending(s).choices;attempt('x',()=>Art.Studio.choose(s,c[Math.floor(r()*c.length)].id));}
      if(Book.tonightBooking(s)&&s.energy>=30&&can('perform')){gig();if(s.actionsLeft<before)continue;}
      if(s.energy<30){if(!attempt('rests',()=>C.rest(s)))break;continue;}
      const broke=s.cash<500;
      if((did.shows<due(a.shows)||broke)&&can('perform')){gig();if(s.actionsLeft<before)continue;}
      // A project when there is enough for one: the best of a few running orders, as a player would try.
      if(!s.rollout&&s.month-lastProject>=a.every&&ready.length>=(a.project==='ep'?4:8)&&can('release')){
        const ok=attempt('projects',()=>{if(!careful)promote();const p=Art.Album.create(s,{type:a.project,title:`Project ${did.projects+1}`});for(const x of [...ready].sort((x,y)=>y.quality-x.quality).slice(0,a.project==='ep'?5:9))Art.Album.addSong(s,p.id,x.id);
          const live=Art.Album.project(s,p.id);let best=null;for(let t=0;t<12;t++){const v=Art.Album.evaluate(s,live).score;if(!best||v>best.v)best={v,items:[...live.items]};live.items=[...best.items].sort(()=>r()-.5);}live.items=best.items;
          // A surprise when it would be an event, a rollout when there's money for one, else straight out.
          if(careful&&!Roll.surpriseBlocked(s,'project',p.id)&&Roll.surprise(s,'project',p.id).power>.6){Roll.surpriseDrop(s,'project',p.id,r);did.surprises++;return;}
          const ro=Roll.suggest(s,'project',p.id,6,s.cash*.15);if(careful&&ro.steps.length>=5&&!Roll.planBlocked(s,ro)){Roll.start(s,ro);did.rollouts++;return;}
          C.releaseProject(s,p.id,r);});
        lastProject=s.month;if(ok)continue;}
      if(ready.length&&did.release<due(a.rate*.55)&&can('release')){const x=[...ready].sort((x,y)=>y.quality-x.quality)[0];promote();
        if(attempt('release',()=>x.type==='diss'?R.releaseDiss(s,x.id,r):C.release(s,x.id,r))){if(x.quality>=55)attempt('x',()=>Live.addToSet(s,x.id));continue;}}
      if(written.length&&can('record')){const x=written[0];if(!B.unused(s).length&&s.cash>1500){const wish=style.styles,all=B.PRODUCERS.flatMap(p=>B.library(s,p.id)).filter(b=>b.lease<s.cash*.15&&!B.buyBlocked(s,b,'lease'));const pick=(wish?all.filter(b=>wish.includes(b.style)):[])[0]??all.sort((p,q)=>q.quality-p.quality)[0];if(pick)attempt('beats',()=>buyLight(s,pick.id));}
        const room=['elite','pro','local','home'].find(q=>!C.roomBlocked(s,x.id,q)&&C.roomCost(s,q)<=Math.max(80,s.cash*.12))??'home';if(attempt('record',()=>C.record(s,x.id,r,{beat:B.bestFor(s,x).id,room:C.rooms(s).includes(room)?room:null})))continue;}
      if(a.diss&&did.diss<due(1/a.diss)&&s.month>5&&can('write')){const t=R.suggestedTarget(s);if(t&&attempt('diss',()=>R.writeDiss(s,t,'lyrical',r)))continue;}
      // What a writer sent back is kept as a song: that's the writing for the month. Two at a time are out with somebody.
      if(out.length&&can('write')){const j=out.findIndex(q=>D.find(s,q)&&!D.readiness(s,D.find(s,q)));if(j>=0){const q=out.splice(j,1)[0];if(attempt('written',()=>inPlace(s,()=>D.finishDraft(s,q)))){D.ensure(s).drafts=D.ensure(s).drafts.filter(x=>x.id!==q);continue;}}}
      if(writing!=='none'&&did.write+did.written+out.length<due(a.rate*1.25)&&out.length<2&&(writing==='notebook'||writing==='picks'||can('negotiate'))){const i=n,type=style.types[i%style.types.length];if(writing!=='hook'||type==='commercial'){const q=attempt('x',()=>inPlace(s,()=>commission(s,type,style.directions[i%style.directions.length],writing)));if(q&&q!==true){n++;out.push(q);continue;}}}
      if(did.write+did.written+out.length<due(a.rate*1.25)&&can('write')){const i=n++;if(attempt('write',()=>C.write(s,style.types[i%style.types.length],r,{direction:style.directions[i%style.directions.length]})))continue;}
      if(s.energy<75){if(attempt('rests',()=>C.rest(s)))continue;}
      break;
    }
    function promote(){if(!Camp.independent(s)||s.campaign)return;const open=a.channels.filter(c=>Camp.open(s,c)),pick=open.length?open:Camp.available(s).slice(0,1);for(const level of ['heavy','standard','light'])if(Camp.LEVELS[level]&&Camp.cost(s,pick,level)<s.cash*.2&&!Camp.blocked(s,pick,level)){attempt('campaigns',()=>Camp.book(s,pick,level));return;}
      if(!Camp.blocked(s,pick.slice(0,1),'standard')&&Camp.cost(s,pick.slice(0,1))<s.cash*.25)attempt('campaigns',()=>Camp.book(s,pick.slice(0,1)));}
    W.endWeek(s,r);lowest=Math.min(lowest,s.cash);watch();
  }
  const l=C.legacy(s),id2=Art.identity(s),shelf=Art.overview(s).shelf;
  return {...(keep?{state:s}:{}),id,run,start,ended:s.ended,years:+(s.month/12).toFixed(1),own:l.score,...l.dimensions,way:business,home:l.home,business:l.business,worth:Books.netWorth(s).total,outcome:Standing.view(s).now.label,title:l.title,tier:l.tier,greatest:l.paths[0].score,months,flops:s.arc.history.filter(x=>x.kind==='failed').length,back:l.resurgences,slump:Math.round(Math.min(...moment)),fall:Math.round(100*(1-s.fans/Math.max(1,s.stats.peakFans))),track:line,history:s.arc.history.map(x=>`${Math.round(x.month/12)}y ${x.kind}`),fans:s.fans,peak:s.stats.peakFans,money:s.stats.earnings,loyalty:Math.round(s.loyalty),out:s.songs.filter(x=>x.status==='released').length,critic:Math.round(s.songs.filter(x=>x.critic!=null).reduce((q,x,_,z)=>q+x.critic/z.length,0)),
    hits:s.stats.breakouts,sound:id2.name,strength:id2.strength,eras:id2.eras.length,classics:shelf.filter(x=>Art.Legacy.loved(x.status)).length,lowest,did,plaques:(s.plaques??[]).length,writing,quality:Math.round(s.songs.filter(x=>x.status==='released').reduce((n,x,_,l)=>n+(x.critic??0)/l.length,0)),scandals:(s.scandal?.past??[]).filter(x=>x.real).length,trust:Math.round(Auth.value(s))};
}
const mid=(list,k)=>{const v=list.map(x=>x[k]).sort((a,b)=>a-b);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2:0;};
export const DIMS=['commercial','acclaim','influence','originality','financial','longevity'];
export function summary(rows){
  return Object.fromEntries(Object.keys(ARCHETYPES).filter(id=>rows.some(r=>r.id===id)).map(id=>{const x=rows.filter(r=>r.id===id),troubled=k=>x.filter(r=>r.months[k]).length/x.length;
    return [id,{label:ARCHETYPES[id].label,way:x[0].way,survive:x.filter(r=>r.ended!=='broke').length/x.length,low:Math.min(...x.map(r=>r.own)),troubled:Object.fromEntries(['burnout','fatigue','failed','decline','money','plateau'].map(k=>[k,troubled(k)])),back:x.filter(r=>r.back).length/x.length,
      titles:[...new Set(x.map(r=>r.title))],outcomes:[...new Set(x.map(r=>r.outcome))],...Object.fromEntries(['own','greatest',...DIMS,'peak','money','out','critic','hits','slump','fall','worth','business'].map(k=>[k,mid(x,k)]))}];}));
}
// What "balanced" means here. Different careers should be great at different things. None should be great at everything,
// and all should be worth playing.
// Never looking at the money is a choice, and it may end a career: those are not held to finishing or to keeping up.
export function verdict(sum,{years=20}={}){
  const all=Object.values(sum),problems=[],minds=x=>!BUSINESS[x.way]?.careless,mixed=new Set(all.map(x=>x.way)).size>1;
  for(const x of all){if(minds(x)&&x.survive<.85)problems.push(`${x.label}: only ${Math.round(x.survive*100)}% finish`);if(minds(x)&&x.own<50)problems.push(`${x.label}: ${x.own} on its own terms (50 expected)`);
    const weakest=Math.min(...DIMS.map(k=>x[k]));if(weakest>72)problems.push(`${x.label} is great at everything: its weakest side is ${weakest}`);}
  // Who is alone at the top of each kind of greatness. A tie leads nobody.
  const tops=DIMS.map(k=>{const best=Math.max(...all.map(x=>x[k])),at=all.filter(x=>x[k]===best);return at.length===1?at[0].label:null;});
  for(const x of all){const n=tops.filter(t=>t===x.label).length;if(all.length>=5&&n>3)problems.push(`${x.label} leads ${n} of the 6 kinds of greatness`);}
  const own=all.filter(minds).map(x=>x.own);if(Math.max(...own)-Math.min(...own)>25)problems.push(`own-terms scores are ${Math.max(...own)-Math.min(...own)} apart (25 allowed)`);
  // The same career for everybody isn't balance. Where they end up should look different.
  if(all.length>=5){
    for(const [k,times,what]of [['peak',4,'peak fans'],['money',2,'earnings'],...(mixed?[['worth',3,'net worth']]:[])]){const v=all.map(x=>x[k]);if(Math.max(...v)<times*Math.min(...v))problems.push(`${what} are too alike (${times}\u00d7 apart expected)`);}
    // These take a career to show.
    if(years>=15)for(const [k,gap]of [['commercial',15],['acclaim',15],['influence',20],['originality',30]]){const v=all.map(x=>x[k]);if(Math.max(...v)-Math.min(...v)<gap)problems.push(`${k} is too alike (${gap} points apart expected)`);}
    // Six ways a career can turn out, and more than one thing to be remembered for.
    if(years>=15){const t=new Set(all.flatMap(x=>x.titles)).size,o=new Set(all.flatMap(x=>x.outcomes)).size;if(t<4)problems.push(`remembered for only ${t} things (4 expected)`);if(mixed&&o<4)problems.push(`only ${o} ways it turned out (4 expected)`);}
    // Time alone shouldn't make anyone the greatest.
    if(years>=15&&all.every(x=>x.greatest>=90))problems.push('everyone ends as one of the greatest ever');
  }
  return problems;
}
const self=fileURLToPath(import.meta.url);
if(process.argv[2]==='worker'){for(const [id,run]of JSON.parse(process.argv[3]))process.send(play(id,run,{years:Number(process.env.YEARS??20),effort:Number(process.env.EFFORT??1),difficulty:process.env.DIFFICULTY??'normal',careful:!process.env.CARELESS,business:process.env.BUSINESS==='all'?null:process.env.BUSINESS??WAYS[id],writing:process.env.WRITING??'none'}));process.disconnect();}
else if(process.argv[1]===self){
  const runs=Number(process.env.RUNS??12),only=process.env.ONLY?.split(','),jobs=Object.keys(ARCHETYPES).filter(id=>!only||only.includes(id)).flatMap(id=>Array.from({length:runs},(_,i)=>[id,i])),cores=Math.max(1,Math.min(os.availableParallelism(),jobs.length)),rows=[];
  await Promise.all(Array.from({length:cores},(_,c)=>new Promise((ok,no)=>{const p=fork(self,['worker',JSON.stringify(jobs.filter((_,i)=>i%cores===c))]);p.on('message',m=>rows.push(m));p.on('exit',code=>code?no(new Error(`worker ${c} failed`)):ok());})));
  const sum=summary(rows),cell=(v,w)=>String(v).padStart(w),big=v=>v>=1e6?`${(v/1e6).toFixed(1)}M`:v>=1e3?`${Math.round(v/1e3)}K`:String(Math.round(v));
  console.log(`${process.env.DIFFICULTY??'normal'}, ${process.env.CARELESS?'ignoring every warning':'acting on warnings'}: median of ${runs}`);
  console.log(''.padEnd(32)+['alive','own','worst','best','commerc','acclaim','influen','original','financ','longev','peak','earned','worth','crit','hits','slump','fall%'].map(x=>cell(x,9)).join(''));
  for(const x of Object.values(sum))console.log(x.label.padEnd(32)+[`${Math.round(x.survive*100)}%`,x.own,x.low,x.greatest,...DIMS.map(k=>x[k]),big(x.peak),`$${big(x.money)}`,`$${big(x.worth)}`,x.critic,x.hits,x.slump,x.fall].map(v=>cell(v,9)).join(''));
  console.log('\nCareers that went through'.padEnd(33)+['burnout','fatigue','failed','decline','money','plateau','comeback'].map(x=>cell(x,9)).join('')+'   remembered as, and how it turned out');
  for(const x of Object.values(sum))console.log(x.label.padEnd(32)+[...Object.values(x.troubled),x.back].map(v=>cell(`${Math.round(v*100)}%`,9)).join('')+'   '+x.titles.join(', ')+' · '+x.outcomes.join(', ')+(x.way?` (${BUSINESS[x.way].title.toLowerCase()})`:''));
  if(process.env.DETAIL)for(const x of rows.sort((a,b)=>a.id.localeCompare(b.id)||a.run-b.run))console.log(x.id,x.start,x.ended??'',x.years,'own',x.own,'fans',big(x.fans),'low',x.lowest,x.title,x.tier,x.history.join(', '),JSON.stringify(x.did));
  const bad=verdict(sum,{years:Number(process.env.YEARS??20)});console.log(bad.length?`\nNot balanced:\n- ${bad.join('\n- ')}`:'\nBalanced: every path is viable and none is great at everything.');process.exitCode=bad.length?1:0;
}
