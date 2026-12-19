import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBuild} from './model.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as L from './labels.js';
import * as M from './media.js';
import * as T from './tech.js';
import * as W from './web.js';

const career=(year=2026)=>{const b=freshBuild();b.era='2020s';b.name='Nova Kane';const s=C.startCareer(b);s.startYear=year;s.month=0;delete s.tech;T.ensure(s);R.ensure(s);L.ensure(s);return s;};
const out=(s,title,streams,extra={})=>{s.songs.push({id:s.nextSongId++,title,type:'commercial',quality:70,critic:88,status:'released',releasedMonth:s.month,monthlyStreams:streams,totalStreams:streams*3,decay:.6,fanStreams:0,discoveryStreams:streams,...extra});return s.songs.at(-1);};
const links=p=>p.blocks.flatMap(b=>b.links??[]);
const urls=p=>links(p).map(l=>l.url);

test('the browser looks like its year, and gets tabs in 2004',()=>{
  assert.deepEqual([1996,2003,2012,2026].map(W.frame),['grey','glossy','flat','dark']);
  assert.equal(W.TABS_FROM,2004);
});

test('the sites go up year by year, and only on a computer that goes online',()=>{
  const ids=y=>{const s=career(y);return W.sites(s).map(x=>x.id);};
  assert.deepEqual(ids(1994),[],'a pager and no computer: no web');
  const s96=career(1996);s96.tech.owned.computer='net-pc';assert.deepEqual(W.sites(s96).map(x=>x.id),[]);
  assert.equal(W.page(s96,'home').blocks.length>0,true);
  assert.deepEqual(ids(2000),['cipher','news/business']);
  const y06=ids(2006);for(const id of ['cipher','news/culturewire','news/flashline','heatcheck','me'])assert.ok(y06.includes(id),id);assert.ok(!y06.includes('wave'));
  const y26=ids(2026);for(const id of ['wave','stream','analytics','news/daily'])assert.ok(y26.includes(id),id);
  // A retro PC doesn't go online.
  const r=career(2026);r.tech.owned.computer='retro-pc';assert.deepEqual(W.sites(r),[]);assert.equal(W.page(r,'heatcheck').title,'No connection');
});

test('pages link to each other: a review to the artist and the release, the artist to their releases',()=>{
  const s=career(2026);const song=out(s,'Glass House',40000,{breakout:true});
  M.onRelease(s,song,null);
  const story=M.published(s).find(x=>x.outlet!=='spotlight'&&W.sites(s).some(w=>w.id===`news/${x.outlet}`));
  assert.ok(story,'a review on an outlet with a site');
  const front=W.page(s,`news/${story.outlet}`);assert.ok(urls(front).includes(`article/${story.id}`));
  const art=W.page(s,`article/${story.id}`);
  assert.equal(art.title,story.headline);assert.ok(urls(art).includes('artist/you'));assert.ok(urls(art).includes(`release/song/${song.id}`));
  const me=W.page(s,'artist/you');assert.ok(urls(me).includes(`release/song/${song.id}`));
  const rel=W.page(s,`release/song/${song.id}`);assert.equal(rel.title,'Glass House');assert.ok(urls(rel).includes(`article/${story.id}`));
  const hc=W.page(s,'heatcheck');assert.ok(urls(hc).includes('artist/you'));assert.ok(urls(hc).includes(`release/song/${song.id}`));
  for(const u of ['stream','analytics','wave','cipher','me','home'])assert.notEqual(W.page(s,u).title,'Not found',u);
});

test('rivals have profiles and releases with titles that stay the same',()=>{
  const s=career(2026);s.rivals.cast.saint.releases=3;
  const p=W.page(s,'artist/saint');assert.equal(p.title,'Saint');
  const rel=links(p).filter(l=>l.url.startsWith('release/rival/'));assert.equal(rel.length,3);
  assert.equal(W.rivalTitle('saint',3),W.rivalTitle('saint',3));
  const r=W.page(s,rel[0].url);assert.equal(r.title,rel[0].label);assert.ok(urls(r).includes('artist/saint'));
});

test('an address from the future, or nowhere, is not found; bookmarks keep',()=>{
  const s=career(2005);
  assert.equal(W.page(s,'wave').title,'Not found');assert.equal(W.page(s,'release/song/999').title,'Not found');assert.equal(W.page(s,'nowhere').title,'Not found');
  assert.ok(W.bookmarks(s).includes('heatcheck'));
  W.bookmark(s,'heatcheck');assert.ok(!W.bookmarks(s).includes('heatcheck'));assert.ok(!W.bookmarked(s,'heatcheck'));
  W.bookmark(s,'heatcheck');assert.ok(W.bookmarked(s,'heatcheck'));
  assert.match(W.address(s,'heatcheck'),/^http:\/\/www\.heatcheck\.com$/);
  assert.match(W.address(career(2026),'artist/saint'),/^heatcheck\.com\/artist\/saint$/);
});
