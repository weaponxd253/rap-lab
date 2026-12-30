import {DIFFICULT} from './egos.js';
import * as Artistry from './artistry.js';
import * as Chem from './producer-chemistry.js';
import {producerFit} from './song-dna.js';
import {artistryArt} from './artistry-art.js';
import {PRODUCER_AIMS,directionOf} from './artistry-data.js';
import {el,money} from './ui.js';
import * as B from './beats.js';
import {beatPicks} from './beat-picks.js';
import {SONG_TYPES} from './career.js';
import * as P from './production.js';
import * as R from './producer-relations.js';
import {PRODUCERS,LICENSE_TYPES} from './producer-data.js';
import {audioEngine} from './audio-engine.js';

// One renderer for browsing, profiles, commissions and the auditable producer ledger.
export function renderMarketplace({state,view,preview,onPreview,onStop,onAction,onRender,onRetry}){
  const panel=document.getElementById('bt-panel'),pending=!!view.pending;
  const button=(text,onclick,options={})=>el('button',{type:'button',class:'ghost-button',...options,disabled:pending||!!options.disabled,text,onclick});
  const change=fn=>{onStop();fn();onRender();};
  const cover=b=>el('img',{class:'market-cover',src:b.artwork??`assets/covers/art/${Math.floor(B.seeded(b.id)()*16)}.webp`,alt:`Artwork for ${b.name}`,loading:'lazy'});
  const portrait=(p,trust)=>p.portraitPending?el('img',{class:'market-portrait generic',src:p.portraits,alt:'Producer portrait pending; producer icon'}):
    el('span',{class:'market-portrait',role:'img','aria-label':p.name,style:{backgroundImage:`url("${p.portraits}")`,backgroundPosition:trust>=70?'50% 0':trust<15?'100% 0':'0 0'}});
  const owned=B.ensure(state).owned,production=P.ensure(state),producer=B.producer(view.tab);
  const all=PRODUCERS.flatMap(p=>B.library(state,p.id)),filters=view.filters;
  const openProfile=id=>change(()=>{view.tab=id;view.profileId=id;view.selected=null;view.requesting=false;});
  const profileId=view.profileId??producer?.id,profile=profileId&&B.producer(profileId);
  const picks=view.tab==='picks',song=view.forSong!=null?state.songs.find(s=>s.id===view.forSong):null,typeName=(SONG_TYPES[view.type]?.label??'diss').toLowerCase();
  const rows=picks?[]:(view.tab==='stash'?[B.house(view.type,state),...owned]:view.tab==='all'?all:producer?all.filter(b=>b.producer===producer.id):[])
    .filter(b=>(!filters.genre||b.genre===filters.genre)&&(!filters.mood||b.mood?.includes(filters.mood))
      &&(!filters.era||Math.floor((b.eraFrom??1984)/10)*10===Number(filters.era))
      &&(!filters.search||`${b.name} ${B.producerName(b)} ${b.genre??b.style} ${(b.mood??[]).join(' ')}`.toLowerCase().includes(filters.search.toLowerCase())))
    .sort(filters.sort==='price-asc'?(a,b)=>(a.lease??a.cost??0)-(b.lease??b.cost??0):filters.sort==='price-desc'?(a,b)=>(b.lease??b.cost??0)-(a.lease??a.cost??0):(a,b)=>b.quality-a.quality);
  if(!rows.some(b=>b.id===view.selected))view.selected=rows.find(b=>!owned.some(o=>o.id===b.id))?.id??rows[0]?.id??null;
  const selected=rows.find(b=>b.id===view.selected),kind=view.licenseType??'nonexclusive';
  document.getElementById('bt-meta').textContent=`${money(state.cash)} · ${B.unused(state).length}/${B.STASH} unused beats · ${owned.length} acquired`;
  document.getElementById('bt-progress').textContent=`${Cdate(state)} · producer marketplace`;
  document.getElementById('bt-room').style.backgroundImage=`url("${profile?.environment??'assets/backgrounds/beat-lab.webp'}")`;
  const nav=[{id:'picks',label:'For you'},{id:'all',label:'All beats'},...PRODUCERS.map(p=>({id:p.id,label:p.short,sub:P.availability(state,p.id)?'Unavailable':p.tier})),
    {id:'stash',label:'Beat stash'},{id:'commissions',label:`Commissions (${production.commissions.filter(c=>['pending','completed'].includes(c.status)).length})`},{id:'ledger',label:'Transactions'}];
  const tabs=el('div',{class:'market-tabs',role:'tablist','aria-label':'Marketplace sections'},...nav.map(t=>button(t.label,()=>change(()=>{view.tab=t.id;view.selected=null;view.profileId=PRODUCERS.some(p=>p.id===t.id)?t.id:null;view.requesting=false;}),
    {role:'tab','aria-selected':String(view.tab===t.id),title:t.sub??''})));
  const select=(key,label,values)=>el('label',{},document.createTextNode(label),el('select',{'aria-label':label,disabled:pending,onchange:e=>change(()=>{filters[key]=e.target.value;view.selected=null;})},
    ...values.map(([value,text])=>el('option',{value,text,selected:String(filters[key]??'')===String(value)}))));
  const search=el('input',{type:'search',value:filters.search??'',placeholder:'Title, producer, genre or mood','aria-label':'Search instrumentals',disabled:pending,oninput:e=>{
    const cursor=e.target.selectionStart;filters.search=e.target.value;view.selected=null;onRender();const input=panel.querySelector('input[type="search"]');input.focus({preventScroll:true});try{input.setSelectionRange(cursor,cursor);}catch{}
  }});
  const filterBar=el('div',{class:'market-filters'},el('label',{},document.createTextNode('Search'),search),
    select('era','Origin era',[['','All available eras'],...[...new Set(all.map(b=>Math.floor(b.eraFrom/10)*10))].sort().map(y=>[String(y),`${y}s`])]),
    select('genre','Genre',[['','All genres'],...[...new Set(all.map(b=>b.genre))].sort().map(g=>[g,g.replaceAll('-',' ')])]),
    select('mood','Mood',[['','All moods'],...[...new Set(all.flatMap(b=>b.mood??[]))].sort().map(m=>[m,m])]),
    select('sort','Sort',[['quality','Production quality'],['price-asc','Price: low to high'],['price-desc','Price: high to low']]));
  const content=el('div',{class:'market-content'});
  const host=view.tab!=='ledger'&&view.tab!=='commissions'&&B.invite(state);
  if(host&&(!producer||producer.id===host.producer))content.append(el('p',{class:'market-session',role:'status',text:`${B.producer(host.producer).name}'s studio session: every lease from them is half price, this week and next.`}));
  // Where the two of you stand, and whether you hear the same records.
  const chemistryLine=()=>{const s=Chem.stage(state,profile.id),fit=producerFit(state,profile.id,{traits:Artistry.coreTraits(state)}),aims=PRODUCER_AIMS[profile.tier],names=ids=>ids.map(id=>directionOf(id).label.toLowerCase()).join(', '),bonus=Chem.bonus(state,profile.id);
    return el('div',{class:'producer-chemistry'},artistryArt('chemistry',s.art),el('div',{},el('strong',{text:`${s.label} · ${fit.label.toLowerCase()} for you (${fit.score})`}),el('small',{text:`${fit.reasons.slice(0,3).join('. ')}.${bonus?` Chemistry is worth ${bonus>0?'+':'−'}${Math.abs(bonus)} production.`:''}`}),aims?el('small',{text:`Drawn to: ${names(aims.likes)}.${aims.dislikes.length?` Not interested in: ${names(aims.dislikes)}.`:''}`}):null));};
  if(profile){
    const relation=R.relationship(state,profile.id),career=P.producerCareer(state,profile.id),unlocks=R.unlocks(state,profile.id),why=P.availability(state,profile.id);
    content.append(el('section',{class:'producer-profile','aria-label':`${profile.name} producer profile`},portrait(profile,relation.trust),el('div',{},
      el('h2',{text:profile.name}),el('p',{text:`${profile.region} · ${career.stage} · active ${profile.eraFrom}–${profile.eraTo??'present'}`}),el('p',{text:profile.personality}),
      el('p',{text:`Specialties: ${[...new Set(profile.styles)].map(s=>B.STYLES[s].label).join(', ')}`}),el('p',{text:`Signature: ${profile.signature.join(' · ')}`}),
      el('div',{class:'producer-stats'},...[['Production',profile.productionQuality],['Creativity',profile.creativity],['Hitmaking',profile.hitmaking],['Versatility',profile.versatility],['Reputation',career.reputation],['Influence',career.influence],
        ['Trust',relation.trust],['Respect',relation.respect],['Chemistry',relation.chemistry],['Loyalty',relation.loyalty],['Business satisfaction',relation.business]].map(([label,value])=>el('span',{},document.createTextNode(`${label} `),el('b',{text:String(Math.round(value))})))),
      chemistryLine(),
      el('p',{text:`${relation.collaborations} completed collaborations · ${career.placements} player/NPC placements · ${money(career.earned)} producer earnings · demand ×${P.priceFactor(state,profile.id).toFixed(2)} · current focus: ${career.specialization}`}),
      el('p',{text:`Pricing: ${money(profile.price[0])}–${money(profile.price[1])} base licenses; ${profile.exclusive}× exclusives. Relationship discount up to ${Math.round(profile.pricing.discount*100)}%.`}),
      el('p',{text:why??(unlocks.signature?'Signature partnership available.':'Complete collaborations and successful releases to unlock better terms.')}),
      profile.portraitPending?el('p',{class:'muted',text:'Character portraits and expressions are planned; this profile currently uses a producer icon.'}):null,
      button('Request custom production',()=>{view.requesting=!view.requesting;onRender();},{disabled:!!why||!unlocks.custom,title:why??(!unlocks.custom?'Build trust with this producer.':'')}),
      relation.history.length?el('details',{},el('summary',{text:'Collaboration history'}),...relation.history.slice(0,12).map(h=>el('p',{text:`Month ${h.month+1}: ${h.note}`}))):null)));
    if(view.requesting)content.append(commissionForm(profile));
  }
  if(picks)content.append(...forYou());
  else if(view.tab==='commissions'){
    content.append(el('h2',{text:'Custom production requests'}),el('p',{text:'These requests match existing catalog audio. Funds are held in refundable escrow until you accept delivery. No new audio is generated.'}));
    if(!production.commissions.length)content.append(el('p',{text:'Open a producer profile to request a production.'}));
    for(const c of [...production.commissions].reverse())content.append(el('article',{class:'commission-card'},cover(c.beat),el('div',{},el('h3',{text:`${B.producer(c.producerId).name} · ${c.status}`}),
      el('p',{text:`${c.genre} · ${c.mood||'any mood'} · target ${c.bpm} BPM · budget ${money(c.budget)} · ${money(c.escrow)} in escrow`}),
      el('p',{text:`${c.beat.name}: ${c.beat.bpm} BPM · due game week ${c.dueWeek+1}`}),
      button('Preview delivery',()=>onPreview(c.beat)),c.status==='completed'?button('Accept production',()=>onAction(options=>P.respondCommission(state,c.id,'accepted',options),{audio:c.beat})):null,
      c.status==='completed'?button('Decline and refund',()=>onAction(options=>P.respondCommission(state,c.id,'declined',options))):null,
      c.status==='pending'?button('Cancel and refund',()=>onAction(options=>P.respondCommission(state,c.id,'canceled',options))):null)));
  }else if(view.tab==='ledger'){
    const entries=[...production.transactions].reverse(),limit=view.auditLimit??50;
    content.append(el('h2',{text:'Producer transaction ledger'}),el('p',{text:'Artist payments, label funding, escrow, refunds, NPC placements and producer royalties are recorded separately. All records stay with this career.'}));
    for(const t of entries.slice(0,limit))content.append(el('p',{class:'market-transaction',text:`Month ${t.month+1} · ${t.kind} · ${t.account} account · ${money(t.amount)} · ${B.producer(t.producerId)?.name??''} · ${t.id}`}));
    if(entries.length>limit)content.append(button('Show more transactions',()=>{view.auditLimit=limit+50;onRender();}));
    if(!entries.length)content.append(el('p',{text:'No producer transactions yet.'}));
    for(const statement of Object.values(production.settlements).filter(s=>s.total>0).reverse())content.append(el('p',{text:`Month ${statement.period+1} royalty statement: ${money(statement.total)} paid from ${money(statement.receipts)} in artist streaming receipts.`}));
  }else{
    if(view.loading)content.append(el('p',{role:'status',text:'Loading instrumental catalogs…'}));
    else if(view.error)content.append(el('p',{text:view.error}),button('Retry catalogue',onRetry));
    else if(!rows.length)content.append(el('p',{role:'status',text:'No instrumentals match these filters.'}));
    for(const beat of rows){const ownership=owned.find(b=>b.id===beat.id),isOwned=beat.id==='house'||!!ownership,unavailable=beat.id!=='house'&&P.availability(state,beat.producer);
      content.append(el('article',{class:`market-row${beat.id===view.selected?' selected':''}${isOwned?' owned':''}`},
        button('',()=>{view.selected=beat.id;onRender();},{class:'market-select','aria-label':`Select ${beat.name}`,...(beat.id===view.selected?{'aria-pressed':'true'}:{})}),
        cover(beat),el('div',{class:'market-description'},el('h3',{text:beat.name}),el('p',{text:`${B.producerName(beat)} · ${beat.genre??B.STYLES[beat.style].label} · ${beat.bpm} BPM`}),
          el('p',{text:`${(beat.mood??[]).join(', ')||'House production'} · Production quality ${beat.quality}, ${B.production(state.build,beat,view.type)} on your ${typeName} song`}),el('p',{text:isOwned?(ownership?.catch&&ownership.songId==null?`Owned, with a catch. ${DIFFICULT[ownership.catch]?.cost??''}`:ownership?.songId!=null?'Owned · used on a song':beat.id==='house'?'Free house loop':'Owned · in your stash'):unavailable??`Nonexclusive ${money(beat.lease)} · Exclusive ${money(beat.exclusive)}`})),
        el('div',{class:'market-row-buttons'},button(preview?.id===beat.id?'Stop preview':'Preview',()=>onPreview(beat)),button('Producer profile',()=>openProfile(beat.producer),{disabled:!B.producer(beat.producer)}))));
    }
  }
  let q=null,why='Select an instrumental to acquire a license.';
  if(selected&&selected.id!=='house'&&view.tab!=='stash'){q=P.quote(state,selected,kind);why=P.purchaseBlocked(state,selected,kind);}
  const typeSelect=el('select',{'aria-label':'Acquisition type',disabled:pending,onchange:e=>{view.licenseType=e.target.value;onRender();}},
    ...Object.entries(LICENSE_TYPES).map(([id,t])=>el('option',{value:id,text:t.label,selected:kind===id})));
  const volume=el('input',{type:'range',min:0,max:1,step:.01,value:audioEngine.settings().channels.instrumentals,'aria-label':'Instrumental volume',oninput:e=>audioEngine.set({channels:{instrumentals:Number(e.target.value)}})});
  const actions=el('div',{class:'market-actions'},button(preview?'Stop':'Play selected',()=>preview?onStop():selected&&onPreview(selected),{disabled:!preview&&!selected}),
    button(preview?.track?.state==='paused'?'Resume':'Pause',()=>{const t=preview?.track;if(t?.state==='paused')t.resume();else t?.pause();onRender();},{disabled:!preview?.track?.pause}),
    button('Restart',()=>{preview?.track?.restart();onRender();},{disabled:!preview?.track?.restart}),el('label',{},document.createTextNode('Beat volume'),volume),
    el('label',{},document.createTextNode('License'),typeSelect),button(pending?'Saving transaction…':q?`Acquire · ${money(q.cost)} · 1 action`:'Acquire',()=>onAction(options=>B.buy(state,selected.id,kind,{...options,expectedPrice:q.cost}),{audio:selected}),{disabled:!q||!!why}),
    el('p',{class:'market-license-note',role:'status',text:why??`${q.label} · ${q.maxSongs} song right · ${q.royaltyRate?Math.round(q.royaltyRate*100)+'% of artist streaming receipts':'no producer royalty'}${q.payer==='label'?' · recoupable label funding':''}. Instrumental usage rights do not transfer song masters.`}));
  const filterGroup=el('details',{class:'market-filter-group',open:view.filtersOpen??!matchMedia('(max-width:720px), (max-height:650px)').matches,ontoggle:e=>{view.filtersOpen=e.target.open;}},el('summary',{text:'Search and filters'}),filterBar);
  panel.replaceChildren(tabs,...(!['ledger','commissions','picks'].includes(view.tab)?[filterGroup]:[]),content,...(picks?[]:[actions]));

  // A few beats you can have today, for the kind of song you're making, and why each one.
  function forYou(){
    if(view.loading)return [el('p',{role:'status',text:'Loading instrumental catalogs…'})];
    if(view.error)return [el('p',{text:view.error}),button('Retry catalogue',onRetry)];
    const r=beatPicks(state,view.type),bought=owned.filter(b=>!(view.had??[]).includes(b.id)).at(-1),types=Object.entries(SONG_TYPES);
    return [bought?el('p',{class:'market-session',role:'status',text:`"${bought.name}" is in your stash. Pick it when you record.`}):null,
      el('div',{class:'market-for'},el('h2',{text:song?`Beats for "${song.title}"`:'Beats for your next song'}),
        el('div',{class:'market-types',role:'group','aria-label':'Kind of song'},...types.map(([id,t])=>button(t.label,()=>change(()=>{view.type=id;}),{'aria-pressed':String(view.type===id)}))),
        el('p',{text:r.picks.length?`The number is the production you'd get. The free house loop gives ${r.house}.`:r.short?`Nothing you can afford beats the free house loop (${r.house}) yet. The closest is "${r.short.beat.name}" by ${B.producerName(r.short.beat)}, ${money(r.short.cost)}.`:`The free house loop (${r.house}) already suits this as well as anything you can get.`})),
      ...r.picks.map(({beat,cost,value,why:reason})=>{const blocked=P.purchaseBlocked(state,beat,'nonexclusive');
        return el('article',{class:'market-row market-pick'},cover(beat),el('div',{class:'market-description'},el('small',{class:'market-why',text:reason}),el('h3',{text:beat.name}),el('p',{text:`${B.producerName(beat)} · ${beat.genre??B.STYLES[beat.style].label} · ${beat.bpm} BPM`}),el('p',{text:(beat.mood??[]).join(', ')})),
          el('div',{class:'market-value'},el('b',{text:String(value)}),el('small',{text:`+${value-r.house} over the loop`})),
          el('div',{class:'market-row-buttons'},button(preview?.id===beat.id?'Stop preview':'Preview',()=>onPreview(beat)),button(blocked??`Lease · ${money(cost)} · 1 action`,()=>onAction(options=>B.buy(state,beat.id,'nonexclusive',{...options,expectedPrice:cost}),{audio:beat}),{disabled:!!blocked,class:'ghost-button market-lease'})));}),
      el('div',{class:'market-more'},button(`Browse all ${all.length} beats`,()=>change(()=>{view.tab='all';}),{class:'ghost-button market-all'}),el('p',{text:'Other licenses, producers and filters are there too. A lease covers one song.'}))].filter(Boolean);
  }

  function commissionForm(p){
    const files=B.library(state,p.id),genres=[...new Set(files.map(b=>b.genre))],moods=[...new Set(files.flatMap(b=>b.mood??[]))];
    const field=(label,input)=>el('label',{},document.createTextNode(label),input);
    return el('form',{class:'commission-form',onsubmit:e=>{e.preventDefault();const d=new FormData(e.target);onAction(options=>P.requestCommission(state,{producerId:p.id,genre:d.get('genre'),mood:d.get('mood'),bpm:Number(d.get('bpm')),budget:Number(d.get('budget')),weeks:Number(d.get('weeks'))},options));}},
      el('h3',{text:'Request catalog-based production'}),el('p',{text:'Choose an exact genre/mood and a tempo within 6 BPM of existing audio. The quote is held in escrow; unsuitable briefs are declined without a charge.'}),
      field('Genre',el('select',{name:'genre',required:true},...genres.map(g=>el('option',{value:g,text:g})))),
      field('Mood',el('select',{name:'mood'},el('option',{value:'',text:'Any mood'}),...moods.map(m=>el('option',{value:m,text:m})))),
      field('Target BPM',el('input',{type:'number',name:'bpm',min:30,max:300,step:.1,value:files[0]?.bpm??90,required:true})),
      field('Production budget',el('input',{type:'number',name:'budget',min:1,step:1,value:Math.max(500,Math.round((files[0]?.lease??500)*1.5)),required:true})),
      field('Delivery in weeks',el('input',{type:'number',name:'weeks',min:1,max:12,step:1,value:2,required:true})),
      el('button',{type:'submit',class:'cta',disabled:pending||!files.length,text:'Request production with escrow'}));
  }
}
const Cdate=s=>`${(s.startYear??2026)+Math.floor(s.month/12)} · month ${s.month%12+1}`;
