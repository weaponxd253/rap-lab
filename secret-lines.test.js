// What secret writers and the producers who were there say (docs/dialogue-plan.md, "Secret writers").
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as Arc from './career-arc.js';
import * as D from './dialogue.js';
import * as M from './memories.js';
import * as R from './rivals.js';
import * as Ind from './industry.js';
import * as W from './writers.js';
import * as B from './beats.js';
import * as S from './scandal.js';
import {WRITERS} from './writer-data.js';
import {freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,ours=live.filter(e=>e.kind==='secrets'),only=f=>{D.install(ours);try{return f();}finally{D.install([]);}};
const hire=(id,writerId='june-okafor',x={})=>({id,writerId,kind:'full',part:'the whole song',sections:['a'],fee:1000,share:10,credited:false,status:'delivered',...x});
const song=(id,hires=[],x={})=>({id,title:`Song ${id}`,type:'lyrical',status:'released',releasedMonth:28,critic:78,quality:75,beat:{id:'b1',producer:'otis'},producerCredits:[{producerId:'otis',name:'Otis Grant',role:'producer'}],productionRights:{beatId:'b1'},lyricDraft:{sections:[],hires},...x});
const career=(songs,i=0)=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:`sec${i}`,startYear:2012});Arc.ensure(s);R.ensure(s);for(const r of Object.values(s.rivals.rel))r.intensity=0;Object.assign(s,{month:40,cash:1e6,fans:5e4,songs});W.ensure(s);s.writers.secrets={};for(const x of songs)for(const h of x.lyricDraft.hires)Ind.know(s,h.writerId);B.ensure(s);return s;};
// Months of nothing but this, over many careers. Returns what was said.
const say=(make,{n=60,months=6,each=()=>{}}={})=>only(()=>{const out=[];for(let i=0;i<n;i++){const s=make(i);for(let m=0;m<months;m++){each(s,m);const x=D.monthly(s);if(x)out.push({...x,k:x.id.slice(4),text:D.render(x),s});s.month++;}}return out;});
const kinds=l=>[...new Set(l.map(x=>x.situation))].sort(),ids=l=>[...new Set(l.map(x=>x.k))].sort();
const asking=(s,id)=>{s.writers.secrets[id]={warned:s.month};};

