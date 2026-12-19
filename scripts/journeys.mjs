// Journeys (docs/career-mode.md, section 16J): browser checks that play the game, not just open panels.
//   npm run journeys                 all six, at desktop size
//   J=3 MOBILE=1 npm run journeys    one journey, on a 390px phone
//   SHOTS=/some/dir                  save screenshots there
// Needs Playwright with Chromium installed where node can find it. Starts its own server on PORT (default 3199).
import {createRequire} from 'module';import {spawn} from 'child_process';import {fileURLToPath} from 'url';import path from 'path';import fs from 'fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),port=process.env.PORT??'3199',base=`http://localhost:${port}/`;
const mobile=process.env.MOBILE==='1',only=process.env.J;
const out=process.env.SHOTS?path.resolve(process.env.SHOTS)+'/':null;if(out)fs.mkdirSync(out,{recursive:true});
const p=m=>mobile?'m-'+m:m;
const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:port},stdio:'ignore'});
for(let k=0;k<50;k++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
const browser=await chromium.launch();
const errors=[],dialogs=[],results=[];let page,ctx;
async function fresh(){if(ctx)await ctx.close();ctx=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' < ')));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
  page.on('dialog',d=>{dialogs.push(d.message());d.accept();});}
const shot=async o=>{if(out)await page.screenshot(o);};
const check=(name,ok,detail='')=>{results.push({name,ok:!!ok,detail});console.log(`${ok?'ok  ':'FAIL'} ${name}${detail?` · ${String(detail).slice(0,300)}`:''}`);};
const text=async sel=>(await page.innerText(sel)).replace(/\n+/g,' / ');
const open=async spot=>{await page.click(`.hot-item[data-spot="${spot}"]`);await page.waitForSelector('#panel:not([hidden])');await page.waitForTimeout(450);};
const close=async()=>{for(let k=0;k<4;k++){if(await page.isVisible('#panel')){await page.keyboard.press('Escape');await page.waitForTimeout(250);}}};
const KEY='raplab-careers-v1';
// Run engine code on the save (the game's own modules), then reload so the game picks it up.
const engine=async(body,reload=true)=>{const r=await page.evaluate(async([body,KEY])=>{
  const m={C:await import('./career.js'),W:await import('./world.js'),B:await import('./beats.js'),T:await import('./tech.js'),E:await import('./era.js'),
    Web:await import('./web.js'),Feed:await import('./feed.js'),Charts:await import('./charts.js'),Cal:await import('./calendar.js'),V:await import('./voice.js'),Print:await import('./print.js'),Co:await import('./comms.js')};
  const all=JSON.parse(localStorage.getItem(KEY)),s=all[Object.keys(all)[0]];
  const r=await (new Function('s','m',`return (async()=>{${body}})()`))(s,m);
  localStorage.setItem(KEY,JSON.stringify(all));return r;},[body,KEY]);
  if(reload){await page.reload();await page.waitForTimeout(2300);}return r;};
async function newCareer(era){
  await fresh();await page.goto(base+'#new');await page.waitForTimeout(400);
  await page.click('#create-next');await page.fill('#stage-name','Nova Kane');await page.click(`.era-card[data-era="${era}"]`);await page.click('#create-next');await page.click('.preset-card:has-text("Hitmaker")');
  for(let k=0;k<3;k++){await page.click('#create-next');await page.waitForTimeout(150);}
  await page.waitForTimeout(800);if(await page.isVisible('#intro-skip'))await page.click('#intro-skip');
  await page.waitForSelector('#talk:not([hidden])',{timeout:15000});await page.click('#talk .ghost-button');await page.waitForTimeout(600);
  const n=await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('raplab-careers-v1')||'{}')).length);if(n!==1)throw new Error('expected one career, found '+n);
}
// Words a year wouldn't use, by the year they arrive. Found in visible text, they're anachronisms.
const LATE=[[2000,/\b(streams?|streaming|podcasts?|followers|apps?|DMs?|viral|blogs?|website|online)\b/i],[2004,/\b(streams?|streaming|podcasts?|followers|apps?|DMs?|viral)\b/i],[2010,/\b(streaming|followers|apps?|DMs?)\b/i]];
const lateWords=(year,t)=>{const re=LATE.find(([y])=>year<y)?.[1];if(!re)return [];const g=new RegExp(re.source,'gi'),hits=[];let m;while((m=g.exec(t)))hits.push(t.slice(Math.max(0,m.index-40),m.index+30));return hits;};

