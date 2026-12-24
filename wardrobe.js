// What you own and what you wear (docs/fashion.md). Plain rules on `state`; wardrobe-ui.js draws it, artist-wear.js paints it.
//   state.wardrobe: {items: {id: {since, paid}}, fav: [id], looks: {occasion: outfit}, saved: [{name, outfit}], body}
//   an outfit: {top, tee, legs, shoes, hat, chain}, each {id, c} with c a colour's name or null for how it was made. hat and chain can be null.
//   build.start: {outfit, body}: what somebody chose when they made their artist (create.js). Without it, the clothes of the look they picked.
//   body: {face, skin, hair, hairColor}: null for how the artist you chose was drawn.
// Clothes are free to look at, try on and change: no action, no energy. They never touch how well you write, rap or perform.
import * as Books from './finance.js';
import {seeded} from './voice.js';
import {LOOKS} from './looks.js';
import * as Makeup from './makeup.js';
import * as Look from './appearance.js';
const {faceOf,HAIRS}=Look;

export const KINDS={top:'Tops',tee:'T-shirts',legs:'Trousers',shoes:'Shoes',hat:'Hats',chain:'Chains'};
export const COLOURS={black:['Black','#2b2b30'],charcoal:['Charcoal','#4a4b52'],grey:['Grey','#8d9097'],white:['White','#e9e7e1'],cream:['Cream','#e3d5b8'],sand:['Sand','#c3a57a'],wheat:['Wheat','#c08a45'],brown:['Brown','#6e4527'],rust:['Rust','#9c4f26'],
  red:['Red','#a3262f'],burgundy:['Burgundy','#6b1f31'],orange:['Orange','#c9632a'],yellow:['Yellow','#d3a72f'],green:['Green','#23603a'],olive:['Olive','#62653c'],teal:['Teal','#1f6d70'],sky:['Light blue','#7fa3cc'],denim:['Denim','#46679c'],indigo:['Dark denim','#2f3f66'],navy:['Navy','#26304f'],royal:['Royal blue','#2b4fa8'],purple:['Purple','#57367f'],pink:['Pink','#c77e93'],
  gold:['Gold','#d9a83a'],silver:['Silver','#c4c9d2'],platinum:['Platinum','#e4e8ee'],blackened:['Black steel','#4c4f58']};
