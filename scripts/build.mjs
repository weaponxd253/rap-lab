// Static production export. Unapproved lyric content is physically absent, including on rebuild.
import {cp,mkdir,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve,relative,sep,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {stamp} from './stamp.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export async function buildProduction(){
  const out=resolve(root,'dist');
  if(out!==join(root,'dist')||relative(root,out)!=='dist')throw new Error('Unsafe build destination.');
  const manifest=JSON.parse(await readFile(join(root,'assets/lyrics/manifest.json'),'utf8'));
  const allowedPacks=new Set(manifest.approvedPacks.map(path=>`assets/lyrics/${path}`));
  let approved=0;
  for(const path of manifest.approvedPacks){
    if(!/^packs\/[A-Za-z0-9_.-]+\.json$/.test(path))throw new Error('Invalid approved lyric pack path.');
    const pack=JSON.parse(await readFile(join(root,'assets/lyrics',path),'utf8'));
    if(pack.status!=='approved'||pack.entries.some(e=>e.status!=='approved'))throw new Error(`Production export refused: unapproved content in ${path}`);
    approved+=pack.entries.length;
  }
  // The checked, fixed dist directory contains generated static output only.
  await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
  for(const file of await readdir(root))if(/\.(html|css|js)$/.test(file)&&!file.endsWith('.test.js'))await cp(join(root,file),join(out,file));
  for(const folder of ['assets','lib'])await cp(join(root,folder),join(out,folder),{recursive:true,filter:source=>{
    const path=relative(root,source).split(sep).join('/');
    if(path.startsWith('assets/lyrics/packs/'))return allowedPacks.has(path);
    return !path.startsWith('assets/lyrics/review')&&!/\.(draft|retired)\.json$/.test(path);
  }});
  // The content library's working files (content/) are never copied. The released pack is checked line by line.
  const spoken=JSON.parse(await readFile(join(root,'assets/content/dialogue.json'),'utf8'));
  if(spoken.entries.some(e=>!['released','archived'].includes(e.status)||e.review||e.source))throw new Error('Production export refused: unapproved dialogue.');
  const config=await readFile(join(out,'lyric-config.js'),'utf8');
  await writeFile(join(out,'lyric-config.js'),config.replace('allowDraftContentInDevelopment:true','allowDraftContentInDevelopment:false'));
  await writeFile(join(out,'assets/lyrics/manifest.json'),JSON.stringify({...manifest,developmentPacks:[]},null,2)+'\n');
  const report={production:true,approvedLyricEntries:approved,unapprovedLyricPacksIncluded:0,dialogueLines:spoken.entries.filter(e=>e.status==='released').length};
  await writeFile(join(out,'build-info.json'),JSON.stringify(report,null,2)+'\n');stamp({write:true,directory:out});return {directory:out,...report};
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await buildProduction(),null,2));
