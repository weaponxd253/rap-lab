// The music and the business apart (standing.js, docs/standing.md), and the money of whole careers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as S from './standing.js';
import * as F from './finance.js';
import * as Rt from './rights.js';
import * as Arc from './career-arc.js';
import * as Media from './media.js';
import * as Profile from './legacy-profile.js';
import * as A from './apartment.js';
import {freshBuild} from './model.js';
import {play} from './scripts/balance.mjs';
import {audit} from './scripts/books.mjs';

const career=()=>C.startCareer({...freshBuild(),name:'Test'},{startYear:2010});
const way=(id,business,years=20)=>play(id,1,{years,keep:true,business}).state;

test('the same artist ends up in different places by how they go about business',()=>{
  const spend=way('legend','spender'),own=way('superstar','signed'),stop=way('innovator','early'),all=way('innovator',null),art=way('innovator','artist');
  assert.equal(S.view(spend).now.id,'struggling');assert.equal(S.view(own).now.id,'superstar');assert.equal(S.view(stop).now.id,'owner');assert.equal(S.view(all).now.id,'mogul');assert.equal(S.view(art).now.id,'underground');
  // The music is about the same. The business isn't.
  assert.ok(Math.abs(S.music(all)-S.music(art))<8&&S.business(all)>S.business(art)+30,JSON.stringify([S.music(all),S.music(art),S.business(all),S.business(art)]));
  assert.ok(Profile.profile(all).paths.find(p=>p.id==='mogul').score>Profile.profile(art).paths.find(p=>p.id==='mogul').score+20);
  assert.equal(Profile.profile(art).paths[0].id,'innovator');
  for(const s of [spend,own,stop,all,art])assert.deepEqual(audit(s),[],'and every payment is accounted for');
});

test('money handled is not money made: a legacy counts what you have',()=>{
  const s=career();s.stats.earnings=5e8;const poor=Profile.profile(s).dimensions.financial;s.cash+=5e7;F.ensure(s);
  assert.ok(Profile.profile(s).dimensions.financial>poor+20);
  assert.equal(Profile.profile(s).dimensions.financial,S.money(F.netWorth(s).total));
});

test('a leak takes from everything that comes in, and one look at the books stops it',()=>{
  const s=career();F.ensure(s);F.post(s,1e6,'endorsement','A campaign');assert.equal(F.earnedIn(s,s.month),1e6);
  F.post(s,5e5,'draw','Your own company\'s money');assert.equal(F.earnedIn(s,s.month),1e6,'moving your own money is not income');
  const a=Arc.ensure(s);a.leak=.2;const before=s.cash;Arc.monthly(s,{income:0});assert.ok(s.cash<before-1e5,'it reaches past the royalties');assert.ok(Arc.ensure(s).leak<=Arc.MOST_LEAK);assert.equal(F.check(s).personal,0);
});

test('running companies takes time, people take it off you, and an artist without them pays nothing',()=>{
  const s=career(),none=S.desk(s);assert.deepEqual([none.hours,none.left,none.load,none.energy],[0,0,0,0]);
  const m=way('regional','mogul',10),d=S.desk(m);assert.ok(d.hours>0&&d.left<d.hours&&d.energy<=8&&d.list.length>1);
  const bare=structuredClone(m);if(bare.team)bare.team.staff={};if(bare.imprint)bare.imprint.staff={};assert.ok(S.desk(bare).left>d.left&&S.desk(bare).energy>d.energy,'with nobody on it, it is all yours');
});

test('a film wants a story and a commercial wants a hook',()=>{
  const story={dna:{attributes:{emotional:90,narrative:92,timeless:85,hook:40,commercial:35,melodic:45}}},jingle={dna:{attributes:{emotional:40,narrative:35,timeless:45,hook:92,commercial:90,melodic:85}}};
  assert.ok(Rt.suits(story,'film')>Rt.suits(jingle,'film')&&Rt.suits(jingle,'ad')>Rt.suits(story,'ad'));assert.equal(Rt.suits({},'film'),1,'an old song without DNA is judged on being known');
});

test('it is told once it has held, and careers from before this load as they were',()=>{
  const s=way('legend','spender',20);assert.ok(s.standing?.seen?.struggling!=null);
  const old=structuredClone(s);delete old.standing;const text=JSON.stringify(old);S.view(old);S.desk(old);assert.equal(JSON.stringify(old),text,'looking changes nothing');
  C.endWeek(old);assert.ok(old);
  for(const id of ['moneyTrouble','backOnFeet']){const x=career();Media.event(x,id,{});assert.ok(Media.ensure(x).stories.length||Media.ensure(x).events.length,id);}
});

test('every way it can turn out has its picture, its words and something to do',()=>{
  for(const [id,o] of Object.entries(S.OUTCOMES)){assert.ok(fs.existsSync(`assets/business/${o.art}.webp`),o.art);assert.ok(o.label&&o.line&&o.next,id);assert.doesNotMatch(o.line+o.next,/undefined|—/);}
  for(const id of ['my-own-boss','industry-mogul','back-on-feet']){const a=A.ACHIEVEMENTS.find(x=>x.id===id);assert.ok(a&&fs.existsSync(a.art));assert.equal(a.test(career()),false);}
});
