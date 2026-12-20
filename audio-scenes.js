import {audioEngine} from './audio-engine.js';
let scene=null,requested=false,revision=0;
async function startMenu(){
  if(scene!=='menu'||requested||audioEngine.ctx?.state!=='running')return;
  requested=true;const request=revision;
  const track=await audioEngine.play('assets/audio/soundtrack/menu-music.mp3',{channel:'music',scope:'menu',loop:true,fadeIn:.6});
  if(!track&&request===revision)requested=false;
}
export function setAudioScene(next){
  if(scene===next)return;
  if(scene==='menu')audioEngine.stopScene('menu',.3);
  scene=next;requested=false;revision++;if(next==='menu')void startMenu();
}
if(typeof addEventListener==='function')for(const ev of ['pointerdown','keydown'])addEventListener(ev,()=>{void audioEngine.unlock().then(startMenu);});
