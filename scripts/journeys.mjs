// Journeys (docs/career-mode.md, section 16J): browser checks that play the game, not just open panels.
//   npm run journeys                 all seven, at desktop size
//   J=3 MOBILE=1 npm run journeys    one journey, on a 390px phone
//   ERA=2020s J=6 npm run journeys   only that decade; SHARD=1/3 splits the crawl, so parts can run side by side
//   SHOTS=/some/dir                  save screenshots there
// Needs Playwright with Chromium installed where node can find it. Starts its own server on PORT (default 3199).
import {createRequire} from 'module';import {spawn} from 'child_process';import {fileURLToPath} from 'url';import path from 'path';import fs from 'fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),port=process.env.PORT??'3199',base=`http://localhost:${port}/`;
const mobile=process.env.MOBILE==='1',only=process.env.J,decade=process.env.ERA,[shard,shards]=(process.env.SHARD??'1/1').split('/').map(Number);
const eras=list=>decade?list.filter(x=>[x].flat()[0]===decade):list;
const out=process.env.SHOTS?path.resolve(process.env.SHOTS)+'/':null;if(out)fs.mkdirSync(out,{recursive:true});
const p=m=>mobile?'m-'+m:m;
let done=false;
const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','ignore','inherit']});server.on('exit',(code,sig)=>{if(!done)console.log(`The game's server stopped: ${sig??code}`);});
for(let k=0;k<50;k++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
const browser=await chromium.launch();
const errors=[],dialogs=[],results=[];let page,ctx;
async function fresh(){if(ctx)await ctx.close();ctx=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});page=await ctx.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' < ')));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
  page.on('dialog',d=>{dialogs.push(d.message());d.accept();});}
const shot=async o=>{if(out)await page.screenshot(o);};
const check=(name,ok,detail='')=>{results.push({name,ok:!!ok,detail});console.log(`${ok?'ok  ':'FAIL'} ${name}${detail?` · ${String(detail).slice(0,300)}`:''}`);};
const text=async sel=>(await page.innerText(sel)).replace(/\n+/g,' / ');
// The menus under the room: everything has a heading, and an object's entry carries its spot.
const CAT={notebook:'create',mic:'create',laptop:'career',phone:'connect',bed:'lifestyle',wardrobe:'lifestyle',calendar:'lifestyle',magazines:'lifestyle',radio:'lifestyle',plaques:'lifestyle',exit:'city'};
const tap=async(spot,o={})=>{const item=`.hub-item[data-spot="${spot}"]`;if(!await page.isVisible(item))await page.click(`.cat-item[data-cat="${CAT[spot]}"]`,o);await page.click(item,o);};
const menu=async(what='spot')=>{const out=[];for(const c of await page.$$eval('.cat-item',a=>a.map(e=>e.dataset.cat))){await page.click(`.cat-item[data-cat="${c}"]`);out.push(...await page.$$eval('.hub-item',(a,w)=>a.map(e=>w==='spot'?e.dataset.spot:e.querySelector('strong').textContent).filter(Boolean),what));}await page.keyboard.press('Escape');return out;};
// Put away the screen that follows finishing something.
const settle=async()=>{for(let k=0;k<3&&await page.isVisible('#flow');k++){await page.click('#flow .flow-home');await page.waitForTimeout(500);}};
const open=async spot=>{await settle();await tap(spot);await page.waitForSelector('#panel:not([hidden])');await page.waitForTimeout(450);};
const close=async()=>{for(let k=0;k<4;k++){if(await page.isVisible('#panel')){await page.keyboard.press('Escape');await page.waitForTimeout(250);}}};
// The game's own storage, read and written from inside the page (storage.js).
const careerCount=()=>page.evaluate(async()=>{const S=await import('./storage.js');return Object.keys(S.careers).length;});
// The creation screen shows six musical eras. Each journey asks for a decade and gets the card that starts in it.
const ERA_CARD={'1980s':'pioneers','1990s':'golden','2000s':'expansion','2010s':'digital','2020s':'independent'};
// Run engine code on the save (the game's own modules), then reload so the game picks it up.
const engine=async(body,reload=true)=>{const r=await page.evaluate(async([body,reload])=>{
  const m={C:await import('./career.js'),W:await import('./world.js'),B:await import('./beats.js'),T:await import('./tech.js'),E:await import('./era.js'),
    Web:await import('./web.js'),Feed:await import('./feed.js'),Charts:await import('./charts.js'),Cal:await import('./calendar.js'),V:await import('./voice.js'),Print:await import('./print.js'),Co:await import('./comms.js')};
  const S=await import('./storage.js'),s=structuredClone(Object.values(S.careers)[0]);
  const r=await (new Function('s','m',`return (async()=>{${body}})()`))(s,m);
  if(reload)await S.restore(s);return r;},[body,reload]);
  if(reload){await page.reload();await page.waitForTimeout(2300);}return r;};
async function newCareer(era){
  await fresh();await page.goto(base+'#new');await page.waitForTimeout(400);
  for(let k=0;k<3;k++){await page.click('#create-next');await page.waitForTimeout(80);}await page.fill('#stage-name','Nova Kane');await page.click(`.era-card[data-era="${ERA_CARD[era]}"]`);await page.click('.preset-card:has-text("Hitmaker")');
  for(let k=0;k<2;k++){await page.click('#create-next');await page.waitForTimeout(150);}
  await page.waitForTimeout(800);if(await page.isVisible('#intro-skip'))await page.click('#intro-skip');
  await page.waitForSelector('#talk:not([hidden])',{timeout:15000});await page.click('#talk .ghost-button');await page.waitForTimeout(600);
  const n=await careerCount();if(n!==1)throw new Error('expected one career, found '+n);
}
// Words a year wouldn't use, by the year they arrive. Found in visible text, they're anachronisms.
const LATE=[[2000,/\b(streams?|streaming|podcasts?|followers|apps?|DMs?|viral|blogs?|website|online)\b/i],[2004,/\b(streams?|streaming|podcasts?|followers|apps?|DMs?|viral)\b/i],[2010,/\b(streaming|followers|apps?|DMs?)\b/i]];
const lateWords=(year,t)=>{const re=LATE.find(([y])=>year<y)?.[1];if(!re)return [];const g=new RegExp(re.source,'gi'),hits=[];let m;while((m=g.exec(t)))hits.push(t.slice(Math.max(0,m.index-40),m.index+30));return hits;};

// ---------- 1. Starts: the right devices, objects, sites and words ----------
async function j1(){
  const EXPECT={1984:{era:'1980s',phone:'landline',computer:null,chart:'Countdown',sites:[]},1998:{era:'1990s',phone:'pager',computer:null,chart:'Countdown',sites:[]},
    2006:{era:'2000s',phone:'flip',computer:'net-pc',chart:'Heat Check',sites:['The Cipher Boards','Heat Check']},2025:{era:'2020s',phone:'modern',computer:'laptop-modern',chart:'Heat Check',sites:['Soundwell','The Wave']}};
  for(const [y,x] of Object.entries(EXPECT)){if(decade&&x.era!==decade)continue;
    await newCareer(x.era);
    await engine(`s.startYear=${y};s.month=0;s.week=0;delete s.tech;s.guide=null;return null;`);
    const dev=await engine('return {phone:m.T.phone(s)?.id,computer:m.T.computer(s)?.id??null,plays:m.V.term(s,"Plays")};',false);
    check(`${y}: phone is a ${x.phone}`,dev.phone===x.phone,dev.phone);check(`${y}: computer`,dev.computer===x.computer,dev.computer);
    const labels=await menu('label');
    const hud=await text('#hud-phone');
    console.log(`     ${y} objects: ${labels.join(', ')} · HUD: ${hud} · plays word: ${dev.plays}`);
    let seen='';
    const spots=await menu();
    for(const sp of ['phone','laptop','radio','calendar','notebook','magazines']){if(!spots.includes(sp))continue;await open(sp);seen+=' '+await text('#panel');await close();}
    await open('laptop');const tabs=await page.$$eval('#panel .tabs [role=tab]',a=>a.map(e=>e.textContent));
    check(`${y}: the chart is ${x.chart}`,tabs.some(t=>t.includes(x.chart.replace(/^The /,'')))||seen.includes(x.chart),tabs.join(','));
    const hasWeb=tabs.some(t=>/Browser|Desktop/.test(t));check(`${y}: ${x.computer?'a':'no'} computer tab`,hasWeb===!!x.computer,tabs.join(','));
    if(hasWeb){await page.click('#panel .tabs [role=tab]:has-text("Browser"), #panel .tabs [role=tab]:has-text("Desktop")');await page.waitForTimeout(500);
      const icon=await page.$('#panel .desk-icon:has-text("Internet"), #panel button:has-text("Internet")');if(icon){await icon.click();await page.waitForTimeout(400);}
      const marks=await page.$$eval('#panel .b-mark',a=>a.map(e=>e.textContent));seen+=' '+await text('#panel');
      for(const s of x.sites)check(`${y}: the browser has ${s}`,marks.some(m=>m.includes(s)),marks.join(','));
      if(+y<2008)check(`${y}: no The Wave yet`,!marks.some(m=>m.includes('The Wave')),marks.join(','));
      if(+y<2012)check(`${y}: no Soundwell yet`,!marks.some(m=>m.includes('Soundwell')),marks.join(','));
      await shot({path:out+p(`j1-browser-${y}.png`)});}
    await close();
    const late=lateWords(+y,seen);check(`${y}: no words from later years`,!late.length,late.slice(0,4).join(' | '));
    await shot({path:out+p(`j1-home-${y}.png`)});
  }
}

// ---------- 2. 1994 to 2010: devices upgrade, channels arrive, one notice each ----------
async function j2(){
  await newCareer('1990s');
  const r=await engine(`
    s.guide=null;const counts={},eraLines={},start={year:m.E.year(s),phone:m.T.phone(s).id,computer:m.T.computer(s)?.id??null,feed:m.Feed.platform(s).id,chart:m.Charts.form(s).name};
    const bought=[];let weeks=0;
    while(m.E.year(s)<2010&&!s.ended&&weeks<1000){
      s.cash=Math.max(s.cash,60000);s.energy=100;
      for(const slot of m.T.SLOTS){const want=m.T.standard(m.E.year(s),slot);if(want&&m.T.owned(s,slot)?.id!==want.id&&(m.T.owned(s,slot)?.tier??-1)<want.tier&&!m.T.buyBlocked(s,want.id)){m.T.buy(s,want.id);bought.push(m.E.year(s)+':'+want.id);}}
      const before=new Set((s.tech.notices??[]).map(n=>n.id+':'+n.month));
      m.W.endWeek(s,Math.random);weeks++;
      for(const n of s.tech.notices??[])if(!before.has(n.id+':'+n.month))counts[n.id]=(counts[n.id]??0)+1;
    }
    for(const e of s.log)if(/new era|^\\d{4}: /i.test(e.text))eraLines[e.text]=(eraLines[e.text]??0)+1;
    return {start,end:{year:m.E.year(s),phone:m.T.phone(s).id,computer:m.T.computer(s)?.id??null,feed:m.Feed.platform(s).id,chart:m.Charts.form(s).name,sites:m.Web.sites(s).map(x=>x.name)},counts,bought,weeks,ended:s.ended,eraDup:Object.entries(eraLines).filter(([,n])=>n>1)};`);
  console.log('     ',JSON.stringify(r).slice(0,900));
  check('reached 2010 without the career ending',r.end.year>=2010&&!r.ended,`${r.end.year} ${r.ended??''} in ${r.weeks} weeks`);
  check('the phone upgraded',r.end.phone!==r.start.phone,`${r.start.phone} → ${r.end.phone}`);
  check('a computer arrived and upgraded',r.end.computer&&r.end.computer!==r.start.computer,`${r.start.computer} → ${r.end.computer}`);
  check('the feed moved to a new channel',r.end.feed!==r.start.feed,`${r.start.feed} → ${r.end.feed}`);
  check('the chart moved online',r.end.chart!==r.start.chart||r.end.chart==='Heat Check',`${r.start.chart} → ${r.end.chart}`);
  check('new sites arrived',r.end.sites.length>=4,r.end.sites.join(', '));
  check('each device was announced once',Object.values(r.counts).every(n=>n===1)&&Object.keys(r.counts).length>=4,JSON.stringify(r.counts));
  check('no era news twice',!r.eraDup.length,JSON.stringify(r.eraDup));
  // And the game plays on in 2010.
  await open('laptop');const tabs=await page.$$eval('#panel .tabs [role=tab]',a=>a.map(e=>e.textContent));check('2010: the laptop has a browser tab',tabs.some(t=>/Browser|Desktop/.test(t)),tabs.join(','));await close();
  await page.click('#hud-end');for(let k=0;k<2;k++){await page.waitForTimeout(600);if(await page.isVisible('#report'))await page.click('#report .cta');}
  await shot({path:out+p('j2-2010.png')});
}

// ---------- 3. A producer's invite: a call or page in the year's style, a calendar entry, a miss if ignored ----------
async function j3(){
  for(const [era,style] of eras([['1990s','page'],['2020s','call']])){
    await newCareer(era);
    const v=await engine(`s.guide=null;let n=0;while(!m.B.invite(s)&&n<80){s.cash=Math.max(s.cash,5000);m.W.endWeek(s,Math.random);n++;}if(s.inbox)for(const x of s.inbox.invites)x.unread=false;return {inv:m.B.invite(s),n,mode:m.Co.mode(s),year:m.E.year(s)};`);
    check(`${v.year}: a producer invited you within ${v.n} weeks`,!!v.inv,JSON.stringify(v.inv));if(!v.inv)continue;
    await page.waitForTimeout(800);
    const card=await page.isVisible('#call')?await text('#call'):'';
    check(`${v.year}: it comes as a ${style}`,style==='page'?/Page ·/i.test(card):/Incoming call|phone is ringing/i.test(card),card);
    check(`${v.year}: from the producer`,/Tez|Otis|Metro/.test(card),card);
    await shot({path:out+p(`j3-call-${v.year}.png`)});
    await open('calendar');const cal=await text('#panel');check(`${v.year}: it's on the calendar`,/Studio session with/.test(cal),cal.slice(0,300));await close();
    if(style==='call'){
      // Go: answer, go to the session, buy a lease at half price.
      await page.click('#call .cta');await page.waitForTimeout(400);await page.click('#call .cta');await page.waitForSelector('#beats:not([hidden])',{timeout:8000});await page.waitForTimeout(600);
      const said=await text('.market-session');check(`${v.year}: the session opens the producer's beats, at half price`,/half price/.test(said),said);
      const cash0=await engine('return s.cash;',false);
      await page.click('.market-row:not(.owned) .market-select >> nth=0');await page.waitForTimeout(300);await page.click('.market-actions button:has-text("Acquire")');await page.waitForTimeout(1200);
      await page.click('#bt-leave');await page.waitForTimeout(2500);
      const after=await engine('const b=s.beats.owned.at(-1),v=s.beats.invite,was=v.status;v.status="closed";const full=m.B.library(s,b.producer).find(x=>x.id===b.id)?.lease;v.status=was;return {inv:v,cash:s.cash,full};',false);
      check(`${v.year}: and that is what it costs`,Math.abs(cash0-after.cash-after.full/2)<=after.full*.13,`paid $${cash0-after.cash} of $${after.full}`);
      check(`${v.year}: buying from them counts as going`,after.inv?.status==='went',JSON.stringify(after.inv));
    }else{
      // Ignore it: end the weeks; the calendar warns in its last week, then it's missed.
      let recaps='';   // the recap warns before the week ends
      for(let k=0;k<3;k++){await close();await settle();await page.click('#hud-end');await page.waitForTimeout(500);recaps+=await text('#report');await page.click('#report .cta');await page.waitForTimeout(900);if(await page.isVisible('#report')){console.log('      report:',(await text('#report')).match(/Missed appointments[^/]*/)?.[0]??'(none)');await page.click('#report .cta');await page.waitForTimeout(400);}}
      check(`${v.year}: End week warned first`,/studio session with/.test(recaps),recaps.match(/[^/]*studio session with[^/]*/)?.[0]??recaps.slice(0,200));
      const after=await engine('return {inv:s.beats.invite,missed:s.calendar?.missed?.map(x=>x.title),log:s.log.slice(0,12).map(e=>e.text).filter(t=>/session/.test(t))};',false);
      check(`${v.year}: ignoring it is a miss`,after.inv?.status==='missed'&&after.missed?.some(t=>/Studio session/.test(t)),JSON.stringify(after));
    }
  }
}


