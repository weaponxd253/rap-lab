// Career mode page: picks an artist, runs the monthly loop and shows the legacy.
// Rules live in career.js; the bedroom and venue scenes only draw.
import * as Phaser from 'phaser';
import {ERAS,validBuild,overall,archetype} from './model.js';
import {lookFor} from './looks.js';
import * as C from './career.js';
import {HomeScene,W,H} from './home-scene.js';
import {FreestyleScene} from './stage-scene.js';

const $=id=>document.getElementById(id);
const DRAFT_KEY='raplab-draft-v1',ARTISTS_KEY='raplab-artists-v1',CAREERS_KEY='raplab-careers-v1';
function readStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function el(tag,props={},...kids){
  const n=document.createElement(tag);
  for(const [k,v] of Object.entries(props)){
    if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k.startsWith('on'))n[k]=v;
    else if(k==='disabled'||k==='hidden')n[k]=!!v;else if(v!=null&&v!==false)n.setAttribute(k,v);
  }
  n.append(...kids.filter(k=>k!=null&&k!==false));return n;
}
const fmt=n=>{const a=Math.abs(n);return a>=1e9?(n/1e9).toFixed(1)+'B':a>=1e6?(n/1e6).toFixed(1)+'M':a>=1e5?Math.round(n/1e3)+'K':a>=1e3?(n/1e3).toFixed(1)+'K':String(Math.round(n));};
const money=n=>(n<0?'−$':'$')+(Math.abs(n)<1e4?Math.round(Math.abs(n)).toLocaleString('en-US'):fmt(Math.abs(n)));
const signed=(n,f=x=>String(Math.round(x)))=>(n>=0?'+':'−')+f(Math.abs(n));
const artistName=b=>b.name.trim()||'THE UNKNOWN';
let toastTimer;
function toast(text){const t=$('toast');t.textContent=text;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),2600);}

// ---------- artists and saved careers ----------
const draft=readStorage(DRAFT_KEY,null),saved=readStorage(ARTISTS_KEY,[]);
const artists=[
  ...(validBuild(draft)?[{id:'draft',build:draft}]:[]),
  ...(Array.isArray(saved)?saved:[]).filter(x=>typeof x?.id==='string'&&validBuild(x.build)).map(x=>({id:x.id,build:x.build}))
];
let careers=readStorage(CAREERS_KEY,{});
if(!careers||typeof careers!=='object'||Array.isArray(careers))careers={};
for(const [id,c] of Object.entries(careers))if(!(c?.version===1&&validBuild(c.build)&&Array.isArray(c.songs)))delete careers[id];
function saveCareers(){try{localStorage.setItem(CAREERS_KEY,JSON.stringify(careers));}catch{toast('Could not save. Browser storage may be full or blocked.');}}
// The draft keeps changing in the builder, so a draft career only resumes if it is still the same artist.
const sameArtist=(a,b)=>a.name===b.name&&a.era===b.era&&JSON.stringify(a.picks)===JSON.stringify(b.picks);

function show(view){for(const v of ['start','game','legacy'])$(`${v}-view`).hidden=v!==view;if(view!=='game')stopScenes();window.scrollTo(0,0);}
function setUrl(id){history.replaceState(null,'',id?`?artist=${encodeURIComponent(id)}`:location.pathname);}

