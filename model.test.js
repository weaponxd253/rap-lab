import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTRIBUTES,BUDGET,freshBuild,spent,overall,canPick,validBuild,randomBuild,archetype} from './model.js';
test('draft replacement refunds old pick and rejects overspending',()=>{
  const b=freshBuild();assert.equal(spent(b),12);
  for(const a of ATTRIBUTES.slice(0,8))b.picks[a.id]=1;
  assert.equal(spent(b),36);assert.equal(canPick(b,'business',1),false);
  assert.equal(canPick(b,'lyricism',2),true);
  b.picks.lyricism=0;assert.equal(canPick(b,'business',1),true);
});
test('profiles reject invalid picks and budgets',()=>{
  assert.equal(validBuild(freshBuild()),true);
  for(const value of [null,{}, { ...freshBuild(),era:'bad'}, {...freshBuild(),picks:{}}])assert.equal(validBuild(value),false);
  const b=freshBuild();for(const a of ATTRIBUTES)b.picks[a.id]=1;assert.equal(validBuild(b),false);
});
test('random drafts stay valid and inside budget',()=>{for(let i=0;i<300;i++){const b=randomBuild();assert.equal(validBuild(b),true);assert.ok(spent(b)<=BUDGET);assert.ok(overall(b)>=65&&overall(b)<=98);}});
test('writing strengths produce the pen architect archetype',()=>{const b=freshBuild();for(const key of ['lyricism','wordplay','storytelling'])b.picks[key]=1;assert.equal(archetype(b).name,'The Pen Architect');assert.equal(archetype(freshBuild()).name,'The All-Rounder');});
