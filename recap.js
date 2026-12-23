// The end of a week (docs/career-flow.md): what you did with it, what a week's sleep gives back, and what's next.
// Drawn before the week ends, so it's a preview you can walk away from. Pure reads on the career state.
import * as C from './career.js';
import * as Cal from './calendar.js';
import * as Plan from './planner.js';
import * as Team from './team.js';
import * as Standing from './standing.js';
import * as B from './beats.js';
import * as Week from './week.js';

const quote=t=>`"${t}"`;
const list=a=>a.length<2?a.join(''):`${a.slice(0,-1).join(', ')} and ${a.at(-1)}`;
// [icon, once, more than once]
const DID={beat:['listen','Commissioned a beat','Commissioned # beats'],mix:['mix','Worked on a mix','Worked on # mixes'],interview:['interview','Did an interview','Did # interviews'],
  negotiate:['deal','Sat down on business','Sat down on business # times'],rest:['rest','Took time to rest','Rested # times'],rehearse:['perform','Rehearsed the set','Rehearsed the set # times'],
  night:['perform','Played a night at the Underground','Played # nights at the Underground'],tour:['travel','Played a tour date','Played # tour dates'],merch:['money','Worked on the merch','Worked on the merch # times'],
  design:['money','Designed clothes','Designed clothes # times'],fashionweek:['promote','Went to fashion week','Went to fashion week # times'],appointment:['money','Had a fitting','Had # fittings'],move:['travel','Moved home','Moved home # times'],
  promo:['promote','Did promotion','Did promotion # times'],label:['contract','Worked on your label','Worked on your label # times'],invest:['money','Looked after your investments','Looked after your investments # times']};
// What the week added up to, best news first: [{text, icon}]
export function accomplished(state){
  const p=Week.ensure(state),out=[],m=p.mark,by=a=>p.done.filter(d=>d.action===a),songs=a=>[...new Set(by(a).map(d=>state.songs.find(s=>s.id===d.song)).filter(Boolean))];
  const add=(icon,text)=>out.push({icon,text}),names=l=>list(l.map(s=>quote(s.title)));
  const released=songs('release'),live=released.filter(s=>s.status==='released'),dated=released.filter(s=>s.status==='scheduled');
  if(live.length)add('release',`Released ${names(live)}`);
  if(dated.length)add('release',`Set a date for ${names(dated)}`);
  if(by('release').length&&!released.length)add('release','Put a project out');
  const recorded=songs('record');
  if(recorded.length)add('record',recorded.length===1&&recorded[0].quality!=null?`Recorded ${names(recorded)}: quality ${recorded[0].quality}`:`Recorded ${names(recorded)}`);
  const wrote=by('write').length;
  if(wrote){const fresh=m?state.songs.filter(s=>s.id>=m.nextSong).slice(0,wrote):[];add('write',fresh.length?`Finished writing ${names(fresh)}`:'Worked on your writing');}
  const shows=by('perform').length;
  if(shows)add('perform',shows===1?`Played a show${state.lastShow?.grade?`: grade ${state.lastShow.grade}`:''}`:`Played ${shows} shows`);
  for(const [a,[icon,one,more]] of Object.entries(DID)){const n=by(a).length;if(n)add(icon,n===1?one:more.replace('#',String(n)));}
  if(m){const up=B.PRODUCERS.filter(x=>B.relationship(state,x.id)>(m.rel[x.id]??0));if(up.length)add('collab',`Got closer to ${list(up.map(x=>x.short??x.name))}`);}
  return out;
}
// An assistant told to rest you with spare actions does it as the week ends (team.js, the 'rest' task).
function resting(state){
  const a=Team.on(state,'assistant'),out={n:0,energy:0,name:a?.short??a?.name};if(a?.tasks?.rest!=='do')return out;
  while(state.energy+out.energy<70&&out.n<state.actionsLeft){out.n++;out.energy=Math.min(100-state.energy,out.energy-C.ENERGY.rest);}
  return out;
}
export function view(state){
  const m=Week.ensure(state).mark??null,now=Math.round(state.energy),helper=resting(state),back=helper.energy+C.recovery(state),month=C.lastWeek(state),plan=Plan.view(state);
  const diff=k=>m?Math.round(state[k]-m[k]):0;
  const helpers=Team.recovery(state),desk=Standing.desk(state).energy;
  // Next week: your own plan first, then what the calendar has.
  const w=C.weekIndex(state),tonight=new Set(Cal.shows(state).filter(x=>x.week===w).map(x=>x.id)),planned=plan.items.filter(x=>x.when!=='gone'&&!tonight.has(x.key)).slice(0,3).map(x=>({text:x.goal,when:'Planned'})),have=new Set(planned.map(x=>x.text));
  const dated=Cal.entries(state).filter(x=>x.week>w&&x.week<=w+C.WEEKS_PER_MONTH&&!['money','rival'].includes(x.kind)&&!have.has(x.title)).slice(0,3)
    .map(x=>({text:x.title,when:x.week===w+1?'Next week':`In ${x.week-w} weeks`}));
  const next=C.dateLabel({startYear:state.startYear,month:state.month+1}).split(' ')[0];
  const missing=Cal.shows(state).filter(x=>x.week===w).map(x=>x.title),runsOut=Cal.warning(state)?.replace(/ End anyway\?$/,'')??null;
  return {title:`${C.dateLabel(state)} · ${C.weekLabel(state)}`,did:accomplished(state),fans:diff('fans'),cash:diff('cash'),
    energy:{now,back:Math.min(back,100-now),next:Math.min(100,now+back),
      from:[helper.n?`+${helper.energy} because ${helper.name} clears your spare time for rest`:null,helpers?`+${helpers} from the people looking after you`:null,desk?`−${desk} for the business you look after`:null].filter(Boolean)},
    actions:C.ACTIONS_PER_WEEK,unused:state.actionsLeft-helper.n,month,
    ends:month?`The month ends too: your plays pay out and $${C.livingCost(state).toLocaleString('en-US')} goes on rent and bills.`:null,
    warning:[missing.length?`You haven't played ${list(missing)} yet, and it's this week.`:null,runsOut].filter(Boolean).join(' ')||null,coming:[...planned,...dated].slice(0,4),go:month?`Start ${next}`:`Start week ${C.weekOf(state)+2}`};
}
