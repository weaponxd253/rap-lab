// The team (Phase 10, slice 4): what staff change, what they may do alone, and what they cost.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as F from './finance.js';
import * as Book from './booking.js';
import * as Camp from './campaigns.js';
import * as Img from './image.js';
import * as Arc from './career-arc.js';
import * as Rt from './rights.js';
import * as Tour from './tour.js';
import * as W from './world.js';
import * as Biz from './business.js';
import * as N from './indie.js';
import * as Codec from './save-codec.js';
import * as T from './team.js';
import * as St from './standing.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
function career({fans=300000,cash=2e6}={}){
  const b=freshBuild();b.picks.business=1;const s=C.startCareer(b,{artistId:'team'});R.ensure(s);L.ensure(s);Object.assign(s,{fans,respect:50,hype:40,month:60,energy:100});s.stats.peakFans=fans;T.ensure(s);F.ensure(s);F.post(s,cash,'other-income');return s;
}
const put=(s,role,id)=>{s.energy=100;s.actionsLeft=7;return T.hire(s,role,id??T.candidates(s,role).find(p=>!p.blocked).id);};
const song=(s,extra={})=>{const x={id:s.nextSongId++,title:`Song ${s.nextSongId}`,type:'lyrical',pen:.7,quality:80,critic:78,status:'recorded',writtenMonth:s.month,monthlyStreams:0,totalStreams:0,decay:.7,...extra};s.songs.push(x);return x;};
const steady=m=>{m.r.reliability=100;return m;};   // nothing slips

test('ten seats, each with somebody to hire and a picture',()=>{
  assert.equal(Object.keys(T.ROLES).length,10);const s=career();
  for(const [id,r]of Object.entries(T.ROLES)){assert.ok(existsSync(`assets/business/roles/${r.art}.webp`),r.art);if(id==='manager')continue;const list=T.candidates(s,id);assert.ok(list.length>=2);assert.deepEqual(list,T.candidates(s,id),'looking twice changes nothing');
    for(const p of list){assert.ok(!p.portraits||existsSync(p.portraits));assert.ok(p.pay>0||p.commission>0);assert.deepEqual(Object.keys(p.r),Object.keys(T.RATINGS));}
    if(r.weights)assert.ok(Math.abs(Object.values(r.weights).reduce((a,b)=>a+b,0)-1)<1e-9);}
  const best=T.candidates(s,'business');assert.ok(best[0].pay>best[1].pay,'better people cost more');assert.ok(T.expects({...s,fans:5e6},'business',best[0].r)>best[0].pay*2,'and a bigger artist is a bigger job');
});

test('hiring takes a following, money in the bank and an action; one person a seat',()=>{
  const small=career({fans:500});assert.match(T.hireBlocked(small,'assistant'),/2,000 fans/);const poor=career({cash:0});poor.cash=0;assert.match(T.hireBlocked(poor,'business',T.candidates(poor,'business')[1].id),/two months/);
  const s=career(),a=s.actionsLeft;const m=T.hire(s,'publicist','simone-fontaine');assert.equal(s.actionsLeft,a-1);assert.equal(m.name,'Simone Fontaine');assert.match(T.hireBlocked(s,'publicist'),/taken/);assert.match(T.hireBlocked(s,'manager'),/find you/);
  T.letGo(s,'publicist');assert.equal(T.on(s,'publicist'),null);assert.match(T.candidates(s,'publicist')[0].blocked,/Not ready/);assert.equal(F.check(s).personal,0);
});

test('salaries are paid once a month; two months without pay and they walk',()=>{
  const s=career(),m=put(s,'business','yvette-coles');const before=s.cash;T.monthly(s);assert.equal(s.cash,before-m.pay);T.monthly(s);assert.equal(s.cash,before-m.pay,'the same month twice');
  assert.ok(F.forecast(s).months.every(x=>x.team===-m.pay));s.month++;s.cash=0;T.monthly(s);assert.ok(T.on(s,'business'));s.month++;T.monthly(s);assert.equal(T.on(s,'business'),null);
});

test('a raise: yes, half, no, or no answer',()=>{
  const ask=()=>{const s=career(),m=put(s,'creative','daniel-seo');s.fans=3e6;s.month+=12;T.monthly(s);assert.ok(m.ask?.want>m.pay);return [s,m,m.pay,m.loyalty];};
  let [s,m,pay,l]=ask();assert.ok(Biz.open(s).some(x=>x.id==='raise:creative'));assert.equal(W.signals(s).team,1);const want=m.ask.want;T.answerRaise(s,'creative','yes');assert.equal(m.pay,want);assert.ok(m.loyalty>l);assert.throws(()=>T.answerRaise(s,'creative','yes'),/asking/);
  [s,m,pay,l]=ask();T.answerRaise(s,'creative','half');assert.ok(m.pay>pay);[s,m,pay,l]=ask();T.answerRaise(s,'creative','no');assert.equal(m.pay,pay);assert.ok(m.loyalty<l);
  [s,m,pay,l]=ask();s.month+=T.NOTICE;T.monthly(s);assert.equal(m.ask,null);assert.ok(m.loyalty<l);
});

