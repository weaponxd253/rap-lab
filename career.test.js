import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function buildWith(ids,era='2020s'){const b=freshBuild();b.era=era;for(const id of ids)b.picks[id]=1;return b;}
const HITMAKER=['hitmaking','flow','delivery','versatility','stage','creativity'];
const PEN=['lyricism','wordplay','storytelling','technical','freestyle','delivery'];

// A simple autopilot, a week at a time: rest when tired, one show a month, then write → record → release,
// keeping two songs in hand and putting a single out only when the last one has had its eight weeks.
function autoplay(state,random,{months=120,shows=1,types=['commercial','lyrical'],accuracy=.8}={}){
  let n=0;
  while(state.month<months&&!state.ended){
    let played=0;const month=state.month;
    while(state.month===month&&!state.ended){
      while(state.actionsLeft>0){
        const recorded=state.songs.find(s=>s.status==='recorded'),written=state.songs.find(s=>s.status==='written'),inHand=state.songs.filter(s=>s.status==='recorded').length;
        if(state.energy<35&&!C.blocked(state,'rest'))C.rest(state);
        else if(played<shows&&!C.blocked(state,'perform')){played++;C.startShow(state);C.finishShow(state,C.simulatedFreestyle(state.build,accuracy),random);}
        else if(recorded&&C.attention(state)===1&&!C.blocked(state,'release',recorded.id))C.release(state,recorded.id,random);
        else if(written&&inHand<2&&!C.blocked(state,'record',written.id))C.record(state,written.id,random);
        else if(!written&&inHand<2&&!C.blocked(state,'write'))C.write(state,types[n++%types.length],random);
        else break;
      }
      C.endWeek(state);
    }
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
  assert.equal(s.fans,0);assert.equal(s.cash,C.START_CASH);assert.equal(s.actionsLeft,C.ACTIONS_PER_WEEK);assert.equal(s.week,0);assert.equal(s.ambition,'goat');
  assert.equal(C.startCareer(freshBuild(),{ambition:'nonsense'}).ambition,'balanced');
});
test('songs go written → recorded → released, each step spending its actions',()=>{
  const s=C.startCareer(freshBuild()),r=seeded(3);
  const song=C.write(s,'lyrical',r);assert.equal(song.status,'written');assert.equal(s.actionsLeft,6);
  assert.match(C.blocked(s,'release',song.id),/Record it first/);
  C.record(s,song.id,r);assert.equal(song.status,'recorded');assert.ok(song.quality>0&&song.quality<=90);assert.equal(s.cash,C.START_CASH-C.HOME_RECORDING_COST);assert.equal(s.actionsLeft,4);
  C.release(s,song.id,r);assert.equal(song.status,'released');assert.ok(song.monthlyStreams>0);assert.ok(song.critic!==null);
  assert.equal(s.actionsLeft,3);s.energy=100;C.write(s,'lyrical',r);
  assert.equal(C.blocked(s,'record',s.songs[1].id),null);
  s.actionsLeft=1;assert.match(C.blocked(s,'record',s.songs[1].id),/Not enough actions: needs 2, you have 1/);
  s.actionsLeft=0;assert.match(C.blocked(s,'write'),/No actions left this week/);assert.throws(()=>C.write(s,'lyrical',r));
});
test('energy limits actions and resting restores it',()=>{
  const s=C.startCareer(freshBuild());s.energy=10;
  assert.match(C.blocked(s,'perform'),/Not enough energy/);C.rest(s);assert.equal(s.energy,10-C.ENERGY.rest);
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
  assert.equal(s.month,1);assert.equal(s.cash,C.START_CASH-C.LIVING_COST);assert.equal(s.actionsLeft,C.ACTIONS_PER_WEEK);assert.equal(s.week,0);
  s.cash=-1;for(let i=0;i<C.BROKE_MONTHS_LIMIT;i++)C.endMonth(s);
  assert.equal(s.ended,'broke');assert.ok(s.legacy.tier);
});
test("weeks: seven actions each, four to a month, and the month's money only on its last week",()=>{
  const s=C.startCareer(freshBuild()),r=seeded(4);
  assert.equal(C.weekLabel(s),'Week 1 of 4');
  C.write(s,'lyrical',r);s.energy=40;
  assert.equal(C.endWeek(s),false);assert.equal(s.week,1);assert.equal(s.month,0);assert.equal(s.actionsLeft,7);assert.equal(s.energy,40+C.WEEK_RECOVERY);assert.equal(s.cash,C.START_CASH);
  C.endWeek(s);C.endWeek(s);assert.equal(C.weekLabel(s),'Week 4 of 4');assert.equal(C.weekIndex(s),3);
  assert.equal(C.endWeek(s),true);assert.equal(s.month,1);assert.equal(s.week,0);assert.equal(s.cash,C.START_CASH-C.LIVING_COST);assert.equal(C.weekIndex(s),4);
});
test('singles close together split the attention, and repeat shows draw smaller crowds',()=>{
  const s=C.startCareer(freshBuild()),r=seeded(6);s.fans=20000;s.cash=1e5;
  const make=()=>{s.actionsLeft=7;s.energy=100;const w=C.write(s,'commercial',r);C.record(s,w.id,r);return w;};
  const a=make();assert.equal(C.attention(s),1);C.release(s,a.id,r);
  assert.equal(C.attention(s),.5);C.endWeek(s);assert.equal(C.attention(s),.5);
  for(let i=0;i<7;i++)C.endWeek(s);assert.equal(C.attention(s),1,'after eight weeks the spotlight is yours again');
  const crowd=C.expectedCrowd(s);s.actionsLeft=7;s.energy=100;C.startShow(s);C.finishShow(s,C.simulatedFreestyle(s.build,.8),r);
  assert.ok(Math.abs(C.expectedCrowd(s)-crowd*C.REPEAT_CROWD)<=crowd*.05+1,'the second show draws about 35% fewer');
  C.endMonth(s);assert.equal(s.showsThisMonth,0);
});
test('retiring is possible after three years and produces a legacy',()=>{
  const s=C.startCareer(freshBuild());assert.equal(C.canRetire(s),false);assert.throws(()=>C.retire(s));
  autoplay(s,seeded(9),{months:C.RETIRE_AFTER_MONTHS});
  const l=C.retire(s);assert.equal(s.ended,'retired');assert.ok(l.score>=0&&l.score<=100);
  for(const v of Object.values(l.dimensions))assert.ok(v>=0&&v<=100);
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
