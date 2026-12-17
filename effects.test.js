import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTRIBUTES} from './model.js';
import {effects,headline,PLANNED} from './effects.js';

test('every attribute does something in the game today',()=>{
  for(const a of ATTRIBUTES){const e=effects(a.id);assert.ok(e.now.length>0,a.id);assert.ok(headline(a.id),a.id);}
});
test('effect text follows the recipes',()=>{
  assert.ok(effects('hitmaking').now.includes('40% of writing commercial songs'));
  assert.ok(effects('freestyle').now[0].startsWith('Sets the freestyle beat'));
  assert.ok(effects('freestyle').now.includes('15% of every freestyle grade'));
  assert.ok(effects('stage').now.includes('50% of how well your shows go'));
});
test('planned actions only name real attributes',()=>{
  const ids=new Set(ATTRIBUTES.map(a=>a.id));
  for(const p of PLANNED)for(const id of Object.keys(p.recipe))assert.ok(ids.has(id),`${p.label}: ${id}`);
  assert.deepEqual(effects('business').later,['contract negotiations','running independent']);
  assert.match(effects('wordplay').now.at(-1),/In interviews, helps you crack a joke, take a shot and confront them/);
});
