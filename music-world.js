// Shared musical landscape. Bounded, deterministic calendar simulation; no UI, audio player or money writes.
import {MUSICAL_ERAS,REGIONAL_MARKETS,GENRES,RECEPTION_WEIGHTS,REINVENTIONS,NPC_MARKETS} from './music-data.js';
import {ATTRIBUTES} from './model.js';
export {MUSICAL_ERAS,REGIONAL_MARKETS,GENRES,RECEPTION_WEIGHTS,REINVENTIONS};
const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
const round=n=>Math.round(n*100)/100;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
export const year=s=>(s.startYear??2026)+(s.month??0)/12;
export const genreId=g=>({'boom-bap':'boombap','jazz-rap':'soul',commercial:'pop','early-trap':'trap','modern-trap':'trap','melodic-trap':'melodic','cross-genre':'experimental'}[g]??g);
export const region=id=>REGIONAL_MARKETS.find(r=>r.id===id||r.name===id)??null;
export const hometown=s=>region(s.build?.scene)??REGIONAL_MARKETS[0];
export const availableGenres=s=>Object.keys(GENRES).filter(id=>GENRES[id].from<=Math.floor(year(s)));
const noise=(key)=>{let n=2166136261;for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619);return (n>>>0)/4294967296;};
const attributes=s=>Object.fromEntries(ATTRIBUTES.map(a=>[a.id,a.options[s.build?.picks?.[a.id]??0]?.rating??65]));
export function profile(state,at=year(state)){
  let i=0;for(let j=1;j<MUSICAL_ERAS.length;j++)if(at>=MUSICAL_ERAS[j].from)i=j;
  const here=MUSICAL_ERAS[i],next=MUSICAL_ERAS[i+1],prev=MUSICAL_ERAS[i-1];let a=here,b=here,t=0;
  if(next&&at>next.from-1.5){b=next;t=(at-next.from+1.5)/3;}
  else if(prev&&at<here.from+1.5){a=prev;t=(at-here.from+1.5)/3;}
  t=clamp(t,0,1);const mix=key=>Object.fromEntries([...new Set([...Object.keys(a[key]),...Object.keys(b[key])])].map(k=>[k,(a[key][k]??(key==='genres'?35:key==='marketing'?1:0))*(1-t)+(b[key][k]??(key==='genres'?35:key==='marketing'?1:0))*t]));
  return {...here,genres:mix('genres'),audience:mix('audience'),marketing:mix('marketing'),revenue:mix('revenue'),themes:[...new Set([...a.themes,...b.themes])],transition:a.id===b.id?null:{from:a.label,to:b.label,progress:t}};
}
export function ensure(state){
  if(state.musicWorld?.version===1)return state.musicWorld;
  const p=profile(state),home=hometown(state),world=state.musicWorld={version:1,advancedMonth:state.month??0,markets:{},trends:{},history:[],events:{},influence:{},contributions:[],innovationYears:[],identity:null,reinventions:[],opportunities:{},weights:{...RECEPTION_WEIGHTS},lastRelease:null};
  for(const [id,g]of Object.entries(GENRES)){const popularity=g.from<=Math.floor(year(state))?(p.genres[id]??35):0;world.trends[id]={popularity,peak:popularity,momentum:0,fatigue:0,releases:0,playerImpact:0,npcImpact:0,innovation:0};}
  for(const r of REGIONAL_MARKETS)world.markets[r.id]={rating:0,fans:0,releases:0,tastes:Object.fromEntries(Object.keys(GENRES).map(id=>[id,r.genres[id]??45])),history:[]};
  const fanTotal=Math.max(0,Math.round(state.fans??0)),weights=REGIONAL_MARKETS.map(r=>(r.id===home.id?5:r.area===home.area?2:1)+(state.tours?.cities?.[r.id]??0)/Math.max(1,fanTotal)*20);
  distribute(world,fanTotal,weights);event(state,`start:${state.artistId??'artist'}`,'career',`${state.build?.name??'Artist'} begins in ${home.name}, ${Math.floor(year(state))}.`);
  return world;
}
function distribute(world,total,weights){
  const weight=sum(weights);let left=Math.max(0,Math.round(total));
  REGIONAL_MARKETS.forEach((r,i)=>{const n=i===REGIONAL_MARKETS.length-1?left:Math.floor(total*weights[i]/weight);world.markets[r.id].fans+=n;left-=n;});
}
// Global fans remain a compatibility aggregate; every new listener is allocated to actual markets.
export function syncFans(state){
  const w=ensure(state),total=sum(Object.values(w.markets).map(m=>m.fans)),target=Math.max(0,Math.round(state.fans??0)),delta=target-total;
  if(delta>0){const home=hometown(state);distribute(w,delta,REGIONAL_MARKETS.map(r=>w.lastRelease?(w.lastRelease[r.id]??35)+10:r.id===home.id?5:r.area===home.area?2:1));}
  else if(delta<0&&total){let left=target;REGIONAL_MARKETS.forEach((r,i)=>{const n=i===11?left:Math.floor(w.markets[r.id].fans/total*target);w.markets[r.id].fans=n;left-=n;});}
  return w;
}
export const regionalFans=(s,id)=>{const r=region(id);return r?syncFans(s).markets[r.id].fans:null;};
export const regionalRating=(s,id)=>region(id)?ensure(s).markets[region(id).id].rating:0;
export const artistRegion=(state,id)=>state.rivals?.cast?.[id]?.region??NPC_MARKETS[id]??null;
export function localCollaboration(state,id){const r=region(artistRegion(state,id));return !!r&&regionalRating(state,r.id)>=20&&regionalFans(state,r.id)>=500;}
// Anything that belongs on the career's timeline, from any system. Each key is told once.
export function record(state,key,kind,text,detail={}){ensure(state);event(state,key,kind,text,detail);}
function event(state,key,kind,text,detail={}){const w=state.musicWorld;if(w.events[key])return;w.events[key]=true;w.history.unshift({id:key,month:state.month,year:Math.floor(year(state)),kind,text,...detail});w.history.length=Math.min(200,w.history.length);}
export function genreFor(state,song){
  const beat=song.beat??song.instrumental,raw=genreId(beat?.genre??beat?.style),intent=genreId(song.musicIntent?.genre);
  if(intent&&GENRES[intent]&&(!raw||GENRES[intent].style===GENRES[raw]?.style))return intent;
  if(GENRES[raw])return raw;
  const type=song.type??'lyrical';return type==='commercial'?(year(state)>=2010?'trap':year(state)>=2000?'pop':year(state)>=1990?'southern':'funk'):type==='experimental'?(year(state)>=2021?'experimental':year(state)>=1990?'alternative':'electro'):year(state)>=1990?'boombap':'old-school';
}
export function evaluate(state,song,{actorRegion=null,actorAttributes=null}={}){
  const w=ensure(state),genre=genreFor(state,song),p=profile(state),home=region(actorRegion)??hometown(state),attrs=actorAttributes??attributes(state),parts=song.parts??{},q=Number.isFinite(song.quality)?song.quality:song.critic??(song.pen??.6)*100;
  const songwriting=clamp((parts.lyrics??q)*.75+(parts.hook??q)*.25),audience=clamp(sum(Object.entries(p.audience).map(([id,weight])=>(attrs[id]??65)*weight)));
  const originality=clamp(song.songwritingFeedback?.originality??song.lyricDraft?.feedback?.originality??song.lyricDraft?.originality??(song.type==='experimental'?85:70));
  const beatQuality=song.beat?.quality??song.instrumental?.productionQuality??parts.production??q,production=clamp(beatQuality*.65+(p.genres[genre]??35)*.35),trend=w.trends[genre]??{popularity:35};
  const regions={},components={},weights=w.weights??RECEPTION_WEIGHTS,den=sum(Object.values(weights));
  for(const r of REGIONAL_MARKETS){
    const m=w.markets[r.id],taste=m.tastes[genre]??45,themes=song.lyricDraft?.concept??song.musicIntent?.concept;
    const regional=clamp(25+taste*.6+(r.id===home.id?8:0)+(r.themes.includes(themes)?7:0)+(r.id===home.id&&song.dna?clamp((song.dna.attributes.regional-55)*.12,-3,5):0)+(song.beat?.producerRegion===r.id?5:0));
    const detail={songwriting,audience:clamp(audience*.45+taste*.55),production:clamp(production*.65+taste*.35),regional,trends:trend.popularity,originality};
    regions[r.id]=round(sum(Object.entries(weights).map(([key,weight])=>(detail[key]??50)*weight))/den);components[r.id]=detail;
  }
  const score=round(sum(Object.values(regions))/REGIONAL_MARKETS.length),blended=Object.fromEntries(Object.keys(RECEPTION_WEIGHTS).map(key=>[key,round(sum(Object.values(components).map(c=>c[key]))/12)]));
  // Era mismatch changes discovery only. It does not reduce the artistic or critic score.
  return {version:1,month:state.month,era:p.id,genre,score,components:blended,weights:{...weights},regions,originality,commercialMultiplier:clamp(.8+score/200,.78,1.25),experimental:originality>=80};
}
export function onRelease(state,song,{artistId=null,artistName=null,actorRegion=null,actorAttributes=null,npc=false}={}){
  const w=syncFans(state),actor=artistId??state.artistId??'player',key=`release:${npc?'npc':'player'}:${actor}:${song.id}`;
  if(w.events[key])return song.musicReception;
  const report=evaluate(state,song,{actorRegion,actorAttributes});song.musicReception=report;
  const signature=[...new Set((song.lines??[]).map(l=>String(l.text??l).toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'').trim()))].sort().join('|');
  const t=w.trends[report.genre],quality=song.quality??song.critic??report.components.songwriting,innovative=!!signature&&report.originality>=80&&quality>=70&&t.popularity<68&&!w.contributions.some(c=>c.signature===signature);
  const impact=clamp((quality-40)/20+(song.breakout?2:0)+(innovative?1.5:0),.1,5),local=region(actorRegion)??hometown(state);
  t.releases++;t[npc?'npcImpact':'playerImpact']+=impact;t.innovation+=innovative?impact*.5:0;
  if(!npc){
    w.lastRelease={...report.regions};
    for(const r of REGIONAL_MARKETS){const m=w.markets[r.id];m.rating=round(clamp(m.rating+(report.regions[r.id]-45)*.15/(1+m.releases*.12),0,100));m.releases++;m.history.unshift({month:state.month,songId:song.id,score:report.regions[r.id]});m.history.length=Math.min(24,m.history.length);}
    w.influence[report.genre]=round((w.influence[report.genre]??0)+impact);
    if(innovative){w.contributions.push({songId:song.id,genre:report.genre,month:state.month,year:Math.floor(year(state)),region:local.id,quality,impact,signature});if(!w.innovationYears.includes(Math.floor(year(state))))w.innovationYears.push(Math.floor(year(state)));}
  }
  // A city's preferences are shaped by the records coming out of its scene, from either artist pool.
  const m=w.markets[local.id];m.tastes[report.genre]=round(clamp(m.tastes[report.genre]+impact*.7,15,98));
  event(state,key,innovative?'innovation':song.breakout?'breakout':'release',`${artistName??(npc?actor:state.build.name)} · ${song.title} ${innovative?'opens new ground for':song.breakout?'breaks through with':'brings'} ${GENRES[report.genre].label} in ${local.name}.`,{genre:report.genre,artistId:actor,npc,songId:song.id});
  return report;
}
export function lifecycle(t){return t.revival&&t.momentum>.35?'revival':t.momentum<-.8?'declining':t.fatigue>65&&t.popularity>=65?'saturated':t.popularity>=74?'dominant':t.popularity<45&&t.momentum>.35?'emerging':t.momentum>.8?'rising':'established';}
export function advance(state){
  const w=syncFans(state);if(w.advancedMonth>=(state.month??0))return w;
  // Calendar callers normally advance one month. A bounded catch-up safely handles older/imported saves.
  const begin=Math.max(w.advancedMonth+1,(state.month??0)-120);
  for(let month=begin;month<=state.month;month++){
    const p=profile(state,(state.startYear??2026)+month/12);
    for(const [id,g]of Object.entries(GENRES)){
      const t=w.trends[id],before=t.popularity;if(g.from>Math.floor((state.startYear??2026)+month/12)){t.popularity=0;continue;}
      const fatigue=clamp(t.fatigue*.9+Math.max(0,t.popularity-70)*.07+t.releases*.7),pressure=clamp(t.playerImpact+t.npcImpact,0,20);
      const innovation=t.innovation;
      t.momentum=round(clamp(t.momentum*.55+((p.genres[id]??35)-t.popularity)*.045+pressure*.16+innovation*.12-fatigue*.022+(noise(`${state.artistId}:${month}:${id}`)-.5)*.8,-3,3));
      t.popularity=round(clamp(t.popularity+t.momentum,8,98));t.fatigue=round(fatigue);t.revival=(t.peak??before)>=70&&before<45&&t.momentum>.8;t.peak=Math.max(t.peak??0,t.popularity);
      t.playerImpact*=.4;t.npcImpact*=.4;t.innovation*=.5;t.releases=0;
      if((before<70&&t.popularity>=70)||(before<35&&t.popularity>=35))event(state,`trend:${id}:${Math.floor(month/12)}:${t.popularity>=70?'dominant':'rise'}`,'trend',`${GENRES[id].label} ${t.popularity>=70?'becomes a leading sound':'builds a new audience'}.`,{genre:id});
    }
    for(const r of REGIONAL_MARKETS){const m=w.markets[r.id];for(const id of Object.keys(GENRES)){
      const t=w.trends[id];if(!t.popularity)continue;
      // Retain local history while slowly absorbing national innovation.
      const target=(r.genres[id]??45)*.35+t.popularity*.65;m.tastes[id]=round(clamp(m.tastes[id]+(target-m.tastes[id])*.012,15,98));
    }m.rating=round(Math.max(0,m.rating-.02));}
    const current=MUSICAL_ERAS.find(e=>e.from===(state.startYear??2026)+month/12);if(current)event(state,`era:${current.id}`,'era',`${current.label} gains ground. ${current.emphasis}.`);
  }
  w.advancedMonth=state.month;return w;
}
export function trends(state){return availableGenres(state).map(id=>({id,label:GENRES[id].label,...ensure(state).trends[id],phase:lifecycle(ensure(state).trends[id])})).sort((a,b)=>b.popularity-a.popularity);}
export function npcPreferences(state,{artistId='npc',region:place='New York',personality=''}={}){
  const w=ensure(state),r=region(place)??hometown(state),taste=w.markets[r.id].tastes;
  const list=availableGenres(state).map(id=>{const g=GENRES[id],craft=['boombap','soul','alternative','old-school'].includes(id),commercial=['trap','melodic','pop','southern'].includes(id);
    return {id,score:(w.trends[id].popularity*.55+(taste[id]??45)*.45)*(personality==='purist'?(craft?1.25:.8):personality==='strategist'||personality==='opportunist'?(commercial?1.25:1):1)*(1+noise(`${artistId}:${state.month}:${id}`)*.3)};
  }).sort((a,b)=>b.score-a.score);
  return list.map(x=>({genre:x.id,style:GENRES[x.id].style}));
}
export function producerDemand(state,producer){
  const top=Math.max(35,...producer.styles.flatMap(style=>Object.entries(GENRES).filter(([,g])=>g.style===style).map(([id])=>ensure(state).trends[id].popularity)));
  return clamp(.9+top/500,.95,1.12);
}
export function producerInnovation(state,producer,song){
  if(!producer||producer.creativity<85||(song.quality??song.critic??0)<70)return;
  const w=ensure(state),genre=genreFor(state,song),key=`producer-innovation:${producer.id}:${song.id}`;if(w.events[key])return;
  w.trends[genre].innovation+=.5+(producer.creativity-85)/15;
  const r=region(producer.marketId??producer.region.split(' · ')[0]);if(r)w.markets[r.id].tastes[genre]=round(clamp(w.markets[r.id].tastes[genre]+.5,15,98));
  event(state,key,'producer',`${producer.short} develops ${GENRES[genre].label} textures on ${song.title}.`,{producerId:producer.id,genre});
}
export const marketingFactor=(state,id)=>profile(state).marketing[id]??1;
export function revenueMix(state){const p=profile(state);return {...p.revenue};}
export const revenueFactor=state=>{const mix=revenueMix(state);return round(((mix.records??0)*1.18+(mix.downloads??0)*1.1+(mix.streams??0)+(mix.direct??0)*1.28+(mix.shows??0)*.65+(mix.features??0)*.9)/1.03);};
export function recordRevenue(state,income,plays){
  const w=ensure(state),mix=revenueMix(state),entries=Object.entries(mix).filter(([id,n])=>id!=='shows'&&n>0),total=sum(entries.map(([,n])=>n));let left=income;
  w.lastStatement={month:state.month,plays,income,sources:Object.fromEntries(entries.map(([id,n],i)=>{const amount=i===entries.length-1?left:Math.round(income*n/total);left-=amount;return [id,amount];}))};
}
export function opportunities(state,id){
  const r=region(id);if(!r)return [];const m=syncFans(state).markets[r.id],out=[];
  if(m.rating>=12&&m.fans>=150)out.push('radio');if(m.rating>=20)out.push('collaboration');if(m.rating>=25&&m.fans>=300)out.push('venues');if(m.rating>=30&&m.fans>=500)out.push('touring');
  if(Object.values(ensure(state).markets).filter(x=>x.rating>=35&&x.fans>=500).length>=4)out.push('national');return out;
}
export function radioBlocked(state,id){
  if(state.ended)return 'This career has ended.';
  if(!opportunities(state,id).includes('radio'))return 'Build 12 regional reputation and 150 local fans through releases and shows.';
  const last=ensure(state).opportunities[`radio:${id}`];return last!=null&&state.month-last<6?'This station already featured you recently. Return in six months.':null;
}
// The career wrapper validates/spends the normal interview action before calling this effect.
export function radioEffect(state,id){
  const why=radioBlocked(state,id);if(why)throw new Error(why);const w=syncFans(state),m=w.markets[id],won=Math.max(10,Math.round(m.fans*.025));
  m.fans+=won;state.fans+=won;m.rating=round(clamp(m.rating+1.5));w.opportunities[`radio:${id}`]=state.month;
  event(state,`radio:${id}:${state.month}`,'radio',`${state.build.name} takes a local radio slot in ${region(id).name}.`);return won;
}
// You were there: a radio tour, a signing, posters on the walls (rollout.js).
export function visit(state,id,n){const r=region(id);if(!r)return;const m=syncFans(state).markets[r.id];m.rating=round(clamp(m.rating+n,0,100));}
export function onShow(state,id,won,grade){const r=region(id);if(!r){state.fans+=Math.max(0,Math.round(won));syncFans(state);return;}const w=syncFans(state),m=w.markets[r.id];m.rating=round(clamp(m.rating+(grade==='S'?1.5:grade==='A'?1:.4),0,100));if(won>0){m.fans+=Math.round(won);state.fans+=Math.round(won);}}
export function reinventionBlocked(state,{mode,genre,producerRegion=null}={}){
  if(state.ended)return 'This career has ended.';
  if(!REINVENTIONS.some(x=>x.id===mode)||!availableGenres(state).includes(genre))return 'Choose an available musical direction.';
  if((state.songs??[]).filter(s=>s.status==='released').length<3||((state.fans??0)<1000&&(state.respect??0)<30))return 'Establish your catalog first: three releases and 1,000 fans or 30 respect.';
  const w=ensure(state);if(w.reinventions.length&&state.month-w.reinventions.at(-1).month<6)return 'Give your new direction six months before another reinvention.';
  if(w.identity?.genre===genre&&w.identity?.mode===mode)return 'You are already following this direction.';
  if(mode==='earlier'&&GENRES[genre].from>Math.floor(year(state))-8)return 'Choose a sound with at least eight years of history.';
  if(mode==='emerging'&&!['emerging','rising','revival'].includes(lifecycle(w.trends[genre])))return 'Choose a sound that is currently emerging, rising or reviving.';
  if(mode==='cross-region'&&(!region(producerRegion)||region(producerRegion).id===hometown(state).id))return 'Choose a collaborator from another regional scene.';
  if(mode==='commercial'&&!['pop','trap','melodic','crunk','bass','southern'].includes(genre))return 'Choose a commercial production direction.';
  if(mode==='underground'&&!['old-school','boombap','breakbeats','soul','alternative','experimental'].includes(genre))return 'Choose an underground production direction.';
  return null;
}
export function reinventionPreview(state,request){
  const w=syncFans(state),attr=attributes(state),changes={};
  const earlier=w.identity?.genre??[...(state.songs??[])].reverse().find(s=>s.status==='released')?.musicReception?.genre??'boombap';
  for(const r of REGIONAL_MARKETS){const m=w.markets[r.id],taste=m.tastes[request.genre]??45,prior=m.tastes[earlier]??45;changes[r.id]=Math.round(m.fans*clamp((taste-prior)/2000+(taste-65)/3000+(attr.versatility??65)/20000+((state.loyalty??50)-50)/20000,-.025,.035));}
  return {changes,net:sum(Object.values(changes)),why:reinventionBlocked(state,request)};
}
export function reinvent(state,request){
  const result=reinventionPreview(state,request);if(result.why)throw new Error(result.why);const w=ensure(state),old=w.identity;
  for(const [id,n]of Object.entries(result.changes))w.markets[id].fans=Math.max(0,w.markets[id].fans+n);
  state.fans=sum(Object.values(w.markets).map(m=>m.fans));w.identity={...request,month:state.month};w.reinventions.push({from:old?.genre??null,...request,month:state.month,fanChange:result.net});
  event(state,`reinvent:${state.month}`,'reinvention',`${state.build.name} chooses ${GENRES[request.genre].label}: ${REINVENTIONS.find(x=>x.id===request.mode).label.toLowerCase()}.`);return result;
}
export function forecast(state){const list=trends(state),next=MUSICAL_ERAS.find(e=>e.from>year(state));return {emerging:list.filter(t=>['emerging','rising','revival'].includes(t.phase)).slice(0,4),dominant:list.slice(0,4),next:next?`${next.label} is a possible direction after ${next.from}; artist releases can change which sounds lead.`:'Independent audiences and cross-genre experimentation remain possible; the next leading sound depends on this career.',uncertain:true};}
const sustained=(s,years,records)=>{const w=ensure(s);return w.innovationYears.length>=years&&w.contributions.length>=records&&w.innovationYears.at(-1)-w.innovationYears[0]>=years-1;};
export const ACHIEVEMENTS=[
  ['hometown-breakthrough','Hometown breakthrough','Reach 20 hometown reputation and 500 hometown fans.',s=>regionalRating(s,hometown(s).id)>=20&&regionalFans(s,hometown(s).id)>=500],
  ['regional-voice','A regional voice','Reach 30 reputation in two markets.',s=>Object.values(ensure(s).markets).filter(m=>m.rating>=30).length>=2],
  ['bridge-builder','Bridge builder','Complete a release produced outside your hometown scene.',s=>(s.songs??[]).some(x=>x.status==='released'&&x.beat?.producerRegion&&x.beat.producerRegion!==hometown(s).id)],
  ['trend-starter','Trend starter','Release an original, well-made record in an underexposed genre.',s=>ensure(s).contributions.length>=1],
  ['second-act','Second act','Release a record in your new direction after reinventing.',s=>ensure(s).reinventions.some(r=>(s.songs??[]).some(x=>x.status==='released'&&x.releasedMonth>=r.month&&x.musicReception?.genre===r.genre))],
  ['scene-connector','Scene connector','Build 35 reputation and 500 fans in four markets.',s=>Object.values(ensure(s).markets).filter(m=>m.rating>=35&&m.fans>=500).length>=4],
  ['sound-sculptor','Sound sculptor','Contribute three original records across two calendar years.',s=>sustained(s,2,3)],
  ['underground-lineage','Underground lineage','Release three strong underground records after a reinvention.',s=>ensure(s).reinventions.some(r=>r.mode==='underground'&&(s.songs??[]).filter(x=>x.status==='released'&&x.releasedMonth>=r.month&&x.quality>=70&&x.musicReception?.genre===r.genre).length>=3)],
  ['national-crossover','National crossover','Build 40 reputation in eight markets.',s=>Object.values(ensure(s).markets).filter(m=>m.rating>=40).length>=8],
  ['era-traveler','Across generations','Make original contributions in two musical eras.',s=>new Set(ensure(s).contributions.map(c=>profile(s,c.year).id)).size>=2],
  ['cultural-catalyst','Cultural catalyst','Six original contributions over three years and six strong markets.',s=>sustained(s,3,6)&&Object.values(ensure(s).markets).filter(m=>m.rating>=35).length>=6],
  ['era-defining','Era-defining artist','Ten original contributions over five years, three genres and eight strong markets.',s=>sustained(s,5,10)&&new Set(ensure(s).contributions.map(c=>c.genre)).size>=3&&Object.values(ensure(s).markets).filter(m=>m.rating>=40).length>=8]
].map(([id,label,detail,test],musicArt)=>({id,label,detail,test,musicArt}));
