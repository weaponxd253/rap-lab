// What people say back, and the people on the business side (docs/dialogue-plan.md, "Answers and business").
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as R from './rivals.js';
import * as Arc from './career-arc.js';
import * as Ind from './industry.js';
import * as Indie from './indie.js';
import * as B from './beats.js';
import * as Rep from './replies.js';
import {freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,answers=live.filter(e=>e.kind==='answers'),biz=live.filter(e=>e.kind==='business'),using=(l,f)=>{D.install(l);try{return f();}finally{D.install([]);}},k=x=>x.id.slice(4);
const career=(i=0,x={})=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:`ans${i}`,startYear:2012});Arc.ensure(s);R.ensure(s);B.ensure(s);Ind.ensure(s);Object.assign(s,{month:40,fans:5e4},x);s.songs=[{id:1,title:'One',type:'lyrical',status:'released',releasedMonth:30,critic:75,quality:75}];return s;};
const hear=(s,kind,situation,from)=>{const d=D.ensure(s),x={n:d.nextId++,month:s.month,id:'RC2-FR0001',vars:{},kind,situation,from,where:'phone'};d.lines.push(x);return x;};
// Every answer anybody could give to this, over many careers.
const back=(kind,situation,reply,who,before)=>using(answers,()=>{const out=new Set();for(const w of who)for(let i=0;i<40;i++){const s=career(i);if(w==='exec:sterling')s.deal={label:'sterling',signed:4,satisfaction:50,history:[]};if(w==='julian-hale'||w==='ray-voss')s.manager={id:w,since:2,earned:0};before?.(s,w);Rep.reply(s,hear(s,kind,situation,w).n,reply);const x=s.dialogue.lines.at(-1);if(x.kind==='answers'){assert.equal(x.from,w);assert.ok(!/[{}]|undefined/.test(D.render(x)));out.add(k(x));}}return [...out].sort();});
const MAKERS=['tez','otis','metro','dj-echo','mara-vale','jules-low-tide','imani-offgrid'],RIVALS=['king-dre','saint','nyx','crash','rico-v'];

