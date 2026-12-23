// Public image: how the public, the street, the mainstream and the industry see you, and the controversy you carry.
// Hype, respect, fans and loyalty stay where they are; this sits beside them. docs/career-mode.md section 15F.
// Controversy is a loan: it pays out hype, wears off by itself, gives less each time, and can come due as a backlash.
// Every roll here is seeded from the career and the month, so it never uses the game's dice.
import * as E from './era.js';
import * as V from './voice.js';
import * as Press from './media.js';
import * as Books from './finance.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round1=n=>Math.round(n*10)/10;
export const METRICS={sentiment:'Public sentiment',controversy:'Controversy',mainstream:'Mainstream appeal',street:'Street credibility',industry:'Industry reputation'};
export const DECAY=.8;            // controversy kept each month
export const FATIGUE=.7;          // each repeat of the same kind of moment within a year gives this much of the last
export const BACKLASH=1/250;      // monthly backlash odds per point of controversy
export const APOLOGY_GAP=3;       // months between statements

// Fictional brands. pay: a share of your fans each month, for the length of the deal.
export const BRANDS=[
  {id:'northline',name:'Northline Apparel',kind:'clothing',pay:.012,months:6,from:1980},
  {id:'stride',name:'Stride Athletics',kind:'sneakers',pay:.018,months:6,from:1980},
  {id:'volt',name:'Volt Energy',kind:'an energy drink',pay:.015,months:6,from:1995},
  {id:'pulse-audio',name:'Pulse Audio',kind:'headphones',pay:.02,months:6,from:2006}
];

// ---------- the state ----------
// An older save starts from what's already known: media traits, respect, fans, the deal.
export function ensure(state){
  if(state.image)return state.image;
  const t=state.media?.traits??{},deal=state.deal;
  state.image={
    sentiment:clamp((t.humble??0)*2+(t.authentic??0)*2+(t.entertaining??0)-(t.controversial??0)*3,-50,50),
    controversy:clamp((t.controversial??0)*8,0,100),
    mainstream:clamp(Math.log10(state.fans+10)*10-10+(t.entertaining??0)*2,0,100),
    street:clamp(state.respect*.6+(state.stats?.shows??0)*.5+(state.stats?.battles??0)*2,0,100),
    industry:clamp(35+(t.professional??0)*3+(deal?(deal.satisfaction??60)-60:0)*.3,0,100),
    fatigue:{},history:[],viral:[],brand:null,offers:[],messages:[],lastApology:null,backlashes:0};
  return state.image;
}
const note=(img,month,text,tone)=>{img.history.unshift({month,text,tone});img.history.length=Math.min(img.history.length,20);};
// The same kind of moment gives less each time within a year.
function fatigue(img,kind,month){
  const f=img.fatigue[kind]=(img.fatigue[kind]??[]).filter(m=>month-m<12);
  const k=FATIGUE**f.length;f.push(month);return k;
}
// Change the numbers. d: deltas by metric. Controversy fades with fatigue; sentiment is −50 to +50.
export function shift(state,d,{kind=null,why=null}={}){
  const img=ensure(state),k=kind&&d.controversy>0?fatigue(img,kind,state.month):1;
  for(const [m,n] of Object.entries(d)){
    const v=m==='controversy'?n*k:n;
    img[m]=m==='sentiment'?clamp(img[m]+v,-50,50):clamp(img[m]+v,0,100);
  }
  if(why)note(img,state.month,why,d.sentiment<0||d.controversy>0?'down':'up');
  return k;
}

// ---------- going viral ----------
// A controversial moment rolls to spread. The year decides how far: weeks of radio and magazines that stay mostly local,
// or clips and national headlines within the month.
export function viralChance(state,heat){return clamp(E.rules(state).virality*heat/100*.5,0,.6);}
export function rollViral(state,heat,what,key){
  const r=V.seeded(`viral:${state.artistId??''}:${state.month}:${key}`)(),chance=viralChance(state,heat);
  if(r>=chance)return null;
  const img=ensure(state),era=E.rules(state),local=era.digital<30;
  const fans=Math.round((state.fans*.04+1500)*era.virality*(local?.4:1));
  state.fans+=fans;state.hype=clamp(state.hype+(local?4:8),0,100);
  shift(state,{controversy:10,mainstream:local?1:4});
  img.viral.unshift({month:state.month,what,fans,local});img.viral.length=Math.min(img.viral.length,10);
  note(img,state.month,`${what} ${local?'spread across the city':'went viral'}. +${fans.toLocaleString('en-US')} fans.`,'up');
  Press.event(state,'viral',{what,local});
  // Labels react: Neon District lives for a moment; the purists don't.
  labelsReact(state,{neon:5,sterling:img.sentiment>=0?2:-2,foundation:-3,crown:-3,'dynasty-cash':4,freehold:-2});
  return {fans,local};
}
function labelsReact(state,by){
  for(const [id,n] of Object.entries(by)){const r=state.labels?.rel?.[id];if(r&&r.stage!=='signed')r.interest=clamp(r.interest+n,0,100);}
}

