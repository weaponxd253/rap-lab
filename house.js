// Your record label as a company (docs/label.md): its name and mark, the six levels, staff, distribution, projects you pay
// for, contracts you negotiate, and artists with minds of their own. imprint.js founds it, holds the roster and runs the
// month's money; everything here adds to state.imprint. Pure rules, seeded, so the game's own dice are never touched.
import * as C from './career.js';
import * as P from './imprint.js';
import * as Books from './finance.js';
import * as Music from './music-world.js';
import * as Art from './artistry.js';
import * as Production from './production.js';
import * as Press from './media.js';
import * as Charts from './charts.js';
import * as Hold from './holdings.js';
import * as Disputes from './disputes.js';
import * as E from './era.js';
import {PRODUCERS,producerDefinition} from './producer-data.js';
import {REGIONAL_MARKETS,NPC_MARKETS} from './music-data.js';
import {attachAssistedLyrics} from './song-drafts.js';
import {rival,news,songTitle} from './rivals.js';
import {ATTRIBUTES} from './model.js';
import {seeded} from './voice.js';
import {inflation} from './tour.js';
import {level as hard} from './difficulty.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round,sum=(l,f)=>l.reduce((n,x)=>n+f(x),0);
const usd=n=>`$${round(n).toLocaleString('en-US')}`,nice=n=>n>=1e5?round(n/5000)*5000:n>=1e4?round(n/500)*500:round(n/50)*50;
const roll=(state,...key)=>seeded(`label:${state.artistId??''}:${key.join(':')}`)();
const price=(state,n)=>nice(n*inflation(state)*hard(state).cost);

// ---------- what kind of artist ----------
// tops: where they're strongest. as: the kind of record they lean to.
export const SOUNDS={
  lyrical:{label:'Lyricist',tops:['lyricism','wordplay','technical']},commercial:{label:'Hitmaker',tops:['hitmaking','delivery','flow']},
  battle:{label:'Battle rapper',tops:['freestyle','technical','delivery']},experimental:{label:'Experimental',tops:['creativity','versatility','flow']},
  melodic:{label:'Melodic rapper',tops:['hitmaking','flow','versatility']},story:{label:'Storyteller',tops:['storytelling','lyricism','delivery']},
  southern:{label:'Southern rapper',tops:['delivery','flow','stage']}
};
// What matters to them. as: which of the game's rival tempers picks their songs. want: what moves them in a negotiation.
export const TEMPERS={
  strategist:{label:'Businesslike',line:'Reads every contract, and will ask when the numbers change.',as:'strategist',want:'royalty',late:.05},
  purist:{label:'Purist',line:'Cares about the record first. Doesn\'t like being told what to make.',as:'purist',want:'masters',late:.12},
  opportunist:{label:'Loves the spotlight',line:'Wants to be seen, and notices when they aren\'t.',as:'opportunist',want:'push',late:.1},
  grudge:{label:'Hot-headed',line:'Says what they think, to anyone, at any time.',as:'grudge',want:'money',late:.15},
  loyalist:{label:'Loyal',line:'Stays with people who treat them right.',as:'loyalist',want:'money',late:.06},
  drifter:{label:'Free spirit',line:'Full of ideas. Not full of finished songs.',as:'opportunist',want:'freedom',late:.3}
};
const FROM={instigator:'grudge',peacemaker:'loyalist',professional:'strategist'};
export const WANTS={royalty:'A bigger share of what the records make',masters:'Owning their recordings one day',push:'A promise that you\'ll promote them',money:'Money up front',freedom:'A short contract with little owed'};
export const MOODS=[[75,'Loves it here'],[55,'Happy'],[38,'Restless'],[22,'Unhappy'],[0,'Wants to leave']];
export const moodWord=n=>MOODS.find(([min])=>n>=min)[1];

// ---------- the six levels ----------
export const TIERS=[
  {n:1,label:'Independent imprint',badge:'label-founded',artists:5,seats:1,office:0,line:'You, a phone and a few artists.'},
  {n:2,label:'Established independent label',badge:'first-signing',artists:6,seats:2,office:1000,line:'An office with your name on the door.',needs:{artists:2,out:3,made:50000}},
  {n:3,label:'Regional powerhouse',badge:'label-growth',artists:8,seats:3,office:3500,line:'Your whole region knows the logo.',needs:{artists:3,out:8,reach:500000,staff:2}},
  {n:4,label:'National independent label',badge:'network',artists:10,seats:4,office:10000,line:'Records in every city, and nobody above you.',needs:{artists:4,out:18,reach:2500000,staff:3}},
  {n:5,label:'Major industry competitor',badge:'star-artist',artists:13,seats:6,office:28000,line:'The big labels plan around you now.',needs:{artists:6,out:36,reach:6e6,hits:4}},
  {n:6,label:'Music empire',badge:'empire',artists:16,seats:6,office:70000,line:'Other people measure themselves against this.',needs:{artists:8,out:70,reach:1.5e7,hits:12,made:1.5e7}}
];
const NEED={artists:n=>`${n} signed artists`,out:n=>`${n} projects released`,made:n=>`${usd(n)} from records`,reach:n=>`${n.toLocaleString('en-US')} fans across your artists`,staff:n=>`${n} people on staff`,hits:n=>`${n} hits: a top-ten single, a top-three album or a gold record`};
export const tier=state=>TIERS[(state.imprint?.level??1)-1];
// Fewer people bought records in the eighties, so the same standing took fewer fans.
export const market=state=>clamp((E.rules(state).market/120e6)**.4,.45,1.3);
export function progress(state){
  const I=ensure(state),next=TIERS[I.level];if(!next)return null;
  const have={artists:I.roster.length,out:I.out,made:I.made,reach:sum(I.roster,a=>fansOf(state,a)),staff:Object.keys(I.staff).length,hits:I.hits};
  const list=Object.entries(next.needs).map(([k,n])=>{const want=k==='reach'?round(n*market(state)/1e5)*1e5:n;return {id:k,label:NEED[k](want),have:have[k],want,ok:have[k]>=want};});
  return {next,needs:list,ready:list.every(x=>x.ok)};
}

// ---------- the mark ----------
export const SHAPES={disc:'Record',shield:'Shield',crown:'Crown',diamond:'Diamond',tower:'Towers',wave:'Sound wave'};
export const COLORS={gold:['#e0b44c','#17130a'],green:['#54c08a','#08170f'],blue:['#5fa3f0','#08121f'],red:['#ec6a5c','#1f0b09'],violet:['#ab8cf2','#130d22'],silver:['#d3d8de','#121417']};
export function setLogo(state,x){const I=ensure(state),l=I.logo;if(x.shape in SHAPES)l.shape=x.shape;if(x.color in COLORS)l.color=x.color;return l;}
export const initials=name=>{const w=String(name).split(/\s+/).filter(x=>!/^(records|music|entertainment|ent\.?|label|the|group)$/i.test(x));return ((w.length>1?w[0][0]+w[1][0]:(w[0]??String(name)).slice(0,2))||'?').toUpperCase();};
export function rename(state,name){const t=String(name??'').trim().slice(0,40);if(!t)throw new Error('Your label needs a name.');ensure(state).name=t;}

