// What fans post (docs/dialogue-plan.md, "Fans"): new things first, no repeats for four years, and nothing the career doesn't bear out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './career.js';
import * as D from './dialogue.js';
import * as Arc from './career-arc.js';
import * as F from './feed.js';
import * as M from './memories.js';
import * as V from './voice.js';
import {SCENES,freshBuild} from './model.js';

const live=JSON.parse(fs.readFileSync('assets/content/dialogue.json')).entries,ours=live.filter(e=>D.FEED.includes(e.kind)),get=k=>live.find(e=>e.id===`RC2-${k}`),short=x=>x?.id.slice(4);
const using=f=>{D.install(live);try{return f();}finally{D.setClean(false);D.install([]);}};
const song=(id,month,o={})=>({id,title:`Song ${id}`,status:'released',type:'lyrical',releasedMonth:month,quality:80,critic:80,lyricDraft:{sections:[{kind:'verse'},{kind:'verse'}]},...o});
const career=({year=2012,month=40,scene='Chicago',fans=5e4,i=0}={})=>{const s=C.startCareer({...freshBuild(),name:'Nova Kane',scene},{artistId:`fan${i}${year}${scene}`,startYear:year});Arc.ensure(s);Object.assign(s,{month,fans});s.stats.peakFans=fans;s.songs.push(song(1,1),song(2,month));return s;};
const DNA=o=>({attributes:{emotional:60,lyrical:70,narrative:50,hook:70,energy:65,melodic:70,replay:70,...o}});
const holds=(s,k,ctx={})=>D.holds(s,get(k),{song:s.songs.at(-1),...ctx});

