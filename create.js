// Creating an artist in five steps, with the character on screen the whole time.
import {DIFFICULTIES} from './difficulty.js';
import {ATTRIBUTES,ERAS,SCENES,GROUPS,PRESETS,BUDGET,freshBuild,spent,overall,canPick,archetype,validBuild,applyPreset} from './model.js';
import {LOOKS,baseLook} from './looks.js';
import * as C from './career.js';
import {effects} from './effects.js';
import {$,el,artistName,toast,fadeThrough,EXPRESSION_X} from './ui.js';
import {KEYS,read,write,remove,loadArtists,saveArtist,careers,touch,deleteCareer} from './storage.js';
import {go} from './game.js';
import {requestIntro} from './play.js';
import * as G from './guide.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Music from './music-world.js';
import * as E from './era.js';
import {cityIllustration} from './music-art.js';

const rating=(b,id)=>ATTRIBUTES.find(a=>a.id===id).options[b.picks[id]].rating;
const groupAverage=(b,g)=>Math.round(g.attributes.reduce((n,id)=>n+rating(b,id),0)/3);
const samePicks=(a,b)=>ATTRIBUTES.every(x=>a[x.id]===b[x.id]);

let d=null,dnaTab=GROUPS[0].id;
function save(){write(KEYS.create,d);}

const STEPS=[
  {id:'appearance',label:'Appearance',render:renderAppearance},
  {id:'identity',label:'Identity',render:renderIdentity,check:()=>d.build.name.trim()?null:'Give your artist a stage name.'},
  {id:'direction',label:'Direction',render:renderDirection,check:()=>d.preset?null:'Pick a direction, or Custom to start from scratch.'},
  {id:'dna',label:'Artist DNA',render:renderDna},
  {id:'preview',label:'Career preview',render:renderPreview}
];

export function openCreate({fromDraft=false}={}){
  const draft=read(KEYS.draft,null),resume=read(KEYS.create,null);
  if(fromDraft&&validBuild(draft)){
    d={step:4,visited:4,build:{...structuredClone(draft),look:baseLook(draft).id},preset:'custom',ambition:'balanced',difficulty:'normal',sourceId:null};
    history.replaceState(null,'','#new');
  }else if(resume&&validBuild(resume.build)&&Number.isInteger(resume.step)){d=resume;d.build.look=baseLook(d.build).id;}
  else d={step:0,visited:0,build:{...freshBuild(),name:''},preset:null,ambition:'balanced',difficulty:'normal',sourceId:null};
  save();renderAll(0);
}