// ---------- the state ----------
export const fansOf=(state,a)=>a.rival?state.rivals?.cast[a.rival]?.fans??0:a.fans;
const setFans=(state,a,n)=>{if(a.rival)state.rivals.cast[a.rival].fans=round(n);else a.fans=round(n);};
// Everything about an artist that never changes comes from who they are, so an artist from an older save gets the same.
export function person(state,a){
  if(a.rival){const r=rival(a.rival);a.temper??=TEMPERS[r?.personality]?r.personality:FROM[r?.personality]??'loyalist';a.region??=NPC_MARKETS[a.rival]??state.build.scene;a.potential??=.85;}
  a.temper??=Object.keys(TEMPERS)[Math.floor(roll(state,'temper',a.id,a.name)*6)];
  a.region??=REGIONAL_MARKETS[Math.floor(roll(state,'region',a.id,a.name)*REGIONAL_MARKETS.length)].name;
  a.potential??=round(roll(state,'potential',a.id,a.name)*100)/100;return a;
}
function settle(state,a){person(state,a);a.mood??=60;a.projects??=0;a.delivered??=0;a.masters??='label';a.track??=[];a.lastOut??=a.signed;a.made??=0;a.records??=0;a.top??=fansOf(state,a);return a;}
export function ensure(state){
  const I=state.imprint;if(!I)return null;if(I.version===2)return I;
  I.version=2;I.level??=1;I.logo??={shape:'disc',color:'gold'};I.region??=Music.hometown(state).name;I.staff??={};I.gone??={};I.budgets??={scouting:'word',names:'none'};I.partner??={id:'hand',since:I.founded??state.month,until:null};
  I.projects??=[];I.done??=[];I.songs??=[];I.asks??=[];I.producers??={};I.auto??=false;I.exec??=null;I.next??=1;I.out??=0;I.hits??=0;I.breakouts??=0;I.made??=Math.max(0,I.earned??0);I.carry??=0;I.spentNow??=0;I.months??=[];I.best??=null;
  I.roster??=[];I.past??=[];I.prospects??=[];I.refused??={};I.faces??=0;for(const a of I.roster)settle(state,a);for(const p of I.prospects)person(state,p);
  return I;
}
export const artist=(state,id)=>ensure(state)?.roster.find(a=>a.id===id)??null;
const fix=(state,id)=>{const a=artist(state,id);if(!a)throw new Error('Not on your label.');return a;};
// Same twelve skills as you and your rivals, built from their talent and what they're known for.
export function ratings(state,a){
  if(a.rival)return rival(a.rival).ratings;const tops=SOUNDS[a.sound]?.tops??SOUNDS.lyrical.tops,r=seeded(`ratings:${a.id}:${a.name}`);
  return Object.fromEntries(ATTRIBUTES.map(x=>[x.id,round(clamp(a.talent+(tops.includes(x.id)?9:-4)+(r()-.5)*10,30,98))]));
}
export const mind=(state,a)=>({id:a.id,name:a.name,ratings:ratings(state,a),personality:TEMPERS[person(state,a).temper].as,region:a.region});
// How far they could go. Nobody can see it, but a good A&R has a feeling.
// The more people your other artists already have, the fewer are left who aren't listening to you.
export const ceiling=(state,a)=>{const top=Math.max(10**(5+2.05*person(state,a).potential**1.5)*market(state),(a.top??0)*2.5),rest=sum(state.imprint.roster,b=>b===a?0:fansOf(state,b));return top/(1+rest/(E.rules(state).market*.25));};
export function hunch(state,a){const r=I_staff(state,'ar');if(!r)return null;const x=person(state,a).potential+(roll(state,'hunch',a.id,r.id)-.5)*(1-r.skill/100)*.8;return x>=.75?'Could be huge':x>=.5?'Could go a long way':x>=.25?'A solid career':'Will stay small';}
const I_staff=(state,role)=>ensure(state)?.staff[role]??null;
export function stage(state,a){
  const f=fansOf(state,a),m=market(state),before=(a.track??[])[0]??f,up=f/Math.max(1,before);
  return f>=3e6*m?'Star':up>=1.6&&f>=5e4*m?'Breakout':up<.97&&a.track?.length>=4?'Fading':f>=4e5*m?'Established':f>=2.5e4*m||up>=1.35?'Growing':'Developing';
}
export const feel=(state,a,n)=>{a.mood=clamp(round((a.mood??60)+n));return a.mood;};

// ---------- your time ----------
// Label work takes one of your actions unless somebody runs the office, or running it is your job.
export const running=state=>!!(state.imprint?.exec||I_staff(state,'gm'));
export const workBlocked=state=>running(state)?state.ended?'This career has ended.':null:C.blocked(state,'label');
const work=state=>{if(running(state)){if(state.ended)throw new Error('This career has ended.');}else C.spend(state,'label');};
export const SEAT=6,SEAT_REACH=.75;   // months before you can change your mind; how many people your own records reach meanwhile
export function seatBlocked(state){const x=ensure(state).seatSince;return x!=null&&state.month-x<SEAT?`You can change this again in ${SEAT-(state.month-x)} months.`:null;}
export function takeSeat(state,on){
  const I=ensure(state),why=seatBlocked(state);if(why)throw new Error(why);if(!!I.exec===!!on)return;I.exec=on?state.month:null;I.seatSince=state.month;
  C.addLog(state,on?`You stepped back from rapping to run ${I.name}.`:`You're an artist first again. ${I.name} runs beside it.`,'info');if(on)Press.event(state,'executive',{imprint:I.name});
}
export const reach=state=>state.imprint?.exec?SEAT_REACH:1;   // your own records, while you're behind the desk

// ---------- staff ----------
export const ROLES={
  ar:{label:'A&R',art:'a-and-r',line:'Finds better artists, and has a feeling about how far they\'ll go.'},
  gm:{label:'General manager',art:'general-manager',line:'Runs the office, so label work stops taking your time. Keeps projects on schedule.'},
  marketing:{label:'Marketing director',art:'marketing-director',line:'Makes every campaign reach further.'},
  dev:{label:'Artist development',art:'artist-development',line:'Your artists get better and grow faster.'},
  creative:{label:'Creative director',art:'creative-director',line:'Better records, and fewer arguments about them.'},
  affairs:{label:'Business affairs',art:'attorney',line:'Better odds at the table, and a better cut from distributors.'}
};
const FIRST=['Adrian','Bea','Corey','Dana','Elliot','Frankie','Gale','Harper','Imani','Jules','Kerry','Logan','Micah','Noor','Odell','Priya'],LAST=['Ames','Boateng','Crane','Delgado','Eastman','Foy','Grant','Hollis','Ingram','Jarrett','Kwan','Lyle','Maddox','Navarro','Osei','Pike'];
export const wage=(state,skill)=>nice((900+45*skill)*(.8+ensure(state).level*.2)*inflation(state));
export function people(state,role){
  const half=Math.floor(state.month/6),I=ensure(state);
  return [[0,42],[1,60],[2,I.level>=3?76:52]].map(([i,mid])=>{const r=seeded(`staff:${state.artistId??''}:${role}:${half}:${i}`),skill=round(clamp(mid+(r()-.5)*20,25,92));return {id:`${role}:${half}:${i}`,role,name:`${FIRST[Math.floor(r()*16)]} ${LAST[Math.floor(r()*16)]}`,skill,pay:wage(state,skill)};}).filter(p=>!(p.id in I.gone));
}
export const skillWord=n=>n>=75?'One of the best':n>=60?'Very good':n>=45?'Good':'Learning';
export function hireBlocked(state,role){const I=ensure(state);return I.staff[role]?'That job is filled.':Object.keys(I.staff).length>=tier(state).seats?`There's room for ${tier(state).seats} ${tier(state).seats===1?'person':'people'} at this size.`:null;}
export function hire(state,id){const [role]=id.split(':'),p=people(state,role).find(x=>x.id===id);if(!p)throw new Error('They\'ve taken another job.');const why=hireBlocked(state,role);if(why)throw new Error(why);ensure(state).staff[role]={...p,since:state.month};C.addLog(state,`${p.name} joined ${state.imprint.name}: ${ROLES[role].label}.`,'good');return p;}
export function fire(state,role){const I=ensure(state),p=I.staff[role];if(!p)return;const pay=p.pay*2;Books.companyPays(state,pay,'label-staff',`Two months' notice for ${p.name}`);I.spentNow+=pay;I.gone[p.id]=state.month;delete I.staff[role];if(role==='gm')I.auto=false;C.addLog(state,`${p.name} left ${I.name}.`,'info');}
const skill=(state,role)=>(I_staff(state,role)?.skill??0)/100;

// ---------- budgets, every month ----------
export const SCOUTING={word:{label:'Word of mouth',cost:0,every:6,more:0,lift:0,line:'A new list every six months.'},clubs:{label:'Out every weekend',cost:1200,every:4,more:1,lift:4,line:'A new list every four months, with one more name.'},national:{label:'Scouts everywhere',cost:6000,every:3,more:2,lift:9,line:'A new list every three months, from the whole country.',level:3}};
export const NAMES={none:{label:'Nothing',cost:0,lift:1,line:'They look after themselves between records.'},steady:{label:'Keep them seen',cost:900,lift:1.25,line:'Photos, small shows and a word with the radio.'},heavy:{label:'Everywhere, always',cost:4000,lift:1.5,line:'You\'ll be sick of seeing them.',level:2}};
export function setBudget(state,k,v){const I=ensure(state),t=k==='scouting'?SCOUTING:k==='names'?NAMES:null;if(!t?.[v])throw new Error('Choose a budget.');if((t[v].level??1)>I.level)throw new Error(`Your label is too small for that.`);I.budgets[k]=v;if(k==='scouting')I.nextScout=Math.min(I.nextScout,state.month+t[v].every);}
export const budgetCost=(state,k)=>{const I=ensure(state);return k==='scouting'?price(state,SCOUTING[I.budgets.scouting].cost):price(state,NAMES[I.budgets.names].cost)*I.roster.length;};

