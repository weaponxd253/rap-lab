// Creating an artist in four steps and a last look, with the character on screen the whole time: walking, and close up.
// What they look like is d.outfit and d.body, in the wardrobe's terms (wardrobe.js); every change draws both pictures from the same choices.
import {DIFFICULTIES} from './difficulty.js';
import {ATTRIBUTES,ERAS,SCENES,GROUPS,PRESETS,BUDGET,freshBuild,spent,overall,canPick,archetype,validBuild,applyPreset} from './model.js';
import {LOOKS,baseLook} from './looks.js';
import * as W from './wardrobe.js';
import {ready,bust,thumb} from './artist-wear.js';
import * as Makeup from './makeup.js';
import {makeupFields} from './makeup-ui.js';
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
  {id:'grooming',label:'Grooming',render:renderGrooming},
  {id:'outfit',label:'Outfit',render:renderOutfit},
  {id:'identity',label:'Identity',render:renderIdentity,check:()=>!d.build.name.trim()?'Give your artist a stage name.':d.preset?null:'Pick a musical direction, or Custom to start from scratch.'},
  {id:'preview',label:'Last look',render:renderPreview}
];
const LAST=STEPS.length-1;
// The clothes and body of one of the three ready-made artists.
const fromLook=look=>({outfit:W.starting({build:{look}}),body:{face:null,skin:null,hair:null,hairColor:null}});
// A face, hair and hat that were made for each other. Artists from before the two kinds were kept apart can arrive mixed.
const tidy=x=>{const f=x.body.face??x.look??'hoodie',ok=W.cutsFor(f);if(x.body.hair&&!ok.some(h=>h.id===x.body.hair))x.body={...x.body,hair:W.readyMade(f)?null:'taper'};
  const hat=x.outfit.hat;if(W.readyMade(f)){const own=fromLook(f).outfit.hat;if((hat?.id??null)!==(own?.id??null))x.outfit={...x.outfit,hat:own};}
  else if(hat&&!W.hatFits(f,x.body.hair??W.DEFAULT_CUT,W.item(hat.id).shape))x.outfit={...x.outfit,hat:null};return x;};
const OWN_START=()=>({outfit:fromLook('hoodie').outfit,body:{face:'m1',skin:null,hair:'taper',hairColor:null}});
const fromBuild=b=>b.start?{outfit:W.starting({build:b}),body:{...fromLook(b.look).body,...b.start.body}}:fromLook(baseLook(b).id);

