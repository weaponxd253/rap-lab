// Rolling out a release over several weeks, or dropping it with no warning (docs/rollouts.md).
// A rollout builds two things: awareness (who knows it's coming) and anticipation (who wants it). Awareness brings
// new listeners on release day. Anticipation brings your fans, and people who expect a lot can be let down.
// campaigns.js is still there for a quick push behind one release. A release has one or the other, never both.
// Pure rules on the career state. Each step happens as its week ends. Dice are seeded, except the game's own release.
import * as C from './career.js';
import * as E from './era.js';
import * as V from './voice.js';
import * as Books from './finance.js';
import * as Camp from './campaigns.js';
import * as Rel from './release.js';
import * as Album from './album-studio.js';
import * as Music from './music-world.js';
import * as Img from './image.js';
import * as Feed from './feed.js';
import * as Press from './media.js';
import * as Team from './team.js';
import {canHold} from './deal-types.js';
import * as Disputes from './disputes.js';
import {projectType} from './artistry-data.js';
import {seeded} from './beats.js';

const round=Math.round,clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const cash=n=>`$${round(n).toLocaleString('en-US')}`;

// ---------- the steps ----------
// from/to: the years it exists. name: what it's called from each year on. art: assets/business/campaigns/.
// aware, want: what a good one adds. best: how many weeks before the release it works best. base: the price at up to 100K fans.
// energy: what it takes out of you. via: the campaign channel that says how well it suits a song and a year (campaigns.js).
// own: you do this one yourself during the week, with a real show or a real interview.
export const STEPS={
  announce:{name:[[0,'Put the word out'],[2008,'Announce the date']],art:'announce',aware:14,want:12,best:[3,9],base:500,once:true,blurb:'Name it, date it, show the cover. Everything after this counts for more.'},
  single:{name:[[0,'Lead single']],art:'single',kind:'project',aware:18,want:8,best:[2,6],base:0,max:2,blurb:'Put one song out first and see how people take it. A weak one hurts.'},
  preview:{name:[[0,'Play it for the DJs'],[2008,'Put a snippet out']],art:'single',kind:'song',aware:10,want:8,best:[1,4],base:0,once:true,blurb:'Let people hear a piece of it. If they don\'t like it, you\'ll know.'},
  show:{name:[[0,'Perform it live']],art:'brand/launch',own:'shows',aware:8,want:12,best:[1,5],base:0,blurb:'Play any show that week. You do this one yourself.'},
  interview:{name:[[0,'Talk about it']],art:'radio',own:'interviews',aware:14,want:8,best:[1,4],base:0,blurb:'Do any interview that week. You do this one yourself.'},
  street:{name:[[0,'Flyers and posters'],[1990,'Street team']],art:'street-team',aware:10,want:5,best:[1,6],base:2000,via:'street',city:true,fx:{street:1},blurb:'Walls, corners and clubs. Cheap, local, and good for your name outside.'},
  tapes:{name:[[0,'Cassettes hand to hand'],[1996,'Mixtape']],art:'mixtape',to:2014,aware:8,want:12,best:[2,6],base:3000,via:'street',fx:{street:2,loyalty:1},blurb:'Music in people\'s hands before the record. The heads remember it.'},
  radio:{name:[[0,'Radio tour']],art:'radio',aware:20,want:6,best:[1,4],base:8000,energy:8,via:'radio',city:true,fx:{mainstream:1},blurb:'Station to station in one city. People there will know you.'},
  magazine:{name:[[0,'Magazine feature']],art:'magazine',to:2012,aware:10,want:12,best:[2,6],base:9000,via:'magazine',press:true,fx:{critic:2,respect:.7},blurb:'A feature and a review copy. Critics come in kinder.'},
  instore:{name:[[0,'Record store signing']],art:'brand/signing',to:2012,aware:7,want:13,best:[0,2],base:2500,energy:8,via:'street',city:true,fx:{loyalty:2},blurb:'Shake hands, sign sleeves. The store orders more copies.'},
  video:{name:[[0,'Music video premiere']],art:'video',from:1990,aware:20,want:17,best:[1,3],base:20000,energy:14,via:'social',fx:{mainstream:1},max:2,blurb:'A shoot and a premiere. The most expensive way to make people want it.'},
  tv:{name:[[0,'Television spot']],art:'video',from:1996,to:2012,aware:24,want:7,best:[0,3],base:18000,energy:8,via:'radio',fx:{mainstream:2},blurb:'A performance on television. Everybody sees it, for one night.'},
  dvd:{name:[[0,'Street DVD']],art:'video',from:2000,to:2009,aware:8,want:13,best:[2,6],base:6000,via:'street',fx:{street:2},blurb:'You, the block and the studio, sold next to the mixtapes.'},
  blog:{name:[[0,'Blog premiere']],art:'digital-ads',from:2003,to:2016,aware:13,want:11,best:[1,5],base:4000,via:'blog',press:true,fx:{critic:1},blurb:'First listen on the sites the heads read.'},
  social:{name:[[0,'Social media push']],art:'social',from:2008,aware:18,want:7,best:[0,5],base:8000,via:'social',fx:{followers:.01},blurb:'Posts, ads and a countdown.'},
  playlist:{name:[[0,'Playlist pitch']],art:'digital-ads',from:2013,aware:17,want:2,best:[0,1],base:7000,via:'social',blurb:'Get it in front of the people who pick what everybody hears.'},
  creators:{name:[[0,'Influencers']],art:'social',from:2014,aware:20,want:6,best:[0,3],base:15000,via:'viral',fx:{mainstream:1},breakout:1.15,blurb:'Pay people with a following to be seen with it.'},
  clips:{name:[[0,'Short video push']],art:'social',from:2019,aware:17,want:8,best:[0,3],base:12000,via:'viral',breakout:1.3,blurb:'Fifteen seconds everybody can copy. It could go anywhere.'},
  live:{name:[[0,'Go live with your fans']],art:'listening',from:2016,aware:5,want:14,best:[0,4],base:1000,energy:6,via:'livestream',fx:{loyalty:2,followers:.01},blurb:'Talk to them directly. Cheap, and they feel close to you.'},
  listening:{name:[[0,'Listening party']],art:'listening',aware:5,want:16,best:[0,1],base:6000,energy:6,press:true,fx:{critic:2.5,loyalty:1},once:true,blurb:'The whole record, loud, for the people who write and talk about music.'}
};
export const picture=id=>{const a=STEPS[id].art;return a.includes('/')?`assets/business/${a}.webp`:`assets/business/campaigns/${a}-icon.webp`;};
// What each era was known for. The suggested plan reaches for these first.
export const STYLE=[[0,['street','tapes','show','radio','instore','magazine']],[1990,['radio','magazine','instore','street','video','show']],[2000,['tapes','dvd','video','tv','radio','magazine','street']],
  [2010,['blog','social','video','tapes','radio','interview']],[2015,['playlist','creators','video','social','live','radio']],[2020,['clips','live','playlist','video','social','creators']]];
