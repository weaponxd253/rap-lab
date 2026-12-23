// The kinds of record deal and the clauses in them (Phase 10, slice 2). Facts and arithmetic only: no imports, no state
// changes, so any module can ask what a deal allows. labels.js writes offers, contracts.js negotiates them, career.js pays.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),round=Math.round;

// own: you run the business (your manager takes a share, you book your own campaigns).
// studio: who books and pays for recording. top: costs come off the top before the split, instead of out of your part.
// example: the numbers behind the comparison screen, for a project that brings in $1,000,000.
export const DEAL_TYPES={
  independent:{label:'Independent release',art:null,own:true,studio:'own',blurb:'No label. You pay for everything, decide everything and keep almost all of it.',
    pros:['You decide everything','You keep your masters and most of the money'],cons:['Every cost is yours','Nobody pushes the record but you'],example:{share:85,advance:0,cost:100000}},
  distribution:{label:'Distribution deal',art:'distribution',own:true,studio:'own',blurb:'They get your music everywhere. You keep the masters and most of the money, but there\'s no advance to speak of and no marketing.',
    pros:['You keep your masters','A large share of the money'],cons:['Little help from the label','You pay for recording and campaigns'],example:{share:75,advance:0,cost:60000}},
  licensing:{label:'Licensing deal',art:'licensing',studio:'own',blurb:'You record it and own it. The label rents the right to sell it for a few years, then everything comes back to you.',
    pros:['The rights come back when it ends','A better share than a recording deal'],cons:['You pay for recording','What you can put out elsewhere is limited until it ends'],example:{share:50,advance:50000,cost:40000}},
  joint:{label:'Joint venture',art:'joint-venture',studio:'label',top:true,blurb:'You and the label are partners. Shared costs come off the top, then you split what\'s left. You share the decisions and the masters too.',
    pros:['You split the profit','The label\'s money and people'],cons:['You decide together','Costs come off the top before the split'],example:{share:50,advance:100000,cost:0}},
  partnership:{label:'Label partnership',art:'partnership',own:true,studio:'own',halfMarketing:true,blurb:'Your own company, with a bigger one behind it. You keep your masters and pay half of a marketing budget twice a year.',
    pros:['You run your own company','You keep your masters','They pay half of the marketing'],cons:['You pay the other half','Recording and the business side are your job'],example:{share:65,advance:0,cost:80000}},
  single:{label:'Single deal',art:'single',studio:'label',blurb:'One or two singles. Small money, short commitment, and the label pushes the release.',
    pros:['Over quickly','The label pushes the release'],cons:['Small money','No long-term plan for you'],example:{share:20,advance:40000,cost:0}},
  traditional:{label:'Traditional recording deal',art:'traditional',studio:'label',blurb:'An advance, a royalty and albums owed. The label pays for recording and marketing, then recoups it from your share.',
    pros:['Money up front','A major push'],cons:['The label usually owns the masters','A small royalty, and it pays back the advance first'],example:{share:20,advance:200000,cost:0}},
  '360':{label:'360 deal',art:'deal-360',studio:'label',blurb:'A bigger advance and a bigger push. In return they take a cut of everything else: shows and brand deals too.',
    pros:['The biggest advance and push','They have a reason to build your whole career'],cons:['They take part of your shows and brand deals','A small royalty, and they own the masters'],example:{share:20,advance:300000,cost:0}}
};
// From most your own to most the label's. ('360' is a number to JavaScript, so the object's own order puts it first.)
export const ORDER=['independent','distribution','partnership','licensing','joint','single','traditional','360'];
export const FIRST_FOUR=['independent','distribution','traditional','joint'];
export const NOTE='Simplified illustrative game model. Actual contract structures vary.';

// No deal at all counts as running your own business.
export const runsOwn=deal=>!deal||!!DEAL_TYPES[deal.type]?.own;
export const labelStudio=type=>DEAL_TYPES[type]?.studio==='label';
export const costsOffTop=deal=>!!DEAL_TYPES[deal?.type]?.top;

