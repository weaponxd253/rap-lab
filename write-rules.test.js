import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from './career.js';
import * as D from './song-drafts.js';
import * as Library from './lyric-library.js';
import {applyPreset,freshBuild} from './model.js';
import {seeded} from './beats.js';
import {passageCraft} from './lyric-craft.js';
import {WRITING,writeLevel,assistLevel,verseRange,HOOK_RANGE} from './write-rules.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
Library.installLyricPacks(read('./assets/lyrics/manifest.json').approvedPacks.map(p=>read(`./assets/lyrics/${p}`)));
const choosing=f=>{const was=WRITING.choosing;WRITING.choosing=true;try{return f();}finally{WRITING.choosing=was;}};
const career=(id='pen',n=0)=>{const s=C.startCareer(applyPreset(freshBuild(),id));s.artistId=`w${n}`;return s;};
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,line=(text,extra={})=>({id:text,lines:[text],rhymeGroups:[],motifs:[],devices:[],difficulty:1,...extra});
// Writes the whole song by picking from what's offered. rank: which of the options, best first.
function write(s,d,rank){for(const sec of d.sections)for(;;){const cur=D.find(s,d.id),now=cur.sections.find(x=>x.id===sec.id);if(D.sectionLines(now)>=sec.target)break;
  const list=D.optionsFor(s,cur,sec.id).options.map(o=>o.entry).sort((a,b)=>D.lineCraft(cur,sec.id,b).score-D.lineCraft(cur,sec.id,a).score);D.choosePassage(s,d.id,sec.id,rank(list).id);}return D.evaluateDraft(s,D.find(s,d.id));}

test('the level: ordinary picks are one click, careful ones beat it, careless ones don\'t',()=>{
  for(const s of [.2,.3,.5,.65,.8,.92,1])for(const r of [verseRange(s),HOOK_RANGE]){const at=c=>writeLevel(s,c,r);
    assert.ok(Math.abs(at(r.par)-assistLevel(s))<1e-9);assert.ok(at(r.top)-assistLevel(s)>=.119,`${s}`);assert.ok(at(.1)<assistLevel(s)*.8);
    for(let c=.02;c<=1;c+=.02)assert.ok(at(c)>=at(c-.02));}
});
test('a line earns its place by rhyme, thread and craft, and says why',()=>{
  const first=line('They only saw the pay',{rhymeGroups:['ay'],motifs:['money']}),good=line('I count it every day',{rhymeGroups:['ay'],motifs:['money'],devices:['double']}),loose=line('The weather turned to snow');
  const a=passageCraft(good,{before:[first]}),b=passageCraft(loose,{before:[first]});
  assert.ok(a.score>b.score+.4);assert.deepEqual(a.why,['Rhymes with your last line','Carries the thought on','Double meaning']);assert.deepEqual(b.why,[]);
  assert.ok(passageCraft(good,{before:[first,good]}).why.includes('Already in this song'));
  assert.ok(passageCraft(loose,{before:[first],free:true}).score>b.score,'an experimental song may break the rhyme');
  const hook=line('Run it up',{});assert.ok(passageCraft(hook,{hook:true,before:[hook]}).why.includes('Brings the hook back'));
  assert.ok(passageCraft(hook,{hook:true,before:[hook,hook,hook]}).score<passageCraft(hook,{hook:true,before:[hook]}).score,'but not for ever');
});
test('choosing your own lines beats Assist the full song for every kind of artist, and Assist levels off',()=>choosing(()=>{
  for(const id of ['custom','pen','mic','artistry'])for(const type of ['lyrical','commercial','storytelling','experimental']){
    const run=rank=>avg([0,1,2,3].map(n=>{const s=career(id,n),d=D.createDraft(s,{type,concept:['ambition','community','loyalty','ambition'][n]});if(rank)return write(s,d,rank).lyrics;D.fillDraft(s,d.id);return D.evaluateDraft(s,D.find(s,d.id)).lyrics;}));
    const assist=run(null),best=run(l=>l[0]),worst=run(l=>l.at(-1));
    assert.ok(best>=assist+6,`${id} ${type}: ${best} against ${assist}`);assert.ok(worst<=assist,`${id} ${type}: careless ${worst}`);assert.ok(assist<=88,`${id} ${type}: one click ${assist}`);}
}));
test('assisted lines are marked, count as ordinary, and are yours once revised; a quick write levels off the same way',()=>choosing(()=>{
  const s=career(),d=D.createDraft(s);D.fillDraft(s,d.id);let cur=D.find(s,d.id),e=D.evaluateDraft(s,cur);
  assert.equal(e.own,0);assert.equal(e.lyrics,e.assist.lyrics);assert.equal(e.hook,e.assist.hook);
  D.choosePassage(s,d.id,cur.sections[0].id,D.optionsFor(s,cur,cur.sections[0].id,{replaceIndex:1}).options[0].entry.id,{replaceIndex:1});
  assert.equal(D.evaluateDraft(s,D.find(s,d.id)).own,1);
  const pens=Array.from({length:60},(_,i)=>C.write(career('pen',i),'lyrical',seeded(`pen${i}`)).pen);assert.ok(Math.abs(100*avg(pens)-e.assist.lyrics)<=4,String(avg(pens)));
}));
