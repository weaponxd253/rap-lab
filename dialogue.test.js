import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as V from './voice.js';
import * as I from './interview.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import {PRODUCERS} from './producer-data.js';
import {applyPreset,freshBuild} from './model.js';
const career=(startYear=2010)=>{const s=C.startCareer(applyPreset(freshBuild(),'mic'),{startYear});R.ensure(s);L.ensure(s);return s;};
const drafts=[];for(const d of await readdir('content/dialogue'))for(const f of await readdir(`content/dialogue/${d}`))drafts.push(...JSON.parse(await readFile(`content/dialogue/${d}/${f}`,'utf8')).entries);
const entry=(id,kind,situation,more={})=>({id,version:1,status:'released',kind,situations:[situation],text:`Line ${id} for you.`,eraFrom:1984,eraTo:null,...more});
const using=(list,f)=>{D.install(list);try{return f();}finally{D.install([]);}};

test('a label message is written for whoever runs the label now',()=>{
  const s=career();assert.equal(D.personOf(s,'exec:sterling'),'victoria-sterling');assert.equal(D.personOf(s,'tez'),'tez');
  for(const l of L.LABELS)assert.ok(D.traitsOf(D.personOf(s,`exec:${l.id}`)).length,`${l.id} has nobody behind it`);
  using([entry('A1','label','pleased',{voices:['playful']}),entry('A2','label','pleased',{voices:['formal']}),entry('A3','label','patient',{speakers:['victoria-sterling']}),entry('A4','label','patient',{speakers:['exec:neon']})],()=>{
    assert.equal(D.pick(s,'label','pleased',{speaker:'exec:neon'}).id,'A1');assert.equal(D.pick(s,'label','pleased',{speaker:'exec:sterling'}).id,'A2');
    assert.equal(D.pick(s,'label','patient',{speaker:'exec:sterling'}).id,'A3');assert.equal(D.pick(s,'label','patient',{speaker:'exec:neon'}).id,'A4');
    s.moves={heads:{sterling:{id:'celeste-moreau',title:'President'}}};s.month=60;assert.equal(D.pick(s,'label','patient',{speaker:'exec:sterling'}),null,'she left');
  });
});
test('a line that states a fact waits until it is true',()=>{
  const s=career();using([entry('B1','producer','repeating',{needs:['three-together']}),entry('B2','producer','repeating',{needs:['no-such-check']})],()=>{
    const ask=()=>D.pick(s,'producer','repeating',{speaker:'tez',producer:'tez'})?.id??null,song=()=>s.songs.push({id:s.songs.length+1,title:'x',status:'recorded',beat:{producer:'tez'}});
    song();song();assert.equal(ask(),null);song();assert.equal(ask(),'B1');});
  for(const e of drafts)for(const n of e.needs??[])assert.ok(D.CHECKS[n],`${e.id} needs ${n}`);
  for(const [id,[text,f]]of Object.entries(D.CHECKS)){assert.ok(text);assert.equal(typeof f(career(),{}),'boolean',id);}   // a new career answers every one
});
test('the Underground\'s owner only talks about nights in his room',()=>{
  using([entry('P1','promoter','good-night')],()=>{for(const [venue,want]of [['velvet',false],['underground',true]]){const s=career();let said=false;for(let m=1;m<60;m++){s.month=m;(s.live??={}).last={month:m,venue,where:venue,grade:'A',crowd:200};if(D.monthly(s))said=true;}assert.equal(said,want,venue);}});
});
test('offers come from different rivals, and grudging respect can be heard',()=>{
  using([1,2,3,4,5,6,7,8].map(n=>entry(`C${n}`,'collab','interested')),()=>{const s=career();s.respect=70;const from=new Set();for(let m=1;m<140;m++){s.month=m;for(const id of ['king-dre','saint','nyx'])Object.assign(R.relation(s,id),{intensity:0,mutual:60});const x=D.monthly(s);if(x)from.add(x.from);}assert.ok(from.size>=3,[...from].join());});
  using([entry('R1','rivalry','respect',{bond:[30,100]})],()=>{const s=career();let said=0;for(let m=1;m<60;m++){s.month=m;s.songs=[{id:1,title:'x',status:'released',releasedMonth:m,critic:90}];Object.assign(R.relation(s,'nyx'),{status:'rival',intensity:50,mutual:60});if(D.monthly(s))said++;}assert.ok(said);});
});
test('either host can open the show, the same one every time you load it',()=>{
  using([entry('I1','interview','welcome'),entry('I2','interview','welcome')],()=>{const seen=new Set();for(let m=0;m<20;m++){const s=career(),t=career();s.month=t.month=m*13;const x=D.onInterview(s,['mook','kai'],{outlet:'offrecord'});seen.add(x.speaker);assert.deepEqual(D.onInterview(t,['mook','kai'],{outlet:'offrecord'}),x);}assert.deepEqual([...seen].sort(),['kai','mook']);});
});
test('late-night talk is for the end of a long week',()=>{
  using([entry('L1','studio','late-night'),entry('L2','studio','small-talk')],()=>{for(const [left,id]of [[4,'L2'],[1,'L1']]){const s=career();s.actionsLeft=left;s.songs=[1,2].map(id=>({id,title:'x',status:'recorded',type:'lyrical',beat:{id:'q',producer:'tez'},quality:60,parts:{lyrics:60,hook:60,delivery:60,mix:60,production:60}}));assert.equal(D.onRecorded(s,s.songs[1]).id,id);}});
});
test('every producer has a voice of their own',()=>{for(const p of PRODUCERS){assert.ok(V.PROFILES[p.id],p.id);assert.ok(D.traitsOf(p.id).length,p.id);}});
test('hosts, rivals and labels never use words from a later year',()=>{
  const modern=/clip (that|it)|clipped|can clip|your clips|in the comments|the comments are|timeline|\btrend\b|stream|playlist|group chat|on read|posting|online|on every page/i;
  for(const year of [1984,1992,1999,2004]){const s=career(year),ways=[];
    for(const [id,h]of Object.entries(I.HOSTS))ways.push([id,h.good.filter(t=>V.fits(s,t))],[id,h.bad.filter(t=>V.fits(s,t))],[id,[V.inYear(s,...[h.disliked].flat())]]);
    for(const r of R.ROSTER)ways.push([r.id,r.fire.filter(t=>V.fits(s,t))],[r.id,[V.inYear(s,...[r.battle].flat())]],[r.id,Object.values(r.lines).flat()]);
    for(const l of L.LABELS)for(const k of ['great','good','bad'])ways.push([l.id,[V.inYear(s,...l[k])]]);
    for(const [id,list]of ways){if(!(list.length||id==='bishop'||id==='young-kade'))assert.fail(`${id} has nothing to say in ${year}`);for(const t of list)assert.ok(!modern.test(t),`${id} in ${year}: ${t}`);}}
});

