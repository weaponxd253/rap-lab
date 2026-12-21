import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from './career.js';
import * as B from './beats.js';
import * as D from './song-drafts.js';
import * as T from './takes.js';
import * as L from './lyric-library.js';
import * as R from './rivals.js';
import {freshBuild} from './model.js';
const foundation=JSON.parse(readFileSync(new URL('./assets/lyrics/packs/legacy-001.json',import.meta.url),'utf8'));
const review=JSON.parse(readFileSync(new URL('./assets/lyrics/review/starter-001.draft.json',import.meta.url),'utf8'));
L.installLyricPacks([foundation,review],{allowDraft:true});
const career=()=>Object.assign(C.startCareer(freshBuild(),{artistId:'notebook-test'}),{startYear:2026,cash:10000,actionsLeft:99,energy:100});
const plain=s=>JSON.parse(JSON.stringify(s));
test('draft creation and unfinished work persist as additive, versioned JSON without spending money or actions',()=>{
  const s=career(),cash=s.cash,actions=s.actionsLeft,d=D.createDraft(s);const section=d.sections[0],option=D.optionsFor(s,d,section.id).options[0].entry;
  D.choosePassage(s,d.id,section.id,option.id);assert.equal(s.cash,cash);assert.equal(s.actionsLeft,actions);const restored=plain(s),again=D.find(restored,d.id);assert.deepEqual(again.sections,d.sections);assert.equal(again.instrumental.id,'house');assert.ok(D.readiness(s,d));
});
test('save failures and stale draft revisions preserve lyrics, wallet, history and action counts',()=>{
  const s=career(),d=D.createDraft(s),section=d.sections[0],choice=D.optionsFor(s,d,section.id).options[0].entry;
  const before=plain(s);assert.throws(()=>D.choosePassage(s,d.id,section.id,choice.id,{persist:()=>false}));assert.deepEqual(s,before);
  assert.throws(()=>D.updateBrief(s,d.id,{concept:'legacy'},{expectedRevision:99}),/changed/);assert.deepEqual(s,before);
});
test('all concepts/styles/tones and three approaches use the same persisted brief and remain changeable',()=>{
  const s=career(),d=D.createDraft(s);D.updateBrief(s,d.id,{concept:'heartbreak',secondaryConcept:'identity',style:'melodic-rap',tone:'melancholy',approach:'spontaneous',allowExplicit:false});assert.equal(d.concept,'heartbreak');assert.equal(d.approach,'spontaneous');
  assert.ok(D.optionsFor(s,d,d.sections[0].id).options.length,'development workbook has relevant heartbreak lyrics');
  D.updateBrief(s,d.id,{concept:'ambition',style:'old-school',approach:'assisted'});assert.equal(d.style,'old-school');
});
test('assisted writing produces a coherent complete draft and does not add unrelated lyrics to fill a shortage',()=>{
  const s=career(),d=D.createDraft(s);D.fillDraft(s,d.id);assert.equal(D.readiness(s,d),null);assert.equal(d.status,'ready');assert.ok(d.sections.every(section=>D.sectionLines(section)===section.target));
  const empty=D.createDraft(s,{concept:'redemption'});D.fillDraft(s,empty.id);assert.ok(D.readiness(s,empty));assert.ok(empty.shortage);assert.equal(empty.sections[0].entries.length,0);
});
test('sections can be added, removed, reordered, repeated and made optional without a fixed commercial form',()=>{
  const s=career(),d=D.createDraft(s,{structure:'cypher'});assert.equal(d.sections.length,1);
  D.changeStructure(s,d.id,{kind:'add',sectionType:'instrumental-break'});assert.equal(d.sections[1].target,0);
  D.changeStructure(s,d.id,{kind:'add',sectionType:'guest-verse',target:4});const guest=d.sections[2];D.changeStructure(s,d.id,{kind:'optional',sectionId:guest.id});
  D.changeStructure(s,d.id,{kind:'move',sectionId:guest.id,direction:-1});assert.equal(d.sections[1].id,guest.id);
  D.fillDraft(s,d.id);assert.equal(D.readiness(s,d),null);D.changeStructure(s,d.id,{kind:'repeat',sectionId:d.sections[0].id});assert.equal(d.sections[1].repeatOf,d.sections[0].id);
  D.changeStructure(s,d.id,{kind:'remove',sectionId:guest.id});assert.ok(!d.sections.includes(guest));
});
test('revisions retain alternatives and favorites; chosen text survives future library changes',()=>{
  const s=career(),d=D.createDraft(s),sec=d.sections[0],first=D.optionsFor(s,d,sec.id).options[0].entry;
  D.choosePassage(s,d.id,sec.id,first.id);D.favorite(s,first);const original=sec.entries[0].lines;
  const replacement=D.optionsFor(s,d,sec.id,{replaceIndex:0,refresh:3}).options.find(x=>x.entry.id!==first.id)?.entry??first;
  D.choosePassage(s,d.id,sec.id,replacement.id,{replaceIndex:0});assert.deepEqual(sec.alternatives[0].entry.lines,original);D.removePassage(s,d.id,sec.id,0);D.restoreAlternative(s,d.id,sec.id,1);assert.deepEqual(sec.entries[0].lines,original);assert.equal(D.ensure(s).favorites[0].id,first.id);
  const snapshot=plain(d);L.installLyricPacks([{entries:[]}]);assert.deepEqual(d,snapshot);L.installLyricPacks([foundation,review],{allowDraft:true});
});
test('completion spends one writing action, keeps lyrics/hooks separate and can save revisions without a second charge',()=>{
  const s=career(),d=D.createDraft(s);D.fillDraft(s,d.id);const actions=s.actionsLeft,song=D.finishDraft(s,d.id);assert.equal(s.actionsLeft,actions-C.actionCost('write'));assert.ok(song.lines.length);assert.equal(song.status,'written');assert.ok(song.parts.lyrics>=0&&song.parts.hook>=0);assert.equal(song.parts.delivery,undefined);assert.equal(song.parts.production,undefined);
  assert.ok(song.parts.lyrics<=C.strength(s.build,C.SONG_TYPES.lyrical.recipe)+15,'writing decisions stay bounded around the existing attribute skill scale');
  const once=s.actionsLeft;D.finishDraft(s,d.id);assert.equal(s.actionsLeft,once);assert.equal(s.songs.length,1);
  D.updateBrief(s,d.id,{title:'Revised title'});assert.match(D.recordingBlocked(s,song),/revised/);D.finishDraft(s,d.id);assert.equal(song.title,'Revised title');assert.equal(s.actionsLeft,once);
});
test('incomplete published drafts are blocked at recording while pre-9.3 songs remain recordable',()=>{
  const s=career(),d=D.createDraft(s);assert.throws(()=>D.finishDraft(s,d.id),/Write|Finish/);assert.equal(s.songs.length,0);
  D.fillDraft(s,d.id);const song=D.finishDraft(s,d.id);D.removePassage(s,d.id,d.sections[0].id,0);const cash=s.cash,actions=s.actionsLeft;assert.throws(()=>C.record(s,song.id,()=>.5),/revised/);assert.equal(s.cash,cash);assert.equal(s.actionsLeft,actions);
  const old={id:999,title:'Old save',type:'lyrical',pen:.5,status:'written'};s.songs.push(old);assert.equal(D.recordingBlocked(s,old),null);C.record(s,old.id,()=>.5);assert.equal(old.status,'recorded');
});
test('recording uses the selected licensed instrumental and freezes written text without overwriting lyrics/hook quality',()=>{
  const s=career(),offer=B.catalogue(s,'tez')[0];B.buy(s,offer.id);const d=D.createDraft(s,{instrumentalId:offer.id,structure:'cypher'});D.fillDraft(s,d.id);const song=D.finishDraft(s,d.id),lines=plain(song.lines),parts={...song.parts};
  C.record(s,song.id,()=>.5);assert.equal(song.beat.id,offer.id);assert.ok(song.producerCredits.length);assert.equal(d.status,'recorded');assert.deepEqual(song.lines,lines);assert.equal(song.parts.lyrics,parts.lyrics);assert.equal(song.parts.hook,parts.hook);assert.throws(()=>D.updateBrief(s,d.id,{title:'Overwrite'}),/Recorded/);
});
test('custom structures feed the existing take engine with finite delivery and no invented extra verses',()=>{
  const s=career(),d=D.createDraft(s,{structure:'cypher'});D.fillDraft(s,d.id);const song=D.finishDraft(s,d.id),sections=T.sections(song);assert.equal(sections.length,1);assert.equal(sections[0].lines.length,8);
  const plays=Object.fromEntries(sections.map(sec=>[sec.id,.8]));assert.ok(Number.isFinite(T.delivery(s.build,B.house('lyrical',s),plays,sections).take));
  T.startSession(s,song.id);assert.ok(Number.isFinite(T.sessionDelivery(s).take),'the booth estimate supports authored section IDs before any take');
  s.pendingTake.sections[0].best=.8;assert.equal(T.sessionDelivery(s).take,T.delivery(s.build,T.sessionBeat(s),plays,sections).take);
  const result=T.finishSession(s,()=>.5);assert.equal(result.status,'recorded');assert.ok(Number.isFinite(result.parts.delivery));
});
test('archived and recorded drafts remain browsable; archived work can be restored',()=>{
  const s=career(),d=D.createDraft(s);D.archiveDraft(s,d.id);assert.equal(d.status,'archived');assert.throws(()=>D.updateBrief(s,d.id,{title:'No'}),/Restore/);D.restoreDraft(s,d.id);assert.equal(d.status,'draft');assert.ok(D.find(plain(s),d.id));
});
test('NPC creation uses the same library and own attributes with bounded complete persistent drafts',()=>{
  const s=career();R.ensure(s);const r=R.ROSTER[0],song={id:'npc:lyric-test',title:'NPC',beat:{id:'npc-beat',genre:'boom-bap'},critic:77};const cash=s.cash,actions=s.actionsLeft;
  assert.equal(D.attachAssistedLyrics(s,song,{artistId:r.id,attributes:r.ratings,personality:r.personality,npc:true}),true);assert.equal(song.lyricDraft.completed,true);assert.ok(song.lines.length<=40);assert.equal(song.lyricCredits[0].artistId,r.id);assert.equal(s.cash,cash);assert.equal(s.actionsLeft,actions);assert.equal(song.critic,77);assert.deepEqual(plain(song).lines,song.lines);
});
test('development Draft content cannot be recorded after switching to an approved-only runtime',()=>{
  const s=career(),d=D.createDraft(s,{concept:'heartbreak',style:'melodic-rap',structure:'narrative'});for(const section of d.sections)D.changeStructure(s,d.id,{kind:'length',sectionId:section.id,target:2});D.fillDraft(s,d.id);assert.ok(d.sections.some(sec=>sec.entries.some(e=>e.status==='draft')));
  L.installLyricPacks([foundation]);assert.match(D.readiness(s,d),/development-only/i);L.installLyricPacks([foundation,review],{allowDraft:true});
});
test('assistance reports sparse themes rather than repeating a verse passage automatically',()=>{
  const s=career(),d=D.createDraft(s,{concept:'heartbreak',style:'melodic-rap'});D.fillDraft(s,d.id);const section=d.sections[0];assert.equal(section.entries.length,1);assert.match(d.shortage,/Distinct passages/);
  D.choosePassage(s,d.id,section.id,section.entries[0].id);assert.equal(D.sectionLines(section),4,'explicit callbacks remain possible');
});
test('clean variants replace explicit text and content restrictions apply to saved passages',()=>{
  const s=career();L.installLyricPacks([{entries:[{id:'variant-explicit',packId:'test',type:'bar',lines:['Original explicit-version placeholder'],concepts:['ambition'],explicit:true,status:'approved',cleanVariantId:'variant-clean'},
    {id:'variant-clean',packId:'test',type:'bar',lines:['Original clean-version placeholder'],concepts:['ambition'],explicit:false,status:'approved',variantOf:'variant-explicit'}]}]);
  const d=D.createDraft(s,{allowExplicit:true,structure:'cypher'}),section=d.sections[0];D.changeStructure(s,d.id,{kind:'length',sectionId:section.id,target:1});D.choosePassage(s,d.id,section.id,'variant-explicit');D.updateBrief(s,d.id,{allowExplicit:false});assert.match(D.readiness(s,d),/explicit passages/);
  D.choosePassage(s,d.id,section.id,section.entries[0].cleanVariantId,{replaceIndex:0});assert.equal(D.readiness(s,d),null);assert.equal(section.entries[0].explicit,false);L.installLyricPacks([foundation,review],{allowDraft:true});
});
test('saved classic diss sessions preserve original mechanics, lyric snapshots and duplicate-completion protection',async()=>{
  const W=await import('./songwriting.js'),s=career();R.ensure(s);const session=W.start(s,'diss',{target:'saint',strategy:'lyrical'},()=>.5);session.persistentId='legacy-writing:test';session.id=session.persistentId;session.status='draft';D.ensure(s).legacySessions.push(session);W.simulate(session,s.build,.8,()=>.5);
  const copy=plain(s),restored=D.ensure(copy).legacySessions[0],song=W.finish(copy,restored,()=>.5),actions=copy.actionsLeft;assert.equal(song.type,'diss');assert.equal(song.target,'saint');assert.ok(song.lyricDraft.completed);assert.equal(song.lyricDraft.sections[0].entries.length,4);
  assert.equal(W.finish(copy,restored,()=>.5).id,song.id);assert.equal(copy.actionsLeft,actions);D.archiveDraft(copy,restored.id);D.restoreDraft(copy,restored.id);assert.equal(restored.status,'ready');
});
