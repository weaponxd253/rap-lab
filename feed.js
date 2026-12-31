// The public feed: one stream of public events, shown the way each year shows it. docs/career-mode.md section 15D.
// Every item comes from something that happened in the career: your releases, the press, the city's news, interviews,
// viral moments, a fan's first reaction, and your own posts. Nothing is invented to fill space.
// Only your posts, followers and what posting has done are stored (state.feed); the rest is read from where it already lives,
// so older saves show their history as soon as they load.
import * as Dialogue from './dialogue.js';
import * as E from './era.js';
import * as Tech from './tech.js';
import * as V from './voice.js';
import * as Img from './image.js';
import {OUTLETS as PRESS} from './media.js';
import {rival,relation,change,news,DAY_ONE} from './rivals.js';
import {outlet as ivOutlet} from './interview.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const VERSION=1;
export const POSTS_PER_MONTH=2;   // posts that count each month
export const REPEAT=.6;           // each repeat of a kind within three months gives this much of the last
export const LIMIT=40;

// Where people hear about rap, by year.
export const PLATFORMS=[
  {id:'bulletin',from:0,name:'The scene',tab:'Scene',about:'Flyers on the record store board, word at the jams, and shout-outs on the radio. News takes weeks, and it stays local.',lag:1},
  {id:'magazine',from:1990,name:'Magazines and radio',tab:'Scene',about:'Letters pages, the music magazines and the radio. News takes a month or two to go round.',lag:1},
  {id:'forum',from:1998,name:'The Cipher Boards',tab:'Forums',about:'The heads argue about the city\'s rappers on internet forums all night. Threads move in a month.',lag:1},
  {id:'social',from:2008,name:'The Wave',tab:'The Wave',about:'Your fans follow you directly. Post, and people see it in days.',lag:0,posting:true},
  {id:'wave',from:2020,name:'The Wave',tab:'The Wave',about:'Posts, reposts, clips and comments. News moves in hours.',lag:0,posting:true,full:true},
  {id:'circuit',from:2033,name:'The Circuit',tab:'Circuit',about:'Everything resonates across the circuits the moment it happens.',lag:0,posting:true,full:true}
];
// The year's platform. Online ones (the forums and after) need a computer that's online or a smartphone (tech.js):
// without one you hear about yourself the way the street does. A year given on its own is the year's platform.
export const ONLINE_FROM=1998;
export function platform(state,year=null){
  const offline=year==null&&!Tech.online(state);year??=E.year(state);
  return [...PLATFORMS].reverse().find(p=>year>=p.from&&!(offline&&p.from>=ONLINE_FROM));
}
// Followers exist once the feed does.
export const social=state=>platform(state).posting===true;

export function ensure(state){
  state.feed??={version:VERSION,posts:[],followers:null,lastFans:state.fans,recent:{},seen:-1};
  const f=state.feed;
  if(social(state)&&f.followers==null){f.followers=Math.round(state.fans*.3);f.since=state.month;}
  return f;
}
const you=state=>state.build.name.trim()||'THE UNKNOWN';
const handleOf=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'');
const forumName=(name,r)=>`${name.replace(/[^A-Za-z0-9]+/g,'_')}${Math.floor(r()*90)+10}`;

