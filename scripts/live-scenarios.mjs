// The live journeys of docs/career-mode.md, section 18L: eight careers played through the game's own engine.
// Each scenario takes make(), which returns a fresh career (a copy of the browser's save, or a new one in node),
// plays weeks, shows, nights, tours and festivals with the same calls the screens use, and returns its checks,
// the numbers behind them (the balance pass reads these), and the career to keep for the screens to show.
// Used by scripts/live-journeys.mjs (in the browser, on the real save) and by live77.test.js (in node).
import * as C from '../career.js';
import * as Live from '../live.js';
import * as Sh from '../show.js';
import * as N from '../nights.js';
import * as Book from '../booking.js';
import * as T from '../tour.js';
import * as Fe from '../festivals.js';
import * as Inc from '../incidents.js';
import * as R from '../rivals.js';
import * as Lb from '../labels.js';
import * as Ind from '../industry.js';
import * as LC from '../livecareer.js';
import * as E from '../era.js';
import * as V from '../voice.js';
import {PRESETS} from '../model.js';
import {GRADES} from '../freestyle.js';

const rank=g=>GRADES.findIndex(x=>x.grade===g);
const picks=(s,id)=>{s.build.picks={...PRESETS.find(p=>p.id===id).picks};return s;};
// Released songs, put in the set.
function songs(s,n,{q=72,streams=0,type='commercial',title='Song'}={}){
  const out=[];
  for(let i=0;i<n;i++){
    const x={id:s.nextSongId++,title:`${title} ${i+1}`,type,quality:q,pen:q/100,parts:{lyrics:q,hook:q,delivery:q,production:q,mix:q},critic:q,status:'released',
      writtenMonth:Math.max(0,s.month-3),releasedMonth:Math.max(0,s.month-2),monthlyStreams:Math.round(streams/10),totalStreams:streams,decay:.7,fanStreams:Math.round(streams/10),discoveryStreams:0,breakout:false};
    s.songs.push(x);Live.addToSet(s,x.id);out.push(x);
  }
  return out;
}
const ready=s=>{s.actionsLeft=C.ACTIONS_PER_WEEK;s.energy=100;s.pendingShow=false;s.pendingNight=null;};
// A show played with the set, the way quick play plays it (show.js), or by hand at a given accuracy.
function playSet(s,{hand=null,terms=null,random=Math.random}={}){
  let result;
  if(hand==null)result=Sh.simulateShow(s,'sim').result;
  else{
    const sh=Sh.createShow(s,'all');
    while(sh.index<sh.songs.length)Sh.songDone(sh,{accuracy:hand,miss:Math.round((1-hand)*12),maxCombo:hand>.8?9:3,prompt:hand>.85?'perfect':hand>.6?'good':'miss'});
    Sh.freestyleDone(sh,{accuracy:hand});
    if(Sh.encoreReady?.(sh))Sh.encoreDone(sh,{accuracy:hand});else Sh.skipEncore(sh);
    result=Sh.result(sh);
  }
  return result;
}
function gig(s,opts={}){ready(s);C.startShow(s);const result=playSet(s,opts);const fin=C.finishShow(s,result,opts.random??Math.random,opts.terms??null);return {result,fin};}
// Tonight's Underground night, freestyled at a given accuracy.
function night(s,acc,random){ready(s);if(N.nightBlocked(s))return null;N.start(s);return N.finish(s,C.simulatedFreestyle(s.build,acc),random);}
const pressCount=s=>(s.press?.stories??[]).length;
const keepAlive=s=>{if(s.cash<500)s.cash=500;s.monthsBroke=0;};   // other income (streams, features) the scenario doesn't play

// ---------- 1. A pen-first artist becomes a great live act ----------
export function penToStage(make){
  const s=picks(make(),'pen'),r=V.seeded('lj1');
  s.month=Math.max(s.month,2);s.fans=1500;s.hype=20;s.respect=30;s.cash=3000;
  songs(s,4,{q:78,type:'lyrical',title:'Paper'});
  const first=gig(s,{random:r}).result;
  // Three months of the scene: a night most weeks, a rehearsal before the shows, a show every other week.
  for(let w=0;w<12;w++){
    night(s,.6,r);
    if(w%2===1){ready(s);Live.rehearse(s);gig(s,{random:r});}
    C.endWeek(s);keepAlive(s);
  }
  ready(s);Live.rehearse(s);const last=gig(s,{random:r}).result;
  const fam=Math.round(Live.setSongs(s).reduce((n,x)=>n+Live.familiarity(s,x),0)/Live.setSongs(s).length);
  return {name:'A pen-first artist becomes a great live act',state:s,numbers:{first:first.grade,firstPerf:+first.performance.toFixed(3),last:last.grade,lastPerf:+last.performance.toFixed(3),familiarity:fam,nights:Live.ensure(s).regulars},
    checks:[
      ['starts as a weak live act (C or lower)',rank(first.grade)>=2,first.grade],
      ['practice and preparation lift the show by a grade or more',rank(last.grade)<=rank(first.grade)-1,`${first.grade} → ${last.grade}`],
      ['the performance itself is better, not just the luck',last.performance-first.performance>=.08,`${first.performance.toFixed(2)} → ${last.performance.toFixed(2)}`],
      ['the songs are well rehearsed',fam>=60,fam]
    ]};
}