test('nothing is left waiting: every line is approved by a person, and its facts are ones the game knows',()=>{
  assert.equal(answers.length,59);assert.equal(biz.length,25);assert.equal(live.length,573);for(const e of [...answers,...biz]){assert.equal(e.status,'released');for(const n of e.needs??[])assert.ok(D.CHECKS[n],n);}
  for(const d of fs.readdirSync('content/dialogue'))for(const f of fs.readdirSync(`content/dialogue/${d}`))for(const e of JSON.parse(fs.readFileSync(`content/dialogue/${d}/${f}`)).entries)assert.ok(e.status!=='draft',e.id);
});
test('thanks gets a proud answer for praise, and a plain one for a kept secret or a kind question',()=>{
  const praise=back('producer','great-record','thanks',MAKERS);assert.ok(praise.includes('AN0001'));
  for(const [a,b,who]of [['secrets','asked',['june-okafor','ezra-vance']],['friends','remember',['tez','young-kade']]])for(const x of back(a,b,'thanks',who))assert.ok(['AN0002','AN0006'].includes(x),`${a} ${b} ${x}`);
});
test('standing by staying tired isn\'t a creative choice, and rest isn\'t something people wait on',()=>{
  const tired=[...back('producer','worn-out','stand',MAKERS),...back('management','overwork','stand',['julian-hale','ray-voss']),...back('friends','distance','stand',['tez','young-kade'])];assert.ok(tired.length);assert.ok(!tired.includes('AN0013')&&!tired.includes('AN0014'));
  assert.ok(back('producer','weak-hook','stand',MAKERS).includes('AN0014'));
  const broke=(kind,sit,p,who)=>using(answers,()=>{const out=new Set();for(const w of who)for(let i=0;i<40;i++){const s=career(i);Rep.reply(s,hear(s,kind,sit,w).n,p);const d=s.dialogue.promises[0];s.month=d.due+1;Rep.monthly(s);out.add(k(s.dialogue.lines.at(-1)));}return out;});
  const rest=broke('producer','worn-out','promise-rest',MAKERS),record=broke('collab','interested','promise-feature',RIVALS);for(const x of ['AN0043','AN0045','AN0047'])assert.ok(!rest.has(x),x);assert.ok(['AN0043','AN0045','AN0047'].some(x=>record.has(x)));
});
test('"I didn\'t know that" is only the first time',()=>{
  const first=back('friends','check-in','share',['tez','young-kade','otis']),again=back('friends','check-in','share',['tez','young-kade','otis'],(s,w)=>{D.ensure(s).told=[{who:w,k:'none',month:s.month-14,asked:true}];s.dialogue.promises=[];s.dialogue.warm=[];});
  assert.ok(first.includes('AN0028'));assert.ok(!again.includes('AN0028')&&!again.includes('AN0029'));assert.ok(!first.includes('AN0029'),'that one is for the studio');
});
test('after an argument every kind of person has an answer',()=>{
  const all=['tez','otis','metro','dj-echo','leon-mercer','mara-vale','damon-daylight','malik-redline','jules-low-tide','imani-offgrid'],l=[...back('studio','clash','sorry',all),...back('studio','clash','meant',all)];
  for(const x of ['AN0015','AN0016','AN0017','AN0018','AN0019','AN0020','AN0021','AN0022','AN0023'])assert.ok(l.includes(x),x);
});
test('new answers come first',()=>using(answers,()=>{
  const s=career(5),seen=[];for(let i=0;i<4;i++){s.month+=13;Rep.reply(s,hear(s,'producer','great-record','tez').n,'thanks');const x=s.dialogue.lines.at(-1);if(x.kind==='answers')seen.push(x.id);}assert.ok(seen.length>=2);assert.equal(new Set(seen).size,seen.length);
}));

