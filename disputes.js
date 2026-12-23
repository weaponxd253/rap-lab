// When business goes wrong (docs/disputes.md): a label sits on your record, a producer wants more of a hit, money goes
// missing, somebody comes for your artist. A dispute is a conversation over weeks, not one question: what you say
// changes how the other side feels, and what they do next depends on who they are and how you've treated them. Most can
// end four or five ways, none of them simply right. Anything can go to a judge, which takes months and money, and you
// can still settle while you wait. Loud ones reach the press. Pure rules on state.disputes, seeded, so the game's own
// dice are never touched.
import * as C from './career.js';
import * as Books from './finance.js';
import * as Rights from './rights.js';
import * as Money from './money.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Ind from './industry.js';
import * as House from './house.js';
import * as P from './imprint.js';
import * as Team from './team.js';
import * as Spon from './sponsors.js';
import * as Hold from './holdings.js';
import {fire as fireManager} from './indie.js';
import * as Relations from './producer-relations.js';
import * as X from './roster.js';
import {LABELS,label as labelOf} from './labels.js';
import {clause,runsOwn} from './deal-types.js';
import {CAST,rival,relation,change as rivalChange,news,history} from './rivals.js';
import {REGIONAL_MARKETS} from './music-data.js';
import {seeded} from './voice.js';
import {inflation} from './tour.js';
import {level as hard} from './difficulty.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round;
const usd=n=>`$${round(n).toLocaleString('en-US')}`,nice=n=>{const s=n>=1e6?25000:n>=1e5?5000:n>=1e4?500:50;return Math.max(s,round(n/s)*s);};
const roll=(state,...key)=>seeded(`case:${state.artistId??''}:${key.join(':')}`)(),pick=(l,n)=>l[Math.min(l.length-1,Math.floor(n*l.length))];
const date=(s,m)=>C.dateLabel({startYear:s.startYear,month:m}),months=n=>`${n} ${n===1?'month':'months'}`;

export const GAP=4,AGAIN=24,MOST=2,ANSWER=2,COURT=3,LOUD=65;   // months between new ones; before the same kind comes back; open at once; to answer; in court; when people hear about it
export function ensure(state){return state.disputes??={version:1,next:1,open:[],past:[],last:{},lastNew:-99,word:60,frozen:null};}

// ---------- your word ----------
// Whether you do what you said you would. Labels read it before they write a number down.
export const word=state=>state.disputes?.word??60;
export function keepWord(state,n){const D=ensure(state);D.word=clamp(D.word+(n>0?n*clamp((105-D.word)/45,.1,1):n));}
export const wordLabel=n=>n>=80?'Your word is enough':n>=62?'People trust you':n>=42?'Mixed':n>=25?'People want it in writing':'Nobody believes you';
export const advanceFactor=state=>round((n=>n>=60?1+(n-60)/600:1-(60-n)/220)(word(state))*100)/100;

// ---------- the other side ----------
const T=(s,c,t,d=50)=>c.temper?({grudge:{vindictiveness:80,generosity:35},loyalist:{generosity:75,loyalty:80,vindictiveness:15},strategist:{greed:70,vindictiveness:30},opportunist:{ego:80,greed:60},purist:{integrity:80,ego:60},drifter:{generosity:60,vindictiveness:20}}[c.temper]?.[t]??d):Ind.traits(s,c.who)?.[t]??d;
const near=(s,c)=>Ind.person(c.who)?Ind.rel(s,c.who)?.trust??0:rival(c.who)?relation(s,c.who).mutual-40:c.artist?(House.artist(s,c.artist)?.mood??50)-50:0;
export function party(state,c){
  const p=Ind.person(c.who),r=rival(c.who),a=c.artist&&c.who===c.artist?House.artist(state,c.artist):null,x=p??rival(a?.rival)??r??a;
  return {name:x?.name??c.name,short:x?.short??x?.name??c.name,portraits:x?.portraits??c.portraits??null,role:p?Ind.roleOf(state,c.who):c.artist&&c.who===c.artist?'Your artist':r?'Rapper':c.role??''};
}
const feel=(s,c,d,note)=>{   // how the other side sees you afterwards: the same relationships as everywhere else
  if(Ind.person(c.who))Ind.change(s,c.who,d,note);
  else if(rival(c.who)){rivalChange(relation(s,c.who),{mutual:(d.trust??0)*1.5,intensity:(d.resentment??0)-(d.trust>0?d.trust:0)});if(note)history(s,c.who,'you',note);}
  else if(c.artist&&c.who===c.artist){const a=House.artist(s,c.artist);if(a)House.feel(s,a,(d.trust??0)*1.6-(d.resentment??0));}
};
export const heatWord=n=>n>=80?'Not speaking':n>=60?'Shouting':n>=40?'Tense':n>=20?'Annoyed':'Polite';
function push(s,c,n){c.heat=clamp(c.heat+(n>0?n*(.7+T(s,c,'vindictiveness')/120):n));if(c.heat>=LOUD&&!c.public)loud(s,c);}
function loud(s,c){
  if(c.public||KINDS[c.kind].quiet)return;c.public=true;Img.shift(s,{controversy:4},{why:`Everybody knows about you and ${party(s,c).short}.`});
  Press.event(s,'disputePublic',{other:party(s,c).short,what:KINDS[c.kind].about(s,c)});note(c,s,'note','It\'s in the press now.');
}
const note=(c,s,who,text)=>{c.log.push({month:s.month,who,text});if(c.log.length>14)c.log.splice(1,1);};
// Asking for something: how you do business, who's beside you, what they think of you, and how angry they are.
export const talkOdds=(s,c,base)=>clamp(base+.18*C.bizSkill(s)+.1*Team.power(s,'attorney')+near(s,c)/250-c.heat/300+(T(s,c,'generosity')-50)/300+hard(s).bargain,.05,.85);
export const courtOdds=(s,c)=>clamp((c.proof??.45)+.22*Team.power(s,'attorney')+.08*C.bizSkill(s),.1,.82);
export const courtCost=(s,stake)=>nice(clamp(stake*.15,1500*inflation(s),150000*inflation(s))*hard(s).cost);
const inHundred=n=>`About ${round(n*20)*5} in 100`;
const pay=(s,n,kind,text,c,company=false)=>company?Books.companyPays(s,n,kind,text):Books.post(s,-n,kind,text,{ref:`dispute:${c.id}`});
const get=(s,n,text,c,company=false)=>Books.post(s,n,'settlement',text,{ref:`dispute:${c.id}`,...(company?{account:'company'}:{})});

// ---------- how a conversation moves ----------
// Each answer returns one of: next (a new round, now or after some months), done (how it ended), or court.
const next=(stage,say,wait=0,more={})=>({stage,say,wait,...more});
const done=(ending,line,more={})=>({ending,line,...more});
const court=(line,cost)=>({court:true,line,cost});
const judge=(s,c,stake,extra='')=>({id:'court',label:`Take it to a judge · ${usd(courtCost(s,stake))}`,detail:`${inHundred(courtOdds(s,c))} to win, ${months(COURT)} to wait.${extra}`,cost:courtCost(s,stake)});
const song=(s,c)=>s.songs.find(x=>x.id===c.song),art=(s,c)=>House.artist(s,c.artist),deal=(s,c)=>Spon.ensure(s).deals.find(d=>d.id===c.sponsor);
const moveSplit=(s,c,n)=>{
  const x=song(s,c),l=x.split=structuredClone(Rights.splitOf(s,x)),you=l[0],most=Math.max(0,you.share-Rights.LEAST),k=Math.min(n,most);let w=l.find(y=>y.id===c.who);
  if(!w){w={id:c.who,name:party(s,c).name,role:c.kind==='sample'?'sample':'producer',share:0};l.push(w);}you.share-=k;w.share+=k;return w.share;
};
const freeze=(s,c,until)=>{const D=ensure(s);D.frozen=until==null||until<=s.month?null:{until,label:c.label};};
export const frozen=state=>{const f=state.disputes?.frozen;return f&&state.deal?.label===f.label&&state.month<f.until?f:null;};
export const frozenWhy=state=>{const f=frozen(state);return f?`${labelOf(f.label).short} is holding your next release until ${date(state,f.until)}. Take it up with them.`:null;};
const sat=(s,n,why)=>{const d=s.deal;if(d?.satisfaction==null)return;d.satisfaction=clamp(d.satisfaction+n);(d.history??=[]).unshift({month:s.month,n,why});d.history.length=Math.min(12,d.history.length);};
const execs=(s,not=[])=>LABELS.filter(l=>!not.includes(l.id)&&Ind.head(l.id,s)).map(l=>({label:l.id,who:Ind.head(l.id,s)}));
const star=(s,labelId)=>X.signedTo(s,labelId)?.find?.(id=>s.rivals?.cast[id]);
const roomy=s=>s.imprint&&House.ensure(s).roster.length<House.tier(s).artists;

