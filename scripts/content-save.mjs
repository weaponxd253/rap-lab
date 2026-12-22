// What the Content Studio may write: a new batch, or review decisions on entries that are already there.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {loadAll,importBatch,packText,check} from './content.mjs';
import * as R from '../content/rules.js';
// Status can only move along the workflow. Released is set by the release command, never here.
export const MOVES={draft:['in-review','approved','archived'],'in-review':['draft','approved','archived'],approved:['in-review','draft','archived'],released:['archived'],archived:['draft']};
export async function saveReview({batch=null,name=null,changes=[]},root=undefined){
  const lib=await loadAll(root);
  if(batch){const r=await importBatch(lib,batch,{name});if(r.refused)throw new Error(`Nothing imported: ${r.refused} entries need fixing.`);return {added:r.added,files:r.files};}
  if(!Array.isArray(changes)||!changes.length)throw new Error('Nothing to save.');
  const touched=new Set();
  for(const c of changes){
    const p=lib.packs.find(p=>p.data.entries.some(e=>e.id===c.id)),i=p?.data.entries.findIndex(e=>e.id===c.id)??-1;if(!p)throw new Error(`No entry ${c.id}.`);
    const was=p.data.entries[i],now={...was,...c.entry,id:was.id};
    if(now.status!==was.status&&!MOVES[was.status]?.includes(now.status))throw new Error(`${c.id} can't go from ${was.status} to ${now.status}.`);
    const changed=JSON.stringify(R.content(p.type,now))!==JSON.stringify(R.content(p.type,was));
    if(changed&&lib.released.entries[c.id])now.version=was.version+1;
    if(changed&&was.status==='released')now.status='in-review';   // new words need a new look
    if(now.status==='approved'&&!(now.review?.by?.trim()&&now.review?.date))throw new Error(`${c.id}: say who approved it.`);
    if(was.status==='archived'&&now.status==='draft'&&lib.released.entries[c.id])throw new Error(`${c.id} was released before; revise it as a new entry.`);
    p.data.entries[i]=now;touched.add(p);
  }
  const ids=new Set(changes.map(c=>c.id)),errors=(await check(lib)).filter(x=>x.level==='error'&&ids.has(x.id));if(errors.length)throw new Error(errors.slice(0,3).map(x=>`${x.id}: ${x.text}`).join(' '));
  for(const p of touched)await writeFile(join(lib.dir,p.path),packText(p.data));
  return {saved:changes.length,files:[...touched].map(p=>p.path)};
}
