// Interviews: outlets, hosts, questions and the attribute checks behind every answer.
// There is no single right answer. Each answer is an approach (tell a story, crack a joke, take a shot...) that
// rolls against your attributes, pleases or annoys the host, and shapes how the media sees you over time.
// Pure functions on the career state, like career.js. The interview in progress lives in state.pendingInterview.
import * as Dialogue from './dialogue.js';
import {spend,changeRespect,addLog} from './career.js';
import * as E from './era.js';
import {skill,rating} from './freestyle.js';
import * as R from './rivals.js';
import * as V from './voice.js';
import * as Press from './media.js';
import * as Fashion from './fashion.js';
import * as Img from './image.js';
import * as Scandal from './scandal.js';
import * as OnRecord from './onrecord.js';
import * as T from './tolerance.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const COOLDOWN_MONTHS=2;

// How the media sees you. Each answer leans one way; the top traits become your media image.
export const TRAITS={
  humble:'Humble',outspoken:'Outspoken',controversial:'Controversial',professional:'Professional',
  mysterious:'Mysterious',entertaining:'Entertaining',authentic:'Authentic'
};
// Ways to answer. checks: the attributes the answer rolls against. risk: how much the dice matter.
// win and lose: hype and respect before the host's and outlet's multipliers.
export const APPROACHES={
  story:{label:'Tell the real story',checks:{storytelling:.6,delivery:.4},trait:'authentic',risk:'normal',win:{hype:2,respect:3},lose:{hype:0,respect:-1}},
  craft:{label:'Break down the craft',checks:{lyricism:.5,technical:.5},trait:'authentic',risk:'normal',win:{hype:1,respect:4},lose:{hype:0,respect:-1}},
  vision:{label:'Talk about the vision',checks:{creativity:.7,versatility:.3},trait:'outspoken',risk:'normal',win:{hype:3,respect:2},lose:{hype:0,respect:-1}},
  credit:{label:'Give credit',checks:{delivery:.5,versatility:.5},trait:'humble',risk:'safe',win:{hype:1,respect:2},lose:{hype:0,respect:0}},
  witty:{label:'Crack a joke',checks:{wordplay:.7,delivery:.3},trait:'entertaining',risk:'normal',win:{hype:4,respect:1},lose:{hype:-1,respect:-1}},
  bold:{label:'Talk big',checks:{stage:.5,delivery:.5},trait:'outspoken',risk:'normal',win:{hype:4,respect:2},lose:{hype:1,respect:-2}},
  shots:{label:'Take a shot',checks:{wordplay:.5,stage:.5},trait:'controversial',risk:'risky',win:{hype:8,respect:1},lose:{hype:3,respect:-4}},
  deflect:{label:'Keep it close',checks:{business:.6,versatility:.4},trait:'mysterious',risk:'safe',win:{hype:1,respect:1},lose:{hype:-1,respect:0}},
  polished:{label:'Stay professional',checks:{business:.6,delivery:.4},trait:'professional',risk:'safe',win:{hype:1,respect:2},lose:{hype:0,respect:-1}},
  promote:{label:'Sell the song',checks:{hitmaking:.6,business:.4},trait:'professional',risk:'normal',win:{hype:3,respect:0},lose:{hype:-1,respect:0},promo:true},
  // Answers about a rival. What they do to the rivalry itself is in rivals.js (MOVES).
  confront:{label:'Confront them',checks:{lyricism:.6,wordplay:.4},trait:'controversial',risk:'normal',win:{hype:6,respect:2},lose:{hype:3,respect:-3}},
  diplomatic:{label:'Take the high road',checks:{business:.7,delivery:.3},trait:'professional',risk:'safe',win:{hype:1,respect:3},lose:{hype:-1,respect:0}},
  challenge:{label:'Challenge them',checks:{freestyle:.7,stage:.3},trait:'outspoken',risk:'normal',win:{hype:5,respect:2},lose:{hype:2,respect:-2}},
  // Someone else's beef: back one side, or try to end it.
  side:{label:'Pick a side',checks:{delivery:.5,stage:.5},trait:'outspoken',risk:'normal',win:{hype:4,respect:1},lose:{hype:2,respect:-2}},
  mediate:{label:'Play peacemaker',checks:{business:.5,storytelling:.5},trait:'humble',risk:'normal',win:{hype:1,respect:3},lose:{hype:0,respect:0}},
  dismiss:{label:'Brush it off',checks:{business:.6,versatility:.4},trait:'mysterious',risk:'normal',win:{hype:1,respect:1},lose:{hype:0,respect:-1}}
};
const RISK={safe:{base:.66,spread:.5},normal:{base:.46,spread:1},risky:{base:.3,spread:1.1}};