// ---------- 1. Starts: the right devices, objects, sites and words ----------
async function j1(){
  const EXPECT={1984:{era:'1980s',phone:'landline',computer:null,chart:'Countdown',sites:[]},1998:{era:'1990s',phone:'pager',computer:null,chart:'Countdown',sites:[]},
    2006:{era:'2000s',phone:'flip',computer:'net-pc',chart:'Heat Check',sites:['The Cipher Boards','Heat Check']},2025:{era:'2020s',phone:'modern',computer:'laptop-modern',chart:'Heat Check',sites:['Soundwell','The Wave']}};
  for(const [y,x] of Object.entries(EXPECT)){
    await newCareer(x.era);
    await engine(`s.startYear=${y};s.month=0;s.week=0;delete s.tech;s.guide=null;return null;`);
    const dev=await engine('return {phone:m.T.phone(s)?.id,computer:m.T.computer(s)?.id??null,plays:m.V.term(s,"Plays")};',false);
    check(`${y}: phone is a ${x.phone}`,dev.phone===x.phone,dev.phone);check(`${y}: computer`,dev.computer===x.computer,dev.computer);
    const labels=await page.$$eval('.hot-item strong',a=>a.map(e=>e.textContent));
    const hud=await text('#hud-phone');
    console.log(`     ${y} objects: ${labels.join(', ')} · HUD: ${hud} · plays word: ${dev.plays}`);
    let seen='';
    for(const sp of ['phone','laptop','radio','calendar','notebook','magazines']){if(!await page.$(`.hot-item[data-spot="${sp}"]`))continue;await open(sp);seen+=' '+await text('#panel');await close();}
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
  await page.click('#hud-end');await page.waitForTimeout(1200);if(await page.isVisible('#report'))await page.click('#report .cta');
  await shot({path:out+p('j2-2010.png')});
}

// ---------- 3. A producer's invite: a call or page in the year's style, a calendar entry, a miss if ignored ----------
async function j3(){
  for(const [era,style] of [['1990s','page'],['2020s','call']]){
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
      const title=await text('#bt-title');check(`${v.year}: the session opens the producer's beats`,/half price/.test(title),title);
      const cash0=await engine('return s.cash;',false);
      await page.click('.bt-row >> nth=0');await page.click('.bt-actions button.buy >> nth=0');await page.waitForTimeout(400);
      await page.click('#bt-leave');await page.waitForTimeout(2500);
      const after=await engine('return {inv:s.beats.invite,cash:s.cash};',false);
      check(`${v.year}: buying from them counts as going`,after.inv?.status==='went',JSON.stringify(after.inv));
    }else{
      // Ignore it: end the weeks; the calendar warns in its last week, then it's missed.
      const n0=dialogs.length;
      for(let k=0;k<3;k++){await close();await page.click('#hud-end');await page.waitForTimeout(1300);if(await page.isVisible('#report')){console.log('      report:',(await text('#report')).match(/Missed appointments[^/]*/)?.[0]??'(none)');await page.click('#report .cta');await page.waitForTimeout(400);}}
      check(`${v.year}: End week warned first`,dialogs.slice(n0).some(d=>/studio session with/.test(d)),dialogs.slice(n0).join(' | '));
      const after=await engine('return {inv:s.beats.invite,missed:s.calendar?.missed?.map(x=>x.title),log:s.log.slice(0,12).map(e=>e.text).filter(t=>/session/.test(t))};',false);
      check(`${v.year}: ignoring it is a miss`,after.inv?.status==='missed'&&after.missed?.some(t=>/Studio session/.test(t)),JSON.stringify(after));
    }
  }
}


// ---------- 4. A single's release reaches the chart, the radio or Heat Check, the magazine and the feed ----------
const OVERLAYS=['#interview','#negotiate','#writing','#mix','#booth','#beats','#talk','#intro','#legacy'];
const atHome=async()=>{if(!await page.isVisible('#play'))return false;if(await page.isVisible('#panel'))return false;for(const o of OVERLAYS)if(await page.isVisible(o))return false;return !await page.isVisible('#report');};
const endWeek=async()=>{await close();await page.click('#hud-end');await page.waitForTimeout(1300);
  for(let k=0;k<3&&await page.isVisible('#report');k++){await page.click('#report .cta');await page.waitForTimeout(500);}
  if(await page.isVisible('#call')){const later=await page.$('#call .ghost-button:has-text("Later"), #call .ghost-button:has-text("Let it ring")');if(later)await later.click();await page.waitForTimeout(300);}};
