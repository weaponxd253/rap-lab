// When a secret gets out (docs/career-mode.md, "When it gets out"). One matter at a time, months apart, and always an
// answer to give. What it costs is what was hidden, times what you're known for, times what the years think of it.
// Rumors can be false, too. Uses its own seeded dice, so nothing else in the career moves.
import * as C from './career.js';
import * as R from './rivals.js';
import * as W from './writers.js';
import * as Auth from './authenticity.js';
import * as Books from './finance.js';
import * as B from './beats.js';
import * as Img from './image.js';
import * as E from './era.js';
import * as Ind from './industry.js';
import {writer} from './writer-data.js';

// Off until the numbers are agreed. While it's off, a secret that comes out costs a flat amount (writers.js).
export const SCANDAL={on:false};
export const ANSWER=2,WATCH=6,FIGHT=4,APART=6,MOST=50,FANS=.0008;
// How much of the full cost each ending leaves you with.
export const COST={admit:.5,caught:1.5,stuck:1,faded:.4,settle:.25,record:.35,recordProof:.4,won:.35,lost:1.15};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),money=n=>`$${Math.round(n).toLocaleString('en-US')}`,you=s=>s.build?.name?.trim()||'You';
const seeded=(state,key)=>B.seeded(`scandal:${state.artistId??''}:${key}:${state.month}`)();
export const ensure=state=>{const s=state.scandal??={open:null,past:[],last:-99,nextId:1};s.past??=[];return s;};
export const current=state=>state.scandal?.open??null;

// ---------- who you are, and when it is ----------
export const KNOWN={battle:['a battle rapper',1.5],lyricist:['a lyricist',1.25],conscious:['somebody with something to say',1],mixed:['an all-rounder',1],star:['a commercial star',.5],experimental:['an experimental artist',.35],party:['somebody who makes people move',.25]};
export function knownAs(state){
  const out=(state.songs??[]).filter(s=>s.status==='released').slice(-16),part=f=>out.filter(f).length/Math.max(1,out.length),style=s=>s.lyricDraft?.style;
  const id=(state.stats?.battles??0)>=4||out.length>=4&&part(s=>s.type==='diss')>=.25?'battle':out.length<4?'mixed'
    :part(s=>s.type==='commercial')>=.5?(state.fans>=5e5?'star':'party'):part(s=>s.type==='experimental')>=.35?'experimental':part(s=>s.type==='lyrical')>=.4?'lyricist'
    :part(s=>s.type==='storytelling'||style(s)==='conscious-rap')>=.35?'conscious':'mixed';
  return {id,label:KNOWN[id][0],x:KNOWN[id][1]};
}
const ERA={'1980s':[.8,'Crews trade lines and nobody asks.','around town'],'1990s':[1.3,'You write your own or you\'re not a rapper.','in the magazines'],'2000s':[.8,'Everybody knows about the camps and the label writers.','on the blogs'],'2010s':[1.2,'A leaked tape is everywhere by lunch.','online'],'2020s':[.8,'Teams are out in the open now, but so is everything else.','on every feed'],future:[.8,'People ask who wrote it, and mostly shrug.','on every feed']};
export const era=state=>{const [x,line,where]=ERA[E.eraOf(E.year(state))]??ERA.future;return {x,line,where};};
const full=h=>h.kind==='full'||h.kind==='diss'?25:Math.min(25,12*h.sections.length);
// {authenticity, fans} lost for a secret, at a part of the full cost.
export function damage(state,h,part=1){const n=Math.round(clamp(full(h)*knownAs(state).x*era(state).x*part,0,MOST));return {authenticity:n,fans:Math.round(state.fans*n*FANS)};}

