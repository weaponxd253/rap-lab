// Who owns your music (docs/rights.md). Every song is two things with two owners:
// - the recording (the master): records and streams, paid through your deal or, outside it, by who holds the master;
// - the composition (the song itself): publishing, shared by whoever wrote it, collected by you or by a publisher.
// Also here: writers' splits, publishing agreements, film, TV and game licences, samples, songs written for other
// artists, masters that come back to you, and recording old songs again. Pure rules on the career state. Dice are
// seeded from the song and the month, so nothing here moves the game's own.
import * as C from './career.js';
import * as Books from './finance.js';
import {writer} from './writer-data.js';
import * as Hold from './holdings.js';
import * as Relations from './producer-relations.js';
import * as Legacy from './catalog-legacy.js';
import * as Music from './music-world.js';
import * as E from './era.js';
import * as Team from './team.js';
import {rival,relation,change,history,news,level as heat} from './rivals.js';
import {label} from './labels.js';
import {producer as producerDefinition,seeded} from './beats.js';
import {clause} from './deal-types.js';

const round=Math.round,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),sum=(list,f)=>list.reduce((n,x)=>n+f(x),0);
const cash=n=>`$${round(n).toLocaleString('en-US')}`;
const luck=(state,text)=>seeded(`${text}:${state.artistId??''}`)();

export const PUBLISHING_PER_STREAM=.0006;   // what a play earns the people who wrote the song, beside what the recording earns
export const INDEPENDENT=.875;              // your part of the recording's money after the distributor
export const OLD_ROYALTY=18;                // for records from deals signed before the royalty was kept on the song

// ---------- the state ----------
export function ensure(state){
  if(state.rights)return state.rights;
  const r=state.rights={version:1,publisher:null,requests:[],placed:[],pending:0,since:state.month??0,quarter:0,statements:[],nextId:1,last:{}};
  // A career from before this: give its songs what they need. Records from finished deals get the standard way back.
  for(const s of state.songs??[]){
    if(s.status!=='released')continue;s.split??=splitFor(state,s);
    if(!s.masters||s.masters==='artist')continue;
    if(s.owner&&s.owner!==s.label)s.sold=s.masters==='shared'?.5:1;
    else if(!covered(state.deal,s)){const d=(state.pastDeals??[]).findLast(x=>x.label===s.label&&x.signed<=s.releasedMonth&&x.ended>=s.releasedMonth);leaveBehind(s,{royalty:d?.royalty??(s.masters==='shared'?50:OLD_ROYALTY),after:'standard'},d?.ended??state.month);}
  }
  return r;
}

// ---------- the recording ----------
// Your deal covers what comes out under it. Older songs are paid by who owns them.
export const covered=(deal,s)=>!!deal&&s.label===deal.label&&(s.releasedMonth??-1)>=deal.signed;
// Your part of each dollar a recording brings in when no current deal covers it.
export function recordingShare(s){
  if(s.sold)return INDEPENDENT*(1-s.sold);
  if(!s.masters||s.masters==='artist')return INDEPENDENT;
  return s.masters==='shared'?INDEPENDENT/2:(s.royalty??OLD_ROYALTY)/100;
}
// Old songs keep a small audience for good: more for the ones people still care about, less as the years pass.
export const TAIL=.008;
const LASTS={forgotten:.3,underrated:.9,favorite:1.5,underground:1.5,anthem:1.6,cult:2,acclaimed:2,hit:2.6,rediscovered:1.8,influential:2.4,era:3.2,legendary:4};
export function tail(state,s){
  const base=s.lasting??s.launchStreams;if(!base||s.withdrawn!=null)return 0;
  return round(base*TAIL*(LASTS[s.legacyRecord?.status]??1)*.99**Math.max(0,state.month-s.releasedMonth)*(s.replaced?.3:1));
}

