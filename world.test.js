import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild,PRESETS} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as Rel from './release.js';
import * as Box from './inbox.js';
import * as W from './world.js';
import * as S from './seasons.js';

function seeded(seed=1){return ()=>((seed=(seed*16807)%2147483647)-1)/2147483646;}
const build=id=>id?{...freshBuild(),picks:{...PRESETS.find(p=>p.id===id).picks}}:freshBuild();
function career(extra={}){const s=Object.assign(C.startCareer(build('artistry')),{cash:50000,energy:100,fans:8000},extra);s.build.name='Test';R.ensure(s);L.ensure(s);for(const c of Object.values(s.rivals.cast))c.nextDrop=99;return s;}
const quiet=s=>{Box.refresh(s);for(const x of Box.ensure(s).invites)x.unread=false;s.messages=[];for(const r of Object.values(s.rivals.rel))r.seen=true;return s;};

test('a week for everyone: streams weekly, the month only on its last week, with the report snapshot',()=>{
  const s=career(),r=seeded(2);
  const w=C.write(s,'commercial',r);C.record(s,w.id,r);C.release(s,w.id,r);
  const rate=w.monthlyStreams,cash=s.cash;
  let out=W.endWeek(s,r);assert.equal(out.month,null);assert.equal(s.week,1);
  assert.ok(w.monthlyStreams<rate,'the song eases off every week');assert.ok(s.monthStreams>0);assert.equal(s.cash,cash,'no pay until the month ends');
  W.endWeek(s,r);W.endWeek(s,r);out=W.endWeek(s,r);
  assert.ok(out.month);assert.equal(out.month.month,0);assert.equal(s.month,1);assert.equal(s.monthStreams,0);
  assert.ok(s.cash!==cash,'paid, and the rent taken');
  assert.ok(Box.ensure(s).invites.some(x=>x.id===`gig:${C.weekIndex(s)}`),'a gig slot for the new week');
});

test('four weekly ticks pay exactly what the month used to: weekly decay keeps the month and the lifetime',()=>{
  for(const d of [.6,.75,.85]){const w=C.weekShare(d),f=d**.25;
    const month=w*(1+f+f*f+f**3);assert.ok(Math.abs(month-1)<1e-9,`a month at decay ${d}`);
    assert.ok(Math.abs(w/(1-f)-1/(1-d))<1e-9,'and the lifetime total');}
});

test('rivals move mid-month and drop on their week; the business runs in week three',()=>{
  const s=career(),r=seeded(4),rico=s.rivals.cast['rico-v'];rico.nextDrop=0;rico.dropWeek=2;
  const fans=rico.fans;W.endWeek(s,r);assert.ok(rico.fans>fans,'fans grow every week');assert.equal(rico.releases,0);
  W.endWeek(s,r);W.endWeek(s,r);assert.equal(rico.releases,1,'out on its week');
});

test('skipping to the end of the month runs the weeks, stops for anything new, and reports the month',()=>{
  const s=quiet(career()),r=seeded(5);let weeks=0,months=0,stops=0,out;
  while(s.month===0){out=W.advance(s,{mode:'month',random:r});weeks+=out.weeks;months+=out.months.length;if(out.reason.kind!=='month'){stops++;quiet(s);}}
  assert.equal(weeks,4);assert.equal(months,1);assert.equal(s.month,1);assert.equal(s.week,0);
  assert.ok(out.months.length===1||stops>0);
});

test('skipping to the next event stops when something comes in, here a release day',()=>{
  const s=quiet(career()),r=seeded(6);
  const w=C.write(s,'commercial',r);C.record(s,w.id,r);Rel.schedule(s,w.id,{cover:Rel.covers(w)[0]});
  for(const x of Box.ensure(s).invites)x.unread=false;for(const x of Object.values(s.rivals.rel))x.seen=true;
  let out,weeks=0;for(let i=0;i<6&&w.status!=='released';i++){out=W.advance(s,{mode:'event',random:r});weeks+=out.weeks;if(w.status!=='released')quiet(s);}
  assert.equal(w.status,'released');assert.equal(out.reason.kind,'released');assert.equal(s.month,1);assert.equal(weeks,4,'out on the first day of next month');
  assert.deepEqual(W.interrupt({messages:0},{messages:2}),{kind:'messages',text:'A new message'});
  assert.equal(W.interrupt({messages:2},{messages:2}),null);
});

test('with a manager, the weeks you skip still get a show and rest; without one, nothing happens',()=>{
  const alone=quiet(career()),r=seeded(7);alone.energy=100;
  W.advance(alone,{mode:'month',random:r});assert.equal(alone.stats.shows,0);
  const s=quiet(career());s.manager={id:'julian-hale',since:0,earned:0};s.energy=100;
  const out=W.advance(s,{mode:'month',random:seeded(7)});
  assert.equal(s.stats.shows,1,'one show in the month');assert.ok(out.delegated.includes('show'));
  s.manager.delegate=false;s.energy=100;W.advance(s,{mode:'month',random:seeded(8)});assert.equal(s.stats.shows,1,'switched off');
});

test('a new quarter brings a trend and the label review; a good review pushes the next single',()=>{
  const s=career();s.labels.rel.sterling.interest=80;const o=L.makeOffer(s,'sterling');s.labels.offers.push(o);K.sign(s,o.id);
  s.deal.satisfaction=80;
  for(let i=0;i<3;i++)C.endMonth(s);
  const t=S.trend(s);assert.ok(t,'a trend for the quarter');assert.equal(s.seasons.last.trend.id,t.id);
  assert.equal(s.seasons.reviews[0].mood,'good');assert.equal(s.deal.reviewBoost,.1);
  assert.ok(s.labels.messages.some(m=>/Quarterly review/.test(m.text)));
  assert.equal(S.trendBoost(s,{type:t.type}),1+t.boost);assert.equal(S.trendBoost(s,{type:'nope'}),1);
  // The same career gets the same trend: no reroll on reload.
  const again=career();again.labels.rel.sterling.interest=80;for(let i=0;i<3;i++)C.endMonth(again);assert.equal(S.trend(again).id,t.id);
});

test('a new year: the year in review and the Static Awards, the same result on every reload',()=>{
  const run=()=>{const s=career(),r=seeded(9);s.respect=75;
    for(let m=0;m<12;m++){if(m%3===0){s.actionsLeft=7;s.energy=100;const w=C.write(s,'lyrical',r);C.record(s,w.id,r);C.release(s,w.id,r);w.critic=82;}C.endMonth(s);}
    return s;};
  const s=run(),y=s.seasons.years[0];
  assert.equal(y.year,s.startYear);assert.equal(y.releases,4);assert.ok(y.best);assert.ok(y.fansTo>=y.fansFrom);
  const cats=s.seasons.awards.map(a=>a.category);assert.ok(cats.includes('single')&&cats.includes('lyricist'),'nominated');
  assert.deepEqual(run().seasons.awards,s.seasons.awards);
  const wins=s.seasons.awards.filter(a=>a.win).length;assert.equal(s.stats.awards??0,wins);
});
