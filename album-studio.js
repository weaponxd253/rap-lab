// The album studio: unfinished projects, running orders and the cohesion engine. Pure rules on the saved career.
// One engine judges the player's projects and the rivals'. It asks whether the order means something,
// not whether the songs sound alike: a project that sets out to be diverse is judged on its range.
import * as C from './career.js';
import * as B from './beats.js';
import * as Relations from './producer-relations.js';
import {COHESION_WEIGHTS,COHESION_LABELS,COHESION_TIERS,PROJECT_TYPES,projectType,TRACK_ROLES,INTERLUDES,MAX_INTERLUDES,MAX_PROJECTS,directionOf} from './artistry-data.js';
import {dnaOf,fulfilment,themeFamily,toneFamily,styleOf} from './song-dna.js';
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round,mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
const deviation=xs=>{const m=mean(xs);return Math.sqrt(mean(xs.map(x=>(x-m)**2)));};
const songOf=(state,id)=>state.songs.find(s=>s.id===id);

// ---------- drafts ----------
export const drafts=state=>state.artistry.projects.filter(p=>p.status==='draft');
export const project=(state,id)=>state.artistry.projects.find(p=>p.id===id)??null;
function editable(state,id){const p=project(state,id);if(!p)throw new Error('That project is gone.');if(p.status!=='draft')throw new Error('That project is already out.');return p;}
const touch=(state,p)=>{p.updated=C.weekIndex(state);return p;};
export function create(state,{type='studio',title=''}={}){
  if(state.ended)throw new Error('This career has ended.');if(!PROJECT_TYPES.some(t=>t.id===type))throw new Error('Choose a project type.');
  if(drafts(state).length>=MAX_PROJECTS)throw new Error('Finish or delete an unfinished project first.');
  const a=state.artistry,p={id:a.nextProjectId++,title:cleanTitle(title),type,vision:'focused',partner:null,items:[],singles:[],nextInterlude:1,status:'draft',created:C.weekIndex(state)};a.projects.push(p);return touch(state,p);
}
const cleanTitle=t=>String(t??'').replace(/\s+/g,' ').trim().slice(0,60);
export function remove(state,id){if(rolling(state,editable(state,id)))throw new Error('It\'s rolling out. Call that off first.');state.artistry.projects=state.artistry.projects.filter(p=>p.id!==id);}
export function update(state,id,changes){
  const p=editable(state,id);
  if('title' in changes)p.title=cleanTitle(changes.title);
  if('type' in changes){const t=PROJECT_TYPES.find(x=>x.id===changes.type);if(!t)throw new Error('Choose a project type.');p.type=t.id;p.items=p.items.filter(i=>i.kind!=='song'||!songBlocked(state,p,songOf(state,i.songId)));if(t.catalogue)p.singles=[];if(!t.partner)p.partner=null;}
  if('vision' in changes){if(!['focused','diverse'].includes(changes.vision))throw new Error('Choose one sound or a wide range.');p.vision=changes.vision;}
  if('partner' in changes){if(changes.partner&&!state.songs.some(x=>x.beat?.producer===changes.partner))throw new Error('Choose a producer you\'ve recorded with.');p.partner=changes.partner||null;}
  prune(p);return touch(state,p);
}
const prune=p=>{const ids=p.items.filter(i=>i.kind==='song').map(i=>i.songId);p.singles=p.singles.filter(id=>ids.includes(id));};
// Why a song can't go on this project, or null.
export function songBlocked(state,p,song){
  const t=projectType(p.type);if(!song)return 'Unknown song.';
  if(t.catalogue){
    if(song.status!=='released')return 'A compilation collects songs already out.';
    if(song.masters==='label'&&song.label&&song.label!==state.deal?.label)return 'Your old label owns this recording.';
    return state.month-song.releasedMonth<12?'A compilation needs songs at least a year old.':null;
  }
  if(song.status==='recorded')return null;
  if(song.status==='released'){
    if(song.album||onAlbum(state,song.id))return 'Already on an album.';
    if(song.masters==='label'&&song.label&&song.label!==state.deal?.label)return 'Your old label owns this recording.';
    return state.month-song.releasedMonth<=18?null:'This single is too old to lead a new project. Save it for a compilation.';
  }
  return song.status==='scheduled'?'Already scheduled as a single.':'Record it first.';
}
const onAlbum=(state,songId)=>(state.albums??[]).some(a=>a.type!=='compilation'&&a.songIds.includes(songId));
export function catalogue(state,p){return state.songs.filter(s=>!songBlocked(state,p,s)&&!p.items.some(i=>i.songId===s.id));}
export function addSong(state,id,songId,at=null){
  const p=editable(state,id),t=projectType(p.type);if(p.items.some(i=>i.songId===songId))throw new Error('Already on the project.');
  const why=songBlocked(state,p,songOf(state,songId));if(why)throw new Error(why);
  if(p.items.filter(i=>i.kind==='song').length>=t.max)throw new Error(`No more than ${t.max} songs on ${/^[AEIOU]/.test(t.label)?'an':'a'} ${t.label.replace(/^[A-Z](?![A-Z])/,c=>c.toLowerCase())}.`);
  place(p,{kind:'song',songId},at);return touch(state,p);
}
export function addInterlude(state,id,kind,at=null){
  const p=editable(state,id),d=INTERLUDES.find(i=>i.id===kind);if(!d)throw new Error('Choose an interlude.');
  if(p.items.filter(i=>i.kind==='interlude').length>=MAX_INTERLUDES)throw new Error(`No more than ${MAX_INTERLUDES} interludes.`);
  place(p,{kind:'interlude',id:`i${p.nextInterlude++}`,interlude:kind},at);return touch(state,p);
}
const place=(p,item,at)=>p.items.splice(at==null?p.items.length:clamp(at,0,p.items.length),0,item);
export function removeItem(state,id,index){const p=editable(state,id);if(!p.items[index])throw new Error('Nothing there.');p.items.splice(index,1);prune(p);return touch(state,p);}
export function move(state,id,from,to){const p=editable(state,id);if(!p.items[from]||!Number.isInteger(to)||to<0||to>=p.items.length)throw new Error('Can\'t move it there.');const [x]=p.items.splice(from,1);p.items.splice(to,0,x);return touch(state,p);}
export function setRole(state,id,index,role){const p=editable(state,id),i=p.items[index];if(i?.kind!=='song')throw new Error('Choose a song.');if(role&&!TRACK_ROLES.some(r=>r.id===role))throw new Error('Choose a role.');if(role)i.role=role;else delete i.role;return touch(state,p);}
export const MAX_SINGLES=2;
export function toggleSingle(state,id,songId){
  const p=editable(state,id),s=songOf(state,songId);if(!p.items.some(i=>i.songId===songId))throw new Error('Put it on the project first.');
  if(projectType(p.type).catalogue)throw new Error('A compilation has no new singles.');if(s?.status==='released')throw new Error('This one is already out as a single.');
  if(p.singles.includes(songId))p.singles=p.singles.filter(x=>x!==songId);else{if(p.singles.length>=MAX_SINGLES)throw new Error(`Promote up to ${MAX_SINGLES} singles.`);p.singles.push(songId);}
  return touch(state,p);
}
// Back to the order the songs were made in: interludes go, roles go back to automatic.
export function reset(state,id){const p=editable(state,id);p.items=p.items.filter(i=>i.kind==='song').sort((a,b)=>a.songId-b.songId).map(i=>({kind:'song',songId:i.songId}));return touch(state,p);}

