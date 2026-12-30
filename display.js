// Sound and display settings (docs/career-mode.md section 16I): sound effects, the room tone, larger text
// and reduced motion. Saved in localStorage, so they hold across careers. Applied to <html> as classes.
import {el} from './ui.js';
import * as Snd from './sound.js';
import {audioEngine,CHANNELS} from './audio-engine.js';
import {setClean} from './dialogue.js';

const KEY='raplab-display-v1';
const read=()=>{try{return {bigText:false,motion:'system',outlines:false,planner:true,...JSON.parse(localStorage.getItem(KEY)??'{}')};}catch{return {bigText:false,motion:'system'};}};
let prefs=read();
export const settings=()=>({...prefs});
// Reduced motion: follow the system setting, or always on.
export const reduceMotion=()=>prefs.motion==='reduce'||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
export function apply(){
  const r=document.documentElement;
  r.classList.toggle('big-text',!!prefs.bigText);
  r.classList.toggle('reduce-motion',prefs.motion==='reduce');
  setClean(prefs.clean);
}
export function set(change){prefs={...prefs,...change};try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}apply();return settings();}

// The settings dialog: one switch per setting, each saved as you flip it.
export function open(){
  let d=document.getElementById('settings');
  if(!d){d=el('dialog',{class:'modal settings',id:'settings','aria-label':'Settings'});document.body.append(d);}
  const sw=(label,detail,on,flip)=>el('label',{class:'setting'},
    el('input',{type:'checkbox',checked:on,onchange:e=>{flip(e.target.checked);if(e.target.checked&&label==='Sound effects')Snd.play('tick');}}),
    el('span',{},el('strong',{text:label}),el('small',{text:detail})));
  const s=Snd.settings(),p=settings(),audio=audioEngine.settings();
  const slider=(label,value,min,max,step,change,format=v=>`${Math.round(v*100)}%`)=>{
    const output=el('output',{text:format(value)});
    return el('label',{class:'audio-setting'},el('span',{},el('strong',{text:label}),output),
      el('input',{type:'range',min,max,step,value,'aria-label':label,oninput:e=>{const v=Number(e.target.value);change(v);output.textContent=format(v);}}));
  };
  const calibration=el('p',{class:'muted',text:'Tap with the clicks to measure your input delay. Positive values compensate for late input.'});
  let calibrator=null,taps=[],start=0,tapping=false;
  const tap=el('button',{type:'button',class:'ghost-button',text:'Start latency calibration',onclick:async()=>{
    if(tapping){const seconds=audioEngine.clock()-start,index=Math.round(seconds/.5);
      if(index<2||index>=12||taps.some(t=>t.index===index))return;
      taps.push({index,ms:(seconds-index*.5)*1000});calibration.textContent=`${taps.length} taps collected. Keep tapping with the clicks.`;return;}
    if(!await audioEngine.unlock()){calibration.textContent='Audio is unavailable in this browser.';return;}
    taps=[];start=audioEngine.context().currentTime+.6;tapping=true;tap.textContent='Tap on each click';calibration.textContent='Listen to two clicks, then tap with each click.';
    calibrator=audioEngine.synth('sfx',(ctx,out)=>{for(let i=0;i<12;i++){const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.5;
      o.frequency.value=i%4===0?1200:800;g.gain.setValueAtTime(.15,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);o.connect(g).connect(out);o.start(t);o.stop(t+.07);}return {length:7};},{scope:'calibration'});
    clearTimeout(d._calTimer);d._calTimer=setTimeout(()=>{tapping=false;tap.textContent='Start latency calibration';calibrator?.stop();
      if(taps.length<4){calibration.textContent='At least four taps are needed. Try again or adjust the slider.';return;}
      const sorted=taps.map(t=>t.ms).sort((a,b)=>a-b),median=Math.round(sorted[Math.floor(sorted.length/2)]);
      audioEngine.set({latencyMs:median});const input=d.querySelector('input[aria-label="Input latency"]');input.value=String(median);input.dispatchEvent(new Event('input'));
      calibration.textContent=`Saved ${median} ms input compensation from ${taps.length} taps.`;},6800);
  }});
  d.onclose=()=>{clearTimeout(d._calTimer);audioEngine.stopScene('calibration');};
  d.replaceChildren(el('div',{class:'modal-head'},el('h2',{text:'Settings'}),el('button',{class:'ghost-button',type:'button',text:'Close',onclick:()=>d.close()})),
    el('div',{class:'settings-list'},
      sw('Mute all audio','Music, beats, ambience, effects, performances and voice.',audio.muted,v=>audioEngine.set({muted:v})),
      slider('Master volume',audio.master,0,1,.01,v=>audioEngine.set({master:v})),
      ...Object.entries(CHANNELS).map(([id,label])=>slider(label,audio.channels[id],0,1,.01,v=>audioEngine.set({channels:{[id]:v}}))),
      slider('Input latency',audio.latencyMs,-500,500,1,v=>audioEngine.set({latencyMs:v}),v=>`${v} ms`),
      tap,calibration,
      sw('Room tone','A quiet hum while you\'re in the apartment.',s.room,v=>Snd.set({room:v})),
      sw('Outline what you can use','A thin line around every object in the apartment you can click.',!!p.outlines,v=>set({outlines:v})),
      sw('Strong language','People swear now and then, when they would. Off, they find another way to say it.',!p.clean,v=>set({clean:!v})),
      sw('Larger text','No text under 14px in the game\'s panels and reports.',p.bigText,v=>set({bigText:v})),
      sw('Reduce motion','No sliding, turning or fading. Your system setting is always respected too.',p.motion==='reduce',v=>set({motion:v?'reduce':'system'}))));
  d.showModal();
}
