// The Underground's nights (phase 7.7 slice 5). Pure rules, no browser code.
// Each week of the month has one night at the Underground, the same all week: an open mic, a cypher, a battle,
// a local showcase, a talent competition, an industry showcase, and after a release, a release party.
// Each night has its own reward, and every visit changes: who's in the room, how stacked the competition is,
// and what this crowd wants (lyrical, party, street or the trend). You play it as a freestyle round.
// The battle night uses a rival battle when one is on the table, and the industry night a label's showcase invite.
import {expectedCrowd,addLog,changeRespect,spend,blocked,ACTION_COST,ENERGY} from './career.js';
import {rating,skill,GRADES} from './freestyle.js';
import * as Live from './live.js';
import * as Ind from './industry.js';
import * as V from './voice.js';
import * as L from './labels.js';
import * as R from './rivals.js';
import * as Books from './finance.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
// art: the frame of live/events.webp (3×2): open mic, cypher, battle; industry showcase, listening party, headline.
export const KINDS={
  'open-mic':{label:'Open mic',host:'mc-showtime',art:0,reward:'Experience: your songs come easier and you walk into your next show confident',blurb:'Cheap and low stakes. MC Showtime brings you up between sign-ups.'},
  cypher:{label:'Cypher',host:'dj-echo',art:1,reward:'Relationships, and Freestyle practice',blurb:'DJ Echo\'s beat, a circle of MCs, everyone trading verses.'},
  battle:{label:'Rap battle',host:'mc-showtime',art:2,reward:'Street credibility',blurb:'Sign-up battles. Win and the room respects you; lose and it remembers.'},
  'local-showcase':{label:'Local showcase',host:'reggie-knox',art:3,reward:'Industry exposure: label interest',blurb:'Reggie\'s night for new acts. A promoter or an A&R is usually at the bar.'},
  'release-party':{label:'Release party',host:'reggie-knox',art:4,reward:'Local fans, and the new songs get known fast',blurb:'Your night, for your new release.'},
  talent:{label:'Talent competition',host:'mc-showtime',art:5,reward:'A prize for the winner',blurb:'Judges, a scoreboard, and a prize for an A or better.'},
  industry:{label:'Industry showcase',host:'reggie-knox',art:3,reward:'Label and management interest',blurb:'Labels and managers in the back. Bigger exposure, bigger room.'}
};
export const EVENTS_ART='assets/live/events.webp';
// The frame's position as a CSS background; wide (16:7 strips of the square frames) crops to the frame's middle.
export const eventPosition=(i,wide=false)=>`${(i%3)*50}% ${wide?[18,82][Math.floor(i/3)]:Math.floor(i/3)*100}%`;
export const TASTES={
  lyrical:{label:'Lyrical',attr:'wordplay',line:'They want bars. Wordplay lands.'},
  party:{label:'Party',attr:'delivery',line:'They came to move. Delivery lands.'},
  street:{label:'Street',attr:'freestyle',line:'They want it raw and off the top. Freestyle lands.'},
  trend:{label:'The trend',attr:'hitmaking',line:'They want whatever\'s hot right now. Hooks land.'}
};
export const COMPETITION=['Easy room','Tough room','Stacked'];
export const PRIZES={
  support:{label:'a support slot',line:'A support slot on a bigger bill: your next show wins a quarter more fans.'},
  studio:{label:'studio time',line:'Studio time, paid: $600 toward your next sessions.'},
  radio:{label:'a radio add',line:'A radio add: +8 hype and 300 new fans.'}
};

export const cost=()=>({actions:ACTION_COST.night,energy:ENERGY.night});

