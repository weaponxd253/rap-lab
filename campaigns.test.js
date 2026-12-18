import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as L from './labels.js';
import * as K from './contracts.js';
import * as R from './rivals.js';
import * as X from './roster.js';
import * as F from './feed.js';
import * as Camp from './campaigns.js';

function career({year=2026,fans=10000,respect=40,hype=40,cash=200000}={}){
  const b=freshBuild();b.era=year<1990?'1980s':year<2000?'1990s':year<2010?'2000s':year<2020?'2010s':'2020s';
  const s=C.startCareer(b);s.startYear=year;R.ensure(s);L.ensure(s);X.ensure(s);Object.assign(s,{fans,respect,hype,cash,month:0});return s;
}
const recorded=(s,{q=75,type='commercial'}={})=>{s.songs.push({id:s.nextSongId++,title:`T${s.nextSongId}`,type,pen:.7,quality:q,critic:null,status:'recorded',writtenMonth:s.month,monthlyStreams:0,totalStreams:0,decay:0,breakout:false});return s.songs.at(-1);};

test('each year opens its own channels',()=>{
  const at=y=>Camp.available(career({year:y}));
  assert.deepEqual(at(1985),['radio','street','magazine']);
  assert.deepEqual(at(2005),['radio','street','magazine','blog']);
  assert.deepEqual(at(2010),['radio','street','magazine','blog','social']);
  assert.deepEqual(at(2015),['radio','street','blog','social','viral']);
  assert.deepEqual(at(2026),['radio','street','social','viral','livestream']);
  assert.ok(at(2034).includes('immersive'));
  assert.match(Camp.blocked(career({year:1994}),['social']),/isn't open this year/);
});
test('a campaign charges exactly its total, once, and cancelling gives most of it back',()=>{
  const s=career(),pick=['radio','social','viral'];
  const total=Camp.cost(s,pick,'heavy');assert.equal(total,pick.reduce((n,id)=>n+Camp.channelCost(s,id,'heavy'),0));
  assert.ok(Camp.cost(s,pick,'light')<Camp.cost(s,pick)&&Camp.cost(s,pick)<total);
  Camp.book(s,pick,'heavy');assert.equal(s.cash,200000-total);
  assert.match(Camp.blocked(s,['street']),/already booked/);
  assert.equal(Camp.cancel(s),Math.round(total*.8));assert.equal(s.cash,200000-total+Math.round(total*.8));
  assert.match(Camp.blocked(s,[]),/at least one/);
  const poor=career({cash:100});assert.match(Camp.blocked(poor,['radio']),/Costs/);
  // Prices grow with you.
  assert.ok(Camp.cost(career({fans:2e6}),['radio'])>Camp.cost(career({fans:1e4}),['radio'])*5);
});
test('campaigns boost what the song already does',()=>{
  const s=career(),ch=['radio','social'];
  const good={quality:85,type:'commercial'},weak={quality:45,type:'commercial'};
  assert.ok(Camp.pushFor(s,good,ch)>Camp.pushFor(s,weak,ch)*1.4,'a better song gets more from the same money');
  assert.ok(Camp.pushFor(s,{quality:70,type:'commercial'},['radio'])>Camp.pushFor(s,{quality:70,type:'experimental'},['radio']),'fit matters');
  assert.ok(Camp.pushFor(career({fans:5e6}),good,ch)<Camp.pushFor(s,good,ch)*.75,'bigger artists get less from it');
  assert.ok(Camp.pushFor(s,good,ch,'heavy')>Camp.pushFor(s,good,ch)&&Camp.pushFor(s,good,ch,'light')<Camp.pushFor(s,good,ch));
  assert.ok(Camp.pushFor(s,{...good,status:'scheduled'},ch)>Camp.pushFor(s,good,ch),'announced with a month to build');
  // Radio matters more in 1994 than in 2026; social media doesn't exist yet.
  assert.ok(Camp.pushFor(career({year:1994}),good,['radio'])>Camp.pushFor(s,good,['radio']));
  // Each extra channel adds less.
  const one=Camp.pushFor(s,good,['radio']),two=Camp.pushFor(s,good,['radio','radio']);assert.ok(two<one*2);
  assert.ok(Camp.breakoutFor(s,good,['viral'])>1.5);assert.equal(Camp.breakoutFor(s,good,['radio']),1);
});
test('a release spends the campaign: more new listeners, and its other effects once',()=>{
  const plain=career(),paid=career();const a=recorded(plain),b=recorded(paid);
  Camp.book(paid,['radio','social','livestream']);const followers=F.ensure(paid).followers,loyalty=paid.loyalty;
  const x=C.release(plain,a.id,()=>.9),y=C.release(paid,b.id,()=>.9);
  assert.ok(y.discoveryStreams>x.discoveryStreams*1.08);assert.ok(y.campaignPush>0);
  assert.equal(paid.campaign,null);assert.deepEqual(y.campaign,{channels:['radio','social','livestream'],level:'standard',by:'you'});
  assert.ok(paid.feed.followers>followers);assert.ok(paid.loyalty>loyalty);
  assert.equal(paid.campaigns[0].by,'you');assert.ok(Camp.share(y)>0);
  assert.equal(Camp.describe(y.campaign),'radio, social media, livestream');
  // The magazine softens the critics, once.
  const m=career({year:1994});const ms=recorded(m);Camp.book(m,['magazine']);assert.equal(Camp.critic(m),3);C.release(m,ms.id,()=>.5);assert.equal(Camp.critic(m),0);
});
test('a label runs its own campaign, and you see what it chose',()=>{
  const s=career({fans:60000});s.labels.rel.sterling.interest=80;const o=L.makeOffer(s,'sterling');s.labels.offers.push(o);K.sign(s,o.id,()=>.99);
  const plan=Camp.labelPlan(s);assert.ok(plan.channels.length>=2);assert.equal(plan.channels[0],'radio');assert.ok(!plan.channels.includes('magazine'),'no magazines in 2026');
  assert.match(Camp.blocked(s,['street']),/label handles/);
  const song=recorded(s),cash=s.cash;C.release(s,song.id,()=>.9);
  assert.equal(song.campaign.by,'sterling');assert.deepEqual(song.campaign.channels,plan.channels);assert.equal(s.campaigns[0].cost,0);
  assert.ok(s.cash>=cash-1,'the label pays');
  const neon=career({year:1994});neon.deal={label:'neon',type:'traditional',marketing:5e5};assert.deepEqual(Camp.labelPlan(neon).channels,['radio','street']);
});
test('a campaign booked in an older save still works',()=>{
  const s=career();const song=recorded(s);s.campaign={id:'playlist',push:.1,hype:4,cost:25000,month:0};
  assert.equal(Camp.push(s,song),.1);assert.equal(Camp.breakout(s,song),1);
  const hype=s.hype;Camp.spend(s,'T',[song]);assert.equal(s.hype,hype+4);assert.equal(Camp.describe(song.campaign),'playlist push');
  assert.equal(Camp.describe('full'),'full campaign');
});
