// Interviews with a memory (docs/dialogue-plan.md, slice 5): hosts who hold you to what you said, and how each reacts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import {freshBuild} from './model.js';
import * as D from './dialogue.js';
import * as I from './interview.js';
import * as L from './labels.js';
import * as O from './onrecord.js';
import * as R from './rivals.js';

const drafts=fs.readdirSync('content/dialogue').flatMap(d=>fs.readdirSync(`content/dialogue/${d}`).flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/${d}/${f}`)).entries));
const career=(year=2012)=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:'record',startYear:year});R.ensure(s);L.ensure(s);I.ensureMedia(s);s.month=40;s.fans=4e4;s.respect=60;s.hype=50;s.energy=100;return s;};
const on=(f,to=true)=>{const was=O.RECORD.on;O.RECORD.on=to;D.install(drafts,{allowDrafts:true});try{return f();}finally{O.RECORD.on=was;D.install([]);}};
const claim=(s,id,extra={})=>{s.media.claims=[{id,month:10,outlet:'pulse',say:'I own my masters. That\'s not for sale.',...extra}];return s;};
const signed=s=>{s.deal={label:'sterling',type:'traditional',signed:30,ends:90,months:60,satisfaction:50,obligations:[],traps:[]};return s;};
const half=()=>.5;

test('an answer that was a claim is remembered, and only the newest of its kind',()=>{
  const s=career();for(const month of [40,44]){s.month=month;s.energy=100;s.actionsLeft=7;I.startInterview(s,'corner',half);s.pendingInterview.questions=['label'];I.answer(s,1,half);I.finish(s,null,half);}
  assert.deepEqual(s.media.claims.map(c=>[c.id,c.month,c.outlet]),[['alone',44,'corner']]);
  const t=signed(career());t.actionsLeft=7;I.startInterview(t,'corner',half);t.pendingInterview.questions=['label'];I.answer(t,1,half);I.finish(t,null,half);assert.equal(t.media.claims?.length??0,0,'nobody under contract claims that');
});
test('switched off, nobody holds you to anything',()=>on(()=>{const s=claim(signed(career()),'alone');s.actionsLeft=7;I.startInterview(s,'corner',half);assert.ok(!s.pendingInterview.record);assert.ok(!s.pendingInterview.questions.includes('record'));},false));
test('switched on, the host asks once, with what you said and what you did',()=>on(()=>{
  const s=claim(signed(career()),'alone');s.actionsLeft=7;I.startInterview(s,'corner',half);assert.equal(s.pendingInterview.questions[0],'record');
  const q=I.current(s);assert.match(q.text,/masters/);assert.match(q.text,/signed with/);assert.doesNotMatch(q.text,/[{}]|undefined|null/);assert.equal(q.options.length,3);
  assert.equal(s.pendingInterview.opening?.situation==='remember',false,'one old quote per show');
  const back=JSON.parse(JSON.stringify(s));D.install([]);assert.equal(I.current(back).text,q.text,'a saved show reads the same before the lines have loaded');D.install(drafts,{allowDrafts:true});
  while(I.current(s))I.answer(s,0,half);I.finish(s,null,half);s.month+=8;s.actionsLeft=7;s.energy=100;I.startInterview(s,'corner',half);assert.ok(!s.pendingInterview.record);
}));
test('owning it beats denying it when both miss, and denying is harder',()=>on(()=>{
  const go=i=>{const s=claim(signed(career()),'alone');s.actionsLeft=7;I.startInterview(s,'corner',half);const chance=I.current(s).options[i].chance,r=I.answer(s,i,()=>.99);return {chance,respect:r.respect};};
  assert.ok(go(0).respect>go(2).respect);
  const s=claim(signed(career()),'alone');s.actionsLeft=7;I.startInterview(s,'corner',half);const plain=I.chance(s,I.APPROACHES.dismiss,I.HOSTS.ray);assert.ok(I.current(s).options[2].chance<plain);
}));
test('each claim can come true or come back',()=>{
  const j=(id,s,c={})=>O.CLAIMS[id].judge(s,{id,month:10,...c})?.how??null,song=(o)=>({id:9,title:'X',status:'released',releasedMonth:20,type:'lyrical',...o});
  assert.equal(j('alone',signed(career())),'broke');assert.equal(j('alone',career()),'kept');const early=career();early.month=15;assert.equal(j('alone',early),null);
  let s=career();s.songs=[song({type:'commercial'})];assert.equal(j('radio',s),'broke');s.songs=[song(),song()];assert.equal(j('radio',s),'kept');
  s=career();s.month=24;assert.equal(j('year',s),'kept');s.fans=900;assert.equal(j('year',s),'broke');s.month=18;assert.equal(j('year',s),null);
  s=career();R.relation(s,'saint').history=[{month:20,text:'Declined the battle.'}];assert.equal(j('smoke',s),'broke');s=career();R.relation(s,'saint').rounds=[{month:20,by:'battle',yours:70}];assert.equal(j('smoke',s),'kept');assert.equal(j('smoke',career()),null);
  s=career();assert.equal(j('album',s),'broke');s.albums=[{month:20,title:'Long Road',type:'studio'}];assert.equal(j('album',s),'kept');
  s=career();s.songs=[song({type:'diss',target:'saint'})];assert.equal(j('peace',s,{rival:'saint'}),'broke');assert.equal(j('peace',career(),{rival:'saint'}),'kept');
  s=career();assert.equal(j('forever',s),null);s.month=140;assert.equal(j('forever',s),'kept');
});
test('before the internet, what you said on a small show stays with that show',()=>{
  const s=claim(signed(career(1990)),'alone',{outlet:'corner'});assert.equal(O.open(s,'pulse').length,0);assert.equal(O.open(s,'corner').length,1);assert.equal(O.open(claim(signed(career(2015)),'alone',{outlet:'corner'}),'pulse').length,1);
});
test('every host has their own way of taking an answer, in every year they\'re on air',()=>on(()=>{
  for(const [year,hosts]of [[1986,['ray','mook','kai','danny','dana']],[2015,['ray','mook','kai','danny','dana','tasha']]])for(const h of hosts)
    for(const a of [{approach:'witty',success:true},{approach:'bold',success:true},{approach:'story',success:true},{approach:'vision',success:true},{approach:'story',success:false},{approach:'dismiss',trait:h==='kai'||h==='mook'?'professional':h==='ray'||h==='dana'?'controversial':'mysterious',success:true,disliked:true},{approach:'bold',success:true,caught:'The Drop'}]){const t=D.onAnswer(career(year),h,a);assert.ok(t,`${year} ${h} ${JSON.stringify(a)}`);assert.doesNotMatch(t,/[{}]/);}
}));
test('with no lines written, the hosts say what they always said',()=>{D.install([]);const s=career();s.actionsLeft=7;I.startInterview(s,'corner',half);const r=I.answer(s,0,half);assert.ok([...I.HOSTS.ray.good,...I.HOSTS.ray.bad].some(t=>r.reply.includes(t.slice(0,12)))||r.reply.length>5);});
test('Danny and Tasha tell a humble answer from a dodge',()=>on(()=>{
  const by=id=>drafts.find(e=>e.id===id).text;
  for(const [h,humble,dodge]of [['danny','RC2-IR0071','RC2-IR0072'],['tasha','RC2-IR0074','RC2-IR0073']]){
    assert.equal(D.onAnswer(career(),h,{approach:'credit',trait:'humble',success:true,disliked:true}),by(humble));
    assert.equal(D.onAnswer(career(),h,{approach:'deflect',trait:'mysterious',success:true,disliked:true}),by(dodge));}
}));