// Hosts. likes and dislikes are traits; answering their way raises the odds and the payoff.
export const HOSTS={
  ray:{name:'Ray Booker',bio:'Thirty years on local radio. He has heard every rapper this city ever made.',portraits:'assets/hosts/ray/portraits.webp',
    likes:['humble','authentic'],dislikes:['controversial'],
    good:['Mm. That right there is why I still do this show.','Now THAT is an answer.','You hear that, city? Somebody raised this one right.'],
    bad:['Hm. Let\'s move on.','I\'ve heard that one before, youngblood.','That one didn\'t land, but you\'re young.'],
    disliked:'Careful. This is a family station.'},
  mook:{name:'Big Mook',bio:'Co-host of Off the Record. Says what everybody is thinking, usually louder.',portraits:'assets/hosts/mook/portraits.webp',
    likes:['entertaining','outspoken'],dislikes:['professional'],
    good:['AYYY. Run that back!','Nah, that\'s crazy. I love it.','Clip that. Somebody clip that.'],
    bad:['Bro, what?','The comments are gonna eat you alive for that.','That\'s… a choice.'],
    disliked:'Man, you sound like a press release.'},
  kai:{name:'Kai Reyes',bio:'Co-host of Off the Record. Has heard every underground tape, and has an opinion on all of them.',portraits:'assets/hosts/kai/portraits.webp',
    likes:['authentic','mysterious'],dislikes:['professional'],
    good:['Respect. That\'s real.','Yeah, the underground is gonna rock with that.','See, that\'s the stuff people don\'t know.'],
    bad:['Feels a little rehearsed.','Hmm. The heads won\'t buy that.','Okay… okay.'],
    disliked:'Who wrote that answer for you?'},
  // The instigator. Not really from the culture, but he knows what gets clicks. Where beef starts in this city.
  danny:{name:'Danny Vance',bio:'Afternoon drive on Wave 97.1. Not really from the culture, but he knows what gets people talking. If there\'s beef in this city, he started it or he\'s selling tickets to it.',
    portraits:'assets/npcs/interviewer/portraits.webp',instigator:true,
    likes:['controversial','entertaining'],dislikes:['humble','mysterious'],
    good:['Ohhh, the phones are LIT right now.','That\'s going on every page by tonight.','See, THIS is why people tune in.'],
    bad:['Come on, give me something I can clip.','Yikes. We\'re cutting that from the replay.','Dead air, my guy. Dead air.'],
    disliked:['Humble doesn\'t trend. Give me a headline.','Humble doesn\'t sell. Give me a headline.']},
  tasha:{name:'Tasha Monroe',bio:'Hosts Spill Session. Asks the question everybody wants answered.',portraits:'assets/hosts/tasha/portraits.webp',
    likes:['controversial','entertaining'],dislikes:['mysterious','humble'],
    good:['Oh, you are TROUBLE. I love it.','The timeline is going to go crazy.','Now we\'re talking.'],
    bad:['That\'s it? I expected more from you.','Boring. Next.','Mm-hm. Sure.'],
    disliked:'Nobody tunes in for modesty, babe.'},
  dana:{name:'Dana Ruiz',bio:'Hosts Pulse 104 Mornings, heard across the country. Sharp, fair and prepared.',portraits:'assets/hosts/dana/portraits.webp',
    likes:['professional','authentic'],dislikes:['controversial'],
    good:['That\'s a thoughtful answer.','I think a lot of listeners needed to hear that.','Well put.'],
    bad:['I\'m not sure that answers the question.','Let\'s try that from another angle.','Hm. Noted.'],
    disliked:['That\'s going to get clipped, and not in a good way.','That\'s the part they\'re going to quote, and not in a good way.']}
};

// Outlets. audience: listeners reached. unlock: why it isn't open yet (null once it is).
const lastRelease=s=>[...s.songs].reverse().find(x=>x.status==='released');
export const OUTLETS=[
  {id:'corner',name:'The Corner',station:'WLAB 89.3',type:'Local radio',purpose:'Hometown recognition',risk:'Low',background:'assets/backgrounds/radio-local.webp',
    hosts:['ray'],questions:3,audience:4000,freestyle:true,weight:{hype:1,respect:1},unlock:()=>null},
  {id:'offrecord',name:'Off the Record',station:null,type:'Underground podcast',before:{tech:'podcasts',type:'Underground radio show'},purpose:'Credibility with the heads',risk:'Low',background:'assets/backgrounds/podcast-red.webp',
    hosts:['mook','kai'],questions:3,audience:6000,weight:{hype:1,respect:1.5},unlock:()=>null},
  {id:'drop',name:'The Drop',station:'Wave 97.1',type:'Single promotion',purpose:'Push your release. He\'ll push your buttons',risk:'High',background:'assets/backgrounds/radio-room.webp',
    hosts:['danny'],questions:4,audience:20000,promo:true,weight:{hype:1.3,respect:.8},
    unlock:s=>{const song=lastRelease(s);return !song?'Release a song first':s.month-song.releasedMonth>2?'Only for songs released in the last 3 months':null;}},
  {id:'spill',name:'Spill Session',station:null,type:'Pop culture podcast',needs:'podcasts',purpose:'Hype, fast',risk:'High',background:'assets/backgrounds/podcast-purple.webp',
    hosts:['tasha'],questions:4,audience:60000,weight:{hype:1.6,respect:.8},
    unlock:s=>s.fans>=2000||s.hype>=40||(s.media?.traits.controversial??0)>=2||R.maxLevel(s)>=3?null:'Needs 2K fans, 40 hype, a reputation or a public beef'},
  {id:'pulse',name:'Pulse 104 Mornings',station:'Pulse 104',type:'National radio',purpose:'Mainstream recognition',risk:'Medium',background:'assets/backgrounds/radio-national.webp',
    hosts:['dana'],questions:5,audience:400000,freestyle:true,weight:{hype:1.5,respect:1.5},unlock:s=>s.fans>=25000?null:'Needs 25K fans'}
];
export const outlet=id=>OUTLETS.find(o=>o.id===id);
// What the show is in this year: Off the Record was a late-night radio show before podcasts.
export function outletType(state,o){return o.before&&!E.has(state,o.before.tech)?o.before.type:o.type;}
// Which channel the show's audience comes through, for the era's weights (radio or digital).
export function channel(state,o){return /podcast/i.test(outletType(state,o))?'digital':'radio';}

// Where the career is, for which questions come up.
export function stage(state){return state.fans<2000?'underground':state.fans<25000?'emerging':state.fans<250000?'breakthrough':'star';}
const ALL=['underground','emerging','breakthrough','star'];
const city=s=>s.build.scene.includes('/')?'your city':s.build.scene;

