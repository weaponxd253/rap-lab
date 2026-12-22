import {artistryArt} from './artistry-art.js';
import {LEGACY_STATUSES} from './artistry-data.js';
import {el,fmt,money} from './ui.js';
import * as Music from './music-world.js';
import * as C from './career.js';
import * as E from './era.js';
import * as Production from './production.js';
import {PRODUCERS} from './producer-data.js';
import {musicArt,cityIllustration,musicFrame} from './music-art.js';
const labels={songwriting:'Songwriting quality',audience:'Audience compatibility',production:'Production compatibility',regional:'Regional appeal',trends:'Current trends',originality:'Artistic originality'};
const phaseIcons={emerging:0,rising:1,dominant:2,saturated:8,declining:3,revival:4,established:13};
export function renderMusicHistory({state,view,onAction,onRender,onProducer,onTour,onCollaboration}){
  const w=Music.syncFans(state),p=Music.profile(state),forecast=Music.forecast(state),list=Music.trends(state),home=Music.hometown(state),current=Music.region(view.regionId)??home;
  const btn=(text,action,why=null)=>el('button',{type:'button',class:'ghost-button',text,disabled:!!why||!!view.pending,title:why??'',onclick:action});
  const panel=(title,index,...kids)=>el('section',{class:`music-history-panel music-frame-${index}`},musicFrame(index),el('h3',{},musicArt('markers',index),document.createTextNode(title)),...kids);
  const section=el('div',{class:'music-history'},
    panel('The musical landscape',0,musicArt('eras',Music.MUSICAL_ERAS.findIndex(e=>e.id===p.id),{className:'music-era-illustration',label:p.label}),
      el('h4',{text:`${Math.floor(Music.year(state))} · ${p.label}`}),el('p',{text:p.emphasis}),
      p.transition?el('p',{class:'muted',text:`Gradual transition: ${p.transition.from} → ${p.transition.to} · ${Math.round(p.transition.progress*100)}% blended.`}):null,
      el('p',{class:'muted',text:`Recording: ${p.recording}. Distribution: ${p.distribution}.`}),
      el('p',{class:'muted',text:`Common themes: ${p.themes.join(', ').replaceAll('-',' ')}. These are tendencies; every writing direction remains available when its content is eligible.`}),
      el('p',{class:'muted',text:`Revenue sources: ${Object.entries(p.revenue).filter(([,n])=>n>0).map(([id,n])=>`${id} ${Math.round(n*100)}%`).join(' · ')}.`}),
      w.lastStatement?el('p',{class:'muted',text:`Latest recorded-music statement: ${Object.entries(w.lastStatement.sources).map(([id,n])=>`${id} ${money(n)}`).join(' · ')}. Shows settle separately.`}):null),
    panel('Sounds in motion',1,el('p',{class:'muted',text:'Popularity and momentum reflect releases, breakouts, fatigue and producer experiments in this career.'}),
      el('ul',{class:'music-trends'},...list.map(t=>el('li',{},musicArt('trends',phaseIcons[t.phase]),el('div',{},el('strong',{text:t.label}),el('small',{text:`${t.phase} · ${t.momentum>=0?'+':''}${t.momentum.toFixed(1)} momentum · ${Math.round(t.fatigue)} fatigue`})),el('meter',{min:0,max:100,value:t.popularity,'aria-label':`${t.label} popularity`}),el('b',{text:`${Math.round(t.popularity)}%`})))))
  );
  const market=panel('Twelve regional markets',3,el('p',{class:'muted',text:'Regional reputation is earned. Fan counts sum to your career audience. Releases and shows can change every city’s tastes.'}),
    el('div',{class:'music-city-grid'},...Music.REGIONAL_MARKETS.map(r=>{const m=w.markets[r.id],leading=Object.entries(m.tastes).filter(([id])=>Music.availableGenres(state).includes(id)).sort((a,b)=>b[1]-a[1])[0]?.[0];return el('button',{type:'button',class:'music-city-card','aria-pressed':String(r.id===current.id),'aria-label':`View ${r.name} market`,onclick:()=>{view.regionId=r.id;onRender();}},cityIllustration(r.id),el('strong',{text:`${r.name}${r.id===home.id?' · hometown':''}`}),el('span',{text:`${Math.round(m.rating)} reputation · ${fmt(m.fans)} fans`}),el('small',{text:leading?`Local tendency: ${Music.GENRES[leading].label}`:r.tendencies}));})),
    el('div',{class:'music-local-detail'},musicArt('regional',0),el('h4',{text:current.name}),el('p',{text:current.tendencies}),
      el('p',{class:'muted',text:`Unlocked: ${Music.opportunities(state,current.id).join(', ')||'Build this market with releases and live appearances.'}`}),
      btn(`Local radio · ${current.name}`,()=>onAction(copy=>C.regionalRadio(copy,current.id)),Music.radioBlocked(state,current.id)??C.blocked(state,'interview')),
      btn('Plan a tour',onTour),
      Music.opportunities(state,current.id).includes('collaboration')?btn('Choose a song for collaboration',onCollaboration):null,
      ...PRODUCERS.filter(pr=>(pr.marketId??Music.region(pr.region.split(' · ')[0])?.id)===current.id).map(pr=>btn(`Meet ${pr.short}`,()=>onProducer(pr.id))),
      w.markets[current.id].history.length?el('ul',{class:'music-local-releases'},...w.markets[current.id].history.slice(0,5).map(h=>el('li',{text:`${state.songs.find(s=>s.id===h.songId)?.title??'Earlier release'} · ${Math.round(h.score)}% local reception`}))):null));
  market.classList.add('music-history-wide');section.append(market);
  const song=[...state.songs].reverse().find(s=>s.musicReception),report=song?.musicReception;
  section.append(panel('How a record connects',2,report?el('div',{},el('h4',{text:song.title}),el('p',{class:'muted',text:`${Music.GENRES[report.genre].label} · ${Math.round(report.score)} reception. This describes audience discovery; your artistic quality and critic score are separate.`}),
    el('dl',{class:'music-components'},...Object.entries(report.weights).map(([key,n])=>el('div',{},el('dt',{text:`${labels[key]} · ${Math.round(n*100)}%`}),el('dd',{text:String(Math.round(report.components[key]))})))))
    :el('p',{class:'muted',text:'Complete a notebook song or record a track to see the six-part reception assessment.'}),el('p',{class:'muted',text:'The balance weights are content configuration. Experimentation can earn cultural influence even when a sound has a small commercial audience.'})),
    panel('Influence and the next wave',5,musicArt('lifecycle',{emerging:0,rising:2,dominant:4,saturated:5,declining:6,revival:7,established:1}[list[0].phase],{label:`Leading sound: ${list[0].label}, ${list[0].phase}`}),el('p',{text:`Original contributions: ${w.contributions.length} across ${w.innovationYears.length} calendar years.`}),
      el('ul',{},...Object.entries(w.influence).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>el('li',{text:`${Music.GENRES[id].label} · ${Math.round(n)} influence`}))),
      el('p',{class:'muted',text:`Emerging: ${forecast.emerging.map(t=>t.label).join(', ')||'No clear new leader; watch momentum.'}`}),
      el('p',{text:`Forecast, not a guarantee: ${forecast.next}`}),
      el('p',{class:'muted',text:`Technology ahead: ${E.upcoming(state).slice(0,3).map(t=>`${t.label} (${t.from})`).join(', ')||'Current tools remain available.'}`}),
      el('div',{class:'music-achievement-strip'},...Music.ACHIEVEMENTS.map((a,i)=>musicArt('achievements',i,{className:a.test(state)?'earned':'locked',label:`${a.label}: ${a.detail}${a.test(state)?' Earned.':''}`})))));
  view.mode??='identity';view.genre??=w.identity?.genre??list[0].id;view.producerId??='';
  const producers=PRODUCERS.filter(pr=>!Production.availability(state,pr.id)&&Music.region(pr.marketId??pr.region.split(' · ')[0])?.id!==home.id),producer=PRODUCERS.find(pr=>pr.id===view.producerId);
  const request={mode:view.mode,genre:view.genre,producerId:producer?.id??null,producerRegion:producer?.marketId??Music.region(producer?.region?.split(' · ')[0])?.id??null},preview=Music.reinventionPreview(state,request);
  const select=(name,items,value,change)=>el('label',{class:'music-history-field'},el('span',{text:name}),el('select',{'aria-label':name,disabled:!!view.pending,onchange:e=>{change(e.target.value);onRender();}},...items.map(([id,label])=>el('option',{value:id,text:label,selected:id===value}))));
  section.append(panel('Choose your next chapter',4,musicArt('identity',8),el('p',{text:w.identity?`Current direction: ${Music.GENRES[w.identity.genre].label}. Your catalog and relationships remain yours.`:'Established artists can change direction while keeping their catalog, skills and career.'}),
    select('Reinvention approach',Music.REINVENTIONS.map(m=>[m.id,m.label]),view.mode,value=>{view.mode=value;}),
    select('New musical direction',Music.availableGenres(state).map(id=>[id,Music.GENRES[id].label]),view.genre,value=>{view.genre=value;}),
    view.mode==='cross-region'?select('Regional producer',[['','Choose an available producer'],...producers.map(pr=>[pr.id,`${pr.short} · ${pr.region}`])],view.producerId,value=>{view.producerId=value;}):null,
    el('p',{class:'muted',text:`Estimated initial fan response: ${preview.net>=0?'+':''}${fmt(preview.net)}. Existing audiences can leave; other cities can discover you. Future songs need suitable licensed instrumentals. Revisit after six months.`}),
    preview.why?el('p',{class:'muted',text:preview.why}):null,btn('Begin reinvention · 1 action · 20 energy',()=>onAction(copy=>C.reinvent(copy,request)),preview.why??C.blocked(state,'write'))));
  const timeline=panel('Your fictional music history',0,el('p',{class:'muted',text:'Events are generated from this career. Cultural milestones require creative contributions over multiple years, not just sales.'}),
    el('ol',{class:'music-timeline'},...w.history.slice(0,view.historyLimit??30).map(h=>el('li',{},h.status?artistryArt('legacy',LEGACY_STATUSES.findIndex(s=>s.id===h.status),{className:'timeline-badge'}):musicArt('markers',{innovation:3,producer:8,breakout:4,trend:4,era:2,career:7,radio:11,release:0,reinvention:6,identity:3,influence:3,legacy:0,rediscovery:4}[h.kind]??0),el('div',{},el('time',{text:C.dateLabel({startYear:state.startYear,month:h.month})}),el('span',{text:h.text}))))),
    w.history.length>(view.historyLimit??30)?btn('Show earlier history',()=>{view.historyLimit=(view.historyLimit??30)+30;onRender();}):null);
  timeline.classList.add('music-history-wide');section.append(timeline);return section;
}
