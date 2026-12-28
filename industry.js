// The people of the industry (docs/career-mode.md section 17A–17B): who they are, what drives them, and where you
// stand with each. Pure rules: no DOM.
// - Traits: eleven hidden numbers per person, from their archetype, nudged ±10 by a seed for each career. Worked
//   out when asked, never stored or shown: you learn people from what they do.
// - Relationships: trust, respect, loyalty, resentment and favours, each moving on its own, plus business value,
//   worked out from your numbers. Scores the game already keeps feed the matching value: a producer's
//   relationship, a label's interest, your deal's satisfaction.
// - Introductions: the new faces reach out once your career gives them a reason.
import * as L from './labels.js';
import * as B from './beats.js';
import * as V from './voice.js';
import {PRODUCERS as PRODUCER_CONTENT} from './producer-data.js';
import {WRITERS} from './writer-data.js';

export const TRAITS=['influence','greed','intimidation','integrity','loyalty','ego','competence','risk','vindictiveness','generosity','artistry'];
export const VALUES=['trust','respect','loyalty','resentment','value','favours'];
export const SPREAD=10;          // how far a career's seed moves a trait from the archetype
const KEEP_SEEN=8;               // what you've seen someone do, newest first
const T=(influence,greed,intimidation,integrity,loyalty,ego,competence,risk,vindictiveness,generosity,artistry)=>
  ({influence,greed,intimidation,integrity,loyalty,ego,competence,risk,vindictiveness,generosity,artistry});