export const LENGTHS=[4,5,6,7,8],SLOTS=2,FADE=.92,QUIET=.8,WAIT=4;
export const name=(state,id)=>{const y=E.year(state);return STEPS[id].name.reduce((n,[from,text])=>y>=from?text:n,'');};
export const open=(state,id,kind=null)=>{const x=STEPS[id],y=E.year(state);return !!x&&y>=(x.from??0)&&(x.to==null||y<=x.to)&&(!kind||!x.kind||x.kind===kind);};
export const available=(state,kind)=>Object.keys(STEPS).filter(id=>open(state,id,kind));
const independent=state=>Camp.independent(state);
export const price=(state,id)=>STEPS[id].base?C.discounted(state,STEPS[id].base*C.stature(state)*(1-.15*Team.power(state,'marketing')),50):0;
// A label pays for steps up to a third of its marketing money. You pay for the rest.
export const allowance=state=>independent(state)?0:round((state.deal?.marketing??0)*.35);

// ---------- what you're rolling out ----------
export function subject(state,kind,id){
  if(kind==='project'){
    const p=state.artistry?.projects.find(x=>x.id===id);if(!p)return null;const songs=p.items.filter(i=>i.kind==='song').map(i=>state.songs.find(s=>s.id===i.songId)).filter(Boolean);
    const best=songs.filter(s=>s.status==='recorded').sort((a,b)=>b.quality-a.quality)[0]??songs[0];
    return {kind,id,named:!!p.title,title:p.title||'Untitled project',what:projectType(p.type).label.toLowerCase(),songs,best,quality:songs.length?songs.reduce((n,s)=>n+s.quality,0)/songs.length:0,project:p};
  }
  const s=state.songs.find(x=>x.id===id);return s?{kind,id,named:true,title:s.title,what:'single',songs:[s],best:s,quality:s.quality}:null;
}
export const current=state=>state.rollout??null;
export const past=state=>state.rollouts??[];
export const weekOf=(state,r=state.rollout)=>C.weekIndex(state)-r.start;         // 0 is the week it was planned in
export const left=(state,r=state.rollout)=>r.release-C.weekIndex(state);
export const singles=(state,x)=>x.kind==='project'&&!projectType(x.project.type).catalogue?x.songs.filter(s=>s.status==='recorded'):[];
// Where a radio tour or a street team would do the most: the places that like this sound, home aside.
export function cities(state,song){
  const g=song?Music.genreId(Music.genreFor(state,song)):null,home=Music.hometown(state).id;
  return Music.REGIONAL_MARKETS.map(r=>({id:r.id,name:r.name,home:r.id===home,taste:r.genres[g]??45,rating:round(Music.regionalRating(state,r.id))})).sort((a,b)=>b.taste-a.taste||a.name.localeCompare(b.name));
}

