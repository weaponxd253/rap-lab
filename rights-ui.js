// The rights pages (rights.js has the rules): who owns each song, who wants to use one, your publisher, songs for other
// artists, and getting things back.
import {el,fmt,money} from './ui.js';
import * as R from './rights.js';
import * as C from './career.js';
import * as Money from './money.js';
import * as L from './labels.js';
import * as V from './voice.js';

const full=n=>`${n<0?'−':''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`,pct=n=>`${Math.round(n*100)}%`;
const art=(name,cls='rights-icon')=>el('img',{class:cls,src:`assets/business/rights/${name}.webp`,alt:'',loading:'lazy'});
const quiet=text=>el('p',{class:'muted',text});
const many=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const PAGE=12;

// view: {page, song, sort, more, write}, kept by the caller. act(run, message): change, save and redraw.
export function renderRights({state,view,onRender,act}){
  const r=R.ensure(state),out=state.songs.filter(s=>s.status==='released'),date=m=>C.dateLabel({startYear:state.startYear,month:m});
  const go=(page,extra={})=>()=>{Object.assign(view,{page,song:null,more:0,note:null},extra);onRender();};
  const PAGES=[['songs','Your songs'],['requests',`Requests${r.requests.length?` (${r.requests.length})`:''}`],['publishing','Publishing'],['write','Write for others'],['back','Getting it back']];
  if(!PAGES.some(([id])=>id===view.page))view.page='songs';
  const btn=(text,why,run,cls='')=>el('button',{type:'button',class:`ghost-button ${cls}`,disabled:!!why,text,onclick:run}),because=why=>why?el('small',{class:'muted',text:why}):null;
  // A thing you do that answers in words: the answer stays on the page.
  const say=run=>act(()=>{const x=run();view.note=x?.line??null;});

  // Two bars, one for each owner list. The words beside them say it too.
  const bar=(label,parts)=>el('div',{class:'rights-bar'},el('span',{text:label}),el('div',{class:'rights-track',role:'img','aria-label':`${label}: ${parts.map(p=>`${p.name} ${pct(p.n)}`).join(', ')}`},...parts.filter(p=>p.n>.004).map(p=>el('i',{class:p.you?'you':p.kind??'them',style:{flexGrow:String(p.n)}}))),
    el('small',{text:parts.filter(p=>p.n>.004).map(p=>`${p.name} ${pct(p.n)}`).join(' · ')}));
  const master=v=>[{name:'You',n:v.master,you:true},{name:v.ownerName??'A label',n:1-v.master}];
  const words=v=>{const you=v.split[0].share/100,keep=v.held?R.publisherOf(v.song.publisher.id).keep:1;return [{name:'You',n:you*keep,you:true},...(keep<1?[{name:v.collector,n:you*(1-keep),kind:'pub'}]:[]),...v.split.slice(1).map(x=>({name:x.name,n:x.share/100}))];};
  const bars=v=>[bar('Recording',master(v)),bar('Song',words(v))];

  function splits(){
    const open=state.songs.filter(s=>R.unsettled(s)&&R.splitOf(state,s).length>1);if(!open.length)return null;
    return el('details',{class:'rights-card',open:!!view.splits,ontoggle:e=>{view.splits=e.target.open;}},el('summary',{text:`Splits to settle before release (${open.length})`}),quiet('Everyone who helped write it gets a part. If you say nothing, the usual split stands.'),
      ...open.slice(0,6).map(s=>el('div',{class:'rights-split'},el('strong',{text:s.title}),el('span',{text:`You ${R.splitOf(state,s)[0].share}%`}),
        ...R.splitOf(state,s).slice(1).map(x=>{const less=R.splitBlocked(state,s,x.id,'less'),give=R.splitBlocked(state,s,x.id,'give');
          return el('div',{class:'rights-who'},el('span',{text:`${x.name} ${x.share}% · ${{producer:'made the beat',writer:'wrote with you',hired:'wrote part of it',guest:'guest verse',sample:'you sampled them'}[x.role]}`}),
            s.splitDeal?.[x.id]!=null?el('small',{class:'muted',text:'Settled'}):el('div',{class:'rights-actions'},btn(`Ask for ${R.POINTS} points · ${pct(R.splitOdds(state,s,x.id))}`,less,()=>say(()=>R.settleSplit(state,s.id,x.id,'less')),'small'),btn(`Give them ${R.POINTS} more`,give,()=>say(()=>R.settleSplit(state,s.id,x.id,'give')),'small')));}))));
  }
  function detail(s){
    const v=R.view(state,s),p=V.term(state,'plays');
    return el('div',{class:'rights-detail'},btn('Back to your songs',null,go('songs'),'small'),el('h3',{text:s.title}),
      el('div',{class:'rights-pair'},
        el('section',{class:'rights-card'},el('header',{},art(v.master===1?'masters-artist':v.master?'masters-split':'masters-label'),el('div',{},el('h4',{text:'The recording'}),quiet('Records, streams and half of every licence.'))),bars(v)[0],
          el('p',{text:v.under?`Your deal pays you ${pct(v.pays)}, and that goes to your advance first.`:v.pays?`You get ${pct(v.pays)} of what it brings in.`:'You sold it. It pays whoever owns it now.'}),
          v.reverts!=null?el('p',{class:'up',text:`The master comes back to you in ${date(v.reverts)}.`}):v.owner&&!v.under?quiet(s.sold?'You sold it, so it only comes back if you buy it.':'The contract doesn\'t give it back.'):null,
          el('dl',{class:'money-lines'},el('div',{},el('dt',{text:'Paid you so far'}),el('dd',{text:money(v.earned.recording)})),el('div',{},el('dt',{text:'What the master is worth'}),el('dd',{text:money(v.worth)})))),
        el('section',{class:'rights-card'},el('header',{},art('composition'),el('div',{},el('h4',{text:'The song itself'}),quiet('Words and music: publishing, and the other half of every licence.'))),bars(v)[1],
          el('p',{text:v.collector?`${v.collector} collects it. ${pct(v.part)} of your part reaches you.`:`You collect it yourself and find about ${pct(v.part)} of it.`}),
          v.held?quiet(`They have their part until ${date(s.publisher.until)}.`):null,
          el('dl',{class:'money-lines'},el('div',{},el('dt',{text:'Paid you so far'}),el('dd',{text:money(v.earned.song)})),el('div',{},el('dt',{text:'Licences and samples'}),el('dd',{text:money(v.earned.licences)}))))),
      quiet(`${fmt(s.totalStreams??0)} ${p} since ${date(s.releasedMonth)}. About ${fmt(Math.max(s.monthlyStreams??0,R.tail(state,s)))} a month now.`),
      v.owner?el('div',{class:'rights-actions'},...buyOne(s,v),again(s,v)):null);
  }
  function buyOne(s,v){
    const price=Money.buybackPrice(state,v.owner,s.id),why=Money.buybackBlocked(state,v.owner,s.id);
    return [el('div',{class:'rights-do'},btn(`Buy this master · ${money(price)}`,why,()=>act(()=>Money.buyBack(state,v.owner,s.id),`"${s.title}" is yours.`)),because(why))];
  }
  const again=(s,v)=>el('div',{class:'rights-do'},btn('Record it again',v.again,()=>act(()=>R.recordAgain(state,s.id),'It\'s with your written songs. Pick a beat and record it.')),because(v.again)??el('small',{class:'muted',text:`1 action · −${C.ENERGY.write} energy. Your own version${state.deal&&state.deal.masters!=='artist'?`, but ${L.label(state.deal.label).short} would own it under your deal`:', your own master'}.`}));

  const VIEWS={
    songs:()=>{
      const one=out.find(s=>s.id===view.song);if(one)return detail(one);
      if(!out.length)return el('div',{},splits(),el('div',{class:'rights-intro'},art('composition','rights-art'),quiet('Every song is two things: the recording, and the song itself. Each has its own owners and its own money. Put one out and you\'ll see both here.')));
      const sorts={earned:['What they paid you',s=>(s.royalties??0)+(s.publishing??0)+(s.licensed??0)],new:['Newest first',s=>s.releasedMonth],plays:['Most played',s=>s.totalStreams??0],others:['Not all yours first',s=>(s.masters&&s.masters!=='artist'?1e6:s.publisher?.until>state.month?1e5:0)+s.releasedMonth/1e3]},key=sorts[view.sort]?view.sort:'earned';
      const list=[...out].sort((a,b)=>sorts[key][1](b)-sorts[key][1](a)),size=PAGE*(1+(view.more??0)),yours=out.filter(s=>!s.masters||s.masters==='artist').length,shared=out.filter(s=>s.masters==='shared').length;
      return el('div',{},splits(),
        el('div',{class:'rights-sum'},el('div',{},art('masters-artist'),el('strong',{text:`${yours} of ${out.length}`}),el('span',{text:`masters are yours${shared?`, and ${shared} shared`:''}`})),el('div',{},art('valuation'),el('strong',{text:money(C.catalogue(state))}),el('span',{text:'what your masters are worth'})),el('div',{},art('publishing'),el('strong',{text:money(R.songsWorth(state))}),el('span',{text:'what your songs are worth'}))),
        el('label',{class:'rights-sort'},document.createTextNode('Order'),el('select',{'aria-label':'Order',onchange:e=>{view.sort=e.target.value;onRender();}},...Object.entries(sorts).map(([id,[t]])=>el('option',{value:id,selected:id===key,text:t})))),
        el('ul',{class:'rights-list'},...list.slice(0,size).map(s=>{const v=R.view(state,s);
          return el('li',{},el('button',{type:'button',class:'rights-song',onclick:go('songs',{song:s.id})},el('span',{class:'rights-title'},el('strong',{text:s.title}),el('small',{text:`${date(s.releasedMonth)} · ${money(v.earned.recording+v.earned.song+v.earned.licences)} to you`})),el('span',{class:'rights-bars'},...bars(v))));})),
        list.length>size?btn(`Show ${Math.min(PAGE,list.length-size)} more`,null,()=>{view.more=(view.more??0)+1;onRender();}):null);
    },
    requests:()=>el('div',{},r.requests.length?null:el('div',{class:'rights-intro'},art('sync','rights-art'),quiet('Nobody is asking right now. Films, TV and other artists come looking for songs people know, and they come back to old ones. A publisher brings more of them.')),
      ...r.requests.map(q=>{const s=state.songs.find(x=>x.id===q.songId),share=R.licenceShare(state,s),mine=R.cutOf(state,q),sample=q.type==='sample',left=q.expires-state.month,beef=sample&&R.beefing(state,q.artistId);
        return el('section',{class:'rights-card'},el('header',{},art(sample?'sample':'sync'),el('div',{},el('h3',{text:sample?`${q.who} wants to sample "${s.title}"`:`${R.asked(q)} wants "${s.title}"`}),quiet(`${sample?'Sample':R.MEDIA[q.medium].label} · they need an answer ${left<=1?'this month':`by ${date(q.expires-1)}`}`))),
          el('p',{text:`They pay ${full(q.fee)}. ${full(mine)} of it is yours: half goes to the recording, where your part is ${pct(share.recording)}, and half to the song, where it's ${pct(share.song)}.`}),
          sample?el('p',{text:`You'd also get ${Math.round(q.share*R.yourShare(state,s))}% of the new song for as long as people play it.`}):null,
          beef?el('p',{class:'warn',text:`You're beefing with ${q.who}. A yes would cool it down.`}):q.medium==='ad'?el('p',{class:'warn',text:'Some of your fans won\'t like hearing it in a commercial.'}):null,
          el('div',{class:'rights-actions'},btn(`Say yes · ${money(mine)}`,null,()=>say(()=>R.answer(state,q.id,'yes')),'hot'),q.asked?null:btn(`Ask for more · ${pct(R.askOdds(state,q))}`,null,()=>say(()=>R.answer(state,q.id,'more'))),btn('Say no',null,()=>say(()=>R.answer(state,q.id,'no')))));})),
    publishing:()=>{
      const d=r.publisher,now=d&&R.publisherOf(d.id),held=R.heldByPublishers(state),st=r.statements;
      return el('div',{},el('div',{class:'rights-intro'},art('publishing','rights-art'),el('div',{},el('p',{text:'Publishing is the song\'s own money, apart from the recording. Whoever wrote it gets paid each time it\'s played, whoever owns the master.'}),
          el('p',{text:now?`${now.name} works for you: ${now.label.toLowerCase()} until ${date(d.ends)}.`:`You collect it yourself, and find about ${pct(R.alone(state))} of what your songs make. The rest never reaches you.`}))),
        now?el('section',{class:'rights-card'},el('header',{},art(now.art),el('div',{},el('h3',{text:now.name}),quiet(now.blurb))),el('dl',{class:'money-lines'},el('div',{},el('dt',{text:'You keep of new songs'}),el('dd',{text:pct(d.keep)})),...(d.advance?[el('div',{},el('dt',{text:'Advance'}),el('dd',{text:money(d.advance)})),el('div',{},el('dt',{text:'Still to earn back'}),el('dd',{text:d.balance>0?money(d.balance):'Earned back'}))]:[])),
            d.advance?quiet('It comes out of the publishing of songs you wrote with them. Nothing to do with your record deal.'):null)
          :el('div',{class:'rights-pubs'},...R.PUBLISHERS.map(p=>{const t=R.publishingTerms(state,p.id),why=R.publishingBlocked(state,p.id);
            return el('section',{class:'rights-card'},el('header',{},art(p.art),el('div',{},el('h3',{text:p.name}),quiet(p.label))),el('p',{text:p.blurb}),
              el('dl',{class:'money-lines'},el('div',{},el('dt',{text:'Up front'}),el('dd',{text:t.advance?money(t.advance):'None'})),el('div',{},el('dt',{text:'You keep'}),el('dd',{text:pct(t.keep)})),el('div',{},el('dt',{text:'Runs'}),el('dd',{text:`${p.months/12} years`})),el('div',{},el('dt',{text:'They keep their part'}),el('dd',{text:p.holds?`${p.holds/12} years after`:'Nothing after'}))),
              el('ul',{class:'rights-points'},...p.pros.map(x=>el('li',{class:'up',text:`+ ${x}`})),...p.cons.map(x=>el('li',{class:'down',text:`− ${x}`}))),
              el('div',{class:'rights-do'},btn('Sign with them',why,()=>{if(confirm(`Sign with ${p.name} for ${p.months/12} years?${p.holds?` They keep ${pct(1-p.keep)} of what you write in that time until ${p.holds/12} years after.`:''}`))act(()=>R.signPublisher(state,p.id),`You're with ${p.name}.`);}),because(why)??el('small',{class:'muted',text:`1 action · −${C.ENERGY.negotiate} energy`})));})),
        ...held.filter(x=>x.id!==d?.id).map(x=>{const why=R.songsBackBlocked(state,x.id);return el('div',{class:'rights-row'},el('span',{text:`${x.name} still has a part of ${many(x.songs.length,'song')}, until ${date(x.until)} at the latest.`}),btn(`Buy them back · ${money(x.price)}`,why,()=>act(()=>R.buySongsBack(state,x.id),'All of your part is yours.')),because(why));}),
        el('section',{class:'rights-card'},el('header',{},art('catalog-income'),el('div',{},el('h3',{text:'Statements'}),quiet('Every three months, paid the month after.'))),
          el('p',{text:`Since the last one: ${full(r.pending)}.`}),st.length?el('table',{class:'money-table'},el('thead',{},el('tr',{},...['Months','Your part','Reached you'].map(t=>el('th',{text:t})))),el('tbody',{},...st.slice(0,8).map(x=>el('tr',{},el('td',{text:`${date(x.from)} to ${date(x.to)}`}),el('td',{text:full(x.made)}),el('td',{text:full(x.paid)}))))):null,
          st.length?quiet('The difference is what the publisher kept, what went to your advance, and what nobody collected.'):null));
    },
    write:()=>{
      const songs=state.songs.filter(s=>s.status==='written'&&!R.placeBlocked(state,s)||s.status==='written'&&/action|energy/i.test(R.placeBlocked(state,s)??'')),s=songs.find(x=>x.id===view.write)??songs[0],past=[...r.placed].reverse();
      return el('div',{},el('div',{class:'rights-intro'},art('co-writing','rights-art'),quiet('Not every song has to be yours to sing. Give one to another artist and keep half of it, or take more money now and stay out of it.')),
        songs.length?el('label',{class:'rights-sort'},document.createTextNode('Which song'),el('select',{'aria-label':'Which song',onchange:e=>{view.write=+e.target.value;onRender();}},...songs.map(x=>el('option',{value:x.id,selected:x===s,text:`${x.title} · draft ${Math.round(x.pen*100)}`})))):quiet('You need a written song you haven\'t recorded. Songs with a co-writer, disses and new versions stay with you.'),
        s?el('ul',{class:'rights-takers'},...R.takers(state,s).slice(0,8).map(t=>{const why=R.placeBlocked(state,s,t.id);
          return el('li',{},el('span',{},el('strong',{text:t.name}),el('small',{text:t.blocked??`${fmt(t.fans)} fans`})),t.blocked?null:el('div',{class:'rights-actions'},btn(`Keep half · ${money(t.keep)}`,why,()=>act(()=>R.place(state,s.id,t.id,'share'),`${t.name} is recording it.`),'small'),btn(`Sell it outright · ${money(t.outright)}`,why,()=>act(()=>R.place(state,s.id,t.id,'outright'),`${t.name} is recording it.`),'small')));})):null,
        s?quiet(R.placeBlocked(state,s)??`1 action · −${C.ENERGY.negotiate} energy.`):null,
        past.length?el('section',{class:'rights-card'},el('header',{},art('catalog-income'),el('div',{},el('h3',{text:past.some(x=>x.secret)?'Songs you wrote for other people':'Out there with your name on it'}))),el('ul',{class:'money-list plain'},...past.slice(0,12).map(x=>el('li',{},el('div',{},el('strong',{text:x.kind==='sample'?`${x.name}: ${x.title}`:`"${x.title}" by ${x.name}`}),el('span',{text:`${date(x.month)} · ${fmt(x.plays)} ${V.term(state,'plays')} · ${x.share?`${x.share}% yours`:'sold outright'}${x.hit?' · a hit':''}${x.secret?' · nobody knows':''}`})),el('b',{text:money(x.fee+x.earned)}))))):null);
    },
    back:()=>{
      const v=Money.view(state),held=Object.values(v.masters.held),free=out.filter(s=>s.masters&&s.masters!=='artist'&&!R.againBlocked(state,s)),coming=out.filter(s=>s.reverts!=null).sort((a,b)=>a.reverts-b.reverts);
      return el('div',{},
        held.length?el('section',{class:'rights-card'},el('header',{},art('buy'),el('div',{},el('h3',{text:'Who has your masters'}),quiet('Buy them all from here, or one at a time from the song. They get cheaper as the day they\'d come back gets closer.'))),
          ...held.map(h=>{const why=Money.buybackBlocked(state,h.label);return el('div',{class:'rights-row'},el('span',{text:`${L.label(h.label).short} has ${many(h.songs,'master')}${h.shared?` (${h.shared} shared)`:''}`}),btn(`Buy ${h.songs===1?'it':'them all'} · ${money(h.price)}`,why,()=>{if(confirm(`Buy ${many(h.songs,'master')} from ${L.label(h.label).short} for ${money(h.price)}?`))act(()=>Money.buyBack(state,h.label),'They\'re yours.');}),because(why));}))
          :el('div',{class:'rights-intro'},art('masters-artist','rights-art'),quiet(out.length?'Nobody else has any of your masters.':'Nothing out yet.')),
        coming.length?el('section',{class:'rights-card'},el('header',{},art('reversion'),el('div',{},el('h3',{text:'Coming back by contract'}))),el('ul',{class:'money-list plain'},...coming.slice(0,8).map(s=>el('li',{},el('div',{},el('strong',{text:s.title}),el('span',{text:`From ${L.label(s.owner??s.label)?.short??'your old label'}`})),el('b',{text:date(s.reverts)})))),coming.length>8?quiet(`And ${coming.length-8} more after those.`):null):null,
        free.length?el('section',{class:'rights-card'},el('header',{},art('re-record'),el('div',{},el('h3',{text:'Songs you may record again'}),quiet('The song was always partly yours. A new recording is a new master, and your fans move over to it.'))),
          ...free.slice(0,6).map(s=>el('div',{class:'rights-row'},el('span',{text:`${s.title} · ${fmt(s.totalStreams??0)} ${V.term(state,'plays')}`}),btn('Record it again',null,()=>act(()=>R.recordAgain(state,s.id),'It\'s with your written songs. Pick a beat and record it.')))),quiet(`1 action · −${C.ENERGY.write} energy each, then the studio as usual.`)):null,
        el('section',{class:'rights-card'},el('header',{},art('sell'),el('div',{},el('h3',{text:'Sell your masters'}),quiet('Money now, and nothing from those recordings later. Your part of the songs stays yours.'))),
          v.sale.blocked?quiet(v.sale.blocked):el('div',{class:'rights-actions'},btn(`Half to ${L.label(v.sale.buyer).short} · ${money(v.sale.half)}`,null,()=>{if(confirm(`Sell half of the masters you own to ${L.label(v.sale.buyer).short} for ${money(v.sale.half)}?`))act(()=>Money.sell(state,true),'Sold.');}),btn(`All of them · ${money(v.sale.full)}`,null,()=>{if(confirm(`Sell the masters you own to ${L.label(v.sale.buyer).short} for ${money(v.sale.full)}? They stop paying you.`))act(()=>Money.sell(state,false),'Sold.');}))),
        v.vault.length?el('section',{class:'rights-card'},el('header',{},art('masters-label'),el('div',{},el('h3',{text:'In a label\'s vault'}),quiet('Finished songs they never put out.'))),...v.vault.map(s=>{const why=Money.vaultBlocked(state,s);return el('div',{class:'rights-row'},el('span',{text:`"${s.title}" at ${L.label(s.vault).short}`}),btn(`Buy it out · ${money(Money.vaultPrice(state,s))}`,why,()=>act(()=>Money.freeSong(state,s.id),'It\'s yours to put out.')),because(why));})):null);
    }
  };
  return el('div',{class:'rights'},el('nav',{class:'money-nav','aria-label':'Rights pages'},...PAGES.map(([id,t])=>el('button',{type:'button','aria-current':view.page===id?'page':null,text:t,onclick:go(id)}))),view.note?el('p',{class:'rights-note',role:'status',text:view.note}):null,VIEWS[view.page]());
}
