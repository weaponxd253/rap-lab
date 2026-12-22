import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,PRESETS} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as W from './songwriting.js';
import {moments,careerSubjects} from './story.js';
import {PHRASES,CARDS} from './writing-data.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
const build=id=>({...freshBuild(),picks:{...PRESETS.find(p=>p.id===id).picks}});
const career=(id='all-rounder')=>{const s=C.startCareer(build(id));R.ensure(s);L.ensure(s);return s;};
const ph=text=>PHRASES.find(p=>p.text===text).id;
const cardId=text=>CARDS.find(c=>c.text===text).id;
const hookSession=(picks,groove='bounce',bank='money')=>({type:'commercial',ctx:{},picks,groove,bank,subject:bank});

test('Find the Hook: a phrase that comes back, in the pocket, with a title drop',()=>{
  const b=build('artistry'),G=W.GAMES.commercial;
  const pay=ph('Paper, paper'),count=ph('Count it up, count it up'),money=ph('Money on my mind all the time'),get=ph('Get the money, get the money');
  const callback=G.score(hookSession([pay,count,'r0',money]),b).sections[0].parts;
  const allNew=G.score(hookSession([pay,count,get,money]),b).sections[0].parts;
  const allSame=G.score(hookSession([pay,'r0','r0','r0']),b).sections[0].parts;
  assert.ok(callback.repetition>allNew.repetition&&callback.repetition>allSame.repetition);
  assert.equal(callback.title,1,'"Paper, paper" twice is a title drop');assert.equal(allNew.title,.5);
  // The pocket: a 4-syllable line sits in a heavy groove, not a half-time one.
  const heavy=G.score(hookSession([pay],'heavy'),b).sections[0].parts.rhythm,half=G.score(hookSession([pay],'half'),b).sections[0].parts.rhythm;
  assert.ok(heavy>half);
  // How it's sung has to suit the chorus.
  const lines=W.chorus(hookSession([pay,count,'r0',money]));
  assert.ok(W.contourFits('call',lines,'bounce'));assert.ok(W.contourFits('earworm',lines,'bounce'));
  assert.ok(!W.contourFits('singsong',lines,'bounce'));
});

test('Find the Hook: a whole session, titled after its hook; Hitmaking opens the bigger ways to sing it',()=>{
  const s=career('artistry'),r=seeded(4),x=W.start(s,'commercial',{},r);
  assert.ok(x.groove);W.chooseSubject(x,s.build,'money',r);
  W.pick(x,s.build,x.offers.find(id=>PHRASES.find(p=>p.id===id)?.title)??x.offers[0],r);
  assert.ok(x.offers.includes('r0'),'line 2 offers to repeat line 1');
  W.pick(x,s.build,x.offers[0],r);W.pick(x,s.build,'r0',r);W.pick(x,s.build,x.offers[0],r);
  assert.ok(x.offers.includes('anthem')&&x.offers.includes('earworm'));
  const rookie=career('custom'),y=W.start(rookie,'commercial',{},r);W.chooseSubject(y,rookie.build,'money',r);
  while(y.picks.length<4)W.pick(y,rookie.build,y.offers[0],r);
  assert.deepEqual(y.offers,['chant','singsong']);
  assert.equal(W.item(x,'rise').text,'Build to the top','a contour is not a repeat');
  W.pick(x,s.build,'earworm',r);
  const song=W.finish(s,x,r);
  assert.equal(song.type,'commercial');assert.equal(song.notebook.game,'Find the Hook');
  assert.equal(song.title,song.title.replace(/[,.!?]/g,''),'a clean title');assert.ok(song.parts.hook>0);
});

