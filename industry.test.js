// Phase 7.6 slice 1 (section 17A–17B): the people, their hidden traits, where you stand, and the introductions.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as World from './world.js';
import * as Box from './inbox.js';
import * as V from './voice.js';
import * as Ind from './industry.js';

const career=(era='1990s',id='nova')=>{const b=freshBuild();b.era=era;b.name='Nova Kane';const s=C.startCareer(b);s.artistId=id;R.ensure(s);L.ensure(s);return s;};

test('everyone has a face, a role and all eleven traits; the eight new faces each introduce themselves',()=>{
  assert.equal(Ind.NEW.length,8);
  for(const p of Ind.PEOPLE){
    assert.ok(fs.existsSync(p.portraits),p.portraits);assert.ok(p.name&&p.role,p.id);
    for(const t of Ind.TRAITS)assert.ok(p.traits[t]>=0&&p.traits[t]<=100,`${p.id} ${t}`);
  }
  for(const id of Ind.NEW)assert.ok(V.PROFILES[id],`a voice for ${id}`);
});

test('traits are hidden numbers near the archetype, the same within a career and different across careers',()=>{
  const a=career('1990s','one'),b=career('1990s','two');
  const t=Ind.traits(a,'marcellus-graves'),base=Ind.person('marcellus-graves').traits;
  for(const k of Ind.TRAITS)assert.ok(Math.abs(t[k]-base[k])<=Ind.SPREAD,k);
  assert.deepEqual(Ind.traits(a,'marcellus-graves'),t,'the same career, the same person');
  assert.notDeepEqual(Ind.traits(b,'marcellus-graves'),t,'a replay isn\'t solved by memory');
  assert.equal(a.industry,undefined,'traits are never stored in the save');
  assert.ok(Ind.traits(a,'marcellus-graves').intimidation>Ind.traits(a,'malcolm-ellis').intimidation,'archetypes still show through');
});

test('the scores the game already keeps feed the matching values',()=>{
  const s=career();
  s.beats={owned:[],rel:{tez:70,otis:10,metro:0},bought:[],nextId:1};
  assert.equal(Ind.rel(s,'tez').trust,70);
  s.labels.rel.crossline.interest=55;assert.ok(Ind.rel(s,'celeste-moreau').respect>=55,'label interest is the head\'s respect');
  s.deal={label:'crown',type:'traditional',satisfaction:22};assert.equal(Ind.rel(s,'bishop').trust,22,'deal satisfaction is trust');
  assert.ok(Ind.rel(s,'bishop').value>Ind.rel(s,'celeste-moreau').value,'you\'re worth more to the label you\'re on');
});

test('the values move on their own: someone can resent you and still value you',()=>{
  const s=career();s.fans=400000;s.hype=80;s.respect=60;
  assert.equal(Ind.standing(s,'victoria-sterling').word,'Just met');
  const r=Ind.change(s,'victoria-sterling',{resentment:55},'You went over her head.');
  assert.ok(r.resentment>=55&&r.value>=60);
  assert.equal(Ind.standing(s,'victoria-sterling').word,'Doesn\'t like you. Likes your numbers');
  assert.equal(Ind.seen(s,'victoria-sterling')[0].text,'You went over her head.');
  Ind.change(s,'leon-mercer',{favours:-1});assert.equal(Ind.standing(s,'leon-mercer').owe,'You owe them');
  Ind.change(s,'curtis-walker',{trust:30,respect:20});assert.notEqual(Ind.standing(s,'curtis-walker').word,'Just met');
});

test('grudges fade every month, slower in people who keep score',()=>{
  const s=career();
  Ind.change(s,'marcellus-graves',{resentment:50});Ind.change(s,'malcolm-ellis',{resentment:50});
  for(let m=0;m<6;m++)Ind.monthly(s);
  const titan=Ind.rel(s,'marcellus-graves').resentment,mack=Ind.rel(s,'malcolm-ellis').resentment;
  assert.ok(titan<50&&mack<titan,`Titan ${titan}, Mack ${mack}`);
});

test('new faces introduce themselves once, one a month, when the career gives them a reason, and land in the phone',()=>{
  const s=career();
  Ind.monthly(s);assert.equal(Ind.known(s).length,0,'a nobody hears from nobody');
  s.fans=9000;s.stats.shows=5;
  for(let w=0;w<16;w++)World.endWeek(s,()=>.5);
  const met=Ind.known(s).map(p=>p.id);
  assert.ok(met.includes('darius-baptiste')&&met.includes('ray-voss')&&met.includes('curtis-walker'),met.join(','));
  const intros=s.industry.messages.filter(m=>!m.event);   // industry events (politics.js) write too
  assert.equal(new Set(intros.map(m=>m.month)).size,intros.length,'one introduction a month');
  assert.ok(intros.filter(m=>m.from==='ray-voss').length<=1,'each says hello once at most (Voss may open with his pitch)');
  const biz=Box.contacts(s).filter(c=>c.group==='Business').map(c=>c.id);
  for(const id of met)assert.ok(biz.includes(Ind.person(id).contact??id),`${id} is in contacts`);
  assert.ok(Box.threads(s).some(t=>t.id==='ray-voss'&&t.unread>=1));
  assert.ok(Box.contacts(s).find(c=>c.id==='ray-voss').n===null,'a word, never a number');
});

test('introductions read in the year\'s words in every era, and no word from later years slips in',()=>{
  for(const [era,year] of [['1980s',1984],['1990s',1994],['2000s',2004],['2010s',2014],['2020s',2026]]){
    const s=career(era);s.startYear=year;
    for(const id of Ind.NEW){
      const t=V.line(s,'industry_intro',{speaker:id});
      assert.ok(t.length>20,`${id} ${year}`);
      assert.deepEqual(V.anachronisms(t,year),[],`${id} ${year}: ${t}`);
    }
  }
});

test('an old save without the industry loads and plays',()=>{
  const s=career();delete s.industry;
  assert.doesNotThrow(()=>{Box.contacts(s);Ind.standing(s,'leon-mercer');for(let w=0;w<4;w++)World.endWeek(s,()=>.5);});
});