// ---------- your posts ----------
// What you can post. need(state): why not, or null. Each gives followers, hype and a few fans, less each repeat.
export const POSTS={
  tease:{label:'Tease the next one',detail:'A snippet of something unreleased. The next release reaches a little further.',
    lines:['Something\'s coming.','Been in the studio all month. You\'re not ready.','Snippet. Full thing soon.','Dropping this when it\'s right.'],
    need:state=>state.songs.some(s=>s.status==='recorded'||s.status==='scheduled')?null:'Record something first'},
  studio:{label:'Behind the scenes',detail:'The studio, the notebook, the process. Fans who feel close stay loyal.',
    lines:['Late night. Notebook full.','Process.','Third take. Getting there.','The bedroom studio did not sign up for this.'],need:()=>null},
  thanks:{label:'Thank the fans',detail:'Loyalty and goodwill. Small, and it adds up.',
    lines:['Couldn\'t do any of this without y\'all. Real talk.','Every one of you who ran it up: thank you.','Grateful.','Appreciate everybody showing love this month.'],need:()=>null},
  clip:{label:'Share a clip',detail:'Your best moment from a recent interview. Clips travel.',
    lines:['In case you missed it.','Said what I said.','Full interview out now.'],
    need:state=>!E.has(state,'video-podcasts')?'Nobody films interviews yet':!lastInterview(state)?'Do an interview first':null},
  callout:{label:'Call someone out',detail:'Hype and attention, and controversy. They may answer.',
    lines:['Funny how {rival} only talks when I\'m winning.','{rival}, say it to my face.','Some of y\'all ({rival}) should stick to features.','I see you {rival}. Everybody sees you.'],
    need:state=>target(state)?null:'Nobody to call out'}
};
export function lastInterview(state){return (state.media?.press??[]).find(p=>state.month-p.month<=3)??null;}
// Who a callout is aimed at: your hottest rivalry, never your day one.
export function target(state){
  const rel=state.rivals?.rel??{};
  return Object.entries(rel).filter(([id,r])=>id!==DAY_ONE&&r.intensity>=10).sort((a,b)=>b[1].intensity-a[1].intensity)[0]?.[0]??null;
}
export const postsThisMonth=state=>(state.feed?.posts??[]).filter(p=>p.month===state.month).length;
export function postBlocked(state,kind){
  if(!social(state))return 'Not until the social feed exists';
  if(postsThisMonth(state)>=POSTS_PER_MONTH)return 'Two posts a month is plenty. More gets ignored.';
  return POSTS[kind]?.need(state)??null;
}
// How much a repeat is worth: the same kind of post within three months counts less each time.
export function repeatFactor(state,kind){const n=(ensure(state).recent[kind]??[]).filter(m=>state.month-m<3).length;return REPEAT**n;}
export function post(state,kind){
  const why=postBlocked(state,kind);if(why)throw new Error(why);
  const f=ensure(state),k=repeatFactor(state,kind),r=V.seeded(`post:${state.artistId??''}:${state.month}:${f.posts.length}`);
  (f.recent[kind]=(f.recent[kind]??[]).filter(m=>state.month-m<3)).push(state.month);
  const era=E.rules(state),reach=(f.followers*.03+state.fans*.01+200)*k*era.reach;
  const gain={followers:Math.round(reach),fans:Math.round(reach*.15),hype:Math.round(2*k*10)/10};
  let text=V.choose(state,POSTS[kind].lines,r,POSTS[kind].lines[0]),extra=null;
  if(kind==='tease'){const s=state.songs.find(x=>x.status==='recorded'||x.status==='scheduled');s.teased=true;extra={song:s.title};}
  if(kind==='thanks'){state.loyalty=clamp(state.loyalty+1.5*k,0,100);Img.shift(state,{sentiment:1.5*k});}
  if(kind==='studio'){state.loyalty=clamp(state.loyalty+1*k,0,100);}
  if(kind==='clip'){const iv=lastInterview(state);extra={quote:iv.quote,outlet:ivOutlet(iv.outlet)?.name};gain.followers=Math.round(gain.followers*1.5);gain.fans*=2;}
  if(kind==='callout'){
    const id=target(state),rv=rival(id);text=V.fill(text,{rival:`@${handleOf(rv.name)}`});extra={rival:id};
    gain.hype*=2;change(relation(state,id),{intensity:6*k,attention:8});
    const heat=Img.shift(state,{controversy:6,sentiment:-1},{kind:'callout',why:`Called out ${rv.name} online.`});
    news(state,`${rv.name} answered ${you(state)} online.`,{by:id,kind:'reply'});
    extra.viral=Img.rollViral(state,Img.ensure(state).controversy*heat,`Calling out ${rv.name}`,`callout:${f.posts.length}`);
  }
  f.followers+=gain.followers;state.fans+=gain.fans;state.hype=clamp(state.hype+gain.hype,0,100);
  const p={id:`me:${state.month}:${f.posts.length}`,month:state.month,kind,text,extra,gain,k};
  f.posts.unshift(p);f.posts.length=Math.min(f.posts.length,30);
  return p;
}