test('all 80 fan lines are approved by a person, and the four with strong language say so',()=>{
  assert.equal(ours.length,80);const all=fs.readdirSync('content/dialogue/fans').flatMap(f=>JSON.parse(fs.readFileSync(`content/dialogue/fans/${f}`)).entries);assert.equal(all.length,80);
  for(const e of all){assert.equal(e.status,'released',e.id);assert.ok(e.review?.by);for(const n of e.needs??[])assert.ok(D.CHECKS[n],n);}assert.deepEqual(all.filter(e=>e.explicit).map(short).sort(),['CR0006','CR0018','CR0039','CR0045']);
});
test('nobody hears a newcomer from every car, or talks about a star like a secret',()=>{
  const s=career({fans:500});s.artistry={...s.artistry,influence:[1,2,3].map(()=>({from:'player',to:'nyx'}))};for(const [k,at]of [['CR0009',2e4],['CR0033',2e4],['CR0019',1e5],['FN0012',1e5]]){s.fans=s.stats.peakFans=at-1;assert.equal(holds(s,k),false,k);s.fans=s.stats.peakFans=at;assert.equal(holds(s,k),true,k);}
  s.fans=100;assert.equal(holds(s,'FN0012'),true,'it was once');assert.equal(holds(s,'CR0037'),true);s.fans=1e5;assert.equal(holds(s,'CR0037'),false);
  assert.equal(holds(s,'CR0019'),true);s.artistry.influence.pop();assert.equal(holds(s,'CR0019'),false,'nobody is copying you yet');
});
test('praise needs a record that earned it, and nobody plays a diss track at a funeral',()=>{
  const s=career(),x=s.songs.at(-1);x.critic=60;assert.equal(holds(s,'CR0034'),false);x.breakout=true;assert.equal(holds(s,'CR0034'),true);
  s.albums=[{title:'LP',critic:60,tracks:9}];s.albums[0].cohesion={score:80};assert.equal(holds(s,'CR0048'),false);s.albums[0].critic=70;assert.equal(holds(s,'CR0048'),true);
  s.albums[0].cohesion={score:71};assert.equal(holds(s,'CR0048'),false);s.albums[0].cohesion.score=72;assert.equal(holds(s,'CR0048'),true);
  s.albums[0].marks={sequencing:89};assert.equal(holds(s,'CR0047'),false);s.albums[0].marks.sequencing=90;assert.equal(holds(s,'CR0047'),true);s.albums[0].tracks=3;assert.equal(holds(s,'SO0008'),false);s.albums[0].tracks=4;assert.equal(holds(s,'SO0008'),true);
  x.dna=DNA({emotional:90,lyrical:90});
  for(const k of ['CR0002','CR0003','CR0007','CR0011','CR0051']){x.type='lyrical';assert.equal(holds(s,k),true,k);x.type='diss';assert.equal(holds(s,k),false,k);}
  for(const [y,want]of [[1990,true],[2005,true],[2014,false],[2024,true],[2036,false]])assert.equal(holds(career({year:y,month:0}),'SO0009'),want,`${y}`);
});
test('"if you weren\'t there" is about tonight\'s small room, not an older one',()=>{const s=career();s.live={last:{month:s.month,where:'the Underground',people:300,crowd:80}};const ok=v=>holds(s,'SO0011',{venue:v});assert.equal(ok('the Underground'),true);assert.equal(ok('Meridian Hall'),false);s.live.last.people=501;assert.equal(ok('the Underground'),false);s.live.last={month:s.month-1,where:'the Underground',people:300,crowd:80};assert.equal(ok('the Underground'),false);});
test('one post a release, new ones first, and no repeat inside four years',()=>using(()=>{
  for(let i=0;i<12;i++){const s=career({i}),at={};let again=0;for(let n=0;n<240;n++){s.month+=2;const x=song(10+n,s.month);s.songs.push(x);const was=D.ensure(s).nextId,had=new Set(s.dialogue.heard);D.onReleased(s,x,{album:false});assert.ok(s.dialogue.nextId-was<=1);if(s.dialogue.nextId===was)continue;const l=s.dialogue.lines.at(-1);assert.ok(!(s.month-at[l.id]<48),l.id);if(had.has(l.id))again++;if(get(short(l)).once)assert.equal(at[l.id],undefined,l.id);at[l.id]=s.month;}
    assert.ok(Object.keys(at).length>=20&&again>0);}
}));
test('a release never repeats a post while one that fits is still unread',()=>using(()=>{for(let i=0;i<20;i++){const s=career({i});let old=false;for(let n=0;n<30;n++){s.month+=3;const x=D.feedSays(s,[['social','show']],{venue:'the Velvet Room'});if(!x)continue;const seen=s.dialogue.lines.filter(l=>l.id===x.id).length>1;if(old)assert.equal(seen,true);old||=seen;}}}));
test('"Global / Other" is never a city anybody names',()=>using(()=>{
  assert.ok(SCENES.some(x=>x.includes('/')));for(const scene of SCENES){const s=career({scene}),c=D.names(s,{}).city;assert.equal(c,scene.includes('/')?undefined:scene);}
  for(const k of ['interview','rivalry','friends','fans','social'])for(const sit of D.KINDS[k].situations)for(let i=0;i<30;i++){const s=career({scene:'Global / Other',i}),x=D.pick(s,k,sit,{speaker:{interview:'ray',rivalry:'saint',friends:'young-kade'}[k]??null,venue:'the Velvet Room'});if(x)assert.doesNotMatch(D.render(x),/Global|Other/);}
}));
test('a line that opens with the new sound starts with a capital',()=>using(()=>{assert.equal(D.render({id:'RC2-CR0024',vars:{direction:'boom bap',stage:'nova'}}),'Boom bap? From nova? All right. I\'ll hear it out.');assert.match(D.render({id:'RC2-FN0010',vars:{direction:'trap',stage:'Nova'}}),/to try trap, /);}));
test('every line, every era, every hometown: nothing blank, true to its year, clean when asked',()=>using(()=>{
  const heard=new Set(),homes=['Chicago','New York','Los Angeles','Houston','Atlanta','Detroit','Global / Other'];
  for(const clean of [false,true]){D.setClean(clean);for(const year of [1984,1996,2004,2014,2024,2036])for(const scene of homes)for(const kind of D.FEED)for(const sit of D.KINDS[kind].situations)for(let i=0;i<20;i++){
    const s=career({year,scene,i,fans:i%2?5e3:2e5,month:46});s.albums=[{title:'The LP',critic:80,tracks:9}];s.merch={sold:9};s.artistry={...s.artistry,influence:[1,2,3].map(()=>({from:'player',to:'nyx'}))};s.arc.history.push({month:45,kind:'resurgence',text:'',away:30});Object.assign(s.albums[0],{cohesion:{score:80},marks:{sequencing:95}});s.songs.at(-1).dna=DNA({emotional:80,lyrical:80});s.arc.bet={month:45,genre:'trap',label:'Trap',status:'open',results:[]};s.songs.unshift(...[11,12,13].map(n=>song(n,3,{musicReception:{genre:'boom-bap'}})));s.live={last:{month:46,where:'the Underground',venue:'underground',people:i%3?200:60,crowd:80,grade:'A'}};
    const x=D.feedSays(s,[[kind,sit]],{song:s.songs.at(-1),venue:'the Underground'});if(!x)continue;const e=live.find(q=>q.id===x.id),t=D.render(x);heard.add(short(x));assert.ok(!(clean&&e.explicit));assert.ok(V.fits(s,e.text));assert.ok(year+3>=e.eraFrom&&(e.eraTo==null||year+3<=e.eraTo),x.id);if(e.regions?.length)assert.notEqual(scene,'Global / Other');assert.doesNotMatch(t,/[{}]|undefined|null| {2}/,t);assert.match(t,/^["A-Z]/,t);assert.match(t,/[.?!]$/);}}
  assert.deepEqual(ours.map(short).filter(k=>!heard.has(k)),[]);
}));
test('an older save with no list of what it heard still loads, and the game\'s dice stay put',()=>using(()=>{const run=()=>{const s=career();s.dialogue={version:1,used:{'RC2-CR0005':39},lines:[],nextId:3};const real=Math.random;Math.random=()=>{throw new Error('dice');};try{for(let n=0;n<12;n++){s.month+=3;const x=song(20+n,s.month);s.songs.push(x);D.onReleased(s,x);D.onShow(s,{grade:'A',venue:'the Underground'});}return s.dialogue.lines.map(l=>l.id);}finally{Math.random=real;}};const a=run();assert.ok(a.length>12);assert.deepEqual(a,run());}));
test('a sad song, not just any song, is played after the service',()=>{
  const s=career(),x=s.songs.at(-1),set=(d,concept,tone,type='lyrical')=>Object.assign(x,{type,dna:DNA(d),lyricDraft:{concept,tone,sections:[]}});
  set({emotional:60},'success','confident');for(const k of ['CR0002','CR0003','CR0007'])assert.equal(holds(s,k),false,k);
  set({emotional:60},'family','reflective');assert.equal(holds(s,'CR0002'),true);assert.equal(holds(s,'CR0007'),false,'the words aren\'t strong');x.dna.attributes.lyrical=80;assert.equal(holds(s,'CR0007'),true);
  set({emotional:60},'family','defiant');assert.equal(holds(s,'CR0002'),false);set({emotional:75},'success','confident');assert.equal(holds(s,'CR0003'),true);
  set({},'celebration','celebratory');assert.equal(holds(s,'CR0051'),true);set({},'survival','hopeful');assert.equal(holds(s,'CR0051'),false);set({},'celebration','melancholy');assert.equal(holds(s,'CR0051'),false);set({energy:40},'celebration','celebratory');assert.equal(holds(s,'CR0051'),false);
  delete x.dna;x.lyricDraft=null;for(const k of ['CR0002','CR0007','CR0051'])assert.equal(typeof holds(s,k),'boolean','an older song');
});
test('"same drums, same mood" needs records that sound alike, not only a lot of them',()=>{
  const s=career(),mk=(id,o)=>song(id,20+id,{dna:DNA({}),musicReception:{genre:'trap'},beat:{producer:'tez'},...o});s.songs=[1,2,3,4,5].map(i=>mk(i));assert.equal(holds(s,'CR0015'),true);
  s.songs.push(mk(6,{type:'experimental',direction:'x',musicReception:{genre:'boom-bap'},beat:{producer:'metro'},dna:DNA({emotional:95,energy:20,hook:20})}));assert.equal(holds(s,'CR0015'),false);s.songs=s.songs.slice(0,2);assert.equal(holds(s,'CR0015'),false,'two songs are not a habit');
});
test('people in the room and noise in the room are different numbers',()=>{
  const s=career(),n=s.live={last:{month:s.month,where:'the Majestic Theater',venue:'majestic',people:2500,crowd:40}},ok=k=>holds(s,k,{venue:'the Majestic Theater'});
  assert.equal(ok('FN0013'),false);n.last.people=1200;assert.equal(ok('FN0013'),true);assert.equal(ok('CR0041'),false);n.last.crowd=70;assert.equal(ok('CR0041'),true);
  delete n.last.people;assert.equal(ok('FN0013'),false,'an older save doesn\'t say how many came');assert.equal(ok('SO0011'),false);
});
test('"told you all" needs two years away, by either measure',()=>{
  const s=career({month:80}),h={month:79,kind:'resurgence',text:'',away:23};s.arc.history.push(h);s.songs=[song(1,70),song(2,79)];assert.equal(holds(s,'FN0015'),false);h.away=24;assert.equal(holds(s,'FN0015'),true);
  delete h.away;h.text='After 4 years out of the conversation, you\'re back in it.';assert.equal(holds(s,'FN0015'),true,'an older save says it in words');h.text='After 2 years out of the conversation, you\'re back in it.';assert.equal(holds(s,'FN0015'),false);s.songs[0].releasedMonth=50;assert.equal(holds(s,'FN0015'),true,'nothing out for two years');
});
test('coming back is said once, beside the ordinary post, and a rediscovered record counts',()=>using(()=>{
  const s=career();s.arc.history.push({month:s.month,kind:'resurgence',text:'',away:30});const x=s.songs.at(-1);D.onReleased(s,x);let l=s.dialogue.lines.filter(q=>D.FEED.includes(q.kind));assert.deepEqual(l.map(q=>q.situation==='comeback').sort(),[false,true]);s.month++;D.onReleased(s,x);l=s.dialogue.lines.filter(q=>q.situation==='comeback');assert.equal(l.length,1);
  const old=career();old.songs.forEach(q=>{q.releasedMonth=5;});old.arc.history.push({month:old.month,kind:'resurgence',text:'',away:30});D.monthly(old);assert.equal(D.lines(old,'feed').filter(q=>q.situation==='comeback').length,1);
}));
test('a record\'s birthday is remembered even in the month of a new release',()=>using(()=>{const s=career({month:120});s.songs=[song(1,0,{critic:90}),song(2,120)];D.onReleased(s,s.songs[1]);D.monthly(s);assert.ok(s.dialogue.lines.some(l=>l.situation==='anniversary'&&l.vars.song===undefined||l.situation==='anniversary'&&l.vars.song==='"Song 1"'));}));
test('years read right: never "one years", never "1 years ago"',()=>{
  for(let m=0;m<=600;m++){const s=career({month:m}),y=D.names(s,{}).years,a=M.ago(m);if(m<24)assert.equal(y,undefined);else assert.match(`${y} years`,/^(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d\d) years$/);assert.match(a,/^(a few months back|last year|(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d\d) years ago)$/);}
  assert.equal(using(()=>D.render({id:'RC2-FN0015',vars:{years:'two'}})),'Told you all. Two years I\'ve been telling you all.');
});
test('what fans say before 1990 is word on the street, and it can be read',()=>using(()=>{const s=career({year:1985,month:20});D.onReleased(s,s.songs.at(-1));s.month+=3;const said=F.items(s).filter(i=>i.id.startsWith('said:'));assert.equal(said.length,1);assert.equal(said[0].author.name,'Word on the street');}));