// ---------- start ----------
let ambition='balanced';
function openStart(preselect){
  show('start');
  const select=$('start-artist');
  select.replaceChildren(...artists.map(a=>el('option',{value:a.id,text:`${artistName(a.build)} — ${a.id==='draft'?'current draft':'saved artist'}`})));
  if(artists.some(a=>a.id===preselect))select.value=preselect;
  select.disabled=!artists.length;select.onchange=renderStartArtist;
  renderAmbitions();renderStartArtist();
}
function renderAmbitions(){
  $('ambitions').replaceChildren(...Object.entries(C.AMBITIONS).map(([id,a])=>{
    const weights=Object.entries(a.weights).map(([k,w])=>`${k[0].toUpperCase()+k.slice(1)} ${Math.round(w*100)}%`).join(' · ');
    return el('button',{class:'ambition'+(id===ambition?' selected':''),type:'button',role:'radio','aria-checked':String(id===ambition),onclick:()=>{ambition=id;renderAmbitions();$('ambitions').querySelector('[aria-checked="true"]').focus();}},
      el('strong',{text:a.label}),el('span',{text:a.blurb}),el('small',{text:weights}));
  }));
}
function renderStartArtist(){
  const a=artists.find(x=>x.id===$('start-artist').value),card=$('start-artist-card'),existing=$('existing-career');
  existing.replaceChildren();
  if(!a){
    card.replaceChildren(el('p',{class:'stage-note',text:'No artist yet. Build one in the artist builder first.'}),el('a',{class:'button secondary career-link',href:'index.html',text:'Open the builder'}));
    $('start-career').disabled=true;return;
  }
  const b=a.build,era=ERAS.find(e=>e.id===b.era),look=lookFor(b);
  card.replaceChildren(
    el('div',{class:'career-thumb',style:`background-image:url("${look.portraits}")`,role:'img','aria-label':`${look.name} look`}),
    el('div',{},el('div',{class:'card-kicker',text:`${b.scene.toUpperCase()} • ${era.label} • ${archetype(b).name.toUpperCase()}`}),el('h3',{text:artistName(b)}),
      el('p',{class:'stage-note',text:`Starts in ${era.year}, age 18, with $${C.START_CASH.toLocaleString('en-US')} and no fans.`})),
    el('div',{class:'overall'},el('strong',{text:String(overall(b))}),el('span',{text:'OVR'})));
  const named=!!b.name.trim();
  $('start-career').disabled=!named;
  if(!named)existing.append(el('p',{class:'career-warning',text:'Give this artist a stage name in the builder before starting a career.'}));
  const old=careers[a.id];
  if(old){
    const resumable=a.id!=='draft'||sameArtist(old.build,b);
    existing.append(el('div',{class:'career-existing'},
      el('p',{text:old.ended?`${artistName(old.build)}'s career is over: ${old.legacy?.tier??'retired'}.`:`${artistName(old.build)} has a career in progress (${C.dateLabel(old)}, ${fmt(old.fans)} fans).${resumable?'':' It was started from an earlier draft.'} Starting again replaces it.`}),
      el('button',{class:'button secondary',type:'button',text:old.ended?'See the legacy':'Continue that career',onclick:()=>openCareer(a.id)})));
  }
}
$('start-career').onclick=()=>{
  const a=artists.find(x=>x.id===$('start-artist').value);
  if(!a||!a.build.name.trim())return;
  const old=careers[a.id];
  if(old&&!old.ended&&!confirm(`Replace ${artistName(old.build)}'s career (${C.dateLabel(old)})? This can't be undone.`))return;
  careers[a.id]=C.startCareer(a.build,{ambition,artistId:a.id});saveCareers();
  openCareer(a.id);
};

