// What happens to a career after the climb (docs/career-pressure.md): burnout, a tired audience, a moment that
// passes, money that leaks, a new sound that doesn't land, and the way back from each.
// Nothing here is a random punishment. Every condition comes from something you did, gives an early warning, says why,
// and names what helps. Pure rules on the career, like career.js; it never uses the game's dice.
import * as Team from './team.js';
import * as C from './career.js';
import * as Music from './music-world.js';
import * as Audience from './audience.js';
import {rating} from './freestyle.js';
import {level} from './difficulty.js';
import {seeded} from './beats.js';
import * as Books from './finance.js';
import * as Standing from './standing.js';
import * as Replies from './replies.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round,mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
export const START_MOMENT=72;
// A careful month: about this many working actions costs you nothing.
export const PACE=8;
export const WATCH={strain:35,fatigue:40,moment:52,leak:.1},NOW={strain:60,fatigue:62,moment:38,leak:.2};
export const MOST_LEAK=.5;   // half of it, if nobody has looked in years
export const BET_RELEASES=3,TURNAROUND=12;

export function ensure(state){
  const a=state.arc??={version:1};
  a.load??=0;a.strain??=0;a.fatigue??=0;a.moment??=START_MOMENT;a.renewed??=state.month??0;a.form??=0;a.standard??=0;a.best??=0;a.leak??=0;a.lost??=0;a.bet??=null;a.low??=null;a.track??=[];a.told??={};a.history??=[];a.resurgences??=0;
  return a;
}
const remember=(state,kind,text,tone='info')=>{const a=ensure(state);a.history.push({month:state.month,kind,text});a.history.splice(0,Math.max(0,a.history.length-40));C.addLog(state,text,tone);Music.record(state,`arc:${kind}:${state.month}`,'career',`${state.build.name} · ${text}`,{arc:kind});};

// ---------- what you do ----------
// Every action you take. Rest gives some of it back.
export function onAction(state,action){const a=ensure(state);if(action==='rest')a.strain=clamp(a.strain-1.5);else a.load+=C.actionCost(action)*Team.load(state);}
// A week off, with nothing in it. It takes most of a week's actions, and people do notice you're gone.
export const breakBlocked=state=>state.ended?'This career has ended.':state.pendingShow||state.pendingTake||state.pendingBattle||state.pendingShowcase?'Finish what you started first.':(state.actionsLeft??0)<5?'Needs 5 of this week\'s actions.':null;
export function takeBreak(state){
  Replies.did(state,'rest');
  const why=breakBlocked(state);if(why)throw new Error(why);const a=ensure(state);
  state.actionsLeft=0;state.energy=clamp(state.energy+40);a.strain=clamp(a.strain-20);a.fatigue=clamp(a.fatigue-3);state.hype=clamp(state.hype-3);
  C.addLog(state,'You took the week off. No studio, no phone.','good');return a.strain;
}
// Go through the books: who was paid, for what, and why.
export const booksBlocked=state=>ensure(state).leak<.03?'The books are in order.':C.blocked(state,'negotiate');
export function reviewBooks(state){
  const why=booksBlocked(state);if(why)throw new Error(why);const a=ensure(state),was=a.leak;C.spend(state,'negotiate');a.leak=0;
  C.addLog(state,`You went through the books. About ${round(was*100)}% of your income was going to people and things you didn't need.`,'good');return was;
}

// Loyalty is hard to raise near the top: the last ones to believe are the hardest to win.
export const bond=(state,n)=>n>0?n*clamp((104-state.loyalty)/34,0,1):n;