// Questions. say: what you answer with each approach. stance: a position the media will remember.
// when: extra conditions; outlets: only on these shows.
export const QUESTIONS=[
  {id:'origin',stages:['underground','emerging'],ask:()=>'So who are you? What got you into hip-hop?',options:[
    {approach:'story',say:()=>'My uncle\'s tapes in the car. I knew every word before I could spell them.'},
    {approach:'credit',say:s=>`Everybody on my block who let me rap at them. I owe ${city(s)} for real.`},
    {approach:'witty',say:()=>'Rent was due, and rapping looked cheaper than therapy.'}]},
  {id:'sound',stages:ALL,ask:()=>'How would you describe your sound?',options:[
    {approach:'craft',say:()=>'Dense bars, internal rhymes. Every line does two jobs.'},
    {approach:'vision',say:()=>'I don\'t want a lane. I want the whole highway.'},
    {approach:'deflect',say:()=>'Press play. That\'s the description.'}]},
  {id:'city',stages:['underground','emerging'],ask:s=>`What does ${city(s)} mean to you?`,options:[
    {approach:'story',say:s=>`Everything I write about happened within ten blocks of here. ${city(s)} is the whole story.`},
    {approach:'bold',say:s=>`${city(s)} is the best scene in the country, and I'm about to prove it.`},
    {approach:'credit',say:()=>'The people. The DJs, the open mics, the folks who showed up when nobody knew my name.'}]},
  {id:'song',stages:['underground','emerging'],when:s=>!!lastRelease(s),ask:s=>`Tell us about "${lastRelease(s).title}".`,options:[
    {approach:'craft',say:()=>'Listen to the second verse twice. There\'s a whole other song hiding in it.'},
    {approach:'promote',say:()=>'Run it back three times. It gets better every play, I promise.'},
    {approach:'story',say:()=>'I wrote it at 3 a.m. after the worst week of my life. You can hear it.'}]},
  {id:'show',stages:['underground','emerging'],when:s=>s.stats.shows>0,ask:()=>'People are talking about your set at the Underground. What happened up there?',options:[
    {approach:'witty',say:()=>'I blacked out and woke up a legend. That\'s all I remember.'},
    {approach:'bold',say:()=>'Put me on any stage in this city. Same result.'},
    {approach:'credit',say:()=>'Honestly? The crowd carried me. That room was electric.'}]},
  {id:'label',stages:['emerging','breakthrough'],ask:()=>'Labels are calling. Are you thinking about signing?',options:[
    {approach:'polished',stance:['label','open'],say:()=>'If the deal respects the art and the numbers make sense, I\'ll listen.'},
    {approach:'bold',stance:['label','independent'],claim:'alone',say:()=>'I own my masters. That\'s not for sale.'},
    {approach:'deflect',say:()=>'Whoever\'s calling already has my number.'}]},
  {id:'best',stages:ALL,ask:s=>`Who's the best rapper in ${city(s)} right now?`,options:[
    {approach:'shots',spark:'best',say:()=>'Me. Then a big gap. Then whoever\'s next.'},
    {approach:'credit',say:()=>'There\'s so much talent here right now. Rising tide lifts all boats.'},
    {approach:'deflect',say:()=>'Ask me again in a year.'}]},
  {id:'broke',stages:['underground','emerging'],when:s=>s.cash<500,ask:()=>'Real talk: is music paying the bills yet?',options:[
    {approach:'story',say:()=>'Not yet. I\'m counting coins for studio time. But I\'m still here.'},
    {approach:'deflect',say:()=>'My bank account is between me and God.'},
    {approach:'bold',claim:'year',say:()=>'Not yet. Give it a year and ask me again.'}]},
  {id:'breakout',stages:ALL,when:s=>s.songs.some(x=>x.breakout),ask:s=>`"${s.songs.findLast(x=>x.breakout).title}" blew up out of nowhere. Did you see it coming?`,options:[
    {approach:'credit',say:()=>'No way. That\'s all the fans. They did that, not me.'},
    {approach:'bold',say:()=>'Out of nowhere? I\'ve been telling everybody for years.'},
    {approach:'witty',say:()=>'I saw it coming about five minutes after everyone else did.'}]},
  {id:'critics',stages:['emerging','breakthrough','star'],when:s=>s.stats.releases>=2,ask:()=>'Some critics say your music is getting too commercial. Your response?',options:[
    {approach:'craft',say:()=>'Go back and listen to the bars. They\'re still there. They\'re just catchier now.'},
    {approach:'shots',say:()=>'Critics have never made a hit in their life. I\'m not taking notes from them.'},
    {approach:'vision',say:()=>'I make what I want to hear. Sometimes that\'s a hit.'}]},
  {id:'changed',stages:['breakthrough','star'],ask:()=>'Has success changed you?',options:[
    {approach:'story',say:()=>'Lost a couple of friends. Found out who the real ones were.'},
    {approach:'credit',say:()=>'Same people around me as day one. They don\'t let me change.'},
    {approach:'deflect',say:()=>'Ask the people closest to me. Off the record.'}]},
  {id:'influences',stages:ALL,ask:()=>'Who are your biggest influences?',options:[
    {approach:'credit',say:()=>'Everybody who came before me. I\'m standing on a lot of shoulders.'},
    {approach:'craft',say:()=>'Whoever has the best second verse. I study second verses.'},
    {approach:'vision',say:()=>'Painters, jazz, movies. Barely any rappers, honestly.'}]},
  {id:'advice',stages:['breakthrough','star'],ask:()=>'What would you tell kids who are just starting out?',options:[
    {approach:'story',say:()=>'I almost quit three times. Don\'t quit the fourth time.'},
    {approach:'polished',say:()=>'Own your work, read every contract, and keep your receipts.'},
    {approach:'witty',say:()=>'Don\'t rap. Leave more room for me.'}]},
  {id:'legacy',stages:['star'],ask:()=>'What do you want your legacy to be?',options:[
    {approach:'vision',say:()=>'That I changed what people thought a rapper could sound like.'},
    {approach:'credit',say:s=>`That I opened doors for the next kid from ${city(s)}.`},
    {approach:'bold',say:()=>'Greatest of all time. Write it down.'}]},
  {id:'promo',outlets:['drop'],when:s=>!!lastRelease(s),ask:s=>`So, the new one. Why should people ${V.term(s,'listen')} "${lastRelease(s).title}" tonight?`,options:[
    {approach:'promote',say:()=>'Because it\'s the song of the summer, and you heard it here first.'},
    {approach:'craft',say:()=>'Because nobody else is rapping like this right now. Listen closely.'},
    {approach:'witty',say:()=>'Because my landlord is listening, and I need this one to work.'}]},
  // Each era argues about its own things. years: the first and last year a debate is asked. One per show.
  {id:'era-crew',group:'era',years:[1980,1992],ask:()=>'What makes your crew different from the other MCs coming up?',options:[
    {approach:'credit',say:()=>'We came up together on the same block. Nobody in my crew is a sucker MC.'},
    {approach:'bold',say:()=>'We rock the mic better than anybody. Put us on any stage.'},
    {approach:'craft',say:()=>'We write. Every rhyme is ours, no borrowed routines.'}]},
  {id:'era-fad',group:'era',years:[1980,1990],ask:()=>'Some people downtown say rap is a fad that won\'t last. What do you tell them?',options:[
    {approach:'vision',stance:['rap','forever'],claim:'forever',say:()=>'Ask me again in forty years. We\'re just getting started.'},
    {approach:'witty',say:()=>'They said that about the radio too.'},
    {approach:'story',say:()=>'Go to any block party in this city and tell me it\'s a fad.'}]},
  {id:'era-radio',group:'era',years:[1990,2002],ask:()=>'Do you feel pressure to change your sound for commercial radio?',options:[
    {approach:'bold',stance:['radio','independent'],claim:'radio',say:()=>'Radio can come to me. I\'m not changing a bar.'},
    {approach:'polished',stance:['radio','open'],say:()=>'If a record works on radio and stays true, that\'s not selling out. That\'s reach.'},
    {approach:'craft',say:()=>'The underground keeps me honest. The heads would know if I changed.'}]},
  {id:'era-coasts',group:'era',years:[1993,1999],ask:()=>'Everybody\'s picking sides between the coasts. Where do you stand?',options:[
    {approach:'credit',say:s=>`I represent ${city(s)}. Respect to anybody doing it for real, wherever they\'re from.`},
    {approach:'deflect',say:()=>'I\'m not getting in that. Next question.'},
    {approach:'bold',say:s=>`${city(s)} is the best scene there is. That\'s my side.`}]},
  {id:'era-mixtapes',group:'era',years:[2000,2010],ask:()=>'Are mixtapes becoming more important than albums?',options:[
    {approach:'vision',stance:['mixtapes','yes'],say:()=>'The mixtape is where you find out who\'s hungry. Albums are where you prove it.'},
    {approach:'promote',say:()=>'Get the mixtape, then buy the album. You need both.'},
    {approach:'craft',stance:['mixtapes','albums'],say:()=>'An album is a statement. A mixtape is a sketchbook. I respect the statement.'}]},
  {id:'era-ringtone',group:'era',years:[2004,2010],ask:()=>'Labels want ringtone hits now. Do you chase that?',options:[
    {approach:'witty',say:()=>'If my phone rings with my own song, I\'m not picking up.'},
    {approach:'polished',say:()=>'A good hook is a good hook, wherever people hear it.'},
    {approach:'bold',say:()=>'I make records. Ringtones can follow me.'}]},
  {id:'era-labels',group:'era',years:[2010,2019],ask:()=>'Do artists still need record labels now that they can build audiences online?',options:[
    {approach:'bold',stance:['label','independent'],claim:'alone',say:()=>'I built mine myself. A label needs me more than I need them.'},
    {approach:'polished',stance:['label','open'],say:()=>'A label is a bank and a team. Online gets you heard; the right partner gets you further.'},
    {approach:'vision',say:()=>'The internet changed the gatekeepers, not the work. You still need great records.'}]},
  {id:'era-blogs',group:'era',years:[2008,2016],ask:()=>'Can a rapper really be built on the blogs alone?',options:[
    {approach:'story',say:()=>'The blogs found me. The stage kept me.'},
    {approach:'witty',say:()=>'Built on blogs, maybe. Paid by blogs? Never.'},
    {approach:'craft',say:()=>'The blogs post anything. The heads remember what\'s real.'}]},
  {id:'era-numbers',group:'era',years:[2018,2032],ask:()=>'Do you think streaming numbers accurately represent an artist\'s talent?',options:[
    {approach:'craft',stance:['numbers','no'],say:()=>'Numbers measure reach. Talent is what\'s still played in ten years.'},
    {approach:'bold',stance:['numbers','yes'],say:()=>'The people vote with every play. Respect the numbers.'},
    {approach:'witty',say:()=>'If streams measured talent, my cousin\'s cat would be a legend.'}]},
  {id:'era-clips',group:'era',years:[2019,2032],ask:()=>'Songs are being written for short clips now. Is that killing the album?',options:[
    {approach:'vision',say:()=>'Clips get you in the door. The album keeps you in the house.'},
    {approach:'promote',claim:'album',say:()=>'I\'ll give you a clip, then I\'ll give you a whole album to go with it.'},
    {approach:'craft',say:()=>'Fifteen seconds is a hook. I write whole songs.'}]},
  {id:'era-synthetic',group:'era',years:[2030,2100],ask:()=>'Where do you draw the line between human creativity and synthetic music production?',options:[
    {approach:'craft',stance:['synthetic','human'],say:()=>'The machine can make a beat. It can\'t have lived my life.'},
    {approach:'vision',stance:['synthetic','open'],say:()=>'Tools change. The person choosing what matters is still the artist.'},
    {approach:'witty',say:()=>'I\'ll worry when the synth-cut starts paying rent.'}]},
  {id:'era-presence',group:'era',years:[2033,2100],ask:()=>'Fans can stand right next to you in an immersive set now. Is a real stage still necessary?',options:[
    {approach:'story',say:()=>'I started at the Underground with forty people. Nothing replaces a real room.'},
    {approach:'vision',say:()=>'Both. The stage is where it\'s true; the presence is where it travels.'},
    {approach:'bold',say:()=>'Put me anywhere. Real or not, I\'m the best thing in it.'}]},
  // Danny's bait. One per show: he digs for something he can turn into a beef.
  {id:'bait-fluke',outlets:['drop'],group:'bait',ask:()=>'Word around the city is some of these other rappers think you\'re a fluke. You hearing that?',options:[
    {approach:'shots',spark:'fluke',say:()=>'A fluke? Tell them to drop something. I\'ll wait.'},
    {approach:'witty',say:()=>'A fluke that keeps happening every month. Interesting.'},
    {approach:'polished',say:()=>'Everybody\'s entitled to an opinion. I\'ll let the music answer.'}]},
  {id:'bait-ghost',outlets:['drop'],group:'bait',when:s=>s.stats.releases>0,ask:()=>'People are saying you don\'t write your own stuff. Wanna address that? Right here, right now?',options:[
    {approach:'craft',say:()=>'Pull up any verse. I\'ll break down every line and tell you where I was when I wrote it.'},
    {approach:'shots',spark:'ghostwriter',say:()=>'Funny. The people saying that have three writers on every song.'},
    {approach:'deflect',say:()=>'Danny, you know I\'m not doing this with you.'}]},
  {id:'bait-smoke',outlets:['drop'],group:'bait',ask:()=>'If I got somebody on the line right now who wants smoke, you\'d freestyle against them? On air?',options:[
    {approach:'bold',spark:'challenge',claim:'smoke',say:()=>'Get them on the phone. Any beat, any time.'},
    {approach:'witty',say:()=>'Only if you\'re paying both of us, Danny.'},
    {approach:'deflect',say:()=>'I don\'t perform for ratings. Next question.'}]},
  {id:'overrated',outlets:['spill'],ask:()=>'Okay, spill. Which rapper is overrated?',options:[
    {approach:'shots',spark:'overrated',say:()=>'Anybody who needs a ghostwriter to say "hello." They know who they are.'},
    {approach:'deflect',say:()=>'I\'m not taking the bait today, Tasha.'},
    {approach:'witty',say:()=>'Me, probably. Don\'t tell anyone.'}]},
  {id:'difficult',outlets:['spill'],ask:()=>'There\'s a rumor you\'re difficult to work with. True?',options:[
    {approach:'polished',say:()=>'I\'m demanding about the work. Anyone I\'ve worked with will tell you it\'s never personal.'},
    {approach:'witty',say:()=>'Only before noon. And after noon.'},
    {approach:'bold',say:()=>'I\'m difficult to beat. That\'s different.'}]},
  // A rival said something. Asked on any show when there's a fresh development; the gossip shows ask about any hot beef.
  {id:'rival',outlets:[],ask:(s,hostId)=>R.ask(s,s.pendingInterview.rival,hostId),options:['confront','diplomatic','challenge','dismiss']
    .map(move=>({approach:move,rivalMove:move,...(move==='diplomatic'?{claim:'peace'}:move==='challenge'?{claim:'smoke'}:{}),say:s=>R.say(s.pendingInterview.rival,move)}))},
  // Something you said on air, and what you did next (onrecord.js). The words are the host's own.
  {id:'record',outlets:[],ask:s=>s.pendingInterview.record.text,options:s=>OnRecord.ANSWERS[s.pendingInterview.record.how]},
  // People are saying somebody else wrote your song (scandal.js). What you say here is your answer to it.
  {id:'writers',outlets:[],ask:s=>`Everybody's asking, so I'll ask. "${Scandal.current(s)?.title}". Did you write it?`,options:[
    {approach:'story',scandal:s=>Scandal.current(s)?.real?'admit':'deny',label:s=>Scandal.current(s)?.real?'Say it\'s true':'Show them the notebook',say:s=>Scandal.current(s)?.real?'I had help on that one. I should have said so. Their name goes on it today.':'I brought the notebook. Pick a page, any page. That\'s my handwriting, coffee and all.'},
    {approach:'bold',scandal:s=>Scandal.current(s)?.real?(Scandal.current(s).proof?null:'deny'):'record',label:s=>Scandal.current(s)?.real&&!Scandal.current(s).proof?'Deny it':'Point to the next record',say:s=>Scandal.current(s)?.real&&!Scandal.current(s).proof?'Every word. Next question.':'Wait for the next one, then ask me again.'},
    {approach:'deflect',scandal:()=>null,say:()=>'I\'m here to talk about music.'}]},
  // Two rivals are at war and the host wants your take.
  {id:'feud',outlets:[],ask:(s,hostId)=>R.feudAsk(s,s.pendingInterview.feud,hostId),options:[
    {approach:'side',feudMove:'a',label:s=>`Side with ${R.feudNames(s,s.pendingInterview.feud).a}`,say:s=>R.feudSay(s,s.pendingInterview.feud,'a')},
    {approach:'side',feudMove:'b',label:s=>`Side with ${R.feudNames(s,s.pendingInterview.feud).b}`,say:s=>R.feudSay(s,s.pendingInterview.feud,'b')},
    {approach:'mediate',feudMove:'mediate',say:s=>R.feudSay(s,s.pendingInterview.feud,'mediate')},
    {approach:'deflect',feudMove:'out',say:s=>R.feudSay(s,s.pendingInterview.feud,'out')}]}
];
const question=id=>QUESTIONS.find(q=>q.id===id);
const choices=(state,q)=>typeof q.options==='function'?q.options(state):q.options;

