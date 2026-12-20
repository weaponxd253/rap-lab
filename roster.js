// Contracts meet beef: who is signed where, labelmates, Bishop, and how deals start and feed rivalries.
// Pure rules on state.rivals and state.deal. docs/career-mode.md section 5 (slice 4) has the plan.
import {addLog,changeRespect} from './career.js';
import {rival,relation,goAt,change,news,history as note,message,level,CAST,DAY_ONE} from './rivals.js';
import {LABELS,label,execOf} from './labels.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
const pick=(list,random)=>list[Math.floor(random()*list.length)];
export const BISHOP='bishop';

// Which labels each rival would sign with, best fit first. King Dre stays independent on principle.
const FITS={saint:['foundation','crossline','freehold'],'rico-v':['sterling','iron-crown'],nyx:['crossline','foundation','freehold'],crash:['neon','sterling','dynasty-cash'],'young-kade':['neon','crossline','dynasty-cash']};
// What a rival says when they get the deal you passed on, or don't get dropped like you did.
const GLOAT={
  saint:'Funny. They wanted someone who writes their own songs.',
  'rico-v':'Some of us were always going to sign there.',
  nyx:'They asked who the best in the city was. Somebody gave them my name.',
  crash:'They passed on {you}? Smart people.',
  'young-kade':'Didn\'t need you after all. Signed my own deal.'
};
// The wrong deal, in a rival's eyes.
const SELLOUT={
  saint:{labels:['sterling','neon'],text:l=>`Signed to ${l}. I hope the jingles pay well.`},
  crash:{labels:['sterling','crown','crossline','foundation'],text:l=>`Congrats on ${l}. Bet you need permission to post now.`}
};
// What Bishop says when you cross him, by how.
const CROSSED={
  rejected:['Most people only tell me no once.','You\'ll learn what that no cost you.'],
  walked:['You walked out of my building. People heard about it before you got to the elevator.'],
  broken:['Nobody walks out on a Concrete Crown contract and keeps their name clean.'],
  dropped:['I gave you every chance. Remember that when people ask.'],
  criticized:['Talk to me like that again and you can talk to me through a lawyer.'],
  competing:['So you want to be me now. Let\'s see who artists call first.']
};

// ---------- state ----------
// Who is signed where. Starts from each label's roster and changes as rivals sign and leave.
export function ensure(state){
  const R=state.rivals;if(!R)return null;
  for(const r of CAST){const c=R.cast[r.id];if(c&&c.label===undefined)c.label=LABELS.find(l=>l.roster.includes(r.id))?.id??null;if(c)c.seenReleases??=c.releases;}
  R.roster??={bishop:null,lastMove:-12};
  return R.roster;
}
export function labelOf(state,id){return state.rivals?.cast[id]?.label??LABELS.find(l=>l.roster.includes(id))?.id??null;}
export function signedTo(state,labelId){
  if(!state.rivals)return label(labelId).roster.slice();
  return CAST.filter(r=>state.rivals.cast[r.id]?.label===labelId).map(r=>r.id);
}
// The rivals on your label right now.
export function labelmates(state){return state.deal?signedTo(state,state.deal.label):[];}

