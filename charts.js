// The charts: rankings built only on numbers the simulation already makes. docs/career-mode.md section 15H.
// Heat Check is a working name (Rap Radar is a real outlet). It grows out of Rohan Mehta's blog:
// before 2004 the chart is a printed countdown in The Vinyl Room; from 2004 a list on Rohan's web page; from 2014 an app.
import * as E from './era.js';
import {weekIndex,WEEKS_PER_MONTH} from './career.js';
import {CAST,rival} from './rivals.js';

export const KEEP=104;         // weeks of history kept: two years
export const TREND_WEEKS=12;   // how far back trending looks: about three months

export const FORMS=[
  {id:'countdown',from:0,name:'The City Countdown',by:'The Vinyl Room',face:{name:'Reggie Holloway',role:'Editor, The Vinyl Room',portraits:'assets/press/reggie-holloway/portraits.webp'},
    room:'assets/backgrounds/record-store.webp',about:'Printed every month in The Vinyl Room and pinned up at the record store.',unit:'sold'},
  {id:'blog',from:2004,name:'Heat Check',by:'Rohan Mehta\'s blog',face:{name:'Rohan Mehta',role:'Heat Check',portraits:'assets/press/rohan-mehta/portraits.webp'},
    room:'assets/backgrounds/blog-office.webp',about:'One blogger, two monitors and every number he can find. The heads check it daily.',unit:'plays'},
  {id:'app',from:2014,name:'Heat Check',by:'the Heat Check app',face:{name:'Rohan Mehta',role:'Founder, Heat Check',portraits:'assets/press/rohan-mehta/portraits.webp'},
    room:null,about:'Rohan\'s blog became the app everyone in the business opens first. Updated live.',unit:'streams'}
];
export const form=(state,year=E.year(state))=>[...FORMS].reverse().find(f=>year>=f.from);

export function ensure(state){
  state.chart??={history:[],rank:null,best:null};
  // Saves from before weekly charts: each monthly point becomes the first week of its month.
  for(const h of state.chart.history)h.week??=h.month*WEEKS_PER_MONTH;
  return state.chart;
}
const castFans=state=>Object.fromEntries(CAST.filter(r=>state.rivals?.cast?.[r.id]).map(r=>[r.id,Math.round(state.rivals.cast[r.id].fans)]));
// One snapshot a week, taken as the week turns: you and the cast.
export function snapshot(state){
  const c=ensure(state),streams=state.songs.reduce((n,s)=>n+(s.status==='released'?s.monthlyStreams:0),0);
  const point={week:weekIndex(state),month:state.month,fans:Math.round(state.fans),respect:Math.round(state.respect),hype:Math.round(state.hype),streams,followers:state.feed?.followers??null,cast:castFans(state)};
  c.history=c.history.filter(h=>h.week!==point.week);c.history.push(point);
  if(c.history.length>KEEP)c.history.splice(0,c.history.length-KEEP);
  return point;
}
// The week's update: a snapshot, and where you now stand. Returns a note when you climb into the top three.
export function weekly(state){
  const c=ensure(state);snapshot(state);
  const t=trending(state),me=t.findIndex(x=>x.id==='you')+1,before=c.rank;
  c.rank=me||null;if(me&&(c.best==null||me<c.best))c.best=me;
  c.note=me&&me<=3&&(before==null||me<before)?{rank:me,name:form(state).name,month:state.month,week:weekIndex(state)}:null;
  return c.note;
}
// The history with the present on the end, for growth.
function series(state){const h=ensure(state).history,w=weekIndex(state),now={week:w,month:state.month,fans:state.fans,cast:castFans(state),streams:null};return h.at(-1)?.week===w?h:[...h,now];}
export const monthly=weekly;   // older callers
function growth(now,then){return then>0?(now-then)/then:0;}
// Trending: you and the rival cast, ranked by real fan growth over the last twelve weeks (or as far back as there is).
export function trending(state){
  const s=series(state),last=s.at(-1),base=s.find(p=>p.week>=last.week-TREND_WEEKS)??s[0];
  const rows=[{id:'you',name:state.build.name.trim()||'THE UNKNOWN',fans:last.fans,growth:growth(last.fans,base.fans),you:true}];
  for(const [id,fans] of Object.entries(last.cast??{})){const r=rival(id);rows.push({id,name:r.name,portraits:r.portraits,fans,growth:growth(fans,base.cast?.[id]??fans)});}
  return rows.sort((a,b)=>b.growth-a.growth||b.fans-a.fans);
}
// Top singles: your released songs by this month's plays.
export function topSingles(state,n=10){
  return state.songs.filter(s=>s.status==='released').sort((a,b)=>b.monthlyStreams-a.monthlyStreams).slice(0,n)
    .map((s,i)=>({rank:i+1,id:s.id,title:s.title,streams:s.monthlyStreams,total:s.totalStreams??0,released:s.releasedMonth,breakout:!!s.breakout,album:s.album?state.albums?.[s.album-1]?.title??null:null}));
}
// Latest and upcoming: yours out in the last six months, yours announced, and the rivals' next drops in the coming three.
export function releases(state){
  const latest=[...state.songs.filter(s=>s.status==='released'&&!s.album&&state.month-s.releasedMonth<6).map(s=>({kind:'single',title:s.title,month:s.releasedMonth,you:true})),
    ...(state.albums??[]).filter(a=>state.month-a.month<6).map(a=>({kind:'album',title:a.title,month:a.month,you:true}))].sort((a,b)=>b.month-a.month);
  const upcoming=[...state.songs.filter(s=>s.status==='scheduled').map(s=>({kind:'single',title:s.title,month:(s.prep?.announced??state.month-1)+1,you:true})),
    ...CAST.filter(r=>state.rivals?.cast?.[r.id]?.nextDrop!=null).map(r=>({kind:r.id==='saint'?'album':'single',name:r.name,portraits:r.portraits,month:state.rivals.cast[r.id].nextDrop}))
      .filter(x=>x.month>=state.month&&x.month<=state.month+3)].sort((a,b)=>a.month-b.month);
  return {latest,upcoming};
}
// Your profile: the headline numbers and growth month by month.
export function profile(state){
  const s=series(state),first=s[0],st=state.stats;
  const top=[...state.songs].filter(x=>x.status==='released').sort((a,b)=>(b.totalStreams??0)-(a.totalStreams??0))[0]??null;
  return {fans:state.fans,peak:st.peakFans,respect:Math.round(state.respect),releases:st.releases,albums:(state.albums??[]).length,breakouts:st.breakouts,
    followers:state.feed?.followers??null,top:top?{title:top.title,total:top.totalStreams??0}:null,best:ensure(state).best,
    points:monthEnds(s).map(p=>({month:p.month,fans:p.fans})),since:first.month,growth:growth(state.fans,first.fans)};
}
// The last point of each month, for the month-by-month chart.
function monthEnds(s){const out=[];for(const p of s){if(out.at(-1)?.month===p.month)out[out.length-1]=p;else out.push(p);}return out;}
// The discography, newest first: singles and albums with their critics and totals.
export function discography(state){
  const singles=state.songs.filter(s=>s.status==='released'&&!s.album).map(s=>({kind:'single',title:s.title,month:s.releasedMonth,critic:s.critic,total:s.totalStreams??0,breakout:!!s.breakout,type:s.type}));
  const albums=(state.albums??[]).map(a=>({kind:'album',title:a.title,month:a.month,critic:a.critic,tracks:a.tracks,total:state.songs.filter(s=>s.album===a.id).reduce((n,s)=>n+(s.totalStreams??0),0)}));
  return [...singles,...albums].sort((a,b)=>b.month-a.month);
}

