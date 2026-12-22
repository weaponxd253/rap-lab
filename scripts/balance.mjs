// Seven ways to have a career, played for twenty years by the game's own rules (docs/balance.md).
//   npm run balance                    12 careers of each, side by side on every core
//   RUNS=40 npm run balance            more careers, steadier numbers
//   ONLY=legend,diss npm run balance   some of them
//   EFFORT=.4 npm run balance         a casual player: fewer songs, fewer shows, one kind of promotion
//   DETAIL=1                           what each one did
// Nobody gets free money, free actions or a lucky roll. The policies are plain: a sensible player with a plan, not a perfect one.
import {fork} from 'child_process';import {fileURLToPath} from 'url';import os from 'os';
import * as C from '../career.js';
import * as W from '../world.js';
import * as B from '../beats.js';
import * as R from '../rivals.js';
import * as L from '../labels.js';
import * as K from '../contracts.js';
import * as Live from '../live.js';
import * as Sh from '../show.js';
import * as Book from '../booking.js';
import * as Camp from '../campaigns.js';
import * as Music from '../music-world.js';
import * as Art from '../artistry.js';
import {ATTRIBUTES,PRESETS} from '../model.js';
import {installCatalogue} from '../audio-catalogue.js';
import fs from 'fs';
installCatalogue(JSON.parse(fs.readFileSync(new URL('../assets/audio/metadata/instrumentals.json',import.meta.url))));   // the beats the marketplace really sells
const preset=id=>PRESETS.find(p=>p.id===id).picks;
// types: what they write, in rotation. rate: finished songs a month they aim for. shows: gigs a month.
export const ARCHETYPES={
  legend:{label:'Underground lyrical legend',ambition:'underground',picks:preset('pen'),types:['lyrical','lyrical','storytelling'],directions:['lyrical-showcase','timeless-classic','personal-statement'],rate:1.5,shows:1,channels:['magazine','blog','street'],project:'studio',every:18},
  superstar:{label:'Mainstream superstar',ambition:'superstar',picks:preset('artistry'),types:['commercial','commercial','lyrical'],directions:['commercial-hit','party-anthem','personal-statement'],rate:2,shows:1.5,channels:['radio','social','viral'],project:'studio',every:16,signs:true},
  regional:{label:'Independent regional icon',ambition:'mogul',picks:preset('industry'),types:['commercial','storytelling'],directions:['hometown-anthem','street-record','community-message'],rate:1.5,shows:3.5,channels:['street','radio'],project:'mixtape',every:14},
  innovator:{label:'Experimental innovator',ambition:'goat',picks:{lyricism:1,flow:0,wordplay:0,storytelling:1,delivery:1,technical:1,hitmaking:0,creativity:3,freestyle:0,stage:1,business:0,versatility:3},types:['experimental','experimental','lyrical'],directions:['experimental-record','experimental-record','personal-statement'],rate:1.5,shows:1.5,channels:['blog','magazine'],project:'concept',every:16},
  melodic:{label:'Melodic hitmaker',ambition:'balanced',picks:{lyricism:0,flow:2,wordplay:0,storytelling:1,delivery:2,technical:0,hitmaking:3,creativity:1,freestyle:0,stage:1,business:0,versatility:2},types:['commercial','storytelling','commercial'],directions:['love-song','love-song','commercial-hit'],rate:2,shows:1.5,channels:['social','radio'],project:'ep',every:8,styles:['melodic','soul','pop']},
  diss:{label:'Controversial diss specialist',ambition:'balanced',picks:{lyricism:2,flow:1,wordplay:3,storytelling:0,delivery:2,technical:1,hitmaking:0,creativity:0,freestyle:2,stage:0,business:0,versatility:0},types:['lyrical','commercial'],directions:['street-record','commercial-hit'],rate:1.5,shows:1.5,channels:['street','social','blog'],project:'mixtape',every:16,diss:4},
  veteran:{label:'Veteran who reinvents',ambition:'goat',picks:preset('all-rounder'),types:['lyrical','commercial'],directions:['street-record','commercial-hit'],rate:1.5,shows:1.5,channels:['magazine','social','radio'],project:'studio',every:18,
    turns:[{types:['storytelling','lyrical'],directions:['personal-statement','timeless-classic'],styles:['soul','boombap']},{types:['experimental','lyrical'],directions:['experimental-record','lyrical-showcase'],styles:['experimental','electro']},{types:['commercial','storytelling'],directions:['love-song','hometown-anthem'],styles:['melodic','soul']}]}
};
for(const a of Object.values(ARCHETYPES)){const cost=ATTRIBUTES.reduce((n,x)=>n+x.options[a.picks[x.id]].cost,0);if(cost>36)throw new Error(`${a.label} spends ${cost} of 36 points`);}
// A purchase copies the career so it can be undone. Twenty years of songs don't take part, so they step aside: a purchase only reads the best review.
export function buyLight(s,id){
  const {songs,songwriting}=s,theirs=s.rivals?.songs;if(theirs)s.rivals.songs=[];s.songs=[...songs].filter(x=>x.status==='released').sort((a,b)=>(b.critic??0)-(a.critic??0)).slice(0,1);s.songwriting={drafts:[],favorites:[]};
  try{return B.buy(s,id);}finally{s.songs=songs;s.songwriting=songwriting;if(theirs)s.rivals.songs=theirs;}
}
export function play(id,run,{years=20,effort=1}={}){
  const full=ARCHETYPES[id],a={...full,rate:full.rate*effort,shows:full.shows*effort,every:full.every/effort,channels:effort<1?full.channels.slice(0,1):full.channels},r=B.seeded(`balance:${id}:${run}`),start=[1988,1996,2004,2012,2020,2024][run%6],home=['New York','Atlanta','Houston','Los Angeles','Chicago','Memphis'][(run*5)%6];
  const s=C.startCareer({name:'Test Artist',picks:{...a.picks},scene:home,era:'2020s'},{ambition:a.ambition,artistId:`balance-${id}-${run}`,startYear:start});R.ensure(s);L.ensure(s);
  const did={write:0,record:0,release:0,shows:0,projects:0,diss:0,rests:0,campaigns:0,deals:0,turns:0,beats:0};let n=0,style=a,lastProject=0,lowest=s.cash;
  const attempt=(what,f)=>{try{const out=f();if(did[what]!=null)did[what]++;return out??true;}catch(e){if(!/action|energy|Costs|cash|\$|recover|month|week|record|release|studio|battle|offer|room/i.test(e.message))throw e;return null;}};
  const can=x=>!C.blocked(s,x);
  const gig=()=>{const booked=Book.tonightBooking(s);
    // Quick play, as the game itself does it: the set if there is one, a freestyle if not.
    if(booked)attempt('shows',()=>{Book.start(s);const res=result();const fin=C.finishShow(s,res,r,Book.terms(s,res,r)??null);R.afterShow(s,fin.crowd);Book.afterShow(s,res,fin,r);});
    else attempt('shows',()=>{C.startShow(s);const fin=C.finishShow(s,result(),r);R.afterShow(s,fin.crowd);});};
  const result=()=>Live.setSongs(s).length?Sh.simulateShow(s,`${id}${run}${s.month}${s.week}`).result:C.simulatedFreestyle(s.build,.8);
  while(s.month<years*12&&!s.ended){
    const week=C.weekOf(s),due=k=>(s.month*4+week)*k/4;
    if(a.turns&&s.month>=48&&s.month%60===48&&week===0){const t=a.turns[did.turns%a.turns.length];for(const g of Music.trends(s).map(x=>x.id)){const mode=['personal','underground','commercial','earlier','emerging'].find(m=>!Music.reinventionBlocked(s,{mode:m,genre:g}));if(mode){if(attempt('turns',()=>C.reinvent(s,{mode,genre:g}))){style={...a,...t};break;}}}}
    // A deal, if that's the plan and one is on the table.
    if(a.signs&&!s.deal)for(const o of [...(s.labels?.offers??[])]){if(attempt('deals',()=>{K.open(s,o.id??o.label,r);K.sign(s,o.id??o.label,r);}))break;}
    for(const o of Book.openOffers(s))if(o.kind==='headline'?Book.expectedDoor(o)>o.hire*.1:o.kind!=='private'||s.cash<2000)attempt('x',()=>Book.accept(s,o.id));
    for(const g of C.GEAR)if(s.cash>g.cost*4&&!C.gearBlocked(s,g.id))C.buyGear(s,g.id);
    for(let k=0;k<14&&s.actionsLeft>0;k++){
      const before=s.actionsLeft,ready=s.songs.filter(x=>x.status==='recorded'),written=s.songs.filter(x=>x.status==='written');
      if(Art.Studio.pending(s)){const c=Art.Studio.pending(s).choices;attempt('x',()=>Art.Studio.choose(s,c[Math.floor(r()*c.length)].id));}
      if(Book.tonightBooking(s)&&s.energy>=30&&can('perform')){gig();if(s.actionsLeft<before)continue;}
      if(s.energy<30){if(!attempt('rests',()=>C.rest(s)))break;continue;}
      const broke=s.cash<500;
      if((did.shows<due(a.shows)||broke)&&can('perform')){gig();if(s.actionsLeft<before)continue;}
      // A project when there is enough for one: the best of a few running orders, as a player would try.
      if(s.month-lastProject>=a.every&&ready.length>=(a.project==='ep'?4:8)&&can('release')){
        const ok=attempt('projects',()=>{promote();const p=Art.Album.create(s,{type:a.project,title:`Project ${did.projects+1}`});for(const x of [...ready].sort((x,y)=>y.quality-x.quality).slice(0,a.project==='ep'?5:9))Art.Album.addSong(s,p.id,x.id);
          const live=Art.Album.project(s,p.id);let best=null;for(let t=0;t<12;t++){const v=Art.Album.evaluate(s,live).score;if(!best||v>best.v)best={v,items:[...live.items]};live.items=[...best.items].sort(()=>r()-.5);}live.items=best.items;C.releaseProject(s,p.id,r);});
        lastProject=s.month;if(ok)continue;}
      if(ready.length&&did.release<due(a.rate*.55)&&can('release')){const x=[...ready].sort((x,y)=>y.quality-x.quality)[0];promote();
        if(attempt('release',()=>x.type==='diss'?R.releaseDiss(s,x.id,r):C.release(s,x.id,r))){if(x.quality>=55)attempt('x',()=>Live.addToSet(s,x.id));continue;}}
      if(written.length&&can('record')){const x=written[0];if(!B.unused(s).length&&s.cash>1500){const wish=style.styles,all=B.PRODUCERS.flatMap(p=>B.library(s,p.id)).filter(b=>b.lease<s.cash*.15&&!B.buyBlocked(s,b,'lease'));const pick=(wish?all.filter(b=>wish.includes(b.style)):[])[0]??all.sort((p,q)=>q.quality-p.quality)[0];if(pick)attempt('beats',()=>buyLight(s,pick.id));}
        const room=['elite','pro','local','home'].find(q=>!C.roomBlocked(s,x.id,q)&&C.roomCost(s,q)<=Math.max(80,s.cash*.12))??'home';if(attempt('record',()=>C.record(s,x.id,r,{beat:B.bestFor(s,x).id,room:C.rooms(s).includes(room)?room:null})))continue;}
      if(a.diss&&did.diss<due(1/a.diss)&&s.month>5&&can('write')){const t=R.suggestedTarget(s);if(t&&attempt('diss',()=>R.writeDiss(s,t,'lyrical',r)))continue;}
      if(did.write<due(a.rate*1.25)&&can('write')){const i=n++;if(attempt('write',()=>C.write(s,style.types[i%style.types.length],r,{direction:style.directions[i%style.directions.length]})))continue;}
      if(s.energy<75){if(attempt('rests',()=>C.rest(s)))continue;}
      break;
    }
    function promote(){if(!Camp.independent(s)||s.campaign)return;const open=a.channels.filter(c=>Camp.open(s,c)),pick=open.length?open:Camp.available(s).slice(0,1);for(const level of ['heavy','standard','light'])if(Camp.LEVELS[level]&&Camp.cost(s,pick,level)<s.cash*.2&&!Camp.blocked(s,pick,level)){attempt('campaigns',()=>Camp.book(s,pick,level));return;}
      if(!Camp.blocked(s,pick.slice(0,1),'standard')&&Camp.cost(s,pick.slice(0,1))<s.cash*.25)attempt('campaigns',()=>Camp.book(s,pick.slice(0,1)));}
    W.endWeek(s,r);lowest=Math.min(lowest,s.cash);
  }
  const l=C.legacy(s),id2=Art.identity(s),shelf=Art.overview(s).shelf;
  const score=w=>Math.round(Object.entries(w).reduce((q,[k,v])=>q+v*l.pillars[k],0));
  return {id,run,start,ended:s.ended,years:+(s.month/12).toFixed(1),own:score(C.AMBITIONS[a.ambition].weights),balanced:score(C.AMBITIONS.balanced.weights),...l.pillars,fans:s.fans,peak:s.stats.peakFans,money:s.stats.earnings,loyalty:Math.round(s.loyalty),out:s.songs.filter(x=>x.status==='released').length,critic:Math.round(s.songs.filter(x=>x.critic!=null).reduce((q,x,_,z)=>q+x.critic/z.length,0)),
    hits:s.stats.breakouts,sound:id2.name,strength:id2.strength,eras:id2.eras.length,classics:shelf.filter(x=>Art.Legacy.loved(x.status)).length,lowest,did,plaques:(s.plaques??[]).length};
}
const mid=(list,k)=>{const v=list.map(x=>x[k]).sort((a,b)=>a-b);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2:0;};
export function summary(rows){
  return Object.fromEntries(Object.keys(ARCHETYPES).filter(id=>rows.some(r=>r.id===id)).map(id=>{const x=rows.filter(r=>r.id===id);return [id,{label:ARCHETYPES[id].label,survive:x.filter(r=>!r.ended).length/x.length,low:Math.min(...x.map(r=>r.own)),...Object.fromEntries(['own','balanced','reach','respect','wealth','longevity','peak','money','out','critic','hits','strength','eras','classics','plaques','loyalty'].map(k=>[k,mid(x,k)]))}];}));
}
// What "balanced" means here. Different careers should win at different things; none should win at everything, and all should be worth playing.
export function verdict(sum){
  const all=Object.values(sum),problems=[],P=['reach','respect','wealth','longevity'];
  for(const x of all){if(x.survive<.85)problems.push(`${x.label}: only ${Math.round(x.survive*100)}% finish`);if(x.own<55)problems.push(`${x.label}: ${x.own} on its own terms, under Certified star (55)`);}
  // Who is alone at the top of each pillar. A tie leads nobody.
  const tops=P.map(k=>{const best=Math.max(...all.map(x=>x[k])),at=all.filter(x=>x[k]===best);return at.length===1?at[0].label:null;});for(const x of all)if(tops.filter(t=>t===x.label).length>2)problems.push(`${x.label} leads ${tops.filter(t=>t===x.label).length} of the 4 pillars`);
  const own=all.map(x=>x.own),bal=all.map(x=>x.balanced);if(Math.max(...own)-Math.min(...own)>15)problems.push(`own-terms scores are ${Math.max(...own)-Math.min(...own)} apart (15 allowed)`);
  if(Math.max(...bal)-Math.min(...bal)>15)problems.push(`all-round scores are ${Math.max(...bal)-Math.min(...bal)} apart (15 allowed)`);
  // The same score from the same career isn't balance. Where they end up should look different.
  if(all.length>=5)for(const [k,times,what]of [['peak',4,'peak fans'],['money',2,'earnings']]){const v=all.map(x=>x[k]);if(Math.max(...v)<times*Math.min(...v))problems.push(`${what} are too alike (${times}× apart expected)`);}
  if(all.length>=5&&Math.max(...all.map(x=>x.respect))-Math.min(...all.map(x=>x.respect))<8)problems.push('respect is too alike');
  return problems;
}
const self=fileURLToPath(import.meta.url);
if(process.argv[2]==='worker'){for(const [id,run]of JSON.parse(process.argv[3]))process.send(play(id,run,{years:Number(process.env.YEARS??20),effort:Number(process.env.EFFORT??1)}));process.disconnect();}
else if(process.argv[1]===self){
  const runs=Number(process.env.RUNS??12),only=process.env.ONLY?.split(','),jobs=Object.keys(ARCHETYPES).filter(id=>!only||only.includes(id)).flatMap(id=>Array.from({length:runs},(_,i)=>[id,i])),cores=Math.max(1,Math.min(os.availableParallelism(),jobs.length)),rows=[];
  await Promise.all(Array.from({length:cores},(_,c)=>new Promise((ok,no)=>{const p=fork(self,['worker',JSON.stringify(jobs.filter((_,i)=>i%cores===c))]);p.on('message',m=>rows.push(m));p.on('exit',code=>code?no(new Error(`worker ${c} failed`)):ok());})));
  const sum=summary(rows),cell=(v,w)=>String(v).padStart(w),big=v=>v>=1e6?`${(v/1e6).toFixed(1)}M`:v>=1e3?`${Math.round(v/1e3)}K`:String(Math.round(v));
  console.log(`${'median of '+runs+' careers'.padEnd(10)}`.padEnd(32)+['alive','own','worst','all','reach','resp','wealth','long','peak','earned','out','crit','hits','sound','eras','classic','plaque','loyal'].map(x=>cell(x,8)).join(''));
  for(const x of Object.values(sum))console.log(x.label.padEnd(32)+[`${Math.round(x.survive*100)}%`,x.own,x.low,x.balanced,x.reach,x.respect,x.wealth,x.longevity,big(x.peak),`$${big(x.money)}`,x.out,x.critic,x.hits,x.strength,x.eras,x.classics,x.plaques,x.loyalty].map(v=>cell(v,8)).join(''));
  if(process.env.DETAIL)for(const x of rows.sort((a,b)=>a.id.localeCompare(b.id)||a.run-b.run))console.log(x.id,x.start,x.ended??'',x.years,'own',x.own,'fans',big(x.fans),'low',x.lowest,x.sound,JSON.stringify(x.did));
  const bad=verdict(sum);console.log(bad.length?`\nNot balanced:\n- ${bad.join('\n- ')}`:'\nBalanced: every path is viable and none leads everywhere.');process.exitCode=bad.length?1:0;
}
