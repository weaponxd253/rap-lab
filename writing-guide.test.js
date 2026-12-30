import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as Art from './artistry.js';
import * as D from './song-drafts.js';
import * as G from './writing-guide.js';
import {applyPreset,freshBuild} from './model.js';
const career=(id='pen')=>{const s=C.startCareer(applyPreset(freshBuild(),id),{startYear:2004});Art.ensure(s);s.actionsLeft=7;s.energy=100;return s;};
const start=async(s,type='lyrical')=>D.find(s,(await D.createDraft(s,{type})).id);
const pick=async(s,d,section)=>{const o=D.optionsFor(s,d,section.id).options[0];await D.choosePassage(s,d.id,section.id,o.entry.id);return D.find(s,d.id);};

test('the notebook always says where you are, how much is left and what to do next',async()=>{
  const s=career();let d=await start(s),step=()=>G.nextStep(d,at,{blocked:D.readiness(s,d)}),at=d.sections[0].id;
  assert.deepEqual(Object.values(G.sectionNames(d)),['Verse 1','Hook','Verse 2']);
  assert.equal(step().text,'Verse 1: pick your next line, 4 bars to go.');assert.equal(step().ready,false);
  while(D.sectionLines(d.sections[0])<4)d=await pick(s,d,d.sections[0]);
  let p=G.progress(d,at);assert.equal(p.done,4);assert.equal(p.target,12);assert.equal(p.rows[0].full,true);assert.equal(p.next.kind,'hook');assert.equal(step().text,'Verse 1 is done. Hook is next.');
  await D.fillDraft(s,d.id);d=D.find(s,d.id);p=G.progress(d,at);assert.equal(p.done,12);assert.equal(p.next,null);
  assert.equal(step().ready,true);assert.match(step().text,/Keep the song/);
  assert.equal(G.nextStep(d,at,{spend:'You\'re out of actions.'}).ready,false,'a week with no room for it isn\'t ready');
  await D.finishDraft(s,d.id);d=D.find(s,d.id);assert.equal(step().text,'Kept and ready to record.');
});
test('the feedback has words, one suggestion, and points at a line you can revise',async()=>{
  for(const id of ['pen','mic','artistry','custom'])for(const type of ['lyrical','commercial','storytelling','experimental']){
    const s=career(id);let d=await start(s,type);const empty=G.feedback(d,D.evaluateDraft(s,d),{concept:'Ambition'});
    assert.ok(empty.rows.every(r=>r.value==null&&r.word==='Not started'));assert.match(empty.tip.text,/ambition/);
    assert.equal(empty.rows.some(r=>r.id==='hook'),d.sections.some(D.isHook),'no hook row for a song without one');
    for(const x of [...d.sections])while(D.sectionLines(D.find(s,d.id).sections.find(y=>y.id===x.id))<x.target)d=await pick(s,d,D.find(s,d.id).sections.find(y=>y.id===x.id));
    const f=D.evaluateDraft(s,d),g=G.feedback(d,f,{concept:'Ambition'});assert.ok(g.rows.every(r=>r.value!=null&&r.word&&r.word!=='Not started'));assert.ok(g.tip.text);
    if(g.tip.sectionId!=null)assert.ok(d.sections.find(x=>x.id===g.tip.sectionId).entries[g.tip.index]);
    assert.equal(g.rows[0].value,f.lyrics,'the same number the song gets');
  }
  assert.deepEqual([90,79,60,52].map(G.word),['Excellent','Good','Fair','Needs work']);
});
test('a hook written first leads back to the first verse',async()=>{
  const s=career();let d=await start(s,'commercial');const hook=d.sections[1];while(D.sectionLines(d.sections[1])<4)d=await pick(s,d,d.sections[1]);
  assert.equal(G.progress(d,hook.id).next.id,d.sections[0].id);
});
test('a weak hook under strong verses is what gets mentioned, and a rookie at their best isn\'t told to do better',async()=>{
  const s=career();let d=await start(s);while(D.sectionLines(d.sections[1])<4)d=await pick(s,d,d.sections[1]);while(D.sectionLines(d.sections[0])<4)d=await pick(s,d,d.sections[0]);
  const f={versed:true,hooked:true,lyrics:79,hook:52,all:8,own:8,best:{lyrics:100,hook:70},coherence:79,originality:100},g=G.feedback(d,f);
  assert.match(g.tip.text,/verses are strong, but the hook/);assert.equal(d.sections.find(x=>x.id===g.tip.sectionId).kind,'hook');
  assert.equal(G.feedback(d,{...f,lyrics:49,best:{lyrics:50,hook:54}}).rows[0].word,'Your best yet');
});
test('letting your artist write is a convenience, never somebody else\'s work',async()=>{
  const s=career();let d=await start(s);await D.fillDraft(s,d.id);d=D.find(s,d.id);assert.deepEqual(d.collaborators,[]);
  const song=await D.finishDraft(s,d.id),kept=s.songs.find(x=>x.id===song.id);assert.deepEqual(kept.lyricCredits,[{artistId:s.artistId,role:'writer'}]);
});
test('first-song tips stop once a song is kept, or when they\'re put away',async()=>{
  const s=career();assert.equal(G.tipsOn(s),true);G.hideTips(s);assert.equal(G.tipsOn(s),false);
  const t=career(),d=await start(t);assert.equal(G.tipsOn(t),true);await D.fillDraft(t,d.id);await D.finishDraft(t,d.id);assert.equal(G.tipsOn(t),false);
});
test('a finished song that can\'t be kept says why, and offers the one thing that helps',async()=>{
  const s=career();let d=await start(s);const block=o=>G.keepBlock(s,D.find(s,d.id),o);
  assert.deepEqual(block(),{left:12},'bars still to write are counted, not explained');
  await D.fillDraft(s,d.id);assert.equal(block(),null);
  const reads=(o,reason,detail,id)=>{const b=block(o);assert.match(b.reason,reason);assert.match(b.detail,detail);assert.equal(b.fix.id,id);assert.ok(b.fix.label);};
  s.actionsLeft=0;reads({},/No actions left/,/saved\. Start a new week, then keep the song/,'end');
  reads({verb:'hand it in'},/No actions/,/then hand it in/,'end');assert.equal(block({spend:false}),null,'sending it again is free');
  s.actionsLeft=3;s.energy=8;reads({},/takes 20 energy and you have 8/,/Rest, then/,'rest');
  s.actionsLeft=1;reads({},/Too tired/,/new week brings energy/,'end');
  s.actionsLeft=3;s.energy=25;assert.equal(G.weekBlock(s),null);assert.match(G.weekBlock(s,{extra:10}).reason,/takes 30 energy/);
  s.energy=100;s.pendingTake={};reads({},/recording session/,/Finish the session/,'take');delete s.pendingTake;
  s.pendingShow={};reads({},/Finish the show/,/saved/,'leave');delete s.pendingShow;
  D.find(s,d.id).instrumental={...D.find(s,d.id).instrumental,id:'gone'};reads({},/beat is used up/,/rights/,'beat');
  D.find(s,d.id).sections[0].entries[0].explicit=true;D.find(s,d.id).allowExplicit=false;reads({},/explicit/,/clean version/,'explicit');
  await assert.rejects(async()=>D.finishDraft(s,d.id),/explicit/,'the note and the rule agree');
});
