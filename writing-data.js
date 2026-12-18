// Content for the writing games other than lyrical verses (docs/career-mode.md section 14, slice 2). All original.

// ---------- Find the Hook (commercial) ----------
// The loop Tez sends over sets the pocket: lines whose syllable count sits inside it ride the beat.
export const GROOVES={
  bounce:{label:'a bouncy loop',bpm:96,pocket:[6,8]},
  half:{label:'a half-time trap beat',bpm:140,pocket:[7,10]},
  heavy:{label:'a slow, heavy groove',bpm:78,pocket:[4,6]}
};
// [text, subject ('' for any), tier, flags]. 'title' lines work as a title drop.
const P=[
  ['From the bottom to the top','ambition',0,'title'],
  ['Watch me rise','ambition',0,'title'],
  ['Never looking back again','ambition',0,''],
  ['Every day I climb a little higher','ambition',0,''],
  ['Nobody gave me nothing, so I took it','ambition',0,''],
  ['Can\'t stop, won\'t stop now','ambition',1,''],
  ['All the way up','ambition',1,'title'],
  ['They see me now','ambition',1,'title'],
  ['Built this from the ground','ambition',2,'title'],
  ['Higher, higher, higher','ambition',2,''],
  ['This is where I\'m from','block',0,'title'],
  ['Same old block','block',0,''],
  ['Ride around my city with the windows down','block',0,''],
  ['I remember every corner like a name','block',0,''],
  ['Everybody knows me round here','block',1,''],
  ['Corner lights, corner nights','block',1,'title'],
  ['Streetlights on','block',1,'title'],
  ['Hometown, hometown','block',2,'title'],
  ['Raised right here','block',2,'title'],
  ['Day ones only','loyalty',0,'title'],
  ['Ride for me, I ride for you','loyalty',0,''],
  ['You were there when it was nothing','loyalty',0,''],
  ['Everybody wants to be my friend now, where were you','loyalty',0,''],
  ['Hold me down','loyalty',1,'title'],
  ['Never switch, never fold','loyalty',1,''],
  ['Same team, same dream','loyalty',2,'title'],
  ['Real ones stay','loyalty',2,'title'],
  ['Paper, paper','money',0,'title'],
  ['Get the money, get the money','money',0,''],
  ['Money on my mind all the time','money',0,''],
  ['I just want my mama never worried about rent','money',0,''],
  ['Count it up, count it up','money',1,''],
  ['Big bag','money',1,'title'],
  ['Cash rules, cash moves','money',2,'title'],
  ['Run it up','money',2,'title'],
  ['Turn it up','',0,'title'],
  ['Hands up','',0,''],
  ['Oh, oh, oh','',0,''],
  ['Let\'s go','',0,''],
  ['Everybody singing with me now','',0,''],
  ['All night long','',1,'title'],
  ['Feel it in your chest','',1,''],
  ['Say it louder for the back','',1,''],
  ['We don\'t stop','',2,'title'],
  ['This one\'s for the ones who stayed up late','',2,'']
];
export const PHRASES=P.map(([text,subject,tier,flags],i)=>({id:`p${i}`,text,subject,tier,title:flags.includes('title')}));
// How the chorus is sung. Each shape suits a kind of chorus; Hitmaking unlocks the tiers.
export const CONTOURS=[
  {id:'chant',label:'Chant it',tier:0,blurb:'Flat and loud. Suits short lines and lots of repetition.'},
  {id:'singsong',label:'Sing-song',tier:0,blurb:'Up and down. Suits two lines trading places with even lengths.'},
  {id:'call',label:'Call and response',tier:1,blurb:'Suits a chorus where line 3 answers line 1 and the rest change.'},
  {id:'rise',label:'Build to the top',tier:1,blurb:'Climbs through the chorus. Suits a last line that\'s the longest.'},
  {id:'earworm',label:'Earworm',tier:2,blurb:'The melody nobody can shake. Suits a title said twice or more.'},
  {id:'anthem',label:'Stadium anthem',tier:3,blurb:'Built for 20,000 voices. Suits two repeated lines in the pocket with a title drop.'}
];

// ---------- Break the Pattern (experimental) ----------
// [text, tier, tags]. Some tag pairs click and some fall apart; Creativity reveals which.
export const CARD_KINDS={theme:'Theme',rhythm:'Rhythm',texture:'Production texture'};
const K={
  theme:[
    ['A city that only exists at 3 a.m.',0,'dream night'],
    ['Rush hour in slow motion',0,'street slow'],
    ['Winter in a city with no heat',0,'cold street'],
    ['A love letter to a vending machine',1,'machine warm'],
    ['My reflection files a complaint',1,'self dream'],
    ['The block as a living animal',1,'organic street'],
    ['Grandma\'s recipes told as war stories',2,'organic warm'],
    ['Calling my future self from a pay phone',2,'time dream'],
    ['Money as a ghost that follows me home',3,'dream cold']
  ],
  rhythm:[
    ['Half-time crawl',0,'slow'],
    ['Double-time sprint',0,'fast dense'],
    ['A steady machine march',0,'machine cold'],
    ['Off-beat stumble',1,'broken'],
    ['Spoken word, no meter',1,'sparse organic'],
    ['Triplet waltz',2,'warm time'],
    ['Call and response with myself',2,'self dense'],
    ['Stop-start, with silence as the drum',3,'sparse broken']
  ],
  texture:[
    ['Detuned piano and rain',0,'organic slow warm'],
    ['Just a bassline and a heartbeat',0,'sparse warm'],
    ['Glitching drum machine',1,'machine broken'],
    ['A choir chopped into syllables',1,'dense organic'],
    ['Subway field recordings',1,'street dense'],
    ['Blown-out 808s through a dead radio',2,'machine dense cold'],
    ['A music box played backwards',2,'dream time'],
    ['Tape hiss and one synth note held for a minute',3,'sparse cold dream']
  ]
};
export const CARDS=Object.entries(K).flatMap(([kind,list])=>list.map(([text,tier,tags],i)=>({id:`${kind[0]}${i}`,kind,text,tier,tags:tags.split(' ')})));
const pair=s=>s.split(' ').map(p=>p.split('+').sort().join('+'));
export const CLICKS=new Set(pair('dream+slow dream+machine machine+broken machine+cold organic+warm warm+sparse street+dense street+fast self+sparse time+broken night+cold night+slow organic+slow cold+sparse dream+time self+dream'));
export const CLASHES=new Set(pair('fast+slow sparse+dense warm+cold organic+machine'));

