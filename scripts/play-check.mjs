// What playing it turned up, in a real browser: Back while you play, a reload in the booth, leaving a show, and the phone layouts (docs/career-flow.md).
//   node scripts/play-check.mjs
import {createRequire} from 'module';import {spawn} from 'child_process';import {fileURLToPath} from 'url';import path from 'path';
const {chromium}=createRequire(import.meta.url)('playwright'),root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),port=process.env.PORT??'3294',base=`http://localhost:${port}/`;
const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:port},stdio:'ignore'});for(let k=0;k<50;k++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
const browser=await chromium.launch();let bad=0;const errors=[];
const check=(name,ok,detail='')=>{if(!ok)bad++;console.log(`${ok?'ok  ':'FAIL'} ${name}${detail!==''?` · ${String(detail).slice(0,300)}`:''}`);};
// A career on a screen of this size, open at home. setup changes the save first (it gets the state and an importer).
let say=true;
async function career(size,setup='',touch=false){
  const ctx=await browser.newContext({viewport:size,hasTouch:touch,isMobile:touch}),p=await ctx.newPage();p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.stack));p.on('dialog',d=>say?d.accept():d.dismiss());await p.goto(base);await p.waitForSelector('#menu-list .menu-item');
  await p.evaluate(async setup=>{const S=await import('./storage.js'),C=await import('./career.js'),M=await import('./model.js'),R=await import('./rivals.js'),L=await import('./labels.js');
    const b=M.applyPreset(M.freshBuild(),'mic');b.name='Test';b.startYear=2004;const id=S.saveArtist(b,null),s=C.startCareer(b,{artistId:id});R.ensure(s);L.ensure(s);s.guide=null;
    await (new Function('s','imp',`return (async()=>{${setup}})()`))(s,f=>import(new URL(f,location.href)));await S.restore(s);},setup);
  await p.goto(base);await p.click('.menu-item:has-text("Continue")');const ready=()=>window.raplabGame?.scene.getScenes(true).length>0||!document.querySelector('#booth').hidden,ask='#report[open] .cta';
  // Now and then something happens before a show, and it waits for an answer.
  await p.waitForFunction(ask=>window.raplabGame?.scene.getScenes(true).length>0||!document.querySelector('#booth').hidden||document.querySelector(ask),ask);if(!await p.evaluate(ready)){await p.click(ask);await p.waitForFunction(ready);}
  await p.waitForTimeout(1200);return p;}
