// Rivals and beef, slice 1: the cast, their careers, and how a rivalry with the player grows or cools.
// Beef starts from what you say on air (interview sparks), from rivals who need the attention, or from a friend
// you let down. Each relationship has meters; both sides' choices move them. Pure functions on state.rivals.
// docs/career-mode.md section 7 has the whole plan; diss tracks, battles and endings come in later slices.
import {addLog,changeRespect} from './career.js';
import {ATTRIBUTES} from './model.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=n=>Math.round(n);

// How a rival behaves, separate from their music. react: how likely they answer something said about them.
// callout: monthly chance they start something on their own. cool: how fast their anger fades.
// hits: how often they fire back when confronted. accept: how often they take an olive branch.
export const PERSONALITIES={
  instigator:{label:'Instigator',blurb:'Calls people out often.',react:1,callout:.3,cool:4,hits:.8,accept:.2},
  strategist:{label:'Strategist',blurb:'Waits for the right moment to respond.',react:.35,callout:.05,cool:5,hits:.3,accept:.6},
  purist:{label:'Purist',blurb:'Challenges lyrical ability and authenticity.',react:.75,callout:.1,cool:4,hits:.6,accept:.5},
  opportunist:{label:'Opportunist',blurb:'Starts controversy to promote a release.',react:1,callout:.25,cool:7,hits:.7,accept:.2},
  loyalist:{label:'Loyalist',blurb:'Defends friends, producers and labelmates.',react:.2,callout:0,cool:5,hits:.3,accept:.8},
  professional:{label:'Professional',blurb:'No personal attacks. Competes on the music.',react:.25,callout:0,cool:6,hits:.2,accept:.8},
  grudge:{label:'Grudge Holder',blurb:'Remembers disrespect for years.',react:.8,callout:.2,cool:1.5,hits:.85,accept:.2},
  peacemaker:{label:'Peacemaker',blurb:'Prefers to reconcile and collaborate.',react:.3,callout:0,cool:7,hits:.1,accept:.9}
};
export const LEVELS=[[90,'Career-defining feud'],[70,'Heated rivalry'],[50,'Public beef'],[30,'Tension'],[10,'Competitive'],[0,'Neutral']];
export function level(rel){const i=LEVELS.findIndex(([min])=>rel.intensity>=min);return {n:LEVELS.length-1-i,label:LEVELS[i][1]};}