// ---------- a place to start ----------
// The songs a project of this kind could hold today, best first. Songs waiting on another desk stay there.
function usable(state,type){
  const busy=new Set(drafts(state).flatMap(p=>p.items.map(i=>i.songId))),t=projectType(type),songs=state.songs.filter(s=>!busy.has(s.id)&&!songBlocked(state,{type,items:[]},s)).sort((a,b)=>(b.quality??0)-(a.quality??0)||a.id-b.id);
  if(t.catalogue)return songs.slice(0,t.sweet[1]);
  const fresh=songs.filter(s=>s.status==='recorded').slice(0,t.sweet[1]),out=songs.filter(s=>s.status==='released').slice(0,Math.min(fresh.length,t.sweet[1]-fresh.length));
  return [...fresh,...out];
}
// A decent running order, not the best one: strong first and last, the rest as they were made. Finding better is the job.
function firstOrder(state,songs){
  if(songs.length<3)return songs;
  const t=songs.map(s=>({s,dna:dnaOf(state,s)})),pick=f=>t.splice(t.indexOf([...t].sort((a,b)=>f(b)-f(a)||a.s.id-b.s.id)[0]),1)[0].s,first=pick(opens),last=pick(closes);
  return [first,...t.map(x=>x.s).sort((a,b)=>a.id-b.id),last];
}
export const suggestFor=(state,type)=>firstOrder(state,usable(state,type)).map(s=>s.id);
// What to do on an empty shelf: {type, songIds} to start with, or what's missing: {type, have, need, written}.
export function suggest(state){
  const n=usable(state,'studio').length,full=projectType('studio'),small=projectType('ep'),written=state.songs.filter(s=>s.status==='written').length;
  const type=n>=full.min?'studio':'ep',songIds=suggestFor(state,type);
  return songIds.length>=small.min?{type,songIds,more:type==='ep'?full.min-n:0}:{type:'ep',songIds:[],have:songIds.length,need:small.min-songIds.length,written};
}
export function fill(state,id){
  const p=editable(state,id);if(p.items.length)throw new Error('There are songs on the desk already.');
  const ids=suggestFor(state,p.type);if(!ids.length)throw new Error('There are no songs ready for this yet.');
  p.items=ids.map(songId=>({kind:'song',songId}));return touch(state,p);
}
export function startSuggested(state){const s=suggest(state);if(!s.songIds.length)throw new Error('There are no songs ready for this yet.');const p=create(state,{type:s.type});return fill(state,p.id);}

