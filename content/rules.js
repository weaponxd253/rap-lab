// The checks every piece of content passes before it can be imported or released (docs/content-pipeline.md).
// Used by the command line (scripts/content.mjs), the Content Studio and the tests, so all three agree.
import {STATUSES,LYRIC_KINDS} from '../content-format.js';
import {KINDS,VARIABLES,TRAITS,CHECKS,ON_AIR,placeholders} from '../dialogue.js';
import {MEMORIES} from '../memories.js';
import {WRITERS} from '../writer-data.js';
import {LATE,anachronisms,PROFILES} from '../voice.js';
import {syllables} from '../lyric-language.js';
import {REGIONAL_MARKETS,GENRES} from '../music-data.js';
import {PRODUCERS} from '../producer-data.js';

const STATUS=new Set(STATUSES.map(s=>s.id)),REGIONS=new Set(REGIONAL_MARKETS.map(r=>r.id));
export const PERSPECTIVES=['first','second','third','we'],SCHEMES=['AA','AABB','ABAB','ABCB','AAAA','AAXA','Free'],RHYME_KINDS=['perfect','near','mixed'];
export const FIRST_YEAR=1984,LAST_YEAR=2099;
export const TYPES={lyrics:{label:'Lyrics',prefix:'RC2-LY'},dialogue:{label:'Dialogue',prefix:'RC2-DG'},events:{label:'Events',prefix:'RC2-EV'},instrumentals:{label:'Instrumental metadata',prefix:'RC2-IN'}};
export const EVENT_VOICES=['narrator','producer','rival','manager','fan'];
// Words that date a lyric even though nobody in the game would trip over them in conversation (voice.js LATE has the rest).
export const LYRIC_LATE=[[/\bupload(ed|ing|s)?\b/i,2005],[/\bselfies?\b/i,2013],[/\bemojis?\b/i,2012],[/\bdrones?\b/i,2013],[/\bsmart ?phones?\b/i,2007],[/\btouch ?screens?\b/i,2007],[/\bringtones?\b/i,2002],[/\bcell ?phones?\b|\bmobiles?\b/i,1992],[/\bpagers?\b|\bbeepers?\b/i,1986],[/\bmp3s?\b/i,1998],[/\bwi-?fi\b/i,2002],[/\bAI\b/,2018],[/\bhashtags?\b/i,2010],[/\bsubscribers?\b/i,2008],[/\bburn(ed|ing)? (a |my )?(disc|CD)/i,1998],[/\bcrowdfund/i,2010],[/\bfeed\b(?! (the|my|your|a|her|his|our|us|me|them|it))/i,2008],[/\b808s?\b/,1984],[/\bdatpiff\b/i,2005]];
// And things that have gone: said later, they need to be a memory.
export const GONE=[[/\b(pager|beeper)s?\b/i,2004],[/\bpay ?phones?\b/i,2010],[/\bVHS\b/,2008]];
// Names of real artists and brands never belong in a line. The list is short on purpose: a person reviews everything.
const REAL=/\b(2pac|tupac|biggie|notorious b\.?i\.?g|jay-?z|nas|eminem|drake|kendrick|kanye|dr\.? dre|snoop|ice cube|rakim|run-?dmc|outkast|lil wayne|nicki minaj|cardi b|j\.? cole|travis scott|future hendrix|missy elliott|lauryn hill|spotify|soundcloud|youtube|instagram|tiktok|twitter|facebook|myspace|napster|itunes|gucci|nike|adidas|rolex)\b/i;