test('Break the Pattern: some cards click, some clash, and Creativity shows you which',()=>{
  const dream=CARDS.find(c=>c.text==='A city that only exists at 3 a.m.'),slow=CARDS.find(c=>c.text==='Half-time crawl'),sprint=CARDS.find(c=>c.text==='Double-time sprint');
  assert.equal(W.chemistry(dream,slow),1);
  const pianoRain=CARDS.find(c=>c.text==='Detuned piano and rain');assert.equal(W.chemistry(sprint,pianoRain),-1);
  const s={type:'experimental',ctx:{},picks:[dream.id]};
  assert.deepEqual(W.hints(s,build('custom'),slow.id),[],'no creativity, no hints');
  assert.equal(W.hints(s,build('artistry'),slow.id)[0].chem,1);
  const clicks={...s,picks:[dream.id,slow.id,cardId('A music box played backwards')]},clashes={...s,picks:[cardId('Rush hour in slow motion'),sprint.id,cardId('Detuned piano and rain')]};
  assert.ok(W.GAMES.experimental.score(clicks).play>W.GAMES.experimental.score(clashes).play);
  const st=career('artistry'),r=seeded(2),x=W.start(st,'experimental',{},r);
  assert.equal(x.step,'slots','no subject to pick');
  while(x.step==='slots')W.pick(x,st.build,x.offers[0],r);
  assert.equal(W.finish(st,x,r).type,'experimental');
});

test('The Counterattack: ammunition comes from the real rivalry, and rumours are flagged',()=>{
  const s=career('pen');s.fans=100000;s.month=10;s.rivals.cast.saint.label='foundation';
  const rel=R.relation(s,'saint');rel.incoming={title:'Footnotes',month:9,score:60,strategy:'lyrical'};
  rel.rounds=[{month:6,winner:'you',title:'X',yourTitle:'Y',yours:70,theirs:60,by:'you'}];
  const t=W.topics(s,'saint'),ids=t.map(x=>x.id);
  for(const id of ['answer','won','label','small','rep0'])assert.ok(ids.includes(id),id);
  assert.ok(t.find(x=>x.id==='answer').fresh);assert.ok(t.some(x=>!x.true),'some rumours');
  assert.ok(t.find(x=>x.id==='answer').text.includes('Footnotes'));
  assert.equal(W.startBlocked(s,'diss',{target:'saint',strategy:'live'}),'Pick a strategy.');
  const r=seeded(5),x=W.start(s,'diss',{target:'saint',strategy:'personal'},r);
  assert.equal(x.step,'slots');assert.ok(x.offers.some(id=>t.find(q=>q.id===id).kind==='secret'),'personal gets personal lines');
  // Pick rumours where offered, to test the receipts.
  while(x.step==='slots')W.pick(x,s.build,x.offers.find(id=>!t.find(q=>q.id===id).true)??x.offers[0],r);
  const song=W.finish(s,x,r);
  assert.equal(song.type,'diss');assert.equal(song.target,'saint');assert.equal(song.strategy,'personal');
  assert.ok(song.fabricated>=1);
  C.record(s,song.id,r);const respect=s.respect;
  R.releaseDiss(s,song.id,()=>0.01);
  assert.ok(song.diss.caught,'caught with a low roll');assert.ok(s.log.some(l=>/receipts/.test(l.text)));
  assert.ok(s.respect<respect+10);
});

test('your career becomes material: moments from songs, deals, rounds and milestones',()=>{
  const s=career('pen'),r=seeded(3);
  const a=C.draft(s,'commercial',{hitmaking:1},r,{title:'Blew Up'});a.status='released';a.releasedMonth=4;a.breakout=true;
  s.month=6;C.milestone(s,'broke');
  s.pastDeals=[{label:'sterling',signed:8,ended:14,reason:'dropped'}];
  const rel=R.relation(s,'nyx');rel.rounds=[{month:15,winner:'you'}];
  s.month=16;s.fans=50000;
  const m=moments(s),kinds=m.map(x=>x.kind);
  for(const k of ['start','first-song','first-release','breakout','broke','signed','dropped','beat','fans'])assert.ok(kinds.includes(k),k);
  assert.deepEqual(m.map(x=>x.month),[...m.map(x=>x.month)].sort((p,q)=>p-q),'in order');
  const subs=careerSubjects(s);assert.ok(subs.length>=1&&subs.length<=3);assert.ok(subs.every(x=>x.bank&&x.career));
});

