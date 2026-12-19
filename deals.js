// Life on a label: obligations, the executive's satisfaction, meetings, buyouts and getting dropped.
// Pure rules on state.deal, which contracts.js creates when you sign. docs/career-mode.md section 5 has the plan.
import {addLog,changeRespect,endDeal,marketingPush} from './career.js';
import {skill,rating} from './freestyle.js';
import {label,marketValue} from './labels.js';
import {maxLevel,rival} from './rivals.js';
import {labelmates,crossBishop,mentorBonus} from './roster.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Ind from './industry.js';
import * as Lev from './leverage.js';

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
  // Releases this month against what they expected.
  for(const s of state.songs.filter(s=>s.status==='released'&&!s.album&&s.releasedMonth===m&&s.label===d.label)){
    const r=(s.launchStreams??s.monthlyStreams)/expected(state,s);d.lastRatio=r;changeSat(d,clamp((r-1)*10,-8,8),r>=1?`"${s.title}" beat expectations`:`"${s.title}" underperformed`,m);
  }
  for(const a of (state.albums??[]).filter(a=>a.month===m&&a.label===d.label)){
    const r=a.streams/(expected(state)*3);d.lastRatio=r;changeSat(d,4+clamp((r-1)*12,-12,12),`The album "${a.title}" ${r>=1?'delivered':'came up short'}`,m);
  }
  // Obligations kept and missed.
  for(const ob of d.obligations.filter(o=>o.status==='open')){
    if(isDone(state,ob)){ob.status='done';ob.closed=m;changeSat(d,ob.kind==='album'?8:4,OBLIGATIONS[ob.kind].done,m);}
    else if(m>=ob.due){ob.status='missed';ob.closed=m;if(ob.kind==='album')d.missed++;changeSat(d,ob.kind==='album'?-20:-10,`Missed: ${OBLIGATIONS[ob.kind].label.toLowerCase()}`,m);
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
  if(d.meeting&&m>=d.meeting.expires){changeSat(d,-8,`You skipped ${l.exec.name}'s meeting`,m);addLog(state,`You never showed up to ${l.exec.name}'s meeting.`,'bad');d.meeting=null;d.lastMeeting=m;}
  // Dropped.
  if((d.satisfaction<DROP_AT&&m-d.signed>=6)||d.missed>=2){drop(state);return;}
  if(!d.meeting&&m-d.lastMeeting>=3)callMeeting(state,random);
}

// ---------- meetings ----------
// Why the executive calls you in. Each returns the details for the meeting, or null.
const TRIGGERS={
  extension:(s,d)=>d.ends-s.month<=6&&d.ends-s.month>1&&d.satisfaction>=65&&!d.renewal?{}:null,
  shelve:(s,d,random)=>{if(!d.traps.includes('shelve')||d.satisfaction>=45)return null;const song=s.songs.find(x=>x.status==='recorded');return song&&random()<.6?{song:song.id,title:song.title}:null;},
  labelmate:(s,d)=>{const id=labelmates(s).find(id=>s.rivals.rel[id]?.status==='rival'&&s.rivals.rel[id].intensity>=30);return id?{rival:id}:null;},
  // Bishop won't have a beef on his label; Rafi only minds when it's in-house.
  beef:(s,d,random)=>d.label!=='neon'&&maxLevel(s)>=(d.label==='crown'?2:3)&&random()<(d.label==='crown'?.8:.5)?{rival:topRival(s)}:null,
  sales:(s,d)=>d.lastRatio!==undefined&&d.lastRatio<.6?{}:null,
  creative:(s,d,random)=>{const last=s.songs.filter(x=>x.status==='released'&&x.label===d.label).at(-1);return d.control==='low'&&last&&last.type!=='commercial'&&last.releasedMonth===s.month&&random()<.6?{}:null;},
  budget:(s,d)=>d.satisfaction>=80&&(d.lastRatio??0)>=1.3&&d.marketing>0?{}:null
};
function topRival(state){return Object.entries(state.rivals?.rel??{}).filter(([,r])=>r.status==='rival').sort((a,b)=>b[1].intensity-a[1].intensity)[0]?.[0]??null;}
function callMeeting(state,random){
  const d=state.deal;
  for(const [kind,test] of Object.entries(TRIGGERS)){
    const data=test(state,d,random);
    if(data){d.meeting={kind,month:state.month,expires:state.month+2,...data};d.meetingSeen=false;addLog(state,`${label(d.label).exec.name} wants to see you.`,'info');return d.meeting;}
  }
  return null;
}
const rivalName=(state,id)=>rival(id)?.name??'your rival';
// What the executive says, and your options: comply, negotiate (a Business IQ check), refuse, or push back hard.
export const MEETINGS={
  extension:{title:'Talk about the future',ask:(s,d)=>`You've been good for this building. Let's keep it going: one more album, a fresh advance, a better rate.`,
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
  budget:{title:'Good news',ask:()=>'You\'re delivering. I want to put more money behind your next releases.',
    options:{comply:{label:'Take it',say:'Let\'s go.'},negotiate:{label:'Keep it off your balance',say:'Make it a real investment, not a loan.',biz:true},refuse:{label:'Pass',say:'Keep it. I like owing you less.'}}}
};
// Your Business IQ, how happy they are with you, and your leverage against the head's influence (17G).
export const meetingChance=state=>clamp(.3+.55*skill(rating(state.build,'business'))+(state.deal.satisfaction-50)/250+mentorBonus(state)+.2*Lev.edge(state,Ind.head(state.deal.label)),.1,.9);
export function meeting(state){const d=state.deal;if(!d?.meeting)return null;const M=MEETINGS[d.meeting.kind],l=label(d.label);
  const t=Lev.tone(state,Ind.head(d.label));
  return {kind:d.meeting.kind,title:M.title,exec:l.exec,label:l,ask:M.ask(state,d),expires:d.meeting.expires,tone:{key:t.key,word:t.word,line:t.meet[d.meeting.month%t.meet.length]},
    options:Object.entries(M.options).map(([id,o])=>({id,...o,chance:o.biz?meetingChance(state):null}))};}

export function attend(state,choice,random=Math.random){
  const d=state.deal,mt=d?.meeting;if(!mt)throw new Error('No meeting.');
  const M=MEETINGS[mt.kind];if(!M.options[choice])throw new Error('Not an option here.');
  const l=label(d.label),m=state.month,won=M.options[choice].biz?random()<meetingChance(state):null;
  let line='',note='',face='neutral';
  const ask=(kind,months=3)=>d.obligations.push({kind,created:m,due:m+months,status:'open'});
  const sat=(n,why)=>changeSat(d,n,why,m);
  switch(mt.kind){
    case 'extension':{
      if(choice==='refuse'){sat(-4,'You let the extension go');d.renewal='declined';line='Your call. The door\'s open until it isn\'t.';note='The deal runs out on schedule. Other labels can start bidding.';face='skeptical';break;}
      const better=choice==='negotiate'&&won,adv=round(marketValue(state)*(better?.6:.4)/5000)*5000;
      d.ends+=16;d.months+=16;d.commit.n++;d.royalty+=better?3:1;d.advance+=adv;d.balance+=adv;state.cash+=adv;state.stats.earnings+=adv;d.renewal=null;
      d.obligations.push({kind:'album',n:d.commit.n,created:m,due:d.ends-1,status:'open'});
      sat(choice==='negotiate'&&!won?-2:5,'You extended the deal');
      line=better?'You drive a hard bargain. Deal.':choice==='negotiate'?'That\'s more than I can do. Take it or leave it, and I think you\'ll take it.':'Good. Let\'s get to work.';face='pleased';
      note=`Another album and 16 months. ${adv?`A $${adv.toLocaleString('en-US')} advance, added to your balance. `:''}Royalty now ${d.royalty}%.`;break;}
    case 'shelve':{
      const song=state.songs.find(s=>s.id===mt.song);
      if(choice==='comply'||(choice==='negotiate'&&!won)){if(song&&song.status==='recorded')song.status='shelved';sat(choice==='comply'?4:-2,'You let them shelve a record');line='Smart. Your time will come.';note=`"${mt.title}" is shelved. It won't come out under this deal.`;}
      else if(choice==='negotiate'){line='Fine. Next quarter. Don\'t make me regret it.';note=`"${mt.title}" stays yours to release.`;face='neutral';}
      else{sat(-15,'You defied the label on a release');changeRespect(state,1);line='Then you\'re on your own with it.';note=`"${mt.title}" stays yours to release, and ${l.exec.name} won't forget it.`;face='skeptical';}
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
        if(mt.kind==='creative'&&d.control==='low'){d.control='medium';note='Creative control is now medium: the label pushes every release harder.';}else note='No new obligations. They\'re giving you room.';
        sat(4,'Your plan won them over');line='Alright. I hear you. Show me.';face='pleased';}
      else if(choice==='negotiate'){ask('commercial');sat(-4,'Your pitch fell flat');line='Nice speech. Now get me a single.';face='skeptical';note='New obligation: a commercial single within three months.';}
      else if(choice==='refuse'){sat(-10,'You refused the label\'s direction');line='We\'ll see how that works out.';face='skeptical';note='They\'re watching your next release closely.';}
      else{sat(-16,'You pushed back hard');changeRespect(state,2);line='Careful.';face='skeptical';note='Respect from fans who heard about it. A colder label.';}
      break;}
    case 'budget':{
      if(choice==='refuse'){line='Suit yourself.';note='Marketing stays where it is.';break;}
      const add=round(d.marketing*.5/5000)*5000;d.marketing+=add;
      if(choice==='comply'||!won){d.balance+=add*2;note=`Marketing up to $${d.marketing.toLocaleString('en-US')} per release. $${(add*2).toLocaleString('en-US')} goes on your balance.`;}
      else note=`Marketing up to $${d.marketing.toLocaleString('en-US')} per release, and it's not on your balance.`;
      sat(3,'You took the bigger budget');line=choice==='negotiate'&&won?'You\'re learning this business.':'Let\'s make some noise.';face='pleased';break;}
  }
  d.meeting=null;d.lastMeeting=m;
  // Talking to Bishop like that in his own office.
  if(choice==='push'&&d.label==='crown')crossBishop(state,'criticized');
  addLog(state,`Meeting with ${l.exec.name}: ${M.options[choice].label.toLowerCase()}.`,face==='pleased'?'good':face==='skeptical'?'bad':'info');
  return {kind:mt.kind,choice,won,line,note,expression:face,satisfaction:round(d.satisfaction)};
}

// ---------- leaving ----------
export function buyoutCost(state){const d=state.deal;return d?d.balance+round(d.advance*.25/1000)*1000:0;}
export function buyoutBlocked(state){const c=buyoutCost(state);return state.cash<c?`Buying out costs $${c.toLocaleString('en-US')}.`:null;}
export function buyout(state){
  const why=buyoutBlocked(state);if(why)throw new Error(why);
  const d=state.deal,l=label(d.label),cost=buyoutCost(state);
  state.cash-=cost;d.balance=0;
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
function coolLabel(state,id,cooldown,loss){const r=state.labels?.rel[id];if(r){r.cooldown=cooldown;r.interest=clamp(r.interest-loss,0,100);r.showcased=null;}}

// For the screens.
export function life(state){
  const d=ensureLife(state);if(!d)return null;
  return {satisfaction:round(d.satisfaction),open:d.obligations.filter(o=>o.status==='open').sort((a,b)=>a.due-b.due).map(o=>({...o,...OBLIGATIONS[o.kind],left:o.due-state.month})),
    kept:d.obligations.filter(o=>o.status==='done').length,missed:d.obligations.filter(o=>o.status==='missed').length,
    history:d.history.slice(0,4),meeting:meeting(state),buyout:buyoutCost(state),bidding:d.ends-state.month<=4&&d.renewal!=='signed'};
}
