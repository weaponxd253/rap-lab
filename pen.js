// Writing for other people (docs/career-mode.md, "The invisible pen"): artists and labels ask, you write it in your own
// notebook, and how good it is decides how they take it. Your pen name has a reputation of its own. Nothing here happens
// until you say you're taking work. Uses its own seeded dice, so nothing else in the career moves.
import * as C from './career.js';
import * as D from './song-drafts.js';
import * as R from './rivals.js';
import * as Rights from './rights.js';
import * as Books from './finance.js';
import * as Production from './production.js';
import * as B from './beats.js';
import * as L from './labels.js';
import * as Library from './lyric-library.js';

// Off until what it pays is agreed.
export const PEN={on:false};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),money=n=>`$${Math.round(n).toLocaleString('en-US')}`,steps=(n,k=50)=>Math.round(n/k)*k;
const dice=(state,key)=>B.seeded(`pen:${state.artistId??''}:${key}`);
// The four kinds of client. need: the score they expect. weeks: how long you get. from: the reputation that brings them.
export const TIERS=[
  {id:'local',label:'New artist',from:0,fee:[200,800],share:[2,5],need:42,weeks:5},
  {id:'working',label:'Working artist',from:20,fee:[800,2500],share:[5,8],need:56,weeks:5},
  {id:'known',label:'Known everywhere',from:45,fee:[2500,7500],share:[8,10],need:68,weeks:4},
  {id:'top',label:'One of the biggest',from:70,fee:[7500,25000],share:[10,15],need:78,weeks:4}
];
// People who only ever call about songs. The rivals call too, at whatever size they are by then.
export const CLIENTS=[
  ['keisha-vaun','Keisha Vaun',0,4000],['tunde-west','Tunde West',0,9000],['little-halston','Little Halston',0,15000],['jet-orr','Jet Orr',0,2500],
  ['sol-rivers','Sol Rivers',1,90000],['cass-delray','Cass Delray',1,150000],['omari-finch','Omari Finch',1,60000],['dez-vale','Dez Vale',1,220000],
  ['roman-adeyo','Roman Adeyo',2,900000],['ada-rain','Ada Rain',2,1400000],['velvet-moss','Velvet Moss',2,600000],['kofi-bright','Kofi Bright',2,1800000],
  ['imani-crown','Imani Crown',3,5000000],['dante-royale','Dante Royale',3,8000000],['halverson-twins','The Halverson Twins',3,3500000],['zuri-bell','Zuri Bell',3,6000000]
].map(([id,name,tier,fans])=>({id,name,tier,fans}));
export const OPEN=3,HOLD=3,LATE=2,FIRST=5;   // offers at once, jobs at once, weeks of grace, weeks an offer waits
export const SECRET=1.25,LOVED=12,KILL=.25,LATE_CUT=.8,AGAIN=.05,TOLD=12;
const WANTS={lyrical:['bars people rewind',1],storytelling:['a story from start to finish',.85],experimental:['something nobody else has',.7],commercial:['a hook people can\'t shake',.35]};
export const ensure=state=>{const s=state.pen??={open:false,name:null,rep:0,offers:[],jobs:[],past:[],clients:{},nextId:1,done:0,hits:0,earned:0,quiet:null};return s;};
export const open=state=>!!state.pen?.open;
export const REPUTATIONS=[[85,'The one they all call'],[70,'A name in every studio'],[45,'In demand'],[20,'Getting calls'],[0,'Unknown']];
export const word=state=>REPUTATIONS.find(([n])=>(state.pen?.rep??0)>=n)[1];
// Being respected as an artist opens doors too, but only half as far.
export const standing=state=>Math.max(state.pen?.rep??0,state.respect*.5);
const move=(state,n)=>{const p=ensure(state);p.rep=clamp(p.rep+(n>0?n*(1-p.rep/110):n),0,100);};
export function setOpen(state,on,name=null){if(state.ended)throw new Error('This career has ended.');const p=ensure(state);p.open=!!on;if(name!=null)p.name=String(name).trim().slice(0,32)||null;if(!on)p.offers=[];
  C.addLog(state,on?'You let people know you\'re writing for others.':'You stopped taking writing work.','info');if(on&&!p.offers.length)offer(state);return p;}

