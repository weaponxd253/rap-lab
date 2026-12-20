// Placeholder boom-bap beat made with Web Audio, so the prototype needs no audio files.
// Song time 0 is the first count-in click at `startAt` (AudioContext seconds).
export function scheduleBeat(ctx,{bpm,countInBeats,bars},startAt,output=ctx.destination){
  const out=ctx.createGain(),spb=60/bpm,noise=noiseBuffer(ctx);out.connect(output);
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

// ---------- beat previews ----------
// A short loop for a beat in the Beat Library, built from its style and seeded by its id, so the same beat always sounds the same.
// Everything is synthesised here: original by construction, no samples. Returns a function that stops it.
export const PREVIEW_STYLES=['boombap','soul','trap','melodic','pop','drill','experimental'];
// Minor-key progressions in semitones from the root, and which chords are major.
const PROGRESSIONS=[[0,8,3,10],[0,5,8,7],[0,3,8,10],[0,10,8,7],[0,8,10,7],[0,-2,-4,-5]];
export function patternFor(beat){
  const r=rng(String(beat.id)),style=PREVIEW_STYLES.includes(beat.style)?beat.style:'boombap';
  const steps=style==='experimental'?[14,18,20][Math.floor(r()*3)]:16;
  const pick=a=>a[Math.floor(r()*a.length)];
  const kicks={boombap:[[0,7,10],[0,3,10],[0,6,9]],soul:[[0,7,10],[0,10,11]],trap:[[0,11],[0,6,11],[0,3,10]],melodic:[[0,11],[0,7,10]],
    pop:[[0,4,8,12],[0,6,8,14]],drill:[[0,3,10],[0,11,13]],experimental:[[0,5,9],[0,3,7,13],[1,8,11]]}[style];
  const snares={boombap:[4,12],soul:[4,12],trap:[8],melodic:[8],pop:[4,12],drill:[6,14],experimental:[Math.floor(steps*.3),Math.floor(steps*.75)]}[style];
  return {style,steps,bpm:beat.bpm??90,root:41.2*2**(Math.floor(r()*7)/12),prog:pick(PROGRESSIONS),kick:pick(kicks),snare:snares,
    swing:style==='boombap'||style==='soul'?.08+r()*.06:0,rolls:style==='trap'||style==='drill'?[Math.floor(r()*4)*4+2,13]:[],
    hatEvery:style==='trap'||style==='melodic'?1:style==='drill'?3:2,melody:Array.from({length:8},()=>pick([0,3,5,7,10,12,15])),
    glitch:style==='experimental'?Array.from({length:4},()=>Math.floor(r()*steps)):[],bright:style==='pop'?1:style==='melodic'?.6:.3};
}
// buses: optional {drums, bass, keys} nodes to route each part through (the mixing console); otherwise all go to one output.
export function previewBeat(ctx,beat,startAt=ctx.currentTime+.05,{bars,volume=.7,buses=null,output=ctx.destination}={}){
  const p=patternFor(beat),master=ctx.createGain(),noise=noiseBuffer(ctx);master.connect(buses?.master??output);
  const out=master,D=buses?.drums??out,BS=buses?.bass??out,K=buses?.keys??out;
  // Fast styles count a bar as four beats of 16th steps at their BPM, the half-time feel.
  const spb=60/p.bpm,step=spb*4/16,barLength=step*p.steps;bars??=p.bpm>115?8:4;
  for(let bar=0;bar<bars;bar++){
    const t0=startAt+bar*barLength,chord=p.prog[bar%4],root=p.root*2**(chord/12);
    for(let i=0;i<p.steps;i++){
      const t=t0+i*step+(i%2?p.swing*step*2:0);
      if(p.kick.includes(i))p.style==='trap'||p.style==='drill'||p.style==='melodic'?eightOhEight(ctx,BS,t,root,step*(p.style==='drill'?3:5),p.style==='drill'&&i>0):kick(ctx,D,t);
      if(p.snare.includes(i))p.style==='trap'||p.style==='melodic'||p.style==='pop'?clap(ctx,D,noise,t):snare(ctx,D,noise,t);
      if(i%p.hatEvery===0)hat(ctx,D,noise,t,i%4===0?.16:.09);
      if(p.rolls.includes(i)&&bar%2===1)for(let k=1;k<3;k++)hat(ctx,D,noise,t+k*step/3,.07);
      if(p.glitch.includes(i))glitch(ctx,D,noise,t,step);
    }
    if(p.style==='boombap'||p.style==='soul'||p.style==='pop'){bassNote(ctx,BS,t0,root,step*6);bassNote(ctx,BS,t0+step*10,root,step*4);}
    if(p.style==='soul')for(const k of [0,6,10])chordStab(ctx,K,t0+k*step,root*4,step*3,'triangle',.07);
    else if(p.style==='boombap'&&bar%2===0)chordStab(ctx,K,t0,root*4,step*6,'triangle',.05);
    else if(p.style==='pop')for(let k=0;k<p.steps;k+=4)chordStab(ctx,K,t0+(k+2)*step,root*4,step*1.5,'square',.035);
    else if(p.style==='melodic'){pad(ctx,K,t0,root*4,barLength);bell(ctx,K,t0,root*8,p.melody,step*2);}
    else if(p.style==='drill'&&bar%2===0)chordStab(ctx,K,t0,root*4,barLength*.9,'sine',.06);
    else if(p.style==='experimental')bell(ctx,K,t0,root*(4+bar%3),p.melody.slice(0,4+bar%4),step*3,.05);
  }
  const end=startAt+bars*barLength;
  out.gain.setValueAtTime(volume,startAt);out.gain.setValueAtTime(volume,end-.05);out.gain.linearRampToValueAtTime(0,end+.4);
  return {root:p.root,stop:()=>{try{out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setValueAtTime(out.gain.value,ctx.currentTime);out.gain.linearRampToValueAtTime(0,ctx.currentTime+.08);setTimeout(()=>{try{out.disconnect();}catch{}},150);}catch{}},length:end+.4-startAt};
}
function rng(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return ()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function eightOhEight(ctx,out,t,freq,length,slide){
  const o=ctx.createOscillator(),f=freq<45?freq*2:freq;o.type='sine';
  o.frequency.setValueAtTime(slide?f*1.5:f*2.2,t);o.frequency.exponentialRampToValueAtTime(f,t+(slide?.12:.05));
  o.connect(envelope(ctx,out,t,.9,length));o.start(t);o.stop(t+length+.05);
}
function clap(ctx,out,noise,t){for(const d of [0,.012,.024]){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=noise;f.type='bandpass';f.frequency.value=1500;n.connect(f).connect(envelope(ctx,out,t+d,.45,.14));n.start(t+d);n.stop(t+d+.16);}}
function chordStab(ctx,out,t,freq,length,type,level){for(const s of [0,3,7]){const o=ctx.createOscillator(),f=ctx.createBiquadFilter();o.type=type;o.frequency.value=freq*2**(s/12);f.type='lowpass';f.frequency.value=1800;o.connect(f).connect(envelope(ctx,out,t,level,length));o.start(t);o.stop(t+length+.02);}}
function pad(ctx,out,t,freq,length){
  for(const [s,d] of [[0,-6],[3,5],[7,-3],[12,4]]){
    const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=freq*2**(s/12);o.detune.value=d;
    f.type='lowpass';f.frequency.value=900;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.025,t+length*.3);g.gain.linearRampToValueAtTime(.0001,t+length);
    o.connect(f).connect(g).connect(out);o.start(t);o.stop(t+length+.02);
  }
}
function bell(ctx,out,t,freq,notes,gap,level=.06){notes.forEach((s,i)=>{const o=ctx.createOscillator();o.type='sine';o.frequency.value=freq*2**(s/12);o.connect(envelope(ctx,out,t+i*gap,level,gap*1.6));o.start(t+i*gap);o.stop(t+i*gap+gap*1.7);});}
function glitch(ctx,out,noise,t,step){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=noise;f.type='bandpass';f.frequency.value=400+Math.floor(t*997)%3000;f.Q.value=8;n.connect(f).connect(envelope(ctx,out,t,.4,step*.8));n.start(t);n.stop(t+step);}

// A guide vocal for the mixing console: a short, voice-like blip on each word of a chart (takes.js notes, in seconds).
// Not singing, just enough that the vocal fader has something to move.
export function guideVocal(ctx,out,notes,startAt,{root=110,spb=.65}={}){
  const r=rng(notes.map(n=>n.word).join(' '));
  for(const n of notes){
    const t=startAt+n.time,len=n.end?n.end-n.time:Math.min(.22,spb*.45),f=root*2**([0,3,5,7,10][Math.floor(r()*5)]/12)*(n.kind==='emph'||n.kind==='punch'?1.12:1);
    const o=ctx.createOscillator(),bp=ctx.createBiquadFilter(),bp2=ctx.createBiquadFilter(),g=ctx.createGain();
    o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*.94,t+len);
    bp.type='bandpass';bp.frequency.value=700+r()*500;bp.Q.value=4;bp2.type='bandpass';bp2.frequency.value=1800+r()*700;bp2.Q.value=6;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.32,t+.015);g.gain.setValueAtTime(.32,t+len*.7);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(bp).connect(g);o.connect(bp2).connect(g);g.connect(out);o.start(t);o.stop(t+len+.03);
  }
}