export const ERAS=[['1984–1989',1984,1989],['1990–1999',1990,1999],['2000–2009',2000,2009],['2010–2015',2010,2015],['2016–2020',2016,2020],['2021 on',2021,9999]].map(([label,from,to])=>({label,from,to}));
export const RARITY={common:{label:'Everyday',odds:1},limited:{label:'Limited',odds:.6},rare:{label:'Rare',odds:.35}};
// How an outfit reads. Nobody's better: a stylist and a corner see different things.
export const READS={street:'Street',luxury:'Luxury',classic:'Classic',bold:'Bold',sharp:'Sharp'};
const read=s=>{const o={street:0,luxury:0,classic:0,bold:0,sharp:0};s.split(' ').forEach(x=>{const k=Object.keys(o).find(k=>k[0]===x[0]&&(x[0]!=='s'||k[1]===x[1]));o[k]=+x.at(-1);});return o;};
// id | name | kind | shape | colours, the first as sold | first year | last year in the shops | brand | rarity | price in 1997 money | how it reads (st lu cl bo sh, 0 to 5)
// Shapes are the pieces there's walking art for: hoodie (closed), beanie (a zip jacket), flannel (a checked shirt), plain (the shirt without checks);
// tee (a T-shirt on its own, drawn for each body); hoodie (cargo), beanie (straight), flannel (slim), short (shorts, drawn for each body) for trousers;
// cap, flat, bucket, field for hats, - for the knit cap. A - among the colours is the colour it was painted in.
const RAW=`
start-hoodie|Everyday hoodie|top|hoodie|- black grey navy|0|0|Yours already|common|0|st4 cl2
start-jacket|Flight jacket|top|beanie|- black burgundy navy|0|0|Yours already|common|0|st4 cl3
start-shirt|Check shirt|top|flannel|- red olive navy|0|0|Yours already|common|0|st2 cl3 sh2
start-tee|White T-shirt|tee|-|white cream black|0|0|Yours already|common|0|cl2 sh1
start-plain|Plain T-shirt|top|tee|black white grey burgundy|0|0|Yours already|common|0|st2 cl2
start-cargo|Cargos|legs|hoodie|- olive sand|0|0|Yours already|common|0|st4
start-straight|Straight jeans|legs|beanie|- denim grey|0|0|Yours already|common|0|cl2 sh2
start-slim|Slim trousers|legs|flannel|- grey sand|0|0|Yours already|common|0|sh3
start-shorts|Everyday shorts|legs|short|grey black navy olive|0|0|Yours already|common|0|st2 cl1
start-shoes|Everyday sneakers|shoes|-|- white black red|0|0|Yours already|common|0|st2 cl2
start-hat|Black knit cap|hat|-|black|0|0|Yours already|common|0|st3 cl2
start-cap|Curved-brim cap|hat|cap|navy black burgundy sand|0|0|Yours already|common|0|st2 cl3
start-flat|Flat-brim cap|hat|flat|black burgundy royal|0|0|Yours already|common|0|st4 cl1
start-bucket|Bucket hat|hat|bucket|black sand olive|0|0|Yours already|common|0|st3 cl2
start-field|Field cap|hat|field|olive black sand|0|0|Yours already|common|0|st2 cl2
start-chain|Thin chain|chain|-|- gold silver|0|0|Yours already|common|0|st1 lu1
track-zip|Zip track jacket|top|beanie|red navy green black royal|1984|1989|Stride Athletics|common|55|st4 cl4 bo2
leather-short|Short leather jacket|top|beanie|black brown burgundy|1984|1994|Ridgeway Leather|limited|260|st3 lu2 cl4 bo2
boom-fleece|Heavy fleece hoodie|top|hoodie|grey navy red black|1984|1992|Stride Athletics|common|38|st4 cl3
stone-jeans|Straight stonewash jeans|legs|beanie|sky denim black|1984|1991|Northline Apparel|common|34|st2 cl4
track-pants|Matching track trousers|legs|flannel|red navy green black royal|1984|1989|Stride Athletics|common|32|st4 cl4 bo2
court-white|White court shoes|shoes|-|white|1984|1996|Stride Athletics|common|52|st3 cl4 sh1
rope-chain|Rope chain|chain|-|gold|1984|1993|Castellan Jewelers|limited|850|st4 lu3 cl4 bo3
wool-cap|Ribbed wool cap|hat|-|black navy red grey green|1984|1995|Corner Stitch|common|12|st4 cl3
varsity|Wool team jacket|top|beanie|navy burgundy green black|1990|1999|Corner Stitch|limited|180|st4 cl4 bo2
nineties-check|Heavy check overshirt|top|flannel|red brown olive navy grey|1990|1999|Blockwork|common|42|st4 cl4
duck-jacket|Canvas work jacket|top|plain|sand brown black olive|1990|2000|Blockwork|common|75|st4 cl4
big-hood|Oversized pullover hood|top|hoodie|black olive burgundy grey cream|1990|1999|Corner Stitch|common|48|st5 cl3
baggy-denim|Baggy denim|legs|hoodie|denim indigo black|1990|2003|Northline Apparel|common|45|st5 cl3
camo-cargo|Army surplus cargos|legs|hoodie|olive sand black|1990|1999|Blockwork|common|36|st4 cl3 bo1
wheat-shoe|Wheat nubuck lace-ups|shoes|-|wheat black brown|1990|2001|Blockwork|common|95|st5 cl4
bright-runner|Bright runners|shoes|-|orange royal purple teal|1990|1999|Stride Athletics|limited|110|st3 bo4 cl2
heavy-tee|Heavyweight T-shirt|tee|-|white black grey navy|1990|2009|Corner Stitch|common|12|st3 cl2
velour-zip|Velour zip top|top|beanie|royal burgundy black cream pink|2000|2007|Crownline|limited|140|st3 lu3 bo3
throwback-hood|Extra-long hoodie|top|hoodie|white black red royal|2000|2009|Crownline|common|65|st5 bo1
denim-shirt|Oversized denim shirt|top|plain|indigo denim sky black|2000|2009|Northline Apparel|common|60|st4 cl2
velour-pants|Velour trousers|legs|flannel|royal burgundy black cream pink|2000|2007|Crownline|limited|90|st3 lu3 bo2
carpenter|Baggy carpenter jeans|legs|hoodie|indigo sky black white|2000|2008|Northline Apparel|common|58|st5
all-white|All-white low tops|shoes|-|white|2000|2015|Stride Athletics|common|80|st4 sh3 cl2
platinum-chain|Platinum chain|chain|-|platinum|2000|2009|Castellan Jewelers|rare|5200|st2 lu5 bo4
long-tee|Tall T-shirt|tee|-|white black red royal|2000|2007|Crownline|common|14|st4
slim-hood|Slim-cut hoodie|top|hoodie|grey teal purple orange black|2010|2017|Corner Stitch|common|52|st4 bo2
bomber-10|Nylon bomber|top|beanie|black navy olive|2010|2019|Northline Apparel|common|95|st3 sh3 cl2
chambray|Chambray shirt|top|plain|sky denim white|2010|2016|Northline Apparel|common|48|sh4 cl2
skate-check|Soft check shirt|top|flannel|red teal purple yellow|2010|2016|Corner Stitch|common|40|st3 bo3
slim-denim|Slim denim|legs|flannel|indigo black denim grey|2010|2018|Northline Apparel|common|60|sh3 st2
chino|Slim chinos|legs|flannel|sand olive navy burgundy|2010|2017|Northline Apparel|common|48|sh4
colour-pop|Color-pop sneakers|shoes|-|yellow pink teal purple red|2010|2016|Stride Athletics|limited|120|st3 bo5
slouch-cap|Slouch knit cap|hat|-|grey burgundy teal yellow black|2010|2018|Corner Stitch|common|18|st3 bo2
steel-chain|Blackened steel chain|chain|-|blackened|2010|2020|Castellan Jewelers|common|140|st3 bo2 sh1
satin-bomber|Silk-lined bomber|top|beanie|burgundy black green gold|2016|2022|Maison Verrin|rare|1500|lu5 bo3 sh3
lux-hood|Cashmere-blend hoodie|top|hoodie|cream black sand charcoal|2016|2024|Maison Verrin|limited|620|lu5 st2 sh3
paint-denim|Washed denim jacket|top|plain|sky black white|2016|2021|Offcut Studio|limited|320|st4 lu2 bo4
washed-denim|Washed slim denim|legs|beanie|sky grey black white|2016|2021|Offcut Studio|limited|210|st4 lu2 bo3
tailored-jogger|Tailored joggers|legs|flannel|black charcoal cream|2016|2023|Maison Verrin|limited|340|lu4 sh4
suede-court|Suede court shoes|shoes|-|burgundy navy grey green|1984|1995|Stride Athletics|common|48|st3 cl4
canvas|Canvas sneakers|shoes|-|black white red navy|1984|2020|Corner Stitch|common|28|st2 cl3
leather-snk|Leather sneakers|shoes|-|white black navy|1996|2009|Stride Athletics|common|75|st4 cl1
retro-court|Retro court shoes|shoes|-|red royal green grey|2003|2018|Stride Athletics|limited|140|st4 cl4 bo2
mesh|Mesh runners|shoes|-|grey navy black teal|2009|2022|Stride Athletics|common|70|st2 sh1
silver-fine|Fine silver chain|chain|-|silver|1984|9999|Castellan Jewelers|common|90|sh2 lu1 cl1
herringbone|Herringbone chain|chain|-|gold|1988|2004|Castellan Jewelers|limited|620|lu3 cl3 st2
gold-slim|Slim gold chain|chain|-|gold|1996|9999|Castellan Jewelers|common|480|lu3 sh2 st1
suede-zip|Suede zip jacket|top|beanie|brown black burgundy|1984|1996|Maison Verrin|limited|900|lu5 cl3 sh2
silk-over|Silk overshirt|top|plain|burgundy black cream gold|1988|1999|Maison Verrin|limited|640|lu5 bo3 sh2
cashmere-over|Cashmere overshirt|top|plain|charcoal sand navy black|1996|2020|Maison Verrin|common|980|lu4 sh5
quilted|Quilted leather jacket|top|beanie|black white burgundy|2000|2012|Maison Verrin|rare|2400|lu5 bo4 st2
dress-trouser|Wool dress trousers|legs|flannel|black charcoal navy|1984|9999|Maison Verrin|common|280|sh5 lu3
polished|Polished leather shoes|shoes|-|black brown|1984|9999|Maison Verrin|common|320|sh5 lu3
fine-tee|Fine cotton T-shirt|tee|-|white black|1984|9999|Maison Verrin|common|70|sh3 lu2
stitch-ten|Corner Stitch crew jacket|top|beanie|black green burgundy|1986|9999|Corner Stitch|rare|380|st5 cl3 bo2
gold-sole|Gold-trim court shoes|shoes|-|gold white|1988|9999|Stride Athletics|rare|420|st3 bo4 lu3
midnight|Midnight silk jacket|top|beanie|navy black|1984|9999|Maison Verrin|rare|3200|lu5 sh4 bo2
heirloom|Heirloom rope chain|chain|-|gold|1984|9999|Castellan Jewelers|rare|4200|cl5 lu4 st3
custom-silver|Your own chain, in silver|chain|-|silver|1984|9999|Castellan Jewelers|rare|0|st3 lu3 bo3
custom-gold|Your own chain, in gold|chain|-|gold|1984|9999|Castellan Jewelers|rare|0|st4 lu5 bo4 cl2
custom-platinum|Your own chain, in platinum|chain|-|platinum|1984|9999|Castellan Jewelers|rare|0|lu5 bo5 st2
own-hood|Your own label's hoodie|top|hoodie|black cream burgundy green navy|1984|9999|Your own label|limited|0|st5 cl2 bo2
own-jacket|Your own label's jacket|top|beanie|black burgundy cream navy gold|1984|9999|Your own label|limited|0|st4 lu3 bo3 sh2
sig-shoe|Your signature Stride|shoes|-|red white black gold teal|1984|9999|Stride Athletics|limited|0|st5 bo4 lu2
capsule|Your Verrin jacket|top|beanie|burgundy black cream gold|1984|9999|Maison Verrin|limited|0|lu5 bo4 sh4
chunky|Chunky sneakers|shoes|-|white grey black|2016|2022|Stride Athletics|common|95|st4 bo3
lux-runner|Italian leather sneakers|shoes|-|white black cream|2016|2030|Maison Verrin|limited|480|lu5 sh4
curb-chain|Heavy curb chain|chain|-|gold platinum|2016|2024|Castellan Jewelers|rare|7800|st4 lu5 bo5
shell|Technical shell|top|plain|black olive grey orange|2021|9999|Halden Technical|limited|290|sh3 bo3 st3
revival-hood|Boxy heavyweight hoodie|top|hoodie|cream green burgundy sand black|2021|9999|Offcut Studio|common|85|st4 cl2 sh1
revival-flight|Re-issue flight jacket|top|beanie|olive brown navy|2021|9999|Offcut Studio|common|130|st3 cl5
wool-shirt|Wool overshirt|top|flannel|brown green charcoal sand|2021|9999|Northline Apparel|common|90|cl4 sh3
relaxed|Relaxed wide trousers|legs|hoodie|charcoal cream sand olive|2021|9999|Offcut Studio|common|70|sh2 st3 cl2
tech-cargo|Technical cargos|legs|hoodie|black grey olive|2021|9999|Halden Technical|limited|180|st4 bo3
trail|Trail runners|shoes|-|grey black orange teal|2021|9999|Halden Technical|common|110|st3 bo3
merino-cap|Merino cap|hat|-|cream black brown green|2021|9999|Halden Technical|common|32|sh3 cl2
boxy-tee|Boxy T-shirt|tee|-|cream black white brown|2010|9999|Offcut Studio|common|28|sh2 cl1 st1`;
export const ITEMS=RAW.trim().split('\n').map(l=>{const [id,name,kind,shape,colours,from,to,brand,rarity,price,reads]=l.split('|');return {id,name,kind,shape,colours:colours?colours.split(' ').map(c=>c==='-'?null:c):[],from:+from,to:+to,brand,rarity,price:+price,reads:read(reads)};});
const BY=Object.fromEntries(ITEMS.map(x=>[x.id,x]));
export const item=id=>BY[id]??null;
export const BRANDS=[...new Set(ITEMS.map(x=>x.brand))].filter(b=>b!=='Yours already').sort();
export const eraOf=x=>ERAS.find(e=>x.from>=e.from&&x.from<=e.to)??null;
export const colourName=c=>COLOURS[c]?.[0]??'As it came';
export const AS_MADE='repeating-linear-gradient(45deg,#8d9097 0 5px,#4a4b52 5px 10px)';
const hexOf=c=>COLOURS[c]?.[1]??null;

