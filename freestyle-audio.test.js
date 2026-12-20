import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {FreestyleInstrumentalLibrary,validateFreestyleInstrumentals,timeFreestyleRound} from './freestyle-instrumentals.js';
import {FreestyleAudio} from './freestyle-audio.js';
import {freshBuild} from './model.js';
import {createRound,finishRound,press,roundLength} from './freestyle.js';
import * as C from './career.js';
import * as R from './rivals.js';
const data=JSON.parse(readFileSync(new URL('./assets/audio/metadata/freestyle-instrumentals.json',import.meta.url),'utf8'));
const library=options=>{const l=new FreestyleInstrumentalLibrary({random:()=>0,...options});l.install(data);return l;};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const round=()=>createRound(freshBuild(),()=>.3);

class Engine{
  ctx={currentTime:10};tracks=[];calls=[];focusCount=0;settingsChanges=0;
  async unlock(){return true;}
  context(){return this.ctx;}
  focusMusic(){this.focusCount++;let released=false;return {readyAt:10.25,release:()=>{if(!released){released=true;this.focusCount--;}}};}
  cancelInstrumentals(){for(const t of this.tracks)t.stop();}
  stopScene(scope,fade=0){this.calls.push(['stop',scope,fade]);for(const t of this.tracks)if(t.scope===scope)t.stop();}
  async play(file,options){this.calls.push(['play',file,options]);if(this.fail?.(file))return null;
    const track={...options,file,state:'playing',startAt:options.when,elapsed:()=>this.ctx.currentTime-options.when,stop(){this.state='stopped';}};
    this.tracks.push(track);return track;
  }
}