// ---------- public moments ----------
// After an interview: every answer leaves a mark, by the trait it showed.
const TRAIT_SHIFT={controversial:{controversy:7,sentiment:-1,street:1},humble:{sentiment:1.5},authentic:{sentiment:1,street:1.5},
  professional:{industry:1.5},entertaining:{mainstream:1.5,sentiment:.5},outspoken:{controversy:2,street:.5},mysterious:{}};
export function onInterview(state,answers,outlet){
  let heat=0;
  for(const a of answers){
    if(!a.trait||!a.success)continue;
    const d=TRAIT_SHIFT[a.trait]??{};
    heat+=(d.controversy??0)*shift(state,d,{kind:`answer-${a.trait}`});
  }
  if(heat>=5)note(ensure(state),state.month,`Heated words on ${outlet.name}.`,'down');
  return heat>=5?rollViral(state,ensure(state).controversy,`What you said on ${outlet.name}`,`iv:${outlet.id}`):null;
}
export function onWalkout(state,outlet){shift(state,{controversy:8,industry:-4,sentiment:-3},{kind:'walkout',why:`Walked out of ${outlet.name}.`});}
export function onRelease(state,song,rivalName){
  const c=song.critic??50;
  if(song.type==='diss'&&rivalName){
    const k=shift(state,{controversy:10,street:2},{kind:'diss',why:`"${song.title}" went at ${rivalName}.`});
    return rollViral(state,ensure(state).controversy*k,`"${song.title}"`,`diss:${song.id}`);
  }
  if(song.breakout)shift(state,{mainstream:song.type==='commercial'?6:3,sentiment:2},{why:`"${song.title}" broke out.`});
  if(c>=85)shift(state,{street:2,industry:1});
  else if(c<42)shift(state,{sentiment:-2,industry:-1});
  return null;
}
export function onShow(state,grade){
  if(grade==='S'||grade==='A')shift(state,{street:1.5,sentiment:.5});
  else if(grade==='D'||grade==='F')shift(state,{street:-1});
}
export function onBattle(state,won,name){shift(state,won?{street:4,controversy:3}:{street:-2,controversy:2},{kind:'battle',why:won?`Beat ${name} in a battle.`:`Lost a battle to ${name}.`});}
export function onDeal(state,kind,labelId){
  const major=['sterling','neon'].includes(labelId);
  const d={signed:{industry:5,street:major?-3:1,mainstream:major?3:0},declined:{street:3,industry:-2},dropped:{industry:-8,sentiment:-3},bought:{industry:-4,street:1},imprint:{industry:6,street:2}}[kind];
  if(d)shift(state,d);
}
// A published story moves the reader it's written for.
const OUTLET_SHIFT={vinyl:'street',spotlight:'mainstream',national:'mainstream',culturewire:'industry',flashline:'controversy',daily:'mainstream',business:'industry'};
export function onStory(state,story){
  const sign=story.tone==='up'?1:story.tone==='down'?-1:0,metric=OUTLET_SHIFT[story.outlet];
  const d={sentiment:sign};
  if(metric==='controversy')d.controversy=2;else if(sign)d[metric]=1.5*sign;
  shift(state,d);
}

