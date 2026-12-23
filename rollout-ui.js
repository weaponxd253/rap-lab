// The rollout page (rollout.js has the rules): planning the weeks, watching them happen, and the surprise drop.
import {el,fmt,money} from './ui.js';
import * as Ro from './rollout.js';
import * as C from './career.js';
import * as E from './era.js';
import * as Rel from './release.js';
import {region} from './music-world.js';

const quiet=text=>el('p',{class:'muted',text}),pct=n=>`${n>=0?'+':'−'}${Math.abs(Math.round(n*100))}%`;
const FX={street:'street credibility',mainstream:'mainstream appeal',loyalty:'loyalty',respect:'respect',critic:'kinder critics',followers:'followers'};

// view: {draft:{kind,id,weeks,steps,cover,feature}, week}, kept by the caller. act(run, message): change, save, redraw.
// onStart/onSurprise(result) after a plan starts or a surprise is out; onPick(kind,id): plan this one instead.
export function renderRollout({state,view,act,onRender,onSurprise}){
  const live=Ro.current(state),plan=live??view.draft,now=live?Ro.weekOf(state,live):0;
  const btn=(text,run,{why=null,cls=''}={})=>el('button',{type:'button',class:`ghost-button ${cls}`,disabled:!!why,text,onclick:run});
  const date=w=>{const at=(live?.start??C.weekIndex(state))+w;return `${C.dateLabel({startYear:state.startYear,month:Math.floor(at/C.WEEKS_PER_MONTH)})}, week ${at%C.WEEKS_PER_MONTH+1}`;};
  if(!plan)return el('div',{class:'ro'},pick(),history());
  const x=Ro.subject(state,plan.kind,plan.id);if(!x)return el('div',{class:'ro'},pick(),history());
  const f=Ro.forecast(state,plan),last=plan.weeks-1,town=Ro.cities(state,x.best);
  const change=steps=>live?act(()=>Ro.edit(state,steps)):(plan.steps=steps,onRender());

  function pick(){
    const songs=state.songs.filter(s=>s.status==='recorded'&&s.type!=='diss').sort((a,b)=>b.quality-a.quality).slice(0,8),projects=(state.artistry?.projects??[]).filter(p=>p.status==='draft');
    const row=(kind,id,title,what)=>el('button',{type:'button',class:'choice small',onclick:()=>{view.draft=Ro.suggest(state,kind,id,6);view.week=null;onRender();}},el('strong',{text:title}),el('span',{text:what}));
    return el('div',{},el('h3',{class:'team-h',text:'What are you putting out?'}),songs.length||projects.length?el('div',{class:'ro-pick'},...projects.map(p=>{const s=Ro.subject(state,'project',p.id);return row('project',p.id,s.title,`${s.what} · ${s.songs.length} songs`);}),...songs.map(s=>row('song',s.id,s.title,`Single · quality ${s.quality}`))):quiet('Record something first.'));
  }
  // Two meters, in words and numbers. The bar only repeats them.
  const meter=(label,n,kind,then)=>el('div',{class:'ro-meter'},el('div',{},el('span',{text:label}),el('b',{text:`${n} of 100`})),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${n}%`}})),el('strong',{text:Ro.word(n,kind)}),el('small',{class:'muted',text:then}));
  function step(s){
    const d=Ro.STEPS[s.id],song=s.song?state.songs.find(y=>y.id===s.song):null,cost=Ro.price(state,s.id),fixed=live&&(s.done||s.w<now),before=last-s.w,off=Ro.timing(s.id,before)<1;
    const swap=v=>change(plan.steps.map(o=>o===s?{...o,...v}:o));
    return el('li',{class:`ro-step${s.missed?' missed':''}`},el('img',{src:Ro.picture(s.id),alt:''}),el('div',{},el('strong',{text:Ro.name(state,s.id)}),
      s.said?el('span',{class:s.tone==='bad'?'warn':'',text:s.said}):[el('span',{text:d.own?'You do this one':cost?money(cost):'Free'}),off?el('span',{class:'warn',text:before>d.best[1]?'Early. Better closer to the release.':'Late. Better further ahead.'}):null],
      fixed?song?el('span',{text:`"${song.title}"`}):s.city?el('span',{text:region(s.city).name}):null
        :s.id==='single'?el('select',{'aria-label':'Which song',onchange:e=>swap({song:Number(e.target.value)})},...Ro.singles(state,x).map(y=>el('option',{value:y.id,selected:y.id===s.song,text:`"${y.title}" · ${y.quality}`})))
        :d.city?el('select',{'aria-label':`${Ro.name(state,s.id)}: which city`,onchange:e=>swap({city:e.target.value})},...town.map(c=>el('option',{value:c.id,selected:c.id===s.city,text:`${c.name}${c.home?' (home)':''}`}))):null),
      fixed?null:el('button',{type:'button',class:'ro-off','aria-label':`Take ${Ro.name(state,s.id)} out of week ${s.w+1}`,text:'×',onclick:()=>change(plan.steps.filter(o=>o!==s))}));
  }
  function week(w){
    const list=plan.steps.filter(s=>s.w===w),gone=live&&w<now,here=live&&w===now;
    return el('li',{class:`ro-week${gone?' gone':''}${here?' now':''}`},el('header',{},el('strong',{text:`Week ${w+1}${here?' · this week':gone?' · done':''}`}),el('small',{class:'muted',text:date(w)})),
      list.length?el('ul',{},...list.map(step)):el('p',{class:'warn',text:gone?'Nothing happened.':'Nothing planned. People forget.'}),
      gone||list.length>=Ro.SLOTS?null:btn('Add something',()=>{view.week=view.week===w?null:w;onRender();},{cls:'small'}),view.week===w&&!gone&&list.length<Ro.SLOTS?chooser(w):null);
  }
  function chooser(w){
    const before=last-w,options=Ro.available(state,plan.kind).map(id=>{const s={w,id};if(id==='single')s.song=Ro.singles(state,x).find(y=>!plan.steps.some(o=>o.song===y.id))?.id;if(Ro.STEPS[id].city)s.city=town[0].id;return {s,why:Ro.stepBlocked(state,plan,s,plan.steps),good:Ro.timing(id,before)===1};}).filter(o=>!o.why).sort((a,b)=>b.good-a.good);
    return el('div',{class:'ro-chooser',role:'group','aria-label':`Things for week ${w+1}`},...options.map(({s,good})=>{const d=Ro.STEPS[s.id],n=Ro.price(state,s.id),fx=Object.keys(d.fx??{}).filter(k=>k!=='followers'||E.has(state,'social')).map(k=>FX[k]);
      return el('button',{type:'button',onclick:()=>{view.week=null;change([...plan.steps,s].sort((a,b)=>a.w-b.w));}},el('img',{src:Ro.picture(s.id),alt:'',loading:'lazy'}),el('span',{},el('strong',{text:Ro.name(state,s.id)}),el('span',{text:d.blurb}),el('small',{text:[d.own?'You do it':n?money(n):'Free',d.energy?`−${d.energy} energy`:null,good?'good timing':'poor timing',...fx].filter(Boolean).join(' · ')})));}));
  }
  const releaseMonth=Math.floor(((live?.start??C.weekIndex(state))+last)/C.WEEKS_PER_MONTH),drops=Rel.drops(state,releaseMonth),why=live?null:Ro.planBlocked(state,plan);
  const out=el('li',{class:'ro-week out'},el('header',{},el('strong',{text:`Week ${plan.weeks} · release`}),el('small',{class:'muted',text:date(last)})),el('div',{class:'ro-step'},el('img',{src:'assets/business/campaigns/release-icon.webp',alt:''}),el('div',{},el('strong',{text:`"${x.title}" comes out`}),el('span',{text:`On the first day of that week.${drops.length?` ${drops.map(d=>d.name).join(' and ')} ${drops.length===1?'drops':'drop'} that month too.`:''}`}))));
  const meters=el('div',{class:'ro-meters'},live?meter('Awareness now',Math.round(live.aware),'aware',`On course for ${f.aware} by release day`):meter('Awareness on release day',f.aware,'aware','Brings new listeners'),live?meter('Anticipation now',Math.round(live.want),'want',`On course for ${f.want} by release day`):meter('Anticipation on release day',f.want,'want','Brings your fans, and expectations'));
  const effect=el('p',{class:'ro-sum'},el('b',{text:'If it goes to plan: '}),document.createTextNode(`${pct(f.push)} new listeners, ${pct(f.fans-1)} from your fans${f.critic?`, critics +${f.critic}`:''}${f.breakout>1?`, breakout odds ×${f.breakout}`:''}. ${f.cost?`${money(f.you)} ${live?'still to pay':'in all'}, paid week by week${f.label?`; your label covers ${money(f.label)}`:''}.`:'It costs nothing.'}`));
  const risky=Ro.letdown(f.want,x.quality)>.15?el('p',{class:'warn',text:`You're promising a lot for ${x.kind==='song'?'a song':'songs'} of quality ${Math.round(x.quality)}. If people expect more than they get, they'll hold it against you.`}):null;

  if(live){
    const delayWhy=Ro.delayBlocked(state),mine=Ro.yours(state);
    return el('div',{class:'ro'},el('h3',{class:'team-h',text:`"${live.title}" · out in ${Ro.left(state)} ${Ro.left(state)===1?'week':'weeks'}`}),mine.length?el('p',{class:'ro-you',role:'status',text:`This week needs you: ${mine.map(m=>m.what==='shows'?'play a show':'do an interview').join(' and ')} before you end the week.`}):null,meters,effect,risky,
      el('ol',{class:'ro-weeks'},...Array.from({length:last},(_,w)=>week(w)),out),
      live.log.length?el('details',{class:'ro-log'},el('summary',{text:'How it\'s going'}),el('ul',{class:'log'},...live.log.slice(0,12).map(l=>el('li',{class:l.tone},el('span',{text:`Week ${l.w+1}`}),document.createTextNode(`${l.id?`${Ro.name(state,l.id)}: `:''}${l.text}`))))):null,
      el('div',{class:'team-do'},btn('Push it back two weeks',()=>act(()=>Ro.delay(state)),{why:delayWhy}),btn('Put it out next week',()=>{if(confirm('Bring the date forward? Everything after this week is dropped.'))act(()=>Ro.early(state));},{why:Ro.left(state)<=1?'It already is':null}),btn('Call it off',()=>{if(confirm(`Call off the rollout for "${live.title}"? What you've spent is gone.`))act(()=>Ro.cancel(state),'The rollout is off.');})),delayWhy?quiet(delayWhy):null,history());
  }
  const sur=Ro.surprise(state,plan.kind,plan.id),surWhy=Ro.surpriseBlocked(state,plan.kind,plan.id);
  return el('div',{class:'ro'},el('div',{class:'ro-top'},el('h3',{class:'team-h',text:`"${x.title}"`}),btn('Something else',()=>{view.draft=null;onRender();},{cls:'small'})),
    el('div',{class:'ro-length'},el('span',{id:'ro-length',text:'How long'}),el('div',{class:'ng-seg',role:'radiogroup','aria-labelledby':'ro-length'},...Ro.LENGTHS.map(n=>el('button',{type:'button',role:'radio','aria-checked':String(plan.weeks===n),text:`${n} weeks`,onclick:()=>{Object.assign(view,{draft:{...Ro.suggest(state,plan.kind,plan.id,n),cover:plan.cover,feature:plan.feature},week:null});onRender();}}))),btn('Suggest a plan',()=>{Object.assign(view,{draft:{...Ro.suggest(state,plan.kind,plan.id,plan.weeks),cover:plan.cover,feature:plan.feature},week:null});onRender();},{cls:'small'})),
    meters,effect,risky,el('ol',{class:'ro-weeks'},...Array.from({length:last},(_,w)=>week(w)),out),
    el('div',{class:'ro-go'},el('button',{type:'button',class:'cta',disabled:!!why,text:'Start the rollout',onclick:()=>act(()=>{Ro.start(state,plan);Object.assign(view,{draft:null,week:null});},'The rollout has started.')}),el('small',{class:'muted',text:why??`Uses your release action today: ${C.actionCost('release')} action, −${C.ENERGY.release} energy. You can change the weeks ahead as you go.`})),
    el('section',{class:'ro-surprise'},el('img',{src:'assets/business/campaigns/surprise-icon.webp',alt:''}),el('div',{},el('h3',{text:'Or tell nobody'}),el('p',{},el('b',{text:`${sur.word}. `}),document.createTextNode(`${sur.why.join(' ')} About ${pct(sur.push)} new listeners and ${pct(sur.fans-1)} from your fans. Costs nothing, and nobody can be let down.`)),btn('Drop it tonight',()=>{if(confirm(`Put "${x.title}" out right now, with no warning?`)){let r=null;act(()=>{r=Ro.surpriseDrop(state,plan.kind,plan.id,Math.random,{cover:plan.cover??null,feature:plan.feature??null});view.draft=null;});if(r)onSurprise(plan.kind,r);}},{why:surWhy}),surWhy?el('small',{class:'muted',text:surWhy}):null)),history());

  function history(){
    const list=Ro.past(state);if(!list.length)return null;
    return el('details',{class:'ro-log'},el('summary',{text:'Past rollouts'}),el('ul',{class:'money-list plain'},...list.map(r=>el('li',{},el('div',{},el('strong',{text:`"${r.title}"`}),el('span',{text:r.surprise?`Surprise drop · ${r.word.toLowerCase()}`:`${r.weeks} weeks · awareness ${r.aware}, anticipation ${r.want} · ${pct(r.push/100)} new listeners · ${r.spent?money(r.spent):'nothing'} spent${r.letdown?' · people expected more':''}`})),el('b',{text:fmt(r.streams)})))));
  }
}