// ---------- where a show starts ----------
// The question you were answering when you said this, or null. Only the ones with set answers.
export const askedOf=(state,said)=>QUESTIONS.find(q=>Array.isArray(q.options)&&q.options.some(o=>!o.rivalMove&&!o.feudMove&&!o.scandal&&o.say(state)===said))?.id??null;
// What a host would start with, given why you're there. Whether anybody has written an opening for it makes no difference.
const LEADS={comeback:['changed','legacy','sound'],'after-hit':['breakout','changed'],'new-direction':['sound','influences'],'after-slump':['advice','changed','legacy','best','sound'],welcome:['origin','city']};
function leadWith(state,o,ids,fits,old){
  if(ids.some(id=>['writers','record','rival','feud'].includes(id)))return ids;   // the news comes first
  const why=Dialogue.occasions(state,{old})[0],own=question(ids[0])?.outlets,press=(state.media?.press??[]).filter(p=>p.quote&&state.month>p.month&&state.month-p.month<=18).map(p=>askedOf(state,p.quote));
  if(why==='welcome'&&own)return ids;
  const could=[...new Set(why==='remember'?[...press.slice(0,3),...(Dialogue.saidAboutSomebody(state)?['best']:[]),'breakout']:LEADS[why])].filter(id=>{const q=id&&question(id);return q&&(!q.outlets||q.outlets.includes(o.id))&&fits(q);});
  const id=could[Math.floor(V.seeded(`lead:${state.artistId??''}:${o.id}:${state.month}`)()*(could.length+1))];   // or none of them, so shows don't all start alike
  if(!id||ids[0]===id)return ids;if(ids.includes(id))return [id,...ids.filter(x=>x!==id)];
  const out=ids.findLastIndex(x=>!question(x).outlets&&question(x).group!=='era');return out<0||question(id).group&&ids.some(x=>question(x).group===question(id).group)?ids:[id,...ids.filter((_,i)=>i!==out)];
}

