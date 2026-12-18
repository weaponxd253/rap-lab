// Your career as material: the moments a storytelling song or a career subject can draw on (docs/career-mode.md section 14).
// Most moments are read from the state that already exists (songs, deals, rounds, the imprint); the few the state
// doesn't keep are recorded as they happen with career.milestone() (a first show, a turned-down label, going broke).
import {rival,DAY_ONE} from './rivals.js';
import {label} from './labels.js';

const short=id=>label(id)?.short??label(id)?.name??'the label';
const fmtFans=n=>n>=1e6?`${(n/1e6).toFixed(n>=1e7?0:1)} million`:n>=1e3?`${Math.round(n/1e3)} thousand`:`${n}`;

// Every moment: {id, kind, month, text, role (the chapter it suits), mood (-1, 0, 1), subject (the lyrical bank it feeds)}.
export function moments(state){
  const out=[],add=(kind,month,text,role,mood,subject,key='')=>out.push({id:`m:${kind}${key?`:${key}`:''}`,kind,month,text,role,mood,subject});
  add('start',0,`Eighteen in a bedroom in ${state.build.scene.includes('/')?'the city':state.build.scene} with a notebook and a plan`,'setup',0,'block');
  const songs=[...state.songs].sort((a,b)=>a.writtenMonth-b.writtenMonth);
  if(songs[0])add('first-song',songs[0].writtenMonth,`Wrote "${songs[0].title}" at a desk that wobbled`,'setup',0,'ambition');
  const released=state.songs.filter(s=>s.releasedMonth!=null).sort((a,b)=>a.releasedMonth-b.releasedMonth);
  if(released[0])add('first-release',released[0].releasedMonth,`Put out "${released[0].title}" and refreshed the page all night`,'setup',0,'ambition');
  for(const s of released.filter(s=>s.breakout).slice(-2))add('breakout',s.releasedMonth,`"${s.title}" caught fire and my phone wouldn't stop`,'turn',1,'ambition',s.id);
  for(const m of state.milestones??[]){
    if(m.kind==='first-show')add('first-show',m.month,`First show at the Underground, ${m.crowd} people, my hands shaking`,'setup',0,'ambition');
    if(m.kind==='broke')add('broke',m.month,'Behind on rent, counting quarters for the bus','conflict',-1,'money',m.month);
    if(m.kind==='certified'&&(m.level==='gold'||m.level==='diamond'))add('plaque',m.month,`Hung a ${m.level} plaque for "${m.title}" on the bedroom wall`,'resolution',1,'ambition',m.title);
    if(m.kind==='declined')add('declined',m.month,`Told ${short(m.label)} no, and they said I'd regret it`,'conflict',0,'money',m.label);
  }
  for(const d of state.pastDeals??[]){
    add('signed',d.signed,`Signed with ${short(d.label)}, the pen shaking on the line`,'turn',1,'ambition',d.label);
    if(d.reason==='dropped')add('dropped',d.ended,`${short(d.label)} dropped me, my whole career in a box`,'conflict',-1,'loyalty',d.label);
    else if(d.reason==='bought')add('bought-out',d.ended,`Paid my way out of ${short(d.label)} and bought my own name back`,'turn',1,'money',d.label);
    else add('deal-done',d.ended,`My deal with ${short(d.label)} ran out and I walked out free`,'resolution',0,'money',d.label);
  }
  if(state.deal)add('signed',state.deal.signed,`Signed with ${short(state.deal.label)}, the pen shaking on the line`,'turn',1,'ambition',state.deal.label);
  for(const [id,rel] of Object.entries(state.rivals?.rel??{})){
    const r=rival(id);if(!r)continue;
    const last=rel.rounds?.at(-1);
    if(last)add(last.winner==='you'?'beat':'lost',last.month,last.winner==='you'?`${r.name} came at me, and the city gave it to me`:`Lost a round to ${r.name}, and the whole city laughed`,last.winner==='you'?'turn':'conflict',last.winner==='you'?1:-1,last.winner==='you'?'ambition':'loyalty',id);
    if(id===DAY_ONE&&rel.status==='friend')add('kade',0,'Kade held the camera back when nobody else would','setup',0,'loyalty');
    if(id===DAY_ONE&&rel.mutual<20&&rel.status!=='friend')add('kade-gone',rel.touched??rel.since??0,'My day one turned his back on me','conflict',-1,'loyalty');
  }
  if(state.imprint)add('imprint',state.imprint.founded,`Started ${state.imprint.name} so the next kid gets a shot`,'resolution',1,'money');
  if(state.fans>=10000)add('fans',state.month,`Now ${fmtFans(state.fans)} people know my name`,'resolution',1,'ambition');
  if(state.respect>=60)add('respect',state.month,'Now even the critics say I\'m one of the realest','resolution',1,'ambition');
  return out.sort((a,b)=>a.month-b.month);
}

// Moments worth a whole lyrical or commercial song: recent and dramatic ones. Written within six months, critics hear that it's real.
const SUBJECT_KINDS={breakout:'The Night It Blew Up',broke:'Behind on Rent',declined:'The Deal I Turned Down',signed:'Ink on the Contract',dropped:'Dropped',
  'bought-out':'Bought My Name Back',beat:'Round Won',lost:'The Round I Lost','kade-gone':'Day One, Gone',imprint:'My Own Label','first-show':'First Show'};
export const AUTHENTIC_MONTHS=6;
export function careerSubjects(state){
  return moments(state).filter(m=>SUBJECT_KINDS[m.kind]&&state.month-m.month<=24).slice(-3).reverse()
    .map(m=>({id:m.id,label:SUBJECT_KINDS[m.kind],theme:m.text,bank:m.subject,month:m.month,career:true}));
}
