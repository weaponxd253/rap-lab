// The Content Studio: a development page, never part of the published game (docs/content-pipeline.md).
// npm run dev, then open /content/studio/. The rules are the same ones the command line and the tests use.
import * as R from '../rules.js';
import {STATUSES,LYRIC_KINDS} from '../../content-format.js';
import {KINDS,TRAITS,CHECKS} from '../../dialogue.js';
import {MEMORIES} from '../../memories.js';
import {REGIONAL_MARKETS} from '../../music-data.js';
const $=id=>document.getElementById(id),label=t=>{const s=String(t).replaceAll('-',' ');return s[0].toUpperCase()+s.slice(1);};
const el=(tag,props={},...kids)=>{const n=document.createElement(tag);for(const [k,v]of Object.entries(props)){if(v==null||v===false)continue;if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k==='value')n.value=v;else n.setAttribute(k,v===true?'':v);}n.append(...kids.flat().filter(x=>x!=null&&x!==false));return n;};
const say=t=>{$('say').textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>$('say').textContent='',5000);};
const read=async f=>{const r=await fetch(f,{cache:'no-store'});if(!r.ok)throw new Error(`Could not read ${f}`);return r.json();};
const statusLabel=id=>STATUSES.find(s=>s.id===id)?.label??id;
let lib,tab='library',changes=new Map(),shown=40,editing=null,view={type:'lyrics',kind:'',status:'draft',era:'',q:''},form={type:'lyrics',kind:'two-bar',quantity:25,era:1,region:'',concept:'ambition',tone:'reflective',style:'boom-bap',complexity:50,situation:'',voice:'',notes:''},pasted='',result=null;
let reviewer='';try{reviewer=localStorage.getItem('content-studio-reviewer')??'';}catch{/* private window */}

async function open(){
  const manifest=await read('../manifests/manifest.json'),packs=await Promise.all(manifest.packs.map(async p=>({...p,data:await read(`../${p.path}`)}))),of=t=>packs.filter(p=>p.type===t).flatMap(p=>p.data.entries);
  const legacy=(await Promise.all(['packs/legacy-001.json'].map(f=>read(`../../assets/lyrics/${f}`).catch(()=>({entries:[]}))))).flatMap(p=>p.entries).map(e=>({...e,lines:e.lines??[e.text]}));
  lib={packs,legacy,entries:Object.fromEntries(Object.keys(R.TYPES).map(t=>[t,of(t)])),schema:await read('../../assets/lyrics/schema.json'),released:(await read('../manifests/released.json')).entries,licenses:(await read('../instrumentals/licenses.json')).licenses};recheck();
}
const now=e=>changes.get(e.id)??e,context=type=>({schema:lib.schema,licenses:lib.licenses,released:lib.released,existing:type==='lyrics'?lib.legacy:[]});
function recheck(){lib.issues=new Map();for(const t of Object.keys(R.TYPES))for(const x of R.validate(t,lib.entries[t].map(now),context(t))){if(!lib.issues.has(x.id))lib.issues.set(x.id,[]);lib.issues.get(x.id).push(x);}}
function draw(){for(const b of document.querySelectorAll('nav button'))b.toggleAttribute('aria-current',b.dataset.tab===tab);$('main').replaceChildren(...(tab==='library'?library():tab==='generate'?generate():progress()));$('bar').hidden=!changes.size;$('bar-text').textContent=`${changes.size} change${changes.size===1?'':'s'} not saved yet`;}
const pick=(name,value,options,on)=>el('label',{},name,el('select',{onchange:e=>on(e.target.value)},options.map(([v,t])=>el('option',{value:v,selected:String(v)===String(value)},t))));
const kindsOf=t=>t==='lyrics'?Object.entries(LYRIC_KINDS).map(([k,v])=>[k,v.label]):t==='dialogue'?Object.entries(KINDS).map(([k,v])=>[k,v.label]):[];