const ratings=(base,top)=>Object.fromEntries(ATTRIBUTES.map(a=>[a.id,top[a.id]??base]));
// The cast. triggers: the kinds of things said on air that this rival takes personally.
// lines: what they say back, by kind. {you} is the player's name, {outlet} where it was said.
// fire: what they say when the beef keeps going. peace: when they take the olive branch. battle: answering a freestyle challenge.
export const ROSTER=[
  {id:'king-dre',name:'King Dre',archetype:'Established independent artist',personality:'grudge',portraits:'assets/npcs/rival-01/portraits.webp',
    blurb:'Eleven years independent, a catalogue the city knows by heart, and a long memory.',
    fans:120000,growth:.008,releaseChance:.18,triggers:['fluke','best','shot'],
    ratings:ratings(76,{delivery:90,stage:88,business:84,flow:82,storytelling:80}),
    lines:{fluke:'Fluke? A fluke is one good month. I\'ve been doing this eleven years. Talk to me in eleven.',
      best:'Best in the city? {you} has a demo and a mic stand. I have a catalogue.',
      shot:'Heard {you} on {outlet} running their mouth. I remember everybody who does that.'},
    fire:['Still talking? Keep my name out your mouth or put it in a song.','I was here before {you} and I\'ll be here after.'],
    peace:'Alright. That\'s a grown answer. We good, for now.',battle:'I don\'t do circus acts on the radio.'},
  {id:'saint',name:'Saint',archetype:'The lyrical purist',personality:'purist',portraits:'assets/rivals/saint/portraits.webp',
    blurb:'Quiet, precise, and allergic to gimmicks. Critics love him; the charts barely know him.',
    fans:45000,growth:.015,releaseChance:.12,triggers:['ghostwriter','overrated','best'],
    ratings:ratings(74,{lyricism:96,storytelling:94,wordplay:92,technical:88}),
    lines:{ghostwriter:'Don\'t talk about writers unless you\'re ready to show your notebook. I\'ll show mine.',
      overrated:'"Overrated" is what people say when they can\'t say what\'s actually wrong. Be specific, or be quiet.',
      best:'The best rapper in the city wouldn\'t need to say it on {outlet}.'},
    fire:['That was a lot of words with very little in them.','Put the bars where your mouth is.'],
    peace:'Respect. That\'s how this should work.',battle:'Name the stage. I\'ll bring a pen.',battles:true},
  {id:'rico-v',name:'Rico V',archetype:'The commercial superstar',personality:'strategist',portraits:'assets/rivals/rico-v/portraits.webp',
    blurb:'Platinum plaques, a cream bomber and a calendar planned a year out. He answers on the charts.',
    fans:2500000,growth:.004,releaseChance:.15,triggers:['best','overrated','shot'],
    ratings:ratings(78,{hitmaking:97,flow:90,business:90,versatility:86}),
    lines:{best:'Who? Check the numbers, then call me.',overrated:'Overrated with two platinum plaques. I\'ll take it.',
      shot:'I don\'t answer people I\'d have to look up.'},
    fire:['Tell them to send me the streaming numbers.','Funny. My release date is the same as theirs now.'],
    peace:'Classy. I can respect that.',battle:'I don\'t battle. I chart.'},
  {id:'young-kade',name:'Young Kade',archetype:'The day one',personality:'loyalist',portraits:'assets/rivals/young-kade/portraits.webp',
    blurb:'Your best friend since the block cyphers. He always said you\'d make it together.',
    fans:150,growth:.03,releaseChance:.1,triggers:[],
    ratings:ratings(68,{versatility:78,delivery:76,creativity:75,flow:72}),
    lines:{},
    fire:['You changed, man. Everybody can see it.','Funny how the ones who blow up forget who held the camera.'],
    peace:'Appreciate that, for real. Day ones.',battle:'You want to battle ME? After everything?'},
  {id:'nyx',name:'Nyx',archetype:'The battle rap specialist',personality:'purist',portraits:'assets/rivals/nyx/portraits.webp',
    blurb:'Undefeated in the city\'s battle league. Respects talent over popularity, and settles things on the mic.',
    fans:30000,growth:.015,releaseChance:.08,triggers:['challenge','fluke','ghostwriter'],
    ratings:ratings(72,{freestyle:97,wordplay:96,lyricism:93,delivery:85}),
    lines:{challenge:'You want smoke on air? I\'m right here. Any beat, any booth, any time.',
      fluke:'A fluke can\'t freestyle. Prove you can and we\'ll talk.',
      ghostwriter:'Funny thing to bring up when you\'ve never rapped without paper.'},
    fire:['Say it to my face with a beat behind it.','I don\'t do subliminals. I said your name: {you}.'],
    peace:'Respect. Still want that battle though.',battle:'Bet. Name the date and the beat.',battles:true},
  {id:'crash',name:'Crash',archetype:'The controversy seeker',personality:'opportunist',portraits:'assets/rivals/crash/portraits.webp',
    blurb:'A viral sensation who picks a fight right before every release. Any attention is good attention.',
    fans:400000,growth:.012,releaseChance:.3,triggers:['fluke','ghostwriter','challenge','shot','best','overrated'],
    ratings:ratings(70,{creativity:93,stage:91,hitmaking:90,flow:80}),
    lines:{shot:'Shoutout to whoever was talking about me on {outlet}. New single Friday.',
      fluke:'A fluke? Coming from a fluke? This is my favourite thing that\'s ever happened.',
      publicity:'Hot take: {you} is the most boring rapper in the city. New single Friday.',
      any:'Did {you} just say something on {outlet}? Love that for me. New single Friday.'},
    fire:['Part two of me versus {you}, live tonight. Bring snacks.','Keep going, my streams love you.'],
    peace:'Boring. But fine.',battle:'Battles don\'t trend anymore, babe.'},
  // Arrives with record labels: his rivalries are contracts and release dates, not interviews.
  {id:'bishop',name:'Bishop',archetype:'The industry mogul',personality:'strategist',portraits:'assets/rivals/bishop/portraits.webp',arrives:'labels',
    blurb:'Veteran rapper turned label executive. Rarely starts a public beef, and never loses a private one.',
    fans:900000,growth:0,releaseChance:0,triggers:[],
    ratings:ratings(80,{business:98,storytelling:90,delivery:88}),lines:{},fire:[],peace:'',battle:''}
];
export const rival=id=>ROSTER.find(r=>r.id===id);
export const CAST=ROSTER.filter(r=>!r.arrives);
export const DAY_ONE='young-kade';
export const overall=r=>round(Object.values(r.ratings).reduce((a,b)=>a+b,0)/ATTRIBUTES.length);

