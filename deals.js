// Life on a label: obligations, the executive's satisfaction, meetings, buyouts and getting dropped.
// Pure rules on state.deal, which contracts.js creates when you sign. docs/career-mode.md section 5 has the plan.
import * as Art from './artistry.js';
import {addLog,changeRespect,endDeal,marketingPush,songQuality,spend} from './career.js';
import {skill,rating} from './freestyle.js';
import {label,marketValue,execOf} from './labels.js';
import {maxLevel,rival} from './rivals.js';
import {labelmates,crossBishop,mentorBonus} from './roster.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Ind from './industry.js';
import * as Lev from './leverage.js';
import {LAWYER} from './contracts.js';
import * as Money from './money.js';
import * as Books from './finance.js';
import {keepWord} from './disputes.js';
import {canHold,clause,exitCost,advanceParts} from './deal-types.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const pick=(list,random)=>list[Math.floor(random()*list.length)];

export const OBLIGATIONS={
  album:{label:'Deliver an album',done:'Album delivered'},
  single:{label:'Release a single',done:'Single out'},
  commercial:{label:'Release a commercial single',done:'Commercial single out'},
  interview:{label:'Do an interview',done:'Interview done'},
  show:{label:'Play a label showcase',done:'Showcase played'}
};
// The small asks each label tends to make between albums.
const ASKS={sterling:['single','interview','single'],crown:['show','interview','single'],crossline:['single','show'],neon:['interview','show','single'],foundation:['show','interview'],'iron-crown':['show','single','show'],'dynasty-cash':['single','interview','single'],freehold:['show']};
const DROP_AT=20,START=70;

// Set up the obligations and satisfaction when a deal is signed.
export function start(state){
  const d=state.deal;
  Object.assign(d,{satisfaction:START,obligations:[],meeting:null,lastMeeting:d.signed,missed:0,nextAsk:d.signed+4,history:[]});
  if(d.commit.unit==='album')for(let i=1;i<=d.commit.n;i++)d.obligations.push({kind:'album',n:i,created:d.signed,due:d.signed+round(d.months*i/d.commit.n)-1,status:'open'});
  else d.obligations.push({kind:'single',n:d.commit.n,created:d.signed,due:d.ends-1,status:'open'});
  return d;
}
const ensureLife=state=>{if(state.deal&&state.deal.satisfaction===undefined)start(state);return state.deal;};

// What the label expects a release to do in its first month.
export function expected(state,song){const d=state.deal;return Math.max(5000,state.fans*1.4*(1+marketingPush(d,song??{type:'commercial'})));}
export function changeSat(d,n,why,month){d.satisfaction=clamp(d.satisfaction+n,0,100);if(why&&Math.abs(n)>=3)d.history.unshift({month,n:round(n),why});d.history.length=Math.min(d.history.length,12);}

function isDone(state,ob){
  const d=state.deal,m=ob.created;
  if(ob.kind==='album')return d.delivered>=ob.n;
  if(ob.kind==='single'&&ob.n>1)return d.delivered>=ob.n;
  const singles=state.songs.filter(s=>s.status==='released'&&!s.album&&s.releasedMonth>=m);
  if(ob.kind==='single')return singles.length>0;
  if(ob.kind==='commercial')return singles.some(s=>s.type==='commercial');
  if(ob.kind==='interview')return (state.media?.press??[]).some(p=>p.month>=m);
  if(ob.kind==='show')return (state.lastShow?.month??-1)>=m;
  return false;
}

