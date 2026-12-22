// Artistic identity content: attributes, directions, projects, events, statuses and art layouts.
// Balance values live here so tuning never means editing the rules (song-dna.js, album-studio.js, ...).
export const ART={
  attribute:['attribute-icons',4,4],direction:['direction-icons',4,3],chemistry:['chemistry-icons',4,3],sound:['sound-icons',4,4],
  legacy:['legacy-badges',4,3],achievement:['achievement-badges',4,3],cohesion:['cohesion-icons',4,2],event:['studio-events',4,2]
};
// The sixteen permanent attributes of a song, in the order of attribute-icons.webp.
export const SONG_ATTRIBUTES=[
  ['lyrical','Lyrical quality'],['emotional','Emotional depth'],['authenticity','Artistic authenticity'],['hook','Hook memorability'],
  ['commercial','Commercial accessibility'],['originality','Musical originality'],['replay','Replay value'],['production','Production quality'],
  ['narrative','Narrative depth'],['rhythm','Rhythmic complexity'],['melodic','Melodic appeal'],['cultural','Cultural relevance'],
  ['regional','Regional identity'],['experimentation','Musical experimentation'],['energy','Performance energy'],['timeless','Timeless appeal']
].map(([id,label],art)=>({id,label,art}));
export const attributeLabel=id=>SONG_ATTRIBUTES.find(a=>a.id===id)?.label??id;

// What a song sets out to do. priority: the attributes that decide whether it got there, by weight.
// aim: what getting there is worth, and to whom. Only some directions pay in reach, on purpose.
const direction=(id,label,blurb,priority,aim,extra={})=>({id,label,blurb,priority,aim,...extra});
export const DIRECTIONS=[
  direction('commercial-hit','Commercial hit','Reach as many people as possible.',{hook:.4,replay:.3,commercial:.3},{reach:1}),
  direction('lyrical-showcase','Lyrical showcase','Prove what you can do with words.',{lyrical:.5,rhythm:.3,originality:.2},{critics:1,respect:.5}),
  direction('personal-statement','Personal statement','Say something true about your own life.',{authenticity:.45,emotional:.4,narrative:.15},{loyalty:1,critics:.5}),
  direction('street-record','Street record','Make the record the block plays.',{authenticity:.35,cultural:.35,energy:.3},{regional:1,respect:.5}),
  direction('experimental-record','Experimental record','Try something nobody has done.',{experimentation:.5,originality:.5},{critics:.7,legacy:1}),
  direction('community-message','Community message','Speak for people who aren\'t heard.',{cultural:.5,authenticity:.3,lyrical:.2},{respect:1,legacy:.5}),
  direction('party-anthem','Party anthem','Move a room.',{energy:.4,rhythm:.3,melodic:.3},{live:1,reach:.6}),
  direction('comeback','Comeback or reinvention','Show them a different artist.',{originality:.4,emotional:.3,energy:.3},{critics:.5,loyalty:.4,reach:.3}),
  direction('love-song','Love song','Make somebody feel it.',{emotional:.4,melodic:.35,hook:.25},{loyalty:.8,reach:.5}),
  direction('hometown-anthem','Hometown anthem','Put your city on the record.',{regional:.5,energy:.25,hook:.25},{regional:1,loyalty:.4,live:.4}),
  direction('diss-record','Diss record','Leave nothing for them to say back.',{energy:.3,lyrical:.4,originality:.3},{respect:.8,reach:.4},{type:'diss'}),
  direction('timeless-classic','Timeless classic','Make something that outlasts you.',{timeless:.5,production:.25,emotional:.25},{legacy:1,critics:.6})
].map((d,art)=>({...d,art}));
export const directionOf=id=>DIRECTIONS.find(d=>d.id===id)??null;
// While you work toward a direction, its attributes get the attention and the rest get a little less.
export const FOCUS={priority:4,other:-1.5};