// ---------- building the plan ----------
// steps: [{w: 0-based week, id, song?, city?}]. The release is the week after the last one.
export function planBlocked(state,{kind,id,weeks,steps}){
  const x=subject(state,kind,id);if(!x)return 'Pick a song or a project.';
  if(state.ended)return 'This career has ended.';
  if(state.rollout)return `You're already rolling out "${state.rollout.title}".`;
  if(state.campaign)return 'You already booked a campaign for your next release. Cancel it first.';
  if(Disputes.frozen(state))return Disputes.frozenWhy(state);
  if(kind==='song'){if(x.best.type==='diss')return 'A diss can\'t wait.';if(x.best.status!=='recorded')return 'Record it first.';}
  else{const why=Album.contentBlocked(state,x.project);if(why)return why;}
  if(!x.named)return 'Give it a title first. People need something to ask for.';
  if(!LENGTHS.includes(weeks))return 'Pick how long.';
  if(!steps.length)return 'Put something in the weeks before the release.';
  for(const s of steps){const why=stepBlocked(state,{kind,id,weeks,steps},s,steps.filter(o=>o!==s));if(why)return why;}
  return C.blocked(state,'release');
}
export function stepBlocked(state,plan,s,others=plan.steps){
  const d=STEPS[s.id];if(!d||!open(state,s.id,plan.kind))return `${d?name(state,s.id):'That'} isn't possible this year.`;
  if(!(s.w>=0&&s.w<plan.weeks-1))return 'That week is after the release.';
  if(others.filter(o=>o.w===s.w).length>=SLOTS)return 'Two things a week is plenty.';
  if(others.some(o=>o.w===s.w&&o.id===s.id))return 'Already in that week.';
  const n=others.filter(o=>o.id===s.id).length;if(d.once&&n)return 'Once is enough.';if(d.max&&n>=d.max)return `No more than ${d.max}.`;
  if(s.id==='single'){const list=singles(state,subject(state,plan.kind,plan.id));if(!list.some(x=>x.id===s.song))return 'Pick a new song from the project.';if(others.some(o=>o.song===s.song))return 'That song is already the single.';
    if(list.length<2)return 'Something has to be new on release day.';}
  return null;
}
// A plan in the manner of the year, with the pieces you can afford. You can change all of it.
export function suggest(state,kind,id,weeks=6,budget=state.cash*.25+allowance(state)){
  const x=subject(state,kind,id),plan={kind,id,weeks,steps:[]};if(!x)return plan;let spent=0;const last=weeks-2;
  const put=(w,sid,extra={})=>{const s={w,id:sid,...extra},n=price(state,sid);if(spent+n>budget||stepBlocked(state,plan,s))return false;plan.steps.push(s);spent+=n;return true;};
  put(0,'announce');
  if(kind==='project'){const s=singles(state,x).sort((a,b)=>(b.type==='commercial')-(a.type==='commercial')||b.quality-a.quality)[0];if(s)put(Math.min(1,last),'single',{song:s.id});}else put(Math.min(1,last),'preview');
  put(last,'listening');
  const style=STYLE.reduce((n,[from,list])=>E.year(state)>=from?list:n,STYLE[0][1]).filter(s=>open(state,s,kind)),town=cities(state,x.best);let c=0;
  const middle=Array.from({length:weeks-1},(_,w)=>w).filter(w=>w>0);
  // One pass so no week is empty, then a second thing where the money allows.
  for(const round2 of [0,1])for(const w of middle){if(plan.steps.filter(s=>s.w===w).length>round2)continue;
    const used=sid=>plan.steps.filter(s=>s.id===sid).length,ways=style.filter(sid=>!used(sid)||!round2&&used(sid)<2).sort((a,b)=>used(a)-used(b)||(inWindow(b,weeks-1-w)-inWindow(a,weeks-1-w)));
    for(const sid of ways)if(put(w,sid,STEPS[sid].city?{city:town[c++%3].id}:{}))break;}
  plan.steps.sort((a,b)=>a.w-b.w);return plan;
}