// ---------- distribution ----------
export const PARTNERS={
  hand:{label:'On your own',cut:0,reach:1,line:'Boxes in the hallway and shops you know.'},
  regional:{label:'Backroad Distribution',cut:.16,reach:1.3,line:'Gets records into shops across the region. Small, and answers the phone.',to:2014},
  digital:{label:'Open Channel',cut:.1,reach:1.25,line:'Every online store, the same day. Nobody there will push you.',from:2006},
  national:{label:'Continental Record Supply',cut:.22,reach:1.7,line:'In every city, with people who sell for you.',level:3},
  major:{label:'Grand Union Distribution',cut:.3,reach:2.2,line:'The same trucks and screens the big labels use.',level:4}
};
export const TERM=24;
export const cutOf=(state,id)=>id==='hand'?0:round((PARTNERS[id].cut-(Hold.perk(state,id)?.04:0)-.03*C.bizSkill(state)-.04*skill(state,'affairs'))*1000)/1000;
export const partner=state=>({...PARTNERS[ensure(state).partner.id],...ensure(state).partner,cut:ensure(state).partner.cut??0});
export const partners=state=>Object.entries(PARTNERS).filter(([,p])=>E.year(state)>=(p.from??0)&&E.year(state)<=(p.to??9999)).map(([id,p])=>({id,...p,cut:cutOf(state,id),now:ensure(state).partner.id===id,blocked:partnerBlocked(state,id)}));
export const breakFee=state=>{const p=ensure(state).partner;return p.until>state.month?nice(Math.max(price(state,3000),(state.imprint.lastGross??0)*partner(state).cut*Math.min(6,p.until-state.month))):0;};
export function partnerBlocked(state,id){const p=PARTNERS[id],I=ensure(state);if(!p)return 'Unknown company.';if(I.partner.id===id&&!(I.partner.until&&I.partner.until-state.month<=3))return 'You work with them now.';if((p.level??1)>I.level)return `They work with labels from level ${p.level}: ${TIERS[p.level-1].label.toLowerCase()}.`;const fee=I.partner.id===id?0:breakFee(state);return fee&&!Books.covers(state,fee)?`Leaving early costs ${usd(fee)}.`:null;}
export function setPartner(state,id){
  const I=ensure(state),why=partnerBlocked(state,id);if(why)throw new Error(why);const fee=I.partner.id===id?0:breakFee(state);
  if(fee){Books.companyPays(state,fee,'distribution',`Leaving ${partner(state).label} early`);I.spentNow+=fee;}
  I.partner={id,since:state.month,until:id==='hand'?null:state.month+TERM,cut:cutOf(state,id)};C.addLog(state,id==='hand'?`${I.name} ships its own records now.`:`${I.name} signed with ${PARTNERS[id].label}: they keep ${round(I.partner.cut*100)}%, for two years.`,'good');
}

// ---------- the table: offering a contract ----------
export const TERMS=[24,36,60],OWED=[1,2,3,4];
export const MASTERS={label:{label:'The label keeps them',worth:0},shared:{label:'Half each',worth:.1},artist:{label:'Theirs after ten years',worth:.16}};
export const MASTERS_BACK=120;
export const opening=(state,p)=>{const q=P.ask(state,p);return {advance:q.advance,royalty:q.royalty,term:36,owes:2,masters:'label',push:false};};
// How good an offer is to this person, against what they asked for.
export function worth(state,p,o){
  const q=P.ask(state,p),want=TEMPERS[person(state,p).temper].want,k=x=>want===x?1.6:.9;
  return clamp(Math.log2(Math.max(.05,o.advance/q.advance))*.22,-.6,.3)*k('money')+(o.royalty-q.royalty)*.022*k('royalty')+(o.term===24?.06:o.term===60?-.12:0)*k('freedom')+(2-o.owes)*.05*k('freedom')+MASTERS[o.masters].worth*k('masters')+(o.push?.08:0)*k('push');
}
export const need=(state,p)=>clamp(.08+.14*roll(state,'need',p.id)-P.appeal(state,p)*.55-Math.max(0,(Music.regionalRating(state,person(state,p).region)-30)/500)-.08*skill(state,'affairs')-(state.imprint.level-1)*.02-(state.imprint.exec?.05:0)-(hard(state).bargain??0)*.6,-.25,.32);
export function outlook(state,p,o){const d=worth(state,p,o)-need(state,p);return d>=0?{id:'yes',label:'They\'d sign this'}:d>=-.12?{id:'near',label:'Close. They\'d ask for a little more'}:d>=-.34?{id:'far',label:'They\'d want a lot more'}:{id:'no',label:'They\'d be insulted'};}
export const readsRoom=state=>C.bizSkill(state)>=.45||!!I_staff(state,'affairs');   // without either, you find out by asking
const shape=o=>({advance:Math.max(0,round(o.advance/500)*500),royalty:clamp(round(o.royalty),5,60),term:TERMS.includes(o.term)?o.term:36,owes:OWED.includes(o.owes)?o.owes:2,masters:MASTERS[o.masters]?o.masters:'label',push:!!o.push});
export function talkBlocked(state,p,o=null){
  const I=ensure(state);if(I.roster.length>=tier(state).artists)return `${tier(state).artists} artists is all a label this size can run.`;
  if(o&&!Books.covers(state,o.advance))return `You and the label don't have ${usd(o.advance)}.`;return p.talk?null:workBlocked(state);
}
// The other side comes back with something you could say yes to, nearer to you on what they care about least.
function counter(state,p,o){
  const q=P.ask(state,p),goal=need(state,p)+.005,want=TEMPERS[p.temper].want,c={...o};
  const ways={money:()=>c.advance=nice(Math.max(500,c.advance)*1.12),royalty:()=>c.royalty=Math.min(60,c.royalty+1),masters:()=>c.masters='artist',push:()=>c.push=true,freedom:()=>{c.owes=Math.max(1,c.owes-1);c.term=c.term===60?36:c.owes===1?24:c.term;}};
  ways[want]();for(let i=0;i<60&&worth(state,p,c)<goal;i++){i%2?ways.money():ways.royalty();if(i%9===8)ways.freedom();}
  c.advance=Math.min(c.advance,nice(q.advance*3));return shape(c);
}
export function propose(state,id,terms){
  const I=ensure(state),p=I.prospects.find(x=>x.id===id);if(!p)throw new Error('They\'re not on your list.');person(state,p);
  const o=shape(terms),why=talkBlocked(state,p,o);if(why)throw new Error(why);if(!p.talk){work(state);p.talk={round:0,patience:2+(roll(state,'patience',p.id)<.5?1:0)};}
  const t=p.talk;t.round++;t.offer=o;const same=t.counter&&['advance','royalty','term','owes','masters','push'].every(k=>t.counter[k]===o[k]),d=worth(state,p,o)-need(state,p);
  if(d>=0||same){I.prospects=I.prospects.filter(x=>x!==p);const a=P.sign(state,p,o,{warm:d>.12});if(o.push)a.promise=true;return {result:'signed',artist:a,say:d>.2?'Where do I sign? Seriously, where?':'Alright. Let\'s make some records.'};}
  if(d<-.34||t.round>t.patience){I.prospects=I.prospects.filter(x=>x!==p);P.refuse(state,p,d<-.34?'low':'fair');return {result:'walked',say:d<-.34?'That\'s what you think I\'m worth? We\'re done.':'We keep going round. I\'m going to talk to other people.'};}
  t.counter=counter(state,p,o);return {result:'counter',counter:t.counter,say:t.round>=t.patience?'This is as far as I go. Yes or no?':`I hear you. ${WANTS[TEMPERS[p.temper].want]}: that\'s what matters to me.`};
}

