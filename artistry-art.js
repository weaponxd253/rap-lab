// Crops from the artistic-identity sheets (assets/artistry). The files stay as supplied.
import {el} from './ui.js';
import {ART} from './artistry-data.js';
export function artistryArt(kind,index,{label='',className=''}={}){
  const [file,cols,rows]=ART[kind];
  return el('span',{class:`artistry-art ${className}`,role:label?'img':null,'aria-label':label||null,'aria-hidden':label?null:'true',style:{backgroundImage:`url("assets/artistry/${file}.webp")`,backgroundSize:`${cols*100}% ${rows*100}%`,backgroundPosition:`${index%cols/(cols-1)*100}% ${Math.floor(index/cols)/(rows-1)*100}%`}});
}
// The eight plates sit unevenly on track-cards.webp, so each is cut at its drawn border.
const PLATE_Y=['14.7%','38.9%','63.3%','87.6%'];
export const plate=index=>({backgroundImage:'url("assets/artistry/track-cards.webp")',backgroundSize:'206.9% 633%',backgroundPosition:`${index%2?'98.5%':'1.7%'} ${PLATE_Y[Math.floor(index/2)]}`});
