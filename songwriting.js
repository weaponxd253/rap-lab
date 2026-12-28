import {syllables} from './lyric-language.js';
// The notebook: writing songs as small games (docs/career-mode.md section 14, slices 1 and 2).
// Pure rules. A session is a plain object the UI holds until you keep the song; nothing is saved mid-session.
// Every game works the same way: an optional subject, then a fixed run of slots, each filled from a few offered options.
// Options have no fixed score: what you pick is scored on how it fits together. Ratings decide what's offered;
// the score then moves the song around what your ratings predict, measured against your own par.
import {rating,skill} from './freestyle.js';
import {titleFrom} from './lyric-library.js';
import * as C from './career.js';
import * as R from './rivals.js';
import {label as labelInfo} from './labels.js';
import {LINES,HOOKS,SUBJECTS} from './lyrics-data.js';
import {GROOVES,PHRASES,CONTOURS,CARDS,CARD_KINDS,CLICKS,CLASHES,STORY_CARDS,STORY_ROLES,ARCS,STRATEGY_KIND,KIND_RATING,KIND_LABEL,JABS,REPUTATION} from './writing-data.js';
import {writer,ratingFor,writerLevel} from './writer-data.js';
import {moments,careerSubjects,AUTHENTIC_MONTHS} from './story.js';
export * as drafts from './song-drafts.js';
export {loadLyricLibrary} from './lyric-library.js';

