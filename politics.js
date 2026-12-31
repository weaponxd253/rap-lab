// Industry events (docs/career-mode.md section 17E, phase 7.6 slice 7): reusable templates, not storylines.
// Each template has a trigger (a condition on the state, the people's traits and the network), the people it uses,
// a message, two to four choices, and effects through the relationship engine, contracts, money and the press.
// At most one new event a week, and only when something real set it off. Pure rules on state.politics; the phone
// shows the message in the sender's thread with the choices as replies (inbox.js, play.js).
import {addLog,changeRespect,weekIndex,endDeal,expectedCrowd} from './career.js';
import {skill,rating} from './freestyle.js';
import {label,LABELS} from './labels.js';
import {rival} from './rivals.js';
import {labelOf,labelmates} from './roster.js';
import * as Ind from './industry.js';
import * as Net from './network.js';
import * as Lev from './leverage.js';
import * as Press from './media.js';
import * as V from './voice.js';
import * as Money from './money.js';
import * as B from './beats.js';
import * as ProducerRelations from './producer-relations.js';
import {message as rivalMessage} from './rivals.js';
import * as Moves from './moves.js';
import * as Books from './finance.js';
import {runsOwn} from './deal-types.js';
import * as Writers from './writers.js';
import * as Auth from './authenticity.js';
import * as Egos from './egos.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const cash=n=>`$${round(n).toLocaleString('en-US')}`;

export const GAP=3;        // weeks between events at least
export const EXPIRES=3;    // weeks to answer before the default happens
export const KEEP=20;

export function ensure(state){
  state.politics??={open:null,history:[],last:{},lastWeek:-99,flags:{}};
  const p=state.politics;p.history??=[];p.last??={};p.flags??={};return p;
}
const T=(state,id,t,d=50)=>Ind.traits(state,id)?.[t]??d;
const R=(state,id)=>Ind.rel(state,id)??{trust:0,respect:0,loyalty:0,resentment:0};
const known=(state,id)=>Ind.ensure(state).known.includes(id);
const name=id=>Ind.person(id)?.name??rival(id)?.name??id;
const short=id=>Ind.person(id)?.short??rival(id)?.name??id;
const year=state=>(state.startYear??2024)+Math.floor(state.month/12);
const head=state=>Ind.head(state.deal?.label,state);
const sat=(state,n,why)=>{const d=state.deal;if(!d||d.satisfaction===undefined)return;d.satisfaction=clamp(d.satisfaction+n,0,100);if(why&&Math.abs(n)>=3){(d.history??=[]).unshift({month:state.month,n:round(n),why});d.history.length=Math.min(d.history.length,12);}};
const change=(state,id,delta,note)=>{if(id&&Ind.person(id))Ind.change(state,id,delta,note);};
const rivalRel=(state,id,delta)=>{const r=state.rivals?.rel[id];if(r)for(const [k,v] of Object.entries(delta))r[k]=clamp((r[k]??0)+v,0,100);};
// A Business IQ check against the other side's pull (17G).
export function odds(state,id){return clamp(.3+.55*skill(rating(state.build,'business'))+.2*Lev.edge(state,id)+mentor(state),.1,.9);}
// A mentor (event 7) sharpens every Business IQ check.
export const MENTOR=.05;
export function mentor(state){const m=state.politics?.flags?.mentor;return m&&m!=='declined'?MENTOR:0;}
// How a public word reaches people in the year (network.js channels).
const out=state=>({'Word around town':'around town','In the magazines':'in a magazine interview','On the blogs':'on the blogs','Online':'online','On the feed':'on the feed'}[Net.channel(year(state))]??'in public');

