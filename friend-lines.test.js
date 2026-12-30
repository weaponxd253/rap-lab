// What your friends say and when (docs/dialogue-plan.md, "Friends"): who says it, how often, and only what happened.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as E from './era.js';
import * as M from './memories.js';
import * as R from './rivals.js';
import * as Arc from './career-arc.js';
import * as V from './voice.js';
import {freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,ours=live.filter(e=>D.FRIENDS.includes(e.kind)),get=k=>live.find(e=>e.id===`RC2-${k}`),short=x=>x?.id.slice(4);
const using=f=>{D.install(live);try{return f();}finally{D.setClean(false);D.install([]);}};
const song=(id,month,o={})=>({id,title:`Song ${id}`,status:'released',type:'lyrical',releasedMonth:month,quality:80,critic:70,...o});
const career=({year=2012,month=40,kade=60,i=0}={})=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:`fr${i}`,startYear:year});R.ensure(s);Arc.ensure(s);Object.assign(s,{month,fans:5e4,respect:30});s.songs.push(song(1,1),song(2,month-2));Object.assign(R.relation(s,'young-kade'),kade==null?{status:'rival'}:{status:'friend',mutual:kade});return s;};
const round=o=>({month:30,by:'you',title:'Theirs',yourTitle:'Yours',yours:70,theirs:60,winner:'you',...o});
const SITS=k=>D.KINDS[k].situations;

