// What people remember about you, and who could know it (docs/dialogue-plan.md, slice 2). Nothing is copied: every memory is
// read from where the career already keeps it. A memory says who was there, whether it's public, and the words a line can use.
import * as E from './era.js';
import {CAST,rival} from './rivals.js';
import {producer as producerOf} from './beats.js';

const q=t=>`"${t.replace(/"/g,'\'')}"`,TOWN=['young-kade','tez','reggie-knox','dj-echo','mc-showtime'];
export const COUNT=['','','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
export const ago=months=>{const y=Math.floor(months/12);return months<12?'a few months back':y===1?'last year':`${COUNT[y]??y} years ago`;};
// The small shows. Only people in town hear those, until there's an internet to put them on.
const SHOWS={corner:['The Corner',['ray'],true],offrecord:['Off the Record',['mook','kai'],true],drop:['The Drop',['danny']],spill:['Spill Session',['tasha']],pulse:['Pulse 104 Mornings',['dana']]};
const released=s=>s.songs.filter(x=>x.status==='released'&&x.releasedMonth!=null&&x.remixOf==null);
const producersOf=x=>x.beat?.id==='house'?[]:[...new Set([x.beat?.producer,...(x.productionRights?.beatId==='house'?[]:x.producerCredits??[]).map(c=>c.producerId)].filter(id=>id&&producerOf(id)))];
const about=(s,x)=>({key:`song:${x.id}`,month:x.releasedMonth,vars:{then:q(x.title),ago:ago(s.month-x.releasedMonth)}});
const together=(s,test)=>released(s).filter(x=>s.month-x.releasedMonth>=12&&test(x)).map(x=>({...about(s,x),who:producersOf(x)}));
const hit=x=>x.breakout||(x.critic??0)>=82;
// The last round with each rival, once it has had time to settle.
const rounds=(s,winner)=>CAST.flatMap(r=>{const x=s.rivals?.rel?.[r.id]?.rounds?.at(-1);return x&&x.winner===winner&&s.month-x.month>=4?[{key:`round:${r.id}:${x.month}`,month:x.month,public:true,of:r.id,round:x,vars:{rival:r.name,ago:ago(s.month-x.month)}}]:[];});
const quotes=s=>(s.media?.press??[]).filter(p=>p.quote&&p.quote.length<=110&&SHOWS[p.outlet]&&s.month>p.month&&s.month-p.month<=18).map(p=>{const [show,hosts,small]=SHOWS[p.outlet];return {key:`quote:${p.outlet}:${p.month}`,month:p.month,public:true,small:!!small,outlet:p.outlet,who:hosts,said:p.quote,sharp:p.sharp??(SOMEBODY.includes(p.quote)||(s.media.sparks??[]).some(x=>x.say===p.quote&&x.month===p.month)),vars:{quote:q(p.quote),show}};});
// Answers that point at somebody without naming them. Anything else, or anything with a name in it, isn't worth asking "who?" about.
export const SOMEBODY=['A fluke? Tell them to drop something. I\'ll wait.','Funny. The people saying that have three writers on every song.','Anybody who needs a ghostwriter to say "hello." They know who they are.','Lost a couple of friends. Found out who the real ones were.'];
// A writer nobody has been told about. Theirs to know, and the producers' who were in the room.
const hidden=(s,test)=>released(s).flatMap(x=>(x.lyricDraft?.hires??[]).filter(h=>!h.credited).map(h=>({x,h,f:s.writers?.secrets?.[h.id]??{}}))).filter(test).map(({x,h,f})=>({...about(s,x),key:`secret:${h.id}`,asking:f.warned!=null,
  asked:(x.lyricDraft?.hires??[]).some(q=>{const g=s.writers?.secrets?.[q.id];return g&&(g.warned!=null||g.calm||g.out!=null);}),writer:h.writerId,producers:producersOf(x)}));

// uses: the words a line about it can call on. secret: never in public, and only for the people named.
export const MEMORIES={
  session:{label:'A song you made together, a year ago or more',uses:['then','ago'],all:s=>together(s,x=>!hit(x)&&(x.critic??0)>=50)},
  'session-hit':{label:'A big song you made together',uses:['then','ago'],all:s=>together(s,hit)},
  'session-flop':{label:'A song you made together that critics didn\'t like',uses:['then','ago'],all:s=>together(s,x=>!hit(x)&&(x.critic??100)<50)},
  'first-record':{label:'The first song you put out, three years ago or more',uses:['then','ago'],all:s=>{const x=released(s).sort((a,b)=>a.releasedMonth-b.releasedMonth)[0];return x&&s.month-x.releasedMonth>=36?[{...about(s,x),key:'first',public:true,small:true,who:[...TOWN,'ray']}]:[];}},
  hit:{label:'A hit of yours, a year ago or more',uses:['then','ago'],all:s=>released(s).filter(x=>x.breakout&&s.month-x.releasedMonth>=12).map(x=>({...about(s,x),public:true}))},
  'hit-here':{label:'A hit you made for this label',uses:['then','ago'],all:s=>released(s).filter(x=>hit(x)&&s.deal&&x.label===s.deal.label&&s.month-x.releasedMonth>=12).map(x=>({...about(s,x),public:true}))},
  'battle-won':{label:'You won the last round',uses:['rival','ago'],all:s=>rounds(s,'you')},
  'battle-lost':{label:'You lost the last round',uses:['rival','ago'],all:s=>rounds(s,'them')},
  quote:{label:'Something you said on another show',uses:['quote','show'],all:quotes},
  'quote-somebody':{label:'You said it on another show, about somebody you didn\'t name',uses:['quote','show'],all:s=>quotes(s).filter(m=>SOMEBODY.includes(m.said))},
  'said-here':{label:'Something you said on this show',uses:['quote','show'],all:quotes},
  opened:{label:'Kade opened a show for you',uses:[],all:s=>s.rivals?.rel?.['young-kade']?.flags?.opened?[{key:'opened',month:0,who:['young-kade'],vars:{}}]:[]},
  'secret-kept':{label:'They wrote for you, and nobody knows',secret:true,uses:['then','ago'],all:s=>hidden(s,({f})=>f.out==null&&f.warned==null).map(m=>({...m,who:[m.writer]}))},
  'secret-asked':{label:'Somebody is asking who wrote it',secret:true,uses:['then','ago'],all:s=>hidden(s,({f})=>f.out==null&&f.warned!=null).map(m=>({...m,key:`${m.key}:asked`,who:[m.writer]}))},
  'secret-room':{label:'They were in the room when somebody else wrote it',secret:true,uses:['then','ago'],all:s=>hidden(s,({f})=>f.out==null).map(m=>({...m,who:m.producers}))},
  'secret-out':{label:'It came out that they wrote for you',secret:true,uses:['then','ago'],all:s=>hidden(s,({f})=>f.out!=null&&s.month-f.out<=3).map(m=>({...m,key:`${m.key}:out`,who:[m.writer]}))}
};
export const MEMORY_IDS=Object.keys(MEMORIES);

// Whether somebody could know. They were there, or it was public and word has reached them: news took a month to get round
// before the internet, and a small show never left town.
export function knows(state,person,m){
  if(m.who?.includes(person))return true;if(!m.public)return false;
  const online=E.year(state)>=2004;if(!online&&state.month-m.month<1)return false;
  return !m.small||online||TOWN.includes(person)||!!rival(person);
}
// What this person could bring up. onAir: said where the public hears it. outlet: the show they're on.
export function recall(state,kind,person,{onAir=false,outlet=null,song=null}={}){
  const M=MEMORIES[kind];if(!M||!person||onAir&&M.secret)return [];
  return M.all(state).filter(m=>knows(state,person,m)&&!(song&&m.key===`song:${song.id}`)
    &&(kind!=='said-here'||m.outlet===outlet)&&(!['quote','quote-somebody'].includes(kind)||m.outlet!==outlet)
    &&(!m.of||!rival(person)||m.of===person)).sort((a,b)=>b.month-a.month);
}
