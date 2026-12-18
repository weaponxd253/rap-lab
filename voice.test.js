import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as G from './guide.js';
import * as R from './rivals.js';
import * as I from './interview.js';
import * as E from './era.js';
import * as V from './voice.js';

const career=(era='2020s',scene='New York',month=0)=>{const b=freshBuild();b.era=era;b.scene=scene;b.name='Nova Kane';return Object.assign(C.startCareer(b),{month});};
const at=(year,scene)=>{const s=career('1980s',scene);s.month=(year-s.startYear)*12;return s;};
const VARS={song:'Night Shift',grade:'A',rival:'Crash',label:'Sterling',outlet:'The Corner'};
const SPEAKERS=['tez','young-kade','saint','crash','bishop','nyx','julian-hale','theo-banks','victor-sterling','ray','tasha',null];

test('no line uses a word before its year, and every event has something to say in every year',()=>{
  for(let y=1984;y<=2040;y+=2)for(const id of Object.keys(V.EVENTS))for(const sp of SPEAKERS){
    const s=at(y,'London'),text=V.line(s,id,{speaker:sp,vars:VARS});
    assert.ok(text,`${id} by ${sp} in ${y} is empty`);
    assert.deepEqual(V.anachronisms(text,y),[],`${id} by ${sp} in ${y}: ${text}`);
    assert.ok(!/\{\w+\}/.test(text),`${id} left a blank: ${text}`);
  }
  assert.ok(!V.fits(at(1984),'That clip went viral.'));assert.ok(V.fits(at(2026),'That clip went viral.'));
  assert.ok(!V.fits(at(2009),'Every playlist wants it.'));assert.ok(!V.fits(at(1997),'Text me back.'));assert.ok(V.fits(at(2003),'Text me back.'));
});
test('the same opportunity sounds like its year',()=>{
  const lines=[1985,1995,2005,2015,2026,2036].map(y=>V.line(at(y),'breakout_producer',{vars:VARS}));
  assert.equal(new Set(lines).size,6,lines.join(' | '));
  assert.notEqual(V.line(career('1980s'),'breakout_producer',{speaker:'tez',vars:VARS}),V.line(career('2020s'),'breakout_producer',{speaker:'tez',vars:VARS}));
  const h84=V.line(at(1985),'breakout_headline',{vars:VARS}),h26=V.line(at(2026),'breakout_headline',{vars:VARS});
  assert.notEqual(h84,h26);assert.ok(V.fits(at(1985),h84));
  for(const b of V.BANDS)assert.ok(V.LEXICON[b].words.length>=7,b);
});
test('important events have at least three variations for every era or every voice',()=>{
  for(const [id,ev] of Object.entries(V.EVENTS).filter(([,e])=>e.important)){
    if(ev.variations)for(const b of V.BANDS)assert.ok((ev.variations[b]??[]).length>=3,`${id} ${b}`);
    if(ev.by)for(const [style,lines] of Object.entries(ev.by))assert.ok(lines.length>=3,`${id} ${style}`);
  }
});
test('every character speaks in their own voice',()=>{
  const s=career();
  const said=['saint','crash','bishop','young-kade','nyx','julian-hale'].map(sp=>V.line(s,'peer_song_bad',{speaker:sp,vars:VARS}));
  assert.equal(new Set(said).size,said.length,said.join(' | '));
  assert.ok(V.EVENTS.peer_song_bad.by.purist.some(l=>said[0].includes(V.fill(l,VARS).slice(0,20))),'Saint speaks as a purist');
  // Low directness softens bad news; profiles are complete for everyone who talks.
  const rico=V.line(s,'peer_song_bad',{speaker:'rico-v',vars:VARS});assert.ok(rico.startsWith('Lowkey, '),rico);
  const ids=[...R.ROSTER.map(r=>r.id),...Object.keys(I.HOSTS),...Object.values(V.LABEL_EXECS),'tez','theo-banks','julian-hale','andrea-wells','ken','otis','metro'];
  const fields=['formality','vocabulary' in V.PROFILES.tez?'vocabulary':'style','home','gen','humor','directness','profanity','confidence','expressiveness','professionalism','adaptability','role'];
  for(const id of ids){const p=V.PROFILES[id];assert.ok(p,`${id} has a profile`);for(const f of fields)assert.ok(p[f]!==undefined,`${id}.${f}`);}
});
test('generations: an old head and a newcomer in the same year use different words',()=>{
  const s=career('2020s');
  assert.ok(V.voiceYear(s,'ray')<2010,'Ray Booker still talks like he came up');
  assert.equal(V.voiceYear(s,'tasha'),2026);
  assert.equal(V.band(V.voiceYear(s,'tasha')),'2020s');
  const old=V.line(s,'producer_impressed',{speaker:'ray'}),young=V.line(s,'producer_impressed',{speaker:'tasha'});
  assert.notEqual(old,young);
  const early=career('1980s');assert.equal(V.band(V.voiceYear(early,'ray')),'1980s','nobody talks before the 1980s');
});
test('where you\'re from shows up now and then, from a speaker who isn\'t formal',()=>{
  const lon=career('2020s','London'),said=[];
  for(let i=0;i<30;i++)said.push(V.line(lon,'peer_song_good',{speaker:'young-kade',vars:VARS,salt:String(i)}));
  assert.ok(said.some(t=>/\b(bruv|fam|ends|hard|sick)\b/.test(t)),said.join(' | '));
  const formal=[];for(let i=0;i<20;i++)formal.push(V.line(lon,'peer_song_good',{speaker:'victor-sterling',vars:VARS,salt:String(i)}));
  assert.ok(!formal.some(t=>/\b(bruv|ends)\b/.test(t)));
});
test('picks are seeded and say() doesn\'t repeat itself',()=>{
  const s=career();
  assert.equal(V.line(s,'breakout_producer',{speaker:'tez',vars:VARS}),V.line(s,'breakout_producer',{speaker:'tez',vars:VARS}));
  const said=[0,1,2].map(()=>V.say(s,'breakout_producer',{speaker:'tez',vars:VARS}));
  assert.equal(new Set(said).size,3,said.join(' | '));
});
test('the interface\'s words follow the technology, not the decade',()=>{
  assert.equal(V.term(at(1985),'Plays'),'Record and tape sales');assert.equal(V.term(at(2005),'Plays'),'CD and digital sales');
  assert.equal(V.term(at(2010),'Plays'),'CD and digital sales','streaming arrives in 2011');
  assert.equal(V.term(at(2026),'Plays'),'Streams');assert.equal(V.term(at(2026),'charts'),'Heat Check');
  assert.equal(V.term(at(1999),'feedback'),'Forum talk');assert.equal(V.term(at(2036),'promotion'),'Activations');
  const old=career('1980s');old.month=1;const q=I.QUESTIONS.find(x=>x.id==='promo');
  old.songs.push({status:'released',title:'X',releasedMonth:0});assert.match(q.ask(old),/buy "X"/);
});
test('each era asks about its own debates, one per show',()=>{
  for(const [era,id] of [['1980s','era-crew'],['1990s','era-radio'],['2000s','era-mixtapes'],['2010s','era-labels'],['2020s','era-numbers'],['future','era-synthetic']]){
    let found=false;
    for(let i=0;i<20&&!found;i++){const s=career(era);s.fans=500;const p=I.startInterview(s,'corner',()=>((i*7+3)%10)/10);
      assert.ok(p.questions.filter(q=>q.startsWith('era-')).length<=1);found=p.questions.some(q=>q.startsWith('era-'));
      for(const q of p.questions.filter(q=>q.startsWith('era-'))){const x=I.QUESTIONS.find(z=>z.id===q);assert.ok(E.year(s)>=x.years[0]&&E.year(s)<=x.years[1],`${q} in ${E.year(s)}`);}}
    assert.ok(found,`${era} asks an era question`);
  }
});
// Careers that start in each era: everything said to you or about you fits the year it was said.
function autoplay(state,random,months){
  while(state.month<months&&!state.ended){
    while(state.actionsLeft>0){
      const rec=state.songs.find(s=>s.status==='recorded'),wr=state.songs.find(s=>s.status==='written');
      if(state.energy<35&&!C.blocked(state,'rest'))C.rest(state);
      else if(!state.stats.shows||state.month%2===0&&!C.blocked(state,'perform')&&!state.playedThisMonth){state.playedThisMonth=true;C.startShow(state);C.finishShow(state,C.simulatedFreestyle(state.build,.85),random);}
      else if(rec&&!C.blocked(state,'release',rec.id))C.release(state,rec.id,random);
      else if(wr&&!C.blocked(state,'record',wr.id))C.record(state,wr.id,random);
      else if(!wr&&!C.blocked(state,'write'))C.write(state,['commercial','lyrical'][state.songs.length%2],random);
      else break;
      G.advance(state);
    }
    state.playedThisMonth=false;C.endMonth(state);G.advance(state);
  }
}
test('nothing anyone says in a career uses a word before its year',()=>{
  let seed=7;const random=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
  for(const era of ['1980s','1990s','2000s']){
    const s=career(era);for(const id of ['hitmaking','flow','delivery','stage','creativity','lyricism'])s.build.picks[id]=1;
    R.ensure(s);autoplay(s,random,72);
    const yearOf=m=>s.startYear+Math.floor(m/12);
    const said=[...(s.messages??[]),...s.rivals.messages,...(s.labels?.messages??[]),...(s.indie?.messages??[]),...s.rivals.news];
    for(const m of said)assert.deepEqual(V.anachronisms(m.text,yearOf(m.month)),[],`${era} ${yearOf(m.month)}: ${m.text}`);
    for(const song of s.songs.filter(x=>x.reactions)){
      const y=yearOf(song.releasedMonth);
      for(const t of [song.reactions.review.text,...song.reactions.feed.map(f=>f.text),...song.reactions.voices.map(v=>v.text)])assert.deepEqual(V.anachronisms(t,y),[],`${era} ${y}: ${t}`);
    }
    assert.ok(s.songs.filter(x=>x.reactions).length>3,`${era} released songs`);
  }
});