test('all 53 friend lines are approved by a person, and only the two with strong language say so',()=>{
  assert.equal(ours.length,53);const all=fs.readdirSync('content/dialogue/friends').flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/friends/${f}`)).entries);assert.equal(all.length,53);
  for(const e of all){assert.equal(e.status,'released',e.id);assert.ok(e.review?.by);assert.ok(e.speakers?.length||e.prefers,e.id);for(const n of e.needs??[])assert.ok(D.CHECKS[n],n);}
  assert.deepEqual(all.filter(e=>e.explicit).map(e=>short(e)).sort(),['PL0005','TK0049']);
});
test('only Kade remembers growing up with you',()=>{for(const k of ['FR0002','FR0003','FR0004','PL0004','TK0051','MM0015','MM0016'])assert.deepEqual(get(k).speakers,['young-kade'],k);using(()=>{for(let i=0;i<300;i++){const s=career({i,kade:null}),x=D.friendSays(s,'friends',['proud','check-in','remember']);assert.ok(!x||x.from==='tez'&&!get(short(x)).speakers?.includes('young-kade'));}});});
test('Kade only calls while you two are good; Tez always can',()=>{const s=career();assert.deepEqual(D.friendsOf(s),['young-kade','tez']);R.relation(s,'young-kade').mutual=19;assert.deepEqual(D.friendsOf(s),['tez']);Object.assign(R.relation(s,'young-kade'),{mutual:90,status:'rival'});assert.deepEqual(D.friendsOf(s),['tez']);delete s.rivals;assert.deepEqual(D.friendsOf(s),['tez']);});
test('Kade mostly has the personal things, Tez the music and the career',()=>using(()=>{
  const n={};for(let i=0;i<400;i++)for(const [k,sit]of [['friends','distance'],['friends','worn-out'],['turns','decline'],['turns','failed-direction'],['turns','direction-landed']]){const x=D.friendSays(career({i}),k,[sit]);if(!x)continue;const e=get(short(x));if(e.speakers?.length)continue;const c=n[e.prefers]??={own:0,all:0};c.all++;c.own+=x.from===e.prefers;}
  for(const p of ['young-kade','tez']){assert.ok(n[p].all>150,p);assert.ok(n[p].own/n[p].all>.65,`${p} ${n[p].own}/${n[p].all}`);}
}));
test('something you have never heard comes before anything you have',()=>using(()=>{
  for(let i=0;i<20;i++){const s=career({i,month:60});s.songs[1].critic=90;const seen=new Set();let again=false;for(let n=0;n<40;n++){s.month+=9;s.songs[1].releasedMonth=s.month-2;const x=D.friendSays(s,'friends',['proud','check-in']);if(!x)continue;if(seen.has(x.id))again=true;else assert.equal(again,false,'a repeat came before something new');seen.add(x.id);}assert.ok(seen.size>=6&&again);}
}));
test('nobody repeats a friend\'s line for 30 months, whoever said it, and four are said once a career',()=>using(()=>{
  for(let i=0;i<25;i++){const s=career({i}),at={};for(let n=0;n<240;n++){s.month++;s.songs[1].releasedMonth=s.month-2;s.songs[1].critic=90;for(const sit of SITS('friends')){const x=D.friendSays(s,'friends',[sit]);if(!x)continue;assert.ok(!(s.month-at[x.id]<D.SAME),x.id);if(get(short(x)).once)assert.equal(at[x.id],undefined,x.id);at[x.id]=s.month;}}}
  assert.deepEqual(ours.filter(e=>e.once).map(short).sort(),['PL0003','TK0048','TK0050','TK0051']);
}));
test('they worry about you once in 52 weeks between them, and still have other reasons to call',()=>using(()=>{
  let calls=0,other=0;for(let i=0;i<30;i++){const s=career({i}),at=[];s.hype=90;for(let n=0;n<200;n++){s.month++;s.arc.strain=95;s.songs[1].releasedMonth=s.month-2;s.songs[1].critic=90;const x=D.monthly(s);if(x?.kind!=='friends')continue;if(x.situation==='worn-out'){at.push(C.weekIndex(s));calls++;}else other++;}
    for(let k=1;k<at.length;k++)assert.ok(at[k]-at[k-1]>=52,`${at[k]-at[k-1]} weeks`);}
  assert.ok(calls>60);assert.ok(other>calls,`${other} ${calls}`);
}));
test('a first-hit call names the hit, whatever came out since',()=>using(()=>{
  let n=0;for(let i=0;i<60;i++){const s=career({i});s.songs=[song(1,1),song(2,39,{title:'The Hit',breakout:true}),song(3,40,{title:'The Next One'})];s.stats.breakouts=1;const x=D.monthly(s);assert.equal(x.situation,'first-hit');if(short(x)!=='TN0010')continue;n++;assert.equal(D.render(x),'"The Hit" came on at the gas station! I told the man I know you. He still charged me full price.');}assert.ok(n>3);
}));
test('they are proud of the record that just came out, not the last one you wrote',()=>using(()=>{for(let i=0;i<200;i++){const s=career({i});s.stats.releases=3;s.songs=[song(1,39,{title:'New',critic:90}),song(2,5,{title:'Old',critic:90})];const x=D.monthly(s);if(x?.situation==='proud'&&x.vars.song)assert.equal(x.vars.song,'"New"');}}));
test('the first contract is only signed once',()=>{const s=career();s.deal={label:'sterling',signed:40};for(const k of ['PL0008','PL0010'])assert.equal(D.holds(s,get(k)),true);s.pastDeals=[{label:'neon'}];for(const k of ['PL0008','PL0010'])assert.equal(D.holds(s,get(k)),false);assert.equal(D.holds(s,get('PL0009')),true);});
test('a copy is something you could hold when the song came out, whatever the year is now',()=>{
  const can=(from,later)=>{const s=career({year:from,month:later});return D.holds(s,get('MM0013'),{speaker:'tez',memory:M.recall(s,'first-record','tez')[0]});};
  assert.deepEqual([1984,1995,2008,2014,2022,2034].map(y=>can(y,48)),[true,true,true,false,true,false]);assert.equal(can(2008,120),true,'a CD from 2008 is still a CD in 2018');assert.equal(get('MM0013').eraTo,null);for(let y=1984;y<2100;y++)assert.equal(typeof E.physical(y),'boolean');
});
test('two parts at dinner needs two verses, and an older round will do',()=>{
  for(const [k,kind,w]of [['MM0017','battle-won','you'],['MM0018','battle-lost','them']]){const s=career(),q=R.relation(s,'saint'),ok=()=>D.holds(s,get(k),{speaker:'tez',memory:M.recall(s,kind,'tez')[0]});q.rounds=[round({winner:w,yours:null})];assert.equal(ok(),false);q.rounds=[round({winner:w,theirs:null})];assert.equal(ok(),false);q.rounds=[round({winner:w})];assert.equal(ok(),true);}
  using(()=>{let n=0;for(let i=0;i<200;i++){const s=career({i,kade:null});R.relation(s,'saint').rounds=[round({month:35,theirs:null})];R.relation(s,'nyx').rounds=[round({month:20})];const x=D.friendSays(s,'friends',['remember']);if(short(x)==='MM0017'){n++;assert.equal(x.vars.rival,'Nyx');}}assert.ok(n>0||!D.traitsOf('tez').includes('playful'));});
});
test('the lady at the register is only surprising after three years',()=>{const s=career(),h=song(9,20,{breakout:true});s.songs.push(h);const ok=()=>D.holds(s,get('MM0019'),{speaker:'tez',memory:M.recall(s,'hit','tez')[0]});assert.equal(ok(),false);h.releasedMonth=4;assert.equal(ok(),true);});
test('a second gig in the first month doesn\'t cost you the call about the first',()=>using(()=>{
  const at=(shows,played,month=40)=>{const s=career({month});s.stats.shows=shows;s.live={played,last:{month:s.month,grade:'A',venue:'underground'}};return [s,D.monthly(s)?.situation];};
  assert.equal(at(1,{})[1],'first-show');const [s,x]=at(3,{underground:{shows:3,best:1,first:40}});assert.equal(x,'first-show');s.month++;s.live.last.month++;assert.notEqual(D.monthly(s)?.situation,'first-show','once');
  assert.notEqual(at(3,{underground:{shows:3,best:1,first:30}})[1],'first-show');assert.notEqual(at(60,{velvet:{shows:1,best:1,first:40}})[1],'first-show','an older save');
}));
test('the candle shop is there from 2005',()=>using(()=>{for(const year of [1984,1998,2005,2030]){let n=0;for(let i=0;i<120;i++)n+=short(D.friendSays(career({year,month:0,i}),'friends',['check-in']))==='FR0002';assert.equal(n>0,year>=2005,`${year}`);}}));
test('every line, in every era, from both friends: nothing blank, nothing before its year, clean when asked',()=>using(()=>{
  const heard=new Set();for(const clean of [false,true]){D.setClean(clean);for(const year of [1984,1996,2004,2014,2024,2036])for(const kind of D.FRIENDS)for(const sit of SITS(kind))for(let i=0;i<60;i++){
    const s=career({year,i,kade:i%3?60:null,month:44});s.songs.push(song(5,3,{breakout:true,title:'Big'}));s.manager={id:'julian-hale',since:3};s.deal={label:'sterling',signed:44};R.relation(s,'young-kade').flags={opened:true};R.relation(s,'saint').rounds=[round({winner:i%2?'you':'them'})];
    const x=D.friendSays(s,kind,[sit]);if(!x)continue;const e=live.find(q=>q.id===x.id),t=D.render(x);heard.add(short(x));assert.ok(!(clean&&e.explicit));assert.ok(V.fits(s,e.text));assert.ok(year+3>=e.eraFrom);assert.doesNotMatch(t,/[{}]|undefined|null| {2}/,t);assert.match(t,/[.?!]$/);}}
  assert.deepEqual(ours.map(short).filter(k=>!heard.has(k)),[]);
}));
test('an older save loads, keeps what it had, and knows what it already heard',()=>using(()=>{
  const s=career();delete s.dialogue;D.monthly(s);assert.deepEqual(s.dialogue.heard.length<=1,true);
  const old=career();old.dialogue={version:1,used:{'RC2-PL0001':38},lines:[{n:1,id:'RC2-PL0001',month:38,kind:'friends',situation:'worn-out',vars:{},from:'tez',where:'phone'}],nextId:2,raised:[]};const back=JSON.parse(JSON.stringify(old));
  D.ensure(back);assert.deepEqual(back.dialogue.lines,old.dialogue.lines);assert.deepEqual(back.dialogue.heard,['RC2-PL0001']);assert.equal(D.mayWorry(back),false);back.month=51;assert.equal(D.mayWorry(back),true);
}));
test('the same career hears the same things, and the game\'s dice are never touched',()=>using(()=>{const run=()=>{const s=career();const real=Math.random;Math.random=()=>{throw new Error('dice');};try{const out=[];for(let n=0;n<60;n++){s.month++;out.push(D.monthly(s)?.id);}return out;}finally{Math.random=real;}};assert.deepEqual(run(),run());}));
