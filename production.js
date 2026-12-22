// Phase 9.2 production economy. JSON-only state; no audio generation, DOM or browser storage.
import * as B from './beats.js';
import * as C from './career.js';
import * as Relations from './producer-relations.js';
import {PRODUCERS,producerDefinition,LICENSE_TYPES,licenseType} from './producer-data.js';
import {styleFor} from './audio-catalogue.js';
import {onReleased as rememberReleasedLyrics} from './song-drafts.js';
import * as Music from './music-world.js';
import * as Art from './artistry.js';
export {LICENSE_TYPES};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const player=s=>s.artistId??'player';
export const year=s=>(s.startYear??2026)+Math.floor((s.month??0)/12);
export function ensure(state){
  const p=state.production??={};p.version=1;p.revision??=0;p.rights??=[];p.ownership??={};p.transactions??=[];p.commissions??=[];
  p.producers??={};p.events??={};p.accruals??={};p.settlements??={};p.labelFunding??={};p.nextId??=1;
  if(!p.migrated){for(const beat of state.beats?.owned??[]){
    const kind=licenseType(beat.terms??'lease');const right={id:`legacy:${beat.id}`,beatId:beat.id,producerId:beat.producer,artistId:player(state),kind,
      month:beat.boughtMonth??state.month,maxSongs:1,songs:beat.songId==null?[]:[beat.songId],royaltyRate:0,status:'valid',grandfathered:true};
    p.rights.push(right);if(kind==='exclusive')p.ownership[beat.id]={exclusiveTo:player(state),rightId:right.id,month:right.month};
  }p.migrated=true;}return p;
}
export function producerCareer(state,id){const p=producerDefinition(id);if(!p)return null;const s=ensure(state).producers[id]??={placements:0,hits:0,earned:0,demand:1};
  return {...s,reputation:clamp(p.reputation+s.hits*.7+Math.floor(s.placements/4),0,100),influence:clamp(p.influence+Math.floor(s.placements/5),0,100),
    specialization:Object.entries(s.genres??{}).sort((a,b)=>b[1]-a[1])[0]?.[0]??p.styles[0],stage:p.tier==='underground'&&s.placements>=8?'established':p.tier};}
