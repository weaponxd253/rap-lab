import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTRIBUTES,BUDGET,GROUPS,PRESETS,freshBuild,spent,overall,canPick,validBuild,randomBuild,archetype,applyPreset} from './model.js';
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

test('the four groups cover every attribute once, three each',()=>{
  const ids=GROUPS.flatMap(g=>g.attributes);
  assert.equal(GROUPS.length,4);assert.ok(GROUPS.every(g=>g.attributes.length===3));
  assert.deepEqual([...ids].sort(),ATTRIBUTES.map(a=>a.id).sort());
});
test('each group, when strongest, gives its own archetype',()=>{
  for(const g of GROUPS){const b=freshBuild();for(const id of g.attributes)b.picks[id]=1;assert.equal(archetype(b).name,g.archetype);}
});
test('presets are legal builds that land on the archetype they promise',()=>{
  for(const p of PRESETS){
    const b=applyPreset(freshBuild(),p.id);
    assert.ok(validBuild(b),p.id);assert.ok(spent(b)<=BUDGET,p.id);
    const group=GROUPS.find(g=>g.id===p.id);
    if(group)assert.equal(archetype(b).name,group.archetype,p.id);
    if(p.id==='all-rounder'){assert.equal(spent(b),BUDGET);assert.equal(archetype(b).name,'The All-Rounder');}
    if(p.id==='custom')assert.equal(spent(b),ATTRIBUTES.length);
  }
});