// What you can say about a rival in an interview, and what it does to the rivalry if it lands or not.
export const MOVES={
  confront:{say:n=>`Tell ${n} to put it in a song. I'll out-write them on my worst day.`,win:{intensity:15,swing:8,mutual:-4},lose:{intensity:10,swing:-6,mutual:-6}},
  diplomatic:{say:n=>`No beef. ${n} has done a lot for this city. I'd rather build than argue.`,win:{intensity:-12,swing:3,mutual:8},lose:{intensity:-4,swing:-4,mutual:2}},
  challenge:{say:n=>`Words are cheap. ${n}: any beat, any stage, live. Let's settle it.`,win:{intensity:8,swing:5,mutual:3},lose:{intensity:6,swing:-3,mutual:0}},
  dismiss:{say:n=>`I don't even think about ${n}. I'm focused on my music.`,win:{intensity:-6,swing:4,mutual:-2},lose:{intensity:4,swing:-4,mutual:-3}}
};
// How hard each kind of remark hits.
// fire: a rival keeping a beef going, smaller each time because the public has heard it before.
const STING={fluke:18,ghostwriter:25,challenge:15,shot:20,best:15,overrated:22,publicity:14,fire:8};
const KADE={
  hello:'Yo! Heard you finally set up the mic. Day ones, remember? When you blow up, I\'m on the first plane with you.',
  release:t=>`Played "${t}" for the whole block. They're asking who you are. Told them I knew first.`,
  ask:'Real talk. You\'re getting crowds now. Let me open your next show? Just one. I\'m ready.',
  yes:'For real?? You won\'t regret it. Day ones!',
  no:'Cool. I see how it is.',
  ignored:'Guess you\'re too busy to text back now.',
  opened:'That crowd was crazy. Thank you. I won\'t forget it.'
};

const you=s=>s.build.name.trim()||'THE UNKNOWN';
const fill=(t,s,outlet)=>t.replaceAll('{you}',you(s)).replaceAll('{outlet}',outlet??'the radio');
const pick=(list,random)=>list[Math.floor(random()*list.length)];

// ---------- state ----------
// Creates the cast and your day one on a new career, or on an older save the first time it loads.
export function ensure(state){
  if(state.rivals)return state.rivals;
  const R=state.rivals={cast:{},rel:{},news:[],messages:[]};
  for(const r of CAST)R.cast[r.id]={fans:r.fans,releases:0};
  const kade=relation(state,DAY_ONE);kade.status='friend';kade.mutual=80;kade.flags={};
  message(state,DAY_ONE,KADE.hello);
  return R;
}
// Your relationship with a rival, created when they first matter to you.
export function relation(state,id){
  const R=state.rivals;
  return R.rel[id]??={status:'rival',intensity:0,attention:0,mutual:35,swing:0,history:[],pending:null,awaiting:null,touched:null,seen:true,since:state.month};
}
const personality=(state,id)=>PERSONALITIES[state.rivals.rel[id]?.personality??rival(id).personality];
function history(state,id,who,text){const rel=relation(state,id);rel.history.unshift({month:state.month,who,text});rel.history.length=Math.min(rel.history.length,12);}
function news(state,text){state.rivals.news.unshift({month:state.month,text});state.rivals.news.length=Math.min(state.rivals.news.length,30);}
function message(state,from,text,choice=null){state.rivals.messages.unshift({from,month:state.month,text,unread:true,choice});state.rivals.messages.length=Math.min(state.rivals.messages.length,20);}
function change(rel,d){
  // The hotter it already is, the harder it is to make it hotter: a career-defining feud takes years of feeding.
  const up=d.intensity>0?d.intensity*(1-rel.intensity/120)**1.5:d.intensity??0;
  rel.intensity=clamp(rel.intensity+up,0,100);rel.mutual=clamp(rel.mutual+(d.mutual??0),0,100);
  rel.swing=clamp(rel.swing+(d.swing??0),-45,45);rel.attention=clamp(rel.attention+(d.attention??0),0,100);
}