// ---------- the templates ----------
// when(state,flags) → the event's details (who it's from, who else is in it) or null.
// text(state,e) → the message. choices: id → {label, detail, odds?(state,e), go(state,e,won) → {line, note}}.
// fallback: what happens if you never answer.
export const EVENTS={
  // 1. A promoter offers you a date behind your manager's back.
  bypass:{title:'A date off the books',cooldown:24,
    when:(s)=>s.manager&&(known(s,'curtis-walker')||s.fans>=5000)&&!busy(s)?{from:'curtis-walker',fee:round(clamp(1500+s.fans*.03,1500,40000)/100)*100}:null,
    text:(s,e)=>`Skip ${short(s.manager.id)}. I'll book you myself, ${cash(e.fee)} after the show, no manager's cut. He never has to know.`,
    choices:{
      take:{label:'Take the date',detail:(s,e)=>`Paid after your next show. ${short(s.manager.id)} won't like it if he finds out.`,go:(s,e)=>{book(s,e.fee);change(s,s.manager.id,{trust:-8},'Went around him on a booking.');change(s,e.from,{trust:4},'Took the date.');
        return {line:'Smart. Play your next show and the money\'s yours.',note:`Curtis pays ${cash(e.fee)} after your next show. ${short(s.manager.id)} trusts you less.`};}},
      tell:{label:(s,e)=>`Tell ${short(s.manager.id)}`,detail:'He hears it from you.',go:(s,e)=>{change(s,s.manager.id,{trust:6,loyalty:4},'Told him about a side offer.');change(s,e.from,{resentment:4},'You told your manager.');
        return {line:'Your loss.',note:`${short(s.manager.id)} trusts you more. Curtis is sore.`};}},
      pass:{label:'Turn it down quietly',detail:'Nobody hears about it.',go:(s,e)=>{change(s,e.from,{respect:-2});return {line:'Suit yourself.',note:'Nothing changes.'};}}
    },fallback:'pass'},

  // 2. Your record is outselling the label's favourite.
  outselling:{title:'Outselling the favourite',cooldown:12,
    when:(s)=>{const d=s.deal;if(!d||!head(s)||!d.priority||d.priority==='you'||(d.lastRatio??0)<1.3)return null;return {from:head(s),rival:d.priority};},
    text:(s,e)=>`Your record's outselling ${name(e.rival)}'s. People upstairs noticed. So did ${short(e.rival)}.`,
    choices:{
      ask:{label:'Ask for the priority',detail:'A Business IQ check against their pull.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{if(won){s.deal.priority='you';s.deal.priorityLock=s.month+4;s.deal.backed={month:s.month,by:e.from};sat(s,1,'You asked for the priority and got it');return {line:'Fine. You\'re first in line. Earn it.',note:'You\'re the label\'s priority for four months.'};}
        sat(s,-4,'You asked for the priority too soon');return {line:'One good month. Let\'s see two.',note:'No change, and they think you\'re pushy.'};}},
      humble:{label:'Stay humble',detail:'Let the numbers talk.',go:(s,e)=>{sat(s,4,'You stayed humble about your numbers');change(s,e.from,{loyalty:4,respect:2},'Didn\'t gloat.');return {line:'That\'s how you last in this building.',note:'Satisfaction up. They remember who didn\'t gloat.'};}},
      lap:{label:'Take a victory lap',detail:'Hype, and a labelmate with a grudge.',go:(s,e)=>{s.hype=clamp(s.hype+5,0,100);rivalRel(s,e.rival,{intensity:10});sat(s,-3,'You gloated about outselling a labelmate');
        return {line:'Was that necessary?',note:`Hype up. ${short(e.rival)} took it personally.`};}}
    },fallback:'humble'},

  // 3. An executive pushes you to change your sound.
  sound:{title:'Your sound',cooldown:12,
    when:(s)=>{const d=s.deal,h=head(s);if(!d||!h||d.control==='high'||T(s,h,'artistry')>=50)return null;
      const recent=s.songs.filter(x=>x.status==='released'&&x.label===d.label).slice(-3);return recent.length>=2&&recent.every(x=>x.type!=='commercial')?{from:h}:null;},
    text:(s,e)=>'I listen to what moves units. What you\'re putting out doesn\'t. Next one sounds like the radio, or we have a problem.',
    choices:{
      go:{label:'Go commercial',detail:'A commercial single within three months.',go:(s,e)=>{s.deal.obligations?.push({kind:'commercial',created:s.month,due:s.month+3,status:'open'});sat(s,5,'You agreed to change your sound');changeRespect(s,-1);
        return {line:'Now we\'re talking.',note:'New obligation: a commercial single within three months. A little respect lost.'};}},
      keep:{label:'Keep your sound',detail:'It costs goodwill.',go:(s,e)=>{sat(s,-6,'You refused to change your sound');change(s,e.from,{trust:-3},'Wouldn\'t change their sound.');changeRespect(s,1);
        return {line:'Then it better sell.',note:'Satisfaction down. Respect from people who heard.'};}},
      half:{label:'Meet them halfway',detail:'A Business IQ check.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{sat(s,won?2:-3,won?'You found a middle ground':'Your compromise didn\'t land');
        return won?{line:'A hook and your bars. I can sell that.',note:'They\'ll take a catchier record your way.'}:{line:'That\'s not halfway. That\'s your way.',note:'They heard a no.'};}}
    },fallback:'keep'},

  // 4. A competitor approaches you about signing, in secret.
  secret:{title:'Off the record',cooldown:18,
    when:(s)=>{const d=s.deal;if(!d||d.ends-s.month<=6)return null;
      const l=LABELS.find(l=>l.id!==d.label&&(s.labels?.rel[l.id]?.interest??0)>=60&&Ind.head(l.id,s)&&known(s,Ind.head(l.id,s)));return l?{from:Ind.head(l.id,s),label:l.id,mine:head(s)}:null;},
    text:(s,e)=>`This stays between us. When your deal with ${label(s.deal.label).short} is done, you call me first. I'll make it worth it.`,
    choices:{
      talk:{label:'Keep talking',detail:'Their interest rises. Your label may hear.',go:(s,e)=>{const r=s.labels.rel[e.label];r.interest=clamp(r.interest+10,0,100);change(s,e.from,{trust:4},'Kept the door open.');
        // Whether word gets back: the bigger your own head's reach, the likelier.
        const caught=e.mine&&T(s,e.mine,'influence')>=70;if(caught){sat(s,-8,'You were talking to another label');change(s,e.mine,{trust:-6},'Heard you were talking to another label.');}
        return {line:'Good. We\'ll talk.',note:`${label(e.label).short} wants you more.${caught?` ${short(e.mine)} heard about it.`:''}`};}},
      shut:{label:'Shut it down',detail:'Loyal to your label.',go:(s,e)=>{change(s,e.from,{respect:2});if(e.mine)change(s,e.mine,{loyalty:3});return {line:'Loyal. I respect it. The offer stands.',note:'Nothing changes.'};}},
      tell:{label:'Tell your label',detail:'They\'ll love you for it. The other side won\'t.',go:(s,e)=>{sat(s,6,'You told them another label called');change(s,e.from,{trust:-4,resentment:6},'You told your label about the call.');
        return {line:'Noted.',note:`Satisfaction up. ${short(e.from)} won't call again soon.`};}}
    },fallback:'shut'},

  // 5. A former labelmate publicly accuses your label of unfair treatment.
  accuses:{title:'A former labelmate talks',cooldown:24,
    when:(s)=>{const d=s.deal;if(!d||!head(s))return null;const id=Object.entries(s.rivals?.cast??{}).find(([id,c])=>c.formerLabel===d.label&&c.label!==d.label)?.[0];return id?{from:head(s),rival:id}:null;},
    text:(s,e)=>`You've heard what ${name(e.rival)} is saying about us ${out(s)}. I need you to say something.`,
    choices:{
      label:{label:'Back the label',detail:'They\'ll remember. So will the fans.',go:(s,e)=>{sat(s,6,'You backed the label in public');rivalRel(s,e.rival,{intensity:8});changeRespect(s,-2);change(s,e.from,{loyalty:5},'Backed the label in public.');
        return {line:'That\'s family.',note:`Satisfaction up. ${short(e.rival)} heard it, and some fans call it corporate.`};}},
      artist:{label:'Back the artist',detail:'Respect, and a colder building.',go:(s,e)=>{sat(s,-10,'You sided with a former labelmate');rivalRel(s,e.rival,{mutual:10});changeRespect(s,2);change(s,e.from,{trust:-6,resentment:4},'Sided against the label.');
        return {line:'Bold. Remember who signs your checks.',note:`Respect up. ${short(e.from)} won't forget it.`};}},
      out:{label:'Stay out of it',detail:'Nobody gets what they want.',go:(s,e)=>{sat(s,-2);return {line:'Silence is a statement too.',note:'Nothing much changes.'};}}
    },fallback:'out'},

  // 6. Your producer falls out with your executive.
  producers:{title:'Your producer and your label',cooldown:18,
    when:(s)=>{const h=head(s);if(!s.deal||!h||T(s,h,'greed')<65)return null;
      const id=['otis','metro','tez'].find(id=>T(s,id,'artistry')>=80&&((s.beats?.owned??[]).some(b=>b.producer===id)||(id==='tez'&&s.songs.length>=4)));return id?{from:id,exec:h}:null;},
    text:(s,e)=>`${short(e.exec)} says my beats cost too much and sound too "underground". I don't work for ${label(s.deal.label).short}. I work with you. Where are you on this?`,
    choices:{
      producer:{label:'Back your producer',detail:'Loyalty, and a cooler label.',go:(s,e)=>{change(s,e.from,{loyalty:6,trust:4},'Backed them against the label.');change(s,e.exec,{trust:-4},'Backed their producer.');sat(s,-4,'You backed your producer over the label');
        return {line:'That\'s why I work with you.',note:`${short(e.from)} is in your corner. ${short(e.exec)} less so.`};}},
      label:{label:'Side with the label',detail:'Your producer won\'t forget it.',go:(s,e)=>{change(s,e.exec,{trust:3});change(s,e.from,{trust:-8,resentment:6},'Sided with the label.');ProducerRelations.event(s,e.from,'disagreement',`label:${s.month}`,'Sided with the label in a dispute about the producer’s creative direction.');
        return {line:'Okay. I see how it is.',note:`${short(e.from)} is hurt.`};}},
      peace:{label:'Broker the peace',detail:'A Business IQ check.',odds:(s,e)=>odds(s,e.exec),go:(s,e,won)=>{for(const id of [e.from,e.exec])change(s,id,won?{respect:3}:{trust:-2});
        return won?{line:'Alright. We\'ll make it work.',note:'Both sides respect how you handled it.'}:{line:'Nobody\'s happy.',note:'Both sides are a little sore.'};}}
    },fallback:'label'},

  // A difficult producer has the beat of the year, and a catch (egos.js).
  catch:{title:'The beat with a catch',cooldown:15,off:()=>!Egos.EGO.on,when:s=>Egos.offer(s),
    text:(s,e)=>Egos.DIFFICULT[e.from].ask(e.beat.name),
    choices:{
      take:{label:(s,e)=>`Take it on their terms · ${cash(Egos.priceOf(e,'theirs'))}`,blocked:(s,e)=>Egos.short(s,e,'theirs'),detail:(s,e)=>`Production quality ${e.beat.quality}. ${Egos.DIFFICULT[e.from].cost}`,
        go:(s,e)=>{Egos.take(s,e,'theirs');change(s,e.from,{trust:3},'Took the beat on their terms.');return {line:'Good. You heard what it is.',note:`"${e.beat.name}" is in your stash, on ${short(e.from)}'s terms.`};}},
      push:{label:(s,e)=>`Push back · ${cash(Egos.priceOf(e,'yours'))}`,blocked:(s,e)=>Egos.short(s,e,'yours'),detail:'The same beat with no catch, or no beat at all.',odds:(s,e)=>Egos.odds(s,e.from),
        go:(s,e,won)=>{if(won){Egos.take(s,e,'yours');change(s,e.from,{respect:5},'Stood your ground over a beat.');return {line:'Nobody talks to me like that. Fine. Take it.',note:`"${e.beat.name}" is in your stash, with no catch. ${short(e.from)} respects you more.`};}
          ProducerRelations.event(s,e.from,'disagreement',`catch:${e.beat.id}`,`Fell out over "${e.beat.name}".`);return {line:'Then you don\'t want it badly enough. It\'s gone.',note:`${short(e.from)} took "${e.beat.name}" back. You two are on worse terms.`};}},
      walk:{label:'Walk away',detail:'No beat is worth it. Nothing is lost.',go:(s,e)=>({line:'You\'ll hear it on somebody else\'s record.',note:`You left "${e.beat.name}" where it was.`})}
    },fallback:'walk'},
  // It did well, and they'd like people to know whose it was.
  brag:{title:'Whose record is it?',cooldown:12,off:()=>!Egos.EGO.on,when:s=>{const x=Egos.boasted(s);return x?{from:x.beat.producer,songId:x.id,song:x.title}:null;},
    before:(s,e)=>{const x=s.songs.find(q=>q.id===e.songId);if(x)x.boasted=true;},
    text:(s,e)=>Egos.DIFFICULT[e.from].brag(e.song),
    choices:{
      let:{label:'Let them have it',detail:'They like you more for it. You lose a little respect.',go:(s,e)=>{change(s,e.from,{trust:6,loyalty:4},'You let them take the credit.');changeRespect(s,-2);return {line:'I knew you\'d understand.',note:`${short(e.from)} is happy. Some people think the record was all theirs.`};}},
      call:{label:'Call them about it',detail:'Between the two of you. It works better when they trust you.',leans:'Trust',odds:(s,e)=>clamp(.3+R(s,e.from).trust/150,.1,.9),go:(s,e,won)=>{if(won){change(s,e.from,{respect:4,trust:3},'Talked it out.');changeRespect(s,1);return {line:'All right. I got carried away. I\'ll say it was both of us.',note:`${short(e.from)} set it straight.`};}
        change(s,e.from,{resentment:4},'Called them out.');return {line:'I said what I said.',note:`${short(e.from)} won't take it back.`};}},
      public:{label:'Answer in public',detail:'Your side gets heard. It costs you with them either way.',leans:'Respect',odds:(s,e)=>clamp(.35+s.respect/200,.1,.85),go:(s,e,won)=>{ProducerRelations.event(s,e.from,'disagreement',`brag:${e.songId}`,`Argued in public over "${e.song}".`);change(s,e.from,{resentment:6},'You answered them in public.');s.hype=clamp(s.hype+4,0,100);changeRespect(s,won?4:-3);
        return won?{line:'You could have called me.',note:'People heard your side and believed it.'}:{line:'You could have called me.',note:'It looked like two people fighting over a record.'};}}
    },fallback:'let'},

  // 7. An influential executive offers to mentor you.
  mentor:{title:'A mentor',cooldown:999,
    when:(s)=>{if(ensure(s).flags.mentor)return null;const id=['leon-mercer','malcolm-ellis'].find(id=>known(s,id)&&R(s,id).respect>=40&&R(s,id).trust>=30);return id?{from:id}:null;},
    text:(s,e)=>e.from==='leon-mercer'?'I\'ve watched this business eat people like you. Let me show you how it really works. Lunch, once a month.':'You remind me of me, before I learned the hard way. Come by the loft. I\'ll teach you the parts nobody tells you.',
    choices:{
      yes:{label:'Accept',detail:'Better odds in business, and a debt you\'ll owe one day.',go:(s,e)=>{ensure(s).flags.mentor=e.from;change(s,e.from,{loyalty:8,trust:5,favours:-1},'Took them on as a mentor.');
        return {line:'Good. First lesson: read everything twice.',note:`${short(e.from)} mentors you: better odds in every Business IQ check. You owe them a favour.`};}},
      no:{label:'Thank them, and pass',detail:'You do it your way.',go:(s,e)=>{change(s,e.from,{respect:2});ensure(s).flags.mentor='declined';return {line:'Respect. The offer won\'t come twice.',note:'You\'ll learn it the hard way.'};}}
    },fallback:'no'},

  // 8. Your label runs into money trouble: delayed advances and cut budgets.
  trouble:{title:'Money trouble',cooldown:36,
    when:(s)=>{const d=s.deal,h=head(s);if(!d||!h||T(s,h,'risk')<70||!d.marketing)return null;return V.seeded(`trouble:${d.label}:${year(s)}`)()<.25?{from:h}:null;},
    text:(s,e)=>'I\'ll be straight with you: money is tight this year. Budgets are getting cut across the roster, yours too. It\'s temporary.',
    choices:{
      wait:{label:'Ride it out',detail:'Marketing down by a third.',go:(s,e)=>{s.deal.marketing=round(s.deal.marketing*.67/1000)*1000;sat(s,4,'You rode out the label\'s cuts');change(s,e.from,{loyalty:4},'Stuck around through the cuts.');
        return {line:'I won\'t forget this.',note:`Marketing down to ${cash(s.deal.marketing)} per release.`};}},
      demand:{label:'Demand what\'s in your contract',detail:'A Business IQ check. The contract says what it says.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{if(won){sat(s,-2,'You held the label to the contract');return {line:'Fine. Yours stays. Don\'t tell anyone.',note:'Your marketing stays where it is.'};}
        s.deal.marketing=round(s.deal.marketing*.67/1000)*1000;sat(s,-5,'You fought the cuts and lost');return {line:'There\'s nothing to give.',note:`Marketing down to ${cash(s.deal.marketing)} anyway, and they\'re annoyed.`};}},
      out:{label:'Ask to be let go',detail:'They might, to save money. Your masters stay with them.',go:(s,e)=>{const l=label(s.deal.label);change(s,e.from,{trust:-3},'Asked out during the cuts.');endDeal(s,'released');
        addLog(s,`${l.short} let you go to save money. You're a free agent.`,'info');return {line:'Go. One less budget line.',note:'Your deal is over. You owe them nothing, and they keep what they own.'};}}
    },fallback:'wait'},

  // 9. Two executives fight in public, and both want you on their side.
  feud:{title:'Pick a side',cooldown:36,
    when:(s)=>{const t=Net.ties(s).find(t=>t.kind==='rival'&&t.strength>=.5&&known(s,t.a)&&known(s,t.b)&&Ind.person(t.a)&&Ind.person(t.b)&&R(s,t.a).trust>=15&&R(s,t.b).trust>=15);
      // Whoever you trust less calls first: they're the one worried about you.
      return t?(R(s,t.a).trust<=R(s,t.b).trust?{from:t.a,other:t.b}:{from:t.b,other:t.a}):null;},
    text:(s,e)=>`You've seen what ${short(e.other)} is saying about me ${out(s)}. People want to know where you stand. So do I.`,
    choices:{
      from:{label:(s,e)=>`Stand with ${short(e.from)}`,detail:(s,e)=>`${short(e.from)} owes you. ${short(e.other)} won't forget.`,go:(s,e)=>{change(s,e.from,{trust:8,loyalty:5},'Stood with them.');change(s,e.other,{trust:-6,resentment:8},`Stood with ${short(e.from)}.`);return {line:'I knew you were smart.',note:`${short(e.from)} owes you. ${short(e.other)} doesn't forget.`};}},
      other:{label:(s,e)=>`Stand with ${short(e.other)}`,detail:(s,e)=>`${short(e.other)} owes you. ${short(e.from)} won't forget.`,go:(s,e)=>{change(s,e.other,{trust:8,loyalty:5},`Stood with them against ${short(e.from)}.`);change(s,e.from,{trust:-6,resentment:8},'Stood with the other side.');return {line:'Interesting choice.',note:`${short(e.other)} is in your corner. ${short(e.from)} isn't.`};}},
      neutral:{label:'Stay neutral',detail:'Neither is thrilled.',go:(s,e)=>{for(const id of [e.from,e.other])change(s,id,{trust:-2,respect:2});return {line:'Neutral. In this business that\'s a choice too.',note:'Both respect it. Neither trusts you more.'};}}
    },fallback:'neutral'},

  // 10. An executive who passed on you now wants to sign you.
  passed:{title:'Second thoughts',cooldown:24,
    when:(s)=>{if(!s.labels)return null;
      const was=l=>(s.labels.showcases??[]).some(x=>x.label===l&&(x.swing??0)<0&&s.month-x.month>=6)||(s.pastDeals??[]).some(x=>x.label===l&&x.reason==='dropped');
      const l=LABELS.find(l=>l.id!==s.deal?.label&&Ind.head(l.id,s)&&was(l.id)&&(s.labels.rel[l.id]?.interest??0)>=60&&!s.labels.offers.some(o=>o.label===l.id));return l?{from:Ind.head(l.id,s),label:l.id}:null;},
    text:(s,e)=>`I'll admit it: we got it wrong about you. ${label(e.label).short} would like a second conversation.`,
    choices:{
      hear:{label:'Hear them out',detail:'An offer could follow soon.',go:(s,e)=>{const r=s.labels.rel[e.label];r.interest=clamp(r.interest+10,0,100);r.cooldown=0;change(s,e.from,{trust:4});return {line:'Thank you. You won\'t regret it.',note:`${label(e.label).short} is close to an offer.`};}},
      sweat:{label:'Make them sweat',detail:'They respect you more. A little colder.',go:(s,e)=>{s.labels.rel[e.label].interest=clamp(s.labels.rel[e.label].interest+5,0,100);change(s,e.from,{respect:6,trust:-2});changeRespect(s,1);return {line:'Fair. We earned that.',note:'They want you more for it.'};}},
      no:{label:'Tell them no',detail:'Respect, and a grudge.',go:(s,e)=>{const r=s.labels.rel[e.label];r.cooldown=12;r.interest=clamp(r.interest-15,0,100);change(s,e.from,{resentment:6},'You turned them down.');changeRespect(s,2);
        return {line:'Your call. Doors close.',note:`${label(e.label).short} backs off for a year.`};}}
    },fallback:'hear'},

  // 11. Your manager took a cut you didn't agree to.
  skim:{title:'Your manager\'s cut',cooldown:24,
    // What they took beyond the agreement (career.js MANAGERS: Voss agrees to 20% and takes 24%).
    when:(s)=>s.manager&&T(s,s.manager.id,'integrity',85)<50&&(s.manager.skimmed??0)>=500?{from:'andrea-wells',manager:s.manager.id,extra:round(s.manager.skimmed/100)*100}:null,
    text:(s,e)=>`I went through your statements. ${short(e.manager)} has been taking about ${cash(e.extra)} more than your agreement says.`,
    choices:{
      confront:{label:'Confront them',detail:'Get it back, if they pay.',odds:(s,e)=>odds(s,e.manager),go:(s,e,won)=>{const back=won?e.extra:round(e.extra/2);Books.post(s,back,'settlement','What your manager overcharged',{earn:0});if(s.manager)s.manager.skimmed=0;change(s,e.manager,{trust:-6},'Caught taking too much.');
        return {line:won?'They paid it back. Every cent.':'They paid half and called the rest "expenses".',note:`${cash(back)} back.`};}},
      fire:{label:'Fire them',detail:'No manager, and no more surprises.',go:(s,e)=>{change(s,e.manager,{resentment:8},'Fired over the money.');s.manager=null;return {line:'Good. I\'d have done the same.',note:'You don\'t have a manager any more.'};}},
      slide:{label:'Let it slide',detail:'They\'ll do it again.',go:(s,e)=>{change(s,e.manager,{respect:-4});return {line:'Your money, your call.',note:'Nothing changes. Except maybe next time it\'s more.'};}}
    },fallback:'slide'},

  // 12. A promoter's check bounces after a sold-out show.
  bounced:{title:'The check bounced',cooldown:0,
    when:(s)=>{const f=ensure(s).flags.curtisBounced;return f?{from:'curtis-walker',fee:f.fee}:null;},
    text:(s,e)=>`About that ${cash(e.fee)}... the bank's being difficult. You'll get it. Probably next month.`,
    choices:{
      chase:{label:'Chase the money',detail:'A Business IQ check.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{const n=won?e.fee:round(e.fee/2);Books.post(s,n,'live-show','Curtis\'s bounced check');change(s,e.from,{respect:3,trust:-2});
        return {line:won?'Fine. Here. All of it.':'Half now. That\'s what I\'ve got.',note:`${cash(n)} recovered.`};}},
      favour:{label:'Let him owe you',detail:'No money. A favour in the bank.',go:(s,e)=>{change(s,e.from,{favours:1,trust:3},'Let the bounced check slide.');return {line:'I won\'t forget this. I owe you one.',note:'Curtis owes you a favour.'};}},
      public:{label:'Go public',detail:'Everyone hears. He pays half.',go:(s,e)=>{const n=round(e.fee/2);Books.post(s,n,'live-show','Curtis\'s bounced check');changeRespect(s,1);change(s,e.from,{resentment:10,trust:-6},'Called him out in public.');Press.event(s,'bounced',{promoter:'Curtis "Crown" Walker'});
        return {line:'You just cost me a lot of business.',note:`${cash(n)} back, and the story is out.`};}}
    },fallback:'favour',after:s=>{ensure(s).flags.curtisBounced=null;}},
  // ---------- slice 8: managers, promoters and the gatekeeper ----------
  // Voss pitches himself: bigger rooms than Julian can get you, for 20%. He takes 24% (career.js MANAGERS).
  voss:{title:'A pitch from Voss',cooldown:12,
    when:(s)=>runsOwn(s.deal)&&s.fans>=3000&&s.manager?.id!=='ray-voss'&&(s.fans>=8000||!s.manager)?{from:'ray-voss',julian:s.manager?.id==='julian-hale'}:null,
    text:(s,e)=>e.julian?'Julian\'s a nice man. Nice men book nice rooms. I book the rooms that matter: two thousand people, not twelve hundred. 20%, and you\'ll make more on the 80 than you do now.'
      :'Raymond Voss. People call me Voss. You\'re playing rooms you\'ve outgrown. I get artists into places other managers can\'t. 20%. Let\'s talk.',
    choices:{
      hire:{label:'Sign with Voss',detail:'Rooms up to 2,500 that fill better. He takes 20%.',go:(s,e)=>{if(e.julian){change(s,'julian-hale',{trust:-10,resentment:8},'Left him for Voss.');}
        s.manager={id:'ray-voss',since:s.month,earned:0,skimmed:0};change(s,'ray-voss',{trust:5});
        return {line:'Good. You won\'t recognise your bookings in a month.',note:`Voss manages you now.${e.julian?' Julian took it badly.':''} Bigger rooms, a 20% cut.`};}},
      no:{label:e=>'Not interested',detail:'He\'ll try again.',go:(s,e)=>{change(s,'ray-voss',{respect:-2});if(e.julian)change(s,'julian-hale',{loyalty:3});return {line:'Your loss. Call me when you\'re ready to grow.',note:'Nothing changes.'};}}
    },fallback:'no'},

  // Curtis books you a date of his own, when you have no manager to do it. His risks come after (book, onShow).
  curtis:{title:'A date from Curtis',cooldown:4,
    when:(s)=>!s.manager&&(known(s,'curtis-walker')||s.fans>=5000)&&!busy(s)?{from:'curtis-walker',fee:round(clamp(2500+s.fans*.04,2500,60000)/100)*100}:null,
    text:(s,e)=>`I've got a date with your name on it. My crowd, my room, ${cash(e.fee)} for you after the show. Play your next one for me.`,
    choices:{
      book:{label:'Book it',detail:(s,e)=>`${cash(e.fee)} after your next show, and his bigger crowd. Curtis pays late, short or not at all when money's tight.`,go:(s,e)=>{book(s,e.fee);change(s,e.from,{trust:3},'Booked with him.');
        return {line:'That\'s what I like. Play it like you mean it.',note:`Your next show is Curtis's: ${cash(e.fee)} promised and a bigger crowd.`};}},
      pass:{label:'Pass',detail:'Keep playing your own rooms.',go:(s,e)=>{change(s,e.from,{respect:-1});return {line:'Next time, then.',note:'Nothing changes.'};}}
    },fallback:'pass'},

  // 13. Leon offers a favour, with a price to be named later.
  leonOffer:{title:'A door from Leon',cooldown:12,
    when:(s)=>known(s,'leon-mercer')&&R(s,'leon-mercer').trust>=20&&R(s,'leon-mercer').favours>-2&&!ensure(s).flags.leonClosed?{from:'leon-mercer',label:topLabel(s)}:null,
    text:(s,e)=>'I can open a door for you. Any door. You won\'t owe me money. You\'ll owe me a favour, and I\'ll tell you which one when I need it.',
    choices:{
      showcase:{label:'A showcase slot',detail:(s,e)=>e.label?`${label(e.label).short} invites you to a showcase.`:'A label invites you to a showcase.',go:(s,e)=>{owe(s);const id=e.label??topLabel(s);if(id){const r=s.labels.rel[id];r.interest=clamp(r.interest+15,0,100);r.invite=s.month;r.stage='invited';r.cooldown=0;}
        return {line:'Done. Don\'t embarrass me.',note:`${id?label(id).short:'A label'} wants a showcase. You owe Leon a favour.`};}},
      radio:{label:'A radio add',detail:'Your latest release gets the push.',go:(s,e)=>{owe(s);const x=latest(s);if(x)x.monthlyStreams=round((x.monthlyStreams??0)*1.3);s.hype=clamp(s.hype+6,0,100);
        return {line:'Listen Friday.',note:`${x?`"${x.title}" gets added. `:''}Hype up. You owe Leon a favour.`};}},
      meeting:{label:'A meeting with Victoria',detail:'Victoria Sterling takes your call.',go:(s,e)=>{owe(s);Ind.know(s,'victoria-sterling');change(s,'victoria-sterling',{trust:10,respect:5},'Leon set up a meeting.');
        return {line:'She\'ll see you. Wear something.',note:'Victoria knows who you are now. You owe Leon a favour.'};}},
      no:{label:'No, thanks',detail:'You don\'t owe anyone.',go:(s,e)=>{change(s,e.from,{respect:2});return {line:'Careful. That\'s not an offer I make twice a year.',note:'Nothing owed.'};}}
    },fallback:'no'},

  // 14. Leon calls in a favour you owe.
  leonCalls:{title:'Leon calls it in',cooldown:3,
    when:(s)=>known(s,'leon-mercer')&&R(s,'leon-mercer').favours<0?{from:'leon-mercer',ask:['benefit','danny','feature'][s.month%3],cost:round(clamp(1000+s.fans*.01,1000,25000)/100)*100}:null,
    text:(s,e)=>({benefit:`Time to settle up. A friend's benefit needs a headliner. You'll play it, and you'll cover your own costs: about ${cash(e.cost)}.`,
      danny:'Time to settle up. Danny Vance will call you soon. You\'ll say no. Don\'t ask why.',
      feature:'Time to settle up. There\'s a young artist I look after. You\'ll do a verse for them. No fee, no complaints.'}[e.ask]),
    choices:{
      yes:{label:'Pay the favour',detail:(s,e)=>({benefit:`It costs about ${cash(e.cost)}.`,danny:'Some hype lost.',feature:'A little respect lost.'}[e.ask]),go:(s,e)=>{
        if(e.ask==='benefit'){Books.post(s,-e.cost,'other-cost','A benefit show for Leon');s.hype=clamp(s.hype+2,0,100);}else if(e.ask==='danny')s.hype=clamp(s.hype-4,0,100);else changeRespect(s,-1);
        change(s,e.from,{favours:1,trust:5,loyalty:3},'Paid back a favour.');return {line:'Good. We\'re square.',note:'You and Leon are square.'};}},
      no:{label:'Refuse',detail:'Doors close, and nobody says why.',go:(s,e)=>{change(s,e.from,{trust:-10,resentment:12,favours:-R(s,e.from).favours},'Refused to pay a favour.');ensure(s).flags.leonClosed=s.month;
        for(const r of Object.values(s.labels?.rel??{}))r.interest=clamp(r.interest-5,0,100);
        return {line:'I see.',note:'Leon doesn\'t argue. Label interest slips everywhere, and radio may get harder.'};}}
    },fallback:'no'},

  // 15. A labelmate gets your release date: a head who doesn't keep their word does it without a meeting.
  dateTaken:{title:'Your date is gone',cooldown:12,
    when:(s)=>{const h=head(s);if(!h||T(s,h,'integrity',55)>=45)return null;const song=s.songs.find(x=>x.status==='scheduled'&&x.prep?.month>s.month),mate=labelmates(s)[0];
      return song&&mate?{from:h,song:song.id,title:song.title,rival:mate}:null;},
    text:(s,e)=>`Heads up: "${e.title}" moves back a month. ${name(e.rival)} needed the date. It's done.`,
    before:(s,e)=>{const x=s.songs.find(y=>y.id===e.song);if(x?.prep)x.prep.month++;},
    choices:{
      ok:{label:'Let it go',detail:'Pick your battles.',go:(s,e)=>{sat(s,2);return {line:'Good. Next time it\'s yours.',note:`"${e.title}" comes out a month later.`};}},
      complain:{label:'Complain',detail:'They hear you. Nothing changes.',go:(s,e)=>{sat(s,-3,'You complained about your release date');change(s,e.from,{respect:2});return {line:'Noted. It\'s still done.',note:`"${e.title}" still moves.`};}},
      public:{label:'Go public',detail:'Hype, and a colder label.',go:(s,e)=>{s.hype=clamp(s.hype+4,0,100);sat(s,-10,'You went public about your release date');change(s,e.from,{trust:-5,resentment:6},'Went public about a release date.');
        Press.event(s,'public',{label:label(s.deal.label).short});return {line:'You\'ll regret that.',note:'Hype up. The label is furious.'};}}
    },fallback:'ok'},

  // 16. An A&R champions you inside the building, then leaves for a rival label.
  champion:{title:'Naomi is leaving',cooldown:999,
    when:(s)=>known(s,'naomi-cross')&&R(s,'naomi-cross').trust>=40&&!ensure(s).flags.naomiAt&&(s.deal?.label==='sterling'||(s.labels?.rel.sterling?.interest??0)>=40)?{from:'naomi-cross',to:'crossline'}:null,
    text:(s,e)=>`Before you hear it somewhere else: I'm leaving Sterling for ${label(e.to).short}. I fought for you in that building. I'd like to keep fighting for you, from over there.`,
    before:(s,e)=>{ensure(s).flags.naomiAt=e.to;Moves.move(s,'naomi-cross',e.to,`Senior A&R · ${label(e.to).name}`);if(s.deal?.label==='sterling')sat(s,-4,'Your champion at the label left');},
    choices:{
      follow:{label:'Follow her',detail:(s,e)=>`${label(e.to).short} wants you more. Sterling notices.`,go:(s,e)=>{const r=s.labels.rel;r[e.to].interest=clamp(r[e.to].interest+20,0,100);r.sterling.interest=clamp(r.sterling.interest-10,0,100);if(s.deal?.label==='sterling')sat(s,-6,'You told Naomi you\'d follow her');change(s,e.from,{loyalty:8,trust:5});
        return {line:'I hoped you\'d say that.',note:`${label(e.to).short}'s interest jumps. Sterling cools.`};}},
      stay:{label:'Stay with Sterling',detail:'Victoria hears you stayed loyal.',go:(s,e)=>{change(s,'victoria-sterling',{loyalty:5,trust:3},'Stayed when Naomi left.');change(s,e.from,{respect:2});if(s.deal?.label==='sterling')sat(s,3);
        return {line:'I understand. Good luck.',note:'Victoria knows you stayed.'};}},
      well:{label:'Wish her well',detail:'No promises either way.',go:(s,e)=>{change(s,e.from,{trust:3});return {line:'Thank you. My door\'s open.',note:'Naomi is at '+label(e.to).short+' now.'};}}
    },fallback:'well'},

  // 17. An executive asks you to cut a feature with their favourite artist.
  feature:{title:'A feature for the favourite',cooldown:12,
    when:(s)=>{const h=head(s),d=s.deal;if(!h||!d)return null;const mate=d.priority&&d.priority!=='you'?d.priority:labelmates(s)[0];return mate?{from:h,rival:mate,pay:round(clamp(5000+s.fans*.02,5000,50000)/1000)*1000}:null;},
    text:(s,e)=>`I want you on ${name(e.rival)}'s next single. Sixteen bars. It's good for both of you, and it's good for me.`,
    choices:{
      yes:{label:'Do the feature',detail:'Hype, a friendlier labelmate, a happier label.',go:(s,e)=>{s.hype=clamp(s.hype+3,0,100);rivalRel(s,e.rival,{mutual:10,intensity:-5});sat(s,5,'You did the feature they wanted');
        return {line:'That\'s a team player.',note:`Your verse on ${short(e.rival)}'s single. Hype up.`};}},
      pay:{label:'Ask to be paid',detail:(s,e)=>`${cash(e.pay)} if it lands. A Business IQ check.`,odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{if(won){Books.post(s,e.pay,'feature',e.title??'A paid verse');rivalRel(s,e.rival,{mutual:5});return {line:'Fine. Send me an invoice.',note:`${cash(e.pay)} for the verse.`};}
        sat(s,-3,'You asked to be paid for a label feature');return {line:'You want paying to help your own label?',note:'No verse, no money, a cooler label.'};}},
      no:{label:'Say no',detail:'It costs goodwill.',go:(s,e)=>{sat(s,-5,'You turned down a label feature');rivalRel(s,e.rival,{intensity:5});return {line:'Remember that when you need something.',note:`${short(e.rival)} heard you said no.`};}}
    },fallback:'no'},

  // 18. A rival label tries to poach your producer.
  poachProducer:{title:'An offer for your producer',cooldown:18,
    when:(s)=>{const id=['metro','otis','tez'].find(id=>(s.beats?.owned??[]).some(b=>b.producer===id)||(id==='tez'&&s.songs.length>=6));if(!id)return null;
      const l=LABELS.find(l=>l.id!==s.deal?.label&&Ind.head(l.id,s)&&T(s,Ind.head(l.id,s),'greed')>=70);return l?{from:id,label:l.id,match:round(clamp(5000+s.fans*.01,5000,30000)/1000)*1000}:null;},
    text:(s,e)=>`${label(e.label).short} offered me a staff deal. Good money, but it's exclusive: their artists only. I wanted to hear from you first.`,
    choices:{
      go:{label:'Tell them to take it',detail:'Their beats get harder for you to get.',go:(s,e)=>{change(s,e.from,{respect:5});const b=B.ensure(s);b.rel[e.from]=clamp((b.rel[e.from]??30)-15,0,100);
        return {line:'Thank you. I won\'t forget you said that.',note:`${short(e.from)} signs with ${label(e.label).short}. Working with them costs more now.`};}},
      match:{label:'Match the offer',detail:(s,e)=>`${cash(e.match)}, and they stay yours.`,blocked:(s,e)=>s.cash<e.match?`You need ${cash(e.match)}.`:null,go:(s,e)=>{Books.post(s,-e.match,'staff','Matched an offer to keep someone');change(s,e.from,{loyalty:10,trust:5},'Matched an offer to keep them.');
        return {line:'Say less. I\'m staying.',note:`${cash(e.match)} to keep ${short(e.from)}.`};}},
      ask:{label:'Ask them to stay',detail:'It comes down to loyalty.',odds:(s,e)=>clamp(T(s,e.from,'loyalty')/100+R(s,e.from).loyalty/200,.1,.9),go:(s,e,won)=>{if(won){change(s,e.from,{loyalty:6});return {line:'For you? Yeah. I\'ll stay.',note:`${short(e.from)} turned the offer down.`};}
        change(s,e.from,{trust:-3});const b=B.ensure(s);b.rel[e.from]=clamp((b.rel[e.from]??30)-15,0,100);return {line:'I can\'t turn that money down. Sorry.',note:`${short(e.from)} took the deal anyway.`};}}
    },fallback:'go'},

  // 19. A magazine or blog gets a leaked contract.
  leak:{title:'Your contract leaked',cooldown:999,
    when:(s)=>{const d=s.deal;if(!d||d.masters!=='label'||(d.royalty>=20&&!d.revealed?.length))return null;return V.seeded(`leak:${d.label}:${d.signed}`)()<.35&&s.month-d.signed>=4?{from:'andrea-wells',label:d.label}:null;},
    text:(s,e)=>`Someone sent Culture Wire your ${label(e.label).short} contract. The royalty, the masters, the fine print. It's ${out(s)} by tomorrow. How do you want to handle it?`,
    choices:{
      own:{label:'Own it',detail:'"I signed it. I learned."',go:(s,e)=>{changeRespect(s,-1);s.hype=clamp(s.hype+2,0,100);Press.event(s,'leak',{label:label(e.label).short});return {line:'Honest. People respect that more than they say.',note:'The story runs. You come out of it fine.'};}},
      blame:{label:'Blame the label',detail:'Respect, and an angry label.',go:(s,e)=>{changeRespect(s,1);sat(s,-8,'You blamed the label for your contract');change(s,Ind.head(e.label,s),{trust:-5});Press.event(s,'leak',{label:label(e.label).short});
        return {line:'That\'ll play well. Not in their building.',note:'Fans side with you. The label doesn\'t.'};}},
      quiet:{label:'Say nothing',detail:'It blows over. Mostly.',go:(s,e)=>{changeRespect(s,-2);Press.event(s,'leak',{label:label(e.label).short});return {line:'Silence works. Slowly.',note:'The story runs without you.'};}}
    },fallback:'quiet'},

  // 20. Your old label puts out a "greatest hits" without asking.
  hits:{title:'A greatest hits',cooldown:999,
    when:(s)=>{const past=(s.pastDeals??[]).find(x=>s.month-x.ended>=12&&Ind.head(x.label,s)&&s.songs.filter(y=>y.status==='released'&&Money.ownerOf(y)===x.label).length>=5);
      return past?{from:Ind.head(past.label,s),label:past.label}:null;},
    text:(s,e)=>`We're putting out a greatest hits: your best from your time with ${label(e.label).short}. We own the masters, so it's happening. I'm telling you as a courtesy.`,
    choices:{
      promote:{label:'Promote it',detail:'Fans, and goodwill with your old label.',go:(s,e)=>{s.fans=round(s.fans*1.03);change(s,e.from,{trust:4},'Promoted the greatest hits.');return {line:'Smart. Everybody wins.',note:'New fans find your old records.'};}},
      condemn:{label:'Condemn it',detail:'Respect, and a grudge.',go:(s,e)=>{changeRespect(s,2);change(s,e.from,{resentment:6},'Condemned the greatest hits.');return {line:'Condemn away. It\'s still coming out.',note:'Fans hear you didn\'t sign off on it.'};}},
      buy:{label:'Buy your masters back',detail:(s,e)=>`They want ${cash(Money.buybackPrice(s,e.label))}.`,blocked:(s,e)=>Money.buybackBlocked(s,e.label),go:(s,e)=>{const r=Money.buyBack(s,e.label);return {line:'Fine. They\'re yours. So is the compilation.',note:`${r.songs} masters back for ${cash(r.price)}. The compilation is cancelled.`};}}
    },fallback:'condemn'},

  // 21. An award nomination depends on who's on the committee.
  award:{title:'Awards season',cooldown:12,
    when:(s)=>{const x=s.songs.filter(y=>y.status==='released'&&(y.critic??0)>=80&&s.month-y.releasedMonth<=12).sort((a,b)=>b.critic-a.critic)[0];
      return x&&ensure(s).flags.award!==year(s)&&known(s,'leon-mercer')?{from:'leon-mercer',song:x.id,title:x.title,critic:x.critic,cost:round(clamp(3000+s.fans*.01,3000,40000)/500)*500}:null;},
    text:(s,e)=>`Awards season. "${e.title}" deserves a nomination. Deserving isn't how it works. I sit on the committee.`,
    before:(s)=>{ensure(s).flags.award=year(s);},
    choices:{
      ask:{label:'Ask Leon',detail:'A sure nomination. A favour owed.',go:(s,e)=>{owe(s);nominated(s,e);return {line:'Consider it done.',note:`"${e.title}" is nominated. You owe Leon a favour.`};}},
      campaign:{label:'Run a campaign',detail:(s,e)=>`${cash(e.cost)} on ads and dinners. Better odds.`,blocked:(s,e)=>s.cash<e.cost?`You need ${cash(e.cost)}.`:null,odds:(s,e)=>clamp((e.critic-60)/40+.25,.1,.9),
        go:(s,e,won)=>{Books.post(s,-e.cost,'marketing','An awards campaign');if(won)nominated(s,e);return won?{line:'Money well spent.',note:`"${e.title}" is nominated.`}:{line:'Not this year.',note:`${cash(e.cost)} spent. No nomination.`};}},
      music:{label:'Let the music speak',detail:'Your critics, and what the committee thinks of you.',odds:(s,e)=>clamp((e.critic-70)/40+R(s,'leon-mercer').respect/250,.05,.85),
        go:(s,e,won)=>{if(won){nominated(s,e);changeRespect(s,1);}return won?{line:'Nobody can say you bought it.',note:`"${e.title}" is nominated on its own.`}:{line:'That\'s how it works.',note:'No nomination this year.'};}}
    },fallback:'music'},

  // 22. An artist on your label wants you to back their dispute.
  dispute:{title:'A labelmate\'s fight',cooldown:18,
    // A labelmate in a public fight with your label (moves.js): someone you get on with and aren't at war with.
    when:(s)=>{const h=head(s);if(!h)return null;const d=labelmates(s).map(id=>Moves.disputeOf(s,id)).find(d=>d&&d.label===s.deal.label&&!d.asked&&(s.rivals.rel[d.artist]?.intensity??0)<50&&(s.rivals.rel[d.artist]?.mutual??0)>=10);
      return d?{from:d.artist,exec:h,issue:d.issue}:null;},
    before:(s,e)=>{const d=Moves.disputeOf(s,e.from);if(d)d.asked=true;},
    text:(s,e)=>`You've heard by now. ${label(s.deal.label).short} and me, over ${e.issue}. Are you with me? It means more if it's two of us.`,
    choices:{
      back:{label:'Back them',detail:'A friend for life, better odds for them, and a furious label.',go:(s,e)=>{rivalRel(s,e.from,{mutual:15});backed(s,e,'artist');sat(s,-8,'You backed a labelmate against the label');change(s,e.exec,{trust:-5},'Backed a labelmate\'s dispute.');changeRespect(s,1);
        return {line:'I knew I could count on you.',note:`${short(e.from)} won't forget it. Neither will ${short(e.exec)}.`};}},
      out:{label:'Stay out of it',detail:'They\'ll be hurt.',go:(s,e)=>{rivalRel(s,e.from,{mutual:-5});return {line:'Okay. I get it.',note:'You stay out of it.'};}},
      label:{label:'Side with the label',detail:'The label likes it. They won\'t.',go:(s,e)=>{sat(s,5,'You sided with the label in a dispute');backed(s,e,'label');rivalRel(s,e.from,{mutual:-15,intensity:10});change(s,e.exec,{loyalty:4});
        return {line:'Wow. Okay.',note:`The label appreciates it. ${short(e.from)} doesn't.`};}}
    },fallback:'out'},

  // 23. A gatekeeper blocks a radio add after you crossed them.
  radio:{title:'Radio passed',cooldown:6,
    when:(s)=>{const crossed=ensure(s).flags.leonClosed!=null||R(s,'leon-mercer').resentment>=25;const x=latest(s);
      return crossed&&known(s,'leon-mercer')&&x&&s.month-x.releasedMonth<=1?{from:'theo-banks',song:x.id,title:x.title}:null;},
    text:(s,e)=>`Radio passed on "${e.title}". All of them, same day. Nobody will say it, but word is Leon made some calls.`,
    choices:{
      peace:{label:'Make peace with Leon',detail:'Owe him a favour, and the record gets played.',go:(s,e)=>{owe(s);change(s,'leon-mercer',{resentment:-15,trust:5},'Came to make peace.');ensure(s).flags.leonClosed=null;
        return {line:'Leon took your call. The add came through the next day.',note:`"${e.title}" gets played. You owe Leon a favour.`};}},
      around:{label:'Go around him',detail:'Push it yourself. A Business IQ check.',odds:(s,e)=>odds(s,'leon-mercer'),go:(s,e,won)=>{const x=s.songs.find(y=>y.id===e.song);
        if(won){s.hype=clamp(s.hype+6,0,100);return {line:'You didn\'t need radio. Look at that.',note:'Hype up anyway.'};}if(x)x.monthlyStreams=round((x.monthlyStreams??0)*.75);return {line:'It didn\'t catch.',note:`"${e.title}" stalls.`};}},
      let:{label:'Let it go',detail:'The record suffers.',go:(s,e)=>{const x=s.songs.find(y=>y.id===e.song);if(x)x.monthlyStreams=round((x.monthlyStreams??0)*.75);return {line:'That\'s the business.',note:`"${e.title}" stalls without radio.`};}}
    },fallback:'let'},

  // A new boss: your label changed hands, or its head left (moves.js). First impressions, or a way out.
  newboss:{title:'A new boss',cooldown:0,
    when:(s)=>{const n=s.deal?.newHead;return n&&!n.met&&s.month-n.month<=3&&head(s)===n.id?{from:n.id,before:n.from,label:s.deal.label}:null;},
    text:(s,e)=>`${label(e.label).short} is mine to run now. I've read your contract${e.before?`, and I know how ${short(e.before)} ran things`:''}. Come in and tell me why you're worth what we pay you.`,
    before:(s,e)=>{s.deal.newHead.met=true;},
    choices:{
      impress:{label:'Make the case',detail:'A Business IQ check. A good start with the new regime.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{sat(s,won?10:2,won?'You won over the new boss':null);change(s,e.from,won?{trust:8,respect:5}:{respect:2},won?'Made a strong case for yourself.':null);
        return won?{line:'Good. You\'re part of the plan.',note:'The new boss is on your side. For now.'}:{line:'We\'ll see.',note:'Not much of a first impression either way.'};}},
      out:{label:'Ask to be let go',detail:'New owners clean house. A check against their integrity and your leverage. Your masters stay with them.',
        odds:(s,e)=>clamp(.2+T(s,e.from,'integrity')/250+.4*Lev.edge(s,e.from),.05,.85),go:(s,e,won)=>{const l=label(e.label);
        if(won){change(s,e.from,{respect:2});endDeal(s,'released');addLog(s,`The new regime at ${l.short} let you go. You're a free agent.`,'info');return {line:'Fine. Clean slate for both of us.',note:'Your deal is over. They keep what they own.'};}
        sat(s,-8,'You asked the new boss to let you go');change(s,e.from,{trust:-6},'Asked out on day one.');return {line:'No. You\'re under contract. Act like it.',note:'You stay, and they know you wanted out.'};}},
      wait:{label:'Wait and see',detail:'Keep your head down.',go:(s,e)=>({line:'Fine. My door\'s open, once.',note:'Nothing changes yet.'})}
    },fallback:'wait'},

  // 24. Someone you burned offers to make peace.
  peace:{title:'An olive branch',cooldown:12,
    when:(s)=>{const id=Ind.known(s).map(p=>p.id).find(id=>R(s,id).resentment>=30&&T(s,id,'vindictiveness')<70);return id?{from:id}:null;},
    text:(s,e)=>'We\'ve had our problems. Life\'s short and this business is shorter. I\'m willing to put it behind us if you are.',
    choices:{
      yes:{label:'Accept',detail:'The grudge fades.',go:(s,e)=>{change(s,e.from,{resentment:-20,trust:5},'Made peace.');return {line:'Good. Clean slate.',note:`${short(e.from)} lets it go.`};}},
      terms:{label:'Accept, on terms',detail:'Peace, and they owe you one. A Business IQ check.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{if(won){change(s,e.from,{resentment:-20,favours:1},'Made peace, on terms.');return {line:'Fair. I owe you one.',note:`${short(e.from)} lets it go, and owes you a favour.`};}
        change(s,e.from,{resentment:-8});return {line:'Don\'t push it.',note:'Some of the grudge fades.'};}},
      no:{label:'Refuse',detail:'It stays bad.',go:(s,e)=>{change(s,e.from,{resentment:5});changeRespect(s,1);return {line:'Your call.',note:`${short(e.from)} won't offer again soon.`};}}
    },fallback:'no'},

  // 28. The label would rather somebody else wrote the next one.
  penman:{title:'Their writer, your name',cooldown:36,
    when:(s)=>s.deal&&head(s)&&s.deal.satisfaction!==undefined&&s.deal.satisfaction<58&&s.songs.filter(x=>x.status==='released').length>=3&&!s.writers?.covered?{from:head(s),label:s.deal.label}:null,
    text:(s,e)=>'The next one needs a professional on it. We have people. Nobody has to know, and we\'ll cover the fee until it earns.',
    choices:{
      take:{label:'Let them pay for a writer',detail:'For six months, the next writer you hire goes on what you owe the label.',go:(s,e)=>{Writers.ensure(s).covered={label:e.label,until:s.month+Writers.COVER};sat(s,5,'You agreed to work with a writer');
        return {line:'Good. Pick whoever you like. Send us the bill.',note:'The label covers the next writer you hire. You owe it back out of your share.'};}},
      own:{label:'"I write my own"',detail:'They wanted a hit, not a principle.',go:(s,e)=>{sat(s,-4,'You turned down their writer');change(s,e.from,{respect:3},'Wouldn\'t let anybody else write it.');Auth.move(s,2,'Turned down the label\'s writer.');
        return {line:'Then write us one we can sell.',note:'They\'re less happy, and a little impressed.'};}},
      later:{label:'Say you\'ll think about it',detail:'Nothing changes.',go:(s,e)=>{sat(s,-1,null);return {line:'Don\'t think too long.',note:'Nothing changes.'};}}
    },fallback:'later'}

};
export const IDS=Object.keys(EVENTS);