// ---------- the library ----------
const find=()=>lib.entries[view.type].filter(e=>{const n=now(e),era=view.era===''?null:R.ERA_PRESETS[view.era];return (!view.kind||n.kind===view.kind)&&(!view.status||(view.status==='problems'?lib.issues.has(e.id):n.status===view.status||changes.has(e.id)&&e.status===view.status))&&(!era||n.eraFrom<=(era.to??2099)&&(n.eraTo??2099)>=era.from)&&(!view.q||JSON.stringify(n).toLowerCase().includes(view.q.toLowerCase()));});
function library(){
  const set=k=>v=>{view[k]=v;if(k==='type')view.kind='';shown=40;draw();},list=find();
  const search=el('input',{type:'search',value:view.q,oninput:e=>{view.q=e.target.value;clearTimeout(search.t);search.t=setTimeout(()=>{draw();const i=$('main').querySelector('input[type=search]');i.focus();i.setSelectionRange(i.value.length,i.value.length);},250);}});
  return [el('div',{class:'filters'},pick('Type',view.type,Object.entries(R.TYPES).map(([k,v])=>[k,v.label]),set('type')),kindsOf(view.type).length?pick('Kind',view.kind,[['','All'],...kindsOf(view.type)],set('kind')):null,
      pick('Status',view.status,[['','All'],...STATUSES.map(s=>[s.id,s.label]),['problems','Needs a look']],set('status')),pick('Years',view.era,[['','All'],...R.ERA_PRESETS.map((x,i)=>[i,x.label])],set('era')),el('label',{},'Search',search),
      el('label',{},'Reviewer',el('input',{value:reviewer,placeholder:'Your name, for approvals',oninput:e=>{reviewer=e.target.value;try{localStorage.setItem('content-studio-reviewer',reviewer);}catch{/* not kept */}}}))),
    el('p',{class:'count'},`${list.length} ${list.length===1?'entry':'entries'}`),...list.slice(0,shown).map(card),list.length>shown?el('button',{onclick:()=>{shown+=40;draw();}},'Show more'):null].filter(Boolean);
}
const describe=e=>[e.id,kindsOf(view.type).find(([k])=>k===e.kind)?.[1],`${e.eraFrom}–${e.eraTo??'onward'}`,...(e.concepts??[]).map(label),...(e.situations??[]).map(label),...(e.tones??[]).map(label),e.voices?.length&&`For: ${e.voices.join(', ')}`,e.speakers?.length&&`Speaker: ${e.speakers.join(', ')}`,e.about&&`Remembers: ${MEMORIES[e.about]?.label??e.about}`,e.needs?.length&&`Only if: ${e.needs.map(n=>CHECKS[n]?.[0]??n).join('; ')}`,e.regions?.length&&e.regions.map(label).join(', '),e.complexity!=null&&`Complexity ${e.complexity}`,e.bpm&&`${[].concat(e.bpm).join('–')} BPM`,e.explicit&&'Explicit',e.review?.by&&`Approved by ${e.review.by}, ${e.review.date}`].filter(Boolean).join(' · ');
function move(e,status){
  if(status==='approved'){if(!reviewer.trim()){say('Add your name under Reviewer first.');return;}if((lib.issues.get(e.id)??[]).some(x=>x.level==='error')){say('Fix the problems before approving it.');return;}}
  const n={...now(e),status};if(status==='approved')n.review={by:reviewer.trim(),date:new Date().toISOString().slice(0,10)};else delete n.review;put(e,n);
}
function put(e,n){if(JSON.stringify(n)===JSON.stringify(e))changes.delete(e.id);else changes.set(e.id,n);recheck();draw();}
const NEXT={draft:[['approved','Approve'],['in-review','Discuss'],['archived','Reject']],'in-review':[['approved','Approve'],['draft','Back to draft'],['archived','Reject']],approved:[['draft','Undo approval']],released:[['archived','Retire']],archived:[['draft','Bring back']]};
function card(e){
  const n=now(e),words=view.type==='events'?`${n.title}\n${n.text}\n${n.choices.map(c=>`• ${c.label}: ${c.result}`).join('\n')}`:view.type==='instrumentals'?n.title:R.textOf(n);
  return el('article',{class:'entry'},el('div',{},el('p',{class:'words',text:words}),el('p',{class:'meta',text:describe(n)}),...(lib.issues.get(e.id)??[]).map(x=>el('p',{class:`issue ${x.level}`,text:x.text}))),
    el('div',{class:'moves'},el('span',{class:`status ${n.status}`,text:statusLabel(n.status)+(changes.has(e.id)?' (not saved)':'')}),el('div',{class:'moves'},changes.has(e.id)&&n.status!==e.status?el('button',{onclick:()=>{changes.delete(e.id);recheck();draw();}},'Undo'):NEXT[n.status].filter(([s])=>!(s==='draft'&&n.status==='archived'&&lib.released[e.id])).map(([s,t])=>el('button',{class:s==='approved'?'go':null,onclick:()=>move(e,s)},t)),n.status!=='archived'?el('button',{onclick:()=>{editing=editing===e.id?null:e.id;draw();}},'Revise'):null)),
    editing===e.id?editor(e,n):null);
}
function editor(e,n){
  const box=el('textarea',{class:'code','aria-label':`Revise ${e.id}`});box.value=JSON.stringify(n,null,2);
  return el('div',{class:'edit'},box,el('div',{class:'row'},el('button',{class:'go',onclick:()=>{let v;try{v=JSON.parse(box.value);}catch(x){say(`That isn't valid JSON: ${x.message}`);return;}if(!v||v.id!==e.id){say('Keep the same ID.');return;}
    // Changed words lose their approval, so a person looks at them again.
    if(JSON.stringify(R.content(view.type,v))!==JSON.stringify(R.content(view.type,e))){delete v.review;if(['approved','released'].includes(v.status))v.status='in-review';if(lib.released[e.id])v.version=e.version+1;}else v.status=n.status;editing=null;put(e,v);}},'Keep changes'),el('button',{onclick:()=>{editing=null;draw();}},'Cancel')));
}

