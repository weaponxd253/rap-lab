import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,PRESETS} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as Rel from './release.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
const build=id=>id?{...freshBuild(),picks:{...PRESETS.find(p=>p.id===id).picks}}:freshBuild();
function career(extra={}){const s=Object.assign(C.startCareer(build('artistry')),{cash:50000,energy:100,fans:8000,month:20},extra);R.ensure(s);L.ensure(s);for(const c of Object.values(s.rivals.cast))c.nextDrop=99;return s;}
function recorded(s,type='commercial',seed=3){const w=C.write(s,type,seeded(seed));s.actionsLeft=3;s.energy=100;const song=C.record(s,w.id,seeded(12345));s.actionsLeft=3;s.energy=100;return song;}

test('four generated covers in different palettes, the same every time, and a commissioned one that costs more as you grow',()=>{
  const song={id:4,title:'Paper Weather'},a=Rel.covers(song);
  assert.equal(a.length,4);assert.equal(new Set(a.map(c=>c.palette)).size,4);assert.deepEqual(a,Rel.covers(song));
  assert.equal(Rel.commissioned(song).kind,'commissioned');
  assert.ok(Rel.commissionCost(career({fans:2e6}))>Rel.commissionCost(career()));
});
test('a commissioned cover costs money and buys more hype than a generated one',()=>{
  const s=career(),t=career(),a=recorded(s),b=recorded(t);
  const hype=x=>x.hype;
  Rel.prepare(s,a.id,{cover:Rel.covers(a)[0]});C.release(s,a.id,seeded(9));
  const cash=t.cash;Rel.prepare(t,b.id,{cover:Rel.commissioned(b)});C.release(t,b.id,seeded(9));
  assert.equal(t.cash,cash-Rel.commissionCost(t));assert.ok(Math.abs(hype(t)-hype(s)-(Rel.COMMISSIONED_HYPE-Rel.GENERATED_HYPE))<1e-9);
  assert.equal(b.cover.kind,'commissioned');assert.equal(b.prep,undefined);
});
test('rivals plan their drops, and sharing a month with a bigger one costs new listeners',()=>{
  const s=career();s.rivals.cast['rico-v'].nextDrop=s.month;s.rivals.cast['young-kade'].nextDrop=s.month;
  const d=Rel.drops(s,s.month).map(x=>x.id);assert.ok(d.includes('rico-v')&&d.includes('young-kade'));
  const c=Rel.clash(s,s.month);assert.deepEqual(c.who,['Rico V'],'a small drop doesn\'t bury you');assert.ok(c.keep<.9&&c.keep>=.6);
  const quiet=career(),a=recorded(s),b=recorded(quiet);
  C.release(s,a.id,seeded(5));C.release(quiet,b.id,seeded(5));
  assert.ok(a.discoveryStreams<b.discoveryStreams*.9);assert.deepEqual(a.dropClash,['Rico V']);
  // The rival really drops on its week of the month, and plans the next one.
  const rico=s.rivals.cast['rico-v'],before=rico.releases;rico.dropWeek=2;
  R.weekly(s,seeded(2));assert.equal(rico.releases,before,'not before its week');
  s.week=2;R.weekly(s,seeded(2));
  assert.equal(rico.releases,before+1);assert.ok(rico.nextDrop>s.month);assert.ok(rico.dropWeek>=0&&rico.dropWeek<4);
  R.monthly(s,seeded(3));assert.equal(rico.releases,before+1,'the rivals\' month no longer drops');
});
test('announcing for next month spends the action now, and the song comes out next month with pre-saves',()=>{
  const s=career(),t=career(),a=recorded(s),b=recorded(t);
  const actions=s.actionsLeft;Rel.schedule(s,a.id,{});
  assert.equal(a.status,'scheduled');assert.equal(s.actionsLeft,actions-1);assert.throws(()=>C.release(s,a.id),/Record it first/);
  C.endMonth(s);assert.equal(a.status,'released');assert.equal(a.releasedMonth,21);assert.ok(a.presaved);assert.ok(a.reactions);
  t.month=21;C.release(t,b.id,seeded(5));
  assert.ok(a.fanStreams>b.fanStreams*1.1,'pre-saves lift the first month');
  const diss=R.writeDiss(s,'crash','lyrical',seeded(2));s.actionsLeft=3;s.energy=100;C.record(s,diss.id,seeded(3));
  assert.throws(()=>Rel.schedule(s,diss.id,{}),/can't wait/);
});
test('features: friends are free, beefs are off the table, and a guest brings their fans',()=>{
  const s=career(),song=recorded(s),o=Rel.featureOptions(s,song);
  const kade=o.find(x=>x.id==='young-kade');assert.ok(kade);assert.equal(kade.fee,0);assert.equal(kade.blocked,null);
  assert.ok(!o.some(x=>x.id==='rico-v'),'strangers aren\'t on the list');
  const crash=R.relation(s,'crash');crash.mutual=70;crash.intensity=60;
  assert.match(Rel.featureBlocked(s,song,'crash'),/beefing/);assert.throws(()=>Rel.prepare(s,song.id,{feature:'crash'}),/beefing/);
  const t=career(),other=recorded(t);s.rivals.cast['young-kade'].fans=t.rivals.cast['young-kade'].fans=20000;
  const mutual=R.relation(s,'young-kade').mutual;
  Rel.prepare(s,song.id,{feature:'young-kade'});C.release(s,song.id,seeded(5));C.release(t,other.id,seeded(5));
  assert.ok(song.discoveryStreams>other.discoveryStreams);assert.equal(song.feature.name,'Young Kade');
  assert.ok(R.relation(s,'young-kade').mutual>mutual);
});
test('reactions: the review follows the critics, the feed notices what stood out, and none of it rolls the game\'s dice',()=>{
  const s=career(),t=career(),a=recorded(s),b=recorded(t);
  C.release(s,a.id,seeded(5));C.release(t,b.id,seeded(5));
  assert.equal(a.critic,b.critic);assert.deepEqual(a.reactions,b.reactions,'same song, same reactions');
  const r=a.reactions;assert.equal(r.feed.length,5);assert.equal(r.review.score,a.critic/10);
  const band=a.critic>=85?'rave':a.critic>=72?'good':a.critic>=58?'mixed':a.critic>=42?'meh':'pan';assert.equal(r.review.band,band);
  const great={...a,critic:90,quality:90,parts:{lyrics:90,hook:95,delivery:90,production:90,mix:90}};
  assert.equal(Rel.react(s,great).review.band,'rave');
  assert.match(Rel.react(s,{...great,parts:{...great.parts,mix:30}}).feed.map(f=>f.text).join(' '),/mix|vocals/);
});
test('the industry weighs in: your label head when signed, Theo while labels watch',()=>{
  const s=career();s.labels.rel.crossline.interest=30;const a=recorded(s);C.release(s,a.id,seeded(5));
  assert.equal(a.reactions.voices[0].who,'Theo Banks');assert.ok(s.labels.messages.some(m=>m.text===a.reactions.voices[0].text));
  const t=career();t.labels.rel.sterling.interest=80;const o=L.makeOffer(t,'sterling');t.labels.offers.push(o);K.sign(t,o.id);
  const b=recorded(t);t.actionsLeft=3;C.release(t,b.id,seeded(5));
  assert.equal(b.reactions.voices[0].who,'Victoria Sterling');
});
test('an album gets a cover, a review and a feed',()=>{
  const s=career(),ids=[];for(let i=0;i<6;i++)ids.push(recorded(s,'commercial',10+i).id);
  const album=C.releaseAlbum(s,ids,seeded(4));
  assert.ok(album.cover);assert.equal(album.reactions.feed.length,5);assert.equal(album.reactions.review.score,album.critic/10);
  assert.ok(ids.every(id=>s.songs.find(x=>x.id===id).cover));
});

test('Danny on the radio: a song title inside his quote takes single quotes, not doubled double ones',()=>{
  for(let k=0;k<8;k++){
    const s=career({hype:80}),song=recorded(s,'commercial',3+k);song.title=`Rooftop Gospel ${k}`;
    Rel.afterRelease(s,song);
    const n=s.rivals.news.find(x=>/Danny Vance on Wave/.test(x.text));if(!n)continue;
    assert.doesNotMatch(n.text,/“"|"”|“[^”]*"/,n.text);
    if(n.text.includes('Rooftop'))assert.match(n.text,/‘Rooftop Gospel \d’/);
    return;
  }
  assert.fail('Danny never spoke');
});