// ---------- how it starts ----------
const songOf=(state,x)=>state.songs.find(s=>s.id===x.songId),hireOf=(state,x)=>x.real?(songOf(state,x)?.lyricDraft?.hires??[]).find(h=>h.id===x.hireId):null;
const heated=state=>Object.entries(state.rivals?.rel??{}).filter(([id,r])=>r.intensity>=40&&r.status!=='settled'&&R.canTarget(state,id)).sort((a,b)=>b[1].intensity-a[1].intensity)[0]?.[0]??null;
const where=state=>era(state).where;
export const KINDS={
  tape:{title:'The tape is out',say:(s,x)=>`A tape of ${writer(x.writerId).name} doing "${x.title}" is going round, ${where(s)}. Same words, same flow, different voice.`},
  rival:{title:'You\'re being called out',say:(s,x)=>`${R.rival(x.from).name} says you didn't write "${x.title}", and says it to anybody who'll listen.`},
  slip:{title:'A producer said too much',say:(s,x)=>`${Ind.person(x.from)?.name??'Your producer'}, talking about the session for "${x.title}", mentioned "whoever wrote it". That wasn't you.`},
  writer:{title:'Your writer is talking',say:(s,x)=>`${writer(x.writerId).name} feels badly treated, and has started telling people who wrote "${x.title}".`},
  word:{title:'People are talking',say:(s,x)=>`It's going round, ${where(s)}: somebody else wrote "${x.title}".`},
  false:{title:'A rumor about you',say:(s,x)=>`${x.from?`${R.rival(x.from).name} is telling people`:`It's going round, ${where(s)},`} that somebody else wrote "${x.title}". It isn't true.`}
};
// What starts it follows from what's true: a tape, an enemy, a sore writer, a producer who was in the room.
function kindOf(state,song,h){
  if(W.hasTape(state,h))return {kind:'tape',proof:true};
  if((Ind.rel(state,h.writerId)?.trust??35)<25&&!h.agreement)return {kind:'writer'};
  const enemy=heated(state);if(enemy)return {kind:'rival',from:enemy};
  const p=(song.producerCredits??[]).find(c=>c.producerId&&Ind.person(c.producerId));
  return p&&seeded(state,`slip:${h.id}`)<.5?{kind:'slip',from:p.producerId}:{kind:'word'};
}
function open(state,x){
  const s=ensure(state);s.open={id:s.nextId++,month:state.month,answer:null,proof:false,from:null,...x};s.last=state.month;
  const text=KINDS[x.kind].say(state,s.open);if(state.rivals?.news)R.news(state,text.replace(' It isn\'t true.',''),{kind:'ghostwriter',by:x.kind==='rival'||x.kind==='false'?x.from:undefined});
  C.addLog(state,`${text} You have two months to answer.`,'bad');return s.open;
}
export const begin=(state,song,h)=>open(state,{real:true,songId:song.id,title:song.title,hireId:h.id,writerId:h.writerId,...kindOf(state,song,h)});
// Now and then somebody says it about a record that's all yours.
export const RUMOR=.008;
function rumor(state){
  if(state.fans<10000||seeded(state,'rumor')>=RUMOR*(heated(state)?2:1))return null;
  const song=[...state.songs].reverse().find(s=>s.status==='released'&&s.critic>=75&&s.releasedMonth<state.month&&!s.lyricDraft?.hires?.length&&!s.lyricDraft?.collaborators?.length&&s.remixOf==null);
  return song?open(state,{kind:'false',real:false,songId:song.id,title:song.title,from:heated(state)}):null;
}

// ---------- what you can say ----------
export const settlePrice=(state,h)=>2*W.quietPrice(state,h);
// How likely it is that somebody proves it while you're denying it, over the whole six months.
export function proofOdds(state,x,h){const w=writer(h.writerId);return clamp((.33+(96-w.discretion)*.0055)*(h.agreement?.7:1)*(x.kind==='rival'?1.2:1)*(x.shaky?1.3:1),.1,.9);}
const near=n=>{const k=10**Math.max(0,Math.floor(Math.log10(Math.max(1,n)))-1);return Math.round(n/k)*k;};
const loses=d=>d.authenticity?`−${d.authenticity} authenticity${d.fans?` and about ${near(d.fans).toLocaleString('en-US')} fans`:''}`:'no cost';
export const status=(state,x=current(state))=>!x?null:!x.answer?'asking':x.answer;
export function options(state,x=current(state)){
  if(!x)return [];const h=hireOf(state,x),d=p=>damage(state,h,p),rel=x.from&&state.rivals?.rel?.[x.from],mine=x.real?null:'It isn\'t true.',tape=x.proof?'There\'s a tape. Nobody would believe you.':null;
  const list=x.real?[
    {id:'admit',label:'Say it\'s true',detail:`${loses(d(COST.admit))}. ${writer(x.writerId).name} gets the credit, and it's over.`},
    {id:'deny',label:'Deny it',why:tape,detail:h&&!tape?`Free if it holds for six months. About ${Math.round(100*proofOdds(state,x,h))}% somebody proves it, and then it's ${loses(d(COST.caught))}.`:''},
    {id:'record',label:'Answer with a record',detail:`Release one that's all yours and scores 75 or more with critics within six months: ${loses(d(x.proof?COST.recordProof:COST.record))}. Otherwise it's as if you'd said nothing.`}
  ]:[
    {id:'deny',label:'Show them the notebook',detail:'Every page is in your handwriting. It clears you, +3 authenticity.'},
    {id:'record',label:'Answer with a record',detail:'Release one that\'s all yours and scores 75 or more with critics within six months: +6 authenticity.'}
  ];
  if(rel)list.push({id:'battle',label:`Call ${R.rival(x.from).name} to a freestyle battle`,why:tape??(rel.battle?null:R.canTarget(state,x.from)?null:'They won\'t battle you.'),
    detail:x.real?`No paper, no writers. Win: ${loses(d(COST.won))}. Lose, or never show up: ${loses(d(COST.lost))}.`:'No paper, no writers. Win: +7 authenticity. Lose: nothing more than the loss.'});
  else if(x.real)list.push({id:'settle',label:`Settle it privately · ${money(settlePrice(state,h))}`,why:tape??(state.cash<settlePrice(state,h)?`It takes ${money(settlePrice(state,h))}.`:null),detail:`They take it back. ${loses(d(COST.settle))}: some people still wonder.`});
  list.push({id:'ignore',label:'Say nothing',detail:!x.real?'It goes away by itself.':x.proof?`${loses(d(COST.stuck))}. People can hear the tape.`:`Even chances: it fades (${loses(d(COST.faded))}), or it sticks (${loses(d(COST.stuck))}).`});
  return list.map(o=>({why:null,...o}));
}
// ---------- how it ends ----------
function end(state,x,{part=0,out=false,ending,line,gain=0,scale=1}){
  const h=hireOf(state,x),s=ensure(state),lost={authenticity:0,fans:0};
  if(h){
    const d=damage(state,h,part*scale);
    if(out)W.reveal(state,h);else W.calm(state,h);
    if(d.authenticity){lost.authenticity=-Auth.move(state,-d.authenticity,line);lost.fans=d.fans;state.fans=Math.max(0,state.fans-d.fans);Img.shift(state,{controversy:Math.round(d.authenticity/3),street:-Math.round(d.authenticity/8)},{kind:'writers',why:line});}
  }
  if(gain)Auth.move(state,gain,line);
  s.past.unshift({title:x.title,kind:x.kind,real:x.real,ending,month:state.month,began:x.month,line,lost:Math.round(lost.authenticity)});s.past.length=Math.min(s.past.length,12);s.open=null;s.last=state.month;
  if(state.rivals?.news)R.news(state,line,{kind:'ghostwriter'});
  C.addLog(state,`${line}${lost.fans?` ${lost.fans.toLocaleString('en-US')} fans gone.`:''}`,!x.real||!part?'good':'bad');return s.past[0];
}
const who=x=>writer(x.writerId)?.name;
const bit=(state,x)=>{const h=hireOf(state,x);return h?.kind==='full'||h?.kind==='diss'?'all of':'part of';};
const silence=(state,x)=>!x.real?end(state,x,{ending:'faded',line:`The rumor about "${x.title}" went away.`})
  :x.proof||seeded(state,`stick:${x.id}`)<.5?end(state,x,{part:COST.stuck,out:true,ending:'stuck',line:`${who(x)} wrote ${bit(state,x)} ${you(state)}'s "${x.title}", and everybody knows.`})
  :end(state,x,{part:COST.faded,ending:'faded',line:`The talk about "${x.title}" died down.`});
