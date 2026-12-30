// Record labels: who they are, how interested they are in you, and what they offer.
// Pure rules on the career state, like career.js and rivals.js. docs/career-mode.md section 5 has the plan.
import {ATTRIBUTES,overall} from './model.js';
import {rating,skill,GRADES} from './freestyle.js';
import {addLog,spend,blocked} from './career.js';
import * as Ind from './industry.js';
import {OFFERS_360,cut360} from './money.js';
import * as V from './voice.js';
import {DEAL_TYPES} from './deal-types.js';
import {advanceFactor} from './disputes.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const pick=(list,random)=>list[Math.floor(random()*list.length)];

// The scout who tells you which labels are watching.
export const SCOUT={id:'theo-banks',name:'Theo Banks',role:'A&R scout',portraits:'assets/execs/theo-banks/portraits.webp'};

// Where a showcase happens and where the artist stands to freestyle there.
export const ROOMS={
  lobby:{url:'assets/backgrounds/label-lobby.webp',feetY:880,micX:836},
  loft:{url:'assets/backgrounds/label-loft.webp',feetY:870,micX:760},
  creative:{url:'assets/backgrounds/label-creative.webp',feetY:880,micX:836},
  office:{url:'assets/backgrounds/label-office.webp',feetY:900,micX:836},
  'iron-crown':{url:'assets/backgrounds/office-iron-crown.webp',feetY:890,micX:820},
  dynasty:{url:'assets/backgrounds/office-dynasty.webp',feetY:890,micX:1000},
  'indie-loft':{url:'assets/backgrounds/office-indie-loft.webp',feetY:895,micX:1060}
};