// ---------- who knows what (memories.js) ----------
const Rel=await import('./producer-relations.js'),M=await import('./memories.js'),{WRITERS}=await import('./writer-data.js'),RU=await import('./content/rules.js');
const EVERYONE=[...PRODUCERS.map(p=>p.id),...R.ROSTER.map(r=>r.id),...Object.keys(I.HOSTS),...L.LABELS.map(l=>`exec:${l.id}`),...WRITERS.map(w=>w.id),'julian-hale','reggie-knox','dj-echo','curtis-walker','naomi-cross','ray-voss'];
// A ten-year career with a bit of everything in it, and one song somebody else wrote.
function past({hire={},startYear=2010}={}){
  const s=career(startYear),song=(id,month,more={})=>({id,title:`Song ${id}`,status:'released',releasedMonth:month,critic:65,type:'lyrical',beat:{id:'q',producer:'metro'},...more});
  s.month=120;s.songs=[song(1,5),song(2,40,{breakout:true,critic:88,label:'neon'}),song(3,60,{critic:40}),song(4,80,{title:'The Hidden One',beat:{id:'q',producer:'otis'},lyricDraft:{sections:[],hires:[{id:'h1',writerId:'ezra-vance',kind:'full',credited:false,...hire}]}})];
  s.deal={label:'neon',satisfaction:50};s.media={...I.ensureMedia(s),press:[{month:110,outlet:'offrecord',quote:'I said what I said.'},{month:112,outlet:'pulse',quote:'Ask me next year.'}]};
  Object.assign(R.relation(s,'king-dre'),{intensity:50,rounds:[{month:100,winner:'you'}]});Object.assign(R.relation(s,'crash'),{rounds:[{month:101,winner:'them'}]});
  return s;
}
test('a secret writer is never mentioned to, by or in front of anyone who wasn\'t there',()=>{
  const lines=[...drafts,...D.KIND_IDS.flatMap(k=>D.KINDS[k].situations.flatMap((x,i)=>['secret-kept','secret-asked','secret-room','secret-out'].map(about=>entry(`Z-${k}-${i}-${about}`,k,x,{about,text:'About {then}.'}))))].map(e=>({...e,status:'released',eraFrom:1984,eraTo:null}));
  let said=0;for(const file of [{},{warned:119},{out:119}])for(const e of lines.filter(e=>M.MEMORIES[e.about]?.secret))using([e],()=>{for(const who of EVERYONE){
    const s=past();s.writers={...s.writers,secrets:{h1:{...file}}};const x=D.pick(s,e.kind,e.situations[0],{speaker:who,producer:who,outlet:'corner'});if(!x)continue;said++;
    assert.ok(!D.ON_AIR.includes(e.kind),`${e.id} in public`);assert.ok(['ezra-vance','otis'].includes(who),`${who} said ${e.id}`);
    assert.equal(who,e.about==='secret-room'?'otis':'ezra-vance',e.id);}});
  assert.ok(said>20,`only ${said} were said at all`);
  const s=past({hire:{credited:true}});for(const k of M.MEMORY_IDS.filter(k=>M.MEMORIES[k].secret))assert.equal(M.MEMORIES[k].all(s).length,0,'nothing secret about a credit');
});
test('people bring up what they were there for, or what reached them',()=>{
  const s=past(),keys=(k,who,o)=>M.recall(s,k,who,o).map(m=>m.key);
  assert.deepEqual(keys('session','metro'),['song:1']);assert.deepEqual(keys('session','tez'),[]);assert.deepEqual(keys('session-hit','metro'),['song:2']);assert.deepEqual(keys('session-flop','metro'),['song:3']);
  assert.deepEqual(keys('battle-won','king-dre'),['round:king-dre:100']);assert.deepEqual(keys('battle-won','crash'),[],'a rival talks about their own rounds');assert.deepEqual(keys('battle-lost','tez'),['round:crash:101']);
  assert.deepEqual(keys('said-here','kai',{outlet:'offrecord',onAir:true}),['quote:offrecord:110']);assert.deepEqual(keys('quote','kai',{outlet:'offrecord',onAir:true}),['quote:pulse:112']);
  assert.deepEqual(keys('hit-here','cherise-vega').length,1);s.deal.label='sterling';assert.equal(keys('hit-here','cherise-vega').length,0);
  const old=past({startYear:1984});assert.equal(M.recall(old,'quote','cherise-vega').some(m=>m.outlet==='offrecord'),false,'a small show stays in town before the internet');assert.ok(M.recall(old,'quote','king-dre').some(m=>m.outlet==='offrecord'));
});
test('nobody tells the same story twice',()=>{
  using([entry('S1','studio','remember',{about:'session',text:'About {then}, {ago}.'}),entry('S2','studio','remember',{about:'session',text:'{then} again, {ago}.'})],()=>{
    const s=past(),x=D.pick(s,'studio','remember',{speaker:'metro'});assert.match(D.render(x),/"Song 1"/);assert.match(D.render(x),/nine years ago/);
    s.month+=60;assert.equal(D.pick(s,'studio','remember',{speaker:'metro'}),null);
    const again=JSON.parse(JSON.stringify(s));assert.equal(D.pick(again,'studio','remember',{speaker:'metro'}),null,'and the save remembers');
  });
});
test('a writer calls when somebody starts asking, and has a name on the phone',()=>{
  using([entry('W1','secrets','asked',{about:'secret-asked',text:'About {then}.'})],()=>{const s=past();s.writers={...s.writers,secrets:{h1:{warned:120}}};const x=D.monthly(s);assert.equal(x?.from,'ezra-vance');assert.equal(D.sender(s,x.from).name,'Ezra Vance');assert.equal(D.monthly(s),null,'once');});
});
test('an old save has nothing to forget and nothing breaks',()=>{
  const s=past();s.dialogue={version:1,used:{},lines:[],nextId:4};delete s.media;delete s.writers;for(const k of M.MEMORY_IDS)for(const w of EVERYONE)M.recall(s,k,D.personOf(s,w));D.install(drafts,{allowDrafts:true});try{for(let m=0;m<24;m++){s.month++;D.monthly(s);}}finally{D.install([]);}assert.ok(Array.isArray(s.dialogue.raised));
});
test('the content check refuses a secret said out loud, and words with nothing behind them',async()=>{
  const schema=JSON.parse(await readFile('content/schemas/taxonomies.json','utf8').catch(()=>'{}')),bad=e=>RU.validate('dialogue',[{...entry('RC2-XX0001','secrets','kept'),status:'draft',regions:[],voices:[],source:{kind:'written'},...e}],{schema}).filter(x=>x.level==='error').map(x=>x.rule);
  assert.ok(bad({kind:'social',situations:['show'],about:'secret-kept',text:'About {then}.'}).includes('secret'));assert.ok(bad({text:'Hello there.'}).includes('secret'));
  assert.ok(bad({kind:'friends',situations:['check-in'],text:'About {then}.'}).includes('variables'));assert.ok(bad({about:'nothing',text:'Hello there.'}).includes('metadata'));assert.deepEqual(bad({about:'secret-kept',text:'About {then}.'}),[]);
});

