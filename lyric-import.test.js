import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('XLSX importer validates sparse headers, stable IDs, multiline content, conflicts, statuses and dry runs',t=>{
  const probe=spawnSync('python',['--version'],{encoding:'utf8'});if(probe.error){t.skip('Python 3 is needed only for developer import tests.');return;}
  const result=spawnSync('python',['scripts/test-lyric-import.py'],{encoding:'utf8',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
  assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
});