export function openCreate({fromDraft=false}={}){
  const draft=read(KEYS.draft,null),resume=read(KEYS.create,null),blank={v:2,step:0,visited:0,preset:null,ambition:'balanced',difficulty:'normal',sourceId:null};
  if(fromDraft&&validBuild(draft)){
    const build={...structuredClone(draft),look:baseLook(draft).id};d={...blank,visited:LAST,build,...fromBuild(build),preset:'custom'};
    history.replaceState(null,'','#new');
  }else if(resume&&validBuild(resume.build)&&Number.isInteger(resume.step)){
    d=resume;d.build.look=baseLook(d.build).id;
    if(d.v!==2)d={...blank,...d,v:2,step:0,visited:d.preset&&d.build.name.trim()?LAST:0,...fromLook(d.build.look)};
  }else{const build={...freshBuild(),name:''};d={...blank,build,...fromLook(build.look)};}
  Object.assign(d,tidy({look:d.build.look,outfit:d.outfit,body:d.body}));delete d.look;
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
// ---------- the two pictures ----------
const built=(change={})=>W.startBuild({...d.build,look:d.build.look},change.outfit??d.outfit,{...d.body,...change.body}),wearing=change=>built(change).wear??W.startWear(d.build,change?.outfit??d.outfit,{...d.body,...change?.body});
const still=matchMedia('(prefers-reduced-motion: reduce)'),show={turn:0,walk:!still.matches,mood:null,look:null,job:0,timer:0,step:0};
const TURNS=['facing you','facing left','from behind','facing right'],ROWS=[0,1,3,2],MOODS=[['neutral','Calm'],['pleased','Smiling'],['skeptical','Doubtful']];
function drawFigure(){
  const s=$('cc-sprite');s.style.backgroundPosition=`${(show.walk?show.step:0)*100/3}% ${ROWS[show.turn]*100/3}%`;
  clearTimeout(show.timer);if(show.walk&&!$('create').hidden)show.timer=setTimeout(()=>{show.step=(show.step+1)%4;drawFigure();},1000/7);
}
function drawArtist(){
  const job=++show.job,put=l=>{show.look=l;$('cc-portrait').style.backgroundImage=`url("${l.portraits}")`;$('cc-sprite').style.backgroundImage=`url("${l.sprite}")`;const c=document.querySelector('.fc-art');if(c)c.style.backgroundImage=`url("${l.portraits}")`;};
  if(!show.look)put(baseLook(d.build));
  // The old pictures stay until both new ones are ready, so they never disagree. Only the latest choice is shown.
  show.drawn=ready(built()).then(l=>{if(job===show.job)put(l);});
}
function drawControls(){
  const mood=show.mood??(d.step===LAST?'pleased':'neutral'),i=MOODS.findIndex(m=>m[0]===mood);$('cc-portrait').style.backgroundPosition=`${EXPRESSION_X[mood]} 0`;
  $('cc-tools').replaceChildren(
    el('button',{type:'button',class:'ghost-button',text:'⟲ Turn','aria-label':`Turn around. Now ${TURNS[show.turn]}`,onclick:()=>{show.turn=(show.turn+1)%4;drawFigure();drawControls();$('cc-tools').children[0].focus();}}),
    el('button',{type:'button',class:'ghost-button','aria-pressed':String(show.walk),text:'Walk',onclick:()=>{show.walk=!show.walk;show.step=0;drawFigure();drawControls();$('cc-tools').children[1].focus();}}),
    el('button',{type:'button',class:'ghost-button',text:MOODS[i][1],'aria-label':`Expression: ${MOODS[i][1]}. Change it`,onclick:()=>{show.mood=MOODS[(i+1)%3][0];drawControls();$('cc-tools').children[2].focus();}}));
}
function describe(){const w=wearing(),f=W.FACES.find(x=>x.id===w.face),h=W.HAIRS.find(x=>x.id===w.hair)?.label??'Hair under the cap',o=d.outfit;return `${W.FITS[f.fit]} artist, ${f.label.toLowerCase()}, ${h.toLowerCase()}, in ${[o.top,o.legs,o.hat].filter(Boolean).map(x=>W.item(x.id).name.toLowerCase()).join(', ')}${w.makeup?`, wearing ${Makeup.describe(w.makeup)}`:''}`;}
function renderCharacter(){
  const b=d.build,era=ERAS.find(e=>e.id===b.era),type=archetype(b);
  drawArtist();drawFigure();drawControls();$('cc-portrait').setAttribute('aria-label',describe());$('create').dataset.step=STEPS[d.step].id;
  $('cc-kicker').textContent=`${b.scene.toUpperCase()} · ${b.startYear??era.label} · AGE 18`;
  $('cc-name').textContent=b.name.trim()||'YOUR NAME';$('cc-name').classList.toggle('empty',!b.name.trim());
  $('cc-archetype').textContent=!d.preset?'Direction not set':type.name;
  $('cc-ovr').textContent=overall(b);
  $('cc-groups').replaceChildren(...GROUPS.map(g=>{const v=groupAverage(b,g);return el('div',{class:'bar-row'},el('span',{text:g.label}),el('div',{class:'track'},el('i',{style:{width:`${(v-50)*2}%`}})),el('b',{text:String(v)}));}));
}
function renderPanel(direction){
  const panel=$('create-panel'),step=STEPS[d.step];
  const body=el('div',{class:`panel-inner ${direction>0?'enter-forward':direction<0?'enter-back':''}`},
    el('div',{class:'eyebrow',text:d.step===LAST?'ONE LAST LOOK':`CREATE YOUR ARTIST · STEP ${d.step+1} OF ${STEPS.length}`}),...step.render());
  // On a phone the whole screen scrolls instead of the panel: a new step starts at the top of both.
  panel.replaceChildren(body);panel.scrollTop=0;if(direction)$('create').scrollTop=0;
}
function renderNav(){
  $('create-back').disabled=d.step===0;$('create-back').onclick=()=>goStep(d.step-1);
  const next=$('create-next'),last=d.step===LAST;$('create-surprise').hidden=d.step>2;$('create-surprise').onclick=surprise;
  next.textContent=last?'Begin career ↗':`Next: ${STEPS[d.step+1].label} →`;next.classList.toggle('begin',last);
  next.onclick=last?begin:()=>goStep(d.step+1);
  hint('');
}
function hint(text,warn=false){const h=$('create-hint');h.textContent=text;h.classList.toggle('warn',warn);}
const heading=(title,sub)=>[el('h2',{tabindex:'-1',text:title}),sub&&el('p',{class:'lede',text:sub})];

// Something about the look changed: keep it, draw it, and draw the choices again so they show it too.
function change(run){
  const hat=d.outfit.hat,cut=d.body.hair;run();Object.assign(d,tidy({look:d.build.look,outfit:d.outfit,body:d.body}));delete d.look;
  if(hat&&!d.outfit.hat&&cut!==d.body.hair&&!isReady())toast(`${W.hatBlocked({build:built()},hat.id)??''} The hat is off.`.trim());
  save();const f=document.activeElement?.dataset?.key,top=$('create-panel').scrollTop,all=$('create').scrollTop;renderCharacter();renderPanel(0);$('create-panel').scrollTop=top;$('create').scrollTop=all;if(f)document.querySelector(`[data-key="${CSS.escape(f)}"]`)?.focus({preventScroll:true});hint('');}
const face=()=>wearing().face,faceInfo=()=>W.FACES.find(f=>f.id===face()),hairNow=()=>{return wearing().hair;};
const field=(label,...kids)=>el('fieldset',{class:'cr-field'},el('legend',{text:label}),...kids);
// The small pictures wait for the two big ones, then come one at a time. A choice made meanwhile drops the ones no longer on screen.
// Until then a card keeps the picture it had.
const had=new Map(),waiting=[];let drawing=false;
function paintCard(i,pic,key){if(had.has(key))i.style.backgroundImage=had.get(key);waiting.push({i,pic,key});if(!drawing){drawing=true;setTimeout(drawCards);}}
// One at a time so the page stays quick, and what's on the screen first.
async function drawCards(){
  const seen=({i})=>{const r=i.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;};
  while(waiting.length){await show.drawn;const [{i,pic,key}]=waiting.splice(Math.max(0,waiting.findIndex(w=>w.i.isConnected&&seen(w))),1);if(!i.isConnected)continue;try{const u=await pic();had.set(key,i.style.backgroundImage=`url("${u}")`);}catch{}await new Promise(r=>setTimeout(r));}
  drawing=false;
}
// A card with a picture of you as you'd look.
function card({key,label,on,why=null,run,pic,sub=null}){
  const i=el('span',{class:'cr-pic'});if(pic)paintCard(i,pic,key);
  return el('button',{type:'button',class:'cr-card',role:'radio','aria-checked':String(on),'data-key':key,disabled:!!why,onclick:()=>change(run)},i,el('strong',{text:label}),why||sub?el('small',{text:why??sub}):null);
}
const cards=(label,...list)=>el('div',{class:'cr-cards',role:'radiogroup','aria-label':label},...list);
const dots=(label,key,items,now,run)=>el('div',{class:'cr-dots',role:'radiogroup','aria-label':label},...items.map(([v,name,paint])=>el('button',{type:'button',class:'wd-dot',role:'radio','aria-checked':String(now===v),'data-key':`${key}-${name}`,title:name,'aria-label':name,style:{background:paint},onclick:()=>change(()=>run(v))})),el('span',{class:'cr-now',text:items.find(([v])=>v===now)?.[1]??'As drawn'}));

// ---------- 1 appearance ----------
// Two ways in, and what you chose on one waits while you try the other.
const isReady=()=>W.readyMade(face()),setFace=id=>{d.body={...d.body,face:id};};
const swap=()=>{const back=d.other??(isReady()?OWN_START():fromLook(d.build.look));d.other={outfit:d.outfit,body:d.body};Object.assign(d,back);};
const PATHS=[['ready','Ready-made artist','Three artists painted whole. Change the colors and the clothes.'],['own','Build your own','Pick the body, face, hair and hat, piece by piece.']];
const toOwn=text=>el('div',{class:'cr-more'},el('p',{class:'cr-note',text}),el('button',{type:'button',class:'ghost-button','data-key':'to-own',text:'Build your own instead',onclick:()=>change(swap)}));
function renderAppearance(){
  const saved=loadArtists(),now=faceInfo(),made=isReady(),skin=wearing().skin;
  return [...heading('Who\'s stepping up?'),
    el('div',{class:'cr-paths',role:'radiogroup','aria-label':'How to start'},...PATHS.map(([id,label,line])=>{const on=(id==='ready')===made;return el('button',{type:'button',class:'cr-path',role:'radio','aria-checked':String(on),'data-key':`path-${id}`,onclick:()=>{if(!on)change(swap);}},el('strong',{text:label}),el('span',{text:line}));})),
    ...(made?[field('Artist',el('div',{class:'look-grid',role:'radiogroup','aria-label':'Ready-made artists'},...LOOKS.map(l=>{const on=face()===l.id;return el('button',{type:'button',class:'look-card',role:'radio','data-key':`look-${l.id}`,'data-look':l.id,'aria-checked':String(on),
      onclick:()=>{if(!on)change(()=>{d.build.look=l.id;Object.assign(d,fromLook(l.id));});}},el('span',{class:'look-portrait',style:{backgroundImage:`url("${l.portraits}")`}}),el('strong',{text:l.name}));})))]:[
    field('Body type',cards('Body type',...Object.entries(W.FITS).map(([fit,label])=>{const f=now.fit===fit?face():W.FACES.find(f=>f.fit===fit&&f.plain).id;return card({key:`fit-${fit}`,label,on:now.fit===fit,run:()=>setFace(f),pic:()=>figure({body:{face:f}})});}))),
    field('Face',cards('Face',...W.FACES.filter(f=>f.fit===now.fit&&f.plain).map(f=>card({key:`face-${f.id}`,label:f.label,on:face()===f.id,run:()=>setFace(f.id),pic:()=>bust(wearing({body:{face:f.id}}))}))))]),
    field('Skin tone',dots('Skin tone','skin',[...(W.SKINS.includes(W.drawnSkin(face()))?[]:[[W.drawnSkin(face()),'As drawn',W.drawnSkin(face())]]),...W.SKINS.map((s,i)=>[s,`Tone ${i+1} of ${W.SKINS.length}`,s])],skin,v=>{d.body={...d.body,skin:W.SKINS.includes(v)?v:null};})),
    saved.length?el('div',{class:'load-saved'},el('label',{},'Or bring back a saved artist',
      el('select',{id:'saved-select'},...saved.map(x=>el('option',{value:x.id,text:`${artistName(x.build)} · ${overall(x.build)} OVR`})))),
      el('button',{class:'ghost-button',type:'button',text:'Load',onclick:()=>{
        const x=saved.find(x=>x.id===$('saved-select').value);if(!x)return;
        // How they started, not what they wore at the end: those clothes were bought.
        const build={...structuredClone({...x.build,wear:undefined}),look:baseLook(x.build).id};d={...d,build,...tidy({look:build.look,...fromBuild(build)}),preset:'custom',sourceId:x.id,visited:LAST};delete d.look;delete d.other;save();renderAll(0);
        toast(`Loaded ${artistName(x.build)}. Check each step, or jump to the end.`);}})):null];
}
// You, standing, for the body cards.
async function figure(c){const l=await ready(built(c)),i=new Image();i.src=l.sprite;await i.decode();const o=document.createElement('canvas');o.width=o.height=200;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,256,384,33,0,133,200);return o.toDataURL();}