// ---------- how it builds ----------
const inWindow=(id,before)=>before>=STEPS[id].best[0]&&before<=STEPS[id].best[1]?1:0;
export const timing=(id,before)=>inWindow(id,before)?1:.65;
const gain=(now,n)=>n>0?n*(1-now/135):n;   // the last people are the hardest to reach
// How a single or a snippet goes down, from the song itself. Nobody has heard it before this.
export const reception=(song,r=.5)=>{const n=song.quality+(song.type==='commercial'?4:0)+(r-.5)*16;return n>=74?'hit':n>=60?'fine':'flat';};
const HEARD={hit:14,fine:0,flat:-20};
// One step's effect. luck: around 1. heard: how the single went. Returns {aware, want, fx, breakout}.
function effect(state,r,s,{luck=1,heard='fine',tired=false,before}){
  const d=STEPS[s.id],song=subject(state,r.kind,r.id)?.best,fit=d.via?clamp(Camp.fit(state,d.via,song),.55,1.35):1;
  const again=.6**r.steps.filter(o=>o!==s&&o.id===s.id&&o.w<s.w).length,helped=1+.2*(d.press||d.own==='interviews'?Team.power(state,'publicist'):Team.power(state,'marketing'));
  // Before you've said what's coming, people hear about you but not about it.
  const k=fit*timing(s.id,before)*again*helped*luck*(tired?.6:1)*(r.announced||s.id==='announce'?1:.5),city=s.city?Music.region(s.city):null;
  const taste=city&&song?clamp(.7+((city.genres[Music.genreId(Music.genreFor(state,song))]??45)-45)/100,.7,1.2):1;
  return {aware:d.aware*k*taste,want:d.want*k*taste+(HEARD[['single','preview'].includes(s.id)?heard:'fine']??0),fx:Object.fromEntries(Object.entries(d.fx??{}).map(([m,n])=>[m,n*Math.min(1.2,k)])),breakout:d.breakout?1+(d.breakout-1)*Math.min(1,k):1};
}
// Where a week leaves you: what people knew fades, and a week of silence after an announcement costs you.
function fade(r,busy){r.aware*=FADE;r.want*=busy||!r.announced?.96:QUIET;}
function land(r,e){r.aware=clamp(r.aware+gain(r.aware,e.aware));r.want=clamp(r.want+gain(r.want,e.want));r.breakout*=e.breakout;r.critic+=e.fx.critic??0;}
const blank=()=>({aware:0,want:0,announced:false,breakout:1,critic:0});
// The plan on paper: average luck, a decent single, and you turn up for your own parts.
export function forecast(state,plan){
  const live=state.rollout&&plan===state.rollout,r=live?{...plan,aware:plan.aware,want:plan.want}:{...plan,...blank()},from=live?weekOf(state,plan):0,weeks=[];let total=0;
  for(let w=from;w<plan.weeks-1;w++){
    const todo=plan.steps.filter(s=>s.w===w&&!s.done);fade(r,todo.length);
    for(const s of todo){if(s.id==='announce')r.announced=true;land(r,effect(state,r,s,{before:plan.weeks-1-w}));total+=price(state,s.id);}
    weeks.push({w,aware:round(r.aware),want:round(r.want)});
  }
  const paid=Math.min(total,Math.max(0,allowance(state)-(plan.labelPaid??0)));
  return {aware:round(r.aware),want:round(r.want),weeks,cost:total,label:paid,you:total-paid,...payoff(state,r)};
}
// What the two add up to on release day. The label's own campaign reaches some of the same people.
export function payoff(state,r){
  const song=subject(state,r.kind,r.id)?.best,size=1/Math.sqrt(1+state.fans/3e6),q=.4+.9*(song?.quality??60)/100;
  return {push:.62*r.aware/100*q*size*(independent(state)?1:.5),fans:1+.34*r.want/100,hype:12*r.want/100,critic:round(Math.min(5,r.critic)*10)/10,breakout:round(Math.min(1.7,r.breakout)*100)/100};
}
// People who were promised a lot and got less than that.
export const letdown=(want,quality)=>clamp((want-45)/45,0,1)*clamp((67-quality)/18,0,1);