// ---------- who's asking ----------
const tierOf=fans=>fans>=2.5e6?3:fans>=4e5?2:fans>=5e4?1:0;
function clients(state){
  const cast=Object.entries(state.rivals?.cast??{}).filter(([id])=>R.rival(id)&&!Rights.beefing(state,id)).map(([id,c])=>({id,name:R.rival(id).name,fans:c.fans,tier:tierOf(c.fans),label:c.label??null}));
  return [...CLIENTS,...cast];
}
export const client=(state,id)=>{const c=CLIENTS.find(c=>c.id===id);return c??(state.rivals?.cast?.[id]&&R.rival(id)?{id,name:R.rival(id).name,fans:state.rivals.cast[id].fans,tier:tierOf(state.rivals.cast[id].fans)}:null);};
// They only ask for subjects there are lines for, verse and hook, whoever's writing.
export function subjects(){const n={};for(const e of Library.lyricEntries())if(!e.types?.includes('diss')&&e.type!=='diss'&&e.type!=='response')for(const c of e.concepts)for(const s of ['verse','hook'])if(e.sections.includes(s))(n[c]??={verse:0,hook:0})[s]++;return Library.CONCEPTS.map(c=>c.id).filter(c=>n[c]?.verse>=16&&n[c].hook>=2);}
function offer(state){
  const p=ensure(state),rnd=dice(state,`offer:${p.nextId}`),now=C.weekIndex(state),reach=TIERS.filter(t=>standing(state)>=t.from).length-1;
  // Mostly the best you can get, sometimes a step below it.
  const tier=clamp(reach-(rnd()<.35?1:0)-(rnd()<.1?1:0),0,3),t=TIERS[tier],taken=new Set([...p.offers,...p.jobs].map(o=>o.clientId));
  const pool=clients(state).filter(c=>c.tier===tier&&!taken.has(c.id)&&!p.clients[c.id]?.closed);if(!pool.length)return null;
  // People who liked the last one call again.
  const back=pool.filter(c=>p.clients[c.id]?.n),c=back.length&&rnd()<.45?back[Math.floor(rnd()*back.length)]:pool[Math.floor(rnd()*pool.length)];
  const types=Object.keys(WANTS),type=types[Math.floor(rnd()*types.length)],secret=!(p.quiet!=null&&state.month-p.quiet<TOLD)&&rnd()<.3+.1*tier,size=rnd(),regular=1+Math.min(5,p.clients[c.id]?.n??0)*AGAIN;
  const label=c.label??(tier&&rnd()<.5?L.LABELS[Math.floor(rnd()*L.LABELS.length)].id:null),about=subjects(),concept=about[Math.floor(rnd()*about.length)];
  const o={id:p.nextId++,clientId:c.id,name:c.name,tier,type,concept,label,secret,fee:Math.max(200,steps((t.fee[0]+(t.fee[1]-t.fee[0])*size**1.4)*(secret?SECRET:1)*regular)),
    share:Math.round(t.share[0]+(t.share[1]-t.share[0])*rnd()),weeks:t.weeks,need:t.need,week:now,until:now+FIRST};
  p.offers.push(o);C.addLog(state,`${asker(o)} wants a song from you. Look under writing for other people.`,'info');return o;
}
export const asker=o=>o.label?`${L.label(o.label)?.short??'A label'}, for ${o.name},`:o.name;
const conceptName=id=>Library.CONCEPTS.find(c=>c.id===id)?.label.toLowerCase()??id;
export const wants=o=>`${WANTS[o.type][0][0].toUpperCase()}${WANTS[o.type][0].slice(1)}, about ${conceptName(o.concept)}`;
const offerOf=(state,id)=>{const o=ensure(state).offers.find(x=>x.id===id);if(!o)throw new Error('That offer is gone.');return o;};
// Ask once: more money, or your name on it. If they say no they may take it to somebody else.
export const ASKS={money:{label:'Ask for more money',by:.3},credit:{label:'Ask for your name on it',by:0}};
export const askOdds=(state,o,what)=>clamp(.25+.35*C.bizSkill(state)+(standing(state)-TIERS[o.tier].from)/160+(what==='credit'?-.05:0),.1,.85);
export const askBlocked=(state,o,what)=>o.asked?'They\'ve given you their answer.':what==='credit'&&!o.secret?'Your name is on it already.':null;
export function ask(state,id,what){
  const o=offerOf(state,id),why=askBlocked(state,o,what);if(why)throw new Error(why);if(!ASKS[what])throw new Error('Ask for money or credit.');
  const rnd=dice(state,`ask:${id}:${what}`),won=rnd()<askOdds(state,o,what);o.asked=what;
  if(won){if(what==='money')o.fee=steps(o.fee*(1+ASKS.money.by));else{o.secret=false;o.fee=steps(o.fee/SECRET);}return {won,line:what==='money'?`Fine. ${money(o.fee)}.`:`Your name goes on it. ${money(o.fee)}, since it's not a secret now.`};}
  if(rnd()<.35){const p=ensure(state);p.offers=p.offers.filter(x=>x!==o);C.addLog(state,`${o.name} went to another writer.`,'info');return {won,gone:true,line:`${o.name} went to another writer.`};}
  return {won,line:'No. That\'s the offer.'};
}
export function decline(state,id){const o=offerOf(state,id),p=ensure(state);p.offers=p.offers.filter(x=>x!==o);return o;}
export const acceptBlocked=state=>state.ended?'This career has ended.':ensure(state).jobs.length>=HOLD?`Finish one first. ${HOLD} at a time is plenty.`:null;
export function accept(state,id,options={}){
  return Production.atomic(state,copy=>{
    const o=offerOf(copy,id),why=acceptBlocked(copy);if(why)throw new Error(why);
    const draftId=D.createDraft(copy,{type:o.type,concept:o.concept,title:`Song for ${o.name}`}).id,p=ensure(copy);D.find(copy,draftId).assignment=o.id;
    p.offers=p.offers.filter(x=>x.id!==id);const j={...o,draftId,due:C.weekIndex(copy)+o.weeks,sent:0};delete j.until;p.jobs.push(j);
    C.addLog(copy,`You're writing for ${o.name}. Due in ${o.weeks} weeks.`,'info');return j;
  },options);
}

