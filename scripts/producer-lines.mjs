// Producer lines in whole careers (docs/dialogue-plan.md, "Producer lines and the facts"). Plays sessions by hand and by quick
// record, argues, listens, releases, and keeps its own record of what happened. Every line a producer says is checked against
// that record, not against the facts in studio-facts.js. Run: node scripts/producer-lines.mjs [careers per era]
import fs from 'node:fs';
import * as C from '../career.js';
import * as Arc from '../career-arc.js';
import * as D from '../dialogue.js';
import * as T from '../takes.js';
import * as Rep from '../replies.js';
import * as SE from '../studio-events.js';
import * as Rel from '../producer-relations.js';
import * as B from '../beats.js';
import * as V from '../voice.js';
import {PRODUCERS} from '../producer-data.js';
import {ARCHETYPES} from './balance.mjs';

const live=JSON.parse(fs.readFileSync(new URL('../assets/content/dialogue.json',import.meta.url))).entries,byId=new Map(live.map(e=>[e.id,e]));
const ours=live.filter(e=>['producer','studio'].includes(e.kind)),STRONG=/\b(damn|hell|shit|pissed|ass|fuck)/i;
const n=+process.argv[2]||6,YEARS=[1984,1996,2004,2014,2024,2036],DAYS=12;
const errors={},heard={},wrong=[],opened=[],secrets={},all={sessions:0,lines:0,byHand:0,strong:0,clean:0};

