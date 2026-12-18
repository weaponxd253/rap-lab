// The notebook: writing a song bar by bar (docs/career-mode.md section 14, slice 1).
// Pure rules. A session is a plain object the UI holds until you keep the song; nothing is saved mid-session.
// Lines have no fixed score: a verse scores on how its lines fit together (rhyme, rhythm, subject, connection, devices, craft).
// Ratings decide which lines are offered; the verse score then moves the pen around what your ratings predict.
import {rating,skill} from './freestyle.js';
import * as C from './career.js';
import {LINES,HOOKS,SUBJECTS} from './lyrics-data.js';

export {SUBJECTS};
export const BARS=4,VERSES=2;
export const TIER_MIN=[0,94,96,98];          // the rating a line's tier needs: any influence, an elite one, the top one
export const WEIGHTS={rhyme:.3,rhythm:.15,theme:.2,connect:.15,devices:.1,craft:.1};
export const PAR=.62,SWING=.8;               // PAR: a typical decent verse. Each build's own par (parFor) is what Quick write matches
export const HOOK_RECIPE={hitmaking:.5,versatility:.25,flow:.25};
export const REVISION_ENERGY=3;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function normal(random){let u=0,v=0;while(!u)u=random();while(!v)v=random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const recipeSkill=(build,recipe)=>Object.entries(recipe).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0);
export const line=id=>LINES[id];
export const hookLine=id=>HOOKS[id];

