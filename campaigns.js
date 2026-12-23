// Release campaigns: the channels a year allows, what each costs, and how much it adds to a release.
// docs/career-mode.md section 15G. Campaigns boost what the song already does; they never buy streams.
// An independent (or distributed) artist books channels for the next release; a label runs its own and you see what it chose.
import * as E from './era.js';
import * as Music from './music-world.js';
import * as Img from './image.js';
import * as Feed from './feed.js';
import {discounted,stature,changeRespect,addLog} from './career.js';
import * as Books from './finance.js';
import * as Team from './team.js';
import {runsOwn} from './deal-types.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const round=Math.round;
// base: the price at up to 100K fans, before the budget and Business IQ. push: extra new listeners at a perfect fit.
// key: the era rule that weights the channel (radio, physical or digital). fit: by song type (1 when not listed).
// breakout: how much it multiplies the odds. effects: once per release, scaled by the budget.
export const CHANNELS={
  radio:{label:'Radio promotion',from:0,to:null,base:8000,push:.07,key:'radio',fit:{commercial:1.25,lyrical:.8,storytelling:.9,experimental:.7},
    effects:{mainstream:2},blurb:'Spins on the big stations. Strongest before streaming.'},
  street:{label:'Street team and flyers',from:0,to:null,base:2500,push:.03,key:'physical',fit:{diss:1.2},
    effects:{street:2,hype:2},blurb:'Posters, clubs, mixtapes hand to hand. Local fans and street credibility.'},
  magazine:{label:'Music magazine campaign',from:0,to:2012,base:12000,push:.03,key:'physical',fit:{lyrical:1.2,storytelling:1.2,commercial:.9},
    effects:{respect:1.5,critic:3},blurb:'Ads, a feature, a review copy on every desk. Respect, and kinder critics.'},
  blog:{label:'Music blog campaign',from:2003,to:2016,base:5000,push:.06,key:'digital',fit:{lyrical:1.2,experimental:1.3,commercial:.8},
    effects:{respect:1,street:1},blurb:'Premieres on the blogs the heads read.'},
  social:{label:'Social media campaign',from:2008,to:null,base:9000,push:.07,key:'digital',fit:{commercial:1.2,lyrical:.9},
    effects:{followers:.04},blurb:'Ads and posts on The Wave. Followers and discovery.'},
  viral:{label:'Viral video campaign',from:2014,to:null,base:25000,push:.03,breakout:1.6,key:'digital',fit:{commercial:1.2,experimental:1.2,lyrical:.7,storytelling:.8},
    effects:{mainstream:1},blurb:'Creators, a dance, a moment. Better odds of a breakout.'},
  livestream:{label:'Livestream promotion',from:2016,to:null,base:6000,push:.02,key:'digital',fit:{},
    effects:{loyalty:3,followers:.02},blurb:'Go live for the release. Loyalty and followers.'},
  immersive:{label:'Immersive digital concert',from:2033,to:null,base:150000,push:.14,breakout:1.25,key:'digital',fit:{},
    effects:{loyalty:2,hype:5,mainstream:3,followers:.03},blurb:'A release-night presence. Everything, at a price.'}
};
// The budget: what you pay, and what you get for it.
export const LEVELS={
  light:{label:'Light',cost:.5,effect:.6},
  standard:{label:'Standard',cost:1,effect:1},
  heavy:{label:'Heavy',cost:2.2,effect:1.45}
};
export const REFUND=.8;
// What each label spends its marketing on, in order of preference.
export const LABEL_PLANS={
  sterling:['radio','social','magazine','viral','immersive','street'],
  neon:['social','viral','livestream','immersive','radio','street'],
  crown:['street','radio','magazine','blog','social','livestream'],
  foundation:['magazine','blog','street','livestream','radio','social'],
  crossline:['blog','social','radio','viral','magazine','street'],
  'iron-crown':['street','radio','magazine','social','viral','livestream'],
  'dynasty-cash':['viral','social','radio','street','immersive','magazine'],
  freehold:['blog','street','livestream','social','magazine','radio']
};

