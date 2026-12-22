// Things that happen at shows (phase 7.7 slice 6). Pure functions with no Phaser or browser code.
// A show rolls one event at most when it starts, more likely in bigger rooms (and on tour, later).
// Each event happens at one moment:
//   before  a card before you walk on (the night's bill, the tickets), with a choice where there is one;
//   during  a card between songs in a set show (set-scene.js), with a choice, that moves the meters;
//   after   in the report once the show is over, if the night earned it (a viral freestyle needs a good one).
// What carries past the night goes through the systems that already exist: press (media.js), people (industry.js),
// rivals and beef (rivals.js), labels (labels.js), the songs, and the month's log.
import {addLog,changeRespect} from './career.js';
import {rating,skill,GRADES} from './freestyle.js';
import * as Live from './live.js';
import * as Ind from './industry.js';
import * as Media from './media.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as LC from './livecareer.js';
import * as Books from './finance.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const rank=g=>GRADES.findIndex(x=>x.grade===g);
const pick=(list,random)=>list[Math.floor(random()*list.length)];
export const SITUATIONS_ART='assets/live/situations.webp';
export const REACTIONS_ART='assets/live/reactions.webp';
// The picture for an event: a panel of the situations atlas (4×2), or a face from the crowd reactions (4×3).
export const artPosition=art=>art.sheet==='reactions'?`${(art.frame%4)*100/3}% ${Math.floor(art.frame/4)*50}%`:`${(art.frame%4)*100/3}% ${Math.floor(art.frame/4)*100}%`;
export const artUrl=art=>art.sheet==='reactions'?REACTIONS_ART:SITUATIONS_ART;

// ---------- who's around ----------
const friends=state=>Object.entries(state.rivals?.rel??{}).filter(([,r])=>['friend','artist'].includes(r.status)).map(([id])=>R.rival(id)).filter(Boolean);
const rivals=state=>Object.entries(state.rivals?.rel??{}).filter(([id,r])=>r.status==='rival'&&R.rival(id)&&!R.rival(id).arrives).map(([id])=>id);
const warmActs=state=>Live.ACTS.filter(a=>(state.live?.acts?.[a]??0)>=50);
const openLabels=state=>L.LABELS.filter(l=>{const rel=state.labels?.rel?.[l.id];return !rel||rel.stage!=='signed';});
const unreleased=state=>Live.setSongs(state).filter(s=>s.status!=='released');
const knownSong=state=>Live.setSongs(state).map(s=>({s,crowd:Live.numbers(state,s).crowd})).filter(x=>x.crowd>=35).sort((a,b)=>b.crowd-a.crowd)[0]?.s??null;
const you=state=>state.build?.name?.trim()||'You';