// ---------- 2 grooming ----------
function renderGrooming(){
  const h=hairNow(),hc=wearing().hairColor??null,bare=W.without(d.outfit,'hat'),made=isReady();
  return [...heading('Fresh out of the chair',made?'Pick a hair color. The barber in town can change it later.':'Pick a cut, a color and any makeup. All of it can change later.'),
    made?toOwn(`This artist is painted with this hair, so the cut stays. Build your own artist to choose from ${W.HAIRS.filter(x=>x.plain).length} cuts.`)
      :field('Hairstyle',cards('Hairstyle',...W.cutsFor(face()).map(x=>card({key:`hair-${x.id}`,label:x.label,on:h===x.id,run:()=>{d.body={...d.body,hair:x.id};},pic:()=>bust(wearing({outfit:bare,body:{hair:x.id,makeup:null}}))})))),
    h==='shaved'?null:field('Hair color',dots('Hair color','color',[[null,'As drawn',W.AS_MADE],...W.HAIR_COLOURS.map(c=>[c.hex,c.label,c.hex])],hc,v=>{d.body={...d.body,hairColor:v};})),
    d.outfit.hat&&!made?el('p',{class:'cr-note',text:'You\'re wearing a hat, so the pictures here leave it off.'}):null,
    ...(made?[]:renderMakeup(bare))];
}

