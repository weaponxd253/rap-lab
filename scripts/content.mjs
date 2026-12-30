// The content pipeline on the command line (docs/content-pipeline.md).
//   npm run content                        check everything, and what is written against the targets
//   npm run content -- import batch.json   check a batch and add it as Draft or In review (--dry to only look)
//   npm run content -- review changes.json bring in decisions downloaded from the Content Studio
//   npm run content -- release             pack what a person has approved for the game
import {readFile,writeFile,mkdir,readdir,access} from 'node:fs/promises';
import {join,resolve,dirname,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as R from '../content/rules.js';
import {LYRIC_KINDS,toLyric} from '../content-format.js';
import * as D from '../dialogue.js';
import {PRODUCERS} from '../producer-data.js';
import {CAST as RIVALS} from '../rivals.js';
import {HOSTS} from '../interview.js';
import {LABEL_EXECS} from '../voice.js';
const {KINDS}=D;
export const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const json=async f=>JSON.parse(await readFile(f,'utf8')),there=f=>access(f).then(()=>true,()=>false),pretty=v=>JSON.stringify(v,null,2)+'\n';
// One entry to a line: a review of a pack reads like a list, in the Studio and in a diff.
export const packText=p=>{const {entries,...head}=p;return `${JSON.stringify(head,null,2).slice(0,-2)},\n  "entries": [\n${entries.map(e=>`    ${JSON.stringify(e)}`).join(',\n')}\n  ]\n}\n`;};
export const PACK_PATH=/^(lyrics\/(verses|hooks|storytelling|freestyle|diss)|dialogue\/(producers|rivals|executives|interviews|promoters|fans|friends|secrets|business|answers)|events|instrumentals)\/[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)?\.json$|^(events|instrumentals)\/[A-Za-z0-9_-]+\.json$/;
export async function loadAll(root=ROOT){
  const dir=join(root,'content'),manifest=await json(join(dir,'manifests/manifest.json')),packs=[];
  for(const p of manifest.packs){if(!PACK_PATH.test(p.path))throw new Error(`Bad pack path: ${p.path}`);packs.push({...p,data:await json(join(dir,p.path))});}
  const released=await there(join(dir,'manifests/released.json'))?await json(join(dir,'manifests/released.json')):{version:0,entries:{}};
  return {dir,root,manifest,packs,released,schema:await json(join(root,'assets/lyrics/schema.json')),licenses:(await json(join(dir,'instrumentals/licenses.json'))).licenses,catalogue:await json(join(root,'assets/audio/metadata/instrumentals.json'))};
}
export const ofType=(lib,type)=>lib.packs.filter(p=>p.type===type).flatMap(p=>p.data.entries);
async function context(lib,type){
  const legacy=type==='lyrics'?(await Promise.all(['packs/legacy-001.json'].map(f=>json(join(lib.root,'assets/lyrics',f)).catch(()=>({entries:[]}))))).flatMap(p=>p.entries).map(e=>({...e,lines:e.lines??[e.text]})):[];
  const files=new Set();for(const t of lib.catalogue)if(await there(join(lib.root,'assets',t.file)))files.add(`assets/${t.file}`);
  return {schema:lib.schema,licenses:lib.licenses,files,instrumentals:new Set(lib.catalogue.map(t=>t.id)),released:lib.released.entries,existing:legacy};
}
export async function check(lib){
  const issues=[];for(const type of Object.keys(R.TYPES))issues.push(...R.validate(type,ofType(lib,type),await context(lib,type)).map(x=>({type,...x})));
  const ids=new Map();for(const p of lib.packs)for(const e of p.data.entries){if(ids.has(e.id)&&ids.get(e.id)!==p.path)issues.push({type:p.type,id:e.id,level:'error',rule:'duplicate-id',text:`In both ${ids.get(e.id)} and ${p.path}.`});ids.set(e.id,p.path);}
  return issues;
}
export function progress(lib){
  const count=(l,f)=>l.filter(f).length,ly=ofType(lib,'lyrics'),dg=ofType(lib,'dialogue'),ins=ofType(lib,'instrumentals'),ok=e=>['approved','released'].includes(e.status),row=(k,l,target)=>({kind:k,written:l.length,approved:count(l,ok),target});
  const G={club:['electro','breakbeats','bounce','bass','crunk'],trap:['trap','early-trap','modern-trap'],'old-school':['old-school','funk']};
  return {lyrics:Object.entries(R.TARGETS.lyrics).map(([k,[t]])=>row(k,ly.filter(e=>k==='intro+outro'?['intro','outro'].includes(e.kind):e.kind===k),t)),dialogue:Object.entries(R.TARGETS.dialogue).map(([k,t])=>row(k,dg.filter(e=>e.kind===k),t)),
    instrumentals:Object.entries(R.TARGETS.instrumentals).map(([k,t])=>row(k,ins.filter(e=>e.audio&&(G[k]??[k]).includes(e.genre)),t))};
}
export const folderFor=(type,e)=>type==='lyrics'?`lyrics/${LYRIC_KINDS[e.kind].folder}`:type==='dialogue'?`dialogue/${KINDS[e.kind].folder}`:type;
export const typeOf=list=>{const e=list[0]??{};return e.lines?'lyrics':e.choices?'events':e.bpm&&e.title?'instrumentals':'dialogue';};
export async function importBatch(lib,raw,{name,dry=false}={}){
  const list=Array.isArray(raw)?raw:raw.entries;if(!Array.isArray(list)||!list.length)throw new Error('The batch needs a list of entries.');
  const type=raw.type??typeOf(list),ctx=await context(lib,type),issues=R.validate(type,list,{...ctx,existing:[...ctx.existing,...ofType(lib,type)],importing:true}),bad=new Set(issues.filter(x=>x.level==='error').map(x=>x.id));
  if(bad.size||dry)return {type,issues,added:0,refused:bad.size};
  if(!/^[A-Za-z0-9_-]+$/.test(name))throw new Error('Use letters, digits, - and _ in the batch name.');
  const groups=new Map();for(const e of list){const f=`${folderFor(type,e)}/${name}.json`;if(!groups.has(f))groups.set(f,[]);groups.get(f).push(e);}
  for(const f of groups.keys())if(await there(join(lib.dir,f)))throw new Error(`${f} is already there. Choose another name.`);
  for(const [f,entries]of groups){await mkdir(dirname(join(lib.dir,f)),{recursive:true});await writeFile(join(lib.dir,f),packText({version:1,type,name,entries}));lib.manifest.packs.push({type,path:f});}
  await writeFile(join(lib.dir,'manifests/manifest.json'),pretty(lib.manifest));return {type,issues,added:list.length,refused:0,files:[...groups.keys()]};
}
// Pack what a person approved. Working files say Released afterwards; the game never reads them outside development.
export async function release(lib,{date=new Date().toISOString().slice(0,10)}={}){
  const errors=(await check(lib)).filter(x=>x.level==='error');if(errors.length)throw new Error(`${errors.length} problem${errors.length===1?'':'s'} to fix first. Run npm run content.`);
  const version=lib.released.version+1,entries={...lib.released.entries};let fresh=0;const touched=new Set();
  for(const p of lib.packs)for(const e of p.data.entries){const was=entries[e.id];if(e.status==='approved'){e.status='released';e.released??=version;fresh++;touched.add(p);}
    if(e.status==='released'||e.status==='archived'&&was)entries[e.id]={type:p.type,version:e.version,hash:R.hash(R.content(p.type,e)),release:was&&was.version===e.version?was.release:version};}
  const out=(type,keep)=>ofType(lib,type).filter(e=>e.status==='released'||keep&&e.status==='archived'&&entries[e.id]),clean=({review,source,notes,...e})=>e;
  const ly=out('lyrics').map(e=>({...toLyric(e),status:'approved'})),same=!fresh&&JSON.stringify(entries)===JSON.stringify(lib.released.entries);
  await mkdir(join(lib.root,'assets/content'),{recursive:true});const v=same?lib.released.version:version;
  // A line that is being rewritten stays readable in old careers, but isn't said to anyone new.
  const lines=out('dialogue',true).map(clean),have=new Set(lines.map(e=>e.id)),before=(await json(join(lib.root,'assets/content/dialogue.json')).catch(()=>({entries:[]}))).entries.filter(e=>!have.has(e.id)).map(e=>({...e,status:'archived'}));
  await writeFile(join(lib.root,'assets/content/dialogue.json'),packText({version:v,entries:[...lines,...before]}));
  await writeFile(join(lib.root,'assets/lyrics/packs/content.json'),packText({version:v,id:'content',status:'approved',entries:ly}));
  const mf=join(lib.root,'assets/lyrics/manifest.json'),m=await json(mf),has=m.approvedPacks.includes('packs/content.json');
  if(ly.length&&!has)m.approvedPacks.push('packs/content.json');if(!ly.length&&has)m.approvedPacks=m.approvedPacks.filter(p=>p!=='packs/content.json');if(!!ly.length!==has)await writeFile(mf,pretty(m));
  for(const p of touched)await writeFile(join(lib.dir,p.path),packText(p.data));
  if(!same)await writeFile(join(lib.dir,'manifests/released.json'),pretty({version,date,entries}));
  return {version:v,fresh,lyrics:ly.length,dialogue:out('dialogue').length};
}
// Who has something to say, and when. Counts what each person could ever say; regional lines count for people from there.
export const CAST_FOR={producer:PRODUCERS.map(p=>p.id),studio:PRODUCERS.map(p=>p.id),rivalry:RIVALS.map(r=>r.id),collab:RIVALS.map(r=>r.id),interview:Object.keys(HOSTS),label:Object.values(LABEL_EXECS),management:['julian-hale'],promoter:['reggie-knox'],business:[],answers:[]};
export function coverage(lib,{want=3}={}){
  const all=ofType(lib,'dialogue').filter(e=>e.status!=='archived'),out=[];
  for(const [kind,k]of Object.entries(D.KINDS))for(const s of k.situations){
    const lines=all.filter(e=>e.kind===kind&&e.situations.includes(s)),can=p=>lines.filter(e=>{const t=D.traitsOf(p);return (!e.speakers?.length||e.speakers.includes(p)||e.speakers.some(x=>x.startsWith('exec:')&&LABEL_EXECS[x.slice(5)]===p))&&(!e.voices?.length||e.voices.some(v=>t.includes(v)))&&(!e.regions?.length||e.regions.includes(PRODUCERS.find(x=>x.id===p)?.marketId));}).length;
    const short=(CAST_FOR[kind]??[]).map(p=>[p,can(p)]).filter(([,n])=>n<want).sort((a,b)=>a[1]-b[1]),quiet=[1984,1990,1996,2002,2008,2014,2020,2026,2035].filter(y=>!lines.some(e=>e.eraFrom<=y&&(e.eraTo==null||e.eraTo>=y)));
    out.push({kind,situation:s,lines:lines.length,approved:lines.filter(e=>['approved','released'].includes(e.status)).length,short,quiet});}
  return out.map(x=>`${`${x.kind} · ${x.situation}`.padEnd(32)}${String(x.lines).padStart(3)} lines, ${x.approved} approved${x.quiet.length?`   nothing in ${x.quiet.join(', ')}`:''}${x.short.length?`\n    fewer than ${want}: ${x.short.map(([p,n])=>`${p} ${n}`).join(', ')}`:''}`).join('\n');
}
const HELP='npm run content [-- check | coverage | import <file.json> [--name batch] [--dry] | review <changes.json> | release]';
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [cmd='check',file]=process.argv.slice(2),flag=n=>{const i=process.argv.indexOf(`--${n}`);return i<0?null:process.argv[i+1]??true;},lib=await loadAll();
  const show=list=>{const by=new Map();for(const x of list){const k=`${x.level} · ${x.rule}`;by.set(k,[...(by.get(k)??[]),x]);}for(const [k,v]of [...by].sort())console.log(`\n${k} (${v.length})\n${v.slice(0,12).map(x=>`  ${x.id}: ${x.text}`).join('\n')}${v.length>12?`\n  and ${v.length-12} more`:''}`);};
  if(cmd==='check'){const issues=await check(lib),bad=issues.filter(x=>x.level==='error').length;show(issues);
    for(const [type,rows]of Object.entries(progress(lib)))console.log(`\n${R.TYPES[type].label.padEnd(24)}written  approved  target\n${rows.map(r=>`  ${r.kind.padEnd(22)}${String(r.written).padStart(7)}${String(r.approved).padStart(10)}${String(r.target).padStart(8)}`).join('\n')}`);
    console.log(`\n${bad?`${bad} to fix before anything can be released.`:'No errors.'} ${issues.length-bad} to look at.`);process.exitCode=bad?1:0;}
  else if(cmd==='coverage')console.log(coverage(lib));
  else if(cmd==='import'&&file){const r=await importBatch(lib,await json(resolve(file)),{name:flag('name')??`batch-${new Date().toISOString().slice(0,10)}`,dry:process.argv.includes('--dry')});show(r.issues);console.log(r.refused?`\nNothing imported: fix ${r.refused} first.`:r.added?`\nAdded ${r.added} to ${r.files.join(', ')}. Review them in the Content Studio.`:'\nLooks fine. Run it without --dry to add it.');process.exitCode=r.refused?1:0;}
  else if(cmd==='release'){const r=await release(lib);console.log(`Release ${r.version}: ${r.fresh} newly approved. The game now has ${r.lyrics} passages and ${r.dialogue} lines from the library.`);}
  else if(cmd==='review'&&file){const {saveReview}=await import('./content-save.mjs'),r=await saveReview(await json(resolve(file)));console.log(`Saved ${r.saved} review decisions.`);}
  else{console.log(HELP);process.exitCode=1;}
}