const visible=(p,s)=>p.locator(s).first().isVisible(),screen=p=>p.evaluate(()=>document.body.dataset.screen),box=(p,s)=>p.locator(s).first().boundingBox();
const quiet=async p=>{for(let i=0;i<6;i++){const b=p.locator('#talk button,#call button:has-text("Later"),#call button:has-text("Let it ring"),#flow[open] .flow-home').first();if(!await b.isVisible().catch(()=>false))break;await b.click().catch(()=>{});await p.waitForTimeout(400);}};
const hub=async(p,cat,word)=>{await quiet(p);await p.click(`.cat-item[data-cat=${cat}]`);await p.click(`.hub-item:has-text("${word}")`);await p.waitForSelector('#panel:not([hidden])');};
const SONG="s.songs.push({id:s.nextSong??1,title:'Loop',type:'lyrical',status:'written',pen:.6,month:0});s.nextSong=(s.nextSong??1)+1;const T=await imp('./takes.js');T.startSession(s,s.songs[0].id,{beat:'house',room:'home'});";
const desktop=async()=>{
  const p=await career({width:1280,height:720});await hub(p,'career','Contracts');
  await p.goBack();await p.waitForTimeout(300);check('Back closes the panel and stays in the game',!await visible(p,'#panel')&&await screen(p)==='play');
  await p.goBack();await p.waitForTimeout(600);check('Back again goes to the menu',await screen(p)==='menu',await screen(p));
  await p.click('.menu-item:has-text("Continue")');await p.waitForTimeout(1500);check('and Continue comes back',await screen(p)==='play');
  const end=await box(p,'#hud-end');check('End week is on the screen',end.x+end.width<=1280,JSON.stringify(end));
  await p.evaluate(()=>{const n=document.querySelector('#hud-needs');n.hidden=false;n.innerHTML='<i></i><span>Needs you</span><b>3</b>';});const e2=await box(p,'#hud-end');check('and still is when something needs you',e2.x+e2.width<=1280&&(await box(p,'#hud-name')).width>40,JSON.stringify(e2));
  await p.context().close();
};
const show=async()=>{
  const p=await career({width:1280,height:720},"const C=await imp('./career.js');C.startShow(s);");await p.waitForSelector('#leave-show:not([hidden])');await p.waitForTimeout(1500);
  say=false;await p.click('#leave-show');await p.waitForTimeout(400);check('leaving a show asks first',await visible(p,'#leave-show'));
  await p.goBack();await p.waitForTimeout(400);check('Back during a show asks too, and No keeps you there',await visible(p,'#leave-show')&&await screen(p)==='play');
  say=true;await p.context().close();
};
const booth=async()=>{
  const p=await career({width:844,height:390},SONG,true);await p.waitForSelector('#booth:not([hidden])');check('a reload in the middle of a session goes back to the booth',true);
  const kept=()=>p.evaluate(async()=>{const S=await import('./storage.js');const c=Object.values(S.careers)[0];return JSON.stringify([c.pendingTake?.sections,c.energy,c.cash]);}),was=await kept();
  await p.locator('#bo-panel button:has-text("Practice")').tap();await p.waitForSelector('.bo-stop');await p.locator('.bo-stop').tap();await p.waitForSelector('.bo-stop',{state:'detached'});
  check('practice stops when you say so and costs nothing',await kept()===was);
  await p.locator('#bo-panel .cta').first().tap();await p.waitForSelector('#booth.rec');const lane=await box(p,'#bo-lane');
  check('sideways, the lane is wide and all on the screen',lane.width>700&&lane.height>=120&&lane.y+lane.height<=390,JSON.stringify(lane));check('the other sections step aside during a take',!await visible(p,'#bo-sections'));
  await p.goBack();await p.waitForSelector('.bo-stop',{state:'detached'});check('Back stops a take and stays in the booth',await visible(p,'#booth'));
  await p.context().close();
};
const phone=async()=>{
  const p=await career({width:844,height:390},'',true);await hub(p,'career','Contracts');check('sideways, an open panel gets the bars\' room',!await visible(p,'#hotbar')&&(await box(p,'#panel')).height>280,JSON.stringify(await box(p,'#panel')));await p.context().close();
  const q=await career({width:390,height:844},'',true);await quiet(q);await q.tap('.cat-item[data-cat=city]');await q.waitForTimeout(400);if(await visible(q,'.hub-item'))await q.locator('.hub-item').first().tap();await q.waitForSelector('#panel .pin');
  const over=await q.$$eval('#panel .pin',a=>{const r=a.map(x=>x.getBoundingClientRect());return r.filter((x,i)=>r.some((y,j)=>j>i&&x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom-1&&y.top<x.bottom-1)).length;});check('upright, no place in the city covers another',over===0,over);await q.context().close();
};
const stage=async()=>{
  const p=await career({width:390,height:760},"const C=await imp('./career.js');C.startShow(s);",true),sc=f=>p.evaluate(f),until=s=>p.waitForFunction(s=>raplabGame.scene.getScenes(true)[0]?.state===s,s,{timeout:20000});
  await until('ready');const c=await box(p,'#game canvas');check('upright, the stage fills the screen',c.width>385&&c.height>750,JSON.stringify(c));
  await p.waitForTimeout(400);await p.touchscreen.tap(195,600);await until('playing');
  const size=()=>sc(()=>{const s=raplabGame.scene.getScenes(true)[0];return {up:s.L.up,w:s.scale.gameSize.width,n:s.round.notes.length,state:s.state,at:s.songTime()};}),a=await size();
  await p.setViewportSize({width:760,height:390});await p.waitForTimeout(700);const b=await size();check('turning the phone mid-song keeps the song going, sideways',a.up&&!b.up&&b.w===1672&&b.state==='playing'&&b.at>a.at&&b.n===a.n,JSON.stringify([a,b]));
  await p.setViewportSize({width:390,height:760});await p.waitForTimeout(700);const d=await size();check('and turning it back',d.up&&d.state==='playing'&&d.at>b.at,JSON.stringify(d));
  await p.tap('#leave-show');await p.waitForFunction(()=>raplabGame.scene.isActive('home'));await p.waitForTimeout(800);check('home gets its own shape back',await sc(()=>raplabGame.scale.gameSize.width)===1672);await p.context().close();
};
const creator=async()=>{
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.stack));await p.goto(base+'#new');await p.waitForSelector('#create-next');
  check('the steps are counted as the bar shows them',/STEP 1 OF 5/.test(await p.innerText('#create-panel')));
  await p.evaluate(()=>{document.querySelector('#create').scrollTop=9999;});await p.tap('#create-next');await p.waitForTimeout(300);check('a new step starts at its top',await p.evaluate(()=>document.querySelector('#create').scrollTop)===0);await ctx.close();
};
try{await Promise.all([desktop(),booth()]);await Promise.all([phone(),creator()]);await Promise.all([show(),stage()]);}catch(e){bad++;console.log('FAIL',e.message.split('\n').slice(0,4).join(' '));}
check('no page errors',!errors.length,errors.slice(0,2).join('\n'));await browser.close();server.kill();process.exit(bad?1:0);