// ---------- the frame ----------
function renderAll(direction){renderSteps();renderCharacter();renderPanel(direction);renderNav();}
function blockedBefore(step){for(let i=0;i<step;i++){const r=STEPS[i].check?.();if(r)return {step:i,reason:r};}return null;}
function goStep(step){
  if(step===d.step)return;
  if(step>d.step){const b=blockedBefore(step);if(b){if(b.step!==d.step)goStep(b.step);hint(b.reason,true);return;}}
  const direction=Math.sign(step-d.step);d.step=step;d.visited=Math.max(d.visited,step);save();renderAll(direction);
  $('create-panel').querySelector('h2')?.focus({preventScroll:true});
}
function renderSteps(){
  $('steps').replaceChildren(...STEPS.map((s,i)=>el('li',{},el('button',{type:'button',class:i===d.step?'current':i<=d.visited?'done':'',
    'aria-current':i===d.step?'step':null,disabled:i>d.visited+1,onclick:()=>goStep(i)},el('span',{text:String(i+1).padStart(2,'0')}),s.label))));
}
function renderCharacter(){
  const b=d.build,look=baseLook(b),era=ERAS.find(e=>e.id===b.era),type=archetype(b);
  const portrait=$('cc-portrait');
  if(portrait.dataset.look!==look.id){portrait.dataset.look=look.id;portrait.classList.remove('swap');void portrait.offsetWidth;portrait.classList.add('swap');}
  portrait.style.backgroundImage=`url("${look.portraits}")`;portrait.setAttribute('aria-label',`${look.name} look`);
  portrait.style.backgroundPosition=`${EXPRESSION_X[d.step===4?'pleased':'neutral']} 0`;
  $('cc-sprite').style.backgroundImage=`url("${look.sprite}")`;
  $('cc-kicker').textContent=`${b.scene.toUpperCase()} · ${era.label} · AGE 18`;
  $('cc-name').textContent=b.name.trim()||'YOUR NAME';$('cc-name').classList.toggle('empty',!b.name.trim());
  $('cc-archetype').textContent=d.step<2&&!d.preset?'Direction not set':type.name;
  $('cc-ovr').textContent=overall(b);
  $('cc-groups').replaceChildren(...GROUPS.map(g=>{const v=groupAverage(b,g);return el('div',{class:'bar-row'},el('span',{text:g.label}),el('div',{class:'track'},el('i',{style:{width:`${(v-50)*2}%`}})),el('b',{text:String(v)}));}));
}
function renderPanel(direction){
  const panel=$('create-panel'),step=STEPS[d.step];
  const body=el('div',{class:`panel-inner ${direction>0?'enter-forward':direction<0?'enter-back':''}`},
    el('div',{class:'eyebrow',text:`STEP ${String(d.step+1).padStart(2,'0')} / 05 · ${step.label.toUpperCase()}`}),...step.render());
  panel.replaceChildren(body);panel.scrollTop=0;
}
function renderNav(){
  $('create-back').disabled=d.step===0;$('create-back').onclick=()=>goStep(d.step-1);
  const next=$('create-next'),last=d.step===STEPS.length-1;
  next.textContent=last?'Begin career ↗':`Next: ${STEPS[d.step+1].label} →`;next.classList.toggle('begin',last);
  next.onclick=last?begin:()=>goStep(d.step+1);
  hint(d.step===3?`${BUDGET-spent(d.build)} of ${BUDGET} points left`:'');
}
function hint(text,warn=false){const h=$('create-hint');h.textContent=text;h.classList.toggle('warn',warn);}
const heading=(title,sub)=>[el('h2',{tabindex:'-1',text:title}),sub&&el('p',{class:'lede',text:sub})];

// ---------- 01 appearance ----------
function renderAppearance(){
  const saved=loadArtists();
  return [...heading('Who\'s stepping up?','Pick your playable character. This is who walks into every room.'),
    el('div',{class:'look-grid',role:'radiogroup','aria-label':'Character'},...LOOKS.map(l=>el('button',{type:'button',class:'look-card',role:'radio','aria-checked':String(d.build.look===l.id),
      onclick:()=>{d.build.look=l.id;save();renderCharacter();for(const b of document.querySelectorAll('.look-card'))b.setAttribute('aria-checked',String(b.dataset.look===l.id));},'data-look':l.id},
      el('span',{class:'look-portrait',style:{backgroundImage:`url("${l.portraits}")`}}),el('strong',{text:l.name})))),
    saved.length?el('div',{class:'load-saved'},el('label',{},'Or bring back a saved artist',
      el('select',{id:'saved-select'},...saved.map(x=>el('option',{value:x.id,text:`${artistName(x.build)} · ${overall(x.build)} OVR`})))),
      el('button',{class:'ghost-button',type:'button',text:'Load',onclick:()=>{
        const x=saved.find(x=>x.id===$('saved-select').value);if(!x)return;
        d={...d,build:{...structuredClone({...x.build,wear:undefined}),look:baseLook(x.build).id},preset:'custom',sourceId:x.id,visited:4};save();renderAll(0);
        toast(`Loaded ${artistName(x.build)}. Check each step, or jump to the preview.`);}})):null];
}