export {SUBJECTS};
export const BARS=4,VERSES=2;
export const TIER_MIN=[0,94,96,98];          // the rating a tier needs: any influence, an elite one, the top one
export const WEIGHTS={rhyme:.3,rhythm:.15,theme:.2,connect:.15,devices:.1,craft:.1};
export const PAR=.62,SWING=.8;               // PAR: a typical decent session. Each build's own par (parFor) is what Quick write matches
export const HOOK_RECIPE={hitmaking:.5,versatility:.25,flow:.25};
export const REVISION_ENERGY=3;
export const AUTHENTIC_BONUS=4;              // critics, for a song about something that really just happened
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function normal(random){let u=0,v=0;while(!u)u=random();while(!v)v=random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const recipeSkill=(build,recipe)=>Object.entries(recipe).reduce((n,[id,w])=>n+w*skill(rating(build,id)),0);
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const blend=(parts,weights)=>{const keys=Object.keys(parts).filter(k=>parts[k]!=null),w=keys.reduce((s,k)=>s+weights[k],0);return w?keys.reduce((s,k)=>s+weights[k]*parts[k],0)/w:0;};
export const line=id=>LINES[id];
export const hookLine=id=>HOOKS.find(h=>h.id===id);

// ---------- words ----------
export {syllables} from './lyric-language.js';

const lastWord=l=>l.text.toLowerCase().replace(/[^a-z' ]/g,'').trim().split(' ').at(-1);
const shares=(a,b)=>a.motifs.some(m=>b.motifs.includes(m));
// 1 for a true rhyme, .5 for rhyming a word with itself, 0 for none. A 'free' line rhymes only with a line that shares a motif.
export function rhymes(a,b){
  if(!a||!b||a.id===b.id)return 0;
  if(a.end==='free'||b.end==='free')return shares(a,b)?1:0;
  if(a.end!==b.end)return 0;
  return lastWord(a)===lastWord(b)?.5:1;
}
function pickWeighted(pool,weight,random){
  const total=pool.reduce((s,l)=>s+weight(l),0);let r=random()*total;
  for(const l of pool){r-=weight(l);if(r<=0)return l;}
  return pool.at(-1);
}
function draw(pool,n,weight,random){const out=[];pool=[...pool];while(out.length<n&&pool.length){const x=pickWeighted(pool,weight,random);out.push(x);pool=pool.filter(p=>p!==x);}return out;}
const shuffle=(a,random)=>a.map(x=>[random(),x]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
const titleCase=t=>titleFrom(t).split(' ').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');

// ---------- what your ratings open ----------
// Which rating unlocks a verse line: unconventional lines need Creativity, devices Wordplay, images Storytelling, the rest Lyricism.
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
const opens=(build,ratingId,tier)=>rating(build,ratingId)>=TIER_MIN[tier];

// =====================================================================================
// Lyrical: Build Your Bars. Two four-bar verses, then a hook.
// =====================================================================================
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
  return {total:blend(parts,WEIGHTS),parts};
}
export function scoreHook(id,subject){const h=hookLine(id);return .5*(h.subject===subject?1:h.subject===''?.6:.2)+.5*h.tier/2;}
// The candidates for the next bar. At least one rhymes with the bar it pairs with, so a scheme is always possible.
export function offers(build,subject,verse,used,random=Math.random){
  const n=gates(build).candidates,taken=new Set([...used,...verse]);
  const pool=LINES.filter(l=>lineOpen(build,l)&&!taken.has(l.id)),weight=l=>l.subject===subject?3:l.subject===''?1.5:.6;
  const out=draw(pool,n,weight,random),rest=pool.filter(l=>!out.includes(l));
  const bar=verse.length,partner=bar===1?verse[0]:bar===3?verse[2]:null;
  if(partner!=null&&!out.some(l=>rhymes(l,line(partner))===1)){
    const fits=rest.filter(l=>rhymes(l,line(partner))===1);
    if(fits.length)out[out.length-1]=pickWeighted(fits,weight,random);
  }
  if(!out.some(l=>l.subject===subject)){
    const fits=rest.filter(l=>l.subject===subject&&!out.includes(l)),slot=out.findIndex(l=>partner==null||rhymes(l,line(partner))<1);
    if(fits.length&&slot>=0)out[slot]=pickWeighted(fits,weight,random);
  }
  return shuffle(out.map(l=>l.id),random);
}
export function hookOffers(build,subject){
  const open=HOOKS.filter(h=>opens(build,'hitmaking',h.tier));
  return [...open.filter(h=>h.subject===subject),...open.filter(h=>h.subject==='')].slice(0,3).map(h=>h.id);
}
const baseSubjects=()=>Object.entries(SUBJECTS).map(([id,s])=>({id,...s,bank:id}));
const withCareer=state=>[...baseSubjects(),...careerSubjects(state)];
const LYRICAL={
  label:'Build Your Bars',blurb:'Pick a subject, build two verses that rhyme and connect, then pick a hook.',
  subjects:withCareer,
  slots:()=>[...Array.from({length:VERSES*BARS},(_,i)=>({label:`Verse ${Math.floor(i/BARS)+1} · bar ${i%BARS+1} of ${BARS}`,section:`Verse ${Math.floor(i/BARS)+1}`})),{label:'Pick the hook',section:'Hook',note:'Hitmaking opens catchier hooks. The hook is its own part of the song.'}],
  offers(s,build,random,exclude){
    const i=s.picks.length;
    if(i>=VERSES*BARS)return hookOffers(build,s.bank);
    const start=Math.floor(i/BARS)*BARS,verse=s.picks.slice(start,i);
    return offers(build,s.bank,verse,[...s.picks.slice(0,start),...exclude],random);
  },
  item(s,id){
    if(typeof id==='string'){const h=hookLine(id);return {text:h.text,notes:[]};}
    const l=line(id);return {text:l.text,notes:[`${syllables(l.text)} syllables`,...l.devices.map(d=>DEVICE_LABEL[d])]};
  },
  score(s,build){
    const verses=[s.picks.slice(0,BARS),s.picks.slice(BARS,2*BARS)].filter(v=>v.length).map(v=>scoreVerse(v,s.bank,build));
    const bars=Math.min(s.picks.length,VERSES*BARS);
    const play=verses.length?verses.reduce((n,v,i)=>n+v.total*Math.min(BARS,bars-i*BARS),0)/bars:0;
    const hook=s.picks[VERSES*BARS];
    return {play,hookPlay:hook!=null?scoreHook(hook,s.bank):null,sections:verses.map((v,i)=>({label:`Verse ${i+1}`,...v}))};
  },
  feeds:{lyrics:'play',hook:'hookPlay'},
  recipe:()=>C.SONG_TYPES.lyrical.recipe,
  synthetic(i){return {bank:Object.keys(SUBJECTS)[i%4],subject:Object.keys(SUBJECTS)[i%4]};}
};
export const DEVICE_LABEL={metaphor:'metaphor',double:'double meaning',punch:'punchline',image:'imagery',internal:'internal rhyme',odd:'unconventional'};

// =====================================================================================
// Commercial: Find the Hook. A four-line chorus from short phrases, then how it's sung.
// =====================================================================================
const phrase=id=>PHRASES.find(p=>p.id===id);
// The chorus as phrases: a repeat option ('r0' = sing line 1 again) resolves to the line it repeats.
const isRepeat=id=>/^r\d$/.test(id);
export function chorus(s){const out=[];for(const id of s.picks.slice(0,4))out.push(isRepeat(id)?out[Number(id.slice(1))]:phrase(id));return out;}
const inPocket=(p,groove)=>{const [lo,hi]=GROOVES[groove].pocket,n=syllables(p.text);return n<lo?clamp(1-.25*(lo-n),0,1):n>hi?clamp(1-.25*(n-hi),0,1):1;};
const simple=p=>{const words=p.text.replace(/[^a-zA-Z' ]/g,'').split(' ').filter(Boolean),avg=mean(words.map(w=>w.length)),n=syllables(p.text);return n<=8&&avg<=4.6?1:n<=10?.6:.3;};
function titleCount(lines){const c={};for(const p of lines)if(p.title)c[p.id]=(c[p.id]??0)+1;return Math.max(0,...Object.values(c));}
export function contourFits(id,lines,groove){
  if(lines.length<4)return false;
  const ids=lines.map(p=>p.id),d=new Set(ids).size,syl=lines.map(p=>syllables(p.text)),spread=Math.max(...syl)-Math.min(...syl);
  switch(id){
    case 'chant':return mean(syl)<=7&&d<=2;
    case 'singsong':return d===2&&spread<=2&&((ids[0]===ids[2]&&ids[1]===ids[3])||(ids[0]===ids[1]&&ids[2]===ids[3]));
    case 'call':return ids[0]===ids[2]&&ids[1]!==ids[0]&&ids[3]!==ids[0];
    case 'rise':return syl[3]===Math.max(...syl)&&syl[3]>syl[0];
    case 'earworm':return titleCount(lines)>=2;
    case 'anthem':return d===2&&titleCount(lines)>=2&&lines.every(p=>inPocket(p,groove)===1);
  }
  return false;
}
const HOOK_WEIGHTS={repetition:.25,rhythm:.2,simple:.15,title:.1,theme:.1,melody:.2};
const HOOK_GAME={
  label:'Find the Hook',blurb:'Build a four-line chorus from short phrases. Repetition, rhythm and a title drop make it stick.',
  subjects:withCareer,
  prepare(state,s,random){const g=Object.keys(GROOVES);s.groove=g[Math.floor(random()*g.length)];},
  slots:()=>[...[1,2,3,4].map(n=>({label:`Chorus line ${n} of 4`,section:'Chorus'})),{label:'How is it sung?',section:'Sung as',note:'Each way of singing suits a different kind of chorus.'}],
  prompt(s){const g=GROOVES[s.groove];return `Tez sent ${g.label} at ${g.bpm} BPM. Lines of ${g.pocket[0]}–${g.pocket[1]} syllables sit in the pocket.`;},
  offers(s,build,random,exclude){
    const i=s.picks.length;
    if(i>=4)return CONTOURS.filter(c=>opens(build,'hitmaking',c.tier)).map(c=>c.id);
    const used=new Set([...s.picks,...exclude]),weight=p=>(p.subject===s.bank?3:p.subject===''?1.5:.4)*(inPocket(p,s.groove)===1?1.3:1);
    const pool=PHRASES.filter(p=>opens(build,'hitmaking',p.tier)&&!used.has(p.id)),out=draw(pool,gates(build).candidates,weight,random);
    if(!out.some(p=>inPocket(p,s.groove)===1)){const fits=pool.filter(p=>!out.includes(p)&&inPocket(p,s.groove)===1);if(fits.length)out[out.length-1]=pickWeighted(fits,weight,random);}
    const lines=chorus(s),repeats=[];
    if(i>=1)repeats.push('r0');
    if(i>=2&&lines[i-1].id!==lines[0].id)repeats.push(`r${i-1}`);
    return [...shuffle(out.map(p=>p.id),random),...repeats.filter(r=>!exclude.includes(r))];
  },
  item(s,id){
    if(isRepeat(id)){const p=chorus(s)[Number(id.slice(1))];return {text:p.text,notes:[`repeat line ${Number(id.slice(1))+1}`]};}
    const c=CONTOURS.find(c=>c.id===id);if(c)return {text:c.label,notes:[c.blurb]};
    const p=phrase(id);return {text:p.text,notes:[`${syllables(p.text)} syllables`,p.title?'title drop':null].filter(Boolean)};
  },
  written(s,i){return i<4?chorus(s)[i]?.text:CONTOURS.find(c=>c.id===s.picks[4])?.label;},
  score(s,build){
    const lines=chorus(s),n=lines.length,parts={};
    if(!n)return {play:0,sections:[]};
    const d=new Set(lines.map(p=>p.id)).size,distinct=[...new Map(lines.map(p=>[p.id,p])).values()];
    if(n>=2)parts.repetition=n===4?[0,.15,1,.75,.3][d]:n>d?.9:.6;
    parts.rhythm=mean(lines.map(p=>inPocket(p,s.groove)));
    parts.simple=mean(distinct.map(simple));
    parts.title=n>=2?(titleCount(lines)>=2?1:titleCount(lines)===1?.5:0):null;
    parts.theme=mean(distinct.map(p=>p.subject===s.bank?1:p.subject===''?.5:0));
    const c=s.picks[4]&&CONTOURS.find(x=>x.id===s.picks[4]);
    if(c)parts.melody=clamp((contourFits(c.id,lines,s.groove)?.8:.25)+.07*c.tier,0,1);
    const play=blend(parts,HOOK_WEIGHTS);
    return {play,sections:[{label:'Chorus',total:play,parts}]};
  },
  feeds:{hook:'play'},
  recipe:()=>C.SONG_TYPES.commercial.recipe,
  title(s){const lines=chorus(s),c={};for(const p of lines)if(p.title)c[p.id]=(c[p.id]??0)+1;const best=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return titleCase(best?phrase(best[0]).text:lines[0].text);},
  synthetic(i){const g=Object.keys(GROOVES);return {bank:Object.keys(SUBJECTS)[i%4],subject:Object.keys(SUBJECTS)[i%4],groove:g[i%g.length]};}
};

// =====================================================================================
// Experimental: Break the Pattern. A theme, a rhythm and a texture that shouldn't work together, until they do.
// =====================================================================================
const card=id=>CARDS.find(c=>c.id===id);
const KIND_ORDER=Object.keys(CARD_KINDS);
// +1 when two cards click, -1 when they clash, 0 when they just sit there.
export function chemistry(a,b){
  let n=0;for(const x of a.tags)for(const y of b.tags){if(x===y)continue;const k=[x,y].sort().join('+');if(CLICKS.has(k))n++;else if(CLASHES.has(k))n--;}
  return clamp(n,-1,1);
}
// What Creativity lets you see about an option: which already-picked cards it clicks or clashes with.
export function hints(s,build,id){
  const c=rating(build,'creativity');if(c<94)return [];
  const picked=s.picks.map(card),out=picked.map(p=>({with:p.text,chem:chemistry(card(id),p)})).filter(h=>h.chem>0||(c>=98&&h.chem<0));
  return c>=96?out:out.slice(0,1);
}
const PATTERN_WEIGHTS={chemistry:.5,boldness:.3,surprise:.2};
const PATTERN={
  label:'Break the Pattern',blurb:'Combine a theme, a rhythm and a production texture. Some combinations click and some fall apart.',
  slots:()=>KIND_ORDER.map(k=>({label:`Pick a ${CARD_KINDS[k].toLowerCase()}`,section:'The idea'})),
  prompt(s,build){const c=rating(build,'creativity');return c>=98?'Your creativity shows you what clicks and what clashes.':c>=96?'Your creativity shows you what clicks.':c>=94?'Your creativity gives you a hunch now and then.':'No hints: you\'re trusting your gut.';},
  offers(s,build,random,exclude){
    const kind=KIND_ORDER[s.picks.length],pool=CARDS.filter(c=>c.kind===kind&&opens(build,'creativity',c.tier)&&!exclude.includes(c.id));
    return shuffle(draw(pool,gates(build).candidates,()=>1,random).map(c=>c.id),random);
  },
  item(s,id){const c=card(id);return {text:c.text,notes:[]};},
  score(s){
    const cs=s.picks.map(card),parts={};if(!cs.length)return {play:0,sections:[]};
    const pairs=[];for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++)pairs.push(chemistry(cs[i],cs[j]));
    if(pairs.length)parts.chemistry=mean(pairs.map(p=>(p+1)/2));
    parts.boldness=mean(cs.map(c=>c.tier/3));
    const tags=cs.flatMap(c=>c.tags);parts.surprise=new Set(tags).size/tags.length;
    const play=blend(parts,PATTERN_WEIGHTS);return {play,sections:[{label:'The idea',total:play,parts}]};
  },
  feeds:{lyrics:'play',hook:'play'},roll:.1,
  recipe:()=>C.SONG_TYPES.experimental.recipe,
  synthetic(){return {};}
};

// =====================================================================================
// Diss track: The Counterattack. Four bars of ammunition from the rivalry's real history.
// =====================================================================================
const DISS_TITLE=['Open Letter to','Dear','Eulogy for','Receipts for','Memo to','Notes on'];
// Everything you could say about a rival right now. true:false is a rumour.
export function topics(state,id){
  const r=R.rival(id),rel=state.rivals?.rel?.[id],cast=state.rivals?.cast?.[id]??{},out=[];
  const add=(key,text,kind,power,truth=true,fresh=false)=>out.push({id:key,text,kind,power,true:truth,fresh});
  (REPUTATION[id]??[]).forEach(([t,k,p],i)=>add(`rep${i}`,t,k,p));
  JABS.forEach(([t,k,p,truth],i)=>add(`j${i}`,t,k,p,truth));
  if(rel?.incoming)add('answer',`"${rel.incoming.title}"? I've heard warmer threats in a fortune cookie`,'bars',2,true,state.month-rel.incoming.month<=2);
  const won=(rel?.rounds??[]).filter(x=>x.winner==='you'),lost=(rel?.rounds??[]).filter(x=>x.winner==='them');
  if(won.length)add('won',`Round ${(rel.rounds.indexOf(won.at(-1)))+1}, I sent you home. Go run the tape back`,'hook',3,true,state.month-won.at(-1).month<=6);
  if(lost.length)add('lost',`You won one round and built a whole personality on it`,'secret',2,true,state.month-lost.at(-1).month<=6);
  if(cast.label){const l=labelInfo(cast.label);add('label',`${l?.short??'Your label'} owns your masters and your opinions`,'secret',2);}
  const theirs=cast.fans??r?.fans??0;
  if(state.fans>theirs*2&&theirs>0)add('small',`I've got ${Math.round(state.fans/Math.max(1,theirs))} times your fans and I'm still the underdog`,'hook',2);
  else if(theirs>state.fans*20)add('big','All them fans and not one of them can quote you','bars',2);
  if(state.respect>(r?.respect??50)+10)add('respect','The critics skip you like an intro track','bars',2);
  if((rel?.history??[]).some(h=>h.who==='them'&&state.month-h.month<=3))add('air','You went at me on air, now hear it with a beat behind it','hook',2,true,true);
  return out;
}
const topicOpen=(build,t)=>t.power<3||opens(build,KIND_RATING[t.kind],1);
const topic=(s,id)=>s.pool.find(t=>t.id===id);
const DISS_WEIGHTS={truth:.3,fit:.25,fresh:.15,escalation:.2,variety:.1};
const DISS={
  label:'The Counterattack',blurb:'Four bars of ammunition. True and recent hits hardest; a rumour lands, unless they have receipts.',
  prepare(state,s){s.pool=topics(state,s.ctx.target);s.subject=s.ctx.target;},
  slots:()=>[1,2,3,4].map(n=>({label:`Bar ${n} of 4`,section:'The verse'})),
  prompt(s){return `${R.STRATEGIES[s.ctx.strategy].label}: ${KIND_LABEL[STRATEGY_KIND[s.ctx.strategy]]} lines suit it. Save your strongest for last.`;},
  offers(s,build,random,exclude){
    const kind=STRATEGY_KIND[s.ctx.strategy],pool=s.pool.filter(t=>topicOpen(build,t)&&!s.picks.includes(t.id)&&!exclude.includes(t.id));
    const weight=t=>(t.kind===kind?2.2:1)*(t.fresh?1.5:1),out=draw(pool,gates(build).candidates,weight,random);
    if(!out.some(t=>t.kind===kind)){const fits=pool.filter(t=>t.kind===kind&&!out.includes(t));if(fits.length)out[0]=pickWeighted(fits,weight,random);}
    return shuffle(out.map(t=>t.id),random);
  },
  item(s,id){const t=topic(s,id);return {text:t.text,notes:[KIND_LABEL[t.kind],'●'.repeat(t.power)+'○'.repeat(3-t.power),t.true?(t.fresh?'fresh':null):'rumour: they may have receipts'].filter(Boolean)};},
  score(s){
    const ts=s.picks.map(id=>topic(s,id)),n=ts.length,parts={};if(!n)return {play:0,sections:[]};
    const kind=STRATEGY_KIND[s.ctx.strategy];
    parts.truth=mean(ts.map(t=>t.true?1:.35));
    parts.fit=mean(ts.map(t=>t.kind===kind?1:0));
    parts.fresh=clamp(ts.filter(t=>t.fresh).length/2,0,1);
    if(n>=2){let up=0;for(let i=1;i<n;i++)up+=ts[i].power>=ts[i-1].power?1:0;parts.escalation=.6*up/(n-1)+(n===4&&ts[3].power===Math.max(...ts.map(t=>t.power))?.4:0);}
    parts.variety=new Set(ts.map(t=>t.kind)).size/Math.min(n,3);
    parts.variety=clamp(parts.variety,0,1);
    const play=blend(parts,DISS_WEIGHTS);return {play,sections:[{label:'The verse',total:play,parts}]};
  },
  feeds:{lyrics:'play'},
  roll:s=>(R.STRATEGIES[s.ctx.strategy].variance??.09)/3,
  recipe:s=>R.STRATEGIES[s.ctx.strategy].recipe,
  draftType:'diss',
  title(s,random){return `${DISS_TITLE[Math.floor(random()*DISS_TITLE.length)]} ${R.rival(s.ctx.target).name.split(' ').at(-1)}`;},
  extra(s){return {target:s.ctx.target,strategy:s.ctx.strategy,fabricated:s.picks.filter(id=>!topic(s,id).true).length};},
  log(state,song,s){const r=R.rival(s.ctx.target);return `Wrote "${song.title}" in the notebook, aimed at ${r.name}. ${song.pen>.75?'This one is going to hurt.':song.pen>.5?'It\'s got teeth.':'It needs more venom.'}${song.fabricated?` ${song.fabricated===1?'One line is':`${song.fabricated} lines are`} a rumour.`:''}`;},
  synthetic(i){
    const strategies=Object.keys(STRATEGY_KIND),fake={month:0,fans:20000,respect:50,rivals:{rel:{saint:{incoming:{title:'Footnotes',month:0},rounds:[],history:[]}},cast:{saint:{fans:45000,label:'foundation'}}}};
    return {ctx:{target:'saint',strategy:strategies[i%strategies.length]},pool:topics(fake,'saint'),subject:'saint'};
  }
};

// =====================================================================================
// Storytelling: Tell Your Story. Four chapters of your own career, in order.
// =====================================================================================
const storyCard=(s,id)=>s.pool.find(c=>c.id===id);
const cardOpen=(build,c)=>c.real||opens(build,'storytelling',c.tier);
export function storyPool(state){
  return [...moments(state).map(m=>({...m,real:true,tier:2,fresh:state.month-m.month<=AUTHENTIC_MONTHS,when:C.dateLabel({startYear:state.startYear,month:m.month})})),...STORY_CARDS];
}
const STORY_WEIGHTS={chronology:.25,arc:.25,role:.2,truth:.2,craft:.1};
const ROLE_LABEL={setup:'The setup',conflict:'The conflict',turn:'The turn',resolution:'The resolution'};
const STORY={
  label:'Tell Your Story',blurb:'Put four moments in order: setup, conflict, turn, resolution. What really happened reads as true.',
  prepare(state,s){s.pool=storyPool(state);},
  slots:()=>STORY_ROLES.map(r=>({label:ROLE_LABEL[r],section:'Your story'})),
  prompt(s){const real=s.pool.filter(c=>c.real).length;return real>3?`Your career has given you ${real} moments to work with.`:'Your career hasn\'t given you much yet. Real moments make a story land.';},
  offers(s,build,random,exclude){
    const role=STORY_ROLES[s.picks.length],pool=s.pool.filter(c=>cardOpen(build,c)&&!s.picks.includes(c.id)&&!exclude.includes(c.id));
    const weight=c=>(c.role===role?3:1)*(c.real?1.6:1),out=draw(pool,gates(build).candidates,weight,random);
    if(!out.some(c=>c.role===role)){const fits=pool.filter(c=>c.role===role&&!out.includes(c));if(fits.length)out[0]=pickWeighted(fits,weight,random);}
    if(!out.some(c=>c.real)){const fits=pool.filter(c=>c.real&&!out.includes(c));if(fits.length)out[out.length-1]=pickWeighted(fits,weight,random);}
    return shuffle(out.map(c=>c.id),random);
  },
  item(s,id){const c=storyCard(s,id);return {text:c.text,notes:[c.real?`${c.when}, from your career`:null,c.mood>0?'a high':c.mood<0?'a low':'steady'].filter(Boolean)};},
  score(s){
    const cs=s.picks.map(id=>storyCard(s,id)),n=cs.length,parts={};if(!n)return {play:0,sections:[]};
    const real=cs.filter(c=>c.real);
    if(real.length>=2){let ok=0;for(let i=1;i<real.length;i++)ok+=real[i].month>=real[i-1].month?1:0;parts.chronology=ok/(real.length-1);}else if(n>=2)parts.chronology=.5;
    parts.arc=Math.max(...Object.values(ARCS).map(arc=>mean(cs.map((c,i)=>c.mood===arc[i]?1:Math.abs(c.mood-arc[i])===1?.4:0))));
    parts.role=mean(cs.map((c,i)=>c.role===STORY_ROLES[i]?1:0));
    parts.truth=clamp(real.length/n+.15*real.filter(c=>c.fresh).length,0,1);
    parts.craft=mean(cs.map(c=>c.tier/3));
    const play=blend(parts,STORY_WEIGHTS);return {play,sections:[{label:'Your story',total:play,parts}]};
  },
  feeds:{lyrics:'play'},
  recipe:()=>C.SONG_TYPES.storytelling.recipe,
  extra(s){return {story:s.picks.filter(id=>storyCard(s,id).real).length};},
  synthetic(){
    const fake=[{id:'m:start',text:'start',role:'setup',mood:0,month:0},{id:'m:first-song',text:'song',role:'setup',mood:0,month:1},{id:'m:broke',text:'broke',role:'conflict',mood:-1,month:8},
      {id:'m:breakout',text:'breakout',role:'turn',mood:1,month:14},{id:'m:fans',text:'fans',role:'resolution',mood:1,month:20}].map(m=>({...m,real:true,tier:2,fresh:m.month>=14,when:''}));
    return {pool:[...fake,...STORY_CARDS]};
  }
};

export const GAMES={lyrical:LYRICAL,commercial:HOOK_GAME,experimental:PATTERN,diss:DISS,storytelling:STORY};
export const PART_LABEL={rhyme:'Rhyme scheme',rhythm:'Rhythm',theme:'On subject',connect:'Connection',devices:'Devices',craft:'Craft',
  repetition:'Repetition',simple:'Simplicity',title:'Title drop',melody:'Melody fit',chemistry:'Chemistry',boldness:'Boldness',surprise:'Surprise',
  truth:'Truth',fit:'Suits the strategy',fresh:'Fresh',escalation:'Escalation',variety:'Variety',chronology:'Chronology',arc:'The arc',role:'Right moment'};

// =====================================================================================
// The session engine
// =====================================================================================
export function startBlocked(state,type='lyrical',ctx={}){
  const why=C.blocked(state,'write');if(why)return why;
  if(!GAMES[type])return 'Unknown kind of song.';
  if(type==='diss'){const st=R.STRATEGIES[ctx.strategy];if(!st||st.live)return 'Pick a strategy.';if(!R.canTarget(state,ctx.target))return 'Pick a target.';}
  return null;
}
const blank=(type,ctx)=>({type,ctx,step:'subject',subject:null,bank:null,subjects:null,picks:[],offers:[],history:[],revisions:0,extraEnergy:0});
export function start(state,type='lyrical',ctx={},random=Math.random){
  const why=startBlocked(state,type,ctx);if(why)throw new Error(why);
  const g=GAMES[type],s=blank(type,ctx);
  g.prepare?.(state,s,random);
  if(g.subjects)s.subjects=g.subjects(state);
  else{s.step='slots';s.offers=g.offers(s,state.build,random,[]);}
  return s;
}
export const game=s=>GAMES[s.type];
export const slots=s=>game(s).slots(s);
export const item=(s,id)=>game(s).item(s,id);
export function chooseSubject(session,build,id,random=Math.random){
  const sub=session.subjects?.find(x=>x.id===id);if(!sub)throw new Error('Unknown subject');
  session.subject=id;session.bank=sub.bank;session.step='slots';session.offers=game(session).offers(session,build,random,[]);
}
export function subjectInfo(session){return session.subjects?.find(x=>x.id===session.subject)??null;}
export function pick(session,build,id,random=Math.random){
  if(session.step!=='slots'||!session.offers.includes(id))throw new Error('Not one of the options.');
  session.history.push({offers:session.offers,picks:[...session.picks]});
  session.picks.push(id);
  if(session.picks.length>=slots(session).length){session.step='done';session.offers=[];return;}
  session.offers=game(session).offers(session,build,random,[]);
}
// Cross out the last pick: its options come back as they were.
export function back(session){
  const h=session.history.pop();
  if(!h){if(session.subjects){session.step='subject';session.subject=null;session.bank=null;session.offers=[];}return;}
  session.picks=h.picks;session.offers=h.offers;session.step='slots';
}
export function revisionCost(session,build){return session.revisions<gates(build).freeRevisions?0:REVISION_ENERGY;}
export function reviseBlocked(state,session){
  if(session.step!=='slots')return 'Nothing to revise.';
  return state.energy<C.ENERGY.write+session.extraEnergy+revisionCost(session,state.build)?'Too tired to tear out another page.':null;
}
// Tear out the page: new options for this slot.
export function revise(state,session,random=Math.random){
  const why=reviseBlocked(state,session);if(why)throw new Error(why);
  session.extraEnergy+=revisionCost(session,state.build);session.revisions++;
  const g=game(session),fresh=g.offers(session,state.build,random,session.offers);
  session.offers=fresh.length>=2?fresh:g.offers(session,state.build,random,[]);
}
// What's written in each slot so far, for the page.
export function written(session){
  const g=game(session);return slots(session).map((sl,i)=>({...sl,text:session.picks[i]==null?null:(g.written?.(session,i)??g.item(session,session.picks[i]).text)}));
}
// The live draft meter, 0-100.
export function draftScore(session,build){const by=dissWriter(session);return by&&session.picks.length?Math.round(100*dissLevel(writer(by.writerId))):session.picks.length?Math.round(100*game(session).score(session,build).play):0;}

// A build's par for a game: what a decent session (60% sharp picks) scores with the options its ratings open, measured
// once by simulation on a typical session. A session at par writes what Quick write would.
const pars=new Map();
const ATTRIBUTE_IDS=['lyricism','wordplay','storytelling','creativity','versatility','flow','hitmaking'];
export function parFor(build,type='lyrical'){
  const key=type+':'+ATTRIBUTE_IDS.map(id=>rating(build,id)).join(',');
  if(!pars.has(key)){
    let seed=12345;const r=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
    let play=0,hook=0,h=0;const n=type==='lyrical'?120:160;
    for(let i=0;i<n;i++){const s=simulateSession(build,.6,r,null,type,i),sc=GAMES[type].score(s,build);play+=sc.play;if(sc.hookPlay!=null){hook+=sc.hookPlay;h++;}}
    pars.set(key,{play:play/n,hookPlay:h?hook/h:PAR});
  }
  return pars.get(key);
}
// A diss somebody else wrote is as good as they are (writers.js).
export const dissWriter=session=>(session.hires??[]).find(h=>h.status==='working'||h.status==='delivered')??null;
export const dissLevel=w=>writerLevel(ratingFor(w,{type:'diss',style:'battle-rap'}));
// What you'd get yourself: written quickly, and with every bar picked well.
const ranges=new Map();
export function dissRange(build,strategy){
  const quick=recipeSkill(build,R.STRATEGIES[strategy].recipe),key=ATTRIBUTE_IDS.map(id=>rating(build,id)).join(',');
  if(!ranges.has(key)){let seed=777;const r=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;let n=0;for(let i=0;i<40;i++)n+=GAMES.diss.score(simulateSession(build,1,r,null,'diss',i),build).play;ranges.set(key,n/40);}
  const top=quick+(ranges.get(key)-parFor(build,'diss').play)*SWING;return {drafted:Math.round(100*quick),best:Math.round(100*clamp(top,0,1))};
}
// What the finished draft will write: the play score, and the song's pen and parts before the small roll of the day.
export function outcome(session,build){
  const g=game(session),sc=g.score(session,build),par=parFor(build,session.type);
  const swing=k=>{const src=g.feeds[k];return src&&sc[src]!=null?(sc[src]-par[src])*SWING:0;};
  const pen=clamp(recipeSkill(build,g.recipe(session))+(sc.play-par.play)*SWING,0,1);
  const lyrics=session.type==='lyrical'?pen:clamp(recipeSkill(build,C.SONG_TYPES.lyrical.recipe)+swing('lyrics'),0,1);
  const hook=clamp(recipeSkill(build,HOOK_RECIPE)+swing('hook'),0,1),by=dissWriter(session);
  if(by){const n=dissLevel(writer(by.writerId));return {play:sc.play,hookPlay:sc.hookPlay,sections:sc.sections,pen:n,lyrics:Math.round(100*n),hook:Math.round(100*hook),lyricsPen:n,hookPen:hook,quick:Math.round(100*recipeSkill(build,g.recipe(session)))};}
  return {play:sc.play,hookPlay:sc.hookPlay,sections:sc.sections,pen,lyrics:Math.round(100*lyrics),hook:Math.round(100*hook),lyricsPen:lyrics,hookPen:hook,quick:Math.round(100*recipeSkill(build,g.recipe(session)))};
}
export function verdict(play){return play>=.85?'This one could live forever.':play>=.72?'A strong draft. Every piece earns its place.':play>=.6?'A solid foundation. Some parts could use another pass.':play>=.45?'It holds together, just about.':'The pieces don\'t fit yet.';}
// Critics hear it when a song is about something that just happened.
export function authenticity(state,session){
  const sub=subjectInfo(session);
  if(sub?.career&&state.month-sub.month<=AUTHENTIC_MONTHS)return AUTHENTIC_BONUS;
  if(session.type==='storytelling'){const real=session.picks.map(id=>storyCard(session,id)).filter(c=>c.real);return real.filter(c=>c.fresh).length>=2?3:real.length>=2?1:0;}
  return 0;
}
// Keep the song: spends the write action (and any extra revision energy) and puts it in your catalogue.
export function finish(state,session,random=Math.random){
  if(session.savedSongId!=null){const saved=state.songs.find(s=>s.id===session.savedSongId);if(saved)return saved;throw new Error('The saved song is unavailable.');}
  if(session.status==='archived')throw new Error('Restore this draft before keeping it.');
  const by=dissWriter(session);if(by?.status==='working')throw new Error(`${writer(by.writerId).name} is still writing it.`);
  if(session.step!=='done')throw new Error('Finish the song first.');
  if(state.energy<C.ENERGY.write+session.extraEnergy)throw new Error('Too tired to finish it today.');
  const g=game(session);
  C.spend(state,'write');state.energy=clamp(state.energy-session.extraEnergy,0,100);
  const o=outcome(session,state.build),sd=typeof g.roll==='function'?g.roll(session):g.roll??.03,roll=normal(random)*sd;
  const pen=clamp(o.pen+roll,0,1),lyrics=session.type==='lyrical'?pen:clamp(o.lyricsPen+roll,0,1),hook=clamp(o.hookPen+roll,0,1);
  // The words, for the recording booth (takes.js): verses and the hook, with punchlines marked.
  const lines=written(session).filter(r=>r.text&&/^(Verse|The verse|Your story|Hook|Chorus)/.test(r.section)).map((r,i)=>({section:r.section,text:r.text,...(/punchline/.test((g.item(session,session.picks[i])?.notes??[]).join(' '))?{punch:true}:{})}));
  const extra={pen,lines,notebook:{game:g.label,picks:[...session.picks],play:Math.round(100*o.play)},parts:{lyrics:Math.round(100*lyrics),hook:Math.round(100*hook)},...(g.extra?.(session)??{})};
  if(session.subject&&session.type!=='diss'){extra.subject=session.bank;if(subjectInfo(session)?.career)extra.inspiration=subjectInfo(session).label;}
  const auth=authenticity(state,session);if(auth)extra.authentic=auth;
  if(g.title)extra.title=g.title(session,random);
  const song=C.draft(state,g.draftType??session.type,g.recipe(session),random,extra);song.pen=pen;
  if(session.persistentId){
    const entries=lines.map((line,i)=>({id:session.picks[i]?.startsWith('j')?`legacy-jabs-${session.picks[i].slice(1)}`:session.picks[i]?.startsWith('rep')?`legacy-reputation-${session.ctx.target}-${session.picks[i].slice(3)}`:`career:${session.persistentId}:${i}`,packId:'legacy-001',type:'diss',lines:[line.text],status:'approved',explicit:false,devices:line.punch?['punch']:[],...(by?{by:by.writerId}:{})}));
    song.lyricDraft={version:1,id:session.persistentId,revision:session.history.length,completed:true,concept:'rivalry',style:'battle-rap',sections:[{id:`${session.persistentId}:verse`,kind:'verse',target:entries.length,entries}],collaborators:[],instrumental:null,...(by?{hires:[structuredClone(by)]}:{})};
    if(by?.credited)song.lyricCredits=[{artistId:state.artistId,role:'writer'},{artistId:by.writerId,role:'diss'}];
    session.savedSongId=song.id;session.status='ready';session.title=song.title;
  }
  const sub=subjectInfo(session);
  C.addLog(state,g.log?.(state,song,session)??`Wrote "${song.title}" in the notebook${sub?`: ${sub.label.toLowerCase()}`:''}. Lyrics ${song.parts.lyrics}, hook ${song.parts.hook}.${auth?' It\'s real, and it shows.':''}`,pen>.75?'good':'info');
  return song;
}

// ---------- for sims and tests ----------
// Plays a session: with chance `accuracy` each pick is the best option by the partial score, otherwise a random one.
export function simulate(s,build,accuracy,random=Math.random){
  const g=game(s);
  if(s.step==='subject')chooseSubject(s,build,s.subjects[Math.floor(random()*s.subjects.length)].id,random);
  while(s.step==='slots'){
    const try_=id=>{const t={...s,picks:[...s.picks,id]};const sc=g.score(t,build);return s.picks.length>=VERSES*BARS&&s.type==='lyrical'?sc.hookPlay:sc.play;};
    const best=[...s.offers].sort((a,b)=>try_(b)-try_(a))[0];
    pick(s,build,random()<accuracy?best:s.offers[Math.floor(random()*s.offers.length)],random);
  }
  return s;
}
// A whole session on a typical setup, without a career: a fixed subject (or cycled by `i`), a sample rivalry or life story.
export function simulateSession(build,accuracy,random=Math.random,subject=null,type='lyrical',i=Math.floor(random()*1e6)){
  const g=GAMES[type],s={...blank(type,{}),...g.synthetic(i)};
  if(subject){s.subject=subject;s.bank=subject;}
  if(g.prepare&&type==='commercial'&&!s.groove)g.prepare(null,s,random);
  s.step='slots';s.offers=g.offers(s,build,random,[]);
  return simulate(s,build,accuracy,random);
}
