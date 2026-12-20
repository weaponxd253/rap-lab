import {audioEngine} from './audio-engine.js';
import {freestyleInstrumentals,timeFreestyleRound} from './freestyle-instrumentals.js';
import {roundLength} from './freestyle.js';
let nextScope=0;

// One reusable activity transport on the existing engine. Scene shutdown invalidates pending
// work; a late load can never restart an activity or release another activity's music focus.
export class FreestyleAudio{
  constructor({engine=audioEngine,library=freestyleInstrumentals}={}){
    this.engine=engine;this.library=library;this.scope=`freestyle-instrumental-${++nextScope}`;this.request=0;this.focus=null;this.playback=null;
  }
  async start(round,{context='underground',id,battleKey,flow,onSelect}={}){
    this.stopRound();const request=this.request;this.error=null;
    const current=()=>request===this.request;
    try{
      if(!await this.engine.unlock())throw new Error('Audio is unavailable in this browser.');
      if(!current())return null;
      this.focus??=this.engine.focusMusic();
      this.engine.cancelInstrumentals();
      await this.library.load();if(!current())return null;
      const exclude=[];
      for(let i=0;i<this.library.rows.length;i++){
        const beat=this.library.choose({context,id,battleKey,exclude});if(!beat)break;
        exclude.push(beat.id);
        const timed=timeFreestyleRound(round,beat,{flow:flow??beat.flow??'normal'});
        const when=Math.max(this.engine.context().currentTime+.15,this.focus.readyAt+.02);
        const playback=await this.engine.play(`assets/${beat.file}`,{channel:'instrumentals',scope:this.scope,when,
          loop:true,loopStart:beat.loopStartSeconds,loopEnd:beat.loopEndSeconds??undefined,duration:roundLength(timed)+.3,volume:.7});
        if(!current()){playback?.stop();return null;}
        if(!playback)continue;
        this.playback=playback;this.library.remember(beat,battleKey);onSelect?.(beat);
        return {round:timed,playback,instrumental:beat};
      }
      throw new Error('The freestyle instrumentals are unavailable. Tap to retry or leave the activity.');
    }catch(e){if(current()){this.error=e;this.engine.stopScene(this.scope);this.playback=null;this.focus?.release();this.focus=null;}return null;}
  }
  stopRound(fade=0){this.request++;this.engine.stopScene(this.scope,fade);this.playback=null;}
  dispose(){this.stopRound();this.focus?.release();this.focus=null;}
}
