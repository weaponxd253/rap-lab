// Playing a career. The apartment is the hub: each object opens a panel with what you can do there.
// The bedroom and venue scenes only draw; the rules live in career.js.
import * as Phaser from 'phaser';
import {ERAS} from './model.js';
import {lookFor} from './looks.js';
import * as C from './career.js';
import {HomeScene,HOTSPOTS,W,H} from './home-scene.js';
import {FreestyleScene} from './stage-scene.js';
import {$,el,fmt,money,signed,artistName,toast,EXPRESSION_X} from './ui.js';
import {careers,touch} from './storage.js';
import {openLegacy} from './game.js';

let state=null,game=null,busy=false,introNext=false,active=false,panel=null,laptopTab='music';
export function requestIntro(){introNext=true;}
function save(){if(!touch(state))toast('Could not save. Browser storage may be full or blocked.');}

export async function openPlay(id){
  state=careers[id];active=true;
  const intro=introNext;introNext=false;
  closePanel();render();
  if(!game){
    // Canvas text needs the web font loaded first; fall back after a short wait if it is unavailable.
    await Promise.race([document.fonts.load('700 20px "Barlow Condensed"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
    game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#0b0c0b',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},banner:false});
    game.scene.add('home',HomeScene,false);game.scene.add('freestyle',FreestyleScene,false);
    game.events.on('home-hotspot',id=>openPanel(id));
    window.raplabGame=game; // handy for debugging in the browser console
  }else requestAnimationFrame(()=>game.scale.refresh());
  if(!active)return;
  if(state.pendingShow)goToShow();
  else{switchTo('home',{build:state.build,spot:intro?'door':'idle'});if(intro)caption('DAY ONE',`${state.build.scene} · ${C.dateLabel(state)}`);}
}
export function closePlay(){
  active=false;
  if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
  document.body.classList.remove('show-mode');closePanel();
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
  closePanel();save();busy=true;render();
  const h=home();
  if(h){h.setControls(false);await h.act(action);const text=popText?.(result);if(text&&home())h.pop(text);h.setControls(true);}
  busy=false;if(active)render();
}
const writeSong=type=>act('write',()=>C.write(state,type),s=>`"${s.title.toUpperCase()}"`);
const recordSong=id=>act('record',()=>C.record(state,id),s=>`QUALITY ${s.quality}`);
const releaseSong=id=>act('release',()=>C.release(state,id),s=>s.breakout?'IT\'S BLOWING UP':`${fmt(s.monthlyStreams)} STREAMS`);
const rest=()=>act('rest',()=>{const before=state.energy;C.rest(state);return state.energy-before;},n=>`+${n} ENERGY`);
async function perform(){
  if(busy)return;
  try{C.startShow(state);}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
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
$('hud-phone').onclick=()=>panel==='phone'?closePanel():openPanel('phone');
$('hud-end').onclick=()=>endMonth();

function endMonth(){
  if(busy||state.pendingShow)return;
  closePanel();
  const before={label:C.dateLabel(state),month:state.month,fans:state.fans,cash:state.cash,hype:state.hype,respect:state.respect,streams:state.stats.lifetimeStreams,earnings:state.stats.earnings};
  C.endMonth(state);save();render();showReport(before);
}
function retire(){
  if(busy||state.pendingShow||!confirm('Retire now? Your legacy is scored and this career ends.'))return;
  C.retire(state);save();openLegacy(state);
}

// ---------- HUD and the object bar ----------
const ICONS={notebook:'✎',mic:'◉',laptop:'▭',bed:'☾',wardrobe:'♜',exit:'➜'};
function render(){
  if(!state||!active)return;
  const b=state.build,era=ERAS.find(e=>e.id===b.era),showing=document.body.classList.contains('show-mode');
  $('hud-name').textContent=artistName(b);
  $('hud-meta').textContent=`${b.scene} · ${era?.label??''} · age ${C.age(state)}`;
  $('hud-date').textContent=C.dateLabel(state);
  $('hud-actions').textContent=state.pendingShow?'On stage':`${state.actionsLeft} of ${C.ACTIONS_PER_MONTH} actions left`;
  const meter=(label,v)=>el('div',{class:'hud-meter'},el('dt',{text:label}),el('dd',{},el('div',{class:'track',role:'meter','aria-label':label,'aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(v))},el('i',{style:{width:`${Math.max(0,Math.min(100,v))}%`}})),el('b',{text:String(Math.round(v))})));
  $('hud-stats').replaceChildren(
    el('div',{},el('dt',{text:'Cash'}),el('dd',{class:state.cash<0?'down':null,text:money(state.cash)})),
    el('div',{},el('dt',{text:'Fans'}),el('dd',{text:fmt(state.fans)})),
    meter('Energy',state.energy),meter('Hype',state.hype),meter('Respect',state.respect));
  const gig=!C.blocked(state,'perform');
  $('phone-badge').hidden=!gig;$('phone-badge').textContent='1';
  $('hud-end').disabled=busy||state.pendingShow;$('hud-end').classList.toggle('primary',!state.actionsLeft);
  $('leave-show').hidden=!showing;
  const focused=document.activeElement?.closest?.('.hot-item')?.dataset.spot;
  const count={mic:state.songs.filter(s=>s.status==='written').length,laptop:state.songs.filter(s=>s.status==='recorded').length};
  $('hotbar').replaceChildren(...HOTSPOTS.map(h=>el('button',{type:'button',class:'hot-item','data-spot':h.id,disabled:busy,onclick:()=>useSpot(h.id)},
    el('span',{class:'hot-icon','aria-hidden':'true',text:ICONS[h.id]}),el('strong',{text:h.label}),el('small',{text:h.verb}),
    count[h.id]?el('b',{class:'hot-badge','aria-label':`${count[h.id]} waiting`,text:String(count[h.id])}):null)));
  if(focused)document.querySelector(`.hot-item[data-spot="${focused}"]`)?.focus({preventScroll:true});
  const latest=state.log[0];
  $('action-hint').textContent=state.actionsLeft?latest?.text??'':'No actions left this month. End the month to get paid.';
  $('action-hint').className='action-hint '+(state.actionsLeft?latest?.tone??'':'');
  if(panel)renderPanel();
}
// From the object bar: walk over, then open the object's panel. Without the scene, open it straight away.
function useSpot(id){
  if(busy)return;
  if(panel===id){closePanel();return;}
  closePanel();const h=home();if(h&&h.controls)h.use(id);else openPanel(id);
}

// ---------- panels ----------
function openPanel(id){
  if(!active||busy||state.pendingShow)return;
  panel=id;home()?.setControls(false);renderPanel();
  $('panel').querySelector('.panel-close')?.focus({preventScroll:true});
}
function closePanel(){
  if(!panel)return;
  const was=panel;panel=null;$('panel').hidden=true;$('panel').replaceChildren();home()?.setControls(true);
  document.querySelector(`.hot-item[data-spot="${was}"]`)?.focus({preventScroll:true});
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&panel&&!document.querySelector('dialog[open]')){e.preventDefault();closePanel();}});
$('viewport').addEventListener('pointerdown',e=>{if(panel&&!e.target.closest('.spot-panel'))closePanel();},true);

function choice(label,detail,reason,onclick,cls=''){
  return el('button',{class:`choice ${cls}`,type:'button',disabled:busy||!!reason,onclick},el('strong',{text:label}),el('span',{text:reason||detail}));
}
const cost=(action,extra)=>[action==='rest'?`+${-C.ENERGY.rest} energy`:`−${C.ENERGY[action]} energy`,'1 action',extra].filter(Boolean).join(' · ');
const monthName=m=>C.dateLabel({startYear:state.startYear,month:m});
function frame(title,sub,...body){
  return [el('header',{class:'panel-head'},el('div',{},el('h2',{text:title}),sub?el('p',{text:sub}):null),
    el('button',{class:'ghost-button panel-close',type:'button','aria-label':'Close',text:'✕',onclick:closePanel})),...body];
}
function renderPanel(){
  const p=$('panel');p.hidden=false;
  p.className=`spot-panel ${panel==='laptop'?'wide':panel==='phone'?'phone':panel==='exit'?'map':''}`;
  p.setAttribute('aria-label',panel);
  p.replaceChildren(...(PANELS[panel]?.()??[]));
}
const PANELS={
  notebook:()=>frame('Notebook','Write a song. What you write depends on your skills.',
    el('div',{class:'choices'},...Object.entries(C.SONG_TYPES).map(([id,t])=>choice(t.label,`${t.blurb} Your strength: ${C.strength(state.build,t.recipe)}. ${cost('write')}`,C.blocked(state,'write'),()=>writeSong(id))))),
  mic:()=>{
    const written=state.songs.filter(s=>s.status==='written');
    return frame('Mic',`Record a demo at home for $${C.HOME_RECORDING_COST}. Your recording strength: ${C.strength(state.build,C.RECORD_RECIPE)}.`,
      written.length?el('div',{class:'choices'},...written.map(s=>choice(`Record "${s.title}"`,`${C.SONG_TYPES[s.type].label} · draft ${Math.round(s.pen*100)} · ${cost('record',`$${C.HOME_RECORDING_COST}`)}`,C.blocked(state,'record',s.id),()=>recordSong(s.id))))
        :el('p',{class:'muted',text:'Nothing to record yet. Write a song at the notebook first.'}));
  },
  laptop:()=>{
    const tabs=el('div',{class:'tabs',role:'tablist'},...[['music','Music'],['stats','Career'],['log','Log']].map(([id,label])=>el('button',{type:'button',role:'tab','aria-selected':String(laptopTab===id),text:label,onclick:()=>{laptopTab=id;renderPanel();}})));
    return frame('Laptop','Release your music and keep an eye on the numbers.',tabs,LAPTOP[laptopTab]());
  },
  bed:()=>frame('Bed','Rest to get your energy back, or sleep through to next month.',
    el('div',{class:'choices'},choice('Rest',`Recharge. ${cost('rest')}`,C.blocked(state,'rest'),rest),
      choice('Sleep until next month',`Ends ${C.dateLabel(state)}: streaming pays out, and $${C.LIVING_COST} goes on rent and bills.`,null,endMonth,state.actionsLeft?'':'hot'))),
  wardrobe:()=>{
    const look=lookFor(state.build);
    return frame('Wardrobe',null,el('div',{class:'wardrobe'},el('div',{class:'wardrobe-look',style:{backgroundImage:`url("${look.portraits}")`,backgroundPosition:`${EXPRESSION_X.neutral} 0`},role:'img','aria-label':look.name}),
      el('div',{},el('strong',{text:`Wearing: ${look.name}`}),el('p',{class:'muted',text:'New outfits will unlock as your career grows. That comes in a later update.'}))));
  },
  exit:()=>frame('Head out','Where to? More of the city opens up as your career grows.',
    el('div',{class:'city'},...PLACES.map(pl=>el('button',{type:'button',class:`pin ${pl.open?'open':''}`,style:{left:pl.x,top:pl.y},disabled:!pl.open||busy||!!C.blocked(state,'perform'),
      title:pl.open?C.blocked(state,'perform')||pl.detail():'Coming later',onclick:perform},el('i',{'aria-hidden':'true'}),el('strong',{text:pl.label}),el('span',{text:pl.open?C.blocked(state,'perform')||pl.detail():'Coming later'})))),
    choice('Play a show at the Underground',`Freestyle for about ${C.expectedCrowd(state)} people. ${cost('perform')}`,C.blocked(state,'perform'),perform,'hot')),
  phone:()=>{
    const gig=C.blocked(state,'perform'),first=!state.stats.shows;
    const news=state.log.filter(e=>e.tone!=='month').slice(0,6);
    return frame('Phone',null,
      el('h3',{class:'phone-h',text:'MESSAGES'}),
      el('article',{class:'message'},el('header',{},el('strong',{text:'The Underground'}),el('span',{text:C.dateLabel(state)})),
        el('p',{text:first?`Heard you've been writing. We've got an open slot this month if you want to try your bars on a real crowd. Expect around ${C.expectedCrowd(state)} people. Pays cash at the door.`
          :`Slot's open again this month. Around ${C.expectedCrowd(state)} people should come through. Same deal: cash at the door.`}),
        choice('Book the show',gig?'':cost('perform'),gig,perform,'hot')),
      el('h3',{class:'phone-h',text:'NOTIFICATIONS'}),
      el('ul',{class:'log'},...news.map(e=>el('li',{class:e.tone},el('span',{text:monthName(e.month)}),document.createTextNode(e.text)))));
  }
};
// Places on the city map, by position on the art. Only the Underground is open in this version.
const PLACES=[
  {label:'The Underground',x:'51%',y:'80%',open:true,detail:()=>`Shows · about ${C.expectedCrowd(state)} people`},
  {label:'Radio station',x:'26%',y:'40%'},{label:'Record label',x:'41%',y:'17%'},{label:'Pro studio',x:'15%',y:'76%'},{label:'The Arena',x:'82%',y:'42%'}
];
const LAPTOP={
  music:()=>{
    const songs=[...state.songs].reverse();
    if(!songs.length)return el('p',{class:'muted',text:'No songs yet. Write one at the notebook, record it at the mic, then release it here.'});
    return el('ul',{class:'songs'},...songs.map(s=>{
      const type=C.SONG_TYPES[s.type];
      const action=s.status==='recorded'?choice('Release',cost('release'),C.blocked(state,'release',s.id),()=>releaseSong(s.id),'hot small'):s.status==='written'?el('span',{class:'song-tag',text:'Record it at the mic'}):null;
      const numbers=[['Draft',Math.round(s.pen*100)],['Quality',s.quality],['Critics',s.critic],['Streams',s.status==='released'?fmt(s.totalStreams+s.monthlyStreams):null],['This month',s.status==='released'?fmt(s.monthlyStreams):null]].filter(([,v])=>v!=null);
      return el('li',{class:`song ${s.status}`},
        el('div',{class:'song-head'},el('div',{},el('strong',{text:s.title}),el('span',{text:`${type.label}${s.breakout?' · breakout':''} · ${s.status==='released'?'released '+monthName(s.releasedMonth):s.status}`})),action),
        el('dl',{},...numbers.map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:String(v)})))));
    }));
  },
  stats:()=>{
    const st=state.stats,streaming=state.songs.reduce((n,s)=>n+(s.status==='released'?s.monthlyStreams:0),0);
    return el('div',{},el('dl',{class:'stat-grid four'},...[['Fans',fmt(state.fans)],['Cash',money(state.cash)],['Streams this month',fmt(streaming)],['Payout this month',money(streaming*C.PAYOUT_PER_STREAM)],
        ['Lifetime streams',fmt(st.lifetimeStreams)],['Earned',money(st.earnings)],['Releases',String(st.releases)],['Shows',String(st.shows)],
        ['Loyalty',String(Math.round(state.loyalty))],['Peak fans',fmt(st.peakFans)],['Breakouts',String(st.breakouts)],['Best show',st.bestGrade??'—']].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
      el('p',{class:'muted',text:`Ambition: ${C.AMBITIONS[state.ambition].label}. ${C.canRetire(state)?'You can retire whenever you want.':`You can retire after ${C.RETIRE_AFTER_MONTHS/12} years (${C.dateLabel({startYear:state.startYear,month:C.RETIRE_AFTER_MONTHS})}).`}`}),
      C.canRetire(state)?choice('Retire','Score your legacy and end this career.',null,retire):null);
  },
  log:()=>el('ol',{class:'log'},...state.log.slice(0,40).map(e=>el('li',{class:e.tone},el('span',{text:monthName(e.month)}),document.createTextNode(e.text))))
};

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
  if(!state.ended&&state.month===C.RETIRE_AFTER_MONTHS)notes.push('Three years in. You can retire from the laptop whenever you want.');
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