// fit: the ratings they want. market: what they read from your numbers. fans: the follower range they care about, low to high.
// heat: how a controversial image moves them. deals: what they offer. roster: rivals already signed.
export const LABELS=[
  {id:'sterling',name:'Sterling Music Group',short:'Sterling',kind:'The major',logo:'assets/labels/sterling.webp',room:'lobby',office:'assets/backgrounds/office-sterling.webp',
    exec:{name:'Victoria Sterling',title:'CEO',portraits:'assets/execs/victoria-sterling/portraits.webp'},
    ar:{name:'Naomi Cross',title:'Senior A&R',portraits:'assets/execs/naomi-cross/portraits.webp'},
    wants:'Hits, fans, hype and streams',
    offers:'The biggest advances and marketing, national radio. Low royalty, they keep the masters',
    fit:{hitmaking:.4,versatility:.2,delivery:.2,flow:.2},market:{fans:.6,hype:.25,quality:.15},fans:[5e3,1e6],heat:-.04,roster:['rico-v'],
    invite:['We run numbers here, and yours are starting to look interesting. Come by the building. Bring a verse.'],
    great:['That\'s a record. I can hear it on the radio already.'],good:['Not bad. Get me more people listening and we\'ll talk.'],bad:['Respectfully, I\'ve heard that one before.'],
    pitch:'Sterling makes stars. We pay for everything, we push everywhere. You make the records.'},
  {id:'crown',name:'Concrete Crown Records',short:'Concrete Crown',kind:'Bishop\'s label',logo:'assets/labels/concrete-crown.webp',room:'loft',office:'assets/backgrounds/label-loft.webp',
    exec:{name:'Bishop',title:'Founder',portraits:'assets/rivals/bishop/portraits.webp'},
    wants:'A complete artist: overall rating, professionalism, loyalty and youth',
    offers:'Balanced money, long terms, strict obligations and real mentorship',
    fit:'complete',market:{fans:.35,respect:.35,quality:.2,hype:.1},fans:[2e3,3e5],heat:-.05,roster:[],
    invite:['I built this place one artist at a time. I don\'t sign hype. Come show me who you are.'],
    great:['Now that\'s a professional. I don\'t say that often.'],good:['You\'ve got tools. I need to see the discipline.'],bad:['You came in my house unprepared. Don\'t do it twice.'],
    pitch:'I don\'t sign records. I sign careers. We do it right, we do it for a long time.'},
  {id:'crossline',name:'Crossline Entertainment',short:'Crossline',kind:'The creative house',logo:'assets/labels/crossline.webp',room:'creative',office:'assets/backgrounds/label-creative.webp',
    exec:{name:'Celeste Moreau',title:'President',portraits:'assets/execs/celeste-moreau/portraits.webp'},
    wants:'Creativity, versatility and a catalogue that doesn\'t repeat itself',
    offers:'Creative control, shared masters, mid money and pushes into new markets',
    fit:{creativity:.45,versatility:.35,wordplay:.2},market:{fans:.35,quality:.25,originality:.2,respect:.2},fans:[1e3,1.5e5],heat:0,roster:[],
    invite:['Your last few songs don\'t sound like each other. That\'s a compliment. Come freestyle in the office.'],
    great:['There it is. I didn\'t know where that was going and I loved it.'],good:['Interesting. Push it further next time.'],bad:['That was safe. We don\'t do safe.'],
    pitch:'Your vision, our reach. We\'ll put you in rooms you didn\'t know existed.'},
  {id:'neon',name:'Neon District Music',short:'Neon District',kind:'The hype machine',logo:'assets/labels/neon-district.webp',room:'lobby',office:'assets/backgrounds/label-lobby.webp',
    exec:{name:'Rafi Ortiz',title:'Founder',portraits:'assets/execs/rafi-ortiz/portraits.webp'},
    wants:'Hype, loud interviews and releases everybody\'s arguing about. Controversy doesn\'t scare them',
    offers:'Quick single deals, short terms, heavy promotion and pressure to stay loud',
    fit:{stage:.3,delivery:.25,hitmaking:.25,freestyle:.2},market:{fans:.3,hype:.45,press:.25},fans:[500,1e5],heat:.05,roster:['crash'],
    invite:['Everybody\'s talking about you, and I mean everybody. Come through tonight. Cameras will be rolling.'],
    great:['CLIP IT. That\'s going everywhere by tomorrow.','Tell me somebody got that on tape. The whole city needs to hear it.'],good:['Cool, cool. Give me something louder next time.'],bad:['Nobody\'s posting that.','Nobody\'s calling a friend about that.'],
    pitch:'Stay loud and we\'ll keep you on every screen in the city.'},
  {id:'foundation',name:'Foundation Records',short:'Foundation',kind:'The indie',logo:null,room:'office',office:'assets/backgrounds/label-office.webp',
    exec:{name:'Marcus Reid',title:'Founder',portraits:'assets/execs/marcus-reid/portraits.webp'},
    wants:'Lyricism, storytelling, respect and consistent quality',
    offers:'Small advances, high royalties, masters that stay yours, little marketing',
    fit:{lyricism:.4,storytelling:.35,wordplay:.25},market:{fans:.2,respect:.45,quality:.35},fans:[300,5e4],heat:-.02,roster:['saint'],
    invite:['People who know bars keep sending me your songs. Come sit with me and rap something.'],
    great:['That\'s why I started this label.'],good:['The pen\'s there. Keep sharpening it.'],bad:['I think you\'re rushing. Go write.'],
    pitch:'We can\'t outspend anyone. We can make sure you own what you make, and that it lasts.'},
  // ---------- phase 7.6 ----------
  {id:'iron-crown',name:'Iron Crown Records',short:'Iron Crown',kind:'Titan\'s label',logo:'assets/labels/iron-crown.webp',room:'iron-crown',office:'assets/backgrounds/office-iron-crown.webp',
    exec:{name:'Marcellus "Titan" Graves',title:'Founder',portraits:'assets/execs/marcellus-graves/portraits.webp'},
    wants:'Presence and loyalty: a voice that carries, a stage show and people who ride for you',
    offers:'Big advances, heavy promotion and protection in the business. Long terms, little control, and leaving is hard',
    fit:{delivery:.3,stage:.3,flow:.2,business:.2},market:{fans:.4,respect:.3,hype:.3},fans:[3e3,5e5],heat:.03,roster:[],
    house:['Ruckus Ali','Mo Vandal','Queen Rampart'],
    invite:['My people tell me you can hold a room. I want to see that with my own eyes. Come to the office.'],
    great:['That\'s an Iron Crown record. You hear me? That\'s what we do.'],good:['You\'ve got something. I need to know you\'ve got the spine to go with it.'],bad:['You came to my office with that? Don\'t waste my time twice.'],
    pitch:'I take care of my own. Nobody crosses an Iron Crown artist and walks away clean. All I ask is that you never forget whose house this is.'},
  {id:'dynasty-cash',name:'Dynasty Cash Music',short:'Dynasty Cash',kind:'Big Bank\'s label',logo:'assets/labels/dynasty-cash.webp',room:'dynasty',office:'assets/backgrounds/office-dynasty.webp',
    exec:{name:'Darius "Big Bank" Baptiste',title:'Founder',portraits:'assets/execs/darius-baptiste/portraits.webp'},
    wants:'Hits and hype, early. He signs before anyone else is looking',
    offers:'Lavish money up front: videos, features, chains and a launch party. They keep the masters and recoup everything',
    fit:{hitmaking:.4,delivery:.2,stage:.2,versatility:.2},market:{fans:.3,hype:.5,press:.2},fans:[500,2e5],heat:.04,roster:[],
    house:['Lil Ledger','Baby Bezel','Ice Tray Tee'],
    invite:['You don\'t know me yet but I know you. I find \'em before the world does. Pull up to the office, we got champagne on ice.'],
    great:['THAT\'S A HIT! Somebody get this artist a chain!'],good:['I see the vision. We just gotta make it shine.'],bad:['Nah, that ain\'t it. I need something I can sell.'],
    pitch:'I\'ll make you famous faster than anybody in this business. Videos, features, the whole lifestyle. You just make the hits.'},
  {id:'freehold',name:'Freehold Records',short:'Freehold',kind:'Mack\'s label',logo:null,room:'indie-loft',office:'assets/backgrounds/office-indie-loft.webp',
    exec:{name:'Malcolm "Mack" Ellis',title:'Founder',portraits:'assets/execs/malcolm-ellis/portraits.webp'},
    wants:'Artists who think like owners: creativity, business sense and songs that are their own',
    offers:'Small advances, a profit split, masters that stay yours and distribution. Little marketing and little reach',
    fit:{creativity:.3,business:.3,lyricism:.2,storytelling:.2},market:{respect:.35,quality:.35,originality:.3},fans:[200,4e4],heat:-.01,roster:[],
    house:['June Paloma','The Odd Fellows'],
    invite:['I run a small label where the artists own what they make. I like how you move. Come by the loft and play me something.'],
    great:['That\'s yours. Nobody can take that from you. That\'s the whole point.'],good:['Good bones. Keep building it your way.'],bad:['That sounded like somebody else\'s song. Go find yours.'],
    pitch:'I can\'t make you rich next month. I can make sure that in twenty years every song still has your name on it, and the checks still come to you.'}
];
export const label=id=>LABELS.find(l=>l.id===id);
// Who runs a label now, for the screens: its founder, or whoever took over (moves.js keeps state.moves.heads).
export function execOf(state,l){
  const lab=typeof l==='string'?label(l):l,h=state?.moves?.heads?.[lab.id];if(!h)return lab.exec;
  const p=Ind.person(h.id);return p?{name:p.name,title:h.title,portraits:p.portraits}:lab.exec;
}

