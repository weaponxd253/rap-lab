// A few beats to start from in the Beat Library: ones you can have today, chosen for the song you're making. Pure.
import * as B from './beats.js';
import * as P from './production.js';
import {PRODUCERS} from './producer-data.js';
export const MAX_PICKS=4;
// {house, picks:[{beat, cost, value, why}], short}: value is the Production part each would give a song of this type.
// short: the cheapest beat you could have if you had the money, when there's nothing you can afford.
export function beatPicks(state,type){
  const house=B.production(state.build,B.house(type,state),type),rows=PRODUCERS.filter(p=>!P.availability(state,p.id)).flatMap(p=>B.library(state,p.id)).filter(b=>!b.sold)
    .map(beat=>({beat,cost:P.quote(state,beat,'nonexclusive').cost,value:B.production(state.build,beat,type)})).sort((a,b)=>b.value-a.value||a.cost-b.cost||(a.beat.id<b.beat.id?-1:1));
  const mine=rows.filter(r=>r.cost<=state.cash&&r.value>house),picks=[],add=(r,why)=>{if(r&&picks.length<MAX_PICKS&&!picks.some(p=>p.beat.id===r.beat.id))picks.push({...r,why});},
    // After the best one, nothing that costs more than it and a quarter of what you have.
    left=()=>mine.filter(r=>r.cost<=Math.max(mine[0].cost,state.cash*.25)&&!picks.some(p=>p.beat.id===r.beat.id));
  const best=mine[0];add(best,'Best fit for you');
  if(best){
    const cheap=Math.min(...mine.map(r=>r.cost));if(cheap<best.cost)add(left().find(r=>r.cost===cheap),'Easiest on your money');
    add(left().find(r=>!picks.some(p=>p.beat.style===r.beat.style)),'A different sound');
    const worked=new Set(B.ensure(state).owned.map(b=>b.producer));add(left().find(r=>!worked.has(r.beat.producer)&&!picks.some(p=>p.beat.producer===r.beat.producer)),'Someone new to work with');
    for(const r of left())add(r,'Also suits you');
  }
  return {house,picks,short:!best?rows.filter(r=>r.cost>state.cash&&r.value>house).sort((a,b)=>a.cost-b.cost)[0]??null:null};
}