// ---------- Bishop ----------
export const bishopHere=state=>!!state.rivals?.rel[BISHOP];
// He arrives with Concrete Crown's first showcase invite or offer, or the day you sign with him.
export function arrive(state,why='invite'){
  if(!state.rivals||bishopHere(state))return null;
  state.rivals.cast[BISHOP]??={fans:rival(BISHOP).fans,releases:0,label:'crown'};
  const rel=relation(state,BISHOP);rel.mutual=45;rel.seen=false;
  note(state,BISHOP,'them',why==='offer'?'Put an offer on the table. Concrete Crown doesn\'t do that often.':'Wants to see you at Concrete Crown.');
  news(state,'Bishop, the founder of Concrete Crown, has been asking about a new name in the city.');
  addLog(state,'Bishop knows who you are now. Concrete Crown\'s founder is the most powerful man in the city\'s music business.','info');
  return rel;
}
export function bishopStatus(state){return state.rivals?.rel[BISHOP]?.status??null;}
// You crossed him: a no, a walk-out, a broken deal, or words in his office.
export function crossBishop(state,how){
  if(!state.rivals)return null;
  if(!bishopHere(state))arrive(state);
  const rel=state.rivals.rel[BISHOP],was=rel.status;
  rel.status='rival';
  goAt(state,BISHOP,how,pick(CROSSED[how],Math.random),null);
  change(rel,{mutual:-8});
  if(was==='mentor'){news(state,'Bishop and his protégé have fallen out.');addLog(state,'You lost Bishop as a mentor.','bad');}
  return rel;
}
// A powerful enemy makes calls; a mentor opens doors and teaches the business.
function bishopMonth(state,random){
  const rel=state.rivals.rel[BISHOP];if(!rel)return;
  const d=state.deal;
  // Working well together turns him into a mentor.
  if(d?.label==='crown'&&rel.status==='rival'&&rel.intensity<20){
    change(rel,{mutual:clamp((d.satisfaction-60)/8,-3,3)});rel.touched=state.month;
    if(rel.mutual>=75&&d.satisfaction>=70){rel.status='mentor';rel.seen=false;note(state,BISHOP,'them','Took you under his wing.');
      news(state,`Bishop says ${state.build.name.trim()||'his newest artist'} is "the real thing". He doesn't say that.`);addLog(state,'Bishop has taken you under his wing. His advice makes every negotiation easier.','good');}
  }
  if(rel.status==='mentor'){
    rel.touched=state.month;rel.intensity=0;
    // His word carries: labels hear good things.
    for(const l of LABELS){const r=state.labels?.rel[l.id];if(r&&l.id!==d?.label)r.interest=clamp(r.interest+.6,0,100);}
    return;
  }
  if(rel.intensity<30)return;
  // A powerful enemy: he calls the other labels, and the one you're on.
  if(random()<.12+rel.intensity/400){
    const L=state.labels,options=LABELS.filter(l=>l.id!=='crown'&&l.id!==d?.label&&L?.rel[l.id]?.interest>=15);
    if(options.length){
      const l=pick(options,random),r=L.rel[l.id];r.interest=clamp(r.interest-8,0,100);r.cooldown=Math.max(r.cooldown,2);
      news(state,`Word is Bishop has been making calls about ${state.build.name.trim()||'a certain newcomer'}. ${l.short} went quiet.`);
      addLog(state,`Bishop made a call. ${l.short} cooled on you.`,'bad');rel.touched=state.month;
    }else if(d&&d.label!=='crown'&&d.satisfaction!==undefined){
      d.satisfaction=clamp(d.satisfaction-4,0,100);(d.history??=[]).unshift({month:state.month,n:-4,why:'Bishop is in their ear'});
      addLog(state,`Bishop has been talking to ${execOf(state,d.label).name}. It's not helping you.`,'bad');rel.touched=state.month;
    }
  }
}
// How much his mentoring adds to a business check, 0 or 0.1.
export const mentorBonus=state=>bishopStatus(state)==='mentor'?.1:0;

// ---------- signing ----------
// Called when you sign: labelmates meet you, and the wrong deal draws comment.
export function onSign(state,random=Math.random){
  if(!state.rivals)return [];
  ensure(state);
  const d=state.deal,l=label(d.label),said=[];
  if(d.label==='crown'&&!bishopHere(state))arrive(state,'offer');
  if(d.label==='crown'){const rel=state.rivals.rel[BISHOP];if(rel.status==='rival'&&rel.intensity>=30)change(rel,{intensity:-20,mutual:10});}
  for(const id of labelmates(state)){
    const rel=relation(state,id);change(rel,{mutual:8});rel.labelmate=d.label;rel.seen=false;
    note(state,id,'news',`Labelmates at ${l.short} now.`);
    news(state,`${l.short} signed ${state.build.name.trim()||'a new artist'}. ${rival(id).name} has company on the roster.`);
  }
  for(const [id,s] of Object.entries(SELLOUT)){
    if(!s.labels.includes(d.label)||labelOf(state,id)===d.label||state.rivals.rel[id]?.status==='friend')continue;
    if(random()<(id==='saint'?.8:.6)){goAt(state,id,'sellout',s.text(l.short),null);said.push(id);}
  }
  if(state.rivals.rel[DAY_ONE]?.status==='friend')message(state,DAY_ONE,`You signed with ${l.short}?? That's crazy. Proud of you. Don't forget the block.`);
  return said;
}
// You passed on a label, or they walked: a rival may take the spot, and Bishop takes it personally.
export function passedOver(state,labelId,how='rejected',random=Math.random){
  if(!state.rivals)return null;
  ensure(state);
  if(labelId==='crown')crossBishop(state,how);
  if(random()<.35)return signRival(state,labelId,random,true);
  return null;
}
// A free rival signs with a label. gloat: they took a deal you were offered.
function signRival(state,labelId,random,gloat=false){
  const free=CAST.filter(r=>FITS[r.id]?.includes(labelId)&&!state.rivals.cast[r.id].label&&!state.rivals.cast[r.id].imprint&&state.rivals.rel[r.id]?.status!=='friend');
  if(!free.length)return null;
  const r=pick(free,random),c=state.rivals.cast[r.id],l=label(labelId);
  c.label=labelId;c.signed=state.month;
  news(state,`${l.name} signed ${r.name}.`);
  const rel=state.rivals.rel[r.id];
  if(gloat&&GLOAT[r.id]&&(rel||random()<.5)){goAt(state,r.id,'gloat',GLOAT[r.id].replaceAll('{you}',state.build.name.trim()||'that kid'),null);}
  if(state.deal?.label===labelId){const m=relation(state,r.id);m.labelmate=labelId;m.seen=false;note(state,r.id,'news',`Signed to ${l.short}. Labelmates now.`);addLog(state,`${l.short} signed ${r.name}. You have a labelmate.`,'info');}
  return r.id;
}

