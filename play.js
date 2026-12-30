// Playing a career. The apartment is the hub: each object opens a panel with what you can do there.
// The bedroom and venue scenes only draw; the rules live in career.js.
import * as Phaser from 'phaser';
import {ERAS,ATTRIBUTES} from './model.js';
import {lookFor,wearKey,NPCS,EXPRESSIONS} from './looks.js';
import * as C from './career.js';
import * as G from './guide.js';
import * as I from './interview.js';
import {hint as hostHint} from './tolerance.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as D from './deals.js';
import * as X from './roster.js';
import * as N from './indie.js';
import * as P from './imprint.js';
import * as Books from './finance.js';
import {renderMoney} from './finance-ui.js';
import * as Con from './contracts-ui.js';
import * as Rights from './rights.js';
import {renderRights} from './rights-ui.js';
import * as Team from './team.js';
import {renderTeam} from './team-ui.js';
import * as Roll from './rollout.js';
import {renderRollout} from './rollout-ui.js';
import * as Merch from './merch.js';
import * as Spon from './sponsors.js';
import {renderMerch} from './merch-ui.js';
import * as Hold from './holdings.js';
import {renderHoldings} from './holdings-ui.js';
import * as Living from './living.js';
import {renderLiving} from './living-ui.js';
import * as Wardrobe from './wardrobe.js';
import {renderWardrobe,fresh as freshWardrobe} from './wardrobe-ui.js';
import * as Shops from './shops.js';
import {weekCard} from './fashion-ui.js';
import {renderStreet,renderShop,fresh as freshShops} from './shops-ui.js';
import {ready as dressed,KEEP} from './artist-wear.js';
import * as Disputes from './disputes.js';
import {renderDisputes} from './disputes-ui.js';
import * as Standing from './standing.js';
import {renderStanding} from './standing-ui.js';
import * as House from './house.js';
import {renderLabel,labelMark} from './label-ui.js';
import {clause,runsOwn,advanceLeft,matters} from './deal-types.js';
import * as WR from './songwriting.js';
import {weekBlock} from './writing-guide.js';
import {renderLyricNotebook,writingArt,blockNote} from './lyric-notebook.js';
import {renderScandal} from './scandal-ui.js';
import {renderPen} from './pen-ui.js';

import * as Scandal from './scandal.js';
import {renderHiring,renderRecord,dueIn} from './writers-ui.js';
import {writer as WR_WRITER} from './writer-data.js';
import * as Writers from './writers.js';
import * as B from './beats.js';
import * as Production from './production.js';
import * as Music from './music-world.js';
import {renderMusicHistory} from './music-history.js';
import {musicArt} from './music-art.js';
import * as Art from './artistry.js';
import {artistryArt} from './artistry-art.js';
import {renderAlbumStudio,cohesionBlock} from './album-studio-ui.js';
import {renderIdentity,renderSongDna,renderStudioEvent,directionPicker} from './artistry-ui.js';
import {directionOf,projectType} from './artistry-data.js';
import {renderMarketplace} from './beat-marketplace.js';
import * as T from './takes.js';
import * as M from './mixing.js';
import * as Rel from './release.js';
import * as Audience from './audience.js';
import * as Arc from './career-arc.js';
import * as Replies from './replies.js';
import * as Dialogue from './dialogue.js';
import * as Profile from './legacy-profile.js';
import {level as difficultyOf} from './difficulty.js';
import * as E from './era.js';
import * as Box from './inbox.js';
import * as V from './voice.js';
import * as Press from './media.js';
import * as Img from './image.js';
import * as Feed from './feed.js';
import * as Camp from './campaigns.js';
import * as Charts from './charts.js';
import * as Nx from './next.js';
import * as World from './world.js';
import * as S from './seasons.js';
import * as A from './apartment.js';
import * as Tech from './tech.js';
import * as Co from './comms.js';
import * as Ind from './industry.js';
import * as Net from './network.js';
import * as Moves from './moves.js';
import * as Biz from './business.js';
import * as Live from './live.js';
import * as Lev from './leverage.js';
import * as Money from './money.js';
import * as Pol from './politics.js';
import * as Web from './web.js';
import * as Print from './print.js';
import * as Cal from './calendar.js';
import * as Snd from './sound.js';
import * as Display from './display.js';
import * as Week from './week.js';
import * as Plan from './planner.js';
import * as Recap from './recap.js';
import * as Flow from './flow.js';
import * as Hub from './hub.js';
import {renderPlanner,flowCard,recapCard} from './planner-ui.js';
import {previewBeat,guideVocal} from './beat.js';
import {audioEngine} from './audio-engine.js';
import {playInstrumental} from './audio-playback.js';
import {catalogueReady} from './audio-catalogue.js';
import {HomeScene,HOTSPOTS,PLAQUES,W,H} from './home-scene.js';
import {FreestyleScene} from './stage-scene.js';
import {performanceStage} from './performance-visuals.js';
import {SetScene} from './set-scene.js';
import * as Sh from './show.js';
import * as Nights from './nights.js';
import * as Inc from './incidents.js';
import * as Book from './booking.js';
import * as Tour from './tour.js';
import * as Fest from './festivals.js';
import * as LC from './livecareer.js';
import {$,el,fmt,money,signed,artistName,toast,reducedMotion,fadeThrough,EXPRESSION_X} from './ui.js';
import {careers,touch,withProductionLock} from './storage.js';
import {openLegacy} from './game.js';

let dissTarget=null;
let state=null,game=null,busy=false,introNext=false,active=false,panel=null,laptopTab='music',talkDone=null,ivStep=null,ivFreestyle=false;
const PRODUCER_LOOK=NPCS.find(n=>n.id===G.PRODUCER.id);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export function requestIntro(){introNext=true;}
function save(){if(!touch(state))toast('Could not save. Browser storage may be full or blocked.');}

export async function openPlay(id){
  state=careers[id];active=true;
  void B.loadCatalogue().catch(()=>{});
  void WR.loadLyricLibrary().catch(()=>{});
  void Dialogue.load().catch(()=>{});
  if(!state.ended&&(!state.rivals||!state.labels||L.LABELS.some(l=>!state.labels.rel[l.id]))){R.ensure(state);L.ensure(state);save();}
  if(C.ensureWeeks(state))save();
  if(!Week.ensure(state).mark)Week.begin(state);   // an older save: measure the week from here
  Art.ensure(state);
  const intro=introNext;introNext=false;
  closePanel();render();
  const introDone=intro?playIntro():null;void warm();
  if(!game){
    // Canvas text needs the web font loaded first; fall back after a short wait if it is unavailable.
    await Promise.race([document.fonts.load('700 20px "Barlow Condensed"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
    game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,audio:{noAudio:true},backgroundColor:'#0b0c0b',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},banner:false});
    game.scene.add('home',HomeScene,false);game.scene.add('freestyle',FreestyleScene,false);game.scene.add('show',SetScene,false);
    game.events.on('home-hotspot',id=>openPanel(id));
    window.raplabGame=game; // handy for debugging in the browser console
    keepCanvasFresh(game);
  }
  // Repaint once the screen has settled (and again after the menu's fade), as a window resize would.
  requestAnimationFrame(()=>game.scale.refresh());
  if(!active)return;
  if(state.pendingShow)goToShow();
  else if(state.pendingInterview)enterInterview();
  else if(state.pendingBattle)goToBattle();
  else if(state.pendingShowcase)goToShowcase();
  else if(state.pendingTake){switchTo('home',homeData('idle'));whenHome().then(h=>{if(h&&active&&state.pendingTake)openBooth();});}
  else if(intro){
    // The room loads behind the intro; the artist walks in once it lifts.
    switchTo('home',homeData('outside'));
    await introDone;const h=await whenHome();if(!active||!h)return;
    caption('DAY ONE',`${place()} · ${C.dateLabel(state)}`);
    h.setControls(false);await h.enter();h.setControls(true);
    await wait(900);showUnread();
  }else{switchTo('home',homeData('idle'));whenHome().then(()=>showUnread());}
}
// What the bedroom scene needs: the artist, where they start, the current objective and anyone who may visit.
function homeData(spot){return {build:as('everyday'),home:Living.home(state),spot,goal:goalSpot(),guests:state.guide&&!state.guide.skipped?[PRODUCER_LOOK]:[],
  objects:A.present(state),badges:roomBadges(),plaque:bestPlaque(),devices:devices()};}
// The arrow in the room follows the plan: the object for the next thing on it.
function goalSpot(){const id=Plan.spot(Plan.next(state)?.go);return HOTSPOTS.some(h=>h.id===id)?id:null;}
// The phone counts its own messages on the HUD, so the one on the nightstand doesn't say it again.
function roomBadges(){const {phone,...rest}=A.attention(state);return rest;}
// The phone and the desk's art in the room, from what you own.
function devices(){const r=A.objects(state);return {phone:r.find(o=>o.id==='phone').art,desk:r.find(o=>o.id==='laptop').art};}
// The plaque that hangs in the room: the best one you have.
function bestPlaque(){const p=A.wall(state).plaques[0];return p?PLAQUES[Charts.plaqueArt(p.kind,p.level)]:null;}
// Resolves with the bedroom scene once it has drawn, or null if it never does.
async function whenHome(){for(let i=0;i<150;i++){const h=home();if(h)return h;if(!active)return null;await wait(40);}return null;}
const place=()=>state.build.scene.includes('/')?'The city':state.build.scene;
// Chrome sometimes shows a WebGL canvas as black until something forces a repaint (opening the
// inspector "fixes" it by resizing the page). Refresh on any size change of the room's box, when the tab
// comes back into view, and after a lost GPU context is restored.
function keepCanvasFresh(g){
  const refresh=()=>{if(g.isBooted)g.scale.refresh();};
  // Phaser only rescales when its parent's size changes, so a canvas left at the wrong size while the box
  // stays the same never heals by itself. Check after layout settles: the box has a size but the canvas doesn't fill it.
  const stale=()=>{const box=$('game').getBoundingClientRect(),c=g.canvas?.getBoundingClientRect();
    return box.width>0&&box.height>0&&(!c||c.width<1||c.height<1||Math.abs(Math.max(c.width/box.width,c.height/box.height)-1)>.02);};
  const check=()=>requestAnimationFrame(()=>{if(stale())refresh();});
  if(window.ResizeObserver)new ResizeObserver(check).observe($('game'));
  setInterval(()=>{if(!document.hidden&&g.isBooted&&stale())refresh();},1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestAnimationFrame(refresh);});
  window.addEventListener('pageshow',()=>requestAnimationFrame(refresh));
  g.canvas?.addEventListener('webglcontextlost',e=>e.preventDefault());
  g.canvas?.addEventListener('webglcontextrestored',()=>requestAnimationFrame(refresh));
}
export function closePlay(){
  active=false;Snd.home(false);
  marketFocus?.release();marketFocus=null;
  stopWritingAudio();writingFocus?.release();writingFocus=null;wrView=null;wrOpening=false;writingOpenRequest++;
  if(game)for(const k of ['home','freestyle','show'])if(game.scene.isActive(k))game.scene.stop(k);
  document.body.classList.remove('show-mode','interview-mode');closePanel();
  if($('report').open)$('report').close();
  if($('flow').open)$('flow').close();shutMenu();plannerOpen=null;nextBeat=null;
  $('intro').hidden=true;endTalk('closed');$('interview').hidden=true;$('negotiate').hidden=true;$('writing').hidden=true;wr=null;$('album-studio').hidden=true;asView=null;$('beats').hidden=true;bl=null;stopPreview();$('booth').hidden=true;stopTake();$('mix').hidden=true;stopMixAudio();mx=null;ngOffer=null;ngSigned=null;ivFreestyle=false;
}
// The scene starts once the artist is dressed for it. Usually that was done long before.
let switching=0;
function switchTo(key,data){
  const n=++switching;for(const k of ['home','freestyle','show'])if(game.scene.isActive(k))game.scene.stop(k);
  const start=()=>{if(n===switching&&active)game.scene.start(key,data);};
  if(data.build?.wear&&lookFor(data.build).id.startsWith('wear-')||!data.build?.wear)start();else void dressed(data.build).then(start);
}
// What you're wearing for this (wardrobe.js), and getting every outfit ready before it's needed.
const as=occasion=>Wardrobe.buildFor(state,occasion);
// Your face in a conversation. If the clothes are still being laid out, they go on as soon as they're ready.
function portrait(node,occasion){const b=as(occasion),put=l=>{node.style.backgroundImage=`url("${l.portraits}")`;};node.dataset.for=occasion;put(lookFor(b));void dressed(b).then(l=>{if(node.dataset.for===occasion)put(l);});return node;}
async function warm(){const s=state;KEEP.clear();const all=['everyday','performance','studio','media','business','video','awards','formal'].map(as).filter(b=>b.wear);for(const b of all)KEEP.add(wearKey(b.wear));for(const b of all){if(!active||state!==s)return;await dressed(b);}}
const home=()=>{const s=game?.scene.getScene('home');return s?.sys.isActive()&&s.artist?s:null;};
function caption(title,sub){
  const c=$('caption');c.replaceChildren(el('strong',{text:title}),el('span',{text:sub}));
  c.classList.remove('on');void c.offsetWidth;c.classList.add('on');
}

// ---------- actions ----------
// card: what to show once it's done, from the result: [kind, ref] for flow.js. after: a page to open instead.
async function act(action,run,popText,{card=null,after=null}={}){
  if(busy)return;
  let result;
  try{result=run();}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();
  // Writing and recording are done in studio clothes.
  const change=h&&['write','record'].includes(action)&&Wardrobe.hasOwn(state,'studio');
  if(h){h.setControls(false);if(change)await h.dress(lookFor(as('studio')));await h.act(action);if(change&&home())await h.dress(lookFor(as('everyday')));const text=popText?.(result);if(text&&home())h.pop(text);h.setControls(true);}
  busy=false;if(!active)return;
  render();
  if(card&&result!=null&&showFlow(...card(result)))return;
  // Tez's guide message comes first, then the page.
  await checkGuide();
  if(after&&result&&active&&!panel&&!busy){await whenHome();if(!panel&&!busy)after(result);}
  else settled();
}
// Nothing more to show for that. With the plan running itself, this is where it offers the next thing.
function settled(title){if(active&&!busy&&!panel&&!document.querySelector('dialog[open]'))showFlow('done',{title});}
const writeSong=type=>act('write',()=>C.write(state,type,Math.random,{direction:directionFor(type)}),s=>`"${s.title.toUpperCase()}"`,{card:s=>['wrote',s.id]});
const recordSong=(id,beat,room)=>(state.lastRoom=room,act('record',()=>C.record(state,id,Math.random,{beat,room}),s=>`QUALITY ${s.quality}`,{card:s=>{saidInStudio(s);return ['recorded',s.id];}}));
// What the producer said about the take that just went down.
const studioLine=song=>Dialogue.lines(state,'studio').findLast(l=>l.songId===song?.id);
function saidInStudio(song){const x=studioLine(song),who=x&&Dialogue.sender(state,x.from);if(who&&!Replies.options(state,x.ref).length)toast(`${who.name}: “${x.text}”`,6500);}
const releaseSong=(id,plan={})=>act('release',()=>{Rel.prepare(state,id,plan);return R.releaseDiss(state,id);},s=>s.type==='diss'?`AIMED AT ${R.rival(s.target).name.toUpperCase()}`:s.breakout?'IT\'S BLOWING UP':`${fmt(s.monthlyStreams)} ${V.term(state,'unit').toUpperCase()}`,{after:s=>showReactions({songId:s.id,fresh:true})});
const releaseProject=id=>act('release',()=>C.releaseProject(state,id),a=>`"${a.title.toUpperCase()}" IS OUT`,{after:a=>showReactions({album:a.id,fresh:true})});
const writeDiss=(id,strategy)=>act('write',()=>R.writeDiss(state,id,strategy),s=>`"${s.title.toUpperCase()}"`);
const takeBreak=()=>act('rest',()=>{const before=state.arc.strain;Arc.takeBreak(state);return Math.round(before-state.arc.strain);},n=>n>0?'A REAL BREAK':'A QUIET WEEK');
const rest=()=>act('rest',()=>{const before=state.energy;C.rest(state);return state.energy-before;},n=>`+${n} ENERGY`);
async function perform(){
  if(busy)return;
  try{C.startShow(state);}catch(e){toast(e.message);return;}
  Box.spend(state,'gig');
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  busy=false;if(active)goToShow();
}
function goToShow(){
  document.body.classList.add('show-mode');document.activeElement?.blur();render();
  // With a setlist, the night is the set (set-scene.js, show.js); without one, the plain freestyle round.
  // One thing may happen tonight (incidents.js): before you walk on, between songs, or once it's over.
  const set=Live.setSongs(state).length,show=set?Sh.createShow(state):null,ev=Inc.roll(state,{set:!!set,force:window.raplabIncident??null,tour:!!Tour.current(state),exclude:Tour.shield(state),venue:Book.current(state)?Book.stageVenue(state):Tour.current(state)?Tour.stageVenue(state):Fest.current(state)?Fest.stageVenue(state,Fest.current(state)):null});
  const fe=Fest.current(state);
  if(show&&fe){show.songs=show.songs.slice(0,Fest.slots(fe));show.meters.crowd=Math.max(0,Math.min(100,show.meters.crowd+Fest.crowdShift(show.songs)));}   // a festival: a shorter set, a crowd that may not know you
  if(show&&ev)show.event=ev;
  if(ev?.when==='before')return showIncident(Inc.describe(ev),'BEFORE THE SHOW',i=>{Inc.before(ev,i,show);launchShow(set,show,ev);});
  launchShow(set,show,ev);
}
function launchShow(set,show,ev){
  let incident=null,booked=null,toured=null,fested=null,played=null;
  const b=Book.current(state),td=Tour.current(state),fe=Fest.current(state),v=b?Book.stageVenue(state):td?Tour.stageVenue(state):fe?Fest.stageVenue(state,fe):Live.tonight(state);
  const stage=performanceStage({venueId:v.id,touring:!!td,festivalStage:fe?Fest.stageFor(fe):null,
    attendance:td?.sold??b?.attendance??b?.crowd??b?.expected??(fe?Fest.crowd(fe):C.expectedCrowd(state)),capacity:v.max,
    seed:`${state.artistId}:${state.month}:${td?.city??state.build.scene}:${td?.n??state.showsThisMonth}`});
  switchTo(set?'show':'freestyle',{build:as('performance'),once:true,introTitle:'TAKE THE STAGE',practice:Nights.practice(state),
    freestyleAudio:{context:'underground'},
    venueLine:fe?`${Fest.title(state,fe).toUpperCase()} · ${C.dateLabel(state).toUpperCase()}`:td?`${state.tour.label.toUpperCase()} · ${Tour.title(state,td).toUpperCase()} · DATE ${td.n} OF ${state.tour.dates.length}`:b?`${Book.KINDS[b.kind].label.toUpperCase()} · ${v.name.toUpperCase()} · ${C.dateLabel(state).toUpperCase()}`:`LIVE AT ${v.name.toUpperCase()} · ${C.dateLabel(state).toUpperCase()}`,
    show,stage,
    onResult:r=>{if(!state?.pendingShow)return;const fin=C.finishShow(state,r,Math.random,Book.terms(state)??Tour.terms(state)??Fest.terms(state,show?.songs??[]));R.afterShow(state,fin.crowd);
      played={grade:state.lastShow.grade,crowd:fin.crowd,fee:fin.fee??0,fans:fin.newFans??0,where:v.name};booked=Book.afterShow(state,r,fin);toured=Tour.afterShow(state,r,fin);fested=Fest.afterShow(state,r,fin);incident=Inc.after(state,ev,r,fin);save();render();},
    onDone:()=>{const out=incident,bk=booked,tr=toured,fs=fested,home=()=>bk||tr||fs||!played||!showFlow('show',played,{leave:backHome})?backHome():null;incident=null;booked=null;toured=null;fested=null;
      const events=()=>{if(!out)return home();
        if(out.options)return showIncident(out,'AFTER THE SHOW',i=>{Inc.resolve(state,ev,out,i);save();render();showIncident(out,'AFTER THE SHOW',home);});
        showIncident(out,'AFTER THE SHOW',home);};
      if(bk)return showBooked(bk,events);
      if(tr)return showTourNight(tr,events);
      if(fs)return showFestival(fs,events);
      events();}});
}
// ---------- touring (tour.js) ----------
let tourDraft=null;
const iconAt=i=>({backgroundImage:'url("assets/live/touring-icons.webp")',backgroundPosition:`${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%`});
const usd=n=>`${n<0?'−':''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
function tourEntry(){
  Tour.refresh(state);const t=state.tour;
  if(t?.status==='road')return choice(Tour.onRoad(state)?`On tour: ${t.label}`:`${t.label} starts next week`,Tour.featured(state)?`Tonight: ${Tour.title(state,Tour.featured(state))}.`:'See the dates and the settlements.',null,()=>sub('tour'),'small');
  const open=Object.keys(Tour.TYPES).filter(k=>Tour.unlocked(state,k));
  return open.length?choice('Plan a tour',`${open.map(k=>Tour.TYPES[k].label).at(-1)} and smaller. Cities, prices, the route and the road.`,null,()=>{tourDraft=null;sub('tour');},'small'):null;
}
function tourPanel(){
  Tour.refresh(state);const t=state.tour;
  if(t?.status==='road')return tourRoad();
  const sum=Tour.ensure(state).history.at(-1);if(Tour.summary(state))Tour.seen(state);
  const types=Object.keys(Tour.TYPES),open=types.filter(k=>Tour.unlocked(state,k));
  if(!open.length)return frame('Touring',null,el('p',{class:'muted',text:`Tours start once you draw about ${Tour.TYPES.local.draw} people on your own. You draw about ${Tour.draw(state)}.`}));
  if(!tourDraft||!Tour.unlocked(state,tourDraft.type))tourDraft=Tour.plan(state,open.at(-1));
  const p=tourDraft,e=Tour.estimate(state,p),why=Tour.launchBlocked(state,p),redo=()=>renderPanel();
  const typeTabs=el('nav',{class:'hub-tabs','aria-label':'Tour type'},...types.map(k=>el('button',{type:'button',class:`hub-tab${p.type===k?' on':''}`,disabled:!Tour.unlocked(state,k),title:Tour.unlocked(state,k)?Tour.TYPES[k].blurb:Tour.lockedWhy(state,k),
    onclick:()=>{tourDraft=Tour.plan(state,k);redo();}},document.createTextNode(Tour.TYPES[k].label))));
  const pick=(label,opts,cur,set)=>el('div',{class:'tour-pick'},el('span',{class:'eyebrow',text:label}),el('div',{class:'tour-opts'},...Object.entries(opts).map(([id,o])=>el('button',{type:'button',class:`tour-opt${cur===id?' on':''}`,'aria-pressed':String(cur===id),title:o.blurb??'',onclick:()=>{set(id);redo();}},
    o.icon!=null?el('i',{class:'tour-icon',style:iconAt(o.icon),'aria-hidden':'true'}):null,el('span',{text:o.label})))));
  const rows=e.dates.map((d,i)=>{const c=Tour.city(d.city),full=d.sold/d.capacity;
    return el('li',{class:'tour-city'},
      el('span',{class:'tour-thumb',role:'img','aria-label':c.name,style:{backgroundImage:`url("${Tour.DESTINATIONS_ART}")`,backgroundPosition:Tour.cityPosition(c.art)}}),
      el('div',{class:'tour-city-main'},el('strong',{text:`${i+1}. ${c.name}`}),el('small',{class:'muted',text:`${c.region} · ${Tour.ROOM_KIND[Live.venue(d.venue).tier]} of ${d.capacity.toLocaleString('en-US')} · $${d.price} · wants ${d.demand.toLocaleString('en-US')}`}),
        el('span',{class:'tour-meter',title:`${Math.round(full*100)}% sold`},el('b',{style:{width:`${Math.round(full*100)}%`},class:full>=.98?'full':full<.6?'thin':''})),
        el('small',{text:`${d.sold.toLocaleString('en-US')} sold · net ${usd(d.net)}${i?` · ${d.leg.toLocaleString('en-US')} km by ${Tour.TRANSPORT[d.mode].label.toLowerCase()}`:''}${d.rest?' · rest day after':''}`})),
      el('span',{class:'set-tools'},
        el('button',{type:'button',class:`set-btn tour-rest${d.rest?' on':''}`,'aria-label':`Rest day after ${c.name}`,'aria-pressed':String(!!d.rest),title:'A rest day after this date: stamina back, the voice saved, one more night\'s lodging',disabled:i===e.dates.length-1,text:'☾',onclick:()=>{Tour.toggleRest(p,c.id);redo();}}),
        el('button',{type:'button',class:'set-btn','aria-label':`Move ${c.name} earlier`,disabled:!i,text:'▲',onclick:()=>{Tour.move(p,c.id,-1);redo();}}),
        el('button',{type:'button',class:'set-btn','aria-label':`Move ${c.name} later`,disabled:i===e.dates.length-1,text:'▼',onclick:()=>{Tour.move(p,c.id,1);redo();}}),
        el('button',{type:'button',class:'set-btn','aria-label':`Drop ${c.name}`,disabled:p.cities.length<=Tour.TYPES[p.type].min,text:'✕',onclick:()=>{Tour.removeCity(p,c.id);redo();}})));});
  const more=Tour.CITIES.filter(c=>!p.cities.includes(c.id)&&Tour.TYPES[p.type].reach(state,c));
  const add=more.length&&p.cities.length<Tour.TYPES[p.type].max?el('select',{class:'tour-add','aria-label':'Add a city',onchange:ev=>{Tour.addCity(state,p,ev.target.value);redo();}},
    el('option',{value:'',text:'Add a city…'}),...more.map(c=>el('option',{value:c.id,text:`${c.name} · wants ${Tour.demand(state,c).toLocaleString('en-US')}`}))):null;
  const stat=(k,v,cls)=>el('div',{},el('dt',{text:k}),el('dd',{class:cls??null,text:v}));
  const album=Tour.albumFor(state,p.type),inf=Tour.inflation(state);p.crew??={};
  const crew=el('div',{class:'tour-pick'},el('span',{class:'eyebrow',text:'Crew'}),el('div',{class:'tour-opts'},...Object.entries(Tour.CREW).map(([k,o])=>el('button',{type:'button',class:`tour-opt${Tour.crewOn(p,k)?' on':''}`,'aria-pressed':String(Tour.crewOn(p,k)),title:o.blurb,onclick:()=>{Tour.toggleCrew(p,k);redo();}},
    el('i',{class:'tour-icon',style:iconAt(o.icon),'aria-hidden':'true'}),el('span',{text:`${o.label} · $${Math.round(o.cost*inf).toLocaleString('en-US')}`})))));
  const ops=Tour.openers(state);if(p.crew.opener&&!ops.includes(p.crew.opener))p.crew.opener=null;
  const opener=el('label',{class:'tour-opener'},el('span',{class:'eyebrow',text:'Opener'}),el('select',{'aria-label':'Opener',onchange:ev=>{p.crew.opener=ev.target.value||null;redo();}},
    el('option',{value:'',text:ops.length?'No opener':'Nobody your size is free',selected:!p.crew.opener}),
    ...ops.map(id=>el('option',{value:id,selected:p.crew.opener===id,text:`${R.rival(id).name} · +${Math.round(Tour.openerLift(state,id)*100)}% demand · $${Tour.openerFee(state,id).toLocaleString('en-US')} a date`}))));
  const rehearse=Object.fromEntries([0,1,2,3].map(n=>[n,{label:n?`${n} day${n>1?'s':''}`:'None',blurb:n?`$${Math.round(n*Tour.REHEARSAL*inf).toLocaleString('en-US')} for the room. The set comes easier and the first week is prepared.`:'Straight onto the bus.'}]));
  return frame('Plan a tour',`You draw about ${Tour.draw(state).toLocaleString('en-US')} · starting from ${Tour.home(state).name}`,
    sum?el('p',{class:'tour-last',text:`Last tour: ${sum.label}, ${sum.dates} dates, ${sum.sold.toLocaleString('en-US')} tickets, ${usd(sum.net)} after costs.`}):null,
    typeTabs,el('p',{class:'muted',text:`${Tour.TYPES[p.type].blurb}${album?` The album: "${album.title}" (${p.type==='anniversary'?`${Math.floor((state.month-album.month)/12)} years old, `:''}critics ${album.critic}).`:''}`}),
    el('div',{class:'tour-plan'},
      el('div',{},el('ol',{class:'tour-cities'},...rows),
        el('div',{class:'tour-row-tools'},add,el('button',{type:'button',class:'link-button',text:'Shortest route',onclick:()=>{p.cities=Tour.bestRoute(state,p.cities);redo();}}))),
      el('div',{class:'tour-side'},
        pick('Ticket prices',Tour.PRICES,p.price,id=>p.price=id),
        pick('Transport',Tour.TRANSPORT,p.transport,id=>p.transport=id),
        pick('Lodging',Tour.LODGING,p.lodging,id=>p.lodging=id),
        crew,opener,
        pick('Rehearsals',rehearse,String(p.rehearse??0),id=>p.rehearse=Number(id)),
        pick('Merch',Object.fromEntries(Object.entries(Tour.MERCH).map(([k,o])=>[k,{...o,icon:k==='none'?null:13,blurb:k==='none'?'No table.':`$${Tour.merchPrice(state)} a shirt; the venue keeps 20%. Pay for the stock before you go.`}])),p.merch??'none',id=>p.merch=id),
        el('dl',{class:'stat-grid tour-sum'},stat('Dates',`${e.dates.length} over ${e.weeks} week${e.weeks>1?'s':''}`),stat('Tickets',`${e.sold.toLocaleString('en-US')} of ${e.capacity.toLocaleString('en-US')}`),
          stat('Gross',usd(e.gross)),stat('Promoters',usd(-e.share)),stat('Travel',usd(-e.travel)),stat('Lodging',usd(-e.lodging)),
          stat('Crew',usd(-e.crew)),stat('Merch',e.stock?`${e.stock.toLocaleString('en-US')} for ${usd(e.merchCost)} · sells ${usd(e.merch)}`:'None'),
          stat('Rehearsals',e.rehearse?usd(-e.rehearse):'None'),stat('Net',usd(e.net),e.net<0?'down':null),stat('Lowest stamina',String(e.lowStamina),e.lowStamina<30?'down':null),stat('Things going wrong',Tour.crewOn(p,'manager')?'Rarely':'Now and then')),
        el('p',{class:'muted',text:'Three dates a week. You play the biggest each week; the others go the way you\'ve been playing, how tired you are and who you brought. You can write on the road, but not record or release.'}),
        el('div',{class:'choices'},choice('Hit the road',`Starts next week · ${e.km.toLocaleString('en-US')} km`,why,()=>{try{Tour.launch(state,p);save();toast('The tour is booked.');renderPanel();render();}catch(err){toast(err.message);}},'hot')))));
}
function tourRoad(){
  const t=state.tour,now=C.weekIndex(state),f=Tour.featured(state),week=t.dates.filter(d=>d.week===now),played=t.dates.filter(d=>d.status==='played'),next=t.dates.filter(d=>d.status==='pending'&&d.week>now);
  const big=f&&Live.venue(f.venue).tier>=5;
  const row=d=>el('tr',{class:d.featured?'feat':''},el('td',{text:`${d.n}. ${Tour.city(d.city).name}`}),el('td',{text:d.grade??'—'}),el('td',{text:`${d.sold.toLocaleString('en-US')}/${d.capacity.toLocaleString('en-US')}`}),
    el('td',{text:usd(d.gross)}),el('td',{text:usd(-(d.share+d.travel+d.lodging+(d.crew??0)+(d.mishap?.cost??0)))}),el('td',{text:d.merch?usd(d.merch.revenue):'—'}),el('td',{class:(d.total??d.net)<0?'down':null,text:usd(d.total??d.net)}));
  const table=list=>el('div',{class:'tour-table-wrap'},el('table',{class:'tour-table'},el('thead',{},el('tr',{},...['Date','Grade','Tickets','Gross','Costs','Merch','Net'].map(h=>el('th',{text:h})))),el('tbody',{},...list.map(row))));
  const sum=k=>played.reduce((n,d)=>n+(d[k]??0),0),crewList=Object.keys(Tour.CREW).filter(k=>t.crew?.[k]).map(k=>Tour.CREW[k].label.toLowerCase());
  return frame(t.label,`${Tour.onRoad(state)?`Week ${now-t.start+1} of ${t.weeks}`:'Starts next week'} · ${played.length} of ${t.dates.length} dates played`,
    el('img',{class:'venue-room',src:big?'assets/venues/dressing-room.webp':'assets/venues/tour-bus.webp',alt:big?'The dressing room':'The tour bus'}),
    el('div',{class:'venue-tonight'},
      el('div',{},el('span',{class:'eyebrow',text:'ON THE ROAD'}),el('strong',{text:f?`Tonight: ${Tour.title(state,f)}`:Tour.onRoad(state)?'This week\'s featured date is done':'The bus leaves next week'}),
        el('span',{class:'live-meter',title:`Stamina ${t.stamina}`},el('small',{text:`Stamina ${t.stamina}`}),el('i',{},el('b',{style:{width:`${t.stamina}%`}})))),
      f?choice(`Play ${Tour.city(f.city).name}`,`${f.sold.toLocaleString('en-US')} tickets sold · ${cost('tour')}`,Tour.playBlocked(state),playTourDate,'hot'):null),
    ...(week.length?[el('h3',{class:'phone-h',text:'This week'}),table(week)]:[]),
    el('p',{class:'muted tour-crew',text:`${t.crew?.opener?`Opening: ${R.rival(t.crew.opener).name}. `:''}${crewList.length?`Crew: ${crewList.join(', ')}.`:'No crew: just you and the driver.'}${t.merch?.stock?` Merch: ${t.merch.left.toLocaleString('en-US')} of ${t.merch.stock.toLocaleString('en-US')} left.`:''}`}),
    ...(played.length?[el('h3',{class:'phone-h',text:'Settlements'}),table(played),el('p',{class:'muted',text:`So far: ${sum('sold').toLocaleString('en-US')} tickets, ${usd(sum('total'))} net, +${sum('fans').toLocaleString('en-US')} fans.`}),
      ...played.filter(d=>d.mishap).map(d=>el('p',{class:'muted',text:`${Tour.city(d.city).name}: ${d.mishap.text}${d.mishap.cost?` (${usd(-d.mishap.cost)})`:''}`}))]:[]),
    ...(next.length?[el('h3',{class:'phone-h',text:'Still to come'}),el('ol',{class:'tour-next'},...next.map(d=>el('li',{text:`Week ${d.week-t.start+1}: ${Tour.title(state,d)}${d.featured?' (you play this one)':''}${d.rest?' · rest day after':''}`})))]:[]),
    el('p',{class:'muted',text:'You can write on the bus. The studio and releases wait until you\'re home.'}));
}
async function playTourDate(){
  if(busy)return;
  try{Tour.start(state);}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  busy=false;if(active)goToShow();
}
// After the featured date: its settlement, the rest of the week, and the tour's totals if that was the last.
function showTourNight(out,then){
  const d=$('report'),x=out.date,c=Tour.city(x.city),settle=(n,label)=>el('li',{text:`${label}: ${n.sold.toLocaleString('en-US')} tickets · gross ${usd(n.gross)} · promoter ${usd(-n.share)} · travel ${usd(-n.travel)} · lodging ${usd(-n.lodging)}${n.crew?` · crew ${usd(-n.crew)}`:''}${n.merch?.sold?` · merch ${n.merch.sold.toLocaleString('en-US')} sold, ${usd(n.merch.revenue)}`:''}${n.mishap?.cost?` · ${usd(-n.mishap.cost)}`:''} · net ${usd(n.total??n.net)}${n.mishap?`. ${n.mishap.text}`:''}`});
  const end=out.end;
  d.replaceChildren(el('form',{method:'dialog',class:'battle-result night-result tour-result'},
    el('div',{class:'eyebrow',text:`${state.tour.label.toUpperCase()} · DATE ${x.n} OF ${state.tour.dates.length}`}),
    el('div',{class:'night-art tour-art',role:'img','aria-label':c.name,style:{backgroundImage:`url("${Tour.DESTINATIONS_ART}")`,backgroundPosition:Tour.cityPosition(c.art)}}),
    el('h2',{text:`${c.name}: grade ${x.grade}`}),
    el('ul',{class:'night-lines'},settle(x,'Settlement'),...out.rest.map(n=>settle(n,`${Tour.city(n.city).name} (${n.grade})`))),
    el('p',{class:'muted',text:`Stamina ${state.tour.stamina}.`}),
    end?el('div',{class:'tour-end'},el('h3',{text:`${end.label} done`}),el('p',{text:`${end.dates} dates · ${end.sold.toLocaleString('en-US')} tickets (${end.soldOut} sold out) · ${usd(end.net)} after costs · +${end.fans.toLocaleString('en-US')} fans. Best night: ${Tour.city(end.best).name}.`}),
      end.merch?.sold||end.merch?.left?el('p',{class:'muted',text:`Merch report: ${end.merch.sold.toLocaleString('en-US')} sold for ${usd(end.merch.revenue)}${end.merch.left?`, ${end.merch.left.toLocaleString('en-US')} left in boxes`:', sold out'}.`}):null,
      end.opener?el('p',{class:'muted',text:`${R.rival(end.opener).name} ${end.openerWent==='bad'?'thought the tour was a mess.':'had a good run opening for you.'}`}):null):null,
    el('button',{class:'cta',value:'ok',text:'Continue'})));
  if(end)Tour.seen(state);
  d.onclose=()=>{d.onclose=null;save();then();};
  d.showModal();
}

// ---------- festivals (festivals.js) ----------
const festLogo=(f,cls='')=>el('span',{class:`fest-logo ${cls}`,role:'img','aria-label':f.name,style:{backgroundImage:`url("${Fest.LOGOS_ART}")`,backgroundPosition:Fest.logoPosition(f.logo)}});
function festivalEntry(){
  const e=Fest.thisWeekend(state);if(!e)return null;
  return choice(`Play ${Fest.nameFor(state,Fest.festival(e.fest))}`,`The ${Fest.place(e.place).short} · ${Fest.crowd(e).toLocaleString('en-US')} people · ${Fest.slots(e)} songs · ${cost('perform')}`,Fest.playBlocked(state),playFestival,'hot');
}
function festivalCard(e){
  const f=Fest.festival(e.fest),p=Fest.place(e.place),name=Fest.nameFor(state,f),when=new Date(Date.UTC(state.startYear,e.month,1)).toLocaleString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
  const now=e.week===C.weekIndex(state);
  const status=e.status==='open'?`They want you: the ${p.short}. ${Fest.crowd(e).toLocaleString('en-US')} people, $${Fest.fee(state,e).toLocaleString('en-US')}, ${p.slots} songs.`
    :e.status==='accepted'?`You're on: the ${p.short}${now?', this week. Play it from tonight\'s block.':'.'}`:e.status==='declined'?'You said no this year.':'You\'re not on the bill this year.';
  const bill=e.lineup.slice(0,6).map(x=>el('li',{class:x.you?'you':'',text:`${x.you?artistName(state.build):x.name} · ${Fest.place(x.slot).label.toLowerCase()}`}));
  return el('article',{class:`booking-card fest-card${now?' now':''}`},festLogo(f),
    el('div',{class:'night-body'},
      el('small',{class:'eyebrow',text:`${when.toUpperCase()} · RELATIONSHIP ${Fest.relation(state,f.id)}`}),
      el('strong',{text:name}),el('p',{class:'muted',text:f.identity}),
      el('ol',{class:'fest-bill'},...bill),
      el('p',{text:status}),
      e.status==='open'?el('div',{class:'choices'},choice('Accept',`The weekend of ${when.split(' ')[0]}`,Fest.acceptBlocked(state,e),()=>{try{Fest.accept(state,e.id);save();toast('You\'re on the bill.');renderPanel();render();}catch(err){toast(err.message);}},'hot small'),
        el('button',{type:'button',class:'link-button',text:'Decline',onclick:()=>{Fest.decline(state,e.id);save();renderPanel();}})):null));
}
function festivalSection(){
  const list=Fest.announced(state);Fest.markSeen(state);
  return [el('h3',{class:'phone-h',text:'Festivals'}),
    list.length?el('div',{class:'booking-cards'},...list.map(festivalCard)):el('p',{class:'muted',text:'No lineups out yet. Each festival announces two months ahead.'})];
}
async function playFestival(){
  if(busy)return;
  try{Fest.start(state);}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  busy=false;if(active)goToShow();
}
// After the set: how it went, then the compound and who you spend the evening with.
function showFestival(out,then){
  const d=$('report'),f=Fest.festival(out.fest);
  const compound=()=>d.replaceChildren(el('form',{method:'dialog',class:'battle-result night-result fest-result'},
    el('div',{class:'eyebrow',text:`${out.name.toUpperCase()} · THE ARTIST COMPOUND`}),
    el('img',{class:'fest-compound',src:Fest.COMPOUND_ART,alt:'The artist compound: trailers, tents and the path to the stages'}),
    el('h2',{text:'Who do you spend the evening with?'}),
    el('div',{class:'choices'},...out.compound.map(c=>choice(c.name,c.text,null,()=>{const line=Fest.hangOut(state,c);save();
      d.replaceChildren(el('form',{method:'dialog',class:'battle-result night-result fest-result'},el('div',{class:'eyebrow',text:`${out.name.toUpperCase()} · THE ARTIST COMPOUND`}),
        el('img',{class:'fest-compound',src:Fest.COMPOUND_ART,alt:''}),el('p',{text:line}),el('button',{class:'cta',value:'ok',text:'Continue'})));},'small'))),
    el('button',{class:'link-button',value:'ok',text:'Head home early'})));
  d.replaceChildren(el('form',{method:'dialog',class:'battle-result night-result fest-result',onsubmit:ev=>{ev.preventDefault();compound();}},
    el('div',{class:'eyebrow',text:`${out.name.toUpperCase()} · ${out.label.toUpperCase()}`}),
    festLogo(f,'big'),
    el('h2',{text:`Grade ${out.grade}`}),
    el('ul',{class:'night-lines'},...out.lines.map(t=>el('li',{text:t}))),
    el('button',{class:'cta',text:'To the compound'})));
  d.onclose=()=>{d.onclose=null;save();then();};
  d.showModal();
}

// ---------- booking (booking.js) ----------
// The era's poster for a date: the template for the year, with the bill on it.
function poster(o,cls=''){
  const a=o.artist?R.rival(o.artist)?.name:null,you=artistName(state.build),v=Live.venue(o.venue);
  const top=o.kind==='opening'||o.kind==='support'?a:you,under=o.kind==='opening'||o.kind==='support'?`with ${you}`:o.kind==='co-headline'?`& ${a}`:o.kind==='hometown'?'HOMETOWN NIGHT':o.kind==='private'?'PRIVATE EVENT':'LIVE';
  const f=Book.posterFrame(E.year(state));
  return el('div',{class:`gig-poster gp-f${f} ${cls}`,role:'img','aria-label':`Poster: ${top} ${under} at ${v?.name??''}`,style:{backgroundImage:`url("${Book.POSTERS_ART}")`,backgroundPosition:Book.posterPosition(f)}},
    el('span',{class:'gp-top',text:top}),el('span',{class:'gp-under',text:under}),el('span',{class:'gp-venue',text:o.kind==='private'?'Invitation only':v?.name??''}));
}
function bookingTerms(o){
  if(o.kind==='headline')return `${o.capacity.toLocaleString('en-US')} capacity · $${o.ticket} tickets · hire $${o.hire.toLocaleString('en-US')}`;
  if(o.kind==='co-headline'||o.kind==='hometown')return `About ${o.crowd.toLocaleString('en-US')} people · ${o.share?'half the money':'the usual fee'}`;
  return `About ${o.crowd.toLocaleString('en-US')} people · $${o.fee.toLocaleString('en-US')}${o.kind==='support'?' a date':''}${o.kind==='private'?' · no new fans':''}`;
}
function offerCard(o){
  const p=Book.promoterName(state,o),now=C.weekIndex(state),left=o.expiresWeek-now;
  return el('article',{class:'booking-card'},poster(o),
    el('div',{class:'night-body'},
      el('small',{class:'eyebrow',text:`${Book.KINDS[o.kind].label.toUpperCase()} · ${Book.when(state,o.week).toUpperCase()}`}),
      el('strong',{text:cap(Book.title(state,o))}),
      el('p',{text:`${o.from==='self'?'':`${p} · ${o.via}: `}“${Book.pitch(state,o)}”`}),
      el('p',{class:'muted',text:`${bookingTerms(o)} · ${left<=0?'answer this week':`open ${left+1} more weeks`}`}),
      el('div',{class:'choices'},choice('Accept',Book.KINDS[o.kind].blurb,null,()=>{try{Book.accept(state,o.id);save();toast('Booked.');renderPanel();}catch(e){toast(e.message);}},'hot small'),
        el('button',{type:'button',class:'link-button',text:'Decline',onclick:()=>{Book.decline(state,o.id);save();renderPanel();}}))));
}
function bookedCard(x){
  const now=x.week===C.weekIndex(state);
  return el('article',{class:`booking-card booked${now?' now':''}`},poster(x),
    el('div',{class:'night-body'},
      el('small',{class:'eyebrow',text:`${Book.KINDS[x.kind].label.toUpperCase()}${x.dates>1?` · DATE ${x.date} OF ${x.dates}`:''} · ${Book.when(state,x.week).toUpperCase()}`}),
      el('strong',{text:cap(Book.title(state,x))}),
      el('p',{class:'muted',text:bookingTerms(x)}),
      now?choice('Play the booked show',`${cost('perform')}`,Book.playBlocked(state),playBooking,'hot small'):el('p',{class:'muted',text:'Play it in its week, or whoever booked it will remember.'})));
}
function bookingSection(){
  const offers=Book.openOffers(state),booked=Book.upcoming(state);Book.markSeen(state);
  return [el('h3',{class:'phone-h',text:'Booked'}),
    booked.length?el('div',{class:'booking-cards'},...booked.map(bookedCard)):el('p',{class:'muted',text:'Nothing on the calendar yet.'}),
    el('h3',{class:'phone-h',text:'Offers'}),
    offers.length?el('div',{class:'booking-cards'},...offers.map(offerCard)):el('p',{class:'muted',text:'No offers right now. New ones come in every month.'})];
}
async function playBooking(){
  if(busy)return;
  try{Book.start(state);}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  busy=false;if(active)goToShow();
}
function showBooked(out,then){
  const d=$('report');
  d.replaceChildren(el('form',{method:'dialog',class:'battle-result night-result booking-result'},
    el('div',{class:'eyebrow',text:`${out.label.toUpperCase()}${out.dates>1?` · DATE ${out.date} OF ${out.dates}`:''}`}),
    poster({kind:out.kind,venue:out.venue,artist:out.artistId},'big'),
    el('h2',{text:cap(out.title)}),
    el('dl',{class:'stat-grid'},el('div',{},el('dt',{text:'Grade'}),el('dd',{text:out.grade}))),
    el('ul',{class:'night-lines'},...out.lines.map(t=>el('li',{text:t}))),
    el('button',{class:'cta',value:'ok',text:'Continue'})));
  d.onclose=()=>{d.onclose=null;then();};
  d.showModal();
}
// The night's event as a card: its picture, what happened, and a choice (options) or what came of it (lines).
// then(i) runs with the chosen option, the first if the card is closed another way.
function showIncident(out,eyebrow,then){
  const d=$('report'),opts=out.options??[],art=out.art,reactions=art.sheet==='reactions';
  d.replaceChildren(el('form',{method:'dialog',class:'battle-result night-result incident-result'},
    el('div',{class:'eyebrow',text:eyebrow}),
    el('div',{class:'night-art incident-art',role:'img','aria-label':out.title,style:{backgroundImage:`url("${Inc.artUrl(art)}")`,backgroundSize:reactions?'400% 300%':'400% 200%',backgroundPosition:Inc.artPosition(art)}}),
    el('h2',{text:out.title}),
    el('p',{text:out.text}),
    out.line?el('p',{class:'muted',text:out.line}):null,
    !opts.length&&out.lines?.length?el('ul',{class:'night-lines'},...out.lines.map(t=>el('li',{text:t}))):null,
    ...(opts.length?opts.map((label,i)=>el('button',{class:i?'ghost-button':'cta',value:String(i),text:cap(label.toLowerCase())})):[el('button',{class:'cta',value:'ok',text:eyebrow==='BEFORE THE SHOW'?'Take the stage':'Head home'})])));
  d.onclose=()=>{d.onclose=null;const i=Number(d.returnValue);then(Number.isInteger(i)&&i>=0&&i<opts.length?i:0);};
  d.returnValue='';d.showModal();
}
function backHome(then){document.body.classList.remove('show-mode');if(!active)return;switchTo('home',homeData('door'));render();whenHome().then(async h=>{if(!h)return;if(typeof then==='function')return then();await wait(2200);await checkGuide();settled();});}
$('leave-show').onclick=()=>{if(state.pendingShowcase){if(!confirm('Walk out of the showcase? The label will remember it.'))return;L.skipShowcase(state);save();showcaseResult=null;backHome();return;}if(state.pendingBattle){if(!confirm('Walk off before your verse? That counts as a loss, and the crowd will remember.'))return;R.forfeitBattle(state);save();battleResult=null;backHome();return;}if(ivFreestyle){ivFreestyle=false;I.declineFreestyle(state);save();document.body.classList.remove('show-mode');showInterview();wrapUp(null);return;}if((state.pendingShow||state.pendingNight||state.pendingBooking||state.pendingTour||state.pendingFestival)&&!confirm('Leave before you play? You lose the slot, and the action you spent on it.'))return;if(state.pendingNight){Nights.cancel(state);save();}if(state.pendingBooking){Book.cancel(state);save();}if(state.pendingTour){Tour.cancel(state);save();}if(state.pendingFestival){Fest.cancel(state);save();}if(state.pendingShow){C.cancelShow(state);save();}backHome();};
// ---------- battles ----------
// Head out, hear the rival's opening line, then take the beat. The verdict comes after your verse.
let battleResult=null;
async function startBattle(id,venue,kind='battle'){
  if(busy)return;
  try{R.startBattle(state,id,venue,kind);}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  const r=R.rival(id);
  if(active&&kind==='battle'){
    const answer=await talk({key:'battle',expression:'neutral',text:[r.taunt??`Let's see what you've got.`]},{via:R.BATTLE_VENUES[venue].label,who:r,reply:'Run the beat'});
    if(answer==='closed'){busy=false;return;}
  }
  busy=false;if(active)goToBattle();
}
function goToBattle(){
  const b=state.pendingBattle,r=R.rival(b.rival),venue=R.BATTLE_VENUES[b.venue],o=venue.outlet&&I.outlet(venue.outlet);
  battleResult=null;document.body.classList.add('show-mode');document.activeElement?.blur();render();
  switchTo('freestyle',{build:as('performance'),once:true,practice:Nights.practice(state),introTitle:'YOUR VERSE',venueLine:`${venue.line} · ${b.kind==='live'?'GOING AT':'VS'} ${r.name.toUpperCase()}`,
    freestyleAudio:{context:o?'radio':'battle',id:b.instrumentalId,battleKey:`${state.artistId}:${b.month}:${state.stats.battles??0}:${b.rival}:${b.venue}`},
    onInstrumental:beat=>{if(state.pendingBattle===b){b.instrumentalId=beat.id;save();}},
    doneLine:'TAP OR PRESS SPACE FOR THE VERDICT',
    room:o?{key:`room-${o.id}`,url:o.background,...ROOM_SPOTS[o.id]}:undefined,
    onResult:res=>{if(!state?.pendingBattle)return;battleResult=R.finishBattle(state,res);save();render();},
    onDone:()=>{const out=battleResult;battleResult=null;if(out)showBattle(out);else backHome();}});
}
// The verdict: both verses, who the crowd went with, and what the rival said.
function showBattle(out){
  const d=$('report'),r=R.rival(out.id),won=out.verdict?out.verdict.winner==='you':out.winner==='you';
  const rows=out.kind==='battle'?[['You',`${out.grade} · ${Math.round(out.performance*100)}`],[r.name,`${out.theirGrade} · ${Math.round(out.theirPerformance*100)}`]]:[['Your live response',out.grade]];
  const verdict=out.kind==='battle'?(won?(out.margin>15?`You bodied ${r.name}. It wasn't close.`:`The crowd gives it to you.`):(Math.abs(out.margin)>15?`${r.name} cooked you.`:`The crowd gives it to ${r.name}.`))
    :out.verdict?(won?`That answered "${R.card(state,out.id).rounds[0]?.title??'their diss'}". The round is yours.`:`It wasn't enough. ${r.name} takes the round.`):`${r.name} will hear about it. Their answer comes at the end of the month.`;
  d.replaceChildren(el('form',{method:'dialog',class:'battle-result'},
    el('div',{class:'eyebrow',text:out.kind==='battle'?`BATTLE · ${out.venue.toUpperCase()}`:`LIVE RESPONSE · ${out.venue.toUpperCase()}`}),
    el('div',{class:'battle-faces'},
      portrait(el('div',{class:'battle-face',style:{backgroundPosition:`${EXPRESSION_X[won?'pleased':out.verdict||out.kind==='battle'?'skeptical':'neutral']} 0`}}),'performance'),
      el('strong',{text:'VS'}),
      el('div',{class:'battle-face',style:{backgroundImage:`url("${r.portraits}")`,backgroundPosition:`${EXPRESSION_X[won?'skeptical':out.verdict||out.kind==='battle'?'pleased':'neutral']} 0`}})),
    el('h2',{text:verdict}),
    el('dl',{class:'stat-grid'},...rows.map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
    out.line?el('p',{class:'battle-line'},el('b',{text:`${r.name}: `}),document.createTextNode(`“${out.line}”`)):null,
    el('button',{class:'cta',value:'ok',text:'Head home'})));
  d.onclose=()=>{d.onclose=null;backHome();};
  d.showModal();
}

// ---------- label showcases ----------
// The executive's invite, the freestyle in their office, then how the room took it.
let showcaseResult=null,offerView=null;
async function startShowcase(id){
  if(busy)return;
  try{L.startShowcase(state,id);}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  const l=L.label(id);
  if(active){
    const answer=await talk({key:'showcase',expression:'neutral',text:[l.invite[0]]},{via:`${l.name} · ${L.execOf(state,l).title}`,who:L.execOf(state,l),reply:'Run the beat'});
    if(answer==='closed'){busy=false;return;}
  }
  busy=false;if(active)goToShowcase();
}
function goToShowcase(){
  const l=L.label(state.pendingShowcase.label),room=L.ROOMS[l.room];
  showcaseResult=null;document.body.classList.add('show-mode');document.activeElement?.blur();render();
  switchTo('freestyle',{build:as('performance'),once:true,practice:Nights.practice(state),introTitle:'SHOW THEM WHAT YOU DO',venueLine:`SHOWCASE · ${l.name.toUpperCase()} · ${L.execOf(state,l).name.toUpperCase()} IS WATCHING`,
    freestyleAudio:{context:'studio'},
    doneLine:'TAP OR PRESS SPACE FOR THEIR VERDICT',room:{key:`room-label-${l.room}`,...room},
    onResult:res=>{if(!state?.pendingShowcase)return;showcaseResult=L.finishShowcase(state,res);save();render();},
    onDone:()=>{const out=showcaseResult;showcaseResult=null;if(out)showShowcase(out);else backHome();}});
}
function showShowcase(out){
  const d=$('report'),l=L.label(out.id);
  d.replaceChildren(el('form',{method:'dialog',class:'battle-result'},
    el('div',{class:'eyebrow',text:`SHOWCASE · ${l.name.toUpperCase()}`}),
    el('div',{class:'battle-faces'},el('div',{class:'battle-face',style:{backgroundImage:`url("${L.execOf(state,l).portraits}")`,backgroundPosition:`${EXPRESSION_X[out.expression]} 0`}})),
    el('h2',{text:out.swing>=10?`${L.execOf(state,l).name} is sold.`:out.swing>=0?`${L.execOf(state,l).name} wants to see more.`:`${L.execOf(state,l).name} wasn't feeling it.`}),
    el('dl',{class:'stat-grid'},...[['Grade',out.grade],['Interest',`${out.before} → ${out.after}`]].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{class:out.swing<0&&k==='Interest'?'down':null,text:v})))),
    el('p',{class:'battle-line'},el('b',{text:`${L.execOf(state,l).name}: `}),document.createTextNode(`“${out.line}”`)),
    el('p',{class:'muted',text:out.swing<0?'They won\'t invite you back for a while.':out.after>=L.STAGES.offer?'An offer could come at the end of the month.':`They make offers at ${L.STAGES.offer} interest.`}),
    el('button',{class:'cta',value:'ok',text:'Head home'})));
  d.onclose=()=>{d.onclose=null;backHome();};
  d.showModal();
}

// ---------- the Underground's nights (nights.js) ----------
// This week's night: a freestyle round in the Underground, then what the night gave you.
// A battle night with a rival battle on the table is that battle; an industry night with an invite is that showcase.
let nightOut=null;
async function playNight(){
  const n=Nights.tonightNight(state);
  if(n.kind==='battle'&&Nights.battleRival(state))return startBattle(Nights.battleRival(state),'underground');
  if(n.kind==='industry'&&Nights.showcaseLabel(state))return startShowcase(Nights.showcaseLabel(state));
  if(busy)return;
  try{Nights.start(state);}catch(e){toast(e.message);return;}
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  busy=false;if(!active)return;
  nightOut=null;document.body.classList.add('show-mode');document.activeElement?.blur();render();
  switchTo('freestyle',{build:as('performance'),once:true,practice:Nights.practice(state),introTitle:n.kind==='cypher'?'STEP IN THE CYPHER':n.label.toUpperCase(),venueLine:`${n.label.toUpperCase()} · THE UNDERGROUND · ${C.dateLabel(state).toUpperCase()}`,
    freestyleAudio:{context:n.kind==='cypher'?'cypher':n.kind==='battle'?'battle':'underground'},
    doneLine:'TAP OR PRESS SPACE FOR THE NIGHT',hideRewards:true,
    onResult:r=>{if(!state?.pendingNight)return;nightOut=Nights.finish(state,r);save();render();},
    onDone:()=>{const out=nightOut;nightOut=null;if(out)showNight(out);else backHome();}});
}
function showNight(out){
  const d=$('report'),taste=Nights.TASTES[out.taste];
  d.replaceChildren(el('form',{method:'dialog',class:'battle-result night-result'},
    el('div',{class:'eyebrow',text:`${out.label.toUpperCase()} · THE UNDERGROUND`}),
    el('div',{class:'night-art',role:'img','aria-label':out.label,style:{backgroundImage:`url("${Nights.EVENTS_ART}")`,backgroundPosition:Nights.eventPosition(out.art)}}),
    el('h2',{text:out.won===true?'You won the night.':out.won===false&&out.kind==='battle'?'Not your night.':['S','A'].includes(out.grade)?'The room was yours.':out.grade==='B'?'A good night.':'A rough night.'}),
    el('dl',{class:'stat-grid'},...[['Grade',out.grade],['Crowd wanted',taste.label]].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
    el('ul',{class:'night-lines'},...out.lines.map(t=>el('li',{text:t}))),
    el('button',{class:'cta',value:'ok',text:'Head home'})));
  d.onclose=()=>{d.onclose=null;backHome();};
  d.showModal();
}

// ---------- contract negotiation ----------
// Across the desk in the label's office: six terms, the odds as your Business IQ reads them, the fine print, and the executive's patience.
let ngOffer=null,ngAsk=null,ngReply=null,ngSigned=null;
const cap=t=>t[0].toUpperCase()+t.slice(1);
function enterNegotiation(offerId){
  if(busy)return;
  let o;try{o=K.open(state,offerId);}catch(e){toast(e.message);return;}
  save();ngOffer=offerId;ngAsk=K.startingAsk(o);ngReply=null;ngSigned=null;closePanel();
  fadeThrough(()=>{if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
    document.body.classList.add('interview-mode');showNegotiation();render();},150);
}
function showNegotiation(){
  const o=state.labels.offers.find(x=>x.id===ngOffer),l=L.label(o?.label??ngSigned?.label);
  $('negotiate').hidden=false;$('ng-room').style.backgroundImage=`url("${MEET_ROOMS.negotiation}")`;
  $('ng-logo').replaceChildren(l.logo?el('img',{src:l.logo,alt:''}):el('b',{text:l.name.toUpperCase()}));
  $('ng-title').textContent=l.name;$('ng-meta').textContent=o?`${L.DEAL_TYPES[o.type].label} · good for ${o.expires-state.month} more month${o.expires-state.month===1?'':'s'} · ${K.STYLES[l.id].difficulty} to negotiate · ${K.tone(state,o.id).word}`:'Signed';
  const ex=$('ng-exec');ex.querySelector('.iv-portrait').style.backgroundImage=`url("${L.execOf(state,l).portraits}")`;ex.querySelector('figcaption').textContent=L.execOf(state,l).name;
  const you=$('ng-you');portrait(you.querySelector('.iv-portrait'),'business');you.querySelector('figcaption').textContent=artistName(state.build);
  renderNegotiation();
}
function ngBox(...kids){$('ng-box').replaceChildren(...kids.filter(Boolean));}
function ngFaces(exec,you){$('ng-exec').querySelector('.iv-portrait').style.backgroundPosition=`${EXPRESSION_X[exec]} 0`;$('ng-you').querySelector('.iv-portrait').style.backgroundPosition=`${EXPRESSION_X[you]} 0`;}
function renderNegotiation(){
  const box=$('ng-box');
  if(ngSigned){
    const d=K.dealCard(state),l=L.label(d.label);$('ng-patience').textContent='';ngFaces('pleased','pleased');
    ngBox(el('div',{class:'eyebrow',text:'SIGNED'}),el('h3',{class:'iv-headline',text:`You're signed to ${l.name}.`}),
      el('p',{class:'iv-line'},el('b',{text:L.execOf(state,l).name}),document.createTextNode(K.STYLES[l.id].lines.yes)),
      el('p',{class:'muted',text:`${d.advance?`${money(d.advance-advanceLeft(d))} is in your account.${advanceLeft(d)?` The other ${money(advanceLeft(d))} comes as you deliver ${d.later.length===1?'the album':'the albums'}.`:''} It's an advance against your royalties: your ${d.royalty}% pays it back first. `:''}${d.studio==='pro'?`You record in the label\'s studio now${clause(d,'recoup')==='advance'?', on them':d.type==='joint'?'. The cost comes off the top before you split the profit':', and the cost goes on your balance'}. `:'You record where you like and pay for it. '}${d.marketing?`Every release gets a ${money(d.marketing)} marketing push${d.type==='partnership'?', and twice a year you pay half of one':d.control==='low'?', or less if it isn\'t commercial':''}. `:''}${d.pays==='quarter'?'They pay every three months, a month after the statement. ':''}The deal runs ${d.months} months.`}),
      ngSigned.called?el('p',{class:'warn',text:ngSigned.called}):null,
      el('button',{type:'button',class:'cta',text:'Head home',onclick:exitNegotiation}));
    box.querySelector('button')?.focus({preventScroll:true});return;
  }
  const o=state.labels.offers.find(x=>x.id===ngOffer);
  if(!o){exitNegotiation();return;}
  const l=L.label(o.label),n=o.neg,t=o.terms,base=K.startingAsk(o),firm=K.firmTerms(state,o.id);
  const c=K.chance(state,o.id,ngAsk),est=K.estimate(state,c),natural=K.naturalMonths(o,ngAsk.commit),changed=K.TERMS.some(({id})=>ngAsk[id]!==base[id])||ngAsk.strike.length;
  $('ng-patience').textContent=n.agreed?'Deal agreed':`Patience ${'●'.repeat(n.patience)}${'○'.repeat(Math.max(0,K.STYLES[l.id].patience-n.patience))}`;
  ngFaces(ngReply?.expression??(n.agreed?'pleased':!changed?'neutral':c>=.6?'neutral':'skeptical'),n.agreed?'pleased':'neutral');
  const set=(id,v)=>{const y=box.scrollTop,at=document.activeElement?.getAttribute('aria-label')??document.activeElement?.textContent,term=document.activeElement?.closest('.ng-term')?.dataset.term;ngAsk={...ngAsk,[id]:v};ngReply=null;renderNegotiation();box.scrollTop=y;
    if(term)[...box.querySelectorAll(`.ng-term[data-term="${term}"] button`)].find(b=>(b.getAttribute('aria-label')??b.textContent)===at)?.focus({preventScroll:true});};
  const unit=t.commit.unit,maxCommit=unit==='single'?2:4;
  const row=term=>{
    const {id}=term,months=id==='months',v=months?ngAsk.months??natural:ngAsk[id],moved=ngAsk[id]!==base[id],lock=n.agreed;
    let control;
    if(term.kind==='choice')control=el('div',{class:'ng-seg',role:'radiogroup','aria-label':term.label},...term.options.map(x=>el('button',{type:'button',role:'radio','aria-checked':String(v===x),disabled:lock,text:Con.choiceName(term,x),onclick:()=>set(id,x)})));
    else{
      const step=months?2:id==='royalty'||id==='commit'?1:K.moneyStep(base[id]||1000),min=months?6:id==='commit'?1:0,max=months?natural+24:id==='commit'?maxCommit:id==='royalty'?95:Infinity,put=x=>set(id,months&&x===natural?null:x);
      const shown=id==='royalty'?`${v}%`:id==='commit'?`${v} ${unit}${v===1?'':'s'}`:months?`${v} months`:v?money(v):'None';
      control=el('div',{class:'ng-step'},el('button',{type:'button','aria-label':`Less ${term.label}`,disabled:lock||v-step<min,text:'−',onclick:()=>put(Math.max(min,v-step))}),
        el('output',{text:shown}),el('button',{type:'button','aria-label':`More ${term.label}`,disabled:lock||v+step>max,text:'+',onclick:()=>put(Math.min(max,v+step))}));
    }
    return el('div',{class:`ng-term${moved?' moved':''}`,'data-term':id},Con.icon(n.agreed?'agreed':firm.includes(id)?'locked':id),el('span',{class:'ng-label'},el('strong',{text:id==='commit'?`${cap(unit)}s owed`:term.label}),
      moved?el('small',{text:`Offer: ${months?`${natural} months`:term.kind==='choice'?Con.choiceName(term,base[id]):id==='royalty'?base[id]+'%':id==='commit'?base[id]:money(base[id])}`}):firm.includes(id)?el('small',{class:'firm',text:'Won\'t move'}):null,term.does?el('small',{text:term.does[v]}):id==='advance'&&unit==='album'&&v?el('small',{text:'Half on signing, the rest as albums come out'}):null),control);
  };
  const traps=n.revealed.filter(k=>n.traps.includes(k)),hidden=n.traps.length-traps.length;
  const redo=y=>{save();render();renderNegotiation();if(y!=null)box.scrollTop=y;};
  ngBox(
    el('p',{class:'iv-line'},el('b',{text:L.execOf(state,l).name}),document.createTextNode(ngReply?.line??(n.agreed?'We have a deal. Sign when you\'re ready.':n.rounds?'Well?':`${l.pitch} ${K.tone(state,o.id).line}`))),
    el('div',{class:'ng-terms'},...K.MAIN.map(row)),
    el('h4',{class:'ng-head',text:'The clauses'}),el('div',{class:'ng-terms clauses'},...K.TERMS.slice(K.MAIN.length).filter(c=>matters(c.id,ngAsk.masters)).map(row)),
    el('p',{class:'offer-benefits'},el('span',{text:'Included: '}),document.createTextNode(o.benefits.join(' · '))),
    traps.length?el('div',{class:'ng-traps'},...traps.map(k=>el('label',{class:'ng-trap'},el('input',{type:'checkbox',checked:ngAsk.strike.includes(k),disabled:n.agreed,onchange:e=>set('strike',e.target.checked?[...ngAsk.strike,k]:ngAsk.strike.filter(x=>x!==k))}),
      el('span',{},el('strong',{text:`Strike: ${K.TRAPS[k].label}`}),el('small',{text:K.TRAPS[k].text}))))):null,
    n.lawyer?el('p',{class:'ng-lawyer'},n.lawyer.who==='clinic'||n.lawyer.staff&&!n.lawyer.staff.portraits?null:face(n.lawyer.staff?.portraits??K.LAWYER.portraits,'neutral','message-face'),el('span',{},el('b',{text:`${K.reads(o)?.short??K.LAWYER.name}: `}),document.createTextNode(n.lawyer.lines.join(' '))))
      :el('details',{class:'ng-other'},el('summary',{text:'Get a lawyer to read it'}),Con.lawyerChoices(state,o,id=>{const y=box.scrollTop;try{if(id==='staff')K.staffReads(state,o.id,Team.reader(state));else K.hireLawyer(state,o.id,id);redo(y);}catch(e){toast(e.message);}})),
    n.agreed?null:Con.otherDeals(state,o.id,s=>{if(!confirm(`Ask for a ${s.label.toLowerCase().replace('360 deal','360 deal')} instead? They'll only hear it once.`))return;
      try{ngReply=K.restructure(state,o.id,s.type);}catch(e){toast(e.message);return;}ngAsk=K.startingAsk(o);redo(0);showNegotiation();}),
    Con.leverageBlock(state,o.id),
    el('div',{class:'ng-odds'},
      el('span',{},'Acceptance chance ',el('b',{text:n.agreed?'Agreed':changed?est.text:'It\'s their offer'})),
      est.exact&&changed&&!n.agreed?el('div',{class:'track'},el('i',{style:{width:`${Math.round(c*100)}%`}})):null,
      el('span',{class:'muted',text:hidden&&!n.lawyer?n.revealed.length?'There may be more in the fine print.':'Nobody has checked the fine print.':`Business IQ ${C.strength(state.build,{business:1})>=70?'reads the room well':'gives you a rough read'}.`})),
    el('div',{class:'iv-actions'},
      n.agreed?el('button',{type:'button',class:'cta',text:'Sign the deal',onclick:signDeal})
        :el('button',{type:'button',class:'cta',disabled:!changed,text:'Submit counteroffer',onclick:submitCounter}),
      !n.agreed?el('button',{type:'button',class:'ghost-button',text:changed?'Reset to their offer':'Sign as is',onclick:()=>{if(changed){ngAsk=K.startingAsk(o);ngReply=null;renderNegotiation();}else signDeal();}}):null,
      el('button',{type:'button',class:'ghost-button',text:'Walk away',onclick:()=>{if(confirm(`Turn down ${l.short}? They won't come back for a while.`)){K.decline(state,o.id);save();exitNegotiation();}}})));
}
function submitCounter(){
  const ngLabel=state.labels.offers.find(x=>x.id===ngOffer)?.label;
  let r;try{r=K.counter(state,ngOffer,ngAsk);}catch(e){toast(e.message);return;}
  save();ngReply=r;
  const o=state.labels.offers.find(x=>x.id===ngOffer);
  if(r.result==='walked'){const l=L.label(ngLabel);ngFaces('skeptical','skeptical');
    $('ng-box').replaceChildren(el('p',{class:'iv-line'},el('b',{text:L.execOf(state,l).name}),document.createTextNode(r.line)),el('p',{class:'warn',text:`${l.short} pulled the offer. They won't come back for a while.`}),el('button',{type:'button',class:'cta',text:'Head home',onclick:exitNegotiation}));
    $('ng-patience').textContent='Offer withdrawn';render();return;}
  ngAsk=K.startingAsk(o);renderNegotiation();render();
}
function signDeal(){
  const o=state.labels.offers.find(x=>x.id===ngOffer),l=L.label(o.label),t=o.terms;
  if(!confirm(`Sign with ${l.name}? ${o.buyout&&state.deal?`They pay ${money(Money.buyoutCost(state)-Money.yourPart(state,o))} of your buyout and you pay ${money(Money.yourPart(state,o))}. `:''}${t.cut?`They take ${t.cut}% of shows and brand deals. `:''}${t.advance?money(t.advance)+' advance, ':''}${t.royalty}% ${o.type==='joint'?'of the profit':'royalty'}, ${t.commit.n} ${t.commit.unit}${t.commit.n===1?'':'s'} over ${t.months} months, masters: ${K.CHOICE_LABEL[t.masters].toLowerCase()}.`))return;
  try{ngSigned={label:o.label,...K.sign(state,o.id)};}catch(e){toast(e.message);return;}
  save();render();renderNegotiation();
}
async function exitNegotiation(){
  ngOffer=null;ngAsk=null;ngReply=null;ngSigned=null;mtResult=null;mtAdvice=false;
  await fadeThrough(()=>{$('negotiate').hidden=true;document.body.classList.remove('interview-mode');if(active){switchTo('home',homeData('door'));render();}},150);
  if(active)whenHome().then(h=>h&&settled());
}
$('ng-leave').onclick=()=>exitNegotiation();

// ---------- the notebook (songwriting.js) ----------
// A writing session at the desk. Every kind of song is the same flow: maybe a subject, then slots filled from offered
// options, then a breakdown. Keeping the song spends the write.
let wr=null,wrView=null,wrOpening=false,writingPreview=null,writingRequest=0,writingFocus=null,writingOpenRequest=0,notebookLimit=40;
const TYPE_LABEL={lyrical:'Lyrical',commercial:'Commercial',experimental:'Experimental',storytelling:'Storytelling',diss:'Diss track'};
async function openWriting(type,ctx={}){
  if(busy||wrOpening)return;wrOpening=true;const career=state,request=++writingOpenRequest;
  try{
    if(ctx.legacyId){wr=WR.drafts.ensure(state).legacySessions.find(s=>s.id===ctx.legacyId);if(!wr)throw new Error('Unknown saved diss draft.');}
    else if(type==='diss'&&!ctx.draftId)wr=await withProductionLock(career,persist=>Production.atomic(career,copy=>{const session=WR.start(copy,type,ctx),data=WR.drafts.ensure(copy);session.persistentId=`legacy-writing:${copy.artistId}:${data.nextId++}`;session.id=session.persistentId;session.status='draft';session.title=`Diss at ${R.rival(ctx.target).name}`;data.legacySessions.push(session);return session;},{persist}));
    else{
      try{await WR.loadLyricLibrary();}catch{toast('Extra lyric packs are unavailable. The released library is still available.');}
      if(!active||state!==career||request!==writingOpenRequest)return;
      if(ctx.draftId){wr=WR.drafts.find(state,ctx.draftId);if(!wr)throw new Error('Unknown songwriting draft.');}
      else wr=await withProductionLock(career,persist=>{if(!active||state!==career||request!==writingOpenRequest)throw new Error('The notebook was closed.');return WR.drafts.createDraft(career,{type,ctx,direction:type==='diss'?null:directionFor(type)},{persist});});
    }
    wrView={...(ctx.at?{began:true}:{}),replaceIndex:ctx.at?.replaceIndex??null,sectionId:ctx.at?.sectionId??(type==='commercial'?wr.sections?.find(s=>s.kind==='hook'):null)?.id??(wr.sections?.find(s=>!WR.drafts.writingNow(wr,s.id))??wr.sections?.[0])?.id,pending:false};
    try{writingFocus=audioEngine.focusMusic();}catch{}
  }catch(e){toast(e.message);return;}finally{if(request===writingOpenRequest)wrOpening=false;}
  closePanel();
  fadeThrough(()=>{if(!active||state!==career||request!==writingOpenRequest||!wr)return;if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
    document.body.classList.add('interview-mode');
    $('writing').hidden=false;$('wr-room').style.backgroundImage=`url("${wr.version===2?`assets/songwriting/${state.imprint||state.cash>=250000?'suite':'workstation'}.png`:`assets/backgrounds/${state.imprint||state.cash>=250000?'writing-desk-lux':'writing-desk'}.webp`}")`;
    renderWriting();for(const n of ['wr-book','wr-left','wr-right'])$(n).scrollTop=0;render();},150);
}
async function writingAction(operation){
  const view=wrView,career=state;if(!view||view.pending)return null;view.pending=true;renderWriting();
  try{return await withProductionLock(career,persist=>{if(wrView!==view||state!==career||!active)throw new Error('The notebook was closed. No change was made.');return operation({persist});});}
  catch(e){toast(e.message);return null;}
  finally{if(wrView===view){view.pending=false;renderWriting();}if(active)render();}
}
function stopWritingAudio(){writingRequest++;audioEngine.stopScene('songwriting-preview');writingPreview?.stop?.();writingPreview=null;}
async function previewWritingBeat(beat){
  stopWritingAudio();const request=writingRequest;
  if(writingFocus){const fade=Math.max(0,writingFocus.readyAt-audioEngine.context().currentTime);if(fade)await wait(fade*1000);}
  if(request!==writingRequest)return;
  const track=await playInstrumental(beat,{scope:'songwriting-preview',preview:true,onended:()=>{if(request===writingRequest){writingPreview=null;renderWriting();}}});
  if(request!==writingRequest){track?.stop();return;}writingPreview=track;
  if(!track)toast('This instrumental is unavailable. Your saved lyrics are safe.');if(wr)renderWriting();
}
async function exitWriting(then){
  writingOpenRequest++;wrOpening=false;stopWritingAudio();writingFocus?.release();writingFocus=null;wr=null;wrView=null;
  await fadeThrough(()=>{$('writing').hidden=true;document.body.classList.remove('interview-mode');if(active){switchTo('home',homeData('notebook'));render();}},150);
  if(then&&active){await whenHome();then();}
}
// What stands between a finished song and keeping it, put right from the desk. Then back to the same page.
function fixWriting(id){
  const s=wr,to=s?.version===2?{draftId:s.id,at:{sectionId:wrView.sectionId}}:{legacyId:s?.persistentId},back=()=>openWriting(s.type,to);
  if(!s||busy)return;
  if(id==='end')endWeek(back);
  else if(id==='rest')exitWriting(()=>act('rest',()=>{const before=state.energy;C.rest(state);return state.energy-before;},n=>`+${n} ENERGY`,{after:back}));
  else exitWriting(id==='take'?openBooth:undefined);
}
// Written for somebody else: back to the page with the rest of that work.
const handedIn=r=>exitWriting(()=>{sub('pen');toast(r.line);});
// The song is kept: say so at the desk, with the next step there, instead of a walk back to the bed.
function wroteIt(song){
  if(!song)return;
  if(nextBeat&&!beatPick[song.id]&&B.find(state,nextBeat,song.type))beatPick[song.id]=nextBeat;nextBeat=null;
  const kept=state.songs.find(s=>s.id===song.id);if(!kept||kept.status!=='written'||!showFlow('wrote',song.id,{leave:exitWriting}))exitWriting(()=>checkGuide().then(()=>settled()));
}
$('wr-leave').onclick=()=>{if(wr?.version!==2&&!wr?.persistentId&&wr?.picks.length&&!confirm('Close the notebook? This draft is lost, but nothing is spent.'))return;exitWriting();};
// A gray button tapped says why it's gray. Only reasons, which are sentences; a plain hover name stays quiet.
addEventListener('pointerdown',e=>{const b=e.target.closest?.('button:disabled[title]');if(b&&/[.!]$/.test(b.title)&&!b.textContent.includes(b.title))toast(b.title);},true);
addEventListener('keydown',e=>{
  if(!wr||$('writing').hidden||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea'))return;
  if(wr.version===2){if(e.target.closest?.('select,button'))return;const pick=$('wr-right').querySelector(`[data-lyric-option="${e.key}"]`);if(pick&&!pick.disabled){e.preventDefault();pick.click();}if(e.key==='Escape')exitWriting();return;}
  const n=Number(e.key);if(n>=1&&n<=9){const b=$('wr-right').querySelectorAll('.wr-option')[n-1];if(b&&!b.disabled){e.preventDefault();b.click();}}
  else if(e.key==='Backspace'&&(wr.picks.length||wr.subject)){e.preventDefault();void wrDo(session=>WR.back(session));}
});
const wrDo=async f=>{
  if(wr?.persistentId){if(WR.dissWriter(wr)){toast('This one isn\'t yours to change.');return;}if(wr.savedSongId!=null||wr.status==='archived'){toast('This draft is kept or archived; its saved lyrics are preserved.');return;}const id=wr.persistentId;return writingAction(options=>Production.atomic(state,copy=>{const session=WR.drafts.ensure(copy).legacySessions.find(s=>s.id===id);f(session,copy);return session;},options));}
  try{f(wr,state);}catch(e){toast(e.message);}renderWriting();
};
function renderWriting(){
  if(!wr)return;
  if(wr.version===2){renderLyricNotebook({state,draft:wr,view:wrView,preview:writingPreview,onAction:writingAction,onRender:renderWriting,onPreview:previewWritingBeat,onStop:()=>{stopWritingAudio();renderWriting();},onFinish:wroteIt,onHire:x=>exitWriting(()=>openHiring(x)),onHandIn:handedIn,onFix:fixWriting,onExit:()=>exitWriting()});return;}
  $('wr-book').classList.remove('lyric-notebook');$('wr-status').hidden=$('wr-actions').hidden=true;
  const b=state.build,g=WR.game(wr),sub=WR.subjectInfo(wr),sl=WR.slots(wr),i=wr.picks.length,target=wr.ctx.target&&R.rival(wr.ctx.target);
  $('wr-title').textContent=`${artistName(b).toUpperCase()} · ${g.label.toUpperCase()}`;
  $('wr-meta').textContent=target?`${TYPE_LABEL.diss} at ${target.name} · ${R.STRATEGIES[wr.ctx.strategy].label}`:sub?`${TYPE_LABEL[wr.type]} · ${sub.label}`:`${TYPE_LABEL[wr.type]} · ${g.blurb}`;
  $('wr-progress').textContent=wr.step==='slots'?sl[i].label:wr.step==='done'?'Draft done':'';
  // Left page: what you've written, by section.
  const rows=WR.written(wr),sections=[...new Set(rows.map(r=>r.section))];
  const draft=WR.draftScore(wr,b);
  $('wr-left').replaceChildren(
    el('h3',{text:target?`At ${target.name}`:sub?sub.label:wr.subjects?'Untitled':g.label}),
    ...(wr.step==='subject'?[el('p',{class:'wr-note',text:'Every song starts with something to say.'})]
      :sections.map(sec=>{const rs=rows.filter(r=>r.section===sec);return el('div',{class:'wr-verse'},el('span',{class:'wr-label',text:sec}),
        rs.length>1?el('ol',{},...rs.map(r=>r.text?el('li',{text:r.text}):el('li',{class:'wr-blank',text:' '}))):el('p',{class:rs[0].text?'':'wr-blank',text:rs[0].text??' '}));})),
    el('div',{class:'wr-meter'},el('span',{text:`Draft quality ${draft}/100`}),el('div',{class:'track'},el('i',{style:`width:${draft}%`})),el('span',{class:'wr-small',text:`${i}/${sl.length} done`})));
  // Right page: the next choice.
  const by=WR.dissWriter(wr),right=[],tools=(...kids)=>el('div',{class:'wr-tools'},...kids.filter(Boolean));
  const backButton=()=>el('button',{class:'ghost-button',type:'button',onclick:()=>wrDo(session=>WR.back(session)),text:i?'Cross out the last one':wr.subjects?'Change the subject':'Start over'});
  if(wr.step==='subject'){
    const gt=WR.gates(b),career=wr.subjects.filter(x=>x.career);
    right.push(el('h3',{text:'What\'s it about?'}),
      ...wr.subjects.filter(x=>!x.career).map(x=>el('button',{class:'wr-option',type:'button',onclick:()=>wrDo(session=>WR.chooseSubject(session,b,x.id))},el('strong',{text:x.label}),el('span',{text:x.theme}))),
      career.length?el('span',{class:'wr-label',text:'From your career'}):null,
      ...career.map(x=>el('button',{class:'wr-option career',type:'button',onclick:()=>wrDo(session=>WR.chooseSubject(session,b,x.id))},el('strong',{text:x.label}),el('span',{text:`${x.theme}.${state.month-x.month<=6?' Recent: critics will hear that it\'s real.':''}`}))),
      el('p',{class:'wr-small',text:wr.type==='lyrical'?`Your ratings open ${WR.openCount(b)} of the notebook's ${WR.openCount({picks:Object.fromEntries(ATTRIBUTES.map(a=>[a.id,1]))})} lines. You see ${gt.candidates} options at a time and can tear out ${gt.freeRevisions} pages for free.`:`${g.blurb} You see ${gt.candidates} options at a time and can tear out ${gt.freeRevisions} pages for free.`}));
  }else if(by?.status==='working'){
    right.push(el('h3',{text:`${WR_WRITER(by.writerId).name} has this one`}),el('p',{class:'wr-small',text:`Their diss is ${dueIn(state,by)}. You can keep it or put it away once you've read it.`}),tools(el('button',{class:'ghost-button',type:'button',text:'See the terms',onclick:()=>exitWriting(()=>openHiring({kind:'diss',target:wr?.ctx?.target}))})));
  }else if(wr.step==='slots'){
    const cost=WR.revisionCost(wr,b),why=WR.reviseBlocked(state,wr),note=sl[i].note??g.prompt?.(wr,b);
    right.push(el('h3',{text:sl[i].label}),note?el('p',{class:'wr-small',text:note}):null,
      ...wr.offers.map((id,k)=>{const it=WR.item(wr,id),hs=wr.type==='experimental'?WR.hints(wr,b,id):[];
        return el('button',{class:`wr-option${hs.some(h=>h.chem>0)?' clicks':''}`,type:'button',onclick:()=>wrDo(session=>WR.pick(session,b,id))},
          el('strong',{text:`${k+1}. ${it.text}`}),
          it.notes.length||hs.length?el('span',{text:[...it.notes,...hs.map(h=>`${h.chem>0?'✦ clicks':'✕ clashes'} with "${h.with}"`)].join(' · ')}):null);}),
      tools(backButton(),el('button',{class:'ghost-button',type:'button',disabled:!!why,title:why??'',onclick:()=>wrDo((session,career)=>WR.revise(career,session)),text:`Tear out the page (${cost?`−${cost} energy`:'free'})`})));
  }else{
    const o=WR.outcome(wr,b),stop=wr.savedSongId==null&&wr.status!=='archived'?weekBlock(state,{extra:wr.extraEnergy}):null,auth=WR.authenticity(state,wr);
    const fabricated=wr.type==='diss'?wr.picks.filter(id=>!WR.item(wr,id).notes.every(n=>!n.startsWith('rumour'))).length:0;
    right.push(el('h3',{text:by?`${WR_WRITER(by.writerId).name} wrote this`:'Draft complete'}),el('p',{class:'wr-verdict',text:by?by.credited?'They\'re credited on it.':'Nobody has been told.':WR.verdict(o.play)}),
      by?null:el('div',{class:'wr-scores'},...o.sections.map(x=>el('div',{},el('span',{class:'wr-label',text:`${x.label} · ${Math.round(100*x.total)}`}),
        ...Object.entries(x.parts).filter(([,v])=>v!=null).map(([k,val])=>el('div',{class:'bar-row'},el('span',{text:WR.PART_LABEL[k]??k}),el('div',{class:'track'},el('i',{style:`width:${Math.round(100*val)}%`})),el('span',{text:Math.round(100*val)})))))),
      el('p',{class:'wr-small',text:`Expect a draft around ${Math.round(100*o.pen)} (lyrics ${o.lyrics}, hook ${o.hook}). ${by?'Yours':'Quick write'} would land about ${o.quick}.${auth?` It's about something real: critics +${auth}.`:''}${fabricated?` ${fabricated===1?'One line is a rumour':`${fabricated} lines are rumours`}: if they have receipts, it backfires.`:''}`}),
      tools(stop?blockNote(stop,()=>fixWriting(stop.fix.id),busy):el('button',{class:'cta',type:'button',disabled:busy||wr.savedSongId!=null||wr.status==='archived',onclick:()=>{const s=wr;if(s.persistentId){void writingAction(options=>Production.atomic(state,copy=>WR.finish(copy,WR.drafts.ensure(copy).legacySessions.find(x=>x.id===s.persistentId)),options)).then(wroteIt);}else exitWriting(()=>act('write',()=>WR.finish(state,s),x=>`"${x.title.toUpperCase()}"`,{card:x=>['wrote',x.id]}));},text:`Keep it · ${cost('write',wr.extraEnergy?`−${wr.extraEnergy} more`:'')}`}),by?null:backButton()));
  }
  $('wr-right').replaceChildren(...right.filter(Boolean));
  if(wr.persistentId)$('wr-right').append(el('div',{class:'wr-tools'},el('button',{type:'button',class:'ghost-button',text:'Save and return later',onclick:()=>exitWriting()}),
    el('button',{type:'button',class:'ghost-button',text:wr.status==='archived'?'Restore draft':'Archive draft',onclick:()=>{const id=wr.persistentId;void writingAction(options=>(wr.status==='archived'?WR.drafts.restoreDraft:WR.drafts.archiveDraft)(state,id,options)).then(result=>{if(result&&result.status==='archived')exitWriting();});}})));
}

// ---------- label meetings ----------
// The executive calls you in. Comply, negotiate (a Business IQ roll), refuse, or push back.
// ---------- the Beat Library (beats.js) ----------
// bl: what the library shows. tab: a producer id or 'stash'; type: the song type production is shown for; back: the panel to return to.
let bl=null,audio=null,preview=null,previewRequest=0,marketFocus=null;
const beatPick={};
let nextBeat=null;   // a beat you said you'd write to next
const DIFFICULTY=d=>d<.4?'Easy':d<.65?'Medium':'Hard';
const termsLabel={lease:'Lease',exclusive:'Exclusive',label:'From the label',free:'Free'};
function openBeats({type=null,back=null,producer=null,forSong=null}={}){
  if(busy)return;
  const written=state.songs.find(s=>s.status==='written');
  marketFocus??=audioEngine.focusMusic();
  bl={tab:producer??'picks',type:type??written?.type??'commercial',selected:null,back,forSong,producer,had:B.ensure(state).owned.map(b=>b.id),licenseType:'nonexclusive',filters:{search:'',era:'',genre:'',mood:'',sort:'quality'},loading:!catalogueReady()};
  const view=bl;
  void B.loadCatalogue().then(()=>{if(bl===view){bl.loading=false;renderBeats();}}).catch(e=>{if(bl===view){bl.loading=false;bl.error=e.message;renderBeats();}});
  closePanel();
  fadeThrough(()=>{if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
    document.body.classList.add('interview-mode');
    $('beats').hidden=false;$('bt-room').style.backgroundImage='url("assets/backgrounds/beat-lab.webp")';
    renderBeats();render();},150);
}
async function exitBeats(){
  stopPreview();const was=bl,back=bl?.back;bl=null;
  // The beat you picked or just bought is the one that song gets.
  const owned=B.ensure(state).owned,bought=owned.filter(b=>!was?.had.includes(b.id)).at(-1),chosen=owned.find(b=>b.id===was?.selected)??bought;
  if(was?.forSong!=null&&chosen)beatPick[was.forSong]=chosen.id;
  marketFocus?.release();marketFocus=null;
  await fadeThrough(()=>{$('beats').hidden=true;document.body.classList.remove('interview-mode');if(active){switchTo('home',homeData(!back||back==='flow'?'laptop':back));render();}},150);
  if(!active)return;await whenHome();
  if(was?.forSong!=null&&showFlow('wrote',was.forSong))return;
  if(back)openPanel(back);else if(was?.producer&&bought)showFlow('session',{producer:was.producer,beat:bought.id});else settled();
}
$('bt-leave').onclick=()=>exitBeats();
$('bt-audio').onclick=()=>Display.open();
$('bo-audio').onclick=()=>Display.open();
function stopPreview(){previewRequest++;audioEngine.stopScene('beat-preview');preview?.stop?.();clearTimeout(preview?.timer);preview=null;if(bl)renderBeats();}
async function playPreview(beat){
  if(preview?.id===beat.id){stopPreview();return;}
  stopPreview();const request=previewRequest;preview={id:beat.id,loading:true};renderBeats();
  const fade=marketFocus?Math.max(0,marketFocus.readyAt-audioEngine.context().currentTime):0;
  if(fade)await wait(fade*1000);
  if(request!==previewRequest)return;
  const p=await playInstrumental(beat,{preview:true,onended:()=>{if(request===previewRequest){preview=null;if(bl)renderBeats();}}});
  if(request!==previewRequest){p?.stop();return;}
  if(!p){preview=null;toast('This audio file is unavailable. Try another beat.');if(bl)renderBeats();return;}
  preview={id:beat.id,track:p,stop:p.stop};
  if(!beat.file)preview.timer=setTimeout(()=>{if(request===previewRequest)stopPreview();},p.length*1000);
  renderBeats();
}
async function btDo(operation,{audio:beat}={}){
  const view=bl,career=state;if(!view||view.pending)return;
  view.pending=true;renderBeats();
  try{
    if(beat?.file)await audioEngine.load(`assets/${beat.file}`);
    await withProductionLock(career,persist=>{
      if(bl!==view||state!==career||!active)throw new Error('The marketplace was closed. No transaction was made.');
      return operation({persist});
    });
  }catch(e){toast(e.message);}
  finally{if(bl===view){view.pending=false;renderBeats();}if(active)render();}
}
function retryBeats(){
  const view=bl;if(!view)return;view.error=null;view.loading=true;renderBeats();
  void B.loadCatalogue().then(()=>{if(bl===view){view.loading=false;renderBeats();}}).catch(e=>{if(bl===view){view.loading=false;view.error=e.message;renderBeats();}});
}
function renderBeats(){
  if(bl)renderMarketplace({state,view:bl,preview,onPreview:playPreview,onStop:stopPreview,onAction:btDo,onRender:renderBeats,onRetry:retryBeats});
}
addEventListener('keydown',e=>{
  if(!bl||$('beats').hidden||e.target.closest?.('input,textarea,select,button,a')||document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){e.preventDefault();exitBeats();}
  else if(e.key===' '){const sel=bl.selected==='house'?B.house(bl.type,state):B.ensure(state).owned.find(b=>b.id===bl.selected)??Production.offer(state,bl.selected);if(sel){e.preventDefault();playPreview(sel);}}
});
// The beat a written song will be recorded on: your pick, or the best one you have.
function songBeat(song){const id=beatPick[song.id]??song.instrumental?.id;return B.find(state,id,song.type)&&id!=null?id:B.bestFor(state,song).id;}

// ---------- the booth: The Perfect Take (takes.js) ----------
// bo: the live take, if one is running. {i, take, startAt, end, raf, stop, result}
let bo=null,boResult=null,boLoading=false,takeRequest=0;
const roomPick={};
const SPEED=260; // px per second on the lane, at least
// Fast bars run their words together. Where the lane is long enough to still see them coming, it moves faster and spreads them out.
function laneSpeed(notes,width){
  const need=notes.slice(1).map((n,i)=>(notes[i].word.length*8.5+34)/Math.max(.05,n.time-notes[i].time)).sort((a,b)=>a-b);
  return Math.round(Math.max(SPEED,Math.min(440,(width-96)/1.7,need[Math.floor(need.length*.9)]??SPEED)));
}
function boothArt(room){return room==='home'?((state.gear??[]).length>=3?'home-studio':'bedroom'):room==='elite'?'booth-elite':'booth';}
function openBooth(){
  if(!state.pendingTake)return;
  closePanel();boResult=null;
  fadeThrough(()=>{if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
    document.body.classList.add('interview-mode');
    $('booth').hidden=false;$('bo-room').style.backgroundImage=`url("assets/backgrounds/${boothArt(state.pendingTake.room)}.webp")`;
    renderBooth();render();},150);
}
function startBooth(songId,beat,room){
  if(busy)return;state.lastRoom=room;
  try{T.startSession(state,songId,{beat,room});}catch(e){toast(e.message);return;}
  save();openBooth();
}
async function exitBooth(){
  stopTake();
  let song=null;
  try{song=T.finishSession(state);}catch(e){toast(e.message);return;}
  save();
  const leave=async then=>{
    await fadeThrough(()=>{$('booth').hidden=true;document.body.classList.remove('interview-mode');if(active){switchTo('home',homeData('mic'));render();}},150);
    if(active&&await whenHome()&&then)then();
  };
  saidInStudio(song);
  if(!showFlow('recorded',song.id,{leave}))leave(()=>checkGuide().then(()=>settled()));
}
$('bo-leave').onclick=()=>{
  const t=state?.pendingTake;if(!t)return;
  const left=t.sections.filter(s=>s.best==null).map(s=>s.label);
  if(bo||boLoading)return;
  if(left.length&&!confirm(`${left.join(' and ')} ${left.length>1?'have':'has'} no take yet. Finish anyway? ${left.length>1?'They get':'It gets'} a quick take.`))return;
  exitBooth();
};
function stopTake(){takeRequest++;boLoading=false;audioEngine.stopScene('recording');if(!bo)return;cancelAnimationFrame(bo.raf);clearTimeout(bo.flash);bo.stop?.();bo=null;}
function boTime(){
  return bo.playback.elapsed(true)-audioEngine.settings().latencyMs/1000;
}
// practice: a run-through of the same words, free and never kept.
async function recordTake(i,practice=false){
  if(bo||boLoading||!state.pendingTake)return;
  const why=practice?null:T.takeBlocked(state,i);if(why){toast(why);return;}
  boLoading=true;const request=++takeRequest,session=state.pendingTake;renderBooth();
  try{await B.loadCatalogue();}catch{}
  if(request!==takeRequest||!active||state.pendingTake!==session)return;
  const beat=T.sessionBeat(state),draft=T.createTake(state.build,beat,T.sections(T.sessionSong(state))[i]);
  const p=await playInstrumental(beat,{scope:'recording',duration:T.takeLength(draft)+.5,delay:.35});
  if(request!==takeRequest||!active||state.pendingTake!==session){p?.stop();return;}
  boLoading=false;
  if(!p){toast('This instrumental could not be loaded. No take was charged.');renderBooth();return;}
  let take;try{take=practice?T.practiceTake(state,i):T.beginTake(state,i);}catch(e){p.stop();toast(e.message);renderBooth();return;}
  save();boResult=null;
  bo={i,take,practice,playback:p,startAt:p.startAt,end:T.takeLength(take),stop:p.stop,speed:laneSpeed(take.notes,$('bo-lane').clientWidth||0),lastBeat:-1,flash:0,padHit:0,padState:0};
  const notes=$('bo-notes');notes.replaceChildren(
    ...take.breaths.map(b=>Object.assign(el('span',{class:'bo-breath'}),{_t:b.time})),
    ...take.notes.map(n=>Object.assign(el('span',{class:`bo-note ${n.kind}`,text:n.word,style:n.end?{minWidth:`${Math.max(44,(n.end-n.time)*bo.speed)}px`,justifyContent:'flex-start'}:{}}),{_note:n})));
  bo.els=[...notes.children];
  renderBooth();
  const tick=()=>{if(!bo)return;takeFrame();if(bo)bo.raf=requestAnimationFrame(tick);};bo.raf=requestAnimationFrame(tick);
}
function takeFrame(){
  const t=boTime(),take=bo.take,spb=60/take.settings.bpm;
  const r=T.expire(take,t);
  if(r.missed.length){boFlash('MISS','var(--dim)');bo.padHit=performance.now();bo.padState=4;}
  if(r.breathless.length)boFlash('OUT OF BREATH','#7fd8ff');
  for(const e of bo.els){
    const n=e._note,time=e._t??n.time,x=96+(time-t)*bo.speed;
    e.style.transform=`translateX(${x}px)`;e.style.visibility=x>-400&&x<2400?'visible':'hidden';
    if(n){e.classList.toggle('hit',n.result==='perfect'||n.result==='good');e.classList.toggle('miss',n.result==='miss');}
  }
  // The pad: lit when a word is coming up or in its window, flashing on a hit or a miss.
  const next=take.notes.find(n=>!n.result),dt=next?(next.time-t)*1000:Infinity;
  const pad=performance.now()-bo.padHit<150?bo.padState:Math.abs(dt)<=take.settings.goodMs?2:dt<spb*1000?1:0;
  $('bo-pad').dataset.state=String(pad);
  $('bo-level').style.height=`${Math.round(Math.min(1,take.level)*100)}%`;
  const beat=Math.floor((t-(take.settings.beatOffsetSeconds??0))/spb);
  if(beat!==bo.lastBeat){bo.lastBeat=beat;$('bo-count').textContent=beat>=0&&beat<take.settings.countInBeats?String(take.settings.countInBeats-beat):'';}
  renderLyrics(t);
  if(t>bo.end||bo.playback.state==='stopped')endTake();
}
function boFlash(text,color){const f=$('bo-feedback');f.textContent=text;f.style.color=color;clearTimeout(bo.flash);bo.flash=setTimeout(()=>{f.textContent='';},380);}
function boPress(){
  if(!bo)return;
  const r=T.press(bo.take,boTime());
  bo.padHit=performance.now();
  if(r.grade==='stray'){bo.padState=4;boFlash('OFF BEAT','var(--orange)');}
  else{bo.padState=3;boFlash(r.grade==='perfect'?(r.note.kind==='punch'||r.note.kind==='emph'?'DEAD ON':'PERFECT'):r.offsetMs<0?'EARLY':'LATE',r.grade==='perfect'?'var(--lime)':'var(--text)');}
}
function boRelease(){if(!bo)return;const r=T.release(bo.take,boTime());if(r)boFlash(r.held===1?'HELD':'LET GO EARLY',r.held===1?'#7fd8ff':'var(--muted)');}
function endTake(){
  const {i,take,practice}=bo;stopTake();
  boResult={i,practice,...(practice?T.scoreTake(take):T.submitTake(state,i,take))};if(!practice)save();
  clearLane();renderBooth();
}
// Cut it short. Practice just ends; a real take is spent, with nothing kept from it.
function cutTake(){
  if(!bo)return;const {practice}=bo;stopTake();boResult=null;clearLane();renderBooth();toast(practice?'Practice stopped.':'Take stopped. Nothing from it was kept.');
}
function clearLane(){
  $('bo-notes').replaceChildren();$('bo-count').textContent='';$('bo-feedback').textContent='';$('bo-pad').dataset.state='5';
}
function renderLyrics(t){
  const take=bo?.take;if(!take){return;}
  const spb=60/take.settings.bpm,bar=Math.max(0,Math.min(take.breaths.length-1,Math.floor(((t-(take.settings.beatOffsetSeconds??0))/spb-take.settings.countInBeats)/4)));
  const line=b=>take.notes.filter(n=>n.bar===b);
  const words=b=>el('div',{class:`line${b===bar?'':' next'}`},...line(b).map(n=>el('span',{class:`w ${n.kind} ${n.result??''}`,text:n.word})));
  const sec=T.sections(T.sessionSong(state))[bo.i];
  $('bo-lyrics').replaceChildren(el('span',{class:'label',text:`${bo.practice?'Practice · ':''}${sec.label} · bar ${bar+1} of ${take.breaths.length}`}),words(bar),bar+1<take.breaths.length?words(bar+1):el('div',{class:'line next',text:' '}));
}
function renderBooth(){
  const t=state.pendingTake;if(!t)return;
  const song=T.sessionSong(state),beat=T.sessionBeat(state),secs=T.sections(song);
  $('bo-title').textContent=`${C.ROOMS[t.room].label.toUpperCase()} · "${song.title.toUpperCase()}"`;
  $('bo-meta').textContent=`${C.songType(song).label} · on "${beat.name}" (${B.STYLES[beat.style].label}, ${beat.bpm} BPM) · room ceiling ${C.roomCeiling(state,t.room)}`;
  $('bo-progress').textContent=`Energy ${Math.round(state.energy)} · ${money(state.cash)}`;
  $('bo-leave').disabled=!!bo||boLoading;$('booth').classList.toggle('rec',!!bo||boLoading);
  $('bo-audio').disabled=!!bo||boLoading;
  $('bo-mic').className=`bo-mic${bo?' rec':boResult?.kept?' kept':''}`;
  $('bo-sections').replaceChildren(...t.sections.map((s,i)=>{
    const c=T.retakeCost(state,i),why=bo?'Recording…':boLoading?'Loading instrumental…':T.takeBlocked(state,i);
    const label=s.takes?`Retake${c.energy?` (−${c.energy} energy${c.cash?`, ${money(c.cash)}`:''})`:` (${T.FREE_TAKES-s.takes} more included)`}`:'Record it';
    return el('div',{class:`bo-section${bo?.i===i||(!bo&&boResult?.i===i)?' current':''}`},
      el('h3',{},document.createTextNode(s.label),el('small',{text:s.takes?`${s.takes} take${s.takes>1?'s':''}`:'no take yet'})),
      el('p',{class:s.best!=null?'best':'muted',text:s.best!=null?`Best take ${Math.round(100*s.best)}`:secs[i].lines.map(l=>l.text).join(' / ').slice(0,90)+'…'}),
      el('button',{type:'button',class:s.takes||bo||boLoading?'ghost-button':'cta',disabled:!!why,title:why??'',text:label,onclick:()=>recordTake(i)}),why&&!bo&&!boLoading?el('p',{class:'why-not',text:why}):null);
  }));
  if(!bo){
    $('bo-pad').dataset.state='5';
    const first=t.sections.findIndex(s=>s.best==null);
    $('bo-lyrics').replaceChildren(el('span',{class:'label',text:'The Perfect Take'}),el('div',{class:'line',text:boResult?.practice?`${t.sections[boResult.i].label}: ${Math.round(100*boResult.play)} in practice. Not kept.`:boResult?`${t.sections[boResult.i].label}: take ${Math.round(100*boResult.play)}${boResult.kept?', kept':`, best is still ${Math.round(100*boResult.best)}`}.`:'Hit each word on the pad as it arrives.'}));
    const d=T.sessionDelivery(state),tryIt=first>=0?first:boResult?.i??0;
    $('bo-panel').replaceChildren(...[
      boResult?el('div',{class:'bo-wave','data-w':String(boResult.waveform),role:'img','aria-label':'How the take came out'}):null,
      boResult?el('div',{class:'bo-stats'},...[['Perfect',boResult.perfect],['Good',boResult.good],['Missed',boResult.miss],['Off beat',boResult.strays],['Clipped',boResult.clips],['Out of breath',boResult.outOfBreath],['Best streak',boResult.maxCombo]].map(([k,v])=>el('span',{},document.createTextNode(`${k} `),el('b',{text:String(v)})))):null,
      el('p',{text:boResult?(boResult.clips>1?'The levels went into the red. Cleaner hits keep the meter down.':boResult.play>=.85?'That\'s the one. Clean, on the beat, every punchline landed.':boResult.play>=.6?'Solid take. A retake could tighten it.':'Rough. The engineer is looking at you through the glass.')
        :'Space, Enter, a click or a tap hits a word. Hold the blue words until they end, and let go before the breath mark or you run out of air. Orange words are rhymes and punchlines: they pay in full only dead on. Sloppy hits push the level meter into the red.'}),
      boothForecast(t,d,beat),
      el('div',{class:'bo-actions'},first>=0?el('button',{type:'button',class:'cta',text:boLoading?'Loading instrumental…':`Record ${t.sections[first].label}`,disabled:boLoading||!!T.takeBlocked(state,first),onclick:()=>recordTake(first)}):null,
        el('button',{type:'button',class:'ghost-button',text:`Practice ${t.sections[tryIt].label} (free)`,disabled:boLoading,onclick:()=>recordTake(tryIt,true)}),
        el('button',{type:'button',class:first>=0?'ghost-button':'cta',text:t.sections.some(s=>s.best!=null)?'Keep these takes':'Finish with quick takes',disabled:boLoading,onclick:()=>$('bo-leave').click()}))].filter(Boolean));
  }else{
    $('bo-panel').replaceChildren(el('p',{class:'muted',text:`${bo.practice?'Practicing':'Recording'} ${t.sections[bo.i].label}. Tap anywhere, or press Space, as each word reaches the pad.`}),
      el('button',{type:'button',class:'ghost-button bo-stop',text:bo.practice?'Stop practicing':'Stop this take',title:bo.practice?'':'It counts as one of your takes',onclick:cutTake}));
  }
}
// Where the session stands: what the song gets now, what one click would have got, and what's still there to win.
function boothForecast(t,d,beat){
  const n=x=>Math.round(100*x),quick=C.quickStrength(state.build),now=n(Math.min(d.take,d.cap)),done=t.sections.every(s=>s.best!=null),any=t.sections.some(s=>s.best!=null);
  const row=(k,v,cls)=>el('span',{class:cls??''},document.createTextNode(`${k} `),el('b',{text:String(v)}));
  return el('div',{class:'bo-forecast'},
    el('div',{class:'bo-stats'},any?row(done?'Delivery':'Delivery so far',now,now>quick?'up':now<quick?'down':''):null,row('Quick record gets about',Math.min(quick,n(d.cap))),done?null:row('Perfect takes from here',n(d.best))),
    el('p',{class:'muted',text:`${any&&!done?'Sections you leave get a quick take. ':''}Each section includes ${T.FREE_TAKES} takes and the best one is kept.${n(d.cap)<=95&&n(d.best)>=n(d.cap)?` "${beat.name}" only lets a take reach ${n(d.cap)}: a beat that fits you better goes further.`:''}`}));
}
addEventListener('keydown',e=>{
  if(!state?.pendingTake||$('booth').hidden||e.target.closest?.('input,textarea,select'))return;
  if((e.code==='Space'||e.code==='Enter')&&!e.repeat){
    if(e.target.closest?.('button')&&(!bo||e.target.closest('.bo-stop')))return;
    e.preventDefault();if(bo)boPress();
  }
});
addEventListener('keyup',e=>{if(bo&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();boRelease();}});
$('booth').addEventListener('pointerdown',e=>{if(bo&&!e.target.closest('.bo-stop')){e.preventDefault();boPress();}});
addEventListener('pointerup',()=>{if(bo)boRelease();});

// ---------- the mixing console (mixing.js) ----------
// mx: the song on the desk and the console's settings. mxAudio: the live graph while it plays.
let mx=null,mxAudio=null;
function openMix(songId,back='laptop'){
  if(busy)return;
  const song=state.songs.find(s=>s.id===songId),why=M.mixBlocked(state,song);if(why){toast(why);return;}
  mx={songId,back,settings:structuredClone(song.mix?.settings??M.flat()),tried:null};
  closePanel();
  fadeThrough(()=>{if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
    document.body.classList.add('interview-mode');
    $('mix').hidden=false;$('mx-room').style.backgroundImage='url("assets/backgrounds/mixing-desk.webp")';
    renderMix();render();},150);
}
async function exitMix(){
  stopMixAudio();const back=mx?.back,id=mx?.songId;mx=null;
  await fadeThrough(()=>{$('mix').hidden=true;document.body.classList.remove('interview-mode');if(active){switchTo('home',homeData(!back||back==='flow'?'laptop':back));render();}},150);
  if(!active)return;await whenHome();
  if(back==='flow'){if(!showFlow('recorded',id))settled();}else if(back)openPanel(back);
}
$('mx-leave').onclick=()=>exitMix();
const mxSong=()=>state.songs.find(s=>s.id===mx?.songId);
function soloed(){return M.CHANNELS.some(c=>mx.settings[c.id].solo);}
// What a channel's gain is right now: its fader, unless muted, or another channel is soloed.
function channelGain(id){const ch=mx.settings[id];return ch.mute||(soloed()&&!ch.solo)?0:ch.level*1.4;}
function updateMixAudio(){
  if(!mxAudio)return;const now=audio.currentTime;
  for(const c of M.CHANNELS){const b=mxAudio.buses[c.id];b.gain.gain.setTargetAtTime(channelGain(c.id),now,.03);
    const tone=mx.settings[c.id].tone;b.high.gain.setTargetAtTime((tone-.5)*24,now,.03);b.low.gain.setTargetAtTime((.5-tone)*14,now,.03);}
  mxAudio.master.gain.setTargetAtTime(mx.settings.master*1.1,now,.03);
}
function playMix(){
  if(mxAudio){stopMixAudio();renderMix();return;}
  try{audio=audioEngine.context();void audioEngine.unlock();}catch{toast('Audio isn\'t available in this browser.');return;}
  stopPreview();
  const song=mxSong(),beat=song.beat?.id==='house'?B.house(song.type):song.beat;
  const master=audio.createGain(),analyser=audio.createAnalyser();analyser.fftSize=256;master.connect(analyser).connect(audioEngine.bus('instrumentals'));
  const buses={};
  for(const c of M.CHANNELS){const gain=audio.createGain(),low=audio.createBiquadFilter(),high=audio.createBiquadFilter();
    low.type='lowshelf';low.frequency.value=250;high.type='highshelf';high.frequency.value=2500;gain.connect(low).connect(high).connect(master);buses[c.id]={gain,low,high,in:gain};}
  mxAudio={master,analyser,buses,stops:[],timer:0};
  const loop=()=>{
    if(!mxAudio)return;
    const take=T.createTake(state.build,beat,T.sections(song)[0]),st=take.settings,bars=(1+take.breaths.length)*(st.half?2:1);
    const startAt=audio.currentTime+.1;
    mxAudio.stops.forEach(f=>f());
    const p=audioEngine.synth('instrumentals',(ctx)=>{const p=previewBeat(ctx,beat,startAt,{bars,volume:.9,buses:{master,drums:buses.drums.in,bass:buses.bass.in,keys:buses.keys.in}});
      guideVocal(ctx,buses.vocal.in,take.notes,startAt,{root:p.root*4,spb:60/st.bpm});return p;},{scope:'mixing'});
    mxAudio.stops=[p.stop];mxAudio.timer=setTimeout(loop,Math.max(1,p.length-.5)*1000);
  };
  updateMixAudio();loop();meterLoop();renderMix();
}
function stopMixAudio(){audioEngine.stopScene('mixing');if(!mxAudio)return;clearTimeout(mxAudio.timer);cancelAnimationFrame(mxAudio.raf);mxAudio.stops.forEach(f=>f());for(const b of Object.values(mxAudio.buses))for(const node of [b.gain,b.low,b.high])node.disconnect();mxAudio.master.disconnect();mxAudio.analyser.disconnect();mxAudio=null;}
// The master meter: the analyser's level, or the fader when nothing plays.
function meterLoop(){
  if(!mxAudio)return;
  const a=mxAudio.analyser,d=new Uint8Array(a.fftSize);a.getByteTimeDomainData(d);
  let peak=0;for(const v of d)peak=Math.max(peak,Math.abs(v-128)/128);
  const m=document.querySelector('.mx-meter i');if(m)m.style.height=`${Math.round(100*(1-Math.min(1,peak*1.3)))}%`;
  mxAudio.raf=requestAnimationFrame(meterLoop);
}
function setMix(id,key,value){if(id==='master')mx.settings.master=value;else mx.settings[id][key]=value;updateMixAudio();renderBands();
  const k=document.querySelector(`.mx-strip[data-id="${id}"] .mx-knob i`);if(k&&key==='tone')k.style.transform=`rotate(${Math.round((value-.5)*270)}deg)`;
  const lab=document.querySelector(`.mx-strip[data-id="${id}"] .${key==='tone'?'tone':'level'}-value`);if(lab)lab.textContent=key==='tone'?toneWord(value):`${Math.round(100*value)}`;}
const toneWord=v=>v<.35?'Dark':v>.65?'Bright':'Even';
function renderBands(){
  // With a channel soloed, the chart shows that channel alone, on both sides.
  const song=mxSong(),t=M.target(song.beat),off=id=>soloed()&&!mx.settings[id].solo,only=(s,mute)=>Object.fromEntries([['master',s.master],...M.CHANNELS.map(c=>[c.id,{...s[c.id],mute:off(c.id)||mute(c.id)}])]);
  const ref=M.bands(only(t,()=>false)),mine=M.bands(only(mx.settings,id=>mx.settings[id].mute)),zoom=soloed()?.8/Math.max(.05,...ref):1;renderMixScore(song);
  const box=document.querySelector('.mx-bands');if(!box)return;
  box.replaceChildren(...ref.map((v,i)=>el('span',{title:`Band ${i+1}`},el('b',{style:{height:`${Math.round(Math.min(1,v*zoom)*100)}%`}}),el('i',{style:{height:`${Math.round(Math.min(1,mine[i]*zoom)*100)}%`}}))));
  const m=document.querySelector('.mx-meter i');if(m&&!mxAudio)m.style.height=`${Math.round(100*(1-Math.min(1,mx.settings.master/.92*.8+(mx.settings.master>.92?.2:0))))}%`;
}
// What this mix would do for the song. The match moves in fives: the chart and your ears find the rest.
function renderMixScore(song){
  const box=$('mx-score');if(!box)return;
  const {mix,play}=M.ownMix(state,song,mx.settings),p=M.preview(state,song,mix),now=song.quality,room=M.roomMix(state,song.room??'home'),n=x=>Math.round(100*x);
  const row=(k,v,cls)=>el('span',{class:cls??''},document.createTextNode(`${k} `),el('b',{text:String(v)}));
  box.replaceChildren(row('Match',`${Math.round(play*20)*5}%`),row('Your mix',p.mix,p.mix>song.parts.mix?'up':p.mix<song.parts.mix?'down':''),row('Best here',n(M.bestMix(room))),row('Song',p.quality===now?now:`${now} → ${p.quality}`,p.quality>now?'up':p.quality<now?'down':''));
}
function renderMix(){
  const song=mxSong();if(!song||!mx)return;
  const beat=song.beat,p=C.songParts(song),by=song.mix?.by;
  $('mx-title').textContent=`MIXING · "${song.title.toUpperCase()}"`;
  $('mx-meta').textContent=`${C.songType(song).label} · on "${beat?.name??'The House Loop'}" (${B.STYLES[beat?.style]?.label??'Boom bap'}) · recorded ${C.ROOMS[song.room]?.short??''}`;
  $('mx-progress').textContent=money(state.cash);
  const strip=c=>{const ch=mx.settings[c.id];return el('div',{class:'mx-strip','data-id':c.id},
    el('h3',{text:c.label}),
    el('div',{class:'mx-knob'},el('i',{style:{transform:`rotate(${Math.round((ch.tone-.5)*270)}deg)`}}),el('input',{type:'range',min:'0',max:'1',step:'0.01',value:String(ch.tone),'aria-label':`${c.label} tone`,oninput:e=>setMix(c.id,'tone',+e.target.value)})),
    el('small',{class:'tone-value',text:toneWord(ch.tone)}),
    el('input',{type:'range',class:'mx-fader',min:'0',max:'1',step:'0.01',value:String(ch.level),'aria-label':`${c.label} level`,oninput:e=>setMix(c.id,'level',+e.target.value)}),
    el('small',{class:'level-value',text:String(Math.round(100*ch.level))}),
    el('div',{class:'mx-buttons'},
      el('button',{type:'button',class:'mx-btn mute','aria-pressed':String(ch.mute),title:'Mute',text:'M',onclick:()=>{ch.mute=!ch.mute;updateMixAudio();renderMix();}}),
      el('button',{type:'button',class:'mx-btn solo','aria-pressed':String(ch.solo),title:'Solo (listen only)',text:'S',onclick:()=>{ch.solo=!ch.solo;updateMixAudio();renderMix();}})));};
  $('mx-desk').replaceChildren(...M.CHANNELS.map(strip),
    el('div',{class:'mx-strip master','data-id':'master'},el('h3',{text:'Master'}),el('div',{class:'mx-meter','aria-hidden':'true'},el('i')),
      el('input',{type:'range',class:'mx-fader',min:'0',max:'1',step:'0.01',value:String(mx.settings.master),'aria-label':'Master level',oninput:e=>setMix('master','level',+e.target.value)}),
      el('small',{class:'level-value',text:String(Math.round(100*mx.settings.master))}),el('small',{text:'Past 92 it clips'})));
  const who=by==='you'?'your own mix':by==='room'||!by?`the ${song.room==='home'?'quick home':'studio engineer\'s'} mix`:`${M.ENGINEERS[by]?.name}'s mix`;
  const engineers=M.engineers(state,song);
  const solo=M.CHANNELS.filter(c=>mx.settings[c.id].solo).map(c=>c.label.toLowerCase());
  $('mx-live').replaceChildren(
    el('div',{class:'mx-card'},el('h3',{text:solo.length?`Match the ${solo.join(' and ')}`:'Match the reference'}),
      el('div',{class:'mx-bands',role:'img','aria-label':'Reference shape against your mix, low to high'}),
      el('div',{class:'mx-legend'},el('span',{},el('b'),document.createTextNode('Reference')),el('span',{},el('i'),document.createTextNode('Your mix')),el('span',{text:'Low → high'})),
      el('div',{class:'mx-score',id:'mx-score',role:'status'})));
  $('mx-side').replaceChildren(...[
    el('div',{class:'mx-card'},
      el('p',{text:'Move the faders and turn the tone knobs until your bars sit on the reference. Solo a channel to hear it and see it alone. A muted channel is missing from the mix.'}),
      el('div',{class:'mx-actions'},el('button',{type:'button',class:'ghost-button',text:mxAudio?'■ Stop':'▶ Play the mix',onclick:playMix}),
        el('button',{type:'button',class:'ghost-button',text:'Reset',onclick:()=>{mx.settings=M.flat();updateMixAudio();renderMix();}}),
        el('button',{type:'button',class:'cta',text:'Print this mix · 1 action',disabled:!!C.blocked(state,'mix'),title:C.blocked(state,'mix')??'',onclick:()=>{const before=song.parts.mix,{mix}=M.ownMix(state,song,mx.settings);
          if(Math.round(100*mix)<before&&!confirm(`This mix scores ${Math.round(100*mix)}, below the ${before} you have now. Use it anyway?`))return;
          try{M.mixYourself(state,song.id,mx.settings);save();}catch(e){toast(e.message);return;}mx.tried=Math.round(100*mix);mx.notes=M.notes(mx.settings,M.target(song.beat));renderMix();render();}})),
      C.blocked(state,'mix')?el('p',{class:'why-not',role:'status',text:C.blocked(state,'mix')}):null,
      mx.tried!=null?el('div',{class:'mx-notes',role:'status'},el('strong',{text:`Printed: mix ${mx.tried}, song ${song.quality}.`}),el('p',{text:mx.notes.length?`To get closer: ${mx.notes.slice(0,3).join(' · ')}.`:'Nothing left to fix. That\'s the reference.'})):null),
    el('div',{class:'mx-card'},el('h3',{text:`Now: mix ${p.mix} · quality ${song.quality}`}),
      el('p',{text:`It has ${who}. Lyrics ${p.lyrics}, hook ${p.hook}, delivery ${p.delivery}, production ${p.production}, mix ${p.mix}. Each print or hire takes ${Nx.cost(state,'mix')}, and you can redo it until the song is out.`})),
    ...engineers.map(id=>{const e=M.ENGINEERS[id],why=M.hireBlocked(state,song,id);
      return el('div',{class:'mx-card'},el('div',{class:'mx-engineer'},face(e.portraits,M.relationship(state,id)>=60?'pleased':'neutral','message-face'),el('div',{},el('h3',{text:e.name}),el('p',{class:'muted',text:e.blurb}))),
        el('p',{text:`Mix about ${Math.round(100*M.engineerMix(state,id))} for ${money(M.fee(state,id))}.`}),
        el('button',{type:'button',class:'ghost-button',disabled:!!why,title:why??'',text:why??`Hire ${e.short} · 1 action`,onclick:()=>{try{M.hire(state,song.id,id);save();}catch(e){toast(e.message);}renderMix();render();}}));}),
    engineers.length?null:el('div',{class:'mx-card'},el('p',{class:'muted',text:'Ken Aoki mixes at the pro and elite studios. Producers mix their own beats.'}))].filter(Boolean));
  renderBands();
}

let mtResult=null,mtAdvice=false;
// Where a meeting happens (17D): the label's office, the negotiation room, or the VIP lounge for the informal ones.
const MEET_ROOMS={negotiation:'assets/backgrounds/negotiation-room.webp',vip:'assets/backgrounds/vip-lounge.webp'};
const MEET_TRAIT={comply:'Comply',negotiate:'Negotiate',refuse:'Refuse',push:'Push back',public:'Go public',andrea:'Advice',audit:'Audit',legal:'Legal action'};
function enterMeeting(){
  if(busy||!state.deal?.meeting)return;
  {const why=C.blocked(state,'negotiate');if(why){toast(why);return;}}
  mtResult=null;mtAdvice=false;ngOffer=null;ngSigned=null;closePanel();
  fadeThrough(()=>{if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
    document.body.classList.add('interview-mode');showMeeting();render();},150);
}
function showMeeting(){
  const mt=D.meeting(state),l=L.label(state.deal?.label??mtResult?.label);
  if(mtAdvice&&mt)return showAdvice(mt,l);
  $('negotiate').hidden=false;$('ng-room').style.backgroundImage=`url("${MEET_ROOMS[mt?.room??mtResult?.room]??l.office}")`;
  $('ng-logo').replaceChildren(l.logo?el('img',{src:l.logo,alt:''}):el('b',{text:l.name.toUpperCase()}));
  $('ng-title').textContent=l.name;$('ng-meta').textContent=mt?`Meeting: ${mt.title.toLowerCase()} · ${mt.tone.word}`:'Meeting';$('ng-patience').textContent=state.deal?`Satisfaction ${Math.round(state.deal.satisfaction)}`:'';
  const ex=$('ng-exec');ex.querySelector('.iv-portrait').style.backgroundImage=`url("${L.execOf(state,l).portraits}")`;ex.querySelector('figcaption').textContent=L.execOf(state,l).name;
  const you=$('ng-you');portrait(you.querySelector('.iv-portrait'),'business');you.querySelector('figcaption').textContent=artistName(state.build);
  if(mtResult){
    ngFaces(mtResult.expression,mtResult.expression==='pleased'?'pleased':'neutral');
    ngBox(el('p',{class:'iv-line you'},el('b',{text:artistName(state.build)}),document.createTextNode(`“${mtResult.say}”`)),
      el('p',{class:'iv-line'},el('b',{text:L.execOf(state,l).name}),document.createTextNode(mtResult.line)),
      el('div',{class:'iv-results'},mtResult.won!==null?el('span',{class:`chip-result ${mtResult.won?'up':'down'}`,text:mtResult.won?'Landed':'Missed'}):null,
        el('span',{class:'chip-result',text:`Satisfaction ${mtResult.satisfaction}`})),
      mtResult.note?el('p',{class:'muted',text:mtResult.note}):null,
      el('button',{type:'button',class:'cta',text:'Head home',onclick:exitNegotiation}));
    return;
  }
  ngFaces('neutral','neutral');
  ngBox(el('p',{class:'iv-line'},el('b',{text:L.execOf(state,l).name}),document.createTextNode(`${mt.tone.line} ${mt.ask}`)),
    mt.advice?el('p',{class:'ng-lawyer'},face(K.LAWYER.portraits,'neutral','message-face'),el('span',{},el('b',{text:`${K.LAWYER.name}: `}),document.createTextNode(mt.advice.lines.join(' ')))):null,
    el('div',{class:'iv-options'},...mt.options.map((o,i)=>el('button',{type:'button',class:`iv-option${o.id==='andrea'?' advice':''}`,disabled:o.fee!=null&&state.cash<o.fee,onclick:()=>pickMeeting(o.id)},
      el('span',{class:'iv-approach'},el('kbd',{text:String(i+1)}),el('strong',{text:o.label}),el('span',{class:'trait',text:MEET_TRAIT[o.id]})),
      el('span',{class:'iv-say',text:o.id==='andrea'?`${o.say} ${state.cash<o.fee?`You can't afford ${money(o.fee)}.`:`Her fee: ${money(o.fee)}.`}`:`“${o.say}”${o.fee!=null?` · ${money(o.fee)}`:''}`}),
      o.chance!==null?el('span',{class:`iv-odds ${o.chance>=.75?'good':o.chance<.3?'bad':''}`,text:`Business IQ ${C.strength(state.build,{business:1})>=70?'is on your side':'check'} · ${I.odds(o.chance)}`}):null))));
}
function pickMeeting(choiceId){
  const mt=D.meeting(state),say=mt.options.find(o=>o.id===choiceId).say,lab=state.deal.label;
  let r;try{r=D.attend(state,choiceId);}catch(e){toast(e.message);return;}
  if(r.advice){mtAdvice=true;save();showMeeting();render();return;}
  mtResult={...r,say,label:lab,room:mt.room};save();showMeeting();render();
}
// Andrea's office: she reads the contract, then you go back in.
function showAdvice(mt,l){
  $('ng-room').style.backgroundImage=`url("${K.LAWYER.room}")`;
  $('ng-logo').replaceChildren(el('b',{text:'WELLS'}));$('ng-title').textContent=K.LAWYER.name;$('ng-meta').textContent=`${K.LAWYER.role} · before your meeting with ${L.execOf(state,l).name}`;
  $('ng-patience').textContent=`Fee ${money(mt.advice.fee)}`;
  const ex=$('ng-exec');ex.querySelector('.iv-portrait').style.backgroundImage=`url("${K.LAWYER.portraits}")`;ex.querySelector('figcaption').textContent=K.LAWYER.name;
  ngFaces('neutral','neutral');
  ngBox(el('div',{class:'eyebrow',text:'WHAT YOUR CONTRACT SAYS'}),
    ...mt.advice.lines.map((t,i)=>el('p',{class:'iv-line'},i?null:el('b',{text:K.LAWYER.name}),document.createTextNode(t))),
    el('p',{class:'muted',text:'Her read sharpens your Business IQ check in this meeting.'}),
    el('button',{type:'button',class:'cta',text:`Back to ${L.execOf(state,l).name}`,onclick:()=>{mtAdvice=false;showMeeting();}}));
  $('ng-box').querySelector('button')?.focus({preventScroll:true});
}

$('play-menu').onclick=()=>{location.hash='';};
$('hud-phone').onclick=()=>{if(busy)return;panel==='phone'?closePanel():openPanel('phone');};
$('hud-end').onclick=()=>endWeek();
$('hud-needs').onclick=()=>{if(!busy){if(panel==='business')closePanel();else{closePanel();openPanel('business');}}};
$('hud-skip').onclick=()=>{if(stuck())return;panel==='skip'?closePanel():openPanel('skip');};

// The year in review, on the report of the month a new year starts.
function yearCard(state){
  const y=state.seasons?.last?.year;if(!y||state.seasons.last.month!==state.month)return null;
  return el('section',{class:'year-card'},el('h3',{class:'phone-h',text:`${y.year} IN REVIEW`}),
    el('dl',{class:'stat-grid'},...[['Fans',`${fmt(y.fansFrom)} → ${fmt(y.fansTo)}`],['Respect',`${y.respectFrom} → ${y.respectTo}`],['Releases',String(y.releases)],['Shows',String(y.shows)],
      [V.term(state,'Plays'),fmt(y.streams)],['Earned',money(y.earned)],...(y.best?[['Best song',`"${y.best.title}"`]]:[])].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))));
}
// End the week for everyone (world.js). On the month's last week that's the month too: pay, rent and the report.
const stuck=()=>busy||state.pendingShow||state.pendingInterview||state.pendingBattle||state.pendingShowcase;
// Skipping several weeks: an appointment that runs out gets a warning first (calendar.js).
function warnFirst(){const w=Cal.warning(state);return !w||confirm(w);}
// End week shows what the week added up to and what the next one starts with (recap.js). Nothing ends until you say so.
function endWeek(back=null){
  if(stuck()||document.querySelector('dialog[open]'))return;
  closePanel();const d=$('report');let go=false;
  d.replaceChildren(recapCard(Recap.view(state),{money,onGo:()=>{go=true;d.close();},onStay:()=>d.close()}));
  d.onclose=()=>{d.onclose=null;if(go&&active)back?exitWriting(()=>closeWeek(back)):closeWeek();};
  d.showModal();d.scrollTop=0;d.querySelector('.cta').focus({preventScroll:true});
}
const offerIds=()=>(state.labels?.offers??[]).map(o=>o.id);
const freshOffer=had=>offerIds().filter(id=>!had.includes(id)).at(-1)??null;
// back: where to return once the week has turned, if nothing new needs you first.
function closeWeek(back=null){
  const was=state.rollouts?.[0],had=offerIds(),r=World.endWeek(state),out=state.rollouts?.[0];Plan.tidy(state);save();render();
  const offer=freshOffer(had);
  if(out&&out!==was&&!r.month){toast(`"${out.title}" is out.`);showReactions(out.kind==='song'?{songId:out.id,fresh:true}:{album:out.id,fresh:true});return;}
  if(r.month){showReport(r.month,null,()=>offer!=null?showFlow('offer',offer):!state.ended&&back?.());return;}
  toast(`${C.weekLabel(state)}. ${C.ACTIONS_PER_WEEK} actions, energy ${Math.round(state.energy)}.`);
  if(offer!=null)showFlow('offer',offer);else back?.();
}
// Skip ahead: to the end of the month, or to the next thing that needs you. Stops early for anything new.
function skip(mode){
  if(stuck()||!warnFirst())return;
  closePanel();const had=offerIds(),out=World.advance(state,{mode});Plan.tidy(state);save();render();
  const offer=freshOffer(had),then=()=>offer!=null&&showFlow('offer',offer);
  const said=`Skipped ${out.weeks===1?'a week':`${out.weeks} weeks`}. ${out.reason.text}.${out.delegated.includes('show')?` ${C.managerShort(state)} booked a show.`:''}`;
  if(out.months.length)showReport(out.months.at(-1),said,then);
  else{toast(said);then();}
}
function retire(){
  if(busy||state.pendingShow||!confirm('Retire now? Your legacy is scored and this career ends.'))return;
  C.retire(state);save();openLegacy(state);
}

// ---------- interviews ----------
// Where the artist stands to freestyle in each room that offers it.
const ROOM_SPOTS={corner:{feetY:800,micX:836},pulse:{feetY:812,micX:836}};
const attrLabel=id=>ATTRIBUTES.find(a=>a.id===id)?.label??id;
const firstName=h=>h.name.split(' ')[0];
async function bookInterview(id){
  if(busy)return;
  try{I.startInterview(state,id);}catch(e){toast(e.message);return;}
  Box.spend(state,'interview',id);
  closePanel();save();busy=true;render();
  const h=home();if(h){h.setControls(false);await h.act('perform');}
  busy=false;if(active)await fadeThrough(()=>enterInterview(),150);
}
// Leave the apartment for the studio, or pick an interview back up after a reload.
function enterInterview(){
  if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
  document.body.classList.add('interview-mode');closePanel();showInterview();
  if(I.current(state))askQuestion();else if(I.freestyleOffered(state))offerFreestyle();else wrapUp(null);
  render();
}
function showInterview(){
  const p=state.pendingInterview,o=I.outlet(p?.outlet??ivStep?.outlet);if(!o)return;
  $('interview').hidden=false;$('interview').classList.toggle('off',!p);$('interview').querySelector('.iv-onair').textContent=p?'ON AIR':'OFF AIR';$('iv-room').style.backgroundImage=`url("${I.room(state,o)}")`
  $('iv-outlet').textContent=o.name;$('iv-meta').textContent=[I.outletType(state,o),o.station].filter(Boolean).join(' · ');
  $('iv-hosts').replaceChildren(...o.hosts.map(id=>el('figure',{class:'iv-face host','data-host':id},
    el('div',{class:'iv-portrait',role:'img','aria-label':I.HOSTS[id].name,style:{backgroundImage:`url("${I.HOSTS[id].portraits}")`}}),el('figcaption',{text:I.HOSTS[id].name}))));
  const you=$('iv-you');portrait(you.querySelector('.iv-portrait'),'media');
  you.querySelector('figcaption').textContent=artistName(state.build);
  $('iv-walk').hidden=!p;
}
function expressions(hostId,hostFace,youFace){
  for(const f of $('iv-hosts').children){f.classList.toggle('talking',!hostId||f.dataset.host===hostId);
    if(f.dataset.host===hostId||!hostId)f.querySelector('.iv-portrait').style.backgroundPosition=`${EXPRESSION_X[hostFace]} 0`;}
  $('iv-you').querySelector('.iv-portrait').style.backgroundPosition=`${EXPRESSION_X[youFace]} 0`;
}
function ivBox(...kids){$('iv-box').replaceChildren(...kids.filter(Boolean));$('iv-box').querySelector('button')?.focus({preventScroll:true});}
function askQuestion(){
  const q=I.current(state);ivStep={kind:'question',outlet:state.pendingInterview.outlet};
  expressions(q.hostId,'neutral','neutral');
  $('iv-progress').textContent=`Question ${q.index+1} of ${q.total}`;
  const lean=w=>w?el('em',{class:`lean ${w>0?'up':'warn-lean'}`,text:`${firstName(q.host)} ${hostHint(w)}`}):null;
  const opening=q.index===0&&state.pendingInterview.opening&&Dialogue.render(state.pendingInterview.opening);
  ivBox(opening?el('p',{class:'iv-line iv-opening'},el('b',{text:(I.HOSTS[state.pendingInterview.opening.speaker]??I.HOSTS[I.outlet(state.pendingInterview.outlet).hosts[0]]).name}),document.createTextNode(opening)):null,el('p',{class:'iv-line'},el('b',{text:q.host.name}),document.createTextNode(q.text)),
    el('div',{class:'iv-options'},...q.options.map((o,i)=>el('button',{type:'button',class:'iv-option',onclick:()=>pickAnswer(i)},
      el('span',{class:'iv-approach'},el('kbd',{text:String(i+1)}),el('strong',{text:o.label}),el('span',{class:'trait',text:I.TRAITS[o.trait]}),lean(o.lean)),
      el('span',{class:'iv-say',text:`“${o.say}”`}),
      el('span',{class:`iv-odds ${o.chance>=.75?'good':o.chance<.3?'bad':''}`,text:`${o.checks.map(c=>`${attrLabel(c.id)} ${c.rating}`).join(' · ')} · ${I.odds(o.chance)}`})))));
}
function pickAnswer(i){
  if(ivStep?.kind!=='question')return;
  let r;try{r=I.answer(state,i);}catch(e){toast(e.message);return;}
  save();ivStep={kind:'reaction',outlet:state.pendingInterview.outlet};
  const h=I.HOSTS[r.host],next=I.current(state)?'Next question':I.freestyleOffered(state)?'Continue':'Wrap up';
  expressions(r.host,r.expression,r.success?'pleased':'skeptical');
  const chip=(n,label)=>n?el('span',{class:`chip-result ${n>0?'up':'down'}`,text:`${n>0?'+':'−'}${Math.abs(n)} ${label}`}):null;
  ivBox(el('p',{class:'iv-line you'},el('b',{text:artistName(state.build)}),document.createTextNode(`“${r.say}”`)),
    el('p',{class:'iv-line'},el('b',{text:h.name}),document.createTextNode(r.reply)),
    ...(r.aside??[]).map(x=>el('p',{class:'iv-line aside'},el('b',{text:I.HOSTS[x.host].name}),document.createTextNode(x.text))),
    el('div',{class:'iv-results'},el('span',{class:`chip-result ${r.success?'up':'down'}`,text:r.success?'Landed':'Missed'}),
      chip(Math.round(r.hype),'hype'),chip(Math.round(r.respect),'respect'),r.trait?el('span',{class:'chip-result trait',text:`Seen as ${I.TRAITS[r.trait].toLowerCase()}`}):null),
    r.cold?el('p',{class:'muted',text:`${firstName(h)} has cooled on you. Good answers do less with them for the rest of the show.`}):null,
    el('button',{type:'button',class:'cta',text:next,onclick:()=>I.current(state)?askQuestion():I.freestyleOffered(state)?offerFreestyle():wrapUp(null)}));
}
function offerFreestyle(){
  const o=I.outlet(state.pendingInterview.outlet),h=I.HOSTS[o.hosts[0]];ivStep={kind:'offer',outlet:o.id};
  expressions(o.hosts[0],'pleased','neutral');$('iv-progress').textContent='Last thing';
  const fr=ATTRIBUTES.find(a=>a.id==='freestyle').options[state.build.picks.freestyle].rating;
  ivBox(el('p',{class:'iv-line'},el('b',{text:h.name}),document.createTextNode(`Before you go, we've got a beat cued up. ${o.audience>=1e5?'The whole country is listening.':'The city is listening.'} Let's hear what you've got, live.`)),
    el('p',{class:'muted',text:`Your Freestyle rating is ${fr}. A great one ${V.fits(state,'viral')?'can go viral':'gets the whole city talking'}. A bad one, everybody hears that too.`}),
    el('div',{class:'iv-actions'},el('button',{type:'button',class:'cta',text:'Take the beat',onclick:startRadioFreestyle}),
      el('button',{type:'button',class:'ghost-button',text:'Not today',onclick:()=>{I.declineFreestyle(state);save();wrapUp(null);}})));
}
function startRadioFreestyle(){
  const o=I.outlet(state.pendingInterview.outlet);let result=null;ivFreestyle=true;ivStep={kind:'freestyle',outlet:o.id};
  $('interview').hidden=true;document.body.classList.add('show-mode');
  switchTo('freestyle',{build:as('media'),once:true,practice:Nights.practice(state),introTitle:'FREESTYLE ON AIR',venueLine:`ON AIR · ${[o.station,o.name].filter(Boolean).join(' · ').toUpperCase()}`,
    freestyleAudio:{context:'radio'},
    room:{key:`room-${o.id}`,url:o.background,...ROOM_SPOTS[o.id]},
    onResult:r=>{result=r;},
    onDone:()=>{if(!ivFreestyle)return;ivFreestyle=false;document.body.classList.remove('show-mode');game.scene.stop('freestyle');showInterview();wrapUp(result);}});
  render();
}
function wrapUp(freestyle){
  if(!state.pendingInterview)return;
  const outletId=state.pendingInterview.outlet,o=I.outlet(outletId);
  const out=I.finish(state,freestyle);save();ivStep={kind:'summary',outlet:outletId};
  $('iv-walk').hidden=true;$('iv-progress').textContent='';$('interview').classList.add('off');$('interview').querySelector('.iv-onair').textContent='OFF AIR';
  expressions(null,out.landed>=60||out.viral?'pleased':out.landed<34?'skeptical':'neutral',out.landed>=50?'pleased':'neutral');
  const chip=(n,label,f=x=>String(Math.round(x)))=>el('span',{class:`chip-result ${n>=0?'up':'down'}`,text:`${n>=0?'+':'−'}${f(Math.abs(n))} ${label}`});
  ivBox(el('div',{class:'eyebrow',text:`THE HEADLINE · ${o.name.toUpperCase()}`}),
    el('h3',{class:'iv-headline',text:out.headline}),
    out.quote?el('q',{class:'iv-quote',text:out.quote}):null,
    el('div',{class:'iv-results'},chip(out.fans,'fans',fmt),chip(out.hype,'hype'),chip(out.respect,'respect'),
      out.streams?chip(out.streams,`${V.term(state,'unit')} for your latest song`,fmt):null,
      out.freestyle?el('span',{class:`chip-result ${out.viral?'up':''}`,text:`Freestyle ${out.freestyle}${out.viral?' · went viral':''}`}):null),
    el('ul',{class:'iv-recap'},...out.answers.map(a=>el('li',{class:a.success?'up':'down'},el('span',{text:a.success?'✓':'✕'}),document.createTextNode(`${I.APPROACHES[a.approach].label}: ${a.question}`)))),
    el('p',{class:'muted',text:out.image.length?`The media sees you as: ${out.image.join(' and ').toLowerCase()}.`:'The media hasn\'t made up its mind about you yet.'}),
    el('button',{type:'button',class:'cta',text:'Head home',onclick:exitInterview}));
}
async function exitInterview(){
  ivStep=null;
  await fadeThrough(()=>{$('interview').hidden=true;document.body.classList.remove('interview-mode');if(active){switchTo('home',homeData('door'));render();}},150);
  if(active)whenHome().then(async h=>{if(!h)return;await wait(1800);await checkGuide();settled('That\'s the interview');});
}
$('iv-walk').onclick=()=>{
  if(!state?.pendingInterview||!confirm('Walk out of the interview? You lose respect, and people will talk.'))return;
  I.walkOut(state);save();exitInterview();
};
addEventListener('keydown',e=>{
  if(!document.body.classList.contains('interview-mode')||ivStep?.kind!=='question'||e.repeat||e.target.closest?.('input,textarea'))return;
  const n=Number(e.key);if(n>=1&&n<=($('iv-box').querySelectorAll('.iv-option').length)){e.preventDefault();pickAnswer(n-1);}
});

// ---------- the first steps: Tez and the objectives ----------
async function checkGuide(){
  if(!active||!state.guide)return;
  if(G.advance(state))save();
  render();await showUnread();
}
const REPLY={hello:'Bet. I\'m on it',write:'On my way to the mic',record:'Say less',release:'Let\'s go',show:'Appreciate you, Tez'};
// Show Tez's unread message: a call or text, or in person when he comes round to hear the demo.
async function showUnread(){
  const m=G.unread(state);
  if(!m||!active||busy||state.pendingShow||state.pendingInterview||state.pendingBattle||state.pendingShowcase||document.body.classList.contains('show-mode')||document.body.classList.contains('interview-mode'))return;
  busy=true;closePanel();render();
  let h=home();h?.setControls(false);
  if(m.visit&&h){await wait(500);await h.visit(PRODUCER_LOOK);}
  else{$('hud-phone').classList.add('ring');await wait(reducedMotion()?0:1100);$('hud-phone').classList.remove('ring');}
  if(!active){busy=false;return;}
  const answer=await talk(m,{via:m.visit?'At your door':Box.via(state,state.month),skippable:m.key==='hello'});
  if(answer==='closed')return;
  if(answer==='skip'){G.skip(state);toast('Tips off. You\'re on your own. Tez is still in your phone.');}else G.markRead(state);
  save();
  h=home();if(m.visit&&h)await h.leaveVisit();
  busy=false;h?.setControls(true);render();
}
// The second half of a double click on a button that just went away isn't a click on the room behind it.
let roomQuiet=0;
for(const k of ['pointerdown','mousedown','touchstart'])$('game').addEventListener(k,e=>{if(performance.now()<roomQuiet)e.stopPropagation();},true);
// The dialogue box: Tez's portrait, his words typed out, and a reply. Resolves 'ok', 'skip' or 'closed'.
function talk(m,{via,skippable,who=null,reply:replyText=null}){
  const speaker=who??{name:G.PRODUCER.name,portraits:PRODUCER_LOOK.portraits};
  const box=$('talk'),text=$('talk-text');
  $('talk-portrait').style.backgroundImage=`url("${speaker.portraits}")`;
  $('talk-portrait').style.backgroundPosition=`${EXPRESSION_X[EXPRESSIONS.includes(m.expression)?m.expression:'neutral']} 0`;
  $('talk-portrait').setAttribute('aria-label',`${speaker.name}, ${m.expression}`);
  $('talk-name').textContent=speaker.name;$('talk-via').textContent=via;
  const full=m.text.join('\n\n');let shown=reducedMotion()?full.length:0,timer=null;
  const draw=()=>{text.textContent=full.slice(0,shown);text.classList.toggle('typing',shown<full.length);};
  const finishTyping=()=>{clearInterval(timer);shown=full.length;draw();};
  return new Promise(resolve=>{
    talkDone=answer=>{clearInterval(timer);roomQuiet=performance.now()+450;box.hidden=true;talkDone=null;removeEventListener('keydown',onKey,true);resolve(answer);};
    const reply=el('button',{class:'cta',type:'button',text:replyText??REPLY[m.key]??'Okay',onclick:()=>shown<full.length?finishTyping():talkDone('ok')});
    $('talk-actions').replaceChildren(...[reply,skippable&&el('button',{class:'ghost-button',type:'button',text:'I know what I\'m doing',onclick:()=>talkDone('skip')})].filter(Boolean));
    // Keys finish the typing first, then answer. They never reach the room behind.
    const onKey=e=>{if(['Enter',' ','Escape','e','E'].includes(e.key)&&!e.target.closest?.('#talk-actions')){e.preventDefault();e.stopPropagation();reply.click();}};
    addEventListener('keydown',onKey,true);
    box.hidden=false;draw();reply.focus({preventScroll:true});
    if(shown<full.length)timer=setInterval(()=>{shown=Math.min(full.length,shown+2);draw();if(shown>=full.length)clearInterval(timer);},22);
    box.onclick=e=>{if(!e.target.closest('button')&&shown<full.length)finishTyping();};
  });
}
function endTalk(answer){if(talkDone){talkDone(answer);busy=false;}}
// The opening titles over the city: the year, the city and the artist. Skippable; resolves once they have faded.
function playIntro(){
  const o=$('intro'),b=state.build;
  $('intro-era').textContent='CHAPTER ONE';
  $('intro-year').textContent=String(state.startYear);
  $('intro-scene').textContent=place().toUpperCase();
  $('intro-line').textContent=`${artistName(b)}, ${C.age(state)}. A notebook full of bars, a mic in the bedroom and ${money(state.cash)} to your name.`;
  o.classList.remove('out','run');o.hidden=false;void o.offsetWidth;o.classList.add('run');
  return new Promise(resolve=>{
    let done=false;
    const finish=async()=>{
      if(done)return;done=true;clearTimeout(timer);removeEventListener('keydown',onKey,true);
      o.classList.add('out');await wait(reducedMotion()?0:800);o.hidden=true;o.classList.remove('run','out');resolve();
    };
    const onKey=e=>{if(!o.hidden&&['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();finish();}};
    const timer=setTimeout(finish,reducedMotion()?2600:7200);
    addEventListener('keydown',onKey,true);$('intro-skip').onclick=finish;
    $('intro-skip').focus({preventScroll:true});
  });
}

// A single out within eight weeks of the last one splits the spotlight: say so before it goes out.
function shared(state){
  const att=C.attention(state),wait=Nx.spotlight(state);if(att>=1)return null;
  return el('p',{class:'rl-warn',role:'note'},el('img',{class:'obj-icon',src:'assets/ui/hud/warning.webp',alt:'','aria-hidden':'true'}),
    `Your last release is still in its first eight weeks. Out now, this one gets ${Math.round(att*100)}% of the attention (fans, new listeners, hype and the critics). Wait ${wait===1?'a week':`${wait} weeks`} for the full spotlight.`);
}
// ---------- HUD and the object bar ----------
function render(){
  if(!state||!active)return;
  if(state.tour?.status==='road'&&!state.pendingTour){const was=JSON.stringify(state.tour.dates.map(d=>d.status));Tour.refresh(state);if(state.tour.status!=='road'||JSON.stringify(state.tour.dates.map(d=>d.status))!==was)save();}   // weeks on the road that went by
  {const got=A.check(state),lb=LC.check(state),say=[];
    const few=l=>l.length<4?l.map(x=>x.label).join(', '):`${l.slice(0,2).map(x=>x.label).join(', ')} and ${l.length-2} more`;
    if(got.length)say.push(got.length===1?`Achievement: ${got[0].label}. ${got[0].detail}`:`${got.length} achievements: ${few(got)}.`);
    if(lb.length)say.push(lb.length===1?`Live badge: ${lb[0].label}. ${lb[0].detail}`:`${lb.length} live badges: ${few(lb)}.`);
    if(say.length){toast(say.join(' '));save();}}
  const b=state.build,era=ERAS.find(e=>e.id===b.era),showing=document.body.classList.contains('show-mode')||document.body.classList.contains('interview-mode');
  Snd.home(!showing);   // the room tone, when it's switched on: only in the apartment
  $('hud-name').textContent=artistName(b);
  const now=E.current(state);
  const st=Nx.status(state);
  $('hud-meta').textContent=`${st.word} · ${b.scene} · ${Music.profile(state).label} · age ${C.age(state)}`;
  $('hud-date').textContent=C.dateLabel(state);
  // Everything that's waiting on you, behind one button (hub.js). The phone counts its own messages.
  {const list=Hub.needs(state),h=$('hud-needs'),now=list.filter(x=>x.urgent).length;h.hidden=!list.length||showing;h.classList.toggle('urgent',now>0);
    h.replaceChildren(el('img',{src:`assets/ui/hud/${now?'warning':'info'}.webp`,alt:'','aria-hidden':'true'}),el('span',{text:'Needs you'}),el('b',{text:String(list.length)}));h.title=list.map(x=>x.title).join('\n');}
  const stage=state.pendingShow||state.pendingBattle||state.pendingShowcase?'On stage':state.pendingInterview?'On air':null;
  $('hud-week').textContent=stage??C.weekLabel(state);
  $('hud-actions').classList.toggle('out',!state.actionsLeft);
  $('hud-actions').replaceChildren(el('b',{text:String(state.actionsLeft)}),el('span',{},el('small',{text:`of ${C.ACTIONS_PER_WEEK} actions left`}),el('span',{class:'pl-pips','aria-hidden':'true'},...Array.from({length:C.ACTIONS_PER_WEEK},(_,i)=>el('i',{class:i<state.actionsLeft?'free':'used'})))));
  $('hud-end').textContent=C.lastWeek(state)?'End month →':'End week →';$('hud-end').title=Nx.cost(state,'end');
  const icon=id=>el('img',{class:'hud-icon',src:`assets/ui/stats/${id}.webp`,alt:'','aria-hidden':'true'});
  const meter=(label,v,id,tip)=>el('div',{class:'hud-meter',title:tip},el('dt',{},icon(id),label),el('dd',{},el('div',{class:'track',role:'meter','aria-label':label,'aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(v))},el('i',{style:{width:`${Math.max(0,Math.min(100,v))}%`}})),el('b',{text:String(Math.round(v))})));
  $('hud-stats').replaceChildren(
    el('div',{title:`Cash. Living costs ${money(C.livingCost(state))} a month; streams, shows and deals pay.`},el('dt',{},icon('cash'),'Cash'),el('dd',{class:state.cash<0?'down':null,text:money(state.cash)})),
    el('div',{title:'Fans. Releases, shows and press bring them; going quiet loses a few.'},el('dt',{},icon('fans'),'Fans'),el('dd',{text:fmt(state.fans)})),
    meter('Energy',state.energy,'energy',`Energy. Writing and recording take ${C.ENERGY.write}, a show ${C.ENERGY.perform}. Rest gives ${-C.ENERGY.rest}, and a new week up to ${C.recovery(state)}.`),
    meter('Hype',state.hype,'hype','Hype. Releases, shows and buzz raise it; it cools every month.'),
    meter('Respect',state.respect,'star','Respect. Quality, battles and good press raise it.'));
  badge();
  $('hud-phone').disabled=busy;
  const dev=Box.device(state);$('hud-phone-word').textContent=dev.hud;$('hud-phone').setAttribute('aria-label',dev.label);
  const goal=showing||state.ended?null:goalSpot();
  const h=home(),room=A.present(state),att=roomBadges();
  if(h){if(h.goalId!==goal)h.setGoal(goal);
    const key=room.map(o=>`${o.id}:${o.label}:${o.verb}`).join('|');if(h.roomKey!==key){h.roomKey=key;h.setObjects(room);}
    const bk=JSON.stringify(att);if(h.badgeKey!==bk){h.badgeKey=bk;h.setBadges(att);}
    const pl=bestPlaque();if(h.plaque!==pl)h.setPlaque(pl);
    const dv=devices();if(JSON.stringify(h.devices)!==JSON.stringify(dv))h.setDevices(dv);h.setOutlines(!!Display.settings().outlines);}
  drawPlanner(showing);
  $('hud-end').disabled=busy||state.pendingShow||!!state.pendingInterview||!!state.pendingBattle||!!state.pendingShowcase;$('hud-end').classList.toggle('primary',!state.actionsLeft);$('hud-skip').disabled=$('hud-end').disabled;
  $('leave-show').hidden=!document.body.classList.contains('show-mode');$('leave-show').textContent=ivFreestyle?'Stop the beat':state.pendingShowcase?'Walk out':state.pendingBattle?'Walk off':'Leave the venue';
  drawHub();
  const latest=state.log[0];
  $('action-hint').textContent=latest?.text??'';
  $('action-hint').className='action-hint '+(latest?.tone??'');
  callCard(showing||busy||!!panel||!!state.ended||!!document.querySelector('dialog[open]')||!!state.pendingShow||!!state.pendingInterview||!!state.pendingBattle||!!state.pendingShowcase);
  if(panel)renderPanel();
}
// The phone's count: unread messages and invites, rivalry developments and a meeting to go to.
function badge(){
  const waiting=A.phoneCount(state);
  $('phone-badge').hidden=!waiting;$('phone-badge').textContent=waiting>99?'99+':String(waiting);
}
// ---------- the planner beside the room (planner.js, planner-ui.js) ----------
// Open: beside the room on a wide screen, a drawer over its foot on a small one. Shut: a bar with the next thing on it.
const wide=matchMedia('(min-width:1100px) and (min-height:560px)');
let plannerOpen=null;   // null: open where there's room for it
const plannerShown=()=>plannerOpen??(wide.matches&&Display.settings().planner!==false);
wide.addEventListener('change',()=>{plannerOpen=null;if(active)render();});
function togglePlanner(on=!plannerShown()){plannerOpen=on;if(wide.matches)Display.set({planner:on});if(on)shutMenu();render();}
function drawPlanner(showing){
  const root=$('planner'),open=plannerShown();root.hidden=showing||!!state.ended;
  $('play').classList.toggle('planning',open&&!root.hidden);
  if(root.hidden)return;
  const change=run=>{try{run();}catch(e){toast(e.message);return;}save();render();};
  renderPlanner({state,root,open,busy,on:{toggle:()=>togglePlanner(),start:x=>startItem(x),end:()=>endWeek(),add:x=>change(()=>Plan.add(state,x)),drop:id=>change(()=>Plan.remove(state,id)),move:(id,by)=>change(()=>Plan.move(state,id,by)),
    fill:()=>change(()=>{const n=Plan.view(state).items.length;Plan.suggestPlan(state);if(Plan.view(state).items.length===n)toast('Nothing else worth doing fits. Play it by ear.');}),
    first:()=>change(()=>Plan.expiringFirst(state)),auto:v=>change(()=>Plan.setAuto(state,v)),focus:id=>change(()=>Plan.setFocus(state,id))}});
}
// Start something from the plan. Looking costs nothing and ticks nothing off by itself, so free items go when you open them.
function startItem(x){
  if(busy)return;if(!wide.matches)plannerOpen=false;
  if(x.why){toast(x.why);return;}
  if(x.planned!==false&&!x.action&&Plan.ensure(state).queue.some(q=>q.id===x.id)){Plan.remove(state,x.id);save();render();}
  route(x.go,x);
}
// ---------- the five headings under the room (hub.js) ----------
let menuOpen=null;
function shutMenu(){if(menuOpen){menuOpen=null;$('hub-menu').hidden=true;}}
function drawHub(){
  const menus=Hub.menus(state),was=document.activeElement?.closest?.('#hotbar,#hub-menu')?document.activeElement.dataset.key:null;
  if(busy||panel)menuOpen=null;
  $('hotbar').replaceChildren(...menus.map(m=>el('button',{type:'button',class:`cat-item${menuOpen===m.id?' on':''}`,'data-cat':m.id,'data-key':m.id,'aria-expanded':String(menuOpen===m.id),'aria-controls':'hub-menu',disabled:busy,onclick:()=>{const at=menuOpen;closePanel();if(!wide.matches)plannerOpen=false;menuOpen=at===m.id?null:m.id;render();if(menuOpen)$('hub-menu').querySelector('button')?.focus({preventScroll:true});}},
    el('img',{class:'hot-icon',src:`assets/ui/${m.icon}.webp`,alt:'','aria-hidden':'true'}),el('strong',{text:m.label}))));
  const box=$('hub-menu'),m=menus.find(m=>m.id===menuOpen);box.hidden=!m;
  if(m){box.setAttribute('aria-label',m.label);box.dataset.cat=m.id;
    box.replaceChildren(...m.items.map(i=>el('button',{type:'button',class:`hub-item${i.why?' locked':''}`,'data-go':i.id,...(i.spot?{'data-spot':i.spot}:{}),'data-key':`${m.id}:${i.id}`,disabled:busy,title:i.why??null,onclick:()=>{shutMenu();render();route(i.id);}},
      el('img',{class:'hot-icon',src:`assets/ui/${i.icon}.webp`,alt:'','aria-hidden':'true'}),el('span',{},el('strong',{text:i.label}),el('small',{text:i.why?i.why.split(/[.:(]/)[0].trim():i.detail})))));}
  if(was)document.querySelector(`#hotbar [data-key="${was}"],#hub-menu [data-key="${was}"]`)?.focus({preventScroll:true});
}
addEventListener('pointerdown',e=>{if(menuOpen&&!e.target.closest?.('#hub-menu,#hotbar')){shutMenu();render();}},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen){e.preventDefault();e.stopImmediatePropagation();const m=menuOpen;shutMenu();render();document.querySelector(`.cat-item[data-cat="${m}"]`)?.focus({preventScroll:true});}},true);

// Where a name leads: the menus, the plan and the screen after something all use the same ones. Going costs nothing,
// except rest and an interview you chose to do, which start on the spot.
const desk=tab=>()=>{laptopTab=tab;openPanel('laptop');};
const ROUTES={
  end:()=>endWeek(),home:()=>{},write:a=>{nextBeat=a||null;openPanel('notebook');if(a)toast('That beat will be waiting when you record.');},diss:()=>{openPanel('notebook');openDiss(null);},
  record:a=>{const [id,...beat]=(a??'').split(':');if(id&&beat.length)beatPick[+id]=beat.join(':');if(!id||!quickRecord({action:'record',song:+id}))openPanel('mic');},studios:()=>openPanel('mic'),
  beat:a=>openBeats({type:state.songs.find(s=>s.id===+a)?.type,forSong:+a}),beats:a=>openBeats({producer:a}),
  mix:a=>openMix(+a,'flow'),album:()=>openAlbumStudio(),collab:a=>startCollab(a),
  release:a=>{desk('music')();if(a)openRelease(+a);},desk:desk('music'),gear:desk('gear'),money:desk('money'),career:desk('stats'),history:desk('history'),charts:desk('stats'),
  rollout:a=>{openPanel('laptop');a?openRollout('song',+a):openRollout();},campaign:()=>{openPanel('laptop');openRollout();},
  contracts:()=>openPanel('labels'),labels:()=>openPanel('labels'),compare:()=>openPanel('compare'),offer:a=>{offerView=state.labels.offers.find(o=>String(o.id)===a)?.id??null;openPanel('offer');},
  lawyer:a=>{const o=state.labels.offers.find(o=>String(o.id)===a);if(o){enterNegotiation(o.id);setTimeout(()=>{const d=$('ng-box').querySelector('.ng-other');if(d){d.open=true;d.scrollIntoView({block:'center'});}},500);}},
  rights:()=>{openPanel('laptop');openRights();},team:()=>{Object.assign(teamView,{page:'desk',note:null});openPanel('team');},house:()=>openHouse(),holdings:()=>openHoldings(),disputes:()=>openPanel('disputes'),shops:a=>openShops(a),wardrobe:a=>{wardrobeView=freshWardrobe();if(a)wardrobeView.tab=a;openPanel('wardrobe');},barber:()=>openShops('barber'),living:a=>{Object.assign(livingView,{page:a??'home',id:null,how:null});openPanel('living');},
  phone:()=>openPanel('phone'),feed:()=>{hubTab='feed';hubThread=null;openPanel('phone');},media:()=>openPanel('media'),interview:a=>bookInterview(a),people:()=>{netTab='people';openPanel('network');},rivals:()=>openPanel('rivals'),
  bed:()=>openPanel('bed'),rest:()=>rest(),venue:a=>{venueRoom=a??'outside';Live.visit(state);save();openPanel('venue');},tour:()=>{tourDraft=null;openPanel('tour');},
  sponsors:()=>openMerch('sponsors'),merch:()=>openMerch('shop'),shop:()=>openPanel('shop'),meeting:()=>enterMeeting()
};
function route(to){
  if(stuck())return;const [k,...a]=String(to??'').split(':'),run=ROUTES[k];
  closePanel();shutMenu();
  if(run)run(a.join(':')||null);else if(PANELS[k])openPanel(k);
  render();
}
// A collaborative album with a producer: open the one you've started, or start it.
async function startCollab(producer){
  const have=Art.Album.drafts(state).find(p=>p.type==='collaborative'&&p.partner===producer);
  if(have)return openAlbumStudio(have.id);
  await artistryChange(copy=>{const p=Art.Album.create(copy,{type:'collaborative'});Art.Album.update(copy,p.id,{partner:producer});return p.id;},id=>openAlbumStudio(id));
}
// ---------- the screen after something (flow.js) ----------
// Shown over wherever you finished. leave(then) closes that place first. False if there's nothing worth showing.
let flowTimer=null;
// The producer has something to say about the take, and you can answer while you're both still in the room.
function studioTalk(song){
  const x=studioLine(song),who=x&&Dialogue.sender(state,x.from),opts=x?Replies.options(state,x.ref):[];if(!who||!opts.length)return null;
  const box=el('section',{class:'studio-talk','aria-label':`${who.name} in the studio`}),head=words=>el('div',{class:'st-head'},who.portraits?face(who.portraits,'neutral','message-face'):null,el('div',{},el('strong',{text:who.name}),el('p',{text:`“${words}”`})));
  box.replaceChildren(head(x.text),el('div',{class:'st-replies'},...opts.map(o=>el('button',{type:'button',class:'choice small',onclick:()=>{
    try{const r=Replies.reply(state,x.n,o.id);save();const back=[head(r.said??x.text),el('p',{class:'you-said',role:'status',tabIndex:-1,text:r.note})];box.replaceChildren(...back);back[1].focus({preventScroll:true});}catch(e){toast(e.message);}}},el('strong',{text:o.label}),el('span',{text:o.detail})))));
  return box;
}
function showFlow(kind,ref,{leave=null}={}){
  const x=active?Flow.after(state,kind,ref):null,d=$('flow');if(!x||d.open)return false;
  if(kind==='wrote'){const s=state.songs.find(s=>s.id===ref),b=s&&B.find(state,songBeat(s),s.type);if(b){const own=beatPick[ref]!=null;x.line=`It'll go over "${b.name}"${own?'':' unless you choose another'}.`;if(own)x.steps=Flow.pipeline(state,{...s,instrumental:b});}}
  let pick=null;const stop=()=>{clearInterval(flowTimer);flowTimer=null;d.querySelector('.flow-auto')?.remove();};
  d.replaceChildren(flowCard(x,{onPick:p=>{pick=p;d.close();},close:leave?'Return to your place':'Stay here'}));
  d.onclose=async()=>{
    d.onclose=null;stop();roomQuiet=performance.now()+450;if(!active)return;
    if(pick?.plan){try{Plan.add(state,pick.plan);save();toast(`On your plan: ${pick.plan.goal}.`);}catch(e){toast(e.message);}}
    const on=async()=>{
      await checkGuide();if(!active)return;
      if(pick?.go)pick.item?startItem(pick.item):route(pick.go);
      if(kind==='recorded'&&!['mix','album'].includes(pick?.go?.split(':')[0]))showStudioEvent();
      render();
    };
    leave?leave(on):on();
  };
  // You may still be hitting pads or skipping lines when this comes up: the first moment of keys goes nowhere.
  const shown=performance.now();d.onkeydown=e=>{if(performance.now()-shown<900&&e.key!=='Tab')e.preventDefault();};
  if(kind==='recorded'){const talk=studioTalk(state.songs.find(s=>s.id===ref));if(talk)(d.querySelector('.flow-main')??d.firstElementChild).before(talk);}
  d.showModal();d.scrollTop=0;(d.querySelector('.flow-main:not(:disabled)')??d.querySelector('.flow-home')).focus({preventScroll:true});
  // The plan running itself: a few seconds to change your mind. Any key or click stops the clock.
  if(x.auto&&!x.primary.why){
    let n=6;const note=el('p',{class:'flow-auto',role:'status'}),tick=()=>{if(--n<=0){stop();pick=x.primary;d.close();return;}note.textContent=`Starting in ${n}. Tap anywhere to stay here.`;};
    d.querySelector('.flow-main').after(note);tick();flowTimer=setInterval(tick,1000);
    const guard=d.onkeydown;d.onpointerdown=stop;d.onkeydown=e=>{guard(e);stop();};
  }
  return true;
}
// From the objects and the phone: a spot in the apartment, or the end of the week.
// Quick repeats (section 16I): once you've recorded a song, "Record" from the objectives or the week's plan goes
// straight into the booth with the song's beat and the room you used last. The mic still has every choice.
function quickRecord(x){
  if(x?.action!=='record'||x.song==null)return false;
  if(!state.songs.some(s=>['recorded','released','shelved'].includes(s.status)))return false;
  const song=state.songs.find(s=>s.id===x.song&&s.status==='written');if(!song)return false;
  const rooms=C.rooms(state),room=[roomPick[song.id],state.lastRoom].find(r=>rooms.includes(r)&&!C.roomBlocked(state,song.id,r))??rooms.find(r=>!C.roomBlocked(state,song.id,r));
  if(!room)return false;
  const beat=songBeat(song);closePanel();startBooth(song.id,beat,room);
  if(state.pendingTake)toast(`Straight to the booth: "${song.title}", ${C.ROOMS[room].label.toLowerCase()}. The mic has the other choices.`);
  return true;
}
function go(spot){
  if(busy)return;
  if(spot==='end'){endWeek();return;}
  if(spot==='phone'){panel==='phone'?renderPanel():openPanel('phone');return;}
  useSpot(spot);
}
// From the object bar: walk over, then open the object's panel. Without the scene, open it straight away.
function useSpot(id){
  if(busy)return;
  if(panel===id){closePanel();return;}
  closePanel();const h=home();if(h&&h.controls)h.use(id);else openPanel(id);
}

// ---------- panels ----------
function openPanel(id){
  if(!active||busy||state.pendingShow||state.pendingInterview||state.pendingBattle||state.pendingShowcase)return;
  panelBack=[];panel=id;home()?.setControls(false);$('call').hidden=true;renderPanel();
  $('panel').querySelector('.panel-close')?.focus({preventScroll:true});
}
function closePanel(){
  if(!panel)return;
  const was=panelBack[0]??panel;panel=null;panelBack=[];web.dialed=false;$('panel').hidden=true;$('panel').replaceChildren();home()?.setControls(true);
  queueMicrotask(render);
  if(!document.querySelector('dialog[open]')&&(!document.activeElement||document.activeElement===document.body))document.querySelector('#hotbar button')?.focus({preventScroll:true});
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&panel&&!document.querySelector('dialog[open]')){e.preventDefault();panelBack.length?back():closePanel();}});
// One back-and-close rule everywhere (section 16I): Esc does what the visible leave button does, with the same
// confirmations: close the notebook or the console, finish the session, leave the office, walk out, leave the venue.
const LEAVES=['wr-leave','as-leave','mx-leave','bo-leave','ng-leave','iv-walk','leave-show'];
addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||panel||document.querySelector('dialog[open]')||!active)return;
  if(e.target.closest?.('input,textarea,select'))return;
  if(bo){e.preventDefault();cutTake();return;}
  const b=LEAVES.map(id=>$(id)).find(b=>b&&!b.hidden&&!b.disabled&&b.offsetParent!==null);
  if(b){e.preventDefault();b.click();}
});
// The browser's Back while playing: true if there was something here for it to do.
export function goBack(){
  const top=[...document.querySelectorAll('dialog[open]')].at(-1);if(top){top.requestClose?.();return true;}
  if(panel){panelBack.length?back():closePanel();return true;}
  if(bo){cutTake();return true;}
  const b=LEAVES.map(id=>$(id)).find(b=>b&&!b.hidden&&b.offsetParent!==null);if(b){if(!b.disabled)b.click();return true;}
  if(menuOpen){shutMenu();return true;}
  return busy||!!talkDone;
}
// One panel opening another: Back (and Esc) returns to the first.
let panelBack=[];
function sub(id){if(!panel){openPanel(id);return;}if(panel!==id)panelBack.push(panel);panel=id;renderPanel();$('panel').querySelector('.panel-back,.panel-close')?.focus({preventScroll:true});}
function back(){const to=panelBack.pop();if(!to){closePanel();return;}panel=to;renderPanel();}
// A "Back to …" link: back if that's where you came from, otherwise straight there.
function goTo(id){if(panelBack.at(-1)===id)back();else{panel=id;renderPanel();}}
$('viewport').addEventListener('pointerdown',e=>{if(panel&&!e.target.closest('.spot-panel'))closePanel();},true);

function choice(label,detail,reason,onclick,cls=''){
  return el('button',{class:`choice ${cls}`,type:'button',disabled:busy||!!reason,onclick},el('strong',{text:label}),el('span',{text:reason||detail}));
}
const cost=(action,extra)=>[Nx.cost(state,action),extra].filter(Boolean).join(' · ');
const monthName=m=>C.dateLabel({startYear:state.startYear,month:m});
function frame(title,sub,...body){
  return [el('header',{class:'panel-head'},panelBack.length?el('button',{class:'ghost-button panel-back',type:'button','aria-label':`Back to ${PANEL_NAMES[panelBack.at(-1)]??'the last screen'}`,text:'←',title:'Back (Esc)',onclick:back}):null,
    el('div',{},el('h2',{text:title}),sub?el('p',{text:sub}):null),
    el('button',{class:'ghost-button panel-close',type:'button','aria-label':'Close',text:'✕',onclick:closePanel})),...body.filter(x=>x!=null&&x!==false)];
}
function renderPanel(){
  const p=$('panel'),fresh=p.hidden||p.getAttribute('aria-label')!==panel;p.hidden=false;
  p.className=`spot-panel ${panel==='laptop'||panel==='wardrobe'||panel==='shops'||panel==='store'||panel==='living'||panel==='media'||panel==='rivals'||panel==='diss'||panel==='labels'||panel==='offer'||panel==='compare'||panel==='dna'||panel==='studio'||panel==='release'||panel==='reactions'||panel==='radio'||panel==='magazines'||panel==='plaques'||panel==='calendar'||panel==='network'||panel==='business'||panel==='venue'||panel==='tour'||panel==='rights'||panel==='team'||panel==='rollout'||panel==='merch'||panel==='house'?'wide':panel==='phone'?'phone':panel==='exit'?'map':''} p-${panel}`;
  p.setAttribute('aria-label',panel);
  p.replaceChildren(...(PANELS[panel]?.()??[]));if(fresh)p.scrollTop=0;
}
const PANEL_NAMES={writers:'the writers',notebook:'the notebook',wardrobe:'the wardrobe',shops:'the shops',store:'the shop',living:'your home',house:'your label',merch:'the merch shop',rollout:'the rollout',team:'your team',rights:'your rights',compare:'comparing deals',offer:'the offer',dna:'song DNA',studio:'the studio',business:'what needs you',shop:'the electronics store',laptop:'the desk',labels:'the labels',media:'radio and podcasts',rivals:'the rivalries',exit:'the city',phone:'the phone',mic:'the mic',radio:'the radio',magazines:'the magazines',calendar:'the calendar',plaques:'the plaques',network:'the industry network',venue:'the Underground',tour:'the tour'};
const PANELS={
  venue:()=>venuePanel(),
  tour:()=>tourPanel(),
  business:()=>{
    const list=Hub.needs(state);
    const goTo=x=>()=>{if(typeof x.go==='string'){route(x.go);return;}if(x.go.thread){hubTab='messages';hubThread=x.go.thread;Box.read(state,x.go.thread);save();sub('phone');}else if(x.go.song!=null){showDna(x.go.song);setTimeout(()=>document.querySelector('.record-secrets')?.scrollIntoView({block:'center'}),60);}else if(x.go.panel==='meeting')enterMeeting();else if(x.go.panel==='disputes')sub('disputes');else if(x.go.panel==='rights')openRights(x.go.page);else if(x.go.panel==='merch')openMerch('sponsors');else if(x.go.panel==='holdings')openHoldings();else if(x.go.panel==='house')openHouse(x.go.page);else{if(x.go.panel==='team')Object.assign(teamView,{page:'desk',note:null});sub(x.go.panel);}};
    return frame('Needs you','Appointments, answers, money and fights, most pressing first. Messages stay on your phone.',
      list.length?el('ul',{class:'biz-list'},...list.map(x=>el('li',{},el('button',{type:'button',class:`biz-item${x.urgent?' urgent':''}`,onclick:goTo(x)},
        el('img',{src:x.icon,alt:'','aria-hidden':'true'}),el('span',{},el('strong',{text:x.title}),el('small',{text:x.detail})),x.urgent?el('em',{text:'Now'}):null))))
        :el('p',{class:'muted',text:'Nothing open. Nobody is waiting on you.'}));
  },
  network:()=>{
    const people=Ind.known(state),orgs=Net.ORGS;
    const tabs=el('div',{class:'tabs',role:'tablist'},...[['people','People'],['labels','Labels'],['disputes','Disputes']].map(([id,label])=>el('button',{type:'button',role:'tab','aria-selected':String(netTab===id),text:label,onclick:()=>{netTab=id;renderPanel();}})));
    const body=netTab==='labels'?el('div',{class:'net-labels'},...orgs.map(networkLabel))
      :netTab==='disputes'?el('div',{class:'net-dispute-view'},...networkDisputes())
      :people.length?el('div',{class:'net-cards'},...people.map(networkPerson)):el('p',{class:'muted',text:'You don\'t know anyone in the business yet. Put records out and people will reach out.'});
    return frame('Industry network',`Who you know, who they know and what you've seen them do. Your leverage: ${Lev.view(state).word.toLowerCase()}. ${newsSpeed()}`,tabs,body);
  },
  notebook:()=>{
    const why=WR.startBlocked(state,'lyrical'),games=[['lyrical','Lyrical'],['commercial','Commercial'],['storytelling','Storytelling'],['experimental','Experimental']];
    const saved=WR.drafts.drafts(state).sort((a,b)=>b.updatedWeek-a.updatedWeek);
    const aim=directionOf(notebookDirection);
    return frame('Notebook','Choose a concept, write with your artist, and keep drafts between sessions.',
      el('details',{class:'direction-details',open:directionOpen,ontoggle:e=>{directionOpen=e.target.open;}},el('summary',{},aim?artistryArt('direction',aim.art):null,el('span',{},el('strong',{text:`Creative direction: ${aim?.label??'none set'}`}),el('small',{text:aim?aim.blurb:'Decide what the next song is for. Not every song has to be a hit.'}))),
        directionPicker({type:'lyrical',value:notebookDirection,compact:true,onPick:id=>{notebookDirection=id;directionOpen=false;renderPanel();$('panel').querySelector('.direction-details summary')?.focus();}})),
      el('div',{class:'choices'},...games.map(([id,name])=>choice(`${name}: ${WR.GAMES[id].label}`,`Open the songwriting desk. ${cost('write')} when you keep a new song.`,state.ended?'This career has ended.':null,()=>openWriting(id),'hot')),
        choice('Diss track: The Counterattack','Aimed at a rival. Pick who, and how you go at them.',C.blocked(state,'write'),()=>openDiss(null),'diss-choice')),
      choice('Find a writer','For one part of a song or all of it, credited or not. Optional: your artist can write everything.',null,()=>openHiring()),
      choice('Write for other people','Artists and labels tell you what they need, and pay you for it.',null,()=>sub('pen')),
      saved.length?el('div',{class:'saved-lyric-drafts'},el('h3',{text:'Saved songwriting drafts'}),...saved.slice(0,notebookLimit).map(d=>el('button',{type:'button',class:'saved-draft',onclick:()=>openWriting(d.type,{draftId:d.id})},writingArt('draft',d.status==='recorded'?13:d.status==='archived'?15:d.status==='ready'?3:6),el('span',{},el('strong',{text:d.title}),el('small',{text:`${d.status} · ${d.concept.replaceAll('-',' ')} · revision ${d.revision}${(d.hires??[]).filter(h=>h.status==='working').map(h=>` · ${Writers.writer(h.writerId).name} has ${h.part}`).join('')}`})))),saved.length>notebookLimit?el('button',{type:'button',class:'ghost-button',text:'Show more drafts',onclick:()=>{notebookLimit+=40;renderPanel();}}):null):null,
      WR.drafts.ensure(state).legacySessions.length?el('div',{class:'saved-lyric-drafts'},el('h3',{text:'Saved diss writing'}),...WR.drafts.ensure(state).legacySessions.map(d=>el('button',{type:'button',class:'saved-draft',text:`${d.title} · ${d.status} · ${d.picks.length} bars`,onclick:()=>openWriting(d.type,{legacyId:d.id})}))):null,
      el('div',{class:'quick-row'},el('span',{text:'Quick write (one click, the pen roll decides):'}),
        ...Object.entries(C.SONG_TYPES).map(([id,t])=>el('button',{class:'ghost-button',type:'button',disabled:busy||!!C.blocked(state,'write'),onclick:()=>writeSong(id),text:t.label}))));
  },
  diss:()=>{
    const list=R.targets(state);dissTarget=list.some(t=>t.id===dissTarget)?dissTarget:R.suggestedTarget(state)??list[0]?.id;
    const r=R.rival(dissTarget),why=C.blocked(state,'write');
    return frame('Diss track','Who are you going at, and how? It\'s judged on the song, your credibility, your timing and who the public already likes.',
      el('div',{class:'diss-targets',role:'radiogroup','aria-label':'Target'},...list.map(t=>el('button',{type:'button',role:'radio','aria-checked':String(t.id===dissTarget),class:`diss-target${t.incoming?' incoming':''}`,onclick:()=>{dissTarget=t.id;renderPanel();}},
        face(t.portraits,t.incoming||t.intensity>=50?'skeptical':'neutral','message-face'),el('strong',{text:t.name}),el('span',{text:t.incoming?'Dissed you':t.level})))),
      r?el('ul',{class:'diss-advice'},...R.dissAdvice(state,dissTarget).map(n=>el('li',{text:n}))):null,
      el('div',{class:'choices'},...Object.entries(R.STRATEGIES).map(([id,st])=>choice(st.label,`${st.blurb} Your strength: ${C.strength(state.build,st.recipe)}. ${st.live?cost('perform'):`Write it in the notebook from what you know about them. ${cost('write')}`}`,
        st.live?C.blocked(state,'perform'):why,()=>st.live?startBattle(dissTarget,'underground','live'):openWriting('diss',{target:dissTarget,strategy:id}),'hot'))),
      el('div',{class:'quick-row'},el('span',{text:'Quick write (the pen roll decides):'}),
        ...Object.entries(R.STRATEGIES).filter(([,st])=>!st.live).map(([id,st])=>el('button',{class:'ghost-button',type:'button',disabled:busy||!!why||!r,onclick:()=>writeDiss(dissTarget,id),text:st.label}))),
      r?el('button',{class:'link-button',type:'button',text:'Or have somebody else write it',onclick:()=>openHiring({kind:'diss',target:dissTarget})}):null);
  },
  mic:()=>{
    if(state.pendingTake){const song=T.sessionSong(state);
      return frame('Mic',`You're in the middle of a session for "${song?.title}".`,el('div',{class:'choices'},choice('Back to the booth','Your takes so far are kept.',null,()=>openBooth(),'hot')));}
    const written=state.songs.filter(s=>s.status==='written'),label=C.labelRoom(state);
    return frame('Mic',`${label?`${L.label(state.deal.label).short} books the ${C.ROOMS[label].label.toLowerCase()} and covers it: it goes on what you owe.`:`Record at home for $${C.HOME_RECORDING_COST}, or book a room.`} Each room has a ceiling: above it, quality counts for a third. Your recording strength: ${C.strength(state.build,C.RECORD_RECIPE)}.`,
      written.length?el('div',{class:'choices'},...written.map(s=>{
          const beatId=songBeat(s),beat=B.find(state,beatId,s.type),prod=B.production(state.build,beat,s.type);
          const roomId=C.rooms(state).includes(roomPick[s.id])?roomPick[s.id]:label??'home',why=C.roomBlocked(state,s.id,roomId),price=label?`${Nx.cost(state,'record',{cash:0})} · label pays (+${money(state.deal.recording)} owed)`:Nx.cost(state,'record',{cash:C.roomCost(state,roomId)});
          const what=`${C.songType(s).label}${s.target?` at ${R.rival(s.target).name}`:''} · draft ${Math.round(s.pen*100)} · production ${prod} · ceiling ${C.roomCeiling(state,roomId)}`;
          const beatSel=el('select',{class:'beat-select','aria-label':`Beat for "${s.title}"`,onchange:e=>{beatPick[s.id]=e.target.value;renderPanel();}},
            ...B.available(state,s.type).map(x=>el('option',{value:x.id,selected:x.id===beatId,text:`${x.name} · ${B.STYLES[x.style].label} · ${termsLabel[x.terms]?.toLowerCase()??x.terms} · production ${B.production(state.build,x,s.type)}`})));
          const roomSel=el('select',{class:'room-select','aria-label':`Room for "${s.title}"`,onchange:e=>{roomPick[s.id]=e.target.value;renderPanel();}},
            ...C.rooms(state).map(r=>{const no=C.roomBlocked(state,s.id,r);return el('option',{value:r,selected:r===roomId,text:`${C.ROOMS[r].label} · ceiling ${C.roomCeiling(state,r)} · ${label?'label pays':money(C.roomCost(state,r))}${no&&!/actions|energy/.test(no)?` · ${no}`:''}`});}));
          return el('div',{class:'mic-song'},el('strong',{text:s.title}),
            el('div',{class:'mic-picks'},el('label',{},document.createTextNode('Beat'),beatSel),el('label',{},document.createTextNode('Room'),roomSel)),
            choice('Step in the booth',`Record it take by take, from your lyrics. Play it well and it beats the one-click take. ${what} · ${price}`,why,()=>startBooth(s.id,beatId,roomId),'hot'),
            choice('Quick record',`One click, about a decent take: delivery around ${C.quickStrength(state.build)}. ${price}`,why,()=>recordSong(s.id,beatId,roomId),'small'));}))
        :el('p',{class:'muted',text:'Nothing to record yet. Write a song at the notebook first.'}),
      el('div',{class:'quick-row'},el('span',{text:`${B.unused(state).length?`${B.unused(state).length} beat${B.unused(state).length===1?'':'s'} in your stash.`:'Only the house loop so far.'} A better beat that fits you means better production.${label?'':` Home gear lifts the bedroom ceiling (now ${C.homeCeiling(state)}): see the laptop.`}`}),
        el('button',{class:'ghost-button',type:'button',disabled:busy,onclick:()=>openBeats({type:written[0]?.type,back:'mic'}),text:'Open the Beat Library'})));
  },
  laptop:()=>{
    const tabs=el('div',{class:'tabs',role:'tablist'},...[['music','Music'],['money','Money'],['team','Team'],['identity','Identity'],['history','Music history'],['gear','Studio'],['stats','Career'],['press','Press'],['charts',Charts.form(state).name.replace(/^The /,'')],Tech.computer(state)?['web',Tech.computer(state).id.startsWith('laptop')?'Browser':'Desktop']:null,['log','Log']].filter(Boolean).map(([id,label])=>el('button',{type:'button',role:'tab','aria-selected':String(laptopTab===id),text:label,onclick:()=>{laptopTab=id;renderPanel();}})));
    const d=Tech.desk(state);if(laptopTab==='web'&&!Tech.computer(state))laptopTab='music';
    queueMicrotask(()=>{const on=$('panel').querySelector('.tabs [aria-selected=true]');if(on)on.parentElement.scrollLeft=Math.max(0,on.offsetLeft-on.parentElement.offsetLeft-40);});
    return frame(d.label,Tech.computer(state)?'Release your music and keep an eye on the numbers.':'No computer yet: your tapes, a notebook of numbers and the log. Releasing works the same.',tabs,LAPTOP[laptopTab]());
  },
  skip:()=>{
    const left=C.WEEKS_PER_MONTH-C.weekOf(state),m=state.manager,on=World.delegating(state);
    return frame('Skip ahead','Move time on. Skipping stops early for anything new: a message, an offer, a rival\'s move, your release or a deadline.',
      el('div',{class:'choices'},
        choice('End the week',Nx.cost(state,'end'),null,()=>endWeek()),
        choice('Skip to the end of the month',`${left===1?'This is the last week':`${left} weeks`}, then the month report.`,null,()=>skip('month'),'hot'),
        choice('Skip to the next event',`Up to ${World.MAX_SKIP} weeks, until something needs you.`,null,()=>skip('event'))),
      m?el('div',{class:'choices'},choice(on?`${C.managerShort(state)} handles the routine: on`:`${C.managerShort(state)} handles the routine: off`,
          on?'While you skip, he books one show a month when there\'s energy, and you rest when you\'re tired. Click to turn it off.':'Turn it on and the weeks you skip still get a show and rest.',null,
          ()=>{m.delegate=!on;save();renderPanel();})):el('p',{class:'muted',text:'With a manager, the weeks you skip still get a show and rest.'}));
  },
  bed:()=>frame('Bed','Rest to get your energy back, or sleep through to next week.',
    el('div',{class:'choices'},choice('Rest',`Recharge. ${cost('rest')}`,C.blocked(state,'rest'),rest),
      choice('Take the week off','No studio, no phone. The only real cure for burnout: this week\'s actions are gone and the hype cools a little.',Arc.breakBlocked(state),takeBreak),
      C.lastWeek(state)?choice('Sleep until next month',`Ends ${C.dateLabel(state)}: ${V.term(state,'plays')} pay out, and ${money(C.livingCost(state))} goes on rent and bills.`,null,()=>endWeek(),state.actionsLeft?'':'hot')
        :choice('Sleep until next week',`${C.weekLabel(state)} ends. Seven new actions and up to +${C.recovery(state)} energy. Pay and rent come at the end of the month.`,null,()=>endWeek(),state.actionsLeft?'':'hot'))),
  wardrobe:()=>frame('Wardrobe','What you wear, and when. Changing is free.',wardrobePage()),
  exit:()=>frame('The city','Where to? More of the city opens up as your career grows.',
    el('div',{class:'city'},...A.PLACES.map(pl=>{const x=PLACE_DO[pl.id],lock=pl.locked?.(state)??null,open=!!x&&!lock,why=open?x.blocked?.()??null:null,text=open?why||x.detail():lock??pl.later;
      return el('button',{type:'button',class:`pin ${open?'open':''}`,style:{left:`${pl.x}%`,top:`${pl.y}%`},disabled:!open||busy||!!why,title:`${pl.label}: ${text}`,'aria-label':`${pl.label}: ${text}`,onclick:x?.go},
        el('img',{src:`assets/ui/pins/${pl.pin}.webp`,alt:'','aria-hidden':'true'}),el('strong',{text:pl.label}),el('span',{text}));})),
    choice(`Play a show at ${Live.tonight(state).name}`,`${(n=>n?`Your ${n}-song set`:'Freestyle')(Live.setSongs(state).length)} for about ${C.expectedCrowd(state)} people${state.showsThisMonth?` (you've played ${state.showsThisMonth===1?'once':`${state.showsThisMonth} times`} this month, so fewer come)`:''}. ${cost('perform')}`,C.blocked(state,'perform'),perform,'hot')),
  radio:()=>{
    const o=A.objects(state).find(x=>x.id==='radio'),news=state.rivals?.news?.slice(0,6)??[];
    if(state.chart?.note&&!state.chart.note.seen){state.chart.note.seen=true;queueMicrotask(()=>{save();render();});}
    return frame(o.label,o.label==='Radio'?'The city\'s news between records, and the countdown.':'Streams, the chart and the news, read out loud.',
      E.year(state)<2004?radioCountdown():null,
      news.length?el('ul',{class:'radio-news'},...news.map(n=>el('li',{},el('span',{text:monthName(n.month)}),document.createTextNode(n.text)))):el('p',{class:'muted',text:'Quiet in the city this week.'}),
      chartsTab());
  },
  magazines:()=>magazinesPanel(),
  calendar:()=>calendarPanel(),
  shop:()=>shopPanel(),
  plaques:()=>plaquesPanel(),
  media:()=>frame('Radio and podcasts','Every interview is a chance to win people over, or to lose them. Answers roll against your skills, and the media remembers.',
    el('div',{class:'outlets'},...I.OUTLETS.map(o=>{
      const why=I.outletBlocked(state,o.id)||C.blocked(state,'interview');
      return el('article',{class:`outlet ${I.outletBlocked(state,o.id)?'locked':''}`},
        el('div',{class:'outlet-faces'},...o.hosts.map(id=>face(I.HOSTS[id].portraits,'neutral','outlet-face'))),
        el('div',{class:'outlet-body'},
          el('strong',{text:o.name}),el('span',{class:'outlet-meta',text:[I.outletType(state,o),o.station,o.hosts.map(id=>I.HOSTS[id].name).join(' and ')].filter(Boolean).join(' · ')}),
          el('span',{class:'outlet-meta',text:`${o.purpose} · about ${fmt(o.audience)} listeners · ${o.risk} risk${o.freestyle?' · may ask for a freestyle':''}`})),
        choice('Book',why||cost('interview'),why,()=>bookInterview(o.id),'hot small'));
    }))),
  rivals:()=>{
    const cards=R.rivalries(state),others=R.scene(state),news=state.rivals?.news.slice(0,8)??[],wars=R.feudCards(state);
    const out=frame('Rivalries','Not every rivalry turns personal. What you say, and what you don\'t, decides that.',
      el('div',{class:'rival-cards'},...cards.map(rivalCard)),
      wars.length?el('h3',{class:'phone-h',text:'FEUDS AROUND THE CITY'}):null,
      wars.length?el('ul',{class:'feuds'},...wars.map(f=>el('li',{},
        ...f.sides.flatMap((x,i)=>[i?el('em',{text:`${f.sides[0].score}–${f.sides[1].score}`}):null,el('span',{class:'feud-side'},face(x.portraits,'skeptical','message-face'),el('strong',{text:x.name}),x.backed?el('small',{text:'you backed them'}):null)]).filter(Boolean),
        el('div',{class:'track','aria-label':`Intensity ${f.intensity}`},el('i',{style:{width:`${f.intensity}%`}}))))):null,
      others.length?el('h3',{class:'phone-h',text:'THE SCENE'}):null,
      others.length?el('ul',{class:'rival-scene'},...others.map(r=>el('li',{},face(r.portraits,'neutral','message-face'),
        el('div',{},el('strong',{text:r.name}),el('span',{text:`${r.archetype} · ${r.personality} · OVR ${r.overall} · ${fmt(r.fans)} fans${r.labelName?` · ${r.labelName}`:' · Independent'}`}),r.feud?el('span',{class:'feud-tag',text:r.feud}):null)))):null,
      news.length?el('h3',{class:'phone-h',text:'AROUND THE CITY'}):null,
      news.length?el('ul',{class:'log'},...news.map(e=>el('li',{},el('span',{text:monthName(e.month)}),document.createTextNode(e.text)))):null);
    R.markSeen(state);save();badge();
    return out;
  },
  release:()=>releasePanel(),
  reactions:()=>reactionsPanel(),
  dna:()=>dnaPanel(),
  studio:()=>studioPanel(),
  labels:()=>{
    const list=[...L.cards(state)].sort((a,b)=>!!b.offer-!!a.offer||!!b.invite-!!a.invite),own=P.view(state),first=own.founded||!own.blocked;
    const out=frame('Record labels','Every label has its own idea of what an artist should be. The biggest deal isn\'t always the best one.',
      dealCard(),
      choice('Compare deals',state.labels?.offers.length?'Your offers side by side, and what each would pay you.':'Every kind of deal, and what each would pay you.',null,()=>sub('compare'),'small'),
      first?imprintBlock():null,
      el('div',{class:'label-cards'},...list.map(labelCard)),first?null:imprintBlock());
    L.readMessages(state);save();queueMicrotask(badge);
    return out;
  },
  offer:()=>{
    const o=state.labels?.offers.find(x=>x.id===offerView);
    if(!o){offerView=null;panel='labels';return PANELS.labels();}
    const l=L.label(o.label),t=o.terms,left=o.expires-state.month;
    const row=(k,v)=>el('div',{},el('dt',{text:k}),el('dd',{text:v}));
    const unit=t.commit.unit==='album'?'album':'single';
    return frame(`${l.short} · offer`,`${L.DEAL_TYPES[o.type].label}. Good for ${left} more month${left===1?'':'s'}.`,
      el('div',{class:'offer'},Con.typeArt(o.type,'offer-art'),
        el('div',{class:'offer-exec'},el('div',{class:'battle-face',role:'img','aria-label':L.execOf(state,l).name,style:{backgroundImage:`url("${L.execOf(state,l).portraits}")`,backgroundPosition:`${EXPRESSION_X.pleased} 0`}}),
          el('div',{},logo(l),el('strong',{text:`${L.execOf(state,l).name} · ${L.execOf(state,l).title}`}),el('p',{class:'battle-line',text:`“${l.pitch}”`}))),
        el('p',{class:'muted',text:L.DEAL_TYPES[o.type].blurb}),
        el('dl',{class:'offer-terms'},
          row('Advance',Con.advanceText(t.advance,t.commit)),row('Royalty',`${t.royalty}%`),
          row(`${unit[0].toUpperCase()+unit.slice(1)}s owed`,String(t.commit.n)),
          row('Masters',{label:'The label owns them',shared:'Shared',artist:'You own them'}[t.masters]),
          row('Marketing budget',t.marketing?money(t.marketing):'None'),row('Creative control',t.control[0].toUpperCase()+t.control.slice(1)),
          row('Length',`${t.months} months`),row('Paid',t.pays==='quarter'?'Every three months':'Every month')),
        Con.clauseList({...t,type:o.type}),
        el('p',{class:'offer-benefits'},el('span',{text:'Included: '}),document.createTextNode(o.benefits.join(' · '))),
        o.neg?.agreed?el('p',{class:'up',text:'You agreed these terms at the table. Go back to sign.'}):o.neg?.rounds?el('p',{class:'muted',text:`You've already countered. ${L.execOf(state,l).name}'s patience: ${o.neg.patience} more.`}):null,
        el('div',{class:'iv-actions'},choice(`Meet ${L.execOf(state,l).name}`,`Negotiate the terms across the desk, then sign or walk.${o.neg?'':` ${cost('negotiate')}`}`,state.deal&&!o.buyout?'You\'re already signed.':o.buyout&&state.deal?Money.releaseBlocked(state,o):null,()=>enterNegotiation(o.id),'hot small'),
          choice('Turn it down','They won\'t come back for a while.',null,()=>{if(confirm(`Turn down ${l.short}?`)){K.decline(state,o.id);save();offerView=null;goTo('labels');}},'small')),
        el('button',{type:'button',class:'link-button',text:'Compare it with your other choices',onclick:()=>{compareView.page='offers';sub('compare');}}),
        el('button',{type:'button',class:'link-button',text:'Back to the labels',onclick:()=>{offerView=null;goTo('labels');}})));
  },
  house:()=>frame(state.imprint?.name??'Your label',state.imprint?`${House.tier(state).label} · since ${monthName(state.imprint.founded)}`:'',housePage()),
  merch:()=>frame('Merch and sponsors','What you sell, who pays you to be seen, and your own clothes.',merchPage()),
  scandal:()=>frame('Who wrote it?','What people are saying, and what you say back.',renderScandal({state,monthName,onSong:showDna,onBattle:()=>sub('rivals'),onInterview:()=>sub('media'),act:(run,done)=>artistryChange(run,r=>toast(done(r)))})),
  pen:()=>frame('Writing for other people','They say what they need. You write it, and they pay you.',renderPen({state,view:penView,monthName,onRender:()=>renderPanel(),onNotebook:toNotebook,act:(run,done)=>artistryChange(run,r=>toast(done(r)))})),
  writers:()=>frame('Writers','Hire somebody for part of a song, or all of it. You agree the terms here.',renderHiring({state,view:hireView,onRender:()=>renderPanel(),onNotebook:toNotebook,act:(run,done)=>artistryChange(run,r=>{const t=done?.(r);if(t)toast(t);})})),
  disputes:()=>frame('Disputes','Who has a problem with you, and how the others ended.',disputesPage()),
  shops:()=>frame('Fashion district','Six doors. Looking, buying and a haircut cost no action.',weekCard({state,act:dressAct}),renderStreet({state,open:id=>openShops(id)})),
  store:()=>frame(Shops.SHOPS[shopView.at].label,Shops.SHOPS[shopView.at].kind,renderShop({state,view:shopView,face,onRender:()=>renderPanel(),act:dressAct}),panelBack.includes('shops')?null:el('button',{type:'button',class:'ghost-button sh-back',text:'See the other shops',onclick:()=>openShops()})),
  living:()=>frame('Where you live','Rent, buy, move or sell. Looking is free.',livingPage()),
  holdings:()=>frame('Investments','What you own besides your own music.',holdingsPage()),
  rollout:()=>frame('Rollout','Build up to a release week by week, or drop it with no warning.',rolloutPage()),
  team:()=>frame('Your team','The people who work for you. They bring you ideas and do what you\'ve approved. The rest stays yours.',teamPage()),
  rights:()=>frame('Your rights','Every song is two things: the recording, and the song itself. Each has its own owners.',renderRights({state,view:rightsView,onRender:()=>renderPanel(),act:(run,done)=>{try{run();}catch(e){toast(e.message);return;}save();render();renderPanel();if(done)toast(done);}})),
  compare:()=>frame('Compare deals','The biggest advance isn\'t always the best deal.',Con.renderCompare({state,view:compareView,onRender:()=>renderPanel()})),
  phone:()=>hubPanel()
};
const compareView={};
// One rival: where it stands, who the public is siding with, the latest, and what you can do about it.
function rivalCard(c){
  const meter=(label,v,cls='')=>el('div',{class:`rival-meter ${cls}`},el('span',{text:label}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${v}%`}})),el('b',{text:String(v)}));
  const first=c.name.split(' ').at(-1),friend=c.levelLabel==='Day one';
  const settled=c.status==='settled',mentor=c.status==='mentor';
  const actions=friend||settled||mentor?null:el('div',{class:'rival-actions'},
    !c.canDiss?null:choice(c.incoming?'Answer with a diss':'Record a diss track',c.incoming?'Answer fast and the timing counts for you.':'Write it at the notebook, record it, release it.',C.blocked(state,'write'),()=>openDiss(c.id),'hot small'),
    choice('Address it in an interview',c.pending?'The next show you do will ask about it.':'The gossip shows will ask once it heats up.',null,()=>sub('media'),'small'),
    c.canIgnore?choice('Ignore it','Let it slide. Costs a little respect once it\'s public.',null,()=>{R.ignore(state,c.id);save();render();},'small'):null,
    choice('Reach out',c.canReachOut?'A private call to settle it.':c.reachOutWhy,c.reachOutWhy,()=>{R.reachOut(state,c.id);save();render();},'small'));
  return el('article',{class:`rival-card level-${c.level}${friend?' friend':''}`},
    el('div',{class:'rival-portrait',role:'img','aria-label':c.name,style:{backgroundImage:`url("${c.portraits}")`,backgroundPosition:`${EXPRESSION_X[c.expression]} 0`}}),
    el('div',{class:'rival-body'},
      el('header',{},el('div',{},el('strong',{text:c.name}),el('span',{text:`${c.archetype} · ${c.personality}`})),el('em',{class:'rival-level',text:c.levelLabel})),
      el('p',{class:'rival-numbers'},el('span',{text:`OVR ${c.overall}`}),el('span',{text:`${fmt(c.fans)} fans`}),c.labelName?el('span',{class:c.labelmate?'label-tag mate':'label-tag',text:c.labelmate?`Labelmate · ${c.labelName}`:c.labelName}):null,c.feud?el('span',{class:'feud-tag',text:c.feud}):null),
      c.id==='bishop'?el('p',{class:'muted',text:mentor?'Your mentor. His advice adds 10 points to every business check in a meeting, and labels hear good things about you.':'He doesn\'t diss or battle. Cross him and he makes phone calls: other labels cool on you, and your own label hears about it.'}):null,
      friend?el('p',{class:'muted',text:c.blurb}):el('div',{class:'rival-meters'},meter('Intensity',c.intensity,'heat'),meter('Attention',c.attention),meter('Mutual respect',c.mutual)),
      friend||c.id==='bishop'?null:el('div',{class:'opinion'},el('div',{class:'opinion-bar','aria-label':`Public opinion: you ${c.opinion}%, ${c.name} ${100-c.opinion}%`},el('i',{style:{width:`${c.opinion}%`}})),
        el('span',{text:`You ${c.opinion}%`}),el('span',{text:`${first} ${100-c.opinion}%`})),
      c.incoming?el('p',{class:'rival-incoming'},el('strong',{text:`"${c.incoming.title}"`}),document.createTextNode(` is out, and it's about you. Answer within ${Math.max(1,2-(state.month-c.incoming.month))} month${2-(state.month-c.incoming.month)>1?'s':''} or the round is theirs.`))
        :c.open?el('p',{class:'muted',text:`"${c.open.title}" is out. Waiting on ${c.name}'s answer.`}):null,
      c.record.you+c.record.them?el('div',{class:'rival-rounds'},el('strong',{text:`Rounds · You ${c.record.you}–${c.record.them} ${first}`}),
        ...c.rounds.map(x=>el('span',{class:x.winner==='you'?'up':'down',text:`${x.winner==='you'?'✓':'✕'} ${[x.yourTitle&&`"${x.yourTitle}"`,x.title&&`"${x.title}"`].filter(Boolean).join(' vs ')||'—'}`}))):null,
      c.latest?el('p',{class:`rival-latest ${c.latest.who}`},el('span',{text:`${monthName(c.latest.month)} · ${c.latest.who==='you'?'You':c.name}`}),document.createTextNode(c.latest.text)):null,
      c.canBattle?el('div',{class:'rival-battle'},el('strong',{text:c.battle==='offered'?`${c.name} challenged you to a battle.`:`${c.name} accepted your challenge. The battle is on.`}),
        el('div',{class:'rival-actions'},...Object.entries(R.BATTLE_VENUES).map(([v,venue])=>choice(`Battle ${v==='onair'?'on air':'at the Underground'}`,`${venue.label}${v==='onair'?' · bigger audience, bigger swing':''} · ${cost('perform')}`,C.blocked(state,'perform'),()=>startBattle(c.id,v),'hot small')),
          c.battle==='offered'?choice('Decline','Costs respect. People will say you ducked.',null,()=>{if(confirm(`Turn down ${c.name}?`)){R.declineBattle(state,c.id);save();render();}},'small'):null)):null,
      actions));
}
function openDiss(target){if(busy)return;dissTarget=target;sub('diss');}
// The three latest headlines from around the city.
function cityNews(){
  const news=state.rivals?.news.slice(0,3)??[];if(!news.length)return null;
  return el('article',{class:'message city-news'},el('header',{},el('strong',{text:'City news'}),el('span',{text:monthName(news[0].month)})),
    el('ul',{class:'news-list'},...news.map(n=>el('li',{text:n.text}))),
    el('button',{type:'button',class:'link-button',text:'More on the rivalry cards',onclick:()=>sub('rivals')}));
}
// The rivalries at a glance, with the way into the full cards.
function rivalRow(){
  const list=R.rivalries(state).filter(c=>c.id!==R.DAY_ONE||c.levelLabel!=='Day one');
  return el('article',{class:'message rivals-link'},el('header',{},el('strong',{text:'Rivalries'}),el('span',{text:list.length?`${list.length} active`:'None yet'})),
    list.length?el('ul',{class:'rival-mini'},...list.slice(0,3).map(c=>el('li',{class:c.unseen?'new':null},face(c.portraits,c.expression,'message-face'),
      el('strong',{text:c.name}),el('span',{text:c.unseen?'New':c.levelLabel})))):el('p',{class:'muted',text:'Nobody has a problem with you. Yet. What you say on air can change that.'}),
    el('button',{type:'button',class:'link-button',text:'Open the rivalry cards',onclick:()=>sub('rivals')}));
}
// A label's logo on a light tile, or its name where there is no logo yet.
function logo(l){return el('span',{class:'label-logo','aria-hidden':'true'},l.logo?el('img',{src:l.logo,alt:''}):el('b',{text:l.name.toUpperCase()}));}
// One label: who runs it, what it wants, how interested it is, and the way in.
function labelCard(c){
  const action=c.offer?choice('See the offer',c.offer.summary,null,()=>{offerView=c.offer.id;sub('offer');},'hot small')
    :c.invite?choice(`Showcase for ${c.exec.name}`,`Freestyle in their office. Invite open for ${c.inviteLeft} more month${c.inviteLeft===1?'':'s'} · ${cost('perform')}`,L.showcaseBlocked(state,c.id),()=>startShowcase(c.id),'hot small'):null;
  return el('article',{class:`label-card stage-${c.stage}`},
    logo(c),
    el('div',{class:'label-body'},
      el('header',{},el('div',{},el('strong',{text:c.name}),el('span',{text:c.kind})),el('em',{class:'rival-level',text:c.stageLabel})),
      el('p',{class:'label-exec'},face(c.exec.portraits,c.stage==='offered'?'pleased':'neutral','message-face'),el('span',{text:`${c.exec.name} · ${c.exec.title}`}),
        ...c.roster.map(id=>{const r=R.rival(id);return el('span',{class:'label-roster',title:`${r.name} is signed here`},face(r.portraits,'neutral','message-face'),document.createTextNode(r.name));})),
      el('p',{class:'label-wants'},el('b',{text:'Wants: '}),document.createTextNode(c.wants)),
      el('p',{class:'label-wants'},el('b',{text:'Offers: '}),document.createTextNode(c.offers)),
      el('div',{class:'rival-meter'},el('span',{text:'Interest in you'}),el('div',{class:'track',role:'meter','aria-label':`${c.short} interest`,'aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(c.interest)},el('i',{style:{width:`${c.interest}%`}})),el('b',{text:String(c.interest)})),
      c.advice?el('p',{class:'label-advice'},el('b',{text:'Theo: '}),document.createTextNode(c.advice)):null,
      action));
}
// Your deal at a glance: time left, what you still owe, and the fine print you know about.
function dealCard(){
  const d=K.dealCard(state);if(!d)return null;
  return el('article',{class:'message deal-card'},el('header',{},logo(d),Con.typeArt(d.type,'doc-icon'),el('div',{},el('strong',{text:`${d.name} · ${d.typeLabel}`}),el('span',{text:`Signed ${monthName(d.signed)} with ${d.exec.name}`}))),
    el('dl',{class:'offer-terms'},...[['Time remaining',`${d.left} month${d.left===1?'':'s'}${d.extended?' (extended)':''}`],['Unrecouped balance',d.balance?money(d.balance):'Recouped'],...(advanceLeft(d)?[['Advance still to come',`${money(d.later[0].amount)} with album ${d.later[0].album}${d.later.length>1?` (${money(advanceLeft(d))} in all)`:''}`]]:[]),...(d.type==='joint'?[['Shared costs to clear',d.pot?money(d.pot):'None']]:[]),...(d.pays==='quarter'?[['Earned since the last statement',money(d.unpaid??0)]]:[]),
      [d.type==='joint'?'Your half of the profit':'Royalty',`${d.royalty}%`],[`${cap(d.commit.unit)}s owed`,d.commit.unit==='single'?`${d.delivered} of ${d.commit.n} out`:String(d.commit.n)],
      ['Masters',K.CHOICE_LABEL[d.masters]],['Marketing per release',d.marketing?money(d.marketing):'None'],['Creative control',cap(d.control)],['Earned in royalties',money(d.earned)],...(d.cut?[['Their 360 cut',`${d.cut}% · ${money(d.taken??0)} so far`]]:[])]
      .map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{class:k==='Unrecouped balance'&&d.balance?'down':null,text:v})))),
    d.traps.some(x=>x.known)?el('p',{class:'warn',text:`In the fine print: ${d.traps.filter(x=>x.known).map(x=>x.label.toLowerCase()).join(', ')}.`}):null,
    el('details',{class:'deal-clauses'},el('summary',{text:'What the contract says'}),Con.clauseList(d)),
    statementBlock(),lifeBlock(d));
}
// The last royalty statement (money.js): what they say you earned against what your own dashboard says.
function statementBlock(){
  const v=Money.view(state),s=v.statements[0];
  if(!s)return el('p',{class:'muted small',text:`Your first royalty statement comes ${Money.QUARTER} months after you signed.`});
  const row=(k,val,cls)=>el('div',{},el('dt',{text:k}),el('dd',{class:cls??null,text:val}));
  return el('section',{class:'statement'},el('img',{class:'doc-icon',src:Biz.icon.doc(s.short?'audit':'statement'),alt:'','aria-hidden':'true'}),el('div',{class:'eyebrow',text:`ROYALTY STATEMENT · ${monthName(s.from).toUpperCase()} TO ${monthName(s.to).toUpperCase()}`}),
    el('dl',{class:'offer-terms'},row('Their count',fmt(s.reported)),row('Your dashboard',fmt(s.streams),s.short?'down':null),...(s.costs?[row('Shared costs, off the top',money(s.costs))]:[]),row('Your royalty',money(s.share)),
      row('Against your advance',money(s.recouped)),row(state.deal?.pays==='quarter'?'Yours, a month later':'Paid to you',money(s.paid)),row('Still to recoup',s.balance?money(s.balance):'Recouped')),
    s.short?el('p',{class:'warn',text:`The numbers don't add up: about ${money(s.short)} short.${v.owed?' Raise it when they call you in.':''}`}):null,
    v.statements.length>1?el('p',{class:'muted small',text:`Earlier: ${v.statements.slice(1,4).map(x=>`${monthName(x.from)}–${monthName(x.to)} ${money(x.paid)}${x.short?' (short)':''}`).join(' · ')}`}):null);
}
// Your masters and your songs in one line, with the way to the rights pages (rights-ui.js). On the laptop's Career and Money tabs.
function mastersBlock(){
  const m=Money.masters(state),out=state.songs.filter(s=>s.status==='released').length,asks=Rights.ensure(state).requests.length;if(!out&&!Money.vault(state).length)return null;
  return el('section',{class:'masters-block'},el('img',{class:'doc-icon',src:'assets/business/rights/masters-artist.webp',alt:'','aria-hidden':'true'}),el('span',{class:'eyebrow',text:'WHO OWNS YOUR MUSIC'}),
    el('p',{text:`You own ${m.yours} of your ${out} released recordings${m.shared?`, and share ${m.shared}`:''}, worth ${money(C.catalogue(state))}. Your part of the songs themselves is worth ${money(Rights.songsWorth(state))}.`}),
    el('button',{type:'button',class:'ghost-button',text:asks?`Open your rights · ${asks} waiting`:'Open your rights',onclick:()=>openRights(asks?'requests':'songs')}));
}
// The rollout page (rollout-ui.js). openRollout plans one song or project; without either it shows the one that's running, or asks.
const rollView={draft:null,week:null};
function openRollout(kind=null,id=null,look={}){Object.assign(rollView,{draft:kind&&!state.rollout?{...Roll.suggest(state,kind,id),...look}:null,week:null});sub('rollout');}
function rolloutPage(){
  return renderRollout({state,view:rollView,onRender:()=>renderPanel(),act:(run,done)=>{try{run();}catch(e){toast(e.message);return;}save();render();renderPanel();if(done)toast(done);},
    onSurprise:(kind,r)=>showReactions(kind==='song'?{songId:r.id}:{album:r.id})});
}
const houseView={page:'overview'};
function openHouse(page='overview',more={}){Object.assign(houseView,{page,artist:null,talk:null,project:null,said:null,...more});sub('house');}
function housePage(){return renderLabel({state,view:houseView,face,onRender:()=>renderPanel(),act:(run,done)=>{let r;try{r=run();}catch(e){toast(e.message);return null;}save();render();renderPanel();const t=typeof done==='function'?done(r):done;if(t)toast(t);return r;}});}
const merchView={page:'shop'};
function openMerch(page='shop'){Object.assign(merchView,{page,draft:null,said:null});sub('merch');}
function merchPage(){return renderMerch({state,view:merchView,onRender:()=>renderPanel(),act:(run,done)=>{let r;try{r=run();}catch(e){toast(e.message);return;}save();render();renderPanel();const t=typeof done==='function'?done(r):done;if(t)toast(t);}});}
const holdView={page:'own'};
// Moving changes the room behind the panel.
const livingView={page:'home'};
function livingPage(){return renderLiving({state,view:livingView,face,onRender:()=>renderPanel(),act:(run,done)=>{
  const was=Living.home(state);let r;try{r=run();}catch(e){toast(e.message);return null;}
  save();const said=typeof done==='function'?done(r):done;
  if(Living.home(state)!==was){closePanel();fadeThrough(()=>{if(active)switchTo('home',homeData('door'));render();},150).then(()=>caption(Living.kind(Living.home(state)).label.toUpperCase(),Living.current(state).area??said));}else{render();renderPanel();toast(said);}
  return r;}});}
let wardrobeView=freshWardrobe();
let shopView=freshShops();
function openShops(at=null){if(at){shopView={...freshShops(),at};sub('store');$('panel').scrollTop=0;}else sub('shops');}
function wardrobePage(){return renderWardrobe({state,view:wardrobeView,onRender:()=>renderPanel(),toBarber:()=>openShops('barber'),portrait:face,act:dressAct});}
function dressAct(run,done){
  let r;try{r=run();}catch(e){toast(e.message);return null;}
  save();const said=typeof done==='function'?done(r):done;render();renderPanel();if(said)toast(said);
  // The artist in the room changes too, and the other outfits get ready.
  const b=as('everyday');void dressed(b).then(l=>home()?.dress(l)).then(warm);return r??true;}
function openHoldings(page='own'){Object.assign(holdView,{page,id:null,said:null,gone:null});sub('holdings');}
function holdingsPage(){return renderHoldings({state,view:holdView,face,onRender:()=>renderPanel(),act:(run,done)=>{let r;try{r=run();}catch(e){toast(e.message);return null;}save();render();renderPanel();const t=typeof done==='function'?done(r):done;if(t)toast(t);return r??true;}});}
function standingLine(){
  if(!state.songs.some(s=>s.status==='released'))return null;const v=Standing.view(state);
  return el('p',{class:'standing-line'},el('b',{text:v.now.label}),document.createTextNode(` · music ${v.music}, business ${v.business}${v.desk.left>=4?` · running it all: ${Standing.deskWord(v.desk.left).toLowerCase()}`:''} `),el('button',{type:'button',class:'link-button',text:'Where you stand',onclick:()=>{laptopTab='stats';renderPanel();}}));
}
function disputesPage(){return renderDisputes({state,face,act:(run,done)=>{let r;try{r=run();}catch(e){toast(e.message);return null;}save();render();renderPanel();const t=typeof done==='function'?done(r):done;if(t)toast(t);return r??true;}});}
// On the Money tab from the first dispute on.
function disputesBlock(){
  const v=Disputes.view(state),n=v.open.length,wait=Disputes.waitingOnYou(state).length;if(!n&&!v.past.length&&!Disputes.pulled(state).length)return null;
  return el('section',{class:'masters-block'},el('img',{class:'doc-icon',src:'assets/business/dispute/company-talk.webp',alt:'','aria-hidden':'true'}),el('span',{class:'eyebrow',text:'DISPUTES'}),
    el('p',{text:n?v.open.map(c=>`${c.title}.`).join(' '):`Nobody has a problem with you right now. Your word: ${v.wordLabel.toLowerCase()}.`}),
    el('button',{type:'button',class:'ghost-button',text:wait?`Open disputes · ${wait} waiting`:'Open disputes',onclick:()=>sub('disputes')}));
}
// On the Money tab once there's money to put somewhere.
function holdingsBlock(){
  if(!Hold.open(state))return null;const v=Hold.view(state);
  return el('section',{class:'masters-block'},el('img',{class:'doc-icon',src:'assets/business/holdings/catalog-acquisition.webp',alt:'','aria-hidden':'true'}),el('span',{class:'eyebrow',text:'INVESTMENTS'}),
    el('p',{text:v.n?`You own ${v.n} ${v.n===1?'thing':'things'} worth ${money(v.worth)}. Last month ${v.month<0?`they cost you ${money(-v.month)}`:`they paid you ${money(v.month)}`}.`:'Old records, studios, small labels: money you don\'t need now can buy something that pays you later.'}),
    el('button',{type:'button',class:'ghost-button',text:v.asks?`Open your investments · ${v.asks} waiting`:v.n?'Open your investments':'See what\'s for sale',onclick:()=>openHoldings(v.n?'own':'sale')}));
}
// On the Money tab: what you sell and who pays you, in a line.
function merchBlock(){
  const m=Merch.ensure(state),s=Spon.ensure(state),left=m.lines.reduce((n,l)=>n+l.left,0),todo=s.offers.length+Spon.open(state).filter(x=>x.own).length;
  return el('section',{class:'masters-block'},el('img',{class:'doc-icon',src:'assets/business/money/merchandise.webp',alt:'','aria-hidden':'true'}),el('span',{class:'eyebrow',text:'MERCH AND SPONSORS'}),
    el('p',{text:`${left?`${left.toLocaleString('en-US')} things in stock.`:'Nothing for sale.'} ${s.deals.length?`${s.deals.length} ${s.deals.length===1?'sponsor':'sponsors'}: ${s.deals.map(d=>Spon.sponsor(d.id).name).join(', ')}.`:'No sponsors.'}${m.brand?` ${m.brand.name} is yours.`:''}`}),
    el('button',{type:'button',class:'ghost-button',text:todo?`Open merch and sponsors · ${todo} waiting`:'Open merch and sponsors',onclick:()=>openMerch(todo?'sponsors':'shop')}));
}
const teamView={page:'desk'};
function teamPage(){
  return renderTeam({state,view:teamView,face,onRender:()=>renderPanel(),act:(run,done)=>{try{run();}catch(e){toast(e.message);return;}save();render();renderPanel();if(done)toast(done);},
    go:to=>{if(to.panel==='rights')openRights(to.page);else{if(to.tab)laptopTab=to.tab;sub(to.panel);}}});
}
const rightsView={page:'songs'};
function openRights(page='songs',song=null){Object.assign(rightsView,{page,song,note:null,more:0});sub('rights');}
function lifeBlock(d){
  const f=D.life(state);if(!f)return null;
  if(f.meeting)state.deal.meetingSeen=true,queueMicrotask(()=>{save();badge();});
  return el('div',{class:'deal-life'},
    el('div',{class:'rival-meter'},el('span',{text:`${d.exec.name}'s satisfaction`}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${f.satisfaction}%`,background:f.satisfaction<35?'var(--orange)':null}})),el('b',{text:String(f.satisfaction)})),
    f.satisfaction<35?el('p',{class:'warn',text:'They\'re close to dropping you.'}):null,
    f.meeting?el('div',{class:'deal-meeting'},face(d.exec.portraits,'neutral','message-face'),el('span',{},el('strong',{text:`${d.exec.name} wants a meeting: ${f.meeting.title.toLowerCase()}.`}),el('small',{text:`Before ${monthName(f.meeting.expires)}. Skipping it costs satisfaction.`})),
      choice('Go to the meeting','Costs no action.',null,()=>enterMeeting(),'hot small')):null,
    f.open.length?el('ul',{class:'deal-obligations'},...f.open.map(o=>el('li',{class:o.left<=1?'due':null},el('span',{text:o.kind==='single'&&o.n>1?`Release ${o.n} singles`:o.kind==='album'?`Deliver album ${o.n}`:o.label}),el('em',{text:o.left<=0?'Due this month':`Due in ${o.left} month${o.left===1?'':'s'}`})))):null,
    f.history.length?el('ul',{class:'news-list'},...f.history.map(h=>el('li',{class:h.n>0?'up':'down',text:`${h.n>0?'+':''}${h.n} · ${h.why}`}))):null,
    labelmatesBlock(),
    f.bidding?el('p',{class:'up',text:'Your deal is nearly up. Other labels can make offers now; you can sign once this one ends.'}):null,
    el('div',{class:'rival-actions'},choice('Buy yourself out',`${money(f.buyout)}: ${f.buyout||!d.balance?Con.exitText(d):'nothing, because they paid you short'}. The label won't forget it.`,D.buyoutBlocked(state),()=>{if(confirm(`Buy out of your deal for ${money(f.buyout)}?`)){try{D.buyout(state);save();render();renderPanel();}catch(e){toast(e.message);}}},'small')));
}
// Who else is on your label, and who the label is backing.
function labelmatesBlock(){
  const v=X.view(state);if(!v.labelmates.length)return null;
  return el('div',{class:'deal-mates'},el('strong',{text:'Labelmates'}),
    ...v.labelmates.map(m=>el('span',{class:'label-roster'},face(m.portraits,m.intensity>=30?'skeptical':'neutral','message-face'),document.createTextNode(`${m.name} · ${m.level}`))),
    el('small',{class:v.priority?'down':'up',text:v.priority?`The label is backing ${v.priority}: your marketing push is down by a third until you outsell them.`:'The label is backing you: full marketing on every release.'}));
}
// Promotion for the next release. Independent: pick the channels the year allows and a budget, see what it does for this song.
// On a label: what the label will run. song: the song in the release panel, or null in the laptop (the plan then folds away).
let campSel={channels:[],level:'standard'},campOpen=false;
function campaignBlock(song=null){
  const ro=Roll.current(state);
  if(ro)return el('div',{class:'campaign booked'},el('div',{},el('strong',{text:`Rolling out "${ro.title}"`}),el('span',{text:`Out in ${Roll.left(state)} ${Roll.left(state)===1?'week':'weeks'}. That is the campaign until then.`})),choice('Open the rollout','Change the weeks ahead',null,()=>openRollout(),'small'));
  const guess=song??[...state.songs].reverse().find(s=>s.status==='recorded')??{quality:65,type:'commercial'};
  const names=ids=>ids.map(id=>Camp.CHANNELS[id].label).join(', ');
  if(!Camp.independent(state)){
    const plan=Camp.labelPlan(state),l=state.deal&&L.label(state.deal.label);
    return el('div',{class:'campaign booked'},el('div',{},el('strong',{text:`${l?.short??'The label'} runs the campaign`}),
      el('span',{text:plan?`${plan.level==='heavy'?'A heavy push':'A standard push'}: ${names(plan.channels)}. Their marketing money pays for it.`:'No marketing money in this deal. The record goes out on its own.'})));
  }
  const c=state.campaign;
  if(c){const e=c.channels?Camp.estimate(state,guess,c.channels,c.level):null;
    return el('div',{class:'campaign booked'},el('div',{},el('strong',{text:c.channels?`${Camp.LEVELS[c.level].label} campaign booked`:'Campaign booked'}),
      el('span',{text:c.channels?`${names(c.channels)}. ${song?`On "${song.title}": about +${e.push}% new listeners${e.breakout>1?`, breakout odds ×${e.breakout}`:''}.`:'Spent on your next release.'} Paid ${money(c.cost)}.`:`Your next release gets +${Math.round((c.push??0)*100)}% new listeners. Paid ${money(c.cost)}.`})),
      choice('Cancel',`${money(Math.round(c.cost*Camp.REFUND))} back`,null,()=>{Camp.cancel(state);save();render();renderPanel();},'small'));}
  const head=el('div',{},el('strong',{text:`Market ${song?`"${song.title}"`:'your next release'}`}),el('span',{text:'Independent means you pay for it. Prices grow with your audience; Business IQ or a manager takes up to 30% off. A campaign boosts what the song already does.'}));
  if(!song&&!campOpen)return el('div',{class:'campaign'},head,choice('Plan a campaign',`${Camp.available(state).length} channels open in ${E.year(state)}`,null,()=>{campOpen=true;renderPanel();},'small'),choice('Plan a rollout','Several weeks, or no warning at all',null,()=>openRollout(),'small'));
  campSel.channels=campSel.channels.filter(id=>Camp.open(state,id));
  const sel=campSel.channels,lv=campSel.level,e=Camp.estimate(state,guess,sel,lv),why=Camp.blocked(state,sel,lv);
  const toggle=id=>{campSel.channels=sel.includes(id)?sel.filter(x=>x!==id):[...sel,id];renderPanel();};
  const fitWord=id=>{const f=Camp.fit(state,id,guess);return f>=1.05?'good fit':f<.85?'poor fit':'fair fit';};
  const fx=Object.entries(e.effects).filter(([k])=>k!=='critic').map(([k,n])=>k==='followers'?`+${fmt(n)} followers`:`+${Math.round(n*10)/10} ${k==='street'?'street credibility':k==='mainstream'?'mainstream appeal':k}`);
  if(e.effects.critic)fx.push(`critics +${Math.round(e.effects.critic)}`);
  return el('div',{class:'campaign plan'},head,song?null:el('button',{type:'button',class:'link-button',text:'Hide',onclick:()=>{campOpen=false;renderPanel();}}),
    el('div',{class:'camp-channels'},...Camp.available(state).map(id=>{const k=Camp.CHANNELS[id];
      return el('button',{type:'button',class:`camp-channel${sel.includes(id)?' on':''}`,'aria-pressed':String(sel.includes(id)),onclick:()=>toggle(id)},
        el('strong',{text:k.label}),el('span',{text:k.blurb}),el('small',{text:`${money(Camp.channelCost(state,id,lv))} · ${fitWord(id)}${song?'':' for your latest song'}`}));})),
    el('div',{class:'camp-levels'},...Object.entries(Camp.LEVELS).map(([id,x])=>el('button',{type:'button',class:`hub-tab${lv===id?' on':''}`,'aria-pressed':String(lv===id),text:`${x.label} budget`,onclick:()=>{campSel.level=id;renderPanel();}}))),
    el('p',{class:'camp-sum'},sel.length?`${money(e.cost)} in all. ${song?`On "${song.title}"`:'On your latest song'}: about +${e.push}% new listeners${e.breakout>1?`, breakout odds ×${e.breakout}`:''}${fx.length?`, ${fx.join(', ')}`:''}.`:'Tick the channels you want.'),
    choice(sel.length?`Book it · ${money(e.cost)}`:'Book the campaign',song?'Spent when this song comes out.':'Spent on your next release.',why,()=>{try{Camp.book(state,sel,lv);campSel={channels:[],level:'standard'};campOpen=false;save();render();renderPanel();}catch(err){toast(err.message);}},'hot small'));
}
// How far the music you make now could travel (audience.js), so slower growth is never a mystery.
// Where the career is heading (career-arc.js): how much of the moment is yours, what is going wrong, and what helps.
function arcBlock(){
  if(!state.songs.some(s=>s.status==='released'))return null;
  const list=Arc.conditions(state),m=Math.round(Arc.ensure(state).moment),fix={
    break:()=>choice('Take the week off','Uses this week\'s actions.',Arc.breakBlocked(state),takeBreak,'small'),
    books:()=>choice('Go through the books',`1 action · ${C.ENERGY.negotiate} energy`,Arc.booksBlocked(state),()=>{try{Arc.reviewBooks(state);}catch(e){toast(e.message);return;}save();render();renderPanel();toast('The books are in order again.');},'small'),
    reinvent:()=>state.arc.bet?.status==='open'?null:choice('Look at a new direction','In Music history',null,()=>{laptopTab='history';renderPanel();},'small')};
  return el('article',{class:'arc-block'},el('strong',{text:m>=74?'People are paying attention':m>=Arc.FADE?'You\'re part of the conversation':m>Arc.NOW.moment?'The moment is slipping':'Out of the conversation'}),
    el('div',{class:`audience-meter ${m<Arc.FADE?'low':''}`,role:'img','aria-label':`Your moment: ${m} of 100`},el('i',{style:{width:`${Math.max(2,m)}%`}})),
    list.length?el('ul',{class:'arc-list'},...list.map(c=>el('li',{class:c.at},el('div',{},el('span',{class:'arc-tag',text:c.id==='bet'?'IN PROGRESS':c.at==='now'?'HURTING YOU':'EARLY WARNING'}),el('strong',{text:c.label}),el('p',{text:c.why}),el('p',{class:'arc-todo',text:c.todo})),fix[c.action]?.()??null))):el('p',{class:'muted',text:'Nothing is holding you back right now.'}),
    el('p',{class:'muted small',text:`${Arc.market(state).word} Rent and the life around you: ${money(C.livingCost(state))} a month. Difficulty: ${difficultyOf(state).label}.`}));
}
function greatnessBlock(){
  if(!state.songs.some(s=>s.status==='released')&&!state.pen?.done)return null;
  const p=Profile.profile(state);
  return el('article',{class:'greatness'},el('strong',{text:`If it ended today: ${p.greatness} · ${p.title}`}),
    p.pen?el('div',{class:'bar-row',title:'Songs you wrote for other people, the hits among them, and your pen name.'},el('span',{text:'Songwriting'}),el('div',{class:'track'},el('i',{style:{width:`${p.pen}%`}})),el('b',{text:String(p.pen)})):null,
    ...Profile.DIMENSIONS.map(d=>el('div',{class:'bar-row',title:d.blurb},el('span',{text:d.label}),el('div',{class:'track'},el('i',{style:{width:`${p.dimensions[d.id]}%`}})),el('b',{text:String(p.dimensions[d.id])}))),
    p.doubted?el('p',{class:'muted',text:`People don't believe you wrote it. That takes ${p.doubted}% off acclaim, influence and originality.`}):null);
}
// The music and the business, side by side: the full page on the Career tab, a line on the Money tab.
function standingBlock(){return state.songs.some(s=>s.status==='released')?renderStanding({state,open:id=>id==='disputes'?sub('disputes'):id==='holdings'?openHoldings():id==='label'?openHouse():id==='team'?sub('team'):openMerch(id==='sponsors'?'sponsors':'shop')}):null;}
function audienceBlock(){
  if(!state.songs.some(s=>s.status==='released'))return null;
  const a=Audience.outlook(state);
  return el('article',{class:'audience-reach'},el('strong',{text:`Your music could reach about ${fmt(a.ceiling)} people today`}),
    el('div',{class:'audience-meter',role:'img','aria-label':`${Math.min(100,a.filled)}% of them are fans`},el('i',{style:{width:`${Math.max(1,Math.min(100,a.filled))}%`}})),
    el('p',{text:`${a.line} ${a.next}`}));
}
// Your own label: what it takes to start one, then the roster and who you could sign.
function imprintBlock(){
  const v=P.view(state);
  if(!v.founded){
    if(state.fans<v.needs.fans/5)return null;
    const need=[[`${fmt(v.needs.fans)} fans`,state.fans>=v.needs.fans],[`${v.needs.respect} respect`,state.respect>=v.needs.respect],[`${money(v.cost)} to start it`,state.cash>=v.cost],['No exclusive deal with another label',runsOwn(state.deal)||clause(state.deal,'exclusive')==='side']];
    return el('article',{class:'imprint'},el('header',{},el('strong',{text:'Your own label'}),el('span',{text:'The endgame'})),
      el('p',{class:'muted',text:'Start an imprint, sign artists and own their masters. You negotiate from the other side of the desk now.'}),
      el('ul',{class:'news-list'},...need.map(([t,ok])=>el('li',{class:ok?'up':'down',text:`${ok?'✓':'·'} ${t}`}))),
      el('label',{class:'album-title'},el('span',{text:'Label name'}),el('input',{type:'text',maxlength:'40',id:'imprint-name',placeholder:`${(state.build.name.trim()||'Unknown').split(' ')[0]} Records`})),
      choice('Start your label',v.blocked??`${money(v.cost)}. Then scout your first artists.`,v.blocked,()=>{try{P.found(state,$('imprint-name').value);save();render();openHouse('scouting');}catch(e){toast(e.message);}},'hot'));
  }
  const todo=House.asks(state).length+House.ready(state).length,top=[...v.roster].sort((x,y)=>y.fans-x.fans)[0];
  return el('article',{class:'imprint'},el('header',{class:'lb-line'},labelMark(state,48),el('div',{},el('strong',{text:v.name}),el('span',{text:`${House.tier(state).label} · since ${monthName(v.since)}`}))),
    el('dl',{class:'stat-grid four'},...[['Artists',String(v.roster.length)],['Label cash',money(Books.companyCash(state))],['Last month',money(v.lastNet)],['Biggest name',top?.name??'Nobody yet']].map(([k,x])=>el('div',{},el('dt',{text:k}),el('dd',{text:x})))),
    el('button',{type:'button',class:'ghost-button',text:todo?`Open your label · ${todo} waiting`:'Open your label',onclick:()=>openHouse(todo&&House.asks(state).length?'overview':todo?'projects':'overview')}));
}
// A face cut from a portrait strip.
// ---------- calls (comms.js) ----------
// Some messages ring: a host with an invite, a rival calling you out, Theo with an offer, your label calling you in.
// The card sits over the room and blocks nothing; answer, or let it go to the machine, voicemail or a page.
let callOpen=null;
// Where each phone's screen sits in its frame (fractions: left, top, right, bottom), measured from the art.
const SCREENS={'frame-cell':[.125,.272,.872,.435],'frame-flip':[.167,.133,.833,.397],'frame-smart-1':[.137,.148,.861,.828],'frame-smart-2':[.089,.101,.908,.882],'frame-smart-3':[.057,.025,.92,.937],'frame-smart-4':[.05,.024,.921,.962],'pager-page':[.129,.24,.88,.555]};
// The phone you'd be holding for this call: a desk phone, a pager, or a mobile's frame by year.
function phoneFrame(){
  const id=Tech.phone(state).id,y=E.year(state);
  return id==='landline'?'landline':id==='pager'?'pager':id==='brick'?'frame-cell':id==='flip'?'frame-flip':id==='keyboard'?'frame-smart-1':id==='smartphone'?'frame-smart-2':y<2020?'frame-smart-3':'frame-smart-4';
}
function onScreen(name,...kids){
  const [l,t,r,b]=SCREENS[name];
  return el('span',{class:'call-screen',style:{left:`${l*100}%`,top:`${t*100}%`,width:`${(r-l)*100}%`,height:`${(b-t)*100}%`}},...kids);
}
function callArt(c,talking){
  const f=phoneFrame(),dev=Tech.phone(state);
  if(f==='landline')return el('img',{class:'call-art landline',src:`assets/phone/landline-${talking?'offhook':'ringing'}.webp`,alt:dev.label});
  if(f==='pager')return el('span',{class:'call-art pager',role:'img','aria-label':`Pager showing ${c.number}`},el('img',{src:`assets/phone/pager-${talking?'read':'page'}.webp`,alt:''}),onScreen('pager-page',el('b',{class:'pager-number',text:c.number})));
  return el('span',{class:`call-art mobile ${f}`,role:'img','aria-label':dev.label},el('img',{src:`assets/phone/${f}.webp`,alt:''}),
    onScreen(f,c.portraits?face(c.portraits,talking?'neutral':'pleased','call-face'):null,el('small',{text:talking?'On the line':c.name})));
}
const CALL_DO={
  interview:{label:'Book the interview',go:c=>bookInterview(c.act.outlet)},
  rival:{label:'The rivalry card',go:()=>openPanel('rivals')},
  offer:{label:'See the offer',go:c=>{offerView=c.act.id;openPanel('offer');}},
  labels:{label:'The labels',go:()=>openPanel('labels')},
  meeting:{label:'Head over',go:()=>enterMeeting()},
  beats:{label:'Go to the session',go:c=>openBeats({producer:c.act.producer})},
  thread:{label:'Reply',go:c=>{hubTab='messages';hubThread=c.act.id;Box.read(state,c.act.id);openPanel('phone');}}
};
const rung=new Set();   // calls that have rung already this session
function hangUp(){callOpen=null;save();render();}
function callCard(blocked){
  const card=$('call');
  if(blocked){card.hidden=true;return;}
  const before=Co.ensure(state).calls.length;
  const open=callOpen?Co.ensure(state).calls.find(x=>x.id===callOpen):null;
  const c=open??Co.ring(state);
  if(Co.ensure(state).calls.length!==before)queueMicrotask(()=>{save();badge();});
  if(!c){card.hidden=true;card.replaceChildren();return;}
  const page=c.mode==='page'&&!open,talking=!!open;
  const key=`${c.id}:${talking}`;
  if(card.dataset.key===key&&!card.hidden)return;
  card.dataset.key=key;card.hidden=false;card.classList.toggle('talking',talking);
  if(!talking&&!rung.has(c.id)){rung.add(c.id);Snd.play(page?'pager':'ring',c.mode);}
  const who=el('div',{class:'call-who'},el('small',{class:'call-kind',text:talking?'On the line':page?`Page · ${c.number}`:Tech.phone(state).id==='landline'?'The phone is ringing':'Incoming call'}),el('strong',{text:c.name}),el('span',{class:'muted',text:c.role??''}));
  const act=CALL_DO[c.act.kind];
  const buttons=talking
    ?[act?el('button',{type:'button',class:'cta small',text:act.label,onclick:()=>{callOpen=null;save();act.go(c);render();}}):null,el('button',{type:'button',class:'ghost-button small',text:'Hang up',onclick:hangUp})]
    :[el('button',{type:'button',class:'cta small',text:page?'Call back':'Answer',onclick:()=>{Co.answer(state,c.id);callOpen=c.id;save();render();badge();}}),
      el('button',{type:'button',class:'ghost-button small',text:page?'Later':'Let it ring',title:page?'The number stays on your pager.':Co.missedTo(state)==='machine'?'It goes to the machine.':'It goes to voicemail.',onclick:()=>{Co.decline(state,c.id);save();render();badge();}})];
  card.replaceChildren(callArt(c,talking),el('div',{class:'call-body'},who,talking?el('p',{class:'call-text',text:`“${c.text}”`}):null,el('div',{class:'call-actions'},...buttons.filter(Boolean))));
}
function face(url,expression,cls){return el('span',{class:cls,'aria-hidden':'true',style:{backgroundImage:`url("${url}")`,backgroundPosition:`${EXPRESSION_X[expression]??'0%'} 0`}});}
// ---------- the communication hub (inbox.js) ----------
// hubTab: which tab is showing. hubThread: the open conversation, or null for the list.
let hubTab='messages',hubThread=null,feedTab='all',netTab='people';
function deviceArt(d,cls='hub-device'){
  if(d.cell==null)return el('span',{class:`${cls} landline`,role:'img','aria-label':d.label});
  return el('span',{class:cls,role:'img','aria-label':d.label,style:{backgroundPosition:`${(d.cell%3)*50}% ${Math.floor(d.cell/3)*100}%`}});
}
function hubPanel(){
  const d=Box.device(state),list=Box.threads(state),inv=Box.invites(state);
  const unread=list.reduce((n,t)=>n+t.unread,0),fresh=inv.filter(x=>x.unread&&!x.used&&!x.expired).length;
  const apps=['keyboard','smartphone','modern'].includes(d.id),APP={messages:'chat',history:'phone',invites:'calendar',contacts:'contacts',news:'news',feed:'community'};
  const tab=(id,label,n)=>el('button',{type:'button',class:`hub-tab${hubTab===id?' on':''}${apps?' app':''}`,'aria-pressed':String(hubTab===id),onclick:()=>{hubTab=id;hubThread=null;if(id!=='history')machineHeard=[];renderPanel();}},
    apps?el('img',{class:'hub-app',src:`assets/ui/apps/${APP[id]}.webp`,alt:'','aria-hidden':'true'}):null,document.createTextNode(label),n?el('b',{text:String(n)}):null);
  const body=hubTab==='history'?hubHistory():hubTab==='invites'?hubInvites(inv):hubTab==='contacts'?hubContacts():hubTab==='news'?hubNews():hubTab==='feed'?hubFeed():hubThread?hubConversation(hubThread):hubThreads(list,d);
  if(hubTab==='invites'&&fresh){Box.readInvites(state);queueMicrotask(()=>{save();badge();});}
  return frame(d.label,`${E.year(state)} · ${d.inbox}`,
    el('div',{class:'hub-top'},deviceArt(d),el('p',{class:'muted',text:{landline:'Messages wait on the machine by the door.',pager:'A number on a pager means call back. Messages wait on the machine.',brick:'Calls, voicemail and the odd page.',flip:'Texts, voicemail and email for the business side.',keyboard:'Texts, email and push mail.',smartphone:'DMs, texts and email.',modern:'DMs, notifications and email.'}[d.id]})),
    el('nav',{class:'hub-tabs','aria-label':'Phone'},tab('messages','Messages',unread),tab('history',d.id==='landline'?'Machine':d.id==='pager'?'Pages':'Calls',Co.waiting(state).length),tab('invites','Invites',fresh),tab('contacts','Contacts'),tab('news','News',Press.unread(state)),tab('feed',Feed.platform(state).tab,Math.min(9,Feed.unseen(state)))),
    ...[].concat(body).filter(Boolean));
}
// The public feed, as this year shows it: a bulletin board, the magazines, the forums or The Wave.
function hubFeed(){
  const p=Feed.platform(state),f=Feed.ensure(state),all=Feed.items(state),list=p.full&&feedTab==='following'?Feed.following(state,all):all;
  if(Feed.unseen(state))queueMicrotask(()=>{Feed.markSeen(state);save();});
  const run=fn=>()=>{try{fn();save();render();}catch(e){toast(e.message);}};
  const left=Feed.POSTS_PER_MONTH-Feed.postsThisMonth(state);
  const compose=!p.posting?null:!left?el('p',{class:'feed-compose-note muted',text:`You've posted twice this month. More would get ignored; post again next month.`}):el('div',{class:'feed-compose'},el('small',{class:'feed-compose-note',text:`Posting is free and takes no action. ${left} of ${Feed.POSTS_PER_MONTH} posts left this month.`}),
    el('div',{class:'iv-actions'},...Object.entries(Feed.POSTS).map(([id,x])=>{const k=Feed.repeatFactor(state,id),why=Feed.postBlocked(state,id);
      if(why&&/Two posts/.test(why))return null;
      return choice(x.label,`${x.detail}${k<1&&!why?` Worth ${Math.round(k*100)}% now: you posted this lately.`:''}`,why,run(()=>{const r=Feed.post(state,id);toast(`Posted. +${fmt(r.gain.followers)} followers${r.extra?.viral?'. It took off.':''}`);}),'small');})));
  return [el('header',{class:`feed-head ${p.id}`},el('div',{},el('strong',{text:p.name}),el('p',{class:'muted',text:p.about})),
      f.followers!=null?el('div',{class:'feed-followers'},el('b',{text:fmt(f.followers)}),el('small',{text:'followers'})):null),
    compose,
    p.full?el('div',{class:'feed-tabs'},...[['all','For you'],['following','Following']].map(([id,label])=>el('button',{type:'button',class:`hub-tab${feedTab===id?' on':''}`,'aria-pressed':String(feedTab===id),text:label,onclick:()=>{feedTab=id;renderPanel();}}))):null,
    list.length?el('ul',{class:`feed-list ${p.id}`},...list.map(i=>feedItem(i,p))):el('p',{class:'muted hub-empty',text:p.posting?'Nothing yet. Put something out.':'Nobody is talking about you yet. Put a record out.'})];
}
// ---------- the computer: the desktop and the browser (web.js) ----------
// The retro PC and the PC with a modem open on a desktop; the Internet icon opens the browser. Laptops open the browser.
// The tabs and their history live here, not in the save; bookmarks are saved (web.js).
let web={tabs:[{hist:['home'],i:0}],cur:0,desk:true};
const webTab=()=>web.tabs[web.cur];
const webUrl=()=>{const t=webTab();return t.hist[t.i];};
function webGo(url){if(!url)return;const t=webTab();t.hist=t.hist.slice(0,t.i+1);t.hist.push(url);t.i++;if(t.hist.length>30){t.hist.shift();t.i--;}web.desk=false;renderPanel();$('panel').querySelector('.b-page')?.scrollTo?.(0,0);}
function webStep(d){const t=webTab();t.i=Math.max(0,Math.min(t.hist.length-1,t.i+d));renderPanel();}
function webNewTab(){if(web.tabs.length>=Web.MAX_TABS)return;web.tabs.push({hist:['home'],i:0});web.cur=web.tabs.length-1;renderPanel();}
function webCloseTab(i){if(web.tabs.length<2)return;web.tabs.splice(i,1);web.cur=Math.min(web.cur,web.tabs.length-1);renderPanel();}
function webPanel(){
  const comp=Tech.computer(state);
  if(!comp)return el('p',{class:'muted',text:'No computer yet. The electronics store sells one.'});
  const desk=!comp.id.startsWith('laptop');
  if(desk&&web.desk)return desktop(comp);
  return browser(desk);
}
// The retro desktop: a few icons, and the Internet once there's a modem.
function desktop(comp){
  const online=Tech.onlineComputer(state);
  const icon=(id,label,fn,why=null)=>el('button',{type:'button',class:`desk-icon${why?' off':''}`,title:why??label,'aria-disabled':why?'true':null,onclick:()=>why?toast(why):fn()},
    el('img',{src:`assets/ui/desktop/${id}.webp`,alt:'','aria-hidden':'true'}),el('span',{text:label}));
  return el('div',{class:'desktop'},
    el('div',{class:'desk-icons'},
      icon('computer','My Computer',()=>toast(`${comp.label}. ${online?'It has a modem.':'No modem: it doesn\'t go online.'}`)),
      icon('music','My Music',()=>{laptopTab='music';renderPanel();}),
      icon('internet','Internet',()=>{web.desk=false;renderPanel();},online?null:'No modem. A computer with a modem goes online (electronics store, from 1996).'),
      icon('calendar','Calendar',()=>sub('calendar')),
      icon('contacts','Address Book',()=>{hubTab='contacts';hubThread=null;sub('phone');}),
      icon('trash','Recycle Bin',()=>toast('Empty.'))),
    el('div',{class:'desk-bar'},el('span',{class:'desk-start',text:'Start'}),el('span',{class:'desk-clock',text:C.dateLabel(state)})));
}
function browser(desk){
  if(!web.dialed&&E.year(state)<2004){web.dialed=true;Snd.play('dialup');}   // the modem, once each time you sit down
  const y=E.year(state),f=Web.frame(y),url=webUrl(),pg=Web.page(state,url),t=webTab(),tabs=y>=Web.TABS_FROM;
  const pageOf=i=>Web.page(state,web.tabs[i].hist[web.tabs[i].i]).title;
  const nav=(cls,label,fn,off)=>el('button',{type:'button',class:`b-nav ${cls}`,'aria-label':label,title:label,disabled:off,onclick:fn});
  const marks=Web.bookmarks(state),on=Web.bookmarked(state,url),root=url.startsWith('news/')||url.startsWith('article/')?null:url.split('/')[0];
  const markable=pg.site&&Web.sites(state).some(s=>s.id===pg.site.id);
  return el('div',{class:`browser b-${f}`},
    el('div',{class:'b-chrome'},
      el('img',{class:'b-left',src:`assets/browser/${f}-left.webp`,alt:''}),el('span',{class:'b-mid',style:{backgroundImage:`url("assets/browser/${f}-mid.webp")`}}),el('img',{class:'b-right',src:`assets/browser/${f}-right.webp`,alt:''}),
      f==='grey'?el('span',{class:'b-title',text:`${pg.title} - Web Browser`}):null,
      tabs?el('div',{class:'b-tabs',role:'tablist'},...web.tabs.map((x,i)=>el('button',{type:'button',role:'tab',class:`b-tab${i===web.cur?' on':''}`,'aria-selected':String(i===web.cur),onclick:()=>{web.cur=i;renderPanel();}},
          el('span',{text:pageOf(i)}),web.tabs.length>1?el('b',{class:'b-tab-x','aria-label':'Close tab',role:'button',onclick:e=>{e.stopPropagation();webCloseTab(i);}},'×'):null)),
        web.tabs.length<Web.MAX_TABS?el('button',{type:'button',class:'b-tab-new','aria-label':'New tab',title:'New tab',text:'+',onclick:webNewTab}):null):null,
      nav('back','Back',()=>webStep(-1),t.i===0),nav('fwd','Forward',()=>webStep(1),t.i>=t.hist.length-1),nav('home','Home',()=>webGo('home'),false),
      el('span',{class:'b-address',text:Web.address(state,url)})),
    el('nav',{class:'b-marks','aria-label':'Bookmarks'},
      desk?el('button',{type:'button',class:'b-mark',text:'⌂ Desktop',onclick:()=>{web.desk=true;renderPanel();}}):null,
      ...marks.map(id=>{const s=Web.sites(state).find(x=>x.id===id);return s?el('button',{type:'button',class:`b-mark${url===id?' on':''}`,text:s.name,onclick:()=>webGo(id)}):null;}),
      markable?el('button',{type:'button',class:`b-star${Web.bookmarked(state,pg.site.id)?' on':''}`,'aria-label':'Bookmark this site',title:'Bookmark this site',text:Web.bookmarked(state,pg.site.id)?'★':'☆',onclick:()=>{Web.bookmark(state,pg.site.id);save();renderPanel();}}):null),
    el('div',{class:`b-page site-${(pg.site?.id??'none').replace('/','-')}`},...pg.blocks.map(webBlock)),
    el('div',{class:'b-status',text:'Done'}));
}
function webBlock(b){
  if(b.h)return el('h3',{class:'b-h',text:b.h});
  if(b.p)return el('p',{class:'b-p',text:b.p});
  if(b.img&&b.cover)return el('img',{class:'b-cover',src:b.img,alt:''});
  if(b.img)return face(b.img,'neutral','b-face');
  if(b.board)return el('ol',{class:'chart-list board'},...b.board.map(chartRow));
  if(b.rows)return el('dl',{class:'b-rows'},...b.rows.map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:typeof v==='number'?fmt(v):String(v)}))));
  if(b.links)return el('ul',{class:'b-links'},...b.links.map(l=>el('li',{},
    l.url?el('button',{type:'button',class:'b-link',text:l.label,onclick:()=>webGo(l.url)}):el('span',{text:l.label}),
    l.sub||l.month!=null?el('small',{text:[l.sub,l.month!=null?monthName(l.month):null].filter(Boolean).join(' · ')}):null)));
  if(b.story){const s=b.story;return el('article',{class:`b-story tone-${s.tone}`},el('small',{text:`${s.outletName} · ${s.form} · ${monthName(s.due)}`}),
    s.face?el('div',{class:'b-byline'},face(s.face.portraits,'neutral','message-face'),el('span',{text:`${s.face.name}, ${s.face.role}`})):null,
    el('h3',{text:s.headline}),el('p',{text:s.body}));}
  if(b.feed){const p=Feed.platform(state);return el('ul',{class:`feed-list ${p.id}`},...b.feed.map(i=>feedItem(i,p)));}
  if(b.chart){const max=Math.max(1,...b.chart.map(x=>x.value));return el('div',{class:'b-chart',role:'img','aria-label':'Fans by month'},...b.chart.map(x=>el('span',{title:`${monthName(x.month)}: ${fmt(x.value)}`},el('i',{style:{height:`${Math.max(2,x.value/max*100)}%`}}),el('small',{text:monthName(x.month).split(' ')[0]}))));}
  return null;
}
// ---------- print (print.js): the magazine, the newspaper and the stack ----------
// magTab: the issue, the paper, the stack or your press. magMonth: the issue open (null for the latest). magOpen: past the cover.
let magTab='issue',magMonth=null,magOpen=false;
function magazinesPanel(){
  const o=A.objects(state).find(x=>x.id==='magazines'),list=Print.issues(state),i=magMonth!=null?Print.issue(state,magMonth):list[0];
  if(Print.unseen(state)&&(magTab==='issue'||magTab==='paper'))queueMicrotask(()=>{Print.markSeen(state);save();render();});
  const tab=(id,label)=>el('button',{type:'button',role:'tab','aria-selected':String(magTab===id),text:label,onclick:()=>{if(magTab!==id)Snd.play('page');magTab=id;if(id!=='issue')magOpen=false;renderPanel();}});
  const tabs=el('div',{class:'tabs',role:'tablist'},tab('issue',Print.MAGAZINE),tab('paper',Print.PAPER),tab('stack',`Back issues${list.length?` (${list.length})`:''}`),tab('press','Your press'));
  const none=el('p',{class:'muted',text:'The first issue comes out when this month ends. Everything that happens this month goes in it.'});
  const body=magTab==='press'?LAPTOP.press():magTab==='stack'?magStack(list):!i?none:magTab==='paper'?newspaper(i):magOpen?magInside(i):magCover(i,true);
  return frame('Magazines',`${o.verb}. ${i?`${Print.MAGAZINE}, issue ${i.no} (${monthName(i.month)}).`:''} Reading costs nothing.`,tabs,body);
}
function magCover(i,big=false){
  const c=i.cover;
  const art=c.portraits?face(c.portraits,'pleased','mag-star'):el('img',{class:'mag-picture',src:`assets/print/event-${c.picture}.webp`,alt:''});
  return el('button',{type:'button',class:`mag-cover cover-${c.style}${big?' big':''}`,'aria-label':`${Print.MAGAZINE}, ${monthName(i.month)}: ${c.headline}. Open the issue.`,onclick:()=>{magMonth=i.month;magTab='issue';magOpen=true;Snd.play('page');renderPanel();}},
    el('img',{class:'mag-frame',src:`assets/print/cover-${c.style}.webp`,alt:''}),
    el('span',{class:'mag-top'},el('b',{text:Print.MAGAZINE.toUpperCase()}),el('small',{text:`${monthName(i.month).toUpperCase()} · No. ${i.no}`})),
    el('span',{class:'mag-art'},art),
    el('span',{class:'mag-bottom'},el('strong',{text:c.headline}),c.sub?el('small',{text:c.sub}):null));
}
function magInside(i){
  return el('div',{class:'mag-inside'},
    el('button',{type:'button',class:'link-button',text:'← The cover',onclick:()=>{magOpen=false;Snd.play('page');renderPanel();}}),
    el('h3',{class:'phone-h',text:'IN THIS ISSUE'}),
    i.contents.length?el('ol',{class:'mag-contents'},...i.contents.map(p=>el('li',{class:`mag-piece k-${p.kind}`},
      el('img',{src:`assets/print/event-${p.picture}.webp`,alt:'',loading:'lazy'}),
      el('div',{},el('small',{text:{story:Print.MAGAZINE,brief:`In brief · ${p.outlet}`,review:'Album review',roundup:'Releases',event:'Coverage',city:'Around the city'}[p.kind]??''}),
        el('strong',{text:p.title}),p.score!=null?el('span',{class:'mag-score',text:`${p.score}/100`}):null,el('p',{text:p.body}))))):el('p',{class:'muted',text:'A thin issue. Give them something to write about.'}),
    printedChart(i.chart));
}
function printedChart(ch){
  const arrow={up:'▲',down:'▼',same:'–',new:'NEW'};
  return el('div',{class:`chart-sheet sheet-${ch.sheet}`,role:'table','aria-label':ch.title},
    el('img',{src:`assets/print/chart-${ch.sheet}.webp`,alt:''}),
    el('span',{class:'cs-title',text:ch.title.toUpperCase()}),
    el('span',{class:'cs-row cs-head',role:'row'},...['#','Artist','Fans','Move'].map(t=>el('span',{role:'columnheader',text:t}))),
    ...ch.rows.map((r,k)=>el('span',{class:`cs-row${r.you?' you':''}`,role:'row',style:{top:`${37.7+k*6.75}%`}},el('span',{text:String(r.rank)}),el('span',{text:r.name}),el('span',{text:r.fansText}),el('span',{class:`mv-${r.move}`,text:arrow[r.move]}))));
}
function newspaper(i){
  const p=i.paper;
  return el('div',{class:'paper-wrap'},el('div',{class:'paper'},
    el('img',{src:'assets/print/newspaper.webp',alt:''}),
    el('span',{class:'np-mast'},el('b',{text:p.name.toUpperCase()})),
    el('span',{class:'np-sub'},el('span',{text:monthName(i.month)}),el('b',{text:'MUSIC'}),el('span',{text:`${E.year(state)-i.year?`${E.year(state)-i.year} year${E.year(state)-i.year>1?'s':''} ago`:'Late edition'}`})),
    el('span',{class:'np-lead'},el('strong',{text:p.lead.title}),el('span',{text:p.lead.body})),
    ...p.cols.map((c,k)=>el('span',{class:`np-col c${k}`},el('strong',{text:c.title}),el('span',{text:c.body})))));
}
function magStack(list){
  if(!list.length)return el('p',{class:'muted',text:'No back issues yet.'});
  return el('div',{class:'mag-stack'},...list.map(i=>magCover(i)));
}
function feedItem(i,p){
  const a=i.author,s=i.stats;
  const avatar=a.portraits?face(a.portraits,i.tone==='down'?'skeptical':'neutral','feed-face'):el('span',{class:`feed-face initial ${a.kind}`,text:(a.name.replace(/^@/,'')[0]??'?').toUpperCase()});
  const counts=!s?null:s.replies!=null?el('small',{class:'feed-counts',text:`${s.replies} ${s.replies===1?'reply':'replies'}`})
    :el('small',{class:'feed-counts',text:[`♥ ${fmt(s.likes)}`,s.reposts!=null?`⟲ ${fmt(s.reposts)}`:null,`${fmt(s.comments)} comments`].filter(Boolean).join('   ')});
  return el('li',{class:`feed-item k-${i.kind}${i.mine?' mine':''}`},avatar,
    el('div',{class:'feed-main'},
      el('div',{class:'feed-by'},el('strong',{text:a.name}),a.handle&&a.handle!==a.name?el('span',{text:a.handle}):null,el('small',{text:monthName(i.month)})),
      el('p',{text:i.text}),i.body&&!p.posting?el('small',{class:'feed-body',text:i.body}):null,
      i.extra?.quote?el('q',{text:i.extra.quote}):null,i.extra?.song?el('small',{class:'feed-body',text:`A snippet of "${i.extra.song}".`}):null,
      i.clip?el('span',{class:'feed-clip',text:'▶ clip'}):null,counts));
}
// Everyone who has written, newest and unread first.
function hubThreads(list,d){
  if(!list.length)return el('p',{class:'muted hub-empty',text:d.id==='landline'?'No messages on the machine.':'Nobody has written yet.'});
  return el('ul',{class:'hub-threads'},...list.map(t=>el('li',{},el('button',{type:'button',class:`hub-thread${t.unread?' unread':''}`,onclick:()=>{hubThread=t.id;Box.read(state,t.id);save();renderPanel();queueMicrotask(badge);}},
    t.portraits?face(t.portraits,t.expression??'neutral','message-face'):el('span',{class:'message-face feed-face initial','aria-hidden':'true',text:t.name[0]}),
    el('span',{class:'hub-thread-text'},el('strong',{text:t.name}),el('small',{text:t.latest.text})),
    el('span',{class:'hub-thread-meta'},el('em',{text:t.latest.via}),el('small',{text:monthName(t.latest.month)}),t.unread?el('b',{text:String(t.unread)}):null)))));
}
// One conversation: the messages, how each arrived, and what you can say back.
function hubConversation(id){
  const t=Box.thread(state,id);if(!t){hubThread=null;return hubThreads(Box.threads(state),Box.device(state));}
  const j=id===N.MANAGER.id?N.managerCard(state):null;
  return [el('button',{type:'button',class:'link-button hub-back',text:'‹ All messages',onclick:()=>{hubThread=null;renderPanel();}}),
    el('header',{class:'hub-convo-head'},t.portraits?face(t.portraits,t.expression??'pleased','message-face'):null,el('div',{},el('strong',{text:t.name}),el('span',{text:t.role??''}))),
    (()=>{const ev=Pol.pending(state);return ev&&ev.thread===id?el('figure',{class:'biz-scene-wrap'},el('img',{class:'biz-scene',src:Biz.scene(ev.id),alt:''}),el('figcaption',{text:ev.title})):null;})(),
    el('ol',{class:'hub-bubbles'},...t.messages.slice(0,8).reverse().map(m=>el('li',{class:'bubble'},el('small',{text:`${m.via} · ${monthName(m.month)}`}),el('p',{text:m.text}),m.ref?.reply?el('p',{class:'you-said',text:Replies.REPLIES[m.ref.reply]?.did??''}):null))),
    ...Replies.owed(state,id).map(p=>el('p',{class:'owed',text:`You promised to ${p.what}. ${p.left?`${p.left} ${p.left===1?'month':'months'} left.`:'This is the last month.'}`})),
    j?.offer?el('ul',{class:'news-list'},...j.perks.map(p=>el('li',{class:'up',text:p}))):null,
    j?.hired?el('p',{class:'muted',text:`Managing you since ${monthName(j.since)}. Paid ${money(j.earned)} so far.`}):null,
    hubReplies(id)];
}
function hubReplies(id){
  const r=Box.replies(state,id);if(!r.length)return null;
  const run=fn=>()=>{try{fn();save();render();}catch(e){toast(e.message);}};
  const go={'kade-yes':()=>R.answerKade(state,true),'kade-no':()=>R.answerKade(state,false),hire:()=>N.hire(state),decline:()=>N.decline(state),fire:()=>N.fire(state),
    reach:()=>R.reachOut(state,id),labels:()=>{panelBack.push(panel);panel='labels';},rivals:()=>{panelBack.push(panel);panel='rivals';},deal:()=>{hubTab='news';},meeting:()=>enterMeeting(),
    sponsors:()=>openMerch('sponsors'),'brand-no':()=>Spon.pass(state,id.slice(6)),image:()=>{panelBack.push(panel);panel='laptop';laptopTab='press';}};
  // What you say back to them (replies.js).
  for(const x of r)if(x.id.startsWith('say:'))go[x.id]=()=>{const [,n,what]=x.id.split(':');Replies.reply(state,+n,what);};
  // An industry event's choices (politics.js).
  for(const x of r)if(x.id.startsWith('event:'))go[x.id]=()=>{const res=Pol.choose(state,x.id.slice(6));toast(res.won===null?res.note:`${res.won?'Landed':'Missed'}. ${res.note}`);};
  return el('div',{class:'iv-actions hub-replies'},...r.map((x,i)=>choice(x.label,x.detail,x.blocked??null,x.confirm?()=>{if(confirm(x.confirm))run(go[x.id])();}:run(go[x.id]),i===0&&!x.blocked?'hot small':'small')));
}
// What an invite says, by who sent it.
function inviteText(x){
  if(x.kind==='gig')return !state.stats.shows?`Heard you've been writing. We've got an open slot this month if you want to try your bars on a real crowd. Expect around ${C.expectedCrowd(state)} people. Pays cash at the door.`
    :`Slot's open again this month. Around ${C.expectedCrowd(state)} people should come through. Same deal: cash at the door.`;
  const o=I.outlet(x.from),h=I.HOSTS[x.host];
  return {corner:`${h.name} here, from ${o.station}. The city's been asking about you. Come sit down with me on The Corner.`,
    offrecord:`Yo, we want you on ${I.outletType(state,o)==='Underground radio show'?'the show':'Off the Record'}. No script, no PR, just talk. Pull up.`,
    drop:`Danny Vance, ${o.station}. That new one's getting calls, and people have OPINIONS about you. Come through The Drop and let's talk about it.`,
    spill:'Tasha from Spill Session. Everybody has questions about you, babe. Come answer them.',
    pulse:'Dana Ruiz, Pulse 104 Mornings. We\'d love to have you on the national show.'}[o.id];
}
function hubInvites(inv){
  const offers=Book.openOffers(state);
  const book=offers.length?[el('h3',{class:'phone-h',text:'Booking offers'}),...offers.map(offerCard)]:[];
  if(!inv.length)return [...book,el('p',{class:'muted hub-empty',text:'No other invites right now.'})];
  return [...book,...inv.map(x=>{
    const gig=x.kind==='gig',o=gig?null:I.outlet(x.from),h=gig?null:I.HOSTS[x.host];
    const why=gig?C.blocked(state,'perform'):x.blocked||C.blocked(state,'interview');
    const status=x.used?'Booked':x.expired?'Expired':x.weeksLeft<=0?'Ends this week':x.weeksLeft===1?'Ends next week':`Open for ${x.weeksLeft+1} more weeks`;
    return el('article',{class:`message from-npc invite${x.used||x.expired?' spent':''}`},
      el('header',{},gig?null:face(h.portraits,'neutral','message-face'),el('strong',{text:gig?'The Underground':`${h.name} · ${o.name}`}),el('span',{text:`${x.via} · ${status}`})),
      el('p',{text:inviteText(x)}),
      x.short&&!x.used&&!x.expired?el('p',{class:'muted',text:`They had trouble reaching you, so it's only open ${Tech.BEHIND_WEEKS} weeks. A newer phone fixes that.`}):null,
      x.used||x.expired?null:gig?choice('Book the show',why||cost('perform'),why,perform,'hot')
        :choice('Book the interview',why||cost('interview'),why,()=>bookInterview(o.id),'hot'),
      x.used||x.expired?null:planIt(`invite:${x.id}`),
      gig?null:el('button',{type:'button',class:'link-button',text:'See every show',onclick:()=>sub('media')}));
  })];
}
// Put it on the week's plan for later, which also tells them you're coming.
function planIt(key){
  const x=Plan.suggestions(state,{all:true}).find(y=>y.id===key);if(!x)return null;
  if(Plan.ensure(state).queue.some(q=>q.key===key))return el('p',{class:'muted',text:'On your plan.'});
  return choice('Plan it for later','Goes on your week. They\'ll expect you.',null,()=>{try{Plan.add(state,x);}catch(e){toast(e.message);return;}save();render();},'small');
}
// Everyone in your phone, and where you stand with them.
// Calls and pages, newest first; and what's waiting on the machine, in voicemail or on the pager.
function hubHistory(){
  const list=Co.history(state),wait=Co.waiting(state),missed=wait.filter(x=>x.status==='missed'),pages=Co.pages(state);
  const machine=Co.missedTo(state)==='machine';
  const icon=x=>el('img',{class:'hub-kind',src:`assets/ui/kinds/${x.status==='answered'?'incoming':x.status==='paged'?'page':x.to==='machine'?'voicemail':'missed'}.webp`,alt:'','aria-hidden':'true'});
  const callBack=x=>()=>{Co.callBack(state,x.id);callOpen=x.id;save();closePanel();render();badge();};
  const top=machine
    ?el('div',{class:'hub-machine'},el('img',{src:`assets/phone/machine-${missed.length?'new':'idle'}.webp`,alt:missed.length?'The answering machine, its light blinking':'The answering machine'}),
      el('div',{},el('strong',{text:missed.length?`${missed.length} new message${missed.length===1?'':'s'} on the machine`:'No new messages'}),
        missed.length?choice('Play messages','Listening is free.',null,()=>{const heard=Co.play(state);machineHeard=heard.map(x=>x.id);save();renderPanel();badge();},'small'):el('small',{class:'muted',text:'Calls you miss at home land here.'})))
    :missed.length?el('div',{class:'hub-machine voicemail'},el('img',{src:'assets/ui/kinds/voicemail.webp',alt:''}),
      el('div',{},el('strong',{text:`${missed.length} voicemail${missed.length===1?'':'s'}`}),choice('Listen','Free.',null,()=>{const heard=Co.play(state);machineHeard=heard.map(x=>x.id);save();renderPanel();badge();},'small'))):null;
  const heard=machineHeard.length?el('ol',{class:'hub-heard'},...machineHeard.map(id=>list.find(x=>x.id===id)).filter(Boolean).map(x=>el('li',{},el('strong',{text:x.name}),el('q',{text:x.text})))):null;
  return [top,heard,
    pages.length?el('p',{class:'hub-pager-note',text:`${pages.length} number${pages.length===1?'':'s'} on your pager to call back.`}):null,
    list.length?el('ul',{class:'hub-history'},...list.map(x=>el('li',{class:x.heard?null:'unheard'},icon(x),
      el('span',{class:'hub-thread-text'},el('strong',{text:x.name}),el('small',{text:`${x.line} · ${monthName(x.month)}`})),
      x.status!=='answered'?el('button',{type:'button',class:'ghost-button small',text:'Call back',onclick:callBack(x)}):null)))
      :el('p',{class:'muted hub-empty',text:'No calls yet. When someone rings, you can answer or let it go.'})];
}
let machineHeard=[];
function hubContacts(){
  const list=Co.contacts(state),groups=[...new Set(list.map(c=>c.group))],talked=new Set(Box.threads(state).map(t=>t.id));
  return [networkLink(),...groups.map(g=>el('section',{class:'hub-contacts'},el('h3',{class:'phone-h',text:g.toUpperCase()}),
    el('ul',{},...list.filter(c=>c.group===g).map(c=>el('li',{},
      el('button',{type:'button',class:'hub-contact',disabled:!talked.has(c.id),title:talked.has(c.id)?'Open the conversation':'No messages yet',onclick:()=>{hubTab='messages';hubThread=c.id;Box.read(state,c.id);save();renderPanel();queueMicrotask(badge);}},
        face(c.portraits,c.expression??'neutral','message-face'),
        el('span',{class:'hub-thread-text'},el('strong',{text:c.name}),el('small',{text:c.last!=null?`${c.role} · last in touch ${c.last===state.month?'this month':monthName(c.last)}`:c.role})),
        el('span',{class:'hub-standing'},c.n==null?null:el('span',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${c.n}%`}})),el('em',{text:c.n==null?c.word:`${c.n} · ${c.word}`}))))))))];
}
// Your leverage (17G): a word, never the number, and what's behind it.
function leverageBlock(){
  const v=Lev.view(state);
  return el('section',{class:'leverage-block'},
    el('div',{},el('img',{class:'power-icon',src:Biz.leverageIcon(state),alt:'','aria-hidden':'true'}),el('span',{class:'eyebrow',text:'LEVERAGE'}),el('strong',{class:'leverage-word',text:v.word})),
    el('p',{},v.strong.length?el('span',{text:`Working for you: ${v.strong.join(', ')}. `}):null,v.weak.length?el('span',{class:'muted',text:`Holding you back: ${v.weak.join(', ')}.`}):null),
    el('p',{class:'muted small',text:'It sets the tone in every negotiation and label meeting, against the other side\'s pull.'}));
}
// What the business says about you (17H): a word, a picture, and who says what.
function reputationBlock(){
  const r=Biz.reputation(state);
  return el('section',{class:'leverage-block reputation-block'},
    el('div',{},el('img',{class:'power-icon',src:r.icon,alt:'','aria-hidden':'true'}),el('span',{class:'eyebrow',text:'REPUTATION'}),el('strong',{class:'leverage-word',text:r.word})),
    el('p',{text:r.line}),
    r.says.length?el('ul',{class:'rep-says'},...r.says.map(x=>el('li',{},relIcon(x.icon),el('span',{text:x.text})))):null);
}
// ---------- the industry network (section 17C, 17H) ----------
function networkLink(){
  const n=Ind.known(state).length;
  return el('button',{type:'button',class:'network-link',onclick:()=>sub('network')},
    el('img',{src:'assets/ui/rel/network.webp',alt:'','aria-hidden':'true'}),
    el('span',{},el('strong',{text:'Industry network'}),el('small',{text:n?`${n} ${n===1?'person':'people'} in the business know you`:'Nobody in the business knows you yet'})));
}
const relIcon=(name,cls='rel-icon')=>el('img',{class:cls,src:`assets/ui/rel/${name}.webp`,alt:'','aria-hidden':'true'});
function newsSpeed(){const y=E.year(state);return y<2004?'Word gets around when the month\'s magazines come out.':y<2012?'Word gets around within the week.':'Word gets around in days.';}
function tieRow(t){
  const k=Net.KINDS[t.kind],n=Net.node(t.to);
  return el('li',{},relIcon(k.icon,'tie-icon'),el('span',{text:`${k.word} `}),el('strong',{text:n.short??n.name}));
}
function networkPerson(p){
  const st=Ind.standing(state,p.id),seen=Ind.seen(state,p.id),ties=Net.visible(state,p.id);
  const expr=st.warmth>=50?'pleased':st.warmth<18&&st.word!=='Just met'?'skeptical':'neutral';
  return el('article',{class:'net-card'},
    p.portraitPending?el('img',{class:'net-face',src:p.portraits,alt:''}):face(p.portraits,expr,'net-face'),
    el('div',{class:'net-body'},
      el('header',{},el('img',{class:'kind-icon',src:Biz.kindIcon(state,p.id),alt:'','aria-hidden':'true'}),el('strong',{text:p.name}),el('small',{text:Ind.roleOf(state,p.id)}),el('em',{class:'net-standing',text:st.label})),
      el('ul',{class:'net-values'},...Ind.describe(state,p.id).map(v=>el('li',{title:v.name},relIcon(v.icon),el('span',{text:v.word})))),
      ties.length?el('ul',{class:'net-ties','aria-label':'Known ties'},...ties.map(tieRow)):null,
      el('div',{class:'net-seen'},el('h4',{text:'What you\'ve seen'}),
        seen.length?el('ul',{},...seen.slice(0,4).map(x=>el('li',{},el('span',{text:monthName(x.month)}),document.createTextNode(x.text)))):el('p',{class:'muted',text:'Nothing yet. You learn people from what they do.'}))));
}
function networkLabel(o){
  const head=Ind.person(Ind.head(o.id,state)),met=Ind.ensure(state).known.includes(head.id),owner=state.moves?.owners?.[o.id];
  const artists=[...Net.around(state,`label:${o.id}`).filter(t=>t.kind==='signed-to').map(t=>Net.node(t.to).name),...(L.label(o.id).house??[])];
  if(state.deal?.label===o.id)artists.unshift('You');
  const staff=Ind.PEOPLE.filter(p=>Ind.orgOf(state,p.id)===o.id&&p.id!==head.id&&Ind.ensure(state).known.includes(p.id));
  return el('article',{class:'net-label'},
    o.logo?el('img',{class:'net-logo',src:o.logo,alt:''}):el('span',{class:'net-logo blank',text:o.short}),
    el('div',{},el('strong',{},el('img',{class:'kind-icon',src:Biz.labelIcon(o.id),alt:'','aria-hidden':'true'}),document.createTextNode(o.name),
        ...Biz.labelMarks(state,o.id).map(m=>el('img',{class:'mark-icon',src:m.icon,alt:m.text,title:m.text}))),
      owner?el('p',{class:'muted',text:`Owned by ${L.label(owner).name}`}):null,
      el('p',{},el('span',{class:'muted',text:'Runs it: '}),document.createTextNode(`${head.name}${met?` · ${Ind.standing(state,head.id).label}`:' · you haven\'t met'}`)),
      staff.length?el('p',{},el('span',{class:'muted',text:'Staff you know: '}),document.createTextNode(staff.map(p=>`${p.short} (${Ind.roleOf(state,p.id).split(' · ')[0]})`).join(', '))):null,
      el('p',{},el('span',{class:'muted',text:'Roster: '}),document.createTextNode(artists.length?artists.join(', '):'Nobody signed right now')),
      ...Biz.labelMoves(state,o.id).map(h=>el('p',{class:'net-move'},el('span',{class:'muted',text:`${monthName(h.month)}: `}),document.createTextNode(h.text)))));
}
// Who's on each side of a rivalry, as far as you know: their known allies, friends and partners.
function backers(t){
  const with_=id=>Net.visible(state,id).filter(v=>['ally','friend','works-with','owes'].includes(v.kind)&&v.to!==t.a&&v.to!==t.b&&!v.to.startsWith('label:')).map(v=>Net.node(v.to)?.short).filter(Boolean);
  const a=with_(t.a),b=with_(t.b);if(!a.length&&!b.length)return null;
  return el('small',{class:'net-sides'},a.length?`With ${Net.node(t.a).short}: ${a.join(', ')}. `:'',b.length?`With ${Net.node(t.b).short}: ${b.join(', ')}.`:'');
}
function networkDisputes(){
  const list=Net.disputes(state),news=Net.recent(state).slice(0,8),fights=Moves.publicDisputes(state);
  const yours=state.rivals?Object.entries(state.rivals.rel).filter(([,r])=>r.status==='rival'&&r.intensity>=20).map(([id])=>R.rival(id)?.name).filter(Boolean):[];
  const side=id=>{const n=Net.node(id);return el('span',{class:'net-side'},n.portraits?face(n.portraits,'skeptical','net-mini'):null,el('strong',{text:n.short??n.name}));};
  return [el('h3',{class:'phone-h',text:'PUBLIC RIVALRIES'}),
    el('ul',{class:'net-disputes'},...list.map(t=>el('li',{},side(t.a),relIcon('conflict','tie-icon'),side(t.b),backers(t)))),
    ...(fights.length?[el('h3',{class:'phone-h',text:'ARTISTS AND THEIR LABELS'}),
      el('ul',{class:'net-disputes'},...fights.map(d=>el('li',{},side(`artist:${d.artist}`),relIcon('conflict','tie-icon'),side(`label:${d.label}`),el('small',{class:'muted',text:`over ${d.issue}`}))))]:[]),
    el('h3',{class:'phone-h',text:'YOURS'}),
    yours.length?el('p',{},document.createTextNode(`You're in it with ${yours.join(', ')}. `),el('button',{type:'button',class:'link-button',text:'Open the rivalries',onclick:()=>sub('rivals')})):el('p',{class:'muted',text:'No one is at war with you right now.'}),
    el('h3',{class:'phone-h',text:'INDUSTRY NEWS'}),
    news.length?el('ul',{class:'log'},...news.map(n=>el('li',{},el('span',{text:monthName(n.month)}),document.createTextNode(n.text)))):el('p',{class:'muted',text:'Quiet so far.'})];
}

// One story, in its outlet's frame for that year.
function pressStory(s){
  const o=Press.OUTLETS[s.outlet];
  return el('article',{class:`press-story tone-${s.tone}`},
    el('span',{class:'press-card','aria-hidden':'true',style:{backgroundPosition:`${(s.card%3)*50}% ${Math.floor(s.card/3)*100}%`}},o.face?face(o.face.portraits,s.tone==='down'?'skeptical':s.tone==='up'?'pleased':'neutral','press-face'):null),
    el('div',{},el('small',{text:`${o.name} · ${s.form} · ${monthName(s.due)}`}),el('strong',{text:s.headline}),el('p',{text:s.body})));
}
// The press, the deal, the rivalries, the city and your own news.
function hubNews(){
  const news=state.log.filter(e=>e.tone!=='month').slice(0,6);
  const press=Press.published(state).slice(0,6),coming=Press.waiting(state),months=Press.delay(state);
  if(Press.unread(state)){Press.markRead(state);queueMicrotask(()=>{save();badge();});}
  return [el('h3',{class:'phone-h',text:'IN THE PRESS'}),
    press.length?el('div',{class:'press-list'},...press.map(pressStory)):el('p',{class:'muted',text:'Nobody has written about you yet.'}),
    coming?el('p',{class:'muted',text:`${coming} more ${coming===1?'story is':'stories are'} on the way. ${months?`News takes about ${months} month${months===1?'':'s'} to reach print in ${E.year(state)}.`:'News travels the same day now.'}`}):null,
    dealCard(),rivalRow(),cityNews(),
    el('button',{type:'button',class:'link-button',text:'Open the labels',onclick:()=>sub('labels')}),
    el('h3',{class:'phone-h',text:'NOTIFICATIONS'}),
    el('ul',{class:'log'},...news.map(e=>el('li',{class:e.tone},el('span',{text:monthName(e.month)}),document.createTextNode(e.text))))];
}

// ---------- release day (release.js) ----------
// rp: the plan being put together for one song. rv: which reactions the reactions panel shows.
let rp=null,rv=null;
function openRelease(songId){
  const song=state.songs.find(s=>s.id===songId);if(!song)return;
  rp={songId,cover:Rel.covers(song)[0],when:'now',feature:null};sub('release');
}
// A cover, drawn in HTML: a palette and an icon, or a duotoned photo from the city with real type.
function coverArt(cover,title,cls=''){
  const p=Rel.palette(cover?.palette),[c0,c1,c2]=p.colors,artist=artistName(state.build);
  const tint=n=>{n.style.setProperty('--c0',c0);n.style.setProperty('--c1',c1);n.style.setProperty('--c2',c2);return n;};
  if(!cover)return tint(el('div',{class:`cover ${cls}`}));
  if(cover.kind==='commissioned')return tint(el('div',{class:`cover commissioned ${cover.layout} ${cls}`},
    el('span',{class:'cv-photo',style:{backgroundImage:`url("assets/backgrounds/${cover.scene}.webp")`}}),el('span',{class:'cv-tint'}),
    el('span',{class:'cv-text'},el('b',{text:title}),el('small',{text:artist}))));
  const i=cover.icon;
  return tint(el('div',{class:`cover generated ${cover.layout} ${cls}`},
    el('i',{class:'cv-icon',style:{backgroundPosition:`${(i%4)/3*100}% ${Math.floor(i/4)/3*100}%`}}),
    el('span',{class:'cv-text'},el('b',{text:title}),el('small',{text:artist}))));
}
function dropWarning(month){
  const d=Rel.drops(state,month),c=Rel.clash(state,month);
  if(!d.length)return el('span',{class:'rl-ok',text:'Nobody else is dropping.'});
  return el('span',{class:c.who.length?'rl-warn':'rl-ok',text:d.map(x=>`${x.name}${x.labelmate?' (labelmate)':''}, ${fmt(x.fans)} fans`).join(' · ')+` ${d.length===1?'is':'are'} dropping.`+
    (c.who.length?` About −${Math.round(100*(1-c.keep))}% new listeners.`:' Not big enough to bury you.')+(d.some(x=>x.labelmate)?' Your label will have to split the push.':'')});
}
function releasePanel(){
  const song=state.songs.find(s=>s.id===rp?.songId);if(!song||song.status!=='recorded'){rp=null;panel='laptop';return PANELS.laptop();}
  const diss=song.type==='diss',options=Rel.featureOptions(state,song),why=C.blocked(state,'release',song.id);
  const pick=cover=>{rp.cover=cover;renderPanel();};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const commission=Rel.commissioned(song),cc=Rel.commissionCost(state);
  const feat=options.find(o=>o.id===rp.feature),price=(rp.cover.kind==='commissioned'?cc:0)+(feat?.fee??0);
  const tile=(cover,label,sub,blocked=null)=>el('button',{type:'button',class:'rl-cover','aria-pressed':String(same(rp.cover,cover)),disabled:!!blocked,title:blocked??'',onclick:()=>pick(cover)},
    coverArt(cover,song.title),el('strong',{text:label}),el('span',{text:blocked??sub}));
  const next=monthName(state.month+1);
  const go=()=>{
    const plan={cover:rp.cover,feature:rp.feature};
    if(rp.when==='next'){act('release',()=>Rel.schedule(state,song.id,plan),()=>`OUT IN ${next.toUpperCase()}`,{card:()=>['scheduled',song.id]});rp=null;return;}
    releaseSong(song.id,plan);rp=null;
  };
  return frame(`Release "${song.title}"`,diss?'A diss goes out now, while it\'s hot. Pick the cover.':'Pick a cover, a date and a guest. Then put it out.',
    shared(state),
    el('section',{class:'rl-section'},el('h3',{class:'phone-h',text:'COVER ART'}),
      el('div',{class:'rl-covers'},...Rel.covers(song).map((c,i)=>tile(c,Rel.palette(c.palette).label,`Generated · free · +${Rel.GENERATED_HYPE} hype`)),
        tile(commission,'Commissioned',`${money(cc)} · +${Rel.COMMISSIONED_HYPE} hype`,cc>state.cash?`Costs ${money(cc)}`:null))),
    diss?null:el('section',{class:'rl-section'},el('h3',{class:'phone-h',text:'RELEASE DATE'}),
      el('div',{class:'rl-dates'},
        el('button',{type:'button',class:'rl-date','aria-pressed':String(rp.when==='now'),onclick:()=>{rp.when='now';renderPanel();}},el('strong',{text:`This month · ${C.dateLabel(state)}`}),el('span',{text:'Out today.'}),dropWarning(state.month)),
        el('button',{type:'button',class:'rl-date','aria-pressed':String(rp.when==='next'),onclick:()=>{rp.when='next';renderPanel();}},el('strong',{text:`Next month · ${next}`}),el('span',{text:`Announce it now: fans pre-save it, +${Math.round(Rel.PRESAVE*100)}% from fans on release.`}),dropWarning(state.month+1)),
        el('button',{type:'button',class:'rl-date',onclick:()=>openRollout('song',song.id,{cover:rp.cover,feature:rp.feature})},el('strong',{text:'Roll it out, or surprise them'}),el('span',{text:state.rollout?`"${state.rollout.title}" is rolling out now.`:'Build up to it over several weeks, or drop it with no warning.'}),el('span',{text:'Opens the rollout page.'})))),
    diss?null:el('section',{class:'rl-section'},el('h3',{class:'phone-h',text:'FEATURE'}),
      options.length?el('div',{class:'rl-features'},
        el('button',{type:'button',class:'rl-feature none','aria-pressed':String(!rp.feature),onclick:()=>{rp.feature=null;renderPanel();}},el('strong',{text:'Just you'}),el('span',{text:'No guest.'})),
        ...options.map(o=>el('button',{type:'button',class:'rl-feature','aria-pressed':String(rp.feature===o.id),disabled:!!o.blocked,title:o.blocked??'',onclick:()=>{rp.feature=o.id;renderPanel();}},
          face(o.portraits,o.blocked?'skeptical':'pleased','message-face'),el('div',{},el('strong',{text:o.name}),el('span',{text:o.blocked??`${fmt(o.fans)} fans · ${o.fee?money(o.fee):o.labelmate?'labelmate, free':'free'}`})))))
        :el('p',{class:'muted',text:'Nobody to call yet. Friends, labelmates and rivals who rate you (mutual respect 50+) can feature; nobody you\'re beefing with will.'})),
    el('section',{class:'rl-section'},el('h3',{class:'phone-h',text:'PROMOTION'}),
      campaignBlock(song)),
    el('div',{class:'rl-go'},coverArt(rp.cover,song.title,'small'),
      el('p',{text:`${C.songType(song).label} · quality ${song.quality}${feat?` · featuring ${feat.name}`:''}${price?` · ${money(price)} today`:''} · you keep ${Rights.splitFor(state,{...song,prep:{feature:rp.feature}})[0].share}% of the song`}),
      Rights.splitOf(state,song).length>1&&song.againOf==null?el('button',{type:'button',class:'link-button',text:'Settle the split first',onclick:()=>{rightsView.splits=true;openRights('songs');}}):null,
      choice(rp.when==='next'?`Announce for ${next}`:'Release it now',why||`${cost('release')}${price?` · ${money(price)}`:''}`,why||(price>state.cash?`You need ${money(price)}`:null),go,'hot')),
    el('button',{type:'button',class:'link-button',text:'Back to the laptop',onclick:()=>{rp=null;goTo('laptop');}}));
}
function reactionsPanel(){
  const album=rv?.album?state.albums?.[rv.album-1]:null,song=album?null:state.songs.find(s=>s.id===rv?.songId);
  const r=album?.reactions??song?.reactions;if(!r){rv=null;panel='laptop';return PANELS.laptop();}
  const title=album?.title??song.title,cover=album?.cover??song.cover;
  const streams=album?album.streams:song.monthlyStreams;
  return frame(album?`"${title}" · ${album.type&&album.type!=='studio'?projectType(album.type).label:'the album'}`:`"${title}"`,`Out ${monthName(album?.month??song.releasedMonth)} · ${fmt(streams)} ${V.term(state,'unit')} the first month${song?.feature?` · featuring ${song.feature.name}`:''}${song?.dropClash?` · dropped against ${song.dropClash.join(' and ')}`:''}`,
    el('div',{class:'rx'},
      el('div',{class:'rx-left'},coverArt(cover,title,'large'),album?.cohesion?cohesionBlock(album.cohesion,{open:false}):null,song?.dna?el('button',{type:'button',class:'link-button',text:'Song DNA',onclick:()=>showDna(song.id)}):null,
        el('article',{class:`rx-review ${r.review.band}`},el('header',{},el('strong',{text:r.review.outlet}),el('b',{text:r.review.score.toFixed(1)})),el('p',{text:r.review.text}))),
      el('div',{class:'rx-right'},
        el('h3',{class:'phone-h',text:(r.feedLabel??'The feed').toUpperCase()}),
        el('ul',{class:'rx-feed'},...r.feed.map(f=>el('li',{},el('strong',{text:f.handle}),el('p',{text:f.text}),f.likes==null?null:el('span',{text:`♥ ${fmt(f.likes)}`})))),
        song?.campaign?.channels?el('p',{class:'muted rx-campaign',text:`Campaign (${song.campaign.by==='you'?'yours':L.label(song.campaign.by)?.short??'the label'}): ${Camp.describe(song.campaign)}.${Camp.share(song)?` About ${fmt(Camp.share(song))} of the new listeners came from it.`:''}`}):null,
        r.voices.length?el('h3',{class:'phone-h',text:'THE INDUSTRY'}):null,
        ...r.voices.map(v=>el('article',{class:'message from-npc'},el('header',{},face(v.portraits,v.mood,'message-face'),el('strong',{text:`${v.who} · ${v.role}`})),el('p',{text:v.text}))))),
    nextUp(),
    el('button',{type:'button',class:'link-button',text:'Back to the laptop',onclick:()=>{rv=null;goTo('laptop');}}));
}
function showReactions(view){rv=view;sub('reactions');}
// Right after a release, the page about it also says what to do next.
function nextUp(){
  if(!rv?.fresh)return null;const x=rv.album?Flow.after(state,'project',rv.album):Flow.after(state,'released',rv.songId);
  return x?flowCard({...x,auto:false},{inline:true,onPick:p=>{if(p?.plan){try{Plan.add(state,p.plan);save();toast(`On your plan: ${p.plan.goal}.`);}catch(e){toast(e.message);}render();}if(p?.go)p.item?startItem(p.item):route(p.go);}}):null;
}

// Places on the city map, by position on the art. Only the Underground is open in this version.
// What each place on the map does (apartment.js says where it is).
const PLACE_DO={
  underground:{detail:()=>`${Live.tonight(state).label} · about ${C.expectedCrowd(state)} people`,go:()=>{venueRoom='outside';Live.visit(state);save();sub('venue');}},
  media:{detail:()=>{const n=I.OUTLETS.filter(o=>!I.outletBlocked(state,o.id)).length;return n?`Interviews · ${n} open`:'Interviews · none open';},go:()=>sub('media')},
  studio:{detail:()=>C.labelStudio(state)?'Your label books it':`Sessions · ${money(C.proSessionCost(state))} a song`,go:()=>sub('mic')},
  beats:{detail:()=>`Beats · ${B.unused(state).length} in your stash`,go:()=>openBeats({back:'exit'})},
  electronics:{detail:()=>{const n=Tech.unseen(state).length;return n?`Phones and computers · ${n} new`:'Phones and computers';},go:()=>sub('shop')},
  fashion:{detail:()=>Shops.orderReady(state)?'Your chain is ready':'Shops, barber and stylist',go:()=>openShops()},
  merch:{detail:()=>{const o=Spon.ensure(state).offers.length,n=Merch.ensure(state).lines.filter(l=>l.left).length;return o?`Merch · ${o} sponsor${o>1?'s':''} waiting`:n?`Merch · ${n} on sale`:'Merch and sponsors';},go:()=>openMerch(Spon.ensure(state).offers.length?'sponsors':'shop')},
  labels:{detail:()=>{const c=L.cards(state),n=c.filter(x=>x.stage!=='unknown').length,o=c.filter(x=>x.offer).length;return o?`Labels · ${o} offer${o>1?'s':''} waiting`:n?`Labels · ${n} watching`:'Labels · nobody watching yet';},go:()=>sub('labels')}
};
// How you take the stage with a set (show.js): play it all, play the opener, or simulate.
function showModePick(){
  const cur=Sh.mode(state);
  return el('div',{class:'show-mode-pick'},el('span',{class:'eyebrow',text:'HOW YOU PLAY IT'}),
    el('div',{class:'show-mode-row',role:'group','aria-label':'How you play the show'},...Object.entries(Sh.MODES).map(([id,m])=>el('button',{type:'button',class:`hub-tab${cur===id?' on':''}`,'aria-pressed':String(cur===id),title:m.blurb,
      onclick:()=>{Sh.setMode(state,id);save();renderPanel();}},document.createTextNode(m.label)))),
    el('small',{class:'muted',text:Sh.MODES[cur].blurb}));
}
// The last night played with a set, from finishShow.
function lastShowNote(){
  const l=Live.ensure(state).last;if(!l)return null;
  const ago=state.month-l.month,when=ago<=0?'This month':ago===1?'Last month':`${ago} months ago`;
  return el('small',{class:'muted show-last',text:`${when}: grade ${l.grade} at ${Live.venue(l.venue)?.name??l.where??'a show'}, crowd energy ${l.crowd}, ${l.songs} songs${l.encore?`, encore "${l.encore}"`:''}${l.simulated?' (simulated)':''}.`});
}
// One of the month's nights on the ticket office's board: the event art, who's in, what they want, the reward,
// and on this week's, the way in.
function nightCard(n,now,why){
  const done=Nights.played(state,n.week),past=n.week<(state.week??0);
  const special=now&&n.kind==='battle'&&Nights.battleRival(state)?`Your battle with ${R.rival(Nights.battleRival(state)).name} is on the bill.`
    :now&&n.kind==='industry'&&Nights.showcaseLabel(state)?`${L.label(Nights.showcaseLabel(state)).short} is holding your showcase tonight.`:null;
  const c=Nights.cost();
  return el('article',{class:`night-card${now?' now':''}${past||done?' past':''}`},
    el('div',{class:'night-art',role:'img','aria-label':n.label,style:{backgroundImage:`url("${Nights.EVENTS_ART}")`,backgroundPosition:Nights.eventPosition(n.art,true)}}),
    el('div',{class:'night-body'},
      el('small',{class:'eyebrow',text:`WEEK ${n.week+1}${now?' · THIS WEEK':''}`}),
      el('strong',{text:n.label}),
      el('p',{class:'muted',text:n.blurb}),
      el('p',{},el('b',{text:'Reward: '}),document.createTextNode(n.reward+(n.prize?` (${Nights.PRIZES[n.prize].label})`:''))),
      el('p',{class:'muted',text:`${Nights.COMPETITION[n.competition]} · the crowd wants ${Nights.TASTES[n.taste].label.toLowerCase()} · in the room: ${n.crowd.join(', ')}`}),
      special?el('p',{text:special}):null,
      done?el('p',{class:'night-done',text:`Played: grade ${done}`}):past?el('p',{class:'muted',text:'Missed.'})
        :now?choice(special?'Go':`Play the ${n.label.toLowerCase()}`,`${Nights.TASTES[n.taste].line} ${special?'':`${c.actions} action · −${c.energy} energy`}`,special?null:why,playNight,'hot small'):null));
}
// The Underground (live.js): four rooms, its people, the month's nights and the ladder of rooms above it.
let venueRoom='outside';
function venuePanel(){
  const v=Live.tonight(state),crowd=C.expectedCrowd(state),room=Live.ROOMS.find(r=>r.id===venueRoom)??Live.ROOMS[0];
  const who=id=>Ind.person(id),met=id=>Ind.known(state).some(p=>p.id===id);
  const tab=r=>el('button',{type:'button',class:`hub-tab${r.id===room.id?' on':''}`,'aria-pressed':String(r.id===room.id),onclick:()=>{venueRoom=r.id;renderPanel();}},document.createTextNode(r.label));
  const person=(id,line,mood='neutral')=>{const p=who(id);return el('article',{class:'message from-npc venue-person'},
    el('header',{},face(p.portraits,mood,'message-face'),el('strong',{text:`${p.name} · ${p.role}`})),
    el('p',{text:line}),met(id)?el('small',{class:'muted',text:Ind.standing(state,id).label}):null);};
  const setCount=Live.setSongs(state).length;
  const tonight=el('div',{class:'venue-tonight'},
    el('div',{},el('span',{class:'eyebrow',text:`TONIGHT · TIER ${v.tier}`}),el('strong',{text:v.label}),el('small',{class:'muted',text:`About ${crowd.toLocaleString('en-US')} people · booked by ${(n=>n?(n.name.includes('"')?n.short:n.name):v.books)(who(Live.booker(state,v)))}`})),
    choice(`Play the show at ${v.name}`,`${setCount?`Your ${setCount}-song set, ${Sh.MODES[Sh.mode(state)].label.toLowerCase()}. `:'No set yet: a freestyle. Build one in the green room. '}${state.showsThisMonth?`You've played ${state.showsThisMonth===1?'once':`${state.showsThisMonth} times`} this month, so fewer come. `:''}${cost('perform')}`,C.blocked(state,'perform'),perform,'hot small'),
    setCount?showModePick():null,lastShowNote(),
    tourEntry(),festivalEntry(),
    Book.tonightBooking(state)?choice(`Play your booked show: ${Book.title(state,Book.tonightBooking(state))}`,`${Book.KINDS[Book.tonightBooking(state).kind].label}. ${cost('perform')}`,Book.playBlocked(state),playBooking,'hot'):null);
  let body;
  if(room.id==='outside'){
    const step=Live.nextStep(state);
    body=[person('reggie-knox',Live.reggieLine(state),Live.ensure(state).regulars>=5?'pleased':'neutral'),
      el('h3',{class:'phone-h',text:'The rooms'}),
      el('ol',{class:'venue-ladder'},...Live.ladder(state).map(x=>el('li',{class:`${x.current?'on':''} ${x.played?'played':''}`},
        el('img',{src:x.art,alt:'',loading:'lazy'}),
        el('div',{},el('strong',{text:`${x.tier}. ${x.label}`}),el('small',{text:`${x.min.toLocaleString('en-US')}–${x.max.toLocaleString('en-US')} · ${x.books}`}),
          el('small',{class:'muted',text:x.current?'Tonight\'s room.':x.played?`Played · best crowd ${x.best.toLocaleString('en-US')}`:x.blurb}))))),
      step?el('p',{class:'muted',text:`Next: ${step.text}`}):null,
      v.tier<=Live.FLOOR?el('p',{class:'muted',text:`This week's night: ${Nights.tonightNight(state).label}${Nights.played(state)?' (played)':''}. The board is in the ticket office.`}):null];
  }else if(room.id==='lounge'){
    const echo=Live.ensure(state).regulars?'You\'re on the list tonight. Send me what you want to come out to and I\'ll have it cued.':'New face. Bring me an instrumental you trust. I don\'t play anything I haven\'t heard.';
    const host=Live.ensure(state).regulars>=10?'Give it up! You know who it is. Every week, people!':Live.ensure(state).regulars?'Back again! Crowd remembers you. Don\'t make me lie about you on the mic.':'I\'ll bring you up. Say your name like you mean it, because I\'m only saying it once.';
    body=[person('dj-echo',echo,'pleased'),person('mc-showtime',host,'pleased'),
      met('marcus-vega')?person('marcus-vega','When this room gets too small, call me. I book the Velvet Room and the Majestic, and I pay on the night.','neutral')
        :el('p',{class:'muted',text:'Promoters drink here on show nights. Outgrow this room and one of them will find you.'})];
  }else if(room.id==='office'){
    const nights=v.tier<=Live.FLOOR?Nights.month(state):[],week=state.week??0,why=Nights.nightBlocked(state);
    body=[el('div',{class:'venue-staff'},el('span',{class:'staff-face',role:'img','aria-label':Live.STAFF[1],style:{backgroundImage:`url("${Live.STAFF_ART}")`,backgroundPosition:Live.staffPosition(1)}}),
        el('p',{},el('b',{text:'Ticket office: '}),document.createTextNode(v.tier>2?`Your nights moved up to ${v.name}. They still ask about you here.`:`About ${crowd} tickets for your night. Cash at the door.`))),
      el('h3',{class:'phone-h',text:`This month's nights · ${C.dateLabel(state)}`}),
      v.tier<=Live.FLOOR?el('div',{class:'night-cards'},...nights.map(n=>nightCard(n,n.week===week,why))):el('p',{class:'muted',text:'You\'ve outgrown the Underground\'s nights.'}),
      ...bookingSection(),...festivalSection()];
  }else body=greenRoom(v);
  return frame('The Underground',`${E.year(state)} · ${Live.HOUSE.map(id=>who(id).short).join(', ')}`,
    el('nav',{class:'hub-tabs','aria-label':'Rooms'},...Live.ROOMS.map(tab)),
    el('img',{class:'venue-room',src:room.art,alt:room.label}),
    tonight,...body);
}
// The green room: tonight's setlist on the clipboard, the crowd's energy through it, and rehearsal.
let setDrag=null;
const svg=(tag,props,...kids)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(props))n.setAttribute(k,v);n.append(...kids);return n;};
function greenRoom(v){
  const songs=Live.setSongs(state),n=Live.slots(state,v),line=Live.energyLine(state),all=Live.performable(state);
  const redo=()=>{save();renderPanel();};
  const meter=(label,x,cls)=>el('span',{class:`live-meter ${cls}`,title:`${label}: ${x}`},el('small',{text:label}),el('i',{},el('b',{style:{width:`${x}%`}})));
  const rows=Array.from({length:Live.MAX_SLOTS},(_,i)=>{
    const s=songs[i],closed=i>=n;
    if(!s)return el('li',{class:`set-row empty${closed?' closed':''}`,ondragover:e=>{if(!closed)e.preventDefault();},ondrop:e=>{e.preventDefault();if(setDrag==null||closed)return;if(Live.setlist(state).includes(setDrag))Live.moveInSet(state,setDrag,i);else{const why=Live.addToSet(state,setDrag);if(why)toast(why);}setDrag=null;redo();}},
      el('span',{class:'set-n',text:String(i+1)}),el('span',{class:'set-title muted',text:closed?'':'—'}));
    return el('li',{class:'set-row',draggable:'true',ondragstart:e=>{setDrag=s.id;e.dataTransfer.effectAllowed='move';},ondragover:e=>e.preventDefault(),
        ondrop:e=>{e.preventDefault();if(setDrag==null)return;if(Live.setlist(state).includes(setDrag))Live.moveInSet(state,setDrag,i);else{const why=Live.addToSet(state,setDrag);if(why)toast(why);else Live.moveInSet(state,setDrag,i);}setDrag=null;redo();}},
      el('span',{class:'set-n',text:String(i+1)}),el('span',{class:'set-title',text:s.title}),
      el('span',{class:'set-tools'},
        el('button',{type:'button',class:'set-btn','aria-label':`Move "${s.title}" up`,disabled:!i,text:'▲',onclick:()=>{Live.moveInSet(state,s.id,i-1);redo();}}),
        el('button',{type:'button',class:'set-btn','aria-label':`Move "${s.title}" down`,disabled:i>=songs.length-1,text:'▼',onclick:()=>{Live.moveInSet(state,s.id,i+1);redo();}}),
        el('button',{type:'button',class:'set-btn','aria-label':`Take "${s.title}" out`,text:'✕',onclick:()=>{Live.removeFromSet(state,s.id);redo();}})));
  });
  // The energy line: one point per song, 0–100, drawn across the set.
  const W=300,H=90,pts=line.map((x,i)=>[line.length>1?8+i*(W-16)/(line.length-1):W/2,H-6-(H-12)*x.energy/100]);
  const chart=line.length?el('figure',{class:'set-chart'},
    svg('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':`Crowd energy through the set: ${line.map(x=>x.energy).join(', ')}`},
      svg('line',{x1:0,x2:W,y1:H-6-(H-12)*.5,y2:H-6-(H-12)*.5,class:'set-mid'}),
      svg('polyline',{points:pts.map(p=>p.join(',')).join(' '),class:'set-line'}),
      ...pts.map((p,i)=>svg('circle',{cx:p[0],cy:p[1],r:4,class:line[i].slow?'slow':''}))),
    el('figcaption',{text:'Crowd energy, song by song'})):null;
  const score=Live.setScore(state),why=Live.rehearseBlocked(state)||C.blocked(state,'rehearse');
  const inSet=new Set(Live.setlist(state));
  return [
    el('div',{class:'green-room'},
      el('div',{class:'set-board'},el('ol',{class:'set-rows','aria-label':`Setlist: ${songs.length} of ${n} songs`},...rows)),
      el('div',{class:'set-side'},
        el('p',{class:'muted',text:`${v.tier>2?`Tonight is ${v.name}. `:''}This set holds ${n} songs${n<Live.MAX_SLOTS?`; bigger rooms take longer sets`:''}. Drag them into order, or use the arrows.`}),
        chart,
        ...Live.shapeNotes(state,line).map(t=>el('p',{class:'set-note',text:t})),
        score!=null?el('p',{},el('b',{text:'The set: '}),document.createTextNode(`${score>=.7?'Strong':score>=.5?'Solid':score>=.3?'Thin':'Weak'}${Live.prepared(state)?' · rehearsed':''}. It moves the fans you win tonight.`)):el('p',{class:'muted',text:'No set: you freestyle the night, and it plays as it always has.'}),
        el('div',{class:'choices'},
          choice('Rehearse the set',`Every song comes easier, and your next show is prepared. ${cost('rehearse')}`,why,()=>act('rehearse',()=>C.rehearse(state),r=>`${r.songs} SONG${r.songs===1?'':'S'} REHEARSED`,()=>{venueRoom='green';sub('venue');}),'small'),
          all.length?choice('Suggest a set','Your best-known songs, a hot opener and the biggest one last.',null,()=>{Live.suggest(state);redo();},'small'):null,
          songs.length?choice('Clear the set','Start over.',null,()=>{Live.clearSet(state);redo();},'small'):null))),
    el('h3',{class:'phone-h',text:'Your songs'}),
    all.length?el('ul',{class:'set-catalogue'},...all.map(s=>{const x=Live.numbers(state,s),i=Live.setlist(state).indexOf(s.id);
      return el('li',{draggable:'true',ondragstart:()=>{setDrag=s.id;}},
        el('div',{},el('strong',{text:s.title}),el('small',{class:'muted',text:`${s.status==='released'?'Released':'Unreleased'} · ${C.songType(s).label}${inSet.has(s.id)?` · #${i+1} in the set`:''}`})),
        el('div',{class:'live-meters'},meter('You know it',x.familiarity,'fam'),meter('They know it',x.crowd,'crowd'),meter('Energy',x.energy,'energy')),
        inSet.has(s.id)?el('button',{type:'button',class:'ghost-button small',text:'Take out',onclick:()=>{Live.removeFromSet(state,s.id);redo();}})
          :el('button',{type:'button',class:'ghost-button small',text:'Add',onclick:()=>{const w=Live.addToSet(state,s.id);if(w)toast(w);redo();}}));}))
      :el('p',{class:'muted',text:'Record a song and it can go in the set.'})];
}
// The electronics store: a phone and a computer, the year's models. Each one replaces the last.
function shopPanel(){
  if(Tech.unseen(state).length)queueMicrotask(()=>{Tech.markSeen(state);save();render();});
  const y=E.year(state),behind=Tech.phoneBehind(state),std=Tech.standard(y,'phone');
  const slot=(id,title)=>{
    const have=Tech.owned(state,id),list=Tech.inShops(state).filter(d=>d.slot===id&&(!have||d.tier>have.tier)).sort((a,b)=>b.tier-a.tier);
    const next=Tech.DEVICES.filter(d=>d.slot===id&&d.from>y).sort((a,b)=>a.from-b.from)[0];
    return el('section',{class:'shop-slot'},el('h3',{class:'phone-h',text:title}),
      el('div',{class:'shop-have'},have?el('img',{src:`assets/devices/${have.art}.webp`,alt:''}):null,
        el('div',{},el('strong',{text:have?`You have: ${have.label}`:'You have: nothing yet'}),el('small',{text:have?have.can:'Your numbers live in a notebook, and the music on tape.'}))),
      list.length?el('div',{class:'choices'},...list.map(d=>{const why=Tech.buyBlocked(state,d.id);
        return el('div',{class:'shop-item'},el('img',{src:`assets/devices/${d.art}.webp`,alt:''}),
          choice(`${d.label} · ${money(d.price)}`,`${d.can}${d.standard!=null&&d.standard<=y?' Most people have one.':''}`,why,()=>buyDevice(d.id),'hot small'));})):el('p',{class:'muted',text:'Nothing newer in the shops this year.'}),
      next?el('p',{class:'muted',text:`Coming: ${next.label.toLowerCase()} in ${next.from}.`}):null);
  };
  return frame('Electronics store','Buying takes no action. A new one replaces the old.',
    behind?el('p',{class:'rl-warn',role:'note'},el('img',{class:'obj-icon',src:'assets/ui/hud/warning.webp',alt:'','aria-hidden':'true'}),`Most people carry a ${std.label.toLowerCase()} now. With an older phone, the shows can't reach you as easily: interview invites stay open ${Tech.BEHIND_WEEKS} weeks instead of ${Tech.REACH_WEEKS}.`):null,
    slot('phone','PHONE'),slot('computer','COMPUTER'));
}
function buyDevice(id){
  if(busy)return;
  try{const d=Tech.buy(state,id);C.addLog(state,`Bought a ${d.label.toLowerCase()} for ${money(d.price)}.`,'good');save();toast(`Bought: ${d.label}. ${d.can}`);render();}
  catch(e){toast(e.message);}
}
// The calendar (calendar.js, section 16H): the week with its appointments and a plan, and the month view.
let calTab='week';
const CAL_KIND={producer:'Session',interview:'Interview',showcase:'Showcase',meeting:'Meeting',show:'Show',release:'Release',deadline:'Deadline',brand:'Brand',rival:'Rival drop',season:'Season',money:'Money'};
function calWhen(w){
  const now=C.weekIndex(state),d=w-now;
  return d<=0?'This week':d===1?'Next week':Cal.monthOfWeek(w)===state.month?`Week ${w%C.WEEKS_PER_MONTH+1}, in ${d} weeks`:`${monthName(Cal.monthOfWeek(w))}, week ${w%C.WEEKS_PER_MONTH+1}`;
}
// Go and do it: the activity, the room or the phone, from the calendar.
function calGo(x){
  const a=x.appointment;
  if(a?.kind==='interview'){closePanel();bookInterview(a.ref);return;}
  if(a?.kind==='producer'){openBeats({producer:a.ref});return;}
  if(x.spot==='labels'){panelBack.push(panel);panel='labels';renderPanel();return;}
  if(x.spot==='meeting'){closePanel();enterMeeting();return;}
  if(!x.spot)return;
  closePanel();go(x.spot);
}
function calAppointment(a){
  const go=el('button',{type:'button',class:'cta small',text:a.kind==='meeting'?'Head over':'Go now',disabled:!!a.blocked,title:a.blocked??a.cost,onclick:()=>calGo({appointment:a,spot:a.kind==='showcase'?'labels':a.kind==='meeting'?'meeting':'phone'})});
  return el('li',{class:`cal-appt ca-${a.kind}${a.accepted?' yes':''}${a.last<=C.weekIndex(state)?' soon':''}`},
    el('img',{class:'cal-icon',src:`assets/ui/activities/${a.kind==='meeting'?'deal':a.kind==='showcase'?'perform':a.kind==='producer'?'listen':'interview'}.webp`,alt:''}),
    el('span',{class:'cal-text'},el('strong',{text:a.title}),
      el('small',{text:`${a.who} · last chance: ${calWhen(a.last)} · ${a.cost}${a.blocked?` · ${a.blocked}`:''}`}),
      a.accepted?el('small',{class:'cal-yes',text:'✓ You said yes. Missing it costs more than letting it lapse.'}):null),
    el('span',{class:'cal-do'},go,
      a.accepted?null:el('button',{type:'button',class:'ghost-button small',text:'Say yes',onclick:()=>{Cal.accept(state,a.id);save();toast(`On your calendar: ${a.what}.`);renderPanel();}}),
      el('button',{type:'button',class:'ghost-button small',text:'Cancel',onclick:()=>{if(!confirm(`Cancel ${a.what}? ${Cal.cancelCost(a.kind)}`))return;Cal.cancel(state,a.id);save();render();renderPanel();}})));
}
function calItem(x){
  return el('li',{class:`cal-item k-${x.kind}`},el('b',{class:'cal-kind',text:CAL_KIND[x.kind]??x.kind}),
    el('span',{class:'cal-text'},x.spot?el('button',{type:'button',class:'link-button',text:x.title,onclick:()=>calGo(x)}):el('strong',{text:x.title}),el('small',{text:x.detail})));
}
function calendarPanel(){
  const w=C.weekOf(state),appts=Cal.appointments(state);
  const tab=(id,label)=>el('button',{type:'button',role:'tab','aria-selected':String(calTab===id),text:label,onclick:()=>{calTab=id;renderPanel();}});
  const tabs=el('div',{class:'tabs',role:'tablist'},tab('week','This week'),tab('month','Three months'));
  const strip=el('ol',{class:'cal-weeks','aria-label':'This month'},...Array.from({length:C.WEEKS_PER_MONTH},(_,i)=>el('li',{class:i<w?'past':i===w?'now':null},
    el('strong',{text:`Week ${i+1}`}),el('span',{text:i<w?'Done':i===w?`${state.actionsLeft} of ${C.ACTIONS_PER_WEEK} actions left`:i===C.WEEKS_PER_MONTH-1?'Month ends':'Coming up'}))));
  let body;
  if(calTab==='week'){
    const plan=Plan.view(state),week=Cal.thisWeek(state).filter(x=>!x.appointment);
    body=[strip,
      el('h3',{class:'phone-h',text:`APPOINTMENTS${appts.length?` · ${appts.length}`:''}`}),
      appts.length?el('ul',{class:'cal-list appts'},...appts.map(calAppointment)):el('p',{class:'muted',text:'Nobody is waiting on you.'}),
      el('h3',{class:'phone-h',text:'THIS WEEK'}),
      week.length?el('ul',{class:'cal-list'},...week.map(calItem)):el('p',{class:'muted',text:'Nothing else falls this week.'}),
      el('h3',{class:'phone-h',text:'YOUR PLAN'}),
      plan.items.length?el('ol',{class:'cal-plan'},...plan.items.filter(x=>x.when!=='gone').map(x=>el('li',{},el('button',{type:'button',class:'link-button',text:x.goal,onclick:()=>startItem(x)}),el('small',{text:`${x.when==='now'?'':x.when==='next'?'Next week · ':'Later · '}${x.cost}`})))):el('p',{class:'muted',text:'Nothing planned yet.'}),
      el('button',{type:'button',class:'ghost-button',text:'Open the planner',onclick:()=>{closePanel();togglePlanner(true);}})];
  }else{
    body=Cal.months(state).map(mo=>el('section',{class:'cal-month'},el('h3',{class:'phone-h',text:monthName(mo.month).toUpperCase()}),
      el('ol',{class:'cal-grid'},...mo.weeks.map(wk=>el('li',{class:wk.past?'past':wk.now?'now':null},el('strong',{text:`Week ${wk.n}`}),
        ...wk.items.map(x=>el('span',{class:`cal-chip k-${x.kind}${x.appointment?.accepted?' yes':''}`,title:x.detail,text:`${x.appointment?.accepted?'✓ ':''}${x.title}`})))))));
  }
  return frame('Calendar',`${C.dateLabel(state)} · ${C.weekLabel(state)}. Looking costs nothing; saying yes or cancelling costs no action.`,tabs,...body);
}
// The month report's look ahead: what's coming in the month that's starting.
function upcomingBlock(){
  const list=Cal.upcoming(state);if(!list.length||state.ended)return null;
  return el('section',{class:'report-upcoming'},el('h3',{class:'phone-h',text:'UPCOMING'}),
    el('ul',{class:'news-list'},...list.map(x=>el('li',{text:`${calWhen(x.week)}: ${x.title}${x.appointment?` (${x.appointment.who})`:''}`}))));
}
// The plaques wall: certifications in the units of their year, then the achievements.
function plaquesPanel(){
  const w=A.wall(state),fresh=A.attention(state).plaques;
  if(fresh)queueMicrotask(()=>{A.markSeen(state);save();render();});
  const unit=Charts.unitWord(E.year(state));
  return frame('Plaques and achievements',w.plaques.length?`Records are certified in the units of their year. In ${E.year(state)} that's ${unit}: gold at ${fmt(Charts.CERTS[0].units)}, platinum at ${fmt(Charts.CERTS[1].units)}.`:`No plaques yet. A record goes gold at ${fmt(Charts.CERTS[0].units)} ${unit}, counted at the end of each month.`,
    w.plaques.length?el('div',{class:'plaque-wall'},...w.plaques.map(p=>el('figure',{class:`plaque${p.seen?'':' fresh'}`},
      el('img',{src:`assets/ui/plaques/${PLAQUES[Charts.plaqueArt(p.kind,p.level)]}.webp`,alt:''}),
      el('figcaption',{},el('strong',{text:`"${p.title}"`}),el('span',{text:`${p.label} ${p.kind}`}),el('small',{text:`${fmt(p.units)} ${p.word} · ${monthName(p.month)}`}))))):null,
    el('h3',{class:'phone-h',text:`ACHIEVEMENTS · ${w.achievements.filter(a=>a.earned!=null).length} OF ${w.achievements.length}`}),
    el('ul',{class:'badge-grid'},...w.achievements.map(a=>el('li',{class:`${a.earned!=null?'earned':'locked'}${a.fresh?' fresh':''} ${a.tier}`,title:a.detail},
      a.artistryArt!=null?artistryArt('achievement',a.artistryArt):a.musicArt!=null?musicArt('achievements',a.musicArt):a.writingArt!=null?writingArt('achievement',a.writingArt):el('img',{src:a.art??`assets/ui/badges/${a.id}.webp`,alt:'',class:a.large?'large':''}),el('strong',{text:a.label}),el('small',{text:a.earned!=null?monthName(a.earned):a.detail})))),
    liveShelf());
}
// The live badges (18K): sixteen, from a first show to the Underground hall of fame, a tier a row.
function liveBadge(b,big=false){return el('span',{class:`live-badge${big?' big':''}`,role:'img','aria-label':b.label,style:{backgroundImage:`url(${LC.BADGES_ART})`,backgroundPosition:LC.badgePosition(b.frame)}});}
function liveShelf(){
  const s=LC.shelf(state);
  if(LC.unseen(state))queueMicrotask(()=>{LC.markSeen(state);save();});
  return el('div',{},el('h3',{class:'phone-h',text:`LIVE BADGES · ${s.filter(b=>b.earned!=null).length} OF ${s.length}`}),
    el('ul',{class:'badge-grid live-badges'},...s.map(b=>el('li',{class:`${b.earned!=null?'earned':'locked'}${b.fresh?' fresh':''} ${b.tier}`,title:b.detail},
      liveBadge(b),el('strong',{text:b.label}),el('small',{text:b.earned!=null?monthName(b.earned):b.detail})))));
}
// The live career on the profile (18K): the rooms, the road, the festivals, and what the era does to them (18J).
function liveCareerBlock(){
  const c=LC.career(state),era=c.era;
  const rows=[['Shows',String(c.shows)],['Best grade',c.best??'—'],['Biggest crowd',c.biggest?fmt(c.biggest):'—'],['Sold out',String(c.soldOut)],
    ['Underground nights',String(c.regulars)],['Tours',String(c.tours)],['Tour tickets',fmt(c.tickets)],['Tour net',money(c.tourNet)],
    ['Festivals',String(c.festivals)],['Live badges',`${c.badges} of ${LC.BADGES.length}`]];
  return el('section',{class:'live-career'},
    el('header',{},el('span',{class:'eyebrow',text:`LIVE CAREER · ${era.label}`})),
    el('dl',{class:'stat-grid four'},...rows.map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
    c.rooms.length?el('p',{class:'muted',text:`Rooms played: ${c.rooms.map(r=>`${r.label} (${r.shows})`).join(', ')}.`}):null,
    c.bestTour?el('p',{class:'muted',text:`Best tour: the ${c.bestTour.label.toLowerCase()}, ${fmt(c.bestTour.sold)} tickets over ${c.bestTour.dates} dates.`}):null,
    c.bestFest?el('p',{class:'muted',text:`Highest on a festival bill: ${c.bestFest.label} at ${Fest.nameFor(state,Fest.festival(c.bestFest.fest))}${c.bestFest.grade?` (${c.bestFest.grade})`:''}.`}):null,
    el('p',{class:'muted',text:`On stage in these years: ${era.culture}`}));
}
// A song's parts so far, and the beat it's on.
function partsText(s){
  const parts=Object.entries(s.parts??{}).filter(([,v])=>v!=null).map(([k,v])=>`${k} ${v}`);
  return `${parts.length?` · ${parts.join(', ')}`:''}${s.beat?` · on "${s.beat.name}"${s.beat.id==='house'?'':` (${B.producerName(s.beat)}${s.beat.terms==='exclusive'?', exclusive':''})`}`:''}${s.leaseClash?` · ${s.leaseClash} used the beat too`:''}${s.mix?.by&&s.mix.by!=='room'?` · mixed by ${s.mix.by==='you'?'you':M.ENGINEERS[s.mix.by]?.name}`:''}`;
}
// The industry right now (era.js): which era, what it rewards, what's out and what's coming.
function eraBlock(){
  const now=E.current(state),r=E.rules(state),start=E.starting(state),y=E.year(state);
  const recent=E.available(state).filter(t=>t.from>0).sort((a,b)=>a.from-b.from).slice(-4),next=E.upcoming(state).slice(0,3);
  const meter=(label,v,hint)=>el('div',{class:'era-meter',title:hint},el('span',{text:label}),el('i',{},el('b',{style:{width:`${Math.round(v)}%`}})),el('strong',{text:String(Math.round(v))}));
  return el('section',{class:'era-block'},
    el('header',{},el('div',{},el('span',{class:'eyebrow',text:`THE INDUSTRY · ${y}`}),el('h3',{text:`${now.label} · ${now.name}`})),
      el('span',{class:'muted',text:start.id===now.id?`You started here in ${state.startYear}.`:`You started in the ${start.label} (${state.startYear}).`})),
    el('div',{class:'era-meters'},
      meter('Market reach',r.marketReach,'How far a release can travel'),meter('Radio',r.radio,'How much radio matters'),
      meter('Physical sales',r.physical,'Records, tapes and CDs'),meter('Digital publicity',r.digital,V.term(state,'media'))),
    el('p',{class:'muted',text:`Recording: ${now.recording}. Formats: ${now.formats.map(f=>E.FORMATS[f]??f).join(', ')}.`}),
    el('p',{class:'muted',text:`How people talk: ${V.LEXICON[V.band(y)].words.slice(0,5).join(', ')}. Popularity means ${V.term(state,'popularity').toLowerCase()}; discovery is ${V.term(state,'discovery').toLowerCase()}; promotion is ${V.term(state,'promotion').toLowerCase()}; the charts are ${V.term(state,'charts').toLowerCase().replace('heat check','Heat Check')}.`}),
    recent.length?el('p',{class:'muted',text:`Out now: ${recent.map(t=>`${t.label} (${t.from})`).join(', ')}.`}):null,
    next.length?el('p',{class:'muted',text:`Coming: ${next.map(t=>`${t.label} (${t.from})`).join(', ')}.`}):null);
}
let musicViewState=null,musicView=null;
function musicHistoryView(){if(musicViewState!==state){musicViewState=state;musicView={};}return musicView;}
async function musicHistoryAction(operation){
  const career=state,view=musicHistoryView();if(view.pending)return;view.pending=true;renderPanel();
  try{await withProductionLock(career,persist=>{
    if(state!==career||!active||panel!=='laptop'||laptopTab!=='history')throw new Error('The music history page was closed. No career decision was made.');
    return Production.atomic(career,copy=>{const result=operation(copy);A.check(copy);return result;},{persist});
  });}catch(e){toast(e.message);}finally{view.pending=false;if(state===career&&active){render();if(panel==='laptop')renderPanel();}}
}
// ---------- artistic identity (artistry.js) ----------
let notebookDirection=null,directionOpen=false,identityView={},dnaSong=null,studioOutcome=null,asView=null,asOpening=false;
// The direction chosen at the notebook goes with the next song, if it fits that kind of song.
const directionFor=type=>Art.directionsFor(type).some(d=>d.id===notebookDirection)?notebookDirection:null;
// Hiring a writer (writers-ui.js). The business happens here, never in the notebook.
const hireView={};
function openHiring(x={}){Object.assign(hireView,{writerId:null,sectionId:null,terms:'usual',agreement:false,tape:false,open:false},x);sub('writers');}
const penView={};
function toNotebook(d,note=null){const at=note?{sectionId:note.sectionId,replaceIndex:note.index}:null;d?openWriting(d.type,{draftId:d.id,at}):openPanel('notebook');}
function showDna(id){dnaSong=id;sub('dna');}
async function artistryChange(run,done){
  const career=state;if(busy)return;
  try{const r=await withProductionLock(career,persist=>{if(state!==career||!active)throw new Error('That page was closed. Nothing changed.');return Production.atomic(career,run,{persist});});if(state===career&&active){done?.(r);render();if(panel)renderPanel();}}
  catch(e){toast(e.message);}
}
function dnaPanel(){
  const song=state.songs.find(s=>s.id===dnaSong);if(!song){panel='laptop';return PANELS.laptop();}
  return frame(`Song DNA · "${song.title}"`,`${C.songType(song).label}${song.quality!=null?` · quality ${song.quality}`:' · not recorded yet'}${song.critic!=null?` · critics ${song.critic}`:''}`,
    renderSongDna({state,song,monthName,written:renderRecord({state,song,act:(run,done)=>artistryChange(run,r=>toast(done(r)))}),onDirection:id=>artistryChange(copy=>Art.setDirection(copy,song.id,id)),onVersion:kind=>artistryChange(copy=>Art.Dna.newVersion(copy,song.id,kind),made=>{toast(`"${made.title}" is ready to record.`);dnaSong=made.id;})}));
}
function showStudioEvent(){const e=Art.Studio.pending(state);if(!e||busy)return;studioOutcome=null;state.artistry.studio.pending.seen=true;save();sub('studio');}
function studioPanel(){
  const event=Art.Studio.pending(state);if(!event&&!studioOutcome){panel='laptop';return PANELS.laptop();}
  const shown=studioOutcome?{...Art.Studio.definition(studioOutcome.event)}:event;
  return frame(shown.label,null,renderStudioEvent({event:shown,outcome:studioOutcome,onChoose:id=>artistryChange(copy=>Art.Studio.choose(copy,id),r=>{studioOutcome=r;}),onDone:()=>{studioOutcome=null;if(panelBack.length)back();else closePanel();}}));
}
// The album studio is a room of its own: the workstation, with the running order on the desk (album-studio-ui.js).
function openAlbumStudio(id=null){
  if(busy||asOpening)return;asOpening=true;const career=state,drafts=Art.Album.drafts(state);asView={id:id??(drafts.length===1?drafts[0].id:null),pending:false};closePanel();
  fadeThrough(()=>{asOpening=false;if(!active||state!==career){asView=null;return;}if(game)for(const k of ['home','freestyle'])if(game.scene.isActive(k))game.scene.stop(k);
    document.body.classList.add('interview-mode');$('album-studio').hidden=false;renderStudioRoom();render();},150);
}
function renderStudioRoom(){
  const view=asView;if(!view)return;const p=view.id!=null?Art.Album.project(state,view.id):null;
  $('as-title').textContent=p?p.title||'Untitled project':'The album studio';$('as-meta').textContent=p?projectType(p.type).label:'Every record is a set of decisions';$('as-progress').textContent=view.pending?'Saving…':p?'Draft saved':'';
  renderAlbumStudio({state,view,root:$('as-body'),onAction:studioChange,onRender:renderStudioRoom,onRollout:id=>exitAlbumStudio(()=>openRollout('project',id)),onRelease:id=>exitAlbumStudio(()=>releaseProject(id)),onSong:id=>exitAlbumStudio(()=>showDna(id)),onGo:spot=>exitAlbumStudio(()=>openPanel(spot))});
}
async function studioChange(run,done){
  const view=asView,career=state;if(!view||view.pending)return;view.pending=true;$('as-progress').textContent='Saving…';
  try{const r=await withProductionLock(career,persist=>{if(asView!==view||state!==career||!active)throw new Error('The studio was closed. No change was made.');return Production.atomic(career,run,{persist});});if(asView===view)done?.(r);}
  catch(e){toast(e.message);}finally{view.pending=false;if(asView===view)renderStudioRoom();}
}
async function exitAlbumStudio(then){
  if(!asView)return;   // already on the way out
  asView=null;await fadeThrough(()=>{$('album-studio').hidden=true;document.body.classList.remove('interview-mode');if(active){switchTo('home',homeData('laptop'));render();}},150);
  if(active){await whenHome();if(then)then();else if(!panel){laptopTab='music';openPanel('laptop');}}
}
$('as-leave').onclick=()=>exitAlbumStudio();
const moneyView={page:'home'};
const LAPTOP={
  team:()=>teamPage(),
  money:()=>el('div',{},standingLine(),Disputes.view(state).open.length?disputesBlock():null,mastersBlock(),state.imprint?imprintBlock():null,holdingsBlock(),merchBlock(),Disputes.view(state).open.length?null:disputesBlock(),renderMoney({state,view:moneyView,onRender:()=>renderPanel(),act:(run,done)=>{try{run();}catch(e){toast(e.message);return;}save();render();renderPanel();if(done)toast(done);}})),
  identity:()=>renderIdentity({state,onScandal:()=>sub('scandal'),view:identityView,onRender:()=>renderPanel(),monthName,onSong:showDna,onProducer:id=>openBeats({producer:id,back:'laptop'})}),
  history:()=>renderMusicHistory({state,view:musicHistoryView(),onRender:()=>renderPanel(),onAction:musicHistoryAction,onProducer:id=>openBeats({producer:id,back:'laptop'}),onTour:()=>sub('tour'),onCollaboration:()=>{laptopTab='music';renderPanel();}}),
  gear:()=>{
    const have=state.gear??[],ceiling=C.homeCeiling(state);
    return el('div',{},el('p',{class:'muted',text:`Your bedroom recordings top out around ${ceiling} (85 with everything). Paid rooms: Otis's studio ${C.ROOMS.local.ceiling} for ${money(C.roomCost(state,'local'))}, the pro studio ${C.ROOMS.pro.ceiling} for ${money(C.proSessionCost(state))}, the elite studio ${C.ROOMS.elite.ceiling} for ${money(C.eliteSessionCost(state))}.`}),
      el('div',{class:'gear-list'},...C.GEAR.map(g=>have.includes(g.id)?choice(g.label,`Owned · +${g.step} to the home ceiling`,'Owned',()=>{},'small')
        :choice(`${g.label} · ${money(C.discounted(state,g.cost))}`,`${g.blurb} +${g.step} to the home ceiling.`,C.gearBlocked(state,g.id),()=>{try{C.buyGear(state,g.id);save();}catch(e){toast(e.message);}renderPanel();render();}))));
  },
  music:()=>{
    const songs=[...state.songs].reverse(),ready=state.songs.filter(s=>s.status==='recorded').length;
    const beats=el('div',{class:'album-cta'},el('div',{},el('strong',{text:'Beat Library'}),el('span',{text:`Lease or buy beats from Tez${B.access(state,'otis')?'':', Otis'}${B.access(state,'metro')?'':' and Metro District'}. ${B.unused(state).length} in your stash.`})),
      choice('Browse beats','Free to look. Preview before you buy.',null,()=>openBeats({back:'laptop'}),'small'));
    if(!songs.length)return el('div',{},beats,el('p',{class:'muted',text:'No songs yet. Write one at the notebook, record it at the mic, then release it here.'}));
    const owed=state.deal?.commit.unit==='album'?D.life(state).open.find(o=>o.kind==='album'):null;
    const album=el('div',{class:'album-cta'},el('div',{},el('strong',{text:'The album studio'}),
      el('span',{text:ready>=C.ALBUM_MIN?`${ready} recorded songs ready.${Art.Album.drafts(state).length?` ${Art.Album.drafts(state).length} unfinished project${Art.Album.drafts(state).length===1?'':'s'}.`:' Albums, mixtapes, EPs and more.'}${owed?` ${L.label(state.deal.label).short} wants one in ${owed.left} month${owed.left===1?'':'s'}.`:''}`:`An EP takes 3 recorded songs, an album ${C.ALBUM_MIN}. You have ${ready}.${Art.Album.drafts(state).length?` ${Art.Album.drafts(state).length} unfinished.`:''}${owed?` ${L.label(state.deal.label).short} wants one in ${owed.left} month${owed.left===1?'':'s'}.`:''}`})),
      choice('Open the album studio','Order the tracks and save as you go. Free until you release.',state.ended?'This career has ended.':null,()=>openAlbumStudio(),'hot small'));
    const moment=Art.Studio.pending(state);
    return el('div',{},moment?el('div',{class:'album-cta'},el('div',{},el('strong',{text:moment.label}),el('span',{text:`From the session for "${moment.song.title}". It's still your call.`})),choice('Go back in','Decide before the song comes out.',null,()=>showStudioEvent(),'hot small')):null,album,beats,campaignBlock(),el('ul',{class:'songs'},...songs.map(s=>{
      const type=C.songType(s);
      const action=s.status==='recorded'?el('div',{class:'song-actions'},M.mixBlocked(state,s)?null:choice('Mix',`${cost('mix')} · console or engineer`,null,()=>openMix(s.id),'small'),choice('Release','Cover, date, feature',C.blocked(state,'release',s.id),()=>openRelease(s.id),'hot small'))
        :s.status==='written'?el('span',{class:'song-tag',text:'Record it at the mic'})
        :s.status==='scheduled'?el('span',{class:'song-tag',text:`Out ${monthName(s.prep?.month??state.month)}`})
        :(s.album?state.albums[s.album-1]?.reactions:s.reactions)?choice('Reactions',`Review and ${V.term(state,'feedback').toLowerCase()}`,null,()=>showReactions(s.album?{album:s.album}:{songId:s.id}),'small'):null;
      const numbers=[['Draft',Math.round(s.pen*100)],['Quality',s.quality],['Critics',s.critic],[V.term(state,'Plays'),s.status==='released'?fmt(s.totalStreams+s.monthlyStreams):null],['This month',s.status==='released'?fmt(s.monthlyStreams):null]].filter(([,v])=>v!=null);
      return el('li',{class:`song ${s.status}`},
        el('div',{class:'song-head'},s.cover?coverArt(s.cover,s.title,'thumb'):null,el('div',{class:'song-title'},el('strong',{text:s.title}),el('span',{text:`${type.label}${s.target?` at ${R.rival(s.target).name} · ${R.STRATEGIES[s.strategy].label.toLowerCase()}`:''}${s.breakout?' · breakout':''}${s.album?` · on "${state.albums[s.album-1]?.title}"`:''}${partsText(s)}${s.studio==='pro'?' · pro studio':''}${s.campaign?` · ${Camp.describe(s.campaign)}`:''} · ${s.status==='released'?'released '+monthName(s.releasedMonth):s.status==='shelved'?(s.held?'held by the label until it\'s changed':s.vault&&state.deal?.label!==s.vault?`in ${L.label(s.vault).short}'s vault`:'shelved by the label'):s.status==='scheduled'?`announced${s.prep?.feature?` · featuring ${R.rival(s.prep.feature).name}`:''}`:s.status}${s.feature?` · featuring ${s.feature.name}`:''}`})),action),
        el('dl',{},...numbers.map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:String(v)})))),
        el('button',{type:'button',class:'link-button song-dna-link',text:`Song DNA${s.direction?` · ${directionOf(s.direction).label}`:''}`,onclick:()=>showDna(s.id)}),
        s.status==='released'?el('button',{type:'button',class:'link-button song-dna-link',text:'Who owns it',onclick:()=>openRights('songs',s.id)}):null);
    })));
  },
  stats:()=>{
    const st=state.stats,streaming=state.songs.reduce((n,s)=>n+(s.status==='released'?s.monthlyStreams:0),0);
    return el('div',{},el('dl',{class:'stat-grid four'},...[['Fans',fmt(state.fans)],['Cash',money(state.cash)],[`${V.term(state,'Plays')} this month`,fmt(streaming)],['Payout this month',money(state.songs.reduce((n,s)=>n+(s.status==='released'?s.monthlyStreams*C.GROSS_PER_STREAM*(Rights.covered(state.deal,s)?(1-(s.sold??0))*state.deal.royalty/100:Rights.recordingShare(s)):0),0))],
        [`Lifetime ${V.term(state,'unit')}`,fmt(st.lifetimeStreams)],['Earned',money(st.earnings)],['Releases',String(st.releases)],['Shows',String(st.shows)],
        ['Loyalty',String(Math.round(state.loyalty))],['Peak fans',fmt(st.peakFans)],['Breakouts',String(st.breakouts)],['Best show',st.bestGrade??'—'],
        ...(state.feed?.followers!=null?[['Followers',fmt(state.feed.followers)]]:[]),['Masters you own',money(C.catalogue(state))],['Business IQ',String(N.businessRating(state))],...(state.manager?[[`Paid to ${C.managerShort(state)}`,money(state.manager.earned)]]:[]),...(state.imprint?[[state.imprint.name,money(state.imprint.value)]]:[])].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
      arcBlock(),audienceBlock(),greatnessBlock(),standingBlock(),eraBlock(),liveCareerBlock(),leverageBlock(),reputationBlock(),mastersBlock(),
      el('p',{class:'muted',text:`Ambition: ${C.AMBITIONS[state.ambition].label}. ${C.canRetire(state)?'You can retire whenever you want.':`You can retire after ${C.RETIRE_AFTER_MONTHS/12} years (${C.dateLabel({startYear:state.startYear,month:C.RETIRE_AFTER_MONTHS})}).`}`}),
      el('button',{type:'button',class:'link-button spaced',text:`Industry network (${Ind.known(state).length} known)`,onclick:()=>sub('network')}),
      el('button',{type:'button',class:'link-button spaced',text:`Achievements and plaques (${Object.keys(state.achievements??{}).length} of ${A.ACHIEVEMENTS.length})${LC.unseen(state)?` · ${LC.unseen(state)} new live badge${LC.unseen(state)===1?'':'s'}`:''}`,onclick:()=>sub('plaques')}),
      C.canRetire(state)?choice('Retire','Score your legacy and end this career.',null,retire):null);
  },
  press:()=>{
    const press=state.media?.press??[],img=I.image(state);
    return el('div',{},imageCard(),
      el('p',{class:'press-image'},el('span',{text:'Media image'}),el('strong',{text:img.length?img.join(' · '):'Still a blank page. Do some interviews.'})),
      press.length?el('ul',{class:'press'},...press.map(e=>el('li',{class:e.viral?'viral':null},
        el('span',{text:`${monthName(e.month)} · ${I.outlet(e.outlet)?.name??''}`}),el('strong',{text:e.headline}),
        e.quote?el('q',{text:e.quote}):null,
        el('small',{text:[`${e.landed}% of answers landed`,`+${fmt(e.fans)} fans`,e.streams?`+${fmt(e.streams)} ${V.term(state,'unit')}`:null,e.freestyle?`freestyle ${e.freestyle}`:null].filter(Boolean).join(' · ')}))))
        :el('p',{class:'muted',text:'No press yet. Head out the door to the radio station.'}));
  },
  charts:()=>chartsTab(),
  web:()=>webPanel(),
  log:()=>el('ol',{class:'log'},...state.log.slice(0,40).map(e=>el('li',{class:e.tone},el('span',{text:monthName(e.month)}),document.createTextNode(e.text))))
};

// Public image: the five numbers, what moved them, the brand deal, and a statement when you need one.
function imageCard(){
  const v=Img.view(state),run=fn=>()=>{try{fn();save();render();}catch(e){toast(e.message);}};
  const bar=m=>{const pct=m.id==='sentiment'?(m.value+50):m.value;
    return el('div',{class:`image-metric ${m.id}`},el('span',{text:m.label}),el('div',{class:'image-bar'},el('i',{style:{width:`${pct}%`}})),el('strong',{text:`${m.word} · ${m.id==='sentiment'?signed(m.value):m.value}`}));};
  return el('section',{class:'image-card'},
    el('h4',{text:'Public image'}),
    el('div',{class:'image-metrics'},...v.metrics.map(bar)),
    v.backlashChance?el('p',{class:'image-warn',text:`Controversy is paying out hype, but there's a ${v.backlashChance}% chance a month it turns into a backlash. It fades on its own.`}):null,
    Spon.ensure(state).deals.length?el('p',{class:'muted',text:`Sponsors watching this: ${state.sponsors.deals.map(d=>`${Spon.sponsor(d.id).name} (${Spon.mood(d).toLowerCase()})`).join(', ')}. Trouble in public can end a deal.`}):null,
    v.history.length?el('ul',{class:'news-list'},...v.history.map(h=>el('li',{class:h.tone,text:`${monthName(h.month)} · ${h.text}`}))):null,
    choice('Put out a statement','Controversy down, some of the public back. Costs 3 respect, and each one works less.',v.apology,run(()=>{Img.apologize(state,C.changeRespect);toast('Statement out.');}),'small'));
}

// The charts (charts.js): a countdown in The Vinyl Room, then Rohan Mehta's Heat Check, as a web page and then an app.
let chartTab='trending';
function chartsTab(){
  const f=Charts.form(state),pct=n=>`${n>=0?'+':'−'}${Math.abs(Math.round(n*100))}%`;
  const banner=el('header',{class:`chart-banner ${f.id}`,style:f.room?{backgroundImage:`linear-gradient(90deg,rgba(12,13,11,.94) 35%,rgba(12,13,11,.55)),url("${f.room}")`}:{}},
    face(f.face.portraits,'neutral','chart-face'),
    el('div',{},el('small',{text:f.by}),el('strong',{text:f.name}),el('p',{text:f.about})));
  if(chartTab==='top')chartTab='singles';
  const tabs=el('div',{class:'feed-tabs'},...[['trending','Trending'],...Charts.CHARTS.map(c=>[c.id,c.name]),['releases','Releases'],['profile','Your profile']].map(([id,label])=>
    el('button',{type:'button',class:`hub-tab${chartTab===id?' on':''}`,'aria-pressed':String(chartTab===id),text:label,onclick:()=>{chartTab=id;renderPanel();}})));
  const avatar=(x)=>x.portraits?face(x.portraits,x.growth<0?'skeptical':'neutral','message-face'):el('span',{class:'message-face chart-you',text:(x.name[0]??'?').toUpperCase()});
  let body;
  if(chartTab==='trending'){const t=Charts.trending(state);
    body=[el('p',{class:'muted chart-note',text:`Ranked by fan growth over the last ${Charts.TREND_WEEKS} weeks.`}),
      el('ol',{class:'chart-list'},...t.map((x,i)=>el('li',{class:x.you?'you':null},el('b',{text:String(i+1)}),avatar(x),
        el('span',{class:'chart-name'},el('strong',{text:x.name}),el('small',{text:`${fmt(x.fans)} fans`})),el('em',{class:x.growth>0?'up':x.growth<0?'down':'',text:pct(x.growth)}))))];}
  else if(Charts.CHARTS.some(c=>c.id===chartTab))body=chartBoard(chartTab);
  else if(chartTab==='releases'){const r=Charts.releases(state);
    const row=x=>el('li',{},x.portraits?face(x.portraits,'neutral','message-face'):el('span',{class:'message-face chart-you',text:x.you?'★':'?'}),
      el('span',{class:'chart-name'},el('strong',{text:x.you?`"${x.title}"`:x.name}),el('small',{text:`${x.you?'You':'New'} ${x.kind} · ${monthName(x.month)}`})));
    body=[el('h3',{class:'phone-h',text:'UPCOMING'}),r.upcoming.length?el('ul',{class:'chart-list plain'},...r.upcoming.map(row)):el('p',{class:'muted',text:'Nothing announced for the next three months.'}),
      el('h3',{class:'phone-h',text:'LATEST FROM YOU'}),r.latest.length?el('ul',{class:'chart-list plain'},...r.latest.map(row)):el('p',{class:'muted',text:'Nothing in the last six months.'})];}
  else{const p=Charts.profile(state),d=Charts.discography(state),max=Math.max(1,...p.points.map(x=>x.fans));
    body=[el('dl',{class:'stat-grid four'},...[['Fans',fmt(p.fans)],['Peak',fmt(p.peak)],['Respect',String(p.respect)],['Releases',`${p.releases}${p.albums?` · ${p.albums} album${p.albums===1?'':'s'}`:''}`],
        ['Breakouts',String(p.breakouts)],...(p.followers!=null?[['Followers',fmt(p.followers)]]:[]),['Best trending',p.best?`#${p.best}`:'—'],['Biggest song',p.top?`${p.top.title} · ${fmt(p.top.total)}`:'—']].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
      el('h3',{class:'phone-h',text:`FANS SINCE ${monthName(p.since).toUpperCase()} · ${pct(p.growth)}`}),
      el('div',{class:'chart-bars',role:'img','aria-label':`Fans by month, ${fmt(p.points[0].fans)} to ${fmt(p.fans)}`},...p.points.map(x=>el('i',{title:`${monthName(x.month)}: ${fmt(x.fans)}`,style:{height:`${Math.max(2,x.fans/max*100)}%`}}))),
      el('h3',{class:'phone-h',text:'DISCOGRAPHY'}),
      d.length?el('ul',{class:'chart-list plain'},...d.map(x=>el('li',{},el('span',{class:'chart-name'},el('strong',{text:`"${x.title}"`}),
        el('small',{text:`${x.kind==='album'?`Album · ${x.tracks} tracks`:C.songType(x).label} · ${monthName(x.month)} · critics ${x.critic??'—'}${x.breakout?' · breakout':''}`})),el('em',{text:`${fmt(x.total)} ${V.term(state,'unit')}`}))))
        :el('p',{class:'muted',text:'No releases yet.'})];}
  return el('div',{class:'charts'},banner,tabs,...[].concat(body));
}

// One of the four charts (charts.js, section 16G): position, last week, movement, peak, weeks, cover and artist.
const MOVE_LABEL={up:'Up',down:'Down',same:'No change',new:'New entry',re:'Re-entry','number-one':'Number one again'};
function chartCover(x){
  if(!x.you)return x.cover!=null?el('img',{class:'cb-cover',src:`assets/covers/art/${x.cover}.webp`,alt:''}):el('span',{class:'cb-cover'});
  const s=x.song!=null?state.songs.find(v=>v.id===x.song):state.songs.find(v=>v.album===x.album&&v.cover);
  return coverArt(s?.cover??(s?Rel.covers(s)[0]:null),x.title,'cb-cover');
}
// The artist's page in the browser, when there's a computer online and a site to show it.
function artistLink(by,name){
  const url=`artist/${by}`,ok=Tech.computer(state)&&Web.sites(state).length&&Web.page(state,url);
  return ok?el('button',{type:'button',class:'cb-artist',text:name,title:`${name}: artist page`,onclick:()=>{if(panel!=='laptop'){panelBack.push(panel);panel='laptop';}laptopTab='web';webGo(url);}}):el('span',{class:'cb-artist',text:name});
}
function chartRow(x){
  return el('li',{class:x.you?'you':null},
    el('b',{class:'cb-rank',text:String(x.rank)}),
    el('img',{class:'cb-move',src:`assets/ui/movement/${x.move}.webp`,alt:MOVE_LABEL[x.move],title:MOVE_LABEL[x.move]}),
    chartCover(x),
    el('span',{class:'chart-name'},el('strong',{text:x.title}),artistLink(x.by,x.name),
      el('small',{text:`Last week ${x.last??'—'} · peak ${x.peak} · ${x.weeks} wk${x.weeks===1?'':'s'}`})),
    el('em',{text:fmt(x.plays)}));
}
function chartBoard(id){
  const c=Charts.CHARTS.find(x=>x.id===id),l=Charts.list(state,id),m=Charts.measure(E.year(state));
  return [el('p',{class:'muted chart-note'},el('img',{class:'cb-unit',src:`assets/ui/movement/${m.icon}.webp`,alt:''}),
      `${c.about} Counted by ${m.label.toLowerCase()}, ${l.preview?'worked out now; the first chart comes out when the week turns':`week of ${monthName(l.month)}`}. Last position is last week's.`),
    l.rows.length?el('ol',{class:'chart-list board'},...l.rows.map(chartRow)):el('p',{class:'muted',text:'Nothing on this chart yet.'})];
}
// The radio before 2004: the City Countdown read out from the bottom up.
const DJ_LINE={new:n=>`New this week at ${n}`,up:n=>`Climbing to ${n}`,down:n=>`Slipping to ${n}`,same:n=>`Holding at ${n}`,re:n=>`Back on the countdown at ${n}`,'number-one':n=>`At ${n}`};
function radioCountdown(){
  const rows=Charts.countdown(state);if(!rows.length)return null;
  return el('section',{class:'radio-countdown'},el('h3',{class:'phone-h',text:'THE CITY COUNTDOWN · ON AIR'}),
    el('ol',{class:'countdown-list',reversed:true},...rows.map(x=>el('li',{class:x.you?'you':null},
      el('span',{text:x.rank===1?`And this week's number one${x.move==='number-one'?', for another week':''}… "${x.title}" by ${x.name}!`:`${DJ_LINE[x.move](x.rank)}, "${x.title}" by ${x.name}${x.move==='up'||x.move==='down'?`, from ${x.last}`:''}.`})))));
}

// ---------- month report ----------
// The month's business with its picture (assets/scenes/industry): the biggest moment, and the rest in a line each.
function businessCard(monthN){
  const items=Biz.month(state,monthN);if(!items.length)return null;
  return el('section',{class:'biz-card'},el('img',{class:'biz-scene',src:items[0].image,alt:''}),
    el('div',{},el('h3',{class:'phone-h',text:'THE BUSINESS'}),el('ul',{class:'log'},...items.slice(0,4).map(x=>el('li',{text:x.text})))));
}
function showReport(before,skipped=null,then=null){
  // Your label's money has its own row, so take it out of streaming income.
  const d=$('report'),income=state.stats.earnings-before.earnings-(state.imprint&&state.imprint.founded<=before.month?state.imprint.lastEarn??Math.max(0,state.imprint.lastNet??0):0),streams=state.stats.lifetimeStreams-before.streams;
  const recouped=before.recouped===null?0:(state.deal?state.deal.recouped:state.pastDeals?.at(-1)?.recouped??before.recouped)-before.recouped;
  const rows=[[V.term(state,'Plays'),fmt(streams)],[V.term(state,'income'),money(income)],...(recouped?[['Paid back to the label',money(recouped)]]:[]),...(state.deal&&before.satisfaction!==null&&state.deal.label===before.deal?[[`${L.execOf(state,state.deal.label).name}'s satisfaction`,`${Math.round(state.deal.satisfaction)} (${signed(state.deal.satisfaction-before.satisfaction)})`,state.deal.satisfaction<35?'down':'']]:[]),...(state.manager&&before.managerEarned!==null&&state.manager.earned>before.managerEarned?[['Julian\'s cut','−'+money(state.manager.earned-before.managerEarned)]]:[]),...(state.imprint?.lastNet!==undefined&&state.imprint.founded<before.month+1?[[state.imprint.name,money(state.imprint.lastNet),state.imprint.lastNet<0?'down':'']]:[]),['Rent and bills','−$'+C.LIVING_COST],
    ['Fans',`${fmt(state.fans)} (${signed(state.fans-before.fans,fmt)})`],...(state.feed?.followers!=null?[['Followers',`${fmt(state.feed.followers)}${before.followers!=null?` (${signed(state.feed.followers-before.followers,fmt)})`:''}`]]:[]),...(b=>b.spent?[['Money out','−'+money(b.spent)]]:[])(Books.report(state,before.month)),['Cash',money(state.cash),state.cash<0?'down':''],
    ['Hype',`${Math.round(state.hype)} (${signed(state.hype-before.hype)})`],['Respect',`${Math.round(state.respect)} (${signed(state.respect-before.respect)})`]];
  const events=state.log.filter(e=>e.month===before.month&&e.tone!=='month').reverse();
  const city=(state.rivals?.news??[]).filter(n=>n.month===before.month).slice(0,3);
  const notes=[];
  if(state.ended==='broke')notes.push(`${C.brokeLimit(state)} months in the red. The career is over.`);
  else if(state.monthsBroke)notes.push(`You're in the red. ${C.brokeLimit(state)-state.monthsBroke} more months like this and it's over. Shows pay cash.`);
  if(!state.ended&&state.month===C.RETIRE_AFTER_MONTHS)notes.push('Three years in. You can retire from the laptop whenever you want.');
  if(!state.ended&&state.month%12===0)notes.push(`Happy birthday. You're ${C.age(state)}.`);
  for(const n of Tech.unseen(state))if(n.month===state.month)notes.push(Tech.noticeText(n.device));
  {const iss=Print.issue(state,before.month);if(iss)notes.push(`The new ${Print.MAGAZINE} is out (issue ${iss.no}), with The Daily Current's music page. Both are on the magazine stack.`);}
  {const ms=Cal.missedIn(state,before.month);if(ms.length)notes.push(`Missed appointments: ${ms.map(x=>`${x.what??x.title}${x.accepted?' (you said yes)':''}`).join(', ')}.`);}
  {const cs=Co.monthSummary(state,before.month);if(cs.missed)notes.push(`Missed calls: ${cs.missed}. ${Co.missedTo(state)==='machine'?'They\'re on the machine.':Tech.phone(state).id==='pager'?'The numbers are on your pager.':'Check your voicemail.'}`);}
  LC.check(state);
  const liveNew=[...new Set([before.month,state.month])].flatMap(m=>LC.earnedIn(state,m));
  const press=Press.fresh(state);
  if(state.chart?.note?.month===state.month)notes.push(`You're number ${state.chart.note.rank} on ${state.chart.note.name}'s trending list.`);
  {const im=state.image?.last;if(im&&im.month===state.month){if(im.backlash)notes.push('Backlash: the public turned on you. Sentiment and labels took the hit.');}}
  {const x=state.sponsors?.last;if(x&&x.month===state.month){if(x.paid)notes.push(`${x.names.join(' and ')} ${x.names.length===1?'owes':'owe'} you ${money(x.paid)} for this month. It comes next month.`);
    for(const y of x.missed)notes.push(`You didn't turn up for ${y.name}: ${y.what.toLowerCase()}. They kept the month's money.`);
    if(x.lost)notes.push(`${x.lost} ended your deal.`);if(x.warned)notes.push(`${x.warned} is worried. Check your messages.`);if(x.offer)notes.push(`${x.offer} wants to work with you. The terms are in the merch shop.`);}}
  {const I=state.imprint,x=I?.months?.find(m=>m.month===before.month);if(x){notes.push(`${I.name}: ${x.net>=0?`${money(x.net)} profit`:`${money(-x.net)} lost`} this month.`);const n=House.asks(state).length,r=House.ready(state).length;
    if(I.levels?.[I.level]===before.month)notes.push(`${I.name} moved up: ${House.tier(state).label.toLowerCase()}.`);if(r)notes.push(`${r===1?`"${House.ready(state)[0].title}" is finished`:`${r} projects are finished`} and waiting for you.`);if(n)notes.push(n===1?`${House.asks(state)[0].title}.`:`${n} of your artists want to talk.`);}}
  {const x=state.merch?.last;if(x&&x.month===state.month){if(x.sold)notes.push(`Merch: ${x.sold.toLocaleString('en-US')} sold for ${money(x.revenue)}.${x.out.length?` Sold out: ${x.out.join(', ')}.`:''}`);if(x.brand)notes.push(`${state.merch.brand?.name??'Your clothes'}: ${x.brand.mine>=0?`${money(x.brand.mine)} profit`:`${money(-x.brand.mine)} lost`} this month.`);}}
  {const sz=state.seasons?.last;if(sz&&sz.month===state.month){
    if(sz.trend)notes.push(`New season: ${sz.trend.news}`);
    if(sz.review)notes.push(`${sz.review.name}'s quarterly review: ${sz.review.mood==='good'?'they\'re happy. More behind your next single.':sz.review.mood==='bad'?'they want more next quarter.':'steady.'}`);
    for(const a of sz.awards??[])notes.push(a.win?`${S.AWARDS.name}: you won ${a.label}${a.song?` for "${a.song}"`:''}.`:`${S.AWARDS.name}: nominated for ${a.label}.`);}}
  {const a=E.arrivals(state);if(a.era){const e=E.current(state);notes.push(`${E.year(state)}: a new era, the ${e.label} (${e.name.toLowerCase()}). The rules are changing.`);}for(const t of a.tech)notes.push(t.news);}
  d.replaceChildren(el('form',{method:'dialog'},
    el('div',{class:'eyebrow',text:'MONTH REPORT'}),el('h2',{text:before.label}),
    skipped?el('p',{class:'muted',text:skipped}):null,
    el('dl',{class:'stat-grid'},...rows.map(([k,v,cls])=>el('div',{},el('dt',{text:k}),el('dd',{class:cls||null,text:v})))),
    events.length?el('ul',{class:'log'},...events.map(e=>el('li',{class:e.tone,text:e.text}))):el('p',{class:'muted',text:'A quiet month.'}),
    businessCard(before.month),
    city.length?el('h3',{class:'phone-h',text:'AROUND THE CITY'}):null,
    city.length?el('ul',{class:'news-list'},...city.map(n=>el('li',{text:n.text}))):null,
    press.length?el('h3',{class:'phone-h',text:'IN THE PRESS'}):null,
    press.length?el('div',{class:'press-list'},...press.slice(0,3).map(pressStory)):null,
    liveNew.length?el('h3',{class:'phone-h',text:'LIVE BADGES'}):null,
    liveNew.length?el('ul',{class:'report-badges'},...liveNew.map(b=>el('li',{},liveBadge(b),el('div',{},el('strong',{text:b.label}),el('small',{text:b.detail}))))):null,
    ...notes.map(n=>el('p',{class:'warn',text:n})),
    upcomingBlock(),
    yearCard(state),
    el('button',{class:'cta',value:'ok',text:state.ended?'See your legacy':`On to ${C.dateLabel(state)}`})));
  d.onclose=()=>{d.onclose=null;if(!active)return;if(state.ended)openLegacy(state);else then?.();};
  d.showModal();
}
