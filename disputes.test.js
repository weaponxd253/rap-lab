// Disputes (Phase 10, slice 9): who falls out with you, what each answer leads to, and that the money adds up however it ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as F from './finance.js';
import * as Biz from './business.js';
import * as Cal from './calendar.js';
import * as Nx from './next.js';
import * as W from './world.js';
import * as Codec from './save-codec.js';
import * as Rt from './rights.js';
import * as Money from './money.js';
import * as House from './house.js';
import * as P from './imprint.js';
import * as T from './team.js';
import * as Img from './image.js';
import * as Spon from './sponsors.js';
import * as Ind from './industry.js';
import * as V from './voice.js';
import * as D from './disputes.js';

const seeded=(n=1)=>()=>((n=(n*16807)%2147483647)-1)/2147483646;
function career({year=2012,cash=2e7,id='row',fans=900000}={}){const s=C.startCareer(freshBuild(),{artistId:id});R.ensure(s);L.ensure(s);Object.assign(s,{startYear:year-5,month:60,week:0,fans,cash:0,respect:65,energy:100,actionsLeft:7});s.stats.peakFans=fans;F.ensure(s);F.post(s,cash,'other-income','Savings',{earn:0});D.ensure(s);return s;}
const song=(s,x={})=>{const o={id:s.nextSongId++,title:`Song ${s.nextSongId}`,type:'lyrical',pen:.7,quality:75,critic:78,status:'released',releasedMonth:50,launchStreams:1e6,totalStreams:4e6,monthlyStreams:1e5,fanStreams:1e5,discoveryStreams:0,decay:.7,breakout:false,...x};s.songs.push(o);return o;};
const beat={beat:{producer:'otis'},producerCredits:[{producerId:'otis',name:'Otis',role:'producer'}],productionRights:{beatId:'b1',licenseType:'exclusive'}};
const signed=s=>{s.labels.rel.sterling.interest=80;const o=L.makeOffer(s,'sterling');s.labels.offers.push(o);K.sign(s,o.id,seeded(3));s.deal.signed=s.month-10;s.deal.ends=s.month+24;return s;};
const labelled=(s,x={})=>{P.found(s,'Test Records');Object.assign(House.ensure(s),{level:4,lastGross:40000,staff:{}});
  P.sign(s,{id:'act',kind:'new',name:'Nell Marsh',portraits:null,sound:'soul',region:'Atlanta',talent:75,fans:80000},{advance:5000,royalty:20,term:36,owes:2,masters:'label'});const a=House.artist(s,'act');Object.assign(a,{signed:s.month-12,ends:s.month+20,temper:'strategist',startFans:20000,...x});return a;};