// ---------- the tracks as the engine hears them ----------
export function tracksOf(state,p){
  return p.items.map((item,index)=>{
    if(item.kind==='interlude'){const d=INTERLUDES.find(i=>i.id===item.interlude)??INTERLUDES[0];return {kind:'interlude',index,id:item.id,interlude:d.id,title:d.label,energy:d.energy,emotion:d.emotion};}
    const s=songOf(state,item.songId);return s?{...trackOf(s,dnaOf(state,s)),index,role:item.role??null,single:p.singles.includes(s.id)||s.status==='released'&&p.type!=='compilation'}:null;
  }).filter(Boolean);
}
export function trackOf(s,dna){
  return {kind:'song',songId:s.id,title:s.title,type:s.type,dna,energy:dna.energy,emotion:dna.emotional,quality:s.quality??s.critic??60,production:dna.production,style:styleOf(s),producer:s.beat?.producer??null,
    concept:s.lyricDraft?.concept??s.musicIntent?.concept??null,second:s.lyricDraft?.secondaryConcept||null,family:themeFamily(s),tone:toneFamily(s),direction:s.direction??null,fulfilment:s.dna?.locked?s.dna.fulfilment:fulfilment(s,dna)};
}
// The part each track plays: opener and closer by position, the rest by what they are, unless you say otherwise.
export function roles(tracks){
  const songs=tracks.filter(t=>t.kind==='song'),middle=songs.slice(1,-1),heart=[...middle].sort((a,b)=>b.emotion-a.emotion)[0];
  return tracks.map(t=>t.kind==='interlude'?'interlude':t===songs[0]?'opener':t===songs.at(-1)&&songs.length>1?'closer':t.role?t.role:t.single?'single':t===heart&&t.emotion>=62?'centerpiece'
    :t.type==='experimental'||t.dna.experimentation>=74?'experiment':t.type==='storytelling'||t.dna.narrative>=72?'story':t.energy>=68?'energy':t.type==='commercial'?'single':'story');
}

