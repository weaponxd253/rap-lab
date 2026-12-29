// Persistent Phase 9.3 sessions behind songwriting.js. Uses the existing career transaction/save path.
import * as C from './career.js';
import * as B from './beats.js';
import * as Production from './production.js';
import * as Library from './lyric-library.js';
import {passageCraft,HOOK_KINDS} from './lyric-craft.js';
import {writeLevel,assistLevel,verseRange,HOOK_RANGE} from './write-rules.js';
import {LYRIC_CONFIG} from './lyric-config.js';
import {rating,skill} from './freestyle.js';
import * as R from './rivals.js';
import * as Music from './music-world.js';
import {directionsFor} from './artistry.js';
import {writer,ratingFor,writerLevel} from './writer-data.js';
export const APPROACHES={assisted:'Assisted writing',interactive:'Interactive writing',spontaneous:'Spontaneous ideas'};
export const ACTIVITIES={lyrical:'Build Your Bars',commercial:'Find the Hook',experimental:'Break the Pattern',storytelling:'Tell Your Story',diss:'The Counterattack'};
export const STRUCTURES=Library.schema.structures;
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const mean=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:0;
const week=s=>C.weekIndex(s);
export function ensure(state){const s=state.songwriting??={version:1,nextId:1,drafts:[],usage:{},favorites:[],recentConcepts:[],npcUsage:{}};s.version??=1;s.nextId??=1;s.drafts??=[];s.usage??={};s.favorites??=[];s.recentConcepts??=[];s.npcUsage??={};s.legacySessions??=[];return s;}
export const drafts=state=>[...ensure(state).drafts];
export const find=(state,id)=>ensure(state).drafts.find(d=>d.id===id)??null;
export const sectionLines=section=>section.entries.reduce((n,e)=>n+e.lines.length,0);
function newSection(id,kind,target){return {id,kind,target,required:true,entries:[],alternatives:[]};}
function presetSections(preset,prefix){const item=STRUCTURES.find(s=>s.id===preset);if(!item)throw new Error('Choose a supported song structure.');return item.sections.map(([kind,target],i)=>newSection(`${prefix}:section:${i}`,kind,target));}
function checkBrief(brief){
  for(const [field,values]of [['concept',Library.CONCEPTS],['style',Library.WRITING_STYLES],['tone',Library.TONES]])if(!values.some(x=>x.id===brief[field]))throw new Error(`Choose a valid ${field}.`);
  if(brief.secondaryConcept&&!Library.CONCEPTS.some(x=>x.id===brief.secondaryConcept))throw new Error('Choose a valid secondary concept.');
  if(brief.direction&&!directionsFor(brief.type).some(d=>d.id===brief.direction))throw new Error('Choose a direction that fits this song.');
  if(!(brief.approach in APPROACHES)||typeof brief.allowExplicit!=='boolean')throw new Error('Choose a valid writing approach and content setting.');
}
function instrumental(state,id,type){const beat=B.find(state,id??'house',type);if(!beat)throw new Error('That instrumental is not available in your unused beat stash.');return structuredClone(beat);}
function checkEditable(state,draft){
  if(!draft)throw new Error('Unknown songwriting draft.');if(state.ended)throw new Error('This career has ended.');
  const song=draft.songId!=null&&state.songs.find(s=>s.id===draft.songId);
  if(draft.status==='recorded'||song&&song.status!=='written')throw new Error('Recorded lyrics are preserved. Make a new draft for a new version.');
  if(state.pendingTake?.songId===draft.songId)throw new Error('Finish the open recording session before revising its lyrics.');
  if(draft.status==='archived')throw new Error('Restore this archived draft before editing.');
}
// Someone you hired is still working on this section (writers.js): it's theirs until they hand it in.
export const writingNow=(draft,sectionId)=>(draft.hires??[]).find(h=>h.status==='working'&&h.sections.includes(sectionId))??null;
function checkFree(draft,sectionId){const h=writingNow(draft,sectionId);if(h)throw new Error(`${writer(h.writerId).name} is still writing this part.`);}
export function markChanged(state,draft,kind,detail={}){draft.revision++;draft.updatedWeek=week(state);draft.status='draft';draft.history.unshift({revision:draft.revision,week:week(state),kind,...detail});draft.history.length=Math.min(30,draft.history.length);}
export function edit(state,id,operation,options={}){return Production.atomic(state,copy=>{const d=find(copy,id);checkEditable(copy,d);if(options.expectedRevision!=null&&d.revision!==options.expectedRevision)throw new Error('This draft changed. Review the latest version.');return operation(copy,d);},options);}
export function createDraft(state,{type='lyrical',ctx={},...brief}={},options={}){
  return Production.atomic(state,copy=>{
    if(copy.ended)throw new Error('This career has ended.');if(!ACTIVITIES[type])throw new Error('Unknown writing activity.');
    if(type==='diss'&&(!R.canTarget(copy,ctx.target)||!R.STRATEGIES[ctx.strategy]||R.STRATEGIES[ctx.strategy].live))throw new Error('Choose a valid diss target and writing strategy.');
    const data=ensure(copy);if(data.drafts.filter(d=>d.status!=='archived').length>=30)throw new Error('Archive an older draft before starting another.');
    const id=`lyrics:${copy.artistId??'player'}:${data.nextId++}`,preset=brief.structure??(type==='storytelling'?'narrative':type==='experimental'?'experimental':type==='diss'?'cypher':'single');
    const defaults={concept:type==='diss'?'rivalry':'ambition',secondaryConcept:'',style:type==='storytelling'?'storytelling':type==='experimental'?'experimental-rap':type==='commercial'?'commercial-rap':type==='diss'?'battle-rap':'boom-bap',tone:type==='diss'?'defiant':'focused',approach:'interactive',allowExplicit:false};
    const direction=Music.ensure(copy).identity;if(direction&&type!=='diss')defaults.style=Music.GENRES[direction.genre].writing;
    const draft={id,version:2,type,ctx:{...ctx},title:'Untitled song',...defaults,...brief,status:'draft',revision:0,createdWeek:week(copy),updatedWeek:week(copy),structure:preset,sections:presetSections(preset,id),history:[],collaborators:[],inspiration:null,songId:null};
    draft.musicIntent=direction?{...direction}:null;
    const choices=direction?B.available(copy,type).filter(b=>b.style===Music.GENRES[direction.genre].style):[],preferred=choices.find(b=>direction.producerId&&b.producer===direction.producerId)??choices[0];
    draft.instrumental=instrumental(copy,brief.instrumentalId??preferred?.id,type);delete draft.instrumentalId;checkBrief(draft);data.drafts.push(draft);return draft;
  },options);
}
export function updateBrief(state,id,changes,options={}){
  const fields=['title','direction','concept','secondaryConcept','style','tone','approach','allowExplicit','inspiration','pattern'];
  return edit(state,id,(copy,d)=>{const before=Object.fromEntries(fields.map(k=>[k,d[k]]));for(const key of fields)if(key in changes)d[key]=changes[key];
    d.title=String(d.title).trim().slice(0,100)||'Untitled song';checkBrief(d);
    if(d.inspiration&&!Library.careerEvidence(copy).has(d.inspiration))throw new Error('Choose a career inspiration that actually happened.');
    if(d.pattern&&!['free','AABB','ABAB','internal'].includes(d.pattern))throw new Error('Choose a supported rhyme experiment.');
    if('instrumentalId' in changes)d.instrumental=instrumental(copy,changes.instrumentalId,d.type);
    if('collaborators' in changes){const ids=changes.collaborators;if(!Array.isArray(ids)||ids.length>4||ids.some(x=>typeof x!=='string'||!copy.rivals?.cast?.[x]))throw new Error('Choose up to four known artist collaborators.');d.collaborators=[...new Set(ids)];}
    markChanged(copy,d,'brief-revised',{before});return d;
  },options);
}
export function changeStructure(state,id,action,options={}){
  return edit(state,id,(copy,d)=>{
    if(action.kind==='preset'){
      if((d.hires??[]).some(h=>h.status==='working'))throw new Error('Somebody is still writing a part of this song.');
      if(d.sections.some(s=>s.entries.length))throw new Error('Remove written sections explicitly before replacing the whole structure.');
      d.structure=action.preset;d.sections=presetSections(action.preset,d.id);
    }else if(action.kind==='add'){
      if(d.sections.length>=LYRIC_CONFIG.maxSections)throw new Error('This draft has the maximum number of sections.');
      if(!Library.schema.sections.includes(action.sectionType))throw new Error('Unknown song section.');
      const target=action.sectionType==='instrumental-break'?0:action.target??4;if(!Number.isInteger(target)||target<0||target>LYRIC_CONFIG.maxSectionLines)throw new Error('Choose a valid section length.');
      d.sections.push(newSection(`${d.id}:section:new:${d.revision}`,action.sectionType,target));
    }else{
      const i=d.sections.findIndex(s=>s.id===action.sectionId);if(i<0)throw new Error('Unknown song section.');const section=d.sections[i];if(action.kind!=='move'&&action.kind!=='narrative')checkFree(d,section.id);
      if(action.kind==='remove'){if(d.sections.length===1)throw new Error('Keep at least one section.');d.sections.splice(i,1);}
      else if(action.kind==='move'){const to=i+action.direction;if(![-1,1].includes(action.direction)||to<0||to>=d.sections.length)throw new Error('Cannot move that section there.');d.sections.splice(i,1);d.sections.splice(to,0,section);}
      else if(action.kind==='repeat'){if(d.sections.length>=LYRIC_CONFIG.maxSections)throw new Error('Too many sections.');const repeat=structuredClone(section);repeat.id=`${d.id}:repeat:${d.revision}`;repeat.repeatOf=section.id;d.sections.splice(i+1,0,repeat);}
      else if(action.kind==='length'){if(!Number.isInteger(action.target)||action.target<1||action.target>LYRIC_CONFIG.maxSectionLines||action.target<sectionLines(section))throw new Error('Length must fit all selected passages and be 1–32 bars.');section.target=action.target;}
      else if(action.kind==='optional')section.required=!section.required;
      else if(action.kind==='narrative'){if(action.stage&&!Library.schema.narrativeStages.includes(action.stage))throw new Error('Choose a narrative stage.');section.narrativeStage=action.stage;}
      else throw new Error('Unknown structure edit.');
    }
    markChanged(copy,d,'structure-revised',{action:{...action}});return d;
  },options);
}
export function contextFor(state,draft,sectionId,{replaceIndex=null,attributes=null,evidence=null,usage=null}={}){
  const section=draft.sections.find(s=>s.id===sectionId);if(!section)throw new Error('Choose a section.');
  const kept=section.entries.filter((_,i)=>i!==replaceIndex),previous=replaceIndex==null?kept:section.entries.slice(0,replaceIndex),remaining=section.target-kept.reduce((n,e)=>n+e.lines.length,0);
  const context=Library.lyricContext(state,{...draft,section:section.kind,previous,instrumental:draft.instrumental,attributes,usage,allowExplicit:draft.allowExplicit,target:draft.ctx?.target,remaining});
  context.pattern=draft.pattern??(draft.style==='experimental-rap'?'free':null);context.narrativeStage=section.narrativeStage;
  if(evidence)context.evidence=evidence;return context;
}
export function optionsFor(state,draft,sectionId,{replaceIndex=null,refresh=0}={}){
  const ctx=contextFor(state,draft,sectionId,{replaceIndex});
  return Library.selectLyrics(ctx,{seed:`${draft.id}:${draft.revision}:${sectionId}:${replaceIndex}:${refresh}`,count:draft.approach==='spontaneous'?3:Math.min(5,3+Math.floor((ctx.attributes.versatility??50)/40))});
}
export function snapshot(entry){return Object.fromEntries(['id','packId','type','lines','styles','concepts','tones','rhymeScheme','rhymeGroups','motifs','devices','narrativeStage','sequenceId','sequencePosition','difficulty','explicit','status','source','requirements','eraFrom','eraTo','careerTriggers','regions','targetId','sections','cleanVariantId','variantOf'].filter(k=>entry[k]!=null).map(k=>[k,structuredClone(entry[k])]));}
export function remember(state,entry){const data=ensure(state),usage=data.usage[entry.id]??={selected:0};usage.selected++;usage.lastSelectedWeek=week(state);
  const opening=Library.normalizeLyricText(entry.lines[0]).split(' ').slice(0,3).join(' '),u=data.usage[`opening:${opening}`]??={selected:0};u.selected++;u.lastSelectedWeek=week(state);}
