import {audioEngine} from './audio-engine.js';
import {previewBeat} from './beat.js';

// Old saves and generated offers retain their procedural beat. File-backed beats always report
// a failed file honestly; a different synthesized production must never silently replace one.
export async function playInstrumental(beat,{scope='beat-preview',preview=false,duration,delay=.05,onended}={}){
  if(!await audioEngine.unlock())return null;
  if(beat.file)return audioEngine.play(`assets/${beat.file}`,{channel:'instrumentals',scope,
    offset:preview?(beat.previewStartSeconds??0):0,duration:preview?(beat.previewDurationSeconds??20):duration,
    loop:!preview,loopStart:beat.loopStartSeconds??0,loopEnd:beat.loopEndSeconds??undefined,
    volume:preview?.7:.55,fadeIn:preview?.04:0,delay,onended});
  const ctx=audioEngine.context(),startAt=ctx.currentTime+delay;
  const bars=duration?Math.ceil(duration*beat.bpm/240):undefined;
  const handle=audioEngine.synth('instrumentals',(a,out)=>previewBeat(a,beat,startAt,{bars,output:out}),{scope});
  return {...handle,startAt,elapsed:(audible=false)=>((audible?audioEngine.clock():ctx.currentTime)-startAt),state:'playing'};
}
