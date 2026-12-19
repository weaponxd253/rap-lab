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
const head=state=>Ind.head(state.deal?.label);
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
    when:(s)=>s.manager&&(known(s,'curtis-walker')||s.fans>=5000)&&!ensure(s).flags.curtisShow?{from:'curtis-walker',fee:round(clamp(1500+s.fans*.03,1500,40000)/100)*100}:null,
    text:(s,e)=>`Skip ${short(s.manager.id)}. I'll book you myself, ${cash(e.fee)} after the show, no manager's cut. He never has to know.`,
    choices:{
      take:{label:'Take the date',detail:(s,e)=>`Paid after your next show. ${short(s.manager.id)} won't like it if he finds out.`,go:(s,e)=>{ensure(s).flags.curtisShow={month:s.month,fee:e.fee};change(s,s.manager.id,{trust:-8},'Went around him on a booking.');change(s,e.from,{trust:4},'Took the date.');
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
      ask:{label:'Ask for the priority',detail:'A Business IQ check against their pull.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{if(won){s.deal.priority='you';s.deal.priorityLock=s.month+4;sat(s,1,'You asked for the priority and got it');return {line:'Fine. You\'re first in line. Earn it.',note:'You\'re the label\'s priority for four months.'};}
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
      const l=LABELS.find(l=>l.id!==d.label&&(s.labels?.rel[l.id]?.interest??0)>=60&&Ind.head(l.id)&&known(s,Ind.head(l.id)));return l?{from:Ind.head(l.id),label:l.id,mine:head(s)}:null;},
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
      label:{label:'Side with the label',detail:'Your producer won\'t forget it.',go:(s,e)=>{change(s,e.exec,{trust:3});change(s,e.from,{trust:-8,resentment:6},'Sided with the label.');
        return {line:'Okay. I see how it is.',note:`${short(e.from)} is hurt.`};}},
      peace:{label:'Broker the peace',detail:'A Business IQ check.',odds:(s,e)=>odds(s,e.exec),go:(s,e,won)=>{for(const id of [e.from,e.exec])change(s,id,won?{respect:3}:{trust:-2});
        return won?{line:'Alright. We\'ll make it work.',note:'Both sides respect how you handled it.'}:{line:'Nobody\'s happy.',note:'Both sides are a little sore.'};}}
    },fallback:'label'},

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
      const l=LABELS.find(l=>l.id!==s.deal?.label&&Ind.head(l.id)&&was(l.id)&&(s.labels.rel[l.id]?.interest??0)>=60&&!s.labels.offers.some(o=>o.label===l.id));return l?{from:Ind.head(l.id),label:l.id}:null;},
    text:(s,e)=>`I'll admit it: we got it wrong about you. ${label(e.label).short} would like a second conversation.`,
    choices:{
      hear:{label:'Hear them out',detail:'An offer could follow soon.',go:(s,e)=>{const r=s.labels.rel[e.label];r.interest=clamp(r.interest+10,0,100);r.cooldown=0;change(s,e.from,{trust:4});return {line:'Thank you. You won\'t regret it.',note:`${label(e.label).short} is close to an offer.`};}},
      sweat:{label:'Make them sweat',detail:'They respect you more. A little colder.',go:(s,e)=>{s.labels.rel[e.label].interest=clamp(s.labels.rel[e.label].interest+5,0,100);change(s,e.from,{respect:6,trust:-2});changeRespect(s,1);return {line:'Fair. We earned that.',note:'They want you more for it.'};}},
      no:{label:'Tell them no',detail:'Respect, and a grudge.',go:(s,e)=>{const r=s.labels.rel[e.label];r.cooldown=12;r.interest=clamp(r.interest-15,0,100);change(s,e.from,{resentment:6},'You turned them down.');changeRespect(s,2);
        return {line:'Your call. Doors close.',note:`${label(e.label).short} backs off for a year.`};}}
    },fallback:'hear'},

  // 11. Your manager took a cut you didn't agree to.
  skim:{title:'Your manager\'s cut',cooldown:24,
    when:(s)=>s.manager&&T(s,s.manager.id,'integrity',85)<50&&(s.manager.earned??0)>=2000?{from:'andrea-wells',manager:s.manager.id,extra:round((s.manager.earned??0)*.2/100)*100}:null,
    text:(s,e)=>`I went through your statements. ${short(e.manager)} has been taking about ${cash(e.extra)} more than your agreement says.`,
    choices:{
      confront:{label:'Confront them',detail:'Get it back, if they pay.',odds:(s,e)=>odds(s,e.manager),go:(s,e,won)=>{const back=won?e.extra:round(e.extra/2);s.cash+=back;change(s,e.manager,{trust:-6},'Caught taking too much.');
        return {line:won?'They paid it back. Every cent.':'They paid half and called the rest "expenses".',note:`${cash(back)} back.`};}},
      fire:{label:'Fire them',detail:'No manager, and no more surprises.',go:(s,e)=>{change(s,e.manager,{resentment:8},'Fired over the money.');s.manager=null;return {line:'Good. I\'d have done the same.',note:'You don\'t have a manager any more.'};}},
      slide:{label:'Let it slide',detail:'They\'ll do it again.',go:(s,e)=>{change(s,e.manager,{respect:-4});return {line:'Your money, your call.',note:'Nothing changes. Except maybe next time it\'s more.'};}}
    },fallback:'slide'},

  // 12. A promoter's check bounces after a sold-out show.
  bounced:{title:'The check bounced',cooldown:12,
    when:(s)=>{const f=ensure(s).flags.curtisShow;if(!f||(s.lastShow?.month??-1)<f.month)return null;
      // An honest promoter just pays.
      if(T(s,'curtis-walker','integrity',30)>=50){s.cash+=f.fee;s.stats.earnings+=f.fee;ensure(s).flags.curtisShow=null;addLog(s,`Curtis paid the ${cash(f.fee)} for the date.`,'good');return null;}
      return {from:'curtis-walker',fee:f.fee};},
    text:(s,e)=>`About that ${cash(e.fee)}... the bank's being difficult. You'll get it. Probably next month.`,
    choices:{
      chase:{label:'Chase the money',detail:'A Business IQ check.',odds:(s,e)=>odds(s,e.from),go:(s,e,won)=>{const n=won?e.fee:round(e.fee/2);s.cash+=n;s.stats.earnings+=n;change(s,e.from,{respect:3,trust:-2});
        return {line:won?'Fine. Here. All of it.':'Half now. That\'s what I\'ve got.',note:`${cash(n)} recovered.`};}},
      favour:{label:'Let him owe you',detail:'No money. A favour in the bank.',go:(s,e)=>{change(s,e.from,{favours:1,trust:3},'Let the bounced check slide.');return {line:'I won\'t forget this. I owe you one.',note:'Curtis owes you a favour.'};}},
      public:{label:'Go public',detail:'Everyone hears. He pays half.',go:(s,e)=>{const n=round(e.fee/2);s.cash+=n;s.stats.earnings+=n;changeRespect(s,1);change(s,e.from,{resentment:10,trust:-6},'Called him out in public.');Press.event(s,'bounced',{promoter:'Curtis "Crown" Walker'});
        return {line:'You just cost me a lot of business.',note:`${cash(n)} back, and the story is out.`};}}
    },fallback:'favour',after:s=>{ensure(s).flags.curtisShow=null;}}
};
export const IDS=Object.keys(EVENTS);