export function choosePassage(state,id,sectionId,lyricId,{replaceIndex=null,...options}={}){
  return edit(state,id,(copy,d)=>{checkFree(d,sectionId);
    const section=d.sections.find(s=>s.id===sectionId),ctx=contextFor(copy,d,sectionId,{replaceIndex}),entry=Library.lyricById(lyricId);if(!entry)throw new Error('That lyric pack changed. Refresh the options.');
    const why=Library.eligibility(entry,ctx);if(why)throw new Error(why);
    if(entry.concepts.length&&!entry.concepts.includes(d.concept)&&!entry.concepts.includes(d.secondaryConcept))throw new Error('This passage does not fit the selected song concepts.');
    const chosen=snapshot(entry);
    if(replaceIndex!=null){if(!Number.isInteger(replaceIndex)||!section.entries[replaceIndex])throw new Error('Choose an existing passage to replace.');section.alternatives.unshift({entry:section.entries[replaceIndex],index:replaceIndex,revision:d.revision});section.alternatives.length=Math.min(8,section.alternatives.length);section.entries[replaceIndex]=chosen;}
    else section.entries.push(chosen);
    remember(copy,entry);markChanged(copy,d,replaceIndex!=null?'passage-revised':'passage-selected',{sectionId,lyricId});return d;
  },options);
}
export function removePassage(state,id,sectionId,index,options={}){
  return edit(state,id,(copy,d)=>{checkFree(d,sectionId);const section=d.sections.find(s=>s.id===sectionId);if(!section?.entries[index])throw new Error('Choose a written passage.');section.alternatives.unshift({entry:section.entries[index],index,revision:d.revision});section.alternatives.length=Math.min(8,section.alternatives.length);section.entries.splice(index,1);markChanged(copy,d,'passage-crossed-out',{sectionId,index});return d;},options);
}
export function restoreAlternative(state,id,sectionId,index,options={}){
  return edit(state,id,(copy,d)=>{checkFree(d,sectionId);const section=d.sections.find(s=>s.id===sectionId),alternative=section?.alternatives[index];if(!alternative)throw new Error('Choose an alternative passage.');
    if(sectionLines(section)+alternative.entry.lines.length>section.target)throw new Error('Make room for this alternative or increase the section length.');
    section.entries.splice(Math.min(alternative.index,section.entries.length),0,structuredClone(alternative.entry));section.alternatives.splice(index,1);markChanged(copy,d,'alternative-restored',{sectionId});return d;
  },options);
}
export function favorite(state,entry,options={}){
  return Production.atomic(state,copy=>{const favorites=ensure(copy).favorites,index=favorites.findIndex(e=>e.id===entry.id);if(index>=0)favorites.splice(index,1);else{if(favorites.length>=100)throw new Error('Remove an older favorite before saving another.');favorites.push(snapshot(entry));}return favorites;},options);
}
function allEntries(draft){return draft.sections.flatMap(s=>s.entries);}
export function readiness(state,draft){
  if(!draft)return 'Choose a songwriting draft.';
  const out=(draft.hires??[]).find(h=>h.status==='working');if(out)return `${writer(out.writerId).name} is still writing ${out.part}.`;
  if(!draft.sections.some(s=>s.kind!=='instrumental-break'&&s.entries.length))return 'Write at least one lyrical section.';
  if(!draft.allowExplicit&&allEntries(draft).some(e=>e.explicit))return 'This draft contains explicit passages. Choose clean variants or enable explicit content.';
  for(const section of draft.sections){if(section.kind==='instrumental-break'||!section.required&&!section.entries.length)continue;if(sectionLines(section)!==section.target)return `Finish ${section.kind.replaceAll('-',' ')}: ${sectionLines(section)}/${section.target} bars.`;}
  if(!Library.lyricLibraryStatus().development&&allEntries(draft).some(e=>e.status!=='approved'))return 'This draft includes development-only lyrics awaiting approval.';
  if(!B.find(state,draft.instrumental?.id,draft.type))return 'The selected instrumental no longer has an unused song right. Choose another beat.';
  return null;
}
// How well each line follows the ones before it, by section id: {score, why}. A line the artist drafted for you counts as
// an ordinary one, however it landed; revise it and it's yours.
export const isHook=section=>HOOK_KINDS.includes(section.kind);
const freeForm=draft=>draft.style==='experimental-rap'&&(draft.pattern??'free')==='free';
export function lineCraft(draft,sectionId,entry,index){
  const section=draft.sections.find(s=>s.id===sectionId),hook=HOOK_KINDS.includes(section.kind);
  return passageCraft(entry,{hook,free:freeForm(draft),before:section.entries.slice(0,index??section.entries.length),
    others:section.entries.slice(index==null?section.entries.length:index+1).concat(draft.sections.filter(s=>s!==section&&s.repeatOf!==section.id&&section.repeatOf!==s.id&&!HOOK_KINDS.includes(s.kind)).flatMap(s=>s.entries))});
}
function songCraft(draft,strength,hookStrength){
  const range=verseRange(strength),verses=[],hooks=[],hired={verse:[],hook:[]},bars={verse:0,hook:0},hasHook=draft.sections.some(isHook);let own=0,all=0;
  for(const section of draft.sections){if(section.repeatOf)continue;const hook=HOOK_KINDS.includes(section.kind),{par}=hook?HOOK_RANGE:range;
    section.entries.forEach((e,i)=>{all++;
      // What someone you hired wrote is as good as they are. It's never mixed into how well you chose yours.
      if(e.by){hired[hook?'hook':'verse'].push({n:e.lines.length,level:writerLevel(ratingFor(writer(e.by),draft,hook))});return;}
      bars[hook?'hook':'verse']+=e.lines.length;if(!e.assisted)own++;(hook?hooks:verses).push(e.assisted?par:lineCraft(draft,section.id,e,i).score);});}
  const level=(s,list,r)=>{const theirs=hired[r===HOOK_RANGE?'hook':'verse'],mine=bars[r===HOOK_RANGE?'hook':'verse'],yours=list.length?writeLevel(s,mean(list),r):assistLevel(s);
    return theirs.length?(yours*mine+theirs.reduce((a,x)=>a+x.level*x.n,0))/(mine+theirs.reduce((a,x)=>a+x.n,0)):yours;},best=s=>writeLevel(s,1,HOOK_RANGE),n=x=>Math.round(100*x);
  const lyrics=level(strength,verses,range);   // a song with no hook is carried by its verses
  return {lyrics:n(lyrics),hook:n(hasHook?level(hookStrength,hooks,HOOK_RANGE):lyrics),hooked:hooks.length>0||hired.hook.length>0,versed:verses.length>0||hired.verse.length>0,own,all,...(hired.verse.length||hired.hook.length?{hired:hired.verse.length+hired.hook.length}:{}),assist:{lyrics:n(assistLevel(strength)),hook:n(assistLevel(hasHook?hookStrength:strength))},best:{lyrics:n(best(strength)),hook:n(best(hookStrength))}};
}
export function evaluateDraft(state,draft){
  const verses=[],hooks=[],hookIds=[],previous=[],ids=[],opening=[];
  for(const section of draft.sections){if(section.repeatOf)continue;for(const entry of section.entries){const context=contextFor(state,draft,section.id);context.previous=[...previous];const score=Library.passageFeedback(entry,context);
      if(['hook','pre-chorus'].includes(section.kind)){hooks.push(score);hookIds.push(entry.id);}else{verses.push(score);ids.push(entry.id);opening.push(Library.normalizeLyricText(entry.lines[0]).split(' ').slice(0,3).join(' '));}previous.push(entry);}}
  const duplicates=ids.length-new Set(ids).size,openings=opening.length-new Set(opening).size,originality=clamp(100-duplicates*12-openings*5,25,100);
  const repetition=hookIds.length?1-new Set(hookIds).size/hookIds.length:0;
  const artistry=mean(verses.map(s=>s.artistry)),hookPotential=clamp(mean(hooks.map(s=>s.hookPotential))+(repetition>=.25&&repetition<=.65?.08:repetition>.65?.03:0),0,1),coherence=mean([...verses,...hooks].map(s=>(s.theme+s.continuity+s.tone)/3));
  const attrs=id=>skill(rating(state.build,id));
  const recipe=draft.approach==='spontaneous'?{freestyle:.3,wordplay:.25,delivery:.2,flow:.15,creativity:.1}:draft.style==='storytelling'?{storytelling:.5,lyricism:.2,creativity:.15,versatility:.15}:draft.style==='experimental-rap'?{creativity:.5,versatility:.3,wordplay:.2}:draft.style==='technical-lyricism'?{lyricism:.4,wordplay:.3,technical:.15,creativity:.15}:C.SONG_TYPES[draft.type]?.recipe??R.STRATEGIES[draft.ctx?.strategy]?.recipe??C.SONG_TYPES.lyrical.recipe;
  const pen=Object.entries(recipe).reduce((n,[id,weight])=>n+attrs(id)*weight,0);
  const risk=mean(verses.map(s=>s.risk?1:0)),hookPen=attrs('hitmaking')*.5+attrs('creativity')*.15+attrs('versatility')*.2+attrs('flow')*.15;
  return {...songCraft(draft,clamp(pen,0,1),clamp(hookPen,0,1)),coherence:Math.round(coherence*100),originality,technical:Math.round(mean(verses.map(s=>s.rhyme.value))*100),hookPotential:Math.round(hookPotential*100),artistry:Math.round(artistry*100),risk:Math.round(risk*100),heuristic:true};
}
export function fillDraft(state,id,{sectionId=null,...options}={}){
  return edit(state,id,(copy,d)=>{let picks=0,reason=null;
    for(const section of d.sections){if(sectionId&&section.id!==sectionId||section.kind==='instrumental-break'||writingNow(d,section.id)||!section.required&&!section.entries.length)continue;
      while(sectionLines(section)<section.target&&picks<LYRIC_CONFIG.maxNpcPassages){const repeated=['hook','pre-chorus','ad-libs'].includes(section.kind),exclude=repeated?[]:section.entries.map(e=>e.id);
        const result=Library.selectLyrics(contextFor(copy,d,section.id),{seed:`${d.id}:assist:${d.revision}:${section.id}:${picks}`,count:3,exclude,distinct:!repeated});
        if(!result.options.length){reason=exclude.length?'Distinct passages are exhausted. Shorten this section, add a suitable secondary concept, or explicitly select a callback.':result.reason;break;}
        const random=B.seeded(`${d.id}:pick:${picks}:${d.revision}`),chosen=result.options[Math.floor(random()*result.options.length)].entry;section.entries.push({...snapshot(chosen),assisted:true});remember(copy,chosen);picks++;
      }
    }
    d.shortage=reason;markChanged(copy,d,d.approach==='spontaneous'?'spontaneous-ideas':'assisted-writing',{picks});if(!readiness(copy,d))d.status='ready';return d;
  },options);
}
export function readyDraft(state,id,options={}){return edit(state,id,(copy,d)=>{const why=readiness(copy,d);if(why)throw new Error(why);d.status='ready';d.updatedWeek=week(copy);return d;},options);}
export function archiveDraft(state,id,options={}){return Production.atomic(state,copy=>{const d=find(copy,id)??ensure(copy).legacySessions.find(d=>d.id===id);if(!d)throw new Error('Unknown songwriting draft.');if(copy.pendingTake&&copy.pendingTake.songId===(d.songId??d.savedSongId))throw new Error('Finish the recording before archiving.');d.archivedFrom=d.status;d.status='archived';d.updatedWeek=week(copy);return d;},options);}
export function restoreDraft(state,id,options={}){return Production.atomic(state,copy=>{const d=find(copy,id)??ensure(copy).legacySessions.find(d=>d.id===id);if(d?.status!=='archived')throw new Error('This draft is not archived.');d.status=d.archivedFrom??'draft';d.updatedWeek=week(copy);return d;},options);}
export function songLines(draft){let verse=0;return draft.sections.flatMap(s=>{const label=s.kind==='verse'||s.kind==='guest-verse'?`Verse ${++verse}`:s.kind==='hook'?'Hook':s.kind==='pre-chorus'?'Pre-chorus':s.kind[0].toUpperCase()+s.kind.slice(1);return s.entries.flatMap(e=>e.lines.map(text=>({section:label,text,lyricId:e.id,punch:e.devices?.includes('punch')??false})));});}
// The writers whose lines are still in the song. Cross out everything they wrote and they have no part in it.
export const handedIn=draft=>(draft.hires??[]).filter(h=>h.status==='delivered'&&draft.sections.some(s=>s.entries.some(e=>e.by===h.writerId)));
function songSnapshot(draft){return {version:1,id:draft.id,revision:draft.revision,completed:true,concept:draft.concept,secondaryConcept:draft.secondaryConcept,style:draft.style,tone:draft.tone,approach:draft.approach,allowExplicit:draft.allowExplicit,
  instrumental:structuredClone(draft.instrumental),sections:structuredClone(draft.sections),collaborators:[...draft.collaborators],...(handedIn(draft).length?{hires:structuredClone(handedIn(draft))}:{}),inspiration:draft.inspiration};}