// Makeup is for any artist you build. The pictures show each look and each kind of face paint on you.
function renderMakeup(bare){
  const now=d.body.makeup??null,put=m=>{d.body={...d.body,makeup:m};},on=m=>bust(wearing({outfit:bare,body:{makeup:m}}),true),paint=Makeup.shadeOf(now,'paint')??'white';
  return [field('Makeup',el('p',{class:'cr-note cr-lead',text:'Start from a look, then change any part of it. Or leave it off.'}),
      cards('Makeup looks',card({key:'mk-none',label:'None',on:!now,run:()=>put(null),pic:()=>on(null)}),...Makeup.LOOKS.map(l=>card({key:`mk-${l.label}`,label:l.label,on:Makeup.same(now,l.makeup),run:()=>put(Makeup.tidy(l.makeup)),pic:()=>on(l.makeup)})))),
    ...makeupFields({now,put:m=>change(()=>put(m)),only:['lips','shadow','liner','cheeks','light']}),
    field('Face paint',cards('Face paint',card({key:'fp-none',label:'None',on:!now?.paint,run:()=>put(Makeup.put(now,'paint',null)),pic:()=>on(Makeup.put(now,'paint',null))}),
      ...Makeup.PARTS.paint.styles.map(([id,label])=>card({key:`fp-${id}`,label,on:!!now?.paint&&Makeup.styleOf(now,'paint')===id,run:()=>put(Makeup.put(now,'paint',paint,id)),pic:()=>on(Makeup.put(now,'paint',paint,id))})))),
    ...(now?.paint?makeupFields({now,put:m=>change(()=>put(m)),only:['paint'],bare:true}):[])];
}