// The marks interest passes on the way to an offer.
export const STAGES={watching:25,invite:50,offer:70};
const SHOWCASE_SWING={S:16,A:11,B:5,C:-6,D:-14};
const OFFER_MONTHS=2,INVITE_MONTHS=2,COOLDOWN=4,BID_WINDOW=4;

export function ensure(state){
  const L=state.labels??={rel:{},messages:[],offers:[],showcases:[]};
  // Labels added since the save was made start out not knowing you.
  for(const l of LABELS)L.rel[l.id]??={interest:0,stage:'unknown',invite:null,showcased:null,cooldown:0,buzz:0};
  return L;
}

// ---------- how a label reads you ----------
const ratingOf=(state,id)=>rating(state.build,id);
const recipeSkill=(state,recipe)=>Object.entries(recipe).reduce((n,[id,w])=>n+w*skill(ratingOf(state,id)),0);
const traits=state=>state.media?.traits??{};
// How well your ratings match what the label signs, 0 to 1.
export function fit(state,id){
  const l=label(id);
  if(l.fit!=='complete')return recipeSkill(state,l.fit);
  const t=traits(state),pro=clamp(.5+((t.professional??0)-(t.controversial??0))/8,0,1);
  return clamp(.65*skill(overall(state.build))+.2*skill(ratingOf(state,'business'))+.15*pro,0,1);
}
const released=state=>state.songs.filter(s=>s.status==='released');
// Each signal a label can read from your career, 0 to 1.
export function signals(state,id){
  const l=label(id),[lo,hi]=l.fans,last=released(state).slice(-3);
  const press=(state.media?.press??[]).filter(p=>state.month-p.month<12);
  return {
    fans:clamp(Math.log10(Math.max(1,state.fans)/lo)/Math.log10(hi/lo),0,1),
    hype:state.hype/100,respect:state.respect/100,
    quality:last.length?clamp((last.reduce((n,s)=>n+s.quality,0)/last.length-40)/50,0,1):0,
    press:clamp((press.length+press.filter(p=>p.viral).length)/5,0,1),
    originality:clamp(new Set(released(state).map(s=>s.type)).size/3,0,1)
  };
}
export function market(state,id){const s=signals(state,id);return Object.entries(label(id).market).reduce((n,[k,w])=>n+w*s[k],0);}
// Where interest is heading this month: how well you fit, times how much there is to notice.
export function target(state,id){
  const l=label(id),t=traits(state);
  const age=18+Math.floor(state.month/12),youth=id==='crown'?clamp(1.1-(age-18)*.02,.85,1.1):1;
  const heat=clamp(1+l.heat*(t.controversial??0),.6,1.4);
  return clamp(100*(.25+.75*fit(state,id))*market(state,id)*youth*heat,0,100);
}

