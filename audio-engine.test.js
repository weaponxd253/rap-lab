import test from 'node:test';
import assert from 'node:assert/strict';
import {AudioEngine,CHANNELS,followPage} from './audio-engine.js';

class Param{
  value=1;events=[];
  setValueAtTime(v,t){this.value=v;this.events.push(['set',v,t]);}
  linearRampToValueAtTime(v,t){this.events.push(['ramp',v,t]);}
  cancelScheduledValues(t){this.events.push(['cancel',t]);}
  setTargetAtTime(v,t){this.value=v;this.events.push(['target',v,t]);}
}
class Node{
  gain=new Param();connections=[];disconnected=false;
  connect(node){this.connections.push(node);return node;}
  disconnect(){this.disconnected=true;}
}
class Source extends Node{
  start(...args){this.started=args;}
  stop(...args){this.stopped=args;}
  end(){this.onended?.();}
}
class Context{
  currentTime=10;state='suspended';destination=new Node();sources=[];baseLatency=.04;
  createGain(){return new Node();}
  createBufferSource(){const s=new Source();this.sources.push(s);return s;}
  createOscillator(){const s=new Source();this.sources.push(s);return s;}
  async resume(){this.state='running';}
  async suspend(){this.state='suspended';}
  async close(){this.state='closed';}
  async decodeAudioData(){return {duration:100};}
}
function setup(options={}){
  const ctx=new Context(),saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
  const engine=new AudioEngine({contextFactory:()=>ctx,storage,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}),...options});
  return {engine,ctx,storage};
}
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {resolve,promise};};

