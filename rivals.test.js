import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from './career.js';
import * as I from './interview.js';
import * as R from './rivals.js';
import {ATTRIBUTES,freshBuild,applyPreset} from './model.js';

const seq=(...v)=>{let i=0;return ()=>v[i++%v.length];};
function career(preset){let b=freshBuild();if(preset)b=applyPreset(b,preset);b.name='Ink';const s=C.startCareer(b,{artistId:'a'});R.ensure(s);return s;}
const spark=(s,kind,extra={})=>{I.ensureMedia(s).sparks.unshift({month:s.month,outlet:'drop',outletName:'The Drop',audience:20000,host:'danny',kind,say:'…',landed:true,...extra});};

test('every rival has portraits, full ratings and a real personality',()=>{
  const ids=new Set(ATTRIBUTES.map(a=>a.id));
  for(const r of R.ROSTER){
    assert.equal(readFileSync(new URL(r.portraits,import.meta.url)).toString('ascii',8,12),'WEBP',r.id);
    assert.deepEqual(Object.keys(r.ratings).sort(),[...ids].sort(),r.id);
    assert.ok(R.PERSONALITIES[r.personality],r.id);
    for(const k of Object.keys(r.lines))assert.ok(k==='any'||k==='publicity'||r.triggers.includes(k),`${r.id}: ${k}`);
  }
  assert.ok(!R.CAST.some(r=>r.id==='bishop'),'Bishop waits for record labels');
});
test('a new career starts with your day one, and an old save gets the cast on load',()=>{
  const s=career();
  assert.deepEqual(R.rivalries(s).map(c=>[c.id,c.levelLabel]),[['young-kade','Day one']]);
  assert.equal(R.unseen(s),1,'Kade has texted');
  assert.equal(R.scene(s).length,R.CAST.length-1);
  const old=C.startCareer(freshBuild());assert.equal(old.rivals,undefined);
  R.ensure(old);assert.ok(old.rivals.cast.nyx);
});
test('levels follow intensity',()=>{
  const lv=n=>R.level({intensity:n}).label;
  assert.equal(lv(0),'Neutral');assert.equal(lv(29),'Competitive');assert.equal(lv(55),'Public beef');assert.equal(lv(95),'Career-defining feud');
});
test('what you say on air can start a beef with whoever it hits',()=>{
  const s=career();s.fans=2000;
  spark(s,'challenge');R.monthly(s,()=>0);   // every roll succeeds: the likeliest rival answers
  const rel=s.rivals.rel.nyx;
  assert.ok(rel,'Nyx takes a freestyle challenge personally');
  assert.ok(rel.intensity>=15&&rel.pending);assert.match(rel.pending.text,/smoke/);
  assert.match(s.log.find(e=>e.text.startsWith('Nyx')).text,/The Drop/);
  assert.equal(s.media.sparks[0].read,true,'a spark is only read once');
});
test('a superstar ignores an unknown, and sometimes nobody bites',()=>{
  const s=career();
  spark(s,'best',{landed:false});R.monthly(s,()=>.99);
  assert.ok(!s.rivals.rel['rico-v']&&!s.rivals.rel['king-dre']);
  assert.match(s.log.map(e=>e.text).join('\n'),/Nobody bit/);
});
test('the next interview asks about the rival, and your answer moves the rivalry',()=>{
  const s=career('pen');s.fans=2000;spark(s,'ghostwriter');R.monthly(s,()=>0);
  const id=R.hotTopic(s,'corner');assert.ok(id);
  const before=s.rivals.rel[id].intensity;
  I.startInterview(s,'corner',seq(.5));
  assert.equal(s.pendingInterview.questions[0],'rival');
  const q=I.current(s);
  assert.match(q.text,/On the record|said/);
  assert.deepEqual(q.options.map(o=>o.approach),['confront','diplomatic','challenge','dismiss']);
  assert.ok(q.options[0].say.includes(R.rival(id).name));
  const r=I.answer(s,1,()=>0);   // take the high road, and it lands
  assert.equal(r.rival.move,'diplomatic');
  const rel=s.rivals.rel[id];
  assert.ok(rel.intensity<before);assert.equal(rel.pending,null);assert.ok(rel.awaiting);
  while(I.current(s))I.answer(s,0,()=>.5);
  if(I.freestyleOffered(s))I.declineFreestyle(s);
  const out=I.finish(s,null,()=>.5);
  assert.match(out.headline,/high road/);
});
test('Danny trades his bait for the beef, and a challenge gets an answer',()=>{
  const s=career();s.fans=2000;spark(s,'challenge');R.monthly(s,()=>0);
  s.songs.push({id:99,title:'Test',status:'released',releasedMonth:s.month,monthlyStreams:100,discoveryStreams:50,fanStreams:50,totalStreams:0,quality:60});
  I.startInterview(s,'drop',seq(.3,.7));
  const qs=s.pendingInterview.questions;
  assert.ok(qs.includes('rival'));assert.ok(!qs.some(q=>q.startsWith('bait')));
  while(I.current(s)){const c=I.current(s);I.answer(s,c.options.findIndex(o=>o.approach==='challenge')>=0?2:0,()=>0);}
  I.finish(s,null,()=>.5);
  C.endMonth(s);R.monthly(s,()=>0);
  assert.equal(s.rivals.rel.nyx.battle,'accepted','Nyx accepts any challenge');
});
test('ignoring and reaching out',()=>{
  const s=career();s.fans=2000;spark(s,'challenge');R.monthly(s,()=>0);
  assert.equal(R.card(s,'nyx').canIgnore,true);
  R.ignore(s,'nyx');assert.equal(s.rivals.rel.nyx.pending,null);
  assert.throws(()=>R.ignore(s,'nyx'));
  assert.match(R.reachOutBlocked(s,'nyx'),/mutual respect/);
  s.rivals.rel.nyx.mutual=70;s.rivals.rel.nyx.intensity=40;
  assert.equal(R.reachOutBlocked(s,'nyx'),null);
  assert.equal(R.reachOut(s,'nyx',()=>0),true);
  assert.equal(s.rivals.rel.nyx.intensity,20);
  assert.match(R.reachOutBlocked(s,'nyx'),/this month/);
});
test('beef cools when nobody feeds it, and attention gets you heard',()=>{
  const s=career();s.fans=2000;spark(s,'challenge');R.monthly(s,()=>0);
  const rel=s.rivals.rel.nyx,start=rel.intensity;
  s.month++;R.monthly(s,()=>.99);
  assert.ok(rel.intensity<start);
  s.month+=2;R.monthly(s,()=>.99);assert.equal(rel.pending,null,'an unanswered comment goes stale');
});
test('your day one: put him on, or he starts keeping score',()=>{
  const yes=career();yes.fans=5000;R.monthly(yes,()=>.99);
  assert.ok(R.kadeAsk(yes));
  R.answerKade(yes,true);assert.ok(R.afterShow(yes,200)>0);assert.equal(yes.rivals.rel['young-kade'].status,'friend');
  const no=career();no.fans=5000;R.monthly(no,()=>.99);
  R.answerKade(no,false);
  const rel=no.rivals.rel['young-kade'];
  assert.equal(rel.status,'rival');assert.equal(R.card(no,'young-kade').personality,'Grudge Holder');
  const quiet=career();quiet.fans=5000;R.monthly(quiet,()=>.99);quiet.month+=2;R.monthly(quiet,()=>.99);
  assert.equal(quiet.rivals.rel['young-kade'].status,'rival','leaving him on read counts as no');
});
test('public opinion starts from the size of each side',()=>{
  const s=career();s.fans=500;spark(s,'fluke');R.monthly(s,()=>0);
  const id=Object.keys(s.rivals.rel).find(k=>k!=='young-kade');
  const o=R.opinion(s,id);assert.ok(o>3&&o<50,`an unknown starts behind: ${o}`);
});

