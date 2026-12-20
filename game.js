// The game shell: one page, four screens (menu, create, play, legacy), switched by the URL hash.
//   #            main menu
//   #new         create an artist (resumes an unfinished one)
//   #new/draft   create, starting from the sandbox builder's draft
//   #career/<id> play that career, or see its legacy if it has ended
import * as C from './career.js';
import {lookFor} from './looks.js';
import {$,el,fmt,money,artistName,cap,fadeThrough,EXPRESSION_X} from './ui.js';
import {careers,byRecent,latestActive,deleteCareer} from './storage.js';
import {openCreate} from './create.js';
import {openPlay,closePlay} from './play.js';
import * as Display from './display.js';
import {setAudioScene} from './audio-scenes.js';
Display.apply();

const SCREENS=['menu','create','play','legacy'];
export function show(screen){
  setAudioScene(screen==='menu'||screen==='create'?'menu':screen);
  for(const s of SCREENS)$(s).hidden=s!==screen;
  if(screen!=='play')closePlay();
  document.body.dataset.screen=screen;
}
export const go=hash=>{if(location.hash===hash)route();else location.hash=hash;};

// ---------- menu ----------
function openMenu(){
  show('menu');
  const latest=latestActive(),all=byRecent();
  const item=(label,detail,onclick,cls='')=>el('button',{class:`menu-item ${cls}`,type:'button',onclick},el('strong',{text:label}),detail&&el('span',{text:detail}));
  const link=(label,detail,href)=>el('a',{class:'menu-item',href},el('strong',{text:label}),el('span',{text:detail}));
  $('menu-list').replaceChildren(...[
    latest&&item('Continue',`${artistName(latest.build)} · ${C.dateLabel(latest)}`,()=>fadeThrough(()=>go(`#career/${latest.artistId}`)),'primary'),
    item('New career','Create your artist',()=>go('#new'),latest?'':'primary'),
    all.length?item('Load career',`${all.length} saved`,openCareers):null,
    item('Settings','Audio channels, latency, text size, motion',()=>Display.open()),
    link('Freestyle booth','Practice on stage','stage.html'),
    link('Artist sandbox','The full builder, no career','builder.html')].filter(Boolean));
  const panel=$('menu-continue');panel.hidden=!latest;
  if(latest){
    const look=lookFor(latest.build);
    panel.replaceChildren(el('div',{class:'mc-portrait',style:{backgroundImage:`url("${look.portraits}")`,backgroundPosition:`${EXPRESSION_X.neutral} 0`},role:'img','aria-label':look.name}),
      el('div',{class:'mc-text'},el('span',{text:'LAST PLAYED'}),el('strong',{text:artistName(latest.build)}),el('small',{text:`${C.dateLabel(latest)} · ${fmt(latest.fans)} fans · ${money(latest.cash)}`})));
  }
  $('menu-list').querySelector('.menu-item')?.focus({preventScroll:true});
}
function openCareers(){
  const d=$('careers');
  const rows=byRecent().map(c=>el('li',{},
    el('button',{class:'career-row',type:'button',onclick:()=>{d.close();go(`#career/${c.artistId}`);}},
      el('strong',{text:artistName(c.build)}),
      el('span',{text:c.ended?`${c.legacy?.tier??'Retired'} · legacy ${c.legacy?.score??'—'}`:`${C.dateLabel(c)} · ${fmt(c.fans)} fans · ${money(c.cash)}`})),
    el('button',{class:'ghost-button',type:'button','aria-label':`Delete ${artistName(c.build)}'s career`,text:'Delete',onclick:()=>{
      if(!confirm(`Delete ${artistName(c.build)}'s career? This can't be undone.`))return;
      deleteCareer(c.artistId);d.close();openMenu();if(byRecent().length)openCareers();}})));
  d.replaceChildren(el('div',{class:'modal-head'},el('h2',{text:'Your careers'}),el('button',{class:'ghost-button',type:'button',text:'Close',onclick:()=>d.close()})),el('ul',{class:'career-list'},...rows));
  d.showModal();
}

// ---------- legacy ----------
export function openLegacy(state){
  show('legacy');
  const L=state.legacy??C.legacy(state),weights=C.AMBITIONS[state.ambition].weights;
  $('legacy-eyebrow').textContent=state.ended==='broke'?'CAREER OVER · WENT BROKE':state.ended?`RETIRED AT ${C.age(state)}`:'IF YOU RETIRED TODAY';
  $('legacy-title').textContent=L.tier;
  $('legacy-summary').textContent=`${artistName(state.build)} · ${C.dateLabel({startYear:state.startYear,month:0})} to ${C.dateLabel(state)} · scored as ${C.AMBITIONS[state.ambition].label.toLowerCase()}`;
  $('legacy-score').textContent=L.score;
  $('legacy-pillars').replaceChildren(...Object.entries(L.pillars).map(([k,v])=>el('div',{class:'bar-row'},
    el('span',{text:`${cap(k)} · ${Math.round(weights[k]*100)}%`}),el('div',{class:'track'},el('i',{style:{width:`${v}%`}})),el('b',{text:String(v)}))));
  const s=state.stats;
  $('legacy-stats').replaceChildren(...[['Peak fans',fmt(s.peakFans)],['Lifetime streams',fmt(s.lifetimeStreams)],['Earned',money(s.earnings)],['Releases',String(s.releases)],
    ['Breakouts',String(s.breakouts)],['Shows',String(s.shows)],['Best show',s.bestGrade??'—'],['Peak respect',String(Math.round(s.peakRespect))]]
    .map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v}))));
  $('legacy-rivals').hidden=!L.rivalries?.length;
  $('legacy-rivals').replaceChildren(el('h2',{text:'Rivalries'}),el('ul',{class:'legacy-rivals'},...(L.rivalries??[]).map(r=>el('li',{},el('strong',{text:r.name}),el('span',{text:`${r.label} · rounds ${r.record}`})))));
  $('legacy-new').onclick=()=>go('#new');$('legacy-menu').onclick=()=>go('#');
}

// ---------- routing ----------
function route(){
  const hash=decodeURIComponent(location.hash.slice(1));
  if(hash==='new'||hash==='new/draft'){show('create');openCreate({fromDraft:hash==='new/draft'});return;}
  if(hash.startsWith('career/')){
    const id=hash.slice(7),state=careers[id];
    if(!state){history.replaceState(null,'',location.pathname);openMenu();return;}
    if(state.ended){openLegacy(state);return;}
    show('play');openPlay(id);return;
  }
  openMenu();
}
addEventListener('hashchange',route);
$('create-exit').onclick=()=>go('#');
route();
