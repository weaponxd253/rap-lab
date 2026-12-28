import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as Art from './artistry.js';
import * as D from './song-drafts.js';
import * as WR from './songwriting.js';
import * as W from './writers.js';
import * as Auth from './authenticity.js';
import * as Rights from './rights.js';
import * as Books from './finance.js';
import * as R from './rivals.js';
import * as Biz from './business.js';
import {applyPreset,freshBuild} from './model.js';
const career=(id='mic',startYear=2010)=>{const s=C.startCareer(applyPreset(freshBuild(),id),{startYear});Art.ensure(s);R.ensure(s);s.actionsLeft=7;s.energy=100;s.cash=90000;s.respect=80;s.fans=9e4;return s;};
const free=s=>W.around(s).find(w=>!W.closed(s,w)&&!W.busy(s,w));
const wait=(s,n)=>{for(let i=0;i<n;i++){C.endWeek(s);s.actionsLeft=7;s.energy=100;}};
const on=fn=>()=>{const was=W.CONFIDENTIAL.on;W.CONFIDENTIAL.on=true;try{return fn();}finally{W.CONFIDENTIAL.on=was;}};
// A finished song with a secret writer, released.
function secretSong(s,deal={},type='lyrical'){
  const id=D.createDraft(s,{type}).id,w=deal.writerId?W.writer(deal.writerId):free(s);W.hire(s,id,{kind:'full',...deal,writerId:w.id});wait(s,W.weeksFor(w,deal.kind??'full',deal.tape));
  assert.equal(D.readiness(s,D.find(s,id)),null);const song=D.finishDraft(s,id);return {song,w,h:song.lyricDraft.hires[0]};
}
const put=(s,song)=>{song.status='released';song.releasedMonth=s.month-1;song.critic=70;};