test('all ten are approved by a person, with the facts they need',()=>{
  assert.equal(ours.length,10);for(const e of ours){assert.equal(e.status,'released');assert.ok(M.MEMORIES[e.about].secret);assert.ok(!D.ON_AIR.includes(e.kind));assert.ok(!e.explicit);for(const n of ['good-terms','nothing-owed'])assert.ok(e.needs.includes(n));for(const n of e.needs)assert.ok(D.CHECKS[n],n);assert.match(e.text,/\{then\}/);assert.match(e.text,/[.!?]$/);}
  const of=k=>ours.find(e=>e.id===`RC2-${k}`).needs;assert.ok(of('MM0041').includes('never-asked'));assert.ok(of('MM0045').includes('being-asked'));
});
test('a writer you treat well keeps quiet, and one you don\'t says nothing',()=>{
  const well=say(i=>career([song(1,[hire(1,WRITERS[i%12].id)])],i));assert.deepEqual(kinds(well),['in-the-room','kept']);
  for(const spoil of [s=>Ind.change(s,'june-okafor',{trust:-20}),s=>Ind.change(s,'june-okafor',{resentment:60})])for(const stage of [()=>{},s=>asking(s,1),s=>{s.writers.secrets[1]={out:s.month};}]){
    const l=say(i=>{const s=career([song(1,[hire(1,'june-okafor',{agreement:true})])],i);spoil(s);stage(s);return s;},{n:30,months:3});assert.equal(l.filter(x=>x.from==='june-okafor').length,0);}
});
test('nobody promises anything while you\'re arguing over money',()=>{
  const row=who=>i=>{const s=career([song(1,[hire(1)])],i);asking(s,1);s.disputes={version:1,next:2,open:[{id:1,kind:'split',who}],past:[],last:{},lastNew:0,word:60,frozen:null};return s;};
  const a=say(row('june-okafor'),{months:2});assert.ok(!a.some(x=>x.from==='june-okafor'));assert.ok(a.some(x=>x.from==='otis'),'the producer still can');
  const b=say(row('otis'),{months:2});assert.ok(b.some(x=>x.from==='june-okafor'));assert.ok(!b.some(x=>x.from==='otis'));
  assert.ok(!say(i=>{const s=career([song(1,[hire(1)])],i);Ind.change(s,'otis',{resentment:14});return s;}).some(x=>x.from==='otis'),'fallen out over a split');
});
test('quiet, asking, public talk and proof are four different things',()=>{
  const at=f=>say(i=>{const s=career([song(1,[hire(1,WRITERS[i%12].id,{agreement:true})])],i);f(s);return s;},{months:2});
  assert.deepEqual(kinds(at(()=>{})),['in-the-room','kept']);
  const asked=at(s=>asking(s,1));assert.deepEqual(kinds(asked),['asked','in-the-room']);assert.ok(!asked.some(x=>x.k==='MM0041'));assert.ok(asked.some(x=>x.k==='MM0045'));
  assert.deepEqual(at(s=>S.begin(s,s.songs[0],s.songs[0].lyricDraft.hires[0])),[],'it\'s public, and nobody has proved it');
  assert.deepEqual(kinds(at(s=>W.reveal(s,{id:1}))),['out']);
});
test('a public denial: silence while it lasts, no "nobody asked" after, and proof ends the secret',()=>{
  let held=0,caught=0;only(()=>{for(let i=0;i<160;i++){const w=WRITERS[i%12].id,s=career([song(1,[hire(1,w,{agreement:i%3>0})])],i);W.expose(s,s.songs[0],s.songs[0].lyricDraft.hires[0]);const slip=S.current(s).kind==='slip';if(S.options(s).find(o=>o.id==='deny').why)continue;S.answer(s,'deny');
    for(let m=0;m<24;m++){s.month++;S.monthly(s);const x=D.monthly(s);if(!x)continue;const stage=M.secretStage(s,s.songs[0]),k=x.id.slice(4);
      assert.notEqual(stage,'talk');assert.notEqual(k,'MM0041');assert.notEqual(k,'MM0045');assert.equal(x.situation==='out',stage==='out');if(slip)assert.notEqual(x.from,'otis');if(stage==='out')caught++;else held++;}}});
  assert.ok(held>5&&caught>5,`${held} ${caught}`);
});
test('when you said it yourself, nobody is sorry they found out',()=>{
  const l=say(i=>{const s=career([song(1,[hire(1,WRITERS[i%12].id,{agreement:i%2>0})])],i);W.expose(s,s.songs[0],s.songs[0].lyricDraft.hires[0]);S.answer(s,'admit');return s;},{months:3});
  assert.deepEqual(ids(l),['MM0047']);assert.ok(l.every(x=>x.s.songs[0].lyricDraft.hires[0].agreement),'only with an agreement to keep');
});
test('two writers on one song: only the one they came to, and it\'s over for both when one is out',()=>{
  const make=f=>i=>{const s=career([song(1,[hire(1,'june-okafor'),hire(2,'ezra-vance')])],i);f(s);return s;};
  const a=say(make(s=>asking(s,2)),{months:2});assert.deepEqual([...new Set(a.filter(x=>x.situation==='asked').map(x=>x.from))],['ezra-vance']);assert.ok(!a.some(x=>x.from==='june-okafor'));
  const b=say(make(s=>W.reveal(s,{id:2})),{months:3});assert.ok(b.length&&b.every(x=>x.from==='ezra-vance'&&x.situation==='out'));
});
test('several secret songs: always the right one, by name',()=>{
  const l=say(i=>{const s=career([song(1,[hire(1)]),song(2,[hire(2)],{title:'Say "It"'}),song(3,[hire(3)],{title:'What Now?'}),song(4)],i);asking(s,2);W.reveal(s,{id:3});return s;},{months:3});
  for(const x of l){const n={asked:'"Say \'It\'"',out:'"What Now?"',kept:'"Song 1"'}[x.situation];if(n)assert.ok(x.text.includes(n),x.text);assert.ok(!/[{}]|undefined|null|""|"Song 4"/.test(x.text),x.text);}
  assert.ok(l.some(x=>x.situation==='asked')&&l.some(x=>x.situation==='out'));
});
test('only somebody who made the record was in the room, and only work that was handed in is a secret',()=>{
  const room=x=>M.MEMORIES['secret-room'].all(career([song(1,[hire(1)],x)]));assert.deepEqual(room({})[0].who,['otis']);
  assert.deepEqual(room({producerCredits:[]})[0].who,[],'you only own the beat');assert.deepEqual(room({productionRights:{beatId:'house'}})[0].who,[]);
  for(const status of ['called-off','refunded','working'])assert.equal(M.MEMORIES['secret-kept'].all(career([song(1,[hire(1,'june-okafor',{status})])])).length,0);
  assert.equal(M.MEMORIES['secret-kept'].all(career([song(1,[hire(1,'june-okafor',{credited:true})])])).length,0);
});
test('what people said while it was quiet doesn\'t hold up the call that matters',()=>only(()=>{
  let n=0;for(let i=0;i<12;i++){const s=career([song(1,[hire(1,WRITERS[i].id)])],i);D.ensure(s).lines.push({n:s.dialogue.nextId++,month:s.month,id:'RC2-MM0038',vars:{},kind:'secrets',situation:'kept',from:WRITERS[i].id,where:'phone'});s.month++;asking(s,1);if(D.monthly(s)?.situation==='asked')n++;}assert.ok(n>=9,`${n}`);
}));
test('it all stays in your phone, the same every time, and changes nothing else',()=>{
  const run=lines=>{D.install(lines);const o=Math.random;let dice=0;Math.random=()=>{dice++;return o();};try{const s=career([song(1,[hire(1)]),song(2,[hire(2,'ezra-vance')])],7),news=JSON.stringify(s.rivals.news);for(let m=0;m<60;m++){s.month++;if(m===20)asking(s,1);if(m===22)W.reveal(s,{id:1});const x=D.monthly(s);if(x){assert.equal(x.where,'phone');assert.ok(![...D.ON_AIR,...D.FEED].includes(x.kind));}}assert.equal(JSON.stringify(s.rivals.news),news);const d=JSON.stringify(s.dialogue);delete s.dialogue;return [JSON.stringify(s),d,dice];}finally{Math.random=o;D.install([]);}};
  const a=run(ours),b=run(ours),c=run([]);assert.deepEqual(a,b);assert.equal(a[0],c[0]);assert.equal(a[2],0);
});
test('every line can be heard',()=>{
  const l=[()=>{},s=>asking(s,1),s=>W.reveal(s,{id:1})].flatMap(f=>say(i=>{const s=career([song(1,[hire(1,WRITERS[i%12].id,{agreement:true})])],i);f(s);return s;},{n:96,months:4}));assert.equal(ids(l).length,10,ids(l).join());
});
