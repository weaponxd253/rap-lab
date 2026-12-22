// Small DOM and formatting helpers shared by the game's screens.
export const $=id=>document.getElementById(id);
export function el(tag,props={},...kids){
  const n=document.createElement(tag);
  for(const [k,v] of Object.entries(props)){
    if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k==='style'&&typeof v==='object')Object.assign(n.style,v);
    else if(k.startsWith('on'))n[k]=v;else if(k==='disabled'||k==='hidden')n[k]=!!v;else if(v!=null&&v!==false)n.setAttribute(k,v===true?'':v);
  }
  n.append(...kids.flat().filter(k=>k!=null&&k!==false));return n;
}
export const fmt=n=>{const a=Math.abs(n);return a>=1e9?(n/1e9).toFixed(1)+'B':a>=1e6?(n/1e6).toFixed(1)+'M':a>=1e5?Math.round(n/1e3)+'K':a>=1e3?(n/1e3).toFixed(1)+'K':String(Math.round(n));};
export const money=n=>(n<0?'−$':'$')+(Math.abs(n)<1e4?Math.round(Math.abs(n)).toLocaleString('en-US'):fmt(Math.abs(n)));
export const signed=(n,f=x=>String(Math.round(x)))=>(n>=0?'+':'−')+f(Math.abs(n));
export const artistName=b=>b.name.trim()||'THE UNKNOWN';
export const cap=s=>s[0].toUpperCase()+s.slice(1);
let toastTimer;
export function toast(text,ms=2800){const t=$('toast');t.textContent=text;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),ms);}
export const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Fade the whole window to black, run the change, then fade back in.
export async function fadeThrough(change,hold=0){
  const f=$('fade');
  if(reducedMotion()){await change();return;}
  f.classList.add('on');await wait(450);
  await change();await wait(hold);
  f.classList.remove('on');await wait(450);
}
// CSS for a look's portrait strip and sprite sheet.
export const EXPRESSION_X={neutral:'0%',pleased:'50%',skeptical:'100%'};
// touch
