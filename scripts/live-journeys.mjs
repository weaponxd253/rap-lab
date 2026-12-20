// Live journeys (docs/career-mode.md, section 18L): the eight live careers, played in the browser on a real save.
//   npm run live-journeys                 all eight, at desktop size
//   J=4 MOBILE=1 npm run live-journeys    one journey, on a 390px phone
//   SHOTS=/some/dir                       save screenshots there
// Each journey starts a career through the creation screens, plays it with the game's own modules
// (scripts/live-scenarios.mjs, the same calls the screens make), saves it, reloads, and checks the screens:
// the venue, the ticket office, the Career tab's live career and the live badges. Starts its own server on PORT (default 3198).
import {createRequire} from 'module';import {spawn} from 'child_process';import {fileURLToPath} from 'url';import path from 'path';import fs from 'fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),port=process.env.PORT??'3198',base=`http://localhost:${port}/`;
const mobile=process.env.MOBILE==='1',only=process.env.J;
const out=process.env.SHOTS?path.resolve(process.env.SHOTS)+'/':null;if(out)fs.mkdirSync(out,{recursive:true});
const p=m=>mobile?'m-'+m:m;
const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:port},stdio:'ignore'});
for(let k=0;k<50;k++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
const browser=await chromium.launch();
const errors=[],results=[];let page,ctx;
async function fresh(){if(ctx)await ctx.close();ctx=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' < ')));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));page.on('dialog',d=>d.accept());}
const shot=async name=>{if(out)await page.screenshot({path:out+p(name)});};
const check=(name,ok,detail='')=>{results.push({name,ok:!!ok,detail});console.log(`${ok?'ok  ':'FAIL'} ${name}${detail?` · ${String(detail).slice(0,600)}`:''}`);};
const text=async sel=>(await page.innerText(sel)).replace(/\n+/g,' / ');
const KEY='raplab-careers-v1';
async function newCareer(){
  await fresh();await page.goto(base+'#new');await page.waitForTimeout(400);
  await page.click('#create-next');await page.fill('#stage-name','Nova Kane');await page.click('.era-card[data-era="1990s"]');await page.click('#create-next');await page.click('.preset-card:has-text("Crowd Commander")');
  for(let k=0;k<3;k++){await page.click('#create-next');await page.waitForTimeout(150);}
  await page.waitForTimeout(800);if(await page.isVisible('#intro-skip'))await page.click('#intro-skip');
  await page.waitForSelector('#talk:not([hidden])',{timeout:15000});await page.click('#talk .ghost-button');await page.waitForTimeout(600);
}
const dismiss=async()=>{for(const sel of ['#call .ghost-button:has-text("Later")','#call .ghost-button:has-text("Let it ring")','#talk .ghost-button','#report[open] .cta'])if(await page.isVisible(sel))await page.click(sel,{force:true}).catch(()=>{});};
const close=async()=>{for(let k=0;k<4&&await page.isVisible('#panel');k++){await page.keyboard.press('Escape');await page.waitForTimeout(250);}};
// Play journey i on the save, in the page, then reload so the game picks the career up.
async function play(i){
  const r=await page.evaluate(async([i,KEY])=>{
    const LJ=await import('./scripts/live-scenarios.mjs');
    const all=JSON.parse(localStorage.getItem(KEY)),id=Object.keys(all)[0],base=JSON.stringify(all[id]);
    const o=LJ.run(LJ.SCENARIOS[i],()=>JSON.parse(base));
    const s=o.state;s.guide=null;s.actionsLeft=7;s.energy=Math.max(s.energy??0,60);s.pendingShow=false;s.pendingNight=null;s.pendingTour=null;s.pendingFestival=null;s.pendingBooking=null;
    (await import('./livecareer.js')).check(s);   // the badges the reload would find
    all[id]=s;localStorage.setItem(KEY,JSON.stringify(all));
    return {name:o.name,checks:o.checks,numbers:o.numbers,shows:s.stats.shows,badges:Object.keys(s.liveBadges??{}).length,tours:(s.tours?.history??[]).length,year:s.startYear+Math.floor(s.month/12)};
  },[i,KEY]);
  await page.reload();await page.waitForTimeout(2400);await dismiss();await page.waitForTimeout(300);await dismiss();
  return r;
}
async function careerTab(){
  await page.click('.hot-item[data-spot="laptop"]',{force:true});await page.waitForSelector('#panel:not([hidden])');await page.waitForTimeout(500);
  await page.click('#panel .tabs [role=tab]:has-text("Career")');await page.waitForTimeout(500);
  await page.locator('#panel .live-career').scrollIntoViewIfNeeded();await page.waitForTimeout(200);
  return text('#panel .live-career');
}
async function venue(tab=null){
  await page.click('.hot-item[data-spot="exit"]',{force:true});await page.waitForTimeout(1000);
  await page.click('#panel .pin:has-text("Underground")',{force:true});await page.waitForTimeout(700);
  if(tab){await page.click(`#panel .hub-tab:has-text("${tab}")`);await page.waitForTimeout(500);}
  return text('#panel');
}
// What each journey shows on screen, after the common checks.
const SCREENS=[
  async r=>{const v=await venue('Green room');check('the green room shows the rehearsed set',/rehears|Paper 1/i.test(v),v.slice(0,160));await shot('lj1-green-room.png');},
  async r=>{const c=await careerTab();check('the profile remembers the D and the comeback',/Best grade \/ A/.test(c),c.slice(0,140));await close();
    const log=await page.evaluate(k=>{const all=JSON.parse(localStorage.getItem(k)),s=all[Object.keys(all)[0]];return s.log.map(x=>x.text).join(' | ');},KEY);check('the log has the bombed night',/grade D/.test(log));},
  async r=>{const v=await venue('Ticket office');check('the ticket office opens on a scene-built career',/Ticket office/.test(v));await shot('lj3-office.png');await close();
    const c=await careerTab();check('Underground nights on the profile',/Underground nights \/ \d{2}/.test(c),c.slice(0,200));},
  async r=>{const c=await careerTab();check('the tour is on the profile',/Tours \/ 1/.test(c)&&/Best tour/.test(c),c.slice(0,260));await shot('lj4-career.png');},
  async r=>{const v=await venue('Ticket office');check('the ticket office still offers dates',/Accept|Book/.test(v),v.slice(0,160));const cards=await page.$$eval('#panel .booking-card:not(.fest-card)',a=>a.map(e=>e.innerText).join(' '));check('no offer from the artist you\'re beefing with',!cards.includes(r.numbers.foe),cards.includes(r.numbers.foe)?JSON.stringify(cards.slice(Math.max(0,cards.indexOf(r.numbers.foe)-300),cards.indexOf(r.numbers.foe)+100)):r.numbers.foe);await shot('lj5-office.png');},
  async r=>{const c=await careerTab();check('the profile has the festival headline set',/Highest on a festival bill: headliner/.test(c),c.match(/Highest[^/]*/)?.[0]);await shot('lj6-career.png');await close();
    await page.click('.hot-item[data-spot="laptop"]',{force:true});await page.waitForTimeout(500);await page.click('#panel .tabs [role=tab]:has-text("Career")');await page.waitForTimeout(400);
    await page.click('#panel .link-button:has-text("Achievements")');await page.waitForTimeout(700);await page.locator('#panel .live-badges li:has-text("Festival headliner")').scrollIntoViewIfNeeded();
    const shelf=await text('#panel .live-badges');check('the festival headliner badge is on the shelf',/Festival headliner \/ [A-Z][a-z]{2} \d{4}/.test(shelf));await shot('lj6-badges.png');},
  async r=>{const news=await page.evaluate(k=>{const all=JSON.parse(localStorage.getItem(k)),s=all[Object.keys(all)[0]];return (s.rivals?.news??[]).map(n=>n.text).join(' | ');},KEY);check('the city news has the call-out',/called out/.test(news),news.slice(0,160));},
  async r=>{check('the career is in 2026',r.year===2026,r.year);const c=await careerTab();check('the profile shows the live era',/2021 onward/.test(c)&&/global festivals|production/i.test(c),c.slice(0,80));await shot('lj8-career.png');}
];
let failed=0;
for(let i=0;i<SCREENS.length;i++){
  if(only&&String(i+1)!==only)continue;
  results.length=0;errors.length=0;
  try{
    await newCareer();const r=await play(i);
    console.log(`\n${i+1}. ${r.name}${mobile?' (phone)':''}`);
    for(const c of r.checks)check(c.name,c.ok,c.detail);
    console.log(`     ${JSON.stringify(r.numbers).slice(0,400)}`);
    await SCREENS[i](r);await close();
    const c=await careerTab();check('the Career tab counts the shows',c.includes(`Shows / ${r.shows}`),c.slice(0,60));
    check('and the badges',c.includes(`Live badges / ${r.badges} of 16`));await close();
  }catch(e){check('the journey ran to the end',false,e.message.split('\n')[0]);}
  if(errors.length)check('no errors in the page',false,errors.slice(0,4).join(' | '));
  const bad=results.filter(r=>!r.ok).length;failed+=bad;console.log(`${results.length-bad}/${results.length} ok`);
}
await browser.close();server.kill();
console.log(failed?`\n${failed} failed`:'\nAll live journeys pass.');process.exit(failed?1:0);