// ---------- when a deal ends ----------
export const AFTER={theirs:{back:null,again:60},standard:{back:120,again:36},early:{back:60,again:12}};
function leaveBehind(s,{royalty,after},month){
  const a=AFTER[after]??AFTER.standard;s.royalty=royalty;s.again=month+a.again;if(a.back!=null)s.reverts=month+a.back;
}
// The records you made there keep paying you what the deal said, and the contract says when they come back.
export function onDealEnd(state,d){
  ensure(state);
  for(const s of state.songs)if(s.status==='released'&&covered(d,s)&&!s.sold&&s.masters&&s.masters!=='artist')leaveBehind(s,{royalty:d.royalty,after:clause(d,'after')},state.month);
}
// Yours again, in full, however it happened.
export function yoursAgain(s){s.masters='artist';s.owner=null;for(const k of ['sold','reverts','again','royalty'])delete s[k];}
export function onSale(state,s,share){s.sold=share;delete s.reverts;delete s.royalty;s.again=state.month+60;}
function reversions(state){
  const back=state.songs.filter(s=>s.reverts!=null&&s.reverts<=state.month&&s.masters!=='artist');if(!back.length)return;
  const from=[...new Set(back.map(s=>label(s.owner??s.label)?.short).filter(Boolean))].join(' and ');
  for(const s of back)yoursAgain(s);
  C.addLog(state,back.length===1?`The master of "${back[0].title}" is yours again. The contract with ${from} said so.`:`${back.length} masters came back to you from ${from}. The contract said they would.`,'good');
  Music.record(state,`rights:back:${state.month}`,'legacy',`${state.build.name} · ${back.length} master${back.length===1?'':'s'} came home.`,{songId:back[0].id});
}

// ---------- recording it again ----------
// The song was always partly yours. A new recording is a new master, once the old contract lets you make one.
export function againBlocked(state,s){
  if(!s||s.status!=='released')return 'Only a released song.';
  if(s.type==='diss')return 'Let that one stand.';
  if(!s.masters||s.masters==='artist')return 'You already own this recording.';
  if(covered(state.deal,s))return 'Not while you\'re still in that deal.';
  if(state.songs.some(x=>x.againOf===s.id))return 'You already recorded this one again.';
  const from=s.again??(s.releasedMonth+AFTER.theirs.again);
  return state.month<from?`Your old contract says not before ${C.dateLabel({startYear:state.startYear,month:from})}.`:C.blocked(state,'write');
}
export function recordAgain(state,id){
  const s=state.songs.find(x=>x.id===id),why=againBlocked(state,s);if(why)throw new Error(why);
  C.spend(state,'write');const p=C.songParts(s),n=state.nextSongId++;
  const copy={id:n,title:`${s.title} (My Version)`,type:s.type,pen:s.pen,quality:null,critic:null,status:'written',writtenMonth:state.month,monthlyStreams:0,totalStreams:0,decay:0,breakout:false,
    musicIntent:s.musicIntent?structuredClone(s.musicIntent):null,direction:s.direction??null,parts:{lyrics:p.lyrics,hook:p.hook},againOf:s.id,split:structuredClone(splitOf(state,s))};
  for(const key of ['lines','lyricCredits','songwritingFeedback','publisher'])if(s[key])copy[key]=structuredClone(s[key]);
  if(s.lyricDraft)copy.lyricDraft={...structuredClone(s.lyricDraft),id:`${s.lyricDraft.id}:again:${n}`,instrumental:null};
  state.songs.push(copy);C.addLog(state,`You're recording "${s.title}" again, for yourself this time. Pick a beat and get to the mic.`,'info');return copy;
}

// ---------- the composition: who wrote it ----------
const BEAT_SHARE={promo:0,nonexclusive:20,exclusive:25,custom:25,partnership:30};
export const WRITER_SHARE=20,GUEST_SHARE=10,LEAST=20;
// The usual split: whoever made the beat, whoever wrote with you, a guest verse, and the rest is yours.
export function splitFor(state,s){
  const out=[],add=(id,name,role,share)=>{const n=clamp(share+(s.splitDeal?.[id]??0),0,60);if(n&&!out.some(x=>x.id===id))out.push({id,name,role,share:n});};
  for(const c of s.producerCredits??[])if(c.producerId&&s.productionRights?.beatId!=='house')add(c.producerId,c.name??producerDefinition(c.producerId)?.name??'The producer','producer',BEAT_SHARE[s.productionRights?.licenseType]??20);
  for(const id of s.lyricDraft?.collaborators??[])if(rival(id))add(id,rival(id).name,'writer',WRITER_SHARE);
  for(const h of s.lyricDraft?.hires??[])add(h.writerId,(h.credited?writer(h.writerId)?.name:writer(h.writerId)?.company)??'A writer','hired',h.share);
  const guest=s.feature?.id??s.prep?.feature;if(guest&&rival(guest))add(guest,rival(guest).name,'guest',GUEST_SHARE);
  // However many hands were on it, some of your own song stays yours.
  const others=sum(out,x=>x.share),most=100-LEAST;if(others>most)for(const x of out)x.share=Math.floor(x.share*most/others);
  return [{id:'you',name:state.build?.name?.trim()||'You',role:'you',share:100-sum(out,x=>x.share)},...out];
}
export const splitOf=(state,s)=>s.split??splitFor(state,s);
export const yourShare=(state,s)=>splitOf(state,s)[0].share/100;