// Who the public sides with: your share, from fan bases and respect, then everything since.
export function opinion(state,id){
  const theirs=state.rivals.cast[id].fans,base=100*Math.log10(state.fans+100)/(Math.log10(state.fans+100)+Math.log10(theirs+100));
  return round(clamp(base+(state.respect-50)*.15+state.rivals.rel[id].swing,3,97));
}
// Everything the rivalry card shows.
export function card(state,id){
  const r=rival(id),rel=state.rivals.rel[id],p=personality(state,id),lv=level(rel);
  return {id,name:r.name,archetype:r.archetype,blurb:r.blurb,portraits:r.portraits,personality:p.label,personalityBlurb:p.blurb,
    level:lv.n,levelLabel:rel.status==='friend'?'Day one':lv.label,overall:overall(r),fans:state.rivals.cast[id].fans,
    intensity:round(rel.intensity),attention:round(rel.attention),mutual:round(rel.mutual),opinion:opinion(state,id),
    latest:rel.history[0]??null,history:rel.history.slice(0,4),pending:rel.pending,battle:rel.battle??null,
    expression:rel.intensity>=50||rel.mutual<25?'skeptical':rel.mutual>=60&&rel.intensity<30?'pleased':'neutral',
    canIgnore:!!rel.pending,canReachOut:reachOutBlocked(state,id)===null,reachOutWhy:reachOutBlocked(state,id),unseen:!rel.seen};
}
// The rivalries that have started, hottest first. Your day one is always there.
export function rivalries(state){
  if(!state.rivals)return [];
  return Object.keys(state.rivals.rel).sort((a,b)=>state.rivals.rel[b].intensity-state.rivals.rel[a].intensity).map(id=>card(state,id));
}
// The rest of the scene: rivals you haven't crossed yet.
export function scene(state){
  if(!state.rivals)return [];
  return CAST.filter(r=>!state.rivals.rel[r.id]).map(r=>({id:r.id,name:r.name,archetype:r.archetype,blurb:r.blurb,portraits:r.portraits,overall:overall(r),fans:state.rivals.cast[r.id].fans}));
}
export function maxLevel(state){return state.rivals?Math.max(0,...Object.values(state.rivals.rel).map(r=>level(r).n)):0;}
// How many developments you haven't looked at, for the phone badge.
export function unseen(state){
  if(!state.rivals)return 0;
  return Object.values(state.rivals.rel).filter(r=>!r.seen).length+state.rivals.messages.filter(m=>m.unread).length;
}
export function markSeen(state){if(!state.rivals)return;for(const r of Object.values(state.rivals.rel))r.seen=true;}
export function readMessages(state){if(!state.rivals)return;for(const m of state.rivals.messages)m.unread=false;}

