// Rivals and beef, slice 1: the cast, their careers, and how a rivalry with the player grows or cools.
// Beef starts from what you say on air (interview sparks), from rivals who need the attention, or from a friend
// you let down. Each relationship has meters; both sides' choices move them. Pure functions on state.rivals.
// docs/career-mode.md section 7 has the whole plan; diss tracks, battles and endings come in later slices.
import * as Auth from './authenticity.js';
import * as Art from './artistry.js';
import {addLog,changeRespect,spend,draft,release,weekIndex} from './career.js';
import {ATTRIBUTES} from './model.js';
import {skill,RECIPE as FREESTYLE_RECIPE,PLAY_WEIGHT,RATING_WEIGHT,GRADES} from './freestyle.js';
import {label as labelInfo} from './labels.js';
import * as V from './voice.js';
import * as Img from './image.js';
import * as Music from './music-world.js';
import * as Production from './production.js';
import {attachAssistedLyrics} from './song-drafts.js';
import * as Scandal from './scandal.js';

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
    fans:120000,respect:70,disses:['Eleven Years','Long Memory','Bow Down'],growth:.008,releaseChance:.18,triggers:['fluke','best','shot'],
    ratings:ratings(76,{delivery:90,stage:88,business:84,flow:82,storytelling:80}),
    lines:{fluke:'Fluke? A fluke is one good month. I\'ve been doing this eleven years. Talk to me in eleven.',
      best:'Best in the city? {you} has a demo and a mic stand. I have a catalogue.',
      shot:'Heard {you} on {outlet} running their mouth. I remember everybody who does that.'},
    fire:['Still talking? Keep my name out your mouth or put it in a song.','I was here before {you} and I\'ll be here after.'],
    peace:'Alright. That\'s a grown answer. We good, for now.',battle:'I don\'t do circus acts on the radio.'},
  {id:'saint',name:'Saint',archetype:'The lyrical purist',personality:'purist',portraits:'assets/rivals/saint/portraits.webp',
    blurb:'Quiet, precise, and allergic to gimmicks. Critics love him; the charts barely know him.',
    fans:45000,respect:88,disses:['Footnotes','Proofread','Ghost Notes'],growth:.015,releaseChance:.12,triggers:['ghostwriter','overrated','best'],
    ratings:ratings(74,{lyricism:96,storytelling:94,wordplay:92,technical:88}),
    lines:{ghostwriter:'Don\'t talk about writers unless you\'re ready to show your notebook. I\'ll show mine.',
      overrated:'"Overrated" is what people say when they can\'t say what\'s actually wrong. Be specific, or be quiet.',
      best:'The best rapper in the city wouldn\'t need to say it on {outlet}.'},
    fire:['That was a lot of words with very little in them.','Put the bars where your mouth is.'],
    peace:'Respect. That\'s how this should work.',battle:'Name the stage. I\'ll bring a pen.',battles:true,challenges:.08,
    taunt:'I don\'t usually do this. But you asked for it.',won:'Bars over noise. Always.',lost:'Respect. You earned that one.'},
  {id:'rico-v',name:'Rico V',archetype:'The commercial superstar',personality:'strategist',portraits:'assets/rivals/rico-v/portraits.webp',
    blurb:'Platinum plaques, a cream bomber and a calendar planned a year out. He answers on the charts.',
    fans:2500000,respect:58,disses:['Look Me Up','Plaque Talk','Numbers Don\'t Lie'],growth:.004,releaseChance:.15,triggers:['best','overrated','shot'],
    ratings:ratings(78,{hitmaking:97,flow:90,business:90,versatility:86}),
    lines:{best:'Who? Check the numbers, then call me.',overrated:'Overrated with two platinum plaques. I\'ll take it.',
      shot:'I don\'t answer people I\'d have to look up.'},
    fire:['Tell them to send me the streaming numbers.','Tell them to send me their numbers. I\'ll wait.','Funny. My release date is the same as theirs now.'],
    peace:'Classy. I can respect that.',battle:'I don\'t battle. I chart.'},
  {id:'young-kade',name:'Young Kade',archetype:'The day one',personality:'loyalist',portraits:'assets/rivals/young-kade/portraits.webp',
    blurb:'Your best friend since the block cyphers. He always said you\'d make it together.',
    fans:150,respect:25,disses:['Day Ones','Left Behind','I Held the Camera'],growth:.03,releaseChance:.1,triggers:[],
    ratings:ratings(68,{versatility:78,delivery:76,creativity:75,flow:72}),
    lines:{},
    fire:['You changed, man. Everybody can see it.','Funny how the ones who blow up forget who held the camera.'],
    peace:'Appreciate that, for real. Day ones.',battle:'You want to battle ME? After everything?'},
  {id:'nyx',name:'Nyx',archetype:'The battle rap specialist',personality:'purist',portraits:'assets/rivals/nyx/portraits.webp',
    blurb:'Undefeated in the city\'s battle league. Respects talent over popularity, and settles things on the mic.',
    fans:30000,respect:78,disses:['Paper Trail','No Notebook','Open Mic Casualty'],growth:.015,releaseChance:.08,triggers:['challenge','fluke','ghostwriter'],
    ratings:ratings(72,{freestyle:97,wordplay:96,lyricism:93,delivery:85}),
    lines:{challenge:'You want smoke on air? I\'m right here. Any beat, any booth, any time.',
      fluke:'A fluke can\'t freestyle. Prove you can and we\'ll talk.',
      ghostwriter:'Funny thing to bring up when you\'ve never rapped without paper.'},
    fire:['Say it to my face with a beat behind it.','I don\'t do subliminals. I said your name: {you}.'],
    peace:'Respect. Still want that battle though.',battle:'Bet. Name the date and the beat.',battles:true,challenges:.3,
    taunt:'Undefeated in this city. Let\'s see if paper can save you up here.',won:'Told you. Paper can\'t save you up here.',lost:'…Okay. Okay. Run it back sometime. I mean it.',
    offer:'You talk a lot for someone who\'s never battled. Underground, or on air. Your pick.'},
  {id:'crash',name:'Crash',archetype:'The controversy seeker',personality:'opportunist',portraits:'assets/rivals/crash/portraits.webp',
    blurb:'Famous for his stunts, and picks a fight right before every release. Any attention is good attention.',
    fans:400000,respect:30,disses:['Free Promo','Ratio','Part Two'],growth:.012,releaseChance:.3,triggers:['fluke','ghostwriter','challenge','shot','best','overrated'],
    ratings:ratings(70,{creativity:93,stage:91,hitmaking:90,flow:80}),
    lines:{shot:'Shoutout to whoever was talking about me on {outlet}. New single Friday.',
      fluke:'A fluke? Coming from a fluke? This is my favourite thing that\'s ever happened.',
      publicity:'Hot take: {you} is the most boring rapper in the city. New single Friday.',
      any:'Did {you} just say something on {outlet}? Love that for me. New single Friday.'},
    fire:['Part two of me versus {you}, live tonight. Bring snacks.','Keep going, my streams love you.','Keep going. You\'re selling my records for me.'],
    peace:'Boring. But fine.',battle:['Battles don\'t trend anymore, babe.','Battles don\'t sell records, babe.']},
  // Arrives with record labels: his rivalries are contracts and release dates, not interviews.
  {id:'bishop',name:'Bishop',archetype:'The industry mogul',personality:'strategist',portraits:'assets/rivals/bishop/portraits.webp',arrives:'labels',
    blurb:'Veteran rapper turned label executive. Rarely starts a public beef, and never loses a private one.',
    fans:900000,respect:80,disses:[],growth:0,releaseChance:0,triggers:[],
    ratings:ratings(80,{business:98,storytelling:90,delivery:88}),lines:{},
    fire:['I don\'t argue in public. I make phone calls.','Every label in this city takes my calls. Think about that.'],
    peace:'Alright. You came to me like a professional. We can do business.',battle:'I retired from that. I own the stage now.'}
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
// Deals: the wrong signing, a rival taking your deal, and crossing Bishop.
const STING={fluke:18,ghostwriter:25,challenge:15,shot:20,best:15,overrated:22,publicity:14,fire:8,diss:16,
  sellout:14,gloat:12,rejected:14,walked:18,broken:24,dropped:10,criticized:12,competing:12};