// ---------- the month ----------
// What happened this month that a label would hear about.
function buzz(state){
  const m=state.month,out=Object.fromEntries(LABELS.map(l=>[l.id,0])),add=(id,n)=>{out[id]+=n;},all=n=>{for(const l of LABELS)out[l.id]+=n;};
  for(const s of released(state).filter(s=>s.releasedMonth===m)){
    all((s.quality-65)/12);
    if(s.breakout){add('sterling',6);add('neon',6);add('dynasty-cash',7);add('iron-crown',3);all(2);}
    if(s.type==='lyrical')add('foundation',(s.quality-60)/6);
    if(s.type==='experimental'){add('crossline',(s.quality-55)/6);add('freehold',(s.quality-55)/10);}
    if(s.type==='commercial'){add('sterling',(s.quality-60)/8);add('dynasty-cash',(s.quality-58)/7);}
  }
  for(const p of (state.media?.press??[]).filter(p=>p.month===m)){
    if(p.viral){add('neon',8);add('dynasty-cash',5);all(2);}
    if(p.landed>=60){add('neon',2);add('crown',2);add('iron-crown',2);}
    if(p.landed<34)add('crown',-2);
  }
  const show=state.lastShow?.month===m?state.lastShow.grade:null;
  if(show==='S'||show==='A'){add('crown',3);add('neon',2);add('sterling',1);add('iron-crown',4);}
  for(const rel of Object.values(state.rivals?.rel??{}))for(const r of (rel.rounds??[]).filter(r=>r.month===m)){
    if(r.winner==='you'){add('neon',5);add('sterling',2);add('foundation',1);add('crown',-1);add('iron-crown',4);add('dynasty-cash',2);}
    else{add('neon',1);add('crown',-2);add('iron-crown',-3);}
  }
  return out;
}
export function message(state,id,text){
  const L=state.labels;L.messages.unshift({month:state.month,label:id,text,unread:true});L.messages.length=Math.min(L.messages.length,30);
}
// Labels hear about the month, interest moves, and invites and offers go out or run out.
export function monthly(state,random=Math.random){
  const L=ensure(state),heard=buzz(state);
  for(const l of LABELS){
    const r=L.rel[l.id],before=r.interest;
    // Interest drifts toward the target; a big moment lands straight away.
    r.buzz=heard[l.id];
    r.interest=clamp(r.interest+(target(state,l.id)-r.interest)*.15+r.buzz*.5,0,100);
    if(r.cooldown>0)r.cooldown--;
    // Invitations and offers that ran out.
    if(r.invite!==null&&state.month>=r.invite+INVITE_MONTHS){r.invite=null;r.interest=clamp(r.interest-6,0,100);r.cooldown=3;addLog(state,`${l.short}'s showcase invite ran out.`,'bad');}
    const offer=L.offers.find(o=>o.label===l.id);
    if(offer&&state.month>=offer.expires){L.offers=L.offers.filter(o=>o!==offer);r.cooldown=COOLDOWN;addLog(state,`${l.short}'s offer expired.`,'info');}
    // Crossing the marks.
    if(r.stage==='unknown'&&r.interest>=STAGES.watching){
      r.stage='watching';
      message(state,l.id,L.messages.some(x=>x.label)?V.choose(state,WATCHING[l.id],random):`Theo Banks, A&R. I keep an ear on the street for the labels. ${V.choose(state,WATCHING[l.id],random)}`);
    }
    // Signed: your own label's interest is the executive's satisfaction. Others wait, until the last months of the deal.
    const d=state.deal,bidding=d&&d.ends-state.month<=BID_WINDOW&&d.renewal!=='signed';
    if(d?.label===l.id){r.interest=d.satisfaction??r.interest;continue;}
    if(d&&!bidding){if(r.stage!=='signed'&&r.stage!=='unknown'&&r.interest<STAGES.watching-8)r.stage='unknown';continue;}
    if(r.stage==='signed'){r.stage='watching';const past=state.pastDeals?.at(-1);if(past?.label===l.id&&past.satisfaction!=null)r.interest=past.satisfaction;}
    const showcaseAt=STAGES.invite-(skill(ratingOf(state,'freestyle'))>=.6?5:0);
    if(r.stage==='watching'&&r.interest>=showcaseAt&&!r.cooldown&&r.invite===null&&!r.showcased){r.invite=state.month;message(state,l.id,l.ar?`${l.ar.name} in A&R got you on ${execOf(state,l).name}'s calendar. ${l.short} wants a showcase. Don't sit on it, invites go cold.`:`${l.short} wants to see you in person. ${execOf(state,l).name} is asking for a showcase. Don't sit on it, invites go cold.`);addLog(state,`${l.short} invited you to a showcase.`,'good');}
    // Near the end of a deal, labels that know you can bid without another audition.
    const ready=r.showcased!==null||(l.id==='sterling'&&r.interest>=85)||(bidding&&r.interest>=STAGES.offer+5);
    if(r.interest>=STAGES.offer&&ready&&!offer&&!r.cooldown){const o=makeOffer(state,l.id);if(d)o.expires=Math.max(o.expires,d.ends+1);L.offers.push(o);r.stage='offered';if(d&&L.offers.length===2)message(state,l.id,`Your deal's almost up and two labels are calling. It's a bidding war. Use it.`);message(state,l.id,`It's real. ${l.short} put an offer together. ${o.summary} It's good for ${OFFER_MONTHS} months.`);addLog(state,`${l.short} made you an offer.`,'good');}
    else if(r.stage==='offered'&&!offer)r.stage='watching';
    if(r.stage!=='unknown'&&before>=STAGES.watching&&r.interest<STAGES.watching-8){r.stage='unknown';r.showcased=null;}
  }
}
const WATCHING={
  sterling:['Naomi Cross, A&R at Sterling, asked me about your numbers. That doesn\'t happen to everybody.','Somebody upstairs at Sterling played your record in a meeting. Naomi Cross brought it in.'],
  crown:['Bishop asked who you were. Bishop doesn\'t ask.','Concrete Crown has you on a list. A short one.'],
  crossline:['Celeste Moreau at Crossline likes that you don\'t repeat yourself.','Crossline\'s been sharing your stuff around the office.'],
  neon:['Neon District is watching your clips. They live for a moment.','Neon District keeps asking what you\'re doing next. They live for a moment.','Rafi from Neon District asked for your number. I didn\'t give it to him. Yet.'],
  'iron-crown':['Titan\'s people at Iron Crown asked where you\'re from and who you run with. That\'s how he starts.','Iron Crown has your name on a whiteboard. Titan doesn\'t write names down for fun.'],
  'dynasty-cash':['Big Bank at Dynasty Cash asked for your number before your song even charted. He likes to be first.','Dynasty Cash is posting your clips in their group chat. Big Bank smells money.','Dynasty Cash is playing your record in every car they own. Big Bank smells money.'],
  freehold:['Mack Ellis at Freehold asked me if you own your masters. Funny question to lead with.','Freehold\'s small, but Mack Ellis is telling people about you.'],
  foundation:['Marcus Reid at Foundation asked me who wrote your verses. I said you did. He smiled.','Foundation\'s been passing your songs around. The lyric heads like you.']
};