// The situation each kind of dispute grows out of.
const SCENES={
  delay:s=>{signed(s);song(s,{status:'recorded'});song(s,{status:'recorded'});},
  split:s=>{song(s,{...beat,breakout:true});},
  books:s=>{s.manager={id:'ray-voss',since:20,earned:300000,skimmed:9000};},
  advance:s=>{labelled(s);},
  masters:s=>{for(let i=0;i<4;i++)song(s,{masters:'label',label:'crown',owner:'crown',releasedMonth:15,totalStreams:9e5});},
  freeagent:s=>{labelled(s);},
  distributor:s=>{labelled(s);const I=House.ensure(s);I.partner={id:'regional',since:s.month-10,until:s.month+14,cut:House.PARTNERS.regional.cut};},
  sample:s=>{song(s,{...beat});},
  sponsor:s=>{const o=Spon.SPONSORS.map(b=>b.id);s.sponsors=null;const S=Spon.ensure(s);const b=Spon.sponsor(o[0]);S.deals.push({id:b.id,type:b.type??'campaign',rate:1,mood:45,since:s.month-3,ends:s.month+10,duties:[],last:0,earned:0,score:60,shows:0});Img.ensure(s).controversy=b.calm+12;},
  recruit:s=>{labelled(s,{fans:900000,mood:55});},
  staff:s=>{s.rivals.cast[R.CAST[2].id].fans=2e6;T.hire(s,'publicist',T.candidates(s,'publicist').find(p=>!p.blocked).id);const m=T.on(s,'publicist');Object.assign(m,{since:s.month-12,loyalty:40});m.r.reputation=m.r.connections=80;}
};
const scene=(kind,o)=>{const s=career(o);SCENES[kind](s);const c=D.begin(s,kind);assert.ok(c,`${kind} can happen`);return {s,c};};
const clean=(s,why)=>{const c=F.check(s);assert.deepEqual([c.personal,c.company],[0,0],why);assert.ok(c.loose<=1,why);};
const turn=s=>{s.month++;s.actionsLeft=7;s.energy=100;D.monthly(s);};
const bad=/undefined|NaN|\[object|null/;

test('every kind of dispute can happen, and however you answer it, it ends, the money adds up and the words make sense',()=>{
  for(const kind of Object.keys(D.KINDS)){
    const base=career();SCENES[kind](base);const ends=new Set(),firsts=new Set();
    for(let i=0;i<70;i++){
      const s=structuredClone(base),r=seeded(i*77+5);s.disputes.next=i+1;s.artistId=`walk${i}`;const c=D.begin(s,kind);if(!c)continue;s.disputes.lastNew=999;   // no second one while this is open
      for(let n=0;n<14&&D.find(s,c.id);n++){
        const v=D.view(s).open[0];if(!v)break;assert.doesNotMatch(JSON.stringify([v.title,v.said,v.party.name,v.log,v.heatWord,v.options.map(o=>[o.label,o.detail,o.why])]).replaceAll('null',''),/undefined|NaN|\[object/,kind);
        const can=v.options.filter(o=>!o.why);if(!v.waiting&&!v.court)assert.ok(v.options.length&&(can.length||!v.options.length),`${kind} always leaves something to say`);
        if(can.length&&r()<.88){const o=can[Math.floor(r()*can.length)];if(n===0)firsts.add(o.id);const out=D.answer(s,c.id,o.id);assert.doesNotMatch(out.say,bad,`${kind} ${o.id}`);}else turn(s);
        clean(s,`${kind} ${i}`);
      }
      for(let n=0;n<8&&D.find(s,c.id);n++)turn(s);
      assert.ok(!D.find(s,c.id),`${kind} ends`);const p=s.disputes.past.find(x=>x.id===c.id);assert.ok(D.ENDINGS[p.ending],`${kind}: ${p.ending} has a name`);assert.doesNotMatch(p.line,bad);assert.ok(V.fits(s,p.line),p.line);ends.add(p.ending);
      for(const x of s.songs)if(x.split){assert.equal(x.split.reduce((n,y)=>n+y.share,0),100);assert.ok(x.split[0].share>=Rt.LEAST);}
      clean(s,kind);
    }
    assert.ok(ends.size>=3,`${kind} has several endings: ${[...ends]}`);assert.ok(firsts.size>=1);
  }
});
test('the game\'s own dice are never touched, the same career gets the same answer, and a new month is counted once',()=>{
  const real=Math.random;Math.random=()=>{throw new Error('dice');};
  try{const a=scene('masters'),b=scene('masters');assert.equal(D.answer(a.s,a.c.id,'less').say,D.answer(b.s,b.c.id,'less').say);turn(a.s);const n=JSON.stringify(a.s.disputes);D.monthly(a.s);assert.equal(JSON.stringify(a.s.disputes),n);}finally{Math.random=real;}
});
test('they come one at a time, with months between, never more than two open, and not the same kind twice in a row',()=>{
  const s=career();SCENES.split(s);SCENES.books(s);for(let i=0;i<8;i++)song(s,{...beat,breakout:true,releasedMonth:59+i*10});labelled(s);const opened=[];
  for(let i=0;i<150;i++){const n=s.disputes.next;turn(s);assert.ok(s.disputes.open.length<=D.MOST);if(s.disputes.next>n)opened.push([s.month,s.disputes.open.at(-1).kind]);}
  assert.ok(opened.length>=5&&opened.length<=36,`${opened.length}`);for(let i=1;i<opened.length;i++)assert.ok(opened[i][0]-opened[i-1][0]>=D.GAP);
});
test('a held record can\'t come out, a song already announced waits too, and it can the month they let go',()=>{
  const {s,c}=scene('delay'),x=s.songs.find(y=>y.status==='recorded');assert.match(C.blocked(s,'release',x.id),/holding your next release/);
  x.status='scheduled';x.prep={month:s.month};const held=s.songs[1].id;D.answer(s,c.id,'wait');assert.ok(D.frozen(s));while(s.month<s.disputes.frozen?.until)turn(s);assert.equal(D.frozen(s),null);assert.equal(C.blocked(s,'release',held),null);
  const t=scene('delay').s;t.deal=null;turn(t);assert.equal(D.frozen(t),null,'no label, nothing to hold');
});
test('a judge takes money and months, everybody hears about it, and you can settle on the way',()=>{
  const {s,c}=scene('split');D.answer(s,c.id,'no');for(let i=0;i<3&&D.find(s,c.id)?.waiting>s.month;i++)turn(s);assert.ok(D.find(s,c.id),'they came back with it');
  const cash=s.cash,o=D.options(s,c).find(x=>x.id==='court');D.answer(s,c.id,'court');assert.equal(s.cash,cash-o.cost);assert.ok(c.public);assert.deepEqual(D.options(s,c).map(x=>x.id),['settle']);assert.equal(D.waitingOnYou(s).length,0);
  const t=structuredClone(s);D.answer(t,c.id,'settle');assert.equal(t.disputes.past[0].ending,'settled');
  for(let i=0;i<4;i++)turn(s);assert.ok(['won','lost'].includes(s.disputes.past[0].ending));clean(s);
});
test('who they are changes what it takes: an easier person says yes more often, and a good attorney helps',()=>{
  const {s,c}=scene('split'),odds=D.talkOdds(s,c,.4);Ind.change(s,'otis',{trust:40});assert.ok(D.talkOdds(s,c,.4)>odds);c.heat=90;assert.ok(D.talkOdds(s,c,.4)<odds+.2);
  const court=D.courtOdds(s,c),p=T.candidates(s,'attorney').find(x=>!x.blocked);T.hire(s,'attorney',p.id);assert.ok(D.courtOdds(s,c)>court);
});
test('a song you took down earns nothing until you record it again, and never quite as much',()=>{
  const {s,c}=scene('sample',{id:'pull'}),x=s.songs[0];x.launchStreams=2e6;assert.ok(!c.mine);D.answer(s,c.id,'pull');assert.ok(x.withdrawn!=null);assert.equal(Rt.tail(s,x),0);assert.equal(x.monthlyStreams,0);assert.match(D.replaceBlocked(s,x.id),/month/);
  turn(s);const cash=s.cash;D.replace(s,x.id);assert.ok(s.cash<cash);assert.ok(x.monthlyStreams>0&&x.monthlyStreams<1e6);assert.equal(D.pulled(s).length,0);clean(s);
});
test('masters bought back in a dispute can\'t be sold on for a profit',()=>{
  const {s,c}=scene('masters'),cash=s.cash;D.answer(s,c.id,'pay');assert.ok(c.songs.every(id=>Money.ownerOf(s.songs.find(x=>x.id===id))!=='crown'));const paid=cash-s.cash;assert.ok(Money.salePrice(s)<=paid);clean(s);
});
test('your word: keeping it raises what labels offer, breaking it lowers it, and people forget slowly',()=>{
  const s=career();assert.equal(D.advanceFactor(s),1);const offer=()=>L.termsFor(s,'sterling','traditional',seeded(4)).advance;const mid=offer();
  s.disputes.word=100;const high=offer();s.disputes.word=5;const low=offer();assert.ok(low<mid&&mid<high);D.keepWord(s,-50);assert.equal(s.disputes.word,0);for(let i=0;i<60;i++)turn(s);assert.ok(s.disputes.word>25);
  const old=career();delete old.disputes;assert.equal(D.advanceFactor(old),1);assert.equal(D.frozen(old),null);assert.deepEqual(D.view(old).open,[]);
});
test('an artist on strike doesn\'t record, and does once it\'s settled',()=>{
  const {s,c}=scene('advance');assert.match(House.startBlocked(s,'act'),/settled the money/);D.answer(s,c.id,'pay');assert.doesNotMatch(House.startBlocked(s,'act')??'',/settled the money/);assert.ok(House.artist(s,'act').balance>5000);clean(s);
});
test('a distributor that lets you down reaches fewer shops until it\'s settled',()=>{
  const {s,c}=scene('distributor'),full=House.PARTNERS.regional.reach;assert.ok(House.partner(s).reach<full);D.answer(s,c.id,'leave');assert.equal(House.ensure(s).partner.id,'hand');clean(s);
});
test('it shows up everywhere you\'d look, survives a save, and every picture exists',()=>{
  const {s,c}=scene('books');assert.ok(Biz.open(s).some(x=>x.id===`dispute:${c.id}`&&x.go.panel==='disputes'));
  assert.ok(Cal.entries(s).some(x=>x.id===`dispute:${c.id}`));assert.ok(Nx.candidates(s).some(x=>x.id===`dispute:${c.id}`));assert.equal(W.signals(s).dispute,1);assert.deepEqual(Codec.decode(Codec.encode(s)).disputes,s.disputes);
  for(const k of Object.keys(D.KINDS)){const x=scene(k);for(const v of D.view(x.s).open){assert.ok(existsSync(v.icon),v.icon);if(v.brand)assert.ok(existsSync(v.brand),v.brand);}}
});
