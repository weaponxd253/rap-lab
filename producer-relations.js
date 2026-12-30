import * as Ind from './industry.js';
import {producerDefinition} from './producer-data.js';
const clamp=n=>Math.max(0,Math.min(100,n));
const EFFECTS={payment:{trust:2,business:5},collaboration:{respect:3,chemistry:7,loyalty:2},success:{respect:4,chemistry:4,loyalty:3},
  commitment:{trust:-4,loyalty:-2,business:-4},disagreement:{respect:-1,chemistry:-4,business:-2},achievement:{respect:3,loyalty:2},partnership:{trust:3,loyalty:5,chemistry:3},
  generous:{trust:4,chemistry:3,loyalty:3},
  // Creative chemistry: what happens in the room, not on the invoice.
  house:{respect:4,loyalty:3},suggestion:{respect:2,chemistry:4},compatible:{chemistry:2},experiment:{respect:2,chemistry:4},compromise:{chemistry:2,trust:1},synergy:{chemistry:5,loyalty:2},milestone:{trust:2,chemistry:3,loyalty:3},
  apology:{chemistry:3},
  ambition:{respect:-1,chemistry:-4},friction:{chemistry:-3}};
// The first steps come easily. Past 60, every point is harder won, so a great partnership takes years.
const gain=(now,n)=>n>0&&now>60?n*Math.max(.2,(100-now)/40):n;
export function ensure(state,id){
  const industry=Ind.ensure(state);industry.producers??={};
  return industry.producers[id]??={chemistry:35,business:50,history:[],seen:{},collaborations:0};
}
export function relationship(state,id){const s=ensure(state,id),r=Ind.rel(state,id)??{trust:0,respect:0,loyalty:0};return {...r,chemistry:s.chemistry,business:s.business,collaborations:s.collaborations,history:[...s.history]};}
export function event(state,id,kind,key,note){
  if(!producerDefinition(id)||!EFFECTS[kind])return false;
  const s=ensure(state,id),eventId=`${kind}:${key}`;if(s.seen[eventId])return false;
  // Transactions alone can improve a relationship only once per producer per month.
  if(kind==='payment'&&s.lastPaymentMonth===state.month)return false;
  s.seen[eventId]=true;if(kind==='payment')s.lastPaymentMonth=state.month;
  const e=EFFECTS[kind];s.chemistry=Math.round(clamp(s.chemistry+gain(s.chemistry,e.chemistry??0))*10)/10;s.business=clamp(s.business+(e.business??0));
  if(kind==='collaboration'){s.collaborations++;s.firstMonth??=state.month;}
  Ind.change(state,id,{trust:e.trust??0,respect:e.respect??0,loyalty:e.loyalty??0},note??`Producer collaboration: ${kind}.`);
  s.history.unshift({id:eventId,kind,month:state.month,note:note??kind});s.history.length=Math.min(50,s.history.length);return true;
}
export function unlocks(state,id){const r=relationship(state,id);return {discount:r.trust>=40&&r.business>=50,
  custom:r.trust>=30&&r.chemistry>=35,partnership:r.trust>=55&&r.chemistry>=55&&r.collaborations>=2,
  signature:r.trust>=70&&r.chemistry>=70&&r.loyalty>=25&&r.collaborations>=4};}