// ---------- booking ----------
export function ensureMedia(state){state.media??={traits:Object.fromEntries(Object.keys(TRAITS).map(t=>[t,0])),stances:{},last:{},press:[]};state.media.sparks??=[];return state.media;}
// Why this outlet can't be booked right now, or null if it can.
export function outletBlocked(state,id){
  const o=outlet(id);if(!o)return 'Unknown outlet';
  if(o.needs&&!E.has(state,o.needs)){const t=E.TECH.find(x=>x.id===o.needs);return `${t.label} don't exist yet (${t.from})`;}
  const locked=o.unlock(state);if(locked)return locked;
  const last=state.media?.last[id];
  if(last!=null&&state.month-last<COOLDOWN_MONTHS)return `Booked again from ${monthsFrom(state,last+COOLDOWN_MONTHS)}`;
  return null;
}
const monthsFrom=(state,m)=>new Date(Date.UTC(state.startYear,m,1)).toLocaleString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
export function startInterview(state,id,random=Math.random){
  const reason=outletBlocked(state,id);if(reason)throw new Error(reason);
  spend(state,'interview');
  const o=outlet(id),media=ensureMedia(state);media.last[id]=state.month;
  // The outlet's own questions first, then a shuffle of whatever fits this point in the career.
  const y=E.year(state),fits=q=>(!q.stages||q.stages.includes(stage(state)))&&(!q.when||q.when(state))&&(!q.years||y>=q.years[0]&&y<=q.years[1]);
  const groups=new Set();
  const own=QUESTIONS.filter(q=>q.outlets?.includes(id)&&fits(q)).sort(()=>random()-.5)
    .sort((a,b)=>!!a.group-!!b.group).filter(q=>!q.group||(!groups.has(q.group)&&groups.add(q.group)));
  // The year's own debate leads the open questions; there is only ever one.
  const open=QUESTIONS.filter(q=>!q.outlets&&fits(q)).sort(()=>random()-.5).sort((a,b)=>(b.group==='era')-(a.group==='era'))
    .filter((q,i,a)=>q.group!=='era'||a.findIndex(x=>x.group==='era')===i);
  // A rival in the news takes the place of Danny's bait: he doesn't need to dig.
  const rival=R.hotTopic(state,id),feud=R.hotFeud(state)?.key??null;
  const asked=Scandal.current(state),topical=[...(rival?[question('rival')]:[]),...(feud?[question('feud')]:[])];
  const record=OnRecord.question(state,id,o.hosts[(asked&&!asked.answer?1:0)%o.hosts.length],x=>outlet(x)?.name);
  const ids=leadWith(state,o,[...(asked&&!asked.answer?[question('writers')]:[]),...(record?[question('record')]:[]),...own.filter(q=>!(rival&&q.group==='bait')),...topical,...open].slice(0,o.questions).map(q=>q.id),fits,!record);
  state.pendingInterview={outlet:id,questions:ids,answers:[],freestyle:o.freestyle?'ahead':'none',month:state.month,opening:Dialogue.onInterview(state,o.hosts,{outlet:id,old:!record,lead:ids[0],rival,asked:said=>askedOf(state,said)}),rival,feud:ids.includes('feud')?feud:null,...(record?{record}:{})};
  return state.pendingInterview;
}