export const KINDS={
  // ---------- 1. your label sits on your record ----------
  delay:{about:()=>'a record that isn\'t coming out',icon:'release-delay',
    when:s=>{const d=s.deal,who=d&&Ind.head(d.label,s);if(!d||!who||runsOwn(d)||s.month-d.signed<5||d.ends-s.month<6||s.rollout||frozen(s))return null;const l=s.songs.filter(x=>x.status==='recorded'&&x.type!=='diss');
      return l.length>=2?{who,label:d.label,hold:3+Math.floor(roll(s,'hold',s.month)*3),proof:clause(d,'approval')==='artist'?.7:clause(d,'approval')==='consult'?.45:.25,favourite:star(s,d.label)??null}:null;},
    open:(s,c)=>{freeze(s,c,s.month+c.hold);for(const o of s.deal.obligations??[])if(o.status==='open')o.due+=c.hold;},
    valid:(s,c)=>s.deal?.label===c.label&&!!ensure(s).frozen,
    title:(s,c)=>`${labelOf(c.label).short} is holding your next record`,
    say:(s,c)=>c.favourite?`"${rival(c.favourite).name} comes out this spring. We can't push two at once. You move to ${date(s,s.disputes.frozen?.until??s.month+c.hold)}."`:`"The room upstairs isn't sure about it yet. We're moving you to ${date(s,s.disputes.frozen?.until??s.month+c.hold)}. It's not personal."`,
    stages:{
      talk:(s,c)=>[{id:'wait',label:'Accept it',detail:`Nothing comes out for ${months(Math.max(1,s.disputes.frozen.until-s.month))}. The label remembers who made it easy.`},{id:'ask',label:'Ask for something in return',detail:`${inHundred(talkOdds(s,c,.35))} to get a better date or money for the wait.`,odds:talkOdds(s,c,.35)},{id:'tell',label:'Tell people why it\'s late',detail:'Your fans will be loud. So will the label.'},judge(s,c,s.deal.advance*.4,' The contract says who decides on dates.')],
      offer:(s,c)=>[{id:'date',label:'Take the earlier date',detail:'One more month, and it\'s out.'},{id:'money',label:`Take ${usd(c.amount)} and wait`,detail:'Paid now. It doesn\'t come out of your royalties.'},{id:'both',label:'Ask for both',detail:`${inHundred(talkOdds(s,c,.1))}. Or you may get neither.`,odds:talkOdds(s,c,.1)}],
      cold:(s,c)=>[{id:'wait',label:'Let it go',detail:'You wait, and nobody is happy.'},{id:'tell',label:'Tell people why it\'s late',detail:'Your fans will be loud. So will the label.'},judge(s,c,s.deal.advance*.4)]},
    go:(s,c,o,won)=>{const name=labelOf(c.label).short;
      if(o==='wait'){sat(s,c.stage==='talk'?6:1,'You waited when they asked you to');feel(s,c,{trust:c.stage==='talk'?5:0,respect:-1},'Waited without a fuss.');return done('waited',`You wait. It comes out after ${date(s,s.disputes.frozen.until)}.`,{word:2});}
      if(o==='ask'){c.amount=nice(clamp(s.deal.advance*.06+s.fans*.02,1000,250000)*inflation(s)**.3);if(won)return next('offer','"Fair enough. I can find you an earlier date, or I can find you some money. Not both."');push(s,c,14);return next('cold','"It isn\'t up for discussion. You signed the page that says so."');}
      if(o==='date'){freeze(s,c,s.month+1);feel(s,c,{respect:2},'Got an earlier date without a fight.');return done('earlier','It comes out next month.',{word:1});}
      if(o==='money'){get(s,c.amount,`${name}, for the wait`,c);return done('paid',`${name} paid you ${usd(c.amount)} to wait.`);}
      if(o==='both'){if(won){freeze(s,c,s.month+1);get(s,c.amount,`${name}, for the wait`,c);feel(s,c,{respect:5,resentment:4},'Took the date and the money.');return done('both','You got the date and the money. They won\'t forget how.');}push(s,c,20);return next('cold','"Then you get neither. Call me when you\'ve calmed down."');}
      if(o==='tell'){push(s,c,30);loud(s,c);s.hype=clamp(s.hype+6);sat(s,-9,'You told the public about the delay');feel(s,c,{trust:-8,resentment:8},'Took a delay to the press.');if(roll(s,'tell',c.id)<.35+Math.min(.35,s.fans/3e6)){freeze(s,c,s.month+1);return done('pressure',`It got too loud. ${name} moved you back up to next month.`);}return done('ignored',`${name} let people shout. The date stands.`,{word:-2});}},
    court:(s,c,won)=>{const name=labelOf(c.label).short;feel(s,c,{trust:-10,resentment:14,respect:won?6:-2},'Took them to court over a date.');sat(s,-12,'You went to court over a release date');if(won){freeze(s,c,null);const n=nice(Math.max(1000,s.deal.advance*.08));get(s,n,`${name}, ordered by a judge`,c);return done('won',`The judge read the contract out loud. You can put it out now, and ${name} owes you ${usd(n)}.`);}freeze(s,c,Math.max(s.disputes.frozen?.until??0,s.month+2));return done('lost',`The contract lets ${name} choose the date. Two more months.`);},
    settle:(s,c)=>({label:'Settle: out next month, no hard feelings',go:()=>{freeze(s,c,s.month+1);sat(s,-3,'You settled a fight about a date');return done('settled','You both called your lawyers off. It comes out next month.');}}),
    lapse:(s,c)=>{sat(s,-2,'You never answered about the date');return done('waited',`You never answered. It comes out after ${date(s,s.disputes.frozen?.until??s.month)}.`);}},

  // ---------- 2. a producer wants more of a hit ----------
  split:{about:(s,c)=>`who made "${song(s,c)?.title}"`,icon:'split-dispute',
    when:s=>{const l=s.songs.filter(x=>x.status==='released'&&!x.disputed&&s.month-x.releasedMonth<=18&&s.month-x.releasedMonth>=2&&(x.breakout||x.totalStreams>=Math.max(4e5,s.fans*4))).map(x=>({x,p:Rights.splitOf(s,x).find(y=>y.role==='producer'&&Ind.person(y.id))})).filter(y=>y.p&&Rights.splitOf(s,y.x)[0].share-15>=Rights.LEAST);
      if(!l.length)return null;const {x,p}=pick(l,roll(s,'split',s.month)),more=roll(s,'more',x.id)<.5?10:15;return {who:p.id,song:x.id,had:p.share,more,proof:.6-(T(s,{who:p.id},'integrity')-50)/200};},
    open:(s,c)=>{song(s,c).disputed=true;},valid:(s,c)=>!!song(s,c),
    title:(s,c)=>`${party(s,c).short} wants more of "${song(s,c).title}"`,
    say:(s,c)=>T(s,c,'ego')>=60?`"That song is my drums with you talking over them. ${c.had}% is an insult. I want ${c.had+c.more}."`:`"I wrote the hook melody too. I was too polite to say it then. ${c.had+c.more}% is what's right."`,
    stages:{
      talk:(s,c)=>[{id:'give',label:`Give them ${c.had+c.more}%`,detail:'Of everything the song makes from now on. They\'ll bring you the next one first.'},{id:'half',label:`Meet at ${c.had+5}%`,detail:`${inHundred(talkOdds(s,c,.4))} they take it.`,odds:talkOdds(s,c,.4)},{id:'once',label:`Pay them once · ${usd(cash2(s,c))}`,detail:'And the split stays as it is.',cost:cash2(s,c)},{id:'no',label:'The split was agreed',detail:'It was. They may not leave it there.'}],
      firm:(s,c)=>[{id:'give',label:`Give them ${c.had+c.more}%`,detail:'It ends today.'},{id:'once',label:`Pay them once · ${usd(cash2(s,c)*1.4)}`,detail:'More than it would have cost before.',cost:cash2(s,c)*1.4},{id:'walk',label:'Say no, and mean it',detail:'You keep your part. You probably lose a producer.'},judge(s,c,cash2(s,c)*8,' Lose, and they get all of it.')]},
    go:(s,c,o,won)=>{const x=song(s,c),n=party(s,c).short;
      if(o==='give'){const now=moveSplit(s,c,c.more);Relations.event(s,c.who,'generous',c.id,`Gave them more of "${x.title}".`);if(c.stage==='talk')feel(s,c,{trust:6,loyalty:5},'Didn\'t argue about a split.');return done('gave',`${n} has ${now}% of "${x.title}" now.`,{word:2});}
      if(o==='half'){if(won){const now=moveSplit(s,c,5);Relations.event(s,c.who,'compromise',c.id,`Met halfway on "${x.title}".`);return done('halfway',`${now}% for ${n}. You both wrote it down this time.`,{word:1});}push(s,c,16);return next('firm','"You\'re negotiating with me like I\'m a stranger. The whole number, or we do this properly."');}
      if(o==='once'){const k=nice(cash2(s,c)*(c.stage==='firm'?1.4:1));pay(s,k,'royalties-paid',`${n}, for "${x.title}"`,c);feel(s,c,{trust:1},'Paid once to settle a split.');return done('paid',`${n} took ${usd(k)}. The split stays.`);}
      if(o==='no'){push(s,c,22);if(T(s,c,'loyalty')+near(s,c)>85+20*roll(s,'no',c.id))return done('forgot',`${n} went quiet, then said "forget it." You both know they didn't.`,{after:()=>feel(s,c,{trust:-5,resentment:3},'Said no about a split.')});return next('firm','"Okay. Then I\'m asking you one more time, and after that somebody else asks."',1);}
      feel(s,c,{trust:-14,resentment:12,loyalty:-8},'Shut the door on a split.');Relations.event(s,c.who,'disagreement',c.id,`Fell out over "${x.title}".`);if(T(s,c,'vindictiveness')>=45)loud(s,c);return done('fellout',`You kept your part of "${x.title}". ${n} stopped picking up.`);},
    court:(s,c,won)=>{const n=party(s,c).short;feel(s,c,{trust:-16,resentment:14},'Took a split to court.');if(won)return done('won',`The papers were clear. The split stays, and ${n} is gone.`);const now=moveSplit(s,c,c.more);return done('lost',`The judge believed the session tapes. ${n} has ${now}%.`);},
    settle:(s,c)=>({label:`Settle at ${c.had+Math.round(c.more/2)}%`,go:()=>{moveSplit(s,c,Math.round(c.more/2));feel(s,c,{trust:2,resentment:-2},'Settled before the judge did.');return done('settled','You met in a hallway, and it took four minutes.');}}),
    lapse:(s,c)=>{feel(s,c,{trust:-10,resentment:8},'Never answered about a split.');return done('fellout',`${party(s,c).short} got tired of waiting for you to call back.`,{word:-3});}},

  // ---------- 3. somebody who looks after your money ----------
  books:{again:36,about:()=>'missing money',icon:'audit',
    when:s=>{const m=s.manager,l=[];if(m&&s.month-m.since>=10&&m.earned>=5000)l.push({who:m.id,job:'manager',size:Math.max(500,Math.min(m.earned*.12,2.5e5)),clean:T(s,{who:m.id},'integrity')});
      for(const role of ['business','booking','tour']){const p=Team.on(s,role);if(p&&s.month-p.since>=8&&p.r.reliability<70)l.push({who:p.id,name:p.name,portraits:p.portraits,job:role,role:Team.ROLES[role].label,size:Math.max(500,(p.pay||2000)*(1.5+3*roll(s,'size',p.id))),clean:(p.r.reliability+p.r.loyalty)/2});}
      if(!l.length)return null;const x=pick(l,roll(s,'books',s.month)),r=roll(s,'truth',x.who,s.month)*100;return {...x,amount:nice(x.size),truth:r>x.clean?'took':r>x.clean*.45?'careless':'clean',proof:.4};},
    valid:(s,c)=>c.job==='manager'?s.manager?.id===c.who:Team.on(s,c.job)?.id===c.who,
    title:(s,c)=>`${usd(c.amount)} doesn't add up`,
    say:(s,c)=>`The bank says one thing and ${party(s,c).short}'s notes say another. It could be a mistake. It could be a habit.`,
    stages:{
      talk:(s,c)=>[{id:'audit',label:`Have the books checked · ${usd(auditCost(s,c))}`,detail:'A month, and then you know. They\'ll hear about it.',cost:auditCost(s,c)},{id:'ask',label:'Ask them to their face',detail:`${inHundred(talkOdds(s,c,.35))} you can tell what happened.`,odds:talkOdds(s,c,.35)},{id:'trust',label:'Let it go',detail:'You trust them, and you don\'t get it back.'},{id:'fire',label:'Let them go today',detail:'You\'ll never know if you were right.'}],
      clean:(s,c)=>[{id:'sorry',label:'Say sorry',detail:'You were wrong about them. Say it.'},{id:'shrug',label:'It had to be checked',detail:'True. It won\'t feel that way to them.'}],
      careless:(s,c)=>[{id:'rules',label:'Keep them, with rules',detail:'They pay it back a bit at a time, and you both sign for everything.'},{id:'forgive',label:'Everybody makes mistakes',detail:'It cost you the money. It may buy you somebody loyal.'},{id:'fire',label:'Let them go',detail:'You get half of it back.'}],
      took:(s,c)=>[{id:'back',label:'All of it back, today',detail:`${inHundred(talkOdds(s,c,.45))} they pay. Then they\'re gone.`,odds:talkOdds(s,c,.45)},{id:'second',label:'One more chance',detail:'They pay back half, and swear it\'s over.'},{id:'fire',label:'Out, tonight',detail:'No money back, and no more of them.'},judge(s,c,c.amount*3,' The proof is on paper.')]},
    go:(s,c,o,won)=>{const n=party(s,c).short,out=()=>{if(c.job==='manager')fireManager(s);else Team.sack(s,c.job);},lo=k=>{const m=c.job!=='manager'&&Team.on(s,c.job);if(m)m.loyalty=clamp(m.loyalty+k);};
      const reveal=()=>{if(c.truth==='took')c.proof=.75;return c.truth==='clean'?next('clean',`"I kept the receipt. You could have asked me." It was all there.`):c.truth==='careless'?next('careless',`"I paid the wrong van company twice. I found it last night. I felt sick." It checks out.`):next('took',`"I was going to put it back." They stop there.`);};
      if(o==='audit'){pay(s,auditCost(s,c),'legal','Checking the books',c);feel(s,c,{trust:-3},'Had their books checked.');lo(-4);return {...reveal(),wait:1};}
      if(o==='ask'){if(won)return reveal();push(s,c,12);lo(-6);return next('talk','"I don\'t know what you\'re talking about." They looked at the door when they said it.',0,{asked:true});}
      if(o==='trust'){lo(4);feel(s,c,{trust:3},'Trusted them about some money.');if(c.truth==='took')ensure(s).last.books=s.month-KINDS.books.again+8;return done('trusted','You closed the folder. Nobody brought it up again.');}
      if(o==='sorry'){lo(5);feel(s,c,{trust:5,respect:4},'Said sorry when they were wrong.');return done('cleared',`${n} laughed, eventually.`,{word:2});}
      if(o==='shrug'){lo(-12);feel(s,c,{trust:-7,resentment:5},'Checked up on them and shrugged.');return done('cleared','The money was fine. The rest is a bit less fine.');}
      if(o==='rules'){get(s,c.amount,`${n} paid back a mistake`,c);lo(2);const m=c.job!=='manager'&&Team.on(s,c.job);if(m)m.r.reliability=clamp(m.r.reliability+6);feel(s,c,{respect:4},'Set rules and kept them on.');return done('reconciled','Two signatures on everything. It works better than before.');}
      if(o==='forgive'){lo(14);feel(s,c,{trust:5,loyalty:9},'Forgave a costly mistake.');return done('forgiven',`${n} hasn't been late since.`);}
      if(o==='second'){get(s,nice(c.amount/2),`${n} paid some of it back`,c);if(s.manager&&c.job==='manager')s.manager.skimmed=0;lo(-6);feel(s,c,{trust:-4,loyalty:3},'Got a second chance over stolen money.');if(roll(s,'second',c.id)<.45)ensure(s).last.books=s.month-KINDS.books.again+10;return done('second','They pay half and stay. You check twice now.');}
      if(o==='back'){if(won){get(s,c.amount,`${n} paid it back`,c);out();return done('repaid',`${usd(c.amount)}, in cash, in an envelope. Then ${n} left.`);}out();feel(s,c,{trust:-12,resentment:10},'Let go over missing money.');return done('gone',`"Prove it," ${n} said, and hung up. They're gone, and so is the money.`);}
      const half=c.stage==='careless';if(half)get(s,nice(c.amount/2),`${n} paid some of it back`,c);out();feel(s,c,{trust:-10,resentment:c.truth==='took'?4:12},'Let go over missing money.');return done('fired',c.stage==='talk'&&c.truth==='clean'?`${n} left without arguing. A week later you found the receipt.`:`${n} doesn't work for you any more.`);},
    court:(s,c,won)=>{const n=party(s,c).short;if(c.job==='manager')fireManager(s);else if(Team.on(s,c.job))Team.sack(s,c.job);feel(s,c,{trust:-20,resentment:18},'Was taken to court over missing money.');if(won){const k=nice(c.amount*1.4);get(s,k,`${n}, ordered by a judge`,c);return done('won',`${usd(k)}, with costs. ${n} doesn't work in this business now.`);}return done('lost',`Not enough on paper. ${n} walked out of there smiling.`);},
    settle:(s,c)=>({label:`Settle: ${usd(nice(c.amount*.7))} back, and they leave`,go:()=>{get(s,nice(c.amount*.7),`${party(s,c).short} settled`,c);if(c.job==='manager')fireManager(s);else if(Team.on(s,c.job))Team.sack(s,c.job);return done('settled','Paid, signed and finished.');}}),
    lapse:(s,c)=>{if(c.truth==='took')ensure(s).last.books=s.month-KINDS.books.again+8;return done('trusted','You never looked into it.');}},

  // ---------- 4. your artist won't record until you pay ----------
  advance:{about:(s,c)=>'an advance',icon:'renegotiation',
    when:s=>{const I=House.ensure(s);if(!I)return null;const l=I.roster.filter(a=>a.projects>a.delivered&&!a.waiting&&!a.holding&&!House.active(s,a.id)&&!I.asks.some(x=>x.artist===a.id)&&s.month-a.signed>=8&&(House.fansOf(s,a)>=a.startFans*1.6||['strategist','opportunist'].includes(a.temper)));if(!l.length)return null;const a=pick(l,roll(s,'adv',s.month));
      return {who:a.id,artist:a.id,name:a.name,portraits:a.portraits,temper:a.temper,amount:nice(Math.max(1500,P.ask(s,a).advance*.6)),proof:.7};},
    open:(s,c)=>{art(s,c).waiting=true;},close:(s,c)=>{const a=art(s,c);if(a)a.waiting=false;},valid:(s,c)=>!!art(s,c),
    title:(s,c)=>`${c.name} won't record without ${usd(c.amount)}`,
    say:(s,c)=>({strategist:'"I read what the last one made. I read what I got. The next one starts with an advance."',opportunist:'"People at my level don\'t wait for a bus. Pay me like it\'s going to be big, because it is."',grudge:'"No money, no album. Tell the studio I said so."',loyalist:'"I hate asking. My mother\'s roof is coming in. I need it before I go in there."'}[c.temper]??'"I can\'t make this one on nothing. Not again."'),
    stages:{
      talk:(s,c)=>[{id:'pay',label:`Pay the advance · ${usd(c.amount)}`,detail:'It comes back out of their royalties, if it sells.',cost:c.amount,company:true},{id:'bonus',label:'Pay when it works',detail:`${usd(nice(c.amount*1.5))} if the next record is a hit. ${inHundred(talkOdds(s,c,.5))} they agree.`,odds:talkOdds(s,c,.5)},{id:'half',label:`Half now · ${usd(nice(c.amount/2))}`,detail:`${inHundred(talkOdds(s,c,.6))} it\'s enough.`,odds:talkOdds(s,c,.6),cost:nice(c.amount/2),company:true},{id:'no',label:'They signed for less than this',detail:'You\'re right. You may be right with no record.'}],
      strike:(s,c)=>[{id:'pay',label:`Pay the advance · ${usd(c.amount)}`,detail:'They\'re in the studio on Monday.',cost:c.amount,company:true},{id:'wait',label:'Wait them out',detail:'They need the money more than you do. Probably.'},{id:'free',label:'Tear up the contract',detail:'You keep the records you own.'},judge(s,c,c.amount*2,' They owe you a record.')]},
    go:(s,c,o,won)=>{const a=art(s,c),adv=n=>{pay(s,n,'artist-advance',`An advance for ${a.name}`,c,true);a.advance+=n;a.balance+=n;};
      if(o==='pay'){adv(c.amount);House.feel(s,a,14);return done('paid',`${a.name} is back in the studio.`);}
      if(o==='bonus'){if(won){a.bonus=nice(c.amount*1.5);House.feel(s,a,6);return done('bonus',`${a.name} shook on it. ${usd(a.bonus)} if the next one hits.`);}push(s,c,12);return next('strike','"If, if, if. I can\'t pay rent with if."');}
      if(o==='half'){if(won){adv(nice(c.amount/2));House.feel(s,a,5);return done('half',`Half was enough to get ${a.name} moving.`);}push(s,c,14);return next('strike','"Half a record, then. Which half do you want?"');}
      if(o==='no'){push(s,c,20);House.feel(s,a,-12);if(a.temper==='loyalist'||roll(s,'back',c.id)<.25+(a.mood-50)/150)return done('backdown',`${a.name} went back in. Nobody said good morning.`);return next('strike','"Then you haven\'t got an album. We can both sit here."',1);}
      if(o==='wait'){House.feel(s,a,-8);if(roll(s,'wait',c.id,s.month)<.42)return done('backdown',`${a.name} ran out of patience before you did.`);push(s,c,8);if(a.mood<20){P.leave(s,a,'left');return done('left',`${a.name} packed up the locker and left.`);}return next('strike','Another month. Still nothing. "I\'m good. How are you?"',1);}
      P.leave(s,a,'left');return done('released',`You tore it up together. ${a.name} hugged you, which made it worse.`,{word:1});},
    court:(s,c,won)=>{const a=art(s,c);if(!a)return done('left','They were already gone.');House.feel(s,a,-22);if(won){a.edgeOff=true;return done('won',`The judge says ${a.name} owes you a record. You\'ll get one. You may not like it.`);}P.leave(s,a,'left');return done('lost',`The judge let ${a.name} out of the contract.`);},
    settle:(s,c)=>({label:`Settle: ${usd(nice(c.amount*.6))} and a studio date`,cost:nice(c.amount*.6),go:()=>{const a=art(s,c),n=nice(c.amount*.6);pay(s,n,'artist-advance',`An advance for ${a.name}`,c,true);a.advance+=n;a.balance+=n;return done('settled',`${a.name} records in the spring.`);}}),
    lapse:(s,c)=>{House.feel(s,art(s,c),-15);return done('backdown',`You never answered ${c.name}. They recorded anyway, eventually.`);}},

  // ---------- 5. an old label has your masters ----------
  masters:{about:()=>'who owns the old records',icon:'masters',
    when:s=>{const l=[...new Set(oldMasters(s).map(Money.ownerOf))].filter(o=>o&&o!==s.deal?.label&&Ind.head(o,s)&&oldMasters(s,o).length>=3);if(!l.length)return null;const o=pick(l,roll(s,'masters',s.month)),price=mastersPrice(s,o);return s.cash>=price*.35?{who:Ind.head(o,s),label:o,songs:oldMasters(s,o).map(x=>x.id),price,proof:.2}:null;},
    valid:(s,c)=>c.songs.every(id=>Money.ownerOf(s.songs.find(x=>x.id===id)??{})===c.label),
    title:(s,c)=>`${labelOf(c.label).short} has ${c.songs.length} of your records`,
    say:(s,c)=>T(s,c,'greed')>=60?`"Those records pay for this office. You want them? ${usd(c.price)}. I wouldn't sell them to anybody else for less."`:`"I know what they mean to you. I also have a board. ${usd(c.price)}, and I'll walk them down to the car myself."`,
    stages:{
      talk:(s,c)=>[{id:'pay',label:`Pay it · ${usd(c.price)}`,detail:`All ${c.songs.length} of them, tomorrow.`,cost:c.price},{id:'less',label:`Offer ${usd(nice(c.price*.75))}`,detail:`${inHundred(talkOdds(s,c,.3))} they take it.`,odds:talkOdds(s,c,.3),cost:nice(c.price*.75)},{id:'low',label:`Offer ${usd(nice(c.price*.5))}`,detail:`${inHundred(talkOdds(s,c,.02))}. They might take it personally.`,odds:talkOdds(s,c,.02),cost:nice(c.price*.5)},{id:'tell',label:'Tell the story in public',detail:'People will take your side. It may bring the price down, or end the talk.'},{id:'leave',label:'Leave them there',detail:'The contract may bring them home one day.'}],
      last:(s,c)=>[{id:'pay',label:`Take it · ${usd(c.price)}`,detail:'Their last price.',cost:c.price},{id:'best',label:`Only the best one · ${usd(bestPrice(s,c))}`,detail:'The record people know. The rest stay.',cost:bestPrice(s,c)},{id:'leave',label:'Walk away',detail:'You can always record them again, when the contract lets you.'}]},
    go:(s,c,o,won)=>{const n=labelOf(c.label).short,home=(ids,k)=>{pay(s,k,'rights-bought',ids.length>1?`Your masters back from ${n}`:`A master back from ${n}`,c);for(const id of ids){const x=s.songs.find(y=>y.id===id);Rights.yoursAgain(x);x.boughtFor=round(k/ids.length);x.boughtMonth=s.month;}C.changeRespect(s,ids.length>1?2:1);if(ids.length>1)Press.event(s,'masters',{label:n,songs:ids.length});};
      if(o==='pay'){home(c.songs,c.price);feel(s,c,{respect:3},'Bought their masters back.');return done('bought',`${c.songs.length} records, yours again.`,{word:1});}
      if(o==='less'||o==='low'){const k=nice(c.price*(o==='less'?.75:.5));if(won){home(c.songs,k);feel(s,c,{respect:4},'Talked a price down.');return done('bargain',`${usd(k)} for all of them. They shook your hand and checked their fingers.`);}push(s,c,o==='low'?28:12);if(o==='low'&&T(s,c,'vindictiveness')>=70){feel(s,c,{trust:-5,resentment:6},'Insulted them with an offer.');return done('refused','"I\'d rather let them sit in a basement." The line went dead.');}c.price=nice(c.price*(o==='low'?1.05:.92));return next('last',`"${usd(c.price)}. That's me being nice."`);}
      if(o==='tell'){loud(s,c);push(s,c,18);Img.shift(s,{sentiment:4,industry:-3},{why:'Told the story of your old records.'});feel(s,c,{trust:-8,resentment:8},'Told the public about the masters.');if(roll(s,'tell',c.id)<.45+Math.min(.2,s.fans/1e7)){c.price=nice(c.price*.7);return next('last',`"Enough. ${usd(c.price)}, and you say something nice about us."`);}return done('refused',`${n} put out one sentence: "The contract is the contract."`);}
      if(o==='best'){const x=best(s,c);home([x.id],bestPrice(s,c));return done('one',`"${x.title}" is yours again. The rest can wait.`);}
      return done('left','You leave them there. For now.');},
    lapse:()=>done('left','You never called back. The price goes up when it comes down again.')},

  // ---------- 6. somebody good is leaving another label ----------
  freeagent:{about:(s,c)=>c.name,icon:'company-talk',quiet:true,
    when:s=>{if(!roomy(s)||House.ensure(s).level<2)return null;const e=pick(execs(s,[s.deal?.label]),roll(s,'from',s.month)),I=s.imprint,used=[...I.roster,...I.past,...I.prospects].map(a=>a.name),names=P.UNKNOWNS.filter(n=>!used.includes(n)&&!Hold.ensure(s).owned.some(x=>x.name===n));if(!names.length||!e)return null;
      const p={id:`free-${s.month}`,kind:'new',name:pick(names,roll(s,'name',s.month)),portraits:null,sound:pick(Object.keys(House.SOUNDS),roll(s,'sound',s.month)),region:pick(REGIONAL_MARKETS,roll(s,'region',s.month)).name,talent:round(66+20*roll(s,'talent',s.month)),fans:round((15000+[0,0,40000,120000,300000,600000][House.ensure(s).level-1]*(.4+roll(s,'fans',s.month)))*House.market(s))};House.person(s,p);
      return {who:p.id,person:p,name:p.name,role:'Leaving their label',temper:p.temper,label:e.label,exec:e.who,ask:P.ask(s,p)};},
    valid:s=>roomy(s),
    title:(s,c)=>`${c.name} is leaving ${labelOf(c.label).short}`,
    say:(s,c)=>`"I gave ${labelOf(c.label).short} two good years and they gave me a mug. You run yours differently, people say. ${c.person.fans.toLocaleString('en-US')} people would follow me out of there."`,
    stages:{
      talk:(s,c)=>[{id:'fair',label:`Offer ${usd(c.ask.advance)} and ${c.ask.royalty}%`,detail:`${inHundred(signOdds(s,c,.3))} they sign.`,odds:signOdds(s,c,.3),cost:c.ask.advance,company:true},{id:'big',label:`Offer ${usd(nice(c.ask.advance*1.5))} and ${c.ask.royalty+5}%`,detail:`${inHundred(signOdds(s,c,.6))}. Before anybody else calls.`,odds:signOdds(s,c,.6),cost:nice(c.ask.advance*1.5),company:true},{id:'own',label:`Offer ${usd(nice(c.ask.advance*.7))}, and their records back one day`,detail:`${inHundred(signOdds(s,c,c.temper==='purist'?.7:.38))}. Some people want that more than money.`,odds:signOdds(s,c,c.temper==='purist'?.7:.38),cost:nice(c.ask.advance*.7),company:true},{id:'pass',label:'Wish them luck',detail:`${party(s,{who:c.exec}).short} will hear that you didn\'t.`}],
      bid:(s,c)=>[{id:'match',label:`Beat it · ${usd(c.bid)}`,detail:`${inHundred(signOdds(s,c,.62))} they pick you.`,odds:signOdds(s,c,.62),cost:c.bid,company:true},{id:'own',label:`${usd(nice(c.ask.advance*.7))}, and their records back one day`,detail:`${inHundred(signOdds(s,c,.35))}.`,odds:signOdds(s,c,.35),cost:nice(c.ask.advance*.7),company:true},{id:'pass',label:'Let them go there',detail:'It\'s a lot of money for somebody else\'s problem.'}]},
    go:(s,c,o,won)=>{const n=labelOf(c.label).short,boss={who:c.exec};if(o==='pass'){feel(s,boss,{trust:2},'Didn\'t take their artist.');return done('passed',`${c.name} signed somewhere else before the weekend.`);}
      const t=o==='own'?{advance:nice(c.ask.advance*.7),royalty:c.ask.royalty,masters:'artist'}:o==='big'?{advance:nice(c.ask.advance*1.5),royalty:c.ask.royalty+5,masters:'label'}:o==='match'?{advance:c.bid,royalty:c.ask.royalty+4,masters:'label'}:{...c.ask,masters:'label'};
      if(won){P.sign(s,c.person,{...t,term:36,owes:2},{warm:o==='own'});feel(s,boss,{trust:-4,resentment:6},`Signed ${c.name} from under them.`);const st=star(s,c.label);if(st)rivalChange(relation(s,st),{intensity:4});news(s,`${c.name} left ${n} for ${s.imprint.name}.`,{kind:'label'});Press.event(s,'freeAgent',{artist:c.name,label:n,imprint:s.imprint.name});return done('signed',`${c.name} signed with ${s.imprint.name}.`);}
      if(c.stage==='bid')return done('lost',`${c.name} went with the other offer.`);const e=pick(execs(s,[c.label,s.deal?.label]),roll(s,'bidder',c.id));c.bidder=e.who;c.bid=nice(c.ask.advance*(1.6+.5*roll(s,'bid',c.id)));return next('bid',`"I like you. But ${party(s,{who:e.who}).short} just offered me more than that, and a car."`);},
    lapse:(s,c)=>done('lost',`${c.name} got tired of waiting and signed somewhere else.`)},

  // ---------- 7. the people who carry your label's records ----------
  distributor:{again:36,about:()=>'records nobody could find',icon:'distributor',quiet:true,
    when:s=>{const I=House.ensure(s);if(!I||I.partner.id==='hand'||s.month-(I.partner.since??0)<6||(I.lastGross??0)<1500||I.partner.reach)return null;const p=House.partner(s);return {who:`co:${I.partner.id}`,co:I.partner.id,name:p.label,role:'Your distributor',art:'warehouse',missing:nice(Math.max(500,I.lastGross*(.5+roll(s,'boxes',s.month)))),proof:.5};},
    open:(s,c)=>{House.ensure(s).partner.reach=round(House.PARTNERS[c.co].reach*75)/100;},close:(s,c)=>{const p=House.ensure(s)?.partner;if(p?.id===c.co&&!c.slow)delete p.reach;},
    valid:(s,c)=>House.ensure(s)?.partner.id===c.co,
    title:(s,c)=>`${c.name} isn't doing the job`,
    say:(s,c)=>c.co==='digital'?'"It was a system problem. Two weeks, maybe three. Some of your releases weren\'t up. We\'re sorry for any trouble."':'"The boxes went to the wrong warehouse. It happens to everybody." Shops have been calling you to ask where the records are.',
    stages:{
      talk:(s,c)=>[{id:'cut',label:'Ask for a smaller cut',detail:`${inHundred(talkOdds(s,c,.38+perk(s,c)))}. Four points less, for the rest of the contract.`,odds:talkOdds(s,c,.38+perk(s,c))},{id:'money',label:`Ask for the money you lost · ${usd(c.missing)}`,detail:`${inHundred(talkOdds(s,c,.3+perk(s,c)))}.`,odds:talkOdds(s,c,.3+perk(s,c))},{id:'plan',label:'Give them a plan, and time',detail:'They fix it over the next months, and they\'ll owe you one.'},{id:'leave',label:'Find somebody else',detail:'No fee: they broke it first. You ship your own until you sign.'}],
      cold:(s,c)=>[{id:'plan',label:'Give them time',detail:'It gets better slowly, or it doesn\'t.'},{id:'leave',label:'Find somebody else',detail:'No fee: they broke it first.'},judge(s,c,c.missing*3)]},
    go:(s,c,o,won)=>{const p=House.ensure(s).partner;if(o==='cut'){if(won){p.cut=Math.max(.03,round((p.cut-.04)*1000)/1000);return done('cheaper',`${c.name} keeps ${round(p.cut*100)}% now, and the trucks are running.`);}push(s,c,15);return next('cold','"The price is the price. We\'ll look into the boxes."');}
      if(o==='money'){if(won){get(s,c.missing,`${c.name}, for lost sales`,c,true);return done('paid',`${usd(c.missing)}, and a fruit basket.`);}push(s,c,15);return next('cold','"We can\'t find any record of that. Which is the problem, I suppose."');}
      if(o==='plan'){if(roll(s,'plan',c.id)<(c.stage==='talk'?.7:.45)){p.until=Math.max(p.until??0,s.month+6);p.cut=Math.max(.03,round((p.cut-.01)*1000)/1000);return done('fixed','It took a while. Now they call you before you call them.',{word:1});}c.slow=true;return done('slow','They tried. Some shops still don\'t have it. It stays that way until you change companies.');}
      p.until=s.month;House.setPartner(s,'hand');return done('ended',`You left ${c.name}. You're shipping your own records until you find somebody.`);},
    court:(s,c,won)=>{if(won){const n=nice(c.missing*1.8);get(s,n,`${c.name}, ordered by a judge`,c,true);House.ensure(s).partner.until=s.month;return done('won',`${usd(n)}, and you can leave whenever you like.`);}return done('lost','The small print covers "events in the warehouse". All of them.');},
    settle:(s,c)=>({label:`Settle for ${usd(nice(c.missing*.6))}`,go:()=>{get(s,nice(c.missing*.6),`${c.name} settled`,c,true);return done('settled','They paid most of it. The trucks run on time now.');}}),
    lapse:(s,c)=>{c.slow=roll(s,'slow',c.id)<.5;return done(c.slow?'slow':'fixed',c.slow?'You let it go, and so did they. Fewer shops have your records.':'You never brought it up, and it got better by itself.');}},

  // ---------- 8. a sample nobody cleared ----------
  sample:{again:36,about:(s,c)=>`what's inside "${song(s,c)?.title}"`,icon:'../rights/sample',
    when:s=>{const l=s.songs.filter(x=>x.status==='released'&&!x.withdrawn&&!x.sampleOf&&!x.disputed&&x.beat?.producer&&x.productionRights?.beatId!=='house'&&s.month-x.releasedMonth<=24&&x.totalStreams>=3e5);if(!l.length)return null;const x=pick(l,roll(s,'sample',s.month)),r=CAST.filter(q=>q.id!=='young-kade'&&s.rivals?.cast[q.id]);
      const mine=(s.holdings?.owned??[]).find(o=>o.type==='catalog'&&!o.rival&&o.share===1),own=mine&&roll(s,'own',x.id)<.2,who=!own&&r.length&&roll(s,'who',x.id)<.35?pick(r,roll(s,'which',x.id)).id:null,name=own?mine.name:who?rival(who).name:pick(Hold.ACTS.filter(n=>!(s.holdings?.owned??[]).some(o=>o.name===n)),roll(s,'act',x.id));
      return {who:who??`act:${name}`,name,role:'Recording artist',song:x.id,maker:x.beat.producer,mine:own?mine.id:null,fee:nice(clamp(x.totalStreams*C.GROSS_PER_STREAM*.22,1000,400000)),proof:.25+.3*roll(s,'proof',x.id)};},
    open:(s,c)=>{song(s,c).disputed=true;},valid:(s,c)=>!!song(s,c),
    title:(s,c)=>`There's a piece of ${c.name} in "${song(s,c).title}"`,
    say:(s,c)=>c.mine?`Somebody noticed that the beat uses four bars of ${c.name}. You own ${c.name}'s catalog, so the angry letter would come from you.`:rival(c.who)?`"That's my record you're rapping on. You didn't ask. You didn't even say hello."`:`A letter, on heavy paper. "Four bars of our recording appear in your song. Nobody asked us. We would like to talk before we would like to sue."`,
    stages:{
      talk:(s,c)=>c.mine?[{id:'mine',label:'Clear it with yourself',detail:'It costs you a stamp.'}]:[{id:'clear',label:`Clear it · ${usd(c.fee)} and 20%`,detail:'Of the song, from now on. Then it\'s legal, and finished.',cost:c.fee},{id:'bargain',label:'Offer a share and no fee',detail:`25% of the song. ${inHundred(talkOdds(s,c,.4))}.`,odds:talkOdds(s,c,.4)},{id:'maker',label:`Make ${Ind.person(c.maker)?.short??'the producer'} pay`,detail:`They sold you the beat. ${inHundred(talkOdds(s,{...c,who:c.maker},.4))}, and they won\'t enjoy it.`,odds:talkOdds(s,{...c,who:c.maker},.4)},{id:'pull',label:'Take the song down',detail:'No fee and no fight. No song either, until you record it without the sample.'},judge(s,c,c.fee*1.5,' Lose, and it costs you more than it does now.')],
      firm:(s,c)=>[{id:'clear',label:`Clear it · ${usd(nice(c.fee*1.25))} and 20%`,detail:'More than it was. It ends here.',cost:nice(c.fee*1.25)},{id:'pull',label:'Take the song down',detail:'Until you record it without the sample.'},judge(s,c,c.fee*1.5)]},
    go:(s,c,o,won)=>{const x=song(s,c);
      if(o==='mine'){x.sampleOf=c.name;return done('owned','You wrote yourself a very polite letter.');}
      if(o==='clear'){const k=c.stage==='firm'?nice(c.fee*1.25):c.fee;pay(s,k,'legal',`Clearing a sample of ${c.name}`,c);moveSplit(s,c,20);x.sampleOf=c.name;feel(s,c,{trust:5},`Paid for a sample properly.`);return done('cleared',`"${x.title}" is legal now. ${c.name} gets 20%.`,{word:2});}
      if(o==='bargain'){if(won){moveSplit(s,c,25);x.sampleOf=c.name;feel(s,c,{trust:3},'Shared a song over a sample.');return done('shared',`${c.name} gets 25%, and says the song is actually good.`,{word:1});}push(s,c,16);return next('firm','"We\'ve been in this business a long time. We take the money first."');}
      if(o==='maker'){const m={who:c.maker,heat:0,log:[]};if(won){feel(s,m,{trust:-8,resentment:6},`Made them pay for the sample in "${x.title}".`);moveSplit(s,c,10);x.sampleOf=c.name;return done('maker',`${Ind.person(c.maker)?.short??'The producer'} paid the fee. ${c.name} still gets 10% of the song.`);}feel(s,m,{trust:-5,resentment:4},'Tried to make them pay for a sample.');push(s,c,8);return next('firm',`${Ind.person(c.maker)?.short??'The producer'}: "I told you it was a sample. I'm almost sure I told you."`);}
      x.withdrawn=s.month;x.monthlyStreams=x.fanStreams=x.discoveryStreams=0;feel(s,c,{trust:2},'Took a song down when asked.');return done('pulled',`"${x.title}" is gone from the shops. You can bring it back without the sample from your disputes page.`);},
    court:(s,c,won)=>{const x=song(s,c);feel(s,c,{trust:-10,resentment:10},'Went to court over a sample.');x.sampleOf=c.name;if(won)return done('won','Too short, the judge said, and too changed. It\'s your song.');const k=nice(c.fee*1.6);pay(s,k,'legal',`${c.name}, ordered by a judge`,c);moveSplit(s,c,30);return done('lost',`${usd(k)} and 30% of "${x.title}". The judge knew the original.`);},
    settle:(s,c)=>({label:`Settle · ${usd(nice(c.fee*.8))} and 20%`,cost:nice(c.fee*.8),go:()=>{pay(s,nice(c.fee*.8),'legal',`Settling a sample of ${c.name}`,c);moveSplit(s,c,20);song(s,c).sampleOf=c.name;return done('settled','Signed on the courthouse steps.');}}),
    lapse:(s,c)=>{if(c.mine){song(s,c).sampleOf=c.name;return done('owned','You forgot to be angry with yourself.');}const x=song(s,c);x.withdrawn=s.month;x.monthlyStreams=x.fanStreams=x.discoveryStreams=0;return done('pulled',`You didn't answer, so they had "${x.title}" taken down.`,{word:-3});}},

  // ---------- 9. a sponsor reads the papers ----------
  sponsor:{about:(s,c)=>`${Spon.sponsor(c.sponsor)?.name} and the headlines`,icon:'sponsor',
    when:s=>{const img=Img.ensure(s),d=(s.sponsors?.deals??[]).find(d=>img.controversy>Spon.sponsor(d.id).calm&&d.mood<58&&d.mood>14&&d.ends-s.month>=2);return d?{who:`brand:${d.id}`,sponsor:d.id,name:Spon.sponsor(d.id).name,role:'Sponsor',brand:Spon.picture(Spon.sponsor(d.id))}:null;},
    open:(s,c)=>{deal(s,c).talking=s.month+ANSWER;},valid:(s,c)=>!!deal(s,c),
    title:(s,c)=>`${c.name} is worried about you`,
    say:(s,c)=>'"We love the music. We don\'t love opening the paper right now. Help us explain to our boss why your face is still on the wall."',
    stages:{
      talk:(s,c)=>[{id:'sorry',label:'Put out a statement',detail:'It calms people down, and costs you a little respect.',why:Img.apologyBlocked(s)},{id:'less',label:'Take less until it blows over',detail:`A fifth less money. ${inHundred(talkOdds(s,c,.55))} they stay.`,odds:talkOdds(s,c,.55)},{id:'stand',label:'This is who I am',detail:'The street likes it. They may not.'},{id:'end',label:'Shake hands and end it',detail:'No fee, and they\'d work with you again one day.'}],
      last:(s,c)=>[{id:'cut',label:'Take 40% less',detail:'You keep the name, for not much money.'},{id:'end',label:'Shake hands and end it',detail:'No fee, and they\'d work with you again one day.'},{id:'stand',label:'Say no',detail:'Make them do it.'}]},
    go:(s,c,o,won)=>{const d=deal(s,c),b=Spon.sponsor(c.sponsor);
      if(o==='sorry'){Img.apologize(s,n=>C.changeRespect(s,n));d.mood=clamp(d.mood+30);return done('statement',`${b.name} put your picture back up.`);}
      if(o==='less'){if(won){d.rate*=.8;d.mood=Math.max(d.mood,58);return done('cheaper',`${b.name} stays, for a fifth less.`);}return next('last','"They\'re asking for more than that. Forty percent less, or we part as friends."');}
      if(o==='cut'){d.rate*=.6;d.mood=Math.max(d.mood,60);return done('cheaper',`${b.name} stays. Nobody mentions the number.`);}
      if(o==='end'){Spon.part(s,c.sponsor);return done('ended',`You and ${b.name} part as friends.`,{word:1});}
      Img.shift(s,{street:3,mainstream:-2},{why:`Wouldn't change for ${b.name}.`});C.changeRespect(s,1);if(roll(s,'stand',c.id)<(c.stage==='last'?.2:.45)){d.mood=clamp(d.mood+12);return done('stood',`${b.name}'s boss turned out to be a fan.`);}Spon.part(s,c.sponsor,'dropped');Press.event(s,'brandLost',{brand:b.name});return done('dropped',`${b.name} took your face off the wall.`);},
    lapse:(s,c)=>{const d=deal(s,c);d.mood=clamp(d.mood-15);return done('ignored',`${c.name} never heard back from you. They're making a list.`,{word:-2});}},

  // ---------- 10. somebody comes for your artist ----------
  recruit:{about:(s,c)=>c.name,icon:'company-talk',
    when:s=>{const I=House.ensure(s);if(!I)return null;const l=I.roster.filter(a=>a.kind!=='kade'&&!a.waiting&&!a.holding&&a.ends-s.month>=4&&s.month-a.signed>=8&&(House.fansOf(s,a)>=5e4*House.market(s)||a.mood<50));if(!l.length)return null;const a=[...l].sort((x,y)=>(House.fansOf(s,y)*(110-y.mood))-(House.fansOf(s,x)*(110-x.mood)))[Math.floor(roll(s,'whom',s.month)*Math.min(3,l.length))],e=pick(execs(s,[s.deal?.label]).sort((x,y)=>(Ind.rel(s,x.who)?.trust??0)-(Ind.rel(s,y.who)?.trust??0)).slice(0,4),roll(s,'exec',s.month));
      return e?{who:e.who,label:e.label,artist:a.id,name:a.name,bid:nice(P.ask(s,a).advance*(.8+.6*roll(s,'rbid',s.month))),proof:.5}:null;},
    valid:(s,c)=>!!art(s,c),
    title:(s,c)=>`${party(s,c).short} wants ${c.name}`,
    say:(s,c)=>`"You found them. Good ear. Now let somebody with trucks take over." ${labelOf(c.label).short} has offered ${c.name} ${usd(c.bid)} to walk, and ${c.name} hasn't said no.`,
    stages:{
      talk:(s,c)=>{const a=art(s,c);return [{id:'better',label:`Give ${c.name} ${Math.min(60,a.royalty+6)}%`,detail:`${inHundred(stayOdds(s,c,.35))} they stay. The rest of your artists will hear the number.`,odds:stayOdds(s,c,.35)},{id:'match',label:`Match the money · ${usd(c.bid)}`,detail:`${inHundred(stayOdds(s,c,.6))}. It comes back out of their royalties.`,odds:stayOdds(s,c,.6),cost:c.bid,company:true},{id:'call',label:`Call ${party(s,c).short}`,detail:`${inHundred(talkOdds(s,c,.25))} they back off, if they respect you.`,odds:talkOdds(s,c,.25)},{id:'sell',label:`Let them go, for ${usd(fee(s,c))}`,detail:'Paid to your label. You keep the records you own.'}];},
      push:(s,c)=>[{id:'match',label:`Match the money · ${usd(c.bid)}`,detail:`${inHundred(stayOdds(s,c,.5))} they stay.`,odds:stayOdds(s,c,.5),cost:c.bid,company:true},{id:'hold',label:'A contract is a contract',detail:`${c.name} stays, and hates it.`},{id:'sell',label:`Let them go, for ${usd(fee(s,c))}`,detail:'Paid to your label. You keep the records you own.'},judge(s,c,c.bid*2,' They went behind your back.')]},
    go:(s,c,o,won)=>{const a=art(s,c),n=labelOf(c.label).short,e=party(s,c).short;
      if(o==='better'){a.royalty=Math.min(60,a.royalty+6);a.raised=s.month;if(won){House.feel(s,a,14);feel(s,c,{respect:3},'Kept an artist they wanted.');return done('kept',`${a.name} stays, for ${a.royalty}%.`);}House.feel(s,a,4);c.bid=nice(c.bid*1.25);push(s,c,8);return next('push',`${a.name} thanked you for the points. Then ${e} called again, with ${usd(c.bid)}.`);}
      if(o==='match'){if(won){pay(s,c.bid,'artist-advance',`Keeping ${a.name}`,c,true);a.advance+=c.bid;a.balance+=c.bid;House.feel(s,a,16);return done('kept',`${a.name} stays. ${e} sent you a bottle and a warning.`);}if(c.stage==='push')return lose(s,c,a,n);c.bid=nice(c.bid*1.25);return next('push',`"It was never only the money." ${e} is up to ${usd(c.bid)}.`);}
      if(o==='call'){if(won){feel(s,c,{trust:3,respect:4},'Asked them straight to leave an artist alone.');House.feel(s,a,-3);return done('backedoff',`"Fine. For you." ${e} moved on to somebody else's artist.`,{word:1});}push(s,c,18);feel(s,c,{resentment:3},'Told them to back off.');c.bid=nice(c.bid*1.15);return next('push',`"It's a free country." An hour later ${a.name} had ${usd(c.bid)} on the table.`);}
      if(o==='hold'){House.feel(s,a,-24);feel(s,c,{respect:2,resentment:3},'Held an artist to the contract.');return done('held',`${a.name} stays. They don't come to the office any more.`);}
      return lose(s,c,a,n);},
    court:(s,c,won)=>{const a=art(s,c),n=labelOf(c.label).short;feel(s,c,{trust:-14,resentment:14},'Sued them over an artist.');if(won){const k=nice(c.bid*1.2);get(s,k,`${n}, ordered by a judge`,c,true);if(a)House.feel(s,a,-6);return done('won',`${n} pays you ${usd(k)} and has to leave ${c.name} alone.`);}if(a){P.leave(s,a,'left');}return done('lost',`The judge saw nothing wrong with a phone call. ${c.name} is with ${n} now.`);},
    settle:(s,c)=>({label:`Settle: ${c.name} goes, for ${usd(nice(fee(s,c)*1.1))}`,go:()=>{const k=nice(fee(s,c)*1.1),a=art(s,c);get(s,k,`${labelOf(c.label).short}, for ${c.name}`,c,true);if(a)P.leave(s,a,'left');return done('settled',`${c.name} goes, and nobody has to say why.`);}}),
    lapse:(s,c)=>{const a=art(s,c);if(a.mood<55||roll(s,'lapse',c.id)<.4){P.leave(s,a,'left');return done('lost',`Nobody heard from you, so ${c.name} took the offer.`);}House.feel(s,a,-10);return done('kept',`${c.name} stayed, and wondered why you never called.`);}},

  // ---------- 11. somebody comes for your people ----------
  staff:{about:(s,c)=>c.name,icon:'renegotiation',quiet:true,
    when:s=>{const l=Object.entries(Team.ensure(s).staff).filter(([,m])=>m.pay&&!m.ask&&s.month-m.since>=9&&m.loyalty<62&&(m.r.reputation+m.r.connections)/2>=58);if(!l.length)return null;const [role,m]=pick(l,roll(s,'staff',s.month)),r=CAST.filter(q=>s.rivals?.cast[q.id]&&(s.rivals.cast[q.id].fans??0)>=s.fans*.3);if(!r.length)return null;const q=[...r].sort((a,b)=>relation(s,b.id).intensity-relation(s,a.id).intensity)[0];return {who:m.id,staffer:true,name:m.name,portraits:m.portraits,role:Team.ROLES[role].label,job:role,rival:q.id,want:nice(m.pay*1.4)};},
    valid:(s,c)=>Team.on(s,c.job)?.id===c.who,
    title:(s,c)=>`${rival(c.rival).name} wants to hire ${c.name}`,
    say:(s,c)=>`"I didn't go looking. They called me. ${usd(c.want)} a month. I wanted you to hear it from me."`,
    stages:{talk:(s,c)=>{const m=Team.on(s,c.job),o=clamp(.25+m.loyalty/130+.2*C.bizSkill(s),.1,.9);return [{id:'match',label:`Pay the same · ${usd(c.want)} a month`,detail:'They stay, and you know what they cost.'},{id:'talk',label:'Tell them why they\'re here',detail:`${inHundred(o)} it\'s enough.`,odds:o},{id:'let',label:'Let them go, and mean it',detail:'People come back to people who let them go well.'},{id:'call',label:`Have it out with ${rival(c.rival).name}`,detail:'It may work. It will certainly be heard.'}];}},
    go:(s,c,o,won)=>{const m=Team.on(s,c.job),rel=relation(s,c.rival),q=rival(c.rival).name,bye=()=>Team.sack(s,c.job);
      if(o==='match'){m.pay=c.want;m.raised=s.month;m.loyalty=clamp(m.loyalty+12);return done('kept',`${c.name} stays, for ${usd(c.want)} a month.`);}
      if(o==='talk'){if(won){m.loyalty=clamp(m.loyalty+20);return done('kept',`${c.name} turned them down before the food came.`);}bye();return done('lost',`"That was kind. I'm still going." ${c.name} works for ${q} now.`);}
      if(o==='let'){bye();C.changeRespect(s,1);if(Ind.person(c.who))Ind.change(s,c.who,{trust:8,loyalty:6},'You let them go kindly.');return done('released',`${c.name} left with flowers. ${q} got somebody good.`,{word:1});}
      rivalChange(rel,{intensity:14,mutual:-6});history(s,c.rival,'you',`Told them to stay away from your team.`);news(s,`${s.build.name} and ${q} had words over somebody's job.`,{by:c.rival,kind:'beef'});if(roll(s,'call',c.id)<.55){m.loyalty=clamp(m.loyalty+8);return done('kept',`${q} said they were joking. ${c.name} stays.`);}bye();return done('lost',`${c.name} heard about it, and left the same day.`);},
    lapse:(s,c)=>{Team.sack(s,c.job);return done('lost',`${c.name} waited for you to say something. They work for ${rival(c.rival).name} now.`);}}
};
const cash2=(s,c)=>nice(Math.max(750,(song(s,c)?.totalStreams??0)*Rights.PUBLISHING_PER_STREAM*c.more/100*8+500));
const auditCost=(s,c)=>nice(clamp(c.amount*.15,300,20000));
const perk=(s,c)=>Hold.perk(s,c.co)?.2:0;
const lose=(s,c,a,n)=>{const k=fee(s,c);get(s,k,`${n}, for ${a.name}`,c,true);P.leave(s,a,'left');feel(s,c,{trust:4},'Sold them an artist.');Press.event(s,'freeAgent',{artist:a.name,label:s.imprint.name,imprint:n});return done('sold',`${n} paid ${usd(k)}. ${a.name} cleared out the locker.`);};
const fee=(s,c)=>{const a=art(s,c);return a?nice(c.bid*.5+Math.max(0,a.balance)*.6+(a.ends-s.month)*Math.max(0,a.monthly??0)*House.perPlay(s)*.25):0;};
const stayOdds=(s,c,base)=>{const a=art(s,c);return clamp(base-.08+(a.mood-50)/130+(a.temper==='loyalist'?.2:a.temper==='strategist'?-.05:0)+.12*C.bizSkill(s)-c.heat/400+hard(s).bargain,.04,.86);};
const signOdds=(s,c,base)=>clamp(base+P.appeal(s,c.person)*.4+(word(s)-60)/250+.1*C.bizSkill(s)+hard(s).bargain,.05,.85);
const oldMasters=(s,o=null)=>s.songs.filter(x=>x.status==='released'&&x.masters==='label'&&!x.sold&&!(x.reverts!=null&&x.reverts===x.again)&&(x.reverts==null||x.reverts-s.month>24)&&!Rights.covered(s.deal,x)&&(o==null||Money.ownerOf(x)===o));
const mastersPrice=(s,o)=>nice(Money.buybackPrice(s,o)*.95);
const best=(s,c)=>c.songs.map(id=>s.songs.find(x=>x.id===id)).sort((a,b)=>b.totalStreams-a.totalStreams)[0],bestPrice=(s,c)=>{const x=best(s,c);return nice(Math.min(c.price,Money.buybackPrice(s,c.label,x.id)*1.05));};

