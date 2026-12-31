// What each host puts up with (tolerance.js): every host has their own taste, and off plays as it always did.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as I from './interview.js';
import * as T from './tolerance.js';
import {freshBuild} from './model.js';

const career=()=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:'taste',startYear:2012});I.ensureMedia(s);s.month=40;s.fans=4e4;s.hype=50;s.respect=50;s.songs=[{id:1,title:'One',type:'lyrical',status:'released',releasedMonth:39,critic:60,monthlyStreams:0}];return s;};
const using=(on,f)=>{const was=T.TOLERANCE.on;T.TOLERANCE.on=on;D.install([]);try{return f();}finally{T.TOLERANCE.on=was;}};
const half=()=>.5,show=(outlet,questions)=>{const s=career();s.actionsLeft=7;I.startInterview(s,outlet,half);s.pendingInterview.questions=questions;return s;};
const pickAnswer=(s,approach,random=half)=>I.answer(s,I.current(s).options.findIndex(o=>o.approach===approach),random);

test('every host has a taste, in answers that exist',()=>{
  assert.deepEqual(Object.keys(T.TASTE).sort(),Object.keys(I.HOSTS).sort());
  for(const [h,t]of Object.entries(T.TASTE)){for(const [a,w]of Object.entries(t)){assert.ok(I.APPROACHES[a],a);assert.ok(w>=-1.5&&w<=1);}assert.ok(Object.values(t).some(w=>w>=1),h);}
});
test('switched off, hosts judge by their likes and dislikes, all worth the same',()=>using(false,()=>{
  const s=show('drop',['influences','best']),by=Object.fromEntries(I.current(s).options.map(o=>[o.approach,o.lean]));assert.equal(by.credit,-1);assert.equal(by.craft,0);
  assert.equal(pickAnswer(s,'credit').reply.includes('Humble'),true);assert.equal(s.pendingInterview.cold,undefined);
}));
test('Danny lets one humble answer go, and the second puts him off',()=>using(true,()=>{
  const s=show('drop',['influences','best','sound']);assert.equal(I.current(s).options.find(o=>o.approach==='credit').lean,-.5);
  pickAnswer(s,'credit');assert.equal(I.current(s).options.find(o=>o.approach==='credit').lean,T.HARD);
  assert.ok(pickAnswer(s,'credit').cold);assert.equal(JSON.parse(JSON.stringify(s)).pendingInterview.cold[0],'danny');
}));
test('one insult cools Dana, and good answers do less after it',()=>using(true,()=>{
  const s=show('pulse',['best','influences','sound']),warm=I.current(show('pulse',['influences'])).options.find(o=>o.approach==='craft').chance;
  assert.equal(I.current(s).options.find(o=>o.approach==='deflect').lean,-1);assert.ok(pickAnswer(s,'shots').cold);
  assert.ok(I.current(s).options.find(o=>o.approach==='craft').chance<warm);
}));
test('Ray minds a shot at nobody, not an answer to somebody who came at you',()=>{assert.equal(T.lean('ray','shots'),-1);assert.equal(T.lean('ray','confront'),0);});
test('contradicting yourself costs the most with Kai',()=>using(true,()=>{
  const go=(outlet,q)=>{const s=show(outlet,['sound','label']);if(q)pickAnswer(s,'craft');else s.pendingInterview.questions=['label'];s.media.stances.label={side:'independent',outlet:'corner',month:1};return pickAnswer(s,'polished');};
  const kai=go('offrecord',true),ray=go('corner',false);assert.equal(kai.host,'kai');assert.ok(kai.cold);assert.ok(!ray.cold);assert.ok(kai.respect<ray.respect);
}));
test('saying you never said it goes worst with the two who keep the tape',()=>{for(const h of ['kai','dana'])assert.equal(T.lean(h,'dismiss',{denies:true}),-1.5);assert.equal(T.lean('ray','dismiss',{denies:true}),0);});
test('what the host says fits what bothered them',()=>using(true,()=>{
  for(const [outlet,q]of [['spill','best'],['pulse','best']]){const s=show(outlet,[q]),r=pickAnswer(s,'deflect'),h=I.HOSTS[r.host];assert.ok(h.bad.includes(r.reply),r.reply);}
}));