// ---------- showcases ----------
export function showcaseBlocked(state,id){
  const r=ensure(state).rel[id];
  if(r.invite===null)return 'No invite from them right now.';
  return blocked(state,'perform');
}
export function startShowcase(state,id){
  const why=showcaseBlocked(state,id);if(why)throw new Error(why);
  spend(state,'perform');state.pendingShowcase={label:id,month:state.month};
}
// The freestyle result decides how the room took it.
export function finishShowcase(state,result){
  const p=state.pendingShowcase;if(!p)throw new Error('No showcase in progress');
  const l=label(p.label),r=state.labels.rel[p.label],before=r.interest;
  const swing=SHOWCASE_SWING[result.grade]??0;
  r.interest=clamp(r.interest+swing,0,100);r.invite=null;r.showcased=state.month;
  if(swing<0){r.cooldown=6;r.showcased=null;}
  const line=V.inYear(state,...(result.grade==='S'||result.grade==='A'?l.great:result.grade==='B'?l.good:l.bad));
  state.pendingShowcase=null;
  state.labels.showcases.unshift({month:state.month,label:l.id,grade:result.grade,swing});
  addLog(state,`Showcase for ${l.short}: grade ${result.grade}. ${swing>=0?'They want more.':'It didn\'t land.'}`,swing>=5?'good':swing<0?'bad':'info');
  return {id:l.id,grade:result.grade,performance:result.performance,swing,before:round(before),after:round(r.interest),line,expression:swing>=10?'pleased':swing<0?'skeptical':'neutral'};
}
export function skipShowcase(state){
  const p=state.pendingShowcase;if(!p)return;
  const r=state.labels.rel[p.label];r.invite=null;r.interest=clamp(r.interest-10,0,100);r.cooldown=6;state.pendingShowcase=null;
  addLog(state,`You walked out of ${label(p.label).short}'s showcase.`,'bad');
}