// ---------- the week ----------
// One new event at most, at least GAP weeks after the last, from the first template (in a seeded order) whose
// trigger fires and that isn't on cooldown. An open event runs out after EXPIRES weeks: its fallback happens.
export function weekly(state,random=V.seeded(`politics:${state.artistId??''}:${weekIndex(state)}`)){
  const p=ensure(state),w=weekIndex(state);
  if(p.open&&w>=p.open.expires)choose(state,EVENTS[p.open.id].fallback,random,true);
  if(p.open||w-p.lastWeek<GAP)return null;
  const order=[...IDS].sort(()=>random()-.5);
  for(const id of order){
    const E=EVENTS[id];if(p.last[id]!==undefined&&state.month-p.last[id]<E.cooldown)continue;
    const e=E.when(state);if(!e)continue;
    return open(state,id,e);
  }
  return null;
}
export function open(state,id,e){
  const p=ensure(state),E=EVENTS[id],w=weekIndex(state);
  p.open={id,month:state.month,week:w,expires:w+EXPIRES,...e};p.lastWeek=w;p.last[id]=state.month;
  Ind.know(state,e.from);
  Ind.ensure(state).messages.unshift({from:e.from,month:state.month,text:E.text(state,p.open),unread:true,event:id});
  addLog(state,`${name(e.from)}: ${E.title.toLowerCase()}. Check your phone.`,'info');
  return p.open;
}
// The event open right now, for the screens: who, the message, and the choices with their odds.
export function pending(state){
  const p=ensure(state),e=p.open;if(!e)return null;const E=EVENTS[e.id],pp=Ind.person(e.from);
  return {id:e.id,title:E.title,from:e.from,thread:pp?.contact??e.from,name:name(e.from),text:E.text(state,e),weeksLeft:e.expires-weekIndex(state),
    choices:Object.entries(E.choices).map(([id,c])=>({id,label:word(c.label,state,e),detail:word(c.detail,state,e),chance:c.odds?c.odds(state,e):null}))};
}
const word=(x,state,e)=>typeof x==='function'?x(state,e):x;
export function choose(state,choiceId,random=Math.random,lapsed=false){
  const p=ensure(state),e=p.open;if(!e)throw new Error('Nothing to answer.');
  const E=EVENTS[e.id],c=E.choices[choiceId];if(!c)throw new Error('Not an option.');
  const won=c.odds?random()<c.odds(state,e):null;
  const r=c.go(state,e,won);E.after?.(state);p.open=null;
  p.history.unshift({id:e.id,month:state.month,from:e.from,choice:choiceId,won,lapsed,note:r.note});p.history.length=Math.min(p.history.length,KEEP);
  Ind.ensure(state).messages.unshift({from:e.from,month:state.month,text:lapsed?`You never answered. ${r.line}`:r.line,unread:lapsed});
  Ind.witness(state,e.from,`${E.title}: ${lapsed?'you never answered':word(c.label,state,e).toLowerCase()}.`);
  addLog(state,`${E.title}: ${lapsed?'you never answered, so':''} ${r.note}`.replace(/\s+/g,' '),won===false?'bad':'info');
  return {id:e.id,choice:choiceId,won,lapsed,...r};
}
