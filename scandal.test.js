import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './career.js';
import * as Art from './artistry.js';
import * as D from './song-drafts.js';
import * as W from './writers.js';
import * as S from './scandal.js';
import * as Auth from './authenticity.js';
import * as Books from './finance.js';
import * as R from './rivals.js';
import * as I from './interview.js';
import * as Biz from './business.js';
import * as Pol from './politics.js';
import {applyPreset,freshBuild} from './model.js';
const on=fn=>()=>{const was=S.SCANDAL.on;S.SCANDAL.on=true;try{fn();}finally{S.SCANDAL.on=was;}};
let n=0;
export function setup({year=1995,types=['lyrical'],fans=100000,kind='full',tape=false,agreement=false,writerId='june-okafor'}={}){
  const s=C.startCareer(applyPreset(freshBuild(),'mic'),{startYear:year});Art.ensure(s);R.ensure(s);Object.assign(s,{artistId:'t'+n++,actionsLeft:7,energy:100,cash:90000,fans,respect:70,month:24});
  for(const r of Object.values(s.rivals.rel))r.intensity=0;
  const h={id:1,writerId,kind,part:'the whole song',sections:['a'],fee:1000,share:10,credited:false,...(tape?{tape}:{}),...(agreement?{agreement}:{})};
  s.songs=[...Array(8)].map((_,i)=>({id:i+1,title:`Song ${i+1}`,type:types[i%types.length],status:'released',releasedMonth:10+i,critic:78,quality:75,...(i===0?{lyricDraft:{sections:[],hires:[h]}}:{})}));
  s.writers={asked:{},nextId:2};return {s,song:s.songs[0],h};
}
const good=(s,x={})=>{const song={id:99,title:'Mine',type:'lyrical',critic:80,status:'released',...x};S.onRelease(s,song);};