// ---------- slice 9 helpers ----------
const backed=(s,e,side)=>{const d=Moves.disputeOf(s,e.from);if(d)d.backed=side;};
// ---------- slice 8 helpers ----------
const busy=s=>!!(ensure(s).flags.curtisShow||ensure(s).flags.curtisBounced);
const latest=s=>s.songs.filter(x=>x.status==='released').sort((a,b)=>(b.releasedMonth??0)-(a.releasedMonth??0))[0]??null;
const owe=s=>change(s,'leon-mercer',{favours:-1},'Did you a favour.');
// The label that wants you most, that you're not on.
function topLabel(s){if(!s.labels)return null;return LABELS.filter(l=>l.id!==s.deal?.label&&s.labels.rel[l.id]).sort((a,b)=>s.labels.rel[b.id].interest-s.labels.rel[a.id].interest)[0]?.id??null;}
function nominated(s,e){changeRespect(s,4);s.hype=clamp(s.hype+5,0,100);for(const r of Object.values(s.labels?.rel??{}))r.interest=clamp(r.interest+5,0,100);
  Press.event(s,'nominated',{title:e.title});addLog(s,`"${e.title}" is nominated for an award.`,'good');}

// ---------- Curtis's shows and their risks ----------
// A date with Curtis: decided when you book it, from his integrity and his appetite for risk. He pays, pays a
// month late, pays short (the check bounces: event 12), or cancels before you play when money is tight.
export function outcome(state,random){
  const integrity=T(state,'curtis-walker','integrity',30),risk=T(state,'curtis-walker','risk',90),r=random();
  const cancel=risk/1000,short=(100-integrity)/250,late=.2;
  return r<cancel?'cancel':r<cancel+short?'short':r<cancel+short+late?'late':'paid';
}
export function book(state,fee,random=V.seeded(`curtis:${state.artistId??''}:${state.month}:${fee}`)){
  ensure(state).flags.curtisShow={month:state.month,week:weekIndex(state),fee,outcome:outcome(state,random)};Ind.know(state,'curtis-walker');
  return ensure(state).flags.curtisShow;
}
// Your next show after booking is his: a bigger crowd brings more fans, and then the money, or not.
export function onShow(state,crowd){
  const f=ensure(state).flags,b=f.curtisShow;if(!b||b.outcome==='cancel'||state.month<b.month)return null;
  f.curtisShow=null;const extra=round(crowd*.5*.4);state.fans+=extra;
  if(b.outcome==='paid'){Books.post(state,b.fee,'live-show','Curtis\'s date');addLog(state,`Curtis's crowd showed up: +${extra} more fans. He paid the ${cash(b.fee)}.`,'good');}
  else if(b.outcome==='late'){f.curtisLate={fee:b.fee,month:state.month+1};addLog(state,`Curtis's crowd showed up: +${extra} more fans. The money is "coming next month".`,'info');}
  else{f.curtisBounced={fee:b.fee};addLog(state,`Curtis's crowd showed up: +${extra} more fans. His check bounced.`,'bad');}
  return {extra,outcome:b.outcome};
}
// Late money arrives; a cancelled date is called off a couple of weeks after you booked it.
function curtisWeek(state){
  const f=ensure(state).flags,w=weekIndex(state);
  if(f.curtisLate&&state.month>=f.curtisLate.month){Books.post(state,f.curtisLate.fee,'live-show','Curtis, a month late');addLog(state,`Curtis finally paid the ${cash(f.curtisLate.fee)}.`,'info');f.curtisLate=null;}
  if(f.curtisShow?.outcome==='cancel'&&w>=f.curtisShow.week+2){
    f.curtisShow=null;Ind.ensure(state).messages.unshift({from:'curtis-walker',month:state.month,text:`Bad news. The date's off. Money's tight this month. We'll do it another time, I promise.`,unread:true,event:true});
    change(state,'curtis-walker',{trust:-4},'Cancelled your date.');addLog(state,`Curtis cancelled your date. Money's tight, he says.`,'bad');
  }
}


