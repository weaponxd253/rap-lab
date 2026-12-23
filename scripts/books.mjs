// Checks the money of whole careers: nothing paid twice, nothing counted twice, everything traceable (docs/standing.md).
//   npm run books            YEARS=20 RUNS=2 DIFFICULTY=normal
import os from 'node:os';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {play,WAYS,BUSINESS} from './balance.mjs';
import * as F from '../finance.js';
import * as Rt from '../rights.js';
import * as V from '../voice.js';
import * as Codec from '../save-codec.js';

const sum=(l,f)=>l.reduce((n,x)=>n+f(x),0),MOVES=[['invest','draw']];
// Everything wrong with a career's money, in words. An empty list is a clean one.
export function audit(s){
  const bad=[],say=(ok,text)=>{if(!ok&&bad.length<20)bad.push(text);},l=s.finance.ledger,c=F.check(s);
  say(c.personal===0&&c.company===0&&c.loose===0,`the books don't add up: ${JSON.stringify(c)}`);
  const ids=new Set(),keys=new Map(),moves={};
  for(const e of l){
    const at=`${e.kind} "${e.note}" in month ${e.month}`;
    say(!ids.has(e.id),`entry ${e.id} appears twice`);ids.add(e.id);say(F.KINDS[e.kind],`no such kind: ${at}`);say(Number.isInteger(e.amount),`not whole dollars: ${at}`);
    say(e.note&&!/undefined|NaN|\[object/.test(e.note),`nothing says what it was for: ${at}`);say(V.fits(s,e.note,s.startYear+Math.floor(e.month/12)),`out of its time: ${at}, ${s.startYear+Math.floor(e.month/12)}`);
    if(MOVES[0].includes(e.kind))moves[`${e.kind}:${e.month}`]=(moves[`${e.kind}:${e.month}`]??0)+e.amount;
    // Paid once a month at most: this month's plays, older songs, rent, the clothing company. A label that pays by the quarter
    // sends its own cheque when the statement is in, which the songs' total below checks.
    if(['streaming','living','brand-sales'].includes(e.kind)){if(/^Royalties from /.test(e.note))continue;const k=`${e.kind==='streaming'?e.note:e.kind}:${e.month}`;keys.set(k,(keys.get(k)??0)+1);}
  }
  for(const [k,n]of keys)say(n===1,`${k.split(':')[0]} was paid ${n} times in month ${k.split(':')[1]}`);
  for(const [k,n]of Object.entries(moves))say(n===0,`${k}: money left one account and ${n} didn't reach the other`);
  // A play belongs to a song. Albums add none of their own, so the songs add up to the career.
  const plays=sum(s.songs,x=>x.totalStreams??0),told=s.stats.lifetimeStreams+(s.monthStreams??0);say(Math.abs(plays-told)<=Math.max(5,told*1e-6),`songs were played ${plays} times, and ${told} were paid`);
  // What each song made adds up to the royalties that were paid. A statement still owed, and a label's quarter, count too.
  const songs=sum(s.songs,x=>x.royalties??0),got=sum(l.filter(e=>e.kind==='streaming'),e=>e.amount)+sum(Object.values(s.finance.years??{}),y=>y['personal:streaming']??0)+(s.deal?.unpaid??0)+sum([s.deal,...(s.pastDeals??[])].filter(Boolean),d=>d.recouped??0);say(Math.abs(songs-got)<=Math.max(5e3,got*.002),`songs made ${songs} in royalties, and ${got} was paid or went to an advance`);
  for(const x of s.songs)if(x.split){say(sum(x.split,y=>y.share)===100,`"${x.title}" is split ${sum(x.split,y=>y.share)}%`);say(x.split[0].share>=Rt.LEAST,`"${x.title}" leaves you ${x.split[0].share}%`);}
  for(const x of s.songs)say((x.sold??0)>=0&&(x.sold??0)<=1,`"${x.title}" was sold ${x.sold} times over`);
  for(const x of s.holdings?.owned??[])say(x.share>0&&x.share<=1,`you own ${x.share} of ${x.name}`);
  for(const d of [s.deal,...(s.imprint?.roster??[])].filter(Boolean))say((d.balance??0)>=0,`an advance was paid back ${-d.balance} too much`);
  say(JSON.stringify(Codec.decode(Codec.encode(s)))===JSON.stringify(s),'the save doesn\'t come back the same');
  return bad;
}
const self=fileURLToPath(import.meta.url),years=Number(process.env.YEARS??20),difficulty=process.env.DIFFICULTY??'normal';
if(process.argv[2]==='audit'){for(const [id,run,way]of JSON.parse(process.argv[3])){const s=play(id,run,{years,difficulty,business:way,keep:true}).state;process.send({name:`${id}, ${way??'does everything'}`,entries:s.finance.ledger.length,bad:audit(s)});}process.disconnect();}
else if(process.argv[1]===self){
  // Each kind of career its own way, and every way of doing business at least once.
  const jobs=[...Object.entries(WAYS).map(([id,w],i)=>[id,i,w]),...Object.keys(BUSINESS).map((w,i)=>[Object.keys(WAYS)[(i+2)%7],i+1,w]),['superstar',2,null]],n=Math.min(os.availableParallelism(),jobs.length);let wrong=0;
  await Promise.all(Array.from({length:n},(_,c)=>new Promise((ok,no)=>{const p=fork(self,['audit',JSON.stringify(jobs.filter((_,i)=>i%n===c))]);p.on('message',m=>{if(m.bad.length)wrong++;console.log(`${m.bad.length?'FAIL':'ok  '} ${m.name}: ${m.entries.toLocaleString('en-US')} payments${m.bad.map(b=>`\n     - ${b}`).join('')}`);});p.on('exit',code=>code?no(new Error(`worker ${c} failed`)):ok());})));
  console.log(wrong?`\n${wrong} careers have something wrong with their money.`:`\nEvery payment in ${jobs.length} careers is accounted for.`);process.exitCode=wrong?1:0;
}
