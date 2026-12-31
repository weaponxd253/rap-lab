// What your label's head and your manager say (docs/dialogue-plan.md, "Label and manager"): only what the career bears out,
// new things first, and only from somebody who still has the job.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as Arc from './career-arc.js';
import * as Box from './inbox.js';
import * as I from './interview.js';
import * as M from './memories.js';
import * as Lev from './leverage.js';
import * as Moves from './moves.js';
import * as Replies from './replies.js';
import * as Books from './finance.js';
import {LABELS} from './labels.js';
import {SCENES,freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,ours=live.filter(e=>D.BOSSES.includes(e.kind)&&!e.speakers?.includes('ray-voss')),get=k=>live.find(e=>e.id===`RC2-${k}`),short=x=>x?.id.slice(4);
const files=fs.readdirSync('content/dialogue/executives').flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/executives/${f}`)).entries),voss=files.filter(e=>e.speakers?.includes('ray-voss'));
const using=(f,list=live,o)=>{D.install(list,o);try{return f();}finally{D.setClean(false);D.install([]);}};
const song=(id,month,o={})=>({id,title:`Song ${id}`,status:'released',type:'lyrical',releasedMonth:month,quality:70,critic:70,...o});
const career=({year=2012,month=40,scene='Chicago',fans=5e4,label='sterling',manager=null,i=0,satisfaction=50}={})=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene},{artistId:`boss${i}${year}${label}`,startYear:year});Arc.ensure(s);Moves.ensure(s);Object.assign(s,{month,fans});s.stats.peakFans=fans;s.songs.push(song(1,1),song(2,month-2,{label}));
  s.deal=label&&{label,signed:4,satisfaction,lastRatio:1.2,history:[],traps:[],obligations:[],commit:{n:2,unit:'single'}};s.manager=manager&&{id:manager,since:2,earned:0};return s;};
const holds=(s,k,ctx={})=>D.holds(s,get(k),{song:s.songs.at(-1),speaker:D.personOf(s,`exec:${s.deal?.label}`),...ctx});
// What they say over the next months, with nothing else going on.
const months=(s,n,each=()=>{})=>{const out=[];for(let i=0;i<n;i++){s.month++;each(s);const x=D.monthly(s);if(x&&D.BOSSES.includes(x.kind))out.push(x);}return out;};
// Somebody nobody can lowball: top of the chart, loved by critics, money in the bank.
const strong=s=>{s.cash=2e5;for(const x of s.songs)x.critic=95;s.chart={lists:{singles:{rows:[{you:true,rank:1}]}}};return s;};
const leaking=s=>{s.arc.leak=.15;s.arc.strain=0;},tired=s=>{s.arc.strain=50;s.arc.leak=0;};

test('all 38 are approved by a person, and so are Voss\'s 16',()=>{
  assert.equal(ours.length,38);for(const e of ours){const f=files.find(x=>x.id===e.id);assert.equal(f.status,'released');assert.ok(f.review?.by);for(const n of e.needs??[])assert.ok(D.CHECKS[n],n);}
  assert.equal(voss.length,16);for(const e of voss){assert.equal(e.status,'released');assert.ok(e.review?.by);for(const n of e.needs??[])assert.ok(D.CHECKS[n],n);}
  for(const s of D.KINDS.management.situations)assert.equal(voss.filter(e=>e.situations[0]===s).length,4,s);
  assert.equal(get('MG0001').text,'I went through last month\'s expenses. You\'re making enough money that you shouldn\'t be wondering where it all went. Let\'s sit down.');
  assert.equal(get('PL0036').text,'Same numbers we had this time last year. I\'m proud of what we built, but I didn\'t sign up to watch you stand still.');
});
test('a board needs a big label, and accounting needs an office',()=>{
  using(()=>{for(const l of LABELS){const said=new Set();for(let i=0;i<60;i++){const s=career({label:l.id,i,satisfaction:80});s.songs.at(-1).releasedMonth=s.month;const x=D.pick(s,'label','pleased',{speaker:`exec:${l.id}`,song:s.songs.at(-1)});if(x)said.add(x.id.slice(4));}
    assert.equal(said.has('LB0002'),['sterling','crossline'].includes(l.id)&&said.has('LB0002'));if(!['sterling','crossline'].includes(l.id))assert.ok(!said.has('LB0002'),l.id);if(!['neon','crossline'].includes(l.id))assert.ok(!said.has('LB0003'),l.id);assert.ok(said.size,l.id);}});
});
test('standing still means twelve months of the same crowd, with Julian there for all of it',()=>{
  const s=career({manager:'julian-hale',label:null});s.arc.track=Array(12).fill(5e4);assert.equal(holds(s,'PL0036'),false,'eleven months');s.arc.track.push(5e4);assert.equal(holds(s,'PL0036'),true);
  s.arc.track[6]=6e4;assert.equal(holds(s,'PL0036'),false,'it went up and came back');s.arc.track[6]=5e4;s.arc.track[0]=4e4;assert.equal(holds(s,'PL0036'),false,'you grew');s.arc.track[0]=5e4;s.manager.since=s.month-11;assert.equal(holds(s,'PL0036'),false,'he just got here');
});
test('the quarter still has time in it',()=>{const s=career();for(let m=36;m<48;m++){s.month=m;assert.equal(holds(s,'BZ0033'),m%3!==2,`${m}`);}});
test('"they\'ve stopped asking" needs a big time, a long slide and a year together',()=>{
  const s=career({fans:9e4});s.arc.track=[2e5,...Array(12).fill(1e5)];s.stats.peakFans=2e5;assert.equal(holds(s,'BZ0034'),true);s.stats.peakFans=9e4;assert.equal(holds(s,'BZ0034'),false,'never big');s.songs[0].breakout=true;assert.equal(holds(s,'BZ0034'),true);
  s.arc.track=Array(13).fill(9e4);assert.equal(holds(s,'BZ0034'),false,'not sliding');s.arc.low=s.month-12;assert.equal(holds(s,'BZ0034'),true);s.arc.low=s.month-11;assert.equal(holds(s,'BZ0034'),false);s.arc.low=0;s.deal.signed=s.month-11;assert.equal(holds(s,'BZ0034'),false);
});
test('"I went to bat for you" needs somebody who did, and it has to be them',()=>{
  const s=career();assert.equal(holds(s,'TK0052'),false);s.deal.backed={month:s.month-3,by:'victoria-sterling'};assert.equal(holds(s,'TK0052'),true);s.deal.backed.month=s.month-25;assert.equal(holds(s,'TK0052'),false,'too long ago');
  s.deal.backed.month=s.month-3;s.moves.heads.sterling={id:'naomi-cross',title:'President',month:s.month-2};assert.equal(holds(s,'TK0052'),false,'Naomi didn\'t');
});
test('a wall is for a hit, and "a newer example" means there isn\'t one',()=>{
  const s=career({month:80}),at=()=>M.recall(s,'hit-here','victoria-sterling')[0];s.songs=[song(1,40,{label:'sterling',critic:90})];assert.equal(holds(s,'MM0035',{memory:at()}),false,'critics only');s.songs[0].breakout=true;assert.equal(holds(s,'MM0035',{memory:at()}),true);
  assert.equal(holds(s,'MM0034',{memory:at()}),true);s.songs.push(song(2,75,{label:'sterling',breakout:true}));assert.equal(holds(s,'MM0034',{memory:at()}),false);
});
test('legal only has questions about something worth asking about, said on their watch',()=>{
  const s=career({month:50}),press=o=>{s.media={...I.ensureMedia(s),sparks:[],press:[{month:46,outlet:'pulse',quote:'The hook was the hard part.',...o}]};return M.recall(s,'quote','victoria-sterling')[0];};
  for(const k of ['MM0036','MM0037']){assert.equal(holds(s,k,{memory:press({})}),false);assert.equal(holds(s,k,{memory:press({sharp:true})}),true);assert.equal(holds(s,k,{memory:press({quote:M.SOMEBODY[0]})}),true,'an older save');s.deal.signed=47;assert.equal(holds(s,k,{memory:press({sharp:true})}),false,'before they signed you');s.deal.signed=4;
    s.moves.heads.sterling={id:'naomi-cross',title:'President',month:47};assert.equal(holds(s,k,{memory:press({sharp:true})}),false,'before her');s.moves.heads={};}
});
test('a signing is remembered by the person who did it, and Julian by the year he came',()=>{
  const s=career({manager:'julian-hale'});assert.equal(holds(s,'BZ0032'),true);s.moves.heads.sterling={id:'naomi-cross',title:'President',month:20};assert.equal(holds(s,'BZ0032'),false);s.deal.signed=25;assert.equal(holds(s,'BZ0032'),true);
  s.manager.since=11;assert.equal(holds(s,'MG0007'),true);s.manager.since=12;assert.equal(holds(s,'MG0007'),false);
});
test('Voss knows what your hand was six months ago, and that he was there',()=>{
  const s=career({manager:'ray-voss',label:null,fans:3e6});strong(s);s.manager.since=s.month-6;const now=Lev.score(s);assert.ok(now>=D.HAND.enough,`${now}`);assert.equal(holds(s,'VS0013'),false,'an older save kept no record');D.ensure(s).hand=[[s.month-6,D.HAND.enough-5]];assert.equal(holds(s,'VS0013'),true);
  s.dialogue.hand[0][1]=D.HAND.enough;assert.equal(holds(s,'VS0013'),false,'it was already good enough');s.dialogue.hand[0][1]=0;s.manager.since=s.month-5;assert.equal(holds(s,'VS0013'),false);s.manager.since=0;s.cash=1000;assert.equal(holds(s,'VS0013'),false,'nobody walks away broke');
  const t=career({label:null});for(let i=0;i<12;i++){t.month++;D.monthly(t);}assert.deepEqual(t.dialogue.hand.map(x=>x[0]),[46,47,48,49,50,51,52],'seven months are kept, lines or no lines');
});
test('the month your hand turns, Voss says that before anything else',()=>using(()=>{
  let n=0;for(let i=0;i<20;i++){const s=career({manager:'ray-voss',label:null,fans:9e4,i});strong(s);s.month++;D.ensure(s).hand=[[s.month-6,D.HAND.enough-20]];const x=D.monthly(s);if(x?.kind==='management'){n++;assert.equal(x.id,'RC2-VS0013');}}
  assert.ok(n>=2,`${n}`);
}));
test('Voss spends when there is something to spend, and complains when it is really going',()=>{
  const s=career({manager:'ray-voss',label:null});s.arc.track=Array(13).fill(5e4);s.cash=0;assert.equal(holds(s,'VS0011'),false);s.cash=1e6;assert.equal(holds(s,'VS0011'),true);s.manager.since=s.month-11;assert.equal(holds(s,'VS0011'),false);
  s.finance.track=[[s.month-3,2e6]];assert.equal(holds(s,'VS0001'),true);s.finance.track=[[s.month-3,5e5]];assert.equal(holds(s,'VS0001'),false);
});
test('money talk needs money',()=>{const s=career({manager:'julian-hale',label:null});assert.equal(holds(s,'MG0001'),false);Books.post(s,15000,'streaming','Plays');assert.equal(holds(s,'MG0001'),true);assert.equal(holds(s,'MG0002'),true);});
test('new things first, and nothing twice inside four years',()=>using(()=>{
  for(const each of [leaking,tired]){const s=career({manager:'julian-hale',label:null}),x=months(s,150,q=>{each(q);Books.post(q,20000,'streaming','Plays');}).filter(l=>l.kind==='management'),seen={},pool=new Set(ours.filter(e=>e.situations.includes(x[0].situation)).map(e=>e.id));
    assert.equal(new Set(x.slice(0,pool.size).map(l=>l.id)).size,pool.size,'every line before any line twice');for(const l of x){if(seen[l.id]!=null)assert.ok(l.month-seen[l.id]>=48);seen[l.id]=l.month;}}
}));
test('you\'re told you look tired once, not by everybody',()=>using(()=>{
  const s=career({manager:'julian-hale',label:null}),said=[];for(let i=0;i<120;i++){s.month++;tired(s);const x=D.monthly(s);if(x&&['worn-out','overwork'].includes(x.situation))said.push(x);}
  assert.ok(said.some(x=>x.kind==='friends')&&said.some(x=>x.kind==='management'));for(let i=1;i<said.length;i++){assert.ok(said[i].month-said[i-1].month>=6,'half a year between them');const same=said.slice(0,i).findLast(x=>x.kind===said[i].kind);if(same)assert.ok(said[i].month-same.month>=13-1);}
}));
test('nobody who has left the job talks like they still have it',()=>using(()=>{
  const s=career({manager:'julian-hale'});let x;for(let i=0;i<40&&!x;i++){s.month++;const l=D.monthly(s);if(l?.kind==='label')x=l;}assert.equal(x.by,'victoria-sterling');assert.equal(D.former(s,x),null);assert.ok(Replies.options(s,x).length||x.situation==='remember');
  Moves.takeOver(s,'sterling',{id:'naomi-cross',title:'President'});assert.equal(D.former(s,x),'victoria-sterling');assert.deepEqual(Replies.options(s,x),[],'too late to promise her anything');
  const t=Box.threads(s).find(t=>t.id==='was:victoria-sterling');assert.equal(t.name,'Victoria Sterling','her words stay hers');assert.equal(t.messages[0].text,D.render(x));Box.read(s,t.id);assert.equal(s.dialogue.lines.find(l=>l.n===x.n).unread,false);
  const m=s.month,next=months(s,30).filter(l=>l.kind==='label');assert.ok(next.length&&next.every(l=>l.by==='naomi-cross'&&l.month>=m+2));
  s.deal=null;s.manager=null;assert.equal(months(s,30).length,0,'no label, no manager, no calls');
}));
test('an older message without a name on it still finds the right one',()=>{
  const s=career({month:60});s.moves.heads.sterling={id:'naomi-cross',title:'President',month:50};s.moves.history=[{month:50,kind:'exec',label:'sterling',a:'victoria-sterling',b:'naomi-cross'}];
  assert.equal(D.former(s,{kind:'label',from:'exec:sterling',month:40}),'victoria-sterling');assert.equal(D.former(s,{kind:'label',from:'exec:sterling',month:55}),null);delete s.moves;assert.equal(D.former(s,{kind:'label',from:'exec:sterling',month:40}),null);
});
test('a fired manager is not answered, and the next one starts clean',()=>using(()=>{
  const s=career({manager:'julian-hale',label:null}),x=months(s,20,leaking)[0];s.month=x.month;assert.ok(Replies.options(s,x).length);s.manager=null;assert.deepEqual(Replies.options(s,x),[]);s.manager={id:'julian-hale',since:s.month+1,earned:0};assert.deepEqual(Replies.options(s,x),[]);
  s.manager={id:'ray-voss',since:s.month,earned:0};assert.ok(months(s,40,leaking).every(l=>l.from==='ray-voss'));
}));
test('Voss gets to all of his, and only as himself',()=>using(()=>{
  const said=new Set();for(let i=0;i<12;i++){const s=career({manager:'ray-voss',label:null,i,fans:2e5});strong(s);for(const x of months(s,60,q=>{D.ensure(q).hand=[[q.month-7,0],[q.month-6,1]];Books.post(q,20000,'streaming','Plays');q.finance.track=[[q.month-3,q.cash+1]];q.arc.track=i%4===3?[1e5,...Array(12).fill(2e5)]:Array(13).fill(2e5);if(i%4===0)leaking(q);if(i%4===1)tired(q);})){assert.equal(x.from,'ray-voss');said.add(x.id);assert.ok(x.id.startsWith('RC2-VS'));}}
  assert.equal(said.size,16);
}));
test('every line, every label, every era: no blanks, true to its year, clean when asked',()=>using(()=>{
  const seen=new Set();for(const year of [1984,1992,2001,2012,2024])for(const l of LABELS)for(const at of [80,50,20])for(let i=0;i<8;i++){const s=career({year,label:l.id,satisfaction:at,i,manager:'julian-hale',fans:2e5,month:36+i,scene:SCENES[i%SCENES.length]});s.songs=[song(1,5,{label:l.id,breakout:true}),song(2,s.month-1,{label:l.id,...(i%2?{title:'Say "It"'}:{})})];s.media={...I.ensureMedia(s),press:[{month:30,outlet:'pulse',quote:'I said what I said.',sharp:true}]};s.arc.low=0;s.deal.lastRatio=i%2?1.2:.7;s.deal.backed={month:30,by:D.personOf(s,`exec:${l.id}`)};s.arc.track=Array(13).fill(i%3?2e5:3e5);Books.post(s,20000,'streaming','Plays');
    D.setClean(i%4===3);for(let m=0;m<14;m++){s.month++;Books.post(s,20000,'streaming','Plays');if(i%4===1)leaking(s);if(i%4===2)tired(s);const x=D.monthly(s);if(!x||!D.BOSSES.includes(x.kind))continue;const t=D.render(x),e=live.find(q=>q.id===x.id);seen.add(short(e));assert.ok(!/[{}]|undefined|null|NaN|""|Global \/ Other/.test(t),t);assert.ok(year+Math.floor(s.month/12)>=e.eraFrom);if(D.isClean())assert.ok(!e.explicit);assert.ok(D.sender(s,x.from)?.name);}D.setClean(false);}
  assert.deepEqual(ours.map(short).filter(k=>!seen.has(k)).sort(),[]);
}));
test('the same career hears the same things, and none of it touches the career',()=>{
  const run=lines=>{const s=career({manager:'julian-hale'});D.install(lines);const o=Math.random;let n=0;Math.random=()=>{n++;return o();};try{for(let i=0;i<60;i++){s.month++;leaking(s);D.monthly(s);}}finally{Math.random=o;D.install([]);}const d=s.dialogue;delete s.dialogue;return [JSON.stringify(s),JSON.stringify(d),n];};
  const a=run(live),b=run(live),c=run([]);assert.deepEqual(a,b);assert.equal(a[0],c[0]);assert.equal(a[2],0);
});
test('an old save without any of this loads and carries on',()=>using(()=>{const s=career({manager:'julian-hale'});delete s.moves;delete s.media;delete s.arc.track;s.dialogue={version:1,used:{},lines:[{n:1,id:'RC2-LB0004',vars:{},kind:'label',situation:'worried',from:'exec:sterling',where:'phone',month:39}],nextId:2};const t=JSON.parse(JSON.stringify(s));months(t,40);assert.ok(t.dialogue.heard.includes('RC2-LB0004'));Box.threads(t);}));