// ---------- 2. A famous artist bombs a big show, and recovers ----------
export function bombAndRecover(make){
  const s=picks(make(),'artistry'),r=V.seeded('lj2');
  s.month=Math.max(s.month,30);s.fans=600000;s.hype=80;s.respect=55;s.cash=200000;
  songs(s,8,{q:80,streams:4e6,title:'Hit'});for(const x of Live.setSongs(s))Live.addFamiliarity(s,x,70);
  const before={hype:s.hype,respect:s.respect,fans:s.fans,press:pressCount(s)};
  const big={crowd:9000,fee:45000,fans:1};   // a booked arena date
  const bomb=gig(s,{hand:.15,random:r,terms:big});
  const after={hype:s.hype,respect:s.respect,fans:s.fans};
  const conf=Sh.startMeters(s).confidence;
  C.endWeek(s);
  const back=[];for(let i=0;i<4;i++){back.push(gig(s,{hand:.86,random:r,terms:big}).result.grade);C.endWeek(s);}
  return {name:'A famous artist bombs a big show, and recovers',state:s,numbers:{bomb:bomb.result.grade,crowd:bomb.fin.crowd,hypeDrop:before.hype-after.hype,respectDrop:+(before.respect-after.respect).toFixed(1),confidenceAfter:conf,back:back.join(''),hypeBack:Math.round(s.hype)},
    checks:[
      ['a big room',bomb.fin.crowd>=3000,bomb.fin.crowd],
      ['the bomb is a D',bomb.result.grade==='D',bomb.result.grade],
      ['it costs hype and respect',after.hype<before.hype&&after.respect<before.respect,`hype ${before.hype}→${after.hype}, respect ${before.respect}→${after.respect.toFixed(1)}`],
      ['the flop is in the press',pressCount(s)>before.press],
      ['the next show starts shaken',conf<Sh.startMeters({...s,lastShow:{grade:'A'}}).confidence,conf],
      ['good shows after it bring the grades back',back.slice(1).every(g=>rank(g)<=1),back.join(' ')],
      ['the comeback is news too',(s.press?.stories??[]).some(x=>x.kind==='comeback')],
      ['the hype comes back',s.hype>after.hype,`${after.hype} → ${Math.round(s.hype)}`],
      ['the career survives it',s.fans>=before.fans*.95&&!s.ended,s.fans]
    ]};
}

// ---------- 3. Open mics to a headline night at the Underground, without a label ----------
export function sceneToHeadline(make){
  const s=picks(make(),'industry'),r=V.seeded('lj3');
  s.month=Math.max(s.month,1);s.week=0;s.fans=60;s.hype=5;s.respect=10;s.cash=1500;s.deal=null;
  songs(s,3,{q:64,title:'Basement'});
  let month=null,played=null,weeks=0,nights=0,shows=0;
  for(;weeks<4*36&&!played;weeks++){
    keepAlive(s);
    const b=Book.refresh(s);
    const mine=b.booked.find(x=>x.status==='booked'&&x.kind==='headline'&&x.venue==='underground');
    if(mine&&mine.week===C.weekIndex(s)){
      ready(s);Book.start(s);const res=playSet(s);const fin=C.finishShow(s,res,r,Book.terms(s,res,r));Book.afterShow(s,res,fin,r);played={month:s.month,grade:res.grade,crowd:fin.crowd};break;
    }
    // A night worth headlining: the room about two-thirds full or better.
    if(!mine){const o=Book.openOffers(s).find(x=>x.kind==='headline'&&x.venue==='underground'&&x.expected>=x.capacity*.65);if(o){try{Book.accept(s,o.id);month??=s.month;}catch{}}}
    if(night(s,.62,r))nights++;
    if(weeks%2===0&&!Book.tonightBooking(s)){gig(s,{random:r});shows++;}
    C.endWeek(s);
  }
  return {name:'Open mics to a headline night at the Underground, on the scene alone',state:s,numbers:{months:played?played.month:null,weeks,nights,shows,fans:s.fans,grade:played?.grade??null,crowd:played?.crowd??null},
    checks:[
      ['no label at any point',!s.deal],
      ['an Underground headline night gets booked',month!=null,month],
      ['and played to a real crowd',played&&played.crowd>=180,played&&`${played.grade}, ${played.crowd} people`],
      ['within three years of starting',played&&weeks<=4*36,`${Math.round(weeks/4)} months`],
      ['the scene did it: nights at the Underground',nights>=8,nights]
    ]};
}

