import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as Box from './inbox.js';
import * as M from './media.js';
import * as Img from './image.js';

const career=(era='2020s')=>{const b=freshBuild();b.era=era;b.name='Nova Kane';const s=C.startCareer(b);R.ensure(s);L.ensure(s);return s;};

test('an older save starts its image from what is already known',()=>{
  const s=career();s.media={traits:{controversial:4,humble:0,authentic:1,professional:3,entertaining:0,outspoken:0,mysterious:0},stances:{},last:{},press:[]};
  const img=Img.ensure(s);
  assert.equal(img.controversy,32);assert.ok(img.sentiment<0,'a controversial record reads badly');
  assert.ok(img.industry>35,'professional answers count with the industry');
  const blank=Img.ensure(career());assert.equal(blank.controversy,0);assert.equal(blank.sentiment,0);
  for(const m of Object.keys(Img.METRICS))assert.equal(typeof blank[m],'number');
});
test('controversy pays hype, fades, and the same move gives less each time',()=>{
  const s=career();Img.ensure(s);
  const a=Img.shift(s,{controversy:10},{kind:'diss'}),b=Img.shift(s,{controversy:10},{kind:'diss'}),c=Img.shift(s,{controversy:10},{kind:'diss'});
  assert.equal(a,1);assert.equal(b,.7);assert.ok(Math.abs(c-.49)<1e-9);
  assert.ok(Math.abs(s.image.controversy-21.9)<1e-9);
  s.month+=13;assert.equal(Img.shift(s,{controversy:10},{kind:'diss'}),1,'a year later it works again');
  const before=s.image.controversy,hype=s.hype;s.image.controversy=10;
  Img.monthly(s);assert.ok(s.hype>hype,'controversy pays out hype');assert.equal(s.image.controversy,8,'and fades by itself');
  assert.ok(before>0);
});
test('high controversy comes due as a backlash, which costs sentiment, the deal and the labels',()=>{
  let hit=null;
  for(let i=0;i<40&&!hit;i++){
    const s=career();s.artistId=`b${i}`;Img.ensure(s);s.image.controversy=90;s.labels.rel.sterling.interest=60;
    s.deal={label:'neon',satisfaction:60,history:[]};
    const out=Img.monthly(s);if(out.backlash)hit=s;
  }
  assert.ok(hit,'at 90 controversy a backlash comes within a few tries');
  assert.ok(hit.image.sentiment<-10);assert.equal(hit.deal.satisfaction,54);assert.equal(hit.labels.rel.sterling.interest,55);
  assert.equal(hit.image.backlashes,1);assert.ok(hit.image.controversy<90*Img.DECAY);
  assert.ok(hit.press.events.some(e=>e.kind==='backlash'));
  const calm=career();Img.ensure(calm);for(let i=0;i<24;i++){calm.month++;assert.equal(Img.monthly(calm).backlash,false);}
});
test('virality depends on the year: 2026 spreads nationally, 1994 stays local',()=>{
  const old=career('1990s'),now=career('2020s');Img.ensure(old);Img.ensure(now);
  assert.ok(Img.viralChance(now,50)>Img.viralChance(old,50)*2.5);
  let got={};
  for(const [k,s] of [['old',old],['now',now]])for(let i=0;i<200&&!got[k];i++){s.fans=20000;const r=Img.rollViral(s,100,'"Test"',`t${i}`);if(r)got[k]={...r,s};}
  assert.ok(got.old&&got.now,'both can spread');
  assert.equal(got.old.local,true);assert.equal(got.now.local,false);
  assert.ok(got.now.fans>got.old.fans*3,'a 2020s clip reaches far more people');
  assert.ok(M.published(got.now.s).some(x=>x.kind==='viral'&&x.outlet==='daily'),'national news picks it up');
  assert.ok(!(got.old.s.press.stories.some(x=>x.kind==='viral'&&x.outlet==='daily')),'1990s: the city talks, the papers don\'t');
  assert.ok(got.now.s.labels.rel.neon.interest>got.now.s.labels.rel.foundation.interest,'Neon District likes a moment; the purists don\'t');
});
test('a statement brings controversy down at a cost in respect, and works less each time',()=>{
  const s=career();Img.ensure(s);
  assert.equal(Img.apologyBlocked(s),'Nothing to apologize for');
  s.image.controversy=50;s.respect=40;
  const k=Img.apologize(s,C.changeRespect);assert.equal(k,1);assert.equal(s.image.controversy,20);assert.equal(s.respect,37);assert.ok(s.image.sentiment>=8);
  assert.throws(()=>Img.apologize(s,C.changeRespect),/just put out a statement/);
  s.month+=3;s.image.controversy=50;
  assert.equal(Img.apologize(s,C.changeRespect),.7);assert.equal(s.image.controversy,29);
});
test('brands offer when you are liked and known, pay monthly, and walk when the public turns',()=>{
  let s=null;
  for(let i=0;i<60&&!s;i++){const t=career();t.artistId=`br${i}`;t.fans=200000;Img.ensure(t);Object.assign(t.image,{mainstream:60,sentiment:20});
    for(let m=0;m<8&&!t.image.offers.length;m++){t.month++;Img.monthly(t);t.image.sentiment=20;}if(t.image.offers.length)s=t;}
  assert.ok(s,'a known, liked artist gets an offer');
  const id=s.image.offers[0].id,thread=Box.thread(s,`brand:${id}`);
  assert.ok(thread&&thread.unread===1,'the offer arrives in the inbox');
  assert.deepEqual(Box.replies(s,`brand:${id}`).map(r=>r.id),['brand-yes','brand-no']);
  Img.acceptBrand(s,id);assert.equal(s.image.offers.length,0);
  const cash=s.cash;s.month++;const out=Img.monthly(s);assert.ok(out.paid>0);assert.equal(s.cash,cash,'the brand is billed');
  assert.equal(s.finance.due.reduce((n,x)=>n+x.amount,0),out.paid);
  s.image.sentiment=-30;s.month++;assert.ok(Img.monthly(s).lost);assert.equal(s.image.brand,null);
  const unknown=career();Img.ensure(unknown);assert.equal(Img.brandReady(unknown),false);
});
test('public moments move the right numbers',()=>{
  const s=career();Img.ensure(s);
  Img.onDeal(s,'signed','sterling');assert.ok(s.image.street<Img.ensure(career()).street);assert.equal(s.image.industry,40);
  const t=career();Img.ensure(t);const st=t.image.street;Img.onDeal(t,'declined','sterling');assert.equal(t.image.street,st+3);
  Img.onBattle(t,true,'Saint');assert.ok(t.image.controversy>0);
  const u=career();Img.ensure(u);Img.onWalkout(u,{name:'The Drop'});assert.equal(u.image.controversy,8);assert.match(u.image.history[0].text,/Walked out/);
  const before=Img.reception(u);u.image.sentiment=40;assert.ok(Img.reception(u)>before);assert.equal(Img.reception(u),1.1);
  const v=Img.view(u);assert.equal(v.metrics.length,5);assert.equal(v.metrics.find(m=>m.id==='sentiment').word,'Loved');
});
