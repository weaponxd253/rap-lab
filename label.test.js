// Your record label as a company (Phase 10, slice 7).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as F from './finance.js';
import * as W from './world.js';
import * as Biz from './business.js';
import * as Cal from './calendar.js';
import * as Nx from './next.js';
import * as Charts from './charts.js';
import * as Codec from './save-codec.js';
import * as V from './voice.js';
import * as P from './imprint.js';
import * as H from './house.js';

const seeded=(n=1)=>()=>((n=(n*16807)%2147483647)-1)/2147483646;
function career({year=2016,fans=900000,cash=5e6,id='label'}={}){
  const s=C.startCareer(freshBuild(),{artistId:id});R.ensure(s);L.ensure(s);Object.assign(s,{startYear:year-5,month:60,week:0,fans,cash:0,respect:65,energy:100});F.ensure(s);F.post(s,cash,'other-income','Savings',{earn:0});
  P.found(s,'Crownside Records',seeded(4));F.putIn(s,cash/3);F.setPayout(s,false);return s;
}
const fresh=s=>{s.actionsLeft=7;s.energy=100;};
const signed=(s,x={})=>{const p=s.imprint.prospects.find(p=>p.kind==='new');Object.assign(p,x);s.imprint.prospects=s.imprint.prospects.filter(y=>y!==p);return P.sign(s,p,{advance:5000,royalty:20,term:36,owes:2,masters:'label'});};
const clean=s=>{const c=F.check(s);assert.deepEqual([c.personal,c.company],[0,0]);assert.ok(c.loose<=1);};
const month=(s,n=1)=>{for(let i=0;i<n;i++){P.monthly(s,()=>.9);s.month++;fresh(s);}};
const SPEC={kind:'single',budget:'standard',direction:'theirs',producer:null};
const finish=(s,a,x={})=>{const p=H.start(s,a.id,{...SPEC,...x});a.temper='loyalist';p.checked=true;p.due=s.month;H.before(s);assert.equal(p.stage,'ready');return p;};
const bring=(s,a,kind,x={})=>{s.imprint.asks=[{id:`t:${kind}`,kind,artist:a.id,month:s.month,by:s.month+2,...x}];return `t:${kind}`;};

