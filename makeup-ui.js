// The shades and finishes of makeup.js as rows of buttons, for the artist creator and the wardrobe.
import {el} from './ui.js';
import * as M from './makeup.js';
export function makeupFields({now,put,only=Object.keys(M.PARTS),bare=false}){
  return only.map(part=>{
    const p=M.PARTS[part],on=M.shadeOf(now,part),style=M.styleOf(now,part),name=bare?`${p.label} color`:p.label;
    return el('fieldset',{class:'cr-field mk-field'},el('legend',{text:name}),el('div',{class:'cr-dots',role:'radiogroup','aria-label':name},
        bare?null:el('button',{type:'button',class:'wd-dot mk-off',role:'radio','aria-checked':String(!on),'data-key':`mk-${part}-none`,title:'None','aria-label':`No ${p.label.toLowerCase()}`,onclick:()=>put(M.put(now,part,null))}),
        ...p.shades.map(s=>el('button',{type:'button',class:'wd-dot',role:'radio','aria-checked':String(on===s.id),'data-key':`mk-${part}-${s.id}`,title:s.label,'aria-label':s.label,style:{background:s.hex},onclick:()=>put(M.put(now,part,s.id))})),
        el('span',{class:'cr-now',text:p.shades.find(s=>s.id===on)?.label??'None'})),
      p.styles&&on&&!bare?el('div',{class:'mk-styles',role:'radiogroup','aria-label':part==='paint'?'Kind of face paint':'Finish'},...p.styles.map(([id,label])=>el('button',{type:'button',class:'wd-asis',role:'radio','aria-checked':String(style===id),'data-key':`mk-${part}-${id}`,text:label,onclick:()=>put(M.put(now,part,on,id))}))):null);
  });
}
