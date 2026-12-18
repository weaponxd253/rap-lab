import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as N from './indie.js';
import * as X from './inbox.js';

const career=(era='2020s',month=0)=>{const b=freshBuild();b.era=era;const s=Object.assign(C.startCareer(b),{month});R.ensure(s);L.ensure(s);N.ensure(s);return s;};

test('the device in your hand and how a message arrives follow the year',()=>{
  const s=career('1980s');
  assert.equal(X.device(s).id,'landline');assert.equal(X.via(s,0),'Answering machine');
  assert.equal(X.device(s,1988).id,'pager');assert.equal(X.device(s,1995).id,'brick');assert.equal(X.device(s,2001).id,'flip');
  assert.equal(X.device(s,2010).id,'smartphone');assert.equal(X.device(s,2030).id,'modern');
  s.month=18*12;assert.equal(X.via(s,s.month),'Text');assert.equal(X.via(s,s.month,true),'Email','business mail goes to email');
  assert.equal(X.via(s,4*12),'Page');
  const now=career('2020s');assert.equal(X.via(now,0),'Notification');assert.equal(X.via(now,0,true),'Notification');
});
test('every store becomes a thread per contact, and reading one marks it read where it is stored',()=>{
  const s=career('2010s');
  R.message(s,'rico-v','Saw the numbers. Cute.');
  s.labels.messages.unshift({month:0,label:'crown',text:'Theo again. Crown is listening.',unread:true});
  s.deal={label:'crown',satisfaction:66};
  const exec=L.label('crown').exec.name;
  s.labels.messages.unshift({month:0,label:'crown',text:`${exec}: Good first week. Keep it moving.`,unread:true});
  s.indie.messages.unshift({month:0,text:'Julian Hale. Let\'s talk.',unread:true,choice:'hire'});
  const t=X.threads(s),ids=t.map(x=>x.id);
  for(const id of [R.DAY_ONE,L.SCOUT.id,'exec:crown',N.MANAGER.id])assert.ok(ids.includes(id),id);
  assert.equal(X.thread(s,'exec:crown').messages[0].text,'Good first week. Keep it moving.','the name is the sender, not the text');
  assert.equal(X.thread(s,L.SCOUT.id).messages[0].via,'DM');assert.equal(X.thread(s,'exec:crown').messages[0].via,'Email');
  const before=X.unreadMessages(s);assert.ok(before>=4);
  X.read(s,R.DAY_ONE);
  assert.ok(s.rivals.messages.filter(m=>m.from===R.DAY_ONE).every(m=>!m.unread));
  assert.ok(s.rivals.messages.some(m=>m.unread),'other rivals stay unread');
  X.read(s,'exec:crown');assert.equal(s.labels.messages[0].unread,false);assert.equal(s.labels.messages[1].unread,true,'Theo\'s stays unread');
  assert.ok(X.unreadMessages(s)<before);
});
test('Tez writes into the hub, and his unread tip counts until it is read',()=>{
  const s=career();s.guide={step:0,unread:'hello'};s.messages=[{from:'producer',month:0,text:'Yo. It\'s Tez.'}];
  assert.equal(X.thread(s,'tez').unread,1);X.read(s,'tez');assert.equal(s.guide.unread,null);assert.equal(X.thread(s,'tez').unread,0);
});
test('a gig slot every week, an interview invite each month open for six weeks, and they run out',()=>{
  const s=career();
  const first=X.invites(s);
  assert.ok(first.some(x=>x.kind==='gig'&&x.weeksLeft===0),'the open slot is for this week');
  const iv=first.find(x=>x.kind==='interview');assert.ok(iv);assert.equal(iv.weeksLeft,X.INVITE_WEEKS.interview-1);
  assert.equal(X.badge(s),X.unreadMessages(s)+2);X.readInvites(s);assert.equal(X.badge(s),X.unreadMessages(s));
  s.week=1;X.refresh(s);
  assert.ok(s.inbox.invites.find(x=>x.id==='gig:0').expired,'last week\'s gig is gone');
  assert.ok(s.inbox.invites.some(x=>x.id==='gig:1'));
  assert.equal(s.inbox.invites.filter(x=>x.kind==='interview'&&!x.expired&&!x.used).length,1,'one interview invite at a time');
  assert.throws(()=>X.useInvite(s,'gig:0'),/run out/);
  X.spend(s,'gig');assert.ok(s.inbox.invites.find(x=>x.id==='gig:1').used);
  s.month=1;s.week=1;X.refresh(s);assert.ok(!s.inbox.invites.find(x=>x.kind==='interview'&&x.month===0).expired,'still open in week 6');
  s.week=2;X.refresh(s);assert.ok(s.inbox.invites.find(x=>x.kind==='interview'&&x.month===0).expired,'an unanswered interview invite expires after six weeks');
  s.month=9;X.refresh(s);assert.ok(!s.inbox.invites.some(x=>x.month===0),'old invites are cleared out');
  // An old save's invite, with only a month, still runs out by the month.
  const t=career();t.inbox={version:X.VERSION,invites:[{id:'gig:old',kind:'gig',from:'underground',month:0,expires:0,used:false,expired:false,unread:false}]};
  t.week=3;X.refresh(t);assert.ok(!t.inbox.invites.find(x=>x.id==='gig:old').expired);
  t.month=1;t.week=0;X.refresh(t);assert.ok(t.inbox.invites.find(x=>x.id==='gig:old').expired);
  const old=C.startCareer(freshBuild());assert.equal(old.inbox,undefined);X.refresh(old);assert.equal(old.inbox.version,X.VERSION,'an old save gets an inbox the first time it is looked at');
});
test('contacts carry a number and a word for where you stand',()=>{
  const s=career();const c=X.contacts(s),tez=c.find(x=>x.id==='tez'),kade=c.find(x=>x.id===R.DAY_ONE);
  assert.ok(tez);assert.equal(kade.n,80);assert.equal(kade.word,'Day one');
  s.indie.messages.unshift({month:0,text:'Hi',unread:true,choice:'hire'});s.indie.offered=0;
  assert.ok(X.contacts(s).some(x=>x.id===N.MANAGER.id));
  s.media={last:{corner:0},traits:{},stances:{},press:[],sparks:[]};assert.ok(X.contacts(s).some(x=>x.id==='host:ray'&&x.group==='Media'));
  assert.equal(X.word(85),'Tight');assert.equal(X.word(0),'Strangers');
});
test('replies: Kade\'s ask, Julian\'s offer and a private call to a rival',()=>{
  const s=career();s.fans=5000;
  R.message(s,R.DAY_ONE,'Let me open for you?','ask');
  assert.deepEqual(X.replies(s,R.DAY_ONE).map(r=>r.id),['kade-yes','kade-no']);
  R.answerKade(s,true);assert.deepEqual(X.replies(s,R.DAY_ONE),[]);
  s.indie.messages.unshift({month:0,text:'Hi',unread:true,choice:'hire'});s.indie.offered=0;
  const j=X.replies(s,N.MANAGER.id).map(r=>r.id);if(N.managerCard(s).offer)assert.deepEqual(j,['hire','decline']);
  R.goAt(s,'rico-v','shot','Who?',null);
  const r=X.replies(s,'rico-v');assert.equal(r[0].id,'reach');assert.ok(r[0].blocked,'needs mutual respect first');
});