// ---------- the clauses ----------
// Choices run from worst for you to best. does: what each choice means in the game, in one line.
export const CLAUSES=[
  {id:'months',label:'Length',kind:'months',icon:'duration'},
  {id:'approval',label:'Release approval',kind:'choice',icon:'release-approval',options:['label','consult','artist'],names:{label:'Theirs',consult:'Shared',artist:'Yours'},
    does:{label:'They can hold a record back until it\'s changed.',consult:'They can argue about a record or its date, but not stop it.',artist:'You choose what comes out and when. Nobody moves your date.'}},
  {id:'recoup',label:'You pay back',kind:'choice',icon:'recoupable',options:['all','recording','advance'],names:{all:'Everything',recording:'Recording',advance:'Advance only'},
    does:{all:'The advance, recording and, twice a year, half of a marketing budget get paid back first.',recording:'The advance and recording costs come out of your share first. Marketing is on them.',advance:'Only the advance comes out of your share.'}},
  {id:'exclusive',label:'Exclusivity',kind:'choice',icon:'exclusivity',options:['full','side'],names:{full:'Everything',side:'Side projects'},
    does:{full:'Everything you put out belongs to this deal.',side:'You can start your own label, and you keep the masters of mixtapes and EPs.'}},
  {id:'renew',label:'Renewal',kind:'choice',icon:'renewal',options:['label','mutual','artist'],names:{label:'Their option',mutual:'Both agree',artist:'Your option'},
    does:{label:'If you still owe them at the end, they can keep you another 12 months.',mutual:'It only goes on if you both want it.',artist:'If you want to stay, you name it: they have to offer a better rate.'}},
  {id:'exit',label:'Way out',kind:'choice',icon:'termination',options:['costly','standard','fair'],names:{costly:'Expensive',standard:'Standard',fair:'Fair'},
    does:{costly:'Leaving early costs what you owe plus half of the advance paid so far.',standard:'Leaving early costs what you owe plus a quarter of the advance paid so far.',fair:'Leaving early costs only what you owe, and nothing if they\'re caught paying you short.'}},
  {id:'after',label:'After the deal',kind:'choice',icon:'reversion',options:['theirs','standard','early'],names:{theirs:'They keep it',standard:'Ten years',early:'Five years'},
    does:{theirs:'They keep their masters for good. You can record the songs again after five years.',standard:'Their masters come back to you ten years after the deal. You can record the songs again after three.',early:'Their masters come back to you five years after the deal. You can record the songs again after one.'}}
];
// Who gets the masters back only matters if they have them.
export const matters=(id,masters)=>id!=='after'||masters!=='artist';
export const clauseOf=id=>CLAUSES.find(c=>c.id===id);
// What a deal says about a clause. Deals and offers from before these clauses existed read the way they always worked.
export function clause(deal,id){
  if(!deal)return null;if(deal[id]!=null)return deal[id];
  return {approval:deal.control==='low'?'label':'consult',recoup:'recording',exclusive:runsOwn(deal)?'side':'full',renew:'mutual',exit:'standard',after:'standard'}[id]??null;
}
export const canHold=deal=>clause(deal,'approval')==='label';
// An advance on albums comes in parts: half now, the rest split across the albums still to deliver. Nobody gets paid in
// full for records that never come. from: the first of those albums.
export function advanceParts(total,unit,n,from=1){
  if(unit!=='album'||!total)return {now:total,later:[]};
  const now=round(total/2/500)*500,rest=total-now,each=Math.floor(rest/n/500)*500;
  return {now,later:Array.from({length:n},(_,i)=>({album:from+i,amount:i===n-1?rest-each*(n-1):each})).filter(x=>x.amount>0)};
}
export const advanceLeft=deal=>(deal?.later??[]).reduce((n,x)=>n+x.amount,0);
export const SHORT_PAID=250;
// What it costs to leave early. A fair clause lets you walk if they've been paying you short.
export function exitCost(deal){
  if(!deal)return 0;const exit=clause(deal,'exit');if(exit==='fair'&&(deal.owed??0)>=SHORT_PAID)return 0;
  return deal.balance+(deal.pot??0)+round((deal.advance-advanceLeft(deal))*{costly:.5,standard:.25,fair:0}[exit]/1000)*1000;
}

export const CAMPAIGN_MONTHS=6;   // how often a shared or recoupable marketing budget is charged

// ---------- comparing deals ----------
// The user-facing example: your share of what the project brings in, or the advance if that's more, less what you paid yourself.
export function proceeds({share,advance,cost},revenue){return round(Math.max(advance,revenue*share/100)-cost);}
export function examples(revenue=1e6,ids=ORDER){return ids.map(id=>({id,label:DEAL_TYPES[id].label,art:DEAL_TYPES[id].art,...DEAL_TYPES[id].example,proceeds:proceeds(DEAL_TYPES[id].example,revenue)}));}
// What a real offer would pay you if the whole deal brought in this much, by the same rules career.js pays by.
// size: how big the project is expected to be, which sets what you'd spend on it yourself. marketing: what the label spends.
export function offerProceeds(type,t,revenue,size=revenue){
  const T=DEAL_TYPES[type],n=t.commit?.n??1,spend=Math.ceil((t.months??12)/CAMPAIGN_MONTHS)*(t.marketing??0),back=clause({type,...t},'recoup');
  const own=round(size*T.example.cost/1e6)+(T.halfMarketing?round(spend/2):0);
  const recording=T.studio==='label'&&back!=='advance'?n*(t.commit?.unit==='single'?2500:25000):0,shared=recording+(back==='all'?spend/2:0);
  const base=T.top?Math.max(0,revenue-shared):revenue,share=base*t.royalty/100,due=T.top?t.advance:t.advance+shared;
  return {proceeds:round(t.advance+Math.max(0,share-due)-own),own,recouped:share>=due,cost:own};
}
// The point where the second deal starts paying you more than the first, if there is one inside the range.
export function crossover(a,b,lo=1e4,hi=2e7){
  const d=r=>b(r)-a(r);if(d(lo)>=0||d(hi)<=0)return null;
  for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(d(mid)>0)hi=mid;else lo=mid;}return hi;
}
// A slider from lo to hi in even steps by ratio, so $100K to $200K takes as long as $1M to $2M.
const tidy=n=>{const s=10**Math.max(0,Math.floor(Math.log10(Math.max(1,n)))-1);return round(n/s)*s;};
export const stepRevenue=(n,lo=5e4,hi=5e6)=>tidy(lo*(hi/lo)**(clamp(n,0,100)/100));
export const revenueStep=(r,lo=5e4,hi=5e6)=>round(100*Math.log(clamp(r,lo,hi)/lo)/Math.log(hi/lo));
