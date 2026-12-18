import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,PRESETS} from './model.js';
import * as C from './career.js';
import * as W from './songwriting.js';
import {LINES,HOOKS,SUBJECTS} from './lyrics-data.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
const build=id=>({...freshBuild(),picks:{...PRESETS.find(p=>p.id===id).picks}});
const ids=texts=>texts.map(t=>LINES.find(l=>l.text.startsWith(t)).id);

test('the line bank is well formed: every family has lines anyone can write, and every subject has a hook',()=>{
  const families=new Set(LINES.map(l=>l.end));
  for(const f of families){if(f==='free')continue;assert.ok(LINES.filter(l=>l.end===f&&l.tier===0).length>=3,f);}
  for(const s of Object.keys(SUBJECTS)){assert.ok(LINES.filter(l=>l.subject===s).length>=15,s);assert.ok(HOOKS.some(h=>h.subject===s&&h.tier===0),s);}
  assert.equal(new Set(LINES.map(l=>l.text)).size,LINES.length,'no duplicate lines');
  for(const l of LINES){const n=W.syllables(l.text);assert.ok(n>=7&&n<=17,`${l.text} (${n})`);}
});

test('syllables are counted well enough to judge rhythm',()=>{
  assert.equal(W.syllables('Same block, same faces, same fight'),7);
  assert.equal(W.syllables('Kick drum, snare, I\'m in step with the beat'),9);
});

test('lines score on how they fit together, not on their own',()=>{
  const b=build('all-rounder');
  const couplets=ids(['Every door they shut','They never saw the work','Every brick I laid','Project walls were paper thin']);
  const broken=ids(['Every door they shut','Every brick I laid','They never saw the work','Project walls were paper thin']);
  const a=W.scoreVerse(couplets,'ambition',b),c=W.scoreVerse(broken,'ambition',b);
  assert.equal(a.parts.rhyme,1);assert.equal(c.parts.rhyme,1,'ABAB counts too');
  const offScheme=ids(['Every door they shut','Every brick I laid','Project walls were paper thin','They never saw the work']);
  assert.ok(W.scoreVerse(offScheme,'ambition',b).parts.rhyme<1);
  // The same verse written about a different subject loses its theme score.
  assert.ok(W.scoreVerse(couplets,'money',b).total<a.total);
  // A punchline lands best in the last bar.
  const punchLast=ids(['Every door they shut','They never saw the work','Now the city knows','They was playing by the rules']);
  const punchFirst=ids(['They was playing by the rules','Now the city knows','Every door they shut','They never saw the work']);
  assert.ok(W.scoreVerse(punchLast,'ambition',b).parts.devices>W.scoreVerse(punchFirst,'ambition',b).parts.devices);
});

test('rhyming a word with itself is half a rhyme, and a free line needs a shared motif',()=>{
  const [own,own2]=ids(['Every brick I laid','Brothers since the sandbox']);
  assert.equal(W.rhymes(W.line(own),W.line(own2)),1);
  const [mine,alone]=ids(['Every dollar that I made','Every brick I laid']);
  assert.equal(W.rhymes(W.line(mine),W.line(alone)),.5);
  const [moon,night,money]=ids(['Static on the radio','Got a little money','Paper\'s only paper']);
  assert.equal(W.rhymes(W.line(moon),W.line(night)),1,'shares night');
  assert.equal(W.rhymes(W.line(moon),W.line(money)),0);
});

test('ratings open doors: better lines, more options and more revisions',()=>{
  const low=build('custom'),pen=build('pen'),hit=build('artistry');
  assert.ok(W.openCount(low)<W.openCount(pen));
  assert.ok(LINES.filter(l=>W.lineOpen(low,l)).every(l=>l.tier===0));
  assert.equal(W.gates(low).candidates,3);assert.equal(W.gates(hit).candidates,5);
  assert.ok(W.gates(pen).freeRevisions>W.gates(low).freeRevisions);
  // Wordplay unlocks devices, Creativity unconventional lines.
  const punch=LINES.find(l=>l.devices.includes('punch')&&l.tier===1),odd=LINES.find(l=>l.devices.includes('odd')&&l.tier===2);
  assert.ok(W.lineOpen(hit,odd)&&!W.lineOpen(low,odd));assert.ok(W.lineOpen(hit,punch));
  assert.ok(W.hookOffers(hit,'money').some(id=>W.hookLine(id).tier===2));assert.ok(W.hookOffers(pen,'money').every(id=>W.hookLine(id).tier===0));
});