// ---------- offers ----------
// What the industry thinks you're worth, in dollars: fans count for less as they grow (10K about $40K, 1M about $1M), plus respect and hype.
export function marketValue(state){return 40000*(state.fans/1e4)**.7+state.respect*400+state.hype*250;}
const STYLE={
  sterling:{money:1.3,royalty:[16,20],masters:'label',marketing:.5,control:'low',months:48,commit:{n:3,unit:'album'},benefits:['Pro studio','National radio push','Playlist placement','In-house producers']},
  crown:{money:.9,royalty:[18,24],masters:'label',marketing:.35,control:'medium',months:48,commit:{n:3,unit:'album'},benefits:['Pro studio','Mentorship from Bishop','Showcase tours']},
  crossline:{money:.7,royalty:[22,28],masters:'shared',marketing:.3,control:'high',months:36,commit:{n:2,unit:'album'},benefits:['Pro studio','Creative director','International pushes']},
  neon:{money:.6,royalty:[18,24],masters:'label',marketing:.6,control:'medium',months:24,commit:{n:2,unit:'album'},benefits:['Video budget','Social team','Viral campaigns']},
  foundation:{money:.35,royalty:[35,45],masters:'artist',marketing:.15,control:'high',months:36,commit:{n:2,unit:'album'},benefits:['Pro studio time','Lyric-first producers','College radio']},
  'iron-crown':{money:1.2,royalty:[15,19],masters:'label',marketing:.55,control:'low',months:64,commit:{n:4,unit:'album'},benefits:['Pro studio','Heavy promotion','Protection: rivals and promoters think twice']},
  'dynasty-cash':{money:1.15,royalty:[12,16],masters:'label',marketing:.7,control:'medium',months:48,commit:{n:3,unit:'album'},benefits:['Video budget','Features with the roster','Chains, cars and a launch party']},
  freehold:{money:.25,royalty:[45,55],masters:'artist',marketing:.1,control:'high',months:16,commit:{n:1,unit:'album'},benefits:['Profit split','Masters stay yours','Distribution','Mack in your corner']}
};
// The founder's own greed and generosity, as far as they differ in this career from who they usually are (traits are
// seeded per career, 17B): a generous head pays more up front, a greedy one shaves the royalty. The labels' base terms
// above are already written from their heads: Big Bank's greed is in Dynasty's royalty, Mack's generosity in Freehold's.
export function temperament(state,id){
  const head=Ind.head(id,state),t=head&&Ind.traits(state,head),base=head&&Ind.person(head).traits;
  if(!t)return {money:1,royalty:0,traps:1};
  return {money:1+(t.generosity-base.generosity)/100,royalty:-Math.round((t.greed-base.greed)/5),traps:1+(t.greed-base.greed)/50};
}
export {DEAL_TYPES};
// How long a deal runs: months for each album or single owed.
export function termMonths(type,unit,n){return n*(type==='distribution'||type==='licensing'?24:unit==='single'?6:16);}
const roundTo=(n,step)=>Math.max(step,Math.round(n/step)*step);
// The kinds of deal each label is willing to write at all. The first one is what it reaches for.
export const WRITES={
  sterling:['traditional','360','partnership'],crown:['traditional','joint'],crossline:['traditional','joint','distribution','licensing'],
  neon:['traditional','single','licensing','partnership'],foundation:['traditional','distribution','licensing'],
  'iron-crown':['traditional','360'],'dynasty-cash':['traditional','single','360'],freehold:['traditional','distribution','licensing','partnership']
};
const PARTNER_FANS=100000,JOINT_FANS=20000;
const year=state=>(state.startYear??2024)+Math.floor(state.month/12);
const owned=state=>state.songs.filter(s=>s.status==='released'&&(!s.masters||s.masters==='artist')).length;
// Why a label won't write you this kind of deal yet, or null.
export function typeBlocked(state,id,type){
  if(!WRITES[id].includes(type))return `${label(id).short} doesn't do those.`;
  const biz=skill(ratingOf(state,'business'));
  if(type==='360')return OFFERS_360[id]&&year(state)>=OFFERS_360[id]&&state.fans>=20000?null:year(state)<(OFFERS_360[id]??2006)?'Nobody writes those yet.':'You\'d need 20,000 fans.';
  if(type==='joint')return state.fans<JOINT_FANS?`You'd need ${JOINT_FANS.toLocaleString('en-US')} fans to be a partner.`:null;
  if(type==='partnership')return state.imprint||state.fans>=PARTNER_FANS&&biz>=.5?null:'That takes your own label, or 100,000 fans and a head for business.';
  if(type==='distribution')return state.fans>=5000||id==='freehold'?null:'You\'d need 5,000 fans.';
  if(type==='licensing')return owned(state)>=3?null:'You\'d need three released songs you own.';
  return null;
}
// The kind of deal a label puts on the table without being asked.
function pickType(state,id){
  const biz=skill(ratingOf(state,'business')),roll=k=>V.seeded(`${k}:${state.artistId??''}:${id}:${state.month}`)(),open=t=>!typeBlocked(state,id,t);
  if(id==='neon'&&state.fans<20000)return 'single';
  if(id==='dynasty-cash'&&state.fans<8000)return 'single';   // Big Bank signs early, on a single, before anyone else bids
  // Someone who already runs a label, or is big enough to, gets talked to like an owner.
  if(open('partnership')&&roll('partner')<(state.imprint?.8:.12))return 'partnership';
  if(open('joint')&&roll('joint')<(id==='crossline'?.5:state.fans>=150000?.4:0))return 'joint';
  if((id==='foundation'||id==='crossline')&&biz>=.6&&state.fans>=5000)return 'distribution';
  if(id==='freehold'&&biz>=.5)return 'distribution';
  if(open('licensing')&&owned(state)>=6&&roll('license')<(id==='freehold'?.5:.25))return 'licensing';
  // From 2006 the biggest machines want a piece of everything (money.js).
  // Big Bank always does; Victoria and Titan about half the time.
  if(open('360')&&(id==='dynasty-cash'||roll('360')<.5))return '360';
  return 'traditional';
}
// How each label writes the small clauses. The big machines hold on to what they can.
const HARD=['sterling','iron-crown'],KIND=['foundation','freehold','crossline'];
function clausesFor(id,type,control){
  if(type==='distribution')return {approval:'artist',recoup:'advance',exclusive:'side',renew:'mutual',exit:'fair',after:'early',pays:'month'};
  if(type==='partnership')return {approval:'artist',recoup:'advance',exclusive:'side',renew:'mutual',exit:'standard',after:'early',pays:'month'};
  const kind=KIND.includes(id);
  return {approval:control==='low'?'label':type==='licensing'||control==='high'&&kind?'artist':'consult',recoup:type==='licensing'?'advance':type==='joint'?'all':'recording',
    exclusive:type==='single'?'side':'full',renew:HARD.includes(id)?'label':'mutual',exit:HARD.includes(id)?'costly':kind&&type!=='traditional'?'fair':'standard',after:HARD.includes(id)?'theirs':kind?'early':'standard',pays:'quarter'};
}
// The terms a label would write for one kind of deal right now.
export function termsFor(state,id,type){
  const st=STYLE[id],mood=temperament(state,id),value=marketValue(state)*(.6+.6*state.labels.rel[id].interest/100)*mood.money;
  const [lo,hi]=st.royalty,f=fit(state,id),royalty=clamp(round(lo+(hi-lo)*f)+mood.royalty,5,60),album=n=>({n,unit:'album'});
  const terms={
    single:()=>({advance:roundTo(value*st.money*.25,1000),royalty,commit:{n:2,unit:'single'},masters:'label',marketing:roundTo(value*.15,1000),control:'medium'}),
    distribution:()=>({advance:roundTo(value*.08,500),royalty:id==='freehold'?85:80,commit:album(1),masters:'artist',marketing:0,control:'high'}),
    licensing:()=>({advance:roundTo(value*st.money*.5,1000),royalty:clamp(round(54+8*f)+mood.royalty,40,68),commit:album(1),masters:'artist',marketing:roundTo(value*st.marketing*.6,1000),control:'high'}),
    joint:()=>({advance:roundTo(value*st.money*.65,5000),royalty:50,commit:album(2),masters:'shared',marketing:roundTo(value*st.marketing*.6,5000),control:'medium'}),
    partnership:()=>({advance:0,royalty:clamp(round(70+6*f)+mood.royalty,60,80),commit:album(2),masters:'artist',marketing:roundTo(value*.08,2000),control:'high'}),
    '360':()=>({advance:roundTo(value*st.money*1.3,5000),royalty,commit:{...st.commit},masters:st.masters,marketing:roundTo(value*st.marketing*1.4,5000),control:st.control,cut:cut360(state,id)}),
    traditional:()=>({advance:roundTo(value*st.money,5000),royalty,commit:{...st.commit},masters:st.masters,marketing:roundTo(value*st.marketing,5000),control:st.control})
  }[type]();
  terms.advance=roundTo(terms.advance*advanceFactor(state),500);   // what your word is worth
  return {...terms,months:termMonths(type,terms.commit.unit,terms.commit.n),...clausesFor(id,type,terms.control)};
}
function describe(state,id,type,terms){
  const st=STYLE[id],money=n=>n>=1e6?`$${(n/1e6).toFixed(1)}M`:`$${round(n/1000)}K`;
  return {benefits:{distribution:['Worldwide distribution','Release scheduling'],licensing:['Worldwide distribution','The rights come back to you',...st.benefits.slice(-1)],joint:['Half of the profit','A say in every plan',...st.benefits],
      partnership:['Worldwide distribution','Half of the marketing paid','Your name on the label'],'360':[`They take ${terms.cut}% of shows and brand deals`,...st.benefits]}[type]??st.benefits,
    summary:`${DEAL_TYPES[type].label}: ${terms.advance?money(terms.advance)+' advance, ':''}${terms.royalty}% ${type==='joint'?'of the profit':type==='partnership'?'share':'royalty'}.`};
}
export function makeOffer(state,id,type=pickType(state,id)){
  const terms=termsFor(state,id,type);
  return {id:`${id}-${state.month}`,label:id,type,month:state.month,expires:state.month+OFFER_MONTHS,terms,...describe(state,id,type,terms)};
}
// The same offer, rewritten as another kind of deal (contracts.js restructure).
export function rewrite(state,offer,type){
  const terms=termsFor(state,offer.label,type),d=describe(state,offer.label,type,terms),keep=offer.buyout?offer.benefits.slice(0,1):[];
  return Object.assign(offer,{type,terms,...d,benefits:[...keep,...d.benefits]});
}

