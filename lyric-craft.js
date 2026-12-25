// What makes a line a good pick next to the ones already on the page (docs/career-mode.md, "Choosing lines"). Pure.
// Every reason is one the notebook can show, so the score is never a mystery. Taste isn't scored: concept, mood and
// style are the player's call, and any of them can be written well.
import {syllables} from './lyric-language.js';
const words=t=>String(t).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu,' ').split(/\s+/).filter(Boolean);
const last=t=>words(t).at(-1)??'',shared=(a=[],b=[])=>a.some(x=>b.includes(x));
const SMALL=new Set('the a an and but or to of in on at for with from my your our we you i it is was that this they them me so all up down out just like'.split(' '));
const content=e=>new Set(e.lines.flatMap(words).filter(w=>w.length>3&&!SMALL.has(w)));
const STAGES=['setup','development','conflict','tension','climax','turn','resolution','reflection'];
export const HOOK_KINDS=['hook','pre-chorus','ad-libs'];
// 'yes' in the same rhyme family, 'near' by ear, 'same' the same end word again, or null. b follows a.
export function rhymes(a,b){
  const one=last(a.lines.at(-1)),two=last(b.lines[0]);if(!one||!two)return null;if(one===two)return 'same';
  if(shared(a.rhymeGroups,b.rhymeGroups))return 'yes';
  return one.length>3&&two.length>3&&one.slice(-3)===two.slice(-3)?'near':null;
}
// before: the passages already in this section, in order. others: the rest of the song's. used: how often it was written before.
export function passageCraft(entry,{before=[],others=[],used=0,hook=false,free=false}={}){
  const why=[],add=(points,text)=>{if(text)why.push(text);return points;},prev=before.at(-1),all=[...before,...others];
  let score=0;
  if(hook){
    const beats=entry.lines.reduce((n,t)=>n+syllables(t),0)/entry.lines.length,ws=entry.lines.flatMap(words).filter(w=>!SMALL.has(w));
    score+=add(.4*Math.max(0,Math.min(1,(15-beats)/7)),beats<=9?'Short enough to shout':null);
    const again=before.filter(p=>p.id===entry.id).length,inside=new Set(ws).size<ws.length;
    // Coming back to a hook line is what makes it a hook, up to a point.
    score+=again===1||again===2?add(.4,'Brings the hook back'):inside&&!again?add(.35,'Repeats itself'):add(again?0:.08);
    const r=prev&&again===0?rhymes(prev,entry):null;score+=r==='yes'||r==='same'?add(.2,'Lands on the same sound'):r==='near'?add(.12,'Almost rhymes'):add(!prev?.1:again?.12:0);
    return {score:Math.min(1,score),why};
  }
  // Rhyme with the last line, or answer the one before it.
  const r=prev?rhymes(prev,entry):null,cross=before.length>1?rhymes(before.at(-2),entry):null;
  score+=!prev?.17:r==='yes'?add(.35,'Rhymes with your last line'):r==='near'?add(.22,'Almost rhymes'):cross==='yes'?add(.28,'Answers the line before last'):r==='same'?add(.05,'Same end word again'):free?add(.14,'Breaks the rhyme on purpose'):0;
  const mine=content(entry),stage=STAGES.indexOf(entry.narrativeStage),was=STAGES.indexOf(prev?.narrativeStage);
  const thread=prev&&(prev.sequenceId&&prev.sequenceId===entry.sequenceId||shared(prev.motifs,entry.motifs)||[...content(prev)].some(w=>mine.has(w)));
  score+=!prev?.12:stage>was&&was>=0?add(.25,'Moves the story on'):thread?add(.25,'Carries the thought on'):0;
  const d=entry.devices??[],device=d.includes('punch')?'Punchline':d.includes('double')?'Double meaning':d.includes('metaphor')?'Metaphor':d.includes('internal')?'Rhymes inside the line':d.includes('odd')?'Nobody else would say it':d.includes('image')?'Paints a picture':null;
  score+=device?add(d.includes('image')&&d.length===1?.2:.25,device):entry.difficulty>=3?add(.15,'Takes skill to write'):entry.difficulty===2?.07:0;
  const opening=words(entry.lines[0]).slice(0,3).join(' ');
  score+=all.some(p=>p.id===entry.id)?add(0,'Already in this song'):all.some(p=>words(p.lines[0]).slice(0,3).join(' ')===opening)?add(.03,'Starts like another line'):used?add(.08,'You\'ve used it before'):.15;
  return {score:Math.min(1,score),why};
}