// ---------- a new batch ----------
function nextId(type,kind){const pre=`${R.TYPES[type].prefix}-${(kind||'x').replaceAll('-','').slice(0,3).toUpperCase()}`,n=lib.entries[type].filter(e=>e.id.startsWith(pre)).map(e=>+e.id.slice(pre.length)||0);return pre+String(Math.max(0,...n)+1).padStart(4,'0');}
function promptText(){const era=R.ERA_PRESETS[form.era];return R.prompt({...form,quantity:Math.max(1,Math.min(200,+form.quantity||25)),complexity:+form.complexity,from:era.from,to:era.to,voices:form.voice?[form.voice]:[],startId:nextId(form.type,form.kind)},lib.schema);}
function generate(){
  const set=k=>v=>{form[k]=v;if(k==='type'){form.kind=kindsOf(v)[0]?.[0]??'';form.situation='';}if(k==='kind')form.situation='';draw();},opts=k=>lib.schema[k].map(x=>[x.id??x,x.label??label(x)]),soft=k=>e=>{form[k]=e.target.value;$('prompt').value=promptText();},ly=form.type==='lyrics',dg=form.type==='dialogue';
  const area=el('textarea',{id:'prompt',class:'code',readonly:true,'aria-label':'Generation prompt'});area.value=promptText();
  const paste=el('textarea',{class:'code','aria-label':'Paste the batch here',placeholder:'Paste the JSON here',oninput:e=>{pasted=e.target.value;result=null;}});paste.value=pasted;
  return [el('div',{class:'two'},el('section',{class:'panel'},el('h2',{},'1. Ask for a batch'),el('div',{class:'filters'},
      pick('Type',form.type,Object.entries(R.TYPES).map(([k,v])=>[k,v.label]),set('type')),ly||dg?pick('Kind',form.kind,kindsOf(form.type),set('kind')):null,pick('Years',form.era,R.ERA_PRESETS.map((x,i)=>[i,x.label]),set('era')),pick('Region',form.region,[['','Any'],...REGIONAL_MARKETS.map(r=>[r.id,r.name])],set('region')),
      ly?pick('Theme',form.concept,opts('concepts'),set('concept')):null,ly?pick('Tone',form.tone,opts('tones'),set('tone')):null,ly?pick('Style',form.style,opts('styles'),set('style')):null,dg?pick('Situation',form.situation,[['','First listed'],...(KINDS[form.kind]?.situations??[]).map(s=>[s,label(s)])],set('situation')):null,dg?pick('Speaker is',form.voice,[['','Anyone'],...TRAITS.map(t=>[t,label(t)])],set('voice')):null,
      ly?el('label',{},'Complexity, 0 to 100',el('input',{type:'number',min:0,max:100,value:form.complexity,oninput:soft('complexity')})):null,el('label',{},'How many',el('input',{type:'number',min:1,max:200,value:form.quantity,oninput:soft('quantity')}))),
      el('label',{},'Anything else to say',el('input',{value:form.notes,oninput:soft('notes')})),el('div',{class:'row'},el('button',{class:'go',onclick:async()=>{try{await navigator.clipboard.writeText(area.value);say('Prompt copied.');}catch{area.focus();area.select();say('Press Ctrl+C or Cmd+C to copy it.');}}},'Copy generation prompt')),el('div',{class:'row'},area)),
    el('section',{class:'panel'},el('h2',{},'2. Bring the answer in'),el('p',{class:'meta'},'It comes in as a draft. Nothing here is approved until somebody has read it.'),paste,el('div',{class:'row'},el('button',{onclick:checkBatch},'Check batch'),el('button',{class:'go',disabled:!result?.list||result.bad>0,onclick:importBatch},'Add to library')),results()))];
}
function checkBatch(){
  let v;try{v=JSON.parse(pasted.replace(/^\s*```(?:json)?|```\s*$/g,''));}catch(e){result={error:`That isn't valid JSON: ${e.message}`};draw();return;}
  const list=Array.isArray(v)?v:v?.entries;if(!Array.isArray(list)||!list.length){result={error:'Expected a list of entries.'};draw();return;}
  const type=v.type&&R.TYPES[v.type]?v.type:form.type,c=context(type),issues=R.validate(type,list,{...c,existing:[...c.existing,...lib.entries[type]],importing:true});result={type,list,issues,bad:new Set(issues.filter(x=>x.level==='error').map(x=>x.id)).size};draw();
}
function results(){if(!result)return null;if(result.error)return el('p',{class:'issue error',text:result.error});
  return el('div',{},el('p',{text:`${result.list.length} entries. ${result.bad?`${result.bad} need fixing before they can be added.`:'Ready to add.'}`}),...result.issues.slice(0,60).map(x=>el('p',{class:`issue ${x.level}`,text:`${x.id}: ${x.text}`})));}
