// Saves in a real browser: moving old careers over, two tabs, a full disk, no database, backups (docs/saves.md).
//   node scripts/saves-check.mjs
import {createRequire} from 'module';import {spawn} from 'child_process';import {fileURLToPath} from 'url';import path from 'path';import fs from 'fs';import os from 'os';
const {chromium}=createRequire(import.meta.url)('playwright'),root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),port=process.env.PORT??'3293',base=`http://localhost:${port}/`,out=process.env.SHOTS;
const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:port},stdio:'ignore'});for(let k=0;k<50;k++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
const browser=await chromium.launch();let bad=0;const errors=[];
const check=(name,ok,detail='')=>{if(!ok)bad++;console.log(`${ok?'ok  ':'FAIL'} ${name}${detail!==''?` · ${String(detail).slice(0,300)}`:''}`);};
const tab=async ctx=>{const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.stack));p.on('dialog',d=>d.accept());await p.goto(base);await p.waitForSelector('#menu-list .menu-item');return p;};
// Plays a career with the game's own rules and leaves it in local storage the way older versions did.
const old=async(p,weeks=60,id='old-career')=>p.evaluate(async([weeks,id])=>{
  const C=await import('./career.js'),W=await import('./world.js'),B=await import('./beats.js'),{freshBuild}=await import('./model.js');const b=freshBuild();b.name='Nova Kane';const s=C.startCareer(b,{startYear:2022,artistId:id}),r=B.seeded('old');
  for(let w=0;w<weeks;w++){s.cash=1e6;try{s.energy=100;const x=C.write(s,'lyrical',r);s.energy=100;C.record(s,x.id,r);s.energy=100;C.release(s,x.id,r);}catch{}W.endWeek(s,r);}
  s.updatedAt=1000;const text=JSON.stringify(s);localStorage.setItem('raplab-careers-v1',JSON.stringify({[id]:s,broken:{version:1}}));return text;},[weeks,id]);