// Before it comes out you can ask a co-writer for ten points, or give them ten. Once each: nobody likes haggling twice.
export const POINTS=10;
export const unsettled=s=>['recorded','scheduled'].includes(s?.status)&&s.againOf==null;
export function splitOdds(state,s,who){
  const x=splitOf(state,s).find(y=>y.id===who);if(!x)return 0;
  const near=x.role==='producer'?Relations.relationship(state,who).chemistry:relation(state,who).mutual;
  return clamp(.25+.35*C.bizSkill(state)+(near-50)/160+.12*Team.power(state,'anr'),.05,.9);
}
export function splitBlocked(state,s,who,ask){
  if(!unsettled(s))return s?.status==='released'?'The split was settled when it came out.':'Record it first.';
  const x=splitOf(state,s).find(y=>y.id===who&&y.id!=='you');if(!x)return 'They aren\'t on this song.';
  if(x.role==='hired')return 'You agreed their part when you hired them.';
  if(s.splitDeal?.[who]!=null)return 'You already settled this with them.';
  if(ask==='less'&&x.share<=POINTS)return 'There isn\'t much to ask for.';
  return ask==='give'&&splitOf(state,s)[0].share-POINTS<LEAST?'You\'d have too little left of your own song.':null;
}
function warm(state,x,s,good){
  if(x.role==='producer')Relations.event(state,x.id,good?'generous':'disagreement',`split:${s.id}`,good?`Shared more of "${s.title}" with them.`:`Argued over the split of "${s.title}".`);
  else{const rel=relation(state,x.id);change(rel,good?{mutual:6,intensity:-3}:{mutual:-5,intensity:3});history(state,x.id,'you',good?`Shared more of "${s.title}".`:`Argued over the split of "${s.title}".`);}
}
export function settleSplit(state,id,who,ask){
  const s=state.songs.find(x=>x.id===id),why=splitBlocked(state,s,who,ask);if(why)throw new Error(why);
  const x=splitOf(state,s).find(y=>y.id===who),won=ask==='give'||luck(state,`split:${id}:${who}`)<splitOdds(state,s,who);
  (s.splitDeal??={})[who]=ask==='give'?POINTS:won?-POINTS:0;
  if(ask==='give')warm(state,x,s,true);else if(!won)warm(state,x,s,false);
  return {won,line:ask==='give'?`${x.name} won't forget that. ${x.share+POINTS}% of the song is theirs.`:won?`${x.name} takes ${x.share-POINTS}%. The rest is yours.`:`${x.name} isn't moving, and didn't love being asked. It stays at ${x.share}%.`};
}