// ---------- certifications (section 16B) ----------
// Units in the money of the year: copies sold, then downloads, then streams counted as units. One set of thresholds
// for singles and albums. Game numbers: a hitmaker's best single goes gold in most careers, platinum in a good one.
export const CERTS=[
  {id:'gold',label:'Gold',units:500e3},
  {id:'platinum',label:'Platinum',units:1e6},
  {id:'multi',label:'Multi-platinum',units:2e6},
  {id:'diamond',label:'Diamond',units:10e6}
];
// How the business counted it, by the year a record came out.
export function unitWord(year){return year<1992?'tapes and records sold':year<2005?'copies sold':year<2014?'copies and downloads':'units (sales and streams)';}
// Plays to one unit: fewer in a small market, so a hit in 1994 and a hit in 2024 both go gold. Game-balance values.
export const PLAYS_PER_UNIT=30,ALBUM_FACTOR=2;
export function playsPerUnit(state,month){const m=E.rules(state,state.startYear+month/12).market;return PLAYS_PER_UNIT*(m/E.ERA_RULES['2020s'].market)**.8;}
export const unitsOf=(state,song)=>Math.floor((song.totalStreams??0)/playsPerUnit(state,song.releasedMonth??state.month));
export function albumUnits(state,album){
  const tracks=state.songs.filter(s=>s.album===album.id);
  return Math.floor(tracks.reduce((n,s)=>n+(s.totalStreams??0),0)/(playsPerUnit(state,album.month)*ALBUM_FACTOR));
}
// The certification a number of units has reached, and for multi-platinum how many times over.
export function certFor(units){
  let c=null;for(const x of CERTS)if(units>=x.units)c=x;if(!c)return null;
  const times=c.id==='multi'?Math.floor(units/1e6):1;
  return {...c,times,label:c.id==='multi'?`${times}× Platinum`:c.label};
}
const RANK=Object.fromEntries(CERTS.map((c,i)=>[c.id,i]));
// The plaques sheet: gold single, platinum single, multi-platinum, gold album, platinum album, diamond.
export function plaqueArt(kind,level){return level==='diamond'?5:kind==='album'?(level==='gold'?3:4):level==='gold'?0:level==='platinum'?1:2;}
// Checked at the end of each month: new and upgraded plaques. Returns what changed.
export function certify(state){
  const wall=state.plaques??=[],out=[];
  const check=(kind,ref,title,units,month)=>{
    const c=certFor(units);if(!c)return;
    const id=`${kind}:${ref}`,have=wall.find(p=>p.id===id);
    if(have&&(RANK[have.level]>RANK[c.id]||(have.level===c.id&&have.times>=c.times)))return;
    const year=E.year({...state,month});
    const p={id,kind,title,level:c.id,times:c.times,label:c.label,units,word:unitWord(year),month:state.month,seen:false};
    if(have)Object.assign(have,p);else wall.push(p);
    out.push(p);
  };
  for(const s of state.songs)if(s.status==='released'&&!s.album)check('single',s.id,s.title,unitsOf(state,s),s.releasedMonth);
  for(const a of state.albums??[])check('album',a.id,a.title,albumUnits(state,a),a.month);
  return out;
}
