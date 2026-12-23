// One Web Audio graph for the entire game. Importing this module never starts audio.
export const CHANNELS={music:'Music',instrumentals:'Instrumentals',ambient:'Ambient',sfx:'Sound effects',performance:'Performance',voice:'Voice'};
const KEY='raplab-audio-v1';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const level=(v,fallback=1)=>Number.isFinite(v)?clamp(v,0,1):fallback;
export class AudioEngine{
  constructor({contextFactory,storage,fetcher}={}){
    this.contextFactory=contextFactory??(()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)());
    this.storage=storage??(()=>{try{return globalThis.localStorage;}catch{return null;}})();
    this.fetcher=fetcher??((...args)=>fetch(...args));
    let saved={};try{saved=JSON.parse(this.storage?.getItem(KEY)??'{}')??{};}catch{}
    // Migrate the previous global sound switch once.
    try{if(!this.storage?.getItem(KEY))saved.muted=JSON.parse(this.storage?.getItem('raplab-sound-v1')??'{}').on===false;}catch{}
    this.prefs={master:level(saved.master,.8),muted:!!saved.muted,latencyMs:clamp(Number(saved.latencyMs)||0,-500,500),
      channels:Object.fromEntries(Object.keys(CHANNELS).map(k=>[k,level(saved.channels?.[k],k==='music'?.45:1)]))};
    this.ctx=null;this.tracks=new Set();this.buffers=new Map();this.pending=new Map();this.revisions=new Map();this.channelRevisions=new Map();this.musicFocus=new Set();this.exclusive=0;this.generation=0;this.lastError=null;this.away=false;
  }
  settings(){return {...this.prefs,channels:{...this.prefs.channels}};}
  set(change){
    if('master' in change)this.prefs.master=level(change.master,this.prefs.master);
    if('muted' in change)this.prefs.muted=!!change.muted;
    if(Number.isFinite(change.latencyMs))this.prefs.latencyMs=clamp(change.latencyMs,-500,500);
    for(const k of Object.keys(CHANNELS))if(k in (change.channels??{}))this.prefs.channels[k]=level(change.channels[k],this.prefs.channels[k]);
    try{this.storage?.setItem(KEY,JSON.stringify(this.prefs));}catch{}
    if(this.ctx){this.master.gain.setTargetAtTime(this.prefs.muted?0:this.prefs.master,this.ctx.currentTime,.015);
      for(const k of Object.keys(CHANNELS))this.buses[k].gain.setTargetAtTime(k==='music'&&this.musicFocus.size?0:this.prefs.channels[k],this.ctx.currentTime,.015);}
    return this.settings();
  }
  context(){
    if(this.ctx)return this.ctx;
    const ctx=this.contextFactory();this.ctx=ctx;this.master=ctx.createGain();this.master.gain.value=this.prefs.muted?0:this.prefs.master;this.master.connect(ctx.destination);
    this.buses=Object.fromEntries(Object.keys(CHANNELS).map(k=>{const g=ctx.createGain();g.gain.value=k==='music'&&this.musicFocus.size?0:this.prefs.channels[k];g.connect(this.master);return [k,g];}));
    return ctx;
  }
  async unlock(){try{const ctx=this.context();if(!this.away&&ctx.state!=='running'&&ctx.state!=='closed')await ctx.resume();return ctx.state!=='closed';}catch(e){this.lastError=e;return false;}}
  // Leaving the page (another app, the home screen, another tab) freezes everything, its clock included, so nothing plays on
  // in the background and a beat carries on from the same place. Phones keep web audio running unless they're told not to.
  async leave(){this.away=true;try{if(this.ctx&&this.ctx.state!=='closed')await this.ctx.suspend?.();}catch(e){this.lastError=e;}}
  // iOS can refuse this until the next tap; the tap listener below tries again.
  async back(){if(!this.away)return;this.away=false;try{if(this.ctx&&this.ctx.state!=='closed')await this.ctx.resume();}catch(e){this.lastError=e;}}
  bus(channel){this.context();if(!this.buses[channel])throw new Error(`Unknown audio channel: ${channel}`);return this.buses[channel];}
  // Temporary activity focus never changes saved volume preferences. Concurrent owners keep
  // music silent until the final owner returns to its environment.
  focusMusic({fade=.25}={}){
    const ctx=this.context(),token={},param=this.bus('music').gain,t=ctx.currentTime;this.musicFocus.add(token);
    const ramp=(value,seconds)=>{param.cancelScheduledValues(ctx.currentTime);param.setValueAtTime(param.value,ctx.currentTime);param.linearRampToValueAtTime(value,ctx.currentTime+seconds);};
    ramp(0,fade);let released=false;
    return {readyAt:t+fade,release:()=>{if(released)return;released=true;this.musicFocus.delete(token);
      if(!this.musicFocus.size&&this.ctx===ctx)ramp(this.prefs.channels.music,.35);}};
  }
  // Timestamp from the output device, with a fallback for browsers without getOutputTimestamp.
  clock(timestamp=globalThis.performance?.now()??0){
    const ctx=this.context(),now=globalThis.performance?.now()??timestamp,out=ctx.getOutputTimestamp?.();
    return out?.performanceTime>0&&out.contextTime>0?out.contextTime+(timestamp-out.performanceTime)/1000
      :ctx.currentTime-(ctx.outputLatency||ctx.baseLatency||0)-(now-timestamp)/1000;
  }
  async load(file){
    if(this.buffers.has(file)){const b=this.buffers.get(file);this.buffers.delete(file);this.buffers.set(file,b);return b;}
    if(this.pending.has(file))return this.pending.get(file);
    const generation=this.generation,ctx=this.context();
    const promise=(async()=>{const response=await this.fetcher(file);if(!response.ok)throw new Error(`Audio file unavailable (${response.status}): ${file}`);
      if(generation!==this.generation)throw new Error('Audio load cancelled.');
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());if(generation!==this.generation)throw new Error('Audio load cancelled.');this.buffers.set(file,buffer);
      while(this.buffers.size>8)this.buffers.delete(this.buffers.keys().next().value);return buffer;})();
    this.pending.set(file,promise);try{return await promise;}finally{this.pending.delete(file);}
  }
  async play(file,{channel='music',scope='global',when,delay=.02,offset=0,duration,loop=false,loopStart=0,loopEnd,volume=1,fadeIn=0,crossfade=0,onended}={}){
    const exclusive=channel==='instrumentals'?++this.exclusive:null,rev=this.revisions.get(scope)??0;this.revisions.set(scope,rev);
    // An instrumental is always exclusive, including pending loads and paused tracks.
    if(exclusive!==null)this.stopChannel(channel);
    const channelRev=this.channelRevisions.get(channel)??0;
    try{
      if(!await this.unlock())throw new Error('Audio is unavailable in this browser.');
      const buffer=await this.load(file);
      if((this.revisions.get(scope)??0)!==rev||(this.channelRevisions.get(channel)??0)!==channelRev||(exclusive!==null&&exclusive!==this.exclusive))return null;
      const ctx=this.ctx,start=clamp(loopStart,0,buffer.duration),end=clamp(loopEnd??buffer.duration,start,buffer.duration);
      if(!(end>start)||offset<0||offset>=buffer.duration||!Number.isFinite(offset)||!Number.isFinite(start)||!Number.isFinite(end)
        ||(duration!=null&&(!Number.isFinite(duration)||duration<=0)))throw new Error(`Invalid audio timing: ${file}`);
      if(crossfade&&exclusive===null){this.stopChannel(channel,crossfade);fadeIn=crossfade;}
      const gain=ctx.createGain();gain.connect(this.bus(channel));gain.gain.value=level(volume);
      const engine=this;let source=null,started=0,elapsed=0,status='paused',ended=false;
      const track={file,channel,scope,gain,get state(){return status;},get startAt(){return started;},
        elapsed(audible=false,timestamp){return elapsed+(['playing','stopping'].includes(status)?((audible?engine.clock(timestamp):ctx.currentTime)-started):0);},
        position(){const p=offset+Math.max(0,track.elapsed());return loop&&p>=end?start+(p-start)%(end-start):Math.min(buffer.duration,p);},
        pause(){if(status!=='playing')return;elapsed=Math.max(0,track.elapsed());status='paused';detach();},
        resume(){if(status!=='paused'||ended)return;begin(ctx.currentTime+.02);},
        restart(){if(ended)return;detach();elapsed=0;status='paused';begin(ctx.currentTime+.02);},
        fade(value,seconds=.2){const t=ctx.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(level(value),t+Math.max(0,seconds));},
        stop(seconds=0){if(ended||(status==='stopping'&&seconds>0))return;if(seconds>0&&source&&status==='playing'){track.fade(0,seconds);status='stopping';source.stop(ctx.currentTime+seconds);}else finish();}
      };
      function detach(){if(!source)return;source.onended=null;try{source.stop();source.disconnect();}catch{}source=null;}
      function finish(){if(ended)return;elapsed=Math.max(0,track.elapsed());ended=true;status='stopped';detach();gain.disconnect();engine.tracks.delete(track);onended?.();}
      function begin(at){
        let p=offset+elapsed;if(loop&&p>=end)p=start+(p-start)%(end-start);
        if((!loop&&p>=buffer.duration)||(duration!=null&&elapsed>=duration)){finish();return;}
        source=ctx.createBufferSource();source.buffer=buffer;source.loop=loop;source.loopStart=start;source.loopEnd=end;source.connect(gain);
        started=Math.max(ctx.currentTime,at);status='playing';source.onended=finish;source.start(started,p);
        if(duration!=null)source.stop(started+Math.max(0,duration-elapsed));
      }
      this.tracks.add(track);if(fadeIn>0){gain.gain.setValueAtTime(0,when??ctx.currentTime);gain.gain.linearRampToValueAtTime(level(volume),(when??ctx.currentTime)+fadeIn);}
      begin(when??ctx.currentTime+delay);this.lastError=null;return track;
    }catch(e){this.lastError=e;return null;}
  }
  // Keep the existing procedural sounds and minigames on the same graph. Track every node so a
  // scene exit cancels future scheduled notes as well as disconnecting the final output.
  synth(channel,factory,{scope='global',exclusive=channel==='instrumentals'}={}){
    const ctx=this.context();if(exclusive){this.exclusive++;this.stopChannel(channel);}
    const output=ctx.createGain();output.connect(this.bus(channel));const nodes=[],sources=[];let timer,stopped=false,result;
    const proxy=new Proxy(ctx,{get(target,key){const value=Reflect.get(target,key,target);if(typeof value!=='function')return value;
      return (...args)=>{const n=value.apply(target,args);if(String(key).startsWith('create')&&n?.disconnect){nodes.push(n);if(n.start&&n.stop)sources.push(n);}return n;};}});
    const handle={channel,scope,stop:()=>{if(stopped)return;stopped=true;clearTimeout(timer);result?.stop?.();for(const n of sources)try{n.stop();}catch{}for(const n of nodes)try{n.disconnect();}catch{}output.disconnect();this.tracks.delete(handle);}};
    this.tracks.add(handle);try{result=factory(proxy,output)??{};Object.assign(handle,{length:result.length,root:result.root});
      // Measured on the audio clock, which stands still while the player is away.
      if(Number.isFinite(result.length)){const end=ctx.currentTime+result.length+.5,check=()=>{const left=end-ctx.currentTime;if(left>.05&&ctx.state!=='running'||left>.5)timer=setTimeout(check,Math.max(250,left*1000));else handle.stop();};timer=setTimeout(check,(result.length+.5)*1000);}return handle;
    }catch(e){handle.stop();throw e;}
  }
  stopChannel(channel,fade=0){this.channelRevisions.set(channel,(this.channelRevisions.get(channel)??0)+1);for(const t of [...this.tracks])if(t.channel===channel)t.stop(fade);}
  stopScene(scope,fade=0){this.revisions.set(scope,(this.revisions.get(scope)??0)+1);for(const t of [...this.tracks])if(t.scope===scope)t.stop(fade);}
  cancelInstrumentals(){this.exclusive++;this.stopChannel('instrumentals');}
  dispose(){this.generation++;this.exclusive++;for(const scope of this.revisions.keys())this.stopScene(scope);for(const t of [...this.tracks])t.stop();this.musicFocus.clear();this.buffers.clear();const ctx=this.ctx;this.ctx=null;return ctx?.close();}
}
export const audioEngine=new AudioEngine();
export function followPage(engine,page=globalThis.document,win=globalThis){
  const follow=()=>void(page.hidden?engine.leave():engine.back());page.addEventListener('visibilitychange',follow);
  win.addEventListener('pagehide',()=>void engine.leave());win.addEventListener('pageshow',follow);follow();
}
if(typeof addEventListener==='function'&&typeof document!=='undefined'){
  followPage(audioEngine);
  // Every tap, not only the first: after a call or another app, iOS leaves the sound off until one.
  for(const ev of ['pointerdown','pointerup','keydown'])addEventListener(ev,()=>{if(audioEngine.ctx?.state!=='running')void audioEngine.unlock();},{capture:true});
}
