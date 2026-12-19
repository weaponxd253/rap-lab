// Sound and display settings (docs/career-mode.md section 16I): sound effects, the room tone, larger text
// and reduced motion. Saved in localStorage, so they hold across careers. Applied to <html> as classes.
import {el} from './ui.js';
import * as Snd from './sound.js';

const KEY='raplab-display-v1';
const read=()=>{try{return {bigText:false,motion:'system',...JSON.parse(localStorage.getItem(KEY)??'{}')};}catch{return {bigText:false,motion:'system'};}};
let prefs=read();
export const settings=()=>({...prefs});
// Reduced motion: follow the system setting, or always on.
export const reduceMotion=()=>prefs.motion==='reduce'||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
export function apply(){
  const r=document.documentElement;
  r.classList.toggle('big-text',!!prefs.bigText);
  r.classList.toggle('reduce-motion',prefs.motion==='reduce');
}
export function set(change){prefs={...prefs,...change};try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}apply();return settings();}

// The settings dialog: one switch per setting, each saved as you flip it.
export function open(){
  let d=document.getElementById('settings');
  if(!d){d=el('dialog',{class:'modal settings',id:'settings','aria-label':'Settings'});document.body.append(d);}
  const sw=(label,detail,on,flip)=>el('label',{class:'setting'},
    el('input',{type:'checkbox',checked:on,onchange:e=>{flip(e.target.checked);if(e.target.checked&&label==='Sound effects')Snd.play('tick');}}),
    el('span',{},el('strong',{text:label}),el('small',{text:detail})));
  const s=Snd.settings(),p=settings();
  d.replaceChildren(el('div',{class:'modal-head'},el('h2',{text:'Settings'}),el('button',{class:'ghost-button',type:'button',text:'Close',onclick:()=>d.close()})),
    el('div',{class:'settings-list'},
      sw('Sound effects','The phone, a pager, the modem and page turns. Made in the browser, no downloads.',s.on,v=>Snd.set({on:v})),
      sw('Room tone','A quiet hum while you\'re in the apartment.',s.room,v=>Snd.set({room:v})),
      sw('Larger text','No text under 14px in the game\'s panels and reports.',p.bigText,v=>set({bigText:v})),
      sw('Reduce motion','No sliding, turning or fading. Your system setting is always respected too.',p.motion==='reduce',v=>set({motion:v?'reduce':'system'}))));
  d.showModal();
}