// ---------- publishing agreements ----------
// Somebody has to find the money a song makes: every radio play, jukebox and stream. Alone, you miss some of it.
export const PUBLISHERS=[
  {id:'ledger-lane',name:'Ledger Lane Music',kind:'admin',label:'Administration',art:'publishing-admin',keep:.85,months:36,years:0,reach:1.15,holds:null,
    blurb:'They do the paperwork and find the money. You own everything.',pros:['They collect all of it','You own your songs'],cons:['They take 15%','No money up front'],need:s=>s.songs>=3?null:'Put out three songs first.'},
  {id:'brass-lantern',name:'Brass Lantern Publishing',kind:'copub',label:'Co-publishing',art:'publishing',keep:.75,months:36,years:1.5,reach:1.45,holds:96,
    blurb:'A partner. They pay you up front and pitch your songs, and keep a quarter of what you write while you\'re with them.',pros:['An advance','They pitch your songs for film, TV and games'],cons:['A quarter of every new song for years','The advance comes out of your publishing'],need:s=>s.songs>=8&&s.fans>=25000?null:'They sign writers with eight songs out and 25,000 fans.'},
  {id:'meridian-house',name:'Meridian House Songs',kind:'full',label:'Full publishing',art:'composition',keep:.5,months:36,years:3,reach:1.9,holds:144,
    blurb:'The biggest cheque. They take half of everything you write while you\'re with them, and know everyone who picks music.',pros:['The biggest advance','The best placements'],cons:['Half of every new song for years','They decide more, you own less'],need:s=>s.songs>=15&&s.fans>=100000?null:'They sign writers with fifteen songs out and 100,000 fans.'}
];
export const publisherOf=id=>PUBLISHERS.find(p=>p.id===id);
export const alone=state=>.55+.25*C.bizSkill(state);   // how much of it you find by yourself
// What reaches you of a song's publishing, after whoever collects it.
export function collects(state,s=null){
  const r=ensure(state),held=s?.publisher;
  if(held&&held.until>state.month)return {by:held.id,part:held.keep,held:true};
  if(r.publisher)return {by:r.publisher.id,part:publisherOf('ledger-lane').keep,held:false};   // what you wrote before you signed: they only look after it
  return {by:null,part:alone(state),held:false};
}
// What your songs made as compositions over the last year, for sizing an advance.
export function yearlyPublishing(state){
  const list=ensure(state).statements.filter(x=>x.to>state.month-13);
  return Math.max(list.length?sum(list,x=>x.made)*4/list.length:0,round(state.fans*.012));
}
const steps=n=>round(n/500)*500;
export function publishingTerms(state,id){
  const p=publisherOf(id);return {id,advance:p.years?Math.max(1000,steps(yearlyPublishing(state)*p.years*(.8+.4*C.bizSkill(state)))):0,keep:p.keep+(Hold.perk(state,id)?.05:0),months:p.months,holds:p.holds};
}
export function publishingBlocked(state,id){
  const r=ensure(state),p=publisherOf(id);if(!p)return 'Pick a publisher.';
  if(r.publisher)return `You're with ${publisherOf(r.publisher.id).name} until ${C.dateLabel({startYear:state.startYear,month:r.publisher.ends})}.`;
  return p.need({songs:state.songs.filter(s=>s.status==='released').length+r.placed.length,fans:state.fans})??C.blocked(state,'negotiate');
}
export function signPublisher(state,id){
  const why=publishingBlocked(state,id);if(why)throw new Error(why);
  const p=publisherOf(id),t=publishingTerms(state,id);C.spend(state,'negotiate');
  ensure(state).publisher={id,signed:state.month,ends:state.month+t.months,keep:t.keep,advance:t.advance,balance:t.advance,recouped:0};
  if(t.advance)Books.post(state,t.advance,'publishing-advance',`Advance from ${p.name}`);
  C.addLog(state,`Signed with ${p.name}: ${p.label.toLowerCase()}${t.advance?`, ${cash(t.advance)} up front`:''}. This is about your songs, not your recordings.`,'good');return state.rights.publisher;
}
function publisherMonth(state){
  const r=state.rights,d=r.publisher;if(!d||state.month<d.ends)return;const p=publisherOf(d.id);
  if(d.balance>0&&!d.extended){d.extended=true;d.ends=state.month+24;C.addLog(state,`${p.name} hasn't earned its advance back, so the agreement runs two more years.`,'info');return;}
  r.publisher=null;
  C.addLog(state,`Your agreement with ${p.name} is over.${p.holds?` They keep their part of what you wrote with them for ${p.holds/12} more years.`:' You collect your own publishing again.'}`,'info');
}
// Songs a publisher still has a part of, and what they'd want to let go of it early.
export function heldByPublishers(state){
  ensure(state);const out={};
  for(const s of state.songs)if(s.publisher?.until>state.month){const x=out[s.publisher.id]??={id:s.publisher.id,name:publisherOf(s.publisher.id).name,songs:[],until:0};x.songs.push(s);x.until=Math.max(x.until,s.publisher.until);}
  for(const x of Object.values(out))x.price=Math.max(1000*x.songs.length,steps(sum(x.songs,s=>2.5*(s.totalStreams??0)*PUBLISHING_PER_STREAM*yourShare(state,s)*(1-s.publisher.keep)*clamp((s.publisher.until-state.month)/60,.2,1))));
  return Object.values(out);
}
export function songsBackBlocked(state,id){
  const x=heldByPublishers(state).find(y=>y.id===id);if(!x)return 'They don\'t have any of your songs.';
  if(ensure(state).publisher?.id===id)return 'Not while you\'re signed to them.';
  return state.cash<x.price?`They want ${cash(x.price)}.`:null;
}
export function buySongsBack(state,id){
  const why=songsBackBlocked(state,id);if(why)throw new Error(why);const x=heldByPublishers(state).find(y=>y.id===id);
  Books.post(state,-x.price,'rights-bought',`Your songs back from ${x.name}`);for(const s of x.songs)delete s.publisher;
  C.addLog(state,`You bought ${x.songs.length} song${x.songs.length===1?'':'s'} back from ${x.name} for ${cash(x.price)}. All of your part is yours.`,'good');return x;
}

