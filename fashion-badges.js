// Twelve fashion achievements on the wall (docs/fashion.md). Each reads what the career already remembers: what was worn, where, how it went over and for how long.
// Money buys the clothes, but none of these is given for buying alone. The last three aren't for sale at all.
import * as W from './wardrobe.js';
import * as F from './fashion.js';
import {DRESS} from './sponsors.js';

const bought=(s,id)=>(W.view(s).items[id]?.paid??0)>0,seen=s=>s.fashion?.seen??[];
// Worn where people could see it: a chain under a closed hoodie doesn't count.
const showing=o=>Object.entries(o).filter(([k,p])=>p&&!(k==='chain'&&W.covers(o))).map(([,p])=>p.id);
const looks=s=>Object.values(W.view(s).looks);
export const RULES={stage:7,suits:4,fits:4.5,held:6,known:12,influence:70,trends:2,standing:80,years:36,signature:60};
const known=s=>{const i=s.fashion?.identity;return i&&F.scores(s)[i.id]>=F.KNOWN-10?s.month-i.since:-1;};
const collections=s=>s.merch?.brand?.seasons??[];

export const ACHIEVEMENTS=[
  ['fashion-outfit','Bought and worn','Wear a top, trousers and shoes you bought yourself.','bronze',s=>looks(s).some(o=>['top','legs','shoes'].every(k=>o[k]&&bought(s,o[k].id)))],
  ['fashion-wardrobe','Dressed for all of it','Have three different outfits for the stage, the press and business, each a good fit.','bronze',s=>{
    const o=['performance','media','business'];return o.every(k=>W.hasOwn(s,k)&&W.suits(W.outfit(s,k),k).score>=RULES.suits)&&o.every((k,i)=>o.slice(i+1).every(q=>!W.same(W.outfit(s,k),W.outfit(s,q))));}],
  ['fashion-luxury','The good stuff','Buy a luxury piece and wear it somewhere it goes over well.','silver',s=>seen(s).some(x=>x.score>=RULES.fits&&showing(x.outfit).some(id=>W.item(id)?.reads.luxury>=4&&bought(s,id)))],
  ['fashion-custom','Made for you','Have a chain made, and let people see it on you.','silver',s=>seen(s).some(x=>showing(x.outfit).some(id=>id.startsWith('custom-')))],
  ['fashion-stage','They remember the outfit',`Wear something on stage that scores ${RULES.stage} of 10 or more.`,'silver',s=>seen(s).some(x=>x.occasion==='performance'&&x.score>=RULES.stage)],
  ['fashion-sponsor','A name on the tag','See a deal with a clothing, shoe or jewelry brand through to the end.','silver',s=>(s.sponsors?.past??[]).some(d=>d.how==='done'&&DRESS[d.id])],
  ['fashion-reinvention','Somebody new','Aim for a new image, get there, and hold it for six months.','gold',s=>s.fashion?.reinventions>0&&(s.fashion.identity?.chosen??true)&&known(s)>=RULES.held],
  ['fashion-identity','You can tell from the back','Be known for one image for a year, with one piece you\'ve worn for twelve months.','gold',s=>known(s)>=RULES.known&&F.signature(s)?.months>=RULES.known],
  ['fashion-designer','Designed with','Design a shoe or a collection together with a fashion brand.','gold',s=>(s.fashion?.collabs?.length??0)>0],
  ['fashion-collection','Off the rack','Put out a collection of your own that gets good reviews and good sales.','gold',s=>collections(s).some(x=>x.mark>=.55)],
  ['fashion-trendsetter','Everybody\'s wearing it',`Start two trends, and reach ${RULES.influence} trend influence.`,'platinum',s=>s.fashion?.starts>=RULES.trends&&s.fashion.metrics.influence>=RULES.influence],
  ['fashion-icon','Icon',`Three years at ${RULES.standing} fashion standing, two trends of your own, and a signature worn for five years.`,'platinum',s=>(s.fashion?.icon??0)>=RULES.years&&s.fashion.starts>=RULES.trends&&F.signature(s)?.months>=RULES.signature]
].map(([id,label,detail,tier,test])=>({id,label,detail,tier,large:true,art:`assets/fashion/badges/${id.slice(8)}.webp`,test:s=>!!test(s)}));
// For the Image page: all twelve, and the first one still ahead.
export function shelf(s){const list=ACHIEVEMENTS.map(a=>({...a,earned:s.achievements?.[a.id]?.month??null}));return {list,count:list.filter(a=>a.earned!=null).length,next:list.find(a=>a.earned==null)??null};}