test('each of them makes something you already do go better',()=>{
  const s=career(),at=f=>{const was=f();return ()=>[was,f()];};
  s.media=null;const x=song(s);x.quality=80;
  const camp=at(()=>Camp.pushFor(s,x,['street'])),price=at(()=>Camp.channelCost(s,'radio')),tax=at(()=>F.claimShare(s)),cover=at(()=>T.on(s,'creative')?1:0),trust=at(()=>Book.standing(s,'reggie-knox')),sync=at(()=>Rt.syncChance({...s,songs:[{...x,status:'released',totalStreams:5e7,releasedMonth:20}]})),load=at(()=>T.load(s));
  put(s,'marketing','camila-torres');put(s,'business','yvette-coles');put(s,'creative','daniel-seo');put(s,'booking','nico-santoro');put(s,'anr');put(s,'assistant');put(s,'tour');
  for(const f of [camp,tax,cover,trust,sync]){const [a,b]=f();assert.ok(b>a);}for(const f of [price,load]){const [a,b]=f();assert.ok(b<a);}
  const p={crew:{manager:true}};assert.ok(Tour.mishapChance(p,s)<Tour.mishapChance(p));assert.equal(Tour.crewCost(s,p),0,'on a salary, not a day rate');assert.ok(T.recovery(s)>0);
  const e=s.energy=40,desk=St.desk(s).energy;C.endWeek(s);assert.equal(s.energy,e+C.WEEK_RECOVERY+T.recovery(s)-desk,'what they give back, less what looking after them takes');assert.ok(desk<T.recovery(s));
});

test('a publicist takes the heat out of a bad month',()=>{
  const s=career();put(s,'publicist','simone-fontaine');Img.ensure(s).controversy=60;T.monthly(s);assert.ok(s.image.controversy<50);
});

test('your own attorney reads the contract as you sit down, for nothing, and helps at the table',()=>{
  const sit=hired=>{const s=career();if(hired)put(s,'attorney','clifton-hargrove');s.energy=100;s.actionsLeft=7;s.labels.rel.crown.interest=80;const o=L.makeOffer(s,'crown','traditional');s.labels.offers=[o];K.open(s,o.id,seeded(5));return [s,o];};
  const [s,o]=sit(true),[t,u]=sit(false);assert.equal(o.neg.lawyer.fee,0);assert.equal(K.reads(o).short,'Clifton Hargrove');assert.equal(u.neg.lawyer,false);
  const ask={...K.startingAsk(o),royalty:o.terms.royalty+3};assert.ok(K.chance(s,o.id,ask)>K.chance(t,u.id,{...K.startingAsk(u),royalty:u.terms.royalty+3}));assert.ok(K.leverage(s,o.id).find(x=>x.id==='attorney').value>.3);
});

test('ask me, do it, or off: nothing happens that you didn\'t approve',()=>{
  const s=career(),m=steady(put(s,'marketing','camila-torres')),x=song(s);T.setTask(s,'marketing','campaign','off');assert.deepEqual(T.proposals(s),[]);T.weekly(s);assert.equal(s.campaign??null,null);
  T.setTask(s,'marketing','campaign','ask');T.weekly(s);assert.equal(s.campaign??null,null,'asking isn\'t doing');const [p]=T.proposals(s);assert.equal(p.key,`campaign:${x.id}`);assert.ok(Biz.open(s).some(b=>b.id==='team'));
  T.dismiss(s,p.key);assert.deepEqual(T.proposals(s),[]);s.month+=4;assert.equal(T.proposals(s).length,1,'they bring it up again later');
  const cash=s.cash;T.approve(s,p.key);assert.ok(s.campaign);assert.ok(cash-s.campaign.cost===s.cash&&s.campaign.cost<=cash*.08*1.5);assert.equal(s.team.done[0].asked,true);assert.throws(()=>T.approve(s,p.key),/no longer/);
  s.campaign=null;T.setTask(s,'marketing','campaign','do');T.weekly(s);assert.ok(s.campaign);assert.equal(s.team.done[0].asked,false);assert.throws(()=>T.setTask(s,'marketing','campaign','always'),/setting/);assert.equal(F.check(s).personal,0);assert.ok(m.loyalty>0);
});