// ---------- publishing money ----------
// The month's plays, once: what each song made as a composition, and what reaches you. It's paid by the quarter.
export function monthPlays(state,plays,rate){
  const r=ensure(state),d=r.publisher;let total=0,made=0;
  const earn=(n,share,c)=>{
    const whole=n*PUBLISHING_PER_STREAM*rate*share;let mine=whole*c.part;made+=whole;
    // Only what you wrote for them pays off their advance.
    if(c.held&&d?.id===c.by&&d.balance>0){const back=Math.min(d.balance,mine);d.balance=round((d.balance-back)*100)/100;d.recouped+=back;mine-=back;}
    total+=mine;return mine;
  };
  for(const s of state.songs){const n=plays[s.id];if(n)s.publishing=round(((s.publishing??0)+earn(n,yourShare(state,s),collects(state,s)))*100)/100;}
  for(const x of r.placed){
    if(x.month>=state.month||!x.share)continue;const n=round(x.monthly);if(n<1)continue;
    x.plays+=n;x.earned=round((x.earned+earn(n,x.share/100,collects(state)))*100)/100;x.monthly=Math.max(x.monthly*x.decay,x.launch*TAIL*.99**(state.month-x.month));
  }
  r.pending+=total;r.quarter+=made;
  if(state.month-r.since>=2)statement(state);
  return total;
}
function statement(state){
  const r=state.rights,paid=round(r.pending),from=r.publisher?publisherOf(r.publisher.id).name:'The collection society';
  if(r.quarter>=1){r.statements.unshift({from:r.since,to:state.month,made:round(r.quarter),paid,by:r.publisher?.id??null});r.statements.length=Math.min(r.statements.length,16);}
  if(paid>0)Books.invoice(state,{kind:'publishing',amount:paid,from,note:`Publishing from ${from}`,key:`publishing:${state.month}`});
  Object.assign(r,{pending:0,quarter:0,since:state.month+1});
}

// ---------- when a song comes out ----------
export function onRelease(state,s){
  const r=ensure(state);s.split=splitFor(state,s);
  const old=s.againOf!=null?state.songs.find(x=>x.id===s.againOf):null;
  if(old){
    // People already know this one: it isn't news, but the ones who care switch over, and so does its audience for good.
    s.split=structuredClone(splitOf(state,old));old.replaced=true;
    s.discoveryStreams=round(s.discoveryStreams*.35);s.fanStreams=round(s.fanStreams*.5)+round((old.fanStreams??0)*.6);s.monthlyStreams=s.fanStreams+s.discoveryStreams;s.launchStreams=s.monthlyStreams;
    old.fanStreams=round((old.fanStreams??0)*.4);old.discoveryStreams=round((old.discoveryStreams??0)*.4);old.monthlyStreams=old.fanStreams+old.discoveryStreams;
    s.lasting=Math.max(s.launchStreams,round((old.lasting??old.launchStreams??0)*.8));
    C.addLog(state,`Your own version of "${old.title}" is out. This one belongs to ${s.masters==='artist'||!s.masters?'you':'your new label'}.`,'good');
  }
  const d=r.publisher,p=d&&publisherOf(d.id);if(p?.holds&&!s.publisher)s.publisher={id:d.id,keep:d.keep,until:d.ends+p.holds};
}