export function finishDraft(state,id,options={}){
  return edit(state,id,(copy,d)=>{if(d.assignment!=null)throw new Error('This one is for somebody else. Hand it in instead.');const why=readiness(copy,d);if(why)throw new Error(why);const existing=d.songId!=null?copy.songs.find(s=>s.id===d.songId):null;
    if(existing&&d.savedRevision===d.revision)return existing;
    const quality=evaluateDraft(copy,d),extra={...(d.type==='diss'?{target:d.ctx.target,strategy:d.ctx.strategy}:{}),title:d.title==='Untitled song'?Library.titleFrom(d.sections.flatMap(s=>s.entries)[0]?.lines[0]??'New song'):d.title,
      direction:d.direction||null,lines:songLines(d),lyricDraft:songSnapshot(d),instrumental:structuredClone(d.instrumental),musicIntent:{...d.musicIntent,concept:d.concept},songwritingFeedback:quality,lyricCredits:[{artistId:copy.artistId,role:'writer'},...d.collaborators.map(artistId=>({artistId,role:'collaborator'})),...handedIn(d).filter(h=>h.credited).map(h=>({artistId:h.writerId,role:h.kind}))],parts:{lyrics:quality.lyrics,hook:quality.hook}};
    let song=existing;
    if(!song){const blocked=C.blocked(copy,'write');if(blocked)throw new Error(blocked);C.spend(copy,'write');song=C.draft(copy,d.type,d.type==='diss'?R.STRATEGIES[d.ctx.strategy].recipe:C.SONG_TYPES[d.type].recipe,B.seeded(`lyric-finish:${d.id}`),extra);d.songId=song.id;}
    else Object.assign(song,{...extra,parts:{...song.parts,...extra.parts}});
    song.pen=quality.lyrics/100;d.status='ready';d.savedRevision=d.revision;d.title=song.title;
    song.musicReception=Music.evaluate(copy,song);
    const concepts=ensure(copy).recentConcepts;concepts.push({concept:d.concept,month:copy.month,songId:song.id});concepts.splice(0,Math.max(0,concepts.length-24));
    C.addLog(copy,`Saved "${song.title}" from ${ACTIVITIES[d.type]}: lyrics ${quality.lyrics}, hook ${quality.hook}. Ready to record.`,'info');return song;
  },options);
}
export function recordingBlocked(state,song){
  if(!song?.lyricDraft)return null;if(!song.lyricDraft.completed||!Array.isArray(song.lyricDraft.sections)||!song.lyricDraft.sections.some(s=>Array.isArray(s.entries)&&s.entries.some(e=>Array.isArray(e.lines)&&e.lines.length)))return 'Complete the lyrical draft before recording.';
  const draft=find(state,song.lyricDraft.id);if(draft&&draft.status!=='archived'&&(draft.status!=='ready'||draft.savedRevision!==draft.revision))return 'Save the revised lyrics as ready to record first.';
  if(!Library.lyricLibraryStatus().development&&song.lyricDraft.sections.some(s=>s.entries.some(e=>e.status!=='approved')))return 'Development-only lyrics need approval before production recording.';
  return null;
}
export function onRecorded(state,song){const draft=song.lyricDraft&&(find(state,song.lyricDraft.id)??ensure(state).legacySessions.find(d=>d.id===song.lyricDraft.id));if(draft){draft.status='recorded';draft.recordedWeek=week(state);}}
export function onReleased(state,song){if(!song.lyricDraft)return;for(const entry of song.lyricDraft.sections.flatMap(s=>s.entries)){const u=ensure(state).usage[entry.id]??={selected:0};u.released=(u.released??0)+1;u.lastReleasedMonth=state.month;}}
export function attachAssistedLyrics(state,song,{artistId=state.artistId,attributes=null,personality=null,npc=false,genre=null,region=null}={}){
  // Bounded generation at an existing write/release event, with no changes to schedules or pen rolls.
  if(song.lyricDraft?.completed&&song.lines?.length)return true;
  const data=ensure(state),seed=`${npc?'npc':'quick'}:${artistId}:${song.id}`,random=B.seeded(seed),preferred=personality==='purist'?'community':personality==='grudge'?'loyalty':personality==='strategist'?'ambition':null;
  data.npcConcepts??={};const concepts=['ambition','community','loyalty','financial-struggle'],recent=(npc?data.npcConcepts[artistId]??[]:data.recentConcepts).slice(-6),weights=concepts.map(concept=>(concept===preferred?3:1)/(1+recent.filter(c=>c.concept===concept).length));let pick=random()*weights.reduce((a,b)=>a+b,0),choice=0;while(choice<concepts.length-1&&(pick-=weights[choice])>0)choice++;const concept=concepts[choice];
  const draft={id:seed,version:2,type:song.type??(personality==='purist'?'lyrical':'commercial'),ctx:{},concept,secondaryConcept:'',style:personality==='purist'?'conscious-rap':genre==='drill'?'drill':genre?.includes('trap')?'trap':'boom-bap',tone:'focused',approach:'assisted',allowExplicit:false,revision:0,sections:presetSections('single',seed),collaborators:[],inspiration:null,instrumental:song.beat??null};
  const usage=npc?(data.npcUsage[artistId]??={}):data.usage,evidence=npc?new Set((state.rivals?.cast?.[artistId]?.releases??0)>0?['success']:[]):Library.careerEvidence(state);
  if(region)draft.region=region;
  let count=0;
  for(const section of draft.sections)while(sectionLines(section)<section.target&&count<LYRIC_CONFIG.maxNpcPassages){const ctx=contextFor(state,draft,section.id,{attributes,evidence,usage});const result=Library.selectLyrics(ctx,{seed:`${seed}:${count}`,count:3,exclude:section.kind==='hook'?[]:section.entries.map(e=>e.id)});
    if(!result.options.length)break;const entry=result.options[Math.floor(random()*result.options.length)].entry;section.entries.push(snapshot(entry));const u=usage[entry.id]??={selected:0};u.selected++;count++;}
  const complete=draft.sections.every(s=>sectionLines(s)===s.target);
  if(!complete){song.lyricContentStatus='The library could not complete a coherent draft; existing legacy recording remains available.';return false;}
  song.lines=songLines(draft);song.lyricDraft={...songSnapshot(draft),npc,legacyAssisted:!npc};song.lyricCredits=[{artistId,role:'writer'}];
  if(npc){for(const entry of draft.sections.flatMap(s=>s.entries)){const u=usage[entry.id];u.released=(u.released??0)+1;u.lastReleasedMonth=state.month;}const recent=data.npcConcepts[artistId]??=[];recent.push({concept,month:state.month,songId:song.id});recent.splice(0,Math.max(0,recent.length-24));}
  else{data.recentConcepts.push({concept,month:state.month,songId:song.id});data.recentConcepts.splice(0,Math.max(0,data.recentConcepts.length-24));}
  return true;
}