// ---------- starting, changing, stopping ----------
export function start(state,plan){
  const why=planBlocked(state,plan);if(why)throw new Error(why);const x=subject(state,plan.kind,plan.id),now=C.weekIndex(state);
  if(plan.kind==='song')Rel.prepare(state,plan.id,{cover:plan.cover??null,feature:plan.feature??null});
  C.spend(state,'release');
  const r=state.rollout={kind:plan.kind,id:plan.id,title:x.title,what:x.what,weeks:plan.weeks,start:now,release:now+plan.weeks-1,month:state.month,steps:plan.steps.map(s=>({...s})).sort((a,b)=>a.w-b.w),...blank(),spent:0,labelPaid:0,moved:0,log:[],marks:marks(state)};
  if(plan.kind==='song'){const s=x.best;Rel.payFor(state,s);s.status='scheduled';Object.assign(s.prep,{month:Math.floor(r.release/C.WEEKS_PER_MONTH),rollout:true});}
  C.addLog(state,`You planned a ${plan.weeks}-week rollout for "${x.title}".`,'good');return r;
}
const marks=state=>({shows:state.stats.shows??0,interviews:state.stats.interviews??0});
// Weeks still ahead can change while it runs.
export function edit(state,steps){
  const r=state.rollout;if(!r)throw new Error('Nothing is rolling out.');const now=weekOf(state,r),done=r.steps.filter(s=>s.w<now||s.done),next=steps.filter(s=>s.w>=now&&!s.done).map(({w,id,song,city})=>({w,id,...(song?{song}:{}),...(city?{city}:{})})),all=[...done,...next];
  for(const s of next){const why=stepBlocked(state,{...r,steps:all},s,all.filter(o=>o!==s));if(why)throw new Error(why);}
  r.steps=all.sort((a,b)=>a.w-b.w);return r;
}
export function add(state,s){return edit(state,[...state.rollout.steps,s]);}
export function drop(state,s){return edit(state,state.rollout.steps.filter(o=>!(o.w===s.w&&o.id===s.id)));}
function move(state,r,weeks){r.release+=weeks;r.weeks+=weeks;const s=r.kind==='song'&&state.songs.find(x=>x.id===r.id);if(s?.prep)s.prep.month=Math.floor(r.release/C.WEEKS_PER_MONTH);}
export function delayBlocked(state){const r=state.rollout;return !r?'Nothing is rolling out.':r.moved>=2?'You\'ve moved it twice. They won\'t believe a third date.':null;}
export function delay(state,weeks=2){
  const why=delayBlocked(state);if(why)throw new Error(why);const r=state.rollout;move(state,r,weeks);r.moved++;if(r.announced)r.want*=.82;
  C.addLog(state,`You pushed "${r.title}" back ${weeks} weeks.${r.announced?' People were waiting for it.':''}`,'info');return r;
}
// Out at the end of this week, whatever was still planned.
export function early(state){
  const r=state.rollout;if(!r)throw new Error('Nothing is rolling out.');const n=left(state,r);if(n<=1)throw new Error('It comes out next week anyway.');move(state,r,1-n);r.steps=r.steps.filter(s=>s.w<r.weeks-1);
  C.addLog(state,`"${r.title}" comes out next week instead.`,'info');return r;
}
export function cancel(state){
  const r=state.rollout;if(!r)return;state.rollout=null;const s=r.kind==='song'&&state.songs.find(x=>x.id===r.id);if(s?.status==='scheduled'){s.status='recorded';delete s.prep;}
  if(r.announced){state.loyalty=clamp(state.loyalty-2);state.hype=clamp(state.hype-4);}
  C.addLog(state,`You called off the rollout for "${r.title}".${r.announced?' People had it marked down.':''}`,'info');
}