// ---------- 02 identity ----------
function renderIdentity(){
  const b=d.build;
  const name=el('input',{id:'stage-name',maxlength:'28',autocomplete:'off',spellcheck:'false',placeholder:'Your stage name',value:b.name,
    oninput:e=>{b.name=e.target.value;save();renderCharacter();hint('');},onkeydown:e=>{if(e.key==='Enter')goStep(d.step+1);}});
  const choose=(key,value)=>{b[key]=value;save();renderCharacter();for(const x of document.querySelectorAll(`[data-${key}]`))x.setAttribute('aria-checked',String(x.dataset[key]===value));};
  const firstYear=b.startYear??ERAS.find(e=>e.id===b.era).year,current=Music.profile({startYear:firstYear,month:0});
  return [...heading('Make a name for yourself','This is the name on the posters. You can\'t change it once your career starts.'),
    el('label',{class:'field'},el('span',{text:'STAGE NAME'}),name),
    el('div',{class:'field'},el('span',{id:'scene-label',text:'HOMETOWN'}),el('div',{class:'chip-row',role:'radiogroup','aria-labelledby':'scene-label'},
      ...SCENES.map(s=>el('button',{type:'button',class:'chip hometown-choice',role:'radio','data-scene':s,'aria-checked':String(b.scene===s),onclick:()=>choose('scene',s)},cityIllustration(s),el('span',{text:s}))))),
    el('div',{class:'field'},el('span',{id:'era-label',text:'ERA · WHEN YOUR STORY STARTS'}),el('div',{class:'era-grid',role:'radiogroup','aria-labelledby':'era-label'},
      ...Music.MUSICAL_ERAS.map(e=>el('button',{type:'button',class:'era-card',role:'radio','data-era':e.id,'aria-checked':String(current.id===e.id),onclick:()=>{b.startYear=({pioneers:1984,golden:1992,expansion:2004,digital:2013,streaming:2018,independent:2026})[e.id];b.era=E.eraOf(b.startYear);save();renderAll(0);}},
        el('strong',{text:e.label}),el('span',{text:`${e.from}–${e.to??'onward'}`}),el('small',{text:e.emphasis}))))),
    el('label',{class:'field'},el('span',{text:'EXACT STARTING YEAR'}),el('input',{type:'number',min:1984,max:2099,value:firstYear,'aria-label':'Starting year',onchange:e=>{const y=Number(e.target.value);if(!Number.isInteger(y)||y<1984||y>2099){e.target.value=String(firstYear);hint('Choose a year from 1984 to 2099.',true);return;}b.startYear=y;b.era=E.eraOf(y);save();renderAll(0);}}))];
}

// ---------- 03 direction ----------
function renderDirection(){
  return [...heading('Choose your direction','A starting set of influences built around one strength. You can fine-tune every pick next.'),
    el('div',{class:'preset-grid',role:'radiogroup','aria-label':'Direction'},...PRESETS.map(p=>{
      const b=applyPreset(d.build,p.id),group=GROUPS.find(g=>g.id===p.id);
      return el('button',{type:'button',class:'preset-card',role:'radio','aria-checked':String(d.preset===p.id),onclick:()=>{
          if(d.preset&&d.preset!==p.id&&!samePicks(d.build.picks,PRESETS.find(x=>x.id===d.preset)?.picks??{})&&!confirm('This replaces the influences you picked. Continue?'))return;
          d.preset=p.id;d.build=applyPreset(d.build,p.id);save();renderAll(0);hint('');}},
        el('div',{class:'preset-head'},el('strong',{text:p.label}),el('span',{class:'preset-ovr',text:`${overall(b)} OVR`})),
        el('span',{class:'preset-focus',text:group?`${group.label} focus`:p.id==='custom'?'Blank slate':'Balanced'}),
        el('p',{text:p.career}),
        el('div',{class:'mini-bars'},...GROUPS.map(g=>{const v=groupAverage(b,g);return el('div',{class:'bar-row'},el('span',{text:g.label}),el('div',{class:'track'},el('i',{style:{width:`${(v-50)*2}%`}})),el('b',{text:String(v)}));})));
    }))];
}