// ---------- licences and samples ----------
export const MEDIA={
  film:{label:'Film',size:1,from:0,names:['Concrete Summer','The Last Train Uptown','Nine Blocks South','Paper Kings','Slow Burn on Delmar','Marigold Heights']},
  tv:{label:'TV',size:.55,from:0,names:['Precinct South','The Late Shift','Harlan Avenue','Second Family','Corner Office','Night School']},
  game:{label:'Game',size:.7,from:1996,names:['Asphalt Kings','Hoop City','Night Courier','Street Circuit','Rooftop Legends','Block Party Blitz']},
  ad:{label:'Commercial',size:1.5,from:0,names:['a soda commercial','a bank commercial','a truck commercial','a phone company commercial','a fast-food commercial']}
};
// What each kind listens for in a song (its Song DNA). A story belongs in a film, a hook sells a truck.
const EAR={film:['emotional','narrative','timeless'],tv:['regional','authenticity','cultural'],game:['energy','rhythm','production'],ad:['hook','commercial','melodic']};
export function suits(s,medium){const a=s.dna?.attributes,l=EAR[medium];return a&&l?clamp(1+(sum(l,k=>a[k]??60)/l.length-68)/60,.6,1.4):1;}
export const LICENCE_GAP=4,SAMPLE_GAP=7,ANSWER_MONTHS=2;
// Your part of a licence fee: half goes to the recording, half to the song.
export function licenceShare(state,s){
  const recording=s.sold?1-s.sold:!s.masters||s.masters==='artist'?1:s.masters==='shared'?.5:(covered(state.deal,s)?state.deal.royalty:s.royalty??OLD_ROYALTY)/100;
  const c=collects(state,s),song=yourShare(state,s)*(c.by?c.part:1);   // a cheque with your name on it needs no collecting
  return {recording,song,total:(recording+song)/2};
}
const known=(state,s)=>Legacy.popularity(state,s.totalStreams??0,s.releasedMonth);
const askedLately=(r,s)=>r.requests.some(q=>q.songId===s.id)||(r.last[`song:${s.id}`]??-99)>r.last.month-24;
function pick(state,list,text){const total=sum(list,x=>x.w);let n=luck(state,text)*total;for(const x of list)if((n-=x.w)<=0)return x.s;return list.at(-1)?.s;}
export const syncChance=state=>{const best=Math.max(0,...state.songs.filter(s=>s.status==='released').map(s=>known(state,s)));return clamp((.02+.13*(best/100)**2)*(ensure(state).publisher?publisherOf(state.rights.publisher.id).reach:1)*(1+.4*Team.power(state,'anr')),0,.4);};
function findRequests(state){
  const r=state.rights,m=state.month,out=state.songs.filter(s=>s.status==='released'&&s.type!=='diss'&&!s.replaced);r.last.month=m;
  if(m-(r.last.sync??-99)>=LICENCE_GAP&&luck(state,`sync:${m}`)<syncChance(state)){
    const kinds=Object.keys(MEDIA).filter(k=>E.year(state)>=MEDIA[k].from),kind=kinds[Math.floor(luck(state,`sync:kind:${m}`)*kinds.length)],M=MEDIA[kind];
    const list=out.filter(s=>m-s.releasedMonth>=4&&known(state,s)>=25&&!askedLately(r,s)).map(s=>({s,w:known(state,s)**2*Legacy.worth(s)*suits(s,kind)**3}));
    if(list.length){
      const s=pick(state,list,`sync:song:${m}`);
      const fee=Math.max(500,steps(10**(2.2+known(state,s)*.03)*M.size*Legacy.worth(s)*suits(s,kind)*(.7+.6*luck(state,`sync:fee:${m}`))));
      add(state,{type:'sync',medium:kind,songId:s.id,who:M.names[Math.floor(luck(state,`sync:name:${m}`)*M.names.length)],fee});r.last.sync=m;
    }
  }
  if(state.rivals&&m-(r.last.sample??-99)>=SAMPLE_GAP&&luck(state,`sample:${m}`)<.09){
    const list=out.filter(s=>m-s.releasedMonth>=24&&known(state,s)>=20&&!askedLately(r,s)).map(s=>({s,w:(s.critic??50)*Legacy.worth(s)}));
    const cast=Object.keys(state.rivals.cast).filter(id=>rival(id)&&state.rivals.cast[id].fans>1000);
    if(list.length&&cast.length){
      const s=pick(state,list,`sample:song:${m}`),id=cast[Math.floor(luck(state,`sample:who:${m}`)*cast.length)],fans=state.rivals.cast[id].fans;
      add(state,{type:'sample',artistId:id,songId:s.id,who:rival(id).name,fee:Math.max(500,steps(Math.min(150000,fans*.004*Legacy.worth(s)))),share:25+5*Math.floor(luck(state,`sample:share:${m}`)*4)});r.last.sample=m;
    }
  }
}
function add(state,q){
  const r=state.rights,s=state.songs.find(x=>x.id===q.songId);q={id:r.nextId++,month:state.month,expires:state.month+ANSWER_MONTHS,...q};r.requests.push(q);
  C.addLog(state,q.type==='sample'?`${q.who} wants to sample "${s.title}". It's your call.`:`${asked(q)} wants to use "${s.title}". It's your call.`,'good');return q;
}
// Who's asking, as the start of a sentence.
export const asked=q=>q.type==='sample'?q.who:q.medium==='ad'?q.who[0].toUpperCase()+q.who.slice(1):`The ${{film:'film',tv:'TV show',game:'game'}[q.medium]} "${q.who}"`;
export const beefing=(state,id)=>{const rel=state.rivals?.rel?.[id];return !!rel&&(heat(rel).n>=2||!!rel.incoming||!!rel.open);};
export function askOdds(state,q){const s=state.songs.find(x=>x.id===q.songId);return clamp(.25+.4*C.bizSkill(state)+(Legacy.worth(s)-1)*.4+.12*Team.power(state,'anr'),.1,.85);}
export const cutOf=(state,q)=>round(q.fee*licenceShare(state,state.songs.find(x=>x.id===q.songId)).total);
export function answer(state,id,choice){
  const r=ensure(state),q=r.requests.find(x=>x.id===id);if(!q)throw new Error('They\'ve moved on.');
  const s=state.songs.find(x=>x.id===q.songId),done=()=>{r.requests=r.requests.filter(x=>x!==q);r.last[`song:${s.id}`]=state.month;};
  if(choice==='more'){
    if(q.asked)throw new Error('You already asked for more.');q.asked=true;
    if(luck(state,`more:${q.id}:${q.songId}`)<askOdds(state,q)){q.fee=steps(q.fee*1.4);if(q.share)q.share+=10;return {won:true,line:`They'll do ${cash(q.fee)}${q.share?` and ${q.share}% of the new song`:''}. Say yes and it's done.`};}
    if(luck(state,`walk:${q.id}:${q.songId}`)<.4){done();C.addLog(state,`${asked(q)} went with another song instead of "${s.title}".`,'info');return {won:false,gone:true,line:'Too much for them. They\'re going with another song.'};}
    return {won:false,line:'That\'s all they have. The first offer still stands.'};
  }
  done();
  if(choice==='no'){
    if(q.type==='sample'){const rel=relation(state,q.artistId);change(rel,{mutual:-4,intensity:3});history(state,q.artistId,'you',`Said no to a sample of "${s.title}".`);}
    C.addLog(state,`You said no: ${q.type==='sample'?`${q.who} can't sample`:`${asked(q)} can't use`} "${s.title}".`,'info');return {line:'You said no. The song stays where it is.'};
  }
  if(choice!=='yes')throw new Error('Choose yes, no or more.');
  const mine=cutOf(state,q);
  Books.invoice(state,{kind:'licensing',amount:mine,from:q.type==='sample'?q.who:q.medium==='ad'?'The agency':q.who,note:`"${s.title}" ${q.type==='sample'?`sampled by ${q.who}`:`in ${q.medium==='ad'?q.who:`"${q.who}"`}`}`,months:2,key:`licence:${q.id}`});s.licensed=(s.licensed??0)+mine;
  const rec=Legacy.recordOf(s);
  if(q.type==='sample'){
    // Their record, built on yours: a part of the new song, and your name in somebody else's story.
    const rel=relation(state,q.artistId),beef=beefing(state,q.artistId);change(rel,beef?{mutual:12,intensity:-10}:{mutual:6});history(state,q.artistId,'you',`Cleared a sample of "${s.title}".`);
    rec.influence=(rec.influence??0)+1;rec.resonance+=3;
    placeSong(state,{title:`a record built on "${s.title}"`,artistId:q.artistId,share:round(q.share*yourShare(state,s)),fee:mine,pen:.6,kind:'sample',songId:s.id});
    news(state,`${q.who} is building a record on "${s.title}" by ${state.build.name}.`,{by:q.artistId,song:s.title,kind:'sample'});
    Music.record(state,`sample:${q.id}`,'legacy',`${q.who} sampled "${s.title}".`,{songId:s.id});
    C.addLog(state,`You cleared "${s.title}" for ${q.who}. ${cash(mine)} is on its way, and ${round(q.share*yourShare(state,s))}% of the new song is yours.`,'good');
  }else{
    rec.resonance+=2;const old=state.month-s.releasedMonth>=Legacy.REDISCOVERY_AGE,text=`"${s.title}" is in ${q.medium==='ad'?q.who:`"${q.who}"`}, and people are looking it up.`;
    if(old)Legacy.rediscover(state,s,{id:'licence',text});
    else{const n=round((s.launchStreams??0)*.06);s.discoveryStreams=(s.discoveryStreams??0)+n;s.monthlyStreams=(s.fanStreams??0)+s.discoveryStreams;C.addLog(state,text,'good');}
    if(q.medium==='ad'){const cost=['lyrical','storytelling'].includes(s.type)?-2:-1;C.changeRespect(state,cost);C.addLog(state,'Some people never forgive a commercial.','info');}
  }
  return {line:`Done. Your part is ${cash(mine)}, paid in about two months.`,paid:mine};
}