async function j4(){
  for(const [era,y] of [['2020s',2026],['1990s',1994]]){
    await newCareer(era);
    await engine(`s.guide=null;s.month=5;s.week=0;s.fans=60000;s.hype=70;s.respect=45;s.energy=100;s.cash=30000;s.actionsLeft=7;
      s.songs.push({id:s.nextSongId++,title:'Rooftop Gospel',type:'commercial',pen:.85,quality:null,critic:null,status:'written',writtenMonth:4,monthlyStreams:0,totalStreams:0,decay:0});
      if(s.inbox)s.inbox.invites=[];return null;`);
    await open('mic');await page.click('#panel .choice:has-text("Quick record") >> nth=0');await page.waitForTimeout(3500);await close();
    await open('laptop');await page.click('#panel .choice:has-text("Release") >> nth=0');await page.waitForTimeout(400);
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
  for(const sp of await page.$$eval('.hot-item',a=>a.map(e=>e.dataset.spot))){if(['bed','exit','mic','notebook'].includes(sp))continue;await open(sp);await close();}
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
  for(const era of ['1990s','2020s']){
    await newCareer(era);
    await engine(`s.guide=null;s.month=14;s.fans=20000;s.respect=40;s.cash=40000;s.energy=100;s.actionsLeft=7;
      for(const t of ['Glass House','Paper Weather'])s.songs.push({id:s.nextSongId++,title:t,type:'commercial',pen:.8,quality:null,critic:null,status:'written',writtenMonth:12,monthlyStreams:0,totalStreams:0,decay:0});return null;`);
    const snap=await page.evaluate(k=>localStorage.getItem(k),KEY);
    const restore=async()=>{await page.evaluate(([k,v])=>localStorage.setItem(k,v),[KEY,snap]);await page.reload();await page.waitForTimeout(2200);};
    let screens=0,stuck=0;
    const spots=await page.$$eval('.hot-item',a=>a.map(e=>e.dataset.spot));
    for(const sp of [...spots,'hud-phone']){
      const openIt=async()=>{if(sp==='hud-phone')await page.click('#hud-phone');else await page.click(`.hot-item[data-spot="${sp}"]`);await page.waitForTimeout(800);};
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
    await page.click('.hot-item[data-spot="exit"]');await page.waitForTimeout(500);
    const pins=await page.$$eval('#panel .pin:not([disabled])',a=>a.length);await home('the map');
    for(let i=0;i<pins;i++){await page.click('.hot-item[data-spot="exit"]');await page.waitForTimeout(500);const pin=page.locator('#panel .pin:not([disabled])').nth(i);await pin.click({force:true}).catch(()=>{});await page.waitForTimeout(700);screens++;if(!await home(`map pin ${i}`)){stuck++;await restore();}}
    check(`${era}: crawled ${screens} screens, none a dead end`,!stuck,`${stuck} stuck`);
    check(`${era}: no errors on the crawl`,!errors.length,errors.slice(0,4).join(' | '));
    await shot({path:out+p(`j6-home-${era}.png`)});
  }
}
const RUN={1:j1,2:j2,3:j3,4:j4,5:j5,6:j6},NAMES={1:'Starts',2:'1994 to 2010',3:'A producer\'s invite',4:'A single\'s release',5:'An old save',6:'Back home from everywhere'};
let failed=0;
for(const j of only?[only]:Object.keys(RUN)){
  results.length=0;errors.length=0;console.log(`\n${j}. ${NAMES[j]}${mobile?' (phone)':''}`);
  try{await RUN[j]();}catch(e){check('the journey ran to the end',false,e.message.split('\n')[0]);}
  if(errors.length)check('no errors in the page',false,errors.slice(0,4).join(' | '));
  const bad=results.filter(r=>!r.ok).length;failed+=bad;console.log(`${results.length-bad}/${results.length} ok`);
}
await browser.close();server.kill();
console.log(failed?`\n${failed} failed`:'\nAll journeys pass.');process.exit(failed?1:0);
