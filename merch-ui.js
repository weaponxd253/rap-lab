// The merch shop (merch.js, sponsors.js have the rules): what you sell, who pays you to be seen, and your own clothing company.
import {el,fmt,money} from './ui.js';
import * as M from './merch.js';
import * as S from './sponsors.js';
import * as C from './career.js';
import * as Img from './image.js';
import {inflation} from './tour.js';

const quiet=text=>el('p',{class:'muted',text}),warn=text=>el('p',{class:'warn',text}),n=x=>Math.round(x).toLocaleString('en-US'),usd=x=>`${x<0?'−':''}$${Math.abs(x)<100&&x%1?Math.abs(x).toFixed(2):n(Math.abs(x))}`;
const ART={shop:'merch',sponsors:'handshake',brand:'fashion'};

// view: {page, draft, name, style, take, songs}, kept by the caller. act(run, message): change, save and redraw.
export function renderMerch({state,view,act,onRender}){
  const m=M.ensure(state),s=S.ensure(state),date=x=>C.dateLabel({startYear:state.startYear,month:x}),todo=S.open(state).filter(x=>x.own).length+s.offers.length;
  const btn=(text,run,{why=null,cls='',label=null}={})=>el('button',{type:'button',class:`ghost-button ${cls}`,disabled:!!why,text,'aria-label':label,onclick:run}),because=why=>why?el('small',{class:'muted',text:why}):null;
  const seg=(label,options,now,set)=>el('div',{class:'mr-field'},el('span',{id:`mr-${label.replace(/\W/g,'')}`,text:label}),el('div',{class:'ng-seg',role:'radiogroup','aria-labelledby':`mr-${label.replace(/\W/g,'')}`},...options.map(([v,text])=>el('button',{type:'button',role:'radio','aria-checked':String(v===now),text,onclick:()=>set(v)}))));
  const dl=rows=>el('dl',{class:'mr-facts'},...rows.filter(Boolean).flatMap(([k,v])=>[el('dt',{text:k}),el('dd',{text:v})]));
  const PAGES=[['shop','What you sell'],['sponsors',`Sponsors${todo?` (${todo})`:''}`],['brand',m.brand?.name??'Your own clothes']];
  if(!PAGES.some(([id])=>id===view.page))view.page='shop';
  const tabs=el('div',{class:'feed-tabs'},...PAGES.map(([id,label])=>el('button',{type:'button',class:`hub-tab${view.page===id?' on':''}`,'aria-pressed':String(view.page===id),text:label,onclick:()=>{view.page=id;onRender();}})));
  const intro=(text,...more)=>el('div',{class:'mr-intro'},el('img',{src:`assets/business/brand/${ART[view.page]}.webp`,alt:''}),el('div',{},el('p',{text}),...more));

  // ---------- the shop ----------
  function item(l){
    const d=M.demand(state,l,{crowd:0}),run=M.RUNS.includes(view.more?.[l.id])?view.more[l.id]:M.runFor(d.n),why=M.againBlocked(state,l.id,run),months=d.n>=1?l.left/d.n:null;
    return el('li',{class:`mr-item${l.left?'':' out'}`},el('header',{},el('strong',{text:l.title}),el('span',{text:[l.limited?'Limited run':null,`${usd(l.sells)} each`,`${M.QUALITY[l.quality].label.toLowerCase()} quality`].filter(Boolean).join(' · ')})),
      el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${100*l.left/Math.max(1,l.made)}%`}})),
      el('p',{},el('b',{text:l.left?`${n(l.left)} left of ${n(l.made)}`:'Sold out'}),document.createTextNode(l.left?months==null||months>24?'. Hardly selling now.':`. About ${n(Math.min(d.n,l.left))} a month${months>1?`, so ${Math.ceil(months)} months' worth`:''}.`:'.')),
      l.tour?quiet('What you brought home from the road.'):quiet(`Made ${money(l.revenue)} so far. Cost ${money(l.cost)}.`),
      el('div',{class:'mr-do'},l.limited||l.tour?null:el('label',{class:'mr-more'},document.createTextNode('Make more '),el('select',{'aria-label':`How many more: ${l.title}`,onchange:e=>{(view.more??={})[l.id]=Number(e.target.value);onRender();}},...M.RUNS.map(r=>el('option',{value:r,selected:r===run,text:`${n(r)} · ${money(M.again(state,l.id,r))}`})))),
        l.limited||l.tour?null:btn('Order',()=>act(()=>M.reorder(state,l.id,run),`${n(run)} more on the way.`),{why,cls:'small',label:`Order ${n(run)} more: ${l.title}`}),
        l.left?btn(`Clear out · ${money(M.clearance(l))}`,()=>{if(confirm(`Sell the last ${n(l.left)} for ${money(M.clearance(l))}?`))act(()=>M.clear(state,l.id,'sell'));},{cls:'small'}):null,l.left?btn('Give them away',()=>{if(confirm(`Give the last ${n(l.left)} to fans? You get loyalty, not money.`))act(()=>M.clear(state,l.id,'give'),'Fans will remember it.');},{cls:'small'}):null));
  }
  function form(){
    const list=M.products(state),recs=M.records(state),designs=M.designs(state),d=view.draft;d.product=list.includes(d.product)?d.product:'tee';
    const p=M.PRODUCTS[d.product];if(p.project){d.ref=recs.some(a=>a.id===d.ref)?d.ref:recs[0]?.id;d.design=designs.find(x=>x.id==='classic')?.now&&state.month-(recs.find(a=>a.id===d.ref)?.month??state.month)>=120?'classic':'cover';}
    else if(!designs.find(x=>x.id===d.design)?.now)d.design='name';
    if(p.only)d.limited=true;const x={...d,run:0};d.run=M.RUNS.includes(d.run)?d.run:M.runFor(M.demand(state,{...x,id:null,month:null}).n*(d.limited?.6:1.4));
    const q=(!p.project||d.ref!=null)?M.quote(state,d):null,why=M.orderBlocked(state,d),set=v=>{Object.assign(d,v);onRender();};
    return el('section',{class:'mr-form'},el('h3',{class:'team-h',text:'Make something new'}),
      el('div',{class:'mr-pick',role:'group','aria-label':'What to make'},...list.map(id=>{const y=M.PRODUCTS[id],off=y.fans>state.fans||y.project&&!recs.length;return el('button',{type:'button','aria-pressed':String(id===d.product),onclick:()=>set({product:id,run:null,limited:false,ref:null})},el('strong',{text:M.productName(state,id)}),el('span',{text:off?y.project&&!recs.length?'You need a project out first.':`Makes sense from ${fmt(y.fans)} fans.`:y.blurb}));})),
      p.project?recs.length?el('label',{class:'mr-field'},el('span',{text:'Which record'}),el('select',{onchange:e=>set({ref:Number(e.target.value)||e.target.value,run:null})},...recs.map(a=>el('option',{value:a.id,selected:a.id===d.ref,text:a.title})))):null
        :el('div',{},el('h4',{class:'mr-h',text:'What goes on it'}),el('div',{class:'mr-pick',role:'group','aria-label':'What goes on it'},...designs.map(y=>el('button',{type:'button',disabled:!y.now,'aria-pressed':String(y.id===d.design),onclick:()=>set({design:y.id,ref:y.now?.ref??null,run:null})},el('strong',{text:y.now?.about?`${y.label}: ${y.now.about}`:y.label}),el('span',{text:y.now?`${y.blurb} ${y.now.fit>=1.15?'People want this one.':y.now.fit>=.9?'':'Not much call for it now.'}`:{line:'You need a song people know by heart.',feud:'You aren\'t fighting with anyone.',cover:'You need a project out first.',classic:'You need a project that\'s at least ten years old.'}[y.id]}))))),
      el('div',{class:'mr-fields'},seg('Quality',Object.entries(M.QUALITY).map(([k,v])=>[k,v.label]),d.quality,v=>set({quality:v})),seg('Price',Object.entries(M.PRICES).map(([k])=>[k,`${M.PRICES[k].label} · ${usd(M.unitPrice(state,{...d,price:k}))}`]),d.price,v=>set({price:v})),
        p.only?null:seg('How it sells',[[false,'Keep it in stock'],[true,'Limited run']],!!d.limited,v=>set({limited:v,run:null})),el('label',{class:'mr-field'},el('span',{text:'How many'}),el('select',{onchange:e=>set({run:Number(e.target.value)})},...M.RUNS.map(r=>el('option',{value:r,selected:r===d.run,text:n(r)}))))),
      d.limited?quiet(`Costs more, sells fast in the first month and is never made again. ${M.rare(state)<1?'You\'ve had others this year, so this one means less.':'Fans love a run that sells out.'}`):null,d.quality==='cheap'?quiet('Some people will find out how cheap they are.'):null,
      q?dl([['Costs',`${usd(q.cost)} now, ${usd(q.unit)} each`],['First month',`About ${n(q.first)} sold`],['Then',q.left?`${n(q.sells)} sold in ${q.months} months, ${n(q.left)} left in boxes`:`All gone in about ${q.months} ${q.months===1?'month':'months'}`],['Profit if so',usd(q.profit)]]):null,
      q&&q.profit<0?warn('At this size you lose money.'):q&&(q.months>14||q.left)?warn('That\'s a lot of boxes. A smaller run is safer.'):null,
      p.project&&q&&q.unit>M.unitCost(state,{...d,ref:null})*1.01?quiet('Your label owns this record, so you have to buy the copies from them.'):null,
      el('div',{class:'mr-do'},btn(q?`Order ${n(d.run)} · ${money(q.cost)}`:'Order',()=>act(()=>{M.order(state,d);view.draft=null;},'Ordered. It goes on sale now.'),{why,cls:'primary'}),btn('Not now',()=>{view.draft=null;onRender();}),because(why??'Takes one action and 5 energy.')));
  }
  function shop(){
    const places=M.places(state),last=m.last,boxes=m.lines.reduce((k,l)=>k+l.left,0),others=m.lines.filter(l=>l.left||!l.limited);
    return el('div',{},intro(m.lines.length?`${n(boxes)} things in stock. ${last?`Last month you sold ${n(last.sold)} for ${money(last.revenue)}${last.storage?`, and paid ${money(last.storage)} for storage`:''}.`:'The first sales come at the end of the month.'}`:'Pay for a run up front, sell it over the months that follow. What you make is yours: no label takes a cut of it.',m.revenue?quiet(`${n(m.sold)} sold in your career. ${money(m.revenue)} in, ${money(m.spent)} out.`):null,view.draft?null:btn('Make something new',()=>{view.draft={product:'tee',design:'name',ref:null,quality:'good',price:'fair',limited:false,run:null};onRender();},{cls:'primary'})),
      view.draft?form():null,
      others.length?el('div',{},el('h3',{class:'team-h',text:'On sale'}),el('ul',{class:'mr-items'},...others.map(item))):null,
      el('h3',{class:'team-h',text:'Where it sells'}),el('ul',{class:'mr-places'},el('li',{},el('div',{},el('strong',{text:'Your shows'}),el('span',{class:'muted',text:'The table by the door. The venue keeps 20%. A tour carries its own boxes.'})),el('b',{text:'Always'})),
        ...places.map(p=>{const fresh=!(p.id in m.places)&&p.cost;return el('li',{},el('div',{},el('strong',{text:p.label}),el('span',{class:'muted',text:`${p.blurb} Reaches ${p.serves>=.6?'most':p.serves>=.4?'many':'some'} of your fans.`})),btn(p.on?'Stop selling there':fresh?`Set it up · ${money(p.cost)}`:'Sell there',()=>act(()=>M.openPlace(state,p.id,!p.on)),{cls:'small',why:fresh&&state.cash<p.cost?'cash':null,label:`${p.on?'Stop selling at':'Sell through'}: ${p.label}`}));})),
      m.history.length?el('details',{class:'mr-log'},el('summary',{text:'Runs that are gone'}),el('ul',{},...m.history.map(h=>el('li',{text:`${h.title} · ${date(h.first)} · ${n(h.sold)} of ${n(h.made)} sold · ${money(h.revenue-h.cost)} ${h.revenue>=h.cost?'profit':'loss'}${h.cleared==='give'?' · the rest given away':h.cleared?' · the rest cleared out':''}`})))):null);
  }

  // ---------- sponsors ----------
  const a=S.audience(state);
  const want=b=>Object.keys(b.wants).map(k=>S.WANTS[k]).join(', '),head=(b,sub)=>el('header',{},el('img',{src:S.picture(b),alt:''}),el('div',{},el('strong',{text:b.name}),el('span',{text:sub})));
  const terms=(b,o)=>[...(S.upfrontOf(state,o)?[['When you sign',money(S.upfrontOf(state,o))]]:[]),['Pays',b.deal==='tour'?`About ${money(S.offerPay(state,o)*.45)} for each night you play`:`About ${money(S.offerPay(state,o))} a month${b.deal==='collab'?' at first, by what it sells':''}`],['For',`${o.months} months`],['Asks for',o.duties.map((x,i)=>i?S.duty(x.k).label.toLowerCase():S.duty(x.k).label).join(', ')],['Won\'t stand for',b.calm>=70?'Very little. They can live with headlines.':b.calm>=45?'A scandal':'Controversy of almost any kind'],...(state.deal?.cut?[['Your label takes',`${state.deal.cut}%`]]:[])];
  function offer(o){
    const b=S.sponsor(o.id),why=S.signBlocked(state,o.id);
    return el('li',{class:'mr-deal offer'},head(b,`${b.kind[0].toUpperCase()+b.kind.slice(1)} · ${o.renewal?'wants to go again':'an offer'} · ${o.expires-state.month<=1?'runs out this month':`runs out in ${o.expires-state.month} months`}`),el('p',{text:b.line}),dl(terms(b,o)),
      o.asked?quiet(o.asked.yes?`They agreed to ${S.ASKS[o.asked.what].label.toLowerCase()}.`:`They said no to ${S.ASKS[o.asked.what].label.toLowerCase()}. This is the offer.`)
        :el('div',{class:'mr-ask'},el('span',{text:'You can ask for one thing:'}),...Object.entries(S.ASKS).map(([k,v])=>btn(v.label,()=>act(()=>{const r=S.ask(state,o.id,k);view.said=r==='gone'?`${b.name} took the offer back.`:null;}),{why:S.askBlocked(state,o.id,k),cls:'small',label:`${v.label}: ${v.blurb}`})),el('small',{class:'muted',text:`${Math.round(S.askOdds(state,o)*100)}% chance they say yes.${o.score<56?' They aren\'t sure about you, so they might walk away.':''}`})),
      S.canExclude(state,o)?el('div',{class:'mr-ask'},el('label',{class:'mr-only'},el('input',{type:'checkbox',checked:!!o.exclusive,onchange:e=>act(()=>S.exclude(state,o.id,e.target.checked))}),el('span',{text:`Wear only theirs: 25% more. Wear another brand's ${{stride:'shoes','castellan-jewels':'chains'}[b.id]??'clothes'} where people see you, and they'll know.`}))):null,
      el('div',{class:'mr-do'},btn(`Sign with ${b.name}`,()=>act(()=>S.sign(state,o.id),`Signed with ${b.name}.`),{why,cls:'primary'}),btn('Pass',()=>act(()=>S.pass(state,o.id))),because(why)));
  }
  function deal(d){
    const b=S.sponsor(d.id),songs=S.DUTY_SONGS(state);
    return el('li',{class:'mr-deal'},head(b,`${S.DEALS[d.type]}${d.exclusive?' · only theirs':''} · until ${date(d.ends)}`),el('p',{},el('b',{text:S.mood(d)}),document.createTextNode(` · ${d.earned?`${money(d.earned)} so far`:'first payment after this month'}`)),
      d.mood<40?warn('Keep your word and stay out of the papers, or they\'ll leave.'):null,
      d.duties.length?el('ul',{class:'mr-duties'},...d.duties.map(x=>{const why=x.done?null:S.doBlocked(state,d.id,x.n),own=['shoot','visit','song'].includes(x.k),pick=view.songs?.[d.id]??songs[0]?.id;
        return el('li',{class:x.done??''},el('div',{},el('strong',{text:S.duty(x.k).label}),el('span',{class:x.done==='missed'?'warn':'muted',text:x.done==='kept'?`${x.hit?'Better than anybody expected':'Done'}${x.song?`: "${state.songs.find(y=>y.id===x.song)?.title}"`:''}`:x.done?'You didn\'t turn up':`${x.due<=state.month?'Due this month':`Due by ${date(x.due)}`}. ${S.how(d,x)}`})),
          x.done||!own?null:x.k==='song'&&songs.length?el('select',{'aria-label':`Song for ${b.name}`,onchange:e=>{(view.songs??={})[d.id]=Number(e.target.value);}},...songs.map(y=>el('option',{value:y.id,selected:y.id===pick,text:`"${y.title}"`}))):null,
          x.done||!own?null:btn(x.k==='song'?'Give them this one':'Do it now',()=>act(()=>S.perform(state,d.id,x.n,{song:view.songs?.[d.id]??pick}),'Done.'),{why,cls:'small',label:`${S.duty(x.k).label} for ${b.name}`}),x.done||!own?null:because(why));})):null,
      el('div',{class:'mr-do'},btn('Leave early',()=>{if(confirm(`Leave ${b.name}? It costs ${money(S.leaveCost(d,state.month))} and people will hear you didn't finish.`))act(()=>S.leave(state,d.id));},{cls:'small'})));
  }
  function sponsors(){
    const rows=S.SPONSORS.map(b=>({b,out:S.outOfReach(state,b),f:S.fit(state,b,a)})).filter(x=>x.out!=='Not in business this year.'&&!s.offers.some(o=>o.id===x.b.id)&&!s.deals.some(d=>d.id===x.b.id)).sort((x,y)=>!!x.out-!!y.out||y.f.score-x.f.score),name={teens:'Teenagers',twenties:'In their twenties',older:'Over 30'};
    const meter=(label,v,said)=>el('div',{class:'mr-meter'},el('span',{text:label}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${v}%`}})),el('b',{text:said}));
    return el('div',{},view.said?el('p',{class:'warn',role:'status',text:view.said}):null,intro('Sponsors pay for your crowd, your name and your time. Each looks for something different.',quiet(`${s.deals.length} of ${S.MAX_DEALS} deals. More than one well-known brand at a time wears on your street credibility.`)),
      s.offers.length?el('div',{},el('h3',{class:'team-h',text:'Offers'}),el('ul',{class:'mr-deals'},...s.offers.map(offer))):null,s.deals.length?el('div',{},el('h3',{class:'team-h',text:'Your deals'}),el('ul',{class:'mr-deals'},...s.deals.map(deal))):null,
      el('h3',{class:'team-h',text:'What they see'}),el('div',{class:'mr-see'},...['teens','twenties','older'].map(k=>meter(name[k],a[k],`${a[k]}% of your fans`)),meter(`Fans in ${a.town}`,a.home,`${a.home}% of your fans`),meter('Your word',s.reliability,S.reliable(s.reliability))),quiet('They also look at your public image, on the press page.'),
      el('h3',{class:'team-h',text:'Who you could ask'}),el('ul',{class:'mr-brands'},...rows.map(({b,out,f})=>{const why=S.pitchBlocked(state,b.id);return el('li',{class:out?'off':''},el('div',{},el('strong',{text:b.name}),el('span',{class:'muted',text:`${S.LEVELS[b.level].label} · ${b.kind} · ${S.DEALS[b.deal].toLowerCase()}`}),el('span',{text:out??`Looks for ${want(b)}.`}),out?null:el('span',{class:f.score<S.SUITS?'warn':'',text:f.over?'Too much controversy around you now.':f.score>=65?'You suit them well.':f.score>=S.SUITS?`You could suit them. Weakest on ${S.WANTS[f.worst.k]}.`:`You don't suit them yet: they want ${S.WANTS[f.worst.k]}.`})),
        out?null:btn(`Ask · ${Math.round(S.pitchOdds(state,b)*100)}%`,()=>act(()=>{view.said=S.pitch(state,b.id)?null:`${b.name} passed for now. Their answer is in your messages.`;}),{why,cls:'small',label:`Ask ${b.name} for a deal`}),out?null:because(why));})),quiet('Asking takes one action and 10 energy. They\'re more likely to say yes with somebody good on your team.'),
      s.past.length?el('details',{class:'mr-log'},el('summary',{text:'Past deals'}),el('ul',{},...s.past.map(p=>el('li',{text:`${S.sponsor(p.id).name} · ${date(p.since)} to ${date(p.ended)} · ${money(p.earned)} · ${({done:'finished',dropped:'they ended it',left:'you left'})[p.how]}`})))):null);
  }

  // ---------- your own clothes ----------
  // Where the company stands, and what the next step takes.
  function ladder(b){
    const at=M.stage(state),next=M.STAGES[at+1],why=M.growBlocked(state);
    return el('div',{},el('h3',{class:'team-h',text:'How far it\'s got'}),el('ol',{class:'mr-steps'},...M.STAGES.slice(1).map((x,i)=>el('li',{class:i+1<at?'past':i+1===at?'now':'','aria-current':i+1===at?'step':null},el('strong',{text:x.label}),i+1===at?el('span',{text:x.line}):null))),
      next&&b?el('div',{class:'mr-next'},el('div',{},el('strong',{text:`Next: ${next.label.toLowerCase()}`}),el('ul',{},...M.stageNeeds(state,at+1).map(q=>el('li',{class:q.met?'met':'',text:`${q.met?'✓':'·'} ${q.text}${q.met?'':` (you have ${n(q.have)})`}`})))),btn(`Take the step · ${money(M.stageCost(state,at+1))}`,()=>act(()=>M.grow(state),r=>`${b.name}: ${M.STAGES[r].label.toLowerCase()}.`),{why,cls:'primary'}),quiet(`Sells more and costs more to run. Takes one action.${why&&!/^Needs/.test(why)?` ${why}`:''}`)):null);
  }
  function company(){
    const b=m.brand,img=Img.ensure(state);
    const past=m.brands?.length?el('details',{class:'mr-log'},el('summary',{text:'Companies you\'ve had'}),el('ul',{},...m.brands.map(x=>el('li',{text:x.sold!=null?`${x.name} · sold in ${date(x.sold)} for ${money(x.for)}`:`${x.name} · closed in ${date(x.closed)}`})))):null;
    if(!b){
      const style=view.style??'street',why=M.foundBlocked(state,style);
      return el('div',{},intro('A clothing company with your name behind it. It costs money before it makes any, and it can outlast the music.'),el('div',{class:'mr-pick',role:'group','aria-label':'What kind'},...Object.entries(M.STYLES).map(([id,x])=>el('button',{type:'button','aria-pressed':String(id===style),onclick:()=>{view.style=id;onRender();}},el('strong',{text:x.label}),el('span',{text:x.blurb}),el('span',{text:`${Img.METRICS[x.metric]}: you have ${Math.round(img[x.metric])}`})))),
        el('label',{class:'mr-field'},el('span',{text:'Name'}),el('input',{type:'text',maxlength:30,value:view.name??'',placeholder:`${(state.build.name.trim()||'Unknown').split(' ')[0]} Clothing`,oninput:e=>{view.name=e.target.value;}})),
        el('div',{class:'mr-do'},btn(`Start it · ${money(M.lineCost(state))}`,()=>act(()=>M.found(state,view.name,style),'Open for business.'),{why,cls:'primary'}),because(why??'Takes one action. While you own it, you can\'t be the face of anyone else\'s clothes.')),m.sold||m.lines.length?ladder(null):null,past);
    }
    const now=M.brandMonth(state,b),tie=M.tieIn(state),take=view.take??'safe',value=M.brandValue(state,b),last=b.last;
    const sale=(part,label,text)=>{const why=M.sellBlocked(state,part),x=why?0:M.offerFor(state,part);return el('li',{},el('div',{},el('strong',{text:label}),el('span',{class:'muted',text})),btn(why?label:`${label} · ${money(x)}`,()=>{if(confirm(`${label} of ${b.name} for ${money(x)}?`))act(()=>M.sell(state,part),`${money(x)} in your account.`);},{why,cls:'small'}),because(why));};
    return el('div',{},intro(`${M.STYLES[b.style].label} since ${date(b.since)}. ${b.standing>=70?'People who don\'t know your music wear it.':b.standing>=40?'It has a name of its own now.':b.standing>=20?'Your fans wear it. Few others do.':'Hardly anyone has heard of it.'}`,b.share<1?quiet('You own half. Your partner owns the rest and pays half the bills.'):null),
      el('div',{class:'mr-see'},el('div',{class:'mr-meter'},el('span',{text:'Standing'}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${b.standing}%`}})),el('b',{text:`${Math.round(b.standing)} of 100`}))),
      dl([['Sales in a month',money(now.sales)],['Making and shipping',money(-now.goods)],['Rent and people',money(-now.rent)],[now.profit>=0?'Profit':'Loss',money(now.profit)],b.share<1?['Your half',money(now.profit*b.share)]:null,['Worth about',money(value)],last?['Last month, for you',money(last.mine)]:null]),
      ladder(b),
      el('h3',{class:'team-h',text:'The next collection'}),tie?el('p',{},el('b',{text:`Comes out with ${tie.with}.`}),document.createTextNode(' It should do a little better for it.')):null,quiet('Without new clothes the name fades a little every month. You can bring out a collection every five months. It takes 2 actions and 15 energy.'),
      el('div',{class:'mr-fields'},seg('Direction',Object.entries(M.TAKES).map(([k,v])=>[k,v.label]),take,v=>{view.take=v;onRender();})),quiet(M.TAKES[take].blurb),
      el('ul',{class:'mr-places'},...Object.entries(M.COLLECTIONS).map(([id,c])=>{const why=M.seasonBlocked(state,id);return el('li',{},el('div',{},el('strong',{text:c.label}),because(why)),btn(`Make it · ${money(M.seasonCost(state,id))}`,()=>act(()=>{const r=M.season(state,id,take);view.seen=r;}),{why,cls:'small',label:`${c.label}, ${money(M.seasonCost(state,id))}`}));})),
      b.seasons.length?el('ul',{class:'mr-log list'},...b.seasons.map(x=>el('li',{text:`${date(x.month)} · ${M.COLLECTIONS[x.size].label}${x.with?`, with ${x.with}`:''}, ${x.take==='bold'?'something new':'played safe'} · ${x.word} · standing ${x.moved>=0?'+':'−'}${Math.abs(x.moved)}`}))):null,
      el('h3',{class:'team-h',text:'Who draws it'}),el('ul',{class:'mr-places'},...M.DESIGNERS.map(x=>{const on=b.designer===x.id,fee=Math.round(x.fee*inflation(state)/50)*50;return el('li',{class:on?'on':''},el('div',{},el('strong',{text:x.name}),el('span',{class:'muted',text:`${x.line} ${money(fee)} a month.`})),btn(on?'Let them go':'Hire',()=>act(()=>M.setDesigner(state,on?null:x.id),on?'You\'re drawing it yourself again.':`${x.name} starts now.`),{cls:'small',label:`${on?'Let go':'Hire'}: ${x.name}`}));})),
      el('h3',{class:'team-h',text:'The profit'}),el('div',{class:'mr-fields'},seg('Put back in',M.REINVEST.map(r=>[r,r?`${r*100}%`:'None']),b.reinvest??0,v=>act(()=>M.setReinvest(state,v)))),quiet('What you put back keeps the name from fading, and builds it when there\'s enough.'),
      state.wardrobe&&b.seasons.length?quiet('Your own pieces are in your wardrobe. Being seen in them helps the name.'):null,
      el('h3',{class:'team-h',text:'Sell it'}),el('ul',{class:'mr-places'},sale('half','Sell half','A partner shares the profit and the costs, and gets it into more shops.'),sale('all','Sell all of it','The money now, and your name on somebody else\'s clothes. No new clothing company for three years.')),
      el('div',{class:'mr-do'},btn('Close it down',()=>{if(confirm(`Close ${b.name}? You get nothing for it.`))act(()=>M.close(state));},{cls:'small'})),past);
  }
  return el('div',{class:'mr'},tabs,{shop,sponsors,brand:company}[view.page]());
}