// ---------- a song you took down ----------
// Recorded again without the borrowed part: it comes back, and some of the people who loved it don't.
export const pulled=state=>state.songs.filter(x=>x.withdrawn!=null);
export const replaceCost=state=>nice(Math.max(400,C.roomCost(state,'pro')*1.5));
export function replaceBlocked(state,id){const x=state.songs.find(y=>y.id===id);return x?.withdrawn==null?'That song is out.':state.month-x.withdrawn<1?'Give it a month.':state.cash<replaceCost(state)?`It costs ${usd(replaceCost(state))}.`:C.blocked(state,'record');}
export function replace(state,id){
  const why=replaceBlocked(state,id);if(why)throw new Error(why);const x=state.songs.find(y=>y.id===id),n=replaceCost(state);C.spend(state,'record');if(n)Books.post(state,-n,'studio',`"${x.title}" without the sample`);
  delete x.withdrawn;x.sampleOf='none';x.fanStreams=round((x.launchStreams??0)*.12);x.discoveryStreams=0;x.monthlyStreams=x.fanStreams;C.addLog(state,`"${x.title}" is back, without the borrowed part.`,'good');return x;
}

// ---------- the machinery ----------
const settleOf=(s,c)=>KINDS[c.kind].settle?.(s,c)??null;
const refresh=(s,c,x)=>{c.stage=x.stage;c.said=x.say;c.since=s.month+(x.wait??0);c.by=c.since+ANSWER;c.waiting=x.wait?s.month+x.wait:null;note(c,s,'them',x.say);};
function finish(s,c,x){
  const D=ensure(s),K=KINDS[c.kind],title=c.title;D.open=D.open.filter(y=>y!==c);K.close?.(s,c);x.after?.();if(x.word)keepWord(s,x.word);
  D.past.unshift({id:c.id,kind:c.kind,title,with:c.withName,ending:x.ending,line:x.line,opened:c.opened,ended:s.month,public:!!c.public,court:!!c.court,log:c.log.slice(-6)});D.past.length=Math.min(D.past.length,30);
  D.last[c.kind]=Math.min(D.last[c.kind]??s.month,s.month);if(c.kind!=='books')D.last[c.kind]=s.month;
  if(c.public&&!K.quiet)Press.event(s,'disputeOver',{other:c.withName,what:c.what});
  C.addLog(s,x.line,GOOD.has(x.ending)?'good':BAD.has(x.ending)?'bad':'info');return x.line;
}
// How each ending reads in the list of old ones.
export const ENDINGS={waited:'You waited',earlier:'Got a better date',paid:'Paid',both:'Got everything',pressure:'It got too loud for them',ignored:'Nobody moved',won:'Won in court',lost:'Lost',settled:'Settled',gave:'Gave them what they asked',halfway:'Met halfway',dropped:'They dropped you',forgot:'They let it go',fellout:'Fell out',trusted:'Let it go',cleared:'Cleared up',reconciled:'Made up, with rules',forgiven:'Forgiven',second:'A second chance',repaid:'Paid back',gone:'Gone, with the money',fired:'Let go',bonus:'Pay if it works',half:'Half now',backdown:'They backed down',left:'Left it',released:'Parted as friends',bought:'Bought back',bargain:'Got a good price',refused:'They refused',one:'Got the best one',signed:'Signed',passed:'Passed',cheaper:'New terms',fixed:'Fixed',slow:'Still slow',ended:'Ended it',shared:'Shared the song',maker:'The producer paid',pulled:'Took it down',owned:'It was yours all along',statement:'Said sorry',stood:'Stood your ground',kept:'Kept them',backedoff:'They backed off',held:'Held to the contract',sold:'Let go, for a fee',over:'It passed'};
const GOOD=new Set(['earlier','both','pressure','won','halfway','reconciled','forgiven','repaid','bargain','bought','signed','cheaper','fixed','shared','kept','backedoff','cleared','owned','statement','stood','forgot']),BAD=new Set(['lost','fellout','gone','refused','slow','dropped','pulled']);
export const tone=e=>GOOD.has(e)?'good':BAD.has(e)?'bad':'plain';