// ---------- the month ----------
// Controversy pays out hype, then rolls for a backlash, then fades. Brands pay, or walk.
export function monthly(state){
  const img=ensure(state),r=V.seeded(`image:${state.artistId??''}:${state.month}`),out={backlash:false,paid:0,offer:null,lost:null};
  for(const s of Press.published(state))if(!s.counted&&s.due>=state.month-1){s.counted=true;onStory(state,s);}
  state.hype=clamp(state.hype+img.controversy/25,0,100);
  if(img.controversy>=15&&r()<img.controversy*BACKLASH){
    out.backlash=true;img.backlashes++;
    const hit=round1(5+img.controversy/10);
    shift(state,{sentiment:-hit,industry:-3,controversy:-15});
    note(img,state.month,'Backlash. The public turned on you.','down');
    if(state.deal&&state.deal.satisfaction!=null){state.deal.satisfaction=clamp(state.deal.satisfaction-6,0,100);(state.deal.history??=[]).unshift({month:state.month,n:-6,why:'The backlash'});}
    labelsReact(state,{sterling:-5,crown:-4,crossline:-3,foundation:-4,neon:-1,'iron-crown':-2,'dynasty-cash':-1,freehold:-3});
    Press.event(state,'backlash',{});
  }
  img.controversy=round1(img.controversy*DECAY);
  img.sentiment=round1(img.sentiment*.98);
  // Brands: one deal at a time, paid monthly; a sour public ends it.
  if(img.brand){
    const b=BRANDS.find(x=>x.id===img.brand.id);
    if(img.sentiment<=-15||img.controversy>=60){out.lost=b.name;note(img,state.month,`${b.name} ended your deal.`,'down');img.brand=null;Press.event(state,'brandLost',{brand:b.name});}
    else{const pay=Math.round(state.fans*b.pay/50)*50,taken=state.deal?.cut?Math.round(pay*state.deal.cut/100):0;if(taken)state.deal.taken=(state.deal.taken??0)+taken;Books.invoice(state,{kind:'endorsement',amount:pay-taken,from:b.name,note:`${b.name} campaign${taken?', after your label\'s cut':''}`,key:`brand:${b.id}:${state.month}`});img.brand.pay=pay-taken;img.brand.earned+=pay;out.paid=pay;
      if(state.month>=img.brand.ends){note(img,state.month,`Your ${b.name} deal ended. Paid ${pay*b.months>0?`$${img.brand.earned.toLocaleString('en-US')}`:'nothing'}.`,'up');img.brand=null;}}
  }else if(!img.offers.length&&brandReady(state)&&r()<.25){
    const year=E.year(state),list=BRANDS.filter(b=>year>=b.from),b=list[Math.floor(r()*list.length)];
    img.offers.push({id:b.id,month:state.month,expires:state.month+2});out.offer=b.name;
    message(img,state.month,`${b.name} here. We make ${b.kind}, and our customers know who you are. We'd like you in our next campaign: six months, paid monthly. Interested?`,b.id);
  }
  img.offers=img.offers.filter(o=>o.expires>=state.month);
  img.last={month:state.month,...out};
  return out;
}
export function brandReady(state){const img=ensure(state);return !img.brand&&state.fans>=25000&&img.mainstream>=35&&img.sentiment>=5&&img.controversy<50;}
function message(img,month,text,brand){img.messages.unshift({month,text,unread:true,brand});img.messages.length=Math.min(img.messages.length,10);}
export function acceptBrand(state,id){
  const img=ensure(state),o=img.offers.find(x=>x.id===id);if(!o)throw new Error('That offer is gone.');
  if(img.brand)throw new Error('You already have a brand deal.');
  const b=BRANDS.find(x=>x.id===id);img.brand={id,since:state.month,ends:state.month+b.months,earned:0};img.offers=[];
  shift(state,{mainstream:4,street:-1},{why:`Signed with ${b.name}.`});
  return b;
}
export function declineBrand(state,id){const img=ensure(state);img.offers=img.offers.filter(x=>x.id!==id);shift(state,{street:1});}

// ---------- saying sorry ----------
export function apologyBlocked(state){
  const img=ensure(state);
  if(img.controversy<15&&img.sentiment>-10)return 'Nothing to apologize for';
  if(img.lastApology!=null&&state.month-img.lastApology<APOLOGY_GAP)return 'You just put out a statement';
  return null;
}
// A statement: brings controversy down and wins some of the public back, at a cost in respect. Less each time.
export function apologize(state,changeRespect){
  const why=apologyBlocked(state);if(why)throw new Error(why);
  const img=ensure(state),k=fatigue(img,'apology',state.month);
  img.controversy=round1(img.controversy*(1-.6*k));
  shift(state,{sentiment:8*k,industry:1});
  changeRespect(state,-3);img.lastApology=state.month;
  note(img,state.month,k<1?'Another statement. Fewer people believed this one.':'You put out a statement. It helped.','up');
  Press.event(state,'apology',{});
  return k;
}

// How the public's mood changes what a release reaches: ±12.5% at the extremes.
export const reception=state=>state.image?1+state.image.sentiment/400:1;
// The numbers and words the interface shows.
export function view(state){
  const img=ensure(state);
  const word=(m,v)=>m==='sentiment'?(v>=20?'Loved':v>=5?'Liked':v>-5?'Mixed':v>-20?'Doubted':'Disliked')
    :m==='controversy'?(v>=60?'Scandal':v>=35?'Hot':v>=15?'Talked about':'Quiet'):(v>=70?'Very high':v>=45?'High':v>=25?'Moderate':'Low');
  return {metrics:Object.entries(METRICS).map(([id,label])=>({id,label,value:Math.round(img[id]),word:word(id,img[id])})),
    history:img.history.slice(0,5),viral:img.viral.slice(0,3),brand:img.brand?{...img.brand,...BRANDS.find(b=>b.id===img.brand.id)}:null,
    offers:img.offers.map(o=>({...o,...BRANDS.find(b=>b.id===o.id)})),apology:apologyBlocked(state),backlashChance:Math.round(Math.min(1,img.controversy>=15?img.controversy*BACKLASH:0)*100)};
}
