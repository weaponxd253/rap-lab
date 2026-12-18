import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as G from './guide.js';
import {freshBuild} from './model.js';
import {NPCS} from './looks.js';

const seq=(...v)=>{let i=0;return ()=>v[i++%v.length];};
function career(){const b=freshBuild();b.name='Lil Test Name';return G.startGuide(C.startCareer(b,{artistId:'a'}));}

test('the producer has art and the steps point at objects in the apartment',()=>{
  assert.ok(NPCS.some(n=>n.id===G.PRODUCER.id));
  // Hotspot ids from home-scene.js, which needs a browser to import.
  for(const s of G.STEPS)assert.ok(['bed','wardrobe','notebook','laptop','mic','exit'].includes(s.spot),s.id);
});
test('a new career opens with an unread hello from Tez',()=>{
  const s=career();
  assert.equal(G.current(s).id,'write');
  const m=G.unread(s);assert.equal(m.key,'hello');assert.match(m.text[0],/Yo, Lil Test Name\?/);
  assert.equal(s.messages.length,1);assert.equal(s.messages[0].from,'producer');
  G.markRead(s);assert.equal(G.unread(s),null);
});
test('objectives follow the career: write, record, release, show',()=>{
  const s=career(),r=seq(.5,.3,.7);G.markRead(s);
  assert.equal(G.advance(s),null);
  const song=C.write(s,'lyrical',r);assert.equal(G.advance(s),'write');assert.equal(G.current(s).id,'record');assert.equal(G.unread(s).key,'write');
  C.record(s,song.id,r);assert.equal(G.advance(s),'record');assert.equal(G.unread(s).visit,true);assert.match(G.unread(s).text[0],/Quality \d+/);
  C.release(s,song.id,r);assert.equal(G.advance(s),'release');
  // Out of actions, the objective says to wait for next week.
  s.actionsLeft=0;assert.match(G.current(s).detail(s),/next week/);
  C.endMonth(s,r);C.startShow(s);C.finishShow(s,{grade:'A',performance:.8,hype:5,respect:3},r);
  assert.equal(G.advance(s),'show');assert.equal(G.current(s),null);assert.match(G.unread(s).text[0],/Grade A/);
  assert.equal(s.messages.length,5);assert.deepEqual(G.progress(s),{step:4,total:4});
});
test('a step finished early is skipped over, and the guide can be turned off',()=>{
  const s=career(),r=seq(.5);G.markRead(s);
  C.startShow(s);C.finishShow(s,{grade:'C',performance:.4,hype:1,respect:0},r);
  assert.equal(G.advance(s),null,'the show counts once the earlier steps are done');
  const song=C.write(s,'commercial',r);C.record(s,song.id,r);
  assert.equal(G.advance(s),'record');assert.equal(G.current(s).id,'release');
  G.skip(s);assert.equal(G.current(s),null);assert.equal(G.unread(s),null);assert.equal(G.advance(s),null);
});
test('older careers have no guide',()=>{
  const s=C.startCareer(freshBuild(),{artistId:'b'});
  assert.equal(G.current(s),null);assert.equal(G.unread(s),null);assert.equal(G.advance(s),null);
});
