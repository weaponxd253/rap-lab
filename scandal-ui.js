// "Who wrote it?" (scandal.js): what's being said, what's true, how hard it would land, and what you can do about it.
import {el} from './ui.js';
import * as S from './scandal.js';
import {writer} from './writer-data.js';
const months=n=>n<=1?'this month':`within ${n} months`;
// act(run,done): run on a copy of the career, saved before it shows.
export function renderScandal({state,act,monthName,onSong,onBattle,onInterview}){
  const x=S.current(state),past=state.scandal?.past??[],known=S.knownAs(state),era=S.era(state);
  const waiting=x&&{deny:()=>`You said it was all yours. If nobody proves otherwise by ${monthName(x.answered+S.WATCH)}, it's over.`,record:()=>`Release one that's all yours and scores 75 or more with critics by ${monthName(x.answered+S.WATCH)}.`,battle:()=>`Meet them before ${monthName(x.answered+S.FIGHT)}. Not showing up counts as losing.`}[x.answer]?.();
  const weight=known.x*era.x;
  return el('div',{class:'scandal'},
    x?el('section',{class:'scandal-now'},el('h3',{text:S.KINDS[x.kind].title}),el('p',{class:'scandal-said',text:S.KINDS[x.kind].say(state,x)}),
      el('dl',{class:'record-facts'},...[['The truth',x.real?`${writer(x.writerId).name} did write on it. ${x.proof?'And now people can hear it.':'Only you and they know for sure.'}`:'You wrote every word, and you have the notebook.'],
        ['You\'re known as',known.label[0].toUpperCase()+known.label.slice(1)],['These days',era.line],...(x.real?[['How hard it lands',weight>=1.5?'About as hard as it gets':weight>=1?'Hard':weight>=.5?'Less than you\'d fear':'Hardly at all']]:[])].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
      el('button',{type:'button',class:'link-button',text:`Open "${x.title}"`,onclick:()=>onSong(x.songId)}))
     :el('p',{class:'muted',text:'Nobody is asking who writes your songs.'}),
    x&&!x.answer?el('section',{},el('h3',{text:'What do you say?'}),el('p',{class:'muted',text:`Answer ${months(S.ANSWER-(state.month-x.month))}. No answer counts as saying nothing.`}),
      el('div',{class:'scandal-options'},...S.options(state,x).map(o=>el('button',{type:'button',class:'choice small',disabled:!!o.why,onclick:()=>{if(o.id==='ignore'&&x.real&&!confirm('Say nothing and see what happens?'))return;act(copy=>S.answer(copy,o.id),r=>r.line??'That\'s your answer. Now it plays out.');}},el('strong',{text:o.label}),el('span',{text:o.why??o.detail})))),
      el('button',{type:'button',class:'link-button',text:'Or answer it in an interview',onclick:onInterview}),el('p',{class:'muted',text:'The next show you do will ask. Say it well and it goes better than here. Say it badly and it goes worse.'})):null,
    waiting?el('section',{},el('h3',{text:{deny:'You denied it',record:'The next record answers it',battle:'It\'s settled on the mic'}[x.answer]}),el('p',{text:waiting}),x.answer==='battle'?el('button',{type:'button',class:'cta',text:'Go to your rivalries',onclick:onBattle}):null):null,
    past.length?el('section',{},el('h3',{text:'Before this'}),el('ul',{class:'log'},...past.slice(0,6).map(p=>el('li',{},el('span',{text:monthName(p.month)}),`${p.line}${p.lost>0?` −${p.lost} authenticity.`:''}`)))):null);
}