// ---------- what the screens show ----------
export const STAGE_LABEL={signed:'Your label',unknown:'Not watching',watching:'Watching',invited:'Showcase invite',offered:'Offer on the table'};
// The strongest reason a label isn't more interested, in Theo's words.
export function advice(state,id){
  const l=label(id),s=signals(state,id),f=fit(state,id);
  const gaps=Object.entries(l.market).map(([k,w])=>[k,w*(1-s[k])]).sort((a,b)=>b[1]-a[1]);
  const fitGap=(1-f)*.5;
  if(fitGap>gaps[0][1])return l.fit==='complete'?'Bishop wants a complete artist. Your weak spots show.':`They sign a different kind of artist. Your ${topNeeds(state,l.fit)} would have to be stronger.`;
  return {fans:'They want to see more fans first.',hype:'They move on hype. Get people talking.',respect:'They need more respect from the culture.',
    quality:'Your recent songs need to be better.',press:'They want you in the press. Do interviews.',originality:'Show some range: different kinds of songs.'}[gaps[0][0]];
}
function topNeeds(state,recipe){
  const names=Object.keys(recipe).sort((a,b)=>ratingOf(state,a)-ratingOf(state,b)).slice(0,2);
  return names.map(n=>ATTRIBUTES.find(a=>a.id===n).label.toLowerCase()).join(' and ');
}
export function card(state,id){
  const L=ensure(state),l=label(id),r=L.rel[id],offer=L.offers.find(o=>o.label===id)??null;
  const stage=state.deal?.label===id?'signed':offer?'offered':r.invite!==null?'invited':r.stage==='offered'?'watching':r.stage==='signed'?'watching':r.stage;
  // Who's signed there now: rivals sign and leave over a career.
  const cast=state.rivals?.cast,live=cast&&Object.values(cast).some(c=>c.label!==undefined);
  const roster=live?Object.entries(cast).filter(([k,c])=>c.label===id&&k!=='bishop').map(([k])=>k):l.roster;
  return {...l,exec:execOf(state,l),roster,interest:round(r.interest),stage,stageLabel:STAGE_LABEL[stage],invite:r.invite!==null,inviteLeft:r.invite!==null?r.invite+INVITE_MONTHS-state.month:0,
    offer,showcased:r.showcased,advice:!state.deal&&(stage==='unknown'||stage==='watching')?advice(state,id):null,fit:round(fit(state,id)*100)};
}
export const cards=state=>LABELS.map(l=>card(state,l.id));
export const unread=state=>(state.labels?.messages??[]).filter(m=>m.unread).length;
export function readMessages(state){for(const m of state.labels?.messages??[])m.unread=false;}
export const invites=state=>cards(state).filter(c=>c.invite);
export const showcaseGrades=GRADES.map(g=>g.grade);
