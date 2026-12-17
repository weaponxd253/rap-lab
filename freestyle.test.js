import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTRIBUTES,freshBuild} from './model.js';
import {freestyleSettings,createRound,press,expire,finishRound,makeChart,recipeScore} from './freestyle.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function eliteFreestyler(){const b=freshBuild();for(const id of ['freestyle','wordplay','delivery'])b.picks[id]=1;return b;}
function play(build,offsetMs){const round=createRound(build,seeded());for(const n of round.notes)if(offsetMs!==null)press(round,n.time+offsetMs/1000);return finishRound(round,build);}

test('a higher freestyle rating slows the beat and widens the timing window',()=>{
  const rookie=freestyleSettings(freshBuild()),elite=freestyleSettings(eliteFreestyler());
  assert.ok(elite.bpm<rookie.bpm);assert.ok(elite.goodMs>rookie.goodMs);assert.ok(elite.perfectMs>rookie.perfectMs);
});
test('charts have a rhyme at the end of every bar and stay in time order',()=>{
  const notes=makeChart(freestyleSettings(freshBuild()),seeded(7));
  for(let bar=0;bar<8;bar++){const inBar=notes.filter(n=>n.bar===bar);assert.ok(inBar.length>=3);assert.equal(inBar.at(-1).rhyme,true);assert.equal(inBar.filter(n=>n.rhyme).length,1);}
  for(let i=1;i<notes.length;i++)assert.ok(notes[i].time>notes[i-1].time);
});
test('presses are judged by distance from the beat',()=>{
  const round=createRound(freshBuild(),seeded()),{perfectMs,goodMs}=round.settings,[a,b,c]=round.notes;
  assert.equal(press(round,a.time+perfectMs/2000).grade,'perfect');
  assert.equal(press(round,b.time-(perfectMs+goodMs)/2000).grade,'good');
  assert.equal(press(round,(b.time+c.time)/2+5).grade,'stray');
  assert.equal(round.strays,1);assert.equal(round.combo,0);
  assert.deepEqual(expire(round,c.time+(goodMs+1)/1000),[c]);
});
test('the same perfect run scores higher with better ratings',()=>{
  const rookie=play(freshBuild(),0),elite=play(eliteFreestyler(),0);
  assert.equal(rookie.accuracy,1);assert.equal(elite.accuracy,1);
  assert.ok(recipeScore(eliteFreestyler())>recipeScore(freshBuild()));
  assert.equal(rookie.grade,'A');assert.equal(elite.grade,'S');
});
test('missing everything goes viral for the wrong reasons',()=>{
  const r=play(freshBuild(),null);assert.equal(r.miss,r.notes);assert.equal(r.grade,'D');assert.ok(r.hype>0&&r.respect<0);
});
test('timing tendency reports late presses',()=>{assert.equal(play(eliteFreestyler(),40).meanOffsetMs,40);});
test('every build gets a valid round',()=>{for(const a of ATTRIBUTES){const b=freshBuild();b.picks[a.id]=1;const r=createRound(b,seeded());assert.ok(r.notes.length>20);}});
