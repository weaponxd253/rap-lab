import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Box from './inbox.js';
import * as T from './tech.js';
import * as Co from './comms.js';

function career(year=2020,extra={}){
  const s=Object.assign(C.startCareer({...freshBuild(),era:'2020s'}),{cash:5000,energy:100},extra);
  s.build.name='Test';s.startYear=year;s.month=0;delete s.tech;T.ensure(s);R.ensure(s);L.ensure(s);
  s.guide={skipped:true};return s;
}
const diss=(s,id='saint')=>{R.ensure(s);Object.assign(R.relation(s,id),{status:'rival',incoming:{month:s.month,title:'Paper Crown',score:60}});};

test('an interview invite rings once, from the host, and answering it reads the invite',()=>{
  const s=career(2020);
  const c=Co.ring(s);
  assert.ok(c,'something rings');
  assert.match(c.key,/^iv:/);assert.equal(c.mode,'mobile');assert.equal(c.status,'ringing');
  assert.equal(Co.ring(s).id,c.id,'the same call keeps ringing, not a second one');
  assert.equal(Co.ensure(s).calls.length,1);
  const before=Box.badge(s);
  Co.answer(s,c.id);
  assert.equal(c.status,'answered');assert.equal(Box.badge(s),before-1);
  assert.equal(Co.ring(s),null,'it does not ring again');
});

test('a call left ringing goes to voicemail on a mobile, to the machine on a landline, and a pager shows a number',()=>{
  const mobile=career(2020);const c=Co.ring(mobile);
  C.endWeek(mobile);Co.ring(mobile);
  assert.equal(c.status,'missed');assert.equal(c.to,'voicemail');
  assert.ok(Co.waiting(mobile).includes(c));

  const home=career(1984);const h=Co.ring(home);
  assert.equal(h.mode,'call');Co.decline(home,h.id);
  assert.equal(h.to,'machine');assert.equal(Co.missedTo(home),'machine');
  const played=Co.play(home);assert.deepEqual(played.map(x=>x.id),[h.id]);assert.equal(Co.waiting(home).length,0);

  const pg=career(1994);const p=Co.ring(pg);
  assert.equal(p.mode,'page');assert.match(p.number,/^555-0\d{3}$/);assert.equal(p.number,Co.number(p.from));
  Co.decline(pg,p.id);assert.equal(p.status,'paged');assert.deepEqual(Co.pages(pg),[p]);
  Co.callBack(pg,p.id);assert.equal(p.status,'answered');
  assert.match(Co.history(pg)[0].line,/Answered/);
});

test('a rival calls you out over a diss, ahead of anything else, and the history keeps it',()=>{
  const s=career(2020);diss(s);
  const c=Co.ring(s);
  assert.equal(c.from,'saint');assert.match(c.text,/Paper Crown/);assert.equal(c.act.kind,'rival');
  Co.answer(s,c.id);assert.equal(s.rivals.rel.saint.seen,true);
  const next=Co.ring(s);assert.match(next.key,/^iv:/);
  Co.decline(s,next.id);
  assert.deepEqual(Co.history(s).map(x=>x.from),[next.from,'saint']);
  assert.equal(Co.monthSummary(s,0).missed,1);
});

test('nothing rings while Tez is still walking you through the start',()=>{
  const s=career(2020);s.guide={step:0,skipped:false};
  assert.equal(Co.ring(s),null);
});

test('a label meeting and Theo with an offer both ring',()=>{
  const s=career(2020);
  s.deal={label:'sterling',meeting:{kind:'budget',month:0,expires:2},meetingSeen:false};
  s.labels.offers.push({id:'crown-0',label:'crown',month:0,expires:3,summary:'Standard deal: 70% royalty.'});
  const keys=Co.candidates(s).map(x=>x.key);
  assert.ok(keys.some(k=>k.startsWith('meet:sterling')));
  assert.ok(keys.includes('offer:crown-0'));
  const m=Co.candidates(s).find(x=>x.act.kind==='meeting');
  Co.ring(s);Co.answer(s,m.key);assert.equal(s.deal.meetingSeen,true);
});

test('send() is the one way to send something new, and it shows up in the inbox and the event list',()=>{
  const s=career(2020);
  const m=Co.send(s,{from:'electronics',name:'Electronics store',text:'Your order is in.',priority:2,appointment:{week:3,what:'pickup'}});
  const t=Box.thread(s,'electronics');
  assert.equal(t.messages[0].text,'Your order is in.');assert.equal(t.unread,1);
  Box.read(s,'electronics');assert.equal(m.unread,false);
  Co.ring(s);
  const ev=Co.events(s);
  for(const k of ['message','invite','call'])assert.ok(ev.some(e=>e.kind===k),k);
  for(const e of ev)for(const f of ['kind','from','priority','expiresWeek','appointment'])assert.ok(f in e,f);
});

test('contacts carry when you were last in touch',()=>{
  const s=career(2020);diss(s);s.month=3;s.rivals.rel.saint.incoming.month=3;
  const c=Co.ring(s);Co.answer(s,c.id);
  const saint=Co.contacts(s).find(x=>x.id==='saint');
  if(saint)assert.equal(saint.last,3);
  assert.equal(Co.lastCall(s,'saint'),3);
});