test('somebody unreliable lets some weeks slip, and says so',()=>{
  const run=rel=>{const s=career(),m=put(s,'business','yvette-coles');m.r.reliability=rel;T.setTask(s,'business','books','do');let n=0;for(let i=0;i<48;i++){Arc.ensure(s).leak=.1;s.week=i%4;if(i%4===0)s.month++;T.weekly(s);if(s.arc.leak===0)n++;}return [n,s];};
  assert.equal(run(100)[0],48);const [n,s]=run(20);assert.ok(n<44&&n>24,`${n} of 48`);assert.ok(s.team.done.some(d=>/Didn't get to it/.test(d.text)));
});

test('dates: only good ones, within your limit, two ahead at most, and the agent is paid from what they bring in',()=>{
  const s=career(),m=steady(put(s,'booking','nico-santoro'));T.setTask(s,'booking','dates','do');
  const offer=(id,extra)=>({id,kind:'opening',from:'marcus-vega',artist:R.CAST[0].id,week:C.weekIndex(s)+3,month:s.month,crowd:900,fee:3000,fans:.6,venue:Book.ensure(s)&&'underground',expiresWeek:C.weekIndex(s)+2,status:'open',...extra});
  const b=Book.ensure(s);b.months[s.month]=true;b.offers=[offer('a',{fee:500}),offer('b',{fee:9000}),offer('c',{fee:4000,week:C.weekIndex(s)+4}),offer('d',{fee:3500,week:C.weekIndex(s)+5})];
  T.setLimit(s,'booking','dates',1000);T.weekly(s);assert.equal(Book.upcoming(s)[0].offer,'b');T.weekly(s);T.weekly(s);assert.equal(Book.upcoming(s).length,2);
  const x=Book.upcoming(s)[0];x.week=C.weekIndex(s);s.energy=100;s.actionsLeft=7;Book.start(s);const r=C.finishShow(s,C.simulatedFreestyle(s.build,.8),seeded(2),Book.terms(s,null,seeded(2)));assert.equal(r.agent,900);assert.equal(m.earned,900);assert.equal(F.check(s).personal,0);
});

test('requests: films and samples over your limit, never a commercial or somebody you\'re fighting',()=>{
  const s=career(),x=song(s,{status:'released',releasedMonth:20,totalStreams:4e6,split:[{id:'you',share:100}]});steady(put(s,'anr'));T.setTask(s,'anr','requests','do');T.setLimit(s,'anr','requests',5000);
  const q=(id,extra)=>({id,type:'sync',medium:'film',songId:x.id,who:'Paper Kings',fee:20000,month:s.month,expires:s.month+2,...extra});Rt.ensure(s).requests=[q(1,{medium:'ad',who:'a bank commercial'}),q(2,{fee:1000}),q(3)];
  T.weekly(s);T.weekly(s);assert.deepEqual(s.rights.requests.map(r=>r.id),[1,2]);assert.equal(s.finance.due.filter(d=>d.kind==='licensing').length,1);
});

test('an assistant rests you with what\'s left of the week, through your own actions',()=>{
  const s=career();steady(put(s,'assistant'));s.energy=30;s.actionsLeft=2;T.weekly(s);assert.equal(s.actionsLeft,0);assert.equal(s.energy,90);assert.ok(T.setTask(s,'assistant','rest','off')===undefined);assert.throws(()=>T.setTask(s,'assistant','rest','ask'),/setting/);
});

test('the manager\'s seat is the one you already know',()=>{
  const s=career();N.hire(s);assert.equal(s.manager.id,'julian-hale');T.letGo(s,'manager');assert.equal(s.manager,null);
  s.manager={id:'julian-hale',since:s.month,earned:0};Arc.ensure(s).strain=80;assert.ok(T.advice(s).some(a=>a.role==='manager'));
});

test('an old career opens with an empty team, and a full one survives a save',()=>{
  const s=career();delete s.team;W.endWeek(s,seeded(4));assert.deepEqual(s.team.staff,{});s.energy=100;s.actionsLeft=7;for(const r of ['business','booking','assistant'])put(s,r);
  assert.equal(JSON.stringify(Codec.decode(Codec.encode(s))),JSON.stringify(s));for(let i=0;i<30;i++)W.endWeek(s,seeded(i+1));assert.equal(F.check(s).personal,0);
});

test('what one career changes about somebody on staff never reaches the next',()=>{
  const hired=()=>{const s=career();s.fans=5e5;s.cash=1e6;T.hire(s,'booking','nico-santoro');return T.on(s,'booking');};
  const a=hired(),was=a.r.reliability;a.r.reliability=1;assert.equal(hired().r.reliability,was);
});