export function priceFactor(state,id){return clamp((producerCareer(state,id)?.demand??1)*Music.producerDemand(state,producerDefinition(id)??{styles:[]}),.75,1.8);}
export function availability(state,id,{npc=false,fans=0}={}){
  const p=producerDefinition(id);if(!p)return 'Unknown producer.';
  if(year(state)<p.eraFrom)return `Available from ${p.eraFrom}.`;
  if(p.eraTo!=null&&year(state)>p.eraTo)return `Retired after ${p.eraTo}; existing licenses remain valid.`;
  if(npc)return p.tier==='legendary'&&fans<100000?'This artist cannot secure a legendary placement yet.':null;
  const r=p.requirements??{},checks=[];
  if(r.respect)checks.push(state.respect>=r.respect);
  if(r.fans)checks.push(state.fans>=r.fans);
  if(r.deal)checks.push(!!state.deal&&state.deal.type!=='distribution');
  if(r.critic)checks.push(state.songs.some(s=>s.status==='released'&&(s.critic??0)>=r.critic));
  if(r.regional)checks.push(Music.regionalRating(state,p.marketId)>=r.regional);
  if(!checks.length||(r.all?checks.every(Boolean):checks.some(Boolean)))return null;
  return `${p.short} requires ${[r.respect&&`${r.respect} respect`,r.fans&&`${r.fans>=1000?r.fans/1000+'K':r.fans} fans`,r.deal&&'a recording deal',r.critic&&`a ${r.critic}+ reviewed release`,r.regional&&`${r.regional} reputation in ${Music.region(p.marketId)?.name}`].filter(Boolean).join(r.all?' and ':' or ')}.`;
}
export function offer(state,id){return PRODUCERS.flatMap(p=>[...B.library(state,p.id),...B.catalogue(state,p.id)]).find(b=>b.id===id)??null;}
export function quote(state,beat,type='nonexclusive'){
  const kind=licenseType(type),terms=LICENSE_TYPES[kind],p=producerDefinition(beat?.producer);
  if(!terms||!p||!beat)throw new Error('Unknown instrumental or licensing type.');
  const multiplier=kind==='exclusive'?p.exclusive:terms.multiplier;
  const signature=kind==='partnership'&&Relations.unlocks(state,p.id).signature;
  const cost=kind==='exclusive'?beat.exclusive:Math.round(beat.lease*multiplier*(signature?.8:1));
  if(!Number.isFinite(cost)||cost<0)throw new Error('Invalid instrumental price. No transaction can be made.');
  return {kind,label:signature?'Signature producer partnership':terms.label,signature,cost,maxSongs:terms.maxSongs,exclusive:terms.exclusive,royaltyRate:kind==='partnership'?p.pricing.partnershipShare*(signature?.7:1):terms.royalty,
    royaltyBasis:'artist-streaming-receipts',payer:kind==='label'?'label':'artist'};
}
function fundingKey(state){return `${state.deal?.label}:${state.deal?.signed??0}:${state.month}`;}
export function labelBudget(state){const p=ensure(state),limit=state.deal?.productionBudget??4000;return Number.isFinite(limit)?Math.max(0,limit-(p.labelFunding[fundingKey(state)]??0)):0;}
export function purchaseBlocked(state,beat,type='nonexclusive',{commissionId=null,actorId=player(state),npc=false,prepaid=false,fans=0}={}){
  const kind=licenseType(type);if(!LICENSE_TYPES[kind])return 'Unknown license type.';
  if(!beat)return 'That beat is gone.';
  const p=ensure(state),producer=producerDefinition(beat.producer);if(!producer)return 'Unknown producer.';
  const commissioned=commissionId&&p.commissions.find(c=>c.id===commissionId&&c.status==='completed'&&c.beat.id===beat.id);
  const why=commissioned?null:availability(state,beat.producer,{npc,fans:state.rivals?.cast?.[actorId]?.fans??fans});if(why)return why;
  if(beat.eraFrom>year(state)||beat.enabled===false)return 'This instrumental is unavailable in your year.';
  if(beat.acquisitionTypes&&!beat.acquisitionTypes.includes(kind))return 'This license is not offered for the instrumental.';
  if(p.rights.some(r=>r.beatId===beat.id&&r.artistId===actorId&&r.status==='valid')||(!npc&&(state.beats?.owned??[]).some(b=>b.id===beat.id)))return 'Already sold to you; duplicate acquisition blocked.';
  if(p.ownership[beat.id]?.exclusiveTo)return 'Exclusive rights have already been sold. Earlier licenses remain valid.';
  if(kind==='exclusive'&&p.commissions.some(c=>c.beat.id===beat.id&&['pending','completed'].includes(c.status)))return 'Reserved for an outstanding commission.';
  if(npc)return null;
  if(B.relationship(state,producer.id)<(beat.need??0))return `${producer.short} saves this one for people they know (relationship ${beat.need}).`;
  if(kind==='exclusive'&&B.relationship(state,producer.id)<producer.exclusiveRel)return `${producer.short} only sells exclusives to artists they trust (relationship ${producer.exclusiveRel}).`;
  if(kind==='promo'&&!beat.promo)return 'This instrumental is not a free promotional offer.';
  if(kind==='partnership'&&!Relations.unlocks(state,producer.id).partnership)return 'Build trust, chemistry and at least two completed collaborations for a royalty partnership.';
  if(kind==='custom'&&!commissioned)return 'Custom production must be requested and delivered through a commission.';
  if(kind==='label'&&(!state.deal||state.deal.type==='distribution'))return 'A recording-label contract is required for label funding.';
  if(B.unused(state).length>=B.STASH)return `You're sitting on ${B.STASH} beats. Use one first.`;
  const q=quote(state,beat,kind);
  if(kind==='label'&&labelBudget(state)<q.cost)return `The label's remaining production budget is $${labelBudget(state)} this month.`;
  if(kind!=='label'&&!prepaid&&(!Number.isFinite(state.cash)||state.cash<q.cost))return `It costs $${q.cost.toLocaleString('en-US')}.`;
  return commissioned?null:C.blocked(state,'beat');
}
function audit(state,{id,kind,amount,account='artist',...detail}){
  const p=ensure(state);if(p.transactions.some(t=>t.id===id))throw new Error('Duplicate transaction.');
  const entry={id,kind,amount,account,month:state.month,week:C.weekIndex(state),balanceAfter:account==='artist'?state.cash:null,...detail};p.transactions.push(entry);return entry;
}
function publish(state,draft){
  // Preserve references to existing songs, contracts and sessions held by the rest of the game.
  const merge=(old,next)=>{
    if(!next||typeof next!=='object'||!old||typeof old!=='object'||Array.isArray(old)!==Array.isArray(next))return next;
    if(Array.isArray(next)){const byId=new Map(old.filter(x=>x&&typeof x==='object'&&x.id!=null).map(x=>[x.id,x]));
      // Something without an id only takes the place of something else without one, or a move would overwrite its neighbour.
      const values=next.map((x,i)=>merge(x?.id!=null?byId.get(x.id):old[i]?.id==null?old[i]:undefined,x));old.splice(0,old.length,...values);return old;}
    for(const key of Object.keys(old))if(!(key in next))delete old[key];for(const [key,value] of Object.entries(next))old[key]=merge(old[key],value);return old;
  };merge(state,draft);
}
export function atomic(state,operation,{persist}={}){
  const draft=structuredClone(state),result=operation(draft);ensure(draft).revision++;
  if(persist&&persist(draft)!==true)throw new Error('The transaction could not be saved. No money or rights were changed.');
  publish(state,draft);return result;
}
function acquireOnDraft(state,beat,type,options={}){
  const kind=licenseType(type),why=purchaseBlocked(state,beat,kind,options);if(why)throw new Error(why);
  const p=ensure(state),q=quote(state,beat,kind),actor=options.actorId??player(state);
  if(options.expectedPrice!=null&&q.cost!==options.expectedPrice)throw new Error('The quote changed. Review the current price before purchasing.');
  const id=options.transactionId??`license:${actor}:${beat.id}`;
  if(p.transactions.some(t=>t.id===id))throw new Error('Duplicate transaction.');
  if(!options.npc){
    if(!options.commissionId)C.spend(state,'beat');
    if(kind==='label'){p.labelFunding[fundingKey(state)]=(p.labelFunding[fundingKey(state)]??0)+q.cost;state.deal.balance=(state.deal.balance??0)+q.cost;state.deal.productionSpend=(state.deal.productionSpend??0)+q.cost;}
    else if(!options.prepaid)state.cash-=q.cost;
    state.stats.beats=(state.stats.beats??0)+q.cost;
  }
  const right={id:`right:${p.nextId++}`,beatId:beat.id,producerId:beat.producer,artistId:actor,kind,signature:q.signature,month:state.month,status:'valid',
    maxSongs:q.maxSongs,songs:[],royaltyRate:q.royaltyRate,royaltyBasis:q.royaltyBasis,transactionId:id};p.rights.push(right);
  if(q.exclusive)p.ownership[beat.id]={exclusiveTo:actor,rightId:right.id,month:state.month};
  const terms={nonexclusive:'lease',promo:'free'}[kind]??kind;
  const {lease,exclusive,need,sold,locked,...snapshot}=beat;
  const owned={...snapshot,terms,licenseType:kind,rightId:right.id,cost:q.cost,boughtMonth:state.month,songId:null};
  if(!options.npc){B.ensure(state).owned.push(owned);B.ensure(state).bought.push(beat.id);
    const paid=Relations.event(state,beat.producer,'payment',id,`Agreed and paid for ${q.label.toLowerCase()}: ${beat.name}.`);
    if(paid)B.bond(state,beat.producer,kind==='exclusive'?B.REL.exclusive:B.REL.lease);
    if(kind==='partnership')Relations.event(state,beat.producer,'partnership',right.id,'Agreed a producer royalty-sharing partnership.');
    const invite=B.invite(state);if(invite?.producer===beat.producer){invite.status='went';invite.wentWeek=C.weekIndex(state);B.bond(state,beat.producer,B.INVITE.went);}
    C.addLog(state,`Acquired "${beat.name}" from ${producerDefinition(beat.producer).name}: ${q.label}, $${q.cost}${kind==='label'?' funded by the label (recoupable)':options.prepaid?' from commission escrow':''}.`,'info');
  }
  producerCareer(state,beat.producer);ensure(state).producers[beat.producer].earned+=q.cost;
  audit(state,{id,kind:'instrumental-license',amount:options.prepaid?0:-q.cost,account:options.npc?'npc':q.payer,producerId:beat.producer,beatId:beat.id,rightId:right.id,artistId:actor,paid:q.cost,licenseType:kind});
  return {owned,right,quote:q};
}
export function acquire(state,beatId,type='nonexclusive',options={}){
  return atomic(state,draft=>{const beat=offer(draft,beatId);if(!beat)throw new Error('That beat is gone.');return acquireOnDraft(draft,beat,type,options).owned;},options);
}
export function rightsFor(state,beatId,actorId=player(state)){return ensure(state).rights.filter(r=>r.beatId===beatId&&r.artistId===actorId&&r.status==='valid');}
export function grantGift(state,beat){
  const p=ensure(state);if(rightsFor(state,beat.id).length||p.ownership[beat.id])return false;
  const right={id:`gift:${p.nextId++}`,beatId:beat.id,producerId:beat.producer,artistId:player(state),kind:licenseType(beat.terms??'promo'),month:state.month,status:'valid',maxSongs:1,songs:[],royaltyRate:0};
  p.rights.push(right);beat.rightId=right.id;
  audit(state,{id:`gift:${player(state)}:${beat.id}`,kind:'instrumental-gift',amount:0,account:beat.terms==='label'?'label':'producer',producerId:beat.producer,beatId:beat.id,rightId:right.id});return true;
}
export function onUse(state,song,beat){
  const p=ensure(state);let right=rightsFor(state,beat.id)[0];
  if(beat.id!=='house'&&!right){right={id:`gift:${p.nextId++}`,beatId:beat.id,producerId:beat.producer,artistId:player(state),kind:licenseType(beat.terms??'lease'),month:state.month,status:'valid',maxSongs:1,songs:[],royaltyRate:0};p.rights.push(right);}
  if(right&&!right.songs.includes(song.id)){if(right.songs.length>=right.maxSongs)throw new Error('This license has no unused song rights.');right.songs.push(song.id);}
  song.productionRights={beatId:beat.id,rightId:right?.id??'house-free',licenseType:right?.kind??'promo',artistId:player(state)};
  song.producerCredits=[{producerId:beat.producer,name:B.producerName(beat),role:'producer',rightId:right?.id??null,royaltyRate:right?.royaltyRate??0}];
  song.productionBudget={...(song.productionBudget??{}),instrumental:beat.cost??0,paidBy:beat.terms==='label'?'label':'artist'};
  if(producerDefinition(beat.producer)&&beat.id!=='house'&&Relations.event(state,beat.producer,'collaboration',`song:${song.id}`,`Completed the recording of "${song.title}".`))B.bond(state,beat.producer,3);
}
export const songOwnership=song=>({masters:song.masters??'artist',owner:song.owner??song.label??null,usageRights:song.productionRights??null,producerCredits:song.producerCredits??[]});
export function onRelease(state,song,{npc=false}={}){
  const p=ensure(state),id=`${npc?'npc':'artist'}:${song.id??song.title}:${song.releasedMonth??song.month??state.month}`;if(p.events[id])return false;p.events[id]=true;
  if(!npc)rememberReleasedLyrics(state,song);
  for(const credit of song.producerCredits??(song.beat?[{producerId:song.beat.producer}]:[])){
    if(!producerDefinition(credit.producerId))continue;
    producerCareer(state,credit.producerId);const s=p.producers[credit.producerId];s.placements++;if((song.critic??song.quality??0)>=75||song.breakout)s.hits++;
    const genre=song.beat?.genre??song.beat?.style;if(genre){s.genres??={};s.genres[genre]=(s.genres[genre]??0)+1;}
    const actor=npc?(song.by??song.productionRights?.artistId):player(state);
    if(actor){s.artists??={};const artist=s.artists[actor]??={collaborations:0,hits:0,lastMonth:state.month};artist.collaborations++;if((song.critic??song.quality??0)>=75||song.breakout)artist.hits++;artist.lastMonth=state.month;}
    s.demand=clamp(s.demand+.015+(song.breakout?.03:0),.75,1.8);
    Music.producerInnovation(state,producerDefinition(credit.producerId),song);
    if(!npc)Relations.event(state,credit.producerId,song.beat?.id==='house'?'house':'success',id,`Released "${song.title}" with a producer credit.`);
  }
  if(!npc){const collaborations=Object.values(state.industry?.producers??{}).reduce((n,r)=>n+r.collaborations,0);
    if(collaborations>=3&&!p.achievement){p.achievement=true;C.milestone(state,'producer-collaborator',{collaborations});
      for(const credit of song.producerCredits??[])Relations.event(state,credit.producerId,'achievement','collaborator','Built a track record of completed producer collaborations.');}}
  return true;
}
export function trackPlays(state,song,played){if(!song.producerCredits?.some(c=>c.royaltyRate>0))return;const p=ensure(state),a=p.accruals[state.month]??={};a[song.id]=(a[song.id]??0)+played;}
export function settleRoyalties(state,{period=state.month,artistIncome=0,streams=0}={}){
  const p=ensure(state);if(p.settlements[period])return p.settlements[period];
  const receipts=Math.max(0,Math.floor(artistIncome)),accruals=p.accruals[period]??{},due={};
  for(const song of state.songs){const share=streams>0?(accruals[song.id]??0)/streams:0;
    for(const credit of song.producerCredits??[])if(credit.royaltyRate>0)due[credit.producerId]=(due[credit.producerId]??0)+receipts*share*credit.royaltyRate;}
  let total=0;const payments=[];
  for(const [id,raw] of Object.entries(due)){const amount=Math.min(receipts-total,Math.round(raw));if(amount<=0)continue;
    state.cash-=amount;state.stats.earnings-=amount;total+=amount;producerCareer(state,id);p.producers[id].earned+=amount;
    audit(state,{id:`royalty:${period}:${id}`,kind:'producer-royalty',amount:-amount,producerId:id,period,basis:'artist-streaming-receipts'});payments.push({producerId:id,amount});
    Relations.event(state,id,'payment',`royalty:${period}`,`Paid $${amount} in producer royalties.`);
  }
  const statement={period,receipts,total,payments};p.settlements[period]=statement;delete p.accruals[period];
  if(total)C.addLog(state,`Producer royalty statement: $${total} paid from this month's artist streaming receipts.`,'info');return statement;
}
export function requestCommission(state,{producerId,genre,mood='',bpm,budget,weeks=2},options={}){
  return atomic(state,draft=>{
    const why=availability(draft,producerId);if(why)throw new Error(why);
    if(!Relations.unlocks(draft,producerId).custom)throw new Error('Build trust with this producer before requesting custom production.');
    if(!Number.isFinite(bpm)||bpm<30||bpm>300||!Number.isFinite(budget)||budget<1||!Number.isInteger(weeks)||weeks<1||weeks>12)throw new Error('Choose a BPM from 30–300, a positive budget and a delivery time from 1–12 weeks.');
    const p=ensure(draft);if(p.commissions.filter(c=>['pending','completed'].includes(c.status)).length>=3)throw new Error('Finish or cancel an open commission first.');
    const rows=B.library(draft,producerId).filter(b=>b.file&&(b.genre===genre||b.style===styleFor(genre))&&(!mood||b.mood.includes(mood))&&Math.abs(b.bpm-bpm)<=6);
    const candidates=rows.filter(b=>!p.ownership[b.id]&&!rightsFor(draft,b.id).length&&!p.commissions.some(c=>c.beat.id===b.id&&['pending','completed'].includes(c.status)))
      .map(beat=>({beat,cost:quote(draft,beat,'custom').cost})).filter(x=>x.cost<=budget).sort((a,b)=>Math.abs(a.beat.bpm-bpm)-Math.abs(b.beat.bpm-bpm)||b.beat.quality-a.beat.quality);
    if(!candidates.length){const alt=B.library(draft,producerId).filter(b=>b.file).sort((a,b)=>Math.abs(a.bpm-bpm)-Math.abs(b.bpm-bpm))[0];
      throw new Error(`No available audio matches this genre, mood, tempo and budget.${alt?` Alternative to review: ${alt.name}, ${alt.genre}, ${alt.bpm} BPM. Change the brief to request it.`:' This producer has no suitable catalog audio.'}`);}
    const {beat,cost}=candidates[0];if(!Number.isFinite(draft.cash)||draft.cash<cost)throw new Error(`This request needs $${cost} held in refundable escrow.`);
    const blocked=C.blocked(draft,'beat');if(blocked)throw new Error(blocked);C.spend(draft,'beat');draft.cash-=cost;
    const c={id:`commission:${p.nextId++}`,producerId,genre,mood,bpm,budget,weeks,beat:structuredClone(beat),cost,escrow:cost,status:'pending',requestedWeek:C.weekIndex(draft),dueWeek:C.weekIndex(draft)+weeks};p.commissions.push(c);
    audit(draft,{id:`${c.id}:escrow`,kind:'commission-escrow',amount:-cost,producerId,commissionId:c.id,beatId:beat.id});
    C.addLog(draft,`Requested catalog-based production from ${producerDefinition(producerId).name}: ${genre}, ${bpm} BPM${mood?`, ${mood}`:''}. $${cost} in escrow, due in ${weeks} weeks.`,'info');return c;
  },options);
}
export function respondCommission(state,id,response,options={}){
  return atomic(state,draft=>{
    advance(draft);const p=ensure(draft),c=p.commissions.find(x=>x.id===id);if(!c)throw new Error('Unknown commission.');
    if(response==='accepted'){
      if(c.status!=='completed')throw new Error('Only delivered commissions can be accepted.');
      acquireOnDraft(draft,c.beat,'custom',{commissionId:c.id,prepaid:true,transactionId:`${c.id}:accept`});c.status='accepted';c.escrow=0;
    }else if(response==='declined'||response==='canceled'){
      if(!['pending','completed'].includes(c.status)||(response==='declined'&&c.status!=='completed'))throw new Error('This commission cannot be changed again.');
      const refund=c.escrow;draft.cash+=refund;c.escrow=0;c.status=response;
      audit(draft,{id:`${c.id}:refund`,kind:'commission-refund',amount:refund,producerId:c.producerId,commissionId:c.id});
      Relations.event(draft,c.producerId,response==='declined'?'disagreement':'commitment',c.id,response==='declined'?'Declined delivered catalog production.':'Canceled a production commitment.');
    }else throw new Error('Choose accept, decline or cancel.');
    C.addLog(draft,`Commission ${c.id}: ${c.status}.`,'info');return c;
  },options);
}
export function advance(state){const p=ensure(state);careerAchievements(state);for(const c of p.commissions)if(c.status==='pending'&&C.weekIndex(state)>=c.dueWeek){c.status='completed';c.deliveredWeek=C.weekIndex(state);C.addLog(state,`${producerDefinition(c.producerId).name} delivered "${c.beat.name}" for your commission. Review and accept or decline it in the Beat Lab.`,'info');}
  if(p.marketMonth!==state.month){p.marketMonth=state.month;for(const s of Object.values(p.producers))s.demand=1+(s.demand-1)*.92;}
}
export function careerAchievements(state){
  const achieved=[state.fans>=10000&&'10K fans',state.fans>=100000&&'100K fans',state.stats.awards>0&&'an industry award',state.chart?.best===1&&'a number-one record',state.plaques?.length>0&&'a certified record'].filter(Boolean);
  for(const [id,relation] of Object.entries(state.industry?.producers??{}))if(relation.collaborations>0)for(const key of achieved)Relations.event(state,id,'achievement',`career:${key}`,`Celebrated ${key} with a collaborator.`);
}
export function npcRelease(state,song,{artistId,fans=0,preferredGenres=[]}={}){
  const p=ensure(state),key=`npc-production:${song.id}`;if(p.events[key])return;p.events[key]=true;
  const random=B.seeded(key),budget=clamp(150+Math.sqrt(fans)*8,150,20000),choices=PRODUCERS.filter(pr=>!availability(state,pr.id,{npc:true,fans}));
  const candidates=choices.flatMap(pr=>[...B.library(state,pr.id,{npc:true}),...B.catalogue(state,pr.id,{npc:true})])
    .filter(b=>!p.ownership[b.id]&&b.lease<=budget&&!rightsFor(state,b.id,artistId).length);
  if(!candidates.length){song.productionStatus='No available production within this artist’s budget';return;}
  const fit=b=>b.quality+Math.max(0,25-preferredGenres.indexOf(styleFor(b.genre??b.style))*5)*(preferredGenres.includes(styleFor(b.genre??b.style))?1:0);
  const pull=Object.fromEntries(choices.map(pr=>[pr.id,Art.partnerPull(state,artistId,pr.id)])),drawn=b=>fit(b)+pull[b.producer];   // people go back to who they made good records with
  candidates.sort((a,b)=>drawn(b)-drawn(a));const beat=candidates[Math.floor(random()*Math.min(5,candidates.length))];
  const result=acquireOnDraft(state,beat,'nonexclusive',{npc:true,actorId:artistId,fans,transactionId:key});result.right.songs.push(song.id);
  song.beat={id:beat.id,file:beat.file,producer:beat.producer,producerRegion:producerDefinition(beat.producer)?.marketId??Music.region((producerDefinition(beat.producer)?.region??'').split(' · ')[0])?.id,bpm:beat.bpm,genre:beat.genre??beat.style,quality:beat.quality};
  song.productionRights={beatId:beat.id,rightId:result.right.id,licenseType:'nonexclusive',artistId};
  song.productionBudget={instrumental:result.quote.cost,paidBy:artistId};
  song.producerCredits=[{producerId:beat.producer,name:B.producerName(beat),role:'producer',rightId:result.right.id,royaltyRate:0}];
  onRelease(state,song,{npc:true});
}
