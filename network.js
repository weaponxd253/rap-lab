// Who knows whom in the business (docs/career-mode.md section 17C), and how word travels between them. Pure rules.
// - Ties: kind (works for, signed to, colleague, works with, ally, friend, owes, rival) and strength 0–1. Most are
//   fixed history written below; signings come from the rosters; colleagues from who works where. Private ties are
//   hidden until something shows you them.
// - Spreading: a change between you and one person sends a share along each of their ties, cut by how much the
//   neighbour values you on their own. Two steps at most, halving. Rivals take the opposite side, more weakly.
// - The speed of the year: before 2004 word moves at the month's end, 2004–2011 within the week, from 2012 at once.
// - The industry's own relationships drift every month, whether or not you're involved.
import * as Ind from './industry.js';
import * as L from './labels.js';
import * as R from './rivals.js';
import * as X from './roster.js';
import * as E from './era.js';
import * as C from './career.js';
import * as V from './voice.js';

export const KINDS={
  'works-for':{word:'Works for',icon:'linked',sign:1},
  'signed-to':{word:'Signed to',icon:'linked',sign:1},
  colleague:{word:'Works with',icon:'handshake',sign:1},
  'works-with':{word:'Works with',icon:'handshake',sign:1},
  ally:{word:'Ally',icon:'alliance',sign:1},
  friend:{word:'Friends',icon:'fist-bump',sign:1},
  owes:{word:'Owes money to',icon:'payment',sign:.6},
  rival:{word:'Rivals',icon:'conflict',sign:-.5}
};
export const STEPS=2,HALVE=.5,MIN=1,INDEPENDENCE=.8,DRIFT=.35,KEEP_NEWS=20;

// Labels, including the ones arriving in phase 7.6 that don't sign artists yet.
export const ORGS=[
  ...L.LABELS.map(l=>({id:l.id,name:l.name,short:l.short,logo:l.logo,head:Ind.PEOPLE.find(p=>p.org===l.id&&p.contact===`exec:${l.id}`)?.id})),
  {id:'iron-crown',name:'Iron Crown Records',short:'Iron Crown',logo:'assets/labels/iron-crown.webp',head:'marcellus-graves'},
  {id:'dynasty-cash',name:'Dynasty Cash Music',short:'Dynasty Cash',logo:'assets/labels/dynasty-cash.webp',head:'darius-baptiste'},
  {id:'mack',name:'Mack\'s label',short:'Mack\'s label',logo:null,head:'malcolm-ellis'}
];
export const org=id=>ORGS.find(o=>o.id===id)??null;
// People in the graph who aren't in industry.js: no relationship of their own with you yet, but they pass word on.
export const OTHERS=[
  {id:'danny',name:'Danny Vance',short:'Danny',role:'Radio host · Wave 97.1',portraits:'assets/npcs/interviewer/portraits.webp'}
];

const T=(a,b,kind,strength,known=false)=>({a,b,kind,strength,known});
// The history the game starts with. known: public knowledge from day one; the rest you find out.
export const TIES=[
  T('naomi-cross','victoria-sterling','works-for',.6,true),
  T('victoria-sterling','victor-sterling','ally',.7,true),
  T('leon-mercer','danny','friend',.7),            // a long friendship
  T('leon-mercer','victor-sterling','ally',.6),    // a seat on Sterling's board
  T('leon-mercer','bishop','ally',.5),
  T('leon-mercer','marcus-reid','friend',.4),
  T('metro','darius-baptiste','works-with',.6,true),
  T('otis','marcus-reid','friend',.6),
  T('tez','otis','friend',.5),
  T('curtis-walker','marcellus-graves','owes',.5),
  T('curtis-walker','rafi-ortiz','ally',.4),
  T('ray-voss','darius-baptiste','ally',.5),
  T('ray-voss','julian-hale','rival',.6,true),
  T('theo-banks','naomi-cross','friend',.3),
  T('andrea-wells','malcolm-ellis','friend',.4),
  T('andrea-wells','julian-hale','ally',.5,true),
  T('marcellus-graves','darius-baptiste','rival',.7,true),
  T('celeste-moreau','victoria-sterling','rival',.4,true),
  T('bishop','marcellus-graves','rival',.5,true)
];
export const key=(a,b)=>a<b?`${a}|${b}`:`${b}|${a}`;