// ---------- words ----------
export function syllables(text){
  return text.toLowerCase().replace(/[^a-z' -]/g,' ').split(/[\s-]+/).filter(Boolean).reduce((n,w)=>{
    w=w.replace(/'/g,'');if(!w)return n;
    const stem=w.replace(/(?<![cszxg]|sh|ch)es$/,'').replace(/(?<![td])ed$/,'').replace(/(?<![^aeiouy]l)e$/,'').replace(/^y/,'');
    const s=(stem.match(/[aeiouy]+/g)??[]).length;
    return n+Math.max(1,s);
  },0);
}
const lastWord=l=>l.text.toLowerCase().replace(/[^a-z' ]/g,'').trim().split(' ').at(-1);
const shares=(a,b)=>a.motifs.some(m=>b.motifs.includes(m));
// 1 for a true rhyme, .5 for rhyming a word with itself, 0 for none. A 'free' line rhymes only with a line that shares a motif.
export function rhymes(a,b){
  if(!a||!b||a.id===b.id)return 0;
  if(a.end==='free'||b.end==='free')return shares(a,b)?1:0;
  if(a.end!==b.end)return 0;
  return lastWord(a)===lastWord(b)?.5:1;
}

// ---------- what your ratings open ----------
// Which rating unlocks a line: unconventional lines need Creativity, devices Wordplay, images Storytelling, the rest Lyricism.
export function unlockedBy(l){
  if(l.devices.includes('odd'))return 'creativity';
  if(l.devices.some(d=>d==='metaphor'||d==='double'||d==='punch'))return 'wordplay';
  if(l.devices.includes('image'))return 'storytelling';
  return 'lyricism';
}
export const lineOpen=(build,l)=>rating(build,unlockedBy(l))>=TIER_MIN[l.tier];
export function gates(build){
  const v=rating(build,'versatility'),lyr=rating(build,'lyricism'),flow=rating(build,'flow');
  return {candidates:v>=96?5:v>=94?4:3,freeRevisions:lyr>=96?3:2,flowTolerance:flow>=94?3:2};
}
export function openCount(build){return LINES.filter(l=>lineOpen(build,l)).length;}

// ---------- scoring ----------
const PATTERNS=[[[0,1],[2,3]],[[0,2],[1,3]]];   // AABB, ABAB
const DEVICE_VALUE={metaphor:.5,double:.6,image:.4,internal:.3,odd:.3};
// Scores a verse of 1-4 lines (a partial verse scores only what's there). Each part is 0-1; total is the weighted blend.
export function scoreVerse(ids,subject,build){
  const ls=ids.map(line),n=ls.length,parts={};
  if(!n)return {total:0,parts};
  const pairs=PATTERNS.map(p=>p.filter(([a,b])=>b<n));
  if(pairs[0].length||pairs[1].length)parts.rhyme=Math.max(...pairs.filter(p=>p.length).map(p=>p.reduce((s,[a,b])=>s+rhymes(ls[a],ls[b]),0)/p.length));
  if(n>=2){
    const syl=ls.map(l=>syllables(l.text)),spread=Math.max(...syl)-Math.min(...syl);
    parts.rhythm=clamp(1-Math.max(0,spread-gates(build).flowTolerance)*.2,0,1);
    let c=0;for(let i=1;i<n;i++)c+=shares(ls[i-1],ls[i])?1:0;parts.connect=c/(n-1);
  }
  parts.theme=ls.reduce((s,l)=>s+(l.subject===subject?1:l.subject===''?.5:0),0)/n;
  const dev=ls.reduce((s,l,i)=>s+l.devices.reduce((d,x)=>d+(x==='punch'?(i===BARS-1?1:.3):DEVICE_VALUE[x]??0),0),0);
  parts.devices=clamp(dev/(2*n/BARS),0,1);
  parts.craft=ls.reduce((s,l)=>s+l.tier/3,0)/n;
  const keys=Object.keys(parts),w=keys.reduce((s,k)=>s+WEIGHTS[k],0);
  return {total:keys.reduce((s,k)=>s+WEIGHTS[k]*parts[k],0)/w,parts};
}
export function scoreHook(id,subject){const h=hookLine(id);return .5*(h.subject===subject?1:h.subject===''?.6:.2)+.5*h.tier/2;}

// ---------- offers ----------
function pickWeighted(pool,weight,random){
  const total=pool.reduce((s,l)=>s+weight(l),0);let r=random()*total;
  for(const l of pool){r-=weight(l);if(r<=0)return l;}
  return pool.at(-1);
}
// The candidates for the next bar. At least one rhymes with the bar it pairs with, so a scheme is always possible.
export function offers(build,subject,verse,used,random=Math.random){
  const n=gates(build).candidates,taken=new Set([...used,...verse]);
  let pool=LINES.filter(l=>lineOpen(build,l)&&!taken.has(l.id));
  const weight=l=>l.subject===subject?3:l.subject===''?1.5:.6,out=[];
  while(out.length<n&&pool.length){const l=pickWeighted(pool,weight,random);out.push(l);pool=pool.filter(x=>x!==l);}
  const bar=verse.length,partner=bar===1?verse[0]:bar===3?verse[2]:null;
  if(partner!=null&&!out.some(l=>rhymes(l,line(partner))===1)){
    const fits=pool.filter(l=>rhymes(l,line(partner))===1);
    if(fits.length){out[out.length-1]=pickWeighted(fits,weight,random);}
  }
  if(!out.some(l=>l.subject===subject)){
    const fits=pool.filter(l=>l.subject===subject&&!out.includes(l)),slot=out.findIndex(l=>partner==null||rhymes(l,line(partner))<1);
    if(fits.length&&slot>=0)out[slot]=pickWeighted(fits,weight,random);
  }
  return out.map(l=>l.id).sort(()=>random()-.5);
}
export function hookOffers(build,subject){
  const open=HOOKS.filter(h=>rating(build,'hitmaking')>=TIER_MIN[h.tier]);
  return [...open.filter(h=>h.subject===subject),...open.filter(h=>h.subject==='')].slice(0,3).map(h=>h.id);
}

// ---------- a session ----------
export function startBlocked(state){return C.blocked(state,'write');}
export function start(state,type='lyrical'){
  const why=startBlocked(state);if(why)throw new Error(why);
  if(type!=='lyrical')throw new Error('Only lyrical songs use the notebook for now.');
  return {type,step:'subject',subject:null,verses:[[]],offers:[],history:[],hookOffers:[],hook:null,revisions:0,extraEnergy:0};
}
export const currentVerse=s=>s.verses.at(-1);
export const usedIds=s=>s.verses.flat();
export function chooseSubject(session,build,subject,random=Math.random){
  if(!SUBJECTS[subject])throw new Error('Unknown subject');
  session.subject=subject;session.step='bars';session.offers=offers(build,subject,[],[],random);
}
export function pick(session,build,id,random=Math.random){
  if(session.step!=='bars'||!session.offers.includes(id))throw new Error('Not one of the options.');
  session.history.push({offers:session.offers,verses:session.verses.map(v=>[...v])});
  currentVerse(session).push(id);
  if(currentVerse(session).length===BARS){
    if(session.verses.length<VERSES)session.verses.push([]);
    else{session.step='hook';session.offers=[];session.hookOffers=hookOffers(build,session.subject);return;}
  }
  const v=currentVerse(session);session.offers=offers(build,session.subject,v,usedIds(session).filter(x=>!v.includes(x)),random);
}
// Cross out the last bar: its options come back as they were.
export function back(session){
  if(session.step==='hook'){session.hook=null;}
  const h=session.history.pop();if(!h){session.step='subject';session.subject=null;session.offers=[];return;}
  session.verses=h.verses;session.offers=h.offers;session.step='bars';session.hookOffers=[];session.hook=null;
}
export function revisionCost(session,build){return session.revisions<gates(build).freeRevisions?0:REVISION_ENERGY;}
export function reviseBlocked(state,session){
  if(session.step!=='bars')return 'Nothing to revise.';
  const cost=revisionCost(session,state.build);
  return state.energy<C.ENERGY.write+session.extraEnergy+cost?'Too tired to tear out another page.':null;
}
// Tear out the page: new options for this bar.
export function revise(state,session,random=Math.random){
  const why=reviseBlocked(state,session);if(why)throw new Error(why);
  session.extraEnergy+=revisionCost(session,state.build);session.revisions++;
  const v=currentVerse(session),shown=session.offers;
  session.offers=offers(state.build,session.subject,v,[...usedIds(session).filter(x=>!v.includes(x)),...shown],random);
  if(session.offers.length<2)session.offers=offers(state.build,session.subject,v,usedIds(session).filter(x=>!v.includes(x)),random);
}
export function pickHook(session,id){
  if(session.step!=='hook'||!session.hookOffers.includes(id))throw new Error('Not one of the options.');
  session.hook=id;session.step='done';
}
// The live draft meter, 0-100: everything written so far.
export function draftScore(session,build){
  const vs=session.verses.filter(v=>v.length);if(!vs.length)return 0;
  const sum=vs.reduce((s,v)=>s+scoreVerse(v,session.subject,build).total*v.length,0),bars=vs.reduce((s,v)=>s+v.length,0);
  return Math.round(100*sum/bars);
}
// A build's par: what a decent session (60% sharp picks) scores with the options its ratings open, measured once by
// simulation. A session at par writes what Quick write would, so the notebook never punishes a build for its smaller bank.
const pars=new Map();
export function parFor(build){
  const key=ATTRIBUTE_IDS.map(id=>rating(build,id)).join(',');
  if(!pars.has(key)){
    let seed=12345;const r=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
    let play=0,hook=0;const n=120,subs=Object.keys(SUBJECTS);
    for(let i=0;i<n;i++){const s=simulateSession(build,.6,r,subs[i%subs.length]);play+=sessionPlay(s,build);hook+=scoreHook(s.hook,s.subject);}
    pars.set(key,{play:play/n,hook:hook/n});
  }
  return pars.get(key);
}
const ATTRIBUTE_IDS=['lyricism','wordplay','storytelling','creativity','versatility','flow','hitmaking'];
const sessionPlay=(session,build)=>session.verses.reduce((s,v)=>s+scoreVerse(v,session.subject,build).total,0)/session.verses.length;
// What the finished draft will write: play scores and the parts before the small roll of the day.
export function outcome(session,build){
  const verses=session.verses.map(v=>scoreVerse(v,session.subject,build)),play=verses.reduce((s,v)=>s+v.total,0)/verses.length,par=parFor(build);
  const hookPlay=session.hook==null?par.hook:scoreHook(session.hook,session.subject);
  const lyrics=clamp(recipeSkill(build,C.SONG_TYPES.lyrical.recipe)+(play-par.play)*SWING,0,1);
  const hook=clamp(recipeSkill(build,HOOK_RECIPE)+(hookPlay-par.hook)*SWING,0,1);
  return {verses,play,hookPlay,lyrics:Math.round(100*lyrics),hook:Math.round(100*hook),lyricsPen:lyrics,hookPen:hook};
}
export function verdict(play){return play>=.85?'This one could live forever.':play>=.72?'A strong draft. Every bar earns its place.':play>=.6?'A solid foundation. Some lines could use another pass.':play>=.45?'It holds together, just about.':'The pieces don\'t fit yet.';}
// Keep the song: spends the write action (and any extra revision energy) and puts it in your catalogue.
export function finish(state,session,random=Math.random){
  if(session.step!=='done')throw new Error('Finish the song first.');
  if(state.energy<C.ENERGY.write+session.extraEnergy)throw new Error('Too tired to finish it today.');
  C.spend(state,'write');state.energy=clamp(state.energy-session.extraEnergy,0,100);
  const o=outcome(session,state.build),roll=normal(random)*.03;
  const pen=clamp(o.lyricsPen+roll,0,1),hook=clamp(o.hookPen+roll,0,1);
  const song=C.draft(state,session.type,C.SONG_TYPES[session.type].recipe,random,{pen,subject:session.subject,notebook:{verses:session.verses.map(v=>[...v]),hook:session.hook,play:Math.round(100*o.play)},parts:{lyrics:Math.round(100*pen),hook:Math.round(100*hook)}});
  song.pen=pen;
  C.addLog(state,`Wrote "${song.title}" in the notebook: ${SUBJECTS[session.subject].label.toLowerCase()}. Lyrics ${song.parts.lyrics}, hook ${song.parts.hook}.`,pen>.75?'good':'info');
  return song;
}

// ---------- for sims and tests ----------
// Plays a whole session: with chance `accuracy` each bar takes the best option by the partial verse score, otherwise a random one.
export function simulateSession(build,accuracy,random=Math.random,subject=null){
  const s={type:'lyrical',step:'subject',subject:null,verses:[[]],offers:[],history:[],hookOffers:[],hook:null,revisions:0,extraEnergy:0};
  const subs=Object.keys(SUBJECTS);chooseSubject(s,build,subject??subs[Math.floor(random()*subs.length)],random);
  while(s.step==='bars'){
    const v=currentVerse(s),best=[...s.offers].sort((a,b)=>scoreVerse([...v,b],s.subject,build).total-scoreVerse([...v,a],s.subject,build).total)[0];
    pick(s,build,random()<accuracy?best:s.offers[Math.floor(random()*s.offers.length)],random);
  }
  const bestHook=[...s.hookOffers].sort((a,b)=>scoreHook(b,s.subject)-scoreHook(a,s.subject))[0];
  pickHook(s,random()<accuracy?bestHook:s.hookOffers[Math.floor(random()*s.hookOffers.length)]);
  return s;
}