// ---------- the month ----------
// Release dates, the label's priority, rivals signing and leaving, label-against-label feuds and Bishop.
export function monthly(state,random=Math.random){
  const R=state.rivals;if(!R)return;
  ensure(state);
  const L=state.labels,d=state.deal,m=state.month;
  // Bishop arrives with Concrete Crown's first invite or offer.
  if(!bishopHere(state)&&L&&(L.rel.crown?.invite!==null&&L.rel.crown?.invite!==undefined||L.offers.some(o=>o.label==='crown')))arrive(state,L.offers.some(o=>o.label==='crown')?'offer':'invite');
  // Who released this month.
  const dropped=CAST.filter(r=>{const c=R.cast[r.id];const yes=c.releases>c.seenReleases;c.seenReleases=c.releases;return yes;}).map(r=>r.id);
  if(d)dealMonth(state,dropped,random);
  bishopMonth(state,random);
  feudLabels(state);
  // Rivals sign and leave, now and then.
  if(m-R.roster.lastMove>=4){
    for(const r of CAST){
      const c=R.cast[r.id];if(!FITS[r.id])continue;
      if(!c.label&&!c.imprint&&random()<.012){signRival(state,FITS[r.id][0],random);R.roster.lastMove=m;break;}
      if(c.label&&m-(c.signed??-48)>=36&&random()<.01){
        const l=label(c.label),cut=random()<.4;
        if(state.deal?.label===c.label&&R.rel[r.id])R.rel[r.id].labelmate=null;
        news(state,cut?`${l.short} dropped ${r.name}.`:`${r.name} left ${l.short}.`);c.formerLabel=c.label;c.label=null;R.roster.lastMove=m;
        if(state.deal?.label===l.id)addLog(state,`${r.name} ${cut?'got dropped from':'left'} ${l.short}. One less labelmate.`,'info');
        break;
      }
    }
  }
  kadeDeal(state,random);
}
// On a label: who gets the money, clashing release dates, and how the label sees your beefs.
function dealMonth(state,dropped,random){
  const d=state.deal,l=label(d.label),m=state.month,mates=labelmates(state);
  if(d.satisfaction===undefined)return;
  const sat=(n,why)=>{d.satisfaction=clamp(d.satisfaction+n,0,100);if(Math.abs(n)>=2){(d.history??=[]).unshift({month:m,n:round(n),why});d.history.length=Math.min(d.history.length,12);}};
  // The label's priority goes to whoever sells.
  const before=d.priority??'you';
  let top='you',best=state.fans*(.6+d.satisfaction/100);
  for(const id of mates){const f=state.rivals.cast[id].fans;if(f>best){best=f;top=id;}}
  if((d.priorityLock??-1)>m)top='you';
  d.priority=top;
  if(top!==before){
    if(top==='you')addLog(state,`${l.short} is putting its money behind you now. Your releases get the full push.`,'good');
    else addLog(state,`${l.short} is putting its money behind ${rival(top).name}. Your marketing push is down by a third.`,'bad');
  }
  // Same month as a labelmate: the label has to pick, and the labelmate notices.
  const mine=state.songs.filter(s=>s.status==='released'&&s.releasedMonth===m&&!s.album).length+(state.albums??[]).filter(a=>a.month===m).length;
  for(const id of mates.filter(x=>dropped.includes(x))){
    if(!mine)continue;
    const rel=relation(state,id);change(rel,{intensity:8,mutual:-4});rel.touched=m;rel.seen=false;
    note(state,id,'them',`Dropped the same month as you. ${l.short} had to choose.`);
    sat(-3,`Your release clashed with ${rival(id).name}'s`);
    addLog(state,`You and ${rival(id).name} released the same month. ${l.short} had to split the push.`,'bad');
  }
  // Beef rounds, as the label sees them: never with a labelmate, and beating a rival label's artist is good business.
  for(const [id,rel] of Object.entries(state.rivals.rel)){
    for(const r of (rel.rounds??[]).filter(x=>x.month===m)){
      if(mates.includes(id))sat(-5,`Fighting ${rival(id).name}, your own labelmate`);
      else if(labelOf(state,id))sat(r.winner==='you'?2:-2,r.winner==='you'?`You beat ${label(labelOf(state,id)).short}'s artist`:`${label(labelOf(state,id)).short}'s artist beat you`);
    }
  }
  // Disses aimed at a labelmate.
  for(const s of state.songs.filter(s=>s.type==='diss'&&s.status==='released'&&s.releasedMonth===m&&mates.includes(s.target)))sat(-6,`You dissed ${rival(s.target).name}, a labelmate`);
}
// Feuds between rivals on different labels become label against label, and the labels see whose side you took.
function feudLabels(state){
  const d=state.deal,m=state.month;
  for(const f of (state.rivals.feuds??[]).filter(f=>!f.ending)){
    const la=labelOf(state,f.a),lb=labelOf(state,f.b);
    if(la&&lb&&la!==lb&&!f.labels){
      f.labels=[la,lb];
      news(state,`${rival(f.a).name} versus ${rival(f.b).name} is turning into ${label(la).short} against ${label(lb).short}.`);
      // Signed to one side: the other side's label stops looking at you.
      if(d&&f.labels.includes(d.label)){const other=d.label===la?lb:la,r=state.labels?.rel[other];if(r)r.interest=clamp(r.interest-5,0,100);}
    }
    if(d&&f.sided?.month===m&&d.satisfaction!==undefined){
      const mine=labelOf(state,f.sided.side)===d.label,against=labelOf(state,f.sided.other)===d.label;
      const n=mine?4:against?-8:0;
      if(n){d.satisfaction=clamp(d.satisfaction+n,0,100);(d.history??=[]).unshift({month:m,n,why:mine?'You backed your labelmate':'You sided against your own labelmate'});}
    }
  }
}
// A day one you left behind finds his own way in.
function kadeDeal(state,random){
  const rel=state.rivals.rel[DAY_ONE],c=state.rivals.cast[DAY_ONE];
  if(!rel||rel.status==='friend'||rel.status==='artist'||c.label||c.imprint||c.kadeTried)return;
  if(c.fans>=1500||state.month-rel.since>=18&&random()<.05){
    c.kadeTried=true;
    const id=signRival(state,'neon',random,false);
    if(id===DAY_ONE){message(state,DAY_ONE,GLOAT[DAY_ONE]);goAt(state,DAY_ONE,'gloat',GLOAT[DAY_ONE],null);addLog(state,'Young Kade signed with Neon District. Without you.','bad');}
  }
}

// ---------- for the screens ----------
// The label view of your deal: labelmates, who the label is backing, and Bishop.
export function view(state){
  if(!state.rivals)return {labelmates:[],priority:null,bishop:null};
  ensure(state);
  const d=state.deal;
  return {labelmates:labelmates(state).map(id=>({id,name:rival(id).name,portraits:rival(id).portraits,level:state.rivals.rel[id]?level(state.rivals.rel[id]).label:'No beef',intensity:round(state.rivals.rel[id]?.intensity??0)})),
    priority:d?.priority&&d.priority!=='you'?rival(d.priority).name:null,bishop:bishopStatus(state)};
}