export const normal=t=>t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}{} ]+/gu,'').replace(/\s+/g,' ').trim();
export const textOf=e=>e.lines?e.lines.join('\n'):e.text??'';
export const endWord=line=>normal(line).split(' ').at(-1)??'';
export const countSyllables=line=>syllables(line);
// A rough ear: the last vowel sound and what closes it, from the spelling. A person still reads it aloud.
const SPELL=[[/^(one|done|none|gone|son|ton|won)$/,'un'],[/^(there|where|scare)$/,'Ar'],[/^(two|you|who|through|do|to|shoe)$/,'U'],[/^been$/,'in'],[/^(said|dead|head|bread|red)$/,'ed'],[/^(walk|talk)$/,'ok'],[/one$/,'On'],[/ome$/,'Om'],
  [/(eigh|ay|ey|ai(?!r))/,'A'],[/(air|ear(?=$)|are$|ere$)/,'Ar'],[/(ough|igh|uy$|ie$)/,'Y'],[/(owe$|io$)/,'O'],[/eipt$/,'Et'],[/([^aeiou])o$/,'$1O'],[/ign$/,'Yn'],[/(own|ound)$/,'Wn'],[/yme$/,'Ym'],[/(ee|ea|ie)(?=[a-z])/,'E'],[/(oo|ue$|ew$)/,'U'],[/(oa|ow)/,'O'],[/ou/,'W'],[/a([^aeiouy]+)e$/,'A$1'],[/i([^aeiouy]+)e$/,'Y$1'],[/o([^aeiouy]+)e$/,'O$1'],[/u([^aeiouy]+)e$/,'U$1'],[/e([^aeiouy]+)e$/,'E$1'],[/([^aeiou])y$/,'$1Y'],[/all$|awl$/,'ol']];
export function sound(word){
  let w=word.toLowerCase().replace(/[^a-z]/g,'');for(const [re,to]of SPELL){const last=w.match(new RegExp(`${re.source}(?![\\s\\S]*${re.source})`));if(last)w=w.slice(0,last.index)+to.replace('$1',last[1]??'')+w.slice(last.index+last[0].length);}
  w=w.replace(/ck/g,'k').replace(/c(?=$)/,'s').replace(/ph/g,'f').replace(/([a-z])\1/g,'$1');
  const m=w.match(/([aeiouyAEIOUYW]+)([^aeiouyAEIOUYW]*)$/);return m?{vowel:m[1].at(-1),tail:m[2]}:{vowel:'',tail:w};
}
export function rhymes(a,b){if(a===b)return 'same';const x=sound(a),y=sound(b);return a.slice(-3)===b.slice(-3)&&a.length>2?'perfect':x.vowel===y.vowel&&x.tail===y.tail?'perfect':x.vowel===y.vowel||x.tail&&x.tail===y.tail?'near':'none';}

// How alike two texts are, 0–1: shared three-word runs and shared words. A changed word or two doesn't hide a copy.
const grams=t=>{const w=normal(t).split(' ');return {tri:new Set(w.slice(2).map((_,i)=>w.slice(i,i+3).join(' '))),words:new Set(w.filter(x=>x.length>3))};};
const overlap=(a,b)=>{if(!a.size||!b.size)return 0;let n=0;for(const x of a)if(b.has(x))n++;return n/Math.min(a.size,b.size);};
export const alike=(a,b)=>{const x=grams(a),y=grams(b);return Math.max(overlap(x.tri,y.tri),overlap(x.words,y.words)*.9);};
export const TOO_ALIKE=.6;
export function similar(entries,against=entries){
  const ix=new Map(),g=new Map(),out=[];const add=e=>{if(g.has(e))return;const x=grams(textOf(e));g.set(e,x);for(const w of [...x.words,...x.tri]){if(!ix.has(w))ix.set(w,[]);ix.get(w).push(e);}};
  for(const e of against)add(e);for(const e of entries)add(e);const done=new Set();
  for(const e of entries){const x=g.get(e),near=new Set([...x.words,...x.tri].flatMap(w=>{const l=ix.get(w);return l.length>60?[]:l;}));
    for(const o of near){if(o===e||o.id===e.id||done.has(o))continue;const y=g.get(o),v=Math.max(overlap(x.tri,y.tri)*(Math.min(x.tri.size,y.tri.size)>=3?1:.55),overlap(x.words,y.words)*(Math.min(x.words.size,y.words.size)>=5?.9:.55));if(v>=TOO_ALIKE)out.push({a:e.id,b:o.id,score:Math.round(v*100)/100});}done.add(e);}
  return out;
}

