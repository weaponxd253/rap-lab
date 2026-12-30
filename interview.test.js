import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ANSWERS} from './onrecord.js';
import * as C from './career.js';
import * as I from './interview.js';
import {ATTRIBUTES,freshBuild,applyPreset} from './model.js';
import {PORTRAIT_SIZE} from './looks.js';

const seq=(...v)=>{let i=0;return ()=>v[i++%v.length];};
function career(preset){let b=freshBuild();if(preset)b=applyPreset(b,preset);b.name='Ink';return C.startCareer(b,{artistId:'a'});}
function webpSize(file){
  const b=readFileSync(new URL(file,import.meta.url)),chunk=b.toString('ascii',12,16);
  if(chunk==='VP8X')return {width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};
  if(chunk==='VP8L'){const bits=b.readUInt32LE(21);return {width:1+(bits&0x3fff),height:1+((bits>>14)&0x3fff)};}
  return {width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff};
}

test('hosts have portraits, outlets have rooms, and every check is a real attribute',()=>{
  for(const [id,h] of Object.entries(I.HOSTS))assert.deepEqual(webpSize(h.portraits),PORTRAIT_SIZE,id);
  for(const o of I.OUTLETS){assert.deepEqual(webpSize(o.background),{width:1672,height:941},o.id);for(const h of o.hosts)assert.ok(I.HOSTS[h],`${o.id}: ${h}`);}
  const ids=new Set(ATTRIBUTES.map(a=>a.id));
  for(const a of Object.values(I.APPROACHES)){for(const id of Object.keys(a.checks))assert.ok(ids.has(id),id);assert.ok(I.TRAITS[a.trait]);}
  for(const how of ['kept','broke'])for(const o of ANSWERS[how])assert.ok(I.APPROACHES[o.approach],how);
  for(const q of I.QUESTIONS.filter(q=>q.id!=='record')){assert.ok(q.options.length>=3,q.id);for(const o of q.options)assert.ok(I.APPROACHES[o.approach],`${q.id}: ${o.approach}`);}
  // Every attribute matters somewhere in an interview, apart from Flow, which is all in the music.
  const used=new Set(Object.values(I.APPROACHES).flatMap(a=>Object.keys(a.checks)));
  assert.deepEqual([...ids].filter(id=>!used.has(id)).sort(),['flow']);
});
test('a new artist can book local radio and the podcast, and the bigger shows unlock later',()=>{
  const s=career();
  assert.equal(I.outletBlocked(s,'corner'),null);assert.equal(I.outletBlocked(s,'offrecord'),null);
  assert.match(I.outletBlocked(s,'drop'),/Release a song/);assert.match(I.outletBlocked(s,'pulse'),/25K/);
  s.fans=30000;assert.equal(I.outletBlocked(s,'pulse'),null);assert.equal(I.outletBlocked(s,'spill'),null);
});
test('the ratings change the odds, and hosts reward their own taste',()=>{
  const pen=career('pen'),rookie=career(),pen2=career('industry');
  const witty=I.APPROACHES.witty,story=I.APPROACHES.story,shots=I.APPROACHES.shots;
  assert.ok(I.chance(pen,witty,I.HOSTS.ray)>I.chance(rookie,witty,I.HOSTS.ray)+.3,'95+ wordplay lands jokes far more often than 65');
  assert.ok(I.chance(pen,story,I.HOSTS.ray)>I.chance(pen,story,I.HOSTS.danny),'Ray likes authentic answers');
  assert.ok(I.chance(pen2,shots,I.HOSTS.tasha)>I.chance(pen2,shots,I.HOSTS.dana),'Tasha likes controversy, Dana does not');
  assert.equal(I.odds(.8),'Strong odds');assert.equal(I.odds(.2),'Long shot');
});
test('an interview runs question by question, then applies everything at once',()=>{
  const s=career('pen');
  I.startInterview(s,'corner',seq(.3,.7,.1,.9));
  assert.equal(s.actionsLeft,C.ACTIONS_PER_WEEK-C.actionCost('interview'));assert.equal(s.energy,100-C.ENERGY.interview);
  assert.equal(C.blocked(s,'write'),'Finish the interview first.');
  const q=I.current(s);assert.equal(q.total,3);assert.equal(q.host.name,'Ray Booker');assert.ok(q.options.every(o=>o.chance>0&&o.say));
  const before={fans:s.fans,hype:s.hype};
  for(let i=0;i<3;i++){const q=I.current(s),r=I.answer(s,q.options.findIndex(o=>o.approach!=='shots'),seq(.01));assert.equal(r.success,true);}
  assert.equal(I.current(s),null);assert.equal(I.freestyleOffered(s),true,'The Corner puts on a beat');
  I.declineFreestyle(s);
  const out=I.finish(s,null,seq(.5));
  assert.equal(s.pendingInterview,null);assert.ok(s.fans>before.fans);assert.ok(s.hype>before.hype);
  assert.equal(out.landed,100);assert.match(out.headline,/^Ink on The Corner/);
  assert.equal(s.media.press.length,1);assert.equal(s.stats.interviews,1);
  assert.match(I.outletBlocked(s,'corner'),/Booked again from/);
  assert.equal(C.blocked(s,'write'),null);
});
test('a viral radio freestyle is a career moment',()=>{
  const a=career('industry'),b=career('industry');
  for(const s of [a,b]){I.startInterview(s,'corner',seq(.5));while(I.current(s))I.answer(s,1,seq(.5));}
  const calm=I.finish(a,{grade:'B',performance:.5,hype:3,respect:1},seq(.5));
  const viral=I.finish(b,{grade:'S',performance:.95,hype:8,respect:3},seq(.5));
  assert.equal(viral.viral,true);assert.ok(viral.fans>calm.fans*2);assert.match(viral.headline,/freestyle on The Corner is everywhere/);
});
test('the media builds an image from your answers, and remembers your stances',()=>{
  const s=career('industry');s.fans=5000;
  const take=(id,approach,stance)=>{
    I.startInterview(s,id,seq(.5));
    while(I.current(s)){const q=I.current(s),i=Math.max(0,q.options.findIndex(o=>o.approach===approach));I.answer(s,i,seq(.01));}
    if(I.freestyleOffered(s))I.declineFreestyle(s);return I.finish(s,null,seq(.5));
  };
  take('offrecord','witty');C.endMonth(s);take('corner','witty');
  assert.ok(I.image(s).includes('Entertaining'));
  // Stances: say you're independent, then say you're open to labels.
  const p=s.media.stances;p.label={side:'independent',outlet:'offrecord',month:0};
  s.month+=4;I.startInterview(s,'corner',seq(.5));s.pendingInterview.questions=['label','sound','best'];
  const r=I.answer(s,0,seq(.01));
  assert.match(r.reply,/Off the Record you said the opposite/);assert.equal(r.expression,'skeptical');assert.ok(r.respect<0);
});
test('promotion pushes the latest release, and walking out costs respect',()=>{
  const s=career('artistry'),r=seq(.4,.6);
  const song=C.write(s,'commercial',r);C.record(s,song.id,r);C.release(s,song.id,r);C.endMonth(s);
  const streams=song.monthlyStreams;
  I.startInterview(s,'drop',seq(.5));assert.equal(s.pendingInterview.questions[0],'promo');
  while(I.current(s))I.answer(s,0,seq(.01));
  const out=I.finish(s,null,seq(.5));assert.ok(out.streams>0);assert.equal(song.monthlyStreams,streams+out.streams);
  const respect=s.respect,heat=s.media.traits.controversial;I.startInterview(s,'offrecord',seq(.5));I.walkOut(s);
  assert.equal(s.pendingInterview,null);assert.ok(s.respect<respect);assert.equal(s.media.traits.controversial,heat+1);
});
test('Danny is the instigator: one bait question per show, and what you say on air is kept as a spark',()=>{
  assert.ok(I.HOSTS.danny.instigator);assert.ok(I.HOSTS.danny.likes.includes('controversial'));assert.ok(I.HOSTS.danny.dislikes.includes('humble'));
  const s=career('industry'),r=seq(.4,.6);
  const song=C.write(s,'commercial',r);C.record(s,song.id,r);C.release(s,song.id,r);C.endMonth(s);
  I.startInterview(s,'drop',seq(.3,.8,.5));
  const qs=s.pendingInterview.questions;assert.equal(qs[0],'promo');
  assert.equal(qs.filter(id=>id.startsWith('bait-')).length,1,'exactly one bait question');
  while(I.current(s)){const q=I.current(s),i=Math.max(0,q.options.findIndex(o=>o.approach==='shots'));I.answer(s,i,seq(.01));}
  assert.ok(s.media.sparks.length>=1);
  assert.deepEqual(Object.keys(s.media.sparks[0]).sort(),['audience','host','kind','landed','month','outlet','outletName','say']);
  assert.equal(s.media.sparks[0].host,'danny');
  // Other hosts don't turn a joke into a spark.
  const t=career('pen');I.startInterview(t,'corner',seq(.5));while(I.current(t))I.answer(t,t.pendingInterview.answers.length%2,seq(.01));
  assert.equal((t.media.sparks??[]).filter(x=>x.host!=='danny').every(x=>x.kind),true);
});