// ---------- the month ----------
// Followers follow the fans, and the moments that went viral; a quiet account slowly loses a few.
export function monthly(state){
  const f=ensure(state),before=f.lastFans??state.fans;f.lastFans=state.fans;
  if(f.followers==null)return 0;
  let gain=Math.max(0,state.fans-before)*.45;
  for(const v of state.image?.viral??[])if(v.month===state.month-1)gain+=v.fans*1.5;
  const quiet=!f.posts.some(p=>state.month-p.month<=3);
  const n=Math.round(gain-(quiet?f.followers*.01:0));f.followers=Math.max(0,f.followers+n);
  return n;
}
// Teased songs reach a little further when they come out.
export const teaser=song=>song.teased?1.08:1;

// ---------- the stream ----------
const ROTATE=(r,list)=>list[Math.floor(r()*list.length)];
const RIVAL_LINES={
  drop:['New one out now. Go get it.','It\'s out. Run it up.','Been waiting on this one. Out now.','{title}. Out now.'],
  diss:['{you} knows what this is about.','Since {you} wants to talk. Go listen.','{title}. That\'s all I\'m saying.'],
  reply:['Saw what {you} said. Cute.','Keep my name out your posts, {you}.','I don\'t argue online. See you on wax.','{you} is trending off my name again.']
};
// Engagement, seeded by the item so it never changes on reopening.
function stats(state,id,reach,p){
  if(p.id==='bulletin'||p.id==='magazine')return null;
  const r=V.seeded(`stats:${id}`),base=Math.max(3,reach)*(.004+r()*.02);
  if(p.id==='forum')return {replies:Math.max(1,Math.round(Math.sqrt(base)*2))};
  return {likes:Math.round(base),comments:Math.round(base*(.03+r()*.05)),reposts:p.full?Math.round(base*(.05+r()*.1)):null};
}
// Everything public, as this year shows it: newest first, each out once its news has travelled.
export function items(state){
  const p=platform(state),f=ensure(state),out=[],name=you(state),me={kind:'you',name,handle:`@${handleOf(name)}`};
  const visible=m=>m+p.lag<=state.month;
  // Your releases.
  const albums=new Map((state.albums??[]).map(a=>[a.id,a]));
  for(const s of state.songs.filter(x=>x.status==='released'&&x.releasedMonth!=null&&!x.album)){
    if(!visible(s.releasedMonth))continue;
    const fan=s.reactions?.feed?.[0];
    out.push(release(state,p,me,`song:${s.id}`,s.releasedMonth,s.title,s.monthlyStreams+state.fans));
    if(fan&&p.id!=='bulletin')out.push({id:`fan:${s.id}`,month:s.releasedMonth,kind:'fan',author:{kind:'fan',name:fan.handle,handle:fan.handle.startsWith('@')?fan.handle:null},text:fan.text,stats:stats(state,`fan:${s.id}`,(fan.likes??10)*200,p)});
  }
  for(const a of albums.values())if(visible(a.month))out.push(release(state,p,me,`album:${a.id}`,a.month,a.title,a.streams+state.fans,true));
  // The press: Flashline is Imani Cole once there's a feed; the other outlets post as themselves.
  for(const s of (state.press?.stories??[]).filter(x=>x.due<=state.month)){
    const o=PRESS[s.outlet];if(!o)continue;
    const imani=s.outlet==='flashline'&&p.posting;
    out.push({id:`press:${s.id}`,month:s.due,kind:'press',author:imani?{kind:'press',name:o.face.name,handle:'@imanicole',portraits:o.face.portraits,role:'Flashline'}:{kind:'outlet',name:o.name,handle:p.posting?`@${handleOf(o.name)}`:null,portraits:o.face?.portraits??null},
      text:s.headline,body:s.body,tone:s.tone,stats:stats(state,s.id,state.fans*.5+5000,p)});
  }
  // The city: rivals speak for themselves once they can post; before that it's what people say.
  for(const n of (state.rivals?.news??[]))if(visible(n.month)){
    const rv=n.by?rival(n.by):null,own=rv&&p.posting&&RIVAL_LINES[n.kind];
    const id=`city:${n.month}:${handleOf(n.text).slice(0,24)}`,r=V.seeded(id);
    const text=own?V.fill(V.choose(state,RIVAL_LINES[n.kind],r,RIVAL_LINES[n.kind][0]),{you:me.handle,title:n.title?`"${n.title}"`:'New one'}):n.text;
    out.push({id,month:n.month,kind:own?'rival':'city',author:own?{kind:'rival',name:rv.name,handle:`@${handleOf(rv.name)}`,portraits:rv.portraits}
      :{kind:'scene',name:p.id==='forum'?forumName(ROTATE(r,['cipher','boombox','tape','backpack','rhymes']),r):p.posting?'City Rap Daily':p.id==='magazine'?'Word around town':'Word on the street',handle:p.posting?'@cityrapdaily':null},
      text,stats:stats(state,id,(state.rivals?.cast?.[n.by]?.fans??rv?.fans??40000)*.5,p)});
  }
  // Interviews: a clip once interviews are filmed, a quote people repeat before that.
  for(const iv of state.media?.press??[])if(visible(iv.month)&&iv.quote){
    const o=ivOutlet(iv.outlet),clip=E.has(state,'video-podcasts');
    out.push({id:`iv:${iv.month}:${iv.outlet}`,month:iv.month,kind:clip?'clip':'quote',author:clip?{kind:'outlet',name:o?.name??'Radio',handle:`@${handleOf(o?.name??'radio')}`}:{kind:'scene',name:`Heard on ${o?.name??'the radio'}`},
      text:clip?`${name} on ${o?.name}: "${iv.quote}"`:`"${iv.quote}"`,clip,stats:stats(state,`iv:${iv.month}:${iv.outlet}`,(iv.fans??100)*80,p)});
  }
  // Moments that spread.
  for(const v of state.image?.viral??[])if(visible(v.month))out.push({id:`viral:${v.month}:${handleOf(v.what)}`,month:v.month,kind:'viral',author:{kind:'scene',name:p.posting?'Trending':'All over the city'},
    text:`${v.what} ${v.local?'is all anyone in the city talks about.':'is everywhere.'}`,stats:stats(state,`viral:${v.month}`,v.fans*20,p)});
  // What listeners say about where you are now (dialogue.js).
  for(const x of Dialogue.lines(state,'feed'))if(visible(x.month)){const r=V.seeded(`who:${x.n}`),nick=ROTATE(r,['northside','rewind','tapedeck','lowend','cornerstore','b_side']);out.push({id:`said:${x.n}`,month:x.month,kind:'fan',author:{kind:'fan',name:p.posting?`@${nick}${Math.floor(r()*99)}`:p.id==='bulletin'?'Word on the street':p.id==='magazine'?'Letter to the editor':forumName(nick,r),handle:p.posting?`@${nick}`:null},text:x.text,stats:stats(state,`said:${x.n}`,state.fans*.05+200,p)});}
  // Your own posts.
  for(const x of f.posts)out.push({id:x.id,month:x.month,kind:'post',author:me,text:x.text,extra:x.extra,mine:true,stats:stats(state,x.id,(f.followers??0)*.4+x.gain.followers*3,p)});
  return out.sort((a,b)=>b.month-a.month||(b.mine?1:0)-(a.mine?1:0)).slice(0,LIMIT);
}
function release(state,p,me,id,month,title,reach,album=false){
  const what=album?'album':'single';
  const text={bulletin:`New ${me.name} ${album?'album':'record'}, "${title}". Ask for it at the record store.`,
    magazine:`"${title}" by ${me.name} is on the radio this month.`,
    forum:`${me.name} - "${title}" (${what} discussion thread)`}[p.id]??`"${title}" out now.`;
  return {id,month,kind:'release',author:p.posting?me:{kind:'scene',name:p.id==='forum'?forumName('newmusic',V.seeded(id)):p.id==='magazine'?'On the radio':'Record store board'},text,mine:p.posting,stats:stats(state,id,reach,p)};
}
// Following: you, the rivals you know, and Imani Cole.
export function following(state,list=items(state)){
  const known=new Set(Object.keys(state.rivals?.rel??{}).map(id=>rival(id)?.name));
  return list.filter(i=>i.author.kind==='you'||i.author.kind==='press'||(i.author.kind==='rival'&&known.has(i.author.name)));
}
export function unseen(state){const f=ensure(state);return items(state).filter(i=>i.month>f.seen&&!i.mine).length;}
export function markSeen(state){ensure(state).seen=state.month;}