test('one context routes all six independent channels through master; settings survive a new engine',async()=>{
  const {engine:e,ctx,storage}=setup();assert.equal(e.ctx,null);
  assert.equal(await e.unlock(),true);assert.deepEqual(Object.keys(e.buses),Object.keys(CHANNELS));
  for(const bus of Object.values(e.buses))assert.equal(bus.connections[0],e.master);
  assert.equal(e.master.connections[0],ctx.destination);
  e.set({master:.6,muted:true,channels:{instrumentals:.2,music:.4},latencyMs:87});
  assert.equal(e.master.gain.value,0);assert.equal(e.buses.instrumentals.gain.value,.2);assert.equal(e.buses.voice.gain.value,1);
  const restored=new AudioEngine({storage});assert.deepEqual(restored.settings(),e.settings());
  e.set({muted:false});assert.equal(e.master.gain.value,.6);
  e.set({master:5,channels:{voice:-2}});assert.equal(e.settings().master,1);assert.equal(e.settings().channels.voice,0);
});
test('blocked or corrupt browser storage cannot prevent audio initialization',()=>{
  for(const storage of [{getItem(){throw new Error('denied');},setItem(){throw new Error('denied');}},{getItem:()=>'{broken',setItem(){}}]){
    const e=new AudioEngine({storage});assert.equal(e.settings().master,.8);assert.doesNotThrow(()=>e.set({muted:true}));
  }
});
test('the former sound switch migrates to master mute, and the new preference takes priority',()=>{
  const {storage}=setup();storage.setItem('raplab-sound-v1',JSON.stringify({on:false,room:true}));
  const e=new AudioEngine({storage});assert.equal(e.settings().muted,true);e.set({muted:false});
  assert.equal(new AudioEngine({storage}).settings().muted,false);
});
test('sample-buffer loops preserve position through pause, resume and restart, without a timer seam',async()=>{
  const {engine:e,ctx}=setup();const t=await e.play('loop.mp3',{channel:'instrumentals',loop:true,loopStart:2,loopEnd:10,offset:2,delay:0});
  assert.equal(ctx.sources[0].loop,true);assert.equal(ctx.sources[0].loopStart,2);assert.equal(ctx.sources[0].loopEnd,10);
  ctx.currentTime=20;assert.equal(t.position(),4);t.pause();assert.equal(t.state,'paused');assert.equal(ctx.sources[0].onended,null);
  ctx.currentTime=50;t.resume();assert.equal(ctx.sources[1].started[1],4);assert.equal(t.state,'playing');
  t.restart();assert.equal(ctx.sources[2].started[1],2);assert.equal(ctx.sources[1].disconnected,true);
  t.stop();assert.equal(e.tracks.size,0);assert.equal(t.gain.disconnected,true);
});
test('a newer instrumental cancels a slower pending request and stops paused instrumentals too',async()=>{
  const slow=deferred();const {engine:e}=setup({fetcher:async file=>{if(file==='slow')await slow.promise;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};}});
  const first=e.play('slow',{channel:'instrumentals'});await new Promise(r=>setImmediate(r));
  const second=await e.play('fast',{channel:'instrumentals'});slow.resolve();assert.equal(await first,null);assert.equal(e.tracks.size,1);
  second.pause();await e.play('third',{channel:'instrumentals'});assert.equal(second.state,'stopped');assert.equal(e.tracks.size,1);
});
test('scene cleanup prevents late loads from playing and releases scheduled synth nodes',async()=>{
  const load=deferred();const {engine:e,ctx}=setup({fetcher:async()=>{await load.promise;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};}});
  const pending=e.play('slow',{scope:'booth'});await new Promise(r=>setImmediate(r));e.stopScene('booth');load.resolve();assert.equal(await pending,null);
  let node;e.synth('performance',(a,out)=>{node=a.createOscillator();node.connect(out);node.start(999);return {length:Infinity};},{scope:'stage'});
  e.stopScene('stage');assert.ok(node.stopped);assert.equal(node.disconnected,true);assert.equal(e.tracks.size,0);assert.equal(ctx.sources.length,1);
});
test('missing audio is recoverable, and failed responses are never cached',async()=>{
  let calls=0;const {engine:e}=setup({fetcher:async()=>{calls++;return {ok:false,status:404};}});
  assert.equal(await e.play('missing'),null);assert.match(e.lastError.message,/404/);assert.equal(e.tracks.size,0);
  assert.equal(await e.play('missing'),null);assert.equal(calls,2);
});
test('stopping a channel cancels pending playback and disposal interrupts fades immediately',async()=>{
  const load=deferred();const {engine:e,ctx}=setup({fetcher:async file=>{if(file==='slow')await load.promise;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};}});
  const pending=e.play('slow',{channel:'voice'});await new Promise(r=>setImmediate(r));e.stopChannel('voice');load.resolve();assert.equal(await pending,null);
  const music=await e.play('music');music.stop(2);assert.equal(music.state,'stopping');await e.dispose();assert.equal(music.state,'stopped');assert.equal(e.tracks.size,0);assert.equal(ctx.state,'closed');
});
test('fades and music crossfades use gain automation; duration completion releases the graph',async()=>{
  const {engine:e,ctx}=setup();const first=await e.play('one',{fadeIn:.4});assert.ok(first.gain.gain.events.some(a=>a[0]==='ramp'&&a[1]===1));
  const second=await e.play('two',{crossfade:.7,duration:20});assert.equal(first.state,'stopping');
  assert.equal(ctx.sources[0].stopped[0],ctx.currentTime+.7);assert.equal(ctx.sources[1].stopped[0],second.startAt+20);
  ctx.sources[0].end();ctx.sources[1].end();assert.equal(e.tracks.size,0);assert.equal(second.gain.disconnected,true);
});
test('output clock uses the device timestamp or latency-corrected context time',()=>{
  const {engine:e,ctx}=setup();e.context();ctx.getOutputTimestamp=()=>({performanceTime:1000,contextTime:8});assert.equal(e.clock(1500),8.5);
  ctx.getOutputTimestamp=()=>({performanceTime:0,contextTime:0});const now=performance.now();assert.ok(Math.abs(e.clock(now)-9.96)<.01);
});
test('music focus fades before playback, respects volume edits and nesting, and restores only after the final owner leaves',()=>{
  const {engine:e}=setup();e.context();const param=e.bus('music').gain,a=e.focusMusic();assert.equal(a.readyAt,10.25);
  assert.deepEqual(param.events.at(-1),['ramp',0,10.25]);const b=e.focusMusic();e.set({channels:{music:.23,instrumentals:.6},master:.4});
  assert.equal(e.settings().channels.music,.23);assert.equal(param.value,0);assert.equal(e.bus('instrumentals').gain.value,.6);
  a.release();assert.equal(e.musicFocus.size,1);assert.notEqual(param.events.at(-1)[1],.23);
  b.release();assert.equal(e.musicFocus.size,0);assert.deepEqual(param.events.at(-1),['ramp',.23,10.35]);b.release();assert.equal(e.musicFocus.size,0);
});
test('a completed or fading transport retains elapsed time instead of resetting its clock',async()=>{
  const {engine:e,ctx}=setup();const t=await e.play('instrumental',{channel:'instrumentals',duration:20});
  ctx.currentTime=t.startAt+20;ctx.sources[0].end();assert.equal(t.state,'stopped');assert.equal(t.elapsed(),20);assert.equal(t.position(),20);
  const fading=await e.play('music');ctx.currentTime=fading.startAt+5;fading.stop(.5);ctx.currentTime+=.5;assert.equal(fading.elapsed(),5.5);
  ctx.sources[1].end();assert.equal(fading.elapsed(),5.5);
});

test('Leaving the page silences the game, and coming back carries on',async()=>{
  const ctx=new Context(),e=new AudioEngine({contextFactory:()=>ctx,storage:null,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})});
  const page=Object.assign(new EventTarget(),{hidden:false}),win=new EventTarget(),turn=async hidden=>{page.hidden=hidden;page.dispatchEvent(new Event('visibilitychange'));await null;};
  followPage(e,page,win);await turn(true);assert.equal(e.ctx,null,'leaving never starts audio');await turn(false);
  const track=await e.play('a.mp3',{loop:true});assert.equal(ctx.state,'running');
  await turn(true);assert.equal(ctx.state,'suspended');assert.equal(track.state,'playing');
  await e.unlock();await e.play('b.mp3',{scope:'x'});assert.equal(ctx.state,'suspended','nothing that finishes loading while away makes a sound');
  await turn(false);assert.equal(ctx.state,'running');win.dispatchEvent(new Event('pagehide'));await null;assert.equal(ctx.state,'suspended');win.dispatchEvent(new Event('pageshow'));await null;assert.equal(ctx.state,'running');
  ctx.state='interrupted';await e.unlock();assert.equal(ctx.state,'running','iOS after a phone call');
});