// ---------- 4. A single's release reaches the chart, the radio or Heat Check, the magazine and the feed ----------
const OVERLAYS=['#interview','#negotiate','#writing','#mix','#booth','#beats','#album-studio','#talk','#intro','#legacy'];
const atHome=async()=>{if(!await page.isVisible('#play'))return false;if(await page.isVisible('#panel')||await page.evaluate(()=>document.body.classList.contains('show-mode')))return false;for(const o of OVERLAYS)if(await page.isVisible(o))return false;return !await page.isVisible('#report')&&!await page.isVisible('#flow');};
const endWeek=async()=>{await settle();await close();await page.click('#hud-end');await page.waitForTimeout(1300);
  for(let k=0;k<3&&await page.isVisible('#report');k++){await page.click('#report .cta');await page.waitForTimeout(900);}
  await settle();
  if(await page.isVisible('#call')){const later=await page.$('#call .ghost-button:has-text("Later"), #call .ghost-button:has-text("Let it ring")');if(later)await later.click();await page.waitForTimeout(300);}};
async function j4(){
  for(const [era,y] of eras([['2020s',2026],['1990s',1994]])){
    await newCareer(era);
    await engine(`s.guide=null;s.month=5;s.week=0;s.fans=60000;s.hype=70;s.respect=45;s.energy=100;s.cash=30000;s.actionsLeft=7;
      s.songs.push({id:s.nextSongId++,title:'Rooftop Gospel',type:'commercial',pen:.85,quality:null,critic:null,status:'written',writtenMonth:4,monthlyStreams:0,totalStreams:0,decay:0});
      if(s.inbox)s.inbox.invites=[];return null;`);
    await open('mic');await page.click('#panel .choice:has-text("Quick record") >> nth=0');await page.waitForTimeout(3500);await close();
    await open('laptop');await page.click('#panel .song-actions .choice:has-text("Release") >> nth=0');await page.waitForTimeout(400);
    await page.click('.rl-cover >> nth=0');await page.click('.rl-go .choice');await page.waitForSelector('#panel[aria-label="reactions"]',{timeout:15000});await page.waitForTimeout(400);
    await shot({path:out+p(`j4-reactions-${y}.png`)});await close();
    const title=await engine(`return s.songs.find(x=>x.status==='released')?.title;`,false);
    check(`${y}: the single came out`,title==='Rooftop Gospel',title);
    for(let k=0;k<4;k++)await endWeek();
    const st=await engine(`const L=m.Charts.list(s,'singles');return {rows:L.rows.slice(0,10).map(r=>r.rank+'. '+r.title+(r.you?' (you)':'')),you:L.rows.find(r=>r.you&&r.title===${JSON.stringify(title)})?.rank??null,month:s.month,issues:(s.print?.issues??[]).length};`,false);
    check(`${y}: it's on the singles chart`,st.you,`rank ${st.you} · ${st.rows.join(' | ')}`);
    if(y<2004){await open('radio');const t=await text('#panel');check(`${y}: the radio countdown plays it`,t.includes(title),t.match(/CITY COUNTDOWN[^]*/i)?.[0]?.slice(0,300));await shot({path:out+p(`j4-radio-${y}.png`)});await close();}
    else{await open('laptop');await page.click('#panel .tabs [role=tab]:has-text("Heat Check")');await page.waitForTimeout(400);await page.click('#panel .feed-tabs button:has-text("Singles")');await page.waitForTimeout(400);const t=await text('#panel');check(`${y}: Heat Check has it`,t.includes(title),t.slice(0,300));await shot({path:out+p(`j4-heat-${y}.png`)});await close();}
    await open('magazines');let mag=await text('#panel');if(await page.$('#panel .mag-cover')){await page.click('#panel .mag-cover >> nth=0');await page.waitForTimeout(400);mag=await text('#panel');}
    check(`${y}: the magazine covers it`,mag.includes(title),mag.slice(0,400));await shot({path:out+p(`j4-mag-${y}.png`)});await close();
    await page.click('#hud-phone');await page.waitForSelector('#panel.phone');await page.waitForTimeout(300);
    const feedTab=await page.$('.hub-tabs .hub-tab:has-text("Feed"), .hub-tabs .hub-tab:has-text("Wave"), .hub-tabs .hub-tab:last-child');if(feedTab){await feedTab.click();await page.waitForTimeout(400);}
    const feed=await text('#panel');check(`${y}: the feed talks about it`,feed.includes(title)||/Rooftop/i.test(feed),feed.slice(0,400));await shot({path:out+p(`j4-feed-${y}.png`)});await close();
  }
}