// ---------- a rival takes something personally ----------
// A rival goes at you. It becomes the latest development, and the next interview will ask about it.
function goAt(state,id,kind,text,outlet){
  const rel=relation(state,id),r=rival(id);
  if(rel.status==='friend'&&id!==DAY_ONE)rel.status='rival';
  change(rel,{intensity:STING[kind]??10,attention:20,mutual:-3});
  rel.pending={month:state.month,kind,text,outlet:outlet??null};rel.touched=state.month;rel.seen=false;
  history(state,id,'them',text);
  addLog(state,`${r.name}${outlet?` heard what you said on ${outlet}`:' went at you'}: "${text}"`,'bad');
}
// Sparks from interviews: things you said that a rival could take personally. Most land on whoever they hit hardest,
// and an unknown's shot often lands on nobody at all.
function readSparks(state,random){
  const sparks=(state.media?.sparks??[]).filter(s=>!s.read).reverse();
  for(const s of sparks){
    s.read=true;
    const reach=state.fans+(s.audience??10000)*(s.landed?.15:.05)+state.hype*100;
    const candidates=CAST.filter(r=>r.triggers.includes(s.kind)||(r.lines.any&&r.triggers.length>=6))
      .map(r=>{const p=personality(state,r.id),theirs=state.rivals.cast[r.id].fans;
        // Crash cares how loud you are, not how big you are.
        const seen=r.id==='crash'?clamp(state.hype/40+state.fans/20000,.03,1):clamp(reach/(theirs*.08),.03,1);
        return {r,chance:p.react*seen*(r.triggers.includes(s.kind)?1:.6)};})
      .sort((a,b)=>b.chance-a.chance);
    const hit=candidates.find(c=>random()<c.chance);
    if(!hit){addLog(state,`Nobody bit. What you said on ${s.outletName??'the radio'} didn't reach anyone who matters. Yet.`,'info');continue;}
    const text=fill(hit.r.lines[s.kind]??hit.r.lines.any??`Heard what {you} said on {outlet}. We'll see.`,state,s.outletName);
    goAt(state,hit.r.id,s.kind,text,s.outletName);
    if(s.landed)change(relation(state,hit.r.id),{intensity:5});
  }
}

// ---------- your side ----------
// The rival an interview will ask about: a fresh development first, then the hottest beef on the gossip shows.
export function hotTopic(state,outletId){
  if(!state.rivals)return null;
  const rels=Object.entries(state.rivals.rel);
  const fresh=rels.filter(([,r])=>r.pending).sort((a,b)=>b[1].pending.month-a[1].pending.month)[0];
  if(fresh)return fresh[0];
  if(['drop','spill'].includes(outletId)){const hot=rels.filter(([,r])=>r.intensity>=30&&r.status!=='friend').sort((a,b)=>b[1].intensity-a[1].intensity)[0];if(hot)return hot[0];}
  return null;
}
// The host's question about the rival.
export function ask(state,id,hostId){
  const r=rival(id),rel=state.rivals.rel[id],p=rel.pending;
  if(!p)return hostId==='danny'?`You and ${r.name}. Everybody wants to know. Is it real, or is it for the cameras?`:`What's really going on between you and ${r.name}?`;
  const quote=`"${p.text}"`;
  if(hostId==='danny')return `${r.name} went at you this week: ${quote} You gonna let that slide? Right here, right now.`;
  if(hostId==='tasha')return `Okay, the timeline is on FIRE. ${r.name} said ${quote} Babe, respond.`;
  if(hostId==='ray')return `I have to ask. ${r.name} said ${quote} Now, I believe you answer that on the record, not on the radio. But go ahead.`;
  return `${r.name} said ${quote} What's your response?`;
}
export const say=(id,move)=>MOVES[move].say(rival(id).name);
// What you said about a rival on air. Changes the rivalry now; they answer next month.
export function respond(state,id,move,success,{audience=10000,outletName=null,said=''}={}){
  const rel=relation(state,id),r=rival(id),p=personality(state,id);
  const d={...MOVES[move][success?'win':'lose']};
  if(move==='confront'&&success&&p===PERSONALITIES.purist)d.mutual=3;   // purists respect a good answer, even an angry one
  if(move==='dismiss'&&success&&p===PERSONALITIES.opportunist)d.intensity=-12;   // starve an opportunist of attention
  change(rel,{...d,attention:Math.min(25,audience/1000)});
  rel.pending=null;rel.seen=true;rel.touched=state.month;rel.awaiting={move,success,month:state.month};
  history(state,id,'you',said?`On ${outletName??'air'}: "${said}"`:`Answered ${r.name} on ${outletName??'air'}.`);
  return {id,name:r.name,move,success};
}
// Say nothing. Costs a little respect once a beef is public, unless they only wanted the attention.
export function ignore(state,id){
  const rel=state.rivals.rel[id];if(!rel?.pending)throw new Error('Nothing to ignore.');
  const opportunist=personality(state,id)===PERSONALITIES.opportunist;
  if(level(rel).n>=2&&!opportunist)changeRespect(state,-1);
  change(rel,{intensity:opportunist?-10:-5,swing:opportunist?3:-1});
  rel.pending=null;rel.seen=true;rel.touched=state.month;
  history(state,id,'you','Said nothing.');
  addLog(state,`You let ${rival(id).name}'s comment slide.`,'info');
}
export function reachOutBlocked(state,id){
  const rel=state.rivals?.rel[id];if(!rel)return 'No rivalry';
  if(rel.status==='friend')return 'Already cool';
  if(rel.intensity<10)return 'Nothing to settle';
  if(rel.mutual<50)return 'Needs 50 mutual respect';
  if(rel.reached===state.month)return 'Already called this month';
  return null;
}
// A private call to settle it. Works more often with mutual respect and a rival who likes peace.
export function reachOut(state,id,random=Math.random){
  const why=reachOutBlocked(state,id);if(why)throw new Error(why);
  const rel=state.rivals.rel[id],r=rival(id),p=personality(state,id);
  rel.reached=state.month;rel.touched=state.month;
  const ok=random()<clamp(p.accept*.6+rel.mutual/200,.05,.95);
  if(ok){change(rel,{intensity:-20,mutual:8});rel.pending=null;history(state,id,'them',r.peace);addLog(state,`You called ${r.name}. They picked up: "${r.peace}"`,'good');}
  else{change(rel,{intensity:3,mutual:-5});history(state,id,'them','Left you on read.');addLog(state,`You reached out to ${r.name}. Left on read.`,'bad');}
  return ok;
}

