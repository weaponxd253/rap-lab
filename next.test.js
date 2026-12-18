import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as G from './guide.js';
import * as Nx from './next.js';
import * as Box from './inbox.js';

const fresh=(era='1980s')=>{const b=freshBuild();b.era=era;b.name='Test';return C.startCareer(b);};
const r=()=>.5;

test('a new career follows Tez: write, then record, then release, each with a next action and its cost',()=>{
  const s=fresh();G.startGuide(s);
  let o=Nx.objectives(s);assert.equal(o.main.guide.step,1);assert.equal(o.main.spot,'notebook');
  let n=Nx.next(s);assert.equal(n.spot,'notebook');assert.match(n.cost,/^1 action · −20 energy$/);
  C.write(s,'lyrical',r);G.advance(s);
  n=Nx.next(s);assert.equal(n.spot,'mic');assert.match(n.text,/^Record a demo|^Record/);assert.match(n.cost,/^2 actions · −25 energy · \$75$/);
  C.record(s,s.songs[0].id,r);G.advance(s);
  assert.equal(Nx.next(s).spot,'laptop');
});

test('without the guide the objective comes from the state, most pressing first',()=>{
  {const t=fresh();assert.match(Nx.objectives(t).main.id,/^invite:interview|^write$/,'an interview that runs out this month can lead');}
  const s=fresh();Box.refresh(s);for(const x of Box.ensure(s).invites)x.used=true;
  assert.equal(Nx.objectives(s).main.id,'write');
  C.write(s,'lyrical',r);
  assert.match(Nx.objectives(s).main.id,/^record:/);
  C.record(s,s.songs[0].id,r);
  assert.match(Nx.objectives(s).main.id,/^release:/);
  assert.ok(Nx.objectives(s).optional.length<=2);
});

test('next leads past what is blocked: no actions means end the month, no energy means rest',()=>{
  const s=fresh();G.startGuide(s);
  s.energy=5;let n=Nx.next(s);assert.equal(n.action,'rest');assert.match(n.because,/Not enough energy: needs 20, you have 5/);
  s.actionsLeft=0;n=Nx.next(s);assert.equal(n.action,'end');
  G.skip(s);assert.equal(Nx.objectives(s).main.id,'end');
});

test('every blocked activity says why and what to do',()=>{
  const s=fresh();s.energy=10;
  assert.deepEqual(Nx.why(s,'perform'),{reason:'Not enough energy: needs 30, you have 10. Rest at the bed first.',fix:'rest'});
  s.actionsLeft=0;assert.equal(Nx.why(s,'write').fix,'end');assert.match(Nx.why(s,'write').reason,/End the week/);
  s.actionsLeft=1;s.energy=100;assert.equal(Nx.why(s,'record',(C.write(s,'lyrical',r),s.songs[0].id)).fix,'end');s.actionsLeft=0;
  s.actionsLeft=1;s.energy=100;s.songs.length=0;assert.equal(Nx.why(s,'write'),null);assert.match(Nx.why(s,'rest').reason,/fully rested/);
});

test('a second single inside eight weeks is advised against, with the wait',()=>{
  const s=fresh();Box.refresh(s);for(const x of Box.ensure(s).invites)x.used=true;s.cash=1e4;
  const w=C.write(s,'lyrical',r);C.record(s,w.id,r);C.release(s,w.id,r);
  s.actionsLeft=7;s.energy=100;const v=C.write(s,'commercial',r);C.record(s,v.id,r);
  const x=Nx.candidates(s).find(c=>c.id===`release:${v.id}`);
  assert.match(x.detail,/wait 8 weeks for the full spotlight/);assert.ok(x.urgency<40);
  C.endWeek(s);C.endWeek(s);assert.equal(Nx.spotlight(s),6);
});

test('alerts count waiting songs, low energy and what is due this month',()=>{
  const s=fresh();C.write(s,'lyrical',r);C.write(s,'commercial',r);
  let a=Nx.alerts(s);assert.equal(a.spots.mic,2);assert.equal(a.spots.bed,0);
  s.energy=5;assert.equal(Nx.alerts(s).spots.bed,1);
  s.songs[0].status='scheduled';s.songs[0].prep={month:s.month};
  assert.ok(Nx.candidates(s).some(x=>x.id===`drop:${s.songs[0].id}`));
});

test('status says unsigned, signed or independent',()=>{
  const s=fresh();assert.equal(Nx.status(s).word,'Unsigned');
  s.deal={label:'sterling',type:'standard'};assert.match(Nx.status(s).word,/^Signed · Sterling/);
  s.deal={label:'sterling',type:'distribution'};assert.match(Nx.status(s).word,/^Independent/);
  s.deal=null;s.imprint={name:'Night Shift'};assert.equal(Nx.status(s).word,'Independent · Night Shift');
});