// ---------- 5. A save from before phase 7.5 loads and plays ----------
async function j5(){
  await newCareer('1990s');
  await engine(`s.guide=null;s.month=30;s.fans=9000;s.cash=8000;
    for(const k of ['week','tech','comms','print','calendar','web','display'])delete s[k];
    if(s.chart){delete s.chart.lists;delete s.chart.entries;}if(s.rivals)delete s.rivals.songs;if(s.beats)delete s.beats.invite;
    if(s.inbox)for(const x of s.inbox.invites??[])delete x.expiresWeek;
    s.actionsLeft=Math.min(s.actionsLeft??4,4);return null;`);
  check('the old save loads to the room',await atHome(),await page.isVisible('#play'));
  for(const sp of await menu()){if(['bed','exit','mic','notebook'].includes(sp))continue;await open(sp);await close();}
  await page.click('#hud-phone');await page.waitForTimeout(400);await close();
  for(let k=0;k<5;k++)await endWeek();
  const st=await engine('return {week:s.week,month:s.month,tech:!!s.tech,cal:!!s.calendar,charts:!!s.chart?.lists};',false);
  check('it plays through a month',st.month>=31&&st.tech&&st.cal,JSON.stringify(st));
  check('no errors',!errors.length,errors.join(' | '));
  await shot({path:out+p('j5-old-save.png')});
}

