import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as I from './interview.js';
import * as V from './voice.js';
import * as M from './media.js';

const career=(era='2020s')=>{const b=freshBuild();b.era=era;b.name='Nova Kane';const s=C.startCareer(b);R.ensure(s);L.ensure(s);return s;};

test('news travels at the speed of its year',()=>{
  assert.equal(M.delay(career('1980s')),3);assert.equal(M.delay(career('1990s')),2);assert.equal(M.delay(career('2000s')),1);assert.equal(M.delay(career('2020s')),0);
  const s=career('1980s');s.fans=8000;
  const made=M.event(s,'declined',{label:'Sterling',labelId:'sterling'});
  assert.deepEqual(made.map(x=>x.outlet).sort(),['business','flashline','vinyl']);
  assert.equal(M.published(s).length,0,'nothing is out yet in 1984');
  s.month+=3;assert.equal(M.published(s).length,3);assert.equal(M.fresh(s).length,3);
  assert.equal(made.find(x=>x.outlet==='vinyl').tone,'up');assert.equal(made.find(x=>x.outlet==='flashline').tone,'down');
  assert.match(made.find(x=>x.outlet==='vinyl').headline,/Artistic Independence/);
  const now=career('2020s');M.event(now,'declined',{label:'Sterling',labelId:'sterling'});assert.ok(M.published(now).length>=2,'out the same day in the 2020s');
  M.markRead(now);assert.equal(M.unread(now),0);
});
test('each outlet takes the form its year allows',()=>{
  assert.deepEqual(M.form('flashline',1990),{label:'Gossip column',card:0});
  assert.deepEqual(M.form('flashline',2006),{label:'Gossip blog',card:3});
  assert.deepEqual(M.form('flashline',2015),{label:'App',card:5});
  assert.equal(M.form('culturewire',1995).label,'Newsletter');assert.equal(M.form('culturewire',2004).label,'Website');
  assert.equal(Object.keys(M.OUTLETS).length,7);
});
test('one event reads differently in each outlet, and nothing uses a word before its year',()=>{
  for(const era of ['1980s','1990s','2000s','2010s','2020s','future']){
    const s=career(era);s.fans=2e5;s.hype=60;
    M.onRelease(s,{title:'Night Shift',critic:90,breakout:true,type:'commercial'},null);
    M.onRelease(s,{title:'Shots',critic:80,breakout:false,type:'diss'},'Crash');
    M.onRelease(s,{title:'Flop',critic:30,breakout:false,type:'commercial'},null);
    M.onAlbum(s,{title:'Concrete',tracks:9,critic:82});
    M.event(s,'imprint',{imprint:'Night Shift Records'});
    for(const st of s.press.stories){
      const y=s.startYear+Math.floor(st.due/12);
      assert.deepEqual(V.anachronisms(st.headline+' '+st.body,y),[],`${era}: ${st.headline} ${st.body}`);
      assert.ok(!/\{\w+\}/.test(st.headline+st.body),`blank in ${st.headline} ${st.body}`);
    }
    const heads=new Set(s.press.stories.filter(x=>x.kind==='breakout').map(x=>x.headline));assert.ok(heads.size>=3,'the outlets don\'t share a headline');
  }
});
test('signing: the business desk, the gossip and, with fine print, an investigation',()=>{
  const s=career('2020s');s.fans=30000;
  const o={id:'x',label:'sterling',type:'traditional',terms:{advance:250000,royalty:14,commit:{unit:'album',n:2},masters:'label',marketing:50000,control:'low',months:36},neg:{traps:['cross'],revealed:[]},expires:9};
  s.labels.offers.push(o);K.sign(s,'x');
  const by=Object.fromEntries(M.published(s).map(x=>[x.outlet,x]));
  assert.ok(by.business&&by.spotlight&&by.vinyl&&by.culturewire,Object.keys(by).join());
  assert.match(by.business.body,/\$250,000/);assert.match(by.business.body,/label owns the masters/);
  assert.equal(by.vinyl.tone,'down','The Vinyl Room is wary of a major');
});
test('what you say on air becomes a headline: a shot goes to the gossip press',()=>{
  const s=career('2020s');
  const answers=[{say:'Anybody who needs a ghostwriter to say "hello." They know who they are.',success:true,hype:8,respect:1,approach:'shots',trait:'controversial',reply:'Oh!'}];
  const made=M.onInterview(s,{},answers,'Spill Session');
  assert.ok(made.some(x=>x.outlet==='flashline'&&x.body.includes('ghostwriter')));
  const calm=M.onInterview(career('2020s'),{},[{say:'My uncle\'s tapes in the car.',success:true,hype:2,respect:3,approach:'story',trait:'authentic'}],'The Corner');
  assert.deepEqual(calm.map(x=>x.outlet),['vinyl']);
});
test('generations argue on air after the year\'s debate',()=>{
  const s=career('2020s'),otr=I.outlet('offrecord');
  const two=I.generations(s,otr,'kai');assert.equal(two.length,2);assert.equal(two[0].host,'mook','the old head speaks first');
  assert.notEqual(two[0].text,two[1].text);
  const ray=I.generations(s,I.outlet('corner'),'ray');assert.equal(ray.length,1,'Ray remembers how it used to be');
  assert.equal(I.generations(career('1980s'),I.outlet('corner'),'ray'),null,'in 1984 Ray is current');
  assert.equal(I.room(career('1980s'),I.outlet('corner')),'assets/backgrounds/radio-classic.webp');
  assert.equal(I.room(career('2020s'),I.outlet('offrecord')),'assets/backgrounds/podcast-studio.webp');
});