test('milestones are recorded as they happen: first show, a turned-down label, going broke',()=>{
  const s=career('industry'),r=seeded(1);
  C.startShow(s);C.finishShow(s,{grade:'B',performance:.6,hype:0,respect:0},r);
  assert.ok(s.milestones.some(m=>m.kind==='first-show'&&m.crowd>0));
  C.startShow(s);C.finishShow(s,{grade:'B',performance:.6,hype:0,respect:0},r);
  assert.equal(s.milestones.filter(m=>m.kind==='first-show').length,1);
  s.labels.offers.push({id:1,label:'neon',type:'single',expires:5,terms:{}});K.decline(s,1);
  assert.ok(s.milestones.some(m=>m.kind==='declined'&&m.label==='neon'));
  s.cash=-500;C.endMonth(s,r);assert.ok(s.milestones.some(m=>m.kind==='broke'));
});

test('Tell Your Story: real moments in order beat shuffled ones, and fresh ones please critics',()=>{
  const s=career('pen'),r=seeded(6);
  const a=C.draft(s,'commercial',{hitmaking:1},r);a.status='released';a.releasedMonth=6;a.breakout=true;
  s.month=4;C.milestone(s,'broke');s.month=10;s.fans=20000;
  const pool=W.storyPool(s),id=k=>pool.find(c=>c.kind===k).id,G=W.GAMES.storytelling;
  const inOrder={type:'storytelling',ctx:{},pool,picks:[id('start'),id('broke'),id('breakout'),id('fans')]};
  const shuffled={...inOrder,picks:[id('fans'),id('breakout'),id('start'),id('broke')]};
  assert.ok(G.score(inOrder).play>G.score(shuffled).play+.2);
  assert.equal(G.score(inOrder).sections[0].parts.chronology,1);
  assert.ok(!('chronology' in G.score({...inOrder,picks:[id('start')]}).sections[0].parts));
  // A whole session, kept: a storytelling song.
  const x=W.start(s,'storytelling',{},r);
  while(x.step==='slots')W.pick(x,s.build,x.offers.find(o=>pool.find(c=>c.id===o)?.real)??x.offers[0],r);
  const song=W.finish(s,x,r);
  assert.equal(song.type,'storytelling');assert.ok(song.story>=1);
  // Quick write works for the new type too, and critics like it more than a commercial song.
  assert.equal(C.write(s,'storytelling',r).type,'storytelling');
  assert.ok(C.SONG_TYPES.storytelling.critic>C.SONG_TYPES.commercial.critic);
});

test('a song about something that just happened gets a nod from critics',()=>{
  const s=career('pen'),r=seeded(8);s.month=5;C.milestone(s,'broke');s.month=6;
  const x=W.start(s,'lyrical',{},r),sub=x.subjects.find(o=>o.career);
  assert.ok(sub,'a career subject is offered');assert.equal(sub.label,'Behind on Rent');
  W.chooseSubject(x,s.build,sub.id,r);while(x.step==='slots')W.pick(x,s.build,x.offers[0],r);
  const song=W.finish(s,x,r);
  assert.equal(song.authentic,W.AUTHENTIC_BONUS);assert.equal(song.subject,'money');assert.equal(song.inspiration,'Behind on Rent');
});

test('every new game: a decent session matches Quick write, playing well beats it, careless play costs',()=>{
  const r=seeded(11);
  for(const type of ['commercial','storytelling','diss','experimental']){
    const b=build('all-rounder'),avg=acc=>{let n=0,q=0;for(let i=0;i<160;i++){const o=W.outcome(W.simulateSession(b,acc,r,null,type,i),b);n+=o.pen*100-o.quick;}return n/160;};
    const mid=avg(.6),best=avg(1),worst=avg(0);
    assert.ok(Math.abs(mid)<=3,`${type}: decent ${mid.toFixed(1)} from quick`);
    assert.ok(best>=2.5&&best<=15,`${type}: best +${best.toFixed(1)}`);
    assert.ok(worst<-3,`${type}: careless ${worst.toFixed(1)}`);
  }
});