async function post(body){const r=await fetch('/content/save',{method:'POST',headers:{'Content-Type':'application/json','X-Content-Studio':'1'},body:JSON.stringify(body)}).catch(()=>null);if(!r||r.status===404||r.status===405||r.status===501)return null;const v=await r.json().catch(()=>({}));if(!r.ok)throw new Error(v.error??'It could not be saved.');return v;}
const file=(name,v)=>{const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(v,null,2)],{type:'application/json'})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
async function importBatch(){
  const name=`batch-${new Date().toISOString().slice(0,16).replace(/[^0-9]/g,'')}`,batch={type:result.type,entries:result.list};
  try{const r=await post({batch,name});if(!r){file(`${name}.json`,batch);say(`Downloaded. Add it with: npm run content -- import ${name}.json`);return;}
    say(`Added ${r.added} drafts.`);const type=result.type;pasted='';result=null;await open();view={type,kind:'',status:'draft',era:'',q:''};tab='library';draw();}catch(e){say(e.message);}
}

// ---------- progress ----------
function progress(){
  const G={club:['electro','breakbeats','crunk'],trap:['trap','early-trap','modern-trap'],'old-school':['old-school','funk']},table=(title,rows)=>[el('h2',{},title),el('table',{},el('thead',{},el('tr',{},...['Kind','Written','Approved','First target'].map(t=>el('th',{scope:'col'},t)))),el('tbody',{},rows.map(([k,l,t])=>el('tr',{},el('td',{},k),el('td',{},String(l.length)),el('td',{},String(l.filter(e=>['approved','released'].includes(now(e).status)).length)),el('td',{},String(t))))))];
  const L=lib.entries;return [...table('Lyrics',Object.entries(R.TARGETS.lyrics).map(([k,[t]])=>[k==='intro+outro'?'Intros and outros':LYRIC_KINDS[k].label,L.lyrics.filter(e=>k==='intro+outro'?['intro','outro'].includes(e.kind):e.kind===k),t])),
    ...table('Dialogue',Object.entries(R.TARGETS.dialogue).map(([k,t])=>[KINDS[k].label,L.dialogue.filter(e=>e.kind===k),t])),...table('Instrumentals with audio',Object.entries(R.TARGETS.instrumentals).map(([k,t])=>[label(k),L.instrumentals.filter(e=>e.audio&&(G[k]??[k]).includes(e.genre)),t]))];
}

for(const b of document.querySelectorAll('nav button'))b.addEventListener('click',()=>{tab=b.dataset.tab;draw();});
$('discard').addEventListener('click',()=>{changes.clear();recheck();draw();});
const body=()=>({changes:[...changes].map(([id,entry])=>({id,entry}))});
$('download').addEventListener('click',()=>file('content-changes.json',body()));
$('save').addEventListener('click',async()=>{try{const r=await post(body());if(!r){file('content-changes.json',body());say('Saving needs npm run dev on this computer, so the changes were downloaded. Add them with: npm run content -- review content-changes.json');return;}changes.clear();await open();draw();say(`Saved ${r.saved}. Run npm run content -- release to put approved entries in the game.`);}catch(e){say(e.message);}});
addEventListener('beforeunload',e=>{if(changes.size)e.preventDefault();});
open().then(draw,e=>{$('main').textContent=`${e.message}. Start the game with npm run dev and open /content/studio/.`;});
