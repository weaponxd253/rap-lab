// Producer lines and the facts (docs/dialogue-plan.md): nobody brings up an argument, a missed beat or a secret of their own
// unless the career bears it out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as Arc from './career-arc.js';
import * as D from './dialogue.js';
import * as E from './era.js';
import * as F from './studio-facts.js';
import * as Ind from './industry.js';
import * as Rel from './producer-relations.js';
import * as T from './takes.js';
import * as V from './voice.js';
import {PRODUCERS} from './producer-data.js';
import {freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,producers=live.filter(e=>['producer','studio'].includes(e.kind)),get=k=>live.find(e=>e.id===`RC2-${k}`);
const career=(year=2012)=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene:'Chicago'},{artistId:'facts',startYear:year});s.month=30;return s;};
const song=(id,who,more={})=>({id,title:`Song ${id}`,status:'recorded',type:'lyrical',writtenMonth:id,room:'pro',quality:65,parts:{lyrics:65,hook:65,delivery:65,production:65,mix:65},beat:{id:'q',producer:who},...more});
const friends=(s,who)=>{Rel.ensure(s,who).chemistry=75;Ind.change(s,who,{trust:75-(Ind.rel(s,who)?.trust??0)});s.songs=[1,25,26].map((m,i)=>song(i+1,who,{writtenMonth:m}));return s;};
const using=(list,f)=>{D.install(list);try{return f();}finally{D.setClean(false);D.install([]);}};
const true_=(s,line,who,x,session=null,memory=null)=>D.holds(s,get(line),{speaker:who,song:x,session,memory});

