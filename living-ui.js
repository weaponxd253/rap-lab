// Where you live, on the page (living.js has the rules): the home you're in, the ones you own, and what's going.
import {el,money} from './ui.js';
import * as L from './living.js';
import * as C from './career.js';
import * as Nx from './next.js';

const usd=x=>`${x<0?'−':''}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`,quiet=text=>el('p',{class:'muted',text});
const pic=(type,cls='lv-pic')=>el('img',{class:cls,src:L.picture(type),alt:'',width:800,height:450,loading:'lazy'}),icon=n=>el('img',{class:'lv-icon',src:`assets/homes/icons/${n}.webp`,alt:''});
export const AGENT={name:'Vivian Marlowe',title:'Real estate agent',portraits:'assets/npcs/realtor/portraits.webp'};
const pct=x=>`${(x*100).toFixed(1)}%`;

// view: {page, id, how}, kept by the caller. act(run, message): change, save and redraw. face: play.js's portrait.
export function renderLiving({state,view,act,onRender,face}){
  const here=L.current(state),h=L.kind(here.type),list=L.listings(state),own=L.owned(state),risk=L.risk(state),date=m=>C.dateLabel({startYear:state.startYear,month:m});
  if(!['home','find'].includes(view.page))view.page='home';
  const btn=(text,run,{why=null,cls='',sub=null}={})=>el('button',{type:'button',class:`choice small ${cls}`,disabled:!!why,onclick:run},el('strong',{text}),sub||why?el('span',{text:why??sub}):null);
  const fact=(ic,k,v)=>el('div',{class:'lv-fact'},icon(ic),el('span',{},el('small',{text:k}),el('strong',{text:v})));
  const tabs=el('div',{class:'hub-tabs'},...[['home','Your homes'],['find','Find a place']].map(([id,text])=>el('button',{type:'button',class:`hub-tab${view.page===id?' on':''}`,'aria-pressed':String(view.page===id),text,onclick:()=>{Object.assign(view,{page:id,id:null});onRender();}})));
  const rest=n=>n?`+${n} energy a week`:'No extra rest';

  // ---------- where you are ----------
  const mortgage=x=>{const l=L.loan(state,x);return l?`${usd(l.monthly)} a month, ${money(l.left)} left`:null;};
  const now=()=>el('section',{class:'lv-now'},pic(here.type,'lv-hero'),el('div',{},el('span',{class:'eyebrow',text:'YOU LIVE HERE'}),el('h3',{text:L.title(here)}),quiet(h.line),
    el('div',{class:'lv-facts'},here.renting?fact('rent','Rent',`${usd(here.rent)} a month`):here.owned?fact('payment','Bills',`${usd(L.bills(state,here))} a month`):fact('payment','Cost','Part of your usual bills'),fact('rest','Rest',rest(h.comfort)),
      here.owned?fact('insured','Worth',money(L.value(state,here))):null,here.owned&&mortgage(here)?fact('mortgage','Mortgage',mortgage(here)):null),
    here.renting?quiet(`Since ${date(here.since)}. The rent is looked at again in ${date(here.raise)}.`):null,
    here.type!=='apartment'&&here.renting?btn('Move back to your first apartment',()=>{if(confirm('Give up this place and move back to your first apartment?'))act(()=>L.moveTo(state,'apartment'),'Back where it started.');},{why:L.moveBlocked(state,'apartment'),sub:`${Nx.cost(state,'move')} · ends the rent`}):null));
  function owned(x){
    const lived=here.owned&&here.id===x.id,s=L.saleOf(state,x),said=`Sell ${L.title(x)} for ${usd(s.price)}? The fees are ${usd(s.fee)}${s.owe?` and the bank gets ${usd(s.owe)}`:''}, so ${s.keep>=0?`you keep ${usd(s.keep)}`:`you pay ${usd(-s.keep)}`}.`;
    return el('li',{class:'lv-card'},pic(x.type),el('div',{class:'lv-body'},el('h4',{text:L.title(x)}),el('p',{class:'muted',text:lived?'You live here.':x.let?`Rented out for ${usd(L.letFor(state,x))} a month.`:'Empty.'}),
      el('dl',{class:'mr-facts'},el('dt',{text:'Worth now'}),el('dd',{text:usd(L.value(state,x))}),el('dt',{text:'You paid'}),el('dd',{text:`${usd(x.paid)} in ${date(x.since)}`}),el('dt',{text:'Bills'}),el('dd',{text:`${usd(L.bills(state,x))} a month`}),...(mortgage(x)?[el('dt',{text:'Mortgage'}),el('dd',{text:mortgage(x)})]:[])),
      el('div',{class:'lv-do'},lived?null:btn('Move in',()=>act(()=>L.moveTo(state,x.id),'Welcome home.'),{why:L.moveBlocked(state,x.id),sub:`${Nx.cost(state,'move')} · ${usd(L.moveCost(state,x.type))}`}),
        lived?btn('Move back to your first apartment',()=>act(()=>L.moveTo(state,'apartment'),'Back where it started.'),{why:L.moveBlocked(state,'apartment'),sub:`${Nx.cost(state,'move')} · you keep this one`}):btn(x.let?'Take it back':'Rent it out',()=>act(()=>L.setLet(state,x.id,!x.let),x.let?'It\'s yours again.':'You have tenants.'),{why:L.letBlocked(state,x.id),sub:x.let?'The tenants leave this month':`About ${usd(L.letFor(state,x))} a month`}),
        btn(`Sell for ${money(s.price)}`,()=>{if(confirm(said))act(()=>L.sell(state,x.id),r=>`Sold. ${usd(Math.abs(r.gain))} ${r.gain>=0?'more':'less'} than you paid.`);},{why:L.sellBlocked(state,x.id),sub:`${s.keep>=0?`You keep ${money(s.keep)}`:`You pay ${money(-s.keep)}`} · ${Nx.cost(state,'negotiate')}`}))));
  }

  // ---------- what's going ----------
  function listing(x){
    const k=L.kind(x.type),open=view.id===x.id,ways=[1,...L.DOWN],down=ways.includes(view.how)?view.how:L.buyBlocked(state,x.id,1)&&!L.buyBlocked(state,x.id,.2)?.2:1,t=L.terms(state,x,down),why=L.buyBlocked(state,x.id,down),whyRent=x.rent==null?null:L.rentBlocked(state,x.id);
    return el('li',{class:`lv-card${open?' open':''}`},pic(x.type),el('div',{class:'lv-body'},el('h4',{text:L.title(x)}),el('p',{class:'lv-price',text:`${money(x.price)}${x.rent!=null?` · or ${usd(x.rent)} a month`:' · for sale only'}`}),el('p',{class:'muted',text:`${k.line} ${x.note}`}),el('p',{class:'lv-rest'},icon('rest'),el('span',{text:rest(k.comfort)})),
      open?el('div',{},el('div',{class:'ng-seg',role:'radiogroup','aria-label':'How to pay'},...ways.map(w=>el('button',{type:'button',role:'radio','aria-checked':String(w===down),text:w===1?'Pay it all':`${w*100}% down`,onclick:()=>{view.how=w;onRender();}}))),
        el('dl',{class:'mr-facts'},el('dt',{text:'Now'}),el('dd',{text:`${usd(t.now)}, with ${usd(t.closing)} in fees`}),...(t.borrow?[el('dt',{text:'Mortgage'}),el('dd',{text:`${usd(t.monthly)} a month for 15 years, at ${pct(t.rate)}`})]:[]),el('dt',{text:'Bills'}),el('dd',{text:`About ${usd(t.bills)} a month`}),el('dt',{text:'Then'}),el('dd',{text:`Moving in is separate: ${Nx.cost(state,'move')}, ${usd(L.moveCost(state,x.type))}`})),
        btn('Buy it',()=>{if(confirm(`Buy ${L.title(x)}? ${usd(t.now)} now${t.borrow?`, then ${usd(t.monthly)} a month`:''}.`))act(()=>L.buy(state,x.id,down),()=>{Object.assign(view,{page:'home',id:null,how:null});return 'It\'s yours. Move in when you\'re ready.';});},{why,cls:'primary',sub:Nx.cost(state,'negotiate')})):null,
      el('div',{class:'lv-do'},x.rent!=null?btn('Rent it',()=>{if(confirm(`Move to ${L.title(x)} for ${usd(x.rent)} a month?${here.renting?' You give up the place you rent now.':here.owned?' You keep the home you own.':''}`))act(()=>L.rent(state,x.id),()=>{Object.assign(view,{page:'home',id:null});return 'Welcome home.';});},{why:whyRent,sub:`${Nx.cost(state,'move')} · ${usd(L.moveCost(state,x.type))} to move`}):null,
        el('button',{type:'button',class:'ghost-button','aria-expanded':String(open),text:open?'Close':'What buying takes',onclick:()=>{Object.assign(view,{id:open?null:x.id,how:null});onRender();}}))));
  }
  const says=`${L.climate(state)} ${L.better(state)?`On what you have, you could look at ${L.kind(L.better(state)).short}.`:here.type==='apartment'?'No hurry. Look all you like, it\'s free.':'You\'re well placed where you are.'}`;
  return el('div',{class:'lv'},tabs,risk?el('p',{class:'warn',text:`You're in the red. ${risk===1?'One more month':`${risk} more months`} like this and you lose ${here.renting||here.owned?'your home':'a home'}.`}):null,
    ...(view.page==='home'?[now(),own.length?el('h3',{text:own.length===1?'The home you own':'The homes you own'}):null,own.length?el('ul',{class:'lv-list'},...own.map(owned)):null,
        el('button',{type:'button',class:'ghost-button',text:'See what\'s for rent and sale',onclick:()=>{view.page='find';onRender();}}),quiet('You always have your first apartment. Losing a home never ends a career.')]
      :[el('div',{class:'lv-agent'},face(AGENT.portraits,L.better(state)?'pleased':'neutral','message-face lv-face'),el('div',{},el('strong',{text:`${AGENT.name} · ${AGENT.title}`}),el('p',{text:`“${says}”`}))),
        el('ul',{class:'lv-list'},...list.map(listing)),quiet(`Homes in ${L.city(state)}. The list changes in ${date(state.living.refresh)}. Looking is free.`)]));
}