// ---------- the month's nights ----------
const fresh=state=>state.songs.filter(s=>s.status==='released'&&s.releasedMonth!=null&&state.month-s.releasedMonth<=1);
export const partyDue=state=>fresh(state).some(s=>s.live?.party==null)||played(state)&&Live.ensure(state).nights?.[`${state.month}:${state.week??0}:party`];
// The four nights of this month, one per week, the same every time you look.
export function month(state){
  const r=V.seeded(`nights77:${state.artistId??''}:${state.month}`);
  // Every month has an open mic and a cypher, and two of the bigger nights.
  const rest=['local-showcase','battle','talent','industry'].sort(()=>r()-.5);
  const kinds=['open-mic','cypher',rest[0],rest[1]].sort(()=>r()-.5);
  // A release with no party yet makes this week's night its party.
  if(partyDue(state))kinds[Math.min(3,state.week??0)]='release-party';
  return kinds.map((kind,week)=>visit(state,week,kind));
}
// One night's details: who's there, the competition, the crowd's taste, and (talent) the prize.
export function visit(state,week,kind){
  const r=V.seeded(`night77:${state.artistId??''}:${state.month}:${week}`);
  const acts=[...Live.ACTS].sort(()=>r()-.5).slice(0,kind==='cypher'?3:2);
  const tasteKeys=Object.keys(TASTES),taste=tasteKeys[Math.floor(r()*tasteKeys.length)];
  const competition=Math.min(kind==='open-mic'?1:2,Math.floor(r()*3)+(kind==='talent'||kind==='industry'?1:0));
  const crowd=[...acts];
  const labels=L.LABELS.filter(l=>state.labels?.rel?.[l.id]?.stage!=='signed').sort(()=>r()-.5).slice(0,kind==='industry'?3:kind==='local-showcase'?2:r()<.25?1:0);
  for(const l of labels)crowd.push(`${L.execOf(state,l).name} (${l.short})`);
  const rivalNames=Object.keys(state.rivals?.rel??{}).map(id=>R.rival(id)).filter(Boolean);
  const rival=rivalNames.length&&r()<.3?rivalNames[Math.floor(r()*rivalNames.length)]:null;
  if(rival)crowd.push(`${rival.name}, watching`);
  if(r()<.3)crowd.push('a journalist');
  const prizes=Object.keys(PRIZES);
  return {week,kind,...KINDS[kind],acts,taste,competition,crowd,labels:labels.map(l=>l.id),rival:rival?.id??null,
    prize:kind==='talent'?prizes[Math.floor(r()*prizes.length)]:null};
}
export const tonightNight=state=>month(state)[state.week??0];
const key=(state,week=state.week??0)=>`${state.month}:${week}`;
export const played=(state,week)=>Live.ensure(state).nights?.[key(state,week)]??null;
// What stands in the way of tonight's night.
export function nightBlocked(state){
  if(Live.tonight(state).tier>Live.FLOOR)return 'You\'ve outgrown the Underground\'s nights.';
  if(played(state))return 'You played this week\'s night.';
  const n=tonightNight(state);
  if(n.kind==='battle'&&battleRival(state))return null;   // goes through the rival battle (blocked() there)
  return blocked(state,'night');
}
// A rival battle that's on the table makes the battle night that battle; an invite makes the industry night a showcase.
export function battleRival(state){return Object.keys(state.rivals?.rel??{}).find(id=>!R.battleBlocked(state,id))??null;}
export function showcaseLabel(state){return L.LABELS.find(l=>state.labels?.rel?.[l.id]?.invite!=null&&!L.showcaseBlocked(state,l.id))?.id??null;}

// ---------- playing a night ----------
export function start(state){
  const why=nightBlocked(state);if(why)throw new Error(why);
  spend(state,'night');
  const n=tonightNight(state);
  state.pendingNight={week:state.week??0,kind:n.kind,month:state.month};
  return n;
}
export function cancel(state){if(state.pendingNight){state.pendingNight=null;addLog(state,'You walked out before your turn. Reggie noticed.','bad');}}
// The crowd's taste: a strong rating in what they like lifts the night, a weak one drags it.
export function tasteBonus(build,taste){return (skill(rating(build,TASTES[taste].attr))-.5)*.12;}
// Practice from cyphers: a slightly wider timing window in every freestyle round. Fades a point every two months.
export const PRACTICE_MAX=10;
export function practice(state){const s=Live.ensure(state);if(!s.practice)return 0;return Math.max(0,s.practice-Math.floor((state.month-(s.practiceAt??state.month))/2));}
function addPractice(state,n){const s=Live.ensure(state),now=practice(state);s.practice=Math.min(PRACTICE_MAX,now+n);s.practiceAt=state.month;}
// How a house battler or a stacked field performs, by the competition.
export const opponent=(n,r)=>.5+.11*n.competition+(r()-.5)*.12;
const rank=g=>GRADES.findIndex(x=>x.grade===g);