// Everyone in the business the game keeps a relationship with. contact: the id the phone already uses for them.
// org: a label id where they belong to one. intro: when a new face first reaches out (once).
export const PEOPLE=[
  // ---------- new in phase 7.6 ----------
  {id:'marcellus-graves',name:'Marcellus "Titan" Graves',short:'Titan',role:'Founder · Iron Crown Records',org:'iron-crown',contact:'exec:iron-crown',portraits:'assets/execs/marcellus-graves/portraits.webp',
    traits:T(85,60,95,55,90,80,75,70,90,65,45),intro:s=>s.fans>=15000||s.hype>=60},
  {id:'darius-baptiste',name:'Darius "Big Bank" Baptiste',short:'Big Bank',role:'Founder · Dynasty Cash Music',org:'dynasty-cash',contact:'exec:dynasty-cash',portraits:'assets/execs/darius-baptiste/portraits.webp',
    traits:T(80,95,55,30,45,85,70,80,60,75,35),intro:s=>s.fans>=8000||s.songs.some(x=>x.breakout)},
  {id:'victoria-sterling',name:'Victoria Sterling',short:'Victoria',role:'CEO · Sterling Music Group',org:'sterling',contact:'exec:sterling',portraits:'assets/execs/victoria-sterling/portraits.webp',
    traits:T(95,70,60,60,25,55,95,25,50,40,20),intro:s=>interest(s,'sterling')>=50||s.deal?.label==='sterling'},
  {id:'leon-mercer',name:'Leon "The Architect" Mercer',short:'Leon',role:'Industry veteran',org:null,portraits:'assets/execs/leon-mercer/portraits.webp',
    traits:T(95,50,40,50,60,30,90,35,75,45,65),intro:s=>s.respect>=35||s.fans>=20000},
  {id:'malcolm-ellis',name:'Malcolm "Mack" Ellis',short:'Mack',role:'Founder · Freehold Records',org:'freehold',contact:'exec:freehold',portraits:'assets/execs/malcolm-ellis/portraits.webp',
    traits:T(35,20,15,90,85,25,70,60,15,70,95),intro:s=>released(s)>=2&&s.deal?.type!=='traditional'},
  {id:'ray-voss',name:'Raymond "Ray" Voss',short:'Voss',role:'Artist manager',org:null,portraits:'assets/execs/ray-voss/portraits.webp',
    traits:T(65,85,45,25,30,70,65,65,55,40,30),intro:s=>s.fans>=3000&&!s.manager},
  {id:'curtis-walker',name:'Curtis "Crown" Walker',short:'Curtis',role:'Concert promoter',org:null,portraits:'assets/execs/curtis-walker/portraits.webp',
    traits:T(60,70,50,30,45,65,50,90,50,60,40),intro:s=>(s.stats?.shows??0)>=4||s.fans>=5000},
  {id:'naomi-cross',name:'Naomi Cross',short:'Naomi',role:'Senior A&R · Sterling Music Group',org:'sterling',portraits:'assets/execs/naomi-cross/portraits.webp',
    traits:T(60,45,35,65,40,60,85,55,45,50,70),intro:s=>interest(s,'sterling')>=15||s.deal?.label==='sterling'},
  // ---------- new in phase 7.7: the Underground and the live circuit (live.js) ----------
  // No phone introduction: you meet them at the venue (live.js onShow).
  {id:'reggie-knox',name:'Reggie Knox',short:'Reggie',role:'Owner · The Underground',org:null,venue:'underground',portraits:'assets/live/people/reggie-knox/portraits.webp',
    traits:T(45,40,50,80,80,40,75,40,55,60,75)},
  {id:'dj-echo',name:'DJ Echo',short:'Echo',role:'Resident DJ · The Underground',org:null,venue:'underground',portraits:'assets/live/people/dj-echo/portraits.webp',
    traits:T(30,25,15,75,70,45,85,65,30,65,95)},
  {id:'mc-showtime',name:'MC Showtime',short:'Showtime',role:'Host · The Underground',org:null,venue:'underground',portraits:'assets/live/people/mc-showtime/portraits.webp',
    traits:T(35,40,20,65,55,80,70,70,40,60,70)},
  {id:'marcus-vega',name:'Marcus Vega',short:'Vega',role:'Club and theater promoter',org:null,portraits:'assets/live/people/marcus-vega/portraits.webp',
    traits:T(55,55,30,75,55,45,80,45,35,50,55)},
  // ---------- already in the game ----------
  {id:'victor-sterling',name:'Victor Sterling',short:'Victor',role:'Chairman · Sterling Music Group',org:'sterling',portraits:'assets/execs/victor-sterling/portraits.webp',
    traits:T(95,75,70,55,30,75,85,20,60,35,25)},
  {id:'bishop',name:'Bishop',short:'Bishop',role:'Founder · Concrete Crown Records',org:'crown',contact:'exec:crown',portraits:'assets/rivals/bishop/portraits.webp',
    traits:T(70,45,70,80,85,70,80,40,55,55,60)},
  {id:'celeste-moreau',name:'Celeste Moreau',short:'Celeste',role:'President · Crossline Entertainment',org:'crossline',contact:'exec:crossline',portraits:'assets/execs/celeste-moreau/portraits.webp',
    traits:T(65,45,25,70,55,55,75,75,30,55,90)},
  {id:'rafi-ortiz',name:'Rafael "Rafi" Ortiz',short:'Rafi',role:'Founder · Neon District Music',org:'neon',contact:'exec:neon',portraits:'assets/execs/rafi-ortiz/portraits.webp',
    traits:T(60,70,40,45,35,70,65,95,45,55,40)},
  {id:'marcus-reid',name:'Marcus Reid',short:'Marcus',role:'Founder · Foundation Records',org:'foundation',contact:'exec:foundation',portraits:'assets/execs/marcus-reid/portraits.webp',
    traits:T(40,25,20,90,85,35,70,45,20,60,95)},
  {id:'theo-banks',name:'Theo Banks',short:'Theo',role:'A&R scout',org:null,contact:'theo-banks',portraits:'assets/execs/theo-banks/portraits.webp',
    traits:T(45,35,15,70,55,35,75,60,25,55,70)},
  {id:'andrea-wells',name:'Andrea Wells',short:'Andrea',role:'Entertainment lawyer',org:null,contact:'andrea-wells',portraits:'assets/execs/andrea-wells/portraits.webp',
    traits:T(55,55,40,95,75,30,95,30,35,45,50)},
  {id:'julian-hale',name:'Julian Hale',short:'Julian',role:'Artist manager',org:null,contact:'julian-hale',portraits:'assets/execs/julian-hale/portraits.webp',
    traits:T(50,45,20,85,70,30,80,40,20,55,60)},
  {id:'tez',name:'Tez Morrow',short:'Tez',role:'Producer',org:null,contact:'tez',portraits:'assets/npcs/producer/portraits.webp',
    traits:T(25,25,10,85,90,40,70,65,15,75,85)},
  {id:'otis',name:'Otis "Unc" Grant',short:'Otis',role:'Producer',org:null,contact:'otis',portraits:'assets/producers/otis-grant/portraits.webp',
    traits:T(40,35,25,85,75,45,80,30,30,60,90)},
  {id:'metro',name:'Metro District',short:'Metro District',role:'Producer · Nia Brooks',org:null,contact:'metro',portraits:'assets/producers/nia-brooks/portraits.webp',
    traits:T(60,70,30,65,40,60,90,45,40,40,55)}
];
for(const p of PRODUCER_CONTENT)if(!PEOPLE.some(x=>x.id===p.id))PEOPLE.push({id:p.id,name:p.name,short:p.short,role:'Independent producer',org:null,contact:p.id,portraits:p.portraits,
  traits:{...T(p.influence,40,15,80,60,45,p.productionQuality,75,25,55,p.creativity),...p.traits}});
