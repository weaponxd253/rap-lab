// The artist creator, driven like a player: node scripts/creator-check.mjs (about 20 s)
import {createRequire} from 'node:module';import {spawn} from 'node:child_process';
const {chromium}=createRequire(import.meta.url)('playwright'),PORT=Number(process.env.PORT??3490),sv=spawn('node',['server.mjs'],{env:{...process.env,PORT},stdio:'ignore'});await new Promise(r=>setTimeout(r,900));const b=await chromium.launch();
const U=`http://localhost:${PORT}/#new`,ok=(n,v,x='')=>{if(!v)process.exitCode=1;console.log(v?'ok  ':'FAIL',n,v?'':x);};
try{const c=await b.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok('no page errors',false,e.message));
await p.goto(U);await p.waitForTimeout(1200);
const pos=()=>p.$eval('#cc-sprite',e=>e.style.backgroundPosition);const a=await pos();await p.waitForTimeout(500);ok('still under reduced motion',a===await pos());await p.click('#cc-tools button:nth-child(2)');await p.waitForTimeout(250);ok('walks when asked',a!==await pos());
// quick clicks: final state wins
for(const k of ['path-own','fit-F1','fit-M1','face-m1','fit-F1'])await p.click(`[data-key=${k}]`);
for(let i=0;i<12;i++)await p.click('#create-surprise');await p.click('#create-next');for(let i=0;i<12;i++)await p.click('#create-surprise');await p.click('#create-next');for(let i=0;i<25;i++)await p.click('#create-surprise');await p.waitForTimeout(2500);
const agree=()=>p.evaluate(async()=>{const W=await import('/wardrobe.js'),A=await import('/artist-wear.js');const k=Object.keys(localStorage).map(k=>[k,JSON.parse((v=>{try{JSON.parse(v);return v}catch{return 'null'}})(localStorage[k]))]).find(([k,v])=>v?.v===2&&v.outfit)[1];const l=await A.ready(W.startBuild(k.build,k.outfit,k.body)),u=s=>document.getElementById(s).style.backgroundImage.slice(5,-2);return [u('cc-portrait')===l.portraits||new URL(u('cc-portrait'),location).href===new URL(l.portraits,location).href,u('cc-sprite')===l.sprite||new URL(u('cc-sprite'),location).href===new URL(l.sprite,location).href,k];});
let r=await agree();ok('both pictures show the last choice',r[0]&&r[1],JSON.stringify(r.slice(0,2)));
const before=JSON.stringify([r[2].outfit,r[2].body]);await p.reload();await p.waitForTimeout(1500);r=await agree();ok('reload keeps it',JSON.stringify([r[2].outfit,r[2].body])===before&&r[0]&&r[1]);
await p.click('#create-next');await p.click('#create-next');ok('asks for a name',/name/i.test(await p.textContent('#create-hint')));
await p.fill('#stage-name','Test One');await p.click('#create-next');ok('asks for a direction',/direction/i.test(await p.textContent('#create-hint')));
await p.click('.preset-card >> nth=1');await p.click('#create-next');await p.waitForTimeout(500);await p.click('#create-next');await p.waitForTimeout(3000);ok('career starts',(await p.evaluate(()=>location.hash)).startsWith('#career'));
await p.goto('about:blank');await p.goto(U);await p.waitForTimeout(1500);ok('saved artist offered',await p.isVisible('#saved-select'));await p.click('.load-saved button');await p.waitForTimeout(1500);r=await agree();ok('saved artist comes back dressed the same',JSON.stringify([r[2].outfit,r[2].body])===before,JSON.stringify([r[2].outfit,r[2].body])+' / '+before);
// an unfinished artist from the old five steps
await p.evaluate(()=>{const k=Object.keys(localStorage).find(k=>{try{return JSON.parse(localStorage[k])?.v===2}catch{return false}}),d=JSON.parse(localStorage[k]);d.build.look='flannel';delete d.build.start;delete d.build.wear;d.build.name='Old Draft';localStorage[k]=JSON.stringify({step:3,visited:3,build:d.build,preset:'custom',ambition:'balanced',difficulty:'normal',sourceId:null});});
await p.reload();await p.waitForTimeout(1500);r=await agree();ok('old draft opens on step 1 with its look',r[2].step===0&&r[2].build.name==='Old Draft'&&await p.getAttribute('[data-look=flannel]','aria-checked')==='true');
}catch(e){ok('finished',false,e.message.slice(0,300));}finally{await b.close();sv.kill();}
