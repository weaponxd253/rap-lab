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