// The writers you can hire (writers.js). You meet one when you hire them, never by phone.
for(const w of WRITERS)PEOPLE.push({id:w.id,name:w.name,short:w.name.split(' ')[0],role:'Songwriter',org:null,portraits:'assets/ui/industry/artist.webp',portraitPending:true,
  traits:T(w.tier==='top'?55:w.tier==='open'?10:30,w.bargain,15,w.discretion,w.loyalty,45,Math.max(w.lyrics,w.hooks,w.story),50,30,50,Math.max(w.lyrics,w.story))});
export const NEW=PEOPLE.filter(p=>p.intro).map(p=>p.id);
// Who runs a label: the person behind its phone contact, unless someone took over (moves.js: state.moves.heads).
export const head=(labelId,state)=>state?.moves?.heads?.[labelId]?.id??PEOPLE.find(p=>p.contact===`exec:${labelId}`)?.id??null;
// Where someone works and what they do now: people leave, retire and move up (moves.js: state.moves.people).
export const orgOf=(state,id)=>{const m=state?.moves?.people?.[id];return m&&'org' in m?m.org:person(id)?.org??null;};
export const roleOf=(state,id)=>state?.moves?.people?.[id]?.role??person(id)?.role??'';
// Whether they speak for a label: they work there, or they run it (a buyer runs the labels it bought).
export const runs=(state,id,labelId)=>!!labelId&&(orgOf(state,id)===labelId||head(labelId,state)===id);
export const person=id=>PEOPLE.find(p=>p.id===id)??null;
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const interest=(s,label)=>s.labels?.rel?.[label]?.interest??0;
const released=s=>(s.songs??[]).filter(x=>x.status==='released').length;

// ---------- state ----------
// {adj:{id:{trust,respect,loyalty,resentment}}, favours:{id:n}, seen:{id:[{month,text}]}, known:[ids], messages:[...],
//  outbox:[changes waiting to spread]}
// adj holds what's happened between you; the starting point comes from the game's own scores (base below).
export function ensure(state){
  state.industry??={adj:{},favours:{},seen:{},known:[],messages:[],outbox:[]};
  const s=state.industry;s.adj??={};s.favours??={};s.seen??={};s.known??=[];s.messages??=[];s.outbox??=[];
  return s;
}

// ---------- traits (hidden) ----------
export function traits(state,id){
  const p=person(id);if(!p)return null;
  const r=V.seeded(`traits:${id}:${state.artistId??state.build?.name??''}`),out={};
  for(const t of TRAITS)out[t]=Math.round(clamp(p.traits[t]+(r()*2-1)*SPREAD));
  return out;
}

// ---------- where you stand ----------
// The starting point for each value, from what the game already knows about the two of you.
function base(state,p){
  const out={trust:35,respect:clamp(Math.round(state.respect*.6)),loyalty:0,resentment:0};
  if(B.producer(p.id)){const n=B.relationship(state,p.id);out.trust=n;out.respect=Math.max(out.respect,n);}
  else if(orgOf(state,p.id)&&L.label(orgOf(state,p.id))){
    out.respect=Math.max(out.respect,Math.round(interest(state,orgOf(state,p.id))));
    if(runs(state,p.id,state.deal?.label)){out.trust=Math.round(state.deal.satisfaction??60);out.loyalty=20;}
  }
  if(p.id===state.manager?.id){out.trust=65;out.loyalty=30;}
  return out;
}
// What you're worth to them: your audience and standing, more if you're theirs.
export function value(state,id){
  const p=person(id);if(!p)return 0;
  const reach=Math.min(1,Math.log10(Math.max(1,state.fans))/6);
  let v=reach*60+state.hype*.2+state.respect*.2;
  if(runs(state,id,state.deal?.label))v+=20;
  if(B.producer(id))v+=Math.min(20,5*(state.beats?.owned?.filter(b=>b.producer===id).length??0));
  return Math.round(clamp(v));
}
export function rel(state,id){
  const p=person(id);if(!p)return null;
  const s=ensure(state),b=base(state,p),a=s.adj[id]??{},out={};
  for(const k of ['trust','respect','loyalty','resentment'])out[k]=Math.round(clamp(b[k]+(a[k]??0)));
  out.value=value(state,id);out.favours=s.favours[id]??0;
  return out;
}
// Something happened between you. delta: any of trust, respect, loyalty, resentment, favours. note: what you saw,
// kept for their card ("Paid late twice."). Trust, respect and resentment then travel to the people around them
// (network.js picks the outbox up at the speed of the year); opts.spread=false keeps it between you, and
// opts.know=false changes how someone sees you without you meeting them (word that reached them second-hand).
export function change(state,id,delta={},note=null,opts={}){
  const p=person(id);if(!p)return null;
  const s=ensure(state),a=s.adj[id]??={};
  for(const k of ['trust','respect','loyalty','resentment'])if(delta[k])a[k]=clamp((a[k]??0)+delta[k],-100,100);
  if(delta.favours)s.favours[id]=(s.favours[id]??0)+delta.favours;
  if(note)witness(state,id,note);
  if(opts.know!==false)know(state,id);
  const out={};for(const k of SPREADS)if(delta[k])out[k]=delta[k];
  if(opts.spread!==false&&Object.keys(out).length)s.outbox.push({id,delta:out,month:state.month,age:0});
  return rel(state,id);
}
export const SPREADS=['trust','respect','resentment'];   // what word of mouth carries; loyalty and favours stay between you
export function witness(state,id,text){const list=ensure(state).seen[id]??=[];list.unshift({month:state.month,text});list.length=Math.min(list.length,KEEP_SEEN);}
export const seen=(state,id)=>ensure(state).seen[id]??[];
export function know(state,id){const s=ensure(state);if(person(id)&&!s.known.includes(id))s.known.push(id);}
export const known=state=>ensure(state).known.map(person).filter(Boolean);