// ---------- releases ----------
// How alike two records sound to somebody who isn't a critic, 0–1.
export function likeness(a,b){
  const x=a.dna?.attributes,y=b.dna?.attributes,close=x&&y?clamp(1-mean(Object.keys(x).map(k=>Math.abs(x[k]-(y[k]??50))))/18,0,1):.5;
  return (a.musicReception?.genre===b.musicReception?.genre?.25:0)+(a.type===b.type?.2:0)+((a.direction??'')===(b.direction??'')?.2:0)+(a.beat?.producer===b.beat?.producer?.1:0)+.25*close;
}
const out=state=>(state.songs??[]).filter(s=>s.status==='released');
// What the last releases say: how alike they were, and how many came out in a year. songs: what just came out.
function repetition(state,songs){
  const ids=new Set(songs.map(s=>s.id)),before=out(state).filter(s=>!ids.has(s.id)).slice(-6),alike=before.length?mean(songs.flatMap(s=>before.map(b=>likeness(s,b)))):0;
  const drops=new Set(out(state).filter(s=>state.month-s.releasedMonth<12).map(s=>s.album?`a${s.album}`:s.id)).size;
  return {alike,drops,target:clamp(130*(alike-.42)+Math.max(0,drops-7)*5)};
}
// How a record landed against what is expected of you by now.
const landed=(state,s)=>.4*(s.quality??50)+.35*(s.critic??s.quality??50)+.25*(s.musicReception?.score??55);
// Respect raises it, and so does your own best work: people compare you with what you've already shown them.
export const bar=state=>{const base=56+state.respect*.12+level(state).bar,mine=ensure(state).standard;return mine>base?base+(mine-base)*.65:base;};
export function onRelease(state,songs,{share=1}={}){
  songs=[].concat(songs).filter(Boolean);if(!songs.length)return;
  const a=ensure(state),p=level(state).pressure,r=repetition(state,songs),how=mean(songs.map(s=>landed(state,s))),hit=songs.some(s=>s.breakout),project=songs.length>=3;
  a.fatigue=clamp(a.fatigue+(r.target-a.fatigue)*(r.target>a.fatigue?Math.min(.5,.24*p):.35));
  // The moment: a record above the bar holds it, a hit makes a new one.
  a.standard=a.standard?a.standard+(how-a.standard)*(project?.12:.05):how;
  a.form+=(clamp(how-bar(state),-20,20)-a.form)*(project?.45:.2*share);
  // Three things make people look again: a hit, a project better than any you've made, and a new sound that lands.
  // Each works less well the sooner it follows the last one.
  if(hit){a.moment=clamp(a.moment+12);a.renewed+=(state.month-a.renewed)*.5;}
  if(project&&how>a.best+.5){if(a.best&&state.month-a.renewed>=36){a.renewed+=(state.month-a.renewed)*.7;a.moment=clamp(a.moment+8);remember(state,'peak',`People are calling this the best thing you've made, ${round((state.month??0)/12)} years in.`,'good');}a.best=how;}
  judgeBet(state,how,songs);comeback(state);
}
// ---------- a new direction ----------
// The announcement is only a promise. The next three releases decide whether people follow.
export function onReinvent(state,request){const a=ensure(state);a.bet={month:state.month,genre:request.genre,label:Music.GENRES[request.genre]?.label??request.genre,results:[],status:'open'};}
export const betNeeds=state=>round(bar(state)+3.5-(rating(state.build,'versatility')-65)*.12);
function judgeBet(state,how,songs){
  const a=ensure(state),b=a.bet;if(!b)return;
  if(b.status==='open'){
    b.results.push(round(how*10)/10);if(b.results.length<BET_RELEASES)return;
    const got=mean(b.results);b.score=round(got);b.judged=state.month;
    if(got>=betNeeds(state)){
      b.status='connected';a.renewed=state.month;a.moment=clamp(a.moment+22);a.fatigue=clamp(a.fatigue*.35);a.connected=(a.connected??0)+1;
      remember(state,'connected',`The new direction worked. ${b.label} is part of your story now, and new people came with it.`,'good');
    }else{
      b.status='failed';state.fans=round(state.fans*.96);state.loyalty=clamp(state.loyalty-8);a.moment=clamp(a.moment-6);
      remember(state,'failed',`The new direction isn't connecting. The ${b.label} records averaged ${b.score}; people needed about ${betNeeds(state)}.`,'bad');
    }
  }else if(b.status==='failed'&&state.month-b.judged<=TURNAROUND&&how>=betNeeds(state)+4){
    b.status='turned';a.moment=clamp(a.moment+14);a.renewed=Math.max(a.renewed,state.month-24);a.connected=(a.connected??0)+1;
    remember(state,'turned',`"${songs[0].title}" changed people's minds about the new sound.`,'good');
  }
}
// ---------- the way back ----------
export const LOW=38,BACK=58,AWAY=12,FADE=58;   // under FADE, people start to drift off
function comeback(state){
  const a=ensure(state);if(a.low==null||a.moment<BACK)return;const years=(state.month-a.low)/12;
  if(state.month-a.low>=AWAY){
    a.resurgences++;state.hype=clamp(state.hype+20);C.changeRespect(state,5);C.milestone(state,'resurgence',{years:round(years)});
    remember(state,'resurgence',`After ${years<2?'more than a year':`${round(years)} years`} out of the conversation, you're back in it.`,'good');a.history.at(-1).away=state.month-a.low;
  }
  a.low=null;
}
// Something old finding new ears counts too (catalog-legacy.js).
export function onRediscovery(state){const a=ensure(state);a.moment=clamp(a.moment+5);comeback(state);}