export const open=(state,id,year=E.year(state))=>{const c=CHANNELS[id];return year>=c.from&&(c.to==null||year<=c.to);};
export const available=state=>Object.keys(CHANNELS).filter(id=>open(state,id));
export const independent=state=>runsOwn(state.deal);
export const channelCost=(state,id,level='standard')=>discounted(state,CHANNELS[id].base*LEVELS[level].cost*stature(state)*(1-.15*Team.power(state,'marketing')),250);
// The total is the sum of the channels' prices: exactly what's charged.
export const cost=(state,channels,level='standard')=>channels.reduce((n,id)=>n+channelCost(state,id,level),0);

export function blocked(state,channels,level='standard'){
  if(!independent(state))return 'Your label handles marketing.';
  if(state.rollout)return `You're rolling out "${state.rollout.title}". That is the campaign.`;
  if(state.campaign)return 'A campaign is already booked for your next release.';
  if(!channels.length)return 'Pick at least one channel.';
  if(!LEVELS[level])return 'Pick a budget.';
  const closed=channels.find(id=>!CHANNELS[id]||!open(state,id));if(closed)return `${CHANNELS[closed]?.label??'That channel'} isn't open this year.`;
  const total=cost(state,channels,level);return state.cash<total?`Costs $${total.toLocaleString('en-US')}.`:null;
}
// Paid now, spent on the next release (single or album).
export function book(state,channels,level='standard'){
  const why=blocked(state,channels,level);if(why)throw new Error(why);
  const total=cost(state,channels,level);
  Books.post(state,-total,'marketing','Campaign for your next release');state.campaign={channels:[...new Set(channels)],level,cost:total,month:state.month};
  addLog(state,`Booked a ${LEVELS[level].label.toLowerCase()} campaign for your next release (${channels.map(id=>CHANNELS[id].label.toLowerCase()).join(', ')}): $${total.toLocaleString('en-US')}.`,'info');
  return state.campaign;
}
export function cancel(state){
  const c=state.campaign;if(!c)return 0;
  const back=round(c.cost*REFUND);Books.post(state,back,'refund','Cancelled a campaign');state.campaign=null;
  addLog(state,`Cancelled the campaign. $${back.toLocaleString('en-US')} back.`,'info');return back;
}

// ---------- what a campaign does to a song ----------
// How well a channel suits this song this year: the song type's fit times the era's weight for that kind of channel.
export const fit=(state,id,song)=>(CHANNELS[id].fit[song?.type]??1)*E.weight(state,CHANNELS[id].key)*Music.marketingFactor(state,id);
// Better songs get more from the same money; bigger artists get less.
const quality=song=>.4+.9*(song?.quality??60)/100;
const size=state=>1/Math.sqrt(1+state.fans/3e6);
// Booked with an announcement, the campaign has a month to build.
const timing=song=>song?.status==='scheduled'||song?.prep?1.15:1;
// Extra new listeners. Each channel after the first adds 10% less, since they reach some of the same people.
export function pushFor(state,song,channels,level='standard'){
  const each=channels.map(id=>CHANNELS[id].push*fit(state,id,song)).sort((a,b)=>b-a);
  const sum=each.reduce((n,p,i)=>n+p*Math.max(.5,1-.1*i),0);
  return sum*quality(song)*size(state)*timing(song)*LEVELS[level].effect*(1+.25*Team.power(state,'marketing'));
}
export function breakoutFor(state,song,channels,level='standard'){
  return channels.reduce((m,id)=>{const b=CHANNELS[id].breakout;return b?m*(1+(b-1)*fit(state,id,song)*LEVELS[level].effect):m;},1);
}
// For the launch: the booked campaign, if any (older saves booked one with a flat push).
export function push(state,song){
  const c=state.campaign;if(!c||!independent(state))return 0;
  return c.channels?pushFor(state,song,c.channels,c.level):c.push??0;
}
export function breakout(state,song){const c=state.campaign;return c?.channels&&independent(state)?breakoutFor(state,song,c.channels,c.level):1;}
export function critic(state){const c=state.campaign;return c?.channels&&independent(state)&&c.channels.includes('magazine')?round(CHANNELS.magazine.effects.critic*LEVELS[c.level].effect):0;}