// ---------- the week ----------
// Called as the new week opens (world.js): last week's steps happen, then the record comes out if it's time.
export function weekly(state,random=Math.random){
  const r=state.rollout;if(!r||state.ended)return null;
  const s=r.kind==='song'?state.songs.find(x=>x.id===r.id):null,x=subject(state,r.kind,r.id);
  // The song was pulled, or the project deleted.
  if(!x||s&&s.status!=='scheduled'){state.rollout=null;C.addLog(state,`The rollout for "${r.title}" is over: there's nothing to put out.`,'bad');return null;}
  r.title=x.title;
  // A label can still move the date in a meeting or behind your back (deals.js, politics.js). The plan moves with it.
  if(s){const n=s.prep.month-Math.floor(r.release/C.WEEKS_PER_MONTH);if(n>0)move(state,r,n*C.WEEKS_PER_MONTH);}
  const w=weekOf(state,r)-1,todo=r.steps.filter(o=>o.w===w&&!o.done),dice=k=>seeded(`rollout:${r.start}:${r.id}:${w}:${k}`)();
  let ran=0;const said=(o,text,tone='good')=>{o.said=text;o.tone=tone;r.log.unshift({w,id:o.id,text,tone});};
  fade(r,todo.length>0);
  for(const o of todo){
    const d=STEPS[o.id],label=name(state,o.id);o.done=true;
    if(d.own&&(state.stats[d.own]??0)<=r.marks[d.own]){o.missed=true;said(o,d.own==='shows'?'You didn\'t play a show, so it never happened.':'You didn\'t do an interview, so it never happened.','bad');continue;}
    const full=price(state,o.id),theirs=Math.min(full,Math.max(0,allowance(state)-r.labelPaid)),yours=full-theirs;
    if(yours>Math.max(0,state.cash)){o.missed=true;said(o,`You couldn't pay for it: ${cash(yours)}.`,'bad');continue;}
    if(yours){Books.post(state,-yours,'marketing',`${label} for "${r.title}"`);state.stats.marketing=(state.stats.marketing??0)+yours;}r.spent+=yours;r.labelPaid+=theirs;
    const tired=(d.energy??0)>state.energy;if(d.energy)state.energy=clamp(state.energy-d.energy);
    if(o.id==='announce')r.announced=true;
    const heardSong=o.id==='single'?state.songs.find(y=>y.id===o.song):x.best;
    if(o.id==='single'&&heardSong?.status!=='recorded'){o.missed=true;said(o,'The song isn\'t there to put out any more.','bad');continue;}
    const heard=['single','preview'].includes(o.id)?reception(heardSong,dice(o.id)):null,e=effect(state,r,o,{luck:.85+.3*dice(`${o.id}:luck`),heard:heard??'fine',tired,before:r.weeks-1-w});
    if(o.id==='single'){C.release(state,o.song,random,{scheduled:true});if(state.songs.find(y=>y.id===o.song).breakout){e.want+=15;e.aware+=20;}}
    const was=[r.aware,r.want];land(r,e);ran++;apply(state,e.fx,o);
    if(heard){o.heard=heard;said(o,heard==='hit'?`They love "${heardSong.title}". Now they want the rest.`:heard==='fine'?`"${heardSong.title}" went down fine. Nobody's arguing about it.`:`"${heardSong.title}" didn't land. People are less sure about the rest.`,heard==='hit'?'good':heard==='flat'?'bad':'info');}
    else said(o,`${tired?'You were running on empty and it showed. ':''}${o.city?`${Music.region(o.city).name} knows your name a little better. `:''}Awareness ${was[0]>r.aware?'':'+'}${round(r.aware-was[0])}, anticipation ${was[1]>r.want?'':'+'}${round(r.want-was[1])}.`,tired?'info':'good');
  }
  if(!todo.length&&r.announced&&left(state,r)>0)r.log.unshift({w,id:null,text:'A quiet week. People moved on to something else.',tone:'bad'});
  // Between the first file-sharing sites and streaming, records got out early.
  const y=E.year(state);
  if(!r.leaked&&r.announced&&r.kind==='project'&&y>=1998&&y<=2014&&left(state,r)>=1&&left(state,r)<=3&&dice('leak')<.09){r.leaked=true;r.aware=clamp(r.aware+8);r.want*=.85;
    r.log.unshift({w,id:null,text:'It leaked. More people know about it, and some of them already have it.',tone:'bad'});C.addLog(state,`"${r.title}" leaked. You can still bring the date forward.`,'bad');}
  r.marks=marks(state);
  if(left(state,r)>0)return {ran};
  return {ran,out:finish(state,r,random)};
}
function apply(state,fx,step){
  if(fx.loyalty)state.loyalty=clamp(state.loyalty+fx.loyalty);if(fx.respect)C.changeRespect(state,fx.respect);
  const img={};for(const m of ['street','mainstream'])if(fx[m])img[m]=fx[m];if(Object.keys(img).length)Img.shift(state,img);
  if(fx.followers&&Feed.social(state)){const f=Feed.ensure(state);if(f.followers!=null)f.followers+=round(fx.followers*state.fans);}
  if(step.city)Music.visit(state,step.city,step.id==='radio'?1.6:1);
}
// Release day. state.rolling is what the launch reads (career.js), and only exists while the record goes out.
function finish(state,r,random){
  if(r.kind==='project'){const p=state.artistry.projects.find(x=>x.id===r.id),why=Album.contentBlocked(state,p);
    if(why){move(state,r,1);r.want*=.8;r.log.unshift({w:weekOf(state,r)-1,id:null,text:`It wasn't ready: ${why} The date slips a week.`,tone:'bad'});C.addLog(state,`"${r.title}" wasn't ready. ${why} It's a week late.`,'bad');return null;}}
  const song=r.kind==='song'?state.songs.find(s=>s.id===r.id):null,p=payoff(state,r),hype=state.hype;let out;state.hype=clamp(hype+p.hype);
  state.rolling={push:p.push,fans:p.fans,critic:p.critic,breakout:p.breakout,want:r.want};
  try{out=song?C.release(state,song.id,random,{scheduled:true}):C.releaseProject(state,r.id,random,{paid:true});}finally{delete state.rolling;}
  state.rollout=null;return remember(state,r,out,p);
}
function remember(state,r,out,p){
  const songs=r.kind==='song'?[out]:out.songIds.map(id=>state.songs.find(s=>s.id===id)),q=r.kind==='song'?out.quality:out.critic,miss=letdown(r.want,q);
  if(independent(state)){const via=[...new Set(r.steps.filter(s=>s.done&&!s.missed).map(s=>STEPS[s.id].via).filter(Boolean))];for(const s of songs)if(s.releasedMonth===state.month&&!s.campaign)s.campaign={channels:via.length?via:['street'],level:'standard',by:'you',rollout:true};}
  if(miss>.15){state.loyalty=clamp(state.loyalty-7*miss);C.changeRespect(state,-3*miss);C.addLog(state,`People expected more from "${r.title}". The bigger the promise, the harder it lands.`,'bad');}
  const entry={title:r.title,kind:r.kind,id:out.id,what:r.what,month:state.month,weeks:r.weeks,steps:r.steps.filter(s=>s.done&&!s.missed).map(s=>s.id),spent:r.spent,labelPaid:r.labelPaid,aware:round(r.aware),want:round(r.want),push:round(p.push*100),streams:r.kind==='song'?out.monthlyStreams:out.streams,letdown:miss>.15};
  (state.rollouts??=[]).unshift(entry);state.rollouts.length=Math.min(state.rollouts.length,12);return entry;
}