function career(year,i){
  const r=B.seeded(`producers:${year}:${i}`),same=i%5>2,style=['quiet','stubborn','warm'][i%3],s=C.startCareer({name:'Nova Kane',picks:i%5===4?{}:Object.values(ARCHETYPES)[i%5].picks,scene:['Chicago','Los Angeles','Atlanta'][i%3]},{artistId:`pl${i}`,startYear:year}),clean=i%4===3;
  const mine=PRODUCERS.map(p=>p.id),main=[mine[i%mine.length],mine[(i*5+3)%mine.length]],log={rows:[],sessions:[],listened:new Set(),told:{}};D.setClean(clean);
  for(let m=0;m<DAYS*12&&!s.ended;m++){
    if(s.arc)s.arc.strain=m%30<3?95:Math.min(s.arc.strain??0,40);   // a worn-out spell now and then
    if(s.arc){if(m%24>17)s.arc.fatigue=80;if(m%36===10)Arc.onReinvent(s,{genre:'trap'});}   // a rut, and a new direction
    for(let k=0;k<2;k++){
      s.energy=r()<.12?45:90;s.cash=Math.max(s.cash,4e4);s.actionsLeft=k&&r()<.5?4:7;s.fans=Math.max(s.fans,400*m);
      let song;try{song=C.write(s,same||r()<.5?'lyrical':['commercial','storytelling','experimental'][Math.floor(r()*3)],r,r()<.3?{direction:'experimental-record'}:{});}catch{continue;}
      const who=r()<.75?main[Math.floor(r()*2)]:mine[Math.floor(r()*mine.length)];
      const c=B.catalogue(s,who),beat={...c[Math.floor(r()*c.length)],id:`sim${song.id}`,songId:null};B.ensure(s).owned.push(beat);   // any beat of theirs, whatever the shop has left
      const room=['home','local','pro'].filter(x=>!C.roomBlocked(s,song.id,x)),where=room[Math.floor(r()*room.length)]??'home',before=D.lines(s,'studio').length,lastN=D.lines(s,'studio').at(-1)?.n??0;
      const event={who,month:s.month,title:song.title,room:where};s.actionsLeft=Math.max(1,s.actionsLeft);
      try{
        if(r()<.5){T.startSession(s,song.id,{beat:beat.id,room:where});event.takes=[];const early=r()<.3?-55:r()*20,acc=(i%5===4?.05:.35)+r()*.5;
          for(let j=0;j<s.pendingTake.sections.length;j++)for(let a=0,k2=1+Math.floor(r()*4);a<k2;a++){if(T.takeBlocked(s,j))break;const take=T.beginTake(s,j);T.simulateTake(take,acc,r);for(const x of take.notes)if(x.offsetMs!=null)x.offsetMs=early;take.outOfBreath=r()<.12?1:0;event.takes.push({j,off:early,breath:take.outOfBreath,play:T.submitTake(s,j,take).play});}
          T.finishSession(s,r);all.byHand++;}
        else C.record(s,song.id,r,{beat:beat.id,room:where});
      }catch(e){errors[e.message]=(errors[e.message]??0)+1;s.pendingTake=null;continue;}
      all.sessions++;log.sessions.push(event);
      const x=D.lines(s,'studio').at(-1);if(x&&x.n>lastN){all.lines++;clean?all.clean++:0;check(s,x,song,event,log,clean,year,i);}
      if(x&&x.n>lastN){const o=Rep.options(s,x.ref??x).map(q=>q.id);const pick=o.includes('listen')&&r()<.7?'listen':style==='warm'&&o[0]?o[0]:null;if(pick&&o.includes(pick)){try{Rep.reply(s,x.n,pick);if(pick==='listen')log.listened.add(who);}catch{}}}
      const e=SE.pending(s);if(e){const at=SE.pending(s),ids=(at.choices??at.options??[]).map(c=>c.id),id=style==='stubborn'?['insist','refuse'].find(q=>ids.includes(q))??ids[0]:ids[0];const old=Rel.relationship(s,who).history[0];try{SE.choose(s,id);const top=Rel.relationship(s,who).history[0];if(top!==old&&(['insist','refuse'].includes(id)||top.kind==='friction'))log.rows.push({who,month:s.month,title:song.title,over:id!=='talk'&&top.kind==='disagreement'});}catch{}}
      if(r()<.35)try{C.release(s,song.id,r);}catch{}
    }
    s.energy=80;s.health=100;s.actionsLeft=0;try{C.endMonth(s,r);}catch(e){s.month++;}
    s.label=null;
  }
  D.setClean(false);return s;
}
function check(s,x,song,ev,log,clean,year,i){
  const id=x.id.slice(4),e=byId.get(x.id),who=x.from,bad=t=>wrong.push(`${year}/${i} ${id} ${who}: ${t}`);heard[id]=(heard[id]??0)+1;
  const now=year+Math.floor(s.month/12),mine=log.sessions.filter(q=>q.who===who),rows=log.rows.filter(q=>q.who===who),t=ev.takes,count=t?Math.max(...Object.values(Object.groupBy(t,q=>q.j)).map(q=>q.length)):0;
  if(now<e.eraFrom||e.eraTo!=null&&now>e.eraTo||!V.fits(s,e.text))bad('wrong year');
  if(STRONG.test(e.text)){all.strong++;if(clean)bad('strong language with it switched off');}
  if(x.situation==='clash'&&!rows.some(q=>s.month-q.month<=4))bad('no argument lately');
  if(x.situation==='made-up'&&!rows.some(q=>s.month-q.month<=18))bad('nothing to make up');
  if(['TK0028','TK0029','TK0030'].includes(id)&&!rows.at(-1)?.over)bad('never overruled');
  if(id==='MM0001'&&!rows.some(q=>x.text.includes(q.title)))bad('never argued about that one');
  if(['TK0011','PR0017','BZ0041'].includes(id)&&!(t?.[0]?.off<=-25))bad('was not early');
  if(id==='TK0010'&&!t?.some(q=>q.breath))bad('never ran out of breath');
  if(['TK0017','TK0018'].includes(id)&&count<3)bad('not that many takes');if(id==='BZ0045'&&count<2)bad('no second go');
  if(id==='SC0009'&&(who!=='otis'||ev.room!=='local'))bad('not Otis\'s chair');if(['TK0042','TK0043','TK0044','PR0019','TK0018'].includes(id)&&ev.room==='home')bad('was at home');
  if(id==='SC0018'&&ev.room==='pro')bad('no radiator there');if(id==='TK0045'&&ev.room!=='home')bad('no files to send');
  if(id==='SC0019'&&mine.filter(q=>s.month-q.month<=2).length<2)bad('no habit yet');
  if(x.situation==='first-time'&&mine.length!==1)bad(`session ${mine.length}`);if(['TK0020','PR0022','PR0023','PR0024','PR0025'].includes(id)&&mine.length<3)bad('not three together');
  if(id==='TK0040'&&!log.listened.has(who))bad('never asked');
  if(id==='TK0037'&&!mine.some(q=>q.month<s.month&&s.month-q.month<12))bad('never called');
  if(D.personal(e)){const p=Rel.relationship(s,who);opened.push([p.trust,p.chemistry,mine.length,s.month-mine[0].month]);if(p.trust<55||p.chemistry<50||mine.length<3||s.month-mine[0].month<12)bad('barely know each other');const k=`${who}|${id}`;if(log.told[k]!=null){secrets.again=(secrets.again??0)+1;if(s.month-log.told[k]<60||!rows.some(q=>q.month>=log.told[k]))bad('told you that already');}log.told[k]=s.month;}
}
D.install(live);Rep.REPLY.on=true;const t0=Date.now(),first=[];
for(const y of YEARS)for(let i=0;i<n;i++){const s=career(y,i);if(i<1)first.push([y,i,JSON.stringify(s.dialogue)]);}
const keep=structuredClone({heard,all});for(const [y,i,d]of first)if(JSON.stringify(career(y,i).dialogue)!==d)wrong.push(`${y}/${i} said something else the second time`);
const never=ours.filter(e=>!keep.heard[e.id.slice(4)]).map(e=>e.id.slice(4));
console.log(`${YEARS.length*n} careers of ${DAYS} years from ${YEARS.join(', ')}: ${keep.all.sessions} sessions (${keep.all.byHand} by hand), ${keep.all.lines} lines, ${ours.length-never.length} of ${ours.length} heard. ${keep.all.strong} strong, ${keep.all.clean} in careers with that off.`);
console.log(`Personal: ${opened.length}, told again later ${secrets.again??0}. Lowest trust ${Math.min(...opened.map(o=>o[0]))}, chemistry ${Math.min(...opened.map(o=>o[1]))}, sessions ${Math.min(...opened.map(o=>o[2]))}, months ${Math.min(...opened.map(o=>o[3]))}.`);
console.log(`Never heard: ${never.join(' ')||'none'}`);console.log(`Untrue: ${wrong.length}`);for(const w of [...new Set(wrong)].slice(0,25))console.log(' ',w);
console.error(errors,`${((Date.now()-t0)/1000).toFixed(0)} s`);if(wrong.length)process.exitCode=1;