// The round is over: the night's reward. result is the freestyle round's {grade, performance}.
export function finish(state,result,random=Math.random){
  const p=state.pendingNight;if(!p)throw new Error('No night in progress');
  state.pendingNight=null;
  const n=visit(state,p.week,p.kind),s=Live.ensure(state);
  const performance=clamp(result.performance+tasteBonus(state.build,n.taste),0,1),g=GRADES.find(x=>performance>=x.min),r=rank(g.grade);
  (s.nights??={})[`${p.month}:${p.week}`]=g.grade;
  s.regulars++;
  const lines=[],out={kind:p.kind,label:n.label,art:n.art,grade:g.grade,performance,taste:n.taste,lines};
  const fans=x=>{const k=Math.round(x);if(k>0){state.fans+=k;lines.push(`+${k} fans`);}};
  const respect=x=>{if(x){changeRespect(state,x);lines.push(`${x>0?'+':''}${x} respect`);}};
  const hype=x=>{if(x){state.hype=clamp(state.hype+x);lines.push(`${x>0?'+':''}${x} hype`);}};
  const host=n.host;Ind.know(state,host);
  if(p.kind==='open-mic'){
    const songs=Live.setSongs(state).length?Live.setSongs(state):Live.performable(state).slice(-2);
    if(r<=2)for(const x of songs)Live.addFamiliarity(state,x,8);
    s.boost=[10,8,5,2,-3][r];
    if(r<=2&&songs.length)lines.push(`${songs.length} song${songs.length===1?'':'s'} come easier (+8 familiarity)`);
    lines.push(`Confidence ${s.boost>=0?'+':''}${s.boost} at your next show`);
    fans([60,40,25,10,0][r]);respect(r<=1?1:0);
    if(r<=2)Ind.change(state,host,{trust:1});
  }else if(p.kind==='cypher'){
    s.acts??={};
    for(const a of n.acts){s.acts[a]=clamp((s.acts[a]??30)+[10,10,5,-5,-5][r]);}
    lines.push(`${n.acts.join(', ')}: ${r<=1?'they want you back in the circle':r===2?'they nod':'they talk over your verse'}`);
    if(r<=2){addPractice(state,1);lines.push(`Freestyle practice ${practice(state)}/${PRACTICE_MAX}: your timing window is a little wider`);}
    s.boost=[6,4,2,0,-2][r];
    respect([2,1,0,0,-1][r]);
    Ind.change(state,host,{trust:r<=2?1:0,respect:r<=1?2:r>=3?-1:0});
  }else if(p.kind==='battle'){
    const opp=opponent(n,random),won=performance>=opp,who=n.acts[0];
    out.won=won;out.opponent=who;if(won){const ls=Live.ensure(state);ls.freestyleWins=(ls.freestyleWins??0)+1;}
    lines.push(won?`You beat ${who}`:`${who} took it`);
    respect(won?3+n.competition:-1);hype(won?3:0);
  }else if(p.kind==='local-showcase'||p.kind==='industry'){
    const big=p.kind==='industry',gain=r<=2?(big?[8,5,3]:[6,4,2])[r]:-2;
    for(const id of n.labels){const rel=L.ensure(state).rel[id];if(rel&&rel.stage!=='signed'){rel.interest=clamp(rel.interest+gain);}}
    if(n.labels.length)lines.push(`${n.labels.map(id=>L.label(id).short).join(', ')}: interest ${gain>0?'+':''}${gain}`);
    if(r<=1){Ind.know(state,'marcus-vega');Ind.change(state,'marcus-vega',{trust:1,respect:2});lines.push('Marcus Vega took your number');}
    hype([6,4,2,0,0][r]);
  }else if(p.kind==='release-party'){
    const songs=fresh(state);
    for(const x of songs)(x.live??={fam:0,at:null,shows:0}).party=state.month;
    s.nights[`${p.month}:${p.week}:party`]=true;   // the week stays a release party after it's played
    if(songs.length)lines.push(`${songs.map(x=>`"${x.title}"`).join(', ')}: the crowd knows ${songs.length===1?'it':'them'} now (+${Live.PARTY_KNOWS} for three months)`);
    fans(expectedCrowd(state)*[1.2,.9,.6,.3,.1][r]);hype([5,4,3,1,0][r]);
  }else if(p.kind==='talent'){
    const need=.78+.04*n.competition,won=r<=1&&performance>=need,prize=PRIZES[n.prize];
    out.won=won;
    if(won){
      lines.push(`You won ${prize.label}. ${prize.line}`);respect(1);
      if(n.prize==='support')s.support=true;
      else if(n.prize==='studio')Books.post(state,600,'prize','Talent night: studio time',{earn:0});
      else{state.fans+=300;state.hype=clamp(state.hype+8);}
    }else lines.push(r<=1?'Runner-up. The winner had the room by a hair.':'No prize tonight.');
  }
  addLog(state,`${n.label} at the Underground: grade ${g.grade}.${out.won===true?' You won.':out.won===false&&p.kind!=='talent'?' You lost.':''}`,r<=1?'good':r>=3?'bad':'info');
  return out;
}