// ---------- songs for other people ----------
export const PLACE_GAP=6;
export function takers(state,s){
  if(!state.rivals||!s)return [];const r=ensure(state),q=s.quality??round((s.pen??.5)*100);
  return Object.keys(state.rivals.cast).filter(id=>rival(id)).map(id=>{
    const c=state.rivals.cast[id],rel=state.rivals.rel[id],standing=300+state.fans*.03+Math.max(0,state.respect)*40;
    const keep=Math.max(200,steps(Math.min(c.fans*.005,standing)*(.4+q/100)*(1+.3*Team.power(state,'anr')))),why=beefing(state,id)?'You\'re beefing.':c.fans>(state.fans+500)*40&&(rel?.mutual??0)<50?'They don\'t know your name yet.':r.placed.some(x=>x.artistId===id&&x.kind==='written'&&state.month-x.month<PLACE_GAP)?'They just cut one of yours.':q<40+c.respect*.3?'They want something stronger.':null;
    return {id,name:rival(id).name,portraits:rival(id).portraits,fans:c.fans,keep,outright:round(keep*2.2/100)*100,blocked:why};
  }).sort((a,b)=>!!a.blocked-!!b.blocked||b.fans-a.fans);
}
export function placeBlocked(state,s,artistId=null){
  if(!s||s.status!=='written')return 'Only a song you\'ve written and not recorded.';
  if(s.type==='diss'||s.remixOf!=null||s.againOf!=null||s.lyricDraft?.collaborators?.length||s.lyricDraft?.hires?.length)return 'This one isn\'t for anyone else.';
  if(artistId){const t=takers(state,s).find(x=>x.id===artistId);if(!t)return 'Pick an artist.';if(t.blocked)return t.blocked;}
  return C.blocked(state,'negotiate');
}
export function placeSong(state,{title,artistId,share,fee,pen,kind,songId,name=null,fans=state.rivals.cast[artistId].fans,secret=false,work=false}){
  const r=ensure(state),id=r.nextId++,hit=luck(state,`placed:${id}`)<.08+.1*pen,launch=round(fans*2*(.4+pen)**2*(hit?5:1));
  const x={id,title,artistId,name:name??rival(artistId).name,...(secret?{secret:true}:{}),...(work?{work:true}:{}),month:state.month,share,fee,kind,songId,hit,launch,monthly:launch,decay:.72,plays:0,earned:0};r.placed.push(x);return x;
}
// how: 'share' keeps half of the song; 'outright' is more money now and nothing after, and nobody hears you wrote it.
export function place(state,id,artistId,how='share'){
  const s=state.songs.find(x=>x.id===id),why=placeBlocked(state,s,artistId);if(why)throw new Error(why);if(!['share','outright'].includes(how))throw new Error('Choose how they pay.');
  const t=takers(state,s).find(x=>x.id===artistId),fee=how==='share'?t.keep:t.outright;C.spend(state,'negotiate');
  Books.post(state,fee,'feature',`"${s.title}", written for ${t.name}`);s.status='placed';
  const x=placeSong(state,{title:s.title,artistId,share:how==='share'?50:0,fee,pen:s.pen??.5,kind:'written',songId:s.id});
  change(relation(state,artistId),{mutual:5,intensity:-3});history(state,artistId,'you',`Wrote "${s.title}" for them.`);
  if(how==='share'){C.changeRespect(state,.5);news(state,`${t.name}'s new one, "${s.title}", was written by ${state.build.name}.`,{by:artistId,song:s.title,kind:'written'});}
  C.addLog(state,`${t.name} is recording "${s.title}". ${cash(fee)} now${how==='share'?', and half of the song for as long as people play it':', and that\'s the end of it'}.`,'good');return x;
}

