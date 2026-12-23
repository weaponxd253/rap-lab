// The slower clocks: every quarter an industry trend and the label's review, every year the awards
// and a look back at the year. Pure rules on state.seasons, like career.js. docs/career-mode.md section 16K.
// The Static Awards are run by Static Magazine, one of the review outlets (release.js); the name is fictional.
import * as V from './voice.js';
import {label as labelOf,message as labelMessage} from './labels.js';
import {runsOwn} from './deal-types.js';

export const MONTHS_PER_QUARTER=3;
// What the industry wants this quarter: releases of that kind reach a few more new listeners.
export const TRENDS=[
  {id:'hooks',type:'commercial',boost:.12,news:'Hooks are everywhere this season. Radio wants choruses.'},
  {id:'bars',type:'lyrical',boost:.12,news:'The heads are back: lyricists are getting the attention this season.'},
  {id:'left',type:'experimental',boost:.15,news:'Left-field records are breaking through this season.'},
  {id:'beef',type:'diss',boost:.15,news:'Everybody is watching the beefs this season.'}
];
export const AWARDS={name:'The Static Awards',by:'Static Magazine'};
export const AWARD_RESPECT=2,AWARD_HYPE=6;
export const CATEGORIES=[
  {id:'new',label:'Best New Artist'},
  {id:'single',label:'Single of the Year'},
  {id:'lyricist',label:'Lyricist of the Year'},
  {id:'album',label:'Album of the Year'}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

export function ensure(state){
  state.seasons??={trend:null,reviews:[],years:[],awards:[],yearStart:start(state),quarterStart:start(state)};
  return state.seasons;
}
// The numbers at the start of a year or quarter, to compare against at its end.
const start=state=>({month:state.month,fans:Math.round(state.fans),respect:Math.round(state.respect),earnings:state.stats.earnings,
  releases:state.stats.releases,shows:state.stats.shows,streams:state.stats.lifetimeStreams});

export const quarter=state=>Math.floor(state.month/MONTHS_PER_QUARTER);
export const trend=state=>TRENDS.find(t=>t.id===ensure(state).trend)??null;
// How much more a release of this kind reaches this quarter.
export function trendBoost(state,song){const t=state.seasons?.trend?TRENDS.find(x=>x.id===state.seasons.trend):null;return t&&song.type===t.type?1+t.boost:1;}

// After the month turns. A new quarter: the label's review of the last one, and a new trend.
// A new year: the awards and the year in review. Returns what happened, for the month report.
export function monthly(state,say=()=>{}){
  const s=ensure(state),out={};
  if(state.month%MONTHS_PER_QUARTER===0){
    out.review=review(state);
    const r=V.seeded(`trend:${state.build?.name??''}:${quarter(state)}`),t=TRENDS[Math.floor(r()*TRENDS.length)];
    s.trend=t.id;out.trend=t;say(t.news);
    s.quarterStart=start(state);
  }
  if(state.month%12===0&&state.month>0){
    out.year=yearInReview(state);
    out.awards=awards(state,out.year);
    s.yearStart=start(state);
  }
  return out;
}

// The label looks at the quarter: releases, streams and how happy they are. A good review means more
// behind the next single; a bad one is a warning.
export function review(state){
  const d=state.deal,s=ensure(state),q=s.quarterStart;
  if(runsOwn(d)||d.satisfaction==null)return null;
  const l=labelOf(d.label),releases=state.stats.releases-q.releases,streams=state.stats.lifetimeStreams-q.streams,sat=Math.round(d.satisfaction);
  const mood=sat>=70?'good':sat<40?'bad':'fine';
  const r={month:state.month,label:d.label,releases,streams,satisfaction:sat,mood};
  s.reviews.unshift(r);s.reviews.length=Math.min(s.reviews.length,8);
  if(mood==='good')d.reviewBoost=.1;
  const plays=streams.toLocaleString('en-US');
  labelMessage(state,d.label,mood==='good'?`Quarterly review: ${releases} release${releases===1?'':'s'}, ${plays} plays. We're happy. We're putting more behind your next single.`
    :mood==='bad'?`Quarterly review: ${releases} release${releases===1?'':'s'}, ${plays} plays. This isn't what we signed. We need to see more next quarter.`
    :`Quarterly review: ${releases} release${releases===1?'':'s'}, ${plays} plays. Steady. Keep it moving.`);
  r.name=l?.name??'Your label';
  return r;
}

// The year that just ended, against the start of it.
export function yearInReview(state){
  const s=ensure(state),y=s.yearStart,yearMonths=[state.month-12,state.month-1];
  const songs=state.songs.filter(x=>x.status==='released'&&x.releasedMonth>=yearMonths[0]&&x.releasedMonth<=yearMonths[1]);
  const best=[...songs].sort((a,b)=>score(b)-score(a))[0]??null;
  const r={year:(state.startYear??0)+Math.floor((state.month-1)/12),fansFrom:y.fans,fansTo:Math.round(state.fans),respectFrom:y.respect,respectTo:Math.round(state.respect),
    releases:state.stats.releases-y.releases,shows:state.stats.shows-y.shows,earned:state.stats.earnings-y.earnings,streams:state.stats.lifetimeStreams-y.streams,
    best:best?{title:best.title,critic:best.critic,total:best.totalStreams??0}:null};
  s.years.unshift(r);s.years.length=Math.min(s.years.length,40);
  return r;
}
// A single's case for an award: what the critics said, and how far it went.
const score=song=>(song.critic??0)+10*Math.log10(1+(song.totalStreams??0))+(song.breakout?15:0);

// The Static Awards: nominations from the year's work, wins on the same numbers with a seeded roll,
// so a reload doesn't change the result. A win: respect, hype and a line in the log.
export function awards(state,year){
  const s=ensure(state),out=[],career=state.month/12;
  const best=year.best?state.songs.find(x=>x.title===year.best.title&&x.status==='released'):null;
  // Voters want a body of work: a good score, and an album that holds together. The best rival album is in the running too.
  const from=state.month-12,album=(state.albums??[]).filter(a=>a.month>=from&&a.type!=='compilation'&&a.type!=='ep'&&(a.critic>=74||a.critic>=68&&a.cohesion?.score>=78)).sort((a,b)=>b.critic+(b.cohesion?.score??0)/5-a.critic-(a.cohesion?.score??0)/5)[0];
  const rival=(state.rivals?.songs??[]).filter(s=>s.kind==='album'&&s.month>=from&&s.cohesion).sort((a,b)=>b.critic+b.cohesion.score/6-a.critic-a.cohesion.score/6)[0];
  const chances={
    new:career<=2&&year.releases>0&&year.fansTo>=2000?clamp(.15+(year.fansTo-year.fansFrom)/Math.max(5000,year.fansTo)*.6,.1,.7):null,
    single:best&&(best.critic>=70||best.breakout)?clamp((best.critic-65)/40+(best.breakout?.2:0)+state.respect/400,.05,.8):null,
    lyricist:state.respect>=60&&year.releases>0?clamp((state.respect-58)/80,.05,.5):null,
    album:album?clamp((album.critic-72)/40+((album.cohesion?.score??62)-62)/90+state.respect/500-(rival?Math.max(0,rival.critic+(rival.cohesion.score-62)/6-album.critic)/40:0),.04,.75):null
  };
  for(const c of CATEGORIES){
    const p=chances[c.id];if(p==null)continue;
    const win=V.seeded(`award:${state.build?.name??''}:${year.year}:${c.id}`)()<p;
    const a={year:year.year,category:c.id,label:c.label,win,song:c.id==='single'?best.title:c.id==='album'?album.title:null};
    out.push(a);s.awards.unshift(a);
    if(win){state.respect=clamp(state.respect+AWARD_RESPECT,0,100);state.hype=clamp(state.hype+AWARD_HYPE,0,100);state.stats.awards=(state.stats.awards??0)+1;}
  }
  s.awards.length=Math.min(s.awards.length,60);
  return out;
}
