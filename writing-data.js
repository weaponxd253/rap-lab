import legacy from './assets/lyrics/legacy-snapshot.json' with {type:'json'};
// Content for the writing games other than lyrical verses (docs/career-mode.md section 14, slice 2). All original.

// ---------- Find the Hook (commercial) ----------
// The loop Tez sends over sets the pocket: lines whose syllable count sits inside it ride the beat.
export const GROOVES={
  bounce:{label:'a bouncy loop',bpm:96,pocket:[6,8]},
  half:{label:'a half-time trap beat',bpm:140,pocket:[7,10]},
  heavy:{label:'a slow, heavy groove',bpm:78,pocket:[4,6]}
};
// [text, subject ('' for any), tier, flags]. 'title' lines work as a title drop.
export const PHRASES=legacy.PHRASES;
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
export const CARDS=legacy.CARDS;
const pair=s=>s.split(' ').map(p=>p.split('+').sort().join('+'));
export const CLICKS=new Set(pair('dream+slow dream+machine machine+broken machine+cold organic+warm warm+sparse street+dense street+fast self+sparse time+broken night+cold night+slow organic+slow cold+sparse dream+time self+dream'));
export const CLASHES=new Set(pair('fast+slow sparse+dense warm+cold organic+machine'));

// ---------- Tell Your Story (storytelling) ----------
// Generic chapters for when your own career hasn't given you enough yet: [text, role, mood, tier]. Storytelling unlocks tiers.
export const STORY_ROLES=['setup','conflict','turn','resolution'];
export const STORY_CARDS=legacy.STORY_CARDS;
// The shapes a story can take, as the mood of each chapter.
export const ARCS={rise:[-1,-1,1,1],climb:[0,-1,1,1],comeback:[1,-1,-1,1],fall:[1,1,-1,-1]};

// ---------- The Counterattack (diss) ----------
// What each strategy wants to say. kinds: bars (wordplay), hook (hitmaking), secret (storytelling), odd (creativity).
export const STRATEGY_KIND={lyrical:'bars',technical:'bars',catchy:'hook',personal:'secret',unconventional:'odd'};
export const KIND_RATING={bars:'wordplay',hook:'hitmaking',secret:'storytelling',odd:'creativity'};
export const KIND_LABEL={bars:'bars',hook:'chant',secret:'personal',odd:'left field'};
// Things anyone can say about anyone. true:false is a rumour: it hits, but they may have receipts.
export const JABS=legacy.JABS;
export const REPUTATION=legacy.REPUTATION;