// ---------- the checks ----------
// Words that make a line strong language. It needs explicit: true, so a player can switch it off, and nobody swears on the radio.
export const STRONG=/\b(damn|goddamn|hell|shit\w*|bullshit|ass|asses|pissed|bitch\w*|bastard\w*|fuck\w*)\b/i;
const M_TOLD=e=>e.kind==='answers'&&e.situations.every(s=>s==='asked-after');
const HELD=e=>e.kind==='interview'&&e.situations.every(s=>s.startsWith('held-')),CAUGHT=e=>e.kind==='interview'&&e.situations.every(s=>s==='caught');
const MEMORY_WORDS=new Set(['then','ago','quote','show']);
const isList=(v,ok)=>Array.isArray(v)&&v.every(x=>typeof x==='string'&&(!ok||ok(x)));
export function validate(type,entries,{schema,existing=[],released={},instrumentals=null,producers=PRODUCERS.map(p=>p.id),files=null,licenses=null,importing=false}={}){
  const out=[],note=(e,level,rule,text)=>out.push({id:e?.id??'?',level,rule,text}),ids=new Map(existing.map(e=>[e.id,e])),seen=new Set();
  const ids3=k=>new Set((schema?.[k]??[]).map(x=>x.id??x));const concept=ids3('concepts'),style=ids3('styles'),tone=ids3('tones'),role=ids3('narrativeStages'),trigger=ids3('triggers');
  if(!Array.isArray(entries)){note(null,'error','shape','Expected a list of entries.');return out;}
  for(const e of entries){
    if(!e||typeof e!=='object'){note(null,'error','shape','An entry is not an object.');continue;}
    const err=(rule,text)=>note(e,'error',rule,text),warn=(rule,text)=>note(e,'warn',rule,text);
    // IDs and workflow.
    if(typeof e.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{2,63}$/.test(e.id)){err('id','Needs a unique ID: three or more letters, digits, - and _.');continue;}
    if(['__proto__','constructor','prototype'].includes(e.id)){err('id','That ID is not allowed.');continue;}
    if(seen.has(e.id))err('duplicate-id','Another entry in this batch has the same ID.');seen.add(e.id);
    if(ids.has(e.id)&&ids.get(e.id)!==e)err('duplicate-id','This ID is already in the library.');
    if(!STATUS.has(e.status))err('status',`Status must be ${[...STATUS].join(', ')}.`);
    if(importing&&!['draft','in-review'].includes(e.status))err('unapproved','New content comes in as Draft or In review. Only a person can approve it, in the Studio.');
    if(!Number.isInteger(e.version)||e.version<1)err('metadata','Needs a version number, starting at 1.');
    if(['approved','released'].includes(e.status)&&!(e.review?.by&&e.review?.date))err('unapproved','Approved without saying who reviewed it and when.');
    if(!e.source?.kind)err('provenance','Say where it came from (source.kind: written, ai-assisted, workbook or commissioned).');
    const was=released[e.id];if(was&&!importing){if(e.version<was.version||e.version===was.version&&hash(content(type,e))!==was.hash)err('released','Changed after release without a new version number. Old careers refer to it.');}
    // Years.
    const text=type==='instrumentals'?'':type==='events'?JSON.stringify([e.title,e.text,...(e.choices??[]).map(c=>[c.label,c.result])]):textOf(e);
    if(!Number.isInteger(e.eraFrom)||e.eraFrom<FIRST_YEAR||e.eraFrom>LAST_YEAR||e.eraTo!=null&&(!Number.isInteger(e.eraTo)||e.eraTo<e.eraFrom||e.eraTo>LAST_YEAR))err('era',`Needs years between ${FIRST_YEAR} and ${LAST_YEAR}, first to last (eraTo can be null).`);
    else if(text){for(const x of [...anachronisms(text,e.eraFrom),...LYRIC_LATE.filter(([re,y])=>e.eraFrom<y&&re.test(text)).map(([re,y])=>({word:text.match(re)[0],from:y}))])err('era',`"${x.word}" doesn't exist before ${x.from}, and this can be used from ${e.eraFrom}.`);
      for(const [re,y]of GONE)if(re.test(text)&&(e.eraTo==null||e.eraTo>y))warn('era',`"${text.match(re)[0]}" is a memory after ${y}. Check that it reads as one, or set eraTo.`);}
    if(e.regions!=null&&!isList(e.regions,r=>REGIONS.has(r)))err('region','Unknown region.');
    if(text&&REAL.test(text))err('real-name',`"${text.match(REAL)[0]}" names a real artist or brand.`);
    if(type==='lyrics')lyric(e,err,warn);else if(type==='dialogue')dialogue(e,err,warn);else if(type==='events')event(e,err,warn);else if(type==='instrumentals')instrumental(e,err,warn);
  }
  if(type==='lyrics'||type==='dialogue'){
    const good=entries.filter(e=>e?.id&&textOf(e)),exact=new Map();for(const e of [...existing.filter(x=>!seen.has(x.id)),...good]){const k=normal(textOf(e));if(exact.has(k)&&seen.has(e.id))note(e,'error','duplicate-text',`The same words as ${exact.get(k)}.`);else exact.set(k,e.id);}
    for(const s of similar(good,existing.filter(x=>!seen.has(x.id)))){const e=good.find(x=>x.id===s.a);if(e&&normal(textOf(e))!==normal(textOf([...good,...existing].find(x=>x.id===s.b)??{})))note(e,'warn','similar',`Very close to ${s.b} (${Math.round(s.score*100)}% shared).`);}
  }
  // The released pack must still hold everything a career may point at.
  if(!importing)for(const id of Object.keys(released)){if(released[id].type===type&&!seen.has(id))note({id},'error','released','Released before and now missing. Archive it instead: old careers may still show it.');}
  return out;

  function lyric(e,err,warn){
    const kind=LYRIC_KINDS[e.kind];if(!kind)return err('structure',`Unknown passage kind "${e.kind}".`);
    if(!isList(e.lines)||e.lines.some(l=>!l.trim()||l.length>160))return err('structure','Needs lines of text.');
    if(e.lines.length<kind.lines[0]||e.lines.length>kind.lines[1])err('structure',`${kind.label} needs ${kind.lines[0]===kind.lines[1]?kind.lines[0]:kind.lines.join('–')} lines, this has ${e.lines.length}.`);
    for(const [k,set]of [['concepts',concept],['styles',style],['tones',tone]])if(!isList(e[k],x=>!set.size||set.has(x))||!e[k].length)err('metadata',`Needs known ${k}.`);
    if(e.role!=null&&role.size&&!role.has(e.role))err('metadata',`Unknown narrative role "${e.role}".`);
    if(e.triggers!=null&&!isList(e.triggers,x=>!trigger.size||trigger.has(x)))err('metadata','Unknown career trigger.');
    for(const k of ['complexity','intensity'])if(!Number.isFinite(e[k])||e[k]<0||e[k]>100)err('metadata',`Needs ${k} from 0 to 100.`);
    if(typeof e.explicit!=='boolean')err('metadata','Say whether it is explicit (true or false).');
    if(!PERSPECTIVES.includes(e.perspective))err('metadata',`Perspective must be ${PERSPECTIVES.join(', ')}.`);
    if(!Array.isArray(e.bpm)||e.bpm.length!==2||!(e.bpm[0]>=50&&e.bpm[1]<=200&&e.bpm[0]<=e.bpm[1]))err('metadata','Needs a recommended tempo range, 50 to 200 BPM.');
    const r=e.rhyme;if(!r||!SCHEMES.includes(r.scheme)||!RHYME_KINDS.includes(r.kind)||!isList(r.families,x=>/^[a-z]{1,8}$/.test(x)))return err('rhyme','Needs a known rhyme scheme, kind and families (such as "ed").');
    if(r.scheme!=='Free'&&!r.families.length)err('rhyme','Name the rhyme families it uses.');
    const ends=e.lines.map(endWord);for(const f of r.families)if(!ends.some(w=>w.endsWith(f)||rhymes(w,f)!=='none'))err('rhyme',`Unknown rhyme family "${f}": no line ends on it.`);
    if(e.lines.length>1){for(const [i,j]of pairs(r.scheme,e.lines.length)){const a=endWord(e.lines[i]),b=endWord(e.lines[j]),h=rhymes(a,b);if(h==='none')warn('rhyme',`"${a}" and "${b}" may not rhyme. Read it aloud.`);else if(h==='same')warn('rhyme',`Lines ${i+1} and ${j+1} end on the same word.`);}
      const n=e.lines.map(countSyllables);if(Math.max(...n)-Math.min(...n)>6)warn('rhythm',`Line lengths differ a lot (${n.join(', ')} syllables).`);}
    if(e.lines.some(l=>countSyllables(l)>22))warn('rhythm','A line is long to say in one breath.');
  }
  function dialogue(e,err,warn){
    const k=KINDS[e.kind];if(!k)return err('structure',`Unknown dialogue kind "${e.kind}".`);
    if(typeof e.text!=='string'||e.text.trim().length<8||e.text.length>320)return err('structure','Needs a line of 8 to 320 characters.');
    if(!isList(e.situations,s=>k.situations.includes(s))||!e.situations.length)err('metadata',`Needs a situation: ${k.situations.join(', ')}.`);
    if(!isList(e.voices??[],t=>TRAITS.includes(t)))err('metadata',`Voices must be ${TRAITS.join(', ')}.`);
    if(e.speakers!=null&&!isList(e.speakers,s=>!!PROFILES[s]||producers.includes(s)||WRITERS.some(w=>w.id===s)||/^(reggie-knox|marcus-vega|curtis-walker|exec:.+)$/.test(s)))err('metadata','Unknown speaker.');
    if(e.bond!=null&&!(Array.isArray(e.bond)&&e.bond.length===2&&e.bond[0]>=0&&e.bond[1]<=100&&e.bond[0]<=e.bond[1]))err('metadata','Relationship range must be two numbers from 0 to 100.');
    if(e.explicit!=null&&typeof e.explicit!=='boolean')err('metadata','Say whether it is explicit (true or false).');
    if(STRONG.test(e.text)&&!e.explicit)err('language',`"${e.text.match(STRONG)[0]}" is strong language. Set explicit to true.`);
    if(e.explicit&&e.kind==='interview')err('language','Nobody swears on air.');
    const M=e.about!=null?MEMORIES[e.about]:null;
    if(e.about!=null&&!M)err('metadata',`Can only be about: ${Object.keys(MEMORIES).join(', ')}.`);
    if(M?.secret&&ON_AIR.includes(e.kind))err('secret','A secret can\'t be said where the public hears it.');
    if(e.kind==='secrets'&&!M?.secret)err('secret','Say which secret it is about, so only the people who know can say it.');
    if(e.once!=null&&typeof e.once!=='boolean')err('metadata','Say whether it is said once a career (true or false).');
    if(e.follows!=null&&(e.kind!=='answers'||e.situations?.some(s=>!['kept','broke'].includes(s))||!/^RC2-[A-Z]{2}\d{4}$/.test(e.follows)))err('metadata','Only a line about a promise kept or broken can follow one, by its ID.');
    if(e.prefers!=null&&(!['friends','turns'].includes(e.kind)||!['tez','young-kade'].includes(e.prefers)||e.speakers?.length&&!e.speakers.includes(e.prefers)))err('metadata','Only a friend\'s line can belong to somebody: "tez" or "young-kade".');
    if(e.leads!=null&&(e.kind!=='interview'||!isList(e.leads,id=>LEAD_IDS.includes(id))||!e.leads.length))err('metadata',`Can only lead into: ${LEAD_IDS.join(', ')}.`);
    if(e.kind==='interview'&&e.situations.some(s=>OPENINGS.includes(s))&&/\?\s*$/.test(e.text)&&!e.leads)err('metadata','An opening that asks something needs "leads": the questions it runs into, or "any" if nobody would answer it.');
    if(e.situations.includes('opening-up')&&!e.needs?.includes('trusted'))err('metadata','Something this personal needs "trusted".');
    if((e.situations.includes('remember'))&&!M)err('metadata','Say what they remember, in "about".');
    for(const v of placeholders(e.text))if(MEMORY_WORDS.has(v)&&!M?.uses.includes(v)&&!(HELD(e)&&v!=='then')&&!(CAUGHT(e)&&v==='show'))err('variables',`{${v}} needs something to be about.`);
    if(placeholders(e.text).includes('told')&&!M_TOLD(e))err('variables','{told} is only for asking after something you told them.');
    if(placeholders(e.text).includes('since')&&!HELD(e))err('variables','{since} is only for holding somebody to what they said.');
    if(!isList(e.needs??[],n=>!!CHECKS[n]))err('metadata',`Can only need: ${Object.keys(CHECKS).join(', ')}.`);
    for(const v of placeholders(e.text))if(!VARIABLES[v])err('variables',`{${v}} isn't something the game can fill in.`);
    if(/[{}]/.test(e.text.replace(/\{[a-z]+\}/g,'')))err('variables','A placeholder is broken. Write it like {song}.');
    if(/"\{(song|album|old)\}"/.test(e.text))warn('variables','Song and album names already come with quotation marks.');
  }
  function event(e,err){
    if(typeof e.title!=='string'||!e.title.trim()||typeof e.text!=='string'||e.text.length<20)err('structure','Needs a title and a description.');
    if(!Array.isArray(e.choices)||e.choices.length<2||e.choices.length>4||e.choices.some(c=>!c?.label||!c?.result))err('structure','Needs 2 to 4 choices, each with a label and a result.');
    if(!EVENT_VOICES.includes(e.voice))err('metadata',`Voice must be ${EVENT_VOICES.join(', ')}.`);
    for(const v of placeholders(JSON.stringify([e.title,e.text,e.choices]).replace(/[{}](?=")|"[a-z]+":/g,'')))if(!VARIABLES[v])err('variables',`{${v}} isn't something the game can fill in.`);
  }
  function instrumental(e,err,warn){
    if(!e.title?.trim())err('metadata','Needs a title.');
    if(!Number.isFinite(e.bpm)||e.bpm<50||e.bpm>200)err('metadata','Needs a tempo, 50 to 200 BPM.');
    if(!e.key)warn('metadata','The key is not known yet.');
    if(!e.genre)err('metadata','Needs a genre.');
    if(e.producer&&!producers.includes(e.producer))err('reference',`Unknown producer "${e.producer}".`);
    for(const k of ['energy','atmosphere','bass','melodic','complexity','storytelling','hook'])if(e.profile?.[k]!=null&&!(e.profile[k]>=0&&e.profile[k]<=100))err('metadata',`${k} must be 0 to 100.`);
    if(!e.audio)(['approved','released'].includes(e.status)?err:warn)('audio','No audio yet. It can be planned, not released.');
    else if(files&&!files.has(e.audio.file))err('audio',`The file is missing: ${e.audio.file}`);
    if(instrumentals&&e.audio&&!instrumentals.has(e.id))err('reference','The game\'s catalogue has no instrumental with this ID.');
    const l=licenses?.[e.license];if(!e.license||licenses&&!l)err('licence','Needs a licence record in licenses.json.');
    else if(l&&l.status!=='cleared')(['approved','released'].includes(e.status)?err:warn)('licence',`The licence isn't cleared: ${l.status}. ${l.note??''}`.trim());
  }
}
export function pairs(scheme,n){const s={AA:'AA',AABB:'AABB',ABAB:'ABAB',ABCB:'ABCB',AAAA:'AAAA',AAXA:'AAXA'}[scheme]??'';const out=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=s[i%s.length],b=s[j%s.length];if(a&&a===b&&a!=='X'&&Math.floor(i/s.length)===Math.floor(j/s.length)&&!out.some(([x])=>x===i))out.push([i,j]);}return out;}
// What a career depends on: the words and what they mean, not who reviewed them.
export const content=(type,e)=>type==='lyrics'?{lines:e.lines,kind:e.kind}:type==='dialogue'?{text:e.text}:type==='events'?{title:e.title,text:e.text,choices:e.choices}:{file:e.audio?.file??null,bpm:e.bpm};
// Openings, and the questions one can run into (interview.js). "same": the one your quoted answer was given to.
const OPENINGS=['welcome','after-hit','after-slump','new-direction','comeback','remember'],LEAD_IDS=['any','same','origin','city','sound','influences','breakout','changed','advice','legacy','best','rival'];
export function hash(v){const t=JSON.stringify(v);let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16).padStart(8,'0');}

// ---------- targets ----------
export const TARGETS={lyrics:{'two-bar':[600,3000],'four-bar':[300,1500],hook:[150,750],story:[60,300],freestyle:[200,1000],diss:[100,500],'intro+outro':[80,400]},
  dialogue:{producer:150,studio:100,rivalry:150,interview:150,label:100,management:80,collab:100,promoter:80,fans:150,social:200,friends:100,secrets:40,business:60,answers:60,turns:100},
  instrumentals:{'old-school':10,'boom-bap':16,'west-coast':12,southern:10,trap:16,melodic:12,drill:8,conscious:8,'jazz-rap':8,experimental:8,club:8,cinematic:4}};

// ---------- the generation prompt ----------
export const ERA_PRESETS=[[1984,1989,'1980s'],[1990,1999,'1990s'],[2000,2009,'2000s'],[2010,2019,'2010s'],[2020,2032,'2020s'],[2033,null,'Future']].map(([from,to,label])=>({from,to,label}));
export function prompt({type='lyrics',kind,quantity=25,from=1990,to=1999,region='',concept='',tone='',style='',complexity=50,situation='',voices=[],notes='',startId}={},schema=null){
  const t=TYPES[type],name=REGIONAL_MARKETS.find(r=>r.id===region)?.label??REGIONAL_MARKETS.find(r=>r.id===region)?.name,ids=k=>(schema?.[k]??[]).map(x=>x.id??x).join(', '),late=[...LATE,...LYRIC_LATE].filter(([,y])=>to!=null?y>from:y>from).map(([re])=>re.source.replace(/\\b|\\|\(\?!.*?\)|\?/g,'')).slice(0,24);
  const what=type==='lyrics'?`${quantity} original ${LYRIC_KINDS[kind]?.label.toLowerCase()??'lyric'} entries`:type==='dialogue'?`${quantity} original lines of "${KINDS[kind]?.label??'dialogue'}" dialogue`:type==='events'?`${quantity} original career events`:`metadata for ${quantity} planned instrumentals`;
  const example=type==='lyrics'?{id:startId??`${t.prefix}0001`,version:1,status:'draft',kind,lines:Array.from({length:LYRIC_KINDS[kind]?.lines[0]??2},(_,i)=>`line ${i+1}`),concepts:[concept||'ambition'],styles:[style||'boom-bap'],tones:[tone||'reflective'],complexity,intensity:60,explicit:false,eraFrom:from,eraTo:to,regions:region?[region]:[],perspective:'first',role:null,rhyme:{scheme:'AA',kind:'perfect',families:['ed']},bpm:[84,98],source:{kind:'ai-assisted'}}
    :type==='dialogue'?{id:startId??`${t.prefix}0001`,version:1,status:'draft',kind,situations:[situation||KINDS[kind]?.situations[0]],voices,text:'What they say, with {song} where the song title goes.',eraFrom:from,eraTo:to,regions:region?[region]:[],source:{kind:'ai-assisted'}}
    :type==='events'?{id:startId??`${t.prefix}0001`,version:1,status:'draft',title:'…',text:'…',voice:'narrator',choices:[{label:'…',result:'…'},{label:'…',result:'…'}],eraFrom:from,eraTo:to,regions:region?[region]:[],source:{kind:'ai-assisted'}}
    :{id:startId??`${t.prefix}0001`,version:1,status:'draft',title:'…',genre:style||'boom-bap',bpm:92,key:'C minor',eraFrom:from,eraTo:to,regions:region?[region]:[],profile:{energy:62,atmosphere:89,bass:74,melodic:57,storytelling:95},producer:null,audio:null,license:'planned',source:{kind:'ai-assisted'}};
  return [`Generate ${what} for Rap City 2, a hip-hop career game.`,'',
    `Era: ${from}–${to??'onward'}.`,name?`Region: ${name}. Let the place show in how it's said, not in a list of landmarks.`:null,concept?`Theme: ${concept.replaceAll('-',' ')}.`:null,tone?`Emotional tone: ${tone}.`:null,style&&type==='lyrics'?`Style: ${style.replaceAll('-',' ')}.`:null,type==='lyrics'?`Complexity: about ${complexity} of 100.`:null,
    situation?`Situation: ${situation.replaceAll('-',' ')}.`:null,voices.length?`Who is talking: somebody ${voices.join(' and ')}.`:null,notes?`Also: ${notes}`:null,'',
    'Rules:','- Everything must be original. No recognizable copyrighted lyrics, and no imitation of a real artist.','- Name no real artists, brands, apps or companies.',`- Nothing that didn't exist yet in ${from}: no later technology, slang or ways of selling music.${late.length?` Avoid for example: ${late.slice(0,12).join(', ')}.`:''}`,
    '- Vary the openings, images and sentence shapes. No two entries may share a line or a distinctive phrase.',
    type==='lyrics'?'- Rhymes may be true or near, but must work aloud. Keep lines of a passage within about four syllables of each other.':null,type==='dialogue'?`- Say it the way a person would. Placeholders you may use: ${Object.keys(VARIABLES).map(v=>`{${v}}`).join(' ')}. Song and album names already include quotation marks.`:null,type==='dialogue'?`- A line that brings up the past must say what in "about", using only: ${Object.entries(MEMORIES).map(([k,m])=>`${k} (${m.label.toLowerCase()}; may use ${m.uses.map(v=>`{${v}}`).join(' ')||'no words'})`).join(', ')}.`:null,type==='dialogue'?`- A line that states a fact about the career must list it in "needs", using only: ${Object.entries(CHECKS).map(([k,[t]])=>`${k} (${t.toLowerCase()})`).join(', ')}.`:null,'',
    'Return only a JSON array. Use unique IDs, counting up from the example, and leave "status" as "draft". Each entry looks like this:','',JSON.stringify(example,null,2),'',
    type==='lyrics'&&schema?`Allowed concepts: ${ids('concepts')}.\nAllowed styles: ${ids('styles')}.\nAllowed tones: ${ids('tones')}.\nAllowed roles: ${ids('narrativeStages')} or null.\nRhyme schemes: ${SCHEMES.join(', ')}. Perspectives: ${PERSPECTIVES.join(', ')}.`:null,
    type==='dialogue'?`Allowed situations: ${KINDS[kind]?.situations.join(', ')}.\nAllowed voices: ${TRAITS.join(', ')}.`:null].filter(x=>x!=null).join('\n');
}