// ---------- the month ----------
export function monthly(state){
  const r=ensure(state);reversions(state);publisherMonth(state);
  for(const q of r.requests.filter(q=>q.expires<=state.month)){r.requests=r.requests.filter(x=>x!==q);r.last[`song:${q.songId}`]=state.month;C.addLog(state,`${asked(q)} got no answer from you and moved on.`,'info');}
  for(const k of Object.keys(r.last))if(k.startsWith('song:')&&state.month-r.last[k]>=24)delete r.last[k];
  if(!state.ended)findRequests(state);
}

// ---------- reading it ----------
// What your part of the songs is worth, on the same footing as the masters (career.js catalogue).
export function songsWorth(state){
  return round(sum(state.songs.filter(s=>s.status==='released'),s=>(s.totalStreams??0)*PUBLISHING_PER_STREAM*.85*Legacy.worth(s)*yourShare(state,s)*(s.publisher?.until>state.month?s.publisher.keep:1))+sum(ensure(state).placed,x=>x.plays*PUBLISHING_PER_STREAM*.85*x.share/100));
}
// One song, both sides of it: who owns what, what it has paid, and what you can do about it.
export function view(state,s){
  const under=covered(state.deal,s),owner=!s.masters||s.masters==='artist'?null:s.owner??s.label??null,c=collects(state,s);
  return {song:s,under,owner,ownerName:owner?label(owner)?.short??'A label':null,master:!owner?1:s.masters==='shared'?.5:0,pays:under?state.deal.royalty/100:recordingShare(s),split:splitOf(state,s),
    collector:c.by?publisherOf(c.by).name:null,part:c.part,held:c.held,earned:{recording:s.royalties??0,song:round(s.publishing??0),licences:s.licensed??0},reverts:s.reverts??null,again:againBlocked(state,s),worth:round((s.totalStreams??0)*C.MASTERS_VALUE_PER_STREAM*Legacy.worth(s))};
}
