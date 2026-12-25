import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,PRESETS} from './model.js';
import * as C from './career.js';
import * as B from './beats.js';
import * as T from './takes.js';
import * as W from './songwriting.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
const build=id=>id?{...freshBuild(),picks:{...PRESETS.find(p=>p.id===id).picks}}:freshBuild();
const beat=(o={})=>({id:'b',style:'boombap',bpm:90,quality:70,difficulty:.3,pace:.35,...o});
const career=(id='all-rounder',extra={})=>Object.assign(C.startCareer(build(id)),{cash:50000,energy:100},extra);
const song=(lines)=>({id:7,title:'Test',lines});
const VERSE=['Every door they shut just taught me a new way','They never saw the work, they only saw the pay','Same block, same faces, same fight','Cash rules, but the rules ain\'t written in plain sight'];

test('a song\'s sections come from its lyrics, and anything missing comes from the bank',()=>{
  const lines=[...VERSE.map(text=>({section:'Verse 1',text})),...VERSE.map((text,i)=>({section:'Verse 2',text,punch:i===3})),{section:'Hook',text:'Day ones, day ones, still here'}];
  const s=T.sections(song(lines));
  assert.deepEqual(s.map(x=>x.id),['v1','hook','v2']);
  assert.equal(s[0].lines[0].text,VERSE[0]);assert.equal(s[2].lines[3].punch,true);
  assert.equal(s[1].lines.length,2,'a one-line hook is sung twice');
  const quick=T.sections({id:3,title:'Quick'});
  assert.deepEqual(quick,T.sections({id:3,title:'Quick'}),'the same every take');
  assert.equal(quick[0].lines.length,4);assert.equal(quick[2].lines.length,4);assert.ok(quick[1].lines.length>=2);
});
test('the chart spreads each line over its bar, lands the rhyme last, and holds the hook',()=>{
  const st=T.settings(build(),beat()),[v,h]=T.sections(song([...VERSE.map(text=>({section:'Verse 1',text})),{section:'Hook',text:'Day ones, day ones, still here'}]));
  const {notes,breaths}=T.chart(v,st);
  assert.equal(breaths.length,4);
  for(let i=1;i<notes.length;i++)assert.ok(notes[i].time>notes[i-1].time,'in order');
  for(let bar=0;bar<4;bar++){const ns=notes.filter(n=>n.bar===bar);assert.equal(ns.at(-1).kind,'emph');assert.ok(ns.at(-1).time<breaths[bar].time);}
  assert.equal(notes.filter(n=>n.bar===2).at(-1).word,'fight');
  assert.ok(notes.some(n=>/ the /.test(` ${n.word} `)||/^the /.test(n.word)),'light words ride along on an easy beat');
  const hard=T.chart(v,T.settings(build(),beat({difficulty:.9})));assert.ok(hard.notes.length>notes.length,'a hard beat charts every word');
  const hook=T.chart(h,st).notes.filter(n=>n.kind==='hold');assert.equal(hook.length,2);assert.ok(hook[0].end>hook[0].time);
});
test('timing windows grow with Flow and Delivery, shrink on a hard beat, and fast beats are charted in half time',()=>{
  const rookie=T.settings(build(),beat()),hit=T.settings(build('artistry'),beat()),hard=T.settings(build('artistry'),beat({difficulty:.9}));
  assert.ok(hit.goodMs>rookie.goodMs&&hit.perfectMs>rookie.perfectMs);assert.ok(hard.goodMs<hit.goodMs);
  const trap=T.settings(build(),beat({bpm:140}));assert.equal(trap.bpm,70);assert.equal(trap.half,true);
});
test('presses, holds, breath marks and the level meter',()=>{
  const sec={id:'hook',kind:'hook',lines:[{text:'Day ones still here'},{text:'Day ones still here'}]};
  const take=T.createTake(build(),beat(),sec),[a]=take.notes;
  assert.equal(T.press(take,a.time).grade,'perfect');T.release(take,a.time+.05);
  // Strays push the level into the red.
  for(let i=0;i<3;i++)T.press(take,a.time+.12+i*.01),T.release(take,0);
  assert.equal(take.clips,1);
  const hold=take.notes.find(n=>n.kind==='hold');
  T.press(take,hold.time);assert.equal(take.holding,hold);assert.equal(T.release(take,hold.end).held,1);
  // Hold the second one through its breath mark.
  const hold2=take.notes.filter(n=>n.kind==='hold')[1];T.press(take,hold2.time);
  const {breathless}=T.expire(take,take.breaths[1].time+.01);assert.equal(breathless.length,1);assert.equal(take.outOfBreath,1);assert.equal(hold2.held,0);
  const early=T.createTake(build(),beat(),sec),h=early.notes.find(n=>n.kind==='hold');T.press(early,h.time);
  assert.ok(T.release(early,h.time+(h.end-h.time)*.3).held<.5,'let go early, keep less');
});
test('a take scores on the words: perfect is near 1, nothing is 0',()=>{
  const sec=T.sections({id:1,title:''})[0];
  const perfect=T.createTake(build(),beat(),sec);for(const n of perfect.notes){T.press(perfect,n.time);T.release(perfect,n.end??n.time);}
  assert.ok(T.scoreTake(perfect).play>.98);
  assert.equal(T.scoreTake(T.createTake(build(),beat(),sec)).play,0);
});
test('delivery: a decent take lands on Quick record, a great one clearly beats it, a careless one costs you, and ratings still lead',()=>{
  const avg=(id,acc)=>{const r=seeded(3);let t=0;for(let i=0;i<60;i++)t+=T.simulatedDelivery(build(id),beat(),{id:i,title:''},acc,r).take;return t/60;};
  for(const id of [null,'mic','pen']){
    const quick=C.quickStrength(build(id))/100,decent=avg(id,.6),great=avg(id,1),careless=avg(id,.2);
    assert.ok(Math.abs(decent-quick)<.03,`${id}: ${decent} vs ${quick}`);
    assert.ok(great-quick>.11&&great-quick<.21,`${id} great +${(great-quick).toFixed(2)}`);
    assert.ok(quick-careless>quick*.25,`${id} careless −${(quick-careless).toFixed(2)}`);
  }
  assert.ok(avg('mic',.6)>avg(null,1)+.3,'a perfect rookie take is still far below a decent one from a great mic');
  assert.ok(C.quickStrength(build('mic'))<90,'one click never makes a great take');
});
test('a session: book the room, take each section, keep the best, finish with the Delivery part',()=>{
  const s=career('mic');const written=C.write(s,'commercial',seeded(2));s.actionsLeft=7;s.energy=100;
  const t=T.startSession(s,written.id,{room:'local'});
  assert.equal(s.actionsLeft,5);assert.equal(s.cash,50000-C.roomCost(s,'local'));assert.equal(t.room,'local');
  assert.match(C.blocked(s,'write'),/recording session/);assert.throws(()=>T.startSession(s,written.id));
  // Two takes of a section are included; the third costs energy and a fee.
  const play=(i,acc)=>{const take=T.beginTake(s,i);T.simulateTake(take,acc,seeded(i+5));return T.submitTake(s,i,take);};
  play(0,.4);const second=play(0,1);assert.equal(second.kept,true);
  assert.deepEqual(T.retakeCost(s,0),{energy:T.RETAKE_ENERGY,cash:Math.round(t.cost*T.RETAKE_FEE/5)*5});
  const energy=s.energy,cash=s.cash;const third=play(0,.3);
  assert.equal(s.energy,energy-T.RETAKE_ENERGY);assert.ok(s.cash<cash);assert.equal(third.kept,false);assert.equal(t.sections[0].best,second.best);
  play(1,1);
  const done=T.finishSession(s,seeded(9));
  assert.equal(done.status,'recorded');assert.equal(done.room,'local');assert.ok(done.parts.delivery>0);
  assert.deepEqual(done.take.quick,['Verse 2'],'a section never taken gets a quick take');assert.equal(done.take.takes,4);
  assert.equal(s.pendingTake,null);assert.equal(C.blocked(s,'write'),null);
});
test('a session left open at the end of the month is finished for you',()=>{
  const s=career();const w=C.write(s,'lyrical',seeded(4));T.startSession(s,w.id);
  C.endMonth(s);assert.equal(s.pendingTake,null);assert.equal(w.status,'recorded');assert.ok(w.parts.delivery>0);
});
test('rooms set a soft ceiling: above it every point counts for a third',()=>{
  const s=career('artistry',{cash:1e6,fans:2e5});
  const record=room=>{const w=C.write(s,'commercial',seeded(11));w.pen=1;s.actionsLeft=7;s.energy=100;return C.record(s,w.id,seeded(12345),{room}).quality;};
  const home=record('home'),pro=record('pro');
  assert.ok(pro>home,`${pro} vs ${home}`);assert.ok(home>C.ROOMS.home.ceiling,'a great song still beats the room, just less');
  assert.ok(home<C.ROOMS.home.ceiling+(pro-C.ROOMS.home.ceiling)/2);
  // A modest song never meets the ceiling: a better room only brings a better engineer's mix.
  const r=career(null,{cash:1e6,fans:2e5});const a=C.write(r,'lyrical',seeded(1)),b=C.write(r,'lyrical',seeded(1));r.actionsLeft=7;r.energy=100;
  const qa=C.record(r,a.id,seeded(2)).quality,qb=C.record(r,b.id,seeded(2),{room:'elite'}).quality;
  assert.ok(qa<C.ROOMS.home.ceiling&&qb-qa>0&&qb-qa<=Math.ceil(100*.15*(.85-.5)),`${qa} → ${qb}`);
});
test('rooms: prices, the elite door, and the label\'s studio',()=>{
  const s=career();const w=C.write(s,'lyrical',seeded(1));
  assert.equal(C.roomCost(s,'home'),C.HOME_RECORDING_COST);assert.ok(C.roomCost(s,'local')<C.proSessionCost(s));assert.ok(C.proSessionCost(s)<C.eliteSessionCost(s));
  assert.match(C.roomBlocked(s,w.id,'elite'),/books stars/);s.respect=50;assert.equal(C.roomBlocked(s,w.id,'elite'),null);
  s.deal={type:'single',label:'sterling',studio:'pro',balance:0,recording:5000};
  assert.equal(C.labelRoom(s),'elite');assert.deepEqual(C.rooms(s),['elite']);assert.match(C.roomBlocked(s,w.id,'home'),/label books/);
  const cash=s.cash;C.record(s,w.id,seeded(2),{room:'elite'});assert.equal(s.cash,cash);assert.equal(s.deal.balance,5000);assert.equal(w.room,'elite');
  s.deal.label='neon';assert.equal(C.labelRoom(s),'pro');
});
test('home gear lifts the bedroom ceiling from 75 to 85',()=>{
  const s=career(null,{cash:1e5});assert.equal(C.homeCeiling(s),75);
  for(const g of C.GEAR)C.buyGear(s,g.id);
  assert.equal(C.homeCeiling(s),85);assert.match(C.gearBlocked(s,'mic'),/have it/);
  assert.equal(s.cash,1e5-C.GEAR.reduce((n,g)=>n+C.discounted(s,g.cost),0));
  const t=career(null,{cash:100});assert.match(C.gearBlocked(t,'software'),/costs/);
});
test('the notebook keeps the words for the booth, punchlines marked',()=>{
  const s=career('pen');const r=seeded(6);
  const session=W.start(s,'lyrical',{},r);W.chooseSubject(session,s.build,session.subjects[0].id,r);
  while(session.step==='slots')W.pick(session,s.build,session.offers[0],r);
  const written=W.finish(s,session,r);
  assert.equal(written.lines.filter(l=>/^Verse/.test(l.section)).length,8);assert.equal(written.lines.filter(l=>l.section==='Hook').length,1);
  const secs=T.sections(written);assert.equal(secs[0].lines[0].text,written.lines[0].text);
});
test('practice costs nothing and keeps nothing, and the booth says what is still there to win',()=>{
  const s=career('mic');const w=C.write(s,'lyrical',seeded(2));s.actionsLeft=7;s.energy=100;T.startSession(s,w.id);
  const before=JSON.stringify(s);
  for(let k=0;k<3;k++){const take=T.practiceTake(s,1);T.simulateTake(take,1,seeded(k+1));assert.ok(T.scoreTake(take).play>.9);}
  assert.equal(JSON.stringify(s),before,'nothing about the career moved');
  assert.deepEqual(T.practiceTake(s,1).notes.map(n=>[n.time,n.word]),T.createTake(s.build,T.sessionBeat(s),T.sections(w)[1]).notes.map(n=>[n.time,n.word]),'the same words you will record');
  const d=T.sessionDelivery(s);assert.ok(d.best>=Math.min(d.take,d.cap)&&d.best<=d.cap);assert.ok(d.cap>=.75&&d.cap<=1);
  assert.throws(()=>T.practiceTake(s,9));
});