// The label's month: how your releases did, what you delivered or missed, a meeting, and whether they keep you.
export function monthly(state,random=Math.random){
  const d=ensureLife(state);if(!d)return;
  const m=state.month,l=label(d.label);
  keepPromise(state,random);Money.monthly(state,random);if(!state.deal)return;
  // Releases this month against what they expected.
  for(const s of state.songs.filter(s=>s.status==='released'&&!s.album&&s.releasedMonth===m&&s.label===d.label)){
    const r=(s.launchStreams??s.monthlyStreams)/expected(state,s);d.lastRatio=r;changeSat(d,clamp((r-1)*10,-8,8),r>=1?`"${s.title}" beat expectations`:`"${s.title}" underperformed`,m);
  }
  for(const a of (state.albums??[]).filter(a=>a.month===m&&a.label===d.label)){
    const r=a.streams/(expected(state)*3);d.lastRatio=r;changeSat(d,4+clamp((r-1)*12,-12,12),`The album "${a.title}" ${r>=1?'delivered':'came up short'}`,m);
  }
  // Obligations kept and missed.
  for(const ob of d.obligations.filter(o=>o.status==='open')){
    if(isDone(state,ob)){ob.status='done';ob.closed=m;keepWord(state,ob.kind==='album'?6:2);changeSat(d,ob.kind==='album'?8:4,OBLIGATIONS[ob.kind].done,m);}
    else if(m>=ob.due){ob.status='missed';ob.closed=m;keepWord(state,ob.kind==='album'?-14:-6);if(ob.kind==='album')d.missed++;changeSat(d,ob.kind==='album'?-20:-10,`Missed: ${OBLIGATIONS[ob.kind].label.toLowerCase()}`,m);
      addLog(state,`You missed a deadline for ${l.short}: ${OBLIGATIONS[ob.kind].label.toLowerCase()}.`,'bad');}
  }
  // New small asks between albums.
  if(m>=d.nextAsk&&d.obligations.filter(o=>o.status==='open'&&o.kind!=='album'&&!(o.kind==='single'&&o.n>1)).length<2&&d.ends-m>4){
    const kind=pick(ASKS[d.label],random);d.obligations.push({kind,created:m+1,due:m+4,status:'open'});d.nextAsk=m+5+Math.floor(random()*3);
    addLog(state,`${l.short} wants something from you: ${OBLIGATIONS[kind].label.toLowerCase()} within three months.`,'info');
  }
  // Beef: some labels love it, most don't.
  const rounds=Object.values(state.rivals?.rel??{}).flatMap(r=>(r.rounds??[]).filter(x=>x.month===m));
  if(rounds.length){const n={neon:2,crown:-3,sterling:-2,foundation:-1,crossline:0,'iron-crown':1,'dynasty-cash':2,freehold:-1}[d.label];if(n)changeSat(d,n*rounds.length,n>0?'Your beef is good for business':'Your beef worries the label',m);}
  // Quiet stretches cost them money.
  const last=Math.max(d.signed,...state.songs.filter(s=>s.status==='released'&&s.label===d.label).map(s=>s.releasedMonth));
  if(m-last>=6)changeSat(d,-3,'Nothing new from you',m);
  d.satisfaction=clamp(d.satisfaction+(60-d.satisfaction)*.04,0,100);
  // A meeting nobody showed up to.
  if(d.meeting&&m>=d.meeting.expires){changeSat(d,-8,`You skipped ${execOf(state,l).name}'s meeting`,m);addLog(state,`You never showed up to ${execOf(state,l).name}'s meeting.`,'bad');d.meeting=null;d.lastMeeting=m;}
  // Dropped.
  if((d.satisfaction<DROP_AT&&m-d.signed>=6)||d.missed>=2){drop(state);return;}
  if(!d.meeting&&m-d.lastMeeting>=3)callMeeting(state,random);
}

