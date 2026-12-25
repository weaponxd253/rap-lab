import test from 'node:test';
import assert from 'node:assert/strict';
import {quickLevel,takeLevel} from './take-rules.js';
const PAR=.476,S=[.2,.3,.5,.65,.8,.91,.96,1];
test('the first rules stay what they were',()=>{
  for(const s of S){assert.equal(quickLevel(s,false),s);assert.ok(Math.abs(takeLevel(s,.6,PAR,false)-Math.min(1,s+(.6-PAR)*.3))<1e-9);}
});
test('earned rules: a decent session is a quick record, a good one clearly beats it, a bad one clearly doesn\'t',()=>{
  for(const s of S){
    const quick=quickLevel(s,true),at=x=>takeLevel(s,x,PAR,true);
    assert.ok(Math.abs(at(PAR)-quick)<1e-9);assert.ok(at(1)-quick>=.119,`${s}: perfect +${at(1)-quick}`);assert.ok(at(.85)-quick>=.08,`${s}: good +${at(.85)-quick}`);
    assert.ok(at(0)<=quick*.61,`${s}: nothing hit ${at(0)}`);
    for(let x=.02;x<=1;x+=.02)assert.ok(at(x)>=at(x-.02),'never punished for playing better');
  }
  for(let i=1;i<S.length;i++)for(const x of [0,.3,.6,1])assert.ok(takeLevel(S[i],x,PAR,true)>=takeLevel(S[i-1],x,PAR,true),'better ratings never hurt');
  assert.ok(takeLevel(.3,1,PAR,true)<quickLevel(.65,true),'ratings still lead: a perfect rookie take is below an average pro\'s');
});