test('switched off, nobody is offered a secret and authenticity does nothing',()=>{
  const was=W.CONFIDENTIAL.on;W.CONFIDENTIAL.on=false;try{
    const s=career(),id=D.createDraft(s,{type:'lyrical'}).id;assert.deepEqual(W.kinds(),['consultant','cowriter','hook']);
    assert.ok(W.hireBlocked(s,D.find(s,id),{writerId:free(s).id,kind:'full'}));s.authenticity={n:5,log:[]};assert.equal(Auth.reach(s,'lyrical'),1);assert.equal(Auth.critic(s,'lyrical'),0);assert.equal(Auth.move(s,9,'x'),0);
  }finally{W.CONFIDENTIAL.on=was;}
});
test('a ghostwriter can take one verse or all of them, and nobody else is told',on(()=>{
  const s=career(),id=D.createDraft(s,{type:'lyrical'}).id,d=()=>D.find(s,id),w=free(s),verses=W.partsFor(d(),'ghost');assert.equal(verses.length,2);
  const one=W.fee(s,w,'ghost',d(),'usual',{sectionId:verses[0].id}),all=W.fee(s,w,'ghost',d(),'usual',{sectionId:'all'});assert.ok(all>1.8*one&&all<2.2*one,`${one} ${all}`);
  assert.ok(one>W.fee(s,w,'cowriter',d()),'a secret costs more');const cash=s.cash;W.hire(s,id,{writerId:w.id,kind:'ghost',sectionId:'all'});assert.equal(cash-s.cash,all);assert.equal(Books.check(s).personal,0);
  wait(s,w.weeks);const v=verses.map(x=>d().sections.find(y=>y.id===x.id).entries.map(e=>e.id));assert.ok(v[0].length&&v[1].length);assert.ok(!v[0].some(x=>v[1].includes(x)),'two different verses');
  D.fillDraft(s,id);const song=D.finishDraft(s,id),r=W.record(s,song);
  assert.equal(r.credits.length,1);assert.equal(r.secrets.length,1);assert.equal(r.secrets[0].name,w.name);assert.ok(!song.lyricCredits.some(c=>c.artistId===w.id));
  const share=Rights.splitOf(s,song).find(x=>x.id===w.id);assert.equal(share.name,w.company,'paid through a company');assert.ok(!r.shares.some(x=>x.name===w.name));
}));
test('a whole song comes back finished, and only one person at a time writes it',on(()=>{
  for(const type of ['lyrical','commercial','storytelling','experimental']){const s=career(),{song,w}=secretSong(s,{},type);assert.ok(song.lyricDraft.sections.flatMap(x=>x.entries).every(e=>e.by===w.id),type);assert.equal(W.record(s,song).yours,0);}
  const s=career(),id=D.createDraft(s,{type:'lyrical'}).id;W.hire(s,id,{writerId:free(s).id,kind:'full'});for(const k of ['full','ghost','cowriter','hook'])assert.ok(W.helpBlocked(D.find(s,id),k),k);
}));
test('a diss writer starts from nothing, in secret or credited, and it counts as a diss',on(()=>{
  for(const open of [false,true]){
    const s=career(),target=R.targets(s)[0].id,w=free(s),strategy=Object.keys(R.STRATEGIES).find(k=>!R.STRATEGIES[k].live),deal={writerId:w.id,kind:'diss',target,strategy,open,agreement:true,tape:true};
    const h=W.hire(s,null,deal);assert.equal(h.credited,open);assert.equal(!!h.tape,!open,'a credited writer has nothing to hide');wait(s,W.weeksFor(w,'diss',!open));
    const ses=D.ensure(s).legacySessions.find(x=>x.id===h.draftId);assert.equal(ses.hires[0].status,'delivered');const song=WR.finish(s,ses),level=Math.round(100*WR.dissLevel(w));assert.ok(Math.abs(song.parts.lyrics-level)<=10,`${song.parts.lyrics} ${level}`);assert.equal(Rights.splitOf(s,song).find(x=>x.id===w.id).name,open?w.name:w.company);assert.equal(song.type,'diss');assert.equal(song.target,target);assert.equal(song.strategy,strategy);assert.equal(W.record(s,song).secrets.length,open?0:1);assert.equal((song.lyricCredits??[]).some(c=>c.artistId===w.id),open);
  }
  {const s=career(),h=W.hire(s,null,{writerId:free(s).id,kind:'diss',target:R.targets(s)[0].id,strategy:Object.keys(R.STRATEGIES).find(k=>!R.STRATEGIES[k].live)});assert.throws(()=>WR.finish(s,D.ensure(s).legacySessions[0]),/still writing/);W.callOff(s,h.draftId,h.id);assert.equal(W.jobs(s).length,0);}
  const s=career();assert.ok(W.hireBlocked(s,null,{writerId:free(s).id,kind:'diss',target:'nobody',strategy:'x'}));
}));
test('how likely it is to get out follows who you hired and what you signed',on(()=>{
  const s=career(),three=(n,more)=>W.within(W.yearlyRisk(s,{id:'x',discretion:n},more),3);
  assert.ok(Math.abs(three(96)-.05)<.02);assert.ok(Math.abs(three(85)-.18)<.03);assert.ok(Math.abs(three(70)-.35)<.03);assert.ok(Math.abs(three(50)-.55)<.03);
  assert.ok(three(70,{agreement:true})<three(70));assert.ok(three(70,{tape:true})>three(70));
  const words=[96,85,70,60,45].map(n=>W.riskWord(three(n)));assert.equal(new Set(words).size,5,words.join());
}));
test('there is a warning before it comes out, and settling ends it',on(()=>{
  const run=answer=>{
    const s=career(),{song,h}=secretSong(s,{tape:true});put(s,song);let guard=0;h.agreement=false;
    while(!W.warnings(s).length&&guard++<600){s.month++;W.monthly(s);}assert.ok(W.warnings(s).length);assert.ok(!W.isOut(s,h));assert.equal(Auth.value(s),60);
    assert.ok(Biz.open(s).some(x=>x.go?.song===song.id));if(answer)W.settle(s,song.id,h.id);else{s.month++;W.monthly(s);assert.ok(!W.isOut(s,h),'two months to answer');}
    s.month+=answer?1:1;if(!answer)W.monthly(s);return {s,song,h};
  };
  const quiet=run(true);assert.equal(W.warnings(quiet.s).length,0);assert.equal(Auth.value(quiet.s),60);assert.equal(Books.check(quiet.s).personal,0);
  const {s,song,h}=run(false);assert.ok(W.isOut(s,h));assert.equal(Auth.value(s),35);assert.match(s.authenticity.log[0].why,/came out/);
  const r=W.record(s,song);assert.equal(r.secrets.length,0);assert.equal(r.credits.length,2,'now everybody knows');const v=Auth.value(s);for(let i=0;i<24;i++){s.month++;W.monthly(s);}assert.equal(Auth.value(s),v,'it only comes out once');
}));
test('buying the tape back makes it safer, once',on(()=>{
  const s=career(),{song,h}=secretSong(s,{tape:true});put(s,song);const before=W.songRisk(s,song,h);W.buyTape(s,song.id,h.id);assert.ok(W.songRisk(s,song,h)<before);assert.ok(W.tapeBlocked(s,h));assert.equal(W.record(s,song).secrets[0].tape,false);
}));
test('authenticity starts neutral, moves for a reason, and never more than a little',on(()=>{
  const s=career();for(const t of ['lyrical','commercial','diss'])assert.equal(Auth.reach(s,t),1);assert.equal(Auth.critic(s,'lyrical'),0);
  assert.ok(Auth.onRelease(s,{title:'Mine',type:'lyrical',critic:80})>0);assert.equal(Auth.onRelease(s,{title:'Mine',type:'lyrical',critic:60}),0);assert.equal(Auth.onRelease(s,{title:'Theirs',type:'lyrical',critic:90,lyricDraft:{hires:[{}]}}),0);
  assert.equal(Auth.reach(s,'lyrical'),1,'above the start it only protects you');assert.ok(s.authenticity.log[0].why);
  s.authenticity.n=0;assert.ok(Math.abs(Auth.reach(s,'lyrical')-.92)<1e-9);assert.ok(Math.abs(Auth.reach(s,'commercial')-.96)<1e-9);assert.equal(Auth.critic(s,'lyrical'),-4);assert.equal(Auth.critic(s,'commercial'),0);
}));