// One night through finishShow.
const PEOPLE={underground:200,velvet:600,majestic:2000,meridian:6000,summit:20000};
const night=(i,venue,grade,{from=null,kind=null,before}={})=>{const s=career(i);for(const id of ['marcus-vega','curtis-walker','mc-showtime'])Ind.know(s,id);if(kind){s.booking={offers:[],booked:[{id:9,from,kind,status:'booked'}],months:{},history:[]};s.pendingBooking=9;}before?.(s);s.pendingShow=true;C.finishShow(s,{grade,performance:.8,hype:1,respect:1,crowd:75,set:[{title:'One'}],encore:null},B.seeded('q'+i),{crowd:PEOPLE[venue],fee:100});return (s.dialogue?.lines??[]).filter(l=>l.kind==='business');};
const nights=(...a)=>using(biz,()=>[...new Set(Array.from({length:60},(_,i)=>night(i,...a)).flat().map(k))].sort());
test('whoever worked the room speaks that night, about that night',()=>{
  assert.deepEqual(nights('underground','A'),['BZ0010','BZ0011']);assert.deepEqual(nights('underground','C'),['BZ0012']);assert.deepEqual(nights('underground','D'),[]);
  assert.deepEqual(nights('velvet','A'),['BZ0005','BZ0006']);assert.deepEqual(nights('majestic','D'),['BZ0007']);assert.deepEqual(nights('velvet','C'),[]);
  assert.deepEqual(nights('summit','A'),['BZ0009'],'nobody else\'s name was on the poster');assert.deepEqual(nights('summit','A',{from:'curtis-walker',kind:'opening'}),['BZ0008','BZ0009']);
  assert.deepEqual(nights('meridian','A',{before:s=>{s.politics={open:null,history:[],last:{},lastWeek:-99,flags:{curtisLate:{fee:1,month:99}}};}}).filter(x=>['BZ0008','BZ0009'].includes(x)),[],'he still owes you');
  assert.deepEqual(nights('underground','A',{from:'reggie-knox',kind:'private'}),[]);assert.deepEqual(nights('velvet','A',{before:s=>{s.pendingTour=1;s.tour={dates:[{n:1,city:'Atlanta'}]};}}),[]);
});
test('at most one of the house writes after a night',()=>using(live.filter(e=>['business','promoter'].includes(e.kind)),()=>{let n=0;for(let i=0;i<80;i++){const s=career(i);Ind.know(s,'mc-showtime');s.pendingShow=true;C.finishShow(s,{grade:'A',performance:.8,hype:1,respect:1,crowd:75,set:[{title:'One'}],encore:null},B.seeded('z'+i),{crowd:200,fee:100});const l=s.dialogue?.lines??[];assert.ok(l.length<=1);n+=l.length;}assert.ok(n>30);}));
const months=(set,n=40)=>using(biz,()=>{const out=new Set();for(let i=0;i<n;i++){const s=career(i);set(s);for(let m=0;m<30;m++){s.month++;set(s);const x=D.monthly(s);if(x?.kind==='business')out.add(k(x));}}return [...out].sort();});
test('advice, scouts, Voss and Ken: only while it\'s true',()=>{
  const deal=(s,m)=>{Ind.know(s,'andrea-wells');s.deal={label:'sterling',signed:s.month-m,satisfaction:50,history:[]};};assert.deepEqual(months(s=>deal(s,10)),['BZ0001','BZ0002','BZ0003','BZ0004']);assert.ok(!months(s=>deal(s,1)).includes('BZ0004'),'no statement yet');
  const wanted=s=>{Ind.know(s,'naomi-cross');s.labels={...s.labels,rel:{sterling:{interest:50}}};};assert.deepEqual(months(wanted),['BZ0013','BZ0014','BZ0015','BZ0016','BZ0017','BZ0018']);
  assert.ok(!months(s=>{wanted(s);s.pastDeals=[{label:'neon'}];}).includes('BZ0017'));assert.ok(!months(s=>{wanted(s);s.moves={...s.moves,people:{'naomi-cross':{org:'sterling',role:'President'}},heads:{sterling:{id:'naomi-cross',title:'President',month:1}}};}).some(x=>['BZ0016','BZ0017','BZ0018'].includes(x)),'she runs it now');
  assert.deepEqual(months(s=>{wanted(s);s.songs=[];}).filter(x=>['BZ0013','BZ0016'].includes(x)),[],'nothing to play in a meeting');
  assert.deepEqual(months(s=>Ind.know(s,'ray-voss')),['BZ0019','BZ0020','BZ0021']);const s=career();s.manager={id:'ray-voss',since:1,earned:0};Indie.fire(s);assert.deepEqual(s.indie.past,['ray-voss']);assert.deepEqual(months(x=>{Ind.know(x,'ray-voss');x.indie={messages:[],past:['ray-voss']};}),[],'you\'ve been through that');
  const mix=(s,status)=>{s.songs=[{id:1,title:'One',type:'lyrical',status,releasedMonth:s.month,critic:75,quality:75,mix:{by:'ken',month:s.month}}];};assert.deepEqual(months(s=>mix(s,'recorded')),['BZ0022','BZ0023','BZ0024','BZ0025']);assert.ok(!months(s=>mix(s,'released')).includes('BZ0023'),'too late to fight about it');
});
test('the same every time, and an older save opens',()=>{
  const run=()=>using(live,()=>{const s=career(2);Ind.know(s,'ray-voss');s.dialogue={version:1,lines:[],used:{}};const o=Math.random;let n=0;Math.random=()=>{n++;return o();};try{for(let m=0;m<60;m++){s.month++;const x=D.monthly(s);if(x){const q=Rep.options(s,x);if(q.length)Rep.reply(s,x.n,q[m%q.length].id);}Rep.monthly(s);}}finally{Math.random=o;}assert.equal(n,0);return JSON.stringify(s);});
  assert.equal(run(),run());
});
