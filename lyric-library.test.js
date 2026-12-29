import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as L from './lyric-library.js';
import {freshBuild} from './model.js';
const foundation=JSON.parse(readFileSync(new URL('./assets/lyrics/packs/legacy-001.json',import.meta.url),'utf8'));
const review=JSON.parse(readFileSync(new URL('./assets/lyrics/review/starter-001.draft.json',import.meta.url),'utf8'));
const state=extra=>({build:freshBuild(),startYear:2026,month:0,cash:1000,songs:[],stats:{},...extra});
const entry=(id,extra={})=>({id,packId:'test',type:'bar',lines:[`An original test line ${id}`],concepts:['ambition'],status:'approved',...extra});
test('the released foundation and workbook development pack preserve IDs, ordered lines and approval status',()=>{
  assert.equal(foundation.entries.length,199);assert.equal(review.entries.length,38);assert.equal(review.entries[0].id,'RC2-L0001');assert.equal(review.entries.at(-1).id,'RC2-L0038');
  assert.ok(review.entries.every(e=>e.status==='draft'));assert.equal(review.entries[0].lines.length,2);assert.equal(review.entries.find(e=>e.id==='RC2-L0023').lines.length,4);
  L.installLyricPacks([foundation,review]);assert.equal(L.lyricEntries().length,199);L.installLyricPacks([foundation,review],{allowDraft:true});assert.equal(L.lyricEntries().length,237);
});
test('optional metadata defaults safely and invalid schemas cannot replace a valid library',()=>{
  L.installLyricPacks([foundation]);const n=L.lyricEntries().length;
  const old=L.normalizeEntry({id:'older',text:'I write the next page'});assert.equal(old.type,'bar');assert.equal(old.eraFrom,1984);assert.equal(old.explicit,false);assert.equal(old.syllablesEstimated,true);assert.ok(old.syllables[0]>0);
  for(const bad of [entry('bad',{type:'unknown'}),entry('bad',{requirements:{bogus:10}}),entry('bad',{requirements:{lyricism:101}}),entry('bad',{eraFrom:2020,eraTo:1984}),entry('bad',{styles:['unknown']}),entry('bad',{explicit:'No'})])assert.throws(()=>L.installLyricPacks([{entries:[bad]}]));
  assert.equal(L.lyricEntries().length,n);assert.throws(()=>L.installLyricPacks([{entries:[entry('same'),entry('same')]}]),/Duplicate/);
});
test('content policy includes Draft only on enabled local development hosts and can switch back safely',async()=>{
  const manifest={approvedPacks:['packs/legacy-001.json'],developmentPacks:['review/starter-001.draft.json']};
  const fetched=[],fetcher=async path=>{fetched.push(path);return {ok:true,json:async()=>path.endsWith('manifest.json')?manifest:path.includes('review/')?review:foundation};};
  L.installLyricPacks([foundation]);await L.loadLyricLibrary({fetcher,location:{hostname:'localhost'},allowDraft:true});assert.equal(L.lyricLibraryStatus().drafts,38);
  fetched.length=0;await L.loadLyricLibrary({fetcher,location:{hostname:'game.example'},allowDraft:true});assert.equal(L.lyricLibraryStatus().drafts,0);assert.ok(!fetched.some(p=>p.includes('review')));
  await L.loadLyricLibrary({fetcher,location:{hostname:'localhost'},allowDraft:false});assert.equal(L.lyricLibraryStatus().drafts,0);
});
test('missing packs keep the released foundation and offer a retry instead of replacing words silently',async()=>{
  L.installLyricPacks([foundation]);await assert.rejects(()=>L.loadLyricLibrary({fetcher:async()=>({ok:false}),location:{hostname:'localhost'}}),/unavailable/);assert.equal(L.lyricEntries().length,199);assert.ok(L.lyricLibraryStatus().error);
});
test('era, attributes, explicit content, career events, target and region remain hard restrictions',()=>{
  const rows=[entry('good'),entry('future',{eraFrom:2030}),entry('past',{eraTo:1990}),entry('advanced',{requirements:{wordplay:99}}),entry('explicit',{explicit:true}),entry('event',{careerTriggers:['betrayed']}),entry('region',{regions:['London']}),entry('target',{targetId:'saint'})];
  L.installLyricPacks([{entries:rows}]);const ctx=L.lyricContext(state());assert.deepEqual(L.selectLyrics(ctx,{count:5}).options.map(o=>o.entry.id),['good']);
  assert.match(L.eligibility(L.lyricById('advanced'),ctx),/wordplay 99/);ctx.allowExplicit=true;assert.equal(L.eligibility(L.lyricById('explicit'),ctx),null);
  ctx.evidence.add('betrayed');assert.equal(L.eligibility(L.lyricById('event'),ctx),null);ctx.target='saint';assert.equal(L.eligibility(L.lyricById('target'),ctx),null);
});
test('selection is seeded, context-aware and never broadens unrelated concepts or hard restrictions',()=>{
  L.installLyricPacks([{entries:[entry('a'),entry('b',{styles:['trap'],tones:['melancholy']}),entry('wrong',{concepts:['heartbreak']}),entry('intro',{sections:['intro']})]}]);
  const ctx=L.lyricContext(state());assert.deepEqual(L.selectLyrics(ctx,{seed:'fixed'}),L.selectLyrics(ctx,{seed:'fixed'}));assert.ok(L.selectLyrics(ctx).options.every(o=>['a','b'].includes(o.entry.id)));
  const missing=L.selectLyrics({...ctx,concept:'legacy'});assert.equal(missing.options.length,0);assert.match(missing.reason,/No eligible/);
  assert.ok(L.selectLyrics(ctx).broadened,'style/tone may broaden while concept stays relevant');
});
test('repeated material is downweighted, rather than permanently deleted',()=>{
  L.installLyricPacks([{entries:[entry('a'),entry('b')]}]);const fresh=L.lyricContext(state()),used={...fresh,usage:{a:{selected:100,lastReleasedMonth:0}}};
  let initial=0,repeated=0;for(let i=0;i<80;i++){initial+=L.selectLyrics(fresh,{seed:String(i),count:1}).options[0].entry.id==='a';repeated+=L.selectLyrics(used,{seed:String(i),count:1}).options[0].entry.id==='a';}
  assert.ok(repeated<initial);L.installLyricPacks([{entries:[entry('a')]}]);assert.equal(L.selectLyrics(used).options.length,1);
});
test('language feedback distinguishes tagged rhymes, possible near rhymes and creative free connections',()=>{
  const a=L.normalizeEntry(entry('a',{lines:['We keep a light'],rhymeGroups:['ight']})),b=L.normalizeEntry(entry('b',{lines:['We ride tonight'],rhymeGroups:['ight'],devices:['internal','assonance']}));
  const ctx={...L.lyricContext(state()),previous:[a],pattern:'free'};const f=L.passageFeedback(b,ctx);assert.equal(f.rhyme.kind,'end rhyme');assert.equal(f.rhyme.approximate,false);assert.ok(f.internal&&f.assonance);
  assert.equal(L.rhymeConnection(a,L.normalizeEntry(entry('near',{lines:['I finish right']}))).approximate,true);
  assert.ok(Number.isFinite(f.artistry)&&Number.isFinite(f.hookPotential));
});
test('career references require existing recorded evidence',()=>{
  assert.ok(!L.careerEvidence(state()).has('betrayed'));
  const evidence=L.careerEvidence(state({pastDeals:[{reason:'bought'}],liveBadges:{'sold-out':{month:1}},rivals:{rel:{'young-kade':{status:'rival',mutual:10,intensity:40,incoming:{title:'A diss'},rounds:[{by:'battle',winner:'them'}]}}},politics:{history:[{id:'producers'}]}}));
  for(const event of ['left-label','first-sold-out-show','betrayed','active-rivalry','diss-received','lost-rap-battle','label-disagreement'])assert.ok(evidence.has(event),event);
});
test('a title taken from a line never stops in the middle of a thought',()=>{
  const {titleFrom,lyricEntries}=L;
  for(const [line,title] of [["Paper's only paper and it burns","Paper's only paper"],['Every brick I laid, I laid it on my own','Every brick I laid'],['Give me eight bars and a kick drum','Give me eight bars'],
    ['Money in the mattress cause the bank said no','Money in the mattress'],['Run it back','Run it back'],['No','No'],['They said slow down, I sped up','They said slow down']])assert.equal(titleFrom(line),title);
  for(const e of lyricEntries())for(const line of e.lines){const t=titleFrom(line);assert.ok(t.length>0&&t.split(' ').length<=5,line);}
});
test('writing a section for you never opens with a passage that nothing left can finish',()=>{
  const two=entry('two',{type:'couplet',lines:['One plain line','Another plain line']}),four=entry('four',{type:'four-bars',lines:['First line here','Second line here','Third line here','Fourth line here']});
  L.installLyricPacks([{entries:[two,four]}]);const ctx=L.lyricContext({build:freshBuild(),startYear:2026,month:0,songs:[],stats:{}},{concept:'ambition',section:'verse',remaining:4});
  for(let i=0;i<12;i++)assert.deepEqual(L.selectLyrics(ctx,{seed:`s${i}`,distinct:true}).options.map(o=>o.entry.id),['four']);
  // Picking for yourself, you can still say a passage twice, and a section nothing can finish still gets what there is.
  assert.equal(L.selectLyrics(ctx,{seed:'s'}).options.length,2);
  L.installLyricPacks([{entries:[two]}]);assert.deepEqual(L.selectLyrics(ctx,{distinct:true}).options.map(o=>o.entry.id),['two']);
});
