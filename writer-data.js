// The writers you can hire (docs/phase-9.6-plan.md, slice 1). All invented. Who they are and what they're worth; no state.
import {quickLevel,LIFT} from './take-rules.js';
import {skill} from './freestyle.js';
// company: the name a secret writer's share is paid to.
// lyrics, rhyme, story, hooks: how good they are. discretion, loyalty, bargain (how hard they are on price): 0-100. weeks:
// how long a section takes them. open: who gets a meeting. from/to: the years they work, where that isn't all of them.
// Off until the numbers are agreed: ghostwriters, diss writers, and what authenticity does.
export const CONFIDENTIAL={on:false};
export const WRITERS=[
  {id:'june-okafor',name:'June Okafor',company:'Stoop Light Music',home:'New York',tier:'open',lyrics:76,rhyme:70,story:81,hooks:55,discretion:78,loyalty:80,bargain:25,weeks:2,styles:['boom-bap','storytelling','conscious-rap','introspective-rap','old-school'],blurb:'Fills a notebook a month and has never had a name on a sleeve.'},
  {id:'dex-hollis',name:'Dex Hollis',company:'Second Chorus LLC',home:'Atlanta',tier:'open',lyrics:58,rhyme:66,story:54,hooks:79,discretion:50,loyalty:55,bargain:40,weeks:1,styles:['commercial-rap','southern-rap','melodic-rap','crossover','trap'],blurb:'Hums the hook before the beat is finished. Talks about it afterwards.'},
  {id:'pilar-quinn',name:'Pilar Quinn',company:'Round Three Songs',home:'Los Angeles',tier:'open',lyrics:74,rhyme:81,story:60,hooks:62,discretion:70,loyalty:60,bargain:35,weeks:1,styles:['battle-rap','west-coast-rap','technical-lyricism','boom-bap','drill'],blurb:'Battle circuit regular who writes fast and rhymes everything.'},
  {id:'ezra-vance',name:'Ezra Vance',company:'Harbor Lane Holdings',home:'New York',tier:'respect',respect:30,intro:'otis',lyrics:91,rhyme:88,story:80,hooks:60,discretion:96,loyalty:85,bargain:55,weeks:3,styles:['boom-bap','technical-lyricism','conscious-rap','battle-rap','introspective-rap'],blurb:'The writer other writers bring up. Never says who called.'},
  {id:'nadine-frost',name:'Nadine Frost',company:'Cold Lake Music',home:'Chicago',tier:'respect',respect:25,intro:'otis',lyrics:70,rhyme:68,story:74,hooks:84,discretion:85,loyalty:70,bargain:50,weeks:2,styles:['commercial-rap','crossover','melodic-rap','conscious-rap','old-school'],blurb:'Sang on other people\'s choruses until writing them paid better.'},
  {id:'tobias-crane',name:'Tobias Crane',company:'Bayou Paper Company',home:'Houston',tier:'respect',respect:35,intro:'tez',to:2014,lyrics:82,rhyme:74,story:89,hooks:50,discretion:88,loyalty:75,bargain:45,weeks:3,styles:['storytelling','southern-rap','introspective-rap','conscious-rap','boom-bap'],blurb:'Every verse has a street name in it and somebody who doesn\'t make it home.'},
  {id:'kiki-marlowe',name:'Kiki Marlowe',company:'Loud Neighbor Songs',home:'Toronto',tier:'respect',respect:25,intro:'dj-echo',from:2008,lyrics:62,rhyme:76,story:60,hooks:82,discretion:52,loyalty:50,bargain:60,weeks:1,styles:['trap','melodic-rap','drill','crossover','experimental-rap'],blurb:'Three hooks before lunch, and one of them ends up online.'},
  {id:'renata-sol',name:'Renata Sol',company:'Three Palms Music',home:'Los Angeles',tier:'label',lyrics:74,rhyme:72,story:70,hooks:91,discretion:82,loyalty:60,bargain:70,weeks:2,styles:['commercial-rap','crossover','melodic-rap','west-coast-rap'],blurb:'Radio knows the choruses. Very few people know the name.'},
  {id:'gideon-park',name:'Gideon Park',company:'Room Nine Partners',home:'New York',tier:'label',lyrics:80,rhyme:80,story:78,hooks:80,discretion:75,loyalty:55,bargain:65,weeks:2,styles:['commercial-rap','boom-bap','trap','conscious-rap','crossover','drill'],blurb:'Runs writing rooms for labels. Good at everything, attached to nothing.'},
  {id:'cass-whitlock',name:'Cass Whitlock',company:'Even Numbers Music',home:'Detroit',tier:'producer',lyrics:85,rhyme:92,story:68,hooks:62,discretion:80,loyalty:72,bargain:50,weeks:2,styles:['technical-lyricism','battle-rap','boom-bap','experimental-rap','drill'],blurb:'Counts syllables out loud. Producers pass the number around.'},
  {id:'odessa-bright',name:'Odessa Bright',company:'Front Porch Songs',home:'Memphis',tier:'top',respect:55,fans:250000,lyrics:93,rhyme:86,story:97,hooks:78,discretion:93,loyalty:80,bargain:75,weeks:3,styles:['storytelling','southern-rap','conscious-rap','introspective-rap','boom-bap','old-school'],blurb:'Wrote records people think were diary pages. Takes two or three calls a year.'},
  {id:'marcel-ashby',name:'Marcel Ashby',company:'Blue Awning Music',home:'Miami',tier:'top',respect:40,fans:400000,lyrics:80,rhyme:84,story:72,hooks:97,discretion:88,loyalty:58,bargain:85,weeks:2,styles:['commercial-rap','crossover','melodic-rap','southern-rap','trap'],blurb:'If you can sing it after one listen, there\'s a fair chance who it was.'}
];
export const writer=id=>WRITERS.find(w=>w.id===id)??null;
export const working=(w,year)=>year>=(w.from??0)&&year<=(w.to??Infinity);
// The kinds of help. share: what they usually take of the song. part: which sections they write. secret: nobody is told.
export const HELP={
  consultant:{label:'Writing consultant',line:'Marks your two weakest lines and shows you better ones. You still pick.',credit:'No credit needed',share:0,rate:.2},
  cowriter:{label:'Co-writer',line:'Writes one verse with you.',credit:'Credited',share:15,rate:1,part:['verse','guest-verse']},
  hook:{label:'Hook specialist',line:'Writes the hook.',credit:'Credited',share:10,rate:.8,part:['hook']},
  ghost:{label:'Ghostwriter',line:'Writes one verse, or all of them. Nobody is told.',credit:'Secret',secret:true,share:5,rate:1.25,part:['verse','guest-verse']},
  full:{label:'Whole song',line:'Writes everything. Nobody is told.',credit:'Secret',secret:true,share:10,rate:1.25},
  diss:{label:'Diss writer',line:'Writes a diss, or an answer to one, start to finish.',credit:'Secret or credited',secret:true,share:5,rate:1.25}
};
// Money against a piece of the song. x: times the usual fee, share: points more or less.
export const TERMS={
  usual:{label:'The usual',x:1,share:0},
  money:{label:'More money, less of the song',x:1.4,share:-5},
  share:{label:'Less money, more of the song',x:.65,share:5}
};
export const OUTSIDE_STYLE=4;   // how much they lose outside the styles they know
// Keeping it quiet. agreement: they sign to say nothing. tape: they record themselves doing your song, so it's done sooner and
// cheaper, and a tape exists.
export const AGREEMENT={x:1.2,risk:.6},TAPE={x:.85,risk:1.5,weeks:1,back:.5};
const MIX={diss:{rhyme:.6,lyrics:.4},lyrical:{lyrics:.6,rhyme:.4},storytelling:{story:.6,lyrics:.4},commercial:{lyrics:.4,rhyme:.3,hooks:.3},experimental:{rhyme:.5,lyrics:.5}};
// How good they are at a part of this song, 0-100.
export function ratingFor(w,{type='lyrical',style=null}={},hook=false){
  const n=hook?w.hooks:Object.entries(MIX[type]??MIX.lyrical).reduce((a,[k,x])=>a+w[k]*x,0);
  return Math.round(n-(style&&!w.styles.includes(style)?OUTSIDE_STYLE:0));
}
// What they hand in, 0-1: better than an artist's own quick draft, short of what someone that good could do with care.
// It's their work: your ratings don't lift it, and your own lines never stack with it.
export const writerLevel=n=>{const s=skill(n);return Math.min(1,quickLevel(s)+LIFT/2*Math.min(1,s/.3));};
export const verseFee=n=>2500*Math.exp((n-91)*Math.LN10/25);   // a 91 asks $2,500, a 66 a tenth of that
export const UNKNOWN=.4;   // what a writer nobody has heard of can ask, against one with a name