test('switched off, a secret still costs what it did and nobody starts a rumor',()=>{
  const was=S.SCANDAL.on;S.SCANDAL.on=false;try{const {s,song,h}=setup();W.expose(s,song,h);assert.equal(Auth.value(s),35);assert.equal(S.current(s),null);for(let i=0;i<300;i++){s.month++;S.monthly(s);}assert.equal(s.scandal,undefined);}finally{S.SCANDAL.on=was;}
});
test('how hard it lands follows what you\'re known for and the years',on(()=>{
  const cost=(o,f)=>{const {s,h}=setup(o);f?.(s);return S.damage(s,h).authenticity;};
  const lyric=cost({year:1995}),later=cost({year:2003}),star=cost({types:['commercial'],fans:2e6}),party=cost({types:['commercial']}),battle=cost({},s=>{s.stats.battles=6;});
  assert.ok(battle>lyric&&lyric>later&&later>star&&star>party,`${battle} ${lyric} ${later} ${star} ${party}`);assert.ok(battle<=S.MOST);
  const {s,h}=setup();s.stats.battles=9;assert.ok(S.damage(s,h,1.5).fans<=s.fans*.0401,'never more than about 4% of your fans');
  assert.equal(S.knownAs(setup({types:['storytelling']}).s).id,'conscious');assert.equal(S.knownAs(setup({types:['experimental']}).s).id,'experimental');
}));
test('what starts it follows from what\'s true',on(()=>{
  const kind=(o,f)=>{const {s,song,h}=setup(o);f?.(s,song);return W.expose(s,song,h).kind;};
  assert.equal(kind({tape:true}),'tape');assert.equal(kind({},s=>{R.relation(s,'king-dre').intensity=70;}),'rival');assert.ok(['word','slip'].includes(kind({})));
  const {s,song,h}=setup();W.expose(s,song,h);assert.ok(Biz.open(s).some(x=>x.go?.panel==='scandal'));assert.equal(S.current(s).answer,null);assert.equal(Auth.value(s),60,'nothing is lost before you answer');
}));
test('admitting ends it for less, and the writer gets the credit',on(()=>{
  const {s,song,h}=setup(),all=S.damage(s,h).authenticity;W.expose(s,song,h);S.answer(s,'admit');
  assert.equal(S.current(s),null);assert.ok(60-Auth.value(s)<all);assert.ok(W.isOut(s,h));assert.equal(W.record(s,song).secrets.length,0);assert.throws(()=>S.answer(s,'deny'),/Nobody/);
}));
test('a denial holds or is proved false, as often as the page says, and a proved lie costs more than the truth',on(()=>{
  let caught=0,said=0;const N=600;
  for(let i=0;i<N;i++){const {s,song,h}=setup({writerId:i%2?'dex-hollis':'ezra-vance'});W.expose(s,song,h);said+=S.proofOdds(s,S.current(s),h);S.answer(s,'deny');for(let m=0;m<8&&S.current(s);m++){s.month++;S.monthly(s);}
    assert.equal(S.current(s),null);if(s.scandal.past[0].ending==='caught'){caught++;assert.ok(W.isOut(s,h));}else{assert.equal(Auth.value(s),60);assert.ok(!W.isOut(s,h));}}
  assert.ok(Math.abs(caught-said)/N<.06,`${caught/N} ${said/N}`);assert.ok(S.COST.caught>S.COST.stuck&&S.COST.stuck>S.COST.admit);
}));
test('with a tape out, only the truth, a record or silence are left',on(()=>{
  const {s,song,h}=setup({tape:true});W.expose(s,song,h);const o=Object.fromEntries(S.options(s).map(x=>[x.id,x.why]));assert.ok(o.deny&&o.settle);assert.equal(o.admit,null);assert.equal(o.record,null);assert.throws(()=>S.answer(s,'deny'),/tape/);
}));
test('settling costs money and little else; saying nothing for two months is an answer',on(()=>{
  let t=setup();W.expose(t.s,t.song,t.h);const cash=t.s.cash,p=S.settlePrice(t.s,t.h);S.answer(t.s,'settle');assert.equal(t.s.cash,cash-p);assert.equal(Books.check(t.s).personal===undefined,false);assert.ok(Auth.value(t.s)>45&&!W.isOut(t.s,t.h));
  const ends=new Set();for(let i=0;i<40;i++){t=setup();W.expose(t.s,t.song,t.h);for(let m=0;m<S.ANSWER;m++){t.s.month++;S.monthly(t.s);}assert.equal(S.current(t.s),null);ends.add(t.s.scandal.past[0].ending);}assert.deepEqual([...ends].sort(),['faded','stuck']);
}));
test('a record of your own answers it; somebody else\'s, or a weak one, doesn\'t',on(()=>{
  const {s,song,h}=setup();W.expose(s,song,h);S.answer(s,'record');good(s,{critic:60});assert.ok(S.current(s));good(s,{lyricDraft:{hires:[{}]}});assert.ok(S.current(s));good(s);assert.equal(s.scandal.past[0].ending,'record');
  const u=setup();W.expose(u.s,u.song,u.h);S.answer(u.s,'record');for(let m=0;m<=S.WATCH;m++){u.s.month++;S.monthly(u.s);}assert.equal(S.current(u.s),null,'a promise runs out');
}));
test('calling the rival out settles it on the mic, and not showing up is losing',on(()=>{
  const go=f=>{const t=setup();R.relation(t.s,'king-dre').intensity=70;W.expose(t.s,t.song,t.h);assert.ok(!S.options(t.s).some(o=>o.id==='settle'),'they don\'t want your money');S.answer(t.s,'battle');assert.equal(t.s.rivals.rel['king-dre'].battle,'accepted');f(t.s);return t;};
  const fight=(s,p)=>{R.startBattle(s,'king-dre');return R.finishBattle(s,{performance:p,grade:p>.9?'S':'D',hype:1},()=>.5);};
  const won=go(s=>fight(s,1.2)),lost=go(s=>fight(s,.05)),absent=go(s=>{for(let m=0;m<S.FIGHT;m++){s.month++;S.monthly(s);}}),ran=go(s=>{R.startBattle(s,'king-dre');R.forfeitBattle(s);});
  assert.equal(won.s.scandal.past[0].ending,'won');for(const t of [lost,absent,ran]){assert.equal(t.s.scandal.past[0].ending,'lost');assert.ok(W.isOut(t.s,t.h));assert.ok(Auth.value(won.s)>Auth.value(t.s));}
}));
test('a false rumor never costs anything, and a good answer leaves you ahead',on(()=>{
  const find=()=>{const {s}=setup();s.songs[0].lyricDraft=undefined;let g=0;while(!S.current(s)&&g++<4000){s.month++;S.monthly(s);}assert.equal(S.current(s).kind,'false');s.authenticity={n:60,log:[]};return s;};
  let s=find();S.answer(s,'deny');assert.ok(Auth.value(s)>60);s=find();const fans=s.fans;S.answer(s,'ignore');assert.equal(Auth.value(s),60);assert.equal(s.fans,fans);s=find();S.answer(s,'record');good(s);assert.ok(Auth.value(s)>61);
  s=find();assert.ok(!S.options(s).some(o=>['admit','settle'].includes(o.id)));
}));
test('one at a time, months apart, and people let it go in the end',on(()=>{
  const {s,song,h}=setup({tape:true});s.stats.battles=9;W.expose(s,song,h);S.answer(s,'ignore');const low=Auth.value(s);assert.ok(low<30);let was=s.month;for(let i=0;i<60;i++){s.month++;W.monthly(s);S.monthly(s);if(S.current(s)){assert.ok(s.month-was>=S.APART);S.answer(s,'ignore');was=s.month;}}assert.ok(Auth.value(s)>low);
}));
test('an interview asks about it, and what you say there is your answer',on(()=>{
  for(const land of [true,false]){const {s,song,h}=setup();W.expose(s,song,h);const o=I.OUTLETS.find(o=>!I.outletBlocked(s,o.id));I.startInterview(s,o.id,()=>.5);assert.equal(s.pendingInterview.questions[0],'writers');const q=I.current(s);assert.match(q.text,/Song 1/);
    const r=I.answer(s,0,()=>land?0:.999);assert.equal(r.scandal.ending,'admitted');assert.equal(S.current(s),null);}
  const {s,song,h}=setup();W.expose(s,song,h);I.startInterview(s,I.OUTLETS.find(o=>!I.outletBlocked(s,o.id)).id,()=>.5);I.answer(s,2,()=>0);assert.equal(S.current(s).answer,null,'dodging isn\'t an answer');
}));
test('a label can pay for a writer, on what you owe',on(()=>{
  const {s}=setup();s.deal={label:'crown',type:'traditional',satisfaction:40,balance:1000,commit:{unit:'single',count:3},signed:20,split:.2};const e=Pol.EVENTS.penman.when(s);assert.ok(e);Pol.open(s,'penman',e);Pol.choose(s,'take');assert.ok(W.covered(s));const D0=s.deal.balance,cash=s.cash,id=D.createDraft(s,{type:'lyrical'}).id,w=W.around(s).find(x=>!W.closed(s,x)&&!W.busy(s,x)),h=W.hire(s,id,{writerId:w.id,kind:'full'});
  assert.equal(s.cash,cash);assert.equal(s.deal.balance,D0+h.fee);assert.ok(!W.covered(s),'once');
}));