test('after an argument they\'re sore, then over it, and each is said once',()=>{
  using([entry('E1','studio','clash'),entry('E2','studio','made-up'),entry('E3','studio','small-talk')],()=>{
    const s=past();s.actionsLeft=5;s.songs=[1,2,3].map(id=>({id,title:'x',status:'recorded',type:'lyrical',beat:{id:'q',producer:'metro'},quality:60,parts:{lyrics:60,hook:60,delivery:60,mix:60,production:60}}));
    const said=()=>D.onRecorded(s,s.songs[2])?.situation,P=Rel.ensure(s,'metro');P.history.unshift({kind:'disagreement',month:119});assert.equal(said(),'clash');s.month++;assert.equal(said(),'small-talk');
    P.history.unshift({kind:'suggestion',month:121});s.month+=2;assert.equal(said(),'made-up');s.month+=31;assert.notEqual(said(),'made-up');});
});
test('strong language can be switched off, and is never on air',()=>{
  using([entry('F1','producer','great-record',{explicit:true})],()=>{const s=past();D.setClean(true);try{assert.equal(D.pick(s,'producer','great-record',{speaker:'metro'}),null);}finally{D.setClean(false);}assert.ok(D.pick(s,'producer','great-record',{speaker:'metro'}));});
  for(const e of drafts){assert.equal(RU.STRONG.test(e.text),!!e.explicit,e.id);if(e.explicit)assert.notEqual(e.kind,'interview',e.id);}
});

