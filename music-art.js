import {el} from './ui.js';
import {MUSIC_ART,REGIONAL_MARKETS} from './music-data.js';
export function musicArt(kind,index,{label='',className=''}={}){
  const [file,cols,rows]=MUSIC_ART[kind];
  return el('span',{class:`music-art ${className}`,role:label?'img':null,'aria-label':label||null,'aria-hidden':label?null:'true',style:{backgroundImage:`url("assets/music-history/${file}.png")`,backgroundSize:`${cols*100}% ${rows*100}%`,backgroundPosition:`${index%cols/(cols-1)*100}% ${Math.floor(index/cols)/(rows-1)*100}%`}});
}
export function cityIllustration(id,{className=''}={}){
  const r=REGIONAL_MARKETS.find(r=>r.id===id||r.name===id);if(!r)return null;const i=r.art%6;
  return el('span',{class:`music-city-art ${className}`,role:'img','aria-label':r.name,style:{backgroundImage:`url("assets/music-history/cities-${r.art<6?'a':'b'}.png")`,backgroundSize:'300% 200%',backgroundPosition:`${i%3*50}% ${Math.floor(i/3)*100}%`}});
}
// Crop an atlas cell to its drawn border, then let the frame stretch with the panel.
// The supplied PNG stays unchanged; its interior never crosses live text.
export function musicFrame(index){
  const ns='http://www.w3.org/2000/svg',frame=document.createElementNS(ns,'svg'),image=document.createElementNS(ns,'image');
  frame.setAttribute('class','music-panel-frame');frame.setAttribute('aria-hidden','true');frame.setAttribute('preserveAspectRatio','none');
  frame.setAttribute('viewBox',`${25+index%3*(1774/3)} ${34+Math.floor(index/3)*(887/2)} 566 400`);
  image.setAttribute('href','assets/music-history/dashboard-frames.png');image.setAttribute('width','1774');image.setAttribute('height','887');frame.append(image);return frame;
}
