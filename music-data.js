// Fictional game-balance profiles. Historical starting tendencies can evolve in each career.
export const RECEPTION_WEIGHTS={songwriting:.30,audience:.20,production:.15,regional:.15,trends:.10,originality:.10};
export const NPC_MARKETS={'king-dre':'Los Angeles',saint:'New York','rico-v':'Houston','young-kade':'Atlanta',nyx:'Seattle',crash:'Detroit',bishop:'New York'};
export const GENRES={
  'old-school':{label:'Old school',from:1984,style:'old-school',writing:'old-school'},electro:{label:'Electro',from:1984,style:'electro',writing:'experimental-rap'},
  funk:{label:'Funk rap',from:1984,style:'funk',writing:'west-coast'},breakbeats:{label:'Breakbeats',from:1984,style:'breakbeats',writing:'old-school'},
  boombap:{label:'Boom bap',from:1990,style:'boombap',writing:'boom-bap'},'west-coast':{label:'West Coast',from:1990,style:'funk',writing:'west-coast'},
  soul:{label:'Soul / jazz rap',from:1990,style:'soul',writing:'conscious-rap'},southern:{label:'Southern rap',from:1990,style:'southern',writing:'southern-rap'},
  bass:{label:'Bass music',from:1984,style:'electro',writing:'commercial-rap'},bounce:{label:'Bounce',from:1990,style:'southern',writing:'southern-rap'},
  atmospheric:{label:'Atmospheric Southern',from:1990,style:'southern',writing:'introspective-rap'},alternative:{label:'Alternative hip-hop',from:1990,style:'soul',writing:'experimental-rap'},
  crunk:{label:'Crunk',from:2000,style:'crunk',writing:'southern-rap'},pop:{label:'Commercial rap',from:2000,style:'pop',writing:'commercial-rap'},
  trap:{label:'Trap',from:2003,style:'trap',writing:'trap'},melodic:{label:'Melodic rap',from:2010,style:'melodic',writing:'melodic-rap'},
  drill:{label:'Drill',from:2016,style:'drill',writing:'drill'},experimental:{label:'Contemporary experimental',from:2021,style:'experimental',writing:'experimental-rap'}
};
const era=(id,from,to,label,emphasis,genres,themes,audience,marketing,revenue,recording,distribution)=>({id,from,to,label,emphasis,genres,themes,audience,marketing,revenue,recording,distribution});
export const MUSICAL_ERAS=[
  era('pioneers',1984,1989,'Old-school hip-hop','Local recognition and live performances',{'old-school':90,electro:75,funk:70,breakbeats:85,bass:60},['community','competition','celebration'],{flow:.30,freestyle:.25,stage:.25,delivery:.20},{radio:1.35,street:1.5,magazine:.9},{records:.70,shows:.30,streams:0},'Four-track tape, drum machines and live DJ sets','Local vinyl and cassette runs'),
  era('golden',1990,1999,'Golden-era hip-hop','Lyricism, regional identity and albums',{boombap:90,'west-coast':82,soul:78,southern:60,alternative:48,bounce:48,atmospheric:45},['identity','storytelling','community','competition','survival'],{lyricism:.30,technical:.25,storytelling:.25,flow:.20},{radio:1.3,street:1.25,magazine:1.4},{records:.78,shows:.18,features:.04,streams:0},'Samplers, tape and DAT','Albums, record stores and regional distributors'),
  era('expansion',2000,2009,'Commercial expansion','Mixtapes, radio and crossover hits',{pop:90,southern:83,crunk:88,trap:68,'west-coast':62,boombap:58},['success','fame','financial-struggle','celebration'],{hitmaking:.40,delivery:.25,flow:.20,versatility:.15},{radio:1.45,street:1.2,magazine:1.05,blog:1.2},{records:.65,shows:.20,downloads:.12,streams:.03},'Digital workstations and professional tracking rooms','CDs, mixtapes, radio and early downloads'),
  era('digital',2010,2015,'Digital revolution','Trap and independent distribution',{trap:91,melodic:76,boombap:60,pop:74,alternative:65,atmospheric:59},['independence','ambition','identity','pressure'],{flow:.30,hitmaking:.25,creativity:.25,versatility:.20},{blog:1.4,social:1.25,viral:1.1,radio:1.0},{records:.20,downloads:.30,streams:.35,shows:.15},'Laptop studios and accessible digital recording','Blogs, downloads and independent digital distributors'),
  era('streaming',2016,2020,'Streaming dominance','Melodic rap and viral discovery',{melodic:95,trap:90,drill:84,pop:72,alternative:65},['fame','heartbreak','pressure','identity'],{hitmaking:.30,flow:.25,versatility:.25,creativity:.20},{social:1.35,viral:1.5,livestream:1.2,radio:.85},{streams:.72,shows:.20,records:.08},'Affordable home tracking and mobile promotion','Streaming services, playlists and viral clips'),
  era('independent',2021,null,'Modern independent industry','Artistic identity and direct audiences',{trap:83,drill:83,melodic:86,experimental:82,alternative:80,boombap:58},['artistic-freedom','identity','independence','legacy','personal-growth'],{creativity:.30,versatility:.25,hitmaking:.25,lyricism:.20},{social:1.2,viral:1.3,livestream:1.5,radio:.8},{streams:.65,direct:.20,shows:.10,records:.05},'Capable home studios and remote collaborations','Independent streaming, direct supporters and collectible editions')
];
const city=(id,name,area,tendencies,genres,themes,art)=>({id,name,area,tendencies,genres,themes,art});
export const REGIONAL_MARKETS=[
  city('new-york','New York','East Coast','Technical lyricism, storytelling and boom bap',{boombap:95,soul:80,breakbeats:75,'old-school':85},['community','identity','competition'],0),
  city('los-angeles','Los Angeles','West Coast','Funk basslines and West Coast sounds',{'west-coast':95,funk:90,pop:72,melodic:65},['celebration','success','community'],1),
  city('atlanta','Atlanta','South','Trap, melodic production and energetic hooks',{trap:97,melodic:92,crunk:90,southern:85},['ambition','celebration','success'],2),
  city('houston','Houston','South','Atmospheric bass and slower tempos',{atmospheric:97,southern:87,trap:67,funk:65},['independence','survival','reflection'],3),
  city('chicago','Chicago','Midwest','Soulful production, drill and experimentation',{soul:92,drill:90,alternative:75,experimental:77},['community','pressure','identity'],4),
  city('detroit','Detroit','Midwest','Unconventional rhythms and underground lyricism',{alternative:92,boombap:85,experimental:92,soul:79},['independence','competition','survival'],5),
  city('philadelphia','Philadelphia','East Coast','Battle rap and technical lyricism',{boombap:96,breakbeats:88,soul:75},['competition','rivalry','community'],6),
  city('memphis','Memphis','South','Dark production and rhythmic flows',{southern:93,trap:86,atmospheric:85,crunk:79},['survival','pressure','competition'],7),
  city('new-orleans','New Orleans','South','Bounce and danceability',{bounce:98,southern:85,funk:79,crunk:75},['celebration','community','resilience'],8),
  city('miami','Miami','South','Heavy bass and club records',{bass:98,electro:87,pop:83,crunk:75},['celebration','success','fame'],9),
  city('oakland','Oakland','West Coast','Independence, funk and regional authenticity',{funk:91,'west-coast':90,alternative:77,southern:60},['independence','community','identity'],10),
  city('seattle','Seattle','Northwest','Alternative and experimental hip-hop',{alternative:96,experimental:90,soul:78,boombap:70},['artistic-freedom','identity','personal-growth'],11)
];
export const REINVENTIONS=[{id:'earlier',label:'Return to an earlier sound'},{id:'emerging',label:'Explore an emerging sound'},{id:'cross-region',label:'Collaborate across regions'},{id:'commercial',label:'Move toward commercial music'},{id:'underground',label:'Return to underground roots'},{id:'identity',label:'Reinvent your artistic identity'}];
export const MUSIC_ART={achievements:['achievements',4,3],markers:['timeline-markers',4,3],regional:['regional-icons',4,3],identity:['identity-icons',4,4],trends:['trend-icons',4,4],lifecycle:['lifecycle-icons',4,2],frames:['dashboard-frames',3,2],eras:['era-illustrations',3,2]};
