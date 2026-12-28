// The first thing the album studio and the Beat Library show: something you can act on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from './career.js';
import * as Art from './artistry.js';
import * as B from './beats.js';
import * as P from './production.js';
import * as Album from './album-studio.js';
import {beatPicks,MAX_PICKS} from './beat-picks.js';
import {installCatalogue} from './audio-catalogue.js';
import {applyPreset,freshBuild} from './model.js';
installCatalogue(JSON.parse(readFileSync(new URL('./assets/audio/metadata/instrumentals.json',import.meta.url))));
const career=(id='pen')=>{const s=Object.assign(C.startCareer(applyPreset(freshBuild(),id),{startYear:2004}),{cash:8000});Art.ensure(s);return s;};
const make=(s,n)=>{const r=B.seeded(`steps${n}`);for(let i=0;i<n;i++){s.actionsLeft=7;s.energy=100;const w=C.write(s,['lyrical','storytelling','commercial'][i%3],r);s.actionsLeft=7;s.energy=100;C.record(s,w.id,r);}s.actionsLeft=7;s.energy=100;return s;};

test('an empty shelf says what is missing, then offers a project that can come out',()=>{
  const s=career();assert.deepEqual(Album.suggest(s),{type:'ep',songIds:[],have:0,need:3,written:0});assert.throws(()=>Album.startSuggested(s),/no songs ready/);
  make(s,2);assert.equal(Album.suggest(s).need,1);
  for(const [n,type] of [[3,'ep'],[5,'ep'],[6,'studio'],[14,'studio']]){
    const c=make(career(),n),saved=JSON.stringify(c),x=Album.suggest(c);assert.equal(JSON.stringify(c),saved,'looking changes nothing');
    assert.equal(x.type,type);assert.equal(x.songIds.length,Math.min(n,10));assert.equal(new Set(x.songIds).size,x.songIds.length);
    const p=Album.startSuggested(c);assert.equal(Album.contentBlocked(c,p),null);assert.deepEqual(p.items.map(i=>i.songId),x.songIds);
    assert.throws(()=>Album.fill(c,p.id),/already/);if(n<10)assert.equal(Album.suggest(c).songIds.length,0,'songs on one desk aren\'t offered for another');
  }
});
test('the first order is a start, not the answer: moving tracks can beat it',()=>{
  let better=0;
  for(const id of ['pen','mic','artistry']){const s=make(career(id),7),p=Album.startSuggested(s),first=Album.evaluate(s,p).score;let best=first;
    for(let a=0;a<7;a++)for(let b=0;b<7;b++){if(a===b)continue;const q=structuredClone(p),[x]=q.items.splice(a,1);q.items.splice(b,0,x);best=Math.max(best,Album.evaluate(s,q).score);}if(best>first)better++;}
  assert.ok(better>=2,`${better} of 3 could be improved with one move`);
});
test('beat picks: a few you can have today, each better than the free loop, with a reason',()=>{
  for(const id of ['custom','pen','artistry'])for(const type of Object.keys(C.SONG_TYPES)){
    const s=career(id),saved=JSON.stringify(s.cash),{house,picks}=beatPicks(s,type);assert.equal(JSON.stringify(s.cash),saved);
    assert.ok(picks.length<=MAX_PICKS);assert.equal(new Set(picks.map(p=>p.beat.id)).size,picks.length);
    for(const p of picks){assert.ok(p.value>house&&p.cost<=s.cash&&p.why);assert.equal(P.availability(s,p.beat.producer),null);assert.equal(P.purchaseBlocked(s,p.beat,'nonexclusive'),null);assert.ok(p.value<=picks[0].value);}
  }
  const s=career(),top=beatPicks(s,'lyrical').picks[0];assert.ok(top);
  const cash=s.cash;B.buy(s,top.beat.id,'nonexclusive',{expectedPrice:top.cost});assert.equal(s.cash,cash-top.cost);assert.ok(!beatPicks(s,'lyrical').picks.some(p=>p.beat.id===top.beat.id),'not offered twice');
  const broke=Object.assign(career(),{cash:0}),b=beatPicks(broke,'lyrical');assert.equal(b.picks.length,0);assert.ok(b.short.cost>0);
});
