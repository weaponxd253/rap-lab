import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as Art from './artistry.js';
import * as D from './song-drafts.js';
import * as W from './writers.js';
import * as Rights from './rights.js';
import * as Books from './finance.js';
import * as R from './rivals.js';
import * as Ind from './industry.js';
import {quickLevel} from './take-rules.js';
import {ratingFor,writerLevel,working} from './writer-data.js';
import {applyPreset,freshBuild} from './model.js';
const career=(id='mic',startYear=2010)=>{const s=C.startCareer(applyPreset(freshBuild(),id),{startYear});Art.ensure(s);R.ensure(s);s.actionsLeft=7;s.energy=100;s.cash=50000;s.respect=80;s.fans=9e4;return s;};
const start=(s,type='lyrical')=>D.createDraft(s,{type}).id;
const free=s=>W.around(s).find(w=>!W.closed(s,w)&&!W.busy(s,w));
const week=s=>{C.endWeek(s);s.actionsLeft=7;s.energy=100;};
const on=f=>()=>{W.HIRING.on=true;try{f();}finally{W.HIRING.on=false;}};

test('switched off, nobody can be hired; the record still reads',()=>{
  const s=career(),id=start(s),d=()=>D.find(s,id);assert.equal(W.HIRING.on,false);
  assert.throws(()=>W.hire(s,id,{writerId:'june-okafor',kind:'cowriter',sectionId:d().sections[0].id}),/calls/);
  D.fillDraft(s,id);const song=D.finishDraft(s,id),r=W.record(s,song);
  assert.equal(r.yours,100);assert.equal(r.credits.length,1,'Assist is your own work');assert.deepEqual(r.parts.map(p=>p.name),['Verse 1','Hook','Verse 2']);
  assert.equal(W.record(s,{status:'released',title:'Old',type:'lyrical'}).yours,100,'songs from before the notebook are yours');
});
test('there is always somebody to call, for a verse and for a hook, in every year',()=>{
  for(let y=1984;y<=2060;y++){const list=W.WRITERS.filter(w=>working(w,y));assert.ok(list.filter(w=>w.tier==='open').length>=3,y);assert.ok(list.some(w=>w.hooks>=90));}
  assert.equal(new Set(W.WRITERS.map(w=>w.id)).size,12);for(const w of W.WRITERS)assert.ok(Ind.person(w.id)&&!R.rival(w.id));
});
test('a new artist can reach three; the rest want a reason, and an introduction is one',()=>{
  const s=C.startCareer(applyPreset(freshBuild(),'pen'),{startYear:2010});R.ensure(s);
  const open=()=>W.around(s).filter(w=>!W.closed(s,w)).map(w=>w.id);assert.equal(open().length,3);
  Ind.change(s,'otis',{trust:60});assert.ok(open().includes('ezra-vance'));
  s.deal={label:'crown',type:'traditional',satisfaction:60};assert.ok(open().includes('gideon-park'));
});
test('a co-writer takes one verse, is paid through the books, delivers on time, and gets the share agreed',on(()=>{
  const s=career(),id=start(s),d=()=>D.find(s,id),w=free(s),verse=d().sections[2],cash=s.cash;
  const cost=W.fee(s,w,'cowriter',d()),h=W.hire(s,id,{writerId:w.id,kind:'cowriter',sectionId:verse.id});
  assert.equal(s.cash,cash-cost);assert.equal(Books.check(s).personal,0);assert.equal(s.actionsLeft,6);
  assert.throws(()=>D.choosePassage(s,id,verse.id,'x'),/still writing/);assert.throws(()=>D.changeStructure(s,id,{kind:'remove',sectionId:verse.id}),/still writing/);
  assert.throws(()=>D.changeStructure(s,id,{kind:'preset',preset:'cypher'}),/still writing/);
  D.fillDraft(s,id);assert.equal(d().sections[2].entries.length,0,'your artist leaves their verse alone');assert.match(D.readiness(s,d()),/still writing Verse 2/);
  for(let i=0;i<w.weeks;i++){assert.equal(d().hires[0].status,'working');week(s);}
  assert.equal(d().hires[0].status,'delivered');assert.equal(D.sectionLines(d().sections[2]),4);assert.ok(d().sections[2].entries.every(e=>e.by===w.id));
  assert.equal(D.readiness(s,d()),null);const song=D.finishDraft(s,id),r=W.record(s,song);
  assert.deepEqual(r.parts[2].who.map(x=>x.name),[w.name]);assert.equal(r.yours,67);assert.equal(r.credits[1].name,w.name);
  const split=Rights.splitOf(s,song);assert.equal(split.find(x=>x.id===w.id).share,h.share);assert.equal(split.reduce((n,x)=>n+x.share,0),100);
  assert.match(Rights.splitBlocked(s,{...song,status:'recorded'},w.id,'less'),/agreed/);assert.match(Rights.placeBlocked(s,song),/isn't for anyone else/);
  assert.ok(song.lyricCredits.some(c=>c.artistId===w.id&&c.role==='cowriter'));
}));
test('a hook specialist writes every hook, and crossing it all out ends their part',on(()=>{
  const s=career(),id=start(s,'commercial'),d=()=>D.find(s,id),w=free(s);D.fillDraft(s,id);const mine=d().sections[1].entries.map(e=>e.id);
  W.hire(s,id,{writerId:w.id,kind:'hook'});for(let i=0;i<w.weeks;i++)week(s);
  assert.ok(d().sections[1].entries.every(e=>e.by===w.id));assert.deepEqual(d().sections[1].alternatives.map(a=>a.entry.id),mine,'yours are kept');
  assert.equal(D.evaluateDraft(s,d()).hook,Math.round(100*writerLevel(ratingFor(w,d(),true))),'a hook is as good as whoever wrote it');
  while(d().sections[1].entries.length)D.removePassage(s,id,d().sections[1].id,0);D.fillDraft(s,id);
  const song=D.finishDraft(s,id);assert.equal(W.record(s,song).credits.length,1);assert.equal(Rights.splitOf(s,song)[0].share,100);
}));
test('their work and yours are averaged, never stacked, and nobody hired beats a strong writer at their best',()=>{
  for(const n of [66,80,91,97]){const l=writerLevel(n);assert.ok(l>=quickLevel((n-50)/50)-.01&&l<=1);}
  assert.equal(Math.round(100*writerLevel(91)),86);
  const s=career('pen'),id=start(s);D.fillDraft(s,id);const d=structuredClone(D.find(s,id)),a=D.evaluateDraft(s,d);
  for(const e of d.sections[2].entries)e.by='ezra-vance';const b=D.evaluateDraft(s,d),theirs=100*writerLevel(ratingFor(W.writer('ezra-vance'),d));
  assert.ok(Math.abs(b.lyrics-(a.assist.lyrics+theirs)/2)<=1);assert.ok(theirs<=a.best.lyrics+1,`${theirs} against ${a.best.lyrics}`);
});
test('a consultant marks lines, finds better ones you could write, and takes no credit or share',on(()=>{
  const s=career(),id=start(s),d=()=>D.find(s,id),w=free(s);assert.match(W.helpBlocked(d(),'consultant'),/lines first/);
  D.fillDraft(s,id);const before=s.cash,left=s.actionsLeft,{notes}=W.hire(s,id,{writerId:w.id,kind:'consultant'});
  assert.ok(notes.length>=1&&notes.length<=2);assert.ok(s.cash<before);assert.equal(s.actionsLeft,left,'no action');assert.equal(W.notesOn(d()).length,notes.length);
  const n=notes[0],was=D.lineCraft(d(),n.sectionId,d().sections.find(x=>x.id===n.sectionId).entries[n.index],n.index).score;
  D.choosePassage(s,id,n.sectionId,n.options[0],{replaceIndex:n.index});assert.ok(!W.notesOn(d()).some(x=>x.sectionId===n.sectionId&&x.index===n.index));
  const e=d().sections.find(x=>x.id===n.sectionId).entries[n.index];assert.ok(D.lineCraft(d(),n.sectionId,e,n.index).score>was);assert.equal(e.by,undefined);
  const song=D.finishDraft(s,id);assert.equal(W.record(s,song).credits.length,1);assert.equal(Rights.splitOf(s,song)[0].share,100);
}));
test('money and share trade off; asking once a month can bring the price down',on(()=>{
  const s=career(),d=D.find(s,start(s)),w=W.writer('ezra-vance'),f=t=>W.fee(s,w,'cowriter',d,t);
  assert.ok(f('money')>f('usual')&&f('usual')>f('share'));assert.deepEqual(['money','usual','share'].map(t=>W.share('cowriter',t)),[10,15,20]);
  let won=0,lost=0;for(let m=0;m<40;m++){s.month=m;if(W.askBlocked(s,w))continue;const at=f('usual'),r=W.ask(s,w.id);r.won?won++:lost++;assert.ok(r.won?f('usual')<at:f('usual')===at);assert.ok(W.askBlocked(s,w));}
  assert.ok(won&&lost);
}));
test('calling it off frees the verse and costs the fee; a diss stays yours',on(()=>{
  const s=career(),id=start(s),w=free(s),d=()=>D.find(s,id),h=W.hire(s,id,{writerId:w.id,kind:'cowriter',sectionId:d().sections[0].id}),cash=s.cash;
  W.callOff(s,id,h.id);assert.equal(s.cash,cash);assert.equal(D.writingNow(d(),d().sections[0].id),null);week(s);week(s);week(s);assert.equal(d().sections[0].entries.length,0);
  assert.match(W.helpBlocked({...d(),type:'diss'},'hook'),/yours to write/);
}));
test('every writer can fill every kind of song in the released library, and old saves gain nothing',on(()=>{
  const short=[];for(const w of W.WRITERS)for(const type of ['lyrical','commercial','storytelling','experimental']){
    const s=career('mic',2010),id=start(s,type),d=D.find(s,id);(d.hires=[]).push({id:1,writerId:w.id,kind:'cowriter',part:'Verse 1',sections:[d.sections.find(x=>x.kind==='verse').id],fee:100,share:15,credited:true,due:0,status:'working'});
    W.weekly(s);if(d.hires[0].status!=='delivered')short.push(`${w.id}:${type}`);
  }
  assert.deepEqual(short,[]);
  const old=career();delete old.writers;W.weekly(old);assert.equal(old.writers,undefined);
}));
