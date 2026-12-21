import * as Phaser from 'phaser';
import {ATTRIBUTES,ERAS,freshBuild,validBuild,overall,archetype} from './model.js';
import {RECIPE,freestyleSettings,rating} from './freestyle.js';
import {FreestyleScene,W,H} from './stage-scene.js';
import {freestyleInstrumentals} from './freestyle-instrumentals.js';
import {VENUES} from './live.js';
import {STAGES as FESTIVAL_STAGES} from './festivals.js';
import {performanceStage} from './performance-visuals.js';

const $=id=>document.getElementById(id);
function readStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
const draft=readStorage('raplab-draft-v1',null),saved=readStorage('raplab-artists-v1',[]);
const artists=[{label:'Current draft',build:validBuild(draft)?draft:freshBuild()},...(Array.isArray(saved)?saved:[]).filter(x=>validBuild(x?.build)).map(x=>({label:x.build.name,build:x.build}))];
let build=artists[0].build;
const locations=[...VENUES.map(v=>({id:v.id,label:v.label,stage:performanceStage({venueId:v.id})})),
  {id:'tour-club',label:'Tour club',stage:performanceStage({venueId:'underground',touring:true})},
  ...Object.entries(FESTIVAL_STAGES).map(([id,profile])=>({id:`festival-${id}`,label:id==='summer'?'Summer festival':'Headline festival',
    stage:performanceStage({festivalStage:{id:`festival-${id}`,...profile}})}))];
$('location-select').replaceChildren(...locations.map(v=>new Option(v.label,v.id,v.id==='underground',v.id==='underground')));

$('artist-select').replaceChildren(...artists.map((a,i)=>{const o=document.createElement('option');o.value=i;o.textContent=i?a.label:`${a.label} — ${a.build.name.trim()||'THE UNKNOWN'}`;return o;}));
$('artist-select').onchange=e=>{build=artists[e.target.value].build;practiceControls(true);$('stage-start').textContent='Start freestyle';renderPanel();game.scene.getScene('freestyle').scene.restart(sceneData());e.target.blur();};

function renderPanel(){
  const era=ERAS.find(e=>e.id===build.era),s=freestyleSettings(build);
  $('stage-name').textContent=build.name.trim()||'THE UNKNOWN';$('stage-ovr').textContent=overall(build);
  $('stage-meta').textContent=`${build.scene.toUpperCase()} • ${era.label} • ${archetype(build).name.toUpperCase()}`;
  const effects={freestyle:`±${s.goodMs} ms window (±${s.perfectMs} ms for perfect)`,wordplay:'Adds to your score',delivery:'Adds to your score'};
  $('stage-ratings').replaceChildren(...Object.entries(RECIPE).map(([id,weight])=>{
    const a=ATTRIBUTES.find(a=>a.id===id),li=document.createElement('li');
    li.innerHTML=`<strong>${rating(build,id)}</strong><span><b></b><small></small></span><em>${Math.round(weight*100)}%</em>`;
    li.querySelector('b').textContent=`${a.label} · ${a.options[build.picks[id]].artist}`;li.querySelector('small').textContent=effects[id];
    return li;
  }));
  $('stage-result').innerHTML='<p class="stage-note">Finish a round to see how it would play in career mode.</p>';
}
function renderResult(r){
  practiceControls(false);$('stage-start').textContent='Run it back';
  const sign=n=>(n>=0?'+':'')+n,pct=n=>Math.round(n*100);
  $('stage-result').innerHTML=`<div class="stage-grade"><strong></strong><span>PERFORMANCE ${pct(r.performance)}</span></div>
    <dl><div><dt>Timing (70%)</dt><dd>${pct(r.accuracy)}</dd></div><div><dt>Ratings (30%)</dt><dd>${pct(r.ratings)}</dd></div>
    <div><dt>Perfect / good</dt><dd>${r.perfect} / ${r.good}</dd></div><div><dt>Missed / off beat</dt><dd>${r.miss} / ${r.strays}</dd></div>
    <div><dt>Max combo</dt><dd>${r.maxCombo}</dd></div><div><dt>Average timing</dt><dd>${r.meanOffsetMs>0?'+':''}${r.meanOffsetMs} ms</dd></div></dl>
    <div class="stage-outcome"><span>HYPE <b>${sign(r.hype)}</b></span><span>RESPECT <b class="${r.respect<0?'down':''}">${sign(r.respect)}</b></span></div><p class="stage-note"></p>`;
  $('stage-result').querySelector('.stage-grade strong').textContent=r.grade;$('stage-result').querySelector('p').textContent=r.caption;
}
function practiceControls(playing){for(const id of ['artist-select','location-select','instrumental-select','flow-select','stage-start'])$(id).disabled=playing;}
function sceneData(){const location=locations.find(v=>v.id===$('location-select').value)??locations[1];return {build,stage:location.stage,venueLine:`PRACTICE · ${location.label.toUpperCase()}`,
  freestyleAudio:{context:'practice',id:$('instrumental-select').value||undefined,flow:$('flow-select').value},onResult:renderResult,
  onReady:()=>practiceControls(false),
  onLoading:()=>{practiceControls(true);$('stage-audio-status').textContent='Loading the instrumental…';},
  onAudioError:()=>{practiceControls(false);$('stage-start').textContent='Retry instrumental';$('stage-audio-status').textContent='Instrumentals are unavailable. Retry when ready.';},
  onStart:({instrumental,bpm,flow})=>{practiceControls(true);$('stage-start').textContent='Freestyling…';
    $('stage-audio-status').textContent=`${instrumental.title} · ${instrumental.bpm} BPM · ${flow} flow (${bpm} cue BPM)`;
    $('stage-result').innerHTML='<p class="stage-note">Round in progress…</p>';}};}

renderPanel();
// Canvas text needs the web font loaded first; fall back after a short wait if it is unavailable.
await Promise.race([document.fonts.load('700 20px "Barlow Condensed"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,audio:{noAudio:true},backgroundColor:'#111311',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},banner:false});
practiceControls(true);
game.scene.add('freestyle',FreestyleScene,true,sceneData());
$('stage-start').onclick=()=>game.scene.getScene('freestyle').hit(performance.now());
for(const id of ['location-select','instrumental-select','flow-select'])$(id).onchange=()=>{practiceControls(true);$('stage-start').textContent='Start freestyle';game.scene.getScene('freestyle').scene.restart(sceneData());};
void freestyleInstrumentals.load().then(rows=>{
  $('instrumental-select').replaceChildren(new Option('Random · avoid repeats',''),...rows.filter(b=>b.contexts.includes('*')||b.contexts.includes('practice')).map(b=>new Option(`${b.title} · ${b.bpm} BPM`,b.id)));
  $('stage-audio-status').textContent='Choose an instrumental or let the DJ pick. Each round includes four count-in beats.';
}).catch(()=>{$('stage-audio-status').textContent='The library could not be loaded. Start freestyle to retry.';});
addEventListener('keydown',e=>{if(e.key==='Escape')location.href='index.html';});
$('stage-loading').remove();
window.raplabGame=game; // handy for debugging in the browser console