// ---------- 4. A tour that makes money, and one that loses it ----------
function runTour(s,p,r){
  T.launch(s,p);
  for(let k=0;k<20&&s.tour.status==='road';k++){
    C.endWeek(s);keepAlive(s);T.refresh(s);
    if(s.tour.status!=='road')break;
    if(!T.playBlocked(s)){ready(s);T.start(s);const res=playSet(s);const fin=C.finishShow(s,res,r,T.terms(s));T.afterShow(s,res,fin);}
  }
  T.refresh(s);return s.tour.summary;
}
export function tours(make){
  const r=V.seeded('lj4');
  const good=picks(make(),'industry');good.month=Math.max(good.month,40);good.week=0;good.fans=90000;good.hype=55;good.respect=50;good.cash=30000;good.build.scene='Chicago';
  songs(good,6,{q:76,streams:8e5,title:'Road'});
  const p=T.plan(good,'regional');p.merch='small';p.crew.sound=true;
  const est=T.estimate(good,p),won=runTour(good,p,r);
  const bad=picks(make(),'industry');bad.month=Math.max(bad.month,40);bad.week=0;bad.fans=12000;bad.hype=10;bad.respect=30;bad.cash=30000;bad.build.scene='Chicago';
  songs(bad,6,{q:60,title:'Lost'});
  const q=T.plan(bad,'regional');q.price='premium';q.lodging='hotel';q.merch='large';q.transport='bus';for(const k of ['dj','manager','security','sound'])q.crew[k]=true;
  const est2=T.estimate(bad,q),lost=runTour(bad,q,r);
  return {name:'A tour that makes money, and one that loses it',state:good,numbers:{good:{dates:won?.dates,sold:won?.sold,net:won?.net,estimate:est.net},bad:{dates:lost?.dates,sold:lost?.sold,net:lost?.net,estimate:est2.net}},
    checks:[
      ['the plan says what it will make',est.net>0,est.net],
      ['the well-planned tour runs to its last date',won?.dates===p.cities.length,won&&`${won.dates} dates`],
      ['and makes money',won?.net>0,won?.net],
      ['the estimate warns about the bad one',est2.net<0,est2.net],
      ['the overreaching tour runs anyway',lost?.dates===q.cities.length,lost&&`${lost.dates} dates`],
      ['and loses money',lost?.net<0,lost?.net],
      ['both end up in the tour history',(good.tours?.history??[]).length===1&&(bad.tours?.history??[]).length===1]
    ]};
}

// ---------- 5. A beef costs a tour slot; another route to the same stage ----------
export function beefAndAnotherWay(make){
  const s=picks(make(),'industry');s.month=Math.max(s.month,20);s.fans=6000;s.hype=30;s.respect=35;s.cash=8000;
  R.ensure(s);
  Ind.know(s,'marcus-vega');
  // Two years of offers with nobody beefing, then the same two years with a beef.
  const offers=st=>{const out=[];const m0=st.month;for(let m=m0;m<m0+24;m++){st.month=m;st.week=0;out.push(...Book.monthOffers(st));}st.month=m0;return out;};
  const calm=offers(JSON.parse(JSON.stringify(s)));
  const slot=calm.find(o=>['opening','support'].includes(o.kind)&&o.artist);
  const foe=slot?.artist;
  const w=JSON.parse(JSON.stringify(s));
  if(foe){R.ensure(w);R.relation(w,foe);const ev=Inc.make(w,'rival-shows-up');ev.rival=foe;ev.name=R.rival(foe).name;
    for(let i=0;i<12&&(w.rivals.rel[foe].intensity??0)<55;i++){const e={...ev,lines:[]};Inc.during(e,0,Sh.createShow(w,'sim'),()=>0);Inc.after(w,e,{grade:'B',performance:.7},{fee:0});}}
  const heat=foe?w.rivals.rel[foe].intensity:0;
  const hot=offers(w);
  const fromFoe=hot.filter(o=>o.artist===foe&&['opening','support','co-headline'].includes(o.kind));
  const tier=id=>Live.venue(id)?.tier??0;
  const target=slot?tier(slot.venue):0;
  const other=hot.find(o=>o.artist!==foe&&tier(o.venue)>=target);
  const viaTour=T.CITIES.some(c=>T.TYPES.regional.reach(w,c)&&T.roomFor(w,c,T.plan(w,'regional')).tier>=target);
  return {name:'A beef costs a tour slot, and another route to the same stage',state:w,numbers:{foe:foe&&R.rival(foe).name,slot:slot&&`${slot.kind} · ${slot.venue}`,heat:Math.round(heat),calmFromFoe:calm.filter(o=>o.artist===foe).length,hotFromFoe:fromFoe.length,other:other&&`${other.kind} · ${other.venue} · ${other.from}`,viaTour},
    checks:[
      ['a bigger artist offers you a slot while things are calm',!!slot,slot&&`${slot.kind} with ${R.rival(foe).name}, ${slot.venue}`],
      ['calling them out from the stage starts a beef',heat>=50,Math.round(heat)],
      ['the beef costs the slot: no more offers from them',fromFoe.length===0,fromFoe.length],
      ['the same stage another way: a promoter\'s date or your own tour',!!other||viaTour,other?`${other.kind} at ${other.venue}`:'a regional tour room']
    ]};
}

