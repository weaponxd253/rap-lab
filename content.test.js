import test from 'node:test';
import assert from 'node:assert/strict';
import {cp,mkdtemp,readFile,rm,symlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import * as C from './career.js';
import {freshBuild} from './model.js';
import * as D from './dialogue.js';
import * as I from './inbox.js';
import * as L from './lyric-library.js';
import * as R from './content/rules.js';
import {toLyric} from './content-format.js';
import {loadAll,check,importBatch,release,ofType} from './scripts/content.mjs';
import {saveReview} from './scripts/content-save.mjs';

const lib=await loadAll(),lyrics=ofType(lib,'lyrics'),lines=ofType(lib,'dialogue'),copy=v=>structuredClone(v);
const errors=(type,e,o={})=>R.validate(type,[].concat(e),{schema:lib.schema,licenses:lib.licenses,...o}).filter(x=>x.level==='error').map(x=>x.rule);
const sandbox=async run=>{const dir=await mkdtemp(join(tmpdir(),'rap-content-'));try{await cp('content',join(dir,'content'),{recursive:true});await cp('assets/lyrics',join(dir,'assets/lyrics'),{recursive:true});await cp('assets/content',join(dir,'assets/content'),{recursive:true});await symlink(resolve('assets/audio'),join(dir,'assets/audio'));await run(dir);}finally{await rm(dir,{recursive:true,force:true});}};
const career=(seed='talk')=>C.startCareer({...freshBuild(),name:'Nova'},{startYear:2024,artistId:seed});

test('Everything in the content library passes its checks',async()=>{
  const bad=(await check(lib)).filter(x=>x.level==='error');assert.deepEqual(bad,[]);
  for(const e of [...lyrics,...lines])if(['approved','released'].includes(e.status))assert.ok(e.review?.by&&e.review.date,`${e.id} was approved by nobody`);
});
test('The checks catch what a person would miss',()=>{
  const ly=copy(lyrics[0]),dg=copy(lines[0]);
  assert.ok(errors('lyrics',[ly,copy(ly)]).includes('duplicate-id'));
  assert.ok(errors('lyrics',[ly,{...copy(ly),id:'OTHER-1'}]).includes('duplicate-text'));
  assert.ok(errors('lyrics',{...ly,complexity:undefined}).includes('metadata'));
  assert.ok(errors('lyrics',{...ly,rhyme:{...ly.rhyme,families:['zzq']}}).includes('rhyme'));
  assert.ok(errors('lyrics',{...ly,lines:['Uploaded from my bedroom, now I walk the street','Waiting on the pager and the backing beat']}).includes('era'),'1984 has no uploads');
  assert.ok(errors('lyrics',{...ly,eraTo:1980}).includes('era'));
  assert.ok(errors('dialogue',{...dg,text:'Good work on {tune}, I think.'}).includes('variables'));
  assert.ok(errors('dialogue',{...dg,text:'You sound just like Eminem on this one.'}).includes('real-name'));
  assert.ok(errors('lyrics',{...ly,status:'approved',review:undefined}).includes('unapproved'));
  assert.ok(errors('lyrics',{...ly,status:'approved',review:{by:'A',date:'2026-01-01'}},{importing:true}).includes('unapproved'),'a batch cannot approve itself');
  const near=R.similar([{id:'a',lines:['I kept my dreams folded in a notebook by the bed','A thousand futures running circles in my head']},{id:'b',lines:['I kept my hopes folded in a notebook by the bed','A thousand futures running circles in my head']}]);assert.equal(near.length,1);
  const track=copy(ofType(lib,'instrumentals')[0]),ok={review:{by:'A',date:'2026-01-01'},status:'approved'};
  assert.ok(errors('instrumentals',{...track,...ok}).includes('licence'),'an uncleared licence cannot be approved');
  assert.ok(errors('instrumentals',track,{files:new Set()}).includes('audio'));
  assert.ok(errors('instrumentals',track,{instrumentals:new Set()}).includes('reference'));
});
test('The prompt asks for what was chosen, and nothing later',()=>{
  const p=R.prompt({type:'lyrics',kind:'two-bar',quantity:25,from:1990,to:1999,concept:'ambition',tone:'reflective'},lib.schema);
  for(const t of ['25 original','1990–1999','ambition','reflective','copyrighted','real artist','"status": "draft"'])assert.ok(p.includes(t),t);
});
test('Only what a person approved reaches players, and it stays readable afterwards',()=>sandbox(async dir=>{
  const read=async f=>JSON.parse(await readFile(join(dir,f),'utf8')),a=lines.find(e=>e.status==='draft'),{review:_,released:__,...plain}=copy(lyrics[0]),b={...plain,id:'RC2-TEST-1',status:'draft',lines:['Somebody left a ladder by the wall','So I painted my own window in the hall'],rhyme:{scheme:'AA',kind:'perfect',families:['all']}};if(!a)return;
  assert.equal((await importBatch(await loadAll(dir),{type:'lyrics',entries:[b]},{name:'test'})).added,1);
  const start=(await read('assets/content/dialogue.json')).entries.length;
  await assert.rejects(saveReview({changes:[{id:a.id,entry:{status:'approved'}}]},dir),/who approved/);
  await assert.rejects(saveReview({changes:[{id:a.id,entry:{status:'released'}}]},dir),/can't go/);
  const review={by:'Tester',date:'2026-01-01'};await saveReview({changes:[{id:a.id,entry:{status:'approved',review}},{id:b.id,entry:{status:'approved',review}}]},dir);
  await release(await loadAll(dir));const pack=await read('assets/content/dialogue.json');assert.equal(pack.entries.length,start+1);assert.equal(pack.entries.find(e=>e.id===a.id).status,'released');
  assert.ok((await read('assets/lyrics/manifest.json')).approvedPacks.includes('packs/content.json'));L.normalizeEntry((await read('assets/lyrics/packs/content.json')).entries.find(e=>e.id===b.id));
  // Rewritten: a new version, a new review, and the old line still reads in old careers.
  await saveReview({changes:[{id:a.id,entry:{text:'Something quite different to say about it.'}}]},dir);
  const again=await loadAll(dir),e=ofType(again,'dialogue').find(e=>e.id===a.id);assert.deepEqual([e.status,e.version],['in-review',2]);
  await release(again);const old=(await read('assets/content/dialogue.json')).entries.find(e=>e.id===a.id);assert.deepEqual([old.status,old.text],['archived',a.text]);
  // Removed altogether: refused.
  const gone=await loadAll(dir);for(const p of gone.packs)p.data.entries=p.data.entries.filter(e=>e.id!==a.id);assert.ok((await check(gone)).some(x=>x.id===a.id&&x.rule==='released'));
  const r=await importBatch(await loadAll(dir),{type:'dialogue',entries:[copy(a)]},{name:'again'});assert.equal(r.refused,1,'an ID is used once');
}));
test('Production ignores unapproved dialogue; a developer hears the drafts',async()=>{
  const fetcher=async f=>({ok:true,json:async()=>JSON.parse(await readFile(f,'utf8'))});
  const prod=await D.load({fetcher,location:{hostname:'example.com',search:''}});assert.equal(prod,lines.filter(e=>e.status==='released').length);
  const dev=await D.load({fetcher,location:{hostname:'localhost',search:''}});assert.ok(dev>prod||lines.every(e=>e.status!=='draft'));
  await assert.rejects(D.load({fetcher:async()=>({ok:true,json:async()=>({entries:[{id:'x',status:'draft'}]})}),location:{hostname:'example.com'}}),/unapproved/);D.install([]);
});
test('People answer the same weak hook in their own way, and nobody repeats themselves',()=>{
  D.install(lines.map(e=>({...e,status:'released'})));
  const s=career();s.songs.push({id:1,title:'Glass',status:'recorded'});
  const said=id=>D.pick(s,'producer','weak-hook',{speaker:id,producer:id,song:s.songs[0]});
  const west=said('damon-daylight'),atl=said('malik-redline'),det=said('imani-offgrid');assert.equal(new Set([west.id,atl.id,det.id]).size,3);
  const traits=x=>lines.find(e=>e.id===x.id).voices;assert.ok(traits(west).some(t=>['patient','veteran','warm'].includes(t)));assert.ok(traits(det).some(t=>['experimental','blunt'].includes(t)));
  s.songs.push(...[2,3].map(id=>({id,title:'x',status:'recorded',beat:{id:'q',producer:'tez'}})));
  const seen=new Set();for(let m=0;m<D.SAME;m+=1){s.month=m;const x=D.pick(s,'studio','small-talk',{speaker:'tez',song:{title:'Glass',room:'pro'}});if(!x)continue;assert.ok(!seen.has(x.id),`${x.id} came round again`);seen.add(x.id);}
  assert.ok(seen.size>=2);D.install([]);
});
test('A line with a name nobody has yet is never said, and saves keep references, not words',()=>{
  D.install(lines.map(e=>({...e,status:'released'})));const s=career('names');s.songs=[];
  assert.equal(D.pick(s,'social','release',{}),null,'no song yet');
  s.songs.push({id:1,title:'Glass',status:'released',releasedMonth:0,critic:80,quality:70});const song=s.songs[0];s.arc={moment:72,fatigue:0};
  D.onReleased(s,song);const stored=JSON.stringify(s.dialogue);for(const e of lines)assert.ok(!stored.includes(e.text.slice(0,30)));
  const said=D.lines(s,'feed');assert.ok(said.length);assert.ok(said.every(x=>!/[{}]/.test(x.text)));D.install([]);
});
test('Written lines reach the phone, and the dice never move',()=>{
  const s=career('phone');s.songs.push({id:1,title:'Glass',status:'released',releasedMonth:0,critic:80,quality:70,totalStreams:0,revenue:0});s.respect=40;
  D.install([]);assert.equal(D.monthly(s),null);D.install(lines.map(e=>({...e,status:'released'})));
  const roll=Math.random;let rolled=0;Math.random=()=>{rolled++;return roll();};try{for(let m=1;m<40;m++){s.month=m;D.monthly(s);}}finally{Math.random=roll;}
  assert.equal(rolled,0);const x=D.lines(s,'phone');assert.ok(x.length>=2,`only ${x.length}`);assert.ok(I.threads(s).some(t=>t.messages.some(m=>m.src==='dialogue')));D.install([]);
});
test('Passages from the library fit the songwriting engine, their tempo and the writer',()=>{
  for(const e of lyrics)L.normalizeEntry(toLyric(e));
  const e=toLyric(lyrics.find(x=>x.bpm[1]<100)),at=(bpm,skill)=>L.suits(e,{instrumental:{bpm},attributes:{lyricism:skill,technical:skill,wordplay:skill}});
  assert.ok(at(e.bpm[0]+1,e.complexity)>at(120,e.complexity));assert.ok(at(90,e.complexity)>at(90,e.complexity+50));assert.equal(L.suits({},{}),0);
});
test('A line approved since it was a draft loads once, for players and developers alike',async()=>{
  const fetcher=async f=>({ok:true,json:async()=>JSON.parse(await readFile(f,'utf8'))}),out=lyrics.filter(e=>e.status==='released').length,base=L.lyricEntries().length;
  try{const live=await L.loadLyricLibrary({fetcher,location:{hostname:'game.example'}});assert.deepEqual([live.count,live.drafts],[base+out,0]);
    const dev=await L.loadLyricLibrary({fetcher,location:{hostname:'localhost'},allowDraft:true});assert.ok(dev.count>=live.count);assert.equal(new Set(L.lyricEntries().map(e=>e.id)).size,dev.count);
  }finally{L.installLyricPacks([JSON.parse(await readFile('assets/lyrics/packs/legacy-001.json','utf8'))]);}
});