// ---------- the events ----------
// when: before / during / after. set: needs a set show (meters, songs). fits: can it happen tonight.
// options: the choice's buttons (the first is the default when a night is simulated).
export const EVENTS={
  'celebrity-guest':{good:true,when:'during',set:true,title:'A surprise guest',art:{frame:0},
    fits:s=>friends(s).length+warmActs(s).length>0,
    cast:(s,r)=>{const f=friends(s),acts=warmActs(s);if(f.length&&(!acts.length||r()<.7)){const p=pick(f,r);return {guest:p.name,rival:p.id};}return {guest:pick(acts,r)};},
    text:e=>`${e.guest} is side-stage and wants to jump on the next song.`,
    options:['BRING THEM UP','KEEP IT YOURS']},
  'sing-chorus':{good:true,when:'during',set:true,title:'They know every word',art:{frame:7},
    fits:s=>!!knownSong(s),cast:s=>({song:knownSong(s).id,title:knownSong(s).title}),
    text:e=>`The beat drops out on "${e.title}" and the whole room sings the chorus without you.`,
    options:['LET THEM SING']},
  'encore-demand':{good:true,when:'during',set:true,title:'They want more',art:{frame:3},
    fits:()=>true,text:()=>'The chant starts before the set is even over. Whatever happens, they\'ll call you back for an encore.',
    options:['SOAK IT IN']},
  'instrumental-switch':{good:true,when:'during',set:true,title:'Echo flips the beat',art:{frame:5},
    fits:()=>true,text:()=>'DJ Echo cuts to an instrumental you\'ve never heard. The crowd turns to see what you do.',
    options:['FREESTYLE OVER IT','WAVE IT OFF']},
  'mic-fails':{good:false,when:'during',set:true,title:'The mic dies',art:{frame:1},
    fits:()=>true,text:()=>'Dead air. The sound guy is waving his hands. Every face is on you.',
    options:['A CAPPELLA','WAIT FOR A FIX','KEEP GOING']},
  'boos':{good:false,when:'during',set:true,title:'Boos from the back',art:{sheet:'reactions',frame:11},
    fits:s=>(s.hype??0)<60,text:()=>'A pocket at the back starts booing between songs, and it\'s spreading.',
    options:['CALL THEM OUT','PUSH ON']},
  'vocal-exhaustion':{good:false,when:'during',set:true,title:'Your voice is going',art:{frame:1},
    fits:s=>(s.energy??100)<70,text:()=>'Your throat is raw and the set isn\'t half done.',
    options:['PUSH THROUGH','CUT IT SHORT','END THE SHOW']},
  'rival-shows-up':{good:false,when:'during',set:true,title:'A rival in the crowd',art:{frame:2},
    fits:s=>rivals(s).length>0,cast:(s,r)=>{const id=pick(rivals(s),r);return {rival:id,name:R.rival(id).name};},
    text:e=>`${e.name} is front and centre with their arms crossed, making sure you see them.`,
    options:['ANSWER FROM THE STAGE','IGNORE THEM']},
  'headline-slot':{good:true,when:'before',set:false,title:'The headliner dropped out',art:{frame:6},
    fits:s=>Live.tonight(s).tier<=5,text:()=>'The act closing tonight\'s bill pulled out an hour ago. The promoter wants you in their slot: a bigger crowd, bigger money, and bigger nerves.',
    options:['TAKE THE SLOT','KEEP YOUR SLOT']},
  'low-sales':{good:false,when:'before',set:false,title:'Half the room is empty',art:{frame:6},
    fits:s=>Live.tonight(s).tier>=2,text:()=>'Ticket sales came in low. The promoter is unhappy and the fee is shrinking.',
    options:['PLAY IT ANYWAY']},
  'support-cancels':{good:false,when:'before',set:true,title:'The opener cancelled',art:{frame:6},
    fits:s=>Live.tonight(s).tier>=3,text:()=>'Your support act called in sick. Nobody\'s warmed the room up.',
    options:['PLAY LONGER','START COLD']},
  'viral-freestyle':{good:true,when:'after',set:false,title:'Your freestyle went viral',art:{frame:5},
    fits:()=>true,earned:r=>(r.freestyle??(r.set?null:r.accuracy??r.performance))>=.75,
    text:()=>'Someone filmed your freestyle. By morning it\'s everywhere.'},
  'exec-in-crowd':{good:true,when:'after',set:false,title:'An executive was watching',art:{frame:4},
    fits:s=>openLabels(s).length>0,cast:(s,r)=>{const l=pick(openLabels(s),r);return {label:l.id,exec:L.execOf(s,l).name,short:l.short};},
    text:e=>`${e.exec} from ${e.short} was at the back all night, taking notes.`},
  'unreleased-favourite':{good:true,when:'after',set:true,title:'A new fan favourite',art:{frame:7},
    fits:s=>unreleased(s).length>0,cast:(s,r)=>{const x=pick(unreleased(s),r);return {song:x.id,title:x.title};},
    earned:r=>rank(r.grade)<=2,text:e=>`People keep asking about "${e.title}". It isn't even out yet.`},
  'promoter-dispute':{good:false,when:'after',set:false,title:'The promoter won\'t pay',art:{frame:6},
    fits:s=>Live.tonight(s).tier>=2,text:()=>'The promoter says the bar didn\'t do the numbers and offers you half.',
    options:['TAKE THE HALF','PUSH FOR IT ALL']},
  'rival-comments':{good:false,when:'after',set:false,title:'A rival talks',art:{frame:2},
    fits:s=>rivals(s).length>0,cast:(s,r)=>{const id=pick(rivals(s),r);return {rival:id,name:R.rival(id).name};},
    text:e=>`${e.name} tells anyone who'll listen that your show was a karaoke night.`,
    options:['ANSWER THEM','LET IT SLIDE']}
};