// ---------- diss tracks ----------
function dissOut(s,id,strategy,random=()=>.5){
  const song=R.writeDiss(s,id,strategy,random);s.cash+=1000;s.actionsLeft=3;s.energy=100;
  C.record(s,song.id,random);s.actionsLeft=3;s.energy=100;
  return R.releaseDiss(s,song.id,random);
}
test('a diss is written against a strategy and aimed at someone',()=>{
  const s=career('pen');
  assert.throws(()=>R.writeDiss(s,'young-kade','lyrical'),/target/,'not at your day one while he is a friend');
  assert.throws(()=>R.writeDiss(s,'nyx','live'),/performed/);
  const song=R.writeDiss(s,'nyx','lyrical',()=>.5);
  assert.equal(song.type,'diss');assert.equal(song.target,'nyx');assert.match(song.title,/Nyx/);
  assert.ok(song.pen>.7,'a pen artist writes lyrical disses well, even on an off day (this roll is one)');
  assert.equal(C.songType(song).label,'Diss track');
  assert.ok(R.dissAdvice(s,'rico-v').some(n=>/never even hear/.test(n)));
});
test('a diss starts a rivalry, and the rival answers it or loses by silence',()=>{
  const s=career('pen');s.fans=5000;
  const song=dissOut(s,'nyx','lyrical');
  const rel=s.rivals.rel.nyx;assert.ok(rel.open);assert.ok(song.diss.score>0);
  R.monthly(s,()=>0);   // she hears it and answers
  assert.equal(rel.open,null);assert.equal(rel.rounds.length,1);
  assert.ok(['you','them'].includes(rel.rounds[0].winner));
  assert.match(s.log.find(e=>/Round 1/.test(e.text)).text,/Nyx/);
  const quiet=career('pen');quiet.fans=5000;dissOut(quiet,'saint','lyrical');
  R.monthly(quiet,seq(0,.99,.99));   // heard it, chose silence
  assert.equal(quiet.rivals.rel.saint.rounds[0].winner,'you');
});
test('a superstar never hears an unknown',()=>{
  const s=career('pen');dissOut(s,'rico-v','lyrical');
  R.monthly(s,()=>.99);
  assert.equal(s.rivals.rel['rico-v'].rounds.length,0);assert.match(s.log.map(e=>e.text).join('\n'),/never even heard/);
});
test('their diss: answer fast and the timing helps; leave it and the round is theirs',()=>{
  const make=()=>{const s=career('pen');s.fans=5000;const rel=R.relation(s,'king-dre');rel.intensity=60;rel.touched=-1;R.monthly(s,()=>0);return s;};
  const s=make();const rel=s.rivals.rel['king-dre'];
  assert.ok(rel.incoming,'King Dre drops a diss on a hot beef');
  assert.match(I.startInterview(s,'corner',seq(.5))&&I.current(s).text,/King Dre/);
  s.pendingInterview=null;
  const song=dissOut(s,'king-dre','lyrical');
  assert.equal(song.diss.timing,8);assert.equal(rel.incoming,null);assert.equal(rel.rounds.length,1);
  const late=make();late.month+=2;R.monthly(late,()=>.99);
  assert.equal(late.rivals.rel['king-dre'].rounds.at(-1).winner,'them');
});
test('losing to someone much smaller is a national embarrassment',()=>{
  const s=career();s.fans=2e6;s.respect=60;
  Object.assign(R.relation(s,'young-kade'),{status:'rival',mutual:30});
  dissOut(s,'young-kade','lyrical',()=>.01);
  const before=s.respect;
  s.rivals.rel['young-kade'].open.score=0;
  R.monthly(s,()=>0);
  const last=s.rivals.rel['young-kade'].rounds.at(-1);
  assert.equal(last.winner,'them');assert.ok(s.respect<before-6);
  assert.match(s.log.map(e=>e.text).join('\n'),/national embarrassment/);
});
test('rivalries end, and the ending counts in your legacy',()=>{
  const s=career('pen');s.fans=5000;
  const rel=R.relation(s,'nyx');rel.rounds=[{winner:'you'},{winner:'you'},{winner:'you'}];rel.lastRound=0;rel.swing=40;rel.intensity=30;
  const before=C.legacy(s).dimensions.influence;
  s.month=4;R.monthly(s,()=>.99);
  assert.equal(rel.status,'settled');assert.equal(rel.ending.label,'Lyrical victory');assert.equal(R.card(s,'nyx').levelLabel,'Lyrical victory');
  const L=C.legacy(s);assert.ok(L.dimensions.influence>=before);assert.deepEqual(L.rivalries,[{name:'Nyx',label:'Lyrical victory',record:'3–0'}]);
  spark(s,'challenge');R.monthly(s,()=>0);assert.equal(rel.status,'rival','it can start again');
});
test('reaching out after a real beef ends in reconciliation',()=>{
  const s=career();const rel=R.relation(s,'saint');rel.rounds=[{winner:'them'}];rel.intensity=30;rel.mutual=90;
  assert.equal(R.reachOut(s,'saint',()=>0),true);
  assert.equal(rel.ending.kind,'reconciled');
});