// ---------- the game ----------
let state=null,game=null,busy=false;
async function openCareer(id){
  state=careers[id];setUrl(id);
  if(state.ended){openLegacy();return;}
  show('game');render();
  if(!game){
    // Canvas text needs the web font loaded first; fall back after a short wait if it is unavailable.
    await Promise.race([document.fonts.load('700 20px "Barlow Condensed"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
    game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#111311',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},banner:false});
    game.scene.add('home',HomeScene,false);game.scene.add('freestyle',FreestyleScene,false);
    $('stage-loading')?.remove();window.raplabGame=game; // handy for debugging in the browser console
  }
  if(state.pendingShow)goToShow();else switchTo('home',{build:state.build});
}
function switchTo(key,data){
  for(const k of ['home','freestyle'])if(k!==key&&game.scene.isActive(k))game.scene.stop(k);
  if(game.scene.isActive(key))game.scene.stop(key);
  game.scene.start(key,data);
}
function stopScenes(){if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);}
// The bedroom scene, if it is on screen and ready to animate.
function home(){const s=game?.scene.getScene('home');return s?.sys.isActive()&&s.artist?s:null;}

async function act(action,run,popText){
  if(busy)return;
  let result;
  try{result=run();}catch(e){toast(e.message);return;}
  saveCareers();busy=true;render();
  const h=home();
  if(h){await h.act(action);const text=popText?.(result);if(text&&home())h.pop(text);}
  busy=false;render();
}
const writeSong=type=>act('write',()=>C.write(state,type),s=>`"${s.title.toUpperCase()}"`);
const recordSong=id=>act('record',()=>C.record(state,id),s=>`QUALITY ${s.quality}`);
const releaseSong=id=>act('release',()=>C.release(state,id),s=>s.breakout?'IT\'S BLOWING UP':`${fmt(s.monthlyStreams)} STREAMS`);
const rest=()=>act('rest',()=>{const before=state.energy;C.rest(state);return state.energy-before;},n=>`+${n} ENERGY`);

async function perform(){
  if(busy)return;
  try{C.startShow(state);}catch(e){toast(e.message);return;}
  saveCareers();busy=true;render();
  const h=home();if(h)await h.act('perform');
  busy=false;goToShow();
}
function goToShow(){
  render();
  switchTo('freestyle',{build:state.build,once:true,venueLine:`LIVE AT THE UNDERGROUND · ${C.dateLabel(state).toUpperCase()}`,
    onResult:r=>{if(!state?.pendingShow)return;C.finishShow(state,r);saveCareers();render();},
    onDone:()=>{switchTo('home',{build:state.build,spot:'door'});render();}});
}
function leaveShow(){C.cancelShow(state);saveCareers();switchTo('home',{build:state.build,spot:'door'});render();}

function endMonth(){
  if(busy||state.pendingShow)return;
  const before={label:C.dateLabel(state),month:state.month,fans:state.fans,cash:state.cash,hype:state.hype,respect:state.respect,streams:state.stats.lifetimeStreams,earnings:state.stats.earnings};
  C.endMonth(state);saveCareers();render();showReport(before);
}

// ---------- rendering ----------
function render(){
  if(!state||state.ended)return;
  const b=state.build,era=ERAS.find(e=>e.id===b.era);
  $('career-name').textContent=artistName(b);
  $('career-meta').textContent=`${b.scene.toUpperCase()} • ${era?.label??''} • ${C.AMBITIONS[state.ambition].label.toUpperCase()}`;
  $('career-age').textContent=C.age(state);
  $('career-date').textContent=C.dateLabel(state);
  $('career-actions-left').textContent=state.pendingShow?'Show in progress':`${state.actionsLeft} of ${C.ACTIONS_PER_MONTH} actions left`;
  const streaming=state.songs.reduce((n,s)=>n+(s.status==='released'?s.monthlyStreams:0),0);
  $('career-stats').replaceChildren(...[
    ['Fans',fmt(state.fans)],['Cash',money(state.cash),state.cash<0?'down':''],
    ['Streams this month',fmt(streaming)],['Payout',money(streaming*C.PAYOUT_PER_STREAM)],
    ['Releases',String(state.stats.releases)],['Shows',String(state.stats.shows)]
  ].map(([k,v,cls])=>el('div',{},el('dt',{text:k}),el('dd',{class:cls||null,text:v}))));
  $('career-bars').replaceChildren(...[['Energy',state.energy],['Hype',state.hype],['Respect',state.respect],['Loyalty',state.loyalty]].map(([k,v])=>
    el('div',{class:'career-bar'},el('span',{text:k}),el('div',{class:'career-track',role:'meter','aria-label':k,'aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(v))},el('i',{style:`width:${Math.max(0,Math.min(100,v))}%`})),el('b',{text:String(Math.round(v))}))));
  renderActions();renderCatalog();renderLog();
  const retire=$('retire');retire.hidden=!C.canRetire(state);retire.disabled=busy||state.pendingShow;
}
function actionButton(label,detail,reason,onclick,cls=''){
  return el('button',{class:`career-action ${cls}`,type:'button',disabled:busy||!!reason,title:reason||null,onclick},el('strong',{text:label}),el('small',{text:reason||detail}));
}
function renderActions(){
  const bar=$('actions');
  if(state.pendingShow){
    bar.replaceChildren(el('p',{class:'career-showing',text:'You are on stage. Tap the beat or press Space when the notes hit the ring.'}),actionButton('Leave the venue','Skip the show. The action is still spent.',null,leaveShow,'quiet'));
    $('action-hint').textContent='';return;
  }
  const attrs=recipe=>Object.keys(recipe).slice(0,2).map(k=>k[0].toUpperCase()+k.slice(1)).join(', ');
  bar.replaceChildren(
    el('div',{class:'career-group'},el('span',{class:'career-group-label',text:'WRITE A SONG'}),
      ...Object.entries(C.SONG_TYPES).map(([id,t])=>actionButton(t.label,`${attrs(t.recipe)} · −${C.ENERGY.write} energy`,C.blocked(state,'write'),()=>writeSong(id)))),
    el('div',{class:'career-group'},el('span',{class:'career-group-label',text:'GET OUT THERE'}),
      actionButton('Play a show','Freestyle on stage · −'+C.ENERGY.perform+' energy',C.blocked(state,'perform'),perform,'hot'),
      actionButton('Rest',`+${-C.ENERGY.rest} energy`,C.blocked(state,'rest'),rest)),
    el('div',{class:'career-group end'},el('span',{class:'career-group-label',text:C.dateLabel(state).toUpperCase()}),
      actionButton('End month →',`Rent and bills $${C.LIVING_COST}`,null,endMonth,state.actionsLeft?'quiet':'primary-action')));
  const latest=state.log[0];
  $('action-hint').textContent=state.actionsLeft?latest?.text??'':'No actions left. End the month to get paid.';
  $('action-hint').className='career-hint '+(state.actionsLeft?latest?.tone??'':'');
}
function renderCatalog(){
  const songs=[...state.songs].reverse();
  $('catalog-count').textContent=`${songs.length} SONG${songs.length===1?'':'S'} · ${fmt(state.stats.lifetimeStreams)} STREAMS`;
  if(!songs.length){$('catalog').replaceChildren(el('p',{class:'stage-note',text:'No songs yet. Write one, record it at home, then release it as a single.'}));return;}
  $('catalog').replaceChildren(el('ul',{class:'catalog-list'},...songs.map(s=>{
    const type=C.SONG_TYPES[s.type],button=s.status==='written'?actionButton('Record',`At home · $${C.HOME_RECORDING_COST}`,C.blocked(state,'record',s.id),()=>recordSong(s.id))
      :s.status==='recorded'?actionButton('Release','As a single',C.blocked(state,'release',s.id),()=>releaseSong(s.id),'hot'):null;
    const numbers=[['Draft',Math.round(s.pen*100)],['Quality',s.quality],['Critics',s.critic],['Streams',s.status==='released'?fmt(s.totalStreams+s.monthlyStreams):null]].filter(([,v])=>v!=null);
    return el('li',{class:`catalog-song ${s.status}`},
      el('div',{class:'catalog-title'},el('strong',{text:s.title}),el('span',{text:`${type.label}${s.breakout?' · BREAKOUT':''} · ${s.status==='released'?'released '+monthName(s.releasedMonth):s.status}`})),
      el('dl',{},...numbers.map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:String(v)})))),
      button??el('span',{class:'catalog-live',text:s.monthlyStreams>0?`${fmt(s.monthlyStreams)}/mo`:'—'}));
  })));
}
const monthName=m=>C.dateLabel({startYear:state.startYear,month:m});
function renderLog(){
  $('career-log').replaceChildren(...state.log.slice(0,12).map(e=>el('li',{class:e.tone},el('span',{text:monthName(e.month)}),document.createTextNode(e.text))));
}

// ---------- month report ----------
function showReport(before){
  const d=$('report'),income=state.stats.earnings-before.earnings,streams=state.stats.lifetimeStreams-before.streams;
  const rows=[['Streams',fmt(streams)],['Streaming income',money(income)],['Rent and bills','−$'+C.LIVING_COST],
    ['Fans',`${fmt(state.fans)} (${signed(state.fans-before.fans,fmt)})`],['Cash',money(state.cash),state.cash<0?'down':''],
    ['Hype',`${Math.round(state.hype)} (${signed(state.hype-before.hype)})`],['Respect',`${Math.round(state.respect)} (${signed(state.respect-before.respect)})`]];
  const events=state.log.filter(e=>e.month===before.month&&e.tone!=='month').reverse();
  const notes=[];
  if(state.ended==='broke')notes.push('Six months in the red. The career is over.');
  else if(state.monthsBroke)notes.push(`You're in the red. ${C.BROKE_MONTHS_LIMIT-state.monthsBroke} more months like this and it's over. Shows pay cash.`);
  if(!state.ended&&state.month===C.RETIRE_AFTER_MONTHS)notes.push('Three years in. You can retire whenever you want and see your legacy.');
  if(!state.ended&&state.month%12===0)notes.push(`Happy birthday. You're ${C.age(state)}.`);
  d.replaceChildren(el('form',{method:'dialog'},
    el('div',{class:'eyebrow',text:'MONTH REPORT'}),el('h2',{text:before.label}),
    el('dl',{class:'career-stats'},...rows.map(([k,v,cls])=>el('div',{},el('dt',{text:k}),el('dd',{class:cls||null,text:v})))),
    events.length?el('ul',{class:'career-log'},...events.map(e=>el('li',{class:e.tone,text:e.text}))):el('p',{class:'stage-note',text:'A quiet month.'}),
    ...notes.map(n=>el('p',{class:'career-warning',text:n})),
    el('button',{class:'button primary',value:'ok',text:state.ended?'See your legacy':`On to ${C.dateLabel(state)}`})));
  d.onclose=()=>{if(state.ended)openLegacy();};
  d.showModal();
}

// ---------- legacy ----------
function openLegacy(){
  show('legacy');
  const L=state.legacy??C.legacy(state),b=state.build,weights=C.AMBITIONS[state.ambition].weights;
  $('legacy-eyebrow').textContent=state.ended==='broke'?'CAREER OVER · WENT BROKE':`RETIRED AT ${C.age(state)}`;
  $('legacy-title').textContent=L.tier;
  $('legacy-summary').textContent=`${artistName(b)} · ${C.dateLabel({startYear:state.startYear,month:0})} to ${C.dateLabel(state)} · scored as ${C.AMBITIONS[state.ambition].label.toLowerCase()}`;
  $('legacy-score').textContent=L.score;
  $('legacy-pillars').replaceChildren(...Object.entries(L.pillars).map(([k,v])=>el('div',{class:'career-bar'},
    el('span',{text:`${k[0].toUpperCase()+k.slice(1)} · ${Math.round(weights[k]*100)}%`}),el('div',{class:'career-track'},el('i',{style:`width:${v}%`})),el('b',{text:String(v)}))));
  const s=state.stats;
  $('legacy-stats').replaceChildren(...[['Peak fans',fmt(s.peakFans)],['Lifetime streams',fmt(s.lifetimeStreams)],['Earned',money(s.earnings)],['Releases',String(s.releases)],
    ['Breakouts',String(s.breakouts)],['Shows',String(s.shows)],['Best show',s.bestGrade??'—'],['Peak respect',String(Math.round(s.peakRespect))]]
    .map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v}))));
  $('new-career').onclick=()=>{setUrl(state.artistId);openStart(state.artistId);};
}
$('retire').onclick=()=>{
  if(busy||state.pendingShow||!confirm('Retire now? Your legacy is scored and this career ends.'))return;
  C.retire(state);saveCareers();openLegacy();
};

// ---------- start up ----------
{
  const id=new URLSearchParams(location.search).get('artist'),career=id&&careers[id],artist=artists.find(a=>a.id===id);
  if(career&&(id!=='draft'||!artist||career.ended||sameArtist(career.build,artist.build)))openCareer(id);
  else openStart(id??artists[0]?.id);
}