// ---------- answering ----------
const host=(o,i)=>HOSTS[o.hosts[i%o.hosts.length]];
// How an answer sits with the host, from -1.5 to 1. Switched off, it's their likes and dislikes, all worth the same.
const taste=h=>h.likes&&(t=>h.likes.includes(t)?1:h.dislikes.includes(t)?-1:0);
export function leaning(p,hostId,opt){
  if(!T.TOLERANCE.on)return taste(HOSTS[hostId])(APPROACHES[opt.approach].trait);
  return T.lean(hostId,opt.approach,{before:p.answers.filter(a=>a.host===hostId).map(a=>a.approach),denies:!!opt.denies,cold:!!p.cold?.includes(hostId)});
}
// The question being asked now, with each answer's odds. null once all are answered.
export function current(state){
  const p=state.pendingInterview;if(!p||p.answers.length>=p.questions.length)return null;
  const o=outlet(p.outlet),q=question(p.questions[p.answers.length]),h=host(o,p.answers.length),hostId=o.hosts[p.answers.length%o.hosts.length];
  return {index:p.answers.length,total:p.questions.length,host:h,hostId:o.hosts[p.answers.length%o.hosts.length],text:q.ask(state,o.hosts[p.answers.length%o.hosts.length]),
    options:choices(state,q).map(opt=>{const a=APPROACHES[opt.approach],w=leaning(p,hostId,opt);return {lean:w,approach:opt.approach,label:opt.label?.(state)??a.label,say:opt.say(state),trait:a.trait,
      chance:clamp(chance(state,a,h,w)-(opt.harder??0),.06,.92),checks:Object.keys(a.checks).sort((x,y)=>a.checks[y]-a.checks[x]).map(id=>({id,rating:rating(state.build,id)}))};})};
}
// The odds an answer lands: your attributes against the approach, plus whether the host likes it.
export function chance(state,a,h,w=taste(h)(a.trait)){
  const score=Object.entries(a.checks).reduce((n,[id,w])=>n+w*skill(rating(state.build,id)),0),r=RISK[a.risk];
  return clamp(r.base+r.spread*(score-.5)+T.oddsOf(w),.06,.92);
}
export const odds=c=>c>=.75?'Strong odds':c>=.5?'Even odds':c>=.3?'Risky':'Long shot';
// After the year's debate, hosts of different generations hear it differently. On a two-host show the old head
// and the younger host go back and forth; a lone host who came up long ago says how it used to be.
export function generations(state,o,asker){
  const band=id=>V.BANDS.indexOf(V.band(V.voiceYear(state,id))),now=V.BANDS.indexOf(V.band(E.year(state)));
  const ids=o.hosts.length>1?[...o.hosts].sort((a,b)=>band(a)-band(b)):[asker];
  if(ids.length>1&&band(ids[0])<band(ids[1]))return [{host:ids[0],text:V.line(state,'host_old_take',{speaker:ids[0]})},{host:ids[1],text:V.line(state,'host_new_take',{speaker:ids[1]})}];
  if(ids.length===1&&band(ids[0])<now)return [{host:ids[0],text:V.line(state,'host_old_take',{speaker:ids[0]})}];
  return null;
}
// The studio a show is in that year.
export function room(state,o){
  const y=E.year(state);
  if(o.id==='corner'&&y<2000)return 'assets/backgrounds/radio-classic.webp';
  if(o.id==='offrecord'&&!E.has(state,'podcasts'))return 'assets/backgrounds/radio-classic.webp';
  if(o.id==='offrecord'&&E.has(state,'video-podcasts'))return 'assets/backgrounds/podcast-studio.webp';
  return o.background;
}
export function answer(state,i,random=Math.random){
  const q=current(state);if(!q)throw new Error('No question to answer');
  const opt=q.options[i];if(!opt)throw new Error('Pick an answer');
  const p=state.pendingInterview,o=outlet(p.outlet),a=APPROACHES[opt.approach],h=q.host,base=choices(state,question(p.questions[q.index]))[i];
  const success=random()<opt.chance,w=opt.lean,disliked=w<=-1;
  const k=T.worth(w,success),out=success?a.win:a.lose;
  let hype=out.hype*k*o.weight.hype,respect=out.respect*k*o.weight.respect,callout=null;
  // The media remembers what you said. Contradicting yourself costs respect; standing by it earns some.
  if(base.bonus)respect+=base.bonus[success?0:1];
  const media=ensureMedia(state);let trait=a.trait,caught=null;
  if(base.stance){
    const [topic,side]=base.stance,before=media.stances[topic];
    if(before&&before.side!==side){respect-=3-(T.TOLERANCE.on?T.contradiction(q.hostId):0);trait=null;caught=outlet(before.outlet)?.name??'another show';callout=`Hold on. On ${outlet(before.outlet)?.name??'another show'} you said the opposite.`;}
    else if(before)respect+=1;
  }
  const pick=list=>{const ok=list.filter(t=>V.fits(state,t));return (ok.length?ok:list)[Math.floor(random()*(ok.length||list.length))];};
  // The reviewed lines first (dialogue.js), and these few when none fits. The dice are rolled either way.
  const usual=callout??(disliked&&(!T.TOLERANCE.on||h.dislikes.includes(a.trait)&&a.trait!=='mysterious')?V.inYear(state,...[h.disliked].flat()):success?pick(h.good):pick(h.bad)),reply=(caught===o.name?null:Dialogue.onAnswer(state,q.hostId,{approach:opt.approach,trait:a.trait,success,disliked,caught,denies:!!base.denies}))??usual;
  const aside=question(p.questions[q.index]).group==='era'?generations(state,o,q.hostId):null;
  const expression=callout?'skeptical':success?(disliked?'neutral':'pleased'):'skeptical';
  const result={question:q.text,host:q.hostId,approach:opt.approach,say:opt.say,success,hype:round1(hype),respect:round1(respect),trait,stance:base.stance??null,...(base.claim?{claim:base.claim}:{}),reply,aside,expression,promo:!!a.promo&&success,authentic:base.stance&&media.stances[base.stance[0]]?.side===base.stance[1]};
  if(base.feudMove){const f=R.feudNames(state,p.feud);result.feud=R.takeSide(state,p.feud,base.feudMove==='a'?f.aId:base.feudMove==='b'?f.bId:base.feudMove,success,{audience:o.audience,outletName:o.name});}
  if(base.rivalMove)result.rival=R.respond(state,p.rival,base.rivalMove,success,{audience:o.audience,outletName:o.name,said:opt.say});
  if(T.TOLERANCE.on&&(w<=T.HARD||callout&&T.contradiction(q.hostId))){(p.cold??=[]).push(q.hostId);result.cold=true;}
  // You could have answered it some other way since you sat down.
  const move=base.scandal&&Scandal.current(state)&&!Scandal.current(state).answer?base.scandal(state):null;if(move)result.scandal=Scandal.answer(state,move,{landed:success});
  p.answers.push(result);
  // Sparks: things said on air that a rival could take personally. rivals.js reads them at the end of the month.
  if(!base.rivalMove&&!base.feudMove&&(base.spark||(a.trait==='controversial'&&h.instigator))){
    media.sparks.unshift({month:state.month,outlet:o.id,outletName:o.name,audience:o.audience,host:q.hostId,kind:base.spark??'shot',say:opt.say,landed:success});
    media.sparks.length=Math.min(media.sparks.length,20);
  }
  return result;
}
const round1=n=>Math.round(n*10)/10;
// After the last question, some shows put on a beat. 'ahead' until then; 'offered' once asked.
export function freestyleOffered(state){const p=state.pendingInterview;return !!p&&p.freestyle==='ahead'&&!current(state);}
export function declineFreestyle(state){const p=state.pendingInterview;if(p)p.freestyle='declined';}