export function begin(state,kind,facts=KINDS[kind].when(state)){
  if(!facts)return null;const D=ensure(state),K=KINDS[kind],c={id:`${kind}:${D.next++}`,kind,...facts,opened:state.month,since:state.month,by:state.month+ANSWER,stage:'talk',heat:0,log:[],waiting:null,court:null};
  c.heat=clamp(18-near(state,c)*.25+(T(state,c,'intimidation',40)-50)/4,0,55);K.open?.(state,c);D.open.push(c);D.lastNew=state.month;D.last[kind]=state.month;
  c.title=K.title(state,c);c.withName=party(state,c).short;c.what=K.about(state,c);c.said=K.say(state,c);note(c,state,'them',c.said);C.addLog(state,`${c.title}.`,'info');return c;
}
export const find=(state,id)=>state.disputes?.open.find(c=>c.id===id)??null;
export function options(state,c){
  const K=KINDS[c.kind];if(c.waiting!=null&&c.waiting>state.month)return [];
  const list=c.court?(x=>x?[{id:'settle',label:x.label,detail:'It ends today, and nobody wins.',cost:x.cost,company:c.kind==='advance'}]:[])(settleOf(state,c)):K.stages[c.stage](state,c).filter(o=>!(o.id==='ask'&&c.asked&&c.kind==='books'));
  return list.map(o=>({...o,why:o.why??(o.cost&&(o.company?!Books.covers(state,o.cost):state.cash<o.cost)?`${o.company?'You and the label don\'t have':'It costs'} ${usd(o.cost)}.`:null)}));
}
export function answer(state,id,option){
  const c=find(state,id),K=c&&KINDS[c.kind];if(!c||!K.valid(state,c))throw new Error('That\'s settled.');const o=options(state,c).find(x=>x.id===option);if(!o)throw new Error('Pick an answer.');if(o.why)throw new Error(o.why);
  if(!c.court)note(c,state,'you',o.label.split(' · ')[0]);
  if(c.court)return {done:true,say:finish(state,c,settleOf(state,c).go())};
  if(option==='court'){pay(state,o.cost,'legal',`Lawyers: ${c.title}`,c);c.court={until:state.month+COURT,odds:courtOdds(state,c),cost:o.cost};push(state,c,20);loud(state,c);c.said='"See you there."';c.by=c.court.until;note(c,state,'note',`It goes to a judge in ${date(state,c.court.until)}.`);return {say:`The judge will decide in ${date(state,c.court.until)}. You can still settle.`};}
  const won=o.odds==null?null:roll(state,'odds',c.id,c.stage,option,state.month)<o.odds,x=K.go(state,c,option,won);if(x.asked)c.asked=true;
  if(x.ending)return {done:true,say:finish(state,c,x)};refresh(state,c,x);return {say:x.wait?'You\'ll hear back next month.':x.say};
}