// The word for where you stand, from the values together. Business can outweigh feelings, and favours show.
export function standing(state,id){
  const r=rel(state,id),p=person(id);if(!r)return null;
  const warmth=r.trust*.45+r.respect*.35+r.loyalty*.2-r.resentment*.7;
  // No history and no tie the game already tracks: you've only just met.
  const tied=!!B.producer(id)||(orgOf(state,id)&&(interest(state,orgOf(state,id))>0||runs(state,id,state.deal?.label)))||(id===state.manager?.id);
  const fresh=!ensure(state).adj[id]&&!tied&&!r.favours;
  let word=fresh?'Just met':warmth>=70?'Tight':warmth>=50?'Good terms':warmth>=32?'Cordial':warmth>=18?'Cool':warmth>=5?'Distant':warmth>=-10?'Cold':'Hostile';
  if(r.resentment>=40&&r.value>=60)word='Doesn\'t like you. Likes your numbers';
  const owe=r.favours>0?'Owes you one':r.favours<0?'You owe them':null;
  return {word,owe,label:owe?`${word} · ${owe}`:word,warmth:Math.round(warmth)};
}

// The six values as words for the network screen: no numbers, an icon each (assets/ui/rel).
const SCALE=(n,steps)=>steps.find(([at])=>n>=at)[1];
export function describe(state,id){
  const r=rel(state,id);if(!r)return [];
  const f=r.favours,plural=n=>`${Math.abs(n)} favour${Math.abs(n)===1?'':'s'}`;
  return [
    {key:'trust',icon:'handshake',name:'Trust',word:SCALE(r.trust,[[65,'Trusts you'],[40,'Some trust'],[20,'Unsure of you'],[-1,'Doesn\'t trust you']])},
    {key:'respect',icon:'fist-bump',name:'Respect',word:SCALE(r.respect,[[65,'Rates you highly'],[40,'Respects your work'],[20,'Not sold yet'],[-1,'Hasn\'t heard much of your work']])},
    {key:'loyalty',icon:'loyalty',name:'Loyalty',word:SCALE(r.loyalty,[[50,'In your corner'],[20,'Some loyalty'],[-1,'No loyalty yet']])},
    {key:'resentment',icon:'broken-heart',name:'Resentment',word:SCALE(r.resentment,[[50,'Holds a grudge'],[20,'Some bad blood'],[5,'A little sore'],[-1,'No hard feelings']])},
    {key:'value',icon:'payment',name:'Business',word:SCALE(r.value,[[65,'You\'re big business to them'],[35,'Worth their time'],[-1,'Not on their radar']])},
    {key:'favours',icon:'favour',name:'Favours',word:f>0?`Owes you ${plural(f)}`:f<0?`You owe ${plural(f)}`:'Even'}
  ];
}

// ---------- the month ----------
// Grudges fade, slower in people who keep score. New faces introduce themselves, one a month at most.
export function monthly(state){
  const s=ensure(state);
  for(const [id,a] of Object.entries(s.adj)){
    if(!(a.resentment>0))continue;
    const keep=traits(state,id)?.vindictiveness??50;
    a.resentment=Math.max(0,a.resentment-Math.max(.5,4*(100-keep)/100));
  }
  return introduce(state);
}
export function introduce(state){
  const s=ensure(state);
  const p=PEOPLE.find(x=>x.intro&&!s.known.includes(x.id)&&x.intro(state));
  if(!p)return null;
  know(state,p.id);
  s.messages.unshift({from:p.id,month:state.month,text:V.say(state,'industry_intro',{speaker:p.id}),unread:true});
  return p;
}
export const unread=state=>ensure(state).messages.filter(m=>m.unread).length;