// ---------- your day one ----------
export function kadeAsk(state){const m=state.rivals?.messages.find(m=>m.choice==='ask'&&!m.answered);return m??null;}
// Yes puts Kade on your next show. No, or no answer, and he starts keeping score.
export function answerKade(state,yes){
  const m=kadeAsk(state);if(!m)throw new Error('Kade isn\'t asking for anything.');
  m.answered=yes?'yes':'no';const rel=relation(state,DAY_ONE);rel.touched=state.month;
  if(yes){rel.flags.opener=true;change(rel,{mutual:10});message(state,DAY_ONE,KADE.yes);addLog(state,'Young Kade is opening your next show.','good');}
  else letDown(state,KADE.no);
}
function letDown(state,text){
  const rel=relation(state,DAY_ONE);
  change(rel,{mutual:-35,intensity:15});message(state,DAY_ONE,text);history(state,DAY_ONE,'them',text);
  if(rel.mutual<50){rel.status='rival';rel.personality='grudge';rel.seen=false;addLog(state,'Young Kade has stopped picking up. Your day one is keeping score now.','bad');}
}
// After a show: if Kade opened, he gets his moment.
export function afterShow(state,crowd){
  const rel=state.rivals?.rel[DAY_ONE];if(!rel?.flags?.opener)return null;
  rel.flags.opener=false;rel.flags.opened=(rel.flags.opened??0)+1;
  const gained=round(crowd*.4)+50;state.rivals.cast[DAY_ONE].fans+=gained;change(rel,{mutual:5});
  message(state,DAY_ONE,KADE.opened);addLog(state,`Young Kade opened your show and won over ${gained} people.`,'good');
  return gained;
}
function kadeMonth(state,random){
  const rel=state.rivals.rel[DAY_ONE];if(!rel)return;rel.flags??={};
  if(rel.status!=='friend')return;
  const first=state.songs.find(s=>s.status==='released');
  if(first&&!rel.flags.release){rel.flags.release=true;message(state,DAY_ONE,KADE.release(first.title));}
  const asked=state.rivals.messages.find(m=>m.choice==='ask');
  if(!asked&&state.fans>=3000&&state.rivals.cast[DAY_ONE].fans<state.fans/5)message(state,DAY_ONE,KADE.ask,'ask');
  else if(asked&&!asked.answered&&state.month-asked.month>=2){asked.answered='ignored';letDown(state,KADE.ignored);}
}

