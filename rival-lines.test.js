// Rival lines and the facts (docs/dialogue-plan.md): a rival only claims what happened between you.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as L from './labels.js';
import * as M from './memories.js';
import * as R from './rivals.js';
import * as V from './voice.js';
import {freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,ours=live.filter(e=>['rivalry','collab'].includes(e.kind)),get=k=>live.find(e=>e.id===`RC2-${k}`);
const career=(year=2012,i=0)=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:`rl${i}`,startYear:year});R.ensure(s);L.ensure(s);Object.assign(s,{month:40,fans:5e4,respect:60});s.songs.push({id:1,title:'Glass',status:'released',type:'lyrical',releasedMonth:38,quality:80,critic:80});return s;};
const round=o=>({month:39,by:'you',title:'Theirs',yourTitle:'Yours',yours:60,theirs:70,winner:'them',...o});
const using=f=>{D.install(live);try{return f();}finally{D.setClean(false);D.install([]);}};
const holds=(s,k,who='saint',memory=null)=>D.holds(s,get(k),{speaker:who,memory});

test('all 48 rival lines are approved by a person',()=>{assert.equal(ours.length,48);const all=fs.readdirSync('content/dialogue/rivals').flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/rivals/${f}`)).entries);assert.equal(all.length,48);for(const e of all){assert.equal(e.status,'released');assert.ok(e.review?.by,e.id);for(const n of e.needs??[])assert.ok(D.CHECKS[n],n);}});
test('a round you never answered isn\'t one you finished strong',()=>{
  const s=career(),q=R.relation(s,'saint');q.rounds=[round({yourTitle:null,yours:null,by:'them'})];for(const k of ['PL0043','PL0045','RV0013'])assert.equal(holds(s,k),false,k);
  q.rounds=[round()];for(const k of ['PL0043','PL0045','RV0013'])assert.equal(holds(s,k),true,k);
  q.rounds=[round({by:'battle'})];assert.equal(holds(s,'PL0042'),false,'nobody can play a live battle again');
});
test('what they remember about a round is about that round',()=>{
  const s=career(),q=R.relation(s,'saint'),recall=k=>M.recall(s,k,'saint')[0];
  q.rounds=[round({month:30,winner:'you',title:null,theirs:null})];assert.equal(holds(s,'MM0021','saint',recall('battle-won')),false,'they had no verse to find mistakes in');
  q.rounds=[round({month:30,winner:'you'})];assert.equal(holds(s,'MM0021','saint',recall('battle-won')),true);
  q.rounds=[round({month:30})];assert.equal(holds(s,'MM0023','saint',recall('battle-lost')),false,'you did answer');
  q.rounds=[round({month:30,yours:null,yourTitle:null})];assert.equal(holds(s,'MM0023','saint',recall('battle-lost')),true);
});
test('"never been in the same room" ends with the first song together',()=>{const s=career();assert.equal(holds(s,'CO0004','nyx'),true);s.songs[0].feature={id:'nyx',name:'Nyx'};assert.equal(holds(s,'CO0004','nyx'),false);assert.equal(holds(s,'CO0004','saint'),true);});
test('nobody talks about your record before there is one',()=>{const s=career();s.songs=[];for(const k of ['RV0005','RV0006','TK0047'])assert.equal(holds(s,k),false);});
test('they only ask "was it about me?" when it could have been, and the quote sits right in the sentence',()=>using(()=>{
  let n=0;for(const said of [...M.SOMEBODY,'Press play. That\'s the description.'])for(let i=0;i<40;i++){const s=career(2012,i);s.media={press:[{outlet:'spill',month:36,quote:said}]};const x=D.pick(s,'rivalry','remember',{speaker:R.CAST[i%R.CAST.length].id,rival:'saint'});if(!x)continue;n++;assert.ok(M.SOMEBODY.includes(said));
    const t=D.render(x);assert.doesNotMatch(t,/[{}]|undefined|\." (?=[a-z])/,t);assert.match(t,x.id==='RC2-MM0025'?/[.']" Was it about me\?$/:/^You said ".+[^.]" on Spill Session\. I laughed/);}
  assert.ok(n>20,`${n}`);
}));
test('every rival, every kind of moment, every era: clean when asked, true to the year, nothing left blank',()=>using(()=>{
  const heard=new Set(),who=new Set();
  for(const clean of [false,true]){D.setClean(clean);for(const year of [1984,1996,2004,2014,2024,2036])for(const r of R.CAST)for(const kind of ['rivalry','collab'])for(const sit of D.KINDS[kind].situations)for(let i=0;i<8;i++){
    const s=career(year,i),rel=R.relation(s,r.id),lost=i%2;s.rivals.cast[r.id].nextDrop=41;rel.rounds=[round({month:sit==='remember'?30:39,winner:sit==='you-won'||sit==='remember'&&!lost?'you':'them',...(i%4===3?{yours:null,yourTitle:null}:{})})];
    const x=D.pick(s,kind,sit,{speaker:r.id,rival:r.id,bond:70});if(!x)continue;const e=live.find(q=>q.id===x.id),t=D.render(x);heard.add(x.id);who.add(r.id);assert.ok(!(clean&&e.explicit),x.id);assert.ok(V.fits(s,e.text));assert.doesNotMatch(t,/[{}]|undefined|null| {2}/,t);assert.ok(D.holds(s,e,{speaker:r.id,memory:e.about?M.recall(s,e.about,r.id)[0]:null}),x.id);}}
  assert.equal(who.size,R.CAST.length);assert.deepEqual(ours.map(e=>e.id).filter(id=>!heard.has(id)&&!['RC2-MM0025','RC2-MM0026'].includes(id)),[]);
}));