// ---------- who you are ----------
export {FACES,HAIRS,drawnSkin,readyMade,cutsFor,facesLike,hatFits,DEFAULT_CUT} from './appearance.js';
export const FITS={M1:'Male',F1:'Female'};
export const SKINS=['#4a2c1c','#63391f','#7d4a2a','#96592f','#b0713f','#c98a58','#dda578','#ecc19a'];
// What could be drawn at all. What's offered is cutsFor (appearance.js).
export const hairBlocked=(face,hair)=>Look.cutOf(hair)&&Look.readyMade(face)?'That cut was made for another head.':null;
export const HAIR_COLOURS=[['Dark brown','#33241d'],['Black','#201e21'],['Brown','#6b452c'],['Auburn','#7c3520'],['Blond','#c9a45c'],['Silver','#a9adb5'],['Burgundy','#6b1f35'],['Blue','#2b4f8f']].map(([label,hex])=>({label,hex}));

// ---------- the closet ----------
const lookId=state=>STARTS[state.build?.look]?state.build.look:LOOKS[0].id;
const STARTS={hoodie:['start-hoodie','start-cargo',false,false],beanie:['start-jacket','start-straight',true,true],flannel:['start-shirt','start-slim',false,true]};
export const BASICS=ITEMS.filter(x=>x.id.startsWith('start-'));
function ofLook(state){const [top,legs,hat,chain]=STARTS[lookId(state)],p=(id,c=null)=>({id,c});return {top:p(top),tee:p('start-tee'),legs:p(legs),shoes:p('start-shoes'),hat:hat?p('start-hat'):null,chain:chain?p('start-chain'):null};}
// What you chose when you made your artist, if you did and it still makes sense.
const fits=o=>!!o&&['top','tee','legs','shoes'].every(k=>o[k])&&['top','tee','legs','shoes','hat','chain'].every(k=>!o[k]||BASICS.some(x=>x.id===o[k].id&&x.kind===k&&(o[k].c==null||x.colours.includes(o[k].c))));
export const starting=state=>fits(state.build?.start?.outfit)?copy(state.build.start.outfit):ofLook(state);
const startBody=state=>Object.fromEntries(Object.entries(state.build?.start?.body??{}).filter(([k,v])=>v!=null&&OK[k]?.(v)));
const OK={face:v=>!!faceOf(v),skin:v=>SKINS.includes(v),hair:v=>HAIRS.some(h=>h.id===v),hairColor:v=>HAIR_COLOURS.some(h=>h.hex===v),makeup:v=>Makeup.valid(v)};
// kit: which rules an artist was made under. 2: ready-made and modular kept apart (appearance.js). Without it, what they have stays as it was drawn.
export const KIT=2;const strict=state=>(state.build?.start?.kit??0)>=KIT;
// The build a new career starts from. Same clothes for everybody to choose from, so nobody starts ahead.
export function startBuild(build,outfit,body){
  const {wear,start,...b}=build,s={build:{...b,start:{outfit:copy(outfit),body:{...body},kit:KIT}}},w=painted(s,starting(s));return w?{...s.build,wear:w}:b;
}
// What to paint for these choices, even when the original art would do: the pictures to choose from need every part named.
export const startWear=(build,outfit,body)=>paint({build},copy(outfit),{...body});
// Two more pieces everybody has in the drawer, from the first day.
const DRAWER=['start-hat','start-chain'];
const fresh=state=>({items:Object.fromEntries([...Object.values(starting(state)).filter(Boolean).map(x=>x.id),...(state.build?.start?BASICS.map(x=>x.id):DRAWER)].map(id=>[id,{since:0,paid:0}])),fav:[],looks:{},saved:[],body:startBody(state)});
// Read it without touching the save; `closet` makes it, the first time something changes.
export const view=state=>state.wardrobe??fresh(state);
function closet(state){return state.wardrobe??=fresh(state);}
export const owns=(state,id)=>!!view(state).items[id];
export const body=state=>({face:null,skin:null,hair:null,hairColor:null,makeup:null,...view(state).body});