// ---------- battles ----------
const play=(build,accuracy)=>C.simulatedFreestyle(build,accuracy);
test('Nyx is the battle specialist; a rival who can\'t freestyle is beatable',()=>{
  const avg=id=>{let n=0;for(let i=0;i<200;i++)n+=R.rivalPerformance(id).performance;return n/200;};
  assert.ok(avg('nyx')>.85,`Nyx averages an S or close: ${avg('nyx')}`);
  assert.ok(avg('saint')<avg('nyx')-.1);
});
test('you challenge, they accept, you battle: it counts as a round',()=>{
  const s=career();s.fans=3000;
  assert.match(R.battleBlocked(s,'nyx'),/No battle/);
  R.relation(s,'nyx').battle='accepted';
  R.startBattle(s,'nyx','underground');
  assert.equal(C.blocked(s,'write'),'Finish the battle first.');
  const out=R.finishBattle(s,{...play(s.build,1),hype:20},()=>.5);
  assert.equal(s.pendingBattle,null);assert.equal(s.rivals.rel.nyx.battle,null);
  assert.equal(s.rivals.rel.nyx.rounds.length,1);assert.equal(out.winner,s.rivals.rel.nyx.rounds[0].winner);
  assert.ok(out.theirGrade&&out.line);
  assert.match(s.log.find(e=>/Round 1/.test(e.text)).text,/battle at the Underground/);
});
test('a perfect verse beats Saint; a bad one loses to Nyx',()=>{
  const s=career('industry');s.fans=3000;
  R.relation(s,'saint').battle='accepted';R.startBattle(s,'saint','onair');
  assert.equal(R.finishBattle(s,{...play(s.build,1),hype:20},()=>.5).winner,'you');
  R.relation(s,'nyx').battle='accepted';s.actionsLeft=3;s.energy=100;R.startBattle(s,'nyx');
  assert.equal(R.finishBattle(s,{...play(s.build,.3),hype:6},()=>.5).winner,'them');
});
test('Nyx throws down challenges; ignoring one counts as ducking',()=>{
  const s=career();s.fans=3000;const rel=R.relation(s,'nyx');rel.intensity=40;rel.touched=-1;
  R.monthly(s,()=>.01);assert.equal(rel.battle,'offered');
  const before=s.respect;s.month+=2;R.monthly(s,()=>.99);
  assert.equal(rel.battle,null);assert.ok(s.respect<before);
  rel.battle='offered';R.declineBattle(s,'nyx');assert.equal(rel.battle,null);
});
test('walking off forfeits, and a live diss goes out as a round',()=>{
  const s=career();s.fans=3000;R.relation(s,'nyx').battle='accepted';R.startBattle(s,'nyx');
  R.forfeitBattle(s);assert.equal(s.rivals.rel.nyx.rounds.at(-1).winner,'them');
  s.actionsLeft=3;s.energy=100;
  R.startBattle(s,'crash','underground','live');
  const out=R.finishBattle(s,{...play(s.build,.9),hype:15},()=>.5);
  assert.equal(out.kind,'live');assert.ok(s.rivals.rel.crash.open,'Crash answers at the end of the month');
});