// ---------- meetings ----------
// Why the executive calls you in. Each returns the details for the meeting, or null.
const TRIGGERS={
  // The statement didn't add up (money.js).
  royalty:(s,d)=>(d.owed??0)>=250?{owed:d.owed}:null,
  // Your option in the contract gets you the conversation even when they aren't thrilled.
  extension:(s,d)=>d.ends-s.month<=6&&d.ends-s.month>1&&d.satisfaction>=(clause(d,'renew')==='artist'?35:65)&&!d.renewal?{}:null,
  // With the leverage on your side, the head comes to you before the deal runs out (17G).
  approach:(s,d)=>!d.approached&&!d.renewal&&d.ends-s.month<=12&&d.ends-s.month>2&&s.month-d.signed>=6&&Lev.edge(s,Ind.head(d.label,s))>=.15?{}:null,
  shelve:(s,d,random)=>{if(!d.traps.includes('shelve')||d.satisfaction>=45)return null;const song=s.songs.find(x=>x.status==='recorded');return song&&random()<.6?{song:song.id,title:song.title}:null;},
  labelmate:(s,d)=>{const id=labelmates(s).find(id=>s.rivals.rel[id]?.status==='rival'&&s.rivals.rel[id].intensity>=30);return id?{rival:id}:null;},
  // Bishop won't have a beef on his label; Rafi only minds when it's in-house.
  beef:(s,d,random)=>d.label!=='neon'&&maxLevel(s)>=(d.label==='crown'?2:3)&&random()<(d.label==='crown'?.8:.5)?{rival:topRival(s)}:null,
  sales:(s,d)=>d.lastRatio!==undefined&&d.lastRatio<.6?{}:null,
  creative:(s,d,random)=>{const last=s.songs.filter(x=>x.status==='released'&&x.label===d.label).at(-1);return d.control==='low'&&last&&last.type!=='commercial'&&last.releasedMonth===s.month&&random()<.6?{}:null;},
  // 17D: a record they want changed, a labelmate who gets your date, the budget going to someone else.
  revision:(s,d,random)=>{if(d.control==='medium'&&!canHold(d))return null;const song=s.songs.find(x=>x.status==='recorded'&&x.type!=='commercial'&&!x.revised);return song&&random()<.3?{song:song.id,title:song.title,control:d.control,hold:canHold(d)}:null;},
  schedule:(s,d,random)=>{if(clause(d,'approval')==='artist')return null;const song=s.songs.find(x=>x.status==='scheduled'&&x.prep?.month>s.month),mate=labelmates(s)[0];return song&&mate&&random()<.6?{song:song.id,title:song.title,rival:mate}:null;},
  favoritism:(s,d,random)=>d.priority&&d.priority!=='you'&&!d.promise&&random()<.7?{rival:d.priority}:null,
  budget:(s,d)=>d.satisfaction>=80&&(d.lastRatio??0)>=1.3&&d.marketing>0?{}:null
};
function topRival(state){return Object.entries(state.rivals?.rel??{}).filter(([,r])=>r.status==='rival').sort((a,b)=>b[1].intensity-a[1].intensity)[0]?.[0]??null;}
function callMeeting(state,random){
  const d=state.deal;
  for(const [kind,test] of Object.entries(TRIGGERS)){
    const data=test(state,d,random);
    if(data){d.meeting={kind,month:state.month,expires:state.month+2,...data};d.meetingSeen=false;addLog(state,`${execOf(state,d.label).name} wants to see you.`,'info');return d.meeting;}
  }
  return null;
}
const rivalName=(state,id)=>rival(id)?.name??'your rival';
// What the executive says, and your options: comply, negotiate (a Business IQ check), refuse, or push back hard.
export const MEETINGS={
  extension:{title:'Talk about the future',room:'negotiation',ask:(s,d)=>{const t=Lev.tone(s,Ind.head(d.label,s)).key;return t==='yours'?`You've been good for this building. One more album: name the advance and we'll get close.`:t==='theirs'?`One more album. The advance is what it is. I'd take it.`:`You've been good for this building. Let's keep it going: one more album, a fresh advance, a better rate.`;},
    options:{comply:{label:'Sign the extension',say:'Let\'s keep it going.'},negotiate:{label:'Ask for more',say:'I\'m worth more than that now.',biz:true},refuse:{label:'Let it run out',say:'I want to see what else is out there.'}}},
  shelve:{title:'About your record',ask:(s,d)=>`We're holding "${d.meeting.title}". The timing's wrong.`,
    options:{comply:{label:'Let them shelve it',say:'Fine. Your call.'},negotiate:{label:'Ask for a release date',say:'Then give me a date.',biz:true},push:{label:'Put it out anyway',say:'It\'s my record. It\'s coming out.'}}},
  labelmate:{title:'Two of mine',ask:(s,d)=>`You and ${rivalName(s,d.meeting.rival)} are both on my roster. Two of my artists at war is bad business. Squash it.`,
    options:{comply:{label:'Make peace',say:'Fine. I\'ll call them.'},negotiate:{label:'Keep it friendly competition',say:'We push each other. Keep it on the charts, not in the press.',biz:true},refuse:{label:'Say no',say:'They started it.'},push:{label:'Make me the priority',say:'Then put your money behind the one who sells.'}}},
  beef:{title:'The beef',ask:(s,d)=>`This thing with ${rivalName(s,d.meeting.rival)} is scaring off radio and sponsors. End it.`,
    options:{comply:{label:'Squash it',say:'Alright. I\'ll let it go.'},negotiate:{label:'Keep it on wax only',say:'No more interviews about it. Just music.',biz:true},refuse:{label:'Say no',say:'I don\'t back down.'},push:{label:'The beef sells records',say:'You\'re welcome for the streams.'}}},
  sales:{title:'The numbers',ask:()=>'Your last release didn\'t move. I need a record that sells.',
    options:{comply:{label:'Give them a commercial single',say:'You\'ll get your hit.'},negotiate:{label:'Pitch your plan',say:'Here\'s how we turn it around.',biz:true},refuse:{label:'Do it your way',say:'I\'m going to keep making my music.'},push:{label:'Blame the marketing',say:'Maybe push it like you meant it.'}}},
  creative:{title:'Creative direction',ask:()=>'Less experimenting. That\'s not what we signed.',
    options:{comply:{label:'Make what they want',say:'Okay. Something for radio next.'},negotiate:{label:'Ask for more freedom',say:'Trust me with more room and I\'ll deliver.',biz:true},refuse:{label:'Keep your sound',say:'This is who I am.'},push:{label:'Remind them who the artist is',say:'You signed me for me.'}}},
  royalty:{title:'The statement',ask:(s,d)=>`You asked about the statement. These things happen. Accounting is complicated.`,
    options:{audit:{label:'Order an audit',say:'Then you won\'t mind an auditor in your books.',fee:'audit'},negotiate:{label:'Settle it between you',say:'Pay me what I\'m owed and we forget it.',biz:true},refuse:{label:'Let it go',say:'Fine. Just get it right next time.'},legal:{label:'Take legal action',say:'My lawyer will be in touch.',fee:'legal'}}},
  approach:{title:'A drink',room:'vip',ask:()=>`Off the record: your deal's up soon and I hear the phone ringing. What would it take for you to stay?`,
    options:{comply:{label:'Name a fair price',say:'A better rate and a real push. That\'s it.'},negotiate:{label:'Ask for everything',say:'More of everything. The rate, the push, the control.',biz:true},refuse:{label:'Keep your options open',say:'I\'m going to hear everybody out.'}}},
  revision:{title:'Your record',ask:(s,d)=>`I've heard "${d.meeting.title}". ${(d.meeting.hold??d.meeting.control==='low')?'It doesn\'t come out like that. Bigger hook, less of the rest.':'Bigger hook, less of the rest. Think about it.'}`,
    options:{comply:{label:'Revise it',say:'Fine. I\'ll rework the hook.'},negotiate:{label:'Make the case for it',say:'Hear it again. It works the way it is.',biz:true},refuse:{label:'Keep it as it is',say:'It\'s done. It stays.'},public:{label:'Go public',say:'I\'ll tell people what you tried to do to my record.',public:true}}},
  schedule:{title:'Release dates',ask:(s,d)=>`${rivalName(s,d.meeting.rival)} needs your date. "${d.meeting.title}" moves back a month.`,
    options:{comply:{label:'Move it back',say:'Fine. A month.'},negotiate:{label:'Keep your date',say:'I announced it. Fans have it saved. Move theirs.',biz:true},refuse:{label:'Say no',say:'My date stays my date.'},public:{label:'Go public',say:'People should know who this label is really for.',public:true}}},
  favoritism:{title:'The budget',ask:(s,d)=>`This quarter the money's going to ${rivalName(s,d.meeting.rival)}. You'll get yours.`,
    options:{comply:{label:'Wait your turn',say:'Okay. Next quarter, then.'},negotiate:{label:'Ask for the next push',say:'Then the next push is mine. Promise me that.',biz:true},refuse:{label:'Say it isn\'t fair',say:'I\'m delivering. That money should be mine.'},public:{label:'Go public',say:'Then the fans can hear about it.',public:true}}},
  budget:{title:'Good news',ask:()=>'You\'re delivering. I want to put more money behind your next releases.',
    options:{comply:{label:'Take it',say:'Let\'s go.'},negotiate:{label:'Keep it off your balance',say:'Make it a real investment, not a loan.',biz:true},refuse:{label:'Pass',say:'Keep it. I like owing you less.'}}}
};
// Your Business IQ, how happy they are with you, and your leverage against the head's influence (17G).
export const meetingChance=state=>clamp(.3+.55*skill(rating(state.build,'business'))+(state.deal.satisfaction-50)/250+mentorBonus(state)+.2*Lev.edge(state,Ind.head(state.deal.label,state))+(state.deal.meeting?.advised?.1:0)+(state.politics?.flags?.mentor&&state.politics.flags.mentor!=='declined'?.05:0),.1,.9);
export function meeting(state){const d=state.deal;if(!d?.meeting)return null;const M=MEETINGS[d.meeting.kind],l=label(d.label);
  const t=Lev.tone(state,Ind.head(d.label,state));
  return {kind:d.meeting.kind,title:M.title,exec:execOf(state,l),label:l,ask:M.ask(state,d),expires:d.meeting.expires,tone:{key:t.key,word:t.word,line:t.meet[d.meeting.month%t.meet.length]},
    room:M.room??'office',advice:d.meeting.advice??null,fee:adviceFee(state),
    options:[...Object.entries(M.options).map(([id,o])=>({id,...o,chance:o.biz?meetingChance(state):null,fee:o.fee==='audit'?Money.auditFee(state):o.fee==='legal'?Money.legalFee(state):undefined})),
      ...(d.meeting.advice?[]:[{id:'andrea',label:'Call Andrea',say:`${LAWYER.name} reads the contract first.`,chance:null,fee:adviceFee(state)}])]};}