// ---------- what's in the shops ----------
const year=state=>state.startYear+Math.floor(state.month/12);
const PRICES=[[1984,.72],[1997,1],[2010,1.35],[2024,1.95]];
const curve=y=>{if(y<=PRICES[0][0])return PRICES[0][1];for(let i=1;i<PRICES.length;i++){const [a,p]=PRICES[i-1],[b,q]=PRICES[i];if(y<=b)return p+(q-p)*(y-a)/(b-a);}return PRICES.at(-1)[1];};
// Kept behind the counter for people the shop knows (shops.js). Always there once they'll show you.
export const HELD={'stitch-ten':['street',45],'gold-sole':['sneakers',45],midnight:['designer',45],heirloom:['jeweler',45]};
// Before clothes were sold online, a limited piece reached its own city first and the rest two years later.
const FROM={'Corner Stitch':'New York',Blockwork:'Detroit','Ridgeway Leather':'Chicago',Crownline:'Atlanta'};
export const arrives=(state,x)=>x.rarity==='limited'&&x.from<2008&&FROM[x.brand]&&FROM[x.brand]!==state.build?.scene?x.from+2:x.from;
export const homeOf=x=>FROM[x.brand]??null;
export const VINTAGE=12;   // years after it left the shops that it comes back
// 'new', 'vintage', or null when nobody has it. Limited and rare pieces come and go with the seasons.
export function stock(state,x,ahead=0){
  if(!x.price)return null;const y=state.startYear+Math.floor((state.month+ahead)/12),q=Math.floor((state.month+ahead)/3);if(y<arrives(state,x))return null;
  if(HELD[x.id])return (state.shops?.standing?.[HELD[x.id][0]]??0)>=HELD[x.id][1]?'new':null;
  const vintage=y>x.to;if(vintage&&y<x.to+VINTAGE)return null;
  const odds=RARITY[x.rarity].odds*(vintage?.5:1);
  return odds>=1||seeded(`${state.artistId??state.build?.name}:cloth:${x.id}:${q}`)()<odds?vintage?'vintage':'new':null;
}
export const times=state=>curve(year(state));
export function price(state,x){const p=x.price*curve(year(state))*(year(state)>x.to?1.7:1),step=p<100?1:p<1000?5:50;return Math.round(p/step)*step;}
// Hats that don't go over this hair aren't shown or sold.
export const forSale=state=>ITEMS.filter(x=>!owns(state,x.id)&&stock(state,x)&&!hatBlocked(state,x.id));
// at: what this shop is asking (shops.js), when it isn't the usual price.
export function buyBlocked(state,id,at=null){
  const x=item(id);if(!x)return 'No such thing.';if(owns(state,id))return 'You own it.';if(!stock(state,x))return 'Not in the shops this season.';
  if(state.ended)return 'This career is over.';const no=hatBlocked(state,id);if(no)return no;
  const p=at??price(state,x);return state.cash<p?`You need $${p.toLocaleString('en-US')}.`:null;
}
export function buy(state,id,at=null){
  const why=buyBlocked(state,id,at);if(why)throw new Error(why);const x=item(id),p=at??price(state,x),kind=stock(state,x);
  if(p)Books.post(state,-p,'clothes',x.name,{ref:`cloth-${id}`});closet(state).items[id]={since:state.month,paid:p,...(kind==='vintage'?{vintage:true}:{})};return {item:x,paid:p};
}

