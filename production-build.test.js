import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {buildProduction} from './scripts/build.mjs';
import {stamp} from './scripts/stamp.mjs';
test('production export physically excludes unapproved packs, forces approved-only configuration and restamps imports',async()=>{
  const source=readFileSync('assets/lyrics/review/starter-001.draft.json','utf8'),result=await buildProduction(),out=result.directory;
  assert.equal(result.unapprovedLyricPacksIncluded,0);assert.ok(!existsSync(join(out,'assets/lyrics/review')));
  assert.ok(readFileSync(join(out,'lyric-config.js'),'utf8').includes('allowDraftContentInDevelopment:false'));
  const manifest=JSON.parse(readFileSync(join(out,'assets/lyrics/manifest.json'),'utf8'));assert.deepEqual(manifest.developmentPacks,[]);
  for(const file of readdirSync(join(out,'assets/lyrics/packs'))){const pack=JSON.parse(readFileSync(join(out,'assets/lyrics/packs',file),'utf8'));assert.ok(pack.entries.every(e=>e.status==='approved'));}
  assert.deepEqual(stamp({directory:out}),[]);assert.equal(readFileSync('assets/lyrics/review/starter-001.draft.json','utf8'),source);
});