test('every producer line is approved, by a person, and none is left waiting',()=>{
  assert.equal(producers.length,123);for(const e of producers){assert.equal(e.status,'released');for(const n of e.needs??[])assert.ok(D.CHECKS[n],`${e.id} ${n}`);}
  const all=fs.readdirSync('content/dialogue/producers').flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/producers/${f}`)).entries);
  assert.equal(all.length,123);for(const e of all)assert.ok(e.review?.by&&e.review.date,e.id);assert.deepEqual(get('PR0001').regions,[]);assert.equal(get('SC0014').needs,undefined);
});
test('a bad session is not an argument, and a beat they didn\'t like isn\'t either',()=>{
  const s=career(),P=Rel.ensure(s,'metro');Rel.event(s,'metro','friction','song:9','The session for "X" never found its feet.');Rel.event(s,'metro','ambition','song:9','Wanted a different record than "X".');
  assert.equal(F.quarrels(s,'metro').length,0);assert.equal(F.sore(s,'metro'),false);
  Rel.event(s,'metro','friction','studio:disagreement:9','Never agreed on "X".');assert.equal(F.sore(s,'metro'),true);assert.ok(P.history.length===3);
  assert.equal(true_(s,'TK0028','metro',null),false,'nobody overruled them');
  Rel.event(s,'metro','disagreement','studio:disagreement:10','Overruled them on "Y".');for(const k of ['TK0028','TK0029','TK0030'])assert.equal(true_(s,k,'metro',null),true,k);
  Rel.event(s,'metro','disagreement','label:30','Sided with the label.');for(const k of ['TK0028','TK0030','TK0033'])assert.equal(true_(s,k,'metro',null),false,`${k}: that was about the label`);
});
test('they only bring up the part you argued about if you argued about that song',()=>{
  const s=career(),m={vars:{then:'"Glass"',ago:'last year'}};assert.equal(true_(s,'MM0001','tez',null,null,m),false);
  Rel.event(s,'tez','disagreement','studio:note:4','Turned down a note on "Glass".');assert.equal(true_(s,'MM0001','tez',null,null,m),true);assert.equal(true_(s,'MM0001','tez',null,null,{vars:{then:'"Other"'}}),false);
});
test('timing, breath and takes are only talked about when they were heard',()=>{
  const s=career(),x=song(4,'metro');for(const k of ['TK0011','PR0017','TK0010','TK0017','BZ0045'])assert.equal(true_(s,k,'metro',x),false,`${k} on a quick record`);
  const at=o=>({most:1,offset:0,breathless:0,...o});
  assert.equal(true_(s,'TK0011','metro',x,at({offset:-40})),true);assert.equal(true_(s,'TK0011','metro',x,at({offset:30})),false,'you were late, not early');
  assert.equal(true_(s,'TK0010','otis',x,at({breathless:1})),true);assert.equal(true_(s,'TK0017','metro',x,at({most:3,early:true})),true);assert.equal(true_(s,'TK0018','tez',{...x,room:'home'},at({most:4,early:true})),false,'you are home');
});
test('the booth keeps what a producer would have heard, and a session saved before this still finishes',()=>{
  const s=career();s.month=0;const id=C.write(s,'lyrical',()=>.6).id;s.actionsLeft=7;s.energy=100;T.startSession(s,id,{});
  const take=T.beginTake(s,0);T.simulateTake(take,1,()=>.1);for(const n of take.notes)n.offsetMs=-40;T.submitTake(s,0,take);assert.equal(s.pendingTake.sections[0].offset,-40);assert.equal(s.pendingTake.sections[0].kept,1);
  const old=structuredClone(s);for(const x of old.pendingTake.sections){delete x.kept;delete x.offset;delete x.breathless;}
  assert.equal(T.finishSession(s,()=>.5).status,'recorded');assert.equal(T.finishSession(old,()=>.5).status,'recorded');
  assert.deepEqual({...s,dialogue:null},{...old,dialogue:null},'and it changes nothing but the words');
});
test('scores decide which notes they give',()=>{
  const s=career(),p=(o,more={})=>song(5,'metro',{parts:{lyrics:65,hook:65,delivery:65,production:65,mix:65,...o},...more});
  assert.equal(true_(s,'PR0015','tez',p({lyrics:80,delivery:40})),true);assert.equal(true_(s,'PR0015','tez',p({lyrics:40,delivery:40})),false);
  assert.equal(true_(s,'PR0004','tez',p({hook:40})),true);assert.equal(true_(s,'PR0004','tez',p({lyrics:40,hook:45,delivery:42})),false);
  assert.equal(true_(s,'TK0003','dj-echo',p({hook:40})),true);assert.equal(true_(s,'TK0003','dj-echo',p({hook:40,production:42})),false);
  assert.equal(true_(s,'TK0026','metro',p({mix:45})),true);assert.equal(true_(s,'TK0026','metro',p()),false);
  const hook=lines=>p({},{lyricDraft:{sections:[{kind:'hook',entries:[{lines}]}]}});assert.equal(true_(s,'TK0001','metro',hook(['Hold it down'])),false);assert.equal(true_(s,'TK0001','metro',hook(['I been holding it down for the whole block'])),true);
});
test('rooms and gear match where you recorded',()=>{
  const s=career();for(const [k,who,yes,no]of [['SC0009','otis','local','home'],['SC0018','dj-echo','home','elite'],['TK0042','metro','pro','home'],['TK0044','tez','pro','home'],['TK0045','metro','home','pro'],['TK0043','otis','local','home']]){assert.equal(true_(s,k,who,song(1,who,{room:yes})),true,k);assert.equal(true_(s,k,who,song(1,who,{room:no})),false,k);}
  assert.equal(true_(s,'SC0009','tez',song(1,'tez',{room:'local'})),false,'it is Otis\'s chair');
});
test('"same time next week" takes a habit',()=>{const s=career();s.songs=[song(5,'metro')];assert.equal(true_(s,'SC0019','metro',s.songs[0]),false);s.songs=[song(29,'metro'),song(30,'metro')];assert.equal(true_(s,'SC0019','metro',s.songs[1]),true);});

test('people open up only to somebody they trust',()=>using(live,()=>{
  for(const p of PRODUCERS){const who=p.id;
    const open=s=>D.pick(s,'studio','opening-up',{speaker:who,producer:who,song:s.songs.at(-1)});
    assert.equal(open(career()),null,`${who} just met you`);
    const s=friends(career(),who);assert.ok(open(s),`${who} never opens up to anybody`);
    const few=friends(career(),who);few.songs.pop();assert.equal(open(few),null,'two songs is not enough');
    const soon=friends(career(),who);soon.songs[0].writtenMonth=24;assert.equal(open(soon),null,'nor is nine months');
    const cold=friends(career(),who);Ind.change(cold,who,{trust:-40});assert.equal(open(cold),null);
    const row=friends(career(),who);Rel.event(row,who,'disagreement','studio:disagreement:3','Overruled them on "Song 3".');Rel.ensure(row,who).chemistry=75;assert.equal(open(row),null,'not while it still stings');}
}));
test('nobody tells you the same thing about themselves twice, unless you fell out and made up years later',()=>using([get('TK0037')],()=>{
  const s=friends(career(),'tez'),open=()=>D.pick(s,'studio','opening-up',{speaker:'tez',producer:'tez',song:s.songs[2]})?.id??null;
  assert.equal(open(),'RC2-TK0037');for(let m=0;m<120;m+=5){s.month+=5;assert.equal(open(),null,`${m}`);}
  s.songs.push(song(9,'tez',{writtenMonth:s.month-2}));Rel.event(s,'tez','success','hit:1','A record did well.');assert.equal(open(),null,'a hit changes nothing');
  Rel.event(s,'tez','disagreement','studio:disagreement:9','Overruled them on "Song 9".');assert.equal(open(),null);Rel.event(s,'tez','apology','line:1','You said sorry.');Rel.ensure(s,'tez').chemistry=75;assert.equal(open(),'RC2-TK0037');
  s.month+=72;s.songs.push(song(10,'tez',{writtenMonth:s.month-2}));Rel.event(s,'tez','disagreement','studio:disagreement:10','Overruled them on "Song 10".');Rel.event(s,'tez','apology','line:2','You said sorry.');Rel.ensure(s,'tez').chemistry=75;assert.equal(open(),null,'twice is enough');
  const saved=JSON.parse(JSON.stringify(s));assert.deepEqual(saved.dialogue.shared,s.dialogue.shared);
}));
test('"you asked once" is only true if you listened',()=>{const s=friends(career(),'tez');assert.equal(true_(s,'TK0040','tez',null),false);D.ensure(s).listened={tez:20};assert.equal(true_(s,'TK0040','tez',null),true);});
test('the rule is checked when lines come in',async()=>{const R=await import('./content/rules.js'),e={...get('TK0037'),id:'RC2-X1',needs:[]};const v=R.validate('dialogue',[e]);assert.ok((v.issues??v).some(x=>x.level==='error'&&/trusted/.test(x.text)));});

test('strong language stays off when it is switched off, and nothing arrives before its time',()=>{
  using(producers,()=>{D.setClean(true);for(const year of [1984,1996,2012,2035])for(const p of PRODUCERS)for(const kind of ['producer','studio'])for(const sit of D.KINDS[kind].situations){
    const s=friends(career(year),p.id);for(let i=0;i<4;i++){s.month+=1;const x=D.pick(s,kind,sit,{speaker:p.id,producer:p.id,song:s.songs[2],bond:70});if(x)assert.ok(!get(x.id.slice(4)).explicit,x.id);}}});
  for(let year=1984;year<=2060;year+=4){const s=career(year);s.month=0;for(const e of producers)if(year>=e.eraFrom&&(e.eraTo==null||year<=e.eraTo))assert.ok(V.fits(s,e.text),`${e.id} in ${E.year(s)}`);}
  assert.equal(get('SC0015').eraFrom,2000);assert.equal(get('TK0043').eraTo,2003);assert.equal(get('TK0045').eraFrom,2010);
});
test('the same career hears the same lines, and an old save opens as it was',()=>using(live,()=>{
  const run=()=>{const s=friends(career(),'metro');for(let i=4;i<20;i++){s.month++;const x=song(i,'metro',{writtenMonth:s.month,quality:50+i*2});s.songs.push(x);D.onRecorded(s,x);}return JSON.stringify(s.dialogue);};assert.equal(run(),run());
  const s=friends(career(),'metro');s.dialogue={version:1,used:{},lines:[{n:1,month:20,id:'RC2-GONE',vars:{},kind:'studio',situation:'opening-up',from:'metro',where:'studio'}],nextId:2,raised:[]};assert.ok(D.onRecorded(s,s.songs[2]));assert.equal(D.lines(s,'studio').every(l=>l.text),true);
}));
test('every line has somebody to say it, in a career where it is true',()=>{
  const setup=(who,e)=>{const s=friends(career(Math.min(2012,(e.eraTo??2015)-3)),who),has=n=>e.needs?.includes(n);s.fans=5e4;if(e.situations[0]==='new-direction')Arc.onReinvent(s,{genre:'trap'});
    s.songs.forEach(x=>Object.assign(x,{status:'released',releasedMonth:x.writtenMonth,quality:85,critic:e.about==='session-flop'?20:e.about==='session'?60:90,breakout:e.about==='session-hit',peak:e.about==='session-hit'?1:null}));
    if(has('overruled')||has('song-argument')||has('argued-then'))for(const x of s.songs)Rel.event(s,who,'disagreement',`studio:disagreement:${x.id}`,`Overruled them on "${x.title}".`);
    if(has('regular'))s.songs.push(song(8,who,{writtenMonth:29}));
    if(has('you-listened'))D.ensure(s).listened={[who]:20};if(has('trusted')&&e.kind==='studio')Rel.ensure(s,who).history=[];return s;};
  const missing=[];
  for(const e of producers){const names=PRODUCERS.map(p=>p.id).filter(id=>e.speakers?e.speakers.includes(id):!e.voices?.length||D.traitsOf(id).some(t=>e.voices.includes(t)));assert.ok(names.length,`${e.id} has no speaker`);
    const said=names.some(who=>['home','local','pro'].some(room=>[0,1].some(k=>{const s=setup(who,e),x=song(9,who,{room,writtenMonth:30,quality:e.needs?.includes('not-special')?60:70,parts:{lyrics:85,hook:e.situations[0]==='weak-hook'?40:70,delivery:k?64:40,production:70,mix:e.needs?.includes('rough-mix')?40:70},...(e.needs?.includes('second-verse')?{lyricDraft:{sections:[{kind:'verse'},{kind:'verse'}]}}:{}),...(e.needs?.includes('angry-words')?{lyricDraft:{tone:'defiant',sections:[]}}:{})});
      const session=k?null:{most:e.needs?.includes('few-takes')?1:4,early:true,offset:-60,breathless:1};s.songs.push(x);return using([e],()=>!!D.pick(s,e.kind,e.situations[0],{speaker:who,producer:who,song:x,session,direction:'melodic trap',bond:70,skill:85,ctx:{}}));})));
    if(!said)missing.push(e.id);}
  assert.deepEqual(missing,[]);
});
