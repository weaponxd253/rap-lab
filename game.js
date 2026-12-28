// The game shell: one page, four screens (menu, create, play, legacy), switched by the URL hash.
//   #            main menu
//   #new         create an artist (resumes an unfinished one)
//   #new/draft   create, starting from the sandbox builder's draft
//   #career/<id> play that career, or see its legacy if it has ended
import {DIMENSIONS} from './legacy-profile.js';
import * as C from './career.js';
import {lookFor} from './looks.js';
import {ready} from './artist-wear.js';
import {$,el,toast,fmt,money,artistName,cap,fadeThrough,EXPRESSION_X} from './ui.js';
import {careers,byRecent,latestActive,onSaveProblem} from './storage.js';
import {openSaves,saveNotice} from './save-ui.js';
import {openCreate} from './create.js';
import {openPlay,closePlay,goBack} from './play.js';
import * as Display from './display.js';
import {setAudioScene} from './audio-scenes.js';
Display.apply();
onSaveProblem(message=>toast(message));

const SCREENS=['menu','create','play','legacy'];
export function show(screen){
  setAudioScene(screen==='menu'||screen==='create'?'menu':screen);
  for(const s of SCREENS)$(s).hidden=s!==screen;
  if(screen!=='play')closePlay();
  document.body.dataset.screen=screen;
}
// replace: the page you're on drops out of the browser's history, so Back doesn't return to it.
export const go=(hash,{replace=false}={})=>{if(location.hash===hash)route();else if(replace)location.replace(hash);else location.hash=hash;};

// ---------- menu ----------
function openMenu(){
  show('menu');
  const latest=latestActive(),all=byRecent();
  const item=(label,detail,onclick,cls='')=>el('button',{class:`menu-item ${cls}`,type:'button',onclick},el('strong',{text:label}),detail&&el('span',{text:detail}));
  const link=(label,detail,href)=>el('a',{class:'menu-item',href},el('strong',{text:label}),el('span',{text:detail}));
  $('menu-list').replaceChildren(...[
    latest&&item('Continue',`${artistName(latest.build)} · ${C.dateLabel(latest)}`,()=>fadeThrough(()=>go(`#career/${latest.artistId}`)),'primary'),
    item('New career','Create your artist',()=>go('#new'),latest?'':'primary'),
    item(all.length?'Load career':'Load a backup',all.length?`${all.length} saved · backups and storage`:'From a file you downloaded',openCareers),
    item('Settings','Audio channels, latency, text size, motion',()=>Display.open()),
    link('Freestyle booth','Practice on stage','stage.html'),
    link('Artist sandbox','The full builder, no career','builder.html')].filter(Boolean));
  const panel=$('menu-continue');panel.hidden=!latest;
  if(latest){
    const look=lookFor(latest.build);
    panel.replaceChildren(el('div',{class:'mc-portrait',style:{backgroundImage:`url("${look.portraits}")`,backgroundPosition:`${EXPRESSION_X.neutral} 0`},role:'img','aria-label':look.name}),
      el('div',{class:'mc-text'},el('span',{text:'LAST PLAYED'}),el('strong',{text:artistName(latest.build)}),el('small',{text:`${C.dateLabel(latest)} · ${fmt(latest.fans)} fans · ${money(latest.cash)}`})));
  }
  if(latest?.build.wear)void ready(latest.build).then(l=>{const p=panel.querySelector('.mc-portrait');if(p)p.style.backgroundImage=`url("${l.portraits}")`;});
  $('menu-list').querySelector('.menu-item')?.focus({preventScroll:true});
  void saveNotice($('menu-foot'));
}
function openCareers(){openSaves({onOpen:id=>go(`#career/${id}`),onChange:openMenu});}

// ---------- legacy ----------
export function openLegacy(state){
  show('legacy');
  const L=state.legacy??C.legacy(state),old=!L.dimensions,s=state.stats;   // careers that ended before the six kinds of greatness keep the score they were given
  $('legacy-eyebrow').textContent=state.ended==='broke'?'CAREER OVER · WENT BROKE':state.ended?`RETIRED AT ${C.age(state)}`:'IF YOU RETIRED TODAY';
  $('legacy-title').textContent=old?L.tier:`${L.greatness}`;
  $('legacy-summary').textContent=`${artistName(state.build)} · ${C.dateLabel({startYear:state.startYear,month:0})} to ${C.dateLabel(state)}${old?'':` · remembered as ${/^[aeiou]/i.test(L.title)?'an':'a'} ${L.title.toLowerCase()}. ${L.line}${L.outcome&&L.outcome.id!=='working'?` How it turned out: ${L.outcome.label.toLowerCase()}. ${L.outcome.line}`:''}`}`;
  $('legacy-score').textContent=L.score;$('legacy-score').nextElementSibling.textContent=old?'LEGACY':L.path==='pen'?'AS A SONGWRITER':`YOUR AMBITION: ${C.AMBITIONS[state.ambition].label.toUpperCase()}`;
  $('legacy-pillars').replaceChildren(...(old?Object.entries(L.pillars).map(([k,v])=>({label:cap(k),v})):[...(L.pen?[{label:'Songwriting',v:L.pen,title:'Songs you wrote for other people, the hits among them, and your pen name.'}]:[]),...DIMENSIONS.map(x=>({label:x.label,v:L.dimensions[x.id],title:x.blurb}))]).map(x=>el('div',{class:'bar-row',title:x.title??null},
    el('span',{text:x.label}),el('div',{class:'track'},el('i',{style:{width:`${x.v}%`}})),el('b',{text:String(x.v)}))),
    ...(old?[]:[el('p',{class:'legacy-paths',text:`Other ways to tell it: ${L.paths.slice(1,4).map(p=>`${p.label} ${p.score}`).join(' · ')}.`}),L.doubted?el('p',{class:'legacy-paths',text:`People don't believe you wrote it. That takes ${L.doubted}% off acclaim, influence and originality.`}):null,L.resurgences?el('p',{class:'legacy-paths',text:L.resurgences===1?'You were written off once, and came back.':`You were written off ${L.resurgences} times, and came back.`}):null].filter(Boolean)));
  $('legacy-stats').replaceChildren(...[['Peak fans',fmt(s.peakFans)],['Lifetime streams',fmt(s.lifetimeStreams)],['Earned',money(s.earnings)],['Releases',String(s.releases)],
    ['Breakouts',String(s.breakouts)],['Shows',String(s.shows)],['Best show',s.bestGrade??'—'],['Peak respect',String(Math.round(s.peakRespect))],...(state.pen?.done?[['Songs for others',String(state.pen.done)],['Hits you wrote',String(state.pen.hits)]]:[])]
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
    show('play');openPlay(id);guardBack();return;
  }
  openMenu();
}
addEventListener('hashchange',route);
// The browser's Back (the swipe on a phone) does what Esc does while you play: it closes what's open, or offers to leave.
// With nothing open it goes to the menu. An extra step in the history catches it.
const guardBack=()=>{if(!history.state?.play)history.pushState({play:true},'');};
addEventListener('popstate',()=>{
  if(document.body.dataset.screen!=='play'||!location.hash.startsWith('#career/')||history.state?.play)return;
  if(goBack())guardBack();else go('#',{replace:true});
});
$('create-exit').onclick=()=>go('#');
route();