test('the people around the music call when they have a reason, and have a face',()=>{
  const all=['andrea-wells','marcus-vega','curtis-walker','mc-showtime','theo-banks','naomi-cross','ray-voss','ken'];
  for(const who of all){const x=D.sender(past(),who);assert.ok(x?.name&&x.portraits,who);assert.ok(drafts.filter(e=>e.speakers?.includes(who)).length>=2,who);}
  using([entry('B1','business','advice',{speakers:['andrea-wells']}),entry('B2','business','mix',{speakers:['ken']})],()=>{
    const s=past();s.dialogue=null;s.deal=null;s.labels=null;s.songs.forEach(x=>{x.mix={by:'room'};});const m=s.month,call=()=>{for(let i=0;i<8;i++){s.month=m+i;const x=D.monthly(s);if(x)return x;}return null;};assert.equal(call(),null,'no reason to call');
    s.songs[0].status='recorded';s.songs[0].mix={by:'ken'};assert.equal(call()?.from,'ken');
  });
});
test('an old record people still play is remembered at ten years, and once',()=>{
  using([entry('A1','social','anniversary',{text:'{song} is old now.'})],()=>{
    const s=past(),x=s.songs[0];s.dialogue=null;Object.assign(x,{status:'released',critic:88,releasedMonth:0});s.songs=[x];s.month=119;D.monthly(s);assert.equal(D.lines(s,'feed').length,0);
    s.month=120;D.monthly(s);assert.equal(D.lines(s,'feed').length,1);s.month=121;D.monthly(s);assert.equal(D.lines(s,'feed').length,1);
  });
});
test('a signing, a first good show and a trophy each get a call',()=>{
  using(['signed','first-show','award'].map((x,i)=>entry(`G${i}`,'turns',x)),()=>{
    const base=()=>{const s=past();Object.assign(s,{dialogue:null,deal:null,arc:null,seasons:null});s.live&&(s.live.last=null);return s;};
    const kind=s=>{D.monthly(s);return s.dialogue?.lines.at(-1)?.situation;};
    let s=base();s.deal={label:'sterling',signed:s.month,satisfaction:50};assert.equal(kind(s),'signed');
    s=base();s.stats.shows=1;s.live={...s.live,last:{month:s.month,grade:'A',venue:'underground'}};assert.equal(kind(s),'first-show');
    s=base();s.seasons={awards:[{year:2030,win:true}],yearStart:{month:s.month}};assert.equal(kind(s),'award');
    s=base();s.seasons={awards:[{year:2030,win:false}],yearStart:{month:s.month}};assert.notEqual(kind(s),'award');
  });
});