// ---------- what the contract allows (17D) ----------
// The executive's traits decide what they want. The contract decides what they can do.
const integrity=state=>Ind.traits(state,Ind.head(state.deal.label,state))?.integrity??55;
export function limits(state){
  const d=state.deal,owed=d.obligations.filter(o=>o.kind==='album'&&o.status==='open').length;
  return {control:d.control,masters:d.masters,albumsOwed:owed,monthsLeft:d.ends-state.month,integrity:integrity(state),
    canHold:canHold(d),keepsWord:integrity(state)>=45};
}
export const adviceFee=state=>clamp(round((state.deal?.advance??0)*.01/100)*100,1000,10000);
// Andrea reads the contract and says what each option costs. Her advice also sharpens your Business IQ check.
export function advise(state){
  const d=state.deal,mt=d?.meeting;if(!mt)throw new Error('No meeting.');
  if(mt.advice)return mt.advice;
  const fee=adviceFee(state);if(state.cash<fee)throw new Error(`${LAWYER.name} charges $${fee.toLocaleString('en-US')}.`);
  Books.post(state,-fee,'legal',`Advice from ${LAWYER.name}`);state.stats.spent=(state.stats.spent??0)+fee;
  const lim=limits(state),l=label(d.label),who=Ind.person(Ind.head(d.label,state))?.short??execOf(state,l).name,t=Lev.tone(state,Ind.head(d.label,state)).key;
  const lines=[];
  switch(mt.kind){
    case 'revision':lines.push(lim.canHold?'They have the final say on what comes out. If you refuse, they can hold the record until it\'s changed, and that\'s in the contract.':lim.control==='high'?'You have creative control in writing. Refusing costs goodwill. It breaks nothing.':'It\'s a request. You can say no.');break;
    case 'schedule':lines.push('Release dates aren\'t in your contract. They can move you, but they can\'t stop the record.');break;
    case 'favoritism':lines.push('Marketing is in your contract per release. The priority isn\'t. Anything they promise you here, I\'ll put in a letter.');break;
    case 'extension':case 'approach':lines.push(t==='yours'?'You hold the cards. Ask for more.':t==='theirs'?'They hold the cards. Don\'t overreach.':'Even footing. A fair ask should land.');
      lines.push(lim.albumsOwed?`You still owe them ${lim.albumsOwed} album${lim.albumsOwed===1?'':'s'}, and ${lim.monthsLeft} months.`:`No albums left to deliver. In ${lim.monthsLeft} months you're free.`);break;
    case 'royalty':lines.push(`Your contract gives you audit rights. An audit is $${Money.auditFee(state).toLocaleString('en-US')} and gets back everything they kept, about $${(d.owed??0).toLocaleString('en-US')}. Suing is $${Money.legalFee(state).toLocaleString('en-US')} and gets damages too, but it burns the relationship.`);break;
    case 'shelve':lines.push(d.traps.includes('shelve')?'The shelving clause is in your contract. They can do it.':'There\'s no shelving clause. Push back.');break;
    default:lines.push('Nothing in your contract decides this one. It\'s about goodwill.');
  }
  if(d.masters!=='artist')lines.push(d.masters==='label'?'They own your masters. Remember that when you pick a fight.':'You share your masters. Neither of you can sell without the other.');
  if(!lim.keepsWord)lines.push(`And get it in writing. ${who} doesn't keep handshake deals.`);
  mt.advised=true;mt.advice={lines,fee};
  addLog(state,`${LAWYER.name} read your contract before the meeting, for $${fee.toLocaleString('en-US')}.`,'info');
  return mt.advice;
}
// A promise that isn't in writing is only as good as the person who made it.
function keepPromise(state,random){
  const d=state.deal,p=d.promise,m=state.month;if(!p)return;
  if(m>=p.until){d.promise=null;return;}
  if(!p.written&&integrity(state)<45&&random()<.35){
    d.promise=null;d.priorityLock=null;const l=label(d.label);
    if(Ind.head(d.label,state))Ind.change(state,Ind.head(d.label,state),{trust:-5,resentment:2},'Broke a promise to you');
    addLog(state,`${execOf(state,l).name} backed out of the promise. It was never in writing.`,'bad');
  }
}


