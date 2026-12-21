// Fictional producer content. Gameplay refers to stable IDs; new profiles need no UI-specific code.
export const PRODUCERS=[
  {id:'tez',name:'Tez Morrow',short:'Tez',portraits:'assets/npcs/producer/portraits.webp',styles:['boombap','boombap','melodic','experimental'],quality:[60,80],price:[100,500],exclusive:3,exclusiveRel:0,startRel:30,
    tier:'underground',region:'New York · neighborhood studios',eraFrom:1984,eraTo:null,environment:'assets/backgrounds/home-studio.webp',
    productionQuality:70,creativity:88,hitmaking:62,versatility:83,reputation:35,influence:25,
    personality:'Generous, loyal and curious. Values artists who finish what they start.',signature:['Dusty drums','Warm sample chops','Unusual late-night textures'],
    pricing:{discountAt:40,discount:.15,partnershipShare:.1},requirements:{},blurb:'Two floors down. Boom bap, melodic trap, and whatever he made at 4am.'},
  {id:'otis',name:'Otis "Unc" Grant',short:'Otis',portraits:'assets/producers/otis-grant/portraits.webp',styles:['soul','soul','boombap','boombap','drill'],quality:[64,86],price:[400,1500],exclusive:3.5,exclusiveRel:10,startRel:0,
    tier:'established',region:'Chicago · soul and independent studios',eraFrom:1984,eraTo:null,environment:'assets/backgrounds/pro-studio.webp',
    productionQuality:80,creativity:79,hitmaking:72,versatility:76,reputation:70,influence:40,
    personality:'Patient and exacting. Respects craft, preparation and fair payment.',signature:['Soul harmonies','Human drum swing','Space for storytelling'],
    pricing:{discountAt:40,discount:.15,partnershipShare:.1},requirements:{respect:30,critic:70},blurb:'Runs the local studio. Soul samples off records older than you.'},
  {id:'metro',name:'Metro District',person:'Nia Brooks',short:'Metro District',portraits:'assets/producers/nia-brooks/portraits.webp',styles:['pop','trap','melodic','drill','pop'],quality:[76,95],price:[2500,15000],exclusive:4,exclusiveRel:25,startRel:0,
    tier:'commercial',region:'Atlanta · major-label production rooms',eraFrom:1984,eraTo:null,environment:'assets/backgrounds/studio-elite.webp',
    productionQuality:92,creativity:74,hitmaking:96,versatility:87,reputation:86,influence:68,
    personality:'Ambitious, direct and commercially minded. Expects clear budgets and deadlines.',signature:['Polished hooks','Heavy low end','Precise vocal pockets'],
    pricing:{discountAt:50,discount:.12,partnershipShare:.12},requirements:{fans:50000,deal:true},blurb:'Nia Brooks. Polished, expensive, all over the radio.'},
  {id:'dj-echo',name:'DJ Echo',short:'Echo',portraits:'assets/live/people/dj-echo/portraits.webp',styles:['electro','breakbeats','experimental'],quality:[65,84],price:[200,900],exclusive:3,exclusiveRel:25,startRel:10,
    tier:'experimental',region:'New York · Underground cyphers',eraFrom:1984,eraTo:null,environment:'assets/backgrounds/beat-lab.webp',
    productionQuality:78,creativity:95,hitmaking:58,versatility:90,reputation:48,influence:30,
    personality:'Playful and independent. Wants adventurous artists who listen to the room.',signature:['Broken rhythms','Electro accents','Live DJ transitions'],
    pricing:{discountAt:40,discount:.15,partnershipShare:.1},requirements:{respect:15},blurb:'The Underground resident also makes productions for adventurous MCs.'},
  {id:'leon-mercer',name:'Leon "The Architect" Mercer',short:'Leon',portraits:'assets/execs/leon-mercer/portraits.webp',styles:['soul','boombap','funk'],quality:[86,98],price:[4000,20000],exclusive:4,exclusiveRel:60,startRel:0,
    tier:'legendary',region:'Los Angeles · legacy studios',eraFrom:1984,eraTo:null,environment:'assets/backgrounds/studio-elite.webp',
    productionQuality:96,creativity:90,hitmaking:91,versatility:94,reputation:97,influence:95,
    personality:'Selective and proud. Values a lasting record more than a quick placement.',signature:['Live-feeling arrangements','Classic bass movement','Careful dynamic space'],
    pricing:{discountAt:65,discount:.1,partnershipShare:.15},requirements:{respect:65,fans:100000,all:true},blurb:'The industry veteran returns to the desk for artists with something to say.'},
  {id:'mara-vale',name:'Mara Vale',short:'Mara',portraits:'assets/ui/industry/producer.webp',portraitPending:true,styles:['electro','melodic','experimental'],quality:[70,90],price:[500,2500],exclusive:3.5,exclusiveRel:35,startRel:0,
    tier:'experimental',region:'London · independent electronic scene',eraFrom:2010,eraTo:null,environment:'assets/backgrounds/content-studio.webp',
    productionQuality:84,creativity:98,hitmaking:64,versatility:95,reputation:55,influence:32,
    personality:'Inventive and candid. Prefers clear creative briefs and unusual combinations.',signature:['Layered synthesizers','Unexpected negative space','Cross-genre sound design'],
    pricing:{discountAt:40,discount:.18,partnershipShare:.1},requirements:{respect:25},blurb:'An independent sound designer building a catalog outside the usual formulas.'}
];
// New regional characters use the same catalogs, relationships, licenses and career simulation.
PRODUCERS.push(
  {id:'damon-daylight',name:'Damon "Daylight" Reed',short:'Daylight',portraits:'assets/music-history/damon-daylight.png',region:'Los Angeles · West Coast',marketId:'los-angeles',eraFrom:1988,eraTo:null,tier:'established',
    styles:['funk','boombap','melodic'],quality:[72,92],price:[500,6000],exclusive:4,exclusiveRel:35,startRel:0,productionQuality:87,creativity:82,hitmaking:85,versatility:83,reputation:76,influence:64,
    personality:'Unhurried and exacting. Values preparation, melody and long-term credit.',signature:['Funk basslines','Polished melodic production','Warm analog space'],pricing:{discountAt:45,discount:.15,partnershipShare:.1},requirements:{respect:20,regional:20},environment:'assets/backgrounds/pro-studio.webp',blurb:'A West Coast veteran who makes room for the bass and the voice.'},
  {id:'malik-redline',name:'Malik "Redline" Price',short:'Redline',portraits:'assets/music-history/malik-redline.png',region:'Atlanta · South',marketId:'atlanta',eraFrom:2003,eraTo:null,tier:'underground',
    styles:['trap','crunk','melodic'],quality:[62,90],price:[200,3500],exclusive:4,exclusiveRel:25,startRel:0,productionQuality:80,creativity:86,hitmaking:91,versatility:74,reputation:38,influence:28,
    personality:'Driven and direct. Trades a smaller upfront fee for a clear royalty agreement.',signature:['Trap percussion','Contemporary arrangements','Hook space'],pricing:{discountAt:35,discount:.2,partnershipShare:.12},requirements:{respect:10,regional:15},environment:'assets/backgrounds/home-studio.webp',blurb:'A rising Atlanta producer listening closely to tomorrow’s hooks.'},
  {id:'jules-low-tide',name:'Jules "Low Tide" Carver',short:'Low Tide',portraits:'assets/music-history/jules-low-tide.png',region:'Houston · South',marketId:'houston',eraFrom:1991,eraTo:null,tier:'underground',
    styles:['southern','funk','soul'],quality:[65,88],price:[150,2500],exclusive:3,exclusiveRel:30,startRel:0,productionQuality:81,creativity:84,hitmaking:71,versatility:81,reputation:48,influence:35,
    personality:'Independent and loyal. Prefers fair splits, ownership clarity and patient sessions.',signature:['Slow-tempo production','Atmospheric bass','Deep, spacious drums'],pricing:{discountAt:35,discount:.2,partnershipShare:.08},requirements:{respect:10,regional:15},environment:'assets/backgrounds/home-studio.webp',blurb:'A Houston independent building a patient sound beyond the major-label circuit.'},
  {id:'imani-offgrid',name:'Imani "Offgrid" Wells',short:'Offgrid',portraits:'assets/music-history/imani-offgrid.png',region:'Detroit · Midwest',marketId:'detroit',eraFrom:1996,eraTo:null,tier:'experimental',
    styles:['boombap','soul','breakbeats','experimental'],quality:[69,93],price:[250,4500],exclusive:4,exclusiveRel:30,startRel:0,productionQuality:86,creativity:97,hitmaking:62,versatility:94,reputation:52,influence:41,
    personality:'Curious and uncompromising. Rewards thoughtful briefs and creative risk over a large budget.',signature:['Unconventional drums','Soulful textures','Unexpected rhythmic accents'],pricing:{discountAt:40,discount:.18,partnershipShare:.1},requirements:{respect:20,regional:20},environment:'assets/backgrounds/beat-lab.webp',blurb:'An experimental Detroit producer who hears a new pocket in every old record.'}
);
const REGIONAL_TRAITS={
  'damon-daylight':{greed:45,integrity:85,ego:50,risk:35,loyalty:80},
  'malik-redline':{greed:55,integrity:70,ego:65,risk:85,loyalty:55,generosity:60},
  'jules-low-tide':{greed:25,integrity:95,ego:20,risk:55,loyalty:90},
  'imani-offgrid':{greed:20,integrity:85,ego:60,risk:95,loyalty:65,artistry:97}
};
for(const producer of PRODUCERS)if(REGIONAL_TRAITS[producer.id])producer.traits=REGIONAL_TRAITS[producer.id];
export const producerDefinition=id=>PRODUCERS.find(p=>p.id===id)??null;
export const LICENSE_TYPES={
  promo:{label:'Free promotional instrumental',multiplier:0,maxSongs:1,royalty:0,exclusive:false},
  nonexclusive:{label:'Nonexclusive license',multiplier:1,maxSongs:1,royalty:0,exclusive:false},
  exclusive:{label:'Exclusive license',multiplier:null,maxSongs:1,royalty:0,exclusive:true},
  custom:{label:'Custom catalog commission',multiplier:1.5,maxSongs:1,royalty:0,exclusive:false},
  label:{label:'Label-funded license',multiplier:1,maxSongs:1,royalty:0,exclusive:false},
  partnership:{label:'Producer royalty partnership',multiplier:.35,maxSongs:1,royalty:.1,exclusive:false}
};
export const licenseType=id=>({lease:'nonexclusive',free:'promo'}[id]??id);