// ---------- 3 starting outfit ----------
const PARTS=[['top','Top'],['tee','T-shirt underneath'],['legs','Trousers and shorts'],['shoes','Sneakers'],['hat','Hat'],['chain','Chain']];
function renderOutfit(){
  const hex=c=>W.COLOURS[c]?.[1]??null,o=d.outfit;
  return [...heading('What\'s in the closet?','Free, and everybody chooses from the same clothes. The rest is in the shops once you have money.'),
    ...PARTS.map(([kind,label])=>{
      if(kind==='hat'&&isReady())return toOwn(o.hat?'The knit cap is part of this artist, so it stays on.':'This artist was painted without a hat. Artists you build yourself can wear any of them.');
      const bar=kind==='hat'?W.hatBlocked({build:built()},W.BASICS.find(x=>x.kind==='hat').id):null;if(bar)return field(label,el('p',{class:'cr-note',text:`${bar} Pick another cut in Grooming to wear one.`}));
      if(kind==='tee'&&W.covers(o))return null;
      const list=W.BASICS.filter(x=>x.kind===kind),on=o[kind],x=on&&W.item(on.id),no=kind==='chain'&&W.covers(o)?'Shows with a jacket or an open shirt.':null;
      const choose=(id,c)=>{d.outfit=W.withItem(d.outfit,id,c);if(W.covers(d.outfit))d.outfit=W.without(d.outfit,'chain');};
      return field(label,list.length>1||['hat','chain'].includes(kind)?cards(label,['hat','chain'].includes(kind)?card({key:`${kind}-none`,label:'None',on:!on,run:()=>{d.outfit=W.without(d.outfit,kind);}}):null,
        ...list.map(y=>card({key:`${kind}-${y.id}`,label:y.name,on:on?.id===y.id,why:no,run:()=>choose(y.id,on?.id===y.id?on.c:undefined),pic:()=>thumb(kind,y.shape,hex(on?.id===y.id?on.c:y.colours[0]))}))):null,
        x&&x.colours.length>1?dots(`Color of the ${x.name.toLowerCase()}`,kind,x.colours.map(c=>[c,c?W.colourName(c):'As it came',hex(c)??W.AS_MADE]),on.c??null,c=>choose(x.id,c)):null);
    })];
}
// Anything that goes together, and nothing that doesn't. Never the career's own dice.
function surprise(){
  const roll=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n,any=l=>l[roll(l.length)];
  change(()=>{
    if(d.step===0){if(isReady()){const l=any(LOOKS).id;d.build.look=l;Object.assign(d,fromLook(l));}else setFace(any(W.FACES.filter(f=>f.plain)).id);d.body.skin=any(W.SKINS);}
    if(d.step===1){if(!isReady())d.body.hair=any(W.cutsFor(face())).id;d.body.hairColor=roll(3)?null:any(W.HAIR_COLOURS).hex;if(!isReady())d.body.makeup=roll(2)?null:Makeup.tidy(any(Makeup.LOOKS).makeup);}
    if(d.step===2){let o=d.outfit;for(const [kind]of PARTS){if(kind==='hat'&&(isReady()||W.hatBlocked({build:built()},W.BASICS.find(x=>x.kind==='hat').id)))continue;if(['hat','chain'].includes(kind)&&roll(2)){o=W.without(o,kind);continue;}const x=any(W.BASICS.filter(x=>x.kind===kind));o=W.withItem(o,x.id,any(x.colours.length?x.colours:[null]));}d.outfit=W.covers(o)?W.without(o,'chain'):o;}
  });
}