// ---------- 6. Every screen can get back home ----------
const SKIP=/retire|end career|quit|delete|sell|sign it|leave the label|fire|cancel/i;
async function home(where){
  await page.waitForTimeout(500);
  for(let k=0;k<6&&!await atHome();k++){
    if(await page.isVisible('#report')){await page.click('#report .cta');}else await page.keyboard.press('Escape');await page.waitForTimeout(350);}
  let ok=await atHome(),how='Esc';
  if(!ok){const b=await page.$('.iv-box .ghost-button:visible, #panel .panel-close:visible, button[aria-label="Close"]:visible');if(b){await b.click({force:true});await page.waitForTimeout(400);ok=await atHome();how='a close button';}}
  if(!ok||how!=='Esc')check(`back home from ${where}`,ok,how);return ok;
}
async function j6(){
  for(const era of eras(['1990s','2020s'])){
    await newCareer(era);
    await engine(`s.guide=null;s.month=14;s.fans=20000;s.respect=40;s.cash=40000;s.energy=100;s.actionsLeft=7;
      for(const t of ['Glass House','Paper Weather'])s.songs.push({id:s.nextSongId++,title:t,type:'commercial',pen:.8,quality:null,critic:null,status:'written',writtenMonth:12,monthlyStreams:0,totalStreams:0,decay:0});return null;`);
    const snap=await page.evaluate(async()=>{const S=await import('./storage.js');return JSON.stringify(Object.values(S.careers)[0]);});
    const restore=async()=>{await page.evaluate(async v=>{const S=await import('./storage.js');await S.restore(JSON.parse(v));},snap);await page.reload();await page.waitForTimeout(2200);};
    let screens=0,stuck=0;
    const spots=await menu();
    for(const sp of [...spots,'hud-phone'].filter((_,i)=>i%shards===shard-1)){
      const openIt=async()=>{if(sp==='hud-phone')await page.click('#hud-phone');else await tap(sp);await page.waitForTimeout(800);};
      await openIt();screens++;
      if(!await page.isVisible('#panel')){if(!await home(sp))stuck++;continue;}
      // Tabs
      const tabs=await page.$$eval('#panel [role=tab], #panel .hub-tab, #panel .feed-tabs button',a=>a.map(e=>e.textContent.trim()));
      for(const t of tabs){const b=page.locator(`#panel [role=tab]:text-is("${t}"), #panel .hub-tab:text-is("${t}")`).first();if(await b.count()){await b.click({force:true}).catch(()=>{});await page.waitForTimeout(250);screens++;}}
      if(!await home(`${sp} tabs`)){stuck++;await restore();}
      // Each choice on the panel's first view: open it, then get home.
      await openIt();const choices=(await page.$$eval('#panel .choice',a=>a.map(e=>e.textContent.trim().split('\n')[0].slice(0,40)))).filter(c=>!SKIP.test(c)).slice(0,10);await home(sp);
      for(const c of choices){
        await openIt();if(!await page.isVisible('#panel'))break;
        const b=page.locator('#panel .choice').filter({hasText:c}).first();if(!await b.count()){await home(sp);continue;}
        await b.click({force:true}).catch(()=>{});await page.waitForTimeout(900);screens++;
        if(!await home(`${sp} › ${c}`)){stuck++;await restore();}
        if(await engine('return s.actionsLeft;',false)<2||errors.length>20)await restore();
      }
    }
    // The map's pins.
    await tap('exit');await page.waitForTimeout(500);
    const pins=shard===shards?await page.$$eval('#panel .pin:not([disabled])',a=>a.length):0;await home('the map');
    for(let i=0;i<pins;i++){await tap('exit');await page.waitForTimeout(500);const pin=page.locator('#panel .pin:not([disabled])').nth(i);await pin.click({force:true}).catch(()=>{});await page.waitForTimeout(700);screens++;if(!await home(`map pin ${i}`)){stuck++;await restore();}}
    check(`${era}: crawled ${screens} screens, none a dead end`,!stuck,`${stuck} stuck`);
    check(`${era}: no errors on the crawl`,!errors.length,errors.slice(0,4).join(' | '));
    await shot({path:out+p(`j6-home-${era}.png`)});
  }
}
// ---------- 7. The whole loop, on the real screens, without touching the save until the years have to pass ----------
async function j7(){
  await newCareer('2020s');const now=body=>engine(body,false);
  await page.click('#hud-phone').catch(()=>{});await page.waitForTimeout(300);await close();
  const settle=async()=>{for(let k=0;k<30;k++){
    if(await page.isVisible('#flow')){await page.click('#flow .flow-home').catch(()=>{});}
    else if(await page.isVisible('.studio-event .choice')){await page.click('.studio-event .choice >> nth=0');await page.waitForTimeout(300);await page.click('.studio-event .cta');}
    else if(await page.isVisible('#talk .ghost-button')){await page.click('#talk .ghost-button',{force:true}).catch(()=>{});}
    else if(await page.isVisible('#report .cta')){await page.click('#report .cta').catch(()=>{});}
    else if(await atHome())break;await page.waitForTimeout(400);}};
  let weeks=0;const need=async(actions,energy)=>{await settle();for(let k=0;k<8;k++){const s=await now('return [s.actionsLeft,s.energy];');if(s[0]>=actions&&s[1]>=energy)return;
    if(s[0]>=1&&s[1]<energy&&s[0]>actions){await open('bed');await page.click('#panel .choice:not([disabled]) >> nth=0');await page.waitForTimeout(1800);await settle();}else{await endWeek();weeks++;await settle();}}};
  // Write lyrics, with a direction
  const DIRECTIONS=['Personal statement','Street record','Personal statement'];
  for(let n=0;n<3;n++){
    await need(1,20);await open('notebook');if(!await page.isVisible('.direction'))await page.click('.direction-details summary');await page.click(`.direction:has-text("${DIRECTIONS[n]}")`);await page.waitForTimeout(250);
    await page.click(`#panel .choice:has-text("${n===1?'Build Your Bars':'Story'}") >> nth=0`);await page.waitForSelector('#writing:not([hidden])');await page.waitForTimeout(700);
    await page.click('#writing button:has-text("Assist the full song")');await page.waitForTimeout(600);if(!n){await shot({path:out+p('j7-writing.png')});}
    await page.click('#writing button:has-text("Keep song"):not([disabled])');await page.waitForSelector('#flow[open]');if(!n)check('finishing a song offers the booth next',/Continue to recording/.test(await text('#flow')));await page.click('#flow .flow-home');await page.waitForSelector('#writing',{state:'hidden'});await page.waitForTimeout(800);await settle();}
  let st=await now('return s.songs.map(x=>({d:x.direction,lines:x.lines?.length??0,status:x.status}));');
  check('three songs are written, with words and a direction',st.length===3&&st.every(x=>x.d&&x.lines>=6),JSON.stringify(st));
  // Work with a producer
  await settle();await open('laptop');await page.click('#panel [role=tab]:text-is("Music")');await page.click('#panel .choice:has-text("beat"), #panel .choice:has-text("Beat") >> nth=0');await page.waitForSelector('#beats:not([hidden])');await page.waitForTimeout(1200);
  await page.click('.market-tabs button:text-is("Tez")');await page.waitForTimeout(500);await page.click('.market-row:not(.owned) .market-select >> nth=0');await page.waitForTimeout(300);await shot({path:out+p('j7-producer.png')});
  const paid=await now('return s.cash;');await page.click('.market-actions .cta, .market-actions button:has-text("Acquire")');await page.waitForTimeout(1500);
  st=await now('return {beats:s.beats.owned.map(b=>b.producer),cash:s.cash,rights:s.production.licenses?.length??s.production.transactions?.length};');check('a beat is bought from a producer',st.beats.includes('tez'),`${JSON.stringify(st)} from $${paid}`);
  await page.click('#bt-leave');await page.waitForTimeout(1800);await close();
  // Record
  for(let n=0;n<3;n++){await need(2,30);await open('mic');
    // The first song goes on the beat that was bought.
    if(!n){const id=await now('return s.beats.owned.find(b=>b.producer==="tez")?.id;');await page.selectOption('.beat-select >> nth=0',id);await page.waitForTimeout(300);}
    await page.click('#panel .choice:has-text("Quick record"):not([disabled]) >> nth=0');await page.waitForTimeout(2800);await settle();}
  st=await now('return s.songs.map(x=>({q:x.quality,status:x.status,by:x.beat?.producer,house:x.beat?.id==="house",dna:Object.keys(x.dna?.attributes??{}).length}));');check('all three are recorded, each with its own profile',st.every(x=>x.status==='recorded'&&x.dna===16),JSON.stringify(st));
  check('one of them on the producer\'s beat',st.some(x=>x.by==='tez'&&!x.house));
  // Build an EP
  await need(1,10);await open('laptop');await page.click('#panel [role=tab]:text-is("Music")');await page.click('.choice:has-text("Open the album studio")');await page.waitForSelector('#album-studio:not([hidden])');await page.waitForTimeout(700);
  await page.click('.as-type:has(:text-is("EP"))');await page.click('.as-start');await page.waitForSelector('.as-desk');for(let n=1;n<=3;n++){await page.click('.as-add >> nth=0');await page.waitForFunction(n=>document.querySelectorAll('.as-track').length===n&&!document.querySelector('#as-body[aria-busy]'),n);}
  await page.fill('.as-setup input','First Light');await page.press('.as-setup input','Tab');await page.waitForTimeout(400);await page.click('.as-track:nth-child(2) [title="Later"]');await page.waitForTimeout(400);await shot({path:out+p('j7-album.png')});await page.click('#as-leave');await page.waitForSelector('#panel:not([hidden])');await page.waitForTimeout(600);
  // Promote, then release
  await page.click('.campaign .choice:has-text("Plan a campaign")');await page.waitForTimeout(400);await shot({path:out+p('j7-promote.png')});
  await page.click('.camp-channel:has-text("Street team")');await page.click('.camp-levels button:has-text("Light")');await page.waitForTimeout(300);await page.click('.campaign.plan .choice:has-text("Book it"):not([disabled])');await page.waitForTimeout(400);const promo=await now('return s.campaign;');check('a campaign is booked for the release',!!promo,JSON.stringify(promo));
  await page.click('.choice:has-text("Open the album studio")');await page.waitForSelector('.as-track');await page.waitForTimeout(600);await page.click('.as-report .cta:not([disabled])');await page.waitForSelector('#panel[aria-label="reactions"]',{timeout:20000});await page.waitForTimeout(400);await shot({path:out+p('j7-released.png')});await close();
  st=await now('const a=s.albums?.[0];return a&&{t:a.title,type:a.type,c:a.cohesion?.score,critic:a.critic,streams:a.streams,spent:!s.campaign,locked:s.songs.every(x=>x.dna.locked)};');check('the EP is out and promoted, and its songs are permanent',st?.t==='First Light'&&st.type==='ep'&&st.streams>0&&st.spent&&st.locked,JSON.stringify(st));
  // Perform live
  await need(2,40);const shows=await now('return s.stats.shows;');await tap('exit');await page.waitForTimeout(700);await page.click('#panel .pin:has-text("Underground")',{force:true});await page.waitForTimeout(600);
  const stage=page.locator('#panel .choice:has-text("Play"):not([disabled]), #panel .choice:has-text("Perform"):not([disabled])').first();if(!await stage.count())await page.click('#panel .hub-tab:has-text("Stage")').catch(()=>{});await shot({path:out+p('j7-venue.png')});await stage.click();
  let shown=false;for(let k=0;k<150;k++){await page.waitForTimeout(500);if(!shown&&await page.isVisible('#leave-show')){shown=true;await page.waitForTimeout(1500);await shot({path:out+p('j7-stage.png')});}
    if(await now('return s.stats.shows;')>shows&&await atHome())break;if(await page.isVisible('#flow[open]'))await page.click('#flow .flow-home').catch(()=>{});else if(await page.isVisible('#report[open] button'))await page.click('#report[open] button >> nth=0').catch(()=>{});else await page.keyboard.press(k%3?'Space':'1');}
  await settle();check('a show is played through to the end',shown&&await now('return s.stats.shows;')>shows&&await atHome());
  check('the career is still going, on its own money',await now('return !s.ended&&s.cash>=0;'),`${weeks} weeks, $${await now('return Math.round(s.cash);')}`);
  await endWeek();await settle();check('and the next week starts',await atHome());
  // Eight years pass by the game's own rules: one song in the same voice most weeks it can afford one.
  const years=await engine(`const D=await import('./artistry.js');s.guide=null;let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let w=0;w<400&&!s.ended;w++){try{if(w%3===0){const x=m.C.write(s,'storytelling',r,{direction:'personal-statement'});m.C.record(s,x.id,r);if(D.Studio.pending(s))D.Studio.choose(s,D.Studio.pending(s).choices[0].id);}else if(w%3===1){const x=s.songs.find(y=>y.status==='recorded');if(x)m.C.release(s,x.id,r);}else if(w%2)m.C.rest(s);}catch{}s.cash=Math.max(s.cash,3000);m.W.endWeek(s,r);}
    return {ended:s.ended,year:m.E.year(s),out:s.songs.filter(x=>x.status==='released').length};`);check('eight years pass',!years.ended&&years.out>30,JSON.stringify(years));
  await settle();await open('laptop');await page.click('#panel [role=tab]:has-text("Identity")');await page.waitForTimeout(500);await shot({path:out+p('j7-identity.png')});
  const id=await text('.id-sound'),shelf=await text('.id-shelf');check('people can name the sound',!/Not defined yet/.test(id),id.slice(0,160));check('old records have a reputation',/\b(Forgotten record|Underrated release|Dedicated fan favorite|Underground classic|Regional anthem|Cult classic|Critically acclaimed|Timeless commercial hit|Post-release rediscovery|Culturally influential|Era-defining release|Legendary masterpiece)\b/i.test(shelf),shelf.slice(-300));
  check('First Light is still in the catalog, words and all',await now(`return s.albums[0].title==='First Light'&&s.albums[0].songIds.every(i=>s.songs.find(x=>x.id===i).lines.length>=6);`));
  await page.click('#panel [role=tab]:has-text("Music history")');await page.waitForTimeout(400);check('the timeline remembers it',await page.locator('.music-timeline li').count()>3);
  await page.click('#panel [role=tab]:text-is("Career")');await page.waitForTimeout(300);await close();check('and the game goes on',await atHome());
}
const RUN={1:j1,2:j2,3:j3,4:j4,5:j5,6:j6,7:j7},NAMES={1:'Starts',2:'1994 to 2010',3:'A producer\'s invite',4:'A single\'s release',5:'An old save',6:'Back home from everywhere',7:'A whole career'};
let failed=0;
for(const j of only?[only]:Object.keys(RUN)){
  results.length=0;errors.length=0;console.log(`\n${j}. ${NAMES[j]}${mobile?' (phone)':''}`);
  try{await RUN[j]();}catch(e){check('the journey ran to the end',false,e.message.split('\n').slice(0,4).join(' '));await shot({path:out+p(`j${j}-stopped.png`)});}
  if(errors.length)check('no errors in the page',false,errors.slice(0,4).join(' | '));
  const bad=results.filter(r=>!r.ok).length;failed+=bad;console.log(`${results.length-bad}/${results.length} ok`);
}
done=true;await browser.close();server.kill();
console.log(failed?`\n${failed} failed`:'\nAll journeys pass.');process.exit(failed?1:0);