// ---------- the week ----------
// One new event at most, at least GAP weeks after the last, from the first template (in a seeded order) whose
// trigger fires and that isn't on cooldown. An open event runs out after EXPIRES weeks: its fallback happens.
// These are about the deal you're on. When it ends, so does the question.
const ABOUT_DEAL=new Set(['outselling','sound','secret','accuses','producers','trouble','dateTaken','feature','leak','dispute','newboss']);
const dealKey=state=>state.deal?`${state.deal.label}:${state.deal.signed}`:null;
function dropStale(p,state){const e=p.open;if(e&&ABOUT_DEAL.has(e.id)&&(!state.deal||e.deal!==undefined&&e.deal!==dealKey(state)))p.open=null;}
export function weekly(state,random=V.seeded(`politics:${state.artistId??''}:${weekIndex(state)}`)){
  const p=ensure(state),w=weekIndex(state);
  curtisWeek(state);dropStale(p,state);
  if(p.open&&w>=p.open.expires)choose(state,EVENTS[p.open.id].fallback,random,true);
  if(p.open||w-p.lastWeek<GAP)return null;
  const order=IDS.filter(id=>!EVENTS[id].off?.()).sort(()=>random()-.5);
  for(const id of order){
    const E=EVENTS[id];if(p.last[id]!==undefined&&state.month-p.last[id]<E.cooldown)continue;
    const e=E.when(state);if(!e)continue;
    return open(state,id,e);
  }
  return null;
}
export function open(state,id,e){
  const p=ensure(state),E=EVENTS[id],w=weekIndex(state);
  p.open={id,month:state.month,week:w,expires:w+EXPIRES,deal:dealKey(state),...e};p.lastWeek=w;p.last[id]=state.month;
  E.before?.(state,p.open);
  say(state,e.from,E.text(state,p.open),true);
  addLog(state,`${name(e.from)}: ${/^(Leon|Naomi)\b/.test(E.title)?E.title:E.title[0].toLowerCase()+E.title.slice(1)}. Check your phone.`,'info');
  return p.open;
}
// The event open right now, for the screens: who, the message, and the choices with their odds.
export function pending(state){
  const p=ensure(state);dropStale(p,state);const e=p.open;if(!e)return null;const E=EVENTS[e.id],pp=Ind.person(e.from);
  return {id:e.id,title:E.title,from:e.from,thread:pp?.contact??e.from,name:name(e.from),text:E.text(state,e),weeksLeft:e.expires-weekIndex(state),
    choices:Object.entries(E.choices).map(([id,c])=>({id,label:word(c.label,state,e),detail:word(c.detail,state,e),chance:c.odds?c.odds(state,e):null,leans:c.leans,blocked:c.blocked?.(state,e)??null}))};
}
const word=(x,state,e)=>typeof x==='function'?x(state,e):x;
// A message from the sender: an industry person's thread, or a rival's (event 22).
function say(state,from,text,unread){
  if(Ind.person(from)){Ind.know(state,from);Ind.ensure(state).messages.unshift({from,month:state.month,text,unread,event:true});}
  else if(rival(from)&&state.rivals)rivalMessage(state,from,text),state.rivals.messages[0].unread=unread;
}
export function choose(state,choiceId,random=Math.random,lapsed=false){
  const p=ensure(state);dropStale(p,state);const e=p.open;if(!e)throw new Error('Nothing to answer.');
  const E=EVENTS[e.id],c=E.choices[choiceId];if(!c)throw new Error('Not an option.');
  const why=!lapsed&&c.blocked?.(state,e);if(why)throw new Error(why);
  const won=c.odds?random()<c.odds(state,e):null;
  const r=c.go(state,e,won);E.after?.(state);p.open=null;
  p.history.unshift({id:e.id,month:state.month,from:e.from,choice:choiceId,won,lapsed,note:r.note});p.history.length=Math.min(p.history.length,KEEP);
  say(state,e.from,lapsed?`You never answered. ${r.line}`:r.line,lapsed);
  if(Ind.person(e.from))Ind.witness(state,e.from,`${E.title}: ${lapsed?'you never answered':word(c.label,state,e).toLowerCase()}.`);
  addLog(state,`${E.title}: ${lapsed?`you never answered, so ${r.note[0].toLowerCase()}${r.note.slice(1)}`:r.note}`,won===false?'bad':'info');
  return {id:e.id,choice:choiceId,won,lapsed,...r};
}