// ---------- 6. A festival climb, from the emerging stage to headliner ----------
export function festivalClimb(make){
  const s=picks(make(),'artistry'),r=V.seeded('lj6');
  s.startYear=Math.max(2012,s.startYear);s.month=0;s.fans=15000;s.hype=40;s.respect=35;s.cash=20000;
  songs(s,10,{q:78,streams:5e5,title:'Field'});for(const x of Live.setSongs(s))Live.addFamiliarity(s,x,60);
  const sf=Fe.festival('summer-frequency'),climb=[];
  for(let y=0;y<14;y++){
    s.month=y*12+4;s.week=0;Fe.refresh(s);
    const e=Fe.invites(s).find(x=>x.fest===sf.id);
    if(e){Fe.accept(s,e.id);s.month=e.month;s.week=Fe.WEEKEND;ready(s);Fe.start(s);
      const res=playSet(s,{hand:.84});const fin=C.finishShow(s,res,r,Fe.terms(s,Live.setSongs(s).slice(0,Fe.slots(e))));Fe.afterShow(s,res,fin);
      climb.push({year:E.year(s),place:e.place,grade:res.grade,fans:s.fans});}
    else climb.push({year:E.year(s),place:null,fans:s.fans});
    // A year of a growing career: the hitmaker's curve in the balance sim, about ×1.6 a year.
    s.fans=Math.round(s.fans*1.6);s.respect=Math.min(100,s.respect+3);s.hype=Math.min(90,s.hype+2);
    if(climb.at(-1).place==='headliner')break;
  }
  const order=id=>Fe.PLACES.findIndex(p=>p.id===id);
  const placed=climb.filter(c=>c.place);
  return {name:'A festival climb, emerging stage to headliner',state:s,numbers:{climb:climb.map(c=>`${c.year}:${c.place??'—'}${c.grade?`(${c.grade})`:''}@${Math.round(c.fans/1000)}K`).join(' ')},
    checks:[
      ['starts low on the bill',placed.length&&order(placed[0].place)<=1,placed[0]?.place],
      ['never drops a step after a good set',placed.every((c,i)=>!i||order(c.place)>=order(placed[i-1].place)),placed.map(c=>c.place).join(' → ')],
      ['passes through the middle of the bill',placed.some(c=>['featured','co-headliner'].includes(c.place))],
      ['headlines within a career',placed.at(-1)?.place==='headliner',`${placed.length} summers`],
      ['the badge for it',!!LC.check(s)&&!!s.liveBadges?.['festival-headliner']],
      ['the profile remembers every festival played',LC.career(s).festivals===placed.length,`${LC.career(s).festivals} of ${placed.length}`]
    ]};
}