// ---------- projects ----------
export const KINDS={single:{label:'Single',months:1,cost:1500,burst:4,w:1,songs:1},ep:{label:'EP',months:2,cost:5000,burst:7,w:1.6,songs:5},album:{label:'Album',months:4,cost:14000,burst:14,w:2.5,songs:12}};
export const BUDGETS={lean:{label:'Keep it cheap',f:.5,q:-4,line:'A spare room and fast takes.'},standard:{label:'Do it properly',f:1,q:0,line:'A real studio and enough time.'},big:{label:'Spend on it',f:2.4,q:4,line:'The good room, the good engineer, no clock.'}};
export const DIRECTIONS={theirs:{label:'Their call',q:2,sells:1,line:'They make the record they want to make.'},radio:{label:'Make it for the radio',q:-3,sells:1.3,line:'Hooks first. More people, colder reviews.'},craft:{label:'Make it for the critics',q:4,sells:.78,line:'Better record, smaller crowd.'}};
export const PLANS={none:{label:'Just put it out',cost:0,mult:1,people:0,art:'release',line:'Whoever hears it hears it.'},street:{label:'Work their city',cost:1500,mult:1.15,people:25000,art:'street-team',line:'Posters, clubs and local radio where they\'re from.'},press:{label:'Radio and press',cost:12000,mult:1.35,people:180000,art:'radio',line:'Stations, magazines and a proper launch.'},national:{label:'Everywhere at once',cost:70000,mult:1.6,people:900000,art:'digital-ads',line:'The whole country, for a month.',level:3}};
export const HOUSE_PRODUCER=3;   // projects together before they feel like part of the label
export const producers=(state,a)=>PRODUCERS.filter(p=>!Production.availability(state,p.id,{npc:true,fans:fansOf(state,a)})).map(p=>{const w=ensure(state).producers[p.id]??{n:0,hits:0},home=w.n>=HOUSE_PRODUCER;return {id:p.id,name:p.short,person:p.name,portraits:p.portraits,styles:p.styles,together:w.n,hits:w.hits,home,each:nice(((p.price[0]+p.price[1])/2)*Production.priceFactor(state,p.id)*(home?.8:1))};}).sort((x,y)=>x.each-y.each);
export const planCost=(state,plan)=>price(state,PLANS[plan].cost);
export function cost(state,a,s){const k=KINDS[s.kind],pr=s.producer?producers(state,a).find(x=>x.id===s.producer):null;return nice(price(state,k.cost)*BUDGETS[s.budget].f*Hold.labelRooms(state)+(pr?pr.each*Math.ceil(k.songs*.6):0));}
export const active=(state,id)=>ensure(state).projects.find(p=>p.artist===id)??null;
export const ready=state=>ensure(state)?.projects.filter(p=>p.stage==='ready')??[];
export function startBlocked(state,id,s=null){
  const a=artist(state,id);if(!a)return 'Not on your label.';if(active(state,id))return 'They\'re already working on something.';if(a.holding)return 'They won\'t record while you\'re holding them to the contract.';if(a.waiting)return 'They won\'t record until you\'ve settled the money.';
  if(s){const c=cost(state,a,s);if(!Books.covers(state,c))return `You and the label don't have ${usd(c)}.`;}return workBlocked(state);
}
// What a sensible person would do next with this artist. The form starts here, and a general manager works from it.
export function suggest(state,a){
  const f=fansOf(state,a),last=ensure(state).done.find(p=>p.artist===a.id)?.kind,m=market(state),big=f>=4e4*m,kind=big&&last!=='album'?'album':f>=6e3*m&&last!=='ep'?'ep':'single';
  const room=Math.max(0,Books.companyCash(state)),list=producers(state,a),afford=list.filter(p=>p.each*Math.ceil(KINDS[kind].songs*.6)<Math.min(room*.12,f*.12+200));
  return {kind,budget:f>=5e5*m?'big':f<1.5e4*m?'lean':'standard',direction:'theirs',producer:afford.at(-1)?.id??null};
}
export function suggestPlan(state,a,p){const f=fansOf(state,a),w=KINDS[p.kind].w,fair=x=>planCost(state,x)<=Math.max(0,Books.companyCash(state))*.35&&planCost(state,x)<=f*w*.06*E.rules(state).reach;return ['national','press','street'].find(x=>(PLANS[x].level??1)<=state.imprint.level&&fair(x))??(a.promise&&planCost(state,'street')<Books.companyCash(state)?'street':'none');}
const burst=(state,a,p,q,plan)=>{
  const k=KINDS[p.kind],l=PLANS[plan],d=DIRECTIONS[p.direction],mk=1+.35*skill(state,'marketing'),shine=(q/70)**2,out=partner(state).reach;
  const home=plan==='street'?1+Music.regionalRating(state,a.region)/150:1;   // your name still means something in their city
  const heard=l.people*market(state)*k.w*shine*rested(state,a)*(.5+a.potential)*mk*home*d.sells*out**.5,known=fansOf(state,a)*k.burst*shine*rested(state,a)*(1+(l.mult-1)*mk)*d.sells*out**.7;
  const yours=p.guest==='you'?Math.min(state.fans*.12,fansOf(state,a)*2+20000):p.guest?fansOf(state,artist(state,p.guest)??a)*.3:0;
  // The first record on your label is the one your own fans check, because you said so.
  const first=p.n===1&&!a.rival?Math.min(state.fans*.16,ceiling(state,a)*2.5)*shine*d.sells:0;
  return {plays:known+heard+yours+first,heard:heard+yours+first};
};
export const HUM=2.2;   // plays a fan gives an artist's older songs in a month
export const perPlay=state=>C.GROSS_PER_STREAM*Music.revenueFactor(state)*hard(state).pay;
const keeps=(state,a)=>(1-partner(state).cut)*(1-(a.balance>0?0:a.royalty/100));
// Roughly what it should bring back over its life, before you've heard a note of it.
export function estimate(state,a,s,plan='none'){const b=burst(state,a,{n:a.records+1,...s,guest:s.guest??a.guest},a.talent+BUDGETS[s.budget].q+DIRECTIONS[s.direction].q,plan),n=b.plays*2.5,back=n*perPlay(state)*keeps(state,a);return {plays:n,low:back*.65,high:back*1.35,fans:round(b.heard*.05+fansOf(state,a)*.03*KINDS[s.kind].w)};}
export function start(state,id,s){
  const a=fix(state,id),spec={kind:KINDS[s.kind]?s.kind:'single',budget:BUDGETS[s.budget]?s.budget:'standard',direction:DIRECTIONS[s.direction]?s.direction:'theirs',producer:producers(state,a).some(p=>p.id===s.producer)?s.producer:null};
  const why=startBlocked(state,id,spec);if(why)throw new Error(why);const c=cost(state,a,spec);if(!s.auto)work(state);
  const I=ensure(state),n=I.next++,p={id:n,artist:id,name:a.name,title:songTitle(`${a.id}:${a.name}`,++a.records),n:a.records,...spec,stage:'recording',started:state.month,due:state.month+KINDS[spec.kind].months,cost:c,push:0,guest:a.guest??null,edge:0,earned:0,plays:0};
  a.guest=null;Books.companyPays(state,c,'recording',`${a.name}: recording "${p.title}"`,{ref:{project:n}});I.spentNow+=c;a.balance+=round(c/2);   // half of it comes out of their royalties
  I.projects.push(p);if(spec.direction!=='theirs')feel(state,a,a.temper==='purist'?-8:-2);else feel(state,a,3);
  C.addLog(state,`${a.name} started recording "${p.title}" for ${I.name}.`,'info');return p;
}
// Good is hard and great is rare: past eighty, every point costs two.
const level=n=>clamp(n>80?80+(n-80)*.5:n,30,96);
// The record itself goes through the same engines as yours and your rivals': a beat, a direction, its DNA and the critics.
function make(state,a,p){
  const r=mind(state,a),plan=Art.npcPlan(state,r,p.n),lean=p.direction==='radio'?{direction:'commercial-hit',type:'commercial'}:p.direction==='craft'?{direction:'lyrical-showcase',type:'lyrical'}:plan;
  // Sent back for more work: the same record, better.
  if(p.song){p.song.critic=p.q=round(clamp(p.q+3+roll(state,'again',p.id)*4,30,97));p.stage='ready';p.made=state.month;return;}
  const pr=p.producer?producerDefinition(p.producer):null,cr=skill(state,'creative'),dice=roll(state,'record',p.id,a.id)-.5;
  const song={id:`label:${p.id}`,by:a.id,n:p.n,title:p.title,kind:p.kind==='single'?'single':'album',ep:p.kind==='ep'||undefined,month:state.month,week:C.weekIndex(state),region:a.region,
    critic:round(level(a.talent-11+dice*20+BUDGETS[p.budget].q+DIRECTIONS[p.direction].q+(pr?clamp(((pr.quality[0]+pr.quality[1])/2-74)*.22,-2,5):-1)+cr*4+(a.mood-55)*.05+(p.guest?2:0)+p.edge)),cover:Math.floor(roll(state,'cover',p.id)*16),launch:0};
  const prefs=Music.npcPreferences(state,{artistId:a.id,region:a.region,personality:r.personality}),genres=Art.npcGenres(state,r,[...new Set(prefs.slice(0,4).map(x=>x.style))]);song.musicIntent={genre:prefs[0].genre};
  Production.npcRelease(state,song,{artistId:a.id,fans:Math.max(fansOf(state,a),p.cost*4),preferredGenres:genres,producerId:p.producer});
  attachAssistedLyrics(state,song,{artistId:a.id,attributes:r.ratings,personality:r.personality,npc:true,genre:song.beat?.genre,region:a.region});
  song.type=lean.type;song.direction=lean.direction;Art.npcCritics(state,song,r);
  p.stage='ready';p.made=state.month;p.song=song;p.q=song.critic;
  if(p.producer){const w=ensure(state).producers[p.producer]??={n:0,hits:0};w.n++;if(w.n===HOUSE_PRODUCER)C.addLog(state,`${pr.name} feels like part of ${state.imprint.name} now. They charge you less.`,'good');}
}
// People need time with a record. Another one straight away gets half the attention.
export const REST=9;
export const rested=(state,a)=>a.lastProject==null?1:clamp(.4+.6*(state.month-a.lastProject)/REST,.4,1);
export const heard=q=>q>=84?'Everybody in the room stopped talking.':q>=74?'It\'s good. Really good.':q>=62?'Solid. A song or two stand out.':'It doesn\'t come together.';
const project=(state,id,stage)=>{const p=ensure(state).projects.find(x=>x.id===id);if(!p||stage&&p.stage!==stage)throw new Error('That project isn\'t waiting for you.');return p;};
export const REWORK=.25;
export function sendBack(state,id){
  const p=project(state,id,'ready'),a=fix(state,p.artist),c=nice(p.cost*REWORK);if(p.back)throw new Error('You already sent it back once.');if(!Books.covers(state,c))throw new Error(`That costs ${usd(c)}.`);
  Books.companyPays(state,c,'recording',`${a.name}: more work on "${p.title}"`,{ref:{project:p.id}});state.imprint.spentNow+=c;p.cost+=c;p.back=true;p.stage='recording';p.due=state.month+(p.kind==='album'?2:1);feel(state,a,a.temper==='purist'?-14:-7);
}
export function shelve(state,id){const p=project(state,id),a=artist(state,p.artist),I=ensure(state);I.projects=I.projects.filter(x=>x!==p);if(a){feel(state,a,-22);C.addLog(state,`You shelved "${p.title}". ${a.name} took it badly.`,'bad');}I.done.unshift({...slim(p),shelved:true});}
const slim=({song,...p})=>({...p,critic:p.q});
export function releaseBlocked(state,id,plan){const p=ensure(state).projects.find(x=>x.id===id);if(!p||p.stage!=='ready')return 'It isn\'t finished.';if((PLANS[plan]?.level??1)>state.imprint.level)return `That takes a label at level ${PLANS[plan].level}.`;const c=planCost(state,plan);return Books.covers(state,c)?null:`You and the label don't have ${usd(c)}.`;}
export function release(state,id,plan='none'){
  const why=releaseBlocked(state,id,plan);if(why)throw new Error(why);const I=ensure(state),p=project(state,id,'ready'),a=fix(state,p.artist),c=planCost(state,plan),song=p.song;
  if(c){Books.companyPays(state,c,'marketing',`${a.name}: ${PLANS[plan].label.toLowerCase()} for "${p.title}"`,{ref:{project:p.id}});I.spentNow+=c;}
  const got=burst(state,a,p,p.q,plan),r=mind(state,a),fans=fansOf(state,a);song.month=state.month;song.week=C.weekIndex(state);
  const reception=Music.onRelease(state,song,{artistId:a.id,artistName:a.name,actorRegion:a.region,actorAttributes:r.ratings,npc:true});
  Art.npcReleased(state,song,r);const luck=reception.commercialMultiplier*(.8+.4*roll(state,'luck',p.id)),plays=round(got.plays*luck);
  // Once in a while a record gets away from everybody, and an unknown isn't one any more.
  const odds=(.03+.17*a.potential)*clamp((p.q-58)/22,0,1.4)*(plan==='none'?.6:plan==='street'?1:1.3)*KINDS[p.kind].w**.4,broke=roll(state,'break',p.id)<odds&&fans<ceiling(state,a)*.6;
  a.wave=(a.wave??0)+plays*(broke?3:1);a.newFans=(a.newFans??0)+(got.heard*.05+fans*.03*KINDS[p.kind].w*(p.q/70)*rested(state,a))*luck+(broke?Math.min(ceiling(state,a)*.12,fans*1.2+20000*market(state)):0);
  a.releases=(a.releases??0)+1;a.lastOut=state.month;if(p.kind!=='single'){a.delivered++;a.lastProject=state.month;}
  song.launch=round(plays*(broke?3:1)*.8);I.songs.unshift(thin(song));I.songs.length=Math.min(I.songs.length,60);
  p.stage='out';p.out=state.month;p.plan=plan;p.cost+=c;p.wave=plays*(broke?3:1);p.broke=broke||undefined;I.projects=I.projects.filter(x=>x!==p);I.done.unshift(slim(p));I.done.length=Math.min(I.done.length,80);I.out++;
  feel(state,a,plan==='none'?-3:plan==='street'?3:plan==='press'?6:9);
  if(a.promise&&plan==='none'){feel(state,a,-18);a.broken=(a.broken??0)+1;C.addLog(state,`You promised ${a.name} you'd promote them. You didn't.`,'bad');}
  news(state,`${a.name} released "${p.title}" on ${I.name}.`,{kind:'label'});C.addLog(state,`${a.name}'s "${p.title}" is out. Critics gave it ${p.q}.${broke?' It\'s everywhere.':''}`,p.q>=70?'good':'info');
  if(broke){I.breakouts++;a.broke=state.month;feel(state,a,12);C.changeRespect(state,2);Press.event(state,'labelBreakout',{imprint:I.name,artist:a.name,what:p.title});if(p.producer)I.producers[p.producer].hits++;}
  else if(p.kind!=='single'&&(p.q>=78||fans>=1e5))Press.event(state,'labelRecord',{imprint:I.name,artist:a.name,what:p.title});
  return {broke,critic:p.q,plays:p.wave};
}
// What the charts need, and nothing a save has to carry around for years.
const thin=s=>({id:s.id,by:s.by,title:s.title,kind:s.kind,month:s.month,week:s.week,critic:s.critic,launch:s.launch,cover:s.cover,beat:s.beat?{producer:s.beat.producer,genre:s.beat.genre}:null,genre:s.musicReception?.genre??null});
export const chartRows=state=>(state.imprint?.songs??[]).map(s=>({song:s,name:nameOf(state,s.by)}));
export const nameOf=(state,id)=>[...(state.imprint?.roster??[]),...(state.imprint?.past??[])].find(a=>a.id===id)?.name??'';
export const fansById=(state,id)=>{const a=[...(state.imprint?.roster??[]),...(state.imprint?.past??[])].find(x=>x.id===id);return a?fansOf(state,a):0;};

