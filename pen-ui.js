// "Writing for other people" (pen.js): your pen name, who's asking, what you owe, and the songs that are out there.
import {el} from './ui.js';
import * as P from './pen.js';
import * as C from './career.js';
import * as D from './song-drafts.js';
import * as V from './voice.js';
const cash=n=>`$${Math.round(n).toLocaleString('en-US')}`,KIND={lyrical:'Lyrical',storytelling:'Storytelling',experimental:'Experimental',commercial:'Commercial'};
const big=n=>Math.round(n).toLocaleString('en-US'),weeks=n=>n<=0?'this week':n===1?'next week':`in ${n} weeks`;
// act(run,done): run on a copy of the career, saved before it shows.
export function renderPen({state,view,act,onRender,onNotebook,monthName}){
  const p=state.pen??{offers:[],jobs:[],past:[],rep:0,done:0},on=P.open(state),royalties=P.royalties(state),now=C.weekIndex(state);
  const button=(text,onclick,o={})=>el('button',{type:'button',class:'ghost-button',text,onclick,...o});
  const facts=o=>el('dl',{class:'record-facts'},...[['They want',P.wants(o)],['Kind',KIND[o.type]],['Pay',`${cash(o.fee)} and ${o.share}% of the song`],['Credit',o.secret?'Nobody can know it was you':'Your name is on it']].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v}))));
  const head=(o,line)=>el('header',{},el('strong',{text:o.label?P.asker(o).replace(/,$/,''):o.name}),el('small',{text:`${P.TIERS[o.tier].label} · ${line}`}));
  const offer=o=>el('li',{class:'pen-card'},head(o,`answer ${weeks(o.until-now-1)}`),facts(o),
    el('p',{class:'muted',text:`You'd have ${o.weeks} weeks. They expect about ${o.need} out of 100.`}),
    el('div',{class:'pen-do'},button('Take it',()=>act(c=>P.accept(c,o.id),r=>`Due in ${r.weeks} weeks. It's in your notebook.`),{class:'cta',disabled:!!P.acceptBlocked(state),title:P.acceptBlocked(state)??''}),
      ...Object.entries(P.ASKS).filter(([id])=>!P.askBlocked(state,o,id)).map(([id,a])=>button(`${a.label} · ${Math.round(100*P.askOdds(state,o,id))}%`,()=>act(c=>P.ask(c,o.id,id),r=>r.line))),
      button('Turn it down',()=>act(c=>P.decline(c,o.id),()=>'You passed on it.'))),
    P.acceptBlocked(state)?el('p',{class:'why-not',text:P.acceptBlocked(state)}):null,
    o.asked?null:el('p',{class:'muted',text:'You can ask for one thing. If they say no, they might go to somebody else.'}));
  const job=j=>{const d=D.find(state,j.draftId),r=P.read(state,j),left=P.left(state,j),why=P.handInBlocked(state,j),started=d?.sections.some(s=>s.entries.length),quickWhy=j.sent?null:C.blocked(state,'write');
    return el('li',{class:'pen-card'},head(j,left<0?`late by ${-left} ${left===-1?'week':'weeks'}`:`due ${weeks(left)}`),facts(j),
      el('p',{class:`pen-read ${r.at}`,role:'status'},el('strong',{text:r.at==='open'?started?'Not finished. ':'Nothing written yet. ':`About ${r.score}. They expect ${j.need}. `}),document.createTextNode(r.at==='open'?started?r.word:'Write it yourself, or let your artist.':r.word)),
      el('div',{class:'pen-do'},button(started?'Carry on writing':'Write it',()=>onNotebook(d),{class:why?'cta':'ghost-button',disabled:!d}),why?null:button('Hand it in',()=>act(c=>P.handIn(c,j.id),r=>r.line),{class:'cta'}),
        why?button(started?'Artist finishes it, and hand it in':'Artist writes it, and hand it in',()=>act(c=>P.quick(c,j.id),r=>r.line),{disabled:!!quickWhy,title:quickWhy??''}):null,
        button('Pull out',()=>{if(confirm(`Tell ${j.name} you can't do it? Your pen name takes a hit.`))act(c=>P.drop(c,j.id),()=>'You pulled out. The draft is yours.');})),
      el('p',{class:'muted',text:quickWhy??`${j.sent?'Handing it in again is free.':`1 action · −${C.ENERGY.write} energy when you hand it in.`} Up to ${P.LATE} weeks late costs a fifth of the fee.`}));};
  const past=x=>{const s=P.song(state,x),why=P.tellBlocked(state,x);return el('li',{},el('div',{},el('strong',{text:`"${x.title}" by ${x.name}`}),el('span',{text:s?`${big(s.plays)} ${V.term(state,'plays')} · ${x.share}% yours${x.hit?' · a hit':''}${x.secret?' · nobody knows':x.told!=null?' · you told people':''}`:`Out ${monthName(x.out)}`}),
    x.secret&&!why?button('Say you wrote it',()=>{if(confirm(`Tell people you wrote it? You get the credit. ${x.name} won't call again, your pen name drops 15, and for a year nobody trusts you with a secret.`))act(c=>P.tell(c,x.id),()=>'Now people know.');},{class:'link-button'}):null),el('b',{text:cash(x.fee+(s?.earned??0))}));};
  const name=el('input',{type:'text',maxlength:'32',value:p.name??'','aria-label':'Pen name',placeholder:'Pen name (optional)',onchange:e=>{if(on)act(c=>P.setOpen(c,true,e.target.value),()=>'That\'s the name they\'ll know.');}});
  if(!on&&!p.done&&!p.jobs.length)return el('div',{class:'pen'},el('p',{text:'Other artists and labels need songs. They tell you what they want, you write it in your own notebook, and they pay for it. Some put your name on it. Some would rather nobody knew.'}),
    el('p',{class:'muted',text:'Your pen name gets a reputation of its own, so you can do this without being known as an artist. You can stop whenever you like.'}),
    el('label',{class:'pen-name'},el('span',{text:'What should they call you?'}),name),button('Start taking writing work',()=>act(c=>P.setOpen(c,true,name.value),()=>'Word gets round. Somebody\'s asking already.'),{class:'cta'}));
  return el('div',{class:'pen'},
    el('section',{class:'pen-top'},el('div',{},el('strong',{text:p.name??'Your pen name'}),el('span',{text:P.word(state)})),el('div',{class:'track',role:'img','aria-label':`Reputation as a writer: ${Math.round(p.rep)} of 100`},el('i',{style:{width:`${p.rep}%`}})),
      el('dl',{class:'pen-stats'},...[['Reputation',Math.round(p.rep)],['Songs written',p.done],['Hits',p.hits??0],['Earned',cash((p.earned??0)+royalties)]].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:String(v)}))))),
    p.jobs.length?el('section',{},el('h3',{text:'What you owe'}),el('ul',{class:'pen-list'},...p.jobs.map(job))):null,
    el('section',{},el('h3',{text:'Who\'s asking'}),p.offers.length?el('ul',{class:'pen-list'},...p.offers.map(offer)):el('p',{class:'muted',text:on?'Nobody right now. New ones come every month.':'You\'re not taking work.'})),
    p.past.length?el('section',{},el('h3',{text:'Songs you wrote for them'}),el('ul',{class:'money-list plain'},...p.past.slice(0,view.more?80:8).map(past)),p.past.length>8&&!view.more?button('Show more songs',()=>{view.more=true;onRender();}):null):null,
    el('section',{class:'pen-foot'},el('label',{class:'pen-name'},el('span',{text:'What they call you'}),name),button(on?'Stop taking work':'Start taking writing work',()=>act(c=>P.setOpen(c,!on),()=>on?'You\'re not taking new work. Finish what you owe.':'Word gets round.'))));
}
