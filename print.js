// Print (docs/career-mode.md section 16F): The Vinyl Room's monthly issue and The Daily Current's music page.
// An issue is put together as the month closes, from what really happened that month (the press stories, your
// releases and albums, shows, battles, signings, the city's news and the chart), and kept on the magazine stack.
// The words follow voice.js, so a 1988 issue reads like 1988. Pure rules: no DOM.
import * as E from './era.js';
import * as V from './voice.js';
import * as Press from './media.js';
import * as Charts from './charts.js';
import * as R from './rivals.js';

export const KEEP=24;   // issues on the stack
export const MAGAZINE='The Vinyl Room',PAPER='The Daily Current';
// The cover frame by year (ui/cards.webp), black and gold for a month with a plaque in it.
export function coverStyle(year,special=false){return special?'black-gold':year<1990?'aged':year<2000?'red':year<2010?'gold':year<2020?'chrome':'white';}
// The printed chart's paper (ui/chart-sheets.webp).
export function sheet(year){return year<1990?'aged':year<2000?'newsprint':year<2010?'red':'white';}
// Event pictures (scenes/events.webp).
export const PICTURES=['cypher','concert','studio','podcast','video','signing','press','listening','arena','store','battle','awards'];

export function ensure(state){state.print??={issues:[],seen:null};return state.print;}
const you=state=>state.build.name.trim()||'THE UNKNOWN';
const yearOf=(state,m)=>state.startYear+Math.floor(m/12);
const num=n=>{const a=Math.abs(n);return a>=1e6?(n/1e6).toFixed(1)+'M':a>=1e5?Math.round(n/1e3)+'K':a>=1e3?(n/1e3).toFixed(1)+'K':String(Math.round(n));};