// ---------- rolling ----------
// One event at most a show: a fifth of shows at the Underground, more in bigger rooms, more again on tour.
export function chance(state,{tour=false,venue=null}={}){return clamp(.15+.04*(venue??Live.tonight(state)).tier+(tour?.15:0),0,.6);}
// Pick tonight's event, or null. set: the show has a set (during events need one).
// force: an event's id, to make it happen tonight (the browser checks set window.raplabIncident).
// exclude: events kept away tonight (a tour's crew and rest days, tour.js shield).
export function roll(state,{set=false,tour=false,random=Math.random,force=null,venue=null,exclude=[]}={}){
  if(force&&EVENTS[force])return make(state,force,random);
  if(random()>=chance(state,{tour,venue}))return null;
  const list=Object.entries(EVENTS).filter(([id,e])=>(set||!e.set)&&e.fits(state)&&!exclude.includes(id));
  if(!list.length)return null;
  return make(state,pick(list,random)[0],random);
}
// An event as it happens tonight: who's in it, and room for the choice and what came of it.
export function make(state,id,random=Math.random){const e=EVENTS[id];return {id,when:e.when,good:e.good,...(e.cast?.(state,random)??{}),choice:null,lines:[]};}
export const def=ev=>EVENTS[ev.id];
export const describe=ev=>({title:def(ev).title,text:def(ev).text(ev),art:def(ev).art,options:def(ev).options??[],good:def(ev).good});

// ---------- before you walk on ----------
// The choice for a before event. Meters move on the show (when there is one); money waits for the report.
export function before(ev,choice,show=null){
  ev.choice=choice;
  const m=show?.meters,move=(k,d)=>{if(m)m[k]=Math.round(clamp(m[k]+d));};
  if(ev.id==='headline-slot'){
    if(choice===0){move('confidence',-6);move('crowd',6);ev.lines.push('You closed the night in the headline slot.');}
    else ev.lines.push('You kept your slot. The promoter found someone else.');
  }
  if(ev.id==='low-sales'){move('crowd',-10);ev.lines.push('Half a room: the fee came in short.');}
  if(ev.id==='support-cancels'){
    if(choice===0){move('stamina',-12);move('crowd',4);ev.lines.push('You played long to cover the opener.');}
    else{move('crowd',-8);ev.lines.push('You walked on to a cold room.');}
  }
}

// ---------- between songs ----------
// The choice for a during event. Returns {delta, line, freestyle} for the card; freestyle: play a round now (the switch).
export function during(ev,choice,show,random=Math.random){
  ev.choice=choice;
  const r=show.ratings,d={stamina:0,confidence:0,crowd:0};let line='',freestyle=false;
  const roll=p=>random()<p;
  switch(ev.id){
    case 'celebrity-guest':
      if(choice===0){d.crowd=12;d.confidence=4;line=`${ev.guest} tore it up. The room lost it.`;}
      else{d.confidence=3;line='Your stage, your show.';}
      break;
    case 'sing-chorus':d.crowd=8;d.confidence=6;line=`"${ev.title}" belongs to them now.`;break;
    case 'encore-demand':d.crowd=5;show.encoreCalled=true;line='The encore is yours whatever happens.';break;
    case 'instrumental-switch':
      if(choice===0){freestyle=true;line='Eight bars, off the top.';}
      else{d.crowd=-2;line='You wave Echo off. A few groans.';}
      break;
    case 'mic-fails':
      if(choice===0){const ok=roll(.3+.6*(r.freestyle??r.flow));ev.passed=ok;
        if(ok){d.crowd=10;d.confidence=6;line='No mic, no problem. They\'re hanging on every word.';}
        else{d.crowd=-8;d.confidence=-6;line='Nobody past the third row heard a thing.';}}
      else if(choice===1){d.crowd=-6;d.stamina=8;line='Four long minutes. You got your breath back, they got bored.';}
      else{d.crowd=-3;d.confidence=-8;line='You pushed on through the spare mic. It crackled all song.';}
      break;
    case 'boos':
      if(choice===0){const ok=roll(.25+.6*r.charisma);ev.passed=ok;
        if(ok){d.crowd=10;d.confidence=4;line='You shut it down and the room cheered.';}
        else{d.crowd=-10;d.confidence=-6;line='It came out wrong. Now the whole room is booing.';}}
      else{d.confidence=-10;line='You pushed on. They got quieter, not warmer.';}
      break;
    case 'vocal-exhaustion':
      if(choice===0){d.stamina=15;ev.strained=roll(.4);line='You dug deep. Your voice will tell you about it tomorrow.';}
      else if(choice===1){show.songs=show.songs.slice(0,show.index+1);d.crowd=-5;line='You cut the set to one more song.';}
      else{show.songs=show.songs.slice(0,show.index);show.freestyle??={skipped:true};show.encore??={skipped:true};d.crowd=-15;line='You thanked them and walked off early.';}
      break;
    case 'rival-shows-up':
      if(choice===0){const ok=roll(.3+.5*r.charisma);ev.passed=ok;d.crowd=ok?10:2;d.confidence=ok?5:-3;
        line=ok?`You called ${ev.name} out by name. The room went up.`:`You went at ${ev.name}. Half the room didn't get it.`;}
      else{d.confidence=-2;line=`You played to everyone but ${ev.name}.`;}
      break;
  }
  for(const k of ['stamina','confidence','crowd'])show.meters[k]=Math.round(clamp(show.meters[k]+d[k]));
  ev.line=line;
  return {delta:d,line,freestyle};
}
// The switch's freestyle round is over: a test, great if you pass it.
export function switchDone(ev,show,res){
  const ok=res.accuracy>=.7;ev.passed=ok;
  const d={stamina:-4,confidence:ok?6:-4,crowd:ok?12:-6};
  for(const k of ['stamina','confidence','crowd'])show.meters[k]=Math.round(clamp(show.meters[k]+d[k]));
  ev.line=ok?'You rode a beat you\'d never heard. People are filming.':'You lost the pocket. Echo cut back to your track.';
  return {delta:d,line:ev.line};
}
// A simulated night takes the first option.
export function simulateDuring(ev,show,random=Math.random){if(ev.when==='during'&&ev.choice==null){const out=during(ev,0,show,random);if(out.freestyle)switchDone(ev,show,{accuracy:.5+.3*show.ratings.flow});}}
// When the card comes up: after the first song (or before the freestyle break in a one-song set).
export const duringDue=(ev,show)=>ev?.when==='during'&&ev.choice==null&&show.index>=1;

