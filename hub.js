// The quick way around (docs/career-flow.md): everything in the game under five headings. The objects in the room do the
// same things for anyone who would rather walk. Pure: names, costs and where each entry goes; play.js opens it.
import * as C from './career.js';
import * as Nx from './next.js';
import * as A from './apartment.js';
import * as E from './era.js';
import * as Live from './live.js';
import * as B from './beats.js';
import * as Hold from './holdings.js';
import * as Living from './living.js';
import * as Fashion from './fashion.js';
import * as Disputes from './disputes.js';
import * as Standing from './standing.js';
import * as Charts from './charts.js';
import * as Biz from './business.js';
import * as Cal from './calendar.js';
import * as Tech from './tech.js';
import * as Box from './inbox.js';

// spot: the object in the room that opens the same thing. action: what it costs once you commit; looking is always free.
const TREE=[
  {id:'create',label:'Create',icon:'activities/write',items:[
    {id:'write',label:'Write a song',icon:'activities/write',action:'write',spot:'notebook'},
    {id:'record',label:'Record',icon:'activities/record',action:'record',spot:'mic'},
    {id:'beats',label:'Instrumentals',icon:'activities/listen',detail:s=>`${B.unused(s).length} in your stash`},
    {id:'album',label:'Album studio',icon:'activities/mix',detail:()=>'Order the tracks'},
    {id:'gear',label:'Your studio',icon:'pins/studio',detail:()=>'Gear for the bedroom'}]},
  {id:'career',label:'Career',icon:'activities/release',items:[
    {id:'desk',icon:'activities/release',spot:'laptop',label:'Songs and releases',detail:s=>{const n=s.songs.filter(x=>x.status==='recorded').length;return n?`${n} ready to release`:'Your catalog';}},
    {id:'campaign',label:'Promotion',icon:'activities/promote',detail:s=>s.rollout?`Rolling out "${s.rollout.title}"`:'Campaigns and rollouts'},
    {id:'money',label:'Finances',icon:'activities/money',detail:()=>'What came in, what went out'},
    {id:'contracts',label:'Contracts',icon:'activities/contract',detail:s=>{const n=s.labels?.offers?.length??0;return n?`${n} ${n===1?'offer':'offers'} to read`:s.deal?'Your deal':'Labels and offers';}},
    {id:'rights',label:'Rights',icon:'activities/deal',detail:()=>'Who owns what'},
    {id:'team',label:'Management',icon:'pins/manager',detail:()=>'The people who work for you'},
    {id:'house',label:s=>s.imprint?.name??'Your label',icon:'pins/label',detail:()=>'Artists and projects',show:s=>!!s.imprint},
    {id:'holdings',label:'Investments',icon:'apps/money',detail:()=>'What you own besides music',show:s=>Hold.open(s)},
    {id:'disputes',label:'Disputes',icon:'pins/lawyer',detail:s=>`${Disputes.view(s).open.length} open`,show:s=>Disputes.view(s).open.length>0},
    {id:'career',label:'How it\'s going',icon:'apps/analytics',detail:s=>Standing.view(s).now?.label??'Your career so far'}]},
  {id:'connect',label:'Connect',icon:'activities/message',items:[
    {id:'phone',icon:'activities/message',spot:'phone',label:s=>name(s,'phone'),detail:()=>'Messages and invites'},
    {id:'feed',label:s=>E.year(s)<2004?'The word outside':'Your feed',icon:'apps/community',detail:()=>'What people are saying'},
    {id:'media',label:'Interviews',icon:'activities/interview',action:'interview'},
    {id:'people',label:'Collaborations',icon:'activities/collab',detail:()=>'Producers and people you know'},
    {id:'rivals',label:'Rivalries',icon:'pins/battle',detail:()=>'Who has a problem with you'}]},
  {id:'lifestyle',label:'Lifestyle',icon:'activities/rest',items:[
    {id:'bed',label:'Rest',icon:'activities/rest',action:'rest',spot:'bed'},
    {id:'wardrobe',label:'Wardrobe',icon:'pins/merch',spot:'wardrobe',detail:s=>Fashion.view(s).identity?.label??'What you\'re wearing'},
    {id:'barber',label:'Barbershop',icon:'pins/downtown',detail:()=>'A cut, a color, the news'},
    {id:'calendar',label:'Calendar',icon:'activities/calendar',spot:'calendar',detail:()=>'Three months ahead'},
    {id:'magazines',label:'Magazines',icon:'apps/news',spot:'magazines',detail:()=>'Reviews and press'},
    {id:'radio',icon:'pins/radio',spot:'radio',label:s=>name(s,'radio'),detail:s=>`News and ${Charts.form(s).name}`},
    {id:'plaques',label:'Plaques',icon:'plaques/gold-single',spot:'plaques',detail:()=>'What you\'ve earned'},
    {id:'living',label:'Your home',icon:'hud/home',detail:s=>Living.home(s)==='apartment'?'Rent, buy or move':Living.kind(Living.home(s)).label}]},
  {id:'city',label:'City',icon:'activities/travel',items:[
    {id:'exit',label:'City map',icon:'activities/travel',spot:'exit',detail:()=>'Everywhere you can go'},
    {id:'venue',label:s=>(n=>n[0].toUpperCase()+n.slice(1))(Live.tonight(s).name??'The Underground'),icon:'pins/club',action:'perform'},
    {id:'tour',label:'Touring',icon:'pins/arena',detail:s=>s.tour?.status==='road'?'On the road':'Plan a run of dates'},
    {id:'studios',label:'Studios',icon:'pins/studio',action:'record'},
    {id:'labels',label:'Record labels',icon:'pins/label-hq',detail:()=>'Who\'s watching you'},
    {id:'merch',label:'Merch and sponsors',icon:'pins/merch',detail:()=>'What you sell, who pays you'},
    {id:'shops',label:'Fashion district',icon:'pins/merch',detail:s=>Fashion.weekBlocked(s)===null?'Fashion week is on':'Clothes, shoes, jewelry, a stylist'},
    {id:'shop',label:'Electronics store',icon:'pins/downtown',detail:()=>'Phones and computers'}]}
];
const name=(state,id)=>A.objects(state).find(o=>o.id===id)?.label??id;
export function menus(state){
  const here=new Set(A.present(state).map(o=>o.id));
  return TREE.map(c=>({id:c.id,label:c.label,icon:c.icon,items:c.items.filter(i=>(!i.show||i.show(state))&&(!i.spot||here.has(i.spot))).map(i=>{
    const why=i.action?C.blocked(state,i.action):null;
    return {id:i.id,spot:i.spot??null,icon:i.icon,label:typeof i.label==='function'?i.label(state):i.label,detail:i.action?Nx.cost(state,i.action):i.detail(state),free:!i.action,why};})}));
}