// ---------- cohesion ----------
// Several shapes work. The engine finds the one a running order is closest to instead of asking for a single right one.
const ARCS=[
  {id:'journey',label:'Rise, fall and return',at:t=>.55+.45*Math.sin(Math.PI*(2.2*t+.1))+(t>.8?.2:0)},
  {id:'climb',label:'Slow climb',at:t=>t},{id:'descent',label:'Long comedown',at:t=>1-t},
  {id:'peak',label:'Build to a peak, then let go',at:t=>1-Math.abs(t-.65)/.65},
  {id:'valley',label:'Down to the heart, then back up',at:t=>Math.abs(t-.5)*2},
  {id:'waves',label:'Waves',at:t=>.5+.5*Math.cos(t*Math.PI*4)}
];
function correlation(a,b){const x=mean(a),y=mean(b);let n=0,p=0,q=0;for(let i=0;i<a.length;i++){n+=(a[i]-x)*(b[i]-y);p+=(a[i]-x)**2;q+=(b[i]-y)**2;}return p&&q?n/Math.sqrt(p*q):0;}
const thread=(a,b)=>a.concept&&(a.concept===b.concept)?1:a.concept&&(a.concept===b.second||b.concept===a.second)?.9:a.family&&a.family===b.family?.72:a.tone&&a.tone===b.tone?.3:!a.concept||!b.concept?(a.type===b.type?.5:.35):.1;
export function thematic(songs,vision){
  const pairs=[];songs.forEach((a,i)=>songs.slice(i+1).forEach(b=>pairs.push(thread(a,b))));
  const close=clamp(22+90*mean(pairs));if(vision!=='diverse')return close;
  // A wide album needs a thread from one song to the next, not one subject.
  const links=songs.slice(1).map((s,i)=>Math.max(thread(songs[i],s),songs[i].producer&&songs[i].producer===s.producer?.6:0,songs[i].tone&&songs[i].tone===s.tone?.6:0));
  return Math.max(close,clamp(40+66*mean(links)));
}
// Track to track: a change you can feel, without falling off a cliff. An interlude makes a big turn feel intended.
// Then the places that matter: how it opens, where the single sits, where the heart is and how it ends.
export function sequencing(tracks,{vision='focused'}={}){
  const songs=tracks.filter(t=>t.kind==='song');if(songs.length<2)return {score:40,notes:[]};
  const notes=[],steps=[],n=songs.length;
  for(let i=1;i<tracks.length;i++){const a=tracks[i-1],b=tracks[i],gap=Math.abs(b.energy-a.energy)*.7+Math.abs(b.emotion-a.emotion)*.3,bridge=a.kind==='interlude'||b.kind==='interlude',limit=bridge?38:vision==='diverse'?26:19;
    const s=gap<4.5?52+gap*10:gap<=limit?100:clamp(100-(gap-limit)*3,10,100);steps.push(s);if(s<62&&gap>limit&&!bridge)notes.push({kind:'jump',at:i,text:`"${a.title}" into "${b.title}" is a hard turn. An interlude or a track between them would help.`});}
  let runs=0;for(let i=2;i<n;i++){const three=songs.slice(i-2,i+1),e=three.map(s=>s.energy);if(three.every(s=>s.type===three[0].type)&&Math.max(...e)-Math.min(...e)<6){runs++;if(runs===1)notes.push({kind:'flat',at:i,text:`Three alike in a row around "${songs[i-1].title}". The middle drags.`});}}
  // A place is judged against the songs you actually have: the best one for the job scores full marks.
  const rank=(s,value)=>{const better=songs.filter(x=>value(x)>value(s)+2).length;return clamp(100-better*62/Math.max(2,n*.55),25,100);};
  const opening=rank(songs[0],opens),closing=rank(songs.at(-1),closes),middle=songs.slice(1,-1),heart=[...middle].sort((a,b)=>b.emotion-a.emotion)[0],where=heart?songs.indexOf(heart)/(n-1):.5;
  const single=songs.findIndex(s=>s.single),lead=single>=0?single:songs.indexOf([...songs].sort((a,b)=>b.dna.hook+b.dna.commercial-a.dna.hook-a.dna.commercial)[0]),far=lead/(n-1);
  const singled=far<=.62?100:far<=.8?68:40,hearted=where>=.4?100:where>=.25?72:45;
  if(opening<62)notes.push({kind:'opener',text:`"${[...songs].sort((a,b)=>opens(b)-opens(a))[0].title}" would open it harder.`});
  if(closing<62)notes.push({kind:'closer',text:`"${[...songs].sort((a,b)=>closes(b)-closes(a))[0].title}" would leave people with more.`});
  if(singled<70&&n>3)notes.push({kind:'late-single',text:`"${songs[lead].title}" is the one people will come for. Bring it forward.`});
  if(hearted<70&&n>4)notes.push({kind:'heart',text:`"${heart.title}" is the heart of it, and it comes too soon.`});
  let speech=0;const spoken=tracks.length-n;if(spoken>n/3){speech+=9;notes.push({kind:'interludes',text:'Too many interludes for this many songs.'});}
  if(tracks.some((t,i)=>i&&t.kind==='interlude'&&tracks[i-1].kind==='interlude')){speech+=6;notes.push({kind:'interludes',text:'Two interludes back to back stop the record.'});}
  return {score:clamp(.5*mean(steps)+.5*(opening*.3+closing*.3+singled*.2+hearted*.2)-runs*6-speech),notes};
}
const opens=s=>Math.max((s.dna.energy+s.dna.hook)/2,(s.dna.narrative+s.dna.authenticity)/2,(s.dna.lyrical+s.dna.originality)/2);
const closes=s=>Math.max((s.dna.emotional+s.dna.timeless)/2,(s.dna.narrative+s.dna.emotional)/2,(s.dna.energy+s.dna.timeless)/2-2);
export function emotionalArc(tracks){
  const line=tracks.map(t=>.62*t.energy+.38*t.emotion);if(line.length<3)return {score:45,arc:null,line};
  const range=Math.max(...line)-Math.min(...line),n=line.length-1,best=ARCS.map(a=>({...a,fit:correlation(line,line.map((_,i)=>a.at(i/n)))})).sort((a,b)=>b.fit-a.fit)[0];
  const songs=tracks.filter(t=>t.kind==='song'),heart=[...tracks.keys()].filter(i=>tracks[i].kind==='song').sort((a,b)=>tracks[b].emotion-tracks[a].emotion)[0],where=heart/n,peak=mean([...songs].sort((a,b)=>b.emotion-a.emotion).slice(0,2).map(s=>s.emotion));
  return {score:clamp(26+52*Math.max(0,best.fit)*Math.min(1,range/11)+(where>=.3&&where<=1?9:0)+clamp((peak-55)*.5,0,13)),arc:{id:best.id,label:range<5?'A flat line':best.label},line,range};
}
function bookends(tracks,songs){
  const opener=opens(songs[0]),closer=closes(songs.at(-1));
  const tied=songs[0].concept&&(songs[0].concept===songs.at(-1).concept||songs[0].family&&songs[0].family===songs.at(-1).family)?5:0,framed=tracks[0].kind==='interlude'||tracks.at(-1).kind==='interlude'?3:0;
  return clamp((opener*.5+closer*.5)*1.35-22+tied+framed);
}
function production(songs,vision,partner){
  const level=mean(songs.map(s=>s.production)),uneven=deviation(songs.map(s=>s.production)),count=k=>{const m={};for(const s of songs)m[s[k]??'none']=(m[s[k]??'none']??0)+1;return Math.max(...Object.values(m))/songs.length;};
  const hand=partner?songs.filter(s=>s.producer===partner).length/songs.length:Math.max(count('producer'),count('style'));
  // Diverse work is asked to be equally well made, not to sound the same.
  return clamp(vision==='diverse'?42+.65*level-1.7*uneven:24+.52*level+28*hand-1.5*uneven);
}
function variety(songs,vision){
  const kinds=new Set(songs.map(s=>s.type)).size,styles=new Set(songs.map(s=>s.style)).size,spread=deviation(songs.map(s=>s.energy)),dominant=Math.max(...[...new Set(songs.map(s=>s.type))].map(t=>songs.filter(s=>s.type===t).length))/songs.length;
  if(vision==='diverse')return clamp(22+11*Math.min(4,kinds)+5*Math.min(4,styles)-60*Math.max(0,dominant-.45)+Math.min(14,spread));
  return clamp(26+10*Math.min(3,kinds)+4*Math.min(3,styles)+Math.min(16,spread*1.6)+(kinds>1&&dominant>=.35&&dominant<=.7?16:0));
}
// A whole project, 0–100, with the reasons. tracks come from tracksOf (the player) or rivalTracks (everyone else).
export function evaluateTracks(tracks,{type='studio',vision='focused',partner=null,chemistry=null}={}){
  const t=projectType(type),songs=tracks.filter(x=>x.kind==='song');if(!songs.length)return null;
  const seq=sequencing(tracks,{vision}),arc=emotionalArc(tracks),aimed=songs.filter(s=>s.fulfilment!=null);
  let direction=aimed.length?clamp(mean(aimed.map(s=>s.fulfilment))*1.12+8*aimed.length/songs.length):72;
  if(t.partner){const share=partner?songs.filter(s=>s.producer===partner).length/songs.length:0;direction=clamp(direction*.4+(chemistry??35)*.35+Math.min(1,share/.5)*30);}
  const raw={thematic:thematic(songs,vision),sequencing:seq.score,emotional:arc.score,production:production(songs,vision,t.partner?partner:null),bookends:bookends(tracks,songs),variety:variety(songs,vision),direction};
  // Competent is not cohesive: what falls short of a part's best counts for a little more.
  const parts=Object.fromEntries(Object.entries(raw).map(([k,n])=>[k,clamp(n-(100-n)*.35)]));
  const w=Object.fromEntries(Object.entries(COHESION_WEIGHTS).map(([k,n])=>[k,n*(t.emphasis[k]??1)])),sum=Object.values(w).reduce((a,b)=>a+b,0),small=songs.length<t.min?.6+.4*songs.length/t.min:1;
  const score=round(clamp(Object.entries(w).reduce((n,[k,x])=>n+x*parts[k],0)/sum*small)),expects=round(Object.entries(t.expects).reduce((n,[k,x])=>n+x*mean(songs.map(s=>s.dna[k])),0)),tier=COHESION_TIERS.find(x=>score>=x.min);
  return {score,tier:{label:tier.label,art:tier.art},parts:Object.entries(parts).map(([id,n])=>({id,label:COHESION_LABELS[id],score:round(n),weight:round(100*w[id]/sum)})),arc:arc.arc,line:tracks.map(x=>({title:x.title,kind:x.kind,energy:round(x.energy),emotion:round(x.emotion)})),
    expects,notes:notes(tracks,songs,raw,seq,arc,t,vision,partner),vision,type:t.id,songs:songs.length};
}
function notes(tracks,songs,parts,seq,arc,t,vision,partner){
  const out=[...seq.notes.slice(0,2).map(n=>n.text)],say=(ok,text)=>{if(ok)out.push(text);};
  say(parts.thematic<55,vision==='diverse'?'Nothing carries one song into the next. Put songs with a shared theme, mood or producer side by side.':t.id==='concept'?'A concept album needs one idea. These songs are about different things.':'The songs point in different directions. If that\'s the plan, call it a wide-ranging project.');
  say(arc.arc?.label==='A flat line','The energy never moves. Put a quiet song next to a loud one.');
  say(parts.bookends<62,`The way in and the way out matter most. Try a stronger song ${songs[0].quality<=songs.at(-1).quality?'first':'last'}.`);
  say(parts.variety<58&&t.id!=='ep','One kind of song all the way through.');
  say(t.partner&&!partner,'Choose the producer you\'re making this with.');
  say(t.partner&&partner&&songs.filter(s=>s.producer===partner).length<songs.length/2,'Your partner should produce at least half of it.');
  return out.slice(0,4);
}
export function evaluate(state,p){
  const tracks=tracksOf(state,p),r=evaluateTracks(tracks,{type:p.type,vision:p.vision,partner:p.partner,chemistry:p.partner?Relations.relationship(state,p.partner).chemistry:null});
  if(!r)return null;const role=roles(tracks);return {...r,tracks:tracks.map((t,i)=>({...t,role:role[i]}))};
}
// The simple way in (career.releaseAlbum with a list of songs) is judged by the same engine.
export const evaluateSongs=(state,songs)=>evaluateTracks(songs.map((s,i)=>({...trackOf(s,dnaOf(state,s)),index:i})),{});
// Critic points and what listeners do with it, from cohesion and from meeting the project's own expectations.
export function rewards(r,quality){
  const c=r.score;
  return {critic:clamp((c-62)/5.5,-4,6.5)+clamp((r.expects-quality)/6,-2.5,2.5),loyalty:clamp(3+(c-62)/12,1,6),decay:clamp(.06+(c-62)/1000,.04,.095),respect:c>=86?1.5:c>=78?.7:0};
}
// What's wrong with the project itself. The rest is about you: actions, energy, a tour.
export function contentBlocked(state,p){
  const t=projectType(p.type),songs=p.items.filter(i=>i.kind==='song').map(i=>songOf(state,i.songId));
  if(songs.length<t.min)return `${t.label}: at least ${t.min} songs. You have ${songs.length}.`;
  if(songs.length>t.max)return `${t.label}: no more than ${t.max} songs.`;
  const bad=songs.find(s=>songBlocked(state,p,s));if(bad)return `"${bad.title}": ${songBlocked(state,p,bad)}`;
  if(t.partner&&!p.partner)return 'Choose the producer you\'re making this with.';
  if(t.partner&&songs.filter(s=>s.beat?.producer===p.partner).length<songs.length/2)return 'Your partner should produce at least half of it.';
  if(!t.catalogue&&!songs.some(s=>s.status==='recorded'))return 'It needs at least one new song.';
  if(!t.catalogue&&songs.filter(s=>s.status==='released').length>songs.length/2)return 'Half of a new project has to be new.';
  const last=(state.albums??[]).filter(a=>a.type==='compilation').at(-1);if(t.catalogue&&last&&state.month-last.month<24)return 'One compilation every two years keeps it special.';
  return null;
}
export const rolling=(state,p)=>state.rollout?.kind==='project'&&state.rollout.id===p.id;
export function releaseBlocked(state,p){return rolling(state,p)?'It\'s rolling out. It comes out on its date.':contentBlocked(state,p)??C.blocked(state,'release');}

