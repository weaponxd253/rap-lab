// Makeup and simple face paint for artists built from parts (docs/character-system/MAKEUP.md). Shades and rules only; artist-wear.js draws it, through the
// masks scripts/makeup-masks.py makes for each face. Kept with the artist's body as {part: shade}, or {part: [shade, style]}. No makeup is null.
import {readyMade} from './appearance.js';
const shades=t=>t.split(' ').map(x=>{const [id,hex]=x.split('#');return {id,label:id[0].toUpperCase()+id.slice(1).replace(/-/g,' '),hex:`#${hex}`};});
export const PARTS={
  lips:{label:'Lipstick',shades:shades('nude#b2654d rose#bb4a63 red#b51f30 coral#d85f4c berry#83204a plum#5c2347 brown#7a402a black#241d22'),styles:[['matte','Matte'],['gloss','Glossy']]},
  shadow:{label:'Eyeshadow',shades:shades('bronze#9a6335 gold#cfa040 smoky#39333c plum#74397a pink#cf5f86 blue#2f63bd teal#1f8480 silver#b7bdca')},
  liner:{label:'Eyeliner',shades:shades('black#17141a brown#4a2a1c blue#24469c white#ece8e2')},
  cheeks:{label:'Blush',shades:shades('peach#e07a55 rose#d9546e berry#a8315c terracotta#b5512f')},
  light:{label:'Highlighter',shades:shades('champagne#ffe3b8 rose-gold#ffc4ae')},
  paint:{label:'Face paint',shades:shades('black#1d1b20 white#e9e6df red#c02a2a blue#2560b8 gold#d1a03a green#2c8a4e purple#6d3aa0'),styles:[['bars','Bars'],['dots','Dots'],['band','Band'],['half','Half face']]}
};
export const LOOKS=[['Fresh',{lips:['nude','gloss'],cheeks:'peach',light:'champagne'}],['Classic red',{lips:['red','matte'],liner:'black',cheeks:'rose'}],['Smoky',{lips:['nude','matte'],shadow:'smoky',liner:'black',cheeks:'terracotta'}],
  ['Gold',{lips:['brown','gloss'],shadow:'gold',liner:'brown',light:'champagne'}],['Berry',{lips:['berry','matte'],shadow:'plum',liner:'black',cheeks:'berry'}]].map(([label,makeup])=>({label,makeup}));
const has=(part,id)=>PARTS[part].shades.some(s=>s.id===id);
export const valid=m=>!!m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length>0&&Object.entries(m).every(([k,v])=>{const p=PARTS[k];return !!p&&(p.styles?Array.isArray(v)&&v.length===2&&has(k,v[0])&&p.styles.some(([s])=>s===v[1]):has(k,v));});
// Always in the same order, so the same makeup is the same picture. Nothing on is null.
export const tidy=m=>{const o=Object.fromEntries(Object.keys(PARTS).filter(k=>m?.[k]).map(k=>[k,m[k]]));return Object.keys(o).length?o:null;};
export const same=(a,b)=>JSON.stringify(tidy(a))===JSON.stringify(tidy(b));
export const shadeOf=(m,part)=>{const v=m?.[part];return v?(Array.isArray(v)?v[0]:v):null;};
export const styleOf=(m,part)=>m?.[part]?.[1]&&PARTS[part].styles?m[part][1]:PARTS[part].styles?.[0][0]??null;
export const put=(m,part,shade,style=styleOf(m,part))=>tidy({...m,[part]:shade?PARTS[part].styles?[shade,style]:shade:null});
export const hexOf=(m,part)=>PARTS[part].shades.find(s=>s.id===shadeOf(m,part))?.hex??null;
// The three artists painted whole aren't fitted for it yet.
export const canWear=face=>!readyMade(face);
// Makeup people look twice at: any face paint, or a loud lip or lid. It counts toward style (fashion.js); everyday makeup is just makeup.
const LOUD={lips:['black','plum'],shadow:['pink','blue','teal','plum','silver'],liner:['white','blue']};
export const bold=m=>!!m&&(!!m.paint||Object.entries(LOUD).some(([k,v])=>v.includes(shadeOf(m,k))));
export const describe=m=>Object.keys(PARTS).filter(k=>m?.[k]).map(k=>{const s=PARTS[k].shades.find(s=>s.id===shadeOf(m,k)).label.toLowerCase(),t=PARTS[k].styles?.find(([x])=>x===styleOf(m,k))[1].toLowerCase();return k==='paint'?`${s} face paint (${t})`:`${k==='lips'?t+' ':''}${s} ${PARTS[k].label.toLowerCase()}`;}).join(', ');