// Kade's hello, first-release and ignored lines are era-aware dialogue events in voice.js.
const KADE={
  ask:'Real talk. You\'re getting crowds now. Let me open your next show? Just one. I\'m ready.',
  yes:'For real?? You won\'t regret it. Day ones!',
  no:'Cool. I see how it is.',
  opened:'That crowd was crazy. Thank you. I won\'t forget it.'
};

const you=s=>s.build.name.trim()||'THE UNKNOWN';
const fill=(t,s,outlet)=>t.replaceAll('{you}',you(s)).replaceAll('{outlet}',outlet??'the radio');
const pick=(list,random)=>list[Math.floor(random()*list.length)];

// ---------- state ----------
// Creates the cast and your day one on a new career, or on an older save the first time it loads.
export function ensure(state){
  if(state.rivals){state.rivals.endings??=[];state.rivals.feuds??=[];state.rivals.songs??=[];return state.rivals;}
  const R=state.rivals={cast:{},rel:{},news:[],messages:[],endings:[],feuds:[],songs:[]};
  for(const r of CAST)R.cast[r.id]={fans:r.fans,releases:0};
  const kade=relation(state,DAY_ONE);kade.status='friend';kade.mutual=80;kade.flags={};
  message(state,DAY_ONE,V.say(state,'kade_hello',{speaker:DAY_ONE}));
  return R;
}
// Your relationship with a rival, created when they first matter to you.
export function relation(state,id){
  const R=state.rivals;
  return R.rel[id]??={status:'rival',intensity:0,attention:0,mutual:35,swing:0,history:[],pending:null,awaiting:null,touched:null,seen:true,since:state.month};
}
// A rival's personality can shift: toward you (rel), or from what happens to them in the industry (cast).
const personality=(state,id)=>PERSONALITIES[state.rivals.rel[id]?.personality??state.rivals.cast[id]?.personality??rival(id).personality];
export function history(state,id,who,text){const rel=relation(state,id);rel.history.unshift({month:state.month,who,text});rel.history.length=Math.min(rel.history.length,12);}
export function news(state,text,meta=null){state.rivals.news.unshift({month:state.month,text,...(meta??{})});state.rivals.news.length=Math.min(state.rivals.news.length,30);}
export function message(state,from,text,choice=null){state.rivals.messages.unshift({from,month:state.month,text,unread:true,choice});state.rivals.messages.length=Math.min(state.rivals.messages.length,20);}
export function change(rel,d){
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
    level:lv.n,levelLabel:rel.status==='friend'?'Day one':rel.status==='mentor'?'Mentor':rel.status==='artist'?'Your artist':rel.status==='settled'?rel.ending.label:lv.label,status:rel.status,
    labelName:state.rivals.cast[id]?.imprint?state.imprint?.name??null:state.rivals.cast[id]?.label?labelInfo(state.rivals.cast[id].label).short:null,labelmate:!!state.deal&&state.rivals.cast[id]?.label===state.deal.label,
    rounds:(rel.rounds??[]).slice(-3).reverse(),record:{you:(rel.rounds??[]).filter(x=>x.winner==='you').length,them:(rel.rounds??[]).filter(x=>x.winner==='them').length},
    incoming:rel.incoming??null,open:rel.open??null,canBattle:battleBlocked(state,id)===null,feud:feudWith(state,id),ending:rel.ending??null,canDiss:canTarget(state,id),overall:overall(r),fans:state.rivals.cast[id].fans,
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
  return CAST.filter(r=>!state.rivals.rel[r.id]).map(r=>({id:r.id,name:r.name,archetype:r.archetype,blurb:r.blurb,portraits:r.portraits,overall:overall(r),fans:state.rivals.cast[r.id].fans,
    personality:personality(state,r.id).label,feud:feudWith(state,r.id),labelName:state.rivals.cast[r.id]?.label?labelInfo(state.rivals.cast[r.id].label).short:null}));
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
export function goAt(state,id,kind,text,outlet){
  const rel=relation(state,id),r=rival(id);
  if(rel.status==='artist')return;   // signed to your label: they keep it in-house
  if(rel.status==='settled')rel.status='rival';   // it's back on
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
  if(p.kind==='diss'){
    if(hostId==='danny')return `${r.name} just dropped "${p.title}", and it's about YOU. The phones are melting. What do you say?`;
    if(hostId==='ray')return `${r.name} put out "${p.title}", and it's aimed at you. Now, I always say answer a record with a record. But talk to me.`;
    return `${r.name} dropped "${p.title}", a diss track aimed at you. Have you heard it? What's your response?`;
  }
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
  if(rel.incoming)rel.incoming.addressed=true;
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
  if(rel.status==='friend'||rel.status==='mentor'||rel.status==='artist')return 'Already cool';
  if(rel.status==='settled')return 'Already settled';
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
  if(ok){change(rel,{intensity:-20,mutual:8});rel.pending=null;history(state,id,'them',r.peace);addLog(state,`You called ${r.name}. They picked up: "${r.peace}"`,'good');
    if(rel.rounds?.length&&rel.intensity<15)checkEnding(state,id,'reconciled');}
  else{change(rel,{intensity:3,mutual:-5});history(state,id,'them',V.inYear(state,'Left you on read.','Never called you back.'));addLog(state,`You reached out to ${r.name}. ${V.inYear(state,'Left on read.','No call back.')}`,'bad');}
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
  if(first&&!rel.flags.release){rel.flags.release=true;message(state,DAY_ONE,V.say(state,'kade_release',{speaker:DAY_ONE,vars:{song:first.title}}));}
  const asked=state.rivals.messages.find(m=>m.choice==='ask');
  if(!asked&&state.fans>=3000&&state.rivals.cast[DAY_ONE].fans<state.fans/5)message(state,DAY_ONE,KADE.ask,'ask');
  else if(asked&&!asked.answered&&state.month-asked.month>=2){asked.answered='ignored';letDown(state,V.say(state,'kade_ignored',{speaker:DAY_ONE,emotion:'hurt'}));}
}

// ---------- the month ----------
// Their careers move, they answer you, they read what you said, and old beef cools.
// The rivals' week: their fans grow a little, and a drop planned for this month comes out on its week.
export function weekly(state,random=Math.random){
  ensure(state);const R=state.rivals,w=state.week??0;
  for(const r of CAST){
    const c=R.cast[r.id],rel=R.rel[r.id];if(!c)continue;
    // Their own career: steady growth, more while people are watching the beef. A quarter of a month's each week.
    // On your label, their month is counted there (imprint.js), once.
    if(!c.imprint)c.fans=round(c.fans*(1+(r.growth*(.5+random())+(rel?.attention??0)/2000)/4));
    c.nextDrop??=state.month+gapTo(r.releaseChance,random);
    c.dropWeek??=Math.floor(random()*4);
    if(state.month>c.nextDrop||state.month===c.nextDrop&&w>=c.dropWeek)drop(state,r,c,rel,random);
  }
}
// ---------- rival songs (section 16G) ----------
// Every drop is a real song: a title that stays the same, a cover from covers/art.webp, critics from the rival's
// ratings and plays from their fans, so you and the cast sit in the same charts. Seeded, so the game's dice are untouched.
const WORDS=['Concrete','Midnight','Crown','Paper','Ghost','Gold','Static','Corner','Empire','Neon','Smoke','River','Steel','Velvet','Signal','Halo','Brick','Echo'];
const NOUNS=['Season','Dreams','Talk','Tape','Rules','Hours','Weather','Letters','Money','Sermon','Lights','Ritual','Motion','Theory','Avenue','Witness'];
export function songTitle(id,n){const r=V.seeded(`release:${id}:${n}`);return `${WORDS[Math.floor(r()*WORDS.length)]} ${NOUNS[Math.floor(r()*NOUNS.length)]}`;}
export const SONG_KEEP=48;
// Saint makes albums; the others put out an album every fourth release.
export const dropKind=(id,n)=>id==='saint'||n%4===0?'album':'single';
function addSong(state,r,c){
  const n=c.releases,kind=dropKind(r.id,n),sr=V.seeded(`song:${r.id}:${n}`);
  const song={id:`${r.id}:${n}`,by:r.id,n,title:songTitle(r.id,n),kind,month:state.month,week:weekIndex(state),
    critic:round(clamp(overall(r)-8+sr()*16,30,98)),launch:round(c.fans*(.55+.3*sr())*(kind==='album'?1.6:1)),cover:Math.floor(sr()*16)};
  const actorRegion=r.region??Music.artistRegion(state,r.id)??state.build.scene,preferences=Music.npcPreferences(state,{artistId:r.id,region:actorRegion,personality:r.personality});
  const plan=Art.npcPlan(state,r,n),genres=Art.npcGenres(state,r,[...new Set(preferences.slice(0,4).map(p=>p.style))]);song.musicIntent={genre:preferences[0].genre};song.region=actorRegion;
  Production.npcRelease(state,song,{artistId:r.id,fans:c.fans,preferredGenres:genres});
  attachAssistedLyrics(state,song,{artistId:r.id,attributes:r.ratings,personality:r.personality,npc:true,genre:song.beat?.genre,region:actorRegion});
  // The same engines as your records: a direction, a profile, a sound, and for an album, how it holds together.
  song.type=plan.type;song.direction=plan.direction;Art.npcCritics(state,song,r);Art.npcReleased(state,song,r);
  const reception=Music.onRelease(state,song,{artistId:r.id,artistName:r.name,actorRegion,actorAttributes:r.ratings,npc:true});song.launch=round(song.launch*reception.commercialMultiplier);
  const list=(state.rivals.songs??=[]);list.unshift(song);if(list.length>SONG_KEEP)list.length=SONG_KEEP;
  return song;
}
// A rival's release, and the next one planned (release.js shows them to you).
function drop(state,r,c,rel,random){
  c.nextDrop=state.month+1+gapTo(r.releaseChance,random);c.dropWeek=Math.floor(random()*4);
  c.releases++;const song=addSong(state,r,c);news(state,`${r.name} dropped a new ${song.kind}, "${song.title}".`,{by:r.id,kind:'drop',title:song.title});
  // Crash picks a fight right before he drops.
  if(r.id==='crash'&&(state.fans>=1500||state.hype>=35)&&(!rel||rel.intensity<50)&&random()<.5)
    goAt(state,r.id,'publicity',fill(r.lines.publicity,state),null);
}
export function monthly(state,random=Math.random){
  ensure(state);const R=state.rivals;
  // Answers to what you said about them last time.
  for(const [id,rel] of Object.entries(R.rel)){
    const a=rel.awaiting;if(!a)continue;
    rel.awaiting=null;answerBack(state,id,a,random);
  }
  readSparks(state,random);
  dissMonth(state,random);
  battleMonth(state,random);
  industryMonth(state,random);
  kadeMonth(state,random);
  for(const r of CAST){
    const c=R.cast[r.id],rel=R.rel[r.id],p=personality(state,r.id);
    // Fan growth and drops happen week by week (weekly, below).
    c.nextDrop??=state.month+gapTo(r.releaseChance,random);
    // Some rivals keep it going without being asked.
    if(rel&&rel.status==='rival'&&rel.intensity>=10&&!rel.pending&&rel.touched!==state.month&&random()<p.callout)
      goAt(state,r.id,'fire',fill(V.choose(state,r.fire,random,r.fire[0]),state),null);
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
  if(a.move==='confront'){if(random()<p.hits)back(V.choose(state,r.fire,random,r.fire[0]));else{news(state,`${r.name} hasn't said a word. Somehow that's louder.`);rel.seen=false;}}
  else if(a.move==='diplomatic'){if(random()<p.accept*(a.success?1:.5))calm(r.peace);else if(random()<p.hits)back(`Now they want peace? Funny how that works.`);}
  else if(a.move==='challenge'){const said=V.inYear(state,...[r.battle].flat());
    if(r.battles){rel.battle='accepted';rel.battleMonth=state.month;change(rel,{mutual:8});rel.seen=false;history(state,id,'them',said);addLog(state,`${r.name} accepted your challenge: "${said}"`,'good');}
    else{rel.battle='ducked';change(rel,{swing:6,intensity:-4});rel.seen=false;history(state,id,'them',said);addLog(state,`${r.name} ducked your challenge: "${said}"`,'good');}
  }
  else if(a.move==='dismiss'){if(p===PERSONALITIES.grudge||p===PERSONALITIES.instigator){if(random()<p.hits)back(V.choose(state,r.fire,random,r.fire[0]));}}
}

function gapTo(chance,random){return Math.floor(Math.log(1-random()*.999)/Math.log(1-chance));}
// ---------- diss tracks ----------
// How you go at them. Each strategy writes against two attributes and changes what a win or a loss does.
export const STRATEGIES={
  lyrical:{label:'Lyrical destruction',recipe:{lyricism:.5,wordplay:.5},blurb:'Bars so dense they need a second listen. Wins respect.',respect:1.4},
  catchy:{label:'Catchy public humiliation',recipe:{hitmaking:.5,flow:.5},blurb:'A hook the whole city sings at them. Wins streams.',streams:1.8},
  personal:{label:'Personal storytelling',recipe:{storytelling:.5,delivery:.5},blurb:'Their secrets, told well. Hits hardest, burns bridges.',sting:1.6,mutual:-10},
  technical:{label:'Technical superiority',recipe:{technical:.5,lyricism:.5},blurb:'Patterns they can\'t follow. Wins respect.',respect:1.2},
  unconventional:{label:'Unconventional response',recipe:{creativity:.5,versatility:.5},blurb:'Something nobody expects. Could land anywhere.',variance:.22},
  // From the design: performed, not recorded. It arrives with freestyle battles.
  live:{label:'Live freestyle response',recipe:{freestyle:.5,stage:.5},blurb:'Answer it on stage at the Underground, off the top. Nothing to record.',live:true}
};
// How a rivalry can end. legacy: points on the respect pillar of your legacy.
export const ENDINGS={
  legendary:{label:'Legendary rivalry',legacy:6,tone:'good',text:n=>`No clear winner, but you and ${n} made history. People will argue about it for years.`},
  lyrical:{label:'Lyrical victory',legacy:4,tone:'good',text:n=>`The city has spoken: you won the war with ${n} on the mic.`},
  respect:{label:'Mutual respect',legacy:3,tone:'good',text:n=>`You and ${n} came out of it respecting each other.`},
  reconciled:{label:'Reconciliation',legacy:2,tone:'good',text:n=>`You and ${n} squashed it. The city is a little disappointed.`},
  commercial:{label:'Commercial victory',legacy:2,tone:'good',text:n=>`Your career simply outgrew ${n}. The beef didn't survive the numbers.`},
  faded:{label:'Faded out',legacy:0,tone:'info',text:n=>`Nobody talks about you and ${n} anymore. It just stopped mattering.`},
  defeat:{label:'Defeat',legacy:-4,tone:'bad',text:n=>`${n} won. The city decided, and it wasn't close.`}
};
const DISS_TITLE=['Open Letter to','Dear','Eulogy for','Receipts for','Memo to','Notes on'];
export const canTarget=(state,id)=>!!rival(id)&&!rival(id).arrives&&!['friend','artist'].includes(state.rivals?.rel[id]?.status);
export function targets(state){return CAST.filter(r=>canTarget(state,r.id)).map(r=>({id:r.id,name:r.name,portraits:r.portraits,
  level:state.rivals.rel[r.id]?level(state.rivals.rel[r.id]).label:'No beef yet',incoming:!!state.rivals.rel[r.id]?.incoming,intensity:state.rivals.rel[r.id]?.intensity??0}));}
// The best target to suggest: someone who just dissed you, then the hottest beef.
export function suggestedTarget(state){const t=targets(state);return (t.find(x=>x.incoming)??[...t].sort((a,b)=>b.intensity-a.intensity)[0])?.id??null;}
const recipeSkill=(ratings,recipe)=>Object.entries(recipe).reduce((n,[id,w])=>n+w*skill(ratings[id]),0);
// A rival's strongest way to answer you.
export function rivalStrategy(id){const r=rival(id);return Object.entries(STRATEGIES).filter(([,s])=>!s.live).sort((a,b)=>recipeSkill(r.ratings,b[1].recipe)-recipeSkill(r.ratings,a[1].recipe))[0][0];}
// Things worth knowing before you write: timing and size.
export function dissAdvice(state,id){
  const rel=state.rivals.rel[id],r=rival(id),theirs=state.rivals.cast[id].fans,notes=[];
  if(rel?.incoming){const age=state.month-rel.incoming.month;notes.push(age<=1?`${r.name}'s "${rel.incoming.title}" is fresh. Answer fast and the timing counts for you.`:`${r.name}'s "${rel.incoming.title}" has been out ${age} months. Answer soon or it goes stale.`);}
  else if(!rel||rel.intensity<10)notes.push(`Nobody's beefing yet. A diss starts it, on your terms.`);
  if(theirs>state.fans*50)notes.push(`${r.name} has ${Math.round(theirs/Math.max(100,state.fans))}× your fans. They may never even hear it.`);
  else if(state.fans>theirs*3)notes.push(`You're much bigger than ${r.name}. Lose this one and it's a national embarrassment.`);
  notes.push(`${r.name} is strongest at ${STRATEGIES[rivalStrategy(id)].label.toLowerCase()}.`);
  return notes;
}
// Write it: one action, rolled against the strategy.
export function writeDiss(state,id,strategy,random=Math.random){
  const st=STRATEGIES[strategy];if(!st||st.live)throw new Error(st?'A live response is performed, not written':'Pick a strategy');
  if(!canTarget(state,id))throw new Error('Pick a target');
  spend(state,'write');
  const r=rival(id),song=draft(state,'diss',st.recipe,random,{variance:st.variance,target:id,strategy,title:`${DISS_TITLE[Math.floor(random()*DISS_TITLE.length)]} ${r.name.split(' ').at(-1)}`});
  addLog(state,`Wrote "${song.title}", a diss aimed at ${r.name}. ${song.pen>.75?'This one is going to hurt.':song.pen>.5?'It\'s got teeth.':'It needs more venom.'}`,song.pen>.75?'good':'info');
  return song;
}
// How good a diss is to the public: the song, the artist's credibility, and how fast it came.
const credibility=n=>(n-50)*.2;
// Release it. Their answer, or their silence, comes at the end of the month.
export function releaseDiss(state,songId,random=Math.random){
  const song=release(state,songId,random);if(song.type!=='diss')return song;
  ensure(state);const id=song.target,r=rival(id),rel=relation(state,id),st=STRATEGIES[song.strategy];
  if(rel.status==='settled')rel.status='rival';
  // The rival's audience comes to hear it.
  const curious=round(state.rivals.cast[id].fans*.03*seen(state,id)*(song.quality/70)**2*(st.streams??1));
  song.discoveryStreams+=curious;song.monthlyStreams+=curious;
  let timing=0;
  if(rel.incoming){const age=state.month-rel.incoming.month;timing=age<=1?8:age<=2?3:-6;}
  song.diss={score:round(song.quality+credibility(state.respect)+timing),timing};
  // Rumours from the notebook hit, unless they have receipts.
  if(song.fabricated&&random()<1-.7**song.fabricated){
    song.diss.score-=6*song.fabricated;song.diss.caught=true;changeRespect(state,-(1+2*song.fabricated));
    addLog(state,`${r.name} came with receipts: the rumours on "${song.title}" weren't true.`,'bad');news(state,`${r.name} fact-checked ${you(state)}'s "${song.title}" on air.`);
  }
  change(rel,{intensity:12*(st.sting??1),attention:20,mutual:st.mutual??-4});
  rel.touched=state.month;rel.seen=true;
  history(state,id,'you',`Released "${song.title}" (${st.label.toLowerCase()}).`);
  // Answering their diss settles that round now. Otherwise this one waits for theirs.
  if(rel.incoming){const inc=rel.incoming;rel.incoming=null;rel.pending=null;round_(state,id,{by:'them',title:inc.title,theirs:inc.score,yours:song.diss.score,yourTitle:song.title,strategy:song.strategy},random);}
  else rel.open={month:state.month,songId:song.id,title:song.title,score:song.diss.score,strategy:song.strategy};
  return song;
}
// How likely a rival is to hear you at all, 0–1.
function seen(state,id){const theirs=state.rivals.cast[id].fans;return clamp((state.fans+state.hype*100+500)/(theirs*.05),.02,1);}
// Score a round: the songs, then who the public already likes. Applies the result and returns it.
function round_(state,id,{by,title,theirs,yours,yourTitle,strategy,label=null,reach=1},random){
  const rel=state.rivals.rel[id],r=rival(id),st=STRATEGIES[strategy]??{};
  const size=clamp(6*Math.log10((state.fans+100)/(state.rivals.cast[id].fans+100)),-10,10);
  const margin=yours+size-theirs+(random()-.5)*18;
  const winner=margin>=0?'you':'them',m=Math.abs(margin);
  const swing=clamp(4+m*.3,4,15)*(winner==='you'?1:-1)*reach;
  change(rel,{swing,intensity:10,attention:25});
  // Losing to someone much smaller is a national embarrassment.
  const embarrassing=winner==='them'&&state.fans>state.rivals.cast[id].fans*3;
  const respect=winner==='you'?clamp(1.5+m/10,1.5,5)*(st.respect??1):-clamp(1.5+m/10,1.5,5)-(embarrassing?6:0);
  changeRespect(state,respect);state.hype=clamp(state.hype+(winner==='you'?8:4),0,100);
  if(r.personality==='purist'&&winner==='you')change(rel,{mutual:6});
  const prize=round(Math.min(state.rivals.cast[id].fans,state.fans+1000)*.02*Math.min(3,m/10+.5));
  if(winner==='you'){state.fans+=prize;state.rivals.cast[id].fans=Math.max(0,state.rivals.cast[id].fans-round(prize/2));}
  else{state.rivals.cast[id].fans+=prize;state.fans=Math.max(0,state.fans-round(prize/3));}
  const n=(rel.rounds??=[]).length+1;
  rel.rounds.push({month:state.month,by,title,yourTitle,yours:round(yours),theirs:round(theirs),winner});
  rel.lastRound=state.month;rel.seen=false;rel.touched=state.month;
  const verdict=winner==='you'?(m>15?`it wasn't close. ${r.name} got bodied`:`the city gives it to you`):(m>15?`${r.name} cooked you`:`the city gives it to ${r.name}`);
  addLog(state,`Round ${n} with ${r.name} (${label??`"${yourTitle}" vs "${title}"`}): ${verdict}.${embarrassing?' Losing to someone that much smaller is a national embarrassment.':''}`,winner==='you'?'good':'bad');
  news(state,`${winner==='you'?you(state):r.name} took round ${n} of ${you(state)} vs ${r.name}.`);
  return {winner,margin:round(margin),embarrassing};
}
// A rival's diss: written and recorded like yours, from their own ratings on their best strategy, plus the
// production an established artist can pay for. Your bedroom demos don't get that.
const RECORDING={flow:.35,delivery:.35,technical:.3};
export function production(fans){return clamp(4*Math.log10(Math.max(1,fans)/1000),0,12);}
function rivalDiss(state,id,random){
  const r=rival(id),strategy=rivalStrategy(id);
  const quality=clamp(100*(.6*recipeSkill(r.ratings,STRATEGIES[strategy].recipe)+.4*recipeSkill(r.ratings,RECORDING))+production(state.rivals.cast[id].fans)+(random()-.5)*14,20,99);
  return {title:r.disses[Math.floor(random()*r.disses.length)],strategy,score:round(quality+credibility(r.respect))};
}
// End of month: rivals answer your disses, drop their own, and rivalries that have run their course end.
function dissMonth(state,random){
  for(const [id,rel] of Object.entries(state.rivals.rel)){
    const r=rival(id);if(!r||r.arrives)continue;
    const p=personality(state,id);
    // Your diss is out. Do they answer?
    if(rel.open){
      const open=rel.open;rel.open=null;
      if(random()>seen(state,id)){
        // It never reached them.
        if(open.score>=70)changeRespect(state,1);
        rel.rounds??=[];history(state,id,'them','Never heard it.');
        addLog(state,`${r.name} never even heard "${open.title}". ${open.score>=70?'The few who did respect the nerve.':'Maybe next time.'}`,'info');
      }else if(random()<Math.max(p.hits,.25)){
        const answer=rivalDiss(state,id,random);
        history(state,id,'them',`Answered with "${answer.title}".`);
        addLog(state,`${r.name} answered "${open.title}" with "${answer.title}".`,'bad');
        round_(state,id,{by:'you',title:answer.title,theirs:answer.score,yours:open.score,yourTitle:open.title,strategy:open.strategy},random);
      }else{
        // Heard it and said nothing: the round is yours, by a little.
        rel.rounds??=[];rel.rounds.push({month:state.month,by:'you',title:null,yourTitle:open.title,yours:open.score,theirs:null,winner:'you'});
        change(rel,{swing:5});changeRespect(state,1.5);rel.lastRound=state.month;rel.seen=false;
        history(state,id,'them',`No answer to "${open.title}".`);
        addLog(state,`${r.name} hasn't answered "${open.title}". The streets are calling it a win.`,'good');
      }
    }
    // Their diss went unanswered too long: the round is theirs.
    if(rel.incoming&&state.month-rel.incoming.month>=2){
      const inc=rel.incoming;rel.incoming=null;
      (rel.rounds??=[]).push({month:state.month,by:'them',title:inc.title,yourTitle:null,yours:null,theirs:inc.score,winner:'them'});
      change(rel,{swing:inc.addressed?-3:-7});changeRespect(state,inc.addressed?-1:-2.5);rel.lastRound=state.month;
      addLog(state,`You never answered "${inc.title}". ${inc.addressed?'Talking about it on the radio only goes so far.':'The city gives the round to '+r.name+'.'}`,'bad');
    }
    // A hot beef gets a diss from their side, unless they've already won the public: nobody gains from punching down.
    if(rel.status==='rival'&&!rel.open&&!rel.incoming&&rel.intensity>=50&&rel.touched!==state.month&&opinion(state,id)>25&&random()<.08+p.hits*.15){
      const d=rivalDiss(state,id,random);
      rel.incoming={month:state.month,...d};
      goAt(state,id,'diss',`Dropped "${d.title}", a diss track aimed at you.`,null);
      rel.pending.title=d.title;
      news(state,`${r.name} dropped "${d.title}". It's about ${you(state)}.`,{by:r.id,kind:'diss',title:d.title});
    }
    rel.peak=Math.max(rel.peak??0,rel.intensity);
    if(rel.status==='rival')checkEnding(state,id);
  }
}
// Has this rivalry run its course? Only after at least one round.
function checkEnding(state,id,forced=null){
  const rel=state.rivals.rel[id],rounds=rel.rounds??[];if(!rounds.length&&!forced)return null;
  const yours=rounds.filter(x=>x.winner==='you').length,theirs=rounds.length-yours,quiet=state.month-(rel.lastRound??0),op=opinion(state,id);
  const kind=forced??(
    rounds.length>=6&&yours>=2&&theirs>=2&&(rel.peak??0)>=90&&rel.intensity<40?'legendary':
    quiet>=2&&rel.mutual>=70&&rel.intensity<25?'respect':
    quiet>=3&&yours-theirs>=2&&op>=65?'lyrical':
    quiet>=3&&theirs-yours>=2&&op<=35?'defeat':
    quiet>=3&&state.fans>=state.rivals.cast[id].fans*3&&yours>=theirs?'commercial':
    quiet>=6&&rel.intensity<10&&rel.attention<5?'faded':null);
  if(!kind)return null;
  const r=rival(id),e=ENDINGS[kind];
  const entry={id,name:r.name,kind,label:e.label,legacy:e.legacy,month:state.month,record:`${yours}–${theirs}`};
  state.rivals.endings.push(entry);
  rel.status='settled';rel.ending=entry;rel.rounds=[];rel.open=null;rel.incoming=null;rel.pending=null;rel.seen=false;
  history(state,id,'news',`${e.label}. ${e.text(r.name)}`);
  addLog(state,`${e.label}: ${e.text(r.name)}`,e.tone);news(state,`${you(state)} vs ${r.name}: ${e.label.toLowerCase()}.`);
  return entry;
}

// ---------- freestyle battles ----------
// Where a battle can happen. on air reaches more people and amplifies the result.
export const BATTLE_VENUES={
  underground:{label:'the Underground',line:'BATTLE AT THE UNDERGROUND',reach:1},
  onair:{label:'The Corner, live on WLAB 89.3',line:'LIVE ON WLAB 89.3 · THE CORNER',reach:1.6,outlet:'corner'}
};
// Why you can't battle this rival right now, or null.
export function battleBlocked(state,id){
  const rel=state.rivals?.rel[id];
  if(!rel||!['accepted','offered'].includes(rel.battle))return 'No battle on the table';
  return null;
}
// How a rival performs: their Freestyle sets how cleanly they ride the beat, the same recipe as yours scores the rest.
export function rivalPerformance(id,random=Math.random){
  const r=rival(id),acc=clamp(.55+.4*skill(r.ratings.freestyle)+(random()-.5)*.2,0,1);
  const rated=Object.entries(FREESTYLE_RECIPE).reduce((n,[a,w])=>n+w*skill(r.ratings[a]),0);
  const performance=PLAY_WEIGHT*acc+RATING_WEIGHT*rated;
  return {performance,grade:GRADES.find(g=>performance>=g.min).grade};
}
// Step onto the stage: one action, like a show. kind 'battle' (head to head) or 'live' (a live diss, the sixth strategy).
export function startBattle(state,id,venue='underground',kind='battle'){
  if(!BATTLE_VENUES[venue])throw new Error('Unknown venue');
  if(kind==='battle'){const why=battleBlocked(state,id);if(why)throw new Error(why);}
  else if(!canTarget(state,id))throw new Error('Pick a target');
  spend(state,'perform');
  state.pendingBattle={rival:id,venue,kind,month:state.month};
  return state.pendingBattle;
}
const gradeRank=g=>GRADES.findIndex(x=>x.grade===g);
// Your verse is in. Score it against theirs, or for a live diss, put it out as a round.
export function finishBattle(state,result,random=Math.random){
  const b=state.pendingBattle;if(!b)throw new Error('No battle in progress');
  state.pendingBattle=null;ensure(state);
  const id=b.rival,r=rival(id),rel=relation(state,id),v=BATTLE_VENUES[b.venue];
  if(rel.status==='settled')rel.status='rival';
  state.stats.battles=(state.stats.battles??0)+1;
  if(!state.stats.bestGrade||gradeRank(result.grade)<gradeRank(state.stats.bestGrade))state.stats.bestGrade=result.grade;
  state.hype=clamp(state.hype+result.hype*.5*v.reach,0,100);
  const yours=round(result.performance*100+credibility(state.respect));
  if(b.kind==='live'){
    // A live diss: like releasing one, but off the top.
    let timing=0;if(rel.incoming){const age=state.month-rel.incoming.month;timing=age<=1?8:age<=2?3:-6;}
    change(rel,{intensity:12,attention:20,mutual:-4});rel.touched=state.month;
    history(state,id,'you',`Went at ${r.name} live at ${v.label}. Grade ${result.grade}.`);
    let verdict=null;
    if(rel.incoming){const inc=rel.incoming;rel.incoming=null;rel.pending=null;verdict=round_(state,id,{by:'them',title:inc.title,theirs:inc.score,yours:yours+timing,yourTitle:'a live response',strategy:'live'},random);}
    else rel.open={month:state.month,title:`a live response at ${v.label}`,score:yours+timing,strategy:'live'};
    addLog(state,`You went at ${r.name} live at ${v.label}. Grade ${result.grade}.`,gradeRank(result.grade)<=1?'good':'info');
    return {kind:'live',id,name:r.name,venue:v.label,grade:result.grade,verdict};
  }
  const them=rivalPerformance(id,random);
  rel.battle=null;rel.pending=null;
  history(state,id,'news',`Battled at ${v.label}: you ${result.grade}, ${r.name} ${them.grade}.`);
  const out=round_(state,id,{by:'battle',title:`${r.name}'s verse`,theirs:round(them.performance*100+credibility(r.respect)),yours,yourTitle:'your verse',strategy:'live',label:`battle at ${v.label}`,reach:v.reach},random);
  const line=out.winner==='you'?(r.lost??'Respect.'):(r.won??'Better luck next time.');
  history(state,id,'them',line);
  Img.onBattle(state,out.winner==='you',r.name);Auth.onBattle(state,out.winner==='you',r.name);Scandal.onBattle(state,id,out.winner==='you');
  if(r.battles&&out.winner==='you')change(relation(state,id),{mutual:8});   // battlers respect whoever beats them
  // The rival's verse is simulated; both competitors share the activity's one selected backing track.
  const instrumentalId=b.instrumentalId??result.instrumentalId??null;
  return {kind:'battle',id,name:r.name,venue:v.label,grade:result.grade,performance:result.performance,theirGrade:them.grade,theirPerformance:them.performance,...out,line,
    instrumentalId,yourInstrumentalId:instrumentalId,theirInstrumentalId:instrumentalId};
}
// Leaving the stage early: the crowd saw you run.
export function forfeitBattle(state){
  const b=state.pendingBattle;if(!b)return;state.pendingBattle=null;if(b.kind==='battle')Scandal.onBattle(state,b.rival,false);
  const r=rival(b.rival),rel=relation(state,b.rival);
  changeRespect(state,-4);change(rel,{swing:-10});
  if(b.kind==='battle'){rel.battle=null;(rel.rounds??=[]).push({month:state.month,by:'battle',title:`${r.name}'s verse`,yourTitle:null,yours:null,theirs:null,winner:'them'});rel.lastRound=state.month;}
  history(state,b.rival,'you','Walked off before the beat dropped.');
  addLog(state,`You walked off stage before your battle with ${r.name}. The crowd won't forget it.`,'bad');
}
// They challenged you: accept to put it on the calendar, or decline and take the hit.
export function declineBattle(state,id){
  const rel=state.rivals.rel[id];if(rel?.battle!=='offered')throw new Error('No challenge to decline');
  rel.battle=null;changeRespect(state,-2);change(rel,{swing:-5});
  history(state,id,'you','Declined the battle.');addLog(state,`You turned down ${rival(id).name}'s battle challenge. People noticed.`,'bad');
}
// Battlers throw down challenges of their own; an offer nobody takes up goes stale.
function battleMonth(state,random){
  for(const r of CAST){
    const rel=state.rivals.rel[r.id];if(!rel||!r.battles)continue;
    if(rel.battle==='offered'&&state.month-(rel.battleMonth??state.month)>=2){
      rel.battle=null;changeRespect(state,-2);change(rel,{swing:-5});history(state,r.id,'you','Never answered the challenge.');
      addLog(state,`${r.name}'s challenge went unanswered. Around here, that counts as ducking.`,'bad');continue;}
    if(rel.status==='rival'&&!rel.battle&&rel.intensity>=25&&r.offer!==undefined&&random()<r.challenges){
      rel.battle='offered';rel.battleMonth=state.month;rel.seen=false;rel.touched=state.month;
      history(state,r.id,'them',r.offer);addLog(state,`${r.name} challenged you to a battle: "${r.offer}"`,'bad');
    }
  }
}

// ---------- the living industry ----------
// Rivals beef with each other too. tension: how likely a pair is to start something in a given month.
// lines: what the first one says to start it. {a} and {b} are their names.
export const PAIRS=[
  {a:'saint',b:'rico-v',tension:.06,line:'{a} on {b}: "Writing jingles isn\'t writing songs."'},
  {a:'crash',b:'saint',tension:.05,line:'{a} on {b}: "Nobody under forty has finished one of his albums."'},
  {a:'nyx',b:'crash',tension:.05,line:'{a} on {b}: "Put him in a cypher and watch him call his manager."'},
  {a:'king-dre',b:'rico-v',tension:.04,line:'{a} on {b}: "I was independent when he was still asking permission."'},
  {a:'crash',b:'rico-v',tension:.04,line:'{a} on {b}: "Rico V makes music for dentist offices."'},
  {a:'nyx',b:'king-dre',tension:.03,line:'{a} on {b}: "Eleven years and never stepped in a battle ring. Interesting."'},
  {a:'crash',b:'king-dre',tension:.03,line:'{a} on {b}: "King of what, exactly?"'}
];
// Things that happen in their careers, for the news feed.
const HEADLINES={
  'king-dre':['King Dre sold out a hometown show in minutes.','King Dre announced his twelfth independent album.','King Dre turned down another label deal. On the record.'],
  saint:['Saint turned down a radio interview. Said the questions were lazy.','Saint\'s new album is the best-reviewed record of the year so far.','Saint gave a lecture on rhyme schemes. It sold out.','Saint went three months without posting. Fans are worried.','Saint hasn\'t been seen at a show in three months. Fans are worried.'],
  'rico-v':['Rico V\'s single went platinum in three weeks.','Rico V signed a sneaker deal worth more than most careers.','Rico V is headlining a festival overseas.'],
  nyx:['Nyx\'s battle tape is the most copied tape in the city.','Nyx defended her battle league title. Still undefeated.','Nyx\'s battle against a veteran passed a million views.','Nyx says she\'s "bored" of the local league.'],
  crash:['Crash got thrown out of a club for starting a fight on stage.','Crash\'s latest stunt has the whole city talking.','Crash went viral again, this time for a stunt at a mall.','Crash got kicked off a live stream. His streams doubled.','Crash says he\'s "retiring". Again.'],
  'young-kade':['Young Kade\'s tape is getting passed around the block.','Young Kade dropped a freestyle video from the block.','Young Kade opened for a touring act downtown.','Young Kade\'s mixtape is getting passed around the city.']
};
const feudKey=(a,b)=>[a,b].sort().join('|');
const fill2=(t,a,b)=>t.replaceAll('{a}',rival(a).name).replaceAll('{b}',rival(b).name);
// Who this rival is at war with, as text, or null.
function feudWith(state,id){const f=feudOf(state,id);if(!f)return null;const o=f.a===id?f.b:f.a;return `Feuding with ${rival(o).name} (${f.score[id]}–${f.score[o]})`;}
export function feuds(state){return (state.rivals?.feuds??[]).filter(f=>!f.ending);}
export function feudOf(state,id){return feuds(state).find(f=>f.a===id||f.b===id)??null;}
// The hottest rival-against-rival beef the media wants your take on, if you haven't given it yet.
export function hotFeud(state){return feuds(state).filter(f=>f.intensity>=35&&!f.asked).sort((x,y)=>y.intensity-x.intensity)[0]??null;}
function startFeud(state,pair){
  const f={a:pair.a,b:pair.b,key:feudKey(pair.a,pair.b),intensity:45,score:{[pair.a]:0,[pair.b]:0},month:state.month,last:state.month,rounds:0,asked:false,ending:null};
  state.rivals.feuds.push(f);state.rivals.feuds=state.rivals.feuds.slice(-12);
  news(state,fill2(pair.line,pair.a,pair.b));
  return f;
}
// A round between two rivals: each side's diss, plus who the public already likes.
function feudRound(state,f,random){
  const da=rivalDiss(state,f.a,random),db=rivalDiss(state,f.b,random);
  const fa=state.rivals.cast[f.a].fans,fb=state.rivals.cast[f.b].fans;
  const backing=4*((f.support?.[f.a]??0)-(f.support?.[f.b]??0));
  const margin=da.score-db.score+clamp(4*Math.log10((fa+100)/(fb+100)),-8,8)+backing+(random()-.5)*14;
  const [w,l,title]=margin>=0?[f.a,f.b,da.title]:[f.b,f.a,db.title];
  f.score[w]++;f.rounds++;f.last=state.month;f.intensity=clamp(f.intensity+10*(1-f.intensity/120),0,100);
  const moved=round(Math.min(state.rivals.cast[w].fans,state.rivals.cast[l].fans)*.03);
  state.rivals.cast[w].fans+=moved;state.rivals.cast[l].fans=Math.max(0,state.rivals.cast[l].fans-round(moved/2));
  news(state,`${rival(w).name}'s "${title}" ${f.rounds===1?'fires the first shot at':'answers'} ${rival(l).name}. The city gives the round to ${rival(w).name}.`);
}
function endFeud(state,f,kind,winner=null){
  f.ending=kind;f.ended=state.month;
  const A=rival(f.a).name,B=rival(f.b).name;
  if(kind==='won'){const l=winner===f.a?f.b:f.a;
    news(state,`${rival(winner).name} won the war with ${rival(l).name}, ${f.score[winner]}–${f.score[l]}.`);
    // A loss that public changes some people.
    const p=personality(state,l);
    if([PERSONALITIES.purist,PERSONALITIES.strategist,PERSONALITIES.professional].includes(p)&&l!==DAY_ONE){state.rivals.cast[l].personality='grudge';news(state,`${rival(l).name} hasn't let the loss to ${rival(winner).name} go. People say they've changed.`);}
  }else if(kind==='squashed'){
    news(state,`${A} and ${B} squashed it${f.broker?`, and ${you(state)} brokered the peace`:''}.`);
    for(const id of [f.a,f.b])if(personality(state,id)===PERSONALITIES.grudge&&!state.rivals.rel[id]?.personality){state.rivals.cast[id].personality='professional';news(state,`${rival(id).name} seems calmer since making peace.`);}
  }else news(state,`Nobody talks about ${A} versus ${B} anymore.`);
}
function industryMonth(state,random){
  const R=state.rivals;
  // Ongoing feuds: another round, or they cool off and end.
  for(const f of feuds(state)){
    if(random()<.2+f.intensity/100*.6)feudRound(state,f,random);
    else f.intensity=clamp(f.intensity-6,0,100);
    f.intensity=clamp(f.intensity-3,0,100);   // every month takes a little heat out
    if(f.intensity<12||state.month-f.month>=18){
      const d=f.score[f.a]-f.score[f.b];
      endFeud(state,f,Math.abs(d)>=2?'won':f.score[f.a]&&f.score[f.b]?'squashed':'faded',d>0?f.a:f.b);
    }
  }
  // New feuds, at most two at a time, and never the same pair twice in a row.
  if(feuds(state).length<2)for(const pair of PAIRS){
    const busy=feudOf(state,pair.a)||feudOf(state,pair.b),recent=R.feuds.some(f=>f.key===feudKey(pair.a,pair.b)&&state.month-(f.ended??f.month)<12);
    if(!busy&&!recent&&random()<pair.tension){startFeud(state,pair);break;}
  }
  // What else happened around the city.
  for(const r of CAST)if(HEADLINES[r.id]&&random()<.06)news(state,V.choose(state,HEADLINES[r.id],random,HEADLINES[r.id][0]));
}
// Your take on their feud, from an interview. side: a rival's id, 'mediate' or 'out'.
export function takeSide(state,key,move,success,{audience=10000,outletName=null}={}){
  const f=feuds(state).find(x=>x.key===key);if(!f)return null;
  f.asked=true;
  if(move!=='out'&&move!=='mediate')f.sided={side:move,other:move===f.a?f.b:f.a,month:state.month};
  if(move==='out')return {move,key};
  if(move==='mediate'){
    if(success){f.intensity=clamp(f.intensity-25,0,100);for(const id of [f.a,f.b])change(relation(state,id),{mutual:5});
      if(f.intensity<15){f.broker=true;endFeud(state,f,'squashed');changeRespect(state,3);addLog(state,`You talked ${rival(f.a).name} and ${rival(f.b).name} down on ${outletName??'air'}. They squashed it.`,'good');}
      else addLog(state,`Your call for peace between ${rival(f.a).name} and ${rival(f.b).name} cooled things down.`,'good');}
    return {move,key,success};
  }
  // Picking a side: a friend in one, maybe a rival in the other.
  const side=move,other=side===f.a?f.b:f.a,attention=Math.min(20,audience/1000);
  change(relation(state,side),{mutual:success?12:5,attention});
  const o=relation(state,other);change(o,{mutual:success?-10:-6,intensity:success?12:8,attention});o.touched=state.month;
  if(o.status==='friend'&&other!==DAY_ONE)o.status='rival';
  if(success){f.support??={};f.support[side]=(f.support[side]??0)+1;}   // your voice counts for something in their next round
  history(state,side,'you',`Took ${rival(side).name}'s side against ${rival(other).name} on ${outletName??'air'}.`);
  history(state,other,'you',`Sided with ${rival(side).name} on ${outletName??'air'}.`);
  // The other side may answer it next month.
  o.awaiting={move:'confront',success,month:state.month};
  return {move,key,side,other,success};
}
// For the interview: names, the question and your answers.
export function feudNames(state,key){const [x,y]=key.split('|'),f=state.rivals.feuds.find(f=>f.key===key&&!f.ending)??{a:x,b:y};return {aId:f.a,bId:f.b,a:rival(f.a).name,b:rival(f.b).name};}
export function feudAsk(state,key,hostId){
  const n=feudNames(state,key),f=feuds(state).find(x=>x.key===key),score=f?` It's ${f.score[f.a]}–${f.score[f.b]} right now.`:'';
  if(hostId==='danny')return `${n.a} and ${n.b} are at WAR.${score} I need to know. Whose side are you on?`;
  if(hostId==='tasha')return `Okay, ${n.a} versus ${n.b}. The whole city is choosing sides, babe. Who are you riding with?`;
  if(hostId==='ray')return `${n.a} and ${n.b} have been going back and forth. This city has lost good people to beef. Where do you stand?`;
  return `Everybody's talking about ${n.a} versus ${n.b}. What's your take?`;
}
export function feudSay(state,key,move){
  const n=feudNames(state,key);
  return {a:`${n.a} is right, and everybody knows it. ${n.b} started something they can't finish.`,
    b:`I'm with ${n.b}. ${n.a} has been coasting on reputation for too long.`,
    mediate:`They're both great. They should be on a song together, not at each other's throats. Call me, both of you.`,
    out:`Not my beef. I've got my own music to worry about.`}[move];
}
// For the screens: each ongoing feud, both sides.
export function feudCards(state){
  return feuds(state).map(f=>({key:f.key,intensity:round(f.intensity),rounds:f.rounds,
    sides:[f.a,f.b].map(id=>({id,name:rival(id).name,portraits:rival(id).portraits,score:f.score[id],backed:f.support?.[id]??0}))}));
}