// ---------- the month ----------
// Their careers move, they answer you, they read what you said, and old beef cools.
export function monthly(state,random=Math.random){
  ensure(state);const R=state.rivals;
  // Answers to what you said about them last time.
  for(const [id,rel] of Object.entries(R.rel)){
    const a=rel.awaiting;if(!a)continue;
    rel.awaiting=null;answerBack(state,id,a,random);
  }
  readSparks(state,random);
  kadeMonth(state,random);
  for(const r of CAST){
    const c=R.cast[r.id],rel=R.rel[r.id],p=personality(state,r.id);
    // Their own career: steady growth, more while people are watching the beef.
    c.fans=round(c.fans*(1+r.growth*(.5+random())+(rel?.attention??0)/2000));
    if(random()<r.releaseChance){
      c.releases++;news(state,`${r.name} dropped a new ${r.id==='saint'?'album':'single'}.`);
      // Crash picks a fight right before he drops.
      if(r.id==='crash'&&(state.fans>=1500||state.hype>=35)&&(!rel||rel.intensity<50)&&random()<.5)
        goAt(state,r.id,'publicity',fill(r.lines.publicity,state),null);
    }
    // Some rivals keep it going without being asked.
    if(rel&&rel.status==='rival'&&rel.intensity>=10&&!rel.pending&&rel.touched!==state.month&&random()<p.callout)
      goAt(state,r.id,'fire',fill(pick(r.fire,random),state),null);
  }
  // Comments you never answered go stale, and so does the beef.
  let buzz=0;
  for(const [id,rel] of Object.entries(R.rel)){
    if(rel.pending&&state.month-rel.pending.month>=2){rel.pending=null;history(state,id,'you','Never answered.');if(level(rel).n>=2)changeRespect(state,-1);}
    if(rel.touched!==state.month)change(rel,{intensity:-personality(state,id).cool});
    buzz=Math.max(buzz,rel.attention);rel.attention=round(rel.attention*.7);
  }
  // A beef people are watching gets you heard.
  if(buzz>=10){
    state.hype=clamp(state.hype+buzz*.06,0,100);
    const song=[...state.songs].reverse().find(s=>s.status==='released'&&s.monthlyStreams>0);
    if(song){const extra=round(song.monthlyStreams*buzz/250);song.monthlyStreams+=extra;song.discoveryStreams+=extra;}
  }
}
// What a rival says back after you talk about them on air.
function answerBack(state,id,a,random){
  const r=rival(id),rel=state.rivals.rel[id],p=personality(state,id);
  rel.touched=state.month;
  const back=text=>goAt(state,id,'fire',fill(text,state),null);
  const calm=text=>{change(rel,{intensity:-8,mutual:6});rel.seen=false;history(state,id,'them',fill(text,state));addLog(state,`${r.name}: "${fill(text,state)}"`,'good');};
  if(a.move==='confront'){if(random()<p.hits)back(pick(r.fire,random));else{news(state,`${r.name} hasn't said a word. Somehow that's louder.`);rel.seen=false;}}
  else if(a.move==='diplomatic'){if(random()<p.accept*(a.success?1:.5))calm(r.peace);else if(random()<p.hits)back(`Now they want peace? Funny how that works.`);}
  else if(a.move==='challenge'){
    if(r.battles){rel.battle='accepted';change(rel,{mutual:8});rel.seen=false;history(state,id,'them',r.battle);addLog(state,`${r.name} accepted your challenge: "${r.battle}"`,'good');}
    else{rel.battle='ducked';change(rel,{swing:6,intensity:-4});rel.seen=false;history(state,id,'them',r.battle);addLog(state,`${r.name} ducked your challenge: "${r.battle}"`,'good');}
  }
  else if(a.move==='dismiss'){if(p===PERSONALITIES.grudge||p===PERSONALITIES.instigator){if(random()<p.hits)back(pick(r.fire,random));}}
}
