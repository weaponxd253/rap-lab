// The Image page in the wardrobe (fashion.js has the rules): what people say about how you dress, what's in fashion, and who wants an answer.
import {el} from './ui.js';
import * as W from './wardrobe.js';
import * as F from './fashion.js';
import {shelf} from './fashion-badges.js';

const list=a=>a.length<2?a.join(''):`${a.slice(0,-1).join(', ')} and ${a.at(-1)}`,plural=(n,w)=>`${n} ${n===1?w:`${w}s`}`;
export function askCard(state,act,face){
  const e=F.ask(state);if(!e)return null;
  return el('section',{class:'fa-ask','aria-label':'Waiting for your answer'},e.kind==='image'?face('assets/npcs/stylist/portraits.webp','pleased','fa-face'):null,el('div',{},el('strong',{text:e.title}),el('p',{text:e.text}),
    el('div',{class:'wd-row'},...e.options.map(o=>el('button',{type:'button',class:'choice small',disabled:!!o.why,onclick:()=>act(()=>F.answer(state,o.id),said=>said)},el('span',{class:'wd-words'},el('strong',{text:o.label}),el('span',{text:o.why??o.detail}))))),
    el('p',{class:'muted',text:e.left<=1?'Answer this month, or it answers itself.':'No hurry. It can wait until next month.'})));
}
export function trendLine(state){
  const t=F.trends(state);
  return el('ul',{class:'fa-trends'},el('li',{},el('span',{class:'muted',text:'The feeling'}),el('strong',{text:W.READS[t.read]})),
    el('li',{},el('span',{class:'muted',text:t.yours?'The piece, and you started it':'The piece'}),el('strong',{text:t.piece.name})),el('li',{},el('span',{class:'muted',text:'The color'}),el('strong',{text:W.colourName(t.colour)})),
    t.back?el('li',{},el('span',{class:'muted',text:`Back from the ${W.eraOf(t.back)?.label??'past'}`}),el('strong',{text:t.back.name})):null);
}
function badges(state){
  const b=shelf(state);
  return [el('h3',{class:'fa-badge-head',text:`Badges · ${b.count} of ${b.list.length}`}),el('ul',{class:'fa-badges'},...b.list.map(a=>el('li',{class:a.earned!=null?'earned':'locked'},el('img',{src:a.art,alt:`${a.label}: ${a.earned!=null?'earned':'not yet'}`,title:`${a.label}. ${a.detail}`})))),
    el('p',{class:'muted'},...(b.next?[document.createTextNode('Next: '),el('strong',{text:b.next.label}),document.createTextNode(`. ${b.next.detail}`)]:[document.createTextNode('All of them. There\'s nothing left to prove.')]))];
}
export function imagePage({state,act,face,view,onRender}){
  const v=F.view(state);if(!v.on)return [el('p',{text:'So far you wear what you came with. Change something, and people start to notice how you dress.'}),el('h3',{text:'In fashion now'}),trendLine(state),...badges(state)];
  const id=v.identity,open=view.aims;
  return [askCard(state,act,face),
    el('section',{class:'fa-head'},el('div',{},el('span',{class:'eyebrow',text:'YOUR IMAGE'}),el('h3',{text:id?id.label:'No name for it yet'}),el('p',{text:id?id.line:v.near[0].score>=F.KNOWN?`People are starting to say ${v.near[0].label.toLowerCase()}. Keep it up for a few months.`:`Closest so far: ${v.near[0].label.toLowerCase()}. ${v.near[0].how}`})),
      el('div',{class:'fa-stand'},el('strong',{text:String(v.prestige)}),el('span',{text:'Fashion standing'}),el('span',{class:'wd-own',text:v.word}))),
    v.signature?el('p',{class:'sh-offer'},el('strong',{text:v.signature.item.name}),document.createTextNode(` · your signature, worn for ${plural(v.signature.months,'month')}`)):el('p',{class:'muted',text:'No signature yet. Wear one piece for six months, whatever it cost.'}),
    ...v.collabs.map(x=>el('p',{class:'sh-offer'},el('strong',{text:x.item.name}),document.createTextNode(` · $${Math.round(x.earned).toLocaleString('en-US')} so far · ${x.left?`${plural(x.left,'month')} left`:'last month'}`))),
    el('ul',{class:'fa-metrics'},...v.metrics.map(m=>el('li',{},el('div',{class:'fa-row'},el('strong',{text:m.label}),el('b',{text:String(m.value)})),el('div',{class:'wd-bar'},el('i',{style:{width:`${m.value}%`}})),el('span',{class:'muted',text:m.how})))),
    el('h3',{text:'In fashion now'}),trendLine(state),el('p',{class:'muted',text:`It changes every six months. ${v.tastes.map(t=>`${t.who} ${t.who===F.region(state)?.name?'likes':'like'} ${W.READS[t.read].toLowerCase()}`).join('. ')}. Following any of it is up to you.`}),
    el('h3',{text:'Where you\'re heading'}),
    v.aim?el('p',{},document.createTextNode(`Aiming for ${v.aim.label.toLowerCase()}: ${v.aim.score} of ${F.KNOWN}. ${v.aim.how} `),el('button',{type:'button',class:'ghost-button',text:'Drop it',onclick:()=>act(()=>F.setAim(state,null),()=>'Dropped.')})):el('p',{class:'muted',text:'An image grows by itself from what you wear. Aim for another one, and getting there counts as a reinvention.'}),
    el('button',{type:'button',class:'ghost-button','aria-expanded':String(!!open),text:open?'Hide the nine images':'See the nine images',onclick:()=>{view.aims=!open;onRender();}}),
    open?el('ul',{class:'fa-aims'},...Object.entries(F.IDENTITIES).map(([k,x])=>{const n=F.scores(state)[k];return el('li',{},el('div',{class:'fa-row'},el('strong',{text:x.label}),el('b',{text:String(n)})),el('span',{class:'muted',text:x.how}),
      id?.id===k?el('span',{class:'wd-own',text:'That\'s you'}):v.aim?.id===k?el('span',{class:'wd-own',text:'Aiming for it'}):el('button',{type:'button',class:'ghost-button',text:'Aim for it',onclick:()=>act(()=>F.setAim(state,k),()=>`Aiming for ${x.label.toLowerCase()}.`)}));})):null,
    ...badges(state),
    v.seen.length?el('h3',{text:'Last seen'}):null,v.seen.length?el('ul',{class:'fa-seen'},...v.seen.map(x=>el('li',{},document.createTextNode(`${W.OCCASIONS[x.occasion].label}: ${W.summary(x.outfit).toLowerCase()}, ${x.score.toFixed(1)} of 10`)))):null,
    v.past.length?el('h3',{text:'What happened'}):null,v.past.length?el('ul',{class:'fa-seen'},...v.past.map(x=>el('li',{},el('strong',{text:x.title}),document.createTextNode(` ${x.said}`)))):null];
}
// Fashion week, on the street with the shops.
export function weekCard({state,act}){
  const w=F.weekOn(state),why=F.weekBlocked(state);if(!w)return null;const a=F.appeal(state,W.outfit(state,'awards'),'awards');
  return el('section',{class:'fa-week'},el('div',{},el('strong',{text:'Fashion week'}),el('p',{text:F.on(state)?`Two rows of cameras. You'd wear your awards night outfit: ${W.suits(W.outfit(state,'awards'),'awards').word}${a.why.length?`, and ${list(a.why)} helps`:''}.`:'Two rows of cameras, all month.'})),
    el('button',{type:'button',class:'choice small primary',disabled:!!why,onclick:()=>act(()=>F.attend(state),r=>`Fashion week: ${r.word}.`)},el('span',{class:'wd-words'},el('strong',{text:'Go'}),el('span',{text:why??'2 actions · 20 energy'}))));
}
