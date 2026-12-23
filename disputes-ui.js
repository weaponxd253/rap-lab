// Disputes (disputes.js has the rules): who has a problem with you, what's been said, and what you can say back. Then how
// the old ones ended, and what your word is worth.
import {el} from './ui.js';
import * as D from './disputes.js';
import * as C from './career.js';

const quiet=text=>el('p',{class:'muted',text}),usd=n=>`$${Math.round(n).toLocaleString('en-US')}`;

// view: {past}, kept by the caller. act(run, message): change, save and redraw.
export function renderDisputes({state,act,face}){
  const v=D.view(state),date=m=>C.dateLabel({startYear:state.startYear,month:m});
  const pic=c=>c.party.portraits?face(c.party.portraits,c.heat>=35?'skeptical':'neutral','message-face ds-face'):el('img',{class:'ds-icon',src:c.brand?`${c.brand}`:c.icon,alt:'',loading:'lazy',onerror:e=>{e.target.onerror=null;e.target.src=c.icon;}});
  const card=c=>{
    const free=!c.court&&!c.waiting,said=c.log.slice(0,-1);
    return el('article',{class:'ds-case','aria-label':c.title},
      el('header',{},pic(c),el('div',{},el('strong',{text:c.title}),el('span',{class:'muted',text:[c.party.name,c.party.role].filter(Boolean).join(' · ')}),
        el('span',{class:'ds-heat'},el('i',{'aria-hidden':'true'},el('b',{style:{width:`${Math.max(4,c.heat)}%`}})),el('span',{text:`${c.heatWord}${c.public?' · in the press':''}`}))),el('img',{class:'ds-art',src:c.icon,alt:'',loading:'lazy'})),
      said.length?el('ol',{class:'ds-log','aria-label':'What\'s been said'},...said.slice(-5).map(x=>el('li',{class:x.who},el('span',{text:x.who==='you'?`You: ${x.text}`:x.text})))):null,
      el('p',{class:'lb-say',text:c.said}),
      c.court?el('p',{class:'ds-wait',text:`A judge decides in ${c.when}. You have about ${Math.round(c.court.odds*20)*5} chances in 100.`}):c.waiting?el('p',{class:'ds-wait',text:`You'll hear back in ${c.when}.`}):null,
      c.options.length?el('div',{class:'lb-answers'},...c.options.map(o=>el('button',{type:'button',class:'choice small',disabled:!!o.why,onclick:()=>act(()=>D.answer(state,c.id,o.id),r=>r.say)},el('strong',{text:o.label}),el('span',{text:o.why||o.detail})))):null,
      free?el('small',{class:'muted',text:c.left<=1?'They want an answer this month. Saying nothing is an answer too.':`They'll wait until ${c.when}.`}):null);
  };
  const pulled=D.pulled(state),cost=pulled.length?D.replaceCost(state):0;
  return el('div',{class:'ds'},
    v.open.length?el('div',{},...v.open.map(card)):el('div',{class:'mr-intro'},el('img',{src:'assets/business/dispute/company-talk.webp',alt:''}),el('div',{},el('p',{text:'Nobody has a problem with you right now.'}),quiet('When somebody does, it\'s settled here. There\'s rarely one right answer.'))),
    pulled.length?el('section',{},el('h3',{class:'team-h',text:'Songs you took down'}),quiet('Record it again without the sample and it can come back. Some of the people who loved it won\'t.'),el('ul',{class:'ds-list'},...pulled.map(s=>{const why=D.replaceBlocked(state,s.id);return el('li',{},el('div',{},el('strong',{text:s.title}),el('span',{class:'muted',text:why??`Down since ${date(s.withdrawn)}`})),el('button',{type:'button',class:'ghost-button small',disabled:!!why,text:`Record it again · ${usd(cost)}`,'aria-label':`Record ${s.title} again`,onclick:()=>act(()=>D.replace(state,s.id),`"${s.title}" is back.`)}));}))):null,
    el('section',{class:'ds-word'},el('h3',{class:'team-h',text:'Your word'}),el('p',{},el('b',{text:`${v.wordLabel}. `}),document.createTextNode(v.factor===1?'Labels offer you what they\'d offer anybody.':v.factor>1?`Labels offer you about ${Math.round((v.factor-1)*100)}% more up front than they'd offer a stranger.`:`Labels offer you about ${Math.round((1-v.factor)*100)}% less up front than they'd offer a stranger.`)),
      el('span',{class:'ds-heat word'},el('i',{role:'img','aria-label':`${v.word} out of 100`},el('b',{style:{width:`${v.word}%`}})),el('span',{text:`${v.word} out of 100`})),quiet('It goes up when you deliver what you owe and settle things fairly. It goes down when you miss deadlines or don\'t answer.')),
    v.past.length?el('section',{},el('h3',{class:'team-h',text:'How the others ended'}),el('ul',{class:'ds-list'},...v.past.map(x=>el('li',{},el('div',{},el('strong',{text:x.title}),el('span',{text:x.line}),el('span',{class:'muted',text:`${date(x.ended)}${x.court&&!['won','lost'].includes(x.ending)?' · before the judge did':''}`})),el('b',{class:`ds-end ${D.tone(x.ending)}`,text:D.ENDINGS[x.ending]??''}))))):null);
}
