import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function buildWith(ids,era='2020s'){const b=freshBuild();b.era=era;for(const id of ids)b.picks[id]=1;return b;}
const HITMAKER=['hitmaking','flow','delivery','versatility','stage','creativity'];
const PEN=['lyricism','wordplay','storytelling','technical','freestyle','delivery'];

// A simple autopilot: rest when tired, one show a month, then write → record → release.
function autoplay(state,random,{months=120,shows=1,types=['commercial','lyrical'],accuracy=.8}={}){
  let n=0;
  while(state.month<months&&!state.ended){
    let played=0;
    while(state.actionsLeft>0){
      const recorded=state.songs.find(s=>s.status==='recorded'),written=state.songs.find(s=>s.status==='written');
      if(state.energy<35&&!C.blocked(state,'rest'))C.rest(state);
      else if(played<shows&&!C.blocked(state,'perform')){played++;C.startShow(state);C.finishShow(state,C.simulatedFreestyle(state.build,accuracy),random);}
      else if(recorded&&!C.blocked(state,'release',recorded.id))C.release(state,recorded.id,random);
      else if(written&&!C.blocked(state,'record',written.id))C.record(state,written.id,random);
      else if(!written&&!C.blocked(state,'write'))C.write(state,types[n++%types.length],random);
      else break;
    }
    C.endMonth(state);
  }
  return state;
}
function average(ids,f,{runs=80,seed=42,...options}={}){
  const random=seeded(seed);let total=0;
  for(let i=0;i<runs;i++)total+=f(autoplay(C.startCareer(buildWith(ids)),random,options));
  return total/runs;
}

test('a career starts at 18 in the era start year with cash and no fans',()=>{
  const s=C.startCareer(buildWith([],'1990s'),{ambition:'goat'});
  assert.equal(s.startYear,1994);assert.equal(C.age(s),18);assert.equal(C.dateLabel(s),'Jan 1994');
  assert.equal(s.fans,0);assert.equal(s.cash,C.START_CASH);assert.equal(s.actionsLeft,C.ACTIONS_PER_MONTH);assert.equal(s.ambition,'goat');
  assert.equal(C.startCareer(freshBuild(),{ambition:'nonsense'}).ambition,'balanced');
});
test('songs go written → recorded → released, each step spending an action',()=>{
  const s=C.startCareer(freshBuild()),r=seeded(3);
  const song=C.write(s,'lyrical',r);assert.equal(song.status,'written');assert.equal(s.actionsLeft,2);
  assert.match(C.blocked(s,'release',song.id),/Record it first/);
  C.record(s,song.id,r);assert.equal(song.status,'recorded');assert.ok(song.quality>0&&song.quality<=90);assert.equal(s.cash,C.START_CASH-C.HOME_RECORDING_COST);
  C.release(s,song.id,r);assert.equal(song.status,'released');assert.ok(song.monthlyStreams>0);assert.ok(song.critic!==null);
  assert.match(C.blocked(s,'write'),/No actions left/);assert.throws(()=>C.write(s,'lyrical',r));
});
test('energy limits actions and resting restores it',()=>{
  const s=C.startCareer(freshBuild());s.energy=10;
  assert.match(C.blocked(s,'perform'),/Not enough energy/);C.rest(s);assert.equal(s.energy,55);
  s.energy=100;assert.match(C.blocked(s,'rest'),/fully rested/);
});
test('a show waits for the minigame result, and walking out forfeits it',()=>{
  const s=C.startCareer(freshBuild()),r=seeded(5);
  C.startShow(s);assert.equal(s.pendingShow,true);assert.match(C.blocked(s,'write'),/Finish the show/);
  const out=C.finishShow(s,C.simulatedFreestyle(s.build,1),r);assert.ok(out.fee>0&&out.newFans>0&&out.crowd>0);assert.equal(s.stats.shows,1);
  C.startShow(s);C.endMonth(s);assert.equal(s.pendingShow,false);assert.equal(s.stats.shows,1);
});
test('months roll over with rent, and six months in the red ends the career',()=>{
  const s=C.startCareer(freshBuild());C.endMonth(s);
  assert.equal(s.month,1);assert.equal(s.cash,C.START_CASH-C.LIVING_COST);assert.equal(s.actionsLeft,C.ACTIONS_PER_MONTH);
  s.cash=-1;for(let i=0;i<C.BROKE_MONTHS_LIMIT;i++)C.endMonth(s);
  assert.equal(s.ended,'broke');assert.ok(s.legacy.tier);
});
test('retiring is possible after three years and produces a legacy',()=>{
  const s=C.startCareer(freshBuild());assert.equal(C.canRetire(s),false);assert.throws(()=>C.retire(s));
  autoplay(s,seeded(9),{months:C.RETIRE_AFTER_MONTHS});
  const l=C.retire(s);assert.equal(s.ended,'retired');assert.ok(l.score>=0&&l.score<=100);
  for(const v of Object.values(l.pillars))assert.ok(v>=0&&v<=100);
  assert.ok(C.TIERS.some(([,name])=>name===l.tier));
});
test('a career survives a save and reload',()=>{
  const r=seeded(11),s=autoplay(C.startCareer(buildWith(HITMAKER)),r,{months:24});
  const copy=JSON.parse(JSON.stringify(s));autoplay(copy,r,{months:30});assert.equal(copy.month,30);
});

// Balance: these are the checks that the rating sheet still matters. If a tuning change breaks them, rethink it.
test('balance: hitmakers reach more fans, pen-first artists earn more respect',()=>{
  assert.ok(average(HITMAKER,s=>s.stats.peakFans)>1.5*average(PEN,s=>s.stats.peakFans));
  assert.ok(average(PEN,s=>s.stats.peakRespect)>average(HITMAKER,s=>s.stats.peakRespect)+8);
});
test('balance: strong builds beat a rookie, and business IQ earns more from the same career',()=>{
  assert.ok(average(HITMAKER,s=>s.stats.peakFans)>10*average([],s=>s.stats.peakFans));
  assert.ok(average([...HITMAKER.slice(0,5),'business'],s=>s.stats.earnings)>average(HITMAKER,s=>s.stats.earnings));
});
test('balance: no build wins every ambition',()=>{
  const score=(ids,ambition)=>average(ids,s=>{s.ambition=ambition;return C.legacy(s).score;});
  assert.ok(score(HITMAKER,'superstar')>score(PEN,'superstar'));
  assert.ok(score(PEN,'underground')>score(HITMAKER,'underground'));
});
test('balance: never performing goes broke',()=>{
  assert.equal(average([],s=>s.ended==='broke'?1:0,{months:60,shows:0,types:['commercial']}),1);
});

test('strength is the average roll and grows with the ratings in the recipe',()=>{
  const rookie=freshBuild(),pen=freshBuild();for(const id of ['lyricism','wordplay','storytelling','technical'])pen.picks[id]=1;
  assert.equal(C.strength(rookie,C.SONG_TYPES.lyrical.recipe),30);
  assert.ok(C.strength(pen,C.SONG_TYPES.lyrical.recipe)>90);
  assert.equal(C.strength(pen,C.SONG_TYPES.commercial.recipe),30);
});
test('the expected crowd is what the show actually draws',()=>{
  const s=C.startCareer(freshBuild());s.fans=4000;s.hype=30;const crowd=C.expectedCrowd(s);
  C.startShow(s);assert.equal(C.finishShow(s,C.simulatedFreestyle(s.build,.8)).crowd,crowd);
});