// Projects: size, expectations and which parts of cohesion they lean on.
// emphasis multiplies COHESION_WEIGHTS (then normalised). expects: the attributes critics listen for.
export const COHESION_WEIGHTS={thematic:.25,sequencing:.20,emotional:.15,production:.15,bookends:.10,variety:.10,direction:.05};
export const COHESION_LABELS={thematic:'Thematic consistency',sequencing:'Track sequencing',emotional:'Emotional progression',production:'Production consistency',bookends:'Opening and closing',variety:'Musical variety',direction:'Creative direction'};
export const PROJECT_TYPES=[
  {id:'studio',label:'Studio album',min:6,max:12,sweet:[8,10],commit:true,blurb:'Structure, production quality and variety.',emphasis:{},expects:{production:.4,replay:.3,hook:.3},reach:1},
  {id:'concept',label:'Concept album',min:6,max:12,sweet:[7,10],commit:true,blurb:'Narrative and thematic cohesion.',emphasis:{thematic:1.5,emotional:1.3,variety:.6},expects:{narrative:.5,emotional:.3,lyrical:.2},reach:.95},
  {id:'mixtape',label:'Mixtape',min:6,max:12,sweet:[8,12],commit:false,blurb:'Energy, experimentation and authenticity.',emphasis:{thematic:.6,production:.6,variety:1.6,bookends:1.2},expects:{energy:.4,experimentation:.3,authenticity:.3},reach:.95},
  {id:'ep',label:'EP',min:3,max:6,sweet:[4,6],commit:false,blurb:'A focused identity, kept consistent.',emphasis:{thematic:1.2,production:1.4,variety:.5},expects:{authenticity:.4,production:.3,originality:.3},reach:.85},
  {id:'collaborative',label:'Collaborative album',min:6,max:12,sweet:[7,10],commit:true,partner:true,blurb:'Chemistry and a shared direction. One producer makes at least half of it.',emphasis:{production:1.4,direction:2},expects:{production:.5,originality:.5},reach:1},
  {id:'compilation',label:'Compilation',min:6,max:12,sweet:[8,12],commit:false,catalogue:true,blurb:'The quality and range of the catalog you already have.',emphasis:{thematic:.5,variety:1.6,emotional:.7},expects:{timeless:.6,replay:.4},reach:.5}
];
export const projectType=id=>PROJECT_TYPES.find(t=>t.id===id)??PROJECT_TYPES[0];
export const COHESION_TIERS=[[94,'Complete statement'],[86,'Defining body of work'],[78,'Cohesive project'],[68,'Shared sound'],[58,'Balanced'],[48,'Connected sketches'],[36,'Loose ideas'],[0,'Fractured']]
  .map(([min,label],i)=>({min,label,art:7-i}));
export const PERFECT_SEQUENCING=95;
// The part a track plays, in the order of track-cards.webp.
export const TRACK_ROLES=[['opener','Opening track'],['energy','High-energy track'],['story','Storytelling'],['centerpiece','Emotional centerpiece'],['single','Promotional single'],['experiment','Creative detour'],['interlude','Interlude'],['closer','Closing track']].map(([id,label],art)=>({id,label,art}));
export const INTERLUDES=[
  {id:'spoken',label:'Spoken word',energy:28,emotion:70},{id:'skit',label:'Skit',energy:50,emotion:35},{id:'instrumental',label:'Instrumental bridge',energy:42,emotion:55},
  {id:'message',label:'Message from home',energy:20,emotion:80},{id:'crowd',label:'Live crowd',energy:80,emotion:50}
];
export const MAX_INTERLUDES=3,MAX_PROJECTS=12;
// Themes that belong together, so an album about ambition, success and pressure reads as one idea.
export const THEME_FAMILIES={ambition:'rise',success:'rise',fame:'rise',pressure:'rise',competition:'rise',rivalry:'rise',independence:'rise',
  'financial-struggle':'struggle',survival:'struggle',comeback:'struggle',redemption:'struggle',regret:'struggle',
  heartbreak:'bonds',loyalty:'bonds',betrayal:'bonds',friendship:'bonds',family:'bonds',
  identity:'self','personal-growth':'self','artistic-freedom':'self',legacy:'self',nostalgia:'self',
  'social-commentary':'people',community:'people',celebration:'people'};
export const TONE_FAMILIES={confident:'bold',energetic:'bold',defiant:'bold',triumphant:'bold',celebratory:'bold',focused:'bold',
  reflective:'inward',melancholy:'inward',regretful:'inward',nostalgic:'inward',calm:'inward',tense:'inward',hopeful:'warm',romantic:'warm',empathetic:'warm',humorous:'warm'};

// Traits a signature sound is made of, in the order of sound-icons.webp. adjective and noun build the identity's name.
export const SOUND_TRAITS=[
  ['technical','Complex multisyllabic lyricism','Technical','Lyricist'],['storytelling','Vivid storytelling','Narrative','Storyteller'],
  ['dark','Dark atmospheric production','Nocturnal','Mood Architect'],['hooks','Unforgettable hooks','Melodic','Hitmaker'],
  ['conscious','Community and social commentary','Conscious','Voice of the People'],['aggressive','Aggressive delivery','Ferocious','Firebrand'],
  ['experimental','Experimental production','Experimental','Sound Designer'],['cinematic','Cinematic arrangements','Cinematic','Scene Setter'],
  ['funk','Funk grooves','Funky','Groove Keeper'],['bass','Heavy bass','Heavyweight','Low-End Specialist'],
  ['vulnerable','Emotionally vulnerable songwriting','Confessional','Confessor'],['flows','Shape-shifting flows','Agile','Flow Technician'],
  ['soul','Soul and jazz textures','Soulful','Soul Stylist'],['minimal','Minimalist arrangements','Stripped-Back','Minimalist'],
  ['party','Party energy','Electric','Party Starter'],['fusion','Genre fusion','Genre-Bending','Fusionist']
].map(([id,label,adjective,noun],art)=>({id,label,adjective,noun,art}));
export const SOUND_STAGES=[[88,'Iconic sound'],[72,'Signature sound'],[55,'Recognizable sound'],[35,'Emerging sound'],[0,'Finding a voice']];