// ---------- what happened this month ----------
// Each piece: kind, a headline, a short body, a picture, its weight (the biggest makes the cover) and who it's about.
function pieces(state,m){
  const out=[],y=yearOf(state,m),plays=V.term(state,'plays',y),name=you(state);
  // The press: The Vinyl Room's own stories in full, the rest in brief.
  for(const s of Press.published(state).filter(x=>x.due===m)){
    const own=s.outlet==='vinyl';
    out.push({kind:own?'story':'brief',title:s.headline,body:s.body,outlet:Press.OUTLETS[s.outlet].name,tone:s.tone,
      picture:{breakout:'concert',album:'listening',signed:'signing',declined:'press',dropped:'press',bought:'signing',viral:'video',backlash:'press',quote:'podcast',diss:'battle',rave:'studio',pan:'studio',imprint:'signing',apology:'press',brandLost:'press'}[s.kind]??'press',
      weight:(own?30:18)+(s.kind==='breakout'?25:0)+(s.kind==='album'?20:0)+(s.kind==='signed'?20:0),star:'you'});
  }
  // Your albums get a review; your singles a line in the release roundup.
  for(const a of (state.albums??[]).filter(x=>x.month===m))
    out.push({kind:'review',title:`${a.title}`,body:`${name}'s album, ${a.tracks} tracks. ${a.critic>=85?'A record people will be quoting for years.':a.critic>=70?'Strong, with a few tracks that run long.':a.critic>=50?'Some highs, some filler.':'It doesn\'t hang together.'}`,
      score:a.critic,picture:'listening',weight:45,star:'you'});
  const singles=state.songs.filter(s=>s.status==='released'&&s.releasedMonth===m&&!s.album);
  if(singles.length)out.push({kind:'roundup',title:'New this month',body:singles.map(s=>`"${s.title}" by ${name}${s.critic!=null?` (critics ${s.critic})`:''}`).join('. ')+'.',
    picture:'store',weight:12+Math.max(0,...singles.map(s=>s.breakout?30:0)),star:'you'});
  // Shows, battles and signings, from the month's log.
  for(const e of (state.log??[]).filter(x=>x.month===m)){
    if(/^Show at /.test(e.text))out.push({kind:'event',title:'Live at the Underground',body:e.text.replace(/\. \+.*$/,'.'),picture:'cypher',weight:8,star:'you'});
    else if(/^Round \d+ with /.test(e.text))out.push({kind:'event',title:/battle at/.test(e.text)?'Battle report':'The beef, round by round',body:e.text,picture:'battle',weight:22,star:'you'});
    else if(/^Signed a /.test(e.text))out.push({kind:'event',title:'Pen to paper',body:e.text,picture:'signing',weight:20,star:'you'});
    else if(/certified/i.test(e.text))out.push({kind:'event',title:'On the wall',body:e.text,picture:'awards',weight:35,star:'you',plaque:true});
  }
  // The city: rivals' drops and feuds.
  for(const n of (state.rivals?.news??[]).filter(x=>x.month===m)){
    const r=n.by?R.rival(n.by):null;
    out.push({kind:'city',title:r?r.name:'Around the city',body:n.text,picture:n.kind==='drop'?'store':n.kind==='diss'?'battle':'cypher',weight:r?6+Math.min(20,(state.rivals.cast?.[r.id]?.fans??0)/1e5):3,star:r?.id??null});
  }
  // Wording the year wouldn't use is left out (voice.js).
  // The same thing twice is printed once.
  const seen=new Set();
  return out.filter(p=>V.fits(state,`${p.title} ${p.body}`,y)).filter(p=>{const k=`${p.title}|${p.body}`;if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>b.weight-a.weight);
}
// The city's top eight by fans at the end of the month (the chart history), you included.
export function chartAt(state,m){
  const h=Charts.ensure(state).history.filter(p=>p.month===m).at(-1);
  const rows=[{id:'you',name:you(state),fans:Math.round(h?.fans??state.fans),you:true},...Object.entries(h?.cast??Object.fromEntries(Object.entries(state.rivals?.cast??{}).map(([id,c])=>[id,c.fans])))
    .map(([id,fans])=>({id,name:R.rival(id)?.name??id,fans:Math.round(fans)}))];
  const before=Charts.ensure(state).history.filter(p=>p.month===m-1).at(-1);
  const rank=list=>list.sort((a,b)=>b.fans-a.fans).map(x=>x.id);
  const prev=before?rank([{id:'you',fans:before.fans},...Object.entries(before.cast??{}).map(([id,fans])=>({id,fans}))]):null;
  return rows.sort((a,b)=>b.fans-a.fans).slice(0,8).map((x,i)=>{const p=prev?prev.indexOf(x.id):-1;return {...x,rank:i+1,move:!prev?'same':p<0?'new':p>i?'up':p<i?'down':'same',fansText:num(x.fans)};});
}
// The cover line for the lead piece.
function coverLine(state,lead,m){
  const y=yearOf(state,m),name=you(state);
  if(!lead)return {headline:`The ${state.build.scene==='Global / Other'?'City':state.build.scene} Issue`,sub:'Who\'s next, and who\'s been waiting'};
  if(lead.star&&lead.star!=='you'){const r=R.rival(lead.star);return {headline:r?r.name.toUpperCase():lead.title,sub:lead.body};}
  const lines={review:[`${name}: the album`,`Inside “${lead.title}”`],story:[lead.title],event:[`${name}: ${lead.title}`],roundup:[`${name} arrives`],brief:[lead.title]}[lead.kind]??[lead.title];
  return {headline:V.choose(state,lines,V.seeded(`cover:${m}:${lead.title}`),lines[0]).toUpperCase(),sub:lead.kind==='review'?`Critics ${lead.score}`:lead.body?.slice(0,90)??''};
}

// ---------- the issue ----------
// Put the month's issue together and keep it. Called once as the month closes; calling it again replaces it.
export function publish(state,m=state.month){
  const P=ensure(state),y=yearOf(state,m),list=pieces(state,m);
  const lead=list.find(p=>p.kind!=='city')??list[0]??null;
  const special=list.some(p=>p.plaque);
  const starId=lead?.star??null,starRival=starId&&starId!=='you'?R.rival(starId):null;
  const issue={month:m,year:y,no:P.issues.length?Math.max(...P.issues.map(i=>i.no))+1:1,
    cover:{style:coverStyle(y,special),...coverLine(state,lead,m),picture:starRival?null:(lead?.picture??'cypher'),portraits:starRival?.portraits??null,star:starId},
    contents:list.slice(0,10).map(({weight,plaque,...p})=>p),
    chart:{sheet:sheet(y),title:V.term(state,'charts',y),rows:chartAt(state,m)},
    paper:paper(state,list,m)};
  P.issues=[issue,...P.issues.filter(i=>i.month!==m)].sort((a,b)=>b.month-a.month).slice(0,KEEP);
  return issue;
}
// The Daily Current's music page: a headline, a lead story and three columns.
function paper(state,list,m){
  const daily=Press.published(state).find(s=>s.due===m&&s.outlet==='daily');
  const lead=daily?{title:daily.headline,body:daily.body}:list[0]?{title:list[0].title,body:list[0].body}:{title:'A quiet month in music',body:'The clubs were full and the record stores were busy, but nothing broke through.'};
  const cols=list.filter(p=>p.title!==lead.title).slice(0,3).map(p=>({title:p.title,body:p.body}));
  return {name:PAPER,lead,cols};
}
export const issues=state=>ensure(state).issues;
export const latest=state=>ensure(state).issues[0]??null;
export const issue=(state,m)=>ensure(state).issues.find(i=>i.month===m)??null;
// A new issue you haven't opened: for the magazines' badge.
export const unseen=state=>{const l=latest(state);return !!l&&ensure(state).seen!==l.month;};
export function markSeen(state){const l=latest(state);if(l)ensure(state).seen=l.month;}