// ---------- the month ----------
export function monthly(state,{force=null}={}){
  const D=ensure(state),m=state.month;if(D.lastMonth===m)return null;D.lastMonth=m;if(state.ended)return null;
  D.word+=(60-D.word)*.012;   // people forget, slowly
  if(D.frozen&&(m>=D.frozen.until||state.deal?.label!==D.frozen.label))D.frozen=null;
  for(const c of [...D.open]){
    const K=KINDS[c.kind];if(!K.valid(state,c)){D.open=D.open.filter(x=>x!==c);K.close?.(state,c);D.past.unshift({id:c.id,kind:c.kind,title:c.title,with:c.withName,ending:'over',line:'It sorted itself out.',opened:c.opened,ended:m,log:[]});continue;}
    if(c.court){if(m+1>=c.court.until){const won=roll(state,'judge',c.id)<c.court.odds;if(c.public)Press.event(state,'disputeCourt',{other:c.withName,result:won?'won':'lost'});finish(state,c,K.court(state,c,won));}continue;}
    if(m+1>=c.by)finish(state,c,K.lapse(state,c));
  }
  const kinds=Object.keys(KINDS).filter(k=>force?k===force:m-(D.last[k]??-99)>=(KINDS[k].again??AGAIN));
  if(D.open.length>=MOST||!force&&(m<8||m-D.lastNew<GAP||roll(state,'new',m)>.3))return null;
  const ready=kinds.filter(k=>!D.open.some(c=>c.kind===k)).map(k=>[k,KINDS[k].when(state)]).filter(([,f])=>f);if(!ready.length)return null;
  const [k,f]=pick(ready,roll(state,'kind',m));return begin(state,k,f);
}

// ---------- for the screens ----------
export function view(state){
  const D=state.disputes;if(!D)return {open:[],past:[],word:60,wordLabel:wordLabel(60),factor:1};
  return {word:round(D.word),wordLabel:wordLabel(D.word),factor:advanceFactor(state),past:D.past,open:D.open.filter(c=>KINDS[c.kind].valid(state,c)).map(c=>{const p=party(state,c);
    return {id:c.id,kind:c.kind,title:KINDS[c.kind].title(state,c),icon:`assets/business/dispute/${KINDS[c.kind].icon}.webp`,party:p,said:c.said,heat:round(c.heat),heatWord:heatWord(c.heat),public:!!c.public,log:c.log,by:c.by,left:Math.max(0,c.by-state.month),court:c.court,waiting:c.waiting!=null&&c.waiting>state.month,when:date(state,c.court?.until??c.waiting??c.by),brand:c.brand??null,artist:c.artist&&c.who!==c.artist?House.artist(state,c.artist)??null:null,options:options(state,c)};})};
}
// Whoever is waiting for an answer from you right now.
export const waitingOnYou=state=>view(state).open.filter(c=>!c.court&&!c.waiting);