// ---------- the work ----------
export const job=(state,id)=>state.pen?.jobs.find(j=>j.id===id)??null;
export const left=(state,j)=>j.due-C.weekIndex(state);
// How they'd take it as it stands. There's no luck in it: the lines and the hook, weighed by what they asked for.
export function read(state,j){
  const d=D.find(state,j.draftId);if(!d)return {score:0,at:'none',word:'There\'s nothing to read.'};
  const why=D.readiness(state,d);if(why)return {score:0,at:'open',word:why};
  const e=D.evaluateDraft(state,d),k=WANTS[j.type][1],off=d.concept!==j.concept&&d.secondaryConcept!==j.concept,score=Math.round(e.lyrics*k+e.hook*(1-k))-(off?15:0);
  const at=score>=j.need+LOVED?'loved':score>=j.need?'taken':'short';
  return {score,at,off,word:at==='loved'?'They\'ll love this.':at==='taken'?'They\'ll take this.':`Not strong enough for them yet${off?`, and it isn't about ${conceptName(j.concept)}`:''}.`};
}
export function handInBlocked(state,j){if(!j)return 'That job is over.';if(state.ended)return 'This career has ended.';const d=D.find(state,j.draftId);if(!d||d.status==='archived')return 'Restore the draft first.';return D.readiness(state,d)??(j.sent?null:C.blocked(state,'write'));}
export function handIn(state,id,options={}){
  return Production.atomic(state,copy=>{
    const j=job(copy,id),why=handInBlocked(copy,j);if(why)throw new Error(why);const p=ensure(copy),d=D.find(copy,j.draftId),r=read(copy,j),late=left(copy,j)<0;
    if(!j.sent)C.spend(copy,'write');j.sent++;
    if(r.at==='short'&&j.sent<2){j.due=Math.max(j.due,C.weekIndex(copy)+2);C.addLog(copy,`${j.name} sent it back. They want it stronger.`,'info');return {at:'back',line:`${j.name} wants it stronger. You have ${left(copy,j)} weeks, and handing it in again is free.`};}
    p.jobs=p.jobs.filter(x=>x.id!==id);
    if(r.at==='short'){pay(copy,j,j.fee*KILL,`Time spent on a song for ${j.name}`);move(copy,-3);giveBack(copy,d);C.addLog(copy,`${j.name} went another way, and paid ${money(j.fee*KILL)} for your time.`,'bad');return {at:'short',line:`They went another way. ${money(j.fee*KILL)} for your time, and the song is yours again. It's in your archive.`};}
    const title=d.title.startsWith('Song for ')||d.title==='Untitled song'?Library.titleFrom(d.sections.flatMap(s=>s.entries)[0]?.lines[0]??'New song'):d.title;
    const fee=steps(j.fee*(late?LATE_CUT:1)*(r.at==='loved'?1.1:1),10),c=p.clients[j.clientId]??={n:0};c.n++;c.name=j.name;c.tier=Math.max(c.tier??0,j.tier);p.done++;
    pay(copy,j,fee,j.secret?'Writing, not credited':`"${title}", written for ${j.name}`);move(copy,(r.at==='loved'?2.2:1.2)-(late?2:0));
    if(!j.secret)C.changeRespect(copy,.3);
    p.past.unshift({id:j.id,title,clientId:j.clientId,name:j.name,tier:j.tier,secret:j.secret,fee,share:j.share,score:r.score,month:copy.month,out:copy.month+1+Math.floor(dice(copy,`out:${j.id}`)()*3)});
    for(let i=p.past.length-1;i>=80;i--)if(p.past[i].placed!=null)p.past.splice(i,1);
    D.ensure(copy).drafts=D.ensure(copy).drafts.filter(x=>x.id!==d.id);   // the page goes with the song
    C.addLog(copy,`${j.name} ${r.at==='loved'?'loved':'took'} "${title}". ${money(fee)}${late?', less for being late':''}.`,'good');
    return {at:r.at,title,fee,line:`${r.at==='loved'?`${j.name} loved it and paid extra`:`${j.name} is recording it`}. ${money(fee)}${late?', less for being late':''}.`};
  },options);
}
// Your artist writes whatever is missing, at their usual level, and it goes straight out.
export function quick(state,id,options={}){
  return Production.atomic(state,copy=>{const j=job(copy,id);if(!j)throw new Error('That job is over.');const d=D.find(copy,j.draftId);if(!d)throw new Error('That draft is gone.');if(D.readiness(copy,d))D.fillDraft(copy,d.id);return handIn(copy,id);},options);
}
function pay(state,j,n,note){n=Math.round(n);Books.post(state,n,'feature',note);ensure(state).earned+=n;}
// What you wrote is yours again, put away in the archive (the last ten of them). A blank page is just thrown out.
function giveBack(state,d){
  if(!d)return;const data=D.ensure(state);delete d.assignment;if(d.sections.every(s=>!s.entries.length)){data.drafts=data.drafts.filter(x=>x!==d);return;}
  if(d.status!=='archived'){d.archivedFrom=d.status;d.status='archived';}d.returned=state.month;const old=data.drafts.filter(x=>x.returned!=null&&x.status==='archived').slice(0,-10);data.drafts=data.drafts.filter(x=>!old.includes(x));
}
export function drop(state,id){const p=ensure(state),j=job(state,id);if(!j)throw new Error('That job is over.');p.jobs=p.jobs.filter(x=>x!==j);giveBack(state,D.find(state,j.draftId));move(state,-4);C.addLog(state,`You told ${j.name} you can't do it.`,'bad');return j;}
export function weekly(state){
  const p=state.pen;if(!p||state.ended)return;const now=C.weekIndex(state);
  p.offers=p.offers.filter(o=>o.until>now);
  for(const j of [...p.jobs])if(now-j.due>LATE){p.jobs=p.jobs.filter(x=>x!==j);giveBack(state,D.find(state,j.draftId));move(state,-8);(p.clients[j.clientId]??={n:0}).closed=true;C.addLog(state,`${j.name} waited, and then stopped waiting. They won't call again.`,'bad');}
    else if(now===j.due)C.addLog(state,`${j.name}'s song is due this week.`,'info');
}

// ---------- when it comes out ----------
export function monthly(state){
  const p=state.pen;if(!p||state.ended)return;
  for(const x of p.past)if(x.placed==null&&state.month>=x.out){
    const fans=client(state,x.clientId)?.fans??CLIENTS[0].fans,song=Rights.placeSong(state,{title:x.title,artistId:x.clientId,name:x.name,fans,share:x.share,fee:x.fee,pen:x.score/100,kind:'written',songId:null,secret:x.secret,work:true});
    x.placed=song.id;x.hit=song.hit;
    if(song.hit){p.hits++;move(state,4);if(!x.secret){C.changeRespect(state,1.5);state.hype=clamp(state.hype+3,0,100);}}
    const text=song.hit?`${x.name}'s "${x.title}" is everywhere.`:`${x.name} put out "${x.title}".`;
    if(!x.secret&&state.rivals?.news)R.news(state,`${text} ${state.build.name} wrote it.`,{kind:'written',song:x.title});
    C.addLog(state,x.secret?`${text} You wrote it, and nobody knows.`:`${text} Your name is on it.`,song.hit?'good':'info');
  }
  if(!PEN.on||!p.open)return;
  const n=dice(state,`month:${state.month}`),want=1+(n()<.5?1:0)+(p.rep>=45&&n()<.35?1:0);for(let i=0;i<want&&p.offers.length<OPEN;i++)offer(state);
}
export const song=(state,x)=>x.placed==null?null:state.rights?.placed.find(y=>y.id===x.placed)??null;
// Say it out loud. People respect the work; the client doesn't forgive it, and others hear how you keep a secret.
export const tellBlocked=(state,x)=>!x?.secret?'Your name is on it already.':x.placed==null?'It isn\'t out yet.':state.ended?'This career has ended.':null;
export function tell(state,id){
  const p=ensure(state),x=p.past.find(y=>y.id===id),why=tellBlocked(state,x);if(why)throw new Error(why);
  x.secret=false;x.told=state.month;const s=song(state,x);if(s)s.secret=false;const c=p.clients[x.clientId]??={n:0};c.closed=true;p.quiet=state.month;move(state,-15);
  C.changeRespect(state,x.hit?4:1.5);state.hype=clamp(state.hype+(x.hit?8:2),0,100);
  if(state.rivals?.rel?.[x.clientId]){R.change(R.relation(state,x.clientId),{intensity:15,mutual:-15});}
  if(state.rivals?.news)R.news(state,`${state.build.name} says they wrote ${x.name}'s "${x.title}".`,{kind:'written',song:x.title});
  C.addLog(state,`You told people you wrote ${x.name}'s "${x.title}". ${x.name} won't call again.`,'info');return x;
}

// ---------- what it adds up to ----------
// 0–100: how good a songwriter's career this was (legacy-profile.js). Nothing at all until you've written for somebody.
const fill=(n,k)=>100*(1-Math.exp(-n/k));
export function career(state){const p=state.pen;if(!p?.done)return 0;return Math.round(clamp(.35*p.rep+.35*fill(p.hits,8)+.3*fill(p.done,60),0,100));}
export const majors=state=>Object.values(state.pen?.clients??{}).filter(c=>c.n&&c.tier>=2).length;
export const royalties=state=>Math.round((state.rights?.placed??[]).reduce((n,x)=>n+(x.work?x.earned:0),0));