// ---------- state ----------
// {ties:{key:{kind,strength}} (how the history has moved), revealed:[keys], news:[{month,text,a,b,kind}]}
export function ensure(state){
  state.network??={ties:{},revealed:[],news:[]};
  const n=state.network;n.ties??={};n.revealed??=[];n.news??=[];
  return n;
}

// ---------- who's who ----------
export function node(id){
  if(id.startsWith('label:')){const o=org(id.slice(6));return o&&{id,kind:'label',name:o.name,short:o.short,logo:o.logo};}
  if(id.startsWith('artist:')){const r=R.rival(id.slice(7));return r&&{id,kind:'artist',name:r.name,short:r.name,portraits:r.portraits,role:r.archetype};}
  const p=Ind.person(id)??OTHERS.find(o=>o.id===id);
  return p&&{id,kind:'person',name:p.name,short:p.short,portraits:p.portraits,role:p.role};
}
const isPerson=id=>!!Ind.person(id);

// Every tie as it stands now. People who share a label are colleagues; artists are signed to their labels.
export function ties(state){
  const n=ensure(state),out=[];
  for(const t of TIES){const k=key(t.a,t.b),now=n.ties[k];out.push({...t,...(now??{}),key:k});}
  for(const p of Ind.PEOPLE)if(p.org)out.push({a:p.id,b:`label:${p.org}`,kind:'works-for',strength:.8,known:true,key:key(p.id,`label:${p.org}`)});
  for(const o of ORGS){
    const staff=Ind.PEOPLE.filter(p=>p.org===o.id);
    for(let i=0;i<staff.length;i++)for(let j=i+1;j<staff.length;j++){
      const k=key(staff[i].id,staff[j].id);
      if(!out.some(t=>t.key===k))out.push({a:staff[i].id,b:staff[j].id,kind:'colleague',strength:.5,known:true,key:k});
    }
    if(L.label(o.id))for(const a of R.CAST.map(r=>r.id).filter(a=>X.labelOf(state,a)===o.id))out.push({a:`artist:${a}`,b:`label:${o.id}`,kind:'signed-to',strength:.7,known:true,key:key(`artist:${a}`,`label:${o.id}`)});
  }
  return out.filter(t=>t.strength>0);
}
const other=(t,id)=>t.a===id?t.b:t.a;
// The ties of one person (or label), from their side: {to,kind,strength,known,key}.
export function around(state,id){
  return ties(state).filter(t=>t.a===id||t.b===id).map(t=>({...t,to:other(t,id)}));
}
export const knownTie=(state,t)=>t.known||ensure(state).revealed.includes(t.key);
// What you can see of someone's ties: public ones and ones you've found out.
export const visible=(state,id)=>around(state,id).filter(t=>knownTie(state,t));
export function reveal(state,k){const n=ensure(state);if(!n.revealed.includes(k))n.revealed.push(k);}

