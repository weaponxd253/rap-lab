// The virtual internet (docs/career-mode.md section 16E). Fictional sites that run entirely in the game: nothing goes
// online. Every page is built from the career's own data (press stories, the feed, the charts, releases, rivals), as
// plain blocks the browser draws. Pure rules: no DOM.
import * as E from './era.js';
import * as V from './voice.js';
import * as Press from './media.js';
import * as Feed from './feed.js';
import * as Charts from './charts.js';
import * as R from './rivals.js';
import * as T from './tech.js';
import {label as labelInfo} from './labels.js';

// The browser's look by year, and whether it has tabs.
export function frame(year){return year<2001?'grey':year<2009?'glossy':year<2018?'flat':'dark';}
export const TABS_FROM=2004,MAX_TABS=4;

// Numbers as the rest of the game writes them (ui.js fmt; ui.js itself needs a page).
const num=n=>{const a=Math.abs(n);return a>=1e9?(n/1e9).toFixed(1)+'B':a>=1e6?(n/1e6).toFixed(1)+'M':a>=1e5?Math.round(n/1e3)+'K':a>=1e3?(n/1e3).toFixed(1)+'K':String(Math.round(n));};
const you=state=>state.build.name.trim()||'THE UNKNOWN';
const slug=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,24)||'artist';
// Outlets with a web edition this year: a website, a blog, an app or a news site.
const WEB_FORMS=['Website','Gossip blog','App','News site','Business news'];
const webOutlet=(id,year)=>WEB_FORMS.includes(Press.form(id,year).label);

// ---------- the sites ----------
// id, name, the year it goes up, the address and a line about it.
export const SITES=[
  {id:'cipher',name:'The Cipher Boards',from:1998,host:'cipherboards.net',about:'The forum where the heads argue about the city\'s rappers all night.'},
  {id:'heatcheck',name:'Heat Check',from:2004,host:'heatcheck.com',about:'Rohan Mehta\'s charts: who\'s rising, what\'s playing, what\'s coming.'},
  {id:'me',name:'Your site',from:2004,host:null,about:'Your own artist site: the music, the news, the shows.'},
  {id:'wave',name:'The Wave',from:2008,host:'thewave.com',about:'Where your fans follow you.'},
  {id:'stream',name:'Soundwell',from:2012,host:'soundwell.fm',about:'The streaming service: every play counts.'},
  {id:'analytics',name:'Soundwell for Artists',from:2020,host:'artists.soundwell.fm',about:'Your listeners, your fans and where they come from.'}
];
// What's up this year, with the outlets that publish online. Nothing without a computer that goes online.
export function sites(state,year=E.year(state)){
  if(!T.onlineComputer(state))return [];
  const out=SITES.filter(s=>year>=s.from).map(s=>({...s,host:s.host??`${slug(you(state))}.com`}));
  const outlets=Object.entries(Press.OUTLETS).filter(([id])=>webOutlet(id,year)).map(([id,o])=>({id:`news/${id}`,name:o.name,from:null,host:`${slug(o.name)}.com`,about:o.cares,outlet:id}));
  return [...out.slice(0,1),...outlets,...out.slice(1)];
}
const site=(state,id)=>sites(state).find(s=>s.id===id)??null;

// ---------- bookmarks ----------
export function ensure(state){state.web??={bookmarks:null};return state.web;}
export function bookmarks(state){const w=ensure(state),open=sites(state).map(s=>s.id);return (w.bookmarks??open).filter(id=>open.includes(id));}
export function bookmark(state,id){const w=ensure(state),list=bookmarks(state);w.bookmarks=list.includes(id)?list.filter(x=>x!==id):[...list,id];return w.bookmarks;}
export const bookmarked=(state,url)=>bookmarks(state).includes(url.split('/').slice(0,url.startsWith('news/')?2:1).join('/'));

// ---------- the data behind the pages ----------
// Rival releases: the songs rivals.js keeps (section 16G), or for an older save titles made the same way.
export const rivalTitle=(id,n)=>R.songTitle(id,n);
export function rivalReleases(state,id){
  const c=state.rivals?.cast?.[id];if(!c)return [];
  const kept=(state.rivals.songs??[]).filter(s=>s.by===id);
  if(kept.length)return kept.slice(0,8).map(s=>({n:s.n,kind:s.kind,title:s.title,month:s.month,critic:s.critic,cover:s.cover,song:s}));
  const drops=(state.rivals.news??[]).filter(n=>n.by===id&&n.kind==='drop').map(n=>n.month);
  return Array.from({length:Math.min(c.releases??0,8)},(_,i)=>{const n=c.releases-i;return {n,kind:R.dropKind(id,n),title:rivalTitle(id,n),month:drops[i]??null};});
}
const storyEvent=(state,s)=>(state.press?.events??[]).find(e=>e.id===s.event)?.facts??{};
// The release a story is about, if it's one of yours.
function storyRelease(state,s){
  const f=storyEvent(state,s);
  const song=f.song?state.songs.find(x=>x.title===f.song&&x.status==='released'):null;
  if(song)return `release/song/${song.id}`;
  const al=f.album?(state.albums??[]).find(a=>a.title===f.album):null;
  return al?`release/album/${al.id}`:null;
}
const artistLink=(state,name)=>{const r=R.ROSTER.find(x=>x.name===name);return r?`artist/${r.id}`:name===you(state)?'artist/you':null;};

