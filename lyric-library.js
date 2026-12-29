// Shared, bounded lyric selection for player writing and NPC releases. No generated text or AI calls.
import schema from './assets/lyrics/schema.json' with {type:'json'};
import foundation from './assets/lyrics/packs/legacy-001.json' with {type:'json'};
import {LYRIC_CONFIG,isLyricDevelopmentHost} from './lyric-config.js';
import * as Music from './music-world.js';
import {rating} from './freestyle.js';
import {seeded} from './beats.js';
import {syllables} from './lyric-language.js';
import {styleFor} from './audio-catalogue.js';
import {toLyric} from './content-format.js';
export {schema};
export const CONCEPTS=schema.concepts,WRITING_STYLES=schema.styles,TONES=schema.tones;
const clamp=(n,low=0,high=1)=>Math.max(low,Math.min(high,n));
const defaults={bar:['verse','intro','outro','bridge','guest-verse'],couplet:['verse','intro','outro','bridge','guest-verse'],'four-bars':['verse','guest-verse'],verse:['verse','guest-verse'],hook:['hook','pre-chorus'],chorus:['hook','pre-chorus'],intro:['intro'],outro:['outro'],bridge:['bridge'],'ad-lib':['ad-libs'],diss:['verse','guest-verse'],response:['verse','guest-verse'],story:['verse','intro','outro','guest-verse'],career:['verse','intro','outro','guest-verse']};
export const normalizeLyricText=text=>text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function list(value,fallback=[]){if(value==null)return [...fallback];if(!Array.isArray(value)||value.some(x=>typeof x!=='string'))throw new Error('Lyric list metadata must contain strings.');return [...value];}
function categoryList(values,key){const allowed=new Set(schema[key].map(x=>x.id??x));if(values.some(x=>!allowed.has(x)))throw new Error(`Unknown lyric ${key}.`);return values;}
export function normalizeEntry(raw,packId='legacy'){
  if(!raw||typeof raw.id!=='string'||!raw.id||raw.id.length>128||['__proto__','prototype','constructor'].includes(raw.id))throw new Error('Every lyric needs a safe stable ID.');
  const type=raw.type??'bar',lines=raw.lines??(typeof raw.text==='string'?raw.text.split(/\r?\n/):null);
  if(!schema.types.includes(type)||!Array.isArray(lines)||!lines.length||lines.length>64||lines.some(t=>typeof t!=='string'||!t.trim()||t.length>1000))throw new Error(`Invalid lyric type/text: ${raw.id}`);
  if((type==='bar'&&lines.length!==1)||(type==='couplet'&&lines.length!==2)||(type==='four-bars'&&lines.length!==4))throw new Error(`Invalid connected passage length: ${raw.id}`);
  const eraFrom=raw.eraFrom??1984,eraTo=raw.eraTo??null,difficulty=raw.difficulty??1,status=raw.status??'approved';
  if(!Number.isInteger(eraFrom)||eraFrom<1900||eraFrom>2200||(eraTo!=null&&(!Number.isInteger(eraTo)||eraTo<eraFrom||eraTo>2200))||!Number.isInteger(difficulty)||difficulty<1||difficulty>5||!schema.statuses.includes(status))throw new Error(`Invalid lyric era/difficulty/status: ${raw.id}`);
  const requirements=raw.requirements??{};
  if(!requirements||typeof requirements!=='object'||Array.isArray(requirements)||Object.entries(requirements).some(([id,n])=>!schema.attributes.includes(id)||!Number.isFinite(n)||n<0||n>100))throw new Error(`Invalid lyric attribute requirements: ${raw.id}`);
  if(raw.explicit!=null&&typeof raw.explicit!=='boolean')throw new Error(`Invalid explicit flag: ${raw.id}`);
  const entry={...raw,id:raw.id,packId:raw.packId??packId,type,lines:lines.map(t=>t.trim()),styles:categoryList(list(raw.styles),'styles'),concepts:categoryList(list(raw.concepts),'concepts'),tones:categoryList(list(raw.tones),'tones'),
    sections:categoryList(list(raw.sections,defaults[type]),'sections'),eraFrom,eraTo,difficulty,status,requirements:{...requirements},careerTriggers:categoryList(list(raw.careerTriggers),'triggers'),explicit:raw.explicit??false,
    regions:list(raw.regions),rhymeScheme:raw.rhymeScheme??'Free',rhymeGroups:list(raw.rhymeGroups),motifs:list(raw.motifs),devices:list(raw.devices)};
  if(raw.narrativeStage&&!schema.narrativeStages.includes(raw.narrativeStage))throw new Error(`Unknown narrative stage: ${raw.id}`);
  if(raw.syllables&&(!Array.isArray(raw.syllables)||raw.syllables.length!==entry.lines.length||raw.syllables.some(n=>!Number.isFinite(n)||n<1||n>100)))throw new Error(`Invalid approximate syllable counts: ${raw.id}`);
  entry.syllables=raw.syllables??entry.lines.map(syllables);entry.syllablesEstimated=!raw.syllables;entry.openingKey=normalizeLyricText(entry.lines[0]).split(' ').slice(0,3).join(' ');
  entry.instrumentalStyles=[...new Set(entry.styles.flatMap(id=>WRITING_STYLES.find(s=>s.id===id).genres).map(styleFor))];return entry;
}
let entries=[],byId=new Map(),byConceptSection=new Map(),loaded=false,loading=null,development=false,loadError=null,loadGeneration=0,pendingPolicy=null;
export function installLyricPacks(packs,{allowDraft=false}={}){
  const next=[],ids=new Set();
  for(const pack of packs){if(!Array.isArray(pack.entries))throw new Error('A lyric pack needs an entries list.');
    for(const raw of pack.entries){const entry=normalizeEntry(raw,pack.id);if(ids.has(entry.id))throw new Error(`Duplicate lyric ID: ${entry.id}`);ids.add(entry.id);
      if(entry.status==='approved'||allowDraft&&entry.status==='draft')next.push(Object.freeze(entry));}}
  entries=next;byId=new Map(next.map(e=>[e.id,e]));byConceptSection=new Map();
  for(const entry of next)for(const section of entry.sections)for(const concept of entry.concepts.length?entry.concepts:['']){const key=`${section}|${concept}`;if(!byConceptSection.has(key))byConceptSection.set(key,[]);byConceptSection.get(key).push(entry);}
  development=allowDraft;loaded=false;return next.length;
}
installLyricPacks([foundation]);
// A title from a line: its first clause if that's short, otherwise its first five words, never ending on a word that leaves it hanging.
const HANGING=new Set("a an the and but or nor so yet cause cuz because if when while as than then that which who whose i i'm i'll i've i'd you you're he she it it's we they my your his her its our their this these those is are was were be am been to of in on at for with from by into like just not no don't can can't could would will won't got gotta still every some any how what where why let".split(' '));
export function titleFrom(text){
  const words=t=>t.replace(/[^\p{L}\p{N}'’ -]/gu,'').split(/\s+/).filter(Boolean),clause=words(String(text).split(/[,.;:!?—–]/)[0]);
  const all=clause.length>=2?clause:words(String(text)),cut=all.length<=5?all:all.slice(0,5);
  if(all.length>5)while(cut.length>1&&HANGING.has(cut.at(-1).toLowerCase().replace('’',"'")))cut.pop();
  return cut.length>1||all.length<=2?cut.join(' '):all.slice(0,5).join(' ');
}
export const lyricEntries=()=>[...entries];
export const lyricById=id=>byId.get(id)??null;
export const lyricLibraryStatus=()=>({loaded,development,count:entries.length,drafts:entries.filter(e=>e.status==='draft').length,error:loadError});
export async function loadLyricLibrary({fetcher=globalThis.fetch,location=globalThis.location,allowDraft=LYRIC_CONFIG.allowDraftContentInDevelopment}={}){
  const requestedPolicy=allowDraft&&isLyricDevelopmentHost(location);
  if(loaded&&requestedPolicy===development)return lyricLibraryStatus();if(loading&&pendingPolicy===requestedPolicy)return loading;
  const generation=++loadGeneration;pendingPolicy=requestedPolicy;
  if(!requestedPolicy&&development)installLyricPacks([foundation]);
  loading=(async()=>{
    const read=async file=>{const response=await fetcher(file,{cache:'no-cache'});if(!response.ok)throw new Error(`Lyric content unavailable: ${file}`);return response.json();};
    const manifest=await read('assets/lyrics/manifest.json'),dev=allowDraft&&isLyricDevelopmentHost(location);
    const paths=[...(manifest.approvedPacks??[]),...(dev?manifest.developmentPacks??[]:[])];
    if(!paths.length||paths.some(p=>typeof p!=='string'||!/^((packs|review)\/[a-zA-Z0-9_.-]+\.json)$/.test(p)))throw new Error('Invalid lyric pack manifest.');
    const packs=await Promise.all(paths.map(path=>read(`assets/lyrics/${path}`)));
    // A draft that has since been approved is in both. The approved one is the one to use.
    const passed=manifest.approvedPacks?.length??0,said=new Set(packs.slice(0,passed).flatMap(p=>p.entries.map(e=>e.id)));for(let i=passed;i<packs.length;i++)packs[i]={...packs[i],entries:packs[i].entries.filter(e=>!said.has(e.id))};
    // The content pipeline's working files, on a developer's own machine only: drafts can be tried in a real song.
    if(dev){const working=await read('content/manifests/manifest.json').then(m=>Promise.all(m.packs.filter(p=>p.type==='lyrics').map(p=>read(`content/${p.path}`)))).catch(()=>[]);
      const known=new Set(packs.flatMap(p=>p.entries.map(e=>e.id)));for(const [i,p]of working.entries())packs.push({id:`content-${i}`,entries:p.entries.map(toLyric).filter(e=>!known.has(e.id))});}
    // An approved pool cannot smuggle Draft/Retired entries into a production install.
    for(let i=0;i<(manifest.approvedPacks?.length??0);i++)if(packs[i].entries.some(e=>e.status!=='approved'))throw new Error('An approved pack contains unapproved lyrics.');
    if(generation!==loadGeneration)throw new Error('Lyric library loading was superseded.');
    installLyricPacks(packs,{allowDraft:dev});loaded=true;loadError=null;return lyricLibraryStatus();
  })().catch(e=>{if(generation===loadGeneration)loadError=e.message;throw e;}).finally(()=>{if(generation===loadGeneration)loading=null;});return loading;
}
export function careerEvidence(state){
  const evidence=new Set(),rel=Object.values(state.rivals?.rel??{}),milestones=state.milestones??[];
  if((state.stats?.releases??0)>0||state.fans>=10000)evidence.add('success');
  if(state.cash<0||(state.monthsBroke??0)>0||milestones.some(m=>m.kind==='broke'))evidence.add('financial-struggle');
  if(rel.some(r=>(r.intensity??0)>=30))evidence.add('active-rivalry');
  if(rel.some(r=>(r.rounds??[]).some(x=>x.by==='battle'&&x.winner==='them')))evidence.add('lost-rap-battle');
  if(rel.some(r=>r.incoming||(r.rounds??[]).some(x=>x.by==='them')))evidence.add('diss-received');
  if((state.pastDeals?.length??0)>0)evidence.add('left-label');if(!state.deal)evidence.add('independent');
  if((state.stats?.awards??0)>0||(state.plaques?.length??0)>0)evidence.add('achievement');
  if(state.liveBadges?.['sold-out']||milestones.some(m=>['sold-out','soldout','first-sold-out-show'].includes(m.kind)))evidence.add('first-sold-out-show');
  const dayOne=state.rivals?.rel?.['young-kade'];if(dayOne&&dayOne.mutual<20&&dayOne.status!=='friend')evidence.add('betrayed');
  if((state.politics?.history??[]).some(event=>event.id==='producers'))evidence.add('label-disagreement');
  // Only recorded existing events qualify; nothing infers a betrayal or hiatus from mood/genre.
  for(const moment of state.story?.moments??[])if(['betrayed','label-disagreement','returned-from-hiatus'].includes(moment.kind))evidence.add(moment.kind);
  for(const m of milestones)if(['betrayed','label-disagreement','returned-from-hiatus'].includes(m.kind))evidence.add(m.kind);
  return evidence;
}
export function lyricContext(state,{concept='ambition',secondaryConcept='',style='boom-bap',tone='focused',section='verse',instrumental=null,attributes=null,previous=[],usage=null,allowExplicit=false,target=null,region=null,year=null,remaining=32,inspiration=null}={}){
  return {concept,secondaryConcept,style,tone,section,instrumental,inspiration,attributes:attributes??Object.fromEntries(schema.attributes.map(id=>[id,rating(state.build,id)])),year:year??((state.startYear??2026)+Math.floor((state.month??0)/12)),
    evidence:careerEvidence(state),region:region??state.build?.scene??'',previous,usage:usage??state.songwriting?.usage??{},allowExplicit,target,remaining,
    musicalThemes:Music.profile(state).themes,regionalStyles:Object.keys(Music.region(region??state.build?.scene)?.genres??{}).filter(id=>Music.GENRES[id].from<=Math.floor(Music.year(state))).map(id=>Music.GENRES[id].writing)};
}
export function eligibility(entry,ctx){
  if(entry.status!=='approved'&&!(development&&entry.status==='draft'))return 'Content is awaiting approval.';
  if(ctx.year<entry.eraFrom||(entry.eraTo!=null&&ctx.year>entry.eraTo))return `Available ${entry.eraFrom}–${entry.eraTo??'onward'}.`;
  if(entry.explicit&&!ctx.allowExplicit)return 'Explicit lyrics are disabled.';
  if(entry.regions.length&&!entry.regions.includes(ctx.region))return 'Regional eligibility does not match.';
  if(entry.targetId&&entry.targetId!==ctx.target)return 'This passage refers to a different rival.';
  const missing=entry.careerTriggers.find(event=>!ctx.evidence.has(event));if(missing)return `Requires a recorded career event: ${missing.replaceAll('-',' ')}.`;
  const skill=Object.entries(entry.requirements).find(([id,min])=>(ctx.attributes[id]??0)<min);if(skill)return `Needs ${skill[0]} ${skill[1]}.`;
  if(!entry.sections.includes(ctx.section))return 'Written for another section.';
  if(entry.lines.length>ctx.remaining)return 'This connected passage needs more room in the section.';
  return null;
}
const shared=(a,b)=>a.some(x=>b.includes(x));
const lastWord=t=>normalizeLyricText(t).split(' ').at(-1)??'';
export function rhymeConnection(previous,entry){
  if(!previous)return {kind:'opening',value:.5,approximate:false};
  const a=previous.rhymeGroups??[],b=entry.rhymeGroups??[],sameWord=lastWord(previous.lines.at(-1))===lastWord(entry.lines[0]);
  if(a.length&&b.length&&shared(a,b))return {kind:sameWord?'repeated end word':a.some(x=>x.includes('-'))?'multisyllabic rhyme':'end rhyme',value:sameWord?.35:1,approximate:false};
  const one=lastWord(previous.lines.at(-1)),two=lastWord(entry.lines[0]);
  if(one!==two&&one.length>3&&two.length>3&&one.slice(-3)===two.slice(-3))return {kind:'possible near rhyme',value:.65,approximate:true};
  return {kind:'new rhyme / free connection',value:.35,approximate:true};
}
export function passageFeedback(entry,ctx){
  const previous=ctx.previous.at(-1),rhyme=rhymeConnection(previous,entry),words=normalizeLyricText(entry.lines.join(' ')).split(' ').filter(w=>w.length>3),initials={};for(const w of words)initials[w[0]]=(initials[w[0]]??0)+1;
  const alliteration=entry.devices.includes('alliteration')||Math.max(0,...Object.values(initials))>=3;
  const theme=entry.concepts.includes(ctx.concept)?1:entry.concepts.includes(ctx.secondaryConcept)?.8:entry.concepts.length?.15:.5;
  const tone=entry.tones.includes(ctx.tone)?1:entry.tones.length?.45:.6,used=ctx.usage[entry.id]?.selected??0;
  const continuity=previous?.sequenceId&&previous.sequenceId===entry.sequenceId&&entry.sequencePosition===previous.sequencePosition+1?1:previous&&shared(previous.motifs??[],entry.motifs)?.9:theme*.8;
  const risk=ctx.style==='experimental-rap'||entry.devices.some(d=>['odd','double','internal'].includes(d)),execution=((ctx.attributes.creativity??50)+(ctx.attributes.versatility??50))/200;
  const artistry=clamp(.28*theme+.15*tone+.18*continuity+.16*(ctx.pattern==='free'?execution:rhyme.value)+.12*(entry.difficulty/5)+.11*(risk?execution:.6));
  const simplicity=clamp(1-(words.length/entry.lines.length-5)/14),hookPotential=clamp(.35*theme+.2*tone+.3*simplicity+.15*(ctx.attributes.hitmaking??50)/100);
  return {rhyme,theme,tone,continuity,alliteration,internal:entry.devices.includes('internal'),assonance:entry.devices.includes('assonance'),risk,artistry,hookPotential,reuse:used>0,
    notes:[rhyme.kind,theme>=.8?'on concept':'neutral transition',tone===1?'matches emotional direction':null,alliteration?'alliteration':null,entry.devices.includes('internal')?'tagged internal rhyme':null,risk?'creative variation':null,used?'previously used — callbacks are allowed':null].filter(Boolean)};
}
// What the content pipeline knows about a passage: how hard it is against how good you are, the tempo it was written for,
// and who is talking. Older entries don't say, and get nothing added or taken.
export function suits(entry,ctx,last=null){
  if(entry.complexity==null)return 0;const a=ctx.attributes??{},skill=((a.lyricism??50)+(a.technical??50)+(a.wordplay??50))/3,bpm=ctx.instrumental?.bpm;
  return 1.6*(1-Math.abs(entry.complexity-skill)/100)+(bpm&&entry.bpm?(bpm>=entry.bpm[0]&&bpm<=entry.bpm[1]||bpm/2>=entry.bpm[0]&&bpm/2<=entry.bpm[1]?1.4:-.8):0)+(last?.perspective&&last.perspective===entry.perspective?.8:0);
}
// Whether passages of these lengths, each used once, can add up to exactly this many bars.
function fills(bars,lengths){const sums=new Set([0]);for(const n of lengths)for(const s of [...sums])if(s+n<=bars)sums.add(s+n);return sums.has(bars);}
// `distinct`: every passage may be used once, so leave out one that would strand the section short, unless they all would.
export function selectLyrics(ctx,{seed='lyrics',count=3,exclude=[],distinct=false}={}){
  const candidates=[...new Set([...(byConceptSection.get(`${ctx.section}|${ctx.concept}`)??[]),...(ctx.secondaryConcept?byConceptSection.get(`${ctx.section}|${ctx.secondaryConcept}`)??[]:[]),...(ctx.previous.length?byConceptSection.get(`${ctx.section}|`)??[]:[])])],eligible=[],locked=[];
  for(const entry of candidates){const why=eligibility(entry,ctx);if(why){if(entry.concepts.includes(ctx.concept))locked.push({id:entry.id,reason:why});continue;}if(!exclude.includes(entry.id))eligible.push(entry);}
  const topical=eligible.filter(e=>e.concepts.includes(ctx.concept)||ctx.secondaryConcept&&e.concepts.includes(ctx.secondaryConcept));
  if(!topical.length)return {options:[],broadened:false,reason:locked[0]?.reason??'No eligible passages for this concept and section. Change the brief, choose a shorter section, or add approved content.',locked:locked.slice(0,8)};
  const neutral=ctx.previous.length?eligible.filter(e=>!e.concepts.length&&ctx.previous.some(p=>shared(p.motifs??[],e.motifs))):[],fitting=[...topical,...neutral].filter(e=>ctx.remaining===e.lines.length||topical.some(next=>next.lines.length<=ctx.remaining-e.lines.length)),finishes=distinct?fitting.filter(e=>fills(ctx.remaining-e.lines.length,topical.filter(x=>x!==e).map(x=>x.lines.length))):[],pool=finishes.length?finishes:fitting,random=seeded(seed),draw=[];
  const preferred=topical.filter(e=>(!e.styles.length||e.styles.includes(ctx.style))&&(!e.tones.length||e.tones.includes(ctx.tone)));
  const weights=new Map(),last=ctx.previous.at(-1),genre=styleFor(ctx.instrumental?.genre??ctx.instrumental?.style??''),moods=ctx.instrumental?.mood??[];
  const moodTones={dark:['tense','defiant','melancholy'],gritty:['defiant','focused'],warm:['hopeful','romantic','calm'],'laid-back':['calm','reflective'],upbeat:['energetic','celebratory'],energetic:['energetic','confident'],reflective:['reflective','nostalgic']},beatTones=new Set(moods.flatMap(m=>moodTones[m]??[m]));
  // Rank using tags; linguistic feedback is calculated only for the handful of drawn options.
  const weight=entry=>{if(weights.has(entry.id))return weights.get(entry.id);const use=ctx.usage[entry.id],current=ctx.previous.some(p=>p.id===entry.id);
    const theme=entry.concepts.includes(ctx.concept)?1:entry.concepts.includes(ctx.secondaryConcept)?.8:.5,tone=entry.tones.includes(ctx.tone)?1:entry.tones.length?.45:.6;
    const continuity=last&&shared(last.motifs??[],entry.motifs)?.9:theme*.8,rhyme=last&&shared(last.rhymeGroups??[],entry.rhymeGroups)?1:.35;
    const openingUse=ctx.usage[`opening:${entry.openingKey}`]?.selected??0;
    const result=Math.max(.01,(1+5*theme+2*tone+(entry.styles.includes(ctx.style)?3:0)+(entry.instrumentalStyles.includes(genre)?2:0)+(entry.tones.some(t=>beatTones.has(t))?1:0)+(entry.concepts.some(c=>(ctx.musicalThemes??[]).includes(c))?.7:0)+(entry.styles.some(s=>(ctx.regionalStyles??[]).includes(s))?.5:0)+(ctx.inspiration&&entry.careerTriggers.includes(ctx.inspiration)?3:0)+(entry.narrativeStage&&entry.narrativeStage===ctx.narrativeStage?3:0)+continuity+rhyme+suits(entry,ctx,last))/(1+(use?.selected??0)*.35+openingUse*.1+(current?10:0)+(use?.lastReleasedMonth!=null?2:0)));
    weights.set(entry.id,result);return result;};
  while(draw.length<Math.min(count,LYRIC_CONFIG.maxOptions)&&pool.length){let point=random()*pool.reduce((n,e)=>n+weight(e),0),index=0;for(;index<pool.length-1;index++){point-=weight(pool[index]);if(point<=0)break;}const [entry]=pool.splice(index,1);draw.push({entry,feedback:passageFeedback(entry,ctx)});}
  return {options:draw,broadened:preferred.length<count,reason:preferred.length<count?'Style and tone preferences were broadened; concept, era, career and content restrictions remain enforced.':null,locked:locked.slice(0,8)};
}
