// Slice 11 (section 16I): the type floor, reduced motion, the transitions and the sounds.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as Snd from './sound.js';

const css=readFileSync(new URL('./game.css',import.meta.url),'utf8');
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>({sel:m[1].trim(),body:m[2]}));
const ART=['.cover','.fc-','.cc-','.call-screen','.np-','.b-chart'];   // text that is part of a picture

test('nothing in the game is set under 12px, except text inside pictures',()=>{
  const small=rules.flatMap(r=>[...r.body.matchAll(/font(?:-size)?:(?:\d{3} )?([0-9.]+)px/g)].filter(m=>+m[1]<12&&!ART.some(a=>r.sel.includes(a))).map(m=>`${r.sel} ${m[1]}px`));
  assert.deepEqual(small,[]);
});

test('larger text scales the panels by 7/6, so 12px reads as 14px',()=>{
  const r=rules.find(x=>x.sel.includes('html.big-text .spot-panel,html.big-text #report'));
  assert.ok(r);assert.match(r.body,/zoom:1\.1667/);assert.ok(Math.round(12*1.1667)===14);
  for(const s of ['#report','#objective','dialog.modal','.iv-box'])assert.ok(r.sel.includes(s),s);
});

test('reduced motion stops every animation, from the system or the game\'s own setting',()=>{
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation-duration:\.01ms!important/);
  assert.match(css,/html\.reduce-motion \*,html\.reduce-motion \*::before,html\.reduce-motion \*::after\{animation-duration:\.01ms!important/);
  for(const f of ['home-scene.js','stage-scene.js'])assert.match(readFileSync(new URL(`./${f}`,import.meta.url),'utf8'),/const reducedMotion=\(\)=>document\.documentElement\.classList\.contains\('reduce-motion'\)/);
});

test('the transitions: the notebook opens, the phone slides up, the computer fades in, pages turn',()=>{
  for(const k of ['nb-open','phone-up','pc-in','page-turn'])assert.match(css,new RegExp(`@keyframes ${k}\\{`),k);
  assert.match(css,/\.spot-panel\.p-notebook\{[^}]*animation:nb-open/);
  assert.match(css,/\.spot-panel\.p-laptop\{[^}]*animation:pc-in/);
  assert.match(css,/\.mag-inside,\.paper-wrap\{[^}]*animation:page-turn/);
});

test('sounds: on by default, the room tone off, and nothing plays before a click',()=>{
  const s=Snd.settings();assert.equal(s.on,true);assert.equal(s.room,false);
  for(const k of ['ring','pager','dialup','page'])assert.equal(typeof Snd.SOUNDS[k],'function',k);
  assert.equal(Snd.play('ring'),false);assert.equal(Snd.play('nope'),false);
  Snd.home(true);assert.equal(Snd.roomPlaying(),false);
});