// ---------- no warning at all ----------
export const SURPRISE_GAP=18;
// How much of an event a surprise would be: you need people who are already listening, and a year where word travels in an hour.
export function surprise(state,kind,id){
  const d=E.rules(state).digital/100,known=clamp(Math.log10(Math.max(1,state.fans)/1e4)/2,0,1),x=subject(state,kind,id),last=past(state).find(r=>r.surprise),stale=last&&state.month-last.month<SURPRISE_GAP,told=x?.songs.some(s=>s.teased);
  const power=d*known*(.5+state.loyalty/200)*(stale?.35:1)*(told?.5:1),shelves=1-d,why=[];
  if(shelves>.5)why.push('Stores won\'t have it on the shelf, so fewer of your fans can get it.');
  if(known<.35)why.push('Not enough people are waiting for you yet. Nobody can be surprised if nobody is looking.');
  if(stale)why.push('You did this not long ago. It isn\'t a surprise twice.');if(told)why.push('You already teased some of it.');
  if(!why.length)why.push(power>.6?'Everybody would be talking about it by midnight.':'It would get people talking.');
  return {power,fans:1+.36*power-.15*shelves,push:.36*power-.1*shelves,hype:16*power,word:power>.6?'An event':power>.35?'It would turn heads':power>.15?'A small splash':'Hardly anyone would notice',why};
}
export function surpriseBlocked(state,kind,id){
  const x=subject(state,kind,id);if(!x)return 'Pick a song or a project.';if(state.rollout)return `You're in the middle of rolling out "${state.rollout.title}".`;if(state.campaign)return 'A campaign is booked. That isn\'t a secret. Cancel it first.';if(Disputes.frozen(state))return Disputes.frozenWhy(state);
  if(state.deal&&canHold(state.deal))return 'Your label has the final say on releases. It wants to know first.';
  if(kind==='song'){if(x.best.type==='diss')return 'A diss is always a surprise. Just put it out.';if(x.best.status!=='recorded')return 'Record it first.';}else{const why=Album.contentBlocked(state,x.project);if(why)return why;}
  if(!x.named)return 'Give it a title first.';
  return C.blocked(state,'release');
}
export function surpriseDrop(state,kind,id,random=Math.random,look={}){
  const why=surpriseBlocked(state,kind,id);if(why)throw new Error(why);const x=subject(state,kind,id),s=surprise(state,kind,id);if(kind==='song')Rel.prepare(state,id,look);state.hype=clamp(state.hype+s.hype);
  state.rolling={push:s.push,fans:s.fans,critic:0,breakout:1,want:0};let out;
  try{out=kind==='song'?C.release(state,id,random):C.releaseProject(state,id,random);}finally{delete state.rolling;}
  if(s.power>.35)Press.event(state,'surprise',{title:x.title});
  C.addLog(state,s.power>.35?`Nobody saw "${x.title}" coming. Everybody is talking about it.`:`You put "${x.title}" out without a word.`,s.power>.35?'good':'info');
  const entry={title:x.title,kind,id:out.id,what:x.what,month:state.month,weeks:0,steps:[],spent:0,labelPaid:0,aware:0,want:0,push:round(s.push*100),streams:kind==='song'?out.monthlyStreams:out.streams,surprise:true,word:s.word};
  (state.rollouts??=[]).unshift(entry);state.rollouts.length=Math.min(state.rollouts.length,12);return out;
}

