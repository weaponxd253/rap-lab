import test from 'node:test';
import assert from 'node:assert/strict';
import {stamp} from './scripts/stamp.mjs';

test('pages carry the current version tags (run `npm run stamp` if this fails)',()=>{
  assert.deepEqual(stamp(),[]);
});
