// What comes after what (docs/career-flow.md): a song's way from the notebook to how it did, and the one screen shown
// when you finish something, with the next step on it. Pure reads on the career state; play.js draws and goes there.
import * as C from './career.js';
import * as Nx from './next.js';
import * as Plan from './planner.js';
import * as B from './beats.js';
import * as M from './mixing.js';
import * as I from './interview.js';
import * as Album from './album-studio.js';
import * as Tour from './tour.js';
import * as L from './labels.js';
import * as Cal from './calendar.js';

const quote=t=>`"${t}"`;
const usd=n=>`${n<0?'−':''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const num=n=>Math.round(n).toLocaleString('en-US');
const songOf=(state,id)=>state.songs.find(s=>s.id===id)??null;

// ---------- the pipeline ----------
export const STEPS=[['write','Write'],['beat','Choose a beat'],['record','Record'],['prepare','Prepare the release'],['release','Release and promote'],['review','See how it did']];
// Each step of one song's way: done, ready (this is the one to do) or upcoming. Always said in words as well.
export function pipeline(state,song){
  const st=song.status,out=['released','shelved','sold'].includes(st),rec=st!=='written',set=st==='scheduled'||out;
  const done={write:true,beat:!!song.instrumental||rec,record:rec,prepare:set,release:out,review:out&&state.month>(song.releasedMonth??state.month)};
  let ready=false;
  return STEPS.map(([id,label])=>{const d=done[id],now=!d&&!ready;if(now)ready=true;return {id,label,state:d?'done':now?'ready':'upcoming',word:d?'Complete':now?'Ready':'Upcoming'};});
}
export const nextStep=(state,song)=>pipeline(state,song).find(s=>s.state==='ready')??null;

// ---------- the screen after ----------
// {kind, eyebrow, title, sub, stats:[[label,value]], line, steps, primary, others}. A step: {label, detail, go, plan?, why?}.
// go null closes the screen. plan: something to put on the plan instead of doing it now.
const pay=(state,a,more)=>[Nx.cost(state,a),more].filter(Boolean).join(' · ');
const why=(state,a,id)=>C.blocked(state,a,id);
const later=(goal,detail,x)=>({label:goal,detail,go:null,plan:x});
const pct=n=>String(Math.round(n));
const talk=state=>{
  const a=Cal.appointments(state).find(x=>x.kind==='interview'&&!x.blocked);if(a)return {label:`Talk about it on ${a.place}`,detail:pay(state,'interview','they asked you'),go:`interview:${a.ref}`,why:why(state,'interview')};
  const o=I.OUTLETS.find(o=>!I.outletBlocked(state,o.id));return o?{label:'Talk about it in an interview',detail:pay(state,'interview'),go:'media',why:why(state,'interview')}:null;
};
const show=state=>({label:'Play it live',detail:pay(state,'perform'),go:'venue',why:why(state,'perform')});
const spec=x=>({stats:[],line:null,steps:null,...x,others:(x.others??[]).filter(Boolean)});

const AFTER={
  wrote(state,id){
    const s=songOf(state,id);if(!s)return null;const f=s.songwritingFeedback,rec={id:`record:${s.id}`,goal:`Record ${quote(s.title)}`,detail:'Written and ready for the mic.',action:'record',go:`record:${s.id}`,song:s.id};
    return spec({kind:'wrote',eyebrow:'Songwriting complete',title:s.title,sub:s.type==='diss'?'Diss track':`Original song · ${C.songType(s).label.toLowerCase()}`,
      stats:f?[['Lyric quality',pct(f.lyrics)],['Hook quality',pct(f.hook)],['Originality',pct(f.originality)]]:[['Draft quality',pct(s.pen*100)]],steps:pipeline(state,s),
      primary:{label:'Continue to recording',detail:pay(state,'record'),go:`record:${s.id}`,why:why(state,'record',s.id)},
      others:[{label:s.instrumental?'Change the beat':'Choose a beat first',detail:'Free to listen',go:`beat:${s.id}`},later('Save it for later','It goes on your plan',rec)]});
  },
  recorded(state,id){
    const s=songOf(state,id);if(!s)return null;const n=state.songs.filter(x=>x.status==='recorded').length,mix=!M.mixBlocked(state,s),mixed=!!s.mix&&s.mix.by!=='room',drafts=state.artistry?Album.drafts(state).length:0;
    return spec({kind:'recorded',eyebrow:mixed?'Recorded and mixed':'Recording complete',title:s.title,sub:C.songType(s).label,
      stats:[['Quality',pct(s.quality)],...(mixed&&s.parts?.mix!=null?[['Mix',pct(s.parts.mix)]]:[]),...(s.parts?.delivery!=null?[['Delivery',pct(s.parts.delivery)]]:[]),...(s.parts?.production!=null?[['Production',pct(s.parts.production)]]:[])],steps:pipeline(state,s),
      line:Nx.spotlight(state)?`Your last single is still out there. Wait ${Nx.spotlight(state)===1?'a week':`${Nx.spotlight(state)} weeks`} and this one gets the whole spotlight.`:null,
      primary:{label:'Prepare the release',detail:'Cover, date and guest. Free until you put it out.',go:`release:${s.id}`},
      others:[mix?{label:mixed?'Mix it again':'Mix it first',detail:'At the console, or hand it to an engineer',go:`mix:${s.id}`}:null,
        s.type!=='diss'&&(drafts||n>=3)?{label:drafts?'Put it on the album':'Start an album with it',detail:`${n} recorded songs to choose from`,go:'album'}:null,
        later('Hold on to it','A reminder goes on your plan',{id:`release:${s.id}`,goal:`Release ${quote(s.title)}`,detail:'Recorded and ready.',action:'release',go:`release:${s.id}`,song:s.id})]});
  },
  released(state,id){
    const s=songOf(state,id);if(!s)return null;
    return spec({kind:'released',eyebrow:'Now get it heard',title:`${quote(s.title)} is out`,steps:pipeline(state,s),primary:talk(state)??show(state),others:[talk(state)?show(state):null,later('Plan to check on it','See how it did at the end of the month',{id:`check:${s.id}`,goal:`See how ${quote(s.title)} is doing`,detail:'The numbers are at your desk.',action:null,go:'charts'})]});
  },
  scheduled(state,id){
    const s=songOf(state,id);if(!s)return null;const d=C.dateLabel({startYear:state.startYear,month:s.prep?.month??state.month+1});
    return spec({kind:'scheduled',eyebrow:'The date is set',title:s.title,sub:`Out ${d}`,line:'Until then, every show and interview makes more people wait for it.',steps:pipeline(state,s),primary:talk(state)??show(state),others:[talk(state)?show(state):null]});
  },
  project(state,n){
    const a=state.albums?.[n-1];if(!a)return null;const t=!state.tour||state.tour.status==='done'?Tour.unlocked(state,'album'):false;
    return spec({kind:'project',eyebrow:'Now get it heard',title:`${quote(a.title)} is out`,primary:t?{label:'Plan the album tour',detail:'Free to plan. Every date sells the record.',go:'tour'}:talk(state)??show(state),others:[t?talk(state):null,t||talk(state)?show(state):null]});
  },
  show(state,r){
    const good='SA'.includes(r.grade),mid=r.grade==='B',s=[...state.songs].reverse().find(x=>x.status==='recorded'),n=Plan.next(state);
    return spec({kind:'show',eyebrow:'After the show',title:r.where?r.where[0].toUpperCase()+r.where.slice(1):'Show complete',sub:`Grade ${r.grade}`,stats:[['Crowd',num(r.crowd)],['New fans',`+${num(r.fans)}`],[r.fee<0?'Cost':'Earned',usd(r.fee)]],
      line:good?'They were still singing on the way out.':mid?'A solid night. Most of them will come back.':'A quiet room. Rehearse the set and pick songs they know.',
      primary:n&&n.go!=='end'?{label:n.goal,detail:n.cost,go:n.go,item:n}:null,
      others:[s&&n?.song!==s.id?{label:`Release ${quote(s.title)}`,detail:'While they still remember your name',go:`release:${s.id}`}:null,later('Book another night','It goes on your plan',Plan.SHOW)]});
  },
  session(state,{producer,beat}){
    const p=B.producer(producer);if(!p)return null;const s=[...state.songs].reverse().find(x=>x.status==='written'),b=B.ensure(state).owned.find(x=>x.id===beat),worked=state.songs.some(x=>x.beat?.producer===producer);
    return spec({kind:'session',eyebrow:'Session over',title:`You and ${p.short??p.name}`,sub:b?`You left with ${quote(b.name)}`:null,stats:[['Relationship',`${Math.round(B.relationship(state,producer))}/100`]],
      primary:{label:b?`Write to ${quote(b.name)}`:'Start a song',detail:pay(state,'write'),go:`write:${b?.id??''}`,why:why(state,'write')},
      others:[s&&b?{label:`Record ${quote(s.title)} on it`,detail:pay(state,'record'),go:`record:${s.id}:${b.id}`,why:why(state,'record',s.id)}:null,
        worked?{label:'Start a project together',detail:'A collaborative album in the album studio. Free to plan.',go:`collab:${producer}`}:null]});
  },
  offer(state,id){
    const o=state.labels?.offers?.find(x=>x.id===id);if(!o)return null;const l=L.label(o.label),t=o.terms,left=o.expires-state.month;
    return spec({kind:'offer',eyebrow:'An offer came in',title:l.name,sub:L.DEAL_TYPES[o.type]?.label??null,stats:[['Advance',t.advance?usd(t.advance):'None'],['Royalty',`${t.royalty}%`],['Masters',{label:'They own them',shared:'Shared',artist:'You own them'}[t.masters]??'—']],
      line:left<=1?'It runs out this month.':`It's good for ${left} months. Nobody signs on the first day.`,
      primary:{label:'Review the terms',detail:'Free',go:`offer:${id}`},
      others:[{label:'Have a lawyer read it',detail:'See who can, and what they charge',go:`lawyer:${id}`},{label:'Compare it with your other choices',detail:'Free',go:'compare'}]});
  },
  // Shown only while the plan runs by itself: a resting place with the next thing on it.
  done(state,{title,sub=null}={}){return spec({kind:'done',eyebrow:'Done',title:title??'That\'s that',sub,primary:null});}
};
// The screen after something. With the plan running itself, the plan's next item takes the main button.
export function after(state,kind,ref){
  if(state.ended)return null;
  const x=AFTER[kind]?.(state,ref);if(!x)return null;
  const p=Plan.ensure(state),n=Plan.next(state);
  if(p.auto&&n?.planned){
    const was=x.primary;x.primary={label:n.goal,detail:n.cost,go:n.go,item:n};x.auto=true;
    if(was&&was.go!==n.go)x.others.unshift(was);
  }else if(x.kind==='done')return null;
  x.others=x.others.filter((o,i,all)=>!(o.go&&o.go===x.primary?.go)&&all.findIndex(y=>y.label===o.label)===i).slice(0,3);
  return x;
}
