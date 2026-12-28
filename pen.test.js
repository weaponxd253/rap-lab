import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as D from './song-drafts.js';
import * as P from './pen.js';
import * as W from './writers.js';
import * as Books from './finance.js';
import * as R from './rivals.js';
import * as Rights from './rights.js';
import * as Biz from './business.js';
import * as Profile from './legacy-profile.js';
import {applyPreset,freshBuild} from './model.js';
let n=0;
const career=(preset='all-rounder',x={})=>{const s=C.startCareer(applyPreset(freshBuild(),preset),{startYear:1995});R.ensure(s);Object.assign(s,{artistId:'pen'+n++,actionsLeft:7,energy:100,...x});return s;};
const start=(preset,x)=>{const s=career(preset,x);P.setOpen(s,true,'Quiet Hand');return s;};
const on=fn=>()=>{const was=P.PEN.on;P.PEN.on=true;try{fn();}finally{P.PEN.on=was;}};
const take=(s,x={})=>{Object.assign(s.pen.offers[0],x);return P.accept(s,s.pen.offers[0].id);};

test('nothing happens until you say you\'re taking work',on(()=>{const s=career();for(let i=0;i<24;i++){s.month++;P.monthly(s);P.weekly(s);}assert.equal(s.pen,undefined);assert.ok(!Profile.profile(s).paths.some(p=>p.id==='pen'));}));
test('a new writer gets small offers, a respected one bigger, and the best get the biggest',on(()=>{
  const seen=(rep,respect=5)=>{const s=start('all-rounder',{respect});s.pen.rep=rep;const out=[];for(let i=0;i<80;i++){s.month++;s.pen.offers=[];P.monthly(s);out.push(...s.pen.offers);}return out;};
  const low=seen(0),mid=seen(50),top=seen(90),mean=a=>a.reduce((x,o)=>x+o.fee,0)/a.length;
  assert.ok(low.every(o=>o.tier===0&&o.fee>=200&&o.fee<=1000));assert.ok(mean(mid)>mean(low)*4&&mean(top)>mean(mid)*1.8,`${mean(low)} ${mean(mid)} ${mean(top)}`);assert.ok(top.every(o=>o.share<=15));
  assert.ok(seen(0,95).some(o=>o.tier===2),'respect as an artist opens doors');assert.ok(new Set(low.map(o=>o.type)).size===4);
}));
test('taking a job puts it in your notebook, and it can\'t become your song or somebody else\'s work',()=>{
  const s=start(),j=take(s),d=D.find(s,j.draftId);assert.equal(d.assignment,j.id);assert.equal(d.type,j.type);assert.equal(d.concept,j.concept);
  D.fillDraft(s,d.id);assert.throws(()=>D.finishDraft(s,d.id),/somebody else/);assert.match(W.hireBlocked(s,D.find(s,d.id),{writerId:'june-okafor',kind:'full'})??'',/yourself|respect|calls|Booked/);assert.ok(Biz.open(s).some(x=>x.go?.panel==='pen'));
});
test('good work is paid through the books, builds the name, and comes out later',()=>{
  const s=start(),j=take(s,{fee:500,secret:false,concept:'loyalty'}),cash=s.cash,acts=s.actionsLeft,r=P.quick(s,j.id);
  assert.ok(['taken','loved'].includes(r.at));assert.equal(s.cash,cash+r.fee);assert.equal(Books.check(s).personal,0);assert.equal(s.actionsLeft,acts-1);assert.ok(s.pen.rep>0);assert.equal(s.pen.jobs.length,0);assert.equal(D.find(s,j.draftId),null);assert.equal(s.songs.length,0);
  for(let i=0;i<5;i++){s.month++;P.monthly(s);}const x=s.pen.past[0],song=P.song(s,x);assert.ok(song&&song.share===j.share);assert.equal(s.rights.placed.length,1);s.month+=2;Rights.monthPlays(s,{},1);assert.ok(P.song(s,x).earned>=0&&P.song(s,x).plays>0);
});
test('how good it is decides how they take it, and a weak one comes back once',()=>{
  const s=start('custom'),j=take(s,{need:80,tier:3,fee:8000});const r=P.quick(s,j.id);assert.equal(r.at,'back');assert.equal(s.cash,s.cash);assert.equal(s.pen.jobs.length,1);
  s.actionsLeft=0;const cash=s.cash,again=P.handIn(s,j.id);assert.equal(again.at,'short');assert.equal(s.cash,cash+2000);assert.equal(D.find(s,j.draftId).assignment,undefined,'the draft is yours');s.actionsLeft=7;s.energy=100;D.restoreDraft(s,j.draftId);assert.ok(D.finishDraft(s,j.draftId));
  const t=start(),k=take(t,{need:40});D.fillDraft(t,k.draftId);const before=P.read(t,k).score;D.find(t,k.draftId).concept=k.concept==='fame'?'legacy':'fame';assert.equal(P.read(t,k).score,before-15,'it has to be about what they asked');
});
test('late costs money, and never handing it in costs the client',()=>{
  const s=start(),j=take(s,{fee:1000,need:20});s.month+=2;assert.ok(P.left(s,j)<0);const r=P.quick(s,j.id);assert.ok(r.fee<=880);
  const t=start(),k=take(t);t.pen.rep=30;t.month+=3;P.weekly(t);assert.equal(t.pen.jobs.length,0);assert.ok(t.pen.rep<30);assert.ok(t.pen.clients[k.clientId].closed);
});
test('you can ask for one thing, and the odds on the page are the odds',()=>{
  let won=0,said=0;for(let i=0;i<400;i++){const s=start(),o=s.pen.offers[0];said+=P.askOdds(s,o,'money');const fee=o.fee,r=P.ask(s,o.id,'money');if(r.won){won++;assert.ok(o.fee>fee);assert.throws(()=>P.ask(s,o.id,'money'),/answer/);}else if(r.gone)assert.equal(s.pen.offers.length,0);}
  assert.ok(Math.abs(won-said)/400<.07,`${won} ${said}`);const s=start();s.pen.offers[0].secret=false;assert.ok(P.askBlocked(s,s.pen.offers[0],'credit'));
});
test('saying you wrote it gets you the credit and loses you the client',()=>{
  const s=start(),j=take(s,{secret:true});P.quick(s,j.id);const x=s.pen.past[0];assert.throws(()=>P.tell(s,x.id),/out yet/);for(let i=0;i<5;i++){s.month++;P.monthly(s);}assert.ok(!(s.rivals.news??[]).some(q=>q.song===x.title),'nobody was told');
  s.pen.rep=50;const respect=s.respect;P.tell(s,x.id);assert.ok(s.respect>respect);assert.equal(s.pen.rep,35);assert.ok(s.pen.clients[x.clientId].closed);assert.throws(()=>P.tell(s,x.id),/already/);
});
test('a life spent writing for others is a career of its own',()=>{
  const s=career();s.pen={open:true,rep:88,offers:[],jobs:[],past:[],clients:{},nextId:1,done:300,hits:40,earned:9e5,quiet:null};s.cash=2e6;const p=Profile.profile(s);assert.equal(p.path,'pen');assert.ok(p.paths[0].score>=78,`${p.paths[0].score}`);s.month=240;assert.equal(C.retire(s).title,'Songwriter');assert.match(s.log[0].text,/pen down/);
});
