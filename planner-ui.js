// The weekly planner on the page (docs/career-flow.md): beside the room on a wide screen, a drawer under it on a phone.
// Draws planner.js; every button hands back to play.js.
import {el} from './ui.js';
import * as C from './career.js';
import * as Plan from './planner.js';
import * as Nx from './next.js';

const ICON={write:'write',record:'record',release:'release',perform:'perform',night:'perform',rehearse:'perform',rest:'rest',interview:'interview',negotiate:'deal',promo:'promote',label:'contract',merch:'money',invest:'money',beat:'listen',mix:'mix',tour:'travel'};
const GO_ICON={beats:'listen',album:'mix',rollout:'promote',tour:'travel',sponsors:'money',offer:'contract',compare:'contract',team:'deal',house:'contract',holdings:'money',disputes:'deal',meeting:'deal',career:'calendar',charts:'release'};
export const iconFor=x=>`assets/ui/activities/${ICON[x.action]??GO_ICON[String(x.go).split(':')[0]]??'calendar'}.webp`;
const pic=(src,cls)=>el('img',{class:cls,src,alt:'','aria-hidden':'true'});
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;

// Seven marks: used, planned, free. The number beside them says the same.
function pips(v){return el('span',{class:'pl-pips','aria-hidden':'true'},...Array.from({length:C.ACTIONS_PER_WEEK},(_,i)=>el('i',{class:i<v.used?'used':i<v.planned?'set':null})));}
// on: start(x), add(x), drop(id), move(id,by), fill(), first(), auto(on), focus(id), end(), toggle()
export function renderPlanner({state,root,open,busy,on}){
  const v=Plan.view(state),aim=Plan.aim(state),stage=Plan.STAGES[Plan.stage(state)],p=Plan.ensure(state),n=Plan.next(state),focus=document.activeElement?.closest?.('[data-key]')?.dataset.key;
  const end=C.lastWeek(state)?'End the month':'End the week',scroll=root.querySelector('.pl-body')?.scrollTop??0;
  const row=(x,i,all)=>{
    const gone=x.when==='gone',at=C.ENERGY[x.action]!=null&&x.why&&!gone;
    return el('li',{class:`pl-item${gone?' gone':''}${x.why?' held':''}${x.expires&&!gone?' soon':''}`},
      el('button',{type:'button',class:'pl-go',disabled:busy||gone,'data-key':`go${x.id}`,title:x.why??`Start: ${x.goal}`,onclick:()=>on.start(x)},pic(iconFor(x),'pl-icon'),
        el('span',{},el('strong',{text:x.goal}),el('small',{text:gone?'This chance has gone.':x.cost}),at&&state.actionsLeft&&!/^Not enough|^No actions/.test(x.why)?el('small',{class:'pl-why',text:x.why.split('. ')[0]}):null,x.expires&&!gone?el('small',{class:'pl-soon',text:'Runs out soon'}):null)),
      el('span',{class:'pl-tools'},
        el('button',{type:'button',class:'pl-tool',disabled:busy||i===0,'data-key':`up${x.id}`,'aria-label':`Move ${x.goal} up`,title:'Earlier',text:'↑',onclick:()=>on.move(x.id,-1)}),
        el('button',{type:'button',class:'pl-tool',disabled:busy||i===all.length-1,'data-key':`dn${x.id}`,'aria-label':`Move ${x.goal} down`,title:'Later',text:'↓',onclick:()=>on.move(x.id,1)}),
        el('button',{type:'button',class:'pl-tool',disabled:busy,'data-key':`rm${x.id}`,'aria-label':`Take ${x.goal} off the plan`,title:'Take it off',text:'✕',onclick:()=>on.drop(x.id)})));};
  const group=when=>v.items.filter(x=>when.includes(x.when)),here=group(['now','gone']),next=group(['next','later']);
  const ideas=Plan.suggestions(state).filter(x=>!x.info||x.guide).slice(0,v.items.length?3:4);
  const idea=x=>el('li',{class:`pl-idea${x.guide?' guide':''}${x.expires?' soon':''}`},
    el('button',{type:'button',class:'pl-go',disabled:busy,'data-key':`idea${x.id}`,title:`Start now: ${x.goal}`,onclick:()=>on.start(x)},pic(iconFor(x),'pl-icon'),
      el('span',{},el('strong',{text:x.goal}),el('small',{text:x.detail}),el('small',{class:'pl-cost',text:`${x.action?Nx.cost(state,x.action):'Free'}${x.expires?' · runs out soon':''}`}))),
    el('button',{type:'button',class:'pl-add',disabled:busy,'data-key':`add${x.id}`,'aria-label':`Add ${x.goal} to the plan`,text:'+ Plan',onclick:()=>on.add(x)}));
  // The word "actions" goes on a closed phone bar, where there's no room for it.
  const summary=v.out?['No actions left']:[`${v.planned}/${C.ACTIONS_PER_WEEK} `,el('span',{class:'pl-words',text:'actions '}),'planned'];
  root.classList.toggle('open',open);
  root.replaceChildren(
    el('header',{class:'pl-head'},
      el('button',{type:'button',class:'pl-toggle','aria-expanded':String(open),'aria-controls':'planner-body','data-key':'toggle',title:open?'Fold the planner away':'Open the planner',onclick:on.toggle},
        el('span',{class:'pl-title'},el('strong',{text:'Your week'}),el('small',{text:`${C.dateLabel(state)} · ${C.weekLabel(state)}`})),
        el('span',{class:'pl-count'},el('b',{},...summary),pips(v)),el('span',{class:'pl-chev','aria-hidden':'true',text:open?'▾':'▴'})),
      !open&&n?el('button',{type:'button',class:'pl-next',disabled:busy,'data-key':'peek',onclick:()=>n.go==='end'?on.end():on.start(n)},el('b',{text:'Next: '}),n.goal):null),
    el('div',{class:'pl-body',id:'planner-body',hidden:!open},
      el('section',{class:'pl-aim'},el('small',{class:'eyebrow',text:stage.label.toUpperCase()}),el('strong',{text:aim.title}),el('p',{text:aim.detail}),
        aim.of?el('div',{class:'track',role:'progressbar','aria-label':aim.title,'aria-valuemin':'0','aria-valuemax':String(aim.of),'aria-valuenow':String(Math.round(Math.min(aim.now,aim.of)))},el('i',{style:{width:`${Math.min(100,aim.now/aim.of*100)}%`}})):null),
      v.out?el('p',{class:'pl-out'},el('b',{text:'You\'ve used this week\'s actions. '}),'Looking around is still free, and anything you add below goes on next week.'):null,
      here.length||!v.out?el('h3',{class:'phone-h',text:'THIS WEEK'}):null,
      here.length?el('ol',{class:'pl-list'},...here.map(x=>row(x,v.items.indexOf(x),v.items))):v.out?null:el('p',{class:'muted',text:'Nothing planned. Add something below, or just get on with it: the plan is only a guide.'}),
      next.length?el('h3',{class:'phone-h',text:'NEXT WEEK'}):null,
      next.length?el('ol',{class:'pl-list'},...next.map(x=>row(x,v.items.indexOf(x),v.items))):null,
      p.done.length?el('p',{class:'pl-done'},'✓ ',`${plural(p.done.length,'thing')} done this week`):null,
      ideas.length?el('div',{class:'pl-ideas-head'},el('h3',{class:'phone-h',text:v.out?'WORTH PLANNING':'WORTH DOING'}),
        el('label',{class:'pl-focus'},el('select',{'aria-label':'What to lean towards',title:'What to lean towards','data-key':'focus',disabled:busy,onchange:e=>on.focus(e.target.value)},...Object.entries(Plan.FOCUS).map(([id,f])=>el('option',{value:id,selected:p.focus===id,text:f.label}))))):null,
      ideas.length?el('ul',{class:'pl-list'},...ideas.map(idea)):null,
      el('div',{class:'pl-buttons'},!v.out&&v.left>0?el('button',{type:'button',class:'ghost-button',disabled:busy,'data-key':'fill',text:'Fill my week',onclick:on.fill}):null,
        v.items.some(x=>x.expires)&&v.items.length>1?el('button',{type:'button',class:'ghost-button',disabled:busy,'data-key':'first',text:'Put what runs out first',onclick:on.first}):null),
      el('label',{class:'pl-auto'},el('input',{type:'checkbox',checked:p.auto,'data-key':'auto',onchange:e=>on.auto(e.target.checked)}),el('span',{text:'Go straight on to the next thing on my plan'}))),
    el('footer',{class:'pl-foot',hidden:!open},
      el('dl',{class:'pl-sums'},el('div',{},el('dt',{text:'Actions remaining'}),el('dd',{text:String(v.left)})),el('div',{},el('dt',{text:v.items.length?'Energy after the plan':'Energy now'}),el('dd',{text:String(v.energy)}))),
      n&&n.go!=='end'?el('button',{type:'button',class:'cta pl-start',disabled:busy,'data-key':'start',onclick:()=>on.start(n)},el('strong',{text:n.goal}),el('small',{text:n.cost}))
        :el('button',{type:'button',class:'cta pl-start',disabled:busy,'data-key':'start',onclick:on.end},el('strong',{text:end}),el('small',{text:`${C.ACTIONS_PER_WEEK} new actions and up to +${C.recovery(state)} energy`}))));
  const body=root.querySelector('.pl-body');if(body)body.scrollTop=scroll;
  if(focus)root.querySelector(`[data-key="${CSS.escape(focus)}"]`)?.focus({preventScroll:true});
}
// The screen after something is finished: what you made, where it is on its way, and the next step.
export function flowCard(x,{onPick,inline=false,close='Return to your place'}){
  const step=(s,cls)=>el('button',{type:'button',class:cls,disabled:!!s.why,onclick:()=>onPick(s)},el('strong',{text:s.label}),el('small',{text:s.why?s.why:s.detail}));
  return el('div',{class:`flow k-${x.kind}${inline?' inline':''}`},
    el('div',{class:'eyebrow',text:x.eyebrow.toUpperCase()}),el('h2',{text:x.title}),x.sub?el('p',{class:'flow-sub',text:x.sub}):null,
    x.stats.length?el('dl',{class:'flow-stats'},...x.stats.map(([k,n])=>el('div',{},el('dt',{text:k}),el('dd',{text:n})))):null,
    x.line?el('p',{class:'flow-line',text:x.line}):null,
    x.steps?el('ol',{class:'flow-steps','aria-label':'Where this song is'},...x.steps.map(s=>el('li',{class:s.state},el('b',{text:s.label}),el('small',{text:s.word})))):null,
    x.primary?step(x.primary,'cta flow-main'):null,
    x.others.length?el('div',{class:'flow-others'},...x.others.map(s=>step(s,'choice'))):null,
    inline?null:el('button',{type:'button',class:'ghost-button flow-home',text:close,onclick:()=>onPick(null)}));
}
// The week you're about to close: what it added up to, what a night's sleep gives back, and what's ahead.
export function recapCard(r,{money,onGo,onStay}){
  const sum=[r.fans?`${r.fans>0?'Gained':'Lost'} ${Math.abs(r.fans).toLocaleString('en-US')} fans`:null,r.cash?`${r.cash>0?'Earned':'Spent'} ${money(Math.abs(r.cash))}${r.cash>0?'':' more than you made'}`:null].filter(Boolean);
  const e=r.energy;
  return el('div',{class:'recap'},
    el('div',{class:'eyebrow',text:'YOUR WEEK'}),el('h2',{text:r.title}),
    el('h3',{class:'phone-h',text:'THIS WEEK YOU'}),
    r.did.length||sum.length?el('ul',{class:'recap-did'},...r.did.map(d=>el('li',{},pic(`assets/ui/activities/${d.icon}.webp`,'pl-icon'),d.text)),...sum.map(t=>el('li',{},el('i',{class:'recap-dot','aria-hidden':'true',text:'✓'}),t))):el('p',{class:'muted',text:'Took it easy. Some weeks are like that.'}),
    el('div',{class:'recap-energy'},el('div',{},el('small',{text:'Energy now'}),el('b',{text:String(e.now)})),el('div',{class:'plus'},el('small',{text:'Weekly recovery'}),el('b',{text:`+${e.back}`})),el('div',{class:'to'},el('small',{text:'Next week'}),el('b',{text:`${e.next}/100`})),el('div',{class:'to'},el('small',{text:'Actions'}),el('b',{text:`${r.actions}/${r.actions}`}))),
    e.from.length?el('p',{class:'muted',text:`Recovery includes ${e.from.join(' and ')}.`}):null,
    r.unused?el('p',{class:'warn',text:`${plural(r.unused,'action')} unused. ${r.unused===1?'It doesn\'t':'They don\'t'} carry over.`}):null,
    r.warning?el('p',{class:'warn',text:r.warning}):null,r.ends?el('p',{class:'muted',text:r.ends}):null,
    r.coming.length?el('h3',{class:'phone-h',text:'COMING UP'}):null,
    r.coming.length?el('ul',{class:'recap-next'},...r.coming.map(x=>el('li',{},el('span',{text:x.text}),el('small',{text:x.when})))):null,
    el('div',{class:'recap-go'},el('button',{type:'button',class:'cta',text:`${r.go} →`,onclick:onGo}),el('button',{type:'button',class:'ghost-button',text:'Not yet',onclick:onStay})));
}
