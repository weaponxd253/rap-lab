import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as M from './media.js';
import * as Img from './image.js';
import * as F from './feed.js';

const career=(year=2026)=>{const b=freshBuild();b.era=year<1990?'1980s':year<2000?'1990s':year<2010?'2000s':year<2020?'2010s':'2020s';b.name='Nova Kane';
  const s=C.startCareer(b);s.startYear=year;s.month=0;R.ensure(s);L.ensure(s);return s;};
const song=(s,title,extra={})=>{const x={id:`t${s.songs.length}`,title,status:'released',releasedMonth:s.month,monthlyStreams:20000,critic:70,quality:70,type:'commercial',...extra};s.songs.push(x);return x;};

test('each year has its own place to hear about rap, and followers only exist once the feed does',()=>{
  assert.deepEqual([1985,1994,2004,2012,2026,2034].map(y=>F.platform(career(y)).id),['bulletin','magazine','forum','social','wave','circuit']);
  const old=career(1994);F.ensure(old);assert.equal(old.feed.followers,null);assert.equal(F.social(old),false);
  assert.match(F.postBlocked(old,'studio'),/social feed/);
  const now=career(2026);now.fans=10000;F.ensure(now);assert.equal(now.feed.followers,3000);
  // A career that reaches 2008 gets its followers then.
  const s=career(2007);s.month=11;F.ensure(s);assert.equal(s.feed.followers,null);s.month=12;s.fans=5000;F.ensure(s);assert.equal(s.feed.followers,1500);
});
test('everything in the feed comes from something that happened',()=>{
  const s=career(2026);assert.equal(F.items(s).length,0,'a new career has an empty feed');
  song(s,'Night Shift');M.event(s,'declined',{label:'Sterling',labelId:'sterling'});
  R.news(s,'Saint dropped "Psalms". It\'s about Nova Kane.',{by:'saint',kind:'diss',title:'Psalms'});
  const it=F.items(s);
  assert.ok(it.some(i=>i.kind==='release'&&i.mine&&/Night Shift/.test(i.text)));
  assert.ok(it.some(i=>i.kind==='press'&&i.author.name==='Imani Cole'),'Imani Cole posts Flashline\'s stories');
  const saint=it.find(i=>i.kind==='rival');assert.equal(saint.author.name,'Saint');assert.doesNotMatch(saint.text,/dropped/,'rivals speak for themselves');
  assert.ok(it.every(i=>i.stats&&i.stats.likes>=0&&i.stats.reposts!=null),'the full Wave has likes, comments and reposts');
  assert.deepEqual(F.items(s).map(i=>i.stats),it.map(i=>i.stats),'numbers never change on reopening');
  // The same events in 1994: word of mouth, a month late, no likes.
  const o=career(1994);song(o,'Night Shift');R.news(o,'Saint dropped "Psalms". It\'s about Nova Kane.',{by:'saint',kind:'diss',title:'Psalms'});
  assert.equal(F.items(o).length,0,'news takes weeks');
  o.month=1;const old=F.items(o);
  assert.ok(old.length>=2);assert.ok(old.every(i=>i.stats===null));assert.ok(old.some(i=>i.kind==='city'&&/dropped/.test(i.text)));
  assert.ok(old.some(i=>/record store|radio/.test(i.text+i.author.name)));
  const f=career(2004);song(f,'Night Shift');f.month=1;assert.ok(F.items(f).find(i=>i.kind==='release').stats.replies>=1,'forum threads have replies');
});
test('posting can\'t be farmed: two count a month, and repeats count less',()=>{
  const s=career(2026);s.fans=50000;F.ensure(s);
  const a=F.post(s,'studio');assert.equal(a.k,1);
  const b=F.post(s,'studio');assert.equal(b.k,.6);assert.ok(b.gain.followers<a.gain.followers);
  assert.match(F.postBlocked(s,'thanks'),/Two posts a month/);assert.throws(()=>F.post(s,'thanks'));
  s.month++;assert.ok(Math.abs(F.repeatFactor(s,'studio')-.36)<1e-9);assert.equal(F.repeatFactor(s,'thanks'),1);
  s.month+=3;assert.equal(F.repeatFactor(s,'studio'),1,'three months later it works again');
  assert.equal(F.postBlocked(s,'tease'),'Record something first');
  assert.equal(F.postBlocked(s,'clip'),'Do an interview first');
  assert.equal(F.postBlocked(career(2012),'clip'),'Nobody films interviews yet');
});
test('a callout heats the rivalry and the image, and the rival answers',()=>{
  const s=career(2026);s.fans=50000;F.ensure(s);
  assert.equal(F.postBlocked(s,'callout'),'Nobody to call out');
  const rel=R.relation(s,'rico-v');rel.intensity=30;const heat=rel.intensity;
  const p=F.post(s,'callout');assert.match(p.text,/@ricov/);assert.ok(rel.intensity>heat);
  assert.ok(s.image.controversy>=6);
  const reply=F.items(s).find(i=>i.kind==='rival');assert.equal(reply.author.name,'Rico V');
  assert.equal(F.target(s),'rico-v');
  const kade=career(2026);R.relation(kade,R.DAY_ONE).intensity=80;assert.equal(F.target(kade),null,'never your day one');
});
test('followers follow the fans and what goes viral; a quiet account loses a few',()=>{
  const s=career(2026);s.fans=10000;F.ensure(s);s.feed.lastFans=10000;
  s.fans=20000;s.month++;assert.equal(F.monthly(s),4500-30);assert.equal(s.feed.followers,7470);
  Img.ensure(s).viral.push({month:s.month,what:'x',fans:1000,local:false});s.month++;
  const n=F.monthly(s);assert.ok(n>1400,'a viral month brings followers');
  const old=career(1994);assert.equal(F.monthly(old),0);assert.equal(old.feed.followers,null);
});
test('a teased song reaches further, and the month adds followers in the game loop',()=>{
  assert.equal(F.teaser({teased:true}),1.08);assert.equal(F.teaser({}),1);
  const s=career(2026);s.fans=8000;s.songs.push({id:'r1',title:'Soon',status:'recorded'});
  const p=F.post(s,'tease');assert.equal(p.extra.song,'Soon');assert.equal(s.songs[0].teased,true);
  const before=s.feed.followers;C.endMonth(s);assert.ok(s.feed.followers>=before-Math.ceil(before*.01));
});