// ---------- pages ----------
// A page is {url, site, title, blocks}. Blocks: {h}, {p}, {links:[{label,url,sub}]}, {rows:[[k,v]]}, {story}, {feed:[items]},
// {chart:[{label,value}]}, {img}. A url the year doesn't have yet gives a "can't be found" page.
export function page(state,url='home'){
  const [root,a,b,c]=url.split('/'),year=E.year(state);
  const nf=()=>({url,site:null,title:'Not found',blocks:[{h:'This page cannot be displayed'},{p:'The address doesn\'t exist, or not yet.'},{links:[{label:'Home',url:'home'}]}]});
  if(!T.onlineComputer(state))return {url,site:null,title:'No connection',blocks:[{h:'Not connected'},{p:'This computer doesn\'t go online. A computer with a modem, or a later one, does.'}]};
  if(root==='home')return home(state,year);
  if(root==='news'&&a){const s=site(state,`news/${a}`);return s?outletPage(state,s,a):nf();}
  if(root==='article'&&a){const s=Press.published(state).find(x=>x.id===a);return s&&site(state,`news/${s.outlet}`)?article(state,s):nf();}
  if(root==='artist'&&a)return artist(state,a)??nf();
  if(root==='release'&&a)return release(state,a,b,c)??nf();
  const s=site(state,root);if(!s)return nf();
  return {cipher:forum,heatcheck,me:()=>artist(state,'you'),wave,stream,analytics}[root](state,s);
}
// The start page: what's on the web this year.
function home(state,year){
  const list=sites(state);
  return {url:'home',site:null,title:year<2004?'Start page':'Home',blocks:[{h:year<2001?'Welcome to the World Wide Web':year<2009?'Your start page':'New tab'},
    {p:list.length>1?`${list.length} sites in the bookmarks. Everything here is the city's own.`:'The web is young. Most of the music world isn\'t on it yet.'},
    list.length?{links:list.map(s=>({label:s.name,url:s.id,sub:s.about}))}:null].filter(Boolean)};
}
function outletPage(state,s,id){
  const o=Press.OUTLETS[id],stories=Press.published(state).filter(x=>x.outlet===id).slice(0,12);
  return {url:s.id,site:s,title:o.name,blocks:[{h:o.name},{p:`${Press.form(id,E.year(state)).label} · ${o.cares}`},
    stories.length?{links:stories.map(x=>({label:x.headline,url:`article/${x.id}`,sub:null,month:x.due}))}:{p:`Nothing on ${you(state)} yet.`}]};
}
function article(state,s){
  const o=Press.OUTLETS[s.outlet],rel=storyRelease(state,s),f=storyEvent(state,s);
  const links=[{label:you(state),url:'artist/you',sub:'Artist profile'}];
  if(rel)links.push({label:rel.startsWith('release/album')?'The album':'The release',url:rel,sub:f.song??f.album});
  const rv=f.rival?artistLink(state,f.rival):null;if(rv)links.push({label:f.rival,url:rv,sub:'Artist profile'});
  links.push({label:`More from ${o.name}`,url:`news/${s.outlet}`});
  return {url:`article/${s.id}`,site:site(state,`news/${s.outlet}`),title:s.headline,blocks:[{story:{...s,outletName:o.name,face:o.face}},{links}]};
}
// An artist profile: you or a rival.
function artist(state,id){
  if(id==='you'){
    const p=Charts.profile(state),d=Charts.discography(state),s=site(state,'me');
    return {url:'artist/you',site:s,title:you(state),blocks:[{h:you(state)},{p:`${state.build.scene.includes('/')?'':`${state.build.scene} · `}${state.deal?'Signed':'Independent'}`},
      {rows:[['Fans',p.fans],['Releases',p.releases],['Albums',p.albums],['Respect',p.respect],...(p.followers!=null?[['Followers',p.followers]]:[])]},
      {h:'Music'},d.length?{links:d.map(x=>({label:x.title,url:x.kind==='album'?`release/album/${albumId(state,x.title)}`:`release/song/${songId(state,x.title)}`,sub:`${x.kind==='album'?'Album':'Single'} · critics ${x.critic??'—'}`,month:x.month}))}:{p:'Nothing out yet.'},
      ...newsAbout(state)]};
  }
  const r=R.rival(id),c=state.rivals?.cast?.[id];if(!r||!c)return null;
  const rel=state.rivals.rel[id],list=rivalReleases(state,id);
  return {url:`artist/${id}`,site:site(state,'heatcheck')??site(state,'cipher'),title:r.name,blocks:[{h:r.name},{img:r.portraits},{p:`${r.archetype}. ${r.blurb}`},
    {rows:[['Fans',Math.round(c.fans)],['Releases',c.releases??0],['Label',c.label?(labelInfo(c.label)?.short??c.label):'Independent'],...(rel?[['You and them',rel.status==='friend'?'Friends':rel.status==='settled'?'Settled':`Rivals, intensity ${Math.round(rel.intensity)}`]]:[])]},
    {h:'Releases'},list.length?{links:list.map(x=>({label:x.title,url:`release/rival/${id}/${x.n}`,sub:x.kind==='album'?'Album':'Single',month:x.month}))}:{p:'Nothing new lately.'}]};
}
const songId=(state,title)=>state.songs.find(s=>s.title===title&&s.status==='released')?.id;
const albumId=(state,title)=>(state.albums??[]).find(a=>a.title===title)?.id;
function newsAbout(state){
  const stories=Press.published(state).filter(s=>site(state,`news/${s.outlet}`)).slice(0,5);
  return stories.length?[{h:'In the news'},{links:stories.map(s=>({label:s.headline,url:`article/${s.id}`,sub:Press.OUTLETS[s.outlet].name,month:s.due}))}]:[];
}
// A release page: yours (a single or an album) or a rival's.
function release(state,kind,id,n){
  const unit=Charts.unitWord(E.year(state));
  if(kind==='song'){
    const s=state.songs.find(x=>String(x.id)===String(id)&&x.status==='released');if(!s)return null;
    const units=Charts.unitsOf(state,s),cert=Charts.certFor(units),reviews=Press.published(state).filter(x=>storyRelease(state,x)===`release/song/${s.id}`&&site(state,`news/${x.outlet}`));
    return {url:`release/song/${s.id}`,site:site(state,'stream')??site(state,'me'),title:s.title,blocks:[{h:s.title},{p:`A single by ${you(state)}`},
      ...(s.producerCredits?.length?[{p:`Produced by ${s.producerCredits.map(c=>c.name).join(', ')}`}]:[]),
      {rows:[['Critics',s.critic??'—'],[V.term(state,'Plays'),s.totalStreams??0],[unit[0].toUpperCase()+unit.slice(1),units],...(cert?[['Certified',cert.label]]:[])]},
      {links:[{label:you(state),url:'artist/you',sub:'Artist profile'},...reviews.map(x=>({label:x.headline,url:`article/${x.id}`,sub:Press.OUTLETS[x.outlet].name}))]}]};
  }
  if(kind==='album'){
    const al=(state.albums??[]).find(x=>String(x.id)===String(id));if(!al)return null;
    const tracks=al.songIds.map(id=>state.songs.find(s=>s.id===id)).filter(Boolean);
    return {url:`release/album/${al.id}`,site:site(state,'stream')??site(state,'me'),title:al.title,blocks:[{h:al.title},{p:`An album by ${you(state)} · ${tracks.length} tracks`},
      {rows:[['Critics',al.critic??'—'],[unit[0].toUpperCase()+unit.slice(1),Charts.albumUnits(state,al)]]},
      {links:[...tracks.map(t=>({label:t.title,url:`release/song/${t.id}`,sub:`${V.term(state,'plays')}: ${num(t.totalStreams??0)}`})),{label:you(state),url:'artist/you',sub:'Artist profile'}]}]};
  }
  if(kind==='rival'){
    const r=R.rival(id),x=rivalReleases(state,id).find(v=>String(v.n)===String(n));if(!r||!x)return null;
    const best=Charts.CHARTS.map(c=>({c,e:state.chart?.entries?.[c.id]?.[x.song?.id]})).filter(v=>v.e);
    return {url:`release/rival/${id}/${n}`,site:site(state,'heatcheck')??site(state,'cipher'),title:x.title,blocks:[{h:x.title},
      ...(x.song?.producerCredits?.length?[{p:`Produced by ${x.song.producerCredits.map(c=>c.name).join(', ')}`}]:[]),
      x.cover!=null?{img:`assets/covers/art/${x.cover}.webp`,cover:true}:null,{p:`${x.kind==='album'?'An album':'A single'} by ${r.name}`},
      x.song?{rows:[['Critics',x.critic],[`${V.term(state,'Plays')} this week`,Charts.rivalPlays(state,x.song)],...best.map(v=>[`Peak, ${v.c.name.toLowerCase()} chart`,`No. ${v.e.peak} · ${v.e.weeks} wk`])]}:null,
      {links:[{label:r.name,url:`artist/${id}`,sub:'Artist profile'}]}].filter(Boolean)};
  }
  return null;
}
function forum(state,s){
  const p=Feed.platform(state),items=p.id==='forum'?Feed.items(state).filter(i=>!i.mine):[];
  const city=(state.rivals?.news??[]).slice(0,10);
  return {url:'cipher',site:s,title:s.name,blocks:[{h:s.name},{p:p.id==='forum'?'Threads this month.':'The boards are quieter now that everyone is on The Wave, but the old heads still post.'},
    items.length?{feed:items.slice(0,12)}:null,
    city.length?{h:'City talk'}:null,city.length?{links:city.map(n=>({label:n.text,url:n.by?`artist/${n.by}`:null,month:n.month}))}:null].filter(Boolean)};
}
function heatcheck(state,s){
  const t=Charts.trending(state).slice(0,10),top=Charts.topSingles(state,5),up=Charts.releases(state).upcoming;
  return {url:'heatcheck',site:s,title:'Heat Check',blocks:[{h:'Heat Check'},{p:`By ${Charts.form(state).by}. Ranked by real fan growth over twelve weeks.`},
    {h:'Trending'},{links:t.map((x,i)=>({label:`${i+1}. ${x.name}`,url:x.you?'artist/you':`artist/${x.id}`,sub:`${x.growth>=0?'+':''}${Math.round(x.growth*100)}% · ${num(x.fans)} fans`}))},
    {h:'The singles chart'},{p:`Top 10 this week, counted by ${Charts.measure(E.year(state)).label.toLowerCase()}.`},{board:Charts.list(state,'singles').rows.slice(0,10)},
    {h:'Your top singles'},top.length?{links:top.map(x=>({label:`${x.rank}. ${x.title}`,url:`release/song/${x.id}`,sub:`${num(x.streams)} this month`}))}:{p:'Nothing out yet.'},
    up.length?{h:'Coming soon'}:null,up.length?{links:up.map(x=>({label:x.you?`${you(state)}: "${x.title}"`:`${x.name}: a new ${x.kind}`,url:x.you?'artist/you':`artist/${R.ROSTER.find(r=>r.name===x.name)?.id}`,month:x.month}))}:null].filter(Boolean)};
}
function wave(state,s){
  const p=Feed.platform(state),items=p.posting?Feed.items(state):[];
  return {url:'wave',site:s,title:'The Wave',blocks:[{h:'The Wave'},state.feed?.followers!=null?{rows:[['Your followers',state.feed.followers]]}:null,
    items.length?{feed:items.slice(0,15)}:{p:'Nothing on your timeline yet.'},{p:'Post from your phone.'}].filter(Boolean)};
}
function stream(state,s){
  const top=Charts.topSingles(state,10),plays=V.term(state,'plays');
  return {url:'stream',site:s,title:'Soundwell',blocks:[{h:`${you(state)} on Soundwell`},{rows:[[`Monthly ${plays.toLowerCase()}`,top.reduce((n,x)=>n+x.streams,0)],['Lifetime',state.stats.lifetimeStreams??0]]},
    {h:'Top songs on Soundwell'},{board:Charts.list(state,'singles').rows.slice(0,10)},
    {h:'Your most popular'},top.length?{links:top.map(x=>({label:x.title,url:`release/song/${x.id}`,sub:`${num(x.streams)} this month · ${num(x.total)} all time`}))}:{p:'Nothing out yet.'}]};
}
function analytics(state,s){
  const p=Charts.profile(state),pts=p.points.slice(-12);
  return {url:'analytics',site:s,title:'Soundwell for Artists',blocks:[{h:'Your audience'},
    {rows:[['Fans',p.fans],['Peak',p.peak],['Growth since you started',`${Math.round(p.growth*100)}%`],...(p.best?[['Best Heat Check rank',`#${p.best}`]]:[]),...(p.top?[['Top song',`${p.top.title} (${num(p.top.total)})`]]:[])]},
    {h:'Fans, month by month'},{chart:pts.map(x=>({month:x.month,value:x.fans}))}]};
}
// The address bar's text for a page.
export function address(state,url){
  const [root,a]=url.split('/');
  if(root==='home')return E.year(state)<2004?'about:home':'home';
  const host=root==='news'?site(state,`news/${a}`)?.host:root==='article'?site(state,`news/${Press.published(state).find(x=>url.endsWith(x.id))?.outlet}`)?.host
    :root==='artist'||root==='release'?(site(state,'heatcheck')??site(state,'me')??site(state,'cipher'))?.host:site(state,root)?.host;
  const path=['home','cipher','heatcheck','me','wave','stream','analytics'].includes(url)||root==='news'?'':`/${url}`;
  return `${E.year(state)<2010?'http://www.':''}${host??'unknown'}${path}`;
}