// ---------- wrapping up ----------
// Apply the whole interview: hype, respect, fans, streams, traits, a headline. Returns the summary.
export function finish(state,freestyle=null,random=Math.random){
  const p=state.pendingInterview;if(!p)throw new Error('No interview in progress');
  if(current(state))throw new Error('There are questions left');
  const o=outlet(p.outlet),media=ensureMedia(state),era=E.rules(state);
  const before={fans:state.fans,hype:state.hype,respect:state.respect};
  let hype=p.answers.reduce((n,a)=>n+a.hype,0),respect=p.answers.reduce((n,a)=>n+a.respect,0);
  const landed=p.answers.filter(a=>a.success).length/p.answers.length;
  for(const a of p.answers){
    if(a.trait)media.traits[a.trait]=(media.traits[a.trait]??0)+1;
    if(a.stance){if(a.authentic)media.traits.authentic++;media.stances[a.stance[0]]={side:a.stance[1],outlet:o.id,month:state.month};}
  }
  // Listeners who stick around become fans, more of them when the interview went well.
  let fans=o.audience*.015*(.3+landed)*(1+state.hype/100)*era.reach*E.weight(state,channel(state,o));
  let viral=false,streams=0;
  if(freestyle){
    p.freestyle='done';
    hype+=freestyle.hype;respect+=freestyle.respect*.5;fans*=1+freestyle.performance;
    if(freestyle.grade==='S'){viral=true;fans+=o.audience*.06*era.virality;hype+=12;}
  }else if(p.freestyle==='declined'&&HOSTS[o.hosts[0]].likes.includes('authentic'))respect-=1;
  if(o.promo){const song=[...state.songs].reverse().find(x=>x.status==='released');
    const push=p.answers.filter(a=>a.promo).length;
    if(song){streams=Math.round(o.audience*(.4+push*.5)*(.3+landed));song.monthlyStreams+=streams;}}
  fans=Math.round(fans);
  state.fans+=fans;state.stats.peakFans=Math.max(state.stats.peakFans,state.fans);
  state.hype=clamp(state.hype+hype,0,100);changeRespect(state,respect);state.stats.peakRespect=Math.max(state.stats.peakRespect,state.respect);
  state.stats.interviews=(state.stats.interviews??0)+1;
  const headline=headlineFor(state,o,p,freestyle,viral);
  const entry={month:state.month,outlet:o.id,headline,landed:Math.round(landed*100),fans,streams,freestyle:freestyle?.grade??null,viral,
    quote:best(p.answers)?.say??null,...(sharp(p.answers)?{sharp:true}:{})};
  media.press.unshift(entry);media.press.length=Math.min(media.press.length,40);
  OnRecord.note(state,o.id,p.answers);
  Press.onInterview(state,entry,p.answers,o.name);
  entry.spread=Img.onInterview(state,p.answers,o);entry.dressed=Fashion.appear(state,'media')?.word??null;
  addLog(state,`${o.name}: "${headline}" +${fans} fans.`,landed>=.6||viral?'good':landed<.34?'bad':'info');
  state.pendingInterview=null;
  return {...entry,hype:round1(state.hype-before.hype),respect:round1(state.respect-before.respect),answers:p.answers,image:image(state)};
}
// Whether the line people will quote is one that starts arguments: a shot, a side taken, or something meant to stir.
const sharp=answers=>{const a=best(answers);return !!a&&(a.trait==='controversial'||['shots','side'].includes(a.approach)||!!a.rival||!!a.feud);};
const best=answers=>[...answers].sort((a,b)=>(b.success-a.success)||(b.hype+b.respect)-(a.hype+a.respect))[0];
function headlineFor(state,o,p,freestyle,viral){
  const name=state.build.name.trim()||'THE UNKNOWN';
  if(viral)return `${name}'s freestyle on ${o.name} is everywhere`;
  const beef=p.answers.find(a=>a.rival);
  if(beef){const r=beef.rival,n=r.name;
    return {confront:beef.success?`${name} fires back at ${n}`:`${name} swings at ${n} and misses`,diplomatic:beef.success?`${name} takes the high road with ${n}`:`${name} tries to make peace with ${n}. Nobody's buying it`,
      challenge:`${name} challenges ${n} to settle it live`,dismiss:beef.success?`${name} brushes off ${n}`:`${name} says they don't think about ${n}. They clearly do`}[r.move];}
  const take=p.answers.find(a=>a.feud&&a.feud.move!=='out'&&a.success);
  if(take){const n=R.feudNames(state,take.feud.key);
    return take.feud.move==='mediate'?`${name} plays peacemaker between ${n.a} and ${n.b}`:`${name} picks a side: "${clip(take.say)}"`;}
  const shot=p.answers.find(a=>a.approach==='shots'&&a.success);
  if(shot)return `${name} isn't making friends: "${clip(shot.say)}"`;
  const callout=p.answers.find(a=>a.stance&&!a.trait);
  if(callout)return `${name} changes their tune on ${o.name}`;
  const landed=p.answers.filter(a=>a.success).length/p.answers.length,top=best(p.answers);
  if(landed>=.67)return `${name} on ${o.name}: "${clip(top.say)}"`;
  if(landed<.34)return `${name} struggles through ${o.name}`;
  return `${name} stops by ${o.name}`;
}
const clip=t=>t.length>56?t.slice(0,53).replace(/\s+\S*$/,'')+'…':t;
// The traits the media now associates with you, strongest first (needs at least two answers that way).
export function image(state){
  const t=state.media?.traits;if(!t)return [];
  return Object.entries(t).filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([id])=>TRAITS[id]);
}
// Walking out mid-interview: the action is spent and the host remembers.
export function walkOut(state){
  const p=state.pendingInterview;if(!p)return;
  changeRespect(state,-3);state.hype=clamp(state.hype+2,0,100);
  ensureMedia(state).traits.controversial++;Img.onWalkout(state,outlet(p.outlet));
  addLog(state,`Walked out of ${outlet(p.outlet).name} mid-interview. People are talking, and not kindly.`,'bad');
  state.pendingInterview=null;
}
// Which interview approaches an attribute feeds, for the skill descriptions.
export function approachesUsing(id){return Object.values(APPROACHES).filter(a=>a.checks[id]).map(a=>a.label.toLowerCase());}
