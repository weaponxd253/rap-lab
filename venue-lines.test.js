// What Reggie Knox says about your night at the Underground (docs/dialogue-plan.md, "Reggie Knox and the Underground").
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as S from './show.js';
import * as B from './beats.js';
import {freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,ours=live.filter(e=>e.kind==='promoter'),using=f=>{D.install(ours);try{return f();}finally{D.install([]);}};
const career=(i=0,{fans=3000,month=20}={})=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:`ven${i}`,startYear:2012});Object.assign(s,{month,fans});return s;};
// One night, played for real through finishShow: how it went, and how many came.
const play=(s,{grade='A',crowd=75,encore=null,people=200,set=true,...x}={})=>{s.pendingShow=true;const n=s.dialogue?.nextId??1;C.finishShow(s,{grade,performance:{S:.95,A:.8,B:.65,C:.5,D:.2}[grade],hype:1,respect:1,...(set?{crowd,set:[{title:'One'}],encore}:{})},B.seeded(`n${s.artistId}${s.month}`),{crowd:people,fee:100,...x});return (s.dialogue?.lines??[]).filter(l=>l.n>=n&&l.kind==='promoter');};
const heard=(night,o={},n=80)=>using(()=>[...new Set(Array.from({length:n},(_,i)=>{const s=career(i,o);o.before?.(s);return play(s,night);}).flat().map(x=>x.id.slice(4)))].sort());
const BAD=['PL0027','PL0028','PM0003','PM0004'],BACK=['PL0029','PL0030','PM0005','PM0006'],GOOD=['PL0023','PL0024','PL0025','PL0026','PM0001','PM0002'];

test('all fourteen are approved by a person, and only Reggie says them',()=>{
  assert.equal(ours.length,14);for(const e of ours){assert.equal(e.status,'released');assert.deepEqual(e.speakers,['reggie-knox']);for(const n of e.needs??[])assert.ok(D.CHECKS[n],n);assert.match(e.text,/[.!?]$/);assert.ok(!/[{}]/.test(e.text));}
  assert.equal(ours.find(e=>e.id==='RC2-PM0002').once,true);assert.ok(ours.find(e=>e.id==='RC2-PL0024').needs.includes('went-over'));
});
test('a poor, an average, a good and an exceptional night each get their own words',()=>{
  assert.deepEqual(heard({grade:'D',crowd:15}),BAD);
  assert.deepEqual(heard({grade:'C',crowd:40}),['PL0029','PM0005']);
  assert.deepEqual(heard({grade:'B',crowd:60}),BACK);assert.deepEqual(heard({grade:'B',crowd:40}),['PL0029','PL0030','PM0005'],'nobody stopped him on the way out');
  assert.deepEqual(heard({grade:'A',crowd:55}),['PL0023','PL0025']);assert.deepEqual(heard({grade:'A',crowd:80}),['PL0023','PL0025','PL0026','PM0002']);
  assert.deepEqual(heard({grade:'S',crowd:95,encore:'One'}),GOOD);
});
test('going over needs an encore, and an encore from this very night',()=>{
  assert.ok(!heard({grade:'S',crowd:95}).includes('PL0024'));assert.ok(heard({grade:'A',crowd:75,encore:'One'}).includes('PL0024'));
  const before=s=>{using(()=>{});D.install([]);play(s,{grade:'S',crowd:95,encore:'One'});D.install(ours);};
  assert.ok(!heard({grade:'A',crowd:75},{before}).includes('PL0024'),'the last one doesn\'t count');
  for(const k of ['PL0024','PL0023','PL0026','PM0001','PM0002'])assert.ok(!heard({grade:'A',set:false},{before}).includes(k),'a night nobody measured isn\'t judged by the one before');
});
test('an established artist coming back isn\'t a new face',()=>{
  const l=heard({grade:'S',crowd:95,encore:'One'},{fans:3e6,month:150});assert.ok(!l.includes('PL0025'));assert.ok(l.includes('PM0001'));assert.ok(!heard({grade:'B',crowd:70},{fans:3e6}).includes('PM0006'));
  assert.ok(!heard({grade:'A',crowd:75},{before:s=>{s.live={played:{underground:{shows:5,best:200,first:1}},regulars:5};}}).includes('PL0025'),'the sixth night');
});
test('other rooms, festivals and small dates on the road aren\'t his',()=>{
  assert.deepEqual(heard({grade:'A',people:600}),[]);assert.deepEqual(heard({grade:'A',where:{id:'fest',name:'A field'}}),[]);assert.deepEqual(heard({grade:'A'},{before:s=>{s.pendingTour=1;s.tour={dates:[{n:1,city:'Atlanta'}]};}}),[]);
});
test('booked again and again: not every night, new things first, nothing twice in four years, the bartender once',()=>using(()=>{
  for(let i=0;i<30;i++){const s=career(i),out=[];for(let m=0;m<240;m++){s.month++;s.fans=3000;for(const l of play(s,{grade:['S','A','B','C','D'][(m*7+i)%5],crowd:[95,75,60,40,10][(m*7+i)%5],encore:m%2?'One':null}))out.push(l);}
    const at={};let last=-99;for(const l of out){assert.equal(l.from,'reggie-knox');assert.ok(l.month-last>=6);last=l.month;if(at[l.id]!=null){assert.ok(l.month-at[l.id]>=48,l.id);assert.notEqual(l.id,'RC2-PM0002');}at[l.id]=l.month;}
    assert.ok(out.length>=8);assert.ok(Object.keys(at).length>=8);}
}));
test('the same career hears the same things, and an older save carries on',()=>{
  const run=lines=>{D.install(lines);const o=Math.random;let dice=0;Math.random=()=>{dice++;return o();};try{let s=career(3);for(let m=0;m<60;m++){s.month++;play(s,{grade:'SABCD'[m%5],crowd:80});if(m===30){s=JSON.parse(JSON.stringify(s));delete s.dialogue?.heard;}}const d=JSON.stringify(s.dialogue);delete s.dialogue;return [JSON.stringify(s),d,dice];}finally{Math.random=o;D.install([]);}};
  const a=run(ours),b=run(ours),c=run([]);assert.deepEqual(a,b);assert.equal(a[0],c[0]);assert.equal(a[2],0);
});