// ---------- how word spreads ----------
// How little someone listens to others about you: the more they rate your music or your business themselves.
export function independence(state,id){
  const r=Ind.rel(state,id);if(!r)return 0;
  return Math.min(INDEPENDENCE,Math.max(r.respect,r.value)/100*INDEPENDENCE);
}
// Send one change out from id. Returns the ripples: [{id,from,delta,step}].
export function spread(state,id,delta,{step=1,seen=new Set([id]),share=1}={}){
  const out=[];if(step>STEPS)return out;
  const next=[];
  for(const t of around(state,id)){
    const to=t.to;if(seen.has(to)||!isPerson(to))continue;
    const k=KINDS[t.kind]?.sign??1;
    const s=share*t.strength*k*(1-independence(state,to));
    const d={};
    for(const [v,n] of Object.entries(delta))if(Math.abs(n*s)>=MIN)d[v]=Math.round(n*s);
    if(!Object.keys(d).length)continue;
    seen.add(to);
    Ind.change(state,to,d,null,{spread:false,know:false});
    const r={id:to,from:id,delta:d,step,kind:t.kind};out.push(r);
    // The ripple shows you a tie you didn't know about, once both of them are people you know.
    const known=Ind.ensure(state).known;
    if(known.includes(to)&&known.includes(id)){
      if(!knownTie(state,t))reveal(state,t.key);
      const warm=(d.trust??0)+(d.respect??0)-(d.resentment??0);
      if(Math.abs(warm)>=3)Ind.witness(state,to,heard(t.kind,warm,node(id).short));
    }
    next.push([to,d]);
  }
  for(const [to,d] of next)out.push(...spread(state,to,d,{step:step+1,seen,share:HALVE}));
  return out;
}
// What their card says they heard. Rivals hear it the other way round.
export function heard(kind,warm,name){
  if(kind==='rival')return warm>0?`Heard you crossed ${name}. Liked that.`:`Heard you and ${name} get on. Not a fan of that.`;
  return warm>0?`${name} put in a good word for you.`:`Heard about you from ${name}. Cooler since.`;
}
// When word of a change has had time to get around, by the year.
export function due(state,item){
  const y=E.year(state);
  if(y>=2012)return true;
  if(y>=2004)return item.age>=1;
  return C.lastWeek(state);
}
// Each week: what's due spreads, the rest waits.
export function weekly(state){
  const box=Ind.ensure(state).outbox,ripples=[],keep=[];
  for(const item of box){
    if(due(state,item))ripples.push(...spread(state,item.id,item.delta));
    else{item.age=(item.age??0)+1;keep.push(item);}
  }
  Ind.ensure(state).outbox=keep;
  return ripples;
}

// ---------- the industry's own relationships ----------
// How the year carries industry news.
export function channel(y){
  return y<1990?'Word around town':y<2000?'In the magazines':y<2010?'On the blogs':y<2020?'Online':'On the feed';
}
function headline(state,t,kind){
  const a=node(t.a).short,b=node(t.b).short,c=channel(E.year(state));
  if(kind==='fallout')return `${c}: ${a} and ${b} aren't speaking anymore.`;
  if(kind==='peace')return `${c}: ${a} and ${b} have patched it up.`;
  return t.strength>((TIES.find(x=>key(x.a,x.b)===t.key)?.strength)??0)?`${c}: ${a} and ${b} are getting closer.`:`${c}: things are cooling between ${a} and ${b}.`;
}
export function news(state,text,meta={}){const n=ensure(state);n.news.unshift({month:state.month,text,...meta});n.news.length=Math.min(n.news.length,KEEP_NEWS);}
// Once a month there's a chance one tie moves. Friends and allies can fall out; rivals can make peace. Seeded by the
// career and month, so the industry's own story doesn't shift the rest of the game's dice.
export function monthly(state,random=V.seeded(`network:${state.artistId??state.build?.name??''}:${state.month}`)){
  if(random()>=DRIFT)return null;
  const pool=TIES.filter(t=>isPerson(t.a)&&isPerson(t.b));
  const base=pool[Math.floor(random()*pool.length)],n=ensure(state),k=key(base.a,base.b);
  const now={kind:base.kind,strength:base.strength,...(n.ties[k]??{})};
  const step=(.1+random()*.1)*(random()<.5?-1:1);
  let strength=Math.round(Math.max(0,Math.min(1,now.strength+step))*100)/100,kind=now.kind,what='drift';
  if(kind!=='rival'&&strength<.2){kind='rival';strength=.3;what='fallout';}
  else if(kind==='rival'&&strength<.15){kind='ally';strength=.25;what='peace';}
  n.ties[k]={kind,strength};
  const t={...base,kind,strength,key:k};
  // Falling out and making peace happen in public; a tie warming or cooling is only news if people already knew of it.
  if(what!=='drift'){reveal(state,k);news(state,headline(state,t,what),{a:t.a,b:t.b,kind:what});}
  else if(knownTie(state,t))news(state,headline(state,t,what),{a:t.a,b:t.b,kind:what});
  return {...t,what};
}

// ---------- for the screen ----------
// Public rivalries, theirs and yours.
export function disputes(state){
  return ties(state).filter(t=>t.kind==='rival'&&knownTie(state,t)).map(t=>({...t,sides:[t.a,t.b]}));
}
export const recent=state=>ensure(state).news;
