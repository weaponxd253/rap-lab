// Placeholder boom-bap beat made with Web Audio, so the prototype needs no audio files.
// Song time 0 is the first count-in click at `startAt` (AudioContext seconds).
export function scheduleBeat(ctx,{bpm,countInBeats,bars},startAt){
  const out=ctx.createGain(),spb=60/bpm,noise=noiseBuffer(ctx);out.connect(ctx.destination);
  for(let i=0;i<countInBeats;i++)click(ctx,out,startAt+i*spb,i===0?1500:1000);
  const loopStart=startAt+countInBeats*spb,bass=[55,55,65.41,49];
  for(let bar=0;bar<=bars;bar++){
    const barT=loopStart+bar*4*spb;
    for(let e=0;e<8;e++){
      const t=barT+e*spb/2;
      hat(ctx,out,noise,t,e%2?.12:.2);
      if(e===0||e===5)kick(ctx,out,t);
      if(e===2||e===6)snare(ctx,out,noise,t);
    }
    bassNote(ctx,out,barT,bass[bar%4],spb*1.5);bassNote(ctx,out,barT+2.5*spb,bass[bar%4],spb);
  }
  const outro=loopStart+bars*4*spb;
  out.gain.setValueAtTime(.8,startAt);out.gain.setValueAtTime(.8,outro);out.gain.linearRampToValueAtTime(0,outro+4*spb);
  return ()=>{try{out.disconnect();}catch{}};
}
function noiseBuffer(ctx){const b=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
function envelope(ctx,out,t,peak,decay){const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+decay);g.connect(out);return g;}
function kick(ctx,out,t){const o=ctx.createOscillator();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);o.connect(envelope(ctx,out,t,1,.38));o.start(t);o.stop(t+.4);}
function snare(ctx,out,noise,t){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=noise;f.type='highpass';f.frequency.value=1300;n.connect(f).connect(envelope(ctx,out,t,.55,.2));n.start(t);n.stop(t+.22);
  const o=ctx.createOscillator();o.type='triangle';o.frequency.value=185;o.connect(envelope(ctx,out,t,.3,.1));o.start(t);o.stop(t+.12);
}
function hat(ctx,out,noise,t,level){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=noise;f.type='highpass';f.frequency.value=7500;n.connect(f).connect(envelope(ctx,out,t,level,.05));n.start(t,Math.random()*.4);n.stop(t+.06);}
function click(ctx,out,t,freq){const o=ctx.createOscillator();o.type='square';o.frequency.value=freq;o.connect(envelope(ctx,out,t,.18,.05));o.start(t);o.stop(t+.06);}
function bassNote(ctx,out,t,freq,length){const o=ctx.createOscillator(),f=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=freq;f.type='lowpass';f.frequency.value=320;o.connect(f).connect(envelope(ctx,out,t,.32,length));o.start(t);o.stop(t+length+.02);}