// ---------- for the rest of the game ----------
// This week's own parts that still need you: [{id, what:'shows'|'interviews'}].
export function yours(state){
  const r=state.rollout;if(!r)return [];const w=weekOf(state,r);
  return r.steps.filter(s=>s.w===w&&STEPS[s.id].own&&(state.stats[STEPS[s.id].own]??0)<=r.marks[STEPS[s.id].own]).map(s=>({id:s.id,what:STEPS[s.id].own}));
}
export const empty=state=>{const r=state.rollout;return r?Array.from({length:r.weeks-1},(_,w)=>w).filter(w=>w>=weekOf(state,r)&&!r.steps.some(s=>s.w===w)):[];};
// What fits an empty week best for the money (your marketing director uses this).
export function fill(state,w,max){
  const r=state.rollout,x=r&&subject(state,r.kind,r.id);if(!x)return null;const town=cities(state,x.best)[0].id;
  return available(state,r.kind).filter(id=>STEPS[id].base&&!STEPS[id].own).map(id=>({w,id,...(STEPS[id].city?{city:town}:{})})).filter(s=>price(state,s.id)<=max&&!stepBlocked(state,r,s,r.steps))
    .map(s=>{const e=effect(state,r,s,{before:r.weeks-1-w});return {s,n:e.aware+e.want};}).sort((a,b)=>b.n-a.n)[0]?.s??null;
}
export const word=(n,kind)=>kind==='aware'?n>=70?'Everybody knows':n>=45?'Word is out':n>=20?'Some people know':'Hardly anyone knows':n>=70?'They can\'t wait':n>=45?'They want it':n>=20?'They\'re curious':'Nobody\'s asking';
export const critic=state=>state.rolling?.critic??0;