// Everything waiting on you, in one list and most pressing first. Unread messages stay on the phone, which counts its own.
// go: a place (a string, like the menus) or what business.js says to open.
export function needs(state){
  const w=C.weekIndex(state),unread=new Set(Box.openInvites(state).filter(x=>x.unread).map(x=>x.id)),talk=new Set(Box.threads(state).filter(t=>t.unread).map(t=>t.id)),left=n=>n<=w?'This week is the last chance.':n===w+1?'Next week is the last chance.':`Open for ${n-w} more weeks.`;
  const due=Cal.appointments(state).filter(a=>a.kind!=='meeting'&&!a.blocked&&!unread.has(a.invite)).map(a=>({id:a.id,title:a.title,detail:`${a.accepted?'You said yes. ':''}${left(a.last)} ${a.cost}.`,urgent:a.last<=w,
    icon:`assets/ui/activities/${{interview:'interview',showcase:'perform',producer:'listen'}[a.kind]}.webp`,go:a.kind==='interview'?`interview:${a.ref}`:a.kind==='producer'?`beats:${a.ref}`:'labels'}));
  const fresh=Tech.unseen(state).map(n=>({id:`tech:${n.device.id}`,title:`New in the shops: ${n.device.short.toLowerCase()}`,detail:Tech.noticeText(n.device),urgent:false,icon:'assets/ui/pins/downtown.webp',go:'shop'}));
  const all=[...due,...Biz.open(state).filter(x=>!talk.has(x.go?.thread))];
  return [...all.filter(x=>x.urgent),...all.filter(x=>!x.urgent),...fresh];
}