// ---------- 4 identity ----------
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
      ...Music.MUSICAL_ERAS.map(e=>el('button',{type:'button',class:'era-card',role:'radio','data-era':e.id,'aria-checked':String(current.id===e.id),onclick:()=>{b.startYear=({pioneers:1984,golden:1992,expansion:2004,digital:2013,streaming:2018,independent:2026})[e.id];b.era=E.eraOf(b.startYear);keepPlace();}},
        el('strong',{text:e.label}),el('span',{text:`${e.from}–${e.to??'onward'}`}),el('small',{text:e.emphasis}))))),
    el('label',{class:'field'},el('span',{text:'EXACT STARTING YEAR'}),el('input',{type:'number',min:1984,max:2099,value:firstYear,'aria-label':'Starting year',onchange:e=>{const y=Number(e.target.value);if(!Number.isInteger(y)||y<1984||y>2099){e.target.value=String(firstYear);hint('Choose a year from 1984 to 2099.',true);return;}b.startYear=y;b.era=E.eraOf(y);keepPlace();}})),
    el('div',{class:'field'},el('span',{text:'MUSICAL DIRECTION'}),el('p',{class:'cr-note',text:'A starting set of influences built around one strength.'}),directions()),
    d.preset?el('details',{class:'cr-dna',open:d.dna??false,ontoggle:e=>{d.dna=e.target.open;save();}},el('summary',{text:`Adjust your strengths · ${BUDGET-spent(d.build)} of ${BUDGET} points left`}),...renderDna()):null];
}
// Draw this step again where it was scrolled to.
function keepPlace(){save();const top=$('create-panel').scrollTop,all=$('create').scrollTop;renderAll(0);$('create-panel').scrollTop=top;$('create').scrollTop=all;}

function directions(){
  return el('div',{class:'preset-grid',role:'radiogroup','aria-label':'Direction'},...PRESETS.map(p=>{
      const b=applyPreset(d.build,p.id),group=GROUPS.find(g=>g.id===p.id);
      return el('button',{type:'button',class:'preset-card',role:'radio','data-preset':p.id,'aria-checked':String(d.preset===p.id),onclick:()=>{
          if(d.preset&&d.preset!==p.id&&!samePicks(d.build.picks,PRESETS.find(x=>x.id===d.preset)?.picks??{})&&!confirm('This replaces the influences you picked. Continue?'))return;
          d.preset=p.id;d.build=applyPreset(d.build,p.id);if(p.id==='custom')d.dna=true;keepPlace();hint('');
          // A blank slate has points to spend, further down: go to them.
          if(p.id==='custom')document.querySelector('.cr-dna')?.scrollIntoView({block:'start'});}},
        el('div',{class:'preset-head'},el('strong',{text:p.label}),el('span',{class:'preset-ovr',text:`${overall(b)} OVR`})),
        el('span',{class:'preset-focus',text:group?`${group.label} focus`:p.id==='custom'?'Blank slate':'Balanced'}),
        el('p',{text:p.career}),
        el('div',{class:'mini-bars'},...GROUPS.map(g=>{const v=groupAverage(b,g);return el('div',{class:'bar-row'},el('span',{text:g.label}),el('div',{class:'track'},el('i',{style:{width:`${(v-50)*2}%`}})),el('b',{text:String(v)}));})));
    }));
}