// Producer chemistry, in the order of chemistry-icons.webp.
export const CHEMISTRY_STAGES={spark:['Creative spark',0],language:['Finding a language',1],growing:['Growing together',2],respect:['Creative equals',3],new:['New connection',4],tension:['Creative tension',5],
  broken:['Broken connection',6],vision:['Shared vision',7],sync:['In sync',8],loyal:['Loyal partnership',9],signature:['Signature partnership',10],legendary:['Legendary partnership',11]};
// What each kind of producer wants out of a career. Pulling the other way costs chemistry.
export const PRODUCER_AIMS={
  commercial:{likes:['commercial-hit','party-anthem','love-song'],dislikes:['experimental-record','lyrical-showcase']},
  experimental:{likes:['experimental-record','comeback','timeless-classic'],dislikes:['commercial-hit']},
  underground:{likes:['street-record','personal-statement','lyrical-showcase','hometown-anthem'],dislikes:[]},
  established:{likes:['personal-statement','community-message','timeless-classic','hometown-anthem'],dislikes:['diss-record']},
  legendary:{likes:['timeless-classic','personal-statement','community-message'],dislikes:['commercial-hit','diss-record']}
};

// The long view of a record, in the order of legacy-badges.webp.
export const LEGACY_STATUSES=[
  ['forgotten','Forgotten record','Few people bring it up anymore.'],['underrated','Underrated release','Better than its numbers.'],
  ['favorite','Dedicated fan favorite','The one your people ask for.'],['underground','Underground classic','The heads know every word.'],
  ['anthem','Regional anthem','Home still plays it.'],['cult','Cult classic','A small audience that never let it go.'],
  ['acclaimed','Critically acclaimed','The reviews held up.'],['hit','Timeless commercial hit','Still on after all these years.'],
  ['rediscovered','Post-release rediscovery','A new audience found it.'],['influential','Culturally influential','Other artists point to it.'],
  ['era','Era-defining release','What those years sounded like.'],['legendary','Legendary masterpiece','Nobody argues about it now.']
].map(([id,label,blurb],art)=>({id,label,blurb,art}));
export const legacyStatus=id=>LEGACY_STATUSES.find(s=>s.id===id)??null;

// Encounters in the studio, in the order of studio-events.webp. The rules and consequences are in studio-events.js.
export const STUDIO_EVENTS=[
  ['breakthrough','Creative breakthrough','A line you wrote off comes back to you as something else entirely.'],
  ['revisions','The producer suggests revisions','{producer} puts a finger on the second verse. "This isn\'t it yet."'],
  ['guest-hook','A guest vocalist transforms the hook','A session singer tries the chorus her own way, and the room goes quiet.'],
  ['disagreement','Creative disagreement','{producer} hears one record. You hear another.'],
  ['discovery','Accidental musical discovery','A wrong pad, a wrong setting, and a sound nobody has heard before.'],
  ['performance','An exceptional vocal performance','The control room stops talking halfway through the take.'],
  ['fatigue','Excessive revisions','Crumpled pages everywhere. You can\'t tell anymore whether it\'s getting better.'],
  ['synergy','Exceptional creative chemistry','You and {producer} finish each other\'s ideas all night.']
].map(([id,label,text],art)=>({id,label,text,art}));

export const ACHIEVEMENT_INFO=[
  ['cohesive-project','Cohesive project','Release a project with 80 cohesion or more.','bronze'],
  ['producer-chemistry','Producer chemistry','Reach 75 chemistry with a producer over three recordings.','bronze'],
  ['concept-album','Concept album','Release a concept album with 75 cohesion and a 75 from critics.','silver'],
  ['signature-sound','Signature sound','Make one trait of your sound unmistakable: 72 strength over five releases.','silver'],
  ['experimental-success','Experimental success','Get 78 or more from critics for an experimental record or a wide-ranging project.','silver'],
  ['perfect-sequencing','Perfect sequencing','Release a project whose running order scores 95 or more.','silver'],
  ['emotional-masterpiece','Emotional masterpiece','Release a project with a full emotional arc, deep songs and a 78 from critics.','gold'],
  ['legendary-partnership','Legendary partnership','Six recordings, three hits and two years with one producer at 85 chemistry.','gold'],
  ['cult-classic','Cult classic','Have a record become a cult classic.','gold'],
  ['artistic-reinvention','Reinvention','Establish a second, different signature sound.','gold'],
  ['acclaimed-discography','Acclaimed discography','Release three projects that critics score 80 or more.','platinum'],
  ['legendary-identity','Legendary identity','Hold an iconic sound for five years and twenty releases, and influence other artists.','platinum']
].map(([id,label,detail,tier],artistryArt)=>({id,label,detail,tier,artistryArt}));