// ---------- they have minds of their own ----------
// Each thing an artist can bring to you: when it comes up, what they say, and what you can do. No answer is the right one every time.
const cheaper=(state,a,f)=>nice(Math.max(1000,P.ask(state,a).advance*f));
const pay=(state,n,kind,note,why)=>{if(!Books.covers(state,n))throw new Error(`You and the label don't have ${usd(n)}.`);Books.companyPays(state,n,kind,note);if(why)state.imprint.spentNow+=n;};
const others=(state,a)=>ensure(state).roster.filter(b=>b!==a&&b.mood>=45);
export const ASKS={
  raise:{when:(s,a)=>fansOf(s,a)>=Math.max(a.startFans*3,2e4)&&a.royalty<38&&s.month-(a.raised??a.signed)>=(a.temper==='strategist'?9:14),title:a=>`${a.name} wants a better contract`,
    say:(s,a)=>`"When I signed, I had ${a.startFans.toLocaleString('en-US')} fans. Look at it now. The deal should look different too."`,
    options:(s,a)=>[{id:'yes',label:`Give them ${Math.min(60,a.royalty+6)}%`,detail:'A bigger share of every record from here on.'},{id:'bonus',label:`Pay a ${usd(cheaper(s,a,.35))} bonus`,detail:'Counts as an advance: it comes out of their royalties.',cost:cheaper(s,a,.35)},{id:'no',label:'A deal is a deal',detail:'You keep your share. They\'ll remember it.'}],
    go:(s,a,o)=>{a.raised=s.month;if(o==='yes'){a.royalty=Math.min(60,a.royalty+6);feel(s,a,16);return `${a.name} gets ${a.royalty}% now.`;}if(o==='bonus'){const n=cheaper(s,a,.35);pay(s,n,'artist-advance',`Bonus for ${a.name}`);a.advance+=n;a.balance+=n;feel(s,a,9);return 'It buys you a good year.';}feel(s,a,a.temper==='strategist'?-26:a.temper==='loyalist'?-10:-18);return `${a.name} said "fine" the way people say it when it isn't.`;}},
  creative:{when:(s,a)=>{const p=active(s,a.id);return p?.stage==='recording'&&p.direction!=='theirs'&&!p.argued&&(a.temper==='purist'||roll(s,'argue',p.id)<.35);},title:a=>`${a.name} hates the direction`,
    say:(s,a)=>`"This isn't me. ${active(s,a.id)?.direction==='radio'?'I didn\'t start rapping to make songs for car adverts.':'I want people to dance to it, not write essays about it.'}"`,
    options:(s,a)=>[{id:'theirs',label:'Let them make their record',detail:'They\'re happy. It may sell less, or more.'},{id:'both',label:'Give them half of it',detail:'A longer job, and nobody gets exactly what they wanted.'},{id:'hold',label:'It stays as it is',detail:'You\'re paying for it. A singer who doesn\'t believe it can be heard.'}],
    go:(s,a,o)=>{const p=active(s,a.id);if(!p)return 'They\'d already finished it.';p.argued=true;if(o==='theirs'){p.direction='theirs';feel(s,a,14);return `"${p.title}" is theirs now.`;}if(o==='both'){p.edge+=1;p.due++;feel(s,a,3);return 'Half yours, half theirs, one month more.';}p.edge-=3;feel(s,a,-14);return 'They went back in without a word.';}},
  late:{title:(a,s)=>`"${active(s,a.id)?.title}" isn't finished`,say:(s,a)=>a.temper==='drifter'?'"I threw it all out on Sunday. Trust me, the new idea is better."':'"I need more time. You can\'t rush this."',
    options:(s,a)=>{const p=active(s,a.id),c=nice(p.cost*.25);return [{id:'time',label:'Give them two more months',detail:'Often better for the record.'},{id:'help',label:`Pay for help · ${usd(c)}`,detail:'Another writer and a stricter engineer. Done next month.',cost:c},{id:'push',label:'Finish it now',detail:'You get your date, and whatever they have.'}];},
    go:(s,a,o)=>{const p=active(s,a.id);if(!p)return 'It turned up after all.';if(o==='help'){const c=nice(p.cost*.25);pay(s,c,'recording',`Help finishing "${p.title}"`,true);p.cost+=c;p.due=s.month+1;return 'It\'ll be ready next month.';}if(o==='push'){p.edge-=5;p.due=s.month;feel(s,a,-9);make(s,a,p);return `"${p.title}" is on your desk. You can hear the hurry.`;}p.due=s.month+(o==='time'?2:3);if(o==='time'){p.edge+=2;feel(s,a,6);}return 'They\'ll call when it\'s done.';}},
  promo:{when:(s,a)=>{const p=ensure(s).done.find(x=>x.artist===a.id&&x.out!=null);return p&&['none','street'].includes(p.plan)&&s.month-p.out<=3&&s.month-p.out>=1&&!p.told&&(a.temper==='opportunist'||fansOf(s,a)>3e4*market(s));},title:a=>`${a.name} says nobody heard the record`,
    say:(s,a)=>`"I made you a record and you put it out like a secret. My own cousin didn't know."`,
    options:(s,a)=>[{id:'pay',label:`Push it now · ${usd(planCost(s,'press')*.6)}`,detail:'Radio and press, late. Better than never.',cost:nice(planCost(s,'press')*.6)},{id:'promise',label:'Promise the next one gets a real launch',detail:'Free today. They\'ll hold you to it.'},{id:'no',label:'The record has to do the work',detail:'Some of them take that well. Not many.'}],
    go:(s,a,o)=>{const p=ensure(s).done.find(x=>x.artist===a.id&&x.out!=null);if(p)p.told=true;if(o==='pay'){const n=nice(planCost(s,'press')*.6);pay(s,n,'marketing',`A late push for ${a.name}`,true);if(p)p.cost+=n;const more=burst(s,a,{kind:p?.kind??'single',direction:'theirs'},p?.q??70,'press');a.wave=(a.wave??0)+more.heard;if(p)p.wave=(p.wave??0)+more.heard;a.newFans=(a.newFans??0)+more.heard*.05;feel(s,a,12);return 'Three stations picked it up this week.';}if(o==='promise'){a.promise=true;feel(s,a,7);return `You gave ${a.name} your word.`;}feel(s,a,a.temper==='opportunist'?-20:-12);return 'The room got very quiet.';}},
  collab:{when:(s,a)=>!a.guest&&(!active(s,a.id)||active(s,a.id).stage==='recording'&&!active(s,a.id).guest)&&a.mood>=40&&s.month-(a.collab??-99)>=14,title:a=>`${a.name} wants you on a song`,
    say:(s,a)=>s.fans>fansOf(s,a)?'"One verse. My people would lose their minds, and yours would finally hear me."':'"I know I\'m bigger than you now. That\'s why I want you on it."',
    options:(s,a)=>{const b=others(s,a)[0];return [{id:'verse',label:'Write them a verse',detail:'Takes one action and 20 energy. Your fans will hear them.',why:C.blocked(s,'write')},...(b?[{id:'pair',label:`Put them with ${b.name}`,detail:'Two of yours on one song. They share a crowd.'}]:[]),{id:'no',label:'Not this time',detail:'You have your own songs to write.'}];},
    go:(s,a,o)=>{const give=x=>{const p=active(s,a.id);if(p?.stage==='recording')p.guest=x;else a.guest=x;};a.collab=s.month;if(o==='verse'){C.spend(s,'write');give('you');feel(s,a,14);return 'You wrote it in the car. It\'s good.';}if(o==='pair'){const b=others(s,a)[0];if(b){give(b.id);feel(s,a,7);feel(s,b,4);return `${a.name} and ${b.name} are in the studio together.`;}}feel(s,a,-5);return `${a.name} shrugged. It wasn't nothing.`;}},
  feud:{when:(s,a)=>a.temper==='grudge'&&ensure(s).roster.length>1&&s.month-(a.feud??-99)>=12,pick:(s,a)=>{const l=ensure(s).roster.filter(b=>b!==a);return {other:l[Math.floor(roll(s,'feud',s.month,a.id)*l.length)].id};},title:(a,s,x)=>`${a.name} and ${nameOf(s,x.other)} have fallen out`,
    say:(s,a,x)=>`"Either ${nameOf(s,x.other)} stops talking about me, or I start talking about ${nameOf(s,x.other)}. On a record."`,
    options:(s,a,x)=>[{id:'talk',label:'Sit them both down',detail:'It works more often if you\'re good with people and business.'},{id:'mine',label:`Back ${a.name}`,detail:`${nameOf(s,x.other)} will take it hard.`},{id:'other',label:`Back ${nameOf(s,x.other)}`,detail:`${a.name} will take it hard.`},{id:'let',label:'Let them rap about it',detail:'People will listen. The office gets worse.'}],
    go:(s,a,o,x)=>{const b=artist(s,x.other);a.feud=s.month;if(!b)return 'It sorted itself out.';b.feud=s.month;if(o==='talk'){if(roll(s,'talk',s.month,a.id)<.35+.4*C.bizSkill(s)+.2*skill(s,'gm')){feel(s,a,5);feel(s,b,5);return 'An hour later they were laughing. Nobody knows why.';}feel(s,a,-7);feel(s,b,-7);return 'It got louder before it got quieter.';}if(o==='let'){for(const y of [a,b]){feel(s,y,-10);y.wave=(y.wave??0)+fansOf(s,y)*2;y.newFans=(y.newFans??0)+fansOf(s,y)*.03;}news(s,`${a.name} and ${b.name} are going at each other, and they're on the same label.`,{kind:'label'});return 'Everybody is listening to both of them.';}const w=o==='mine'?a:b,l=o==='mine'?b:a;feel(s,w,8);feel(s,l,-18);return `${l.name} left without saying goodbye.`;}},
  bigger:{when:(s,a)=>!a.bigger&&fansOf(s,a)>s.fans&&fansOf(s,a)>=1e5*market(s),title:a=>`${a.name} is bigger than you now`,
    say:(s,a)=>'"I didn\'t want you to read it somewhere. The numbers came in. You found me when nobody would call me back."',
    options:(s,a)=>[{id:'proud',label:'Say it out loud',detail:'Tell everyone you\'re proud. People respect it.'},{id:'stand',label:'Ask them to bring you out',detail:'You walk on at their show. Some of their fans become yours.'},{id:'quiet',label:'Change the subject',detail:'Nobody has to talk about it.'}],
    go:(s,a,o)=>{a.bigger=s.month;if(o==='proud'){C.changeRespect(s,3);feel(s,a,12);news(s,`"I just opened the door," ${s.build.name} says about ${a.name}.`,{kind:'label'});return 'It was the easiest thing you said all year.';}if(o==='stand'){const n=round(Math.min(s.fans*.05,fansOf(s,a)*.02));s.fans+=n;feel(s,a,4);return `${n.toLocaleString('en-US')} people went home and looked you up.`;}feel(s,a,-8);return 'They noticed.';}},
  company:{when:(s,a)=>!a.venture&&a.temper==='strategist'&&fansOf(s,a)>=4e5*market(s)&&s.month-a.signed>=24,title:a=>`${a.name} wants a label of their own`,
    say:()=>'"I learned it from watching you. I want my name on a door. I\'d rather do it with you than against you."',
    options:(s,a)=>[{id:'back',label:`Back them · ${usd(cheaper(s,a,.25))}`,detail:'They stay two more years, on 8% more. Their label sits inside yours.',cost:cheaper(s,a,.25)},{id:'later',label:'When the contract is over',detail:'Fair. They\'ll start counting the months.'}],
    go:(s,a,o)=>{a.venture=o==='back'?'yours':'alone';if(o==='back'){const n=cheaper(s,a,.25);pay(s,n,'setup',`Starting ${a.name}'s own label`,true);a.royalty=Math.min(60,a.royalty+8);a.ends+=24;feel(s,a,25);news(s,`${a.name} has a label now, under ${ensure(s).name}.`,{kind:'label'});return `${a.name}'s name is on the door next to yours.`;}feel(s,a,-10);return `${a.name} nodded, and wrote something down.`;}},
  out:{when:(s,a)=>a.mood<22&&!a.holding,title:a=>`${a.name} wants to leave`,say:(s,a)=>`"I'm not happy. I haven't been for a while. Let me go."`,
    options:(s,a)=>[{id:'fix',label:`Start again · ${usd(cheaper(s,a,.3))}`,detail:'A bonus, an apology and a plan.',cost:cheaper(s,a,.3)},{id:'free',label:'Let them go',detail:'No hard feelings. You keep the records you own.'},{id:'hold',label:'Hold them to the contract',detail:'They stay, and won\'t record a word.'}],
    go:(s,a,o)=>{if(o==='fix'){const n=cheaper(s,a,.3);pay(s,n,'artist-advance',`A new start with ${a.name}`);a.advance+=n;a.balance+=n;a.mood=52;return 'It\'s not what it was. But it\'s something.';}if(o==='free'){P.leave(s,a,'left');return `${a.name} shook your hand on the way out.`;}a.holding=true;return `${a.name}'s phone is off.`;}},
  renew:{when:(s,a)=>a.ends-s.month<=3&&!a.talked,first:true,title:a=>`${a.name}'s contract is nearly over`,say:(s,a)=>a.mood>=65?'"I\'m happy here. Make it make sense and I\'ll stay."':a.mood>=40?'"I\'ve had other calls. What are you offering?"':'"Honestly? You\'d have to surprise me."',
    options:(s,a)=>[{id:'ask',label:`Their terms: ${usd(cheaper(s,a,.6))} and ${Math.min(60,a.royalty+4)}%`,detail:a.mood<25?'Even this may not be enough.':pull(s,a)>=.2?'Three more years, two more projects. Bigger labels are calling them too.':'Three more years, two more projects.',cost:cheaper(s,a,.6)},{id:'same',label:'The same deal again',detail:'People who like it here often say yes.'},{id:'end',label:'Let it run out',detail:'You keep the records you own.'}],
    go:(s,a,o)=>{a.talked=true;const on=()=>{a.ends+=36;a.projects+=2;a.talked=false;a.startFans=fansOf(s,a);a.signedAgain=(a.signedAgain??0)+1;feel(s,a,8);C.addLog(s,`${a.name} re-signed with ${s.imprint.name} for three more years, at ${a.royalty}%.`,'good');};
      if(o==='ask'){if(a.mood<25||roll(s,'pull',a.id,a.ends)<pull(s,a)){a.quits=true;return a.mood<25?'They thanked you, and said no.':`${a.name} had a bigger offer, and took it. They'll finish what they signed for.`;}const n=cheaper(s,a,.6);pay(s,n,'artist-advance',`${a.name}'s new contract`);a.advance+=n;a.balance+=n;a.royalty=Math.min(60,a.royalty+4);on();return `${a.name} stays.`;}
      if(o==='same'){if(a.mood+(a.temper==='loyalist'?12:0)-(a.temper==='strategist'?8:0)+15*roll(s,'same',a.id,a.ends)>=68){on();return `${a.name} stays, on the same terms.`;}a.quits=true;return 'They want to see what else is out there.';}
      a.quits=true;return `${a.name} will finish the contract and go.`;}}
};
// How hard the rest of the business is pulling at somebody whose contract is up. A big name always has other offers.
const pull=(s,a)=>clamp(.04+.3*Math.min(1,fansOf(s,a)/(3e6*market(s)))+(a.temper==='loyalist'?-.15:a.temper==='strategist'?.08:0)-(a.mood-60)/250,0,.5);
export const WAIT=2;   // months they wait for an answer
export function asks(state){
  const I=ensure(state);if(!I)return [];
  return I.asks.filter(x=>artist(state,x.artist)).map(x=>{const a=artist(state,x.artist),k=ASKS[x.kind];return {...x,name:a.name,portraits:a.portraits,sound:a.sound,left:x.by-state.month,title:k.title(a,state,x),say:k.say(state,a,x),options:k.options(state,a,x).map(o=>({...o,why:o.why??(o.cost&&!Books.covers(state,o.cost)?`You and the label don't have ${usd(o.cost)}.`:null)}))};});
}
export function answer(state,id,option){
  const x=asks(state).find(y=>y.id===id);if(!x)throw new Error('That\'s already settled.');const o=x.options.find(y=>y.id===option);if(!o)throw new Error('Choose an answer.');if(o.why)throw new Error(o.why);
  const said=ASKS[x.kind].go(state,artist(state,x.artist),option,x);state.imprint.asks=state.imprint.asks.filter(y=>y.id!==id);return said;
}
const bring=(state,a,kind)=>{const I=ensure(state);if(I.asks.some(x=>x.artist===a.id&&x.kind===kind))return;I.asks.push({id:`${kind}:${a.id}:${state.month}`,kind,artist:a.id,month:state.month,by:state.month+WAIT,...(ASKS[kind].pick?.(state,a)??{})});a.asked=state.month;};
function unanswered(state){
  const I=ensure(state);I.asks=I.asks.filter(x=>artist(state,x.artist));
  for(const x of I.asks.filter(x=>x.by<=state.month)){
    const a=artist(state,x.artist);I.asks=I.asks.filter(y=>y!==x);if(!a)continue;
    if(x.kind==='late')ASKS.late.go(state,a,'none');else if(x.kind==='renew')a.talked=true;else if(x.kind==='bigger')a.bigger=state.month;else if(x.kind==='creative'){const p=active(state,a.id);if(p)p.argued=true;}else if(x.kind==='raise')a.raised=state.month;else if(x.kind==='company')a.venture='alone';else if(x.kind==='collab')a.collab=state.month;else if(x.kind==='feud')a.feud=state.month;else if(x.kind==='promo'){const p=I.done.find(y=>y.artist===a.id);if(p)p.told=true;}
    if(x.kind!=='late'){feel(state,a,-9);C.addLog(state,`${a.name} waited for an answer and didn't get one.`,'bad');}
  }
}