// how: how well you said it, on air (interview.js): true, false or null.
export function answer(state,id,{landed=null}={}){
  const x=current(state);if(!x)throw new Error('Nobody is asking.');if(x.answer)throw new Error('You\'ve answered. Now it plays out.');
  const o=options(state,x).find(y=>y.id===id);if(!o)throw new Error('Not an answer you can give.');if(o.why)throw new Error(o.why);
  const h=hireOf(state,x);
  if(id==='admit')return end(state,x,{part:COST.admit,scale:landed===true?.85:1,out:true,ending:'admitted',line:`${you(state)} said it out loud: ${who(x)} wrote ${bit(state,x)} "${x.title}".`});
  if(id==='settle'){const n=settlePrice(state,h);Books.post(state,-n,'legal','A private settlement');return end(state,x,{part:COST.settle,ending:'settled',line:`The story about "${x.title}" was taken back.`});}
  if(id==='ignore')return silence(state,x);
  if(id==='deny'&&!x.real)return end(state,x,{gain:landed===true?5:landed===false?1:3,ending:'cleared',line:`${you(state)} showed the pages. "${x.title}" is theirs.`});
  x.answer=id;x.answered=state.month;if(landed===false)x.shaky=true;
  if(id==='battle'){const rel=state.rivals.rel[x.from];rel.battle='accepted';rel.battleMonth=state.month;}
  C.addLog(state,{deny:`You denied it. "${x.title}" is yours, and that's that. For now.`,record:'You said the next record would answer it.',battle:`You called ${R.rival(x.from)?.name} out: no paper, no writers.`}[id],'info');return x;
}
export function onRelease(state,song){
  const x=current(state);if(x?.answer!=='record'||!(song.critic>=Auth.LANDS)||!Auth.allYours(song))return null;
  return x.real?end(state,x,{part:x.proof?COST.recordProof:COST.record,out:!!x.proof,ending:'record',line:`"${song.title}" answered the talk about "${x.title}".`}):end(state,x,{gain:6,ending:'record',line:`"${song.title}" ended the rumor about "${x.title}".`});
}
export function onBattle(state,id,won){
  const x=current(state);if(x?.answer!=='battle'||x.from!==id)return null;const n=R.rival(id).name;
  if(!x.real)return end(state,x,won?{gain:3,ending:'won',line:`Beat ${n} with no paper. Nobody asks about "${x.title}" now.`}:{ending:'lost',line:`Lost to ${n}, but the rumor went nowhere.`});
  return end(state,x,won?{part:COST.won,ending:'won',line:`Beat ${n} with no paper. The talk about "${x.title}" got quieter.`}:{part:COST.lost,out:true,ending:'lost',line:`Lost to ${n} with no paper, and now people are sure about "${x.title}".`});
}
export function monthly(state){
  if(!SCANDAL.on||state.ended)return;const x=current(state);
  // After a quiet year people let it go, a little.
  if(state.authenticity&&Auth.value(state)<Auth.START&&!x&&state.month-ensure(state).last>=12&&(state.month-state.scandal.last)%12===0)Auth.move(state,4,'Another year with nothing new. People move on.');
  if(!x){if(W.secrets(state).every(q=>q.warned==null)&&state.month-(state.scandal?.last??-99)>=APART)rumor(state);return;}
  const h=hireOf(state,x);if(x.real&&!h){state.scandal.open=null;return;}
  if(!x.answer){if(state.month-x.month>=ANSWER)silence(state,x);return;}
  const age=state.month-x.answered;
  if(x.answer==='deny'){
    const p=1-(1-proofOdds(state,x,h))**(1/WATCH);
    if(seeded(state,`proof:${x.id}`)<p)end(state,x,{part:COST.caught,out:true,ending:'caught',line:`There's proof now: ${who(x)} wrote ${bit(state,x)} "${x.title}", and ${you(state)} said otherwise.`});
    else if(age>=WATCH)end(state,x,{ending:'held',line:`Nobody proved anything about "${x.title}".`});
  }else if(x.answer==='record'){if(age>=WATCH)silence(state,x);}
  else if(age>=FIGHT){if(x.from&&state.rivals?.rel?.[x.from]?.battle==='accepted')state.rivals.rel[x.from].battle=null;x.real?onBattle(state,x.from,false):silence(state,x);}
}