// ---------- what it does ----------
// New listeners for a release.
export function reach(state){
  const a=ensure(state),d=level(state);
  return d.growth*clamp((a.moment/START_MOMENT)**1.8,.15,1.15)*(1-.6*a.fatigue/100)*market(state).factor;
}
// The odds of a hit: harder once people think they know you.
export const luck=state=>clamp(ensure(state).moment/START_MOMENT,.35,1.15)*(1-.4*ensure(state).fatigue/100);
// How much of what's new your own fans play.
export const interest=state=>1-.35*ensure(state).fatigue/100;
// What critics take off when they've heard it before, or when nothing has changed in years.
export const critics=state=>{const a=ensure(state);return -round(Math.max(0,level(state).bar)*.7+Math.max(0,a.fatigue-40)*.15+Math.min(9,Math.max(0,((state.month??0)-a.renewed)/12-3.5)*1.6));};
// New faces at a show: people bring friends to see somebody who matters right now.
export const pull=state=>clamp(ensure(state).moment/START_MOMENT,.35,1.1);
// Points off a recording when you're worn out.
export const worn=state=>round(Math.max(0,ensure(state).strain-NOW.strain+10)*.22);
// The industry's own quarter: good or bad for everybody.
export function market(state){
  const swing=level(state).swing,q=Math.floor((state.month??0)/3),v=swing?seeded(`market:${state.artistId??''}:${q}`)()*2-1:0,factor=1+v*.12*swing;
  return {factor,word:factor>=1.06?'People are buying. A good quarter to release.':factor<=.94?'A slow quarter for everybody. Big releases may be worth holding.':'The market is steady.'};
}
// What being who you are costs a month: rent at first, then the people and places that came with your peak.
export function upkeep(state){const size=C.stature({fans:Math.sqrt((state.stats?.peakFans??0)*(state.fans??0))});return round((C.LIVING_COST+(size**1.6-1)*450)*level(state).rent);}

// Where the moment is heading: how the work compares with what people expect, whether the sound is wanted,
// and how long since something made them look again. Every moment passes; five years is a long one.
export function heading(state){
  const a=ensure(state),p=level(state).pressure,years=(state.month-a.renewed)/12,last=out(state).at(-1),pop=state.musicWorld?.trends?.[last?.musicReception?.genre]?.popularity??50,away=state.month-Math.max(-99,...out(state).map(s=>s.releasedMonth));
  return clamp(70+a.form*1.3-Math.min(46,Math.max(0,years-3)*9)*(.6+.4*p)+clamp((pop-50)*.25,-8,6)*p-a.fatigue*.2*p-Math.min(30,Math.max(0,away-8)*2),5,96);
}

// ---------- each month ----------
export function monthly(state,{income=0}={}){
  const a=ensure(state),d=level(state),p=d.pressure;a.load+=Standing.desk(state).load;   // running your own companies is work too
  a.strain=clamp(a.strain+(a.load>PACE?(a.load-PACE)*1.15*p:(a.load-PACE)*1.4));a.load=0;
  const recent=out(state).some(s=>state.month-s.releasedMonth<=1);a.fatigue=clamp(a.fatigue-(recent?1:3.5));
  if(a.fatigue>NOW.fatigue){state.loyalty=clamp(state.loyalty-(a.fatigue-NOW.fatigue)/10);state.fans=round(state.fans*(1-(a.fatigue-NOW.fatigue)*.0004*p));}
  if((state.stats?.releases??0)>0)a.moment=clamp(a.moment+(heading(state)-a.moment)*.07);
  // Loyalty needs something to be loyal to. Once the moment passes, only the ones who really mean it stay.
  if(a.moment<START_MOMENT-10)state.loyalty=clamp(state.loyalty-Math.max(0,state.loyalty-50)*(START_MOMENT-10-a.moment)/700);
  if(a.moment<LOW)a.low??=state.month;
  if(a.moment<FADE)state.fans=round(state.fans*(1-(FADE-a.moment)/FADE*.11*(1-.6*state.loyalty/100)*p));
  // Money nobody watches: all of it, not only the royalties. A manager and a head for business slow it down.
  income=Math.max(income,Books.earnedIn(state,state.month));const lost=income>0?round(income*a.leak):0;a.lost+=lost;Books.post(state,-lost,'leak','Money nobody was watching',{earn:-lost});
  if(income>5000)a.leak=Math.min(MOST_LEAK,a.leak+.011*p*(1-.75*C.bizSkill(state))*(state.manager?.6:1)*(1-.7*Team.power(state,'business')));else a.leak=Math.max(0,a.leak-.004);
  a.track.push(state.fans);a.track.splice(0,Math.max(0,a.track.length-13));
  tell(state);return {lost};
}