const live=(p,id='old-career')=>p.evaluate(async id=>{const S=await import('./storage.js');return JSON.stringify(S.careers[id]);},id);
const local=p=>p.evaluate(()=>localStorage.getItem('raplab-careers-v1'));
const stored=(p,id='old-career')=>p.evaluate(async id=>{const {openDb}=await import('./save-db.js'),d=await openDb();const x=await d.data(id);d.close();return x??null;},id);
try{
  let ctx=await browser.newContext({acceptDownloads:true}),p=await tab(ctx);const text=await old(p);
  await p.reload();await p.waitForSelector('#menu-list .menu-item');
  check('an old career moves over, exactly as it was',await live(p)===text);check('the old copy stays until the new one has proved itself',!!JSON.parse(await local(p))['old-career']);
  const small=await stored(p);check('it takes far less room',small.length<text.length*.5,`${text.length} → ${small.length}`);
  await p.reload();await p.waitForSelector('#menu-list .menu-item');const left=JSON.parse(await local(p)??'{}');check('on the next visit the old copy goes, and what couldn\'t be read stays',!left['old-career']&&!!left.broken&&await live(p)===text);
  // Backups
  await p.click('.menu-item:has-text("Load career")');await p.waitForSelector('#careers[open]');if(out){await p.click('#careers summary');await p.screenshot({path:`${out}/saves.png`});}
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#careers button:has-text("Back up")')]);const file=path.join(os.tmpdir(),`rl-${process.pid}.json`);await dl.saveAs(file);check('a backup downloads',/^rap-lab-nova-kane-.*\.json$/.test(dl.suggestedFilename()),dl.suggestedFilename());
  await p.click('#careers button:has-text("Delete")');await p.waitForSelector('#careers .muted:has-text("No careers here yet")');check('deleting removes it from the disk',await stored(p)===null);
  await p.setInputFiles('#backup-file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(fs.readFileSync(file,'utf8').replace('Nova Kane\\"','Nova Kano\\"'))});await p.waitForTimeout(400);check('a damaged backup is refused',/damaged/.test(await p.textContent('#toast'))&&await live(p)===undefined,await p.textContent('#toast'));
  await p.setInputFiles('#backup-file',file);await p.waitForSelector('#careers .career-row');const back=JSON.parse(await live(p)),was=JSON.parse(text);check('the backup brings back every song',JSON.stringify(back.songs)===JSON.stringify(was.songs));fs.rmSync(file);
  await p.reload();await p.waitForSelector('#menu-list .menu-item');check('and it is still there after a reload',JSON.stringify(JSON.parse(await live(p)).songs)===JSON.stringify(was.songs));
  // Two tabs
  const q=await tab(ctx);const buy=t=>t.evaluate(async()=>{const S=await import('./storage.js'),P=await import('./production.js'),s=S.careers['old-career'];try{await S.withProductionLock(s,persist=>P.atomic(s,c=>{c.cash-=100;},{persist}));return 'ok';}catch(e){return e.message;}});
  const cash=JSON.parse(await live(p)).cash;check('a change in one tab commits',await buy(p)==='ok');const stale=await buy(q);check('the other tab can\'t undo it',/another tab/.test(stale),stale);
  check('nor can its ordinary save',await q.evaluate(async()=>{const S=await import('./storage.js');return S.touch(S.careers['old-career']);})===false);
  await q.reload();await q.waitForSelector('#menu-list .menu-item');check('after a reload it has the change',JSON.parse(await live(q)).cash===cash-100);
  // A disk that refuses
  const full=await q.evaluate(async()=>{const S=await import('./storage.js'),P=await import('./production.js'),s=S.careers['old-career'],put=IDBObjectStore.prototype.put,before=JSON.stringify(s);let told='';S.onSaveProblem(m=>{told=m;});
    IDBObjectStore.prototype.put=function(){throw new DOMException('Full','QuotaExceededError');};let why='';try{await S.withProductionLock(s,persist=>P.atomic(s,c=>{c.cash-=100;},{persist}));}catch(e){why=e.message;}const same=JSON.stringify(s)===before;S.touch(s);await S.settled();IDBObjectStore.prototype.put=put;S.touch(s);const ok=await S.settled();return {why,same,told,ok};});
  check('a refused purchase changes nothing',full.same&&/not committed/.test(full.why),full.why);check('a refused save says so, and suggests a backup',/out of space.*backup/.test(full.told),full.told);check('and saving works again once there is room',full.ok);
  // A save made right before leaving the page
  await q.evaluate(async()=>{const S=await import('./storage.js'),s=S.careers['old-career'];s.cash=4321;S.touch(s);location.reload();}).catch(()=>{});await q.waitForTimeout(500);await q.waitForSelector('#menu-list .menu-item');check('a save made just before leaving is kept',JSON.parse(await live(q)).cash===4321);
  await ctx.close();
  // No database at all
  ctx=await browser.newContext();await ctx.addInitScript(()=>{Object.defineProperty(globalThis,'indexedDB',{value:undefined});});p=await tab(ctx);const t2=await old(p,30);await p.reload();await p.waitForSelector('#menu-list .menu-item');
  check('without a database, old careers still load',await live(p)===t2);check('and buying still works',await buy(p)==='ok');const packed=await local(p);check('in the compact form',JSON.parse(packed)['old-career'].packed===3&&packed.length<t2.length*.6,`${t2.length} → ${packed.length}`);
  await ctx.close();
  // A career far longer than local storage could ever hold
  ctx=await browser.newContext();p=await tab(ctx);const huge=await p.evaluate(async()=>{const S=await import('./storage.js'),C=await import('./career.js'),W=await import('./world.js'),B=await import('./beats.js'),{freshBuild}=await import('./model.js');const b=freshBuild();b.name='Forever';const s=C.startCareer(b,{startYear:1990,artistId:'huge'}),r=B.seeded('huge');
    for(let w=0;w<60;w++){s.cash=1e6;try{s.energy=100;const x=C.write(s,'lyrical',r);s.energy=100;C.record(s,x.id,r);s.energy=100;C.release(s,x.id,r);}catch{}W.endWeek(s,r);}
    const seed=s.songs.slice();while(s.songs.length<3000){const x=structuredClone(seed[s.songs.length%seed.length]);x.id=s.nextSongId++;x.title+=' '+x.id;s.songs.push(x);}
    const t=performance.now();S.touch(s);const ok=await S.settled();return {ok,ms:Math.round(performance.now()-t),n:s.songs.length,plain:JSON.stringify(s).length,text:JSON.stringify(s.songs)};});
  const t0=Date.now();await p.reload();await p.waitForSelector('#menu-list .menu-item');const ms=Date.now()-t0,h=JSON.parse(await live(p,'huge'));check('3,000 songs save and load whole',huge.ok&&JSON.stringify(h.songs)===huge.text,`${(huge.plain/1e6).toFixed(1)} MB → ${((await stored(p,'huge')).length/1e6).toFixed(1)} MB · saved in ${huge.ms} ms · page ready in ${ms} ms`);
}catch(e){bad++;console.log('FAIL',e.message.split('\n').slice(0,3).join(' '));}
check('no page errors',!errors.length,errors.slice(0,2).join('\n'));await browser.close();server.kill();process.exit(bad?1:0);
