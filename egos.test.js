import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as B from './beats.js';
import * as G from './egos.js';
import * as Pol from './politics.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Rel from './producer-relations.js';
import * as SE from './studio-events.js';
import {applyPreset,freshBuild} from './model.js';
const big=()=>{const s=C.startCareer(applyPreset(freshBuild(),'mic'),{startYear:2010});R.ensure(s);L.ensure(s);Object.assign(s,{month:30,respect:80,fans:5e5,cash:2e5,actionsLeft:7,energy:100});return s;};
const on=(f,to=true)=>{const was=G.EGO.on;G.EGO.on=to;try{return f();}finally{G.EGO.on=was;}};
const opened=(id,s=big())=>{const beat=G.specialBeat(s,id);Pol.open(s,'catch',{from:id,beat});return {s,beat,p:Pol.pending(s)};};

test('switched off, nothing happens and nothing changes',()=>{const was=G.EGO.on;G.EGO.on=false;try{const s=big();assert.equal(G.offer(s),null);assert.equal(G.boasted(s),null);assert.equal(G.difficult('metro'),false);for(let k=0;k<60;k++){s.politics=null;Pol.weekly(s);assert.ok(!['catch','brag'].includes(s.politics.open?.id));s.month++;}}finally{G.EGO.on=was;}});
test('the beat is better than anything they sell',()=>on(()=>{for(const id of Object.keys(G.DIFFICULT)){const s=big(),x=G.specialBeat(s,id);assert.ok(x.quality>=B.producer(id).quality[1],id);assert.deepEqual(x,G.specialBeat(s,id));}}));
test('taking it on their terms costs what it says, once',()=>on(()=>{
  for(const [id,D]of Object.entries(G.DIFFICULT)){
    const {s,beat,p}=opened(id),cash=s.cash,take=p.choices.find(c=>c.id==='take'),price=beat.price*(D.pay??1);assert.ok(take.detail.includes(D.cost));assert.ok(take.label.includes(price.toLocaleString('en-US')));
    Pol.choose(s,'take');assert.equal(cash-s.cash,price);assert.equal(B.unused(s).at(-1).catch,id);
    const song=C.write(s,'lyrical',()=>.5);Object.assign(s,{actionsLeft:7,energy:100});C.record(s,song.id,()=>.5,{beat:beat.id});
    assert.equal(100-s.energy,25+(D.energy??0),id);for(const [k,n]of Object.entries(D.color??{}))assert.equal(song.dnaBoosts[k],n);assert.equal(G.onRecorded(s,song),null);assert.equal(B.unused(s).length,0);
  }}));
test('pushing back gets it clean, or loses it',()=>on(()=>{
  const a=opened('malik-redline');const cash=a.s.cash;Pol.choose(a.s,'push',()=>0);assert.equal(cash-a.s.cash,a.beat.price);assert.equal(B.unused(a.s).at(-1).catch,undefined);
  const b=opened('malik-redline'),before=Rel.relationship(b.s,'malik-redline').chemistry,c=b.s.cash;Pol.choose(b.s,'push',()=>.99);assert.equal(b.s.cash,c);assert.equal(B.unused(b.s).length,0);assert.ok(Rel.relationship(b.s,'malik-redline').chemistry<before);
}));
test('walking away, or never answering, costs nothing',()=>on(()=>{const {s}=opened('metro'),c=s.cash,r=s.respect,h=Rel.relationship(s,'metro').chemistry;Pol.choose(s,'walk');assert.equal(s.cash,c);assert.equal(s.respect,r);assert.equal(Rel.relationship(s,'metro').chemistry,h);assert.equal(Pol.EVENTS.catch.fallback,'walk');}));
test('you can\'t take what you can\'t pay for',()=>on(()=>{const {s}=opened('metro');s.cash=10;const p=Pol.pending(s);assert.ok(p.choices.find(c=>c.id==='take').blocked);assert.throws(()=>Pol.choose(s,'take'));assert.equal(G.offer(s),null);}));
test('they brag once about a record that did well, and every answer lands',()=>on(()=>{
  for(const [way,roll]of [['let',0],['call',0],['call',.99],['public',0],['public',.99]]){const s=big();s.songs=[{id:1,title:'Big One',status:'released',releasedMonth:28,critic:90,beat:{id:'q',producer:'metro'}}];
    const e=Pol.EVENTS.brag.when(s);assert.equal(e.song,'Big One');Pol.open(s,'brag',e);assert.ok(Pol.pending(s).text.includes('Big One'));Pol.choose(s,way,()=>roll);assert.equal(Pol.EVENTS.brag.when(s),null);}
}));
test('the studio is tenser with one of them',()=>{const s=big();s.songs=[];const song={id:9,title:'x',status:'recorded',type:'lyrical',beat:{id:'q',producer:'metro',style:'pop'},quality:60,parts:{lyrics:60,hook:60,delivery:60,mix:60,production:60}};C.songParts(song);s.artistry??={};s.artistry.studio??={pending:null,last:{},log:[]};const calm=on(()=>SE.weights(s,song).disagreement,false);on(()=>assert.ok(Math.abs(SE.weights(s,song).disagreement-calm-G.FRICTION)<1e-9));});