// ---------- Tell Your Story (storytelling) ----------
// Generic chapters for when your own career hasn't given you enough yet: [text, role, mood, tier]. Storytelling unlocks tiers.
export const STORY_ROLES=['setup','conflict','turn','resolution'];
const S=[
  ['Grew up with a radio and a hand-me-down dream','setup',0,0],
  ['Nobody in my family ever made it out','setup',-1,0],
  ['Mama sang in the kitchen, that\'s where I learned','setup',0,1],
  ['Wrote my first verse on the back of a bus pass','setup',0,2],
  ['Everybody doubted, even me some nights','conflict',-1,0],
  ['The rent came due and the music didn\'t pay','conflict',-1,0],
  ['Lost more than I won for a long, long time','conflict',-1,1],
  ['Watched my friends get ahead while I stood still','conflict',-1,2],
  ['Then one night the words just came','turn',1,0],
  ['One verse changed the way they looked at me','turn',1,1],
  ['I stopped waiting for a door and built one','turn',1,2],
  ['Now I tell it so somebody else can make it','resolution',1,0],
  ['Still here, still writing, still hungry','resolution',0,1],
  ['The kid with the notebook would be proud of me','resolution',1,2],
  ['Some wounds close, and some turn into songs','resolution',0,3]
];
export const STORY_CARDS=S.map(([text,role,mood,tier],i)=>({id:`g${i}`,text,role,mood,tier,month:null,real:false}));
// The shapes a story can take, as the mood of each chapter.
export const ARCS={rise:[-1,-1,1,1],climb:[0,-1,1,1],comeback:[1,-1,-1,1],fall:[1,1,-1,-1]};

// ---------- The Counterattack (diss) ----------
// What each strategy wants to say. kinds: bars (wordplay), hook (hitmaking), secret (storytelling), odd (creativity).
export const STRATEGY_KIND={lyrical:'bars',technical:'bars',catchy:'hook',personal:'secret',unconventional:'odd'};
export const KIND_RATING={bars:'wordplay',hook:'hitmaking',secret:'storytelling',odd:'creativity'};
export const KIND_LABEL={bars:'bars',hook:'chant',secret:'personal',odd:'left field'};
// Things anyone can say about anyone. true:false is a rumour: it hits, but they may have receipts.
export const JABS=[
  ['I heard your pen comes with a babysitter','bars',2,false],
  ['You rap about the streets from a gated cul-de-sac','secret',2,false],
  ['Half your streams are bots in a warehouse','hook',2,false],
  ['Your chain\'s a rental and the lease is up','bars',1,false],
  ['Your last single came and went like a weather report','bars',1,true],
  ['Your hook\'s the only part anybody remembers','hook',1,true],
  ['I\'ve heard more feeling from a GPS','odd',1,true],
  ['Name one line of yours the city can quote','bars',1,true],
  ['Na-na-na, nobody knows your name','hook',1,true]
];
// What's true about each rival, whatever the history: [text, kind, power].
export const REPUTATION={
  'king-dre':[['Eleven years and still the king of one zip code','bars',3],['You preach loyalty like you never left a friend behind','secret',2],['Your crown\'s so old it\'s in a museum','odd',2]],
  saint:[['Too busy being deep to ever write a song','hook',2],['You treat a rhyming dictionary like a Bible','bars',2],['Purist? You\'re just scared of a chorus','secret',3]],
  'rico-v':[['Plaques on the wall and not one line on the page','bars',3],['Your writers should be getting the royalties','secret',2],['Your hooks are borrowed and your swagger\'s on loan','hook',2]],
  'young-kade':[['You held the camera, now you hold a grudge','secret',3],['Still filming me because your own life\'s boring','odd',2],['Day one? You missed day two through ninety','hook',2]],
  nyx:[['Battle bars don\'t pay a single bill','bars',2],['Off the top is all you\'ve got, there\'s no album underneath','secret',3],['You win in a parking lot and lose on a playlist','hook',2]],
  crash:[['Controversy is the only instrument you play','bars',2],['Every scandal\'s a press release for a flop','secret',3],['Delete your posts, they\'re better than your songs','odd',2]],
  bishop:[['You own everybody, and nobody likes you','secret',3],['Signing checks isn\'t writing verses','bars',2],['The industry\'s landlord, raising rent on talent','odd',2]]
};