// Something made for you, or handed to you: nothing to do with the shelves.
export function receive(state,id,more={}){const x=item(id);if(!x)throw new Error('No such thing.');closet(state).items[id]={since:state.month,paid:0,...more};return x;}
export const engraving=(state,id)=>view(state).items[id]?.engraving??null;

// ---------- outfits ----------
// where: the scenes that show it. art: the picture in assets/fashion/occasions.
export const OCCASIONS={
  everyday:{on:'every day',label:'Everyday',where:'At home and on the menu.',want:{street:1,classic:.5}},
  studio:{on:'in the studio',label:'Studio',where:'While you write and record.',want:{street:1,sharp:.2}},
  performance:{on:'on stage',label:'On stage',where:'Shows, tours, battles and showcases.',want:{bold:1.2,street:.6,luxury:.3}},
  video:{on:'on camera',label:'On camera',where:'Photo shoots for sponsors. Music videos have no scene yet.',want:{bold:1,luxury:.8,street:.4}},
  media:{on:'for the press',label:'Press',where:'Interviews and radio.',want:{sharp:.8,street:.5,luxury:.4}},
  business:{on:'for business',label:'Business',where:'Contract talks.',want:{sharp:1.5,luxury:.4},bare:true},
  awards:{on:'for awards night',label:'Awards night',where:'Fashion week, in February and September.',want:{luxury:1.2,bold:.6,sharp:.6},bare:true},
  formal:{on:'for formal nights',label:'Formal',where:'Kept ready. No scene shows it yet.',want:{sharp:1.3,luxury:1},bare:true}
};
const SLOTS=['top','tee','legs','shoes','hat','chain'];
export const outfit=(state,occasion='everyday')=>{const l=view(state).looks;return l[occasion]??l.everyday??starting(state);};
export const hasOwn=(state,occasion)=>!!view(state).looks[occasion];
const copy=o=>Object.fromEntries(SLOTS.map(k=>[k,o[k]?{id:o[k].id,c:o[k].c??null}:null]));
export const same=(a,b)=>SLOTS.every(k=>(a[k]?.id??null)===(b[k]?.id??null)&&(a[k]?.c??null)===(b[k]?.c??null));
export function withItem(o,id,c=undefined){const x=item(id);return {...copy(o),[x.kind]:{id,c:c===undefined?x.colours[0]??null:c}};}
export const without=(o,kind)=>['hat','chain'].includes(kind)?{...copy(o),[kind]:null}:copy(o);
export const missing=(state,o)=>SLOTS.filter(k=>o[k]&&!owns(state,o[k].id)).map(k=>item(o[k].id));
export function wear(state,o,occasion='everyday'){
  if(!OCCASIONS[occasion])throw new Error('No such occasion.');if(hatStays(state)&&!o.hat)o={...o,hat:copy(starting(state)).hat};
  for(const k of SLOTS){const p=o[k];if(!p){if(!['hat','chain'].includes(k))throw new Error('Put something on first.');continue;}const x=item(p.id);if(!x||x.kind!==k)throw new Error('That doesn\'t go there.');if(k==='hat'){const no=hatBlocked(state,p.id);if(no)throw new Error(no);}if(!owns(state,p.id))throw new Error(`You don't own the ${x.name.toLowerCase()} yet.`);if(p.c!=null&&!x.colours.includes(p.c))throw new Error('It doesn\'t come in that colour.');}
  closet(state).looks[occasion]=copy(o);sync(state);return o;
}
// Back to the everyday outfit for an occasion; everyday itself goes back to the clothes you started in.
export function restore(state,occasion='everyday'){delete closet(state).looks[occasion];sync(state);}
export function favourite(state,id){const f=closet(state).fav,i=f.indexOf(id);if(i>=0)f.splice(i,1);else f.push(id);return i<0;}
export const isFav=(state,id)=>view(state).fav.includes(id);
export const SAVED=8;
export function saveOutfit(state,name,o){
  const n=String(name??'').trim().slice(0,28),w=closet(state);if(!n)throw new Error('Give it a name.');if(missing(state,o).length)throw new Error('Buy it before you save it.');
  const old=w.saved.find(x=>x.name.toLowerCase()===n.toLowerCase());if(old){old.outfit=copy(o);return old;}
  if(w.saved.length>=SAVED)throw new Error(`There's room for ${SAVED} outfits. Take one out first.`);w.saved.push({name:n,outfit:copy(o)});return w.saved.at(-1);
}
export function dropOutfit(state,name){const w=closet(state);w.saved=w.saved.filter(x=>x.name!==name);}
// The best of what you own for an occasion. Same closet, same answer.
export function suggest(state,occasion){
  const spec=OCCASIONS[occasion],score=x=>Object.entries(spec.want).reduce((n,[k,v])=>n+v*x.reads[k],0)+(isFav(state,x.id)?.75:0),mine=ITEMS.filter(x=>owns(state,x.id)&&!hatBlocked(state,x.id)),o=copy(starting(state));
  for(const k of SLOTS){const best=mine.filter(x=>x.kind===k).sort((a,b)=>score(b)-score(a)||(a.id<b.id?-1:1))[0];if(best)o[k]={id:best.id,c:best.colours[0]??null};}
  if(hatStays(state))o.hat??=copy(starting(state)).hat;else if(spec.bare||hatBlocked(state,o.hat?.id))o.hat=null;if(covers(o))o.chain=null;
  // One piece can shout; two in different bright colours argue.
  const LOUD=['red','orange','yellow','royal','purple','pink','teal','green'],t=o.top.c;
  if(LOUD.includes(t)){const x=item(o.legs.id),calm=x.colours.includes(t)?t:x.colours.find(c=>!LOUD.includes(c));if(calm)o.legs.c=calm;const s=item(o.shoes.id),q=s.colours.find(c=>!LOUD.includes(c));if(q&&LOUD.includes(o.shoes.c))o.shoes.c=q;}
  return o;
}
export function dressAll(state){for(const k of Object.keys(OCCASIONS))if(k!=='everyday')wear(state,suggest(state,k),k);}
// How it reads, 0 to 10 each. What shows most counts most.
const WEIGH={top:4,legs:2.5,shoes:2,chain:1.5,hat:1.2,tee:.8};
// A closed hoodie covers a chain, and there's no chain drawn over a T-shirt on its own, so it says nothing.
export const covers=o=>['hoodie','tee'].includes(item(o.top.id).shape);
export function reads(o){const out={};for(const k of Object.keys(READS)){let n=0,d=0;for(const s of SLOTS)if(o[s]&&!(s==='chain'&&covers(o))){n+=WEIGH[s]*item(o[s].id).reads[k];d+=WEIGH[s];}out[k]=Math.round(n/d*2*10)/10;}return out;}
export function summary(o){const r=Object.entries(reads(o)).sort((a,b)=>b[1]-a[1]);return r[0][1]<1?'Plain':r[1][1]>=r[0][1]*.75?`${READS[r[0][0]]} and ${READS[r[1][0]].toLowerCase()}`:READS[r[0][0]];}