// ---------- the living industry ----------
test('rivals feud with each other, trade rounds and end it',()=>{
  const s=career();
  R.monthly(s,()=>.001);   // every roll hits: the first pair starts a feud
  const f=R.feuds(s)[0];assert.ok(f);assert.deepEqual([f.a,f.b],['saint','rico-v']);
  assert.match(s.rivals.news[0].text+s.rivals.news.map(n=>n.text).join(' '),/jingles/);
  for(let i=0;i<4;i++){s.month++;R.monthly(s,seq(.001,.5,.5,.5,.5,.5,.5,.5));}
  assert.ok(f.rounds>=2,'they keep trading');
  f.intensity=5;s.month++;R.monthly(s,()=>.99);
  assert.ok(f.ending,'a cold feud ends');assert.equal(R.feudOf(s,'saint'),null);
});
test('a public loss can change a rival',()=>{
  const s=career();R.monthly(s,()=>.001);const f=R.feuds(s)[0];
  f.score={saint:0,'rico-v':3};f.intensity=5;s.month++;R.monthly(s,()=>.99);
  assert.equal(f.ending,'won');assert.equal(s.rivals.cast.saint.personality,'grudge');
});
test('interviews ask you to pick a side, and picking one makes an enemy',()=>{
  const s=career('pen');R.monthly(s,()=>.001);const f=R.feuds(s)[0];f.intensity=50;
  assert.equal(R.hotFeud(s).key,f.key);
  I.startInterview(s,'corner',seq(.5));
  const qi=s.pendingInterview.questions.indexOf('feud');assert.ok(qi>=0);
  while(s.pendingInterview.answers.length<qi)I.answer(s,0,()=>.5);
  const q=I.current(s);
  assert.deepEqual(q.options.map(o=>o.label),['Side with Saint','Side with Rico V','Play peacemaker','Keep it close']);
  I.answer(s,0,()=>.01);
  assert.ok(s.rivals.rel.saint.mutual>35);assert.ok(s.rivals.rel['rico-v'].intensity>0);assert.equal(s.rivals.rel['rico-v'].awaiting.move,'confront');
  assert.equal(R.hotFeud(s),null,'asked once per feud');
});
test('a good word can end someone else\'s war',()=>{
  const s=career();R.monthly(s,()=>.001);const f=R.feuds(s)[0];f.intensity=30;
  R.takeSide(s,f.key,'mediate',true);
  assert.equal(f.ending,'squashed');assert.ok(f.broker);assert.match(s.rivals.news[0].text,/brokered/);
});
