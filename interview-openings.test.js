// How a show opens (docs/dialogue-plan.md, "Openings and the first question"): the host only asks something they are about to
// ask, only quotes what was said, and only says what is true.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as Arc from './career-arc.js';
import * as D from './dialogue.js';
import * as E from './era.js';
import * as I from './interview.js';
import * as M from './memories.js';
import * as R from './rivals.js';
import * as V from './voice.js';
import {freshBuild} from './model.js';

const every=fs.readdirSync('content/dialogue/interviews').flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/interviews/${f}`)).entries);
const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,OPEN=['welcome','after-hit','after-slump','new-direction','comeback','remember'],openings=every.filter(e=>e.situations.some(s=>OPEN.includes(s)));
const get=k=>every.find(e=>e.id===`RC2-${k}`),half=()=>.5,YEARS=[1984,1994,2003,2012,2022,2036];
const hit=(id,m,more={})=>({id,title:`Song ${id}`,status:'released',type:'lyrical',writtenMonth:m,releasedMonth:m,quality:85,critic:80,breakout:true,monthlyStreams:0,musicReception:{genre:'boombap',score:80},...more});
const career=(year=2012,i=0)=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:`open${i}`,startYear:year});Object.assign(s,{month:48,fans:5e4,respect:60,energy:100,actionsLeft:7});return s;};
const using=(list,f)=>{D.install(list,{allowDrafts:true});try{return f();}finally{D.install([]);}};
const rule=e=>e.leads?.filter(x=>x!=='any')??[];

test('an opening that asks something runs into a question about the same thing',()=>{
  for(const e of openings)if(/\?\s*$/.test(e.text))assert.ok(e.leads,`${e.id} asks and waits for nothing`);
  for(const e of openings)for(const l of rule(e))if(l!=='same')assert.ok(I.QUESTIONS.some(q=>q.id===l),`${e.id} ${l}`);
});
// A career in each situation, on every show, in every era.
const SET={comeback:s=>{Arc.ensure(s).history.push({kind:'resurgence',month:s.month-2});},'after-hit':s=>s.songs.push(hit(1,s.month-2),hit(2,s.month-1,{breakout:false,title:'B-side'})),
  'new-direction':s=>{s.songs.push(hit(1,10,{breakout:true}),hit(2,14),hit(3,20));s.arc.bet={month:s.month-3,genre:'trap',label:'Trap',results:[60],status:'open'};s.songs.push(hit(4,s.month-1,{breakout:false,musicReception:{genre:'trap',score:60}}));},
  'after-slump':s=>{s.arc.moment=30;},remember:s=>{const say=I.QUESTIONS.find(q=>q.id==='changed').options[0].say();s.songs.push(hit(1,20));(s.media??={traits:{},stances:{},last:{}}).press=['spill','corner','offrecord','drop','pulse'].map((outlet,k)=>({outlet,month:s.month-3-k,quote:k%2?say:'Press play. That\'s the description.'}));},welcome:(s,i)=>{s.fans=5000;if(i>9){s.fans=5e4;s.media.press=['ray','x','y'].map((outlet,k)=>({outlet,month:9+k,quote:null}));}}};
const shows=(f,list=openings)=>using(list,()=>{for(const year of YEARS)for(const o of I.OUTLETS)for(const [why,set]of Object.entries(SET))for(let i=0;i<14;i++){
  const s=career(year,i);I.ensureMedia(s);Arc.ensure(s);set(s,i);if(!s.songs.length)s.songs.push(hit(9,s.month-1,{breakout:false}));if(o.promo&&s.songs.at(-1).releasedMonth<s.month-2)s.songs.push(hit(8,s.month-1,{breakout:false}));
  if(I.outletBlocked(s,o.id))continue;const p=I.startInterview(s,o.id,half);f(s,p,o,why,year);}});
test('six hosts, every era and every reason to be there: the opening is true, clean and leads somewhere',()=>{
  const heard=new Map(),who=new Set(),whys=new Set();
  shows((s,p,o,why,year)=>{const x=p.opening;if(!x)return;const e=every.find(q=>q.id===x.id),text=D.render(x);heard.set(e.id,(heard.get(e.id)??0)+1);who.add(x.speaker);whys.add(`${x.speaker}:${x.situation}`);
    assert.ok(o.hosts.includes(x.speaker));assert.ok(V.fits(s,e.text)&&year+4>=e.eraFrom&&(e.eraTo==null||year+4<=e.eraTo),`${e.id} in ${year+4}`);
    assert.doesNotMatch(text,/[{}]|undefined|null|"[^"]*"[^"]*"[^"]*"(?!\w)|[.?!]{2}|""|\s[.,?!]| {2}/,text);
    if(e.leads&&!e.leads.includes('any')){const first=p.questions[0];assert.ok(e.leads.includes(first)||e.leads.includes('same')&&I.askedOf(s,p&&s.media.press.find(q=>text.includes(q.quote.replace(/"/g,'\'')))?.quote)===first,`${e.id} then ${first}`);}
    if(x.situation==='after-hit'&&/\{song\}/.test(e.text))assert.match(text,/"Song 1"/,'the hit, not whatever came out last');
    const q=I.current(s);assert.ok(q.text&&q.options.length>=2);});
  assert.equal(who.size,6);const missing=openings.filter(e=>!heard.has(e.id)&&!e.situations.includes('remember')).map(e=>e.id);assert.deepEqual(missing.filter(id=>!['RC2-IV0016'].includes(id)),[]);
});
test('the questions are the same whether or not anybody has written an opening, and the same every time',()=>{
  const all=list=>{const out=[];shows((s,p)=>out.push(p.questions.join()+p.freestyle),list);return out;},a=all([]),b=all(openings);assert.deepEqual(a,b);assert.deepEqual(b,all(openings));
  shows((s,p,o)=>{assert.equal(p.questions.length,new Set(p.questions).size);assert.ok(p.questions.length<=o.questions);if(o.id==='drop')assert.ok(p.questions.includes('promo'));});
});
test('every answer you can give reads right when a host quotes it',()=>{
  const s=career(),says=new Set();for(const year of YEARS){const t=career(year);t.songs.push(hit(1,40));for(const q of I.QUESTIONS)if(Array.isArray(q.options))for(const o of q.options)if(!o.rivalMove&&!o.feudMove&&!o.scandal)says.add(o.say(t));}
  assert.ok(says.size>90);
  for(const say of says){s.media={press:[{outlet:'corner',month:40,quote:say}]};const m=M.recall(s,'quote','dana',{onAir:true,outlet:'pulse'})[0];if(say.length>110){assert.equal(m,undefined);continue;}
    assert.match(m.vars.quote,/^"[^"]+[.?!']"$/,say);
    for(const e of openings.filter(q=>['quote','said-here'].includes(q.about))){const t=e.text.replace('{quote}',m.vars.quote).replace('{show}',m.vars.show);assert.doesNotMatch(t,/[.?!]" (?=[a-z])(?!and I)|"[^"]*"[^"]*"/,`${e.id}: ${t}`);}}
});
test('"who was that about?" needs somebody you didn\'t name',()=>{
  const texts=I.QUESTIONS.flatMap(q=>Array.isArray(q.options)?q.options.filter(o=>!o.rivalMove&&!o.feudMove&&!o.scandal).map(o=>{try{return o.say(career());}catch{return '';}}):[]);
  for(const t of M.SOMEBODY)assert.ok(texts.includes(t),t);
  const s=career(),can=quote=>{s.media={press:[{outlet:'drop',month:44,quote}]};return M.recall(s,'quote-somebody','kai',{onAir:true,outlet:'offrecord'}).length;};
  for(const t of M.SOMEBODY)assert.equal(can(t),1,t);for(const t of texts)if(t&&!M.SOMEBODY.includes(t))assert.equal(can(t),0,t);
  assert.equal(can('Words are cheap. Saint: any beat, any stage, live. Let\'s settle it.'),0,'you said the name');assert.equal(get('MM0030').about,'quote-somebody');
});
test('every quote a host can ask "who?" about, on every other show, in every era',()=>using(live,()=>{
  let n=0;const next=new Set();for(const year of YEARS)for(const said of M.SOMEBODY)for(const o of I.OUTLETS)for(let i=0;i<30;i++){const s=career(year,i);I.ensureMedia(s);Arc.ensure(s);s.songs.push(hit(9,s.month-1,{breakout:false}));s.media.press=[{outlet:o.id==='spill'?'drop':'spill',month:44,quote:said}];
    if(I.outletBlocked(s,o.id))continue;const p=I.startInterview(s,o.id,half),x=p.opening;if(x?.id!=='RC2-MM0030')continue;n++;next.add(p.questions[0]);const text=D.render(x);assert.match(text,/^Don't tell them, but I listen to (Spill Session|The Drop)\. You said "[^"]+[.']" Who was that about\?$/,text);assert.ok(['best','changed'].includes(p.questions[0]));}
  assert.ok(n>20,`${n}`);assert.equal(next.size,2);
}));
test('after a lost round, the next question is about the same rival',()=>using(live,()=>{
  let n=0;for(const year of YEARS)for(const o of I.OUTLETS)for(let i=0;i<30;i++)for(const who of ['saint','nyx']){const s=career(year,i);R.ensure(s);I.ensureMedia(s);Arc.ensure(s);s.fans=5e4;s.songs.push(hit(9,s.month-1,{breakout:false}));const q=R.relation(s,'saint');q.rounds=[{month:40,by:'you',title:'x',yourTitle:'y',yours:50,theirs:70,winner:'them'}];R.relation(s,who).pending={month:s.month-1,kind:'x',text:'x',title:'x',news:'Something was said.'};
    if(I.outletBlocked(s,o.id))continue;const p=I.startInterview(s,o.id,half),x=p.opening;if(x?.id!=='RC2-MM0033')continue;n++;assert.equal(who,'saint');assert.equal(p.questions[0],'rival');assert.match(D.render(x),/^That last round with \S[^{}]* didn't go your way\. Looking back, would you have handled it differently\?$/);}
  assert.ok(n>5,`${n}`);
}));
test('"check the name twice" needs a new direction with music out, in any year',()=>{const e=get('IV0013');assert.equal(e.eraTo,null);assert.deepEqual(e.situations,['new-direction']);const s=career();Arc.ensure(s);s.arc.bet={month:40,genre:'trap',results:[],status:'open'};s.songs=[hit(1,20)];assert.equal(D.holds(s,e,{}),false);s.songs.push(hit(2,44,{musicReception:{genre:'trap'}}));assert.equal(D.holds(s,e,{}),true);});
test('"you had a sound that worked" needs one',()=>{
  const ok=set=>{const s=career();Arc.ensure(s);s.arc.bet={month:30,genre:'trap',results:[],status:'open'};s.songs=set;return D.holds(s,get('IV0014'),{});},plain=(id,m,more)=>hit(id,m,{breakout:false,critic:55,...more});
  assert.equal(ok([]),false);assert.equal(ok([plain(1,5),plain(2,9),plain(3,12)]),false,'nothing had worked');assert.equal(ok([hit(1,5),plain(2,9)]),false,'too soon to call it your sound');
  assert.equal(ok([hit(1,5),plain(2,9),plain(3,12)]),true);assert.equal(ok([plain(1,5,{critic:75}),plain(2,9,{critic:78}),plain(3,12)]),true);
  assert.equal(ok([hit(1,31),hit(2,33),hit(3,35)]),false,'that came after');assert.equal(ok([1,2,3].map(i=>hit(i,5,{musicReception:{genre:'trap'}}))),false,'you were doing this already');
});
test('new work has to be out before anybody hears it',()=>{const s=career();Arc.ensure(s);s.arc.bet={month:40,genre:'trap',results:[],status:'open'};s.songs=[hit(1,20)];assert.equal(D.holds(s,get('IV0015'),{}),false);s.songs.push(hit(2,44,{musicReception:{genre:'trap'}}));assert.equal(D.holds(s,get('IV0015'),{}),true);});
test('a question about a rival is about that rival',()=>{const e=get('MM0032'),m={of:'saint'};assert.equal(D.leads(e,{lead:'rival',rival:'saint',memory:m}),true);assert.equal(D.leads(e,{lead:'rival',rival:'nyx',memory:m}),false);assert.equal(D.leads(e,{lead:'era-crew',rival:'saint',memory:m}),false);});
test('what players hear is approved, and an interview saved before this carries on',()=>{
  const out=live.filter(e=>e.kind==='interview');assert.equal(out.length,every.filter(e=>e.status==='released').length);for(const e of every)if(e.status==='released')assert.ok(e.review?.by,e.id);
  using(live,()=>{const s=career();s.pendingInterview={outlet:'corner',questions:['sound','best'],answers:[],freestyle:'ahead',month:48,opening:null,rival:null,feud:null};const t=JSON.parse(JSON.stringify(s));while(I.current(t))I.answer(t,0,half);assert.ok(I.finish(t,null,half).headline);});
});