// How well it suits the occasion. Prestige alone doesn't do it: a rope chain says one thing on stage and another across a contract.
// Some occasions ask for things few clothes have at once. This puts the best of any year at about the same place on all of them.
const EVEN={performance:1.45,video:1.5,media:1.4,awards:1.25};
export function suits(o,occasion){
  const want=OCCASIONS[occasion].want,r=reads(o),n=Object.entries(want).reduce((t,[k,v])=>t+v*r[k],0)/Object.values(want).reduce((a,b)=>a+b,0)-(OCCASIONS[occasion].bare&&o.hat?1:0),score=Math.max(0,Math.min(10,Math.round(n*(EVEN[occasion]??1)*10)/10));
  return {score,word:score>=6?'made for it':score>=4?'a good fit':score>=2.2?'fine':'out of place'};
}

// ---------- you ----------
const headOf=(state,o,who)=>Look.resolveHead({face:who.face??lookId(state),hair:who.hair,shape:o.hat?item(o.hat.id).shape:null,strict:strict(state)});
// The makeup that shows: none on an artist who isn't fitted for it.
export const makeupOn=(state,who=body(state))=>Makeup.canWear(who.face??lookId(state))&&Makeup.valid(who.makeup)?who.makeup:null;
export const ownHair=(state,who=body(state))=>Look.resolveHead({face:who.face??lookId(state),hair:who.hair,strict:strict(state)}).hair;
// Painted in a hat, so it doesn't come off. An older artist who already took it off keeps the look they had.
export const hatStays=(state,who=body(state))=>!!Look.READY[who.face??lookId(state)]?.always&&(strict(state)||!!outfit(state).hat);
// What the barber offers: every cut for this head. A ready-made artist only has the one they were painted with.
export const cutChoices=(state,who=body(state))=>{const f=who.face??lookId(state);return Look.readyMade(f)?Look.HAIRS.filter(h=>h.id===ownHair(state,who)||h.id===Look.READY[f].hair&&!Look.READY[f].always):Look.cutsFor(f);};
// Can this hat go on? A piece they already wear somewhere stays theirs to wear.
export function hatBlocked(state,id,who=body(state)){
  const x=item(id);if(x?.kind!=='hat')return null;const why=Look.hatBlocked(who.face??lookId(state),ownHair(state,who),x.shape);
  return why&&!strict(state)&&(starting(state).hat?.id===id||[...Object.values(view(state).looks),...view(state).saved.map(x=>x.outfit)].some(o=>o.hat?.id===id))?null:why;
}
// A new cut has to go under every hat they have an outfit for.
export function cutBlocked(state,hair){
  const face=body(state).face??lookId(state);if(hair===ownHair(state))return null;if(!Look.cutsFor(face).some(h=>h.id===hair))return 'That cut was made for another head.';
  const worn=[outfit(state),...Object.values(view(state).looks)].find(o=>o.hat&&!Look.hatFits(face,hair,item(o.hat.id).shape));return worn?`${Look.hatBlocked(face,hair,item(worn.hat.id).shape)} Take the ${item(worn.hat.id).name.toLowerCase()} out of your outfits first.`:null;
}
export function setBody(state,change){
  const b=closet(state).body;
  for(const [k,v]of Object.entries(change)){if(!OK[k]||(v!==null&&!OK[k](v)))throw new Error('That isn\'t one of the choices.');if(v===null)delete b[k];else b[k]=v;}
  sync(state);
}
// What artist-wear.js needs to paint it, or undefined when it's exactly how the artist was drawn: then the original art is used, untouched.
export function painted(state,o,who=body(state)){
  const base=lookId(state);if(same(o,ofLook(state))&&!Object.values(who).some(v=>v!=null))return undefined;return paint(state,o,who);
}
function paint(state,o,who){
  const head=headOf(state,o,who),face=head.face,fit=faceOf(face).fit.toLowerCase(),shape=id=>({tee:fit,short:fit})[item(id).shape]??item(id).shape,c=k=>o[k]?hexOf(o[k].c):null;
  return {face,skin:who.skin??Look.drawnSkin(face),hair:head.hair,hairColor:who.hairColor??null,...(head.shape?{hat:o.hat?c('hat'):null}:{}),...(head.shape&&head.shape!=='-'?{cap:head.shape}:{}),top:[shape(o.top.id),c('top')],tee:c('tee'),...(o.chain?{chain:c('chain')}:{}),legs:[shape(o.legs.id),c('legs')],shoes:c('shoes'),...(Makeup.valid(who.makeup)&&Makeup.canWear(face)?{makeup:Makeup.tidy(who.makeup)}:{})};
}
export function buildFor(state,occasion='everyday'){const w=painted(state,outfit(state,occasion)),{wear,...b}=state.build;return w?{...b,wear:w}:b;}
// The menu and the saves list only have the build, so it carries the everyday outfit.
function sync(state){const w=painted(state,outfit(state));if(w)state.build.wear=w;else delete state.build.wear;}
