import {LOOKS,baseLook} from './looks.js';
import {ATTRIBUTES,ERAS,BUDGET,freshBuild,spent,overall,canPick,ranked,archetype,validBuild,randomBuild} from './model.js';
const $=id=>document.getElementById(id);
const DRAFT_KEY='raplab-draft-v1', COLLECTION_KEY='raplab-artists-v1';
let build=freshBuild(),collection=[],selectedAttribute=null,toastTimer;
function readStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function writeStorage(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
const restored=readStorage(DRAFT_KEY,null);if(validBuild(restored))build=restored;
const saved=readStorage(COLLECTION_KEY,[]);if(Array.isArray(saved))collection=saved.filter(x=>validBuild(x?.build)&&typeof x.id==='string');
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500);}
function render(){
  $('artist-name').value=build.name;$('scene').value=build.scene;
  build.look=baseLook(build).id;const look=baseLook(build);
  $('looks').replaceChildren(...LOOKS.map(l=>{const button=document.createElement('button');button.className='look-button'+(build.look===l.id?' selected':'');button.setAttribute('aria-pressed',build.look===l.id);const thumb=document.createElement('span');thumb.className='look-thumb';thumb.style.backgroundImage=`url(${l.portraits})`;button.append(thumb,l.name);button.onclick=()=>{build.look=l.id;render();};return button;}));
  $('card-portrait').style.backgroundImage=`url(${look.portraits})`;$('card-portrait').setAttribute('aria-label',`${look.name} look`);
  $('eras').replaceChildren(...ERAS.map(era=>{const button=document.createElement('button');button.className='era-button'+(build.era===era.id?' selected':'');button.setAttribute('aria-pressed',build.era===era.id);button.textContent=era.label;const small=document.createElement('span');small.textContent=era.name;button.append(small);button.onclick=()=>{build.era=era.id;render();};return button;}));
  $('attributes').replaceChildren(...ATTRIBUTES.map(a=>{
    const option=a.options[build.picks[a.id]],button=document.createElement('button');
    button.className='attribute'+(option.cost===4?' is-elite':option.cost===3?' is-signature':'');
    button.setAttribute('aria-label',`${a.label}: ${option.artist}, ${option.rating}. Choose influence`);
    button.innerHTML=`<div class="attribute-top"><span class="attribute-icon" aria-hidden="true">${a.icon}</span><span class="attribute-score">${option.rating}</span></div><h3>${a.label}</h3><div class="attribute-influence">${option.artist}</div><span class="attribute-arrow" aria-hidden="true">↗</span><div class="attribute-bar"><span style="width:${option.rating}%"></span></div>`;
    button.onclick=()=>openInfluences(a.id);return button;
  }));
  $('points-left').innerHTML=`${BUDGET-spent(build)} <small>/ ${BUDGET}</small>`;
  const era=ERAS.find(e=>e.id===build.era),type=archetype(build),top=ranked(build);
  $('card-era').textContent=era.range;$('card-scene').textContent=`${build.scene.toUpperCase()} • CLASS OF ${era.year}`;
  $('card-name').textContent=build.name.trim()||'THE UNKNOWN';$('overall').textContent=overall(build);
  $('archetype').textContent='◇ '+type.name.toUpperCase();
  $('card-stats').replaceChildren(...ATTRIBUTES.map(a=>{const div=document.createElement('div');div.className='card-stat';div.innerHTML=`<strong>${a.options[build.picks[a.id]].rating}</strong> ${a.short}`;return div;}));
  const untouched=ATTRIBUTES.every(a=>build.picks[a.id]===0);
  $('sound-title').textContent=untouched?'A blank page. A world of potential.':type.name;
  $('sound-description').textContent=untouched?'Your influences will shape your strengths. Start drafting to find your signature.':type.description;
  $('strength-tags').replaceChildren(...top.filter(a=>build.picks[a.id]>0).slice(0,3).map(a=>{const tag=document.createElement('span');tag.textContent=a.label;return tag;}));
  $('saved-count').textContent=collection.length;
  writeStorage(DRAFT_KEY,build);
}
function openInfluences(id){
  selectedAttribute=id;const a=ATTRIBUTES.find(a=>a.id===id);
  $('dialog-title').textContent=a.label;$('dialog-description').textContent=a.description;
  $('influence-options').replaceChildren(...a.options.map((option,index)=>{
    const chosen=build.picks[id]===index,available=canPick(build,id,index),button=document.createElement('button');
    button.className='influence-option'+(chosen?' chosen':'');button.disabled=!available;
    button.setAttribute('aria-pressed',chosen);
    button.innerHTML=`<span class="option-score">${option.rating}</span><span class="option-copy"><strong>${option.artist}</strong><small>${option.tier}${chosen?' · Selected':''}</small></span><span class="option-cost">${option.cost} pts${!available?'<br><small>Over budget</small>':''}</span>`;
    button.onclick=()=>{if(!canPick(build,id,index))return;build.picks[id]=index;$('influence-dialog').close();render();document.querySelectorAll('.attribute')[ATTRIBUTES.findIndex(x=>x.id===id)].focus();};return button;
  }));
  $('influence-dialog').showModal();
}
$('close-dialog').onclick=()=>$('influence-dialog').close();
$('artist-name').addEventListener('input',event=>{build.name=event.target.value;$('card-name').textContent=build.name.trim()||'THE UNKNOWN';writeStorage(DRAFT_KEY,build);});
$('scene').onchange=event=>{build.scene=event.target.value;render();};
$('randomize').onclick=()=>{build=randomBuild();render();toast('A new sound. Make it your own.');};
$('save').onclick=()=>{
  if(!build.name.trim()){$('artist-name').focus();toast('Give your artist a stage name first.');return;}
  const entry={id:crypto.randomUUID(),build:structuredClone(build),savedAt:new Date().toISOString()};
  const duplicate=collection.find(x=>JSON.stringify(x.build)===JSON.stringify(build));
  if(duplicate){toast('This artist is already in your collection.');return;}
  const next=[entry,...collection];if(!writeStorage(COLLECTION_KEY,next)){toast('Browser storage is unavailable. Export your profile to keep it.');return;}
  collection=next;render();toast(`${build.name.trim()} added to your collection.`);
};
function renderCollection(){
  $('collection-list').replaceChildren();
  if(!collection.length){const p=document.createElement('p');p.className='empty-collection';p.textContent='Your collection starts here. Build an artist and hit Save artist to keep your first draft.';$('collection-list').append(p);return;}
  for(const entry of collection){
    const row=document.createElement('div');row.className='collection-item';
    const info=document.createElement('div'),name=document.createElement('strong'),details=document.createElement('p');
    name.textContent=entry.build.name;details.textContent=`${overall(entry.build)} OVR · ${archetype(entry.build).name} · ${entry.build.era}`;info.append(name,details);
    const load=document.createElement('button');load.textContent='Load';load.setAttribute('aria-label',`Load ${entry.build.name}`);load.onclick=()=>{build=structuredClone(entry.build);render();$('collection-dialog').close();toast('Artist loaded into the studio.');};
    const remove=document.createElement('button');remove.className='delete';remove.textContent='Delete';remove.setAttribute('aria-label',`Delete ${entry.build.name}`);remove.onclick=()=>{
      const next=collection.filter(x=>x.id!==entry.id);if(!writeStorage(COLLECTION_KEY,next)){toast('Could not update browser storage.');return;}collection=next;render();renderCollection();toast('Artist removed from your collection.');
    };row.append(info,load,remove);$('collection-list').append(row);
  }
}
$('collection-nav').onclick=()=>{renderCollection();$('collection-dialog').showModal();};
$('close-collection').onclick=()=>$('collection-dialog').close();
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
$('take-stage').onclick=event=>{if(!build.name.trim()){event.preventDefault();$('artist-name').focus();toast('Give your artist a stage name first.');return;}writeStorage(DRAFT_KEY,build);};
$('export').onclick=()=>{
  const era=ERAS.find(e=>e.id===build.era);
  const profile={game:'Rap Lab',version:1,...build,startingAge:18,startingYear:era.year,overall:overall(build),archetype:archetype(build).name,draftPoints:spent(build),attributes:ATTRIBUTES.map(a=>({attribute:a.label,...a.options[build.picks[a.id]]})),ratingsNote:'Original subjective game-design ratings; not objective evaluations. Era is profile metadata in this artist-builder version.'};
  const url=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=(build.name.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'artist')+'-profile.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Artist profile exported.');
};
render();