test('the freestyle manifest references both supplied files at the requested estimated tempos',()=>{
  const rows=validateFreestyleInstrumentals(data);assert.equal(rows.length,2);
  assert.deepEqual(rows.map(b=>[b.sourceFilename,b.bpm]),[['Freestyle_beat.mp3',92],['radio_free_style.mp3',90]]);
  for(const b of rows)assert.ok(existsSync(new URL(`./assets/${b.file}`,import.meta.url)));
  for(const change of [{id:rows[1].id},{bpm:0},{file:'../../track.mp3'},{flow:'triple'},{beatOffsetSeconds:-1},{loopEndSeconds:0}])assert.throws(()=>validateFreestyleInstrumentals([{...rows[0],...change},rows[1]]),/Invalid/);
});
test('every freestyle context shares the library, radio is preferred, and random selection does not immediately repeat',()=>{
  const l=library();const radio=l.choose({context:'radio'});assert.equal(radio.id,'freestyle-radio');l.remember(radio);
  assert.equal(l.choose({context:'radio'}).id,'freestyle-booth');
  for(const context of ['underground','battle','radio','cypher','studio','apartment','practice','media','future-activity']){
    const next=l.choose({context});assert.notEqual(next.id,l.lastId);l.remember(next);
  }
});
test('history survives reload, battle selection is locked, and explicit practice selection can repeat',()=>{
  const saved=new Map(),storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},l=library({storage});
  const first=l.choose();l.remember(first,'battle-1');const restored=library({storage});assert.notEqual(restored.choose().id,first.id);
  assert.equal(l.choose({battleKey:'battle-1'}).id,first.id);assert.equal(l.choose({id:first.id,context:'practice'}).id,first.id);
  l.remember(data[1]);assert.equal(l.choose({battleKey:'battle-1'}).id,first.id);
});
test('new productions become selectable through metadata alone',()=>{
  const l=library();l.install([...data,{...data[0],id:'future-beat',title:'Another Production',preferredContexts:['media']}]);
  assert.equal(l.choose({context:'media'}).id,'future-beat');
});
test('metadata errors are recoverable and concurrent library loads are shared',async()=>{
  let calls=0;const l=new FreestyleInstrumentalLibrary({fetcher:async()=>{calls++;return calls===1?{ok:false}:{ok:true,json:async()=>data};}});
  await assert.rejects(l.load(),/could not be loaded/);const [a,b]=await Promise.all([l.load(),l.load()]);assert.equal(calls,2);assert.equal(a,b);
});
test('retiming preserves every note, window, scoring weight, grade and reward across flow rates',()=>{
  const build=freshBuild();
  for(const flow of ['half','normal','double'])for(const offset of [0,1.25]){
    const original=round(),beat={...data[0],beatOffsetSeconds:offset},timed=timeFreestyleRound(original,beat,{flow});
    const rate={half:.5,normal:1,double:2}[flow];assert.equal(timed.settings.bpm,92*rate);
    assert.equal(timed.settings.goodMs,original.settings.goodMs);assert.equal(timed.settings.perfectMs,original.settings.perfectMs);
    assert.equal(timed.notes.length,original.notes.length);assert.ok(roundLength(timed)>timed.notes.at(-1).time);
    for(let i=0;i<original.notes.length;i++){
      const a=original.notes[i],b=timed.notes[i];assert.equal(a.word,b.word);assert.equal(a.rhyme,b.rhyme);assert.equal(a.bar,b.bar);
      assert.ok(Math.abs((b.time-offset)*timed.settings.bpm/60-a.time*original.settings.bpm/60)<1e-8);
      press(original,a.time+.02);press(timed,b.time+.02);
    }
    assert.deepEqual(finishRound(timed,build),finishRound(original,build));
  }
});
test('applying a new timing grid replaces the previous offset instead of accumulating it',()=>{
  const r=round(),a=timeFreestyleRound(r,{...data[0],beatOffsetSeconds:2}),b=timeFreestyleRound(a,{...data[1],beatOffsetSeconds:.75},{flow:'half'});
  const direct=timeFreestyleRound(r,{...data[1],beatOffsetSeconds:.75},{flow:'half'});
  b.notes.forEach((n,i)=>assert.ok(Math.abs(n.time-direct.notes[i].time)<1e-8));
});
test('the activity waits for the music fade, uses the instrumental channel, and holds music focus until scene exit',async()=>{
  const engine=new Engine(),audio=new FreestyleAudio({engine,library:library()});
  const session=await audio.start(round(),{context:'radio'});assert.equal(session.instrumental.id,'freestyle-radio');
  const call=engine.calls.find(c=>c[0]==='play');assert.equal(call[2].channel,'instrumentals');assert.ok(call[2].when>10.25);
  assert.equal(call[2].duration,roundLength(session.round)+.3);assert.equal(engine.focusCount,1);
  audio.stopRound(.15);assert.equal(session.playback.state,'stopped');assert.equal(engine.focusCount,1);
  audio.dispose();assert.equal(engine.focusCount,0);
});
test('a missing radio asset falls back to the other actual instrumental and updates the battle lock',async()=>{
  const engine=new Engine(),l=library();engine.fail=file=>file.includes('on-air');
  const audio=new FreestyleAudio({engine,library:l});let picked;
  const session=await audio.start(round(),{context:'radio',battleKey:'battle-2',onSelect:b=>picked=b.id});
  assert.equal(session.instrumental.id,'freestyle-booth');assert.equal(picked,session.instrumental.id);assert.equal(l.choose({battleKey:'battle-2'}).id,picked);audio.dispose();
});
test('total audio failure leaves the round unscored and restores music; retry works',async()=>{
  const engine=new Engine(),audio=new FreestyleAudio({engine,library:library()}),r=round();engine.fail=()=>true;
  assert.equal(await audio.start(r),null);assert.match(audio.error.message,/unavailable/);assert.equal(engine.focusCount,0);assert.ok(r.notes.every(n=>!n.result));
  engine.fail=()=>false;assert.ok(await audio.start(r));audio.dispose();assert.equal(engine.focusCount,0);
});
test('leaving during loading never plays a late instrumental or keeps background music ducked',async()=>{
  const load=deferred(),l=library(),engine=new Engine();l.load=()=>load.promise;
  const audio=new FreestyleAudio({engine,library:l}),pending=audio.start(round());await new Promise(r=>setImmediate(r));
  assert.equal(engine.focusCount,1);audio.dispose();load.resolve(data);assert.equal(await pending,null);
  assert.equal(engine.focusCount,0);assert.equal(engine.calls.filter(c=>c[0]==='play').length,0);
});
test('leaving during decode stops the late handle without starting another round',async()=>{
  const load=deferred(),engine=new Engine();engine.play=async(file,options)=>{await load.promise;return {state:'playing',stop(){this.state='stopped';}};};
  const audio=new FreestyleAudio({engine,library:library()}),pending=audio.start(round());await new Promise(r=>setImmediate(r));audio.dispose();load.resolve();
  assert.equal(await pending,null);assert.equal(engine.focusCount,0);
});
test('a battle reports one shared instrumental for both artists without changing its verdict or career effects',()=>{
  const a=C.startCareer(freshBuild());a.cash=50000;R.ensure(a);R.relation(a,'saint').battle='accepted';R.startBattle(a,'saint','underground');
  const b=JSON.parse(JSON.stringify(a));b.pendingBattle.instrumentalId='freestyle-booth';
  const result=finishRound(round(),freshBuild()),before=R.finishBattle(a,result,()=>.4),after=R.finishBattle(b,{...result,instrumentalId:'freestyle-radio'},()=>.4);
  assert.equal(after.yourInstrumentalId,'freestyle-booth');assert.equal(after.theirInstrumentalId,after.yourInstrumentalId);
  for(const k of ['winner','margin','grade','performance','theirGrade','theirPerformance'])assert.equal(after[k],before[k]);
  for(const k of ['cash','energy','hype','respect','fans','actionsLeft','stats'])assert.deepEqual(b[k],a[k]);
});