// ---------- rivals ----------
// A rival's project in outline: the same kind of tracks, from their own profile, ordered as well as their craft allows.
export function rivalTracks(song,dna,{craft=70,n=8}={}){
  const r=B.seeded(`tracks:${song.id}`),kinds=['commercial','lyrical','storytelling','experimental'],line=ARCS[Math.floor(r()*ARCS.length)],skill=craft/100;
  return Array.from({length:n},(_,i)=>{
    const wobble=k=>round(clamp(dna[k]+(r()-.5)*16*(1.5-skill),5,99)),d=Object.fromEntries(Object.keys(dna).map(k=>[k,wobble(k)])),shape=line.at(i/(n-1));
    d.energy=round(clamp(dna.energy+(shape-.5)*26*skill+(r()-.5)*44*(1.25-skill),10,98));const type=r()<.5?song.type??'lyrical':kinds[Math.floor(r()*4)];
    return {kind:'song',songId:`${song.id}:${i}`,title:`${song.title} ${i+1}`,type,dna:d,energy:d.energy,emotion:d.emotional,quality:song.critic,production:d.production,style:song.beat?.genre??null,producer:r()<.2+.5*skill?song.beat?.producer??null:'other',
      concept:r()<.1+.55*skill?song.lyricDraft?.concept??'ambition':`other${i}`,second:null,family:themeFamily(song),tone:r()<.7?toneFamily(song):null,direction:song.direction??null,fulfilment:song.direction?fulfilment(song,d):null};
  });
}
