// Playing a career: the bedroom and venue scenes, the HUD, the action bar and the month report.
import * as Phaser from 'phaser';
import {ERAS} from './model.js';
import * as C from './career.js';
import {HomeScene,W,H} from './home-scene.js';
import {FreestyleScene} from './stage-scene.js';
import {$,el,fmt,money,signed,artistName,toast} from './ui.js';
import {careers,touch} from './storage.js';
import {openLegacy} from './game.js';

let state=null,game=null,busy=false,introNext=false,drawerTab='catalog',active=false;
export function requestIntro(){introNext=true;}
function save(){if(!touch(state))toast('Could not save. Browser storage may be full or blocked.');}

export async function openPlay(id){
  state=careers[id];active=true;
  const intro=introNext;introNext=false;
  closeDrawer();render();
  if(!game){
    // Canvas text needs the web font loaded first; fall back after a short wait if it is unavailable.
    await Promise.race([document.fonts.load('700 20px "Barlow Condensed"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
    game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#0b0c0b',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},banner:false});
    game.scene.add('home',HomeScene,false);game.scene.add('freestyle',FreestyleScene,false);
    window.raplabGame=game; // handy for debugging in the browser console
  }else requestAnimationFrame(()=>game.scale.refresh());
  if(!active)return;
  if(state.pendingShow)goToShow();
  else{switchTo('home',{build:state.build,spot:intro?'door':'idle'});if(intro)caption('DAY ONE',`${state.build.scene} · ${C.dateLabel(state)}`);}
}
export function closePlay(){
  active=false;
  if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
  document.body.classList.remove('show-mode');closeDrawer();
  if($('report').open)$('report').close();
}
function switchTo(key,data){
  for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
  game.scene.start(key,data);
}
const home=()=>{const s=game?.scene.getScene('home');return s?.sys.isActive()&&s.artist?s:null;};
function caption(title,sub){
  const c=$('caption');c.replaceChildren(el('strong',{text:title}),el('span',{text:sub}));
  c.classList.remove('on');void c.offsetWidth;c.classList.add('on');
}

// ---------- actions ----------
async function act(action,run,popText){
  if(busy)return;
  let result;
  try{result=run();}catch(e){toast(e.message);return;}
  save();busy=true;render();
  const h=home();
  if(h){await h.act(action);const text=popText?.(result);if(text&&home())h.pop(text);}
  busy=false;if(active)render();
}
const writeSong=type=>act('write',()=>C.write(state,type),s=>`"${s.title.toUpperCase()}"`);
const recordSong=id=>act('record',()=>C.record(state,id),s=>`QUALITY ${s.quality}`);
const releaseSong=id=>act('release',()=>C.release(state,id),s=>s.breakout?'IT\'S BLOWING UP':`${fmt(s.monthlyStreams)} STREAMS`);
const rest=()=>act('rest',()=>{const before=state.energy;C.rest(state);return state.energy-before;},n=>`+${n} ENERGY`);
async function perform(){
  if(busy)return;
  try{C.startShow(state);}catch(e){toast(e.message);return;}
  save();busy=true;closeDrawer();render();
  const h=home();if(h)await h.act('perform');
  busy=false;if(active)goToShow();
}
function goToShow(){
  document.body.classList.add('show-mode');document.activeElement?.blur();render();
  switchTo('freestyle',{build:state.build,once:true,venueLine:`LIVE AT THE UNDERGROUND · ${C.dateLabel(state).toUpperCase()}`,
    onResult:r=>{if(!state?.pendingShow)return;C.finishShow(state,r);save();render();},
    onDone:backHome});
}
function backHome(){document.body.classList.remove('show-mode');if(!active)return;switchTo('home',{build:state.build,spot:'door'});render();}
$('leave-show').onclick=()=>{if(state.pendingShow){C.cancelShow(state);save();}backHome();};
$('play-menu').onclick=()=>{location.hash='';};

function endMonth(){
  if(busy||state.pendingShow)return;
  const before={label:C.dateLabel(state),month:state.month,fans:state.fans,cash:state.cash,hype:state.hype,respect:state.respect,streams:state.stats.lifetimeStreams,earnings:state.stats.earnings};
  C.endMonth(state);save();render();showReport(before);
}
function retire(){
  if(busy||state.pendingShow||!confirm('Retire now? Your legacy is scored and this career ends.'))return;
  C.retire(state);save();openLegacy(state);
}

// ---------- rendering ----------
function render(){
  if(!state||!active)return;
  const b=state.build,era=ERAS.find(e=>e.id===b.era);
  $('hud-name').textContent=artistName(b);
  $('hud-meta').textContent=`${b.scene} · ${era?.label??''} · age ${C.age(state)}`;
  $('hud-date').textContent=C.dateLabel(state);
  $('hud-actions').textContent=state.pendingShow?'On stage':`${state.actionsLeft} of ${C.ACTIONS_PER_MONTH} actions left`;
  const meter=(label,v)=>el('div',{class:'hud-meter'},el('dt',{text:label}),el('dd',{},el('div',{class:'track',role:'meter','aria-label':label,'aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(v))},el('i',{style:{width:`${Math.max(0,Math.min(100,v))}%`}})),el('b',{text:String(Math.round(v))})));
  $('hud-stats').replaceChildren(
    el('div',{},el('dt',{text:'Cash'}),el('dd',{class:state.cash<0?'down':null,text:money(state.cash)})),
    el('div',{},el('dt',{text:'Fans'}),el('dd',{text:fmt(state.fans)})),
    meter('Energy',state.energy),meter('Hype',state.hype),meter('Respect',state.respect));
  renderActions();if(!$('drawer').hidden)renderDrawer();
}
function button(label,detail,reason,onclick,cls=''){
  return el('button',{class:`act ${cls}`,type:'button',disabled:busy||!!reason,title:reason||null,onclick},el('strong',{text:label}),detail?el('small',{text:reason||detail}):null);
}
const group=(label,...buttons)=>el('div',{class:'act-group'},el('span',{class:'act-label',text:label}),el('div',{class:'act-buttons'},...buttons));
function renderActions(){
  const bar=$('actionbar'),hintEl=$('action-hint');
  $('leave-show').hidden=!document.body.classList.contains('show-mode');
  if(document.body.classList.contains('show-mode')){bar.replaceChildren();hintEl.textContent='';return;}
  const toRecord=state.songs.filter(s=>s.status==='written').sort((a,b)=>b.pen-a.pen)[0];
  const toRelease=state.songs.filter(s=>s.status==='recorded').sort((a,b)=>b.quality-a.quality)[0];
  const waiting=state.songs.filter(s=>s.status!=='released').length;
  bar.replaceChildren(
    group('WRITE',...Object.entries(C.SONG_TYPES).map(([id,t])=>button(t.label,`−${C.ENERGY.write} energy`,C.blocked(state,'write'),()=>writeSong(id)))),
    group('STUDIO',
      button('Record',toRecord?`"${toRecord.title}" · $${C.HOME_RECORDING_COST}`:'Write a song first',toRecord?C.blocked(state,'record',toRecord.id):'Write a song first',()=>recordSong(toRecord.id)),
      button('Release',toRelease?`"${toRelease.title}"`:'Record a song first',toRelease?C.blocked(state,'release',toRelease.id):'Record a song first',()=>releaseSong(toRelease.id),toRelease?'hot':'')),
    group('OUT',button('Play a show',`Freestyle · −${C.ENERGY.perform} energy`,C.blocked(state,'perform'),perform,'hot'),button('Rest',`+${-C.ENERGY.rest} energy`,C.blocked(state,'rest'),rest)),
    group('CAREER',button(`Songs${waiting?` · ${waiting}`:''}`,waiting?`${waiting} not released yet`:`${state.songs.length} in your catalog`,null,()=>toggleDrawer('catalog')),button('Log','What happened',null,()=>toggleDrawer('log')),
      C.canRetire(state)?button('Retire','See your legacy',null,retire):null),
    el('div',{class:'act-group end'},el('span',{class:'act-label',text:C.dateLabel(state).toUpperCase()}),el('div',{class:'act-buttons'},
      button('End month →',`Rent and bills $${C.LIVING_COST}`,null,endMonth,state.actionsLeft?'':'primary'))));
  const latest=state.log[0];
  hintEl.textContent=state.actionsLeft?latest?.text??'':'No actions left. End the month to get paid.';
  hintEl.className='action-hint '+(state.actionsLeft?latest?.tone??'':'');
}

// ---------- drawer: songs and log (the laptop, later) ----------
function toggleDrawer(tab){if(!$('drawer').hidden&&drawerTab===tab){closeDrawer();return;}drawerTab=tab;$('drawer').hidden=false;renderDrawer();$(`tab-${tab}`).focus();}
function closeDrawer(){$('drawer').hidden=true;}
$('drawer-close').onclick=closeDrawer;
for(const t of ['catalog','log'])$(`tab-${t}`).onclick=()=>{drawerTab=t;renderDrawer();};
const monthName=m=>C.dateLabel({startYear:state.startYear,month:m});
function renderDrawer(){
  for(const t of ['catalog','log'])$(`tab-${t}`).setAttribute('aria-selected',String(drawerTab===t));
  const body=$('drawer-body');
  if(drawerTab==='log'){body.replaceChildren(el('ol',{class:'log'},...state.log.slice(0,30).map(e=>el('li',{class:e.tone},el('span',{text:monthName(e.month)}),document.createTextNode(e.text)))));return;}
  const songs=[...state.songs].reverse();
  if(!songs.length){body.replaceChildren(el('p',{class:'muted',text:'No songs yet. Write one, record it, then release it as a single.'}));return;}
  body.replaceChildren(el('p',{class:'muted',text:`${songs.length} song${songs.length===1?'':'s'} · ${fmt(songs.reduce((n,s)=>n+(s.status==='released'?s.totalStreams+s.monthlyStreams:0),0))} streams, counting this month`}),el('ul',{class:'songs'},...songs.map(s=>{
    const type=C.SONG_TYPES[s.type];
    const action=s.status==='written'?button('Record',`$${C.HOME_RECORDING_COST}`,C.blocked(state,'record',s.id),()=>recordSong(s.id))
      :s.status==='recorded'?button('Release','As a single',C.blocked(state,'release',s.id),()=>releaseSong(s.id),'hot'):null;
    const numbers=[['Draft',Math.round(s.pen*100)],['Quality',s.quality],['Critics',s.critic],['Streams',s.status==='released'?fmt(s.totalStreams+s.monthlyStreams):null]].filter(([,v])=>v!=null);
    return el('li',{class:`song ${s.status}`},
      el('div',{class:'song-head'},el('div',{},el('strong',{text:s.title}),el('span',{text:`${type.label}${s.breakout?' · breakout':''} · ${s.status==='released'?'released '+monthName(s.releasedMonth):s.status}`})),action),
      el('dl',{},...numbers.map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:String(v)})))));
  })));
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
    el('dl',{class:'stat-grid'},...rows.map(([k,v,cls])=>el('div',{},el('dt',{text:k}),el('dd',{class:cls||null,text:v})))),
    events.length?el('ul',{class:'log'},...events.map(e=>el('li',{class:e.tone,text:e.text}))):el('p',{class:'muted',text:'A quiet month.'}),
    ...notes.map(n=>el('p',{class:'warn',text:n})),
    el('button',{class:'cta',value:'ok',text:state.ended?'See your legacy':`On to ${C.dateLabel(state)}`})));
  d.onclose=()=>{if(state.ended&&active)openLegacy(state);};
  d.showModal();
}
