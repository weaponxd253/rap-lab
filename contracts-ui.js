// The contract pages (contracts.js and deal-types.js have the rules): comparing deals, and the pieces of the negotiation
// and the deal card that show the clauses.
import * as Team from './team.js';
import {el,money} from './ui.js';
import * as K from './contracts.js';
import * as L from './labels.js';
import {DEAL_TYPES,ORDER,FIRST_FOUR,NOTE,CLAUSES,clause,clauseOf,matters,advanceParts,examples,stepRevenue,revenueStep} from './deal-types.js';

const full=n=>`${n<0?'−':''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const MAIN_ICON={advance:'advance',royalty:'royalty',commit:'albums',masters:'masters',marketing:'marketing',control:'creative-control'};
export const icon=id=>el('img',{class:'clause-icon',src:`assets/business/${id==='after'?'rights':'clauses'}/${MAIN_ICON[id]??clauseOf(id)?.icon??id}.webp`,alt:'',loading:'lazy'});
export const typeArt=(type,cls='deal-art')=>DEAL_TYPES[type]?.art?el('img',{class:cls,src:`assets/business/contracts/${DEAL_TYPES[type].art}.webp`,alt:'',loading:'lazy'}):null;
export const choiceName=(term,v)=>term.names?.[v]??K.CHOICE_LABEL[v]??v;
export function termText(term,t){
  const v=t[term.id];
  return term.id==='commit'?`${v.n} ${v.unit}${v.n===1?'':'s'}`:term.id==='months'?`${v} months`:term.id==='royalty'?`${v}%`:term.kind==='money'?v?money(v):'None':choiceName(term,v);
}
// The clauses of a signed deal or an offer, each with what it means.
export function clauseList(deal,{skip=[]}={}){
  return el('ul',{class:'clause-list'},...CLAUSES.filter(c=>c.kind==='choice'&&!skip.includes(c.id)&&matters(c.id,deal.masters)).map(c=>{const v=clause(deal,c.id);
    return el('li',{},icon(c.id),el('div',{},el('strong',{text:`${c.label}: ${c.names[v].toLowerCase()}`}),el('span',{text:c.does[v]})));}));
}
// How an advance arrives, in one line.
export function advanceText(total,commit){
  if(!total)return 'None';const {now,later}=advanceParts(total,commit.unit,commit.n);
  return later.length?`${money(total)}: half on signing, then ${later.length===1?`${money(later[0].amount)} with the album`:`about ${money(later[0].amount)} with each album`}`:money(total);
}
export const exitText=d=>({costly:'what you owe plus half of the advance paid so far',standard:'what you owe plus a quarter of the advance paid so far',fair:'only what you owe'})[clause(d,'exit')];

// Bars from the same zero line. One colour: the length says it, and the number is next to it.
function bars(rows,best){
  const top=Math.max(1,...rows.map(r=>r.proceeds));
  return el('ul',{class:'compare-bars'},...rows.map(r=>el('li',{class:r===best?'best':null},
    el('span',{class:'compare-name'},el('strong',{text:r.name}),el('small',{text:r.note})),
    el('span',{class:'compare-track','aria-hidden':'true'},el('i',{style:{width:`${Math.max(0,r.proceeds)/top*100}%`}})),
    el('b',{class:r.proceeds<0?'down':null,text:full(r.proceeds)}),r===best?el('em',{text:'Most money'}):null)));
}
const a=x=>`${/^[aeiou]/i.test(x.label)?'an':'a'} ${x.label.toLowerCase()}`;
// view: {page, revenue, yearly, all}, kept by the caller.
export function renderCompare({state,view,onRender}){
  const offers=state.labels?.offers??[];if(view.page==='offers'&&!offers.length)view.page='example';view.page??=offers.length?'offers':'example';
  const tab=(id,text)=>el('button',{type:'button',class:`hub-tab${view.page===id?' on':''}`,'aria-pressed':String(view.page===id),text,onclick:()=>{view.page=id;onRender();}});
  const tabs=el('div',{class:'compare-tabs'},...(offers.length?[tab('offers',`Your offers (${offers.length})`)]:[]),tab('example','An example project'),tab('kinds','Every kind of deal'));
  // The slider redraws only what it changes, so it never loses your finger.
  const slider=(label,value,lo,hi,draw,keep)=>{
    const out=el('output',{text:full(value)}),body=el('div',{class:'compare-body'}),show=v=>{out.textContent=full(v);body.replaceChildren(...draw(v).filter(Boolean));};show(value);
    return [el('label',{class:'compare-slider'},el('span',{},document.createTextNode(label),out),el('input',{type:'range',min:'0',max:'100',step:'1',value:String(revenueStep(value,lo,hi)),'aria-valuetext':full(value),oninput:e=>{const v=stepRevenue(+e.target.value,lo,hi);keep(v);e.target.setAttribute('aria-valuetext',full(v));show(v);}})),body];
  };
  const PAGES={
    example:()=>[el('p',{class:'muted',text:'One project, the same income, under different deals. Move the slider: what pays best changes with how well the record does.'}),
      ...slider('The project brings in ',view.revenue??1e6,5e4,5e6,r=>{
        const rows=examples(r,view.all?undefined:FIRST_FOUR).map(x=>({...x,name:x.label,note:`${x.share}% yours · ${x.advance?`${full(x.advance)} advance`:'no advance'} · ${x.cost?`you pay ${full(x.cost)}`:'they pay the costs'}`})),best=[...rows].sort((a,b)=>b.proceeds-a.proceeds)[0];
        return [bars(rows,best),el('p',{text:best.advance&&best.proceeds===best.advance?`At this size the advance is the best part: ${a(best)} pays you before anyone knows if the record sells.`:`At this size ${a(best)} pays the most.${best.cost?` It's also ${full(best.cost)} of your own money gone if the record flops.`:''}`})];
      },v=>{view.revenue=v;}),
      el('button',{type:'button',class:'link-button',text:view.all?'Only the main four':'Show all eight',onclick:()=>{view.all=!view.all;onRender();}}),
      el('p',{class:'muted small',text:NOTE})],
    offers:()=>{
      const base=K.yearlyGross(state),lo=Math.max(1000,base/10),hi=base*20;
      const cols=K.compareOffers(state,base).rows,terms=K.TERMS,rank=(t,v,c)=>!matters(t.id,c.terms.masters)?9:t.kind==='choice'?t.options.indexOf(v):t.id==='commit'?-v.n:t.id==='months'?-v:v;
      return [el('p',{class:'muted',text:`Your music brings in about ${money(base)} a year before anyone takes a share. Move the slider to see what each offer pays you if it does better or worse.`}),
        ...slider('Your music brings in, a year ',view.yearly??base,lo,hi,r=>{
          const c=K.compareOffers(state,r);return [bars(c.rows.map(x=>Object.assign(x,{note:x.id==='independent'?'You pay for everything':`${L.DEAL_TYPES[x.type].label} · ${x.terms.advance?`${money(x.terms.advance)} advance`:'no advance'} · ${x.terms.months} months`})),c.top),...c.lines.map(t=>el('p',{text:t}))];
        },v=>{view.yearly=v;}),
        el('p',{class:'muted small',text:'What you\'d keep for each year of the deal, after paying your own costs. It assumes you deliver every album, so the whole advance is paid. It doesn\'t count what a label\'s marketing might add, or a 360 deal\'s share of your shows.'}),
        el('h3',{class:'phone-h',text:'THE TERMS SIDE BY SIDE'}),
        el('div',{class:'compare-scroll',tabindex:'0',role:'region','aria-label':'The terms side by side'},el('table',{class:'compare-table'},
          el('thead',{},el('tr',{},el('th',{text:'Term'}),...cols.map(c=>el('th',{scope:'col',text:c.name})))),
          el('tbody',{},...terms.map(t=>{const vs=cols.map(c=>rank(t,c.terms[t.id],c)),mine=vs.slice(1),top=Math.max(...mine),mark=mine.length>1&&mine.some(v=>v<top);
            return el('tr',{},el('th',{scope:'row'},icon(t.id),document.createTextNode(t.id==='commit'?'You owe':t.label)),...cols.map((c,i)=>el('td',{class:i&&mark&&vs[i]===top?'best':null},document.createTextNode(i||!['commit','months','renew','exit','exclusive','after'].includes(t.id)?matters(t.id,c.terms.masters)?termText(t,c.terms):'Always yours':'—'),i&&mark&&vs[i]===top?el('small',{text:'best'}):null)));})))),
        el('p',{class:'muted small',text:NOTE})];
    },
    kinds:()=>[el('div',{class:'deal-kinds'},...ORDER.map(id=>{const t=DEAL_TYPES[id];
      const who=L.LABELS.filter(l=>L.WRITES[l.id].includes(id)),ready=who.filter(l=>!L.typeBlocked(state,l.id,id));
      return el('article',{class:'deal-kind'},typeArt(id)??el('img',{class:'deal-art',src:'assets/business/clauses/creative-control.webp',alt:'',loading:'lazy'}),el('div',{},el('strong',{text:t.label}),el('p',{text:t.blurb}),
        el('ul',{},...t.pros.map(x=>el('li',{class:'up',text:x})),...t.cons.map(x=>el('li',{class:'down',text:x}))),
        id==='independent'?null:el('small',{text:`Written by ${who.map(l=>l.short).join(', ')}.${ready.length?'':` ${L.typeBlocked(state,who[0].id,id)}`}`})));})),
      el('p',{class:'muted small',text:'When you sit down with a label you can ask for another kind of deal, once.'})]
  };
  return el('div',{class:'compare'},tabs,...PAGES[view.page]().filter(Boolean));
}

// ---------- at the negotiating table ----------
export function leverageBlock(state,offerId){
  return el('section',{class:'ng-leverage'},el('header',{},icon('leverage'),el('strong',{text:'What you bring to the table'})),
    el('ul',{},...K.leverage(state,offerId).map(x=>el('li',{},el('span',{text:x.label}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${Math.round(x.value*100)}%`}})),el('small',{text:x.text})))));
}
export function lawyerChoices(state,o,hire){
  const own=Team.reader(state);
  return el('div',{class:'ng-lawyers'},own?el('button',{type:'button',class:'choice small',onclick:()=>hire('staff')},el('strong',{text:`${own.name} · on your team`}),el('span',{text:'Your own attorney. No bill.'})):null,...K.ATTORNEYS.map(a=>{const fee=K.lawyerFee(o,a.id),poor=state.cash<fee;
    return el('button',{type:'button',class:'choice small',disabled:poor,onclick:()=>hire(a.id)},el('strong',{text:`${a.name} · ${full(fee)}`}),el('span',{text:poor?'You can\'t afford that.':a.blurb}));}));
}
export function otherDeals(state,offerId,ask){
  const list=K.structures(state,offerId);if(!list.length)return null;
  return el('details',{class:'ng-other'},el('summary',{text:'Ask for another kind of deal'}),el('p',{class:'muted small',text:'They\'ll hear it once. A no costs a point of patience. A yes means new terms from scratch.'}),
    el('div',{class:'ng-lawyers'},...list.map(s=>el('button',{type:'button',class:'choice small',disabled:!!s.blocked,onclick:()=>ask(s)},typeArt(s.type,'doc-icon'),el('strong',{text:s.label}),el('span',{text:s.blocked??`${s.pros[0]}. ${K.estimate(state,s.chance).text}.`})))));
}
