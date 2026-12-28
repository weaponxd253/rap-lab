// The six songwriting achievements (docs/phase-9.6-plan.md, "Achievements").
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as A from './apartment.js';
import * as B from './writing-badges.js';
import * as P from './pen.js';
import * as Auth from './authenticity.js';
import * as Profile from './legacy-profile.js';
import {freshBuild} from './model.js';

const career=()=>C.startCareer({...freshBuild(),name:'Test'},{startYear:2004});
const got=(s,id)=>B.ACHIEVEMENTS.find(a=>a.id===id).test(s);
const song=(id,extra={})=>({id,title:`S${id}`,type:'lyrical',status:'released',releasedMonth:0,quality:80,critic:80,parts:{},...extra});
const hired={lyricDraft:{sections:[{entries:[{by:'june-okafor',lines:['x']}]}],hires:[{id:1,writerId:'june-okafor',kind:'full'}]}};

test('all six are on the wall, each with a badge of its own, and a new career has none',()=>{
  const s=career();assert.equal(B.ACHIEVEMENTS.length,6);assert.equal(new Set(B.ACHIEVEMENTS.map(a=>a.writingArt)).size,6);
  const taken=A.ACHIEVEMENTS.filter(a=>a.writingArt!=null).map(a=>a.writingArt);assert.equal(new Set(taken).size,taken.length,'no badge is used twice');
  for(const a of B.ACHIEVEMENTS){assert.ok(A.ACHIEVEMENTS.includes(a)&&a.label&&a.detail);assert.equal(a.test(s),false,a.id);}
  // A save from before any of this.
  for(const k of ['pen','scandal','rights','plaques','albums','authenticity'])delete s[k];for(const a of B.ACHIEVEMENTS)assert.equal(a.test(s),false,a.id);
});
test('the invisible pen: a hit nobody knew was yours, even if you told people later',()=>{
  const s=career();P.ensure(s).past=[{id:1,hit:true,secret:false},{id:2,hit:false,secret:true}];assert.equal(got(s,'invisible-pen'),false);
  s.pen.past[1].hit=true;assert.ok(got(s,'invisible-pen'));Object.assign(s.pen.past[1],{secret:false,told:3});assert.ok(got(s,'invisible-pen'));
});
test('writing for big names, and what it has all paid',()=>{
  const s=career(),p=P.ensure(s);for(let i=0;i<5;i++)p.clients[`c${i}`]={n:1,tier:i?2:1};assert.equal(got(s,'favorite-writer'),false);p.clients.c0.tier=3;assert.ok(got(s,'favorite-writer'));
  p.earned=700000;s.rights={...s.rights,placed:[{kind:'written',work:true,fee:500000,earned:200000},{kind:'sample',fee:9e6,earned:9e6}]};assert.equal(B.earned(s),900000,'a job\'s fee is counted once');assert.equal(got(s,'million-dollar-pen'),false);
  s.rights.placed.push({kind:'written',fee:60000,earned:40000});assert.ok(got(s,'million-dollar-pen'),'a song of your own that you sold counts too');
});
test('five classic albums with your words on them',()=>{
  const s=career(),album=(id,ids,status)=>({id,title:`A${id}`,songIds:ids,month:0,legacyRecord:{history:[{status}]}});
  s.songs=[...Array.from({length:5},(_,i)=>song(i+1)),song(6,hired)];s.albums=[1,2,3,4].map(i=>album(i,[i],'acclaimed'));
  s.albums.push(album(5,[6],'legendary'),album(6,[5],'favorite'));assert.equal(got(s,'behind-the-classics'),false,'not one somebody else wrote, or one only your fans love');
  s.albums[4].songIds.push(5);assert.ok(got(s,'behind-the-classics'));
});
test('through a big scandal: win the battle, or be believed a year on',()=>{
  const s=career();s.month=30;s.scandal={open:null,past:[{real:true,ending:'admitted',month:20,big:true}]};s.authenticity={n:55,log:[]};
  assert.equal(got(s,'no-pen-no-paper'),false);s.month=32;assert.ok(got(s,'no-pen-no-paper'));s.authenticity.n=40;assert.equal(got(s,'no-pen-no-paper'),false);
  s.scandal.past[0].ending='won';assert.ok(got(s,'no-pen-no-paper'));delete s.scandal.past[0].big;assert.equal(got(s,'no-pen-no-paper'),false,'a small one isn\'t much to come through');
});
test('every word mine: platinum with nobody else in any released song, and a consultant is fine',()=>{
  const s=career();s.songs=[song(1),song(2,{lyricDraft:{sections:[],consult:{notes:[{}]}}}),song(3,{...hired,status:'recorded'})];s.plaques=[{level:'gold'}];assert.equal(got(s,'every-word-mine'),false);
  s.plaques.push({level:'platinum'});assert.ok(got(s,'every-word-mine'));s.songs[2].status='released';assert.equal(got(s,'every-word-mine'),false);
});
test('nobody believing you takes some of the praise, only well below the start, and only once it is on',()=>{
  const s=career();s.stats.peakRespect=80;s.songs=Array.from({length:14},(_,i)=>song(i+1));const was=Auth.DOUBTS.on,at=n=>{s.authenticity={n,log:[]};return Profile.profile(s);};
  try{
    Auth.DOUBTS.on=false;const plain=at(60);assert.deepEqual(at(0).dimensions,plain.dimensions,'off: as before');
    Auth.DOUBTS.on=true;for(const n of [100,60,40]){assert.deepEqual(at(n).dimensions,plain.dimensions);assert.equal(at(n).doubted,undefined);}
    const low=at(0);assert.equal(low.doubted,40);assert.ok(Math.abs(low.dimensions.acclaim-plain.dimensions.acclaim*.6)<=1);
    for(const k of ['commercial','financial','longevity'])assert.equal(low.dimensions[k],plain.dimensions[k],k);assert.equal(at(20).doubted,20);
  }finally{Auth.DOUBTS.on=was;}
});
