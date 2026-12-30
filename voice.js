// Era-aware dialogue and language. Everything a character says, and the words the interface uses, can run through
// here: the year, the speaker's generation and hometown, their profile, their mood and how the line reaches you.
// The resolver only ever picks words. What an event does in the game is decided by the caller, never by the text.
// docs/career-mode.md section 15K has the plan.
import * as E from './era.js';

export const BANDS=['1980s','1990s','2000s','2010s','2020s','future'];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// ---------- seeded picks (never the game's dice) ----------
function hash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
export function seeded(text){let a=hash(text)||1;return()=>{a^=a<<13;a>>>=0;a^=a>>>17;a^=a<<5;a>>>=0;return a/4294967296;};}
const pick=(list,r)=>list[Math.floor(r()*list.length)];

// ---------- the eras' words ----------
// Inspired by each era, not strict rules: most words carry on for decades. Placeholders in lines use these.
export const LEXICON={
  '1980s':{name:'The Pioneers',words:['fresh','dope','def','crew','rock the mic','sucker MC','get busy'],good:['fresh','def','dope'],bro:['homeboy','B'],block:'block'},
  '1990s':{name:'The Golden Age',words:['word','mad nice','ill','wack','heads','represent','props','underground'],good:['ill','dope','mad nice'],bro:['son','B'],block:'block'},
  '2000s':{name:'The Commercial Era',words:['holla','heat','grind','mixtape','buzz','heavy rotation','get your money'],good:['heat','hot','crazy'],bro:['dawg','homie'],block:'hood'},
  '2010s':{name:'The Digital Revolution',words:['clout','wave','fire','slept on','cosign','trending','turn up'],good:['fire','hard','a wave'],bro:['bro','fam'],block:'city'},
  '2020s':{name:'The Streaming Era',words:['no cap','locked in','fell off','cooked','motion','engagement','viral'],good:['fire','crazy','hard'],bro:['bro','gang'],block:'city'},
  future:{name:'The Next Wave',words:['the circuits','resonating','presence','synth-cut','phased out','activate','signal'],good:['resonant','clean signal','fire'],bro:['bro','gang'],block:'city'}
};
// Words that belong to a technology or a later year. Nobody says them before then.
export const LATE=[
  [/\bviral\b/i,2008],[/\bfollowers?\b/i,2008],[/\bDMs?\b/,2008],[/\btrending\b/i,2008],[/\btimeline\b/i,2008],[/\bpost(ing|ed)\b/i,2008],
  [/\bclout\b/i,2010],[/\bstream(s|ing|ed|er)?\b/i,2011],[/\blive ?stream/i,2016],[/\bplaylists?\b/i,2013],[/\bpre-?sav/i,2013],
  [/\bblogs?\b/i,2003],[/\bpodcasts?\b/i,2005],[/\bemails?\b/i,1996],[/\bonline\b|\binternet\b|\blog off\b/i,1996],[/\bforums?\b/i,1998],
  [/\btext(s|ed)? (me|back|you)\b|\btexting\b/i,1999],[/\bdownloads?\b/i,2001],[/\bsnippets?\b/i,2011],[/\bengagement\b/i,2011],[/\balgorithms?\b/i,2011],
  [/\bclip (that|it)\b|\bclipped\b|\bcan clip\b|\byour clips\b/i,2008],[/\b(doesn't|don't|didn't) trend\b|\bon every page\b/i,2008],[/\bin the comments\b|\bthe comments are\b/i,2006],
  [/\bviews\b/i,2006],[/\bngl\b/i,2014],[/\bno cap\b/i,2017],[/\blocked in\b|\block in\b/i,2017],[/\bleft on read\b/i,2011],[/\bCDs?\b/,1990],
  [/\bthe circuits\b|\bcircuits\b|\bresonat/i,2033],[/\bsynth-cut\b|\bactivat(e|ion)\b/i,2033]
];
// The first wording that belongs in this year: newest first, the plain one last.
export const inYear=(state,...ways)=>ways.find(t=>fits(state,t))??ways.at(-1);
// Whether a line can be said in this year.
export function fits(state,text,year=E.year(state)){return !LATE.some(([re,y])=>year<y&&re.test(text));}
export function anachronisms(text,year){return LATE.filter(([re,y])=>year<y&&re.test(text)).map(([re,y])=>({word:text.match(re)[0],from:y}));}
export const band=year=>{const id=E.eraOf(year);return BANDS.includes(id)?id:'2020s';};

// ---------- the interface's words ----------
// The stats stay the same; the words change with the year (and with the technology, not the decade).
export const TERMS={
  popularity:[[0,'Name recognition'],[2000,'Industry buzz'],[2008,'Followers and reach'],[2033,'Signal']],
  Plays:[[0,'Record and tape sales'],[2000,'CD and digital sales'],[2011,'Streams'],[2033,'Circuit plays']],
  plays:[[0,'record and tape sales'],[2000,'CD and digital sales'],[2011,'streams'],[2033,'circuit plays']],
  unit:[[0,'sales'],[2000,'sales'],[2011,'streams'],[2033,'plays']],
  listen:[[0,'buy'],[2011,'stream'],[2033,'play']],
  income:[[0,'Record sales'],[2000,'CD and digital sales'],[2011,'Streaming income'],[2033,'Circuit income']],
  promotion:[[0,'Street teams'],[2000,'Mixtape campaigns and blogs'],[2011,'Digital campaigns'],[2033,'Activations']],
  promo:[[0,'street team push'],[2000,'mixtape campaign'],[2011,'digital campaign'],[2033,'activation']],
  feedback:[[0,'Street reaction'],[1998,'Forum talk'],[2008,'Social engagement'],[2033,'Resonance']],
  preview:[[0,'Demo tape'],[2000,'Promo CD or MP3'],[2011,'Snippet'],[2033,'Preview cut']],
  viral:[[0,'Word-of-mouth breakthrough'],[2000,'Internet buzz'],[2008,'Trending'],[2033,'Resonating']],
  discovery:[[0,'Radio and record stores'],[2000,'Radio, TV and blogs'],[2011,'Streaming algorithms'],[2033,'Circuit curators']],
  charts:[[0,'Published sales charts'],[2000,'Sales and digital charts'],[2011,'Heat Check']],
  messages:[[0,'Calls and voicemail'],[1999,'Texts and email'],[2008,'DMs'],[2023,'Notifications']],
  pitch:[[0,'on the radio and into the stores'],[2000,'on the radio and the mixtape scene'],[2013,'onto playlists'],[2033,'onto the curated circuits']],
  media:[[0,'Radio, magazines and word of mouth'],[2003,'Blogs, forums and clips'],[2008,'Blogs, feeds and clips'],[2033,'Circuits and presences']]
};
export function term(state,concept,year=E.year(state)){const t=TERMS[concept];if(!t)return concept;let w=t[0][1];for(const [y,x] of t)if(year>=y)w=x;return w;}

// ---------- who talks how ----------
// gen: the year they came up, counted from the start of your career (negative is older). home: 'local' is your
// own scene. The numbers are 0–100, except profanity (0–3; the game's text stays mild whatever it says).
const P=(o)=>({formality:40,directness:60,humor:40,confidence:60,expressiveness:50,professionalism:50,profanity:1,adaptability:50,home:'local',gen:0,...o});
export const PROFILES={
  tez:P({role:'producer',style:'producer',gen:-3,humor:55,expressiveness:60,adaptability:65}),
  'young-kade':P({role:'rapper',style:'friend',gen:0,formality:10,expressiveness:85,humor:60,professionalism:25,adaptability:80}),
  saint:P({role:'rapper',style:'purist',gen:-2,formality:55,directness:75,humor:20,professionalism:60,profanity:0,adaptability:25}),
  crash:P({role:'rapper',style:'provocateur',gen:2,formality:5,directness:95,humor:70,confidence:95,expressiveness:80,professionalism:10,profanity:3,adaptability:95}),
  bishop:P({role:'label founder',style:'veteran',gen:-20,formality:75,directness:70,humor:15,confidence:90,expressiveness:25,professionalism:90,profanity:0,adaptability:30}),
  nyx:P({role:'battle rapper',style:'battle',gen:0,formality:20,directness:90,humor:50,confidence:85,profanity:2,adaptability:55}),
  'king-dre':P({role:'rapper',style:'independent',gen:-11,formality:35,directness:70,confidence:85,professionalism:70,adaptability:35}),
  'rico-v':P({role:'rapper',style:'commercial',gen:-4,formality:30,directness:35,humor:55,confidence:90,expressiveness:70,professionalism:75,adaptability:90}),
  'theo-banks':P({role:'A&R scout',style:'scout',gen:-8,formality:45,directness:55,humor:45,professionalism:70,adaptability:75}),
  'julian-hale':P({role:'manager',style:'business',gen:-12,formality:70,directness:70,humor:25,professionalism:90,profanity:0,adaptability:60}),
  'victor-sterling':P({role:'chairman',style:'business',gen:-25,home:'New York',formality:90,directness:65,humor:10,professionalism:95,profanity:0,adaptability:40}),
  'celeste-moreau':P({role:'label head',style:'business',gen:-10,formality:65,directness:35,humor:40,professionalism:85,profanity:0,adaptability:70}),
  'rafi-ortiz':P({role:'label head',style:'business',gen:-5,formality:35,directness:70,humor:60,expressiveness:75,professionalism:65,adaptability:90}),
  'marcus-reid':P({role:'label head',style:'veteran',gen:-15,formality:60,directness:55,humor:35,professionalism:80,profanity:0,adaptability:35}),
  'andrea-wells':P({role:'lawyer',style:'legal',gen:-10,formality:95,directness:85,humor:15,expressiveness:20,professionalism:100,profanity:0,adaptability:50}),
  ken:P({role:'mix engineer',style:'engineer',gen:-12,formality:60,directness:60,humor:20,expressiveness:15,professionalism:90,profanity:0,adaptability:50}),
  otis:P({role:'producer',style:'producer',gen:-25,formality:30,humor:65,expressiveness:60,adaptability:15}),
  metro:P({role:'producer',style:'producer',gen:-2,formality:50,confidence:85,professionalism:85,adaptability:85}),
  'mara-vale':P({role:'producer',style:'producer',gen:-3,home:'London',formality:45,directness:45,humor:35,confidence:70,expressiveness:55,professionalism:80,profanity:0,adaptability:85}),
  'damon-daylight':P({role:'producer',style:'producer',gen:-15,home:'Los Angeles',formality:25,directness:50,humor:50,confidence:75,expressiveness:70,professionalism:75,adaptability:35}),
  'malik-redline':P({role:'producer',style:'producer',gen:1,home:'Atlanta',formality:15,directness:85,humor:45,confidence:95,expressiveness:75,professionalism:60,adaptability:80}),
  'jules-low-tide':P({role:'producer',style:'producer',gen:-9,home:'Houston',formality:25,directness:40,humor:45,confidence:60,expressiveness:70,professionalism:75,adaptability:45}),
  'imani-offgrid':P({role:'producer',style:'producer',gen:-4,home:'Detroit',formality:30,directness:90,humor:30,confidence:80,expressiveness:40,professionalism:70,adaptability:60}),
  ray:P({role:'host',style:'host',gen:-30,formality:55,directness:50,humor:40,professionalism:75,profanity:0,adaptability:15}),
  mook:P({role:'host',style:'host',gen:-18,formality:10,directness:90,humor:75,expressiveness:85,profanity:2,adaptability:35}),
  kai:P({role:'host',style:'host',gen:-1,formality:25,humor:55,adaptability:85}),
  danny:P({role:'host',style:'host',gen:-8,formality:20,directness:85,humor:60,expressiveness:90,confidence:85,profanity:1,adaptability:80}),
  tasha:P({role:'host',style:'host',gen:2,formality:15,humor:70,expressiveness:90,profanity:1,adaptability:100}),
  dana:P({role:'host',style:'host',gen:-10,formality:70,directness:35,humor:35,professionalism:90,profanity:0,adaptability:60}),
  'marcellus-graves':P({role:'label founder',style:'mogul',gen:-15,home:'Los Angeles',formality:45,directness:95,humor:10,confidence:100,expressiveness:30,professionalism:60,profanity:1,adaptability:40}),
  'darius-baptiste':P({role:'label founder',style:'mogul',gen:-10,home:'Houston',formality:20,directness:70,humor:65,confidence:100,expressiveness:90,professionalism:55,profanity:2,adaptability:75}),
  'victoria-sterling':P({role:'label CEO',style:'business',gen:-12,home:'New York',formality:90,directness:85,humor:15,confidence:90,expressiveness:20,professionalism:100,profanity:0,adaptability:85}),
  'leon-mercer':P({role:'gatekeeper',style:'veteran',gen:-28,formality:70,directness:30,humor:30,confidence:85,expressiveness:20,professionalism:90,profanity:0,adaptability:40}),
  'malcolm-ellis':P({role:'label founder',style:'independent',gen:-12,formality:35,directness:70,humor:50,confidence:65,expressiveness:60,professionalism:75,profanity:0,adaptability:65}),
  'ray-voss':P({role:'manager',style:'business',gen:-14,home:'Los Angeles',formality:50,directness:45,humor:65,confidence:90,expressiveness:80,professionalism:65,profanity:1,adaptability:80}),
  'curtis-walker':P({role:'promoter',style:'business',gen:-12,formality:15,directness:75,humor:80,confidence:95,expressiveness:95,professionalism:35,profanity:2,adaptability:60}),
  'naomi-cross':P({role:'A&R',style:'scout',gen:-4,formality:60,directness:75,humor:35,confidence:80,expressiveness:55,professionalism:90,profanity:0,adaptability:85}),
  'reggie-knox':P({role:'venue owner',style:'veteran',gen:-22,formality:40,directness:80,humor:35,confidence:80,expressiveness:40,professionalism:70,profanity:1,adaptability:35}),
  'dj-echo':P({role:'DJ',style:'producer',gen:-1,formality:20,directness:65,humor:60,confidence:80,expressiveness:70,professionalism:70,profanity:1,adaptability:85}),
  'mc-showtime':P({role:'host',style:'host',gen:-3,formality:10,directness:80,humor:85,confidence:95,expressiveness:100,professionalism:50,profanity:1,adaptability:70}),
  'marcus-vega':P({role:'promoter',style:'business',gen:-10,formality:55,directness:70,humor:55,confidence:80,expressiveness:70,professionalism:85,profanity:0,adaptability:65}),
  fan:P({role:'fan',style:'fan',gen:0,formality:5,adaptability:100,profanity:1}),
  critic:P({role:'critic',style:'critic',gen:-10,formality:80,directness:70,humor:30,professionalism:85,profanity:0,adaptability:50})
};
export const LABEL_EXECS={sterling:'victoria-sterling',crown:'bishop',crossline:'celeste-moreau',neon:'rafi-ortiz',foundation:'marcus-reid','iron-crown':'marcellus-graves','dynasty-cash':'darius-baptiste',freehold:'malcolm-ellis'};
export const profile=id=>PROFILES[id]??PROFILES.fan;
// The year a speaker's words come from: the year they came up, moved toward now by how readily they adapt.
export function voiceYear(state,id,now=E.year(state)){
  const p=profile(id),up=state.startYear+p.gen;
  return Math.min(now,Math.round(up+p.adaptability/100*Math.max(0,now-up)));
}

// ---------- where you're from ----------
// A word now and then, from the speaker's own hometown. Never written-out accents.
export const REGIONS={
  'New York':{bro:['B','son'],block:'block'},
  'Los Angeles':{bro:['homie'],block:'neighborhood'},
  Atlanta:{good:['hard'],block:'city'},
  Chicago:{bro:['joe'],block:'city'},
  Houston:{bro:['bruh'],block:'city'},
  Detroit:{bro:['dawg'],block:'city'},
  London:{bro:['bruv','fam'],good:['hard','sick'],block:'ends'},
  Toronto:{bro:['fam'],good:['hard'],block:'city'}
};
const SOFTEN={'1980s':'No disrespect, but ','1990s':'I\'m just saying, ','2000s':'Real talk, ','2010s':'Not gonna lie, ','2020s':'Lowkey, ',future:'With respect, '};
const QUIP={'1980s':'Don\'t let it go to your head.','1990s':'Don\'t get a big head now.','2000s':'Don\'t go Hollywood on me.','2010s':'Don\'t let the clout get to you.','2020s':'Don\'t let it go to your head, superstar.',future:'Stay grounded, signal and all.'};
const POSITIVE=new Set(['impressed','pleased','proud','excited','happy']),NEGATIVE=new Set(['disappointed','angry','skeptical','hurt','worried']);

// ---------- events ----------
// variations: lines by band; by: lines for one speaker or one style (an array, or lines by band); any: a line for
// any year. Each line is a template: {you} {song} {grade} {rival} {label} {outlet}, plus {good} {bro} {block}
// from the speaker's words and {plays} {Plays} {promo} {listen} {pitch} from this year's terms.
export const EVENTS={
  producer_impressed:{intent:'offer_recording_session',emotion:'impressed',important:true,variations:{
    '1980s':['That demo was {good}. Come rock the mic downstairs.','You got busy on that one. Let\'s cut it for real.','That\'s a {good} demo. The whole crew is gonna want a copy.'],
    '1990s':['That record is dope. Let\'s get a session going.','Word, that\'s mad nice. Come through the studio.','You represented on that one. Let\'s lay it down right.'],
    '2000s':['You\'ve got some heat. Holla at me.','That\'s heat right there. Let\'s get it in the booth.','Keep grinding like that and we got a hit. Holla at me.'],
    '2010s':['That track is fire. Let\'s get in the lab.','Okay, that\'s a wave. Let\'s get in the studio.','You\'re slept on, but not for long. Lab, tonight.'],
    '2020s':['That track is fire. Let\'s lock in.','No cap, that\'s the best thing you\'ve made. Let\'s lock in.','You\'re cooking. Pull up to the studio.'],
    future:['That cut is resonating already. Let\'s build on it.','Clean signal on that one. The studio\'s open.','That\'s a real one. Let\'s cut another before the circuits catch up.']}},
  producer_rough:{intent:'encourage',emotion:'skeptical',variations:{
    '1980s':['It\'s rough. Everybody\'s first demo is rough.','Not there yet, but you got busy. That counts.'],
    '1990s':['It\'s rough, not gonna lie. Everybody\'s first tape is rough.','Not wack, just raw. We fix that on the next one.'],
    '2000s':['Rough, but the grind starts somewhere.','It ain\'t heat yet. Keep grinding.'],
    '2010s':['Rough, not gonna lie. Everybody\'s first one is rough.','It\'s not fire yet. It\'s a start.'],
    '2020s':['It\'s rough, ngl. Everybody\'s first demo is rough.','Not there yet. Lock in and the next one hits.'],
    future:['Low signal for now. Every first cut is rough.','It\'s rough. The next one resonates.']}},
  producer_put_it_out:{intent:'release',emotion:'pleased',variations:{
    '1980s':['Don\'t sit on it. Press up some tapes and get it to the DJs. {Plays} pay, a little.','Get it to the DJs and the record stores. {Plays} pay, a little.'],
    '1990s':['Don\'t sit on it. Get it on tape and into the record stores. {Plays} pay, a little.','Get it to the DJs and the mom-and-pop stores. Heads will find it. {Plays} pay, a little.'],
    '2000s':['Don\'t sit on it. Put it on a mixtape and get it out there. {Plays} pay, a little.','Burn some copies and get it to the DJs. {Plays} pay, a little.'],
    '2010s':['Don\'t sit on it. Put it out from your laptop. {Plays} pay, a little.','Put it out. Let the blogs find it. {Plays} pay, a little.'],
    '2020s':['Don\'t sit on it. Drop it and let people hear it. {Plays} pay, a little.','Drop it tonight. {Plays} pay, a little, and motion pays more.'],
    future:['Don\'t sit on it. Push it to the circuits. {Plays} pay, a little.','Release it and let it resonate. {Plays} pay, a little.']}},
  producer_get_seen:{intent:'perform',emotion:'neutral',variations:{
    '1980s':['It\'s out. Nobody knows who you are yet, and a record alone won\'t fix that. The Underground has an open mic every month. Rock the mic and make them remember your name.'],
    '1990s':['It\'s out. Now nobody knows who you are, and a tape won\'t fix that on its own. The Underground has an open mic every month. Get on that stage and represent.'],
    '2000s':['It\'s out. Nobody knows you yet, and {plays} won\'t fix that on their own. The Underground has an open mic every month. Get on that stage and build your buzz.'],
    '2010s':['It\'s out. Now nobody knows who you are, and {plays} won\'t fix that on their own. The Underground has an open mic every month. Get on that stage and make them remember your name.'],
    '2020s':['It\'s out. Now nobody knows who you are, and {plays} won\'t fix that on their own. The Underground has an open mic every month. Get on that stage and get some motion.'],
    future:['It\'s out. Nobody\'s tuned in yet, and {plays} won\'t fix that alone. The Underground still runs an open mic every month. A real stage. Go make them remember your name.']}},
  producer_show_good:{intent:'praise',emotion:'pleased',variations:{
    '1980s':['The whole {block} is talking about you rocking the mic. Grade {grade}! That\'s how it starts.'],
    '1990s':['Heads are talking about your set. Grade {grade}! Props. That\'s how it starts.'],
    '2000s':['People are talking about your set. Grade {grade}! That\'s buzz. That\'s how it starts.'],
    '2010s':['People are posting about your set. Grade {grade}! That\'s how it starts.'],
    '2020s':['People are posting clips of your set. Grade {grade}! That\'s how it starts.'],
    future:['Your set is resonating. Grade {grade}! That\'s how it starts.']}},
  producer_show_bad:{intent:'encourage',emotion:'skeptical',any:['Grade {grade}. The crowd wasn\'t sold yet. That\'s what next month is for.','Grade {grade}. You\'ll get them next time. Keep at it.']},
  producer_signoff:{intent:'none',emotion:'neutral',variations:{
    '1980s':['That\'s all I\'ve got for you. Write, record, release, perform, and keep the rent paid. Sleep when the moves run out. I\'ll call you.'],
    '1990s':['That\'s all I\'ve got for you. Write, record, release, perform, and keep the rent paid. Sleep when the moves run out. I\'ll page you.'],
    '2000s':['That\'s all I\'ve got for you. Write, record, release, perform, and keep the rent paid. Sleep when the moves run out. I\'ll hit you up.'],
    '2010s':['That\'s all I\'ve got for you. Write, record, release, perform, and keep the rent paid. Sleep when the moves run out. I\'ll hit you up.']}},
  breakout_producer:{intent:'offer_recording_session',emotion:'excited',important:true,variations:{
    '1980s':['Whole {block}\'s talking about you rocking the mic. Let\'s cut another one while it\'s hot.','"{song}" is on every radio on the {block}. Let\'s get back in while it\'s hot.','DJs keep asking for "{song}". This is the moment. Studio, tonight.'],
    '1990s':['Word is you\'re mad nice. Heads are asking for a tape. Let\'s get in the studio.','"{song}" is in heavy rotation and the heads are talking. Let\'s strike while it\'s hot.','Mad people asking about "{song}". Props. Now let\'s give them more.'],
    '2000s':['Your record\'s everywhere. We keep grinding, we might have a hit.','"{song}" got buzz in every club. Keep grinding, we got a hit on our hands.','Holla. "{song}" is on the radio and every mixtape. Let\'s get your money.'],
    '2010s':['That song is fire. The blogs were sleeping on you, but that\'s about to change.','"{song}" is trending. Let\'s ride the wave and get back in the lab.','Everybody\'s posting "{song}". This is the wave. Lab, tonight.'],
    '2020s':['"{song}" is doing numbers. Let\'s lock in while you\'ve got motion. We need a strong single and a proper {promo}.','"{song}" is going viral. Drop something while you\'ve got motion.','"{song}" is everywhere, no cap. Lock in. We don\'t waste motion.'],
    future:['"{song}" got picked up across the global circuits. Let\'s activate a release campaign.','"{song}" is resonating everywhere. Let\'s activate while the signal\'s hot.','The circuits can\'t get enough of "{song}". Let\'s cut the next one now.']}},
  breakout_headline:{intent:'news',emotion:'neutral',important:true,variations:{
    '1980s':['Local MC Turns Heads: {you}\'s "{song}" Is the Talk of the Block','DJs Can\'t Stop Spinning {you}\'s "{song}"','Who Is {you}? "{song}" Fills the Neighborhood Jams'],
    '1990s':['Underground Buzz Builds Around {you}','"{song}" Moves From the Underground to Radio Rotation','Heads Give {you} Their Props for "{song}"'],
    '2000s':['{you}\'s Buzz Reaches the Labels','"{song}" in Heavy Rotation Across the City','Internet Buzz: Who Is {you}?'],
    '2010s':['{you} Trending After "{song}"','"{song}" Is the Blogs\' New Favorite','Everybody Is Posting {you}\'s "{song}"'],
    '2020s':['{you} Goes Viral, Attracts Growing Industry Interest','"{song}" Is Everywhere. Labels Are Watching.','{you} Has Motion, and "{song}" Proves It'],
    future:['{you} Resonates Across Global Circuits','"{song}" Lights Up the Circuits','Every Circuit Wants {you}']}},
  // The same song, as each kind of person hears it.
  peer_song_good:{intent:'react',emotion:'pleased',important:true,any:['"{song}" is {good}. Keep going.','Heard "{song}". That\'s a real record.','"{song}" is your best yet.'],by:{
    purist:['Clean writing on "{song}". Every bar earns its spot.','That second verse on "{song}" is real penmanship. Respect.','"{song}" says something. Not many records do.'],
    provocateur:['Okay, "{song}" is {good}. Don\'t let it go to your head.','Fine. "{song}" is {good}. I said it once.','"{song}" is {good}. Annoying, honestly.'],
    veteran:['"{song}" is a professional record. That\'s how you build a catalog.','Good record. Now do it again. That\'s the job.','"{song}" is the kind of record people still play in ten years.'],
    friend:['{bro}, "{song}" is {good}! The whole {block} is playing it.','Told everybody you were next. "{song}" proves it.','{bro}! "{song}"?? You did that.'],
    battle:['The punchlines on "{song}" hit. I\'d hate to face that verse.','Your delivery on "{song}" is sharp. Battle-ready.','"{song}" has bars. Real ones. Respect.'],
    business:['"{song}" is a record we can build a campaign around.','Good record, good numbers. That\'s leverage.','"{song}" moves. That opens doors.'],
    independent:['"{song}", and you own it. That\'s the way.','Real record. Keep it in your own hands.','"{song}" sounds like you. Nobody told you what to do. Good.'],
    commercial:['"{song}" has a hook. That\'s money.','Radio\'s gonna love "{song}". Welcome to the big leagues.','"{song}" sounds expensive. I see you.']}},
  peer_song_bad:{intent:'react',emotion:'disappointed',important:true,any:['"{song}" isn\'t your best. Next one.','Heard "{song}". You\'ve got better in you.','"{song}" didn\'t land. It happens.'],by:{
    purist:['You\'ve got something to say, but you\'re wasting too many bars getting there.','"{song}" has ideas. The writing isn\'t there yet.','Half the lines on "{song}" are filler. You\'re better than filler.'],
    provocateur:['Man, this ain\'t it. You really thought this was the one?','"{song}"? That\'s what we\'re doing now?','I listened to "{song}" so nobody else has to.'],
    veteran:['The talent is there. The question is whether this record justifies the investment.','"{song}" won\'t hurt you. It won\'t help you either.','Every career has a "{song}". Don\'t make two.'],
    friend:['{bro}, I know you can do better than this. Let\'s get back in the studio.','"{song}" ain\'t your best, {bro}. Next one.','Love you, {bro}, but "{song}" ain\'t it. We go again.'],
    battle:['Your delivery is solid, but those punchlines aren\'t hitting. Rewrite the second verse.','"{song}" needs sharper bars. I\'d have eaten that verse alive.','The flow on "{song}" is fine. The punchlines are asleep.'],
    business:['It\'s not a bad record, but I don\'t think this is the single we should build the campaign around.','"{song}" is fine. Fine doesn\'t move numbers.','We learn from "{song}" and we move on. Quickly.'],
    independent:['"{song}" sounds rushed. Owning it means owning the quality too.','Take your time with the next one. Nobody\'s rushing you.','"{song}"? Slow down. Do it right.'],
    commercial:['No hook, no radio. "{song}" needed a chorus.','"{song}" is for the heads. Heads don\'t pay rent.','Where\'s the single on "{song}"? I can\'t find it.']}},
  kade_hello:{intent:'none',emotion:'excited',any:['Yo! Heard you finally set up the mic. Day ones, remember? When you blow up, I\'m on the first plane with you.','Heard you got a mic for real now. Day ones. Don\'t forget the {block} when you blow up.']},
  kade_release:{intent:'none',emotion:'proud',variations:{
    '1980s':['Played "{song}" on my boombox all down the {block}. They\'re asking who you are. Told them I knew first.'],
    '1990s':['Dubbed "{song}" for the whole {block}. Heads are asking who you are. Told them I knew first.'],
    '2000s':['Burned "{song}" for everybody I know. They\'re asking who you are. Told them I knew first.'],
    '2010s':['Posted "{song}" everywhere. They\'re asking who you are. Told them I knew first.'],
    '2020s':['Played "{song}" for the whole {block}. They\'re asking who you are. Told them I knew first.'],
    future:['Sent "{song}" to everybody on my circuit. They\'re asking who you are. Told them I knew first.']}},
  kade_ignored:{intent:'none',emotion:'hurt',variations:{
    '1980s':['Called you three times. Guess you\'re too busy to call back now.'],
    '1990s':['Paged you three times. Guess you\'re too busy now.'],
    '2000s':['Guess you\'re too busy to text back now.'],
    '2010s':['Left on read. Okay. I see how it is.'],
    '2020s':['Left on read. Cool.'],
    future:['Saw you got my message. Cool.']}},
  exec_breakout:{intent:'react',emotion:'pleased',important:true,variations:{
    '1980s':['Every DJ in town wants "{song}". This is what we signed you for.','"{song}" is moving units. This is what we signed you for.','Stores can\'t keep "{song}" on the shelves. Keep it coming.'],
    '1990s':['"{song}" is in heavy rotation. This is what we signed you for.','Stores keep reordering "{song}". This is what we signed you for.','"{song}" is on every station. Keep it coming.'],
    '2000s':['"{song}" is on every station and every mixtape. This is what we signed you for.','"{song}" is selling. This is what we signed you for.','The clubs and the radio both want "{song}". Keep it coming.'],
    '2010s':['"{song}" is trending everywhere. This is what we signed you for.','"{song}" is all over the blogs and the radio. This is what we signed you for.','Everybody wants "{song}". Keep it coming.'],
    '2020s':['Every playlist wants "{song}". This is what we signed you for.','"{song}" is doing real numbers. This is what we signed you for.','"{song}" went viral and stayed there. Keep it coming.'],
    future:['"{song}" is on every circuit. This is what we signed you for.','"{song}" is resonating worldwide. This is what we signed you for.','The circuits want more "{song}". Keep it coming.']}},
  exec_good:{intent:'react',emotion:'pleased',any:['"{song}" is the kind of record we can work. Keep them coming.','We can sell "{song}". More like that.','"{song}" works. Keep that standard.']},
  exec_bad:{intent:'react',emotion:'skeptical',any:['"{song}" didn\'t move the needle. We need more than that.','"{song}" isn\'t working. We need a single.','"{song}" stalled. I need you to do better.']},
  scout_good:{intent:'react',emotion:'pleased',any:['People in the buildings are playing "{song}" in meetings. Keep this up.','"{song}" got passed around two offices this week. Keep going.']},
  scout_fine:{intent:'react',emotion:'skeptical',any:['"{song}" is fine. Fine doesn\'t get you signed.','"{song}" is okay. The labels want more than okay.']},
  scout_bad:{intent:'react',emotion:'disappointed',any:['Labels heard "{song}". Let\'s say they\'re waiting for the next one.','"{song}" didn\'t land upstairs. Next one.']},
  // Phase 7.6: the new faces in the business, the first time each reaches out (industry.js).
  industry_intro:{intent:'introduce',emotion:'neutral',important:true,any:['I\'ve been hearing your name. We should talk sometime.'],by:{
    'marcellus-graves':['This is Marcellus Graves. Iron Crown. I take care of mine, and mine take care of me. I\'m watching how you move.',
      'Marcellus Graves. People call me Titan. I don\'t chase artists. I\'m telling you I noticed. That should mean something.',
      'Graves. Iron Crown. Everybody in this city knows my name. Now I know yours. Don\'t make me regret learning it.'],
    'darius-baptiste':['Darius Baptiste, Dynasty Cash. Big Bank to my friends. I find talent before anybody, and I make it famous. You\'re on my list.',
      'Big Bank. Dynasty Cash. Your {plays} got my attention, and that\'s hard to do. Let\'s talk money soon.',
      'Darius Baptiste. I don\'t sign artists, I build empires. You could be a piece of one. Think about it.'],
    'victoria-sterling':['Victoria Sterling. I run Sterling day to day. Your {plays} came across my desk this morning. Keep them going this way and we\'ll meet.',
      'This is Victoria Sterling. I don\'t take meetings on potential. Show me {plays} and I\'ll make the time.',
      'Victoria Sterling, Sterling Music Group. My team flagged you. I read every flag. This is me saying I read yours.'],
    'leon-mercer':['Leon Mercer. You don\'t know me. That\'s how I like it. A few people I trust mentioned your name. Keep doing what you\'re doing.',
      'My name is Leon Mercer. I\'ve been in this business longer than you\'ve been alive. I like what I hear. We\'ll speak again.',
      'Leon Mercer. Most doors in this business have my fingerprints on them. Yours is still closed. For now.'],
    'malcolm-ellis':['Mack Ellis. I run a small label out of a loft. Fair splits, your masters stay yours, and nobody tells you what to sound like. Not much money, though. Just so you know where I stand.',
      'This is Mack Ellis. I\'m independent, and I keep it that way. I heard what you\'re doing on your own. Respect. If you ever want a partner and not a boss, call me.',
      'Mack Ellis. I put out records I believe in and I pay people what they\'re owed. That\'s rarer than it should be. Your stuff is real. Keep it that way.'],
    'ray-voss':['Ray Voss. Everybody calls me Voss. I don\'t do deals on napkins. I do them in rooms you can\'t get into yet. Call me when you\'re tired of booking yourself.',
      'Voss here. I manage people you\'ve heard of. I\'d like to manage someone everybody\'s going to hear of. Lunch sometime?',
      'Ray Voss. Talent gets you noticed. Management gets you paid. You\'ve got the first part handled. Think about the second.'],
    'curtis-walker':['Curtis Walker. Promoter. People call me Crown. I saw you work a room. I\'ve got rooms ten times that size. We\'ll talk.',
      'Curtis Walker here. I put on the biggest shows in this city. You\'ve got something on a stage. Stay ready.',
      'Crown. Curtis Walker. Every big night in this town goes through me. Keep packing those little rooms and I\'ll find you a bigger one.'],
    'naomi-cross':['Naomi Cross, senior A&R at Sterling. Theo isn\'t the only one listening. I don\'t make promises. I make cases. Keep giving me reasons.',
      'Naomi Cross, Sterling A&R. I bring artists into that building and I fight for them once they\'re in. You\'re on my radar.',
      'This is Naomi Cross at Sterling. I heard your last three songs back to back. Keep that up and I\'ll be the one in the room saying your name.']}},
  danny_noise:{intent:'react',emotion:'excited',any:['Everybody\'s calling about "{song}". Is it a hit or is it hype? Wave 97.1 wants to know.','My phones won\'t stop about "{song}". Love it or hate it, people are TALKING.','"{song}"! The city can\'t decide, and I love it. Call in!','Half my callers love "{song}". The other half want to fight about it.']},
  danny_diss:{intent:'react',emotion:'excited',any:['"{song}" just went at {rival}! Lines are lit. Pick up the phone!','{you} went at {rival} on "{song}"! Phones are ringing off the hook!','"{song}" is aimed at {rival}, and the whole city heard it. Call in!']},
  // An old head and a younger host disagree on air about the year's debate. Keyed by the speaker's own words.
  host_old_take:{intent:'none',emotion:'neutral',variations:{
    '1980s':['Back when I started, we didn\'t argue about this. You rocked the mic or you didn\'t.','In my day the crowd told you everything you needed to know.'],
    '1990s':['Back in my day, a record was a record. Heads didn\'t need numbers to know what was dope.','When I came up, you earned your props one tape at a time.'],
    '2000s':['When I came up, you proved it on mixtapes. Grind first, talk later.','Back then it was heavy rotation or nothing. Simpler times.'],
    '2010s':['When I came up, the blogs decided. Now it\'s all numbers.','We built it ourselves on the internet. Y\'all have it easy.'],
    '2020s':['Respectfully, it\'s different now. You need the old rules and the new ones.'],
    future:['Every era thinks the next one is ruining it. I\'m keeping an open mind.']}},
  host_new_take:{intent:'none',emotion:'neutral',variations:{
    '1980s':['Times change. Even rap changes.'],
    '1990s':['Come on, the game moves. You move with it or you get left.'],
    '2000s':['That\'s old-head talk. The game is different now.'],
    '2010s':['Respectfully, that\'s old-head talk. The internet changed everything.'],
    '2020s':['Respectfully, that\'s old-head talk. The numbers ARE the conversation now.','With love: nobody waits for a magazine anymore.'],
    future:['The circuits changed the game. The old rules don\'t apply.']}},
  manager_hello:{intent:'offer_management',emotion:'neutral',any:['Julian Hale. I manage independent artists, and I\'ve been watching your numbers. You don\'t need a label. You need someone to run the business so you can make records. I take 15%, I book real rooms, and I get your songs {pitch}.']},
  manager_again:{intent:'offer_management',emotion:'neutral',any:['Still independent? Good. My offer stands. 15%, bigger rooms, your songs {pitch}, cheaper studio time.']}
};

// ---------- the resolver ----------
// The lines that can be said: the speaker's own, then their style's, then the era's, then any year's. Within a set
// by band, the speaker's band first, then the nearest earlier and later ones, skipping lines the year can't have yet.
function linesFor(state,ev,id,style,b,now){
  const ok=list=>{const l=(list??[]).filter(t=>fits(state,t,now));return l.length?l:null;};
  const from=x=>{
    if(!x)return null;if(Array.isArray(x))return ok(x);
    const i=BANDS.indexOf(b);if(ok(x[b]))return ok(x[b]);
    for(let d=1;d<BANDS.length;d++){const e=ok(x[BANDS[i-d]]);if(e)return e;const l=ok(x[BANDS[i+d]]);if(l)return l;}
    return null;
  };
  return from(ev.by?.[id])??from(ev.by?.[style])??from(ev.variations)??ok(ev.any)??[];
}
// The words a speaker fills a template with.
function words(state,id,b,r,now){
  const p=profile(id),lex=LEXICON[b],home=p.home==='local'?state.build?.scene:p.home,reg=p.formality<60?REGIONS[home]:null;
  return {good:pick(reg?.good&&r()<.5?reg.good:lex.good,r),bro:pick(reg?.bro&&r()<.6?reg.bro:lex.bro,r),block:reg?.block??lex.block,
    plays:term(state,'plays',now),Plays:term(state,'Plays',now),promo:term(state,'promo',now),listen:term(state,'listen',now),pitch:term(state,'pitch',now),
    you:state.build?.name?.trim()||'THE UNKNOWN'};
}
export const fill=(text,vars)=>text.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m);
// A line for this event, said by this speaker. Pure: the same career, month, event and speaker give the same line.
// opts: speaker (a profile id), vars, emotion, salt (to pick a different line), avoid (lines to skip), year.
export function line(state,eventId,{speaker=null,vars={},emotion=null,salt='',avoid=[],year=null}={}){
  const ev=EVENTS[eventId];if(!ev)throw new Error(`No dialogue event ${eventId}`);
  const now=year??E.year(state),id=speaker??'fan',p=profile(id),b=band(speaker?voiceYear(state,id,now):now);
  const r=seeded(`${state.artistId??state.build?.name??''}:${eventId}:${id}:${state.month}:${salt}`);
  const all=linesFor(state,ev,id,p.style,b,now);
  const pool=all.filter(t=>!avoid.includes(t)).length?all.filter(t=>!avoid.includes(t)):all;
  if(!pool.length)return '';
  const raw=pick(pool,r),w={...words(state,id,b,r,now),...vars};
  let text=fill(raw,w);
  // The speaker's manner, on top of the words.
  const mood=emotion??ev.emotion;
  if(NEGATIVE.has(mood)&&p.directness<40)text=SOFTEN[b]+(/^I[ ']/.test(text)?text:text.charAt(0).toLowerCase()+text.slice(1));
  else if(NEGATIVE.has(mood)&&p.profanity>=2&&r()<.5)text=`Damn. ${text}`;
  if(POSITIVE.has(mood)&&p.expressiveness>=70&&r()<.6)text=text.replace(/\.$/,'!');
  if(POSITIVE.has(mood)&&p.humor>=70&&p.formality<75&&r()<.35)text+=` ${QUIP[b]}`;
  if(!fits(state,text,now))text=fill(raw,w);
  return text.charAt(0).toUpperCase()+text.slice(1);
}
// Say it: a line that the speaker hasn't used lately. Remembers the last few, per speaker.
export function say(state,eventId,opts={}){
  state.voice??={recent:{}};const id=opts.speaker??'fan',recent=state.voice.recent[id]??=[];
  const avoid=recent.map(x=>x.raw);
  const text=line(state,eventId,{...opts,avoid:[...(opts.avoid??[]),...avoid.filter(Boolean)]});
  recent.unshift({event:eventId,raw:rawOf(state,eventId,opts,avoid)});recent.length=Math.min(recent.length,4);
  return text;
}
// The template a call would pick, so repeats can be skipped even after names are filled in.
function rawOf(state,eventId,{speaker=null,salt='',year=null}={},avoid=[]){
  const ev=EVENTS[eventId],now=year??E.year(state),id=speaker??'fan',p=profile(id),b=band(speaker?voiceYear(state,id,now):now);
  const r=seeded(`${state.artistId??state.build?.name??''}:${eventId}:${id}:${state.month}:${salt}`);
  const all=linesFor(state,ev,id,p.style,b,now),pool=all.filter(t=>!avoid.includes(t)).length?all.filter(t=>!avoid.includes(t)):all;
  return pool.length?pick(pool,r):null;
}
// Pick from a plain list of lines, keeping only the ones this year allows.
export function choose(state,list,random,fallback=null){const ok=list.filter(t=>fits(state,t));return ok.length?ok[Math.floor(random()*ok.length)]:fallback;}
