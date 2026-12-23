// Where you stand (standing.js has the rules): the music and the business side by side, how a career like this is
// described, and what running your companies takes out of you.
import {el,money} from './ui.js';
import * as S from './standing.js';

const pct=n=>`${Math.round(n*100)}%`;
export function renderStanding({state,open}){
  const v=S.view(state),bar=(label,n,line)=>el('div',{class:'st-bar'},el('span',{text:label}),el('div',{class:'track',role:'img','aria-label':`${label}: ${n} of 100`},el('i',{style:{width:`${n}%`}})),el('b',{text:String(n)}),el('small',{text:line}));
  const gap=v.music-v.business,far=Math.abs(gap)<12?'Both are about where they should be.':gap>0?'The music is ahead of the business.':'The business is ahead of the music.',d=v.desk;
  return el('article',{class:'standing'},
    el('header',{},el('img',{src:`assets/business/${v.now.art}.webp`,alt:'',loading:'lazy'}),el('div',{},el('span',{class:'eyebrow',text:'WHERE YOU STAND'}),el('strong',{text:v.now.label}),el('p',{text:v.now.line}))),
    bar('Music',v.music,'Who listens, what they think of it, and what it changed.'),
    bar('Business',v.business,`Worth ${money(v.worth)}. ${pct(v.ownership)} of your recordings are yours.${v.kept!=null&&v.kept<.25?` Only ${pct(Math.max(0,v.kept))} of what you've earned is still there.`:''}`),
    el('p',{},el('b',{text:`${far} `}),document.createTextNode(v.now.next)),
    v.others.length?el('p',{class:'muted',text:`You could also be called: ${v.others.map(o=>o.label.toLowerCase()).join(', or ')}.`}):null,
    d.list.length?el('details',{class:'st-desk'},el('summary',{},document.createTextNode('What running it takes out of you: '),el('b',{text:S.deskWord(d.left).toLowerCase()})),
      el('p',{class:'muted',text:d.energy?`It takes ${d.energy} energy from each week's rest and adds to the strain of the month.`:'It takes nothing from the music right now.'}),
      el('ul',{},...d.list.map(x=>el('li',{},el('button',{type:'button',class:'link-button',text:x.label,onclick:()=>open(x.id==='brand'?'merch':x.id)}),el('span',{text:x.who?`${S.deskWord(x.left)}, with ${x.who} on it`:S.deskWord(x.left)}))))):null);
}
