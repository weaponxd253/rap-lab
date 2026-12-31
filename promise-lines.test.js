// What people remember of a conversation (docs/dialogue-plan.md, "Follow-ups"): the promise they wrote on the wall, and what you told them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as Arc from './career-arc.js';
import * as R from './rivals.js';
import * as Replies from './replies.js';
import {freshBuild} from './model.js';

const all=fs.readdirSync('content/dialogue').flatMap(d=>fs.readdirSync(`content/dialogue/${d}`).flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/${d}/${f}`)).entries)),get=k=>all.find(e=>e.id===`RC2-${k}`);
const using=f=>{D.install(all,{allowDrafts:true});try{return f();}finally{D.install([]);}};
const career=(i=0)=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:`pen${i}`,startYear:2012});Arc.ensure(s);R.ensure(s);s.month=40;s.songs.push({id:1,title:'One',status:'released',type:'lyrical',releasedMonth:30,quality:70,critic:70});return s;};
// Say something to them that they can be promised something for, and promise it.
const promise=(s,who,kind='collab',situation='interested',k='promise-feature')=>{const d=D.ensure(s),x={n:d.nextId++,month:s.month,id:'RC2-FR0001',vars:{},kind,situation,from:who,where:'phone'};d.lines.push(x);Replies.reply(s,x.n,k);return d.promises[0];};
const wall=who=>{for(let i=0;i<60;i++){const s=career(i),p=promise(s,who);if(p.said==='RC2-AN0036')return {s,p};}return null;};
const playful=['king-dre','crash','ruby','nyx','young-kade','saint','bishop'].filter(id=>R.rival(id)&&D.traitsOf(id).some(t=>['playful','young'].includes(t)));

test('"in pen" comes back months later, from the same person, and only then',()=>using(()=>{
  assert.ok(playful.length);const {s,p}=wall(playful[0]);assert.equal(p.who,playful[0]);const t=JSON.parse(JSON.stringify(s));
  t.month=p.due+1;Replies.monthly(t);const x=t.dialogue.lines.at(-1);assert.equal(x.id,'RC2-AN0046');assert.equal(x.from,p.who);assert.ok(t.month-p.month>=12,'months later, through a save');
  for(let i=0;i<60;i++){const s=career(i),p=promise(s,playful[0]);if(p.said==='RC2-AN0036')continue;s.month=p.due+1;Replies.monthly(s);assert.notEqual(s.dialogue.lines.at(-1).id,'RC2-AN0046','no wall, nothing to erase');}
}));
test('a promise to a label or a manager is to that person',()=>using(()=>{
  const s=career();s.manager={id:'julian-hale',since:2,earned:0};const p=promise(s,'julian-hale','management','overwork','promise-rest'),n=s.dialogue.lines.length;s.manager=null;Replies.did(s,'rest');assert.equal(p.done,'moot');assert.equal(s.dialogue.lines.length,n,'nothing to say about it');
  const t=career();t.deal={label:'sterling',signed:4,satisfaction:50,history:[]};const q=promise(t,'exec:sterling','label','patient','promise-release');t.moves={heads:{sterling:{id:'naomi-cross',title:'President',month:41}}};t.month=q.due+1;Replies.monthly(t);assert.equal(q.done,'moot','Naomi was never promised anything');
}));
test('what you told them comes back as you told it',()=>using(()=>{
  const share=set=>{const s=career();set(s);const d=D.ensure(s),x={n:d.nextId++,month:s.month,id:'RC2-FR0001',vars:{},kind:'friends',situation:'check-in',from:'tez',where:'phone'};d.lines.push(x);const say=Replies.options(s,x).find(o=>o.id==='share').detail;Replies.reply(s,x.n,'share');return {s,say};};
  for(const [set,word]of [[s=>{s.arc.strain=70;},'worn out'],[s=>{s.arc.leak=.15;},'getting away from you'],[()=>{},'last']]){
    const {s,say}=share(set);assert.ok(say.includes(word),say);s.arc.strain=0;s.arc.leak=0;s.arc.fatigue=80;s.month+=5;Replies.monthly(s);const l=s.dialogue.lines.at(-1);assert.equal(l.situation,'asked-after');assert.equal(l.from,'tez');assert.ok(D.render(l).includes(word),D.render(l));s.month++;const n=s.dialogue.lines.length;Replies.monthly(s);assert.equal(s.dialogue.lines.length,n,'once');}
  const old=career();D.ensure(old).told=[{who:'tez',k:'money',month:36}];Replies.monthly(old);assert.match(D.render(old.dialogue.lines.at(-1)),/money was tight/,'an older save keeps its own words');
  const none=career();D.ensure(none).promises=[];none.dialogue.told=[];Replies.monthly(none);assert.ok(!none.dialogue.lines.some(l=>l.situation==='asked-after'));
}));
test('questions about who wrote it are only mentioned when there have been some, or none',()=>{
  const s=career();s.songs[0].lyricDraft={sections:[],hires:[{id:'h1',writerId:'ezra-vance',kind:'full',credited:false}]};s.songs[0].beat={id:'q',producer:'otis'};s.songs[0].producerCredits=[{producerId:'otis',name:'Otis Grant',role:'producer'}];
  const m=async()=>import('./memories.js');return m().then(M=>{const at=(f,k)=>{s.writers={...s.writers,secrets:{h1:f}};return M.MEMORIES[k].all(s)[0];},ok=(k,mem)=>!!mem&&D.holds(s,get(k),{memory:mem});
    assert.equal(ok('MM0041',at({},'secret-kept')),true);assert.equal(ok('MM0041',at({calm:true},'secret-kept')),false,'somebody did ask once');assert.equal(ok('MM0045',at({},'secret-room')),false);assert.equal(ok('MM0045',at({warned:39},'secret-room')),true);assert.equal(ok('MM0045',at({calm:true},'secret-room')),false);});
});
test('the owner only talks about going over when you did, and the bartender has one history',()=>{
  const s=career();s.live={...s.live,last:{month:s.month,venue:'underground',where:'the Underground',grade:'A',encore:false}};assert.equal(D.holds(s,get('PL0024')),false);s.live.last.encore=true;assert.equal(D.holds(s,get('PL0024')),true);
  const years=all.filter(e=>/bartender/i.test(e.text)).flatMap(e=>e.text.match(/\b(eleven|twenty|ten|thirty)\b[^.]*years/gi)??[]);assert.equal(new Set(years).size,years.length?1:0);
  assert.ok(!/You wanted it louder/.test(get('BZ0025').text));assert.ok(!/introduced you/.test(get('BZ0010').text));
});