// ---------- the month ----------
// Before the money: what's finished, who's unhappy, who wants a word.
export function before(state){
  const I=ensure(state);unanswered(state);
  for(const p of I.projects.filter(p=>p.stage==='recording'&&p.due<=state.month)){
    const a=artist(state,p.artist);if(!a)continue;
    const late=TEMPERS[a.temper].late*(1.6-a.mood/100)*(1-.7*skill(state,'gm'))*(p.kind==='single'?.5:1);
    if(!p.checked&&roll(state,'late',p.id)<late){p.checked=true;p.late=true;bring(state,a,'late');}else if(!I.asks.some(x=>x.kind==='late'&&x.artist===a.id))make(state,a,p);
  }
  for(const p of ready(state))if(state.month-p.made>=3){const a=artist(state,p.artist);if(a)feel(state,a,-4);}
  for(const a of I.roster){
    a.track=[...(a.track??[]),fansOf(state,a)].slice(-6);
    const idle=state.month-a.lastOut,fair=a.royalty-(a.rival?28:18),home=46+clamp(fair,-8,8)+(I.budgets.names==='heavy'?7:I.budgets.names==='steady'?4:0)+(I.exec?3:0)-(idle>12&&!active(state,a.id)?14:0)+(a.temper==='loyalist'?6:0);
    a.mood=clamp(round((a.mood+(home-a.mood)*.15)*10)/10);
    if(I.staff.dev&&a.talent<76+16*a.potential&&!a.rival)a.talent=round((a.talent+.09*skill(state,'dev')*(1-a.talent/110))*100)/100;
  }
  // At most one new conversation a month, and nobody comes back every week. A contract running out always comes up.
  for(const a of I.roster)if(ASKS.renew.when(state,a))bring(state,a,'renew');
  if(I.asks.length<3)for(const a of [...I.roster].sort((x,y)=>x.mood-y.mood)){
    if(state.month-(a.asked??a.signed)<4||I.asks.some(x=>x.artist===a.id))continue;
    const kind=['out','bigger','creative','promo','raise','company','feud','collab'].find(k=>ASKS[k].when(state,a));if(!kind||kind!=='out'&&kind!=='bigger'&&roll(state,'ask',state.month,a.id)>.4)continue;bring(state,a,kind);break;
  }
  if(I.auto&&I.staff.gm)manage(state);
}
// A general manager who's allowed to: finished records go out, and nobody sits idle, as long as the label can pay for it.
function manage(state){
  const I=ensure(state);
  for(const p of [...ready(state)]){const a=artist(state,p.artist),plan=suggestPlan(state,a,p);try{release(state,p.id,plan);}catch{}}
  for(const a of I.roster){if(active(state,a.id)||a.holding||a.ends-state.month<2||state.month-a.lastOut<5)continue;const s=suggest(state,a);if(Books.companyCash(state)>=cost(state,a,s)*2)try{start(state,a.id,{...s,auto:true});}catch{}}
}
// How fast one artist grows this month: talent, your co-sign, who carries the records, and whether anyone has heard from them.
export function growth(state,a,f,cosign){
  const I=ensure(state),idle=state.month-Math.max(a.lastOut,a.lastSingle??-99),fresh=idle<=6?1:idle<=12?.6:.2,own=a.rival?0:.012+.045*(a.talent-50)/50;
  return (own+cosign)*Math.max(0,1-f/ceiling(state,a))*fresh*(.8+a.mood/250)*NAMES[I.budgets.names].lift*(.85+.15*partner(state).reach)*(1+.25*skill(state,'dev'))*(I.exec?1.1:1)-(idle>12?.006:0);
}
export function take(state,a){const x={plays:a.wave??0,fans:a.newFans??0};a.wave=0;a.newFans=0;return x;}
// After the money: what each project has brought in, chart places, levels.
export function after(state,m){
  const I=ensure(state),each=perPlay(state);
  // A chart place only counts as a hit when enough people were behind it.
  const sold=p=>(p.plays??0)/Charts.playsPerUnit(state,p.out)/(p.kind==='single'?1:Charts.ALBUM_FACTOR);
  for(const p of I.done){if(!p.wave)continue;const a=artist(state,p.artist);p.plays=round((p.plays??0)+p.wave);p.earned=round((p.earned??0)+p.wave*each*(1-partner(state).cut)*(1-(a?a.balance>0?0:a.royalty:20)/100));p.wave=p.wave<20?0:p.wave*.6;
    if(!p.hit&&sold(p)>=5e5)hit(state,p,'went gold');}
  for(const s of I.songs){if(state.month-s.month>8)continue;for(const ch of ['singles','albums']){const e=state.chart?.entries?.[ch]?.[s.id];if(e&&e.peak<(s.peak??99)){s.peak=e.peak;const p=I.done.find(x=>`label:${x.id}`===s.id);if(p)p.peak=e.peak;}}}
  for(const p of I.done)if(!p.hit&&p.peak<=(p.kind==='single'?10:3)&&state.month-p.out<=8&&sold(p)>=5e4)hit(state,p,`reached number ${p.peak}`);
  I.months.push({month:state.month,...m});if(I.months.length>24)I.months.shift();
  const go=progress(state);if(go?.ready){I.level++;I.levels??={};I.levels[I.level]=state.month;C.addLog(state,`${I.name} is now ${/^[AEIOU]/.test(go.next.label)?'an':'a'} ${go.next.label.toLowerCase()}. ${go.next.line}`,'good');C.changeRespect(state,I.level>=4?2:1);Press.event(state,I.level>=5?'labelMajor':'labelLevel',{imprint:I.name,level:go.next.label.toLowerCase()});}
}
function hit(state,p,how){const I=ensure(state);p.hit=how;I.hits++;const a=artist(state,p.artist);if(a)feel(state,a,8);if(a?.bonus){const n=a.bonus;a.bonus=null;Books.companyPays(state,n,'artist-advance',`The bonus you promised ${a.name}`);feel(state,a,6);Disputes.keepWord(state,3);}if(p.producer&&I.producers[p.producer])I.producers[p.producer].hits++;C.addLog(state,`${p.name}'s "${p.title}" ${how}, on your label.`,'good');}
// The label's bills besides its artists: the office, the staff and the two monthly budgets.
export function bills(state){const I=ensure(state);return {office:round(Math.min(price(state,tier(state).office),Math.max(price(state,800*(I.level-1)),(I.lastGross??0)*.12))),staff:sum(Object.values(I.staff),p=>p.pay),scouting:budgetCost(state,'scouting'),names:budgetCost(state,'names')};}
// A plain month ahead, if nobody releases anything.
export function expected(state){
  const I=ensure(state),b=bills(state),gross=sum(I.roster,a=>a.monthly*.6+fansOf(state,a)*HUM)*perPlay(state)+sum(I.past,a=>P.stillPays(state,a)?a.monthly*.9:0)*perPlay(state),cut=gross*partner(state).cut;
  const royalties=sum(I.roster,a=>a.balance>0?0:(a.monthly*.6+fansOf(state,a)*HUM)*perPlay(state)*(1-partner(state).cut)*a.royalty/100),run=P.OVERHEAD*I.roster.length+b.office;
  return {gross,cut,royalties,...b,office:run,net:gross-cut-royalties-run-b.staff-b.scouting-b.names};
}

// ---------- the rest of your career ----------
// Somebody warms up the crowd at your shows. It might as well be yours.
export function setOpener(state,id){const I=ensure(state);I.opener=I.opener===id?null:id;return I.opener;}
export function onShow(state,crowd){const I=state.imprint;if(!I?.opener)return;ensure(state);const a=artist(state,I.opener);if(!a){I.opener=null;return;}const n=round(Math.min(crowd*.12,2e4)*(ratings(state,a).stage/75)*(1-fansOf(state,a)/ceiling(state,a)/1.5));if(n>0)setFans(state,a,fansOf(state,a)+n);a.lastSingle=Math.max(a.lastSingle??-99,state.month);feel(state,a,2);}
// Careers that started here are part of what you leave behind.
export const mentored=state=>state.imprint?(state.imprint.breakouts??0)+(state.imprint.hits??0)*.5:0;
export const labelName=(state,by)=>state.imprint?.roster.some(a=>a.id===by)?state.imprint.name:null;