// ---------- 7. A show event becomes press, a relationship change and a beef move ----------
export function eventsRipple(make){
  const s=picks(make(),'industry');s.month=Math.max(s.month,12);s.fans=25000;s.hype=40;s.respect=40;s.cash=10000;
  songs(s,4,{q:74,streams:2e5,title:'Night'});R.ensure(s);Lb.ensure(s);
  const foe=R.CAST.find(x=>x.id!==R.DAY_ONE).id;R.relation(s,foe);
  const p0=pressCount(s),i0=s.rivals.rel[foe].intensity??0,news0=(s.rivals.news??[]).length;
  const call=Inc.make(s,'rival-shows-up');call.rival=foe;call.name=R.rival(foe).name;
  Inc.during(call,0,Sh.createShow(s,'sim'),()=>0);Inc.after(s,call,{grade:'A',performance:.8},{fee:500});
  const exec=Inc.make(s,'exec-in-crowd',()=>0),rel=s.labels.rel[exec.label],int0=rel.interest;
  Inc.after(s,exec,{grade:'A',performance:.82},{fee:500});
  const viral=Inc.make(s,'viral-freestyle'),fans0=s.fans;
  Inc.after(s,viral,{grade:'A',freestyle:.85,set:[]},{fee:500});
  return {name:'A show event becomes press, a relationship change and a beef move',state:s,numbers:{press:pressCount(s)-p0,intensity:`${i0}→${s.rivals.rel[foe].intensity}`,interest:`${int0}→${rel.interest}`,viralFans:s.fans-fans0},
    checks:[
      ['answering a rival from the stage moves the beef',s.rivals.rel[foe].intensity>i0,`${i0} → ${s.rivals.rel[foe].intensity}`],
      ['the city hears about it',(s.rivals.news??[]).length>news0],
      ['an executive in the crowd changes the label relationship',rel.interest>int0,`${int0} → ${rel.interest}`],
      ['a viral freestyle wins fans',s.fans>fans0,s.fans-fans0],
      ['and the press writes it up',pressCount(s)>p0,pressCount(s)-p0]
    ]};
}

// ---------- 8. The same first years in 1984 and in 2024 ----------
export function sameYearsTwoEras(make){
  const run=year=>{
    const s=picks(make(),'industry'),r=V.seeded('lj8');
    s.startYear=year;s.month=0;s.week=0;s.fans=200;s.hype=15;s.respect=20;s.cash=3000;delete s.festivals;delete s.booking;
    songs(s,5,{q:72,streams:year>=2010?2e5:0,title:'First'});
    for(let w=0;w<4*24;w++){keepAlive(s);night(s,.7,r);if(w%2===0)gig(s,{random:r});C.endWeek(s);}
    s.fans=Math.max(s.fans,1e6);s.hype=60;   // two years in, the same draw in both eras
    Fe.refresh(s);
    const types=Object.keys(T.TYPES).filter(t=>LC.tourAllowed(s,t));
    const c=T.home(s),room=T.roomFor(s,c,T.plan(s,'regional'));
    const viral=Inc.make(s,'viral-freestyle'),f0=s.fans;Inc.after(s,viral,{grade:'A',freestyle:.85,set:[]},{fee:0});
    const fests=Fe.FESTIVALS.filter(f=>LC.festivalRunning(s,f.id)).map(f=>f.id);
    return {s,year:E.year(s),era:LC.rules(s).label,types,room:room.id,tier:room.tier,merch:T.merchPrice(s),viral:s.fans-f0,fests,poster:Book.posterFrame(E.year(s)),
      via:Book.openOffers(s)[0]?.via??null,term:V.term(s,'Plays')};
  };
  const a=run(1984),b=run(2024);
  return {name:'The same first years in 1984 and in 2024',state:b.s,numbers:{1984:{...a,s:undefined},2024:{...b,s:undefined}},
    checks:[
      ['different live eras',a.era!==b.era,`${a.era} / ${b.era}`],
      ['fewer kinds of tour in the eighties',a.types.length<b.types.length,`${a.types.length} / ${b.types.length}`],
      ['no national or world tour in 1986',!a.types.includes('national')&&!a.types.includes('world')],
      ['the same draw plays a bigger room in 2026',b.tier>a.tier,`${a.room} / ${b.room}`],
      ['fewer festivals in the eighties',a.fests.length<b.fests.length,`${a.fests.length} / ${b.fests.length}`],
      ['a viral moment is worth far more now',b.viral>a.viral*3,`${a.viral} / ${b.viral}`],
      ['offers arrive differently',a.via!==b.via,`${a.via} / ${b.via}`],
      ['different posters',a.poster!==b.poster],
      ['different words',a.term!==b.term,`${a.term} / ${b.term}`]
    ]};
}

export const SCENARIOS=[penToStage,bombAndRecover,sceneToHeadline,tours,beefAndAnotherWay,festivalClimb,eventsRipple,sameYearsTwoEras];
// Run one: checks as {name, ok, detail}.
export function run(fn,make){
  const out=fn(make);
  return {...out,checks:out.checks.map(([name,ok,detail])=>({name,ok:!!ok,detail:detail==null?'':String(detail)}))};
}