const C_parts=song=>{const p=song.parts??{},q=song.quality??50;return {hook:p.hook??q,lyrics:p.lyrics??q};};
export function attend(state,choice,random=Math.random){
  const d=state.deal,mt=d?.meeting;if(!mt)throw new Error('No meeting.');
  if(choice==='andrea')return {kind:mt.kind,choice,advice:advise(state)};
  const M=MEETINGS[mt.kind];if(!M.options[choice])throw new Error('Not an option here.');
  spend(state,'negotiate');   // sitting down with the label is work: one action, like any business meeting
  const l=label(d.label),m=state.month,won=M.options[choice].biz?random()<meetingChance(state):null;
  let line='',note='',face='neutral';
  const ask=(kind,months=3)=>d.obligations.push({kind,created:m,due:m+months,status:'open'});
  const sat=(n,why)=>changeSat(d,n,why,m);
  switch(mt.kind){
    case 'extension':{
      if(choice==='refuse'){sat(-4,'You let the extension go');d.renewal='declined';line='Your call. The door\'s open until it isn\'t.';note='The deal runs out on schedule. Other labels can start bidding.';face='skeptical';break;}
      const edge=Lev.edge(state,Ind.head(d.label,state)),better=choice==='negotiate'&&won,adv=round(marketValue(state)*(better?.6:.4)*(1+clamp(edge,-.5,.5))/5000)*5000;
      d.ends+=16;d.months+=16;d.commit.n++;d.royalty+=Math.max(0,(better?3:1)+(edge>=.15?1:edge<=-.25?-1:0))+(clause(d,'renew')==='artist'?3:0);const parts=advanceParts(adv,d.commit.unit,1,d.commit.n);d.advance+=adv;d.balance+=parts.now;d.later=[...(d.later??[]),...parts.later];Books.post(state,parts.now,'advance','Advance for extending your deal');d.renewal=null;
      d.obligations.push({kind:'album',n:d.commit.n,created:m,due:d.ends-1,status:'open'});
      sat(choice==='negotiate'&&!won?-2:5,'You extended the deal');
      line=better?'You drive a hard bargain. Deal.':choice==='negotiate'?'That\'s more than I can do. Take it or leave it, and I think you\'ll take it.':'Good. Let\'s get to work.';face='pleased';
      note=`Another album and 16 months. ${adv?`A $${adv.toLocaleString('en-US')} advance${d.commit.unit==='album'?', half now and half when you deliver it':''}, added to your balance as it's paid. `:''}Royalty now ${d.royalty}%.`;break;}
    case 'shelve':{
      const song=state.songs.find(s=>s.id===mt.song);
      if(choice==='comply'||(choice==='negotiate'&&!won)){if(song&&song.status==='recorded'){song.status='shelved';song.vault=d.label;}sat(choice==='comply'?4:-2,'You let them shelve a record');line='Smart. Your time will come.';note=`"${mt.title}" is shelved. It won't come out under this deal.`;}
      else if(choice==='negotiate'){line='Fine. Next quarter. Don\'t make me regret it.';note=`"${mt.title}" stays yours to release.`;face='neutral';}
      else{sat(-15,'You defied the label on a release');changeRespect(state,1);line='Then you\'re on your own with it.';note=`"${mt.title}" stays yours to release, and ${execOf(state,l).name} won't forget it.`;face='skeptical';}
      break;}
    case 'beef':{
      const rel=mt.rival&&state.rivals?.rel[mt.rival];
      if(choice==='comply'||(choice==='negotiate'&&won)){
        if(rel){rel.intensity=clamp(rel.intensity-(choice==='comply'?25:10),0,100);rel.attention=clamp(rel.attention-15,0,100);}
        if(choice==='comply'){state.hype=clamp(state.hype-5,0,100);sat(6,'You cooled the beef');line='Thank you. Let the music talk.';face='pleased';note='The beef cools down. Some fans call it soft.';}
        else{sat(1,'You kept the beef on wax');line='Records only. Not one more interview.';note='The beef cools a little, and you kept your pride.';}}
      else if(choice==='negotiate'){sat(-6,'You argued about the beef');line='That\'s not a compromise. That\'s a no.';face='skeptical';note='They heard a no.';}
      else if(choice==='refuse'){sat(-10,'You refused to end a beef');line='Then it\'s on you when partners walk.';face='skeptical';note='The beef goes on, and the label is unhappy.';}
      else{sat(-14,'You told the label the beef sells');state.hype=clamp(state.hype+6,0,100);line='Watch your tone in my building.';face='skeptical';note='Hype up. Satisfaction way down.';}
      break;}
    case 'labelmate':{
      const id=mt.rival,rel=id&&state.rivals?.rel[id],name=rivalName(state,id);
      if(choice==='comply'||(choice==='negotiate'&&won)){
        if(rel){rel.intensity=clamp(rel.intensity-(choice==='comply'?25:12),0,100);rel.mutual=clamp(rel.mutual+(choice==='comply'?10:5),0,100);rel.pending=null;}
        sat(choice==='comply'?6:3,`You made peace with ${name}`);line=choice==='comply'?'That\'s what a professional does.':'Competition I can sell. A war I can\'t.';face='pleased';
        note=choice==='comply'?`The beef with ${name} cools down a lot.`:`It stays on the charts. The beef with ${name} cools.`;}
      else if(choice==='negotiate'){sat(-5,'You argued about a labelmate');line='That\'s a no dressed up nice.';face='skeptical';note='They heard a no.';}
      else if(choice==='refuse'){sat(-10,`You refused to make peace with ${name}`);line='Then neither of you gets my best.';face='skeptical';note='The label is tired of it.';}
      else{
        const bigger=state.fans>(state.rivals?.cast[id]?.fans??0);
        if(bigger){d.priority='you';d.priorityLock=m+6;sat(-6,'You demanded to be the priority');line='Fine. You\'re the priority. Act like it.';note=`${label(d.label).short} backs you over ${name}, for now.`;}
        else{sat(-14,'You demanded to be the priority');line='Look at the numbers, then come back and say that.';note=`${name} sells more. That went badly.`;}
        face='skeptical';}
      break;}
    case 'sales':case 'creative':{
      if(choice==='comply'){ask('commercial');sat(6,'You agreed to make a commercial record');line=mt.kind==='sales'?'That\'s what I like to hear.':'Good. Give radio something.';face='pleased';note='New obligation: a commercial single within three months.';}
      else if(choice==='negotiate'&&won){
        if(mt.kind==='creative'&&d.control==='low'){d.control='medium';loosen(d);note='Creative control is now medium: the label pushes every release harder.';}else note='No new obligations. They\'re giving you room.';
        sat(4,'Your plan won them over');line='Alright. I hear you. Show me.';face='pleased';}
      else if(choice==='negotiate'){ask('commercial');sat(-4,'Your pitch fell flat');line='Nice speech. Now get me a single.';face='skeptical';note='New obligation: a commercial single within three months.';}
      else if(choice==='refuse'){sat(-10,'You refused the label\'s direction');line='We\'ll see how that works out.';face='skeptical';note='They\'re watching your next release closely.';}
      else{sat(-16,'You pushed back hard');changeRespect(state,2);line='Careful.';face='skeptical';note='Respect from fans who heard about it. A colder label.';}
      break;}
    case 'royalty':{
      const owed=d.owed??0,id=Ind.head(d.label,state);
      if(choice==='audit'||choice==='legal'){
        const fee=choice==='audit'?Money.auditFee(state):Money.legalFee(state);if(state.cash<fee)throw new Error(`That costs $${fee.toLocaleString('en-US')}.`);
        const back=round(owed*(choice==='legal'?1.5:1));Books.post(state,-fee,'legal',choice==='legal'?'Suing over a statement':'An audit of your label');Books.post(state,back,'settlement','Royalties the statements left out');d.owed=0;d.audited=m;if(d.period)d.period.skim=0;
        sat(choice==='legal'?-15:-4,choice==='legal'?'You sued over a statement':'You audited the label');if(id)Ind.change(state,id,choice==='legal'?{trust:-8,resentment:10}:{trust:-3,respect:3},choice==='legal'?'Sued over a royalty statement.':'Audited their books.');
        if(choice==='legal'){changeRespect(state,1);Press.event(state,'lawsuit',{label:l.short});}
        line=choice==='legal'?'You\'ll hear from our lawyers too.':'Our accountants found the mistake. You\'ll get a cheque.';face='skeptical';
        note=`${choice==='legal'?'The lawsuit settles':'The audit finds it'}: $${back.toLocaleString('en-US')} back, for $${fee.toLocaleString('en-US')}. They won't try that again on this deal.`;break;}
      if(choice==='negotiate'){
        const back=won?owed:round(owed*.3);Books.post(state,back,'settlement','A corrected royalty statement');d.owed=0;
        sat(won?-1:-3,'You disputed a statement');line=won?'Fine. A correction is on its way.':'I can find you a little. That\'s all.';face=won?'neutral':'skeptical';note=`$${back.toLocaleString('en-US')} of the $${owed.toLocaleString('en-US')} comes back.${won?'':' The rest is gone.'}`;break;}
      d.owed=0;sat(2,'You let a statement slide');if(id)Ind.change(state,id,{respect:-3},'Let a short statement slide.',{spread:false});
      line='Appreciated.';face='pleased';note=`$${owed.toLocaleString('en-US')} you were owed stays with them, and they noticed you didn't check.`;break;}
    case 'approach':{
      d.approached=true;const head=Ind.head(d.label,state);
      if(choice==='refuse'){sat(-2,'You kept your options open');line='Smart. Just remember who called first.';note='Nothing changes. The other labels will hear you listened.';
        for(const r of Object.values(state.labels?.rel??{}))r.interest=clamp(r.interest+3,0,100);break;}
      if(choice==='comply'||won){
        d.royalty=Math.min(95,d.royalty+(choice==='comply'?2:4));const add=round(d.marketing*(choice==='comply'?.25:.5)/5000)*5000;d.marketing+=add;
        if(won){d.control=d.control==='low'?'medium':'high';loosen(d);if(d.masters==='label')d.masters='shared';}
        sat(4,'They improved your deal to keep you');if(head)Ind.change(state,head,{trust:3},'Met your price');
        line=won?'Done. Don\'t tell anyone what you got.':'That I can do.';face='pleased';
        note=`Royalty now ${d.royalty}%.${d.marketing?` Marketing $${d.marketing.toLocaleString('en-US')} per release.`:''}${won?` Creative control ${d.control}. Masters ${d.masters}.`:''}`;}
      else{sat(-4,'You asked for too much');if(head)Ind.change(state,head,{trust:-3},'Asked for too much');line='Nobody gets all that. Not even you.';face='skeptical';note='They heard greed. The deal stays as it is.';}
      break;}
    case 'revision':{
      const song=state.songs.find(s=>s.id===mt.song),live=song&&song.status==='recorded';
      if(choice==='comply'||(choice==='negotiate'&&!won)){
        if(live){const p=song.parts??={};const q=C_parts(song);p.hook=Math.min(100,q.hook+6);p.lyrics=Math.max(0,q.lyrics-5);song.quality=songQuality(song);song.revised=true;Art.onMixed(state,song);}
        sat(choice==='comply'?5:-2,'You revised a record for the label');line='Better. Now it sounds like a single.';face='pleased';note=live?`"${mt.title}" has a bigger hook and less of what you wanted to say.`:`"${mt.title}" was already out.`;}
      else if(choice==='negotiate'){if(song)song.revised=true;sat(2,'You won the argument about a record');line='Alright. I hear it now.';face='pleased';note=`"${mt.title}" stays as it is.`;}
      else{
        if(song)song.revised=true;
        if((mt.hold??mt.control==='low')&&live){song.status='shelved';song.held=true;sat(choice==='public'?-16:-4,'You refused to revise a record');note=`They have the final say on releases, so they can hold "${mt.title}" until it's changed or the deal ends.`;line='Then it sits.';}
        else{sat(choice==='public'?-14:-6,'You refused to revise a record');note=mt.control==='high'?'You have creative control. It cost goodwill, nothing else.':'It cost some goodwill.';line=mt.control==='high'?'It\'s your call. It\'s in the contract.':'Noted.';}
        face='skeptical';}
      break;}
    case 'schedule':{
      const song=state.songs.find(s=>s.id===mt.song),live=song?.status==='scheduled',name=rivalName(state,mt.rival);
      const move=()=>{if(live)song.prep.month++;};
      if(choice==='comply'){move();sat(4,`You gave ${name} your date`);line='Appreciated. I won\'t forget it.';face='pleased';note=live?`"${mt.title}" comes out a month later.`:`"${mt.title}" was already out.`;}
      else if(choice==='negotiate'&&won){sat(1,'You kept your release date');line='Fine. They\'ll move.';note=`"${mt.title}" keeps its date.`;}
      else if(choice==='negotiate'||choice==='refuse'){
        // A low-integrity exec buries it in the schedule anyway. Dates aren't in the contract.
        const buried=integrity(state)<45;if(buried)move();sat(choice==='refuse'?-6:-3,'You argued about a release date');face='skeptical';
        line=buried?'It\'s already done.':'Keep it, then. Don\'t expect help that week.';note=buried?`They moved "${mt.title}" anyway. Release dates aren't in your contract.`:`"${mt.title}" keeps its date. ${name}'s team is annoyed.`;}
      else{sat(-14,'You took a release fight public');line='You just made this a lot harder.';face='skeptical';note=`"${mt.title}" keeps its date, and the label looks bad.`;}
      break;}
    case 'favoritism':{
      const name=rivalName(state,mt.rival);
      if(choice==='comply'){sat(3,'You waited your turn');line='That\'s a team player.';face='pleased';note=`${name} gets the push. You don't.`;}
      else if(choice==='negotiate'&&won){d.promise={kind:'priority',until:m+5,written:!!mt.advised};d.priorityLock=m+5;d.priority='you';d.backed={month:m,by:Ind.head(d.label,state)};sat(1,'They promised you the next push');line='Fine. The next push is yours.';face='pleased';
        note=mt.advised?`${LAWYER.name} put it in a letter: you're the priority for five months.`:`You're the priority for five months. It's a handshake, not a contract.`;}
      else if(choice==='negotiate'||choice==='refuse'){sat(choice==='refuse'?-6:-3,'You complained about the budget');line='Sell more and we won\'t have this conversation.';face='skeptical';note=`${name} keeps the push.`;}
      else{d.priorityLock=m+3;d.priority='you';sat(-16,'You called out the label in public');line='You\'ll get your push. You won\'t get my goodwill.';face='skeptical';note=`The label backs down and backs you for three months. ${execOf(state,l).name} won't forget it.`;}
      break;}
    case 'budget':{
      if(choice==='refuse'){line='Suit yourself.';note='Marketing stays where it is.';break;}
      const add=round(d.marketing*.5/5000)*5000;d.marketing+=add;
      if(choice==='comply'||!won){d.balance+=add*2;note=`Marketing up to $${d.marketing.toLocaleString('en-US')} per release. $${(add*2).toLocaleString('en-US')} goes on your balance.`;}
      else note=`Marketing up to $${d.marketing.toLocaleString('en-US')} per release, and it's not on your balance.`;
      d.backed={month:m,by:Ind.head(d.label,state)};sat(3,'You took the bigger budget');line=choice==='negotiate'&&won?'You\'re learning this business.':'Let\'s make some noise.';face='pleased';break;}
  }
  // Going public: fans hear you stand up to the label, and the label hears it on the radio.
  if(choice==='public'){state.hype=clamp(state.hype+6,0,100);changeRespect(state,1);const head=Ind.head(d.label,state);if(head)Ind.change(state,head,{trust:-6,resentment:8},'You went public about the label');
    Press.event(state,'public',{label:l.short});note+=' Hype up. The industry heard you went public.';}
  d.meeting=null;d.lastMeeting=m;
  // Talking to Bishop like that in his own office.
  if(choice==='push'&&d.label==='crown')crossBishop(state,'criticized');
  addLog(state,`Meeting with ${execOf(state,l).name}: ${M.options[choice].label.toLowerCase()}.`,face==='pleased'?'good':face==='skeptical'?'bad':'info');
  return {kind:mt.kind,choice,won,line,note,expression:face,satisfaction:round(d.satisfaction)};
}

// ---------- leaving ----------
// More control in a meeting also ends their right to hold a finished record.
function loosen(d){if(canHold(d))d.approval='consult';}
export const buyoutCost=state=>exitCost(state.deal);
export function buyoutBlocked(state){const c=buyoutCost(state);return state.cash<c?`Buying out costs $${c.toLocaleString('en-US')}.`:null;}
export function buyout(state){
  const why=buyoutBlocked(state);if(why)throw new Error(why);
  const d=state.deal,l=label(d.label),cost=buyoutCost(state);
  Books.post(state,-cost,'buyout',`Your way out of ${l.short}`);d.balance=0;
  coolLabel(state,d.label,18,25);const crown=d.label==='crown';endDeal(state,'bought');Press.event(state,'bought',{label:l.short});Img.onDeal(state,'bought',d.label);
  if(crown)crossBishop(state,'broken');
  addLog(state,`You bought yourself out of ${l.short} for $${cost.toLocaleString('en-US')}. You're free.`,'info');
  return cost;
}
function drop(state){
  const d=state.deal,l=label(d.label);
  coolLabel(state,d.label,24,40);changeRespect(state,-2);
  addLog(state,`${l.short} dropped you.${d.missed>=2?' Two albums late was two too many.':' The numbers weren\'t there.'}`,'bad');
  const crown=d.label==='crown';endDeal(state,'dropped');Press.event(state,'dropped',{label:l.short});Img.onDeal(state,'dropped',d.label);
  if(crown)crossBishop(state,'dropped');
}
export function coolLabel(state,id,cooldown,loss){const r=state.labels?.rel[id];if(r){r.cooldown=cooldown;r.interest=clamp(r.interest-loss,0,100);r.showcased=null;}}

// For the screens.
export function life(state){
  const d=ensureLife(state);if(!d)return null;
  return {satisfaction:round(d.satisfaction),open:d.obligations.filter(o=>o.status==='open').sort((a,b)=>a.due-b.due).map(o=>({...o,...OBLIGATIONS[o.kind],left:o.due-state.month})),
    kept:d.obligations.filter(o=>o.status==='done').length,missed:d.obligations.filter(o=>o.status==='missed').length,
    history:d.history.slice(0,4),meeting:meeting(state),buyout:buyoutCost(state),bidding:d.ends-state.month<=4&&d.renewal!=='signed'};
}