test('a label from an older save opens with everything a new one has',()=>{
  const s=career();s.imprint={name:'Old',founded:10,roster:[{id:'new-1-0',kind:'new',rival:null,name:'Rook',portraits:null,sound:'lyrical',talent:70,fans:9000,signed:40,ends:76,advance:5000,royalty:20,balance:900,startFans:900,monthly:4000,streams:90000,earned:300,releases:3}],past:[],prospects:[],nextScout:90,refused:{},value:0,earned:1234,spent:1,faces:0};
  const I=H.ensure(s),a=I.roster[0];assert.equal(I.level,1);assert.ok(H.TEMPERS[a.temper]&&a.region&&a.mood===60);assert.equal(a.masters,'label');month(s,3);clean(s);assert.equal(I.roster.length,1);
  const t=structuredClone(a);delete t.temper;delete t.potential;H.person(s,t);assert.equal(t.potential,a.potential,'who they are never changes');
});
test('an offer: the right one signs, a close one comes back with terms you can take, an insult ends it',()=>{
  const s=career(),p=s.imprint.prospects.find(p=>p.kind==='new'),good={...H.opening(s,p),advance:P.ask(s,p).advance*2,royalty:35,masters:'artist',owes:1,push:true};
  assert.equal(H.outlook(s,p,good).id,'yes');assert.ok(H.worth(s,p,good)>H.worth(s,p,H.opening(s,p)));
  let o=null;for(let r=5;r<60&&!o;r++){const t={...H.opening(s,p),advance:Math.round(P.ask(s,p).advance*.7/500)*500,royalty:r};const d=H.worth(s,p,t)-H.need(s,p);if(d<0&&d>-.3)o=t;}
  const a=s.actionsLeft,back=H.propose(s,p.id,o);assert.equal(back.result,'counter');assert.equal(s.actionsLeft,a-1,'going to the table takes your time once');
  const cash=F.companyCash(s),yes=H.propose(s,p.id,back.counter);assert.equal(yes.result,'signed');assert.equal(s.actionsLeft,a-1);assert.equal(F.companyCash(s),cash-back.counter.advance);assert.equal(yes.artist.royalty,back.counter.royalty);assert.equal(yes.artist.ends,s.month+back.counter.term);
  const q=s.imprint.prospects.find(p=>p.kind==='new');assert.equal(H.propose(s,q.id,{advance:0,royalty:5,term:60,owes:4,masters:'label'}).result,'walked');assert.equal(s.imprint.refused[q.id],s.month);clean(s);
});
test('a project: paid once, half recouped, made by the game\'s own engines, and yours to launch',()=>{
  const s=career(),a=signed(s),cost=H.cost(s,a,SPEC),cash=F.companyCash(s),owed=a.balance,p=finish(s,a);
  assert.equal(F.companyCash(s),cash-cost);assert.equal(a.balance,owed+Math.round(cost/2));assert.ok(p.song.dna?.attributes&&p.song.beat,'a beat and a profile, like any record');assert.ok(p.q>=30&&p.q<=97);
  const before=F.companyCash(s),fans=a.fans,out=H.release(s,p.id,'street');assert.equal(F.companyCash(s),before-H.planCost(s,'street'));assert.equal(out.critic,p.q);assert.equal(s.imprint.out,1);assert.throws(()=>H.release(s,p.id,'street'),/isn't finished/);
  month(s);assert.ok(a.fans>fans);assert.ok(s.imprint.done[0].earned>0);assert.ok(Charts.candidates(s).some(x=>x.id===`label:${p.id}`&&x.name===a.name));
  const spent=F.entries(s,{account:'company'}).filter(e=>e.ref?.project===p.id).reduce((n,e)=>n-e.amount,0);assert.equal(spent,p.cost,'every payment can be traced to its project');clean(s);
});
test('sending a record back once makes it better, and costs you',()=>{
  const s=career(),a=signed(s),p=finish(s,a),q=p.q,cash=F.companyCash(s);H.sendBack(s,p.id);assert.ok(F.companyCash(s)<cash);p.due=s.month;H.before(s);assert.ok(p.q>q);assert.throws(()=>H.sendBack(s,p.id),/already/);
});
test('a month is paid once, and the profit never counts what a project cost twice',()=>{
  const s=career(),a=signed(s,{fans:400000});finish(s,a);const e=s.stats.earnings;P.monthly(s,()=>.9);const I=s.imprint,cash=F.companyCash(s);assert.equal(s.stats.earnings-e,I.lastEarn);assert.equal(I.earned,I.lastNet);
  const rows=F.entries(s,{account:'company',from:s.month});assert.equal(rows.filter(x=>x.kind==='label-revenue').length,1);
  assert.equal(rows.filter(x=>!['artist-advance','invest'].includes(x.kind)&&x.month===s.month).reduce((n,x)=>n+x.amount,0),I.lastNet,'the profit is exactly what the ledger says');P.monthly(s,()=>.9);assert.equal(F.entries(s,{account:'company',from:s.month}).filter(x=>x.kind==='label-revenue').length,1);clean(s);assert.ok(cash);
});
test('an artist gets nothing until the advance is back, then their share after the distributor',()=>{
  const s=career(),a=signed(s,{fans:300000});a.balance=1e9;month(s);assert.equal(F.entries(s,{kind:'royalties-paid'}).length,0);a.balance=0;month(s);const g=s.imprint.lastGross,r=-F.entries(s,{kind:'royalties-paid'})[0].amount;assert.ok(Math.abs(r-g*.2)<3);
  H.setPartner(s,'digital');month(s);const cut=-F.entries(s,{kind:'distribution'})[0].amount;assert.ok(Math.abs(cut-s.imprint.lastGross*s.imprint.partner.cut)<2);assert.ok(H.breakFee(s)>0);clean(s);
});
test('six levels, each earned, with room for more people',()=>{
  const s=career(),I=s.imprint;assert.deepEqual(H.TIERS.map(t=>t.n),[1,2,3,4,5,6]);for(let i=1;i<6;i++){assert.ok(H.TIERS[i].artists>=H.TIERS[i-1].artists);assert.ok(existsSync(`assets/business/badges/${H.TIERS[i].badge}.webp`));}
  assert.equal(H.progress(s).ready,false);signed(s);signed(s);I.out=3;I.made=60000;month(s);assert.equal(I.level,2);assert.equal(H.tier(s).artists,6);month(s);assert.equal(I.level,2);I.level=6;assert.equal(H.progress(s),null);
});
test('staff change what they should, and a general manager gives you your time back',()=>{
  const s=career(),I=s.imprint,a=signed(s),b=H.budgetCost(s,'scouting');assert.equal(b,0);let n=s.actionsLeft;H.start(s,a.id,SPEC);assert.equal(s.actionsLeft,n-1);
  const gm=H.people(s,'gm')[0];H.hire(s,gm.id);assert.match(H.hireBlocked(s,'ar'),/room for 1 person/);const c=signed(s);n=s.actionsLeft;H.start(s,c.id,SPEC);assert.equal(s.actionsLeft,n,'the office handles it');
  month(s);assert.equal(-F.entries(s,{kind:'label-staff'})[0].amount,gm.pay);I.auto=true;for(let i=0;i<8;i++)month(s);assert.ok(I.out>=2,'left alone, records still come out');H.fire(s,'gm');assert.equal(I.auto,false);assert.ok(!H.people(s,'gm').some(p=>p.id===gm.id));clean(s);
});
test('every ask has more than one real answer, and no answer costs you too',()=>{
  const s=career(),a=signed(s),b=signed(s);
  for(const kind of Object.keys(H.ASKS)){
    if(['creative','late'].includes(kind)&&!H.active(s,a.id))H.start(s,a.id,{...SPEC,direction:'radio'});
    const id=bring(s,a,kind,kind==='feud'?{other:b.id}:{}),x=H.asks(s)[0];assert.ok(x.options.length>=2,kind);assert.ok(x.title&&x.say);
    for(const y of [1984,1996,2008,2024]){const t={...s,startYear:y-5};for(const text of [x.title,x.say,...x.options.flatMap(o=>[o.label,o.detail])])assert.ok(V.fits(t,text),`${y} ${text}`);}
    for(const o of x.options.filter(o=>!o.why)){const t=structuredClone(s),said=H.answer(t,id,o.id);assert.equal(typeof said,'string',`${kind} ${o.id}`);assert.equal(H.asks(t).some(q=>q.id===id),false);assert.throws(()=>H.answer(t,id,o.id),/settled/);clean(t);}
    const t=structuredClone(s),m=H.artist(t,a.id).mood;t.month+=2;H.before(t);assert.ok(!t.imprint.asks.some(q=>q.id===id),kind);if(kind!=='late')assert.ok(H.artist(t,a.id).mood<m+1,`${kind} ignored`);
  }
});
test('they aren\'t puppets: they argue, run late, and leave when it\'s bad enough',()=>{
  const s=career(),a=signed(s);a.temper='purist';H.start(s,a.id,{...SPEC,kind:'album',direction:'radio'});H.active(s,a.id).due=s.month+99;s.month+=5;for(let i=0;i<12&&!H.asks(s).some(x=>x.kind==='creative');i++){H.before(s);s.month++;}assert.ok(H.asks(s).some(x=>x.kind==='creative'));
  const id=bring(s,a,'creative');H.answer(s,id,'hold');const m=a.mood;assert.ok(m<62);a.mood=10;a.asked=0;s.imprint.asks=[];H.before(s);const out=H.asks(s).find(x=>x.kind==='out');assert.ok(out);H.answer(s,out.id,'hold');assert.match(H.startBlocked(s,a.id),/working|won't record/);
  const c=signed(s,{fans:900000});c.temper='strategist';c.ends=s.month;c.quits=true;P.monthly(s,()=>.99);assert.ok(!H.artist(s,c.id));assert.equal(s.imprint.past.at(-1).own,true,'big enough to start their own');
  let late=0;for(let i=0;i<40;i++){const t=career({id:`late${i}`}),d=signed(t);d.temper='drifter';H.start(t,d.id,{...SPEC,kind:'album'});t.month+=4;H.before(t);if(H.asks(t).some(x=>x.kind==='late'))late++;}assert.ok(late>3&&late<35,`late ${late}`);
});
test('a contract with projects still owed runs on, then ends',()=>{
  const s=career(),a=signed(s);a.ends=s.month;P.monthly(s,()=>.1);assert.equal(a.ends,s.month+6);a.delivered=2;s.month=a.ends;a.quits=true;P.monthly(s,()=>.1);assert.ok(!H.artist(s,a.id));
});
test('who owns the old records decides who they pay after someone leaves',()=>{
  const s=career(),a=signed(s);Object.assign(a,{streams:5e7,monthly:1e6,masters:'artist'});P.leave(s,a,'left');month(s);assert.ok(s.imprint.value>0);assert.ok(s.imprint.lastGross>0);s.month+=H.MASTERS_BACK;month(s);assert.equal(s.imprint.value,0);
});
test('an unknown can end up bigger than you, and tells you so',()=>{
  const s=career(),a=signed(s);s.fans=200000;a.fans=s.fans*2;a.asked=s.month-9;H.before(s);const x=H.asks(s).find(x=>x.kind==='bigger');assert.ok(x);const r=s.respect;H.answer(s,x.id,'proud');assert.ok(s.respect>r);a.asked=0;H.before(s);assert.ok(!H.asks(s).some(x=>x.kind==='bigger'),'once');
});
test('running it full time frees your hands and costs you listeners',()=>{
  const s=career();assert.equal(H.reach(s),1);H.takeSeat(s,true);assert.equal(H.reach(s),H.SEAT_REACH);assert.equal(H.running(s),true);assert.throws(()=>H.takeSeat(s,false),/6 months/);s.month+=6;H.takeSeat(s,false);assert.equal(H.reach(s),1);
});
test('your shows, your verses and your city all help them',()=>{
  const s=career(),a=signed(s),f=a.fans;H.setOpener(s,a.id);H.onShow(s,2000);assert.ok(a.fans>f);const id=bring(s,a,'collab'),n=s.actionsLeft;H.answer(s,id,'verse');assert.equal(s.actionsLeft,n-1);assert.equal(a.guest,'you');const p=H.start(s,a.id,SPEC);assert.equal(p.guest,'you');
  const e={kind:'single',direction:'theirs',budget:'standard'},alone=H.estimate(s,a,{...e,guest:null},'none').plays;assert.ok(H.estimate(s,a,{...e,guest:'you'},'none').plays>alone);
});
test('a producer who keeps coming back becomes part of the label',()=>{
  const s=career(),a=signed(s,{fans:200000}),p=H.producers(s,a)[0];s.imprint.producers[p.id]={n:H.HOUSE_PRODUCER,hits:0};const q=H.producers(s,a).find(x=>x.id===p.id);assert.ok(q.home&&q.each<p.each);
});
test('the rest of the game knows about it',()=>{
  const s=career(),a=signed(s),p=finish(s,a);bring(s,a,'raise');assert.ok(Biz.open(s).some(x=>x.id.startsWith('artist:'))&&Biz.open(s).some(x=>x.id===`project:${p.id}`));assert.ok(W.signals(s).label===1&&W.signals(s).record===1);assert.ok(Nx.status(s).word.includes('Crownside'));
  const b=signed(s);H.start(s,b.id,SPEC);assert.ok(Cal.entries(s).some(x=>x.id.startsWith('project:')));for(const x of Object.keys(H.ROLES))assert.ok(existsSync(`assets/business/roles/${H.ROLES[x].art}.webp`));for(const x of Object.values(H.PLANS))assert.ok(existsSync(`assets/business/campaigns/${x.art}-icon.webp`));
  const back=Codec.decode(Codec.encode(s));assert.deepEqual(back.imprint,JSON.parse(JSON.stringify(s.imprint)));
});
test('distributors belong to their years',()=>{
  const ids=y=>H.partners({...career(),startYear:y-5}).map(p=>p.id);assert.ok(!ids(1994).includes('digital')&&ids(1994).includes('regional'));assert.ok(ids(2020).includes('digital')&&!ids(2020).includes('regional'));
});
test('twenty years left to run: exact books, believable fans',()=>{
  const s=career();for(let i=0;i<240;i++){const I=s.imprint;if(i%6===0&&I.roster.length<H.tier(s).artists&&I.prospects[0])try{P.offer(s,I.prospects[0].id,'fair',()=>.1);}catch{}for(const a of I.roster)if(!H.active(s,a.id)&&s.month-a.lastOut>5)try{H.start(s,a.id,H.suggest(s,a));}catch{}for(const p of [...H.ready(s)])try{H.release(s,p.id,H.suggestPlan(s,H.artist(s,p.artist),p));}catch{}month(s);}
  clean(s);for(const a of s.imprint.roster)assert.ok(Number.isFinite(H.fansOf(s,a))&&H.fansOf(s,a)<8e7,a.name);assert.ok(JSON.stringify(s.imprint).length<250000);
});