// ---------- what you can see ----------
// Everything going on now. at: 'watch' is the early warning, 'now' is when it hurts.
export function conditions(state){
  const a=ensure(state),list=[],add=(id,at,label,why,todo,action=null)=>list.push({id,at,label,why,todo,action}),last=out(state).at(-1);
  if(a.strain>=WATCH.strain)add('burnout',a.strain>=NOW.strain?'now':'watch',a.strain>=NOW.strain?'Burned out':'Running hot',
    a.strain>=NOW.strain?`You've worked without a real break for too long. Recordings are losing about ${worn(state)} points.`:'You\'ve been working harder than you can keep up. The music will feel it soon.','Take a week off, or do less for a month or two.','break');
  if(a.fatigue>=WATCH.fatigue){const r=last?repetition(state,[last]):{alike:0,drops:0};
    add('fatigue',a.fatigue>=NOW.fatigue?'now':'watch',a.fatigue>=NOW.fatigue?'People have heard this before':'Starting to repeat yourself',
      r.drops>9?`${r.drops} releases in a year is a lot of you.`:'Your last few records share a sound, a subject and an approach.',r.drops>9?'Leave more room between releases.':'Change the direction, the kind of song, or the producer on the next one.');}
  const failing=a.bet?.status==='failed'&&state.month-a.bet.judged<=TURNAROUND;
  if(a.bet?.status==='open')add('bet','watch',`A new direction: ${a.bet.label}`,`${a.bet.results.length} of ${BET_RELEASES} releases in. They need to average about ${betNeeds(state)}${a.bet.results.length?`; so far ${round(mean(a.bet.results))}`:''}.`,'Put your best work into these. How good the record is, the reviews, and how well it fits the audience all count.');
  if(failing)add('failed','now','The new sound isn\'t landing',`${a.bet.label} averaged ${a.bet.score}.`,`One strong record (about ${betNeeds(state)+4}) in the next ${TURNAROUND-(state.month-a.bet.judged)} months can still turn it around. Or go back to what they came for.`);
  if(a.moment<=WATCH.moment)add('decline',a.moment<=NOW.moment?'now':'watch',a.moment<=NOW.moment?'Out of the conversation':'Losing the moment',
    `${(state.month-a.renewed)/12>=5?`It has been ${round((state.month-a.renewed)/12)} years since something made people look again.`:'The last records didn\'t reach the bar you set.'}${a.moment<FADE?' You\'re losing listeners.':''}`,
    'A new direction, a hit, or an album better than people expect of you can bring them back.','reinvent');
  if(a.leak>=WATCH.leak)add('money',a.leak>=NOW.leak?'now':'watch',a.leak>=NOW.leak?'Money is leaking':'Nobody is watching the money',
    `About ${round(a.leak*100)}% of what comes in goes out again without you deciding it.`,`Go through the books.${state.manager?'':' A manager would slow this down.'}`,'books');
  const year=a.track.length>=13?state.fans/Math.max(1,a.track[0])-1:null;
  if(year!=null&&year<.04&&year>-.04&&state.fans>2000&&!list.some(x=>x.id==='decline')){const o=Audience.outlook(state);add('plateau','watch','A loyal crowd, and not much growth',o.filled>=60?'Most people who would like this music already know you.':'New people aren\'t finding you.',o.next);}
  return list.sort((x,y)=>(y.at==='now')-(x.at==='now'));
}
// Said once when it starts and once when it hurts. It has to be gone for half a year to be news again.
function tell(state){
  const a=ensure(state);
  for(const c of conditions(state)){if(c.id==='bet'||c.id==='failed')continue;const key=`${c.id}:${c.at}`,last=a.told[key];a.told[key]=state.month;if(last!=null&&state.month-last<6)continue;
    if(c.at==='now'){a.told[`${c.id}:watch`]=state.month;a.history.push({month:state.month,kind:c.id,text:c.label});}C.addLog(state,`${c.label}. ${c.why} ${c.todo}`,c.at==='now'?'bad':'info');}
}
