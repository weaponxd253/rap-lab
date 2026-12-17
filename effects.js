// What each attribute does in the game, worked out from the rules themselves so the text never drifts from them.
import {SONG_TYPES,RECORD_RECIPE,SHOW_RECIPE} from './career.js';
import {RECIPE as FREESTYLE_RECIPE,RATING_WEIGHT} from './freestyle.js';
import {approachesUsing} from './interview.js';
import {STRATEGIES} from './rivals.js';

// Effects that are not a simple recipe weight.
const SPECIAL={
  freestyle:'Sets the freestyle beat and timing window: the higher it is, the slower and more forgiving',
  hitmaking:'Raises the odds that a release breaks out and goes viral',
  business:'Raises what shows pay you',
  versatility:'Softens the respect you lose for releasing mostly commercial songs'
};
// Planned actions from docs/career-mode.md that will use these attributes. Shown as "coming later" until they exist.
export const PLANNED=[
  {label:'features',recipe:{versatility:.5,flow:.25,hitmaking:.25}},
  {label:'contract negotiations',recipe:{business:1}},
  {label:'running independent',recipe:{business:.6,creativity:.2,hitmaking:.2}}
];
const pct=w=>`${Math.round(w*100)}%`;
const list=a=>a.length<2?a.join(''):`${a.slice(0,-1).join(', ')} and ${a[a.length-1]}`;

// {now:[...], later:[...]}: what the attribute does today, and what it will feed into later.
export function effects(id){
  const weighted=[];
  for(const t of Object.values(SONG_TYPES))if(t.recipe[id])weighted.push([t.recipe[id],`${pct(t.recipe[id])} of writing ${t.label.toLowerCase()} songs`]);
  if(RECORD_RECIPE[id])weighted.push([RECORD_RECIPE[id],`${pct(RECORD_RECIPE[id])} of recording quality`]);
  if(SHOW_RECIPE[id])weighted.push([SHOW_RECIPE[id],`${pct(SHOW_RECIPE[id])} of how well your shows go`]);
  if(FREESTYLE_RECIPE[id])weighted.push([FREESTYLE_RECIPE[id]*RATING_WEIGHT,`${pct(FREESTYLE_RECIPE[id]*RATING_WEIGHT)} of every freestyle grade`]);
  for(const s of Object.values(STRATEGIES))if(s.recipe[id]&&!s.later)weighted.push([s.recipe[id]*.6,`${pct(s.recipe[id])} of a ${s.label.toLowerCase()} diss`]);
  const interview=approachesUsing(id);
  const now=[...(SPECIAL[id]?[SPECIAL[id]]:[]),...weighted.sort((a,b)=>b[0]-a[0]).map(([,text])=>text),
    ...(interview.length?[`In interviews, helps you ${list(interview)}`]:[])];
  return {now,later:PLANNED.filter(p=>p.recipe[id]).map(p=>p.label)};
}
// The single most important effect, for compact lists.
export function headline(id){return effects(id).now[0];}
