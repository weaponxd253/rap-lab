// Producers, beat styles and the words beat names are made from. Original data, no imports.

// recipe: the ratings a style leans on (its compatibility). pace: how much Flow it asks for, 0–1.
// suits: the song types it fits. A beat that suits the song keeps its full production.
export const STYLES={
  'old-school':{label:'Old school',bpm:[90,112],pace:.3,recipe:{freestyle:.4,flow:.3,stage:.3},suits:['lyrical','commercial','diss','storytelling','experimental'],blurb:'Drum machines and space for the MC.'},
  electro:{label:'Electro',bpm:[105,120],pace:.4,recipe:{creativity:.4,flow:.3,versatility:.3},suits:['experimental','commercial'],blurb:'Synth lines and machine funk.'},
  funk:{label:'Funk',bpm:[90,110],pace:.3,recipe:{flow:.4,delivery:.3,hitmaking:.3},suits:['commercial','storytelling','lyrical'],blurb:'A warm bassline and a loose pocket.'},
  breakbeats:{label:'Breakbeats',bpm:[90,112],pace:.4,recipe:{freestyle:.4,technical:.3,flow:.3},suits:['lyrical','diss','experimental'],blurb:'Breaks for an open-floor cypher.'},
  southern:{label:'Southern',bpm:[80,105],pace:.35,recipe:{delivery:.4,storytelling:.3,flow:.3},suits:['commercial','storytelling','diss'],blurb:'Low bass and a laid-back pocket.'},
  crunk:{label:'Crunk',bpm:[90,110],pace:.55,recipe:{stage:.4,delivery:.3,hitmaking:.3},suits:['commercial','diss'],blurb:'Big chants and club drums.'},
  boombap:{label:'Boom bap',bpm:[84,96],pace:.35,recipe:{lyricism:.4,technical:.3,wordplay:.3},suits:['lyrical','diss','storytelling'],blurb:'Dusty drums, room for bars.'},
  soul:{label:'Soul sample',bpm:[76,92],pace:.25,recipe:{storytelling:.4,lyricism:.3,delivery:.3},suits:['storytelling','lyrical'],blurb:'Chopped chords and warm bass.'},
  trap:{label:'Trap',bpm:[132,150],pace:.6,recipe:{flow:.4,hitmaking:.4,delivery:.2},suits:['commercial','diss'],blurb:'Rolling hats and heavy 808s.'},
  melodic:{label:'Melodic trap',bpm:[120,144],pace:.45,recipe:{versatility:.4,hitmaking:.4,flow:.2},suits:['commercial','storytelling'],blurb:'Pads and a hook waiting to happen.'},
  pop:{label:'Pop rap',bpm:[96,110],pace:.4,recipe:{hitmaking:.5,versatility:.3,delivery:.2},suits:['commercial'],blurb:'Bright, polished, radio-ready.'},
  drill:{label:'Drill',bpm:[138,146],pace:.7,recipe:{flow:.4,delivery:.3,technical:.3},suits:['diss','commercial'],blurb:'Sliding bass and off-beat snares.'},
  experimental:{label:'Experimental',bpm:[70,168],pace:.5,recipe:{creativity:.6,versatility:.4},suits:['experimental'],blurb:'Odd time, broken textures.'}
};

// quality: the range a producer's beats fall in. price: the lease range in dollars; an exclusive costs `exclusive` times more.
// exclusiveRel: relationship needed before they'll sell you an exclusive.
export const PRODUCERS=[
  {id:'tez',name:'Tez Morrow',short:'Tez',portraits:'assets/npcs/producer/portraits.webp',styles:['boombap','boombap','melodic','experimental'],quality:[60,80],price:[100,500],exclusive:3,exclusiveRel:0,startRel:30,
    blurb:'Two floors down. Boom bap, melodic trap, and whatever he made at 4am.'},
  {id:'otis',name:'Otis "Unc" Grant',short:'Otis',portraits:'assets/producers/otis-grant/portraits.webp',styles:['soul','soul','boombap','boombap','drill'],quality:[64,86],price:[400,1500],exclusive:3.5,exclusiveRel:10,startRel:0,
    blurb:'Runs the local studio. Soul samples off records older than you.'},
  {id:'metro',name:'Metro District',short:'Metro District',person:'Nia Brooks',portraits:'assets/producers/nia-brooks/portraits.webp',styles:['pop','trap','melodic','drill','pop'],quality:[76,95],price:[2500,15000],exclusive:4,exclusiveRel:25,startRel:0,
    blurb:'Nia Brooks. Polished, expensive, all over the radio.'}
];

// The beat every artist starts with: Tez's loop, free and never used up.
export const HOUSE_BEAT={id:'house',name:'The House Loop',producer:'tez',style:'boombap',bpm:92,quality:62,difficulty:.3,pace:.35,terms:'free'};

// In-house beats a signed artist gets each month, by label.
export const LABEL_BEATS={
  sterling:{style:'pop',quality:86,producer:'Sterling\'s staff producers'},
  crown:{style:'boombap',quality:82,producer:'the Concrete Crown beat room'},
  crossline:{style:'experimental',quality:82,producer:'Crossline\'s house band'},
  neon:{style:'trap',quality:80,producer:'Neon District\'s hit factory'},
  foundation:{style:'soul',quality:72,producer:'a Foundation producer'},
  'iron-crown':{style:'drill',quality:84,producer:'the Iron Crown beat room'},
  'dynasty-cash':{style:'trap',quality:83,producer:'Metro District, on Big Bank\'s tab'},
  freehold:{style:'soul',quality:70,producer:'a friend of Mack\'s'}
};

export const NAME_A=['Night','Concrete','Velvet','Paper','Gold','Rust','Smoke','Glass','Iron','Sugar','Static','Low','High','Slow','Ghost','Cold','Silk','Brick','Neon','Rain','Copper','Midnight','Echo','Stone'];
export const NAME_B=['Drive','Avenue','Ritual','Weather','Theory','Season','Tape','Window','Engine','Garden','Signal','Prayer','Corner','Bridge','Motion','Sermon','Circuit','Parade','Fever','Harbor','Ladder','Mirror','Orbit','Static'];