// ---------- strengths ----------
function renderDna(){
  return [el('p',{class:'cr-note',text:`Pick an influence for each of the 12 skills. You have ${BUDGET} points: your own voice costs 1, a signature influence 3, an elite one 4.`}),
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
  document.querySelector('.cr-dna summary').textContent=`Adjust your strengths · ${BUDGET-spent(d.build)} of ${BUDGET} points left`;for(const c of document.querySelectorAll('.preset-card'))c.setAttribute('aria-checked',String(c.dataset.preset===d.preset));
  document.querySelector(`[data-attr="${id}"][data-option="${i}"]`)?.focus();
}
function renderDnaGroup(){$('dna-group').replaceChildren(...dnaCards());}

// ---------- a last look ----------
const pointsLeft=()=>BUDGET-spent(d.build);
function renderPreview(){
  const b=d.build,era=ERAS.find(e=>e.id===b.era),type=archetype(b),look=show.look??baseLook(b);
  return [...heading('Ready to go?','Check your artist, then choose what you want to be remembered for.'),
    el('div',{class:'final-card'},
      el('div',{class:'fc-art',style:{backgroundImage:`url("${look.portraits}")`,backgroundPosition:`${EXPRESSION_X.pleased} 0`},role:'img','aria-label':describe()}),
      el('div',{class:'fc-body'},
        el('div',{class:'fc-top'},el('div',{},el('span',{class:'fc-kicker',text:`${b.scene.toUpperCase()} · CLASS OF ${b.startYear??era.year}`}),el('strong',{class:'fc-name',text:artistName(b)}),el('span',{class:'fc-type',text:type.name})),
          el('div',{class:'fc-ovr'},el('strong',{text:String(overall(b))}),el('span',{text:'OVR'}))),
        el('div',{class:'fc-groups'},...GROUPS.map(g=>el('div',{},el('span',{class:'fc-group',text:g.label}),
          ...g.attributes.map(id=>{const a=ATTRIBUTES.find(a=>a.id===id);return el('div',{class:'fc-stat'},el('b',{text:String(rating(b,id))}),el('span',{text:a.short}));})))))),
    pointsLeft()?el('p',{class:'points-left',role:'status'},el('span',{text:`You still have ${pointsLeft()} strength point${pointsLeft()===1?'':'s'} to spend. They don't carry over into the career.`}),el('button',{type:'button',class:'ghost-button',text:'Spend them',onclick:()=>{d.dna=true;goStep(STEPS.findIndex(s=>s.id==='identity'));document.querySelector('.cr-dna')?.scrollIntoView({block:'start'});}})):null,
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
  const b=structuredClone(built());b.name=b.name.trim();
  const old=d.sourceId&&careers[d.sourceId];
  if(old&&!old.ended&&!confirm(`${artistName(old.build)} already has a career in progress (${C.dateLabel(old)}). Starting over replaces it. Continue?`))return;
  const id=saveArtist(b,d.sourceId);
  if(!id){toast('Could not save. Browser storage may be full or blocked.');return;}
  // The career it replaces goes first, or its later purchases would make the new one look out of date.
  if(old)await deleteCareer(id);
  careers[id]=G.startGuide(C.startCareer(b,{ambition:d.ambition,difficulty:d.difficulty,artistId:id}));R.ensure(careers[id]);L.ensure(careers[id]);touch(careers[id]);
  remove(KEYS.create);requestIntro();
  await fadeThrough(()=>go(`#career/${id}`,{replace:true}),250);
}
