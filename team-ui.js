// The team page (team.js has the rules): who works for you, what they'd like you to approve, what they may do alone, and what they did.
import {el,fmt,money} from './ui.js';
import * as T from './team.js';
import * as C from './career.js';
import * as World from './world.js';
import * as Ind from './industry.js';

const role=(id,cls='team-role')=>el('img',{class:cls,src:`assets/business/roles/${T.ROLES[id].art}.webp`,alt:'',loading:'lazy'});
const pct=n=>`${Math.round(n*100)}%`,quiet=text=>el('p',{class:'muted',text});

// view: {page, seat, note}, kept by the caller. act(run, message): change, save and redraw. go: open somewhere else in the game.
export function renderTeam({state,view,onRender,act,go,face}){
  const t=T.ensure(state),date=m=>C.dateLabel({startYear:state.startYear,month:m}),wages=T.wages(state),filled=Object.keys(t.staff).length+(state.manager?1:0);
  const props=T.proposals(state),ideas=T.advice(state),asks=T.asking(state);
  const show=(page,extra={})=>()=>{Object.assign(view,{page,seat:null},extra);onRender();};
  const PAGES=[['desk',`On your desk${props.length+asks.length?` (${props.length+asks.length})`:''}`],['staff','Your people'],['done','What they did']];
  if(!PAGES.some(([id])=>id===view.page))view.page=filled?'desk':'staff';
  const btn=(text,why,run,cls='')=>el('button',{type:'button',class:`ghost-button ${cls}`,disabled:!!why,text,onclick:run}),because=why=>why?el('small',{class:'muted',text:why}):null;
  const who=(id,m,mood='neutral')=>m?.portraits?face(m.portraits,mood,'team-face'):role(id,'team-face art');
  const rating=(k,n,open=true)=>el('div',{class:'team-rating'},el('span',{text:T.RATINGS[k]}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:open?`${n}%`:'0%'}})),el('b',{text:open?String(n):'?'}));
  const ratings=(r,open)=>el('div',{class:'team-ratings'},...Object.keys(T.RATINGS).map(k=>rating(k,Math.round(r[k]),open||!T.HIDDEN.includes(k))));

  // One filled seat: who they are, how they feel, and what they may do.
  function seat(id,m){
    const R=T.ROLES[id],tasks=T.tasksOf(id);
    return el('section',{class:'team-card'},el('header',{},who(id,m,m.loyalty>=50?'pleased':m.loyalty<35?'skeptical':'neutral'),el('div',{},el('h3',{text:m.name}),el('p',{class:'muted',text:`${R.label} · since ${date(m.since)}`}),el('p',{class:m.loyalty<35?'warn':'',text:T.mood(m)}))),
      el('p',{text:R.does}),
      ...tasks.map(x=>el('div',{class:'team-task'},el('span',{id:`task-${x.id}`,text:x.label}),
        el('div',{class:'ng-seg',role:'radiogroup','aria-labelledby':`task-${x.id}`},...T.choices(x).map(mode=>el('button',{type:'button',role:'radio','aria-checked':String(m.tasks[x.id]===mode),text:T.MODES[mode],onclick:()=>act(()=>T.setTask(state,id,x.id,mode))}))),
        x.limit&&m.tasks[x.id]!=='off'?el('label',{class:'team-limit'},document.createTextNode(x.limit.label),el('select',{'aria-label':x.limit.label,onchange:e=>act(()=>T.setLimit(state,id,x.id,Number(e.target.value)))},...x.limit.options.map(([v,text])=>el('option',{value:v,selected:(m.limits[x.id]??x.limit.start)===v,text})))):null)),
      tasks.length?null:quiet('Nothing to approve. They come along on every tour.'),
      el('details',{},el('summary',{text:'What they\'re like'}),ratings(m.r,T.known(state,m)),T.known(state,m)?null:quiet('You\'ll know how reliable and loyal they are after three months together.')),
      el('footer',{},el('span',{text:m.commission?`${pct(m.commission)} of the dates they book · ${money(m.earned)} so far`:`${money(m.pay)} a month · ${money(m.earned)} so far`}),btn('Let them go',null,()=>{if(confirm(`Let ${m.name} go?${m.pay?` You owe them a last month: ${money(m.pay)}.`:''}`))act(()=>T.letGo(state,id),`${m.name} is gone.`);},'small')));
  }
  // The manager lives in the older rules (indie.js, politics.js): 15% or 20%, bigger rooms, the routine while you skip.
  function managerSeat(){
    const m=state.manager,p=T.MANAGERS[m.id]??T.MANAGERS['julian-hale'],who2=Ind.person(m.id),on=World.delegating(state),known=state.month-m.since>=T.LEARN;
    return el('section',{class:'team-card'},el('header',{},face(who2.portraits,'pleased','team-face'),el('div',{},el('h3',{text:who2.name}),el('p',{class:'muted',text:`Artist manager · since ${date(m.since)}`}),el('p',{text:p.line}))),el('p',{text:T.ROLES.manager.does}),
      el('div',{class:'team-task'},el('span',{id:'task-routine',text:'Play the routine shows and rest you while you skip ahead'}),el('div',{class:'ng-seg',role:'radiogroup','aria-labelledby':'task-routine'},...[[false,'Off'],[true,'Do it']].map(([v,text])=>el('button',{type:'button',role:'radio','aria-checked':String(on===v),text,onclick:()=>act(()=>{m.delegate=v;})})))),
      el('details',{},el('summary',{text:'What they\'re like'}),ratings(p.r,known)),
      el('footer',{},el('span',{text:`${pct(C.manager(state).cut)} of independent and show money · ${money(m.earned)} so far`}),btn('Let them go',null,()=>{if(confirm(`Let ${who2.name} go?`))act(()=>T.letGo(state,'manager'),'Your manager is gone.');},'small')));
  }
  const empty=id=>{const why=id==='manager'?state.deal&&!C.manager(state)?'Your label runs the business. A manager can come back when you\'re independent.':'Managers find you once you have a following and run your own business. They\'ll call.':T.hireBlocked(state,id),soft=/action|energy/i.test(why??'');
    return el('section',{class:'team-card empty'},el('header',{},role(id),el('div',{},el('h3',{text:T.ROLES[id].label}),el('p',{class:'muted',text:T.ROLES[id].does}))),el('div',{class:'team-do'},id==='manager'?null:btn('See who\'s around',why&&!soft,show('staff',{seat:id})),because(soft?null:why)));};
  function search(id){
    const R=T.ROLES[id];
    return el('div',{},btn('Back to your people',null,show('staff'),'small'),el('div',{class:'team-head'},role(id),el('div',{},el('h3',{text:R.label}),quiet(R.does))),
      el('div',{class:'team-cards'},...T.candidates(state,id).map(p=>{const why=T.hireBlocked(state,id,p.id);
        return el('section',{class:'team-card'},el('header',{},who(id,p),el('div',{},el('h3',{text:p.name}),el('p',{class:'muted',text:p.line}))),ratings(p.r,false),el('p',{},el('b',{text:p.commission?`${pct(p.commission)} of the dates they book`:`${money(p.pay)} a month`})),
          el('div',{class:'team-do'},btn(`Hire ${p.name.split(' ')[0]}`,why,()=>act(()=>{T.hire(state,id,p.id);Object.assign(view,{seat:null});},`${p.name} works for you.`)),because(why)??el('small',{class:'muted',text:`1 action · −${C.ENERGY.negotiate} energy`})));})),
      quiet('The less known names change every half-year.'));
  }
  const VIEWS={
    desk:()=>el('div',{},
      ...asks.map(m=>el('section',{class:'team-card ask'},el('header',{},who(m.role,m,'skeptical'),el('div',{},el('h3',{text:`${m.name} wants a raise`}),el('p',{class:'muted',text:`Answer by ${date(m.ask.by-1)}.`}))),el('p',{text:`${money(m.ask.want)} a month instead of ${money(m.pay)}. The job is bigger than when they took it.`}),
        el('div',{class:'team-do'},btn('Pay it',null,()=>act(()=>{view.note=T.answerRaise(state,m.role,'yes');})),btn('Meet in the middle',null,()=>act(()=>{view.note=T.answerRaise(state,m.role,'half');})),btn('Say no',null,()=>act(()=>{view.note=T.answerRaise(state,m.role,'no');}))))),
      props.length?el('h3',{class:'team-h',text:'For you to approve'}):null,
      ...props.map(p=>el('section',{class:'team-card row'},who(p.role,T.on(state,p.role)),el('div',{class:'team-say'},el('strong',{text:p.title}),el('p',{text:p.why}),el('small',{class:'muted',text:`${p.name}, ${T.ROLES[p.role].label.toLowerCase()}`})),
        el('div',{class:'team-do'},btn('Go ahead',null,()=>act(()=>{view.note=`${T.approve(state,p.key)}.`;})),btn('Not now',null,()=>act(()=>T.dismiss(state,p.key)))))),
      ideas.length?el('h3',{class:'team-h',text:'Only you can do these'}):null,
      ...ideas.map(p=>el('section',{class:'team-card row'},p.role==='manager'?face(Ind.person(state.manager.id).portraits,'neutral','team-face'):who(p.role,T.on(state,p.role)),el('div',{class:'team-say'},el('strong',{text:p.title}),el('p',{text:p.why})),el('div',{class:'team-do'},p.go?btn('Take me there',null,()=>go(p.go)):null,btn('Not now',null,()=>act(()=>T.dismiss(state,p.key)))))),
      props.length||ideas.length||asks.length?null:quiet(filled?'Nothing needs you. They\'ll bring things here when they come up.':'Nobody works for you yet. Hire somebody under "Your people".')),
    staff:()=>view.seat&&!T.on(state,view.seat)?search(view.seat):el('div',{},el('p',{class:'team-sum',text:`${filled} of ${Object.keys(T.ROLES).length} seats filled · ${wages?`${money(wages)} a month in salaries`:'no salaries'}`}),
      el('div',{class:'team-cards'},...(state.manager?[managerSeat()]:[]),...Object.entries(t.staff).map(([id,m])=>seat(id,m))),
      el('h3',{class:'team-h',text:filled?'Open seats':'Seats to fill'}),el('div',{class:'team-cards'},...Object.keys(T.ROLES).filter(id=>id==='manager'?!state.manager:!t.staff[id]).sort((a,b)=>T.ROLES[a].from-T.ROLES[b].from).map(empty))),
    done:()=>t.done.length?el('ul',{class:'money-list plain'},...t.done.slice(0,30).map(x=>el('li',{},el('div',{},el('strong',{text:x.text}),el('span',{text:`${x.name} · ${x.asked?'you said yes':'on their own'}`})),el('b',{text:`${date(x.month)}, week ${x.week+1}`})))):quiet('Nothing yet. Everything they do for you is written down here.')
  };
  return el('div',{class:'team'},el('nav',{class:'money-nav','aria-label':'Team pages'},...PAGES.map(([id,text])=>el('button',{type:'button','aria-current':view.page===id?'page':null,text,onclick:()=>{view.note=null;show(id)();}}))),view.note?el('p',{class:'rights-note',role:'status',text:view.note}):null,VIEWS[view.page]());
}