test('there is always a rhyme on offer for the bar that completes a pair',()=>{
  const r=seeded(3);
  for(const id of ['custom','pen','artistry'])for(let i=0;i<60;i++){
    const b=build(id),s=W.simulateSession(b,.5,r);
    assert.equal(s.picks.length,9);assert.equal(s.step,'done');
    assert.equal(new Set(s.picks.slice(0,8)).size,8,'no line twice');
  }
  for(let i=0;i<100;i++){
    const b=build('custom'),first=LINES.filter(l=>W.lineOpen(b,l))[i%30].id,o=W.offers(b,'block',[first],[],r);
    assert.ok(o.some(x=>W.rhymes(W.line(x),W.line(first))===1),W.line(first).text);
  }
});

test('playing well beats Quick write by a clear but bounded margin, and ratings still set the level',()=>{
  const r=seeded(5),avg=(b,acc)=>{let n=0;for(let i=0;i<200;i++)n+=W.outcome(W.simulateSession(b,acc,r),b).lyrics;return n/200;};
  for(const id of ['all-rounder','artistry']){
    const b=build(id),quick=C.strength(b,C.SONG_TYPES.lyrical.recipe),mid=avg(b,.6),best=avg(b,1),worst=avg(b,0);
    assert.ok(Math.abs(mid-quick)<=4,`${id}: a decent session is about Quick write (${mid} vs ${quick})`);
    assert.ok(best-quick>=4&&best-quick<=15,`${id}: best ${best} vs quick ${quick}`);
    assert.ok(worst<quick-5,`${id}: careless writing costs (${worst})`);
  }
  assert.ok(avg(build('custom'),1)<avg(build('pen'),0),'a perfect rookie still writes below a careless pen architect');
});

test('a session: subject, two verses, a hook, then keeping the song spends the write action',()=>{
  const s=C.startCareer(build('pen')),r=seeded(9),before=s.actionsLeft;
  const x=W.start(s,'lyrical',{},r);assert.equal(x.step,'subject');assert.ok(x.subjects.some(o=>o.id==='loyalty'));
  W.chooseSubject(x,s.build,'loyalty',r);assert.equal(x.offers.length,4);
  const first=x.offers[0];W.pick(x,s.build,first,r);assert.deepEqual(x.picks,[first]);
  W.back(x);assert.deepEqual(x.picks,[]);assert.ok(x.offers.includes(first));
  W.pick(x,s.build,first,r);
  while(x.picks.length<8)W.pick(x,s.build,x.offers[0],r);
  assert.equal(W.slots(x)[8].section,'Hook');assert.equal(x.offers.length,3);assert.ok(x.offers.every(id=>W.hookLine(id)));
  assert.throws(()=>W.finish(s,x,r),/Finish the song/);
  W.pick(x,s.build,x.offers[0],r);assert.equal(x.step,'done');
  const song=W.finish(s,x,r);
  assert.equal(s.actionsLeft,before-1);assert.equal(s.energy,100-C.ENERGY.write);
  assert.equal(song.type,'lyrical');assert.equal(song.subject,'loyalty');assert.equal(song.status,'written');
  assert.equal(song.notebook.picks.length,9);assert.ok(song.parts.lyrics>0&&song.parts.hook>0);
  assert.equal(song.parts.lyrics,Math.round(100*song.pen));
  C.record(s,song.id,r);assert.ok(song.quality>0);
});

test('revisions: the first few are free, then each costs energy when you keep the song',()=>{
  const s=C.startCareer(build('custom')),r=seeded(2),x=W.start(s,'lyrical',{},r);
  W.chooseSubject(x,s.build,'money',r);
  const before=[...x.offers];W.revise(s,x,r);assert.notDeepEqual(x.offers,before);
  W.revise(s,x,r);assert.equal(x.extraEnergy,0);
  W.revise(s,x,r);assert.equal(x.extraEnergy,W.REVISION_ENERGY);
  s.energy=C.ENERGY.write+W.REVISION_ENERGY;assert.match(W.reviseBlocked(s,x),/Too tired/);
  while(x.step==='slots')W.pick(x,s.build,x.offers[0],r);
  W.finish(s,x,r);assert.equal(s.energy,0);
});

test('a session needs what a write needs',()=>{
  const s=C.startCareer(build('pen'));s.actionsLeft=0;
  assert.ok(W.startBlocked(s));assert.throws(()=>W.start(s));
});
