// Answering back (docs/dialogue-plan.md, slice 4): short replies, promises and apologies.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as I from './inbox.js';
import * as Ind from './industry.js';
import * as L from './labels.js';
import * as PR from './producer-relations.js';
import * as R from './rivals.js';
import * as Rep from './replies.js';

const drafts=fs.readdirSync('content/dialogue').flatMap(d=>fs.readdirSync(`content/dialogue/${d}`).flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/${d}/${f}`)).entries));
const career=()=>{const s=C.startCareer({name:'Nova Kane',picks:{},scene:'New York'},{artistId:'reply',startYear:1996});R.ensure(s);L.ensure(s);s.month=30;s.fans=5e4;s.respect=60;s.cash=5e4;return s;};
const on=f=>{const was=Rep.REPLY.on;Rep.REPLY.on=true;D.install(drafts,{allowDrafts:true});try{return f();}finally{Rep.REPLY.on=was;D.install([]);}};
const hear=(s,kind,situation,from)=>{const x=D.speak(s,kind,situation,from,{},{where:'phone',unread:true});assert.ok(x,`${kind} ${situation}`);return x;};
const say=(s,x,id)=>Rep.reply(s,x.n,id);

test('switched off, nobody can be answered',()=>{const was=Rep.REPLY.on;Rep.REPLY.on=false;D.install(drafts,{allowDrafts:true});try{const s=career(),x=hear(s,'studio','small-talk','tez');assert.deepEqual(Rep.options(s,x),[]);assert.throws(()=>say(s,x,'thanks'));}finally{Rep.REPLY.on=was;D.install([]);}});
test('every reply has words, an effect and somebody who can answer it',()=>{
  for(const k of Rep.answerable){const [kind,situation]=k.split(':');assert.ok(D.KINDS[kind]?.situations.includes(situation),k);}
  for(const [id,x]of Object.entries(Rep.REPLIES)){assert.ok(x.label&&x.did,id);assert.ok(D.KINDS.answers.situations.includes(x.answer),id);assert.ok(drafts.filter(e=>e.kind==='answers'&&e.situations.includes(x.answer)).length>=3,x.answer);}
  for(const s of ['kept','broke'])assert.ok(drafts.some(e=>e.kind==='answers'&&e.situations.includes(s)&&!e.voices.length&&!e.explicit),s);
});
test('you answer once, while it\'s fresh, and they say something back',()=>on(()=>{
  const s=career(),x=hear(s,'producer','strong-hook','tez'),was=Ind.rel(s,'tez').trust;
  assert.deepEqual(I.replies(s,'tez').map(o=>o.id).slice(0,2),[`say:${x.n}:both`,`say:${x.n}:thanks`]);
  const r=say(s,x,'thanks');assert.ok(r.said);assert.equal(Ind.rel(s,'tez').trust,was+2);assert.throws(()=>say(s,x,'thanks'),/passed/);
  assert.deepEqual(I.thread(s,'tez').messages.filter(m=>m.src==='dialogue').map(m=>m.ref.situation),['thanks','strong-hook'],'newest first');
  const y=hear(s,'producer','strong-hook','tez');s.month+=Rep.FRESH+1;assert.deepEqual(Rep.options(s,y),[]);
}));
test('kind words stop counting after twice a year with the same person',()=>on(()=>{
  const s=career(),was=Ind.rel(s,'tez').trust;for(let i=0;i<5;i++){s.month++;const x=D.ensure(s).lines.push({n:1000+i,month:s.month,id:'x',vars:{},kind:'producer',situation:'strong-hook',from:'tez',where:'studio'})&&s.dialogue.lines.at(-1);say(s,x,'thanks');}
  assert.equal(Ind.rel(s,'tez').trust,was+4);
}));
test('an apology clears the air with a producer, and a second one is worth less',()=>on(()=>{
  const s=career();PR.event(s,'metro','disagreement','a','x');Ind.change(s,'metro',{resentment:20});const x=hear(s,'studio','clash','metro'),a=Ind.rel(s,'metro');
  say(s,x,'sorry');const b=Ind.rel(s,'metro');assert.ok(b.resentment<=a.resentment-6&&b.trust>a.trust);assert.equal(PR.relationship(s,'metro').history[0].kind,'apology');
  s.month+=3;const y={n:900,month:s.month,id:'x',vars:{},kind:'studio',situation:'clash',from:'metro',where:'studio'};s.dialogue.lines.push(y);say(s,y,'sorry');assert.equal(Ind.rel(s,'metro').resentment,b.resentment-2);
}));
test('a promise kept is worth trust, and a broken one costs more than it paid',()=>on(()=>{
  const promise=()=>{const s=career(),x=hear(s,'studio','first-time','tez');say(s,x,'promise-song');return s;};
  const s=promise(),was=Ind.rel(s,'tez').trust;assert.equal(Rep.owed(s)[0].left,6);Rep.did(s,'song','otis');assert.equal(Rep.owed(s).length,1,'with somebody else it doesn\'t count');
  Rep.did(s,'song','tez');assert.equal(Rep.owed(s).length,0);assert.equal(Ind.rel(s,'tez').trust,was+Rep.KEPT.trust);assert.match(s.log[0].text,/and you did/);
  const q=promise(),old=Ind.rel(q,'tez').trust;q.month+=6;Rep.monthly(q);assert.equal(Rep.owed(q).length,1,'the last month still counts');q.month++;Rep.monthly(q);
  assert.equal(Rep.owed(q).length,0);assert.equal(Ind.rel(q,'tez').trust,old+Rep.BROKEN.trust);assert.ok(-Rep.BROKEN.trust>Rep.KEPT.trust);
  assert.equal(q.dialogue.lines.at(-1).situation,'broke');
}));
test('the game itself notices: rest, a record together, a release, a feature and the Underground',()=>on(()=>{
  const s=career();s.dialogue=null;D.ensure(s).promises=[{id:1,k:'rest',who:'tez',month:30,due:32}];s.energy=50;C.rest(s);assert.equal(s.dialogue.promises[0].done,'kept');
  const src=fs.readFileSync('career.js','utf8');for(const k of ['song','feature','room','release','rest'])assert.match(src,new RegExp(`Replies\\.did\\(state,'${k}'`),k);
}));
test('nobody holds you to what became impossible',()=>on(()=>{
  const s=career();D.ensure(s).promises=[{id:1,k:'release',who:'exec:sterling',month:30,due:36}];s.deal=null;const was=s.log.length;Rep.monthly(s);assert.equal(s.dialogue.promises[0].done,'moot');assert.equal(s.log.length,was);
}));
test('what you tell somebody, they ask about later, once, and nobody else knows',()=>on(()=>{
  const s=career();PR.ensure(s,'otis').chemistry=70;Ind.change(s,'otis',{trust:70});s.songs.push(...[1,25,26].map(id=>({id,title:'x',status:'recorded',writtenMonth:id,beat:{id:'q',producer:'otis'}})));
  const x=hear(s,'studio','opening-up','otis');say(s,x,'share');assert.equal(s.dialogue.told[0].who,'otis');
  let asked=0;for(let i=0;i<14;i++){s.month++;Rep.monthly(s);const l=s.dialogue.lines.at(-1);if(l.situation==='asked-after'&&l.month===s.month){asked++;assert.equal(l.from,'otis');assert.match(D.render(l),/you|were/);}}assert.equal(asked,1);
}));
test('fire back and it heats up, let it go and it cools',()=>on(()=>{
  const heat=id=>{const s=career();R.relation(s,'saint').intensity=40;const x=hear(s,'rivalry','taunt','saint');say(s,x,id);return R.relation(s,'saint').intensity;};
  assert.ok(heat('back')>40);assert.ok(heat('calm')<40);
}));
test('someone waiting for a decision comes first, and old saves open',()=>on(()=>{
  const s=career();hear(s,'friends','proud','young-kade');R.message(s,'young-kade','Let me open for you.','ask');assert.deepEqual(I.replies(s,'young-kade').map(x=>x.id),['kade-yes','kade-no']);
  const old=career();delete old.dialogue;Rep.monthly(old);Rep.did(old,'rest');assert.deepEqual(Rep.owed(old),[]);assert.ok(Array.isArray(I.replies(old,'tez')));
}));
