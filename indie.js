// The independent path: Julian Hale as your manager, and the marketing and studio time an independent pays for.
// Pure rules on the career state. docs/career-mode.md section 5 (slice 5) has the plan.
import * as V from './voice.js';
import {addLog,bizSkill,discounted,stature,MANAGER_CUT} from './career.js';

const round=Math.round;

export const MANAGER={id:'julian-hale',name:'Julian Hale',role:'Artist manager',portraits:'assets/execs/julian-hale/portraits.webp',room:'assets/backgrounds/label-meeting.webp'};
// What an independent can spend to push the next release. push: extra new listeners. base: the price at up to 100K fans;
// it grows with you, and Business IQ or Julian takes up to 30% off.
export const CAMPAIGNS={
  street:{label:'Street team',base:5000,push:.04,hype:2,blurb:'Posters, clubs, college radio. A nudge.'},
  playlist:{label:'Playlist push',base:25000,push:.1,hype:4,blurb:'Pitches to curators and paid placements.'},
  full:{label:'Full campaign',base:100000,push:.18,hype:8,blurb:'Billboards, ads, a video. The works.'}
};
const LINES={
  hello:'Julian Hale. I manage independent artists, and I\'ve been watching your numbers. You don\'t need a label. You need someone to run the business so you can make records. I take 15%, I book real rooms, and I get your songs on playlists.',
  again:'Still independent? Good. My offer stands. 15%, bigger rooms, better playlists, cheaper studio time.',
  hired:'Let\'s get to work. First thing: stop booking yourself into the Underground.',
  fired:'Understood. No hard feelings. You know where to find me.',
  label:'You signed with a label. They run the business now, so I\'ll step aside. Call me when you\'re free.',
  imprint:'You know what you are now? A business. Start your own label. Sign people. Own their masters, not just yours.'
};

export function ensure(state){return state.indie??={messages:[],offered:null,declined:null,fired:null,tips:{}};}
function message(state,text,choice=null){const I=ensure(state);I.messages.unshift({month:state.month,text,unread:true,choice});I.messages.length=Math.min(I.messages.length,12);}
export const unread=state=>(state.indie?.messages??[]).filter(m=>m.unread).length;
export function readMessages(state){for(const m of state.indie?.messages??[])m.unread=false;}
// Independent, or on a distribution deal: the business is yours to run.
export const independent=state=>!state.deal||state.deal.type==='distribution';
export const offerOpen=state=>(state.indie?.messages??[]).some(m=>m.choice==='hire'&&!m.answered)&&!state.manager;

// ---------- Julian ----------
// He reaches out once you have a following and no label, and again a year after you say no or let him go.
export function monthly(state){
  const I=ensure(state),m=state.month;
  if(state.manager&&!independent(state)){message(state,LINES.label);addLog(state,'Julian Hale stepped aside: your label runs the business now.','info');state.manager=null;I.fired=m;return;}
  if(!state.manager&&independent(state)&&state.fans>=3000&&!offerOpen(state)){
    const last=Math.max(I.declined??-99,I.fired??-99);
    if(I.offered===null||(m-last>=12&&last>=I.offered)){const first=I.offered===null;I.offered=m;message(state,V.say(state,first?'manager_hello':'manager_again',{speaker:'julian-hale'}),'hire');addLog(state,'Julian Hale, an artist manager, wants to work with you.','info');}
  }
  // His advice: what to spend money on.
  if(state.manager&&!I.tips.campaign&&state.cash>=campaignCost(state,'playlist')*2){I.tips.campaign=true;message(state,'You have money in the bank. Put some behind your next release: a playlist push pays for itself in fans.');}
  if(state.manager&&!I.tips.imprint&&imprintReady(state)){I.tips.imprint=true;message(state,LINES.imprint);}
}
// Whether the player is big enough for their own label (imprint.js checks the details).
const imprintReady=state=>!state.imprint&&state.fans>=250000&&state.respect>=50;
export function hire(state){
  if(state.manager)throw new Error('Julian already works for you.');
  if(!independent(state))throw new Error('Your label runs the business.');
  const m=(state.indie?.messages??[]).find(x=>x.choice==='hire'&&!x.answered);if(m)m.answered='yes';
  state.manager={id:MANAGER.id,since:state.month,earned:0};message(state,LINES.hired);
  addLog(state,`You hired Julian Hale as your manager. He takes ${MANAGER_CUT*100}%.`,'good');
  return state.manager;
}
export function decline(state){
  const I=ensure(state),m=I.messages.find(x=>x.choice==='hire'&&!x.answered);if(m)m.answered='no';
  I.declined=state.month;addLog(state,'You told Julian Hale you\'ll run your own business.','info');
}
export function fire(state){
  if(!state.manager)return;
  const earned=state.manager.earned;state.manager=null;ensure(state).fired=state.month;message(state,LINES.fired);
  addLog(state,`You let Julian Hale go. He earned $${earned.toLocaleString('en-US')} from you.`,'info');
}
// What Julian changes, for the screens.
export function managerCard(state){
  return {...MANAGER,hired:!!state.manager,since:state.manager?.since??null,earned:state.manager?.earned??0,cut:MANAGER_CUT,
    perks:['Books rooms up to 1,200 and fills them 25% better',`Pitches every release ${V.term(state,'pitch')}: +5% new listeners`,'Runs your business like a 85 Business IQ: cheaper studio time and campaigns, better odds when you sign artists'],
    offer:offerOpen(state)};
}

// ---------- campaigns ----------
export const campaignCost=(state,id)=>discounted(state,CAMPAIGNS[id].base*stature(state),500);
export function campaignBlocked(state,id){
  if(!independent(state))return 'Your label handles marketing.';
  if(state.campaign)return 'A campaign is already booked for your next release.';
  const cost=campaignCost(state,id);return state.cash<cost?`Costs $${cost.toLocaleString('en-US')}.`:null;
}
// Paid now, spent on the next release (single or album).
export function buyCampaign(state,id){
  const why=campaignBlocked(state,id);if(why)throw new Error(why);
  const cost=campaignCost(state,id),c=CAMPAIGNS[id];
  state.cash-=cost;state.campaign={id,push:c.push,hype:c.hype,cost,month:state.month};
  addLog(state,`Booked a ${c.label.toLowerCase()} for your next release: $${cost.toLocaleString('en-US')}.`,'info');
  return state.campaign;
}
// Changed your mind before the release: most of it comes back.
export function cancelCampaign(state){
  const c=state.campaign;if(!c)return 0;
  const back=round(c.cost*.8);state.cash+=back;state.campaign=null;
  addLog(state,`Cancelled the campaign. $${back.toLocaleString('en-US')} back.`,'info');return back;
}
export function campaigns(state){
  return Object.entries(CAMPAIGNS).map(([id,c])=>({id,...c,cost:campaignCost(state,id),percent:round(c.push*100),blocked:campaignBlocked(state,id)}));
}
export const businessRating=state=>round(50+50*bizSkill(state));