// ---------- 04 DNA ----------
function renderDna(){
  return [...heading('Artist DNA',`Pick an influence for each of the 12 skills. You have ${BUDGET} points: your own voice costs 1, a signature influence 3, an elite one 4.`),
    el('div',{class:'points'},el('div',{class:'track big'},el('i',{id:'points-fill',style:{width:`${spent(d.build)/BUDGET*100}%`}})),el('span',{id:'points-text',text:`${spent(d.build)} / ${BUDGET} spent`})),
    el('div',{class:'group-tabs',role:'tablist'},...GROUPS.map(g=>el('button',{type:'button',role:'tab','aria-selected':String(dnaTab===g.id),'data-tab':g.id,
      onclick:()=>{dnaTab=g.id;renderDnaGroup();for(const t of document.querySelectorAll('.group-tabs button'))t.setAttribute('aria-selected',String(t.dataset.tab===g.id));}},
      el('strong',{text:g.label}),el('span',{class:'tab-avg','data-avg':g.id,text:String(groupAverage(d.build,g))})))),
    el('div',{id:'dna-group',class:'attr-list',role:'tabpanel'},...dnaCards())];
}
function dnaCards(){
  const g=GROUPS.find(g=>g.id===dnaTab);
  return g.attributes.map(id=>{
    const a=ATTRIBUTES.find(a=>a.id===id),pick=d.build.picks[id],fx=effects(id);
    return el('article',{class:'attr'},
      el('header',{},el('span',{class:'attr-icon',text:a.icon}),el('div',{},el('strong',{text:a.label}),el('span',{text:a.description})),el('b',{class:'attr-rating',text:String(a.options[pick].rating)})),
      el('ul',{class:'fx'},...fx.now.map(t=>el('li',{text:t})),fx.later.length?el('li',{class:'later',text:`Coming later: ${fx.later.join(', ')}`}):null),
      el('div',{class:'options',role:'radiogroup','aria-label':`${a.label} influence`},...a.options.map((o,i)=>{
        const affordable=canPick(d.build,id,i);
        return el('button',{type:'button',class:`option tier-${o.tier.toLowerCase()}`,role:'radio','aria-checked':String(pick===i),'data-attr':id,'data-option':String(i),
          disabled:!affordable&&pick!==i,title:!affordable&&pick!==i?'Not enough points':null,onclick:()=>pickOption(id,i)},
          el('strong',{text:o.artist}),el('span',{text:`${o.rating} · ${o.tier} · ${o.cost} pt${o.cost>1?'s':''}`}));
      })));
  });
}
function pickOption(id,i){
  if(!canPick(d.build,id,i))return;
  d.build.picks[id]=i;
  const match=PRESETS.find(p=>samePicks(p.picks,d.build.picks));d.preset=match?.id??'custom';
  save();renderDnaGroup();renderCharacter();
  $('points-fill').style.width=`${spent(d.build)/BUDGET*100}%`;$('points-text').textContent=`${spent(d.build)} / ${BUDGET} spent`;
  for(const g of GROUPS){const t=document.querySelector(`[data-avg="${g.id}"]`);if(t)t.textContent=groupAverage(d.build,g);}
  hint(`${BUDGET-spent(d.build)} of ${BUDGET} points left`);
  document.querySelector(`[data-attr="${id}"][data-option="${i}"]`)?.focus();
}
function renderDnaGroup(){$('dna-group').replaceChildren(...dnaCards());}

