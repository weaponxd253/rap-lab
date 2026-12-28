// What the notebook tells you: how far along the song is, what to do next, and how it's going in plain words. Pure.
// The numbers themselves come from song-drafts.js; nothing here changes a score.
import * as D from './song-drafts.js';
const NAMED={hook:'Hook','pre-chorus':'Pre-chorus','ad-libs':'Ad-libs'};
const plain=k=>NAMED[k]??k.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase());
export const bars=n=>`${n} bar${n===1?'':'s'}`;
// Section names by id: a kind that comes up more than once is numbered, so "Verse 2" means the second one.
export function sectionNames(draft){
  const total={},seen={};for(const s of draft.sections)total[s.kind]=(total[s.kind]??0)+1;
  return Object.fromEntries(draft.sections.map(s=>{seen[s.kind]=(seen[s.kind]??0)+1;return [s.id,`${plain(s.kind)}${total[s.kind]>1?` ${seen[s.kind]}`:''}`];}));
}
const unfinished=s=>s.kind!=='instrumental-break'&&D.sectionLines(s)<s.target,waiting=(draft,s)=>unfinished(s)&&!D.writingNow(draft,s.id);
export function progress(draft,sectionId){
  const names=sectionNames(draft),rows=draft.sections.map(s=>({id:s.id,name:names[s.id],kind:s.kind,done:D.sectionLines(s),target:s.target,full:!unfinished(s)}));
  const at=draft.sections.findIndex(s=>s.id===sectionId);
  return {done:rows.reduce((n,r)=>n+Math.min(r.done,r.target),0),target:rows.reduce((n,r)=>n+r.target,0),rows,here:rows[at]??null,next:at>=0&&waiting(draft,draft.sections[at])?null:draft.sections.find(s=>waiting(draft,s))??null};
}
// One sentence: where you are and what to do now. blocked is why the song can't be kept yet, spend why the week won't allow it.
export function nextStep(draft,sectionId,{blocked=null,spend=null,revising=false}={}){
  const p=progress(draft,sectionId),name=p.here?.name??'';
  if(draft.status==='recorded')return {text:'Recorded. These lyrics are kept as they are.',ready:false};
  if(draft.status==='archived')return {text:'Archived. Restore it to carry on.',ready:false};
  if(draft.assignment!=null&&!blocked)return {text:spend?`Every bar is written. ${spend}`:'Every bar is written. Hand it in when you\'re happy with it.',ready:!spend};
  if(revising)return {text:`${name}: pick a line to replace the marked one.`,ready:!blocked&&!spend};
  if(!blocked){
    if(spend)return {text:`Every bar is written. ${spend}`,ready:false};
    return draft.songId!=null&&draft.savedRevision===draft.revision?{text:'Kept and ready to record.',ready:true}:{text:draft.songId!=null?'Save your changes and it\'s ready to record.':'Every bar is written. Keep the song to record it.',ready:true};
  }
  if(D.writingNow(draft,sectionId))return {text:p.next?`${name} is with your writer. ${sectionNames(draft)[p.next.id]} is next.`:'The rest is written. You\'re waiting on your writer.',ready:false};
  if(p.here&&!p.here.full)return {text:`${name}: pick your next line, ${bars(p.here.target-p.here.done)} to go.`,ready:false};
  if(p.next)return {text:`${name} is done. ${sectionNames(draft)[p.next.id]} is next.`,ready:false};
  return {text:blocked,ready:false};
}
export const word=n=>n>=85?'Excellent':n>=70?'Good':n>=55?'Fair':'Needs work';
// Lyrics and hook are read against your own best: a new writer at the top of their range isn't told to do better.
const against=(n,best)=>n<85&&n>=best-2?'Your best yet':word(n);
export function weakest(draft,hook){
  let low=null;
  for(const s of draft.sections){if(s.repeatOf||D.isHook(s)!==hook)continue;s.entries.forEach((e,index)=>{if(e.assisted||e.by)return;const {score,why}=D.lineCraft(draft,s.id,e,index);if(!low||score<low.score)low={sectionId:s.id,index,score,why,bar:1+s.entries.slice(0,index).reduce((n,x)=>n+x.lines.length,0)};});}
  return low;
}
// f: evaluateDraft. rows for the panel, and one suggestion with the passage to go to.
export function feedback(draft,f,{concept='your subject'}={}){
  const any=f.versed||f.hooked,hasHook=draft.sections.some(D.isHook),row=(id,label,value,text)=>({id,label,value,word:value==null?'Not started':text??word(value)});
  const rows=[row('lyrics','Lyric quality',f.versed?f.lyrics:null,against(f.lyrics,f.best.lyrics)),hasHook?row('hook','Hook strength',f.hooked?f.hook:null,against(f.hook,f.best.hook)):null,row('coherence','Coherence',any?f.coherence:null),row('originality','Originality',any?f.originality:null)].filter(Boolean);
  return {rows,tip:suggest(draft,f,concept,any)};
}
function suggest(draft,f,concept,any){
  if(!any)return {text:`Start with a line that says what the song is about: ${concept.toLowerCase()}.`};
  const names=sectionNames(draft),drafted=f.all-f.own-(f.hired??0),room={hook:f.hooked?f.best.hook-f.hook:0,lyrics:f.versed?f.best.lyrics-f.lyrics:0},hookFirst=room.hook>=8&&(room.hook>=room.lyrics||f.hook<55&&f.lyrics>=70),low=weakest(draft,hookFirst);
  const at=x=>x?{sectionId:x.sectionId,index:x.index,where:`bar ${x.bar} of ${names[x.sectionId]}`}:{};
  if(hookFirst&&low)return {text:`${f.versed&&f.lyrics>=70?'Your verses are strong, but the hook':'The hook'} could be stronger. Try a short line, or bring one back.`,...at(low)};
  // One plain opener is normal: say so only once there's something to compare it with.
  if(!hookFirst&&room.lyrics>=8&&low&&low.score<.5&&f.own>1)return {text:`Bar ${low.bar} of ${names[low.sectionId]} is the weakest. Try one that rhymes with the line before it or carries the thought on.`,...at(low)};
  if(drafted>0&&Math.max(room.hook,room.lyrics)>=8)return {text:'Your artist drafted part of this. Picking those lines yourself can raise the song.'};
  if(f.originality<70)return {text:'Some lines repeat or start the same way. Swap one for something fresh.'};
  if(f.coherence<55)return {text:`The lines are drifting. Pick ones that stay on ${concept.toLowerCase()} and follow from the last.`};
  return {text:Math.max(room.hook,room.lyrics)<8?'This is close to the best you can write today.':'It\'s holding together well. Keep going.'};
}
// Tips for a first song at the desk. They stop once one is kept, or when they're put away.
export const tipsOn=state=>{const w=D.ensure(state);return !w.tipsOff&&!w.drafts.some(d=>d.songId!=null);};
export function hideTips(state){D.ensure(state).tipsOff=true;return true;}