// What the panel shows for a song before you book: the added listeners, the breakout odds and what else it does.
export function estimate(state,song,channels,level='standard'){
  const fx=effects(state,channels,level);
  return {push:round(pushFor(state,song,channels,level)*100),breakout:Math.round(breakoutFor(state,song,channels,level)*100)/100,cost:cost(state,channels,level),effects:fx,
    fits:Object.fromEntries(channels.map(id=>[id,fit(state,id,song)>=1.05?'good':fit(state,id,song)<.85?'poor':'fair']))};
}
function effects(state,channels,level){
  const out={},k=LEVELS[level].effect;
  for(const id of channels)for(const [m,n] of Object.entries(CHANNELS[id].effects))out[m]=(out[m]??0)+n*k;
  if(out.followers&&!Feed.social(state))delete out.followers;
  if(out.followers)out.followers=round(out.followers*state.fans);
  return out;
}
// The things a campaign does once per release, beside new listeners.
function apply(state,fx,{hype=true}={}){
  if(hype&&fx.hype)state.hype=clamp(state.hype+fx.hype,0,100);
  if(fx.loyalty)state.loyalty=clamp(state.loyalty+fx.loyalty,0,100);
  if(fx.respect)changeRespect(state,fx.respect);
  const img={};for(const m of ['street','mainstream'])if(fx[m])img[m]=fx[m];
  if(Object.keys(img).length)Img.shift(state,img);
  if(fx.followers){const f=Feed.ensure(state);if(f.followers!=null)f.followers+=fx.followers;}
}
// A label's own campaign: its favourite channels this year, more of them the bigger the marketing budget.
// The label's money already moves the numbers (marketingPush); its channels add their image and audience effects.
export function labelPlan(state,deal=state.deal){
  if(!deal||independent(state)||!deal.marketing)return null;
  const n=deal.marketing>=4e5?4:deal.marketing>=1.5e5?3:2,prefs=LABEL_PLANS[deal.label]??Object.keys(CHANNELS);
  return {channels:prefs.filter(id=>open(state,id)).slice(0,n),level:deal.marketing>=4e5?'heavy':'standard',label:deal.label};
}
// Spent on a release: the booked campaign, or the label's. Records it on the songs and in the history.
export function spend(state,title,songs){
  const c=state.campaign;
  if(c&&independent(state)){
    state.campaign=null;
    if(c.channels)apply(state,effects(state,c.channels,c.level));else state.hype=clamp(state.hype+(c.hype??0),0,100);
    const entry={month:state.month,channels:c.channels??[c.id],level:c.level??'standard',cost:c.cost,title,by:'you'};
    for(const s of songs)s.campaign={channels:entry.channels,level:entry.level,by:'you'};
    remember(state,entry);return entry;
  }
  const plan=labelPlan(state);if(!plan)return null;
  apply(state,effects(state,plan.channels,plan.level),{hype:false});
  for(const s of songs)s.campaign={channels:plan.channels,level:plan.level,by:plan.label};
  const entry={month:state.month,channels:plan.channels,level:plan.level,cost:0,title,by:plan.label};
  remember(state,entry);return entry;
}
function remember(state,entry){(state.campaigns??=[]).unshift(entry);state.campaigns.length=Math.min(state.campaigns.length,12);}
// A song's campaign in words, for the song list and the reactions. Older saves stored a campaign id.
const OLD={street:'street team',playlist:'playlist push',full:'full campaign'};
export function describe(c){
  if(!c)return null;
  if(typeof c==='string')return OLD[c]??'campaign';
  return c.channels.map(id=>CHANNELS[id]?.label.replace(/ (campaign|promotion)$/,'').toLowerCase()??OLD[id]??id).join(', ');
}
// A paid campaign's results, for the release reactions: how many of the song's new listeners it brought.
export function share(song){const c=song.campaign;if(!c?.channels||c.by!=='you'||!song.campaignPush)return 0;return round(song.discoveryStreams*song.campaignPush/(1+song.campaignPush));}