// ---------- 05 preview ----------
function renderPreview(){
  const b=d.build,era=ERAS.find(e=>e.id===b.era),type=archetype(b),look=baseLook(b);
  return [...heading('Ready to go?','Check your artist, then choose what you want to be remembered for.'),
    el('div',{class:'final-card'},
      el('div',{class:'fc-art',style:{backgroundImage:`url("${look.portraits}")`,backgroundPosition:`${EXPRESSION_X.pleased} 0`},role:'img','aria-label':look.name}),
      el('div',{class:'fc-body'},
        el('div',{class:'fc-top'},el('div',{},el('span',{class:'fc-kicker',text:`${b.scene.toUpperCase()} · CLASS OF ${b.startYear??era.year}`}),el('strong',{class:'fc-name',text:artistName(b)}),el('span',{class:'fc-type',text:type.name})),
          el('div',{class:'fc-ovr'},el('strong',{text:String(overall(b))}),el('span',{text:'OVR'}))),
        el('div',{class:'fc-groups'},...GROUPS.map(g=>el('div',{},el('span',{class:'fc-group',text:g.label}),
          ...g.attributes.map(id=>{const a=ATTRIBUTES.find(a=>a.id===id);return el('div',{class:'fc-stat'},el('b',{text:String(rating(b,id))}),el('span',{text:a.short}));})))))),
    el('p',{class:'start-line',text:`You start at 18 in ${b.startYear??era.year}, in a bedroom studio in ${b.scene}, with $${(DIFFICULTIES[d.difficulty]??DIFFICULTIES.normal).cash.toLocaleString('en-US')} and no fans.`}),
    el('div',{class:'field'},el('span',{id:'ambition-label',text:'YOUR AMBITION · HOW YOUR LEGACY IS SCORED'}),
      el('div',{class:'ambition-grid',role:'radiogroup','aria-labelledby':'ambition-label'},...Object.entries(C.AMBITIONS).map(([id,a])=>el('button',{type:'button',class:'chip ambition',role:'radio','data-ambition':id,'aria-checked':String(d.ambition===id),
        onclick:()=>{d.ambition=id;save();for(const x of document.querySelectorAll('[data-ambition]'))x.setAttribute('aria-checked',String(x.dataset.ambition===id));}},
        el('strong',{text:a.label}),el('span',{text:a.blurb}))))),
    el('div',{class:'field'},el('span',{id:'difficulty-label',text:'DIFFICULTY · STAYS WITH THIS CAREER'}),
      el('div',{class:'ambition-grid',role:'radiogroup','aria-labelledby':'difficulty-label'},...Object.entries(DIFFICULTIES).map(([id,a])=>el('button',{type:'button',class:'chip ambition',role:'radio','data-difficulty':id,'aria-checked':String((d.difficulty??'normal')===id),
        onclick:()=>{d.difficulty=id;save();for(const x of document.querySelectorAll('[data-difficulty]'))x.setAttribute('aria-checked',String(x.dataset.difficulty===id));document.querySelector('.start-line').textContent=`You start at 18 in ${b.startYear??era.year}, in a bedroom studio in ${b.scene}, with $${a.cash.toLocaleString('en-US')} and no fans.`;}},
        el('strong',{text:a.label}),el('span',{text:a.blurb})))))];
}
async function begin(){
  const blocked=blockedBefore(STEPS.length-1);if(blocked){goStep(blocked.step);hint(blocked.reason,true);return;}
  const b=structuredClone(d.build);b.name=b.name.trim();
  const old=d.sourceId&&careers[d.sourceId];
  if(old&&!old.ended&&!confirm(`${artistName(old.build)} already has a career in progress (${C.dateLabel(old)}). Starting over replaces it. Continue?`))return;
  const id=saveArtist(b,d.sourceId);
  if(!id){toast('Could not save. Browser storage may be full or blocked.');return;}
  // The career it replaces goes first, or its later purchases would make the new one look out of date.
  if(old)await deleteCareer(id);
  careers[id]=G.startGuide(C.startCareer(b,{ambition:d.ambition,difficulty:d.difficulty,artistId:id}));R.ensure(careers[id]);L.ensure(careers[id]);touch(careers[id]);
  remove(KEYS.create);requestIntro();
  await fadeThrough(()=>go(`#career/${id}`),250);
}