// ---------- after the show ----------
// What the event did past the night, once career.js finishShow has run. fin: its return ({fee, newFans, ...}).
// Returns the report's {id,title,text,art,good,lines,options}; options means there's a choice still to make (resolve).
export function after(state,ev,result,fin,random=Math.random){
  if(!ev)return null;
  const e=def(ev),lines=ev.lines,fans=n=>{n=Math.round(n);if(n>0){state.fans+=n;lines.push(`+${n.toLocaleString('en-US')} fans`);}},
    cash=n=>{n=Math.round(n);Books.post(state,n,n<0?'tour-costs':'live-show',e.title);lines.push(`${n>=0?'+':'−'}$${Math.abs(n).toLocaleString('en-US')}`);},
    hype=n=>{if(n){state.hype=clamp(state.hype+n);lines.push(`${n>0?'+':''}${n} hype`);}},
    respect=n=>{if(n){changeRespect(state,n);lines.push(`${n>0?'+':''}${n} respect`);}};
  const g=rank(result.grade),booker=Live.booker(state);
  if(e.when==='after'&&e.earned&&!e.earned(result))return null;   // the night didn't earn it
  ev.fee=fin?.fee??0;
  switch(ev.id){
    case 'headline-slot':if(ev.choice===0){cash(ev.fee*.5);fans((fin?.newFans??0)*.5);}break;
    case 'low-sales':cash(-ev.fee*.4);if(Ind.person(booker))Ind.change(state,booker,{trust:-1},'Low ticket sales.');break;
    case 'support-cancels':if(ev.choice===0)fans((fin?.newFans??0)*.2);break;
    case 'celebrity-guest':
      if(ev.choice===0){hype(3);if(ev.rival&&state.rivals?.rel[ev.rival]){R.change(state.rivals.rel[ev.rival],{mutual:6});lines.push(`${ev.guest} had fun: your friendship is stronger.`);}
        else if(state.live?.acts?.[ev.guest]!=null){state.live.acts[ev.guest]=clamp(state.live.acts[ev.guest]+8);lines.push(`${ev.guest} wants to do it again.`);}}
      break;
    case 'sing-chorus':{
      const s=state.songs.find(x=>x.id===ev.song);
      if(s?.status==='released'){const bump=Math.round(Math.max(200,s.discoveryStreams*.25));s.discoveryStreams+=bump;s.monthlyStreams=s.fanStreams+s.discoveryStreams;lines.push(`"${s.title}" gets a streaming bump: +${bump.toLocaleString('en-US')} plays a month.`);}
      else if(s){Live.addFamiliarity(state,s,6);lines.push(`"${s.title}" comes easier now.`);}
      break;}
    case 'instrumental-switch':if(ev.passed){hype(4);Media.event(state,'viral',{what:`${you(state)} freestyling over a surprise beat`,local:true});lines.push('Clips of the switch are going round.');}break;
    case 'mic-fails':if(ev.choice===0&&ev.passed){respect(2);Media.event(state,'viral',{what:`${you(state)}'s a cappella set when the mic died`,local:true});lines.push('The a cappella is the talk of the scene.');}break;
    case 'boos':if(ev.choice===0)respect(ev.passed?2:-2);else respect(-1);break;
    case 'vocal-exhaustion':if(ev.strained){state.energy=clamp(state.energy-25);lines.push('You strained your voice: −25 energy.');}break;
    case 'rival-shows-up':{
      const rel=state.rivals?.rel[ev.rival];if(!rel)break;
      if(ev.choice===0){R.change(rel,{intensity:12,attention:10,swing:ev.passed?4:-2});R.history(state,ev.rival,'you',`Called ${ev.name} out from the stage.`);
        R.news(state,`${you(state)} called out ${ev.name} from the stage, with ${ev.name} in the crowd.`);hype(ev.passed?4:1);
        Media.event(state,'viral',{what:`${you(state)} calling out ${ev.name} from the stage`,local:state.fans<2e4});lines.push(`The beef with ${ev.name} heats up.`);}
      else{R.change(rel,{mutual:3});lines.push(`${ev.name} left before the encore.`);}
      break;}
    case 'viral-freestyle':hype(6);fans(Math.max(50,state.fans*.02*LC.rules(state).viral));Media.event(state,'viral',{what:`A freestyle from ${you(state)}'s show`,local:state.fans<2e4});break;
    case 'exec-in-crowd':{
      const rel=L.ensure(state).rel[ev.label],gain=g<=1?8:g===2?4:-3;
      if(rel){rel.interest=clamp(rel.interest+gain);lines.push(`${ev.short}: interest ${gain>0?'+':''}${gain}`);}
      break;}
    case 'unreleased-favourite':{const s=state.songs.find(x=>x.id===ev.song);if(s){(s.live??={fam:0,at:null,shows:0}).favourite=true;lines.push(`Release "${s.title}" next and it starts warm.`);}break;}
  }
  const out={id:ev.id,title:e.title,text:e.text(ev),line:ev.line??null,art:e.art,good:e.good,lines,options:e.when==='after'&&e.options&&ev.choice==null?e.options:null};
  if(!out.options)log(state,ev,out);
  return out;
}
// The after event's choice (promoter dispute, a rival's comments). Returns the finished report.
export function resolve(state,ev,out,choice,random=Math.random){
  ev.choice=choice;const lines=out.lines,booker=Live.booker(state);
  if(ev.id==='promoter-dispute'){
    const half=Math.round(ev.fee*.5);
    if(choice===0){Books.post(state,-half,'tour-costs','The promoter kept half');lines.push(`You took half: −$${half.toLocaleString('en-US')}.`);}
    else if(random()<.3+.6*skill(rating(state.build,'business'))){lines.push('You held your ground and got every dollar.');if(Ind.person(booker))Ind.change(state,booker,{respect:2},'Stood up over a fee.');}
    else{Books.post(state,-ev.fee,'tour-costs','The promoter kept the fee');lines.push(`He walked away with all of it: −$${ev.fee.toLocaleString('en-US')}.`);if(Ind.person(booker))Ind.change(state,booker,{trust:-2,resentment:2},'Fought over a fee.');}
  }
  if(ev.id==='rival-comments'){
    const rel=state.rivals?.rel[ev.rival];
    if(rel&&choice===0){R.change(rel,{intensity:8,attention:8});R.history(state,ev.rival,'you',`Answered ${ev.name}'s comments about your show.`);
      R.news(state,`${you(state)} answered ${ev.name}'s jabs about their show.`);Media.event(state,'viral',{what:`${you(state)} and ${ev.name} going back and forth`,local:state.fans<2e4});
      lines.push(`The beef with ${ev.name} heats up.`);}
    else if(rel){R.change(rel,{swing:-3});lines.push(`Some people took ${ev.name}'s word for it.`);}
  }
  out.options=null;log(state,ev,out);return out;
}
function log(state,ev,out){addLog(state,`At the show: ${out.title.toLowerCase()}.${ev.line?` ${ev.line}`:''}`,out.good?'good':'bad');}
