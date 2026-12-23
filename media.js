// The press: seven outlets with an angle each. What you do in public becomes an event, and each outlet that cares
// writes its own story about it, in the form the year allows, after the time a story took to travel that year.
// docs/career-mode.md section 15E has the plan. Stories don't move numbers yet; public image (slice 5) will read them.
import * as E from './era.js';
import * as V from './voice.js';

// card: a frame in media/cards.webp (0 newspaper, 1 red magazine, 2 blue magazine, 3 browser window, 4 news card,
// 5 social post). forms: what the outlet is, from a year.
export const OUTLETS={
  vinyl:{name:'The Vinyl Room',cares:'Authenticity and history',face:{name:'Reggie Holloway',role:'Editor',portraits:'assets/press/reggie-holloway/portraits.webp'},
    forms:[[0,'Magazine',1]],room:'magazine-office'},
  spotlight:{name:'The Spotlight',cares:'Celebrity and popular artists',face:null,forms:[[0,'TV and magazine',2]],room:'tv-studio'},
  national:{name:'The National Frequency',cares:'National music coverage',face:{name:'Dana Ruiz',role:'Pulse 104',portraits:'assets/hosts/dana/portraits.webp'},
    forms:[[0,'Radio network',4]],room:'radio-classic'},
  culturewire:{name:'Culture Wire',cares:'Investigations',face:{name:'Simone Okafor',role:'Investigative reporter',portraits:'assets/press/simone-okafor/portraits.webp'},
    forms:[[0,'Newsletter',0],[2003,'Website',3]],room:'blog-office'},
  flashline:{name:'Flashline',cares:'Gossip and controversy',face:{name:'Imani Cole',role:'Gossip and culture',portraits:'assets/press/imani-cole/portraits.webp'},
    forms:[[0,'Gossip column',0],[2005,'Gossip blog',3],[2009,'App',5]],room:'blog-office'},
  daily:{name:'The Daily Current',cares:'Mainstream news',face:null,forms:[[0,'Newspaper',0],[2010,'News site',4]],room:'tv-studio'},
  business:{name:'Business Frequency',cares:'Ownership and the business',face:null,forms:[[0,'Business paper',0],[2000,'Business news',4]],room:'tv-studio'}
};
export function form(id,year){let f=OUTLETS[id].forms[0];for(const x of OUTLETS[id].forms)if(year>=x[0])f=x;return {label:f[1],card:f[2]};}
// How many months a story takes to reach print: three in the 1980s, none by the 2020s.
export const delay=state=>Math.max(0,Math.round(E.rules(state).news));

// ---------- what each outlet writes ----------
// h: headline, b: body, tone: how it reads for you. Lines a year can't have yet are skipped.
const S=(h,b,tone='neutral')=>({h,b,tone});
export const STORIES={
  breakout:{
    spotlight:[S('Everybody Wants to Know Who {you} Is','"{song}" came out of nowhere and now it\'s everywhere. The Spotlight meets the newest name in {city}.','up'),S('{you}: The Name on Every Lip','From the Underground to "{song}" on every radio. Is this the start of something big?','up')],
    flashline:[S('Overnight Sensation or One-Hit Wonder?','"{song}" is huge. Flashline asks whether {you} has a second one in them.'),S('{you} Is Having a Moment','Everyone\'s talking about "{song}". We\'re talking about who {you} has been seen with since.')],
    national:[S('"{song}" Breaks Out Beyond {city}','Stations across the country are adding {you}\'s "{song}". The National Frequency has it on the air tonight.','up')],
    business:[S('An Independent Hit, and {you} Owns It','"{song}" broke out without a label. Every dollar of {plays} goes to the artist first.','up')]
  },
  rave:{
    vinyl:[S('"{song}": A Record That Will Last','The Vinyl Room hears craft in every bar. "{song}" is the kind of record people still talk about in twenty years.','up'),S('{you} Writes Like They Mean It','"{song}" is proof that the craft is alive in {city}. Reggie Holloway calls it essential.','up')]
  },
  pan:{
    vinyl:[S('"{song}" Misses the Mark','Ambition without the writing to back it. The Vinyl Room expected more from {you}.','down')],
    flashline:[S('Did {you} Fall Off Already?','"{song}" is getting dragged all over {city}. Flashline counts the jokes.','down'),S('Ouch: The Reviews Are In for "{song}"','Nobody\'s being kind to {you} this week. Flashline has the worst of it.','down')]
  },
  diss:{
    flashline:[S('{you} vs {rival}: It\'s On','"{song}" names names. Flashline has the receipts and the reactions.'),S('{you} Just Went at {rival}','And {city} is choosing sides. Flashline breaks down every line of "{song}".')],
    vinyl:[S('The Art of the Diss Record','Whatever you think of the beef, "{song}" is sharp writing. {rival} has to answer.','up')],
    daily:[S('Rap Feud Heats Up','{you} and {rival} trade shots on record, and fans are picking sides.')]
  },
  album:{
    vinyl:[S('Review: "{title}"','{score}/10. {verdict}','{albumTone}')],
    national:[S('{you} Releases "{title}"','The new album is out now: {tracks} tracks. The National Frequency has the single in rotation.','up')],
    spotlight:[S('Inside "{title}"','{you} on the album, the pressure and what comes next.','up')]
  },
  quote:{
    vinyl:[S('"{quote}"','{you} on {show}, in their own words. The Vinyl Room liked what it heard.','up'),S('{you} Keeps It Real on {show}','"{quote}" Refreshing, says Reggie Holloway.','up')],
    flashline:[S('{you} Said WHAT on {show}?','"{quote}" Flashline has the clip and the reactions.'),S('Shots Fired on {show}','"{quote}" Somebody\'s going to take that personally.')],
    national:[S('{you} Talks to the Nation','On {show}: "{quote}"','up')],
    spotlight:[S('{you} Has Jokes','"{quote}" The Spotlight\'s favorite line of the week.','up')]
  },
  signed:{
    business:[S('{you} Signs With {labelName}','A {deal}: {advance} up front, {royalty}% royalty. {masters}')],
    spotlight:[S('{you} Joins {label}','Champagne at {label} this week. The Spotlight hears the advance was {advance}.','up')],
    vinylMajor:[S('{you} Goes Major','{label} has the budget. The Vinyl Room hopes the music survives the marketing.','down')],
    vinylHome:[S('A Home for Real Rap','{label} signing {you} is good news for anyone who cares about writing.','up')],
    culturewire:[S('What\'s in {you}\'s Contract?','Culture Wire looks at the fine print in {label}\'s deal. Some of it isn\'t pretty.','down')]
  },
  declined:{
    vinyl:[S('An Important Victory for Artistic Independence','{you} turned down {label}. The Vinyl Room approves.','up')],
    flashline:[S('Is {you} Throwing Away the Biggest Opportunity of Their Career?','{label} came calling. {you} said no. Flashline asks why.','down')],
    business:[S('Ownership Over the Check','A rising artist is putting long-term ownership ahead of {label}\'s money.','up')]
  },
  dropped:{
    business:[S('{label} Drops {you}','The numbers didn\'t add up, sources say.','down')],
    flashline:[S('{label} Cuts {you} Loose','Flashline hears it wasn\'t friendly.','down')]
  },
  leak:{
    culturewire:[S('Read {you}\'s {label} Contract','Culture Wire has the whole thing: the royalty, the masters and the fine print.','down')],
    business:[S('What {label} Pays a Rising Star','A leaked contract shows how the deal really works.')]
  },
  nominated:{
    spotlight:[S('{you} Up for an Award','"{title}" made the list. The Spotlight has the full nominations.','up')],
    vinyl:[S('A Nomination That Means Something','"{title}" is nominated. For once the committee listened.','up')]
  },
  exec:{
    business:[S('{name} Leaves {label}','{next} takes over. {label}\'s artists, {you} among them, wait to see what changes.')]
  },
  acquired:{
    business:[S('{buyer} Buys {label}','The deal closed this month. {label} keeps its name and its artists. {buyer} keeps the profits.')],
    culturewire:[S('What the {label} Sale Means for {you}','Culture Wire asks what happens to an artist when their label changes hands.','down')]
  },
  bounced:{
    flashline:[S('{you} Says {promoter} Stiffed Them','A sold-out show and a check that bounced. Flashline has the receipts.','down')],
    business:[S('Promoter Trouble','{promoter}\'s checks are bouncing again, artists say.')]
  },
  poached:{
    business:[S('{buyer} Buys {you} Out of {label}','A rare move: {buyer} paid to pry {you} loose from a deal.')],
    flashline:[S('{label} Loses {you} to {buyer}','Flashline hears the {label} offices took it badly.','down')]
  },
  masters:{
    business:[S('{you} Buys Back Their Masters','{you} now owns the recordings {label} used to hold.','up')],
    vinyl:[S('Ownership, Finally','{you} bought back their masters from {label}. The Vinyl Room raises a glass.','up')]
  },
  catalogue:{
    business:[S('{label} Buys Into {you}\'s Catalogue','A {price} deal for the recordings. Catalogues are the new gold.')],
    culturewire:[S('Did {you} Just Sell Their Future?','Culture Wire asks what {you} gave {label} for {price}.','down')]
  },
  lawsuit:{
    business:[S('{you} Sues {label} Over Royalties','The statements didn\'t add up, the filing says. {label} settled.')],
    flashline:[S('{you} Takes {label} to Court','Flashline has the filing. It\'s about money, and it\'s ugly.')]
  },
  public:{
    flashline:[S('{you} Calls Out {label}','{you} went public about how {label} treats them. Flashline hears the building is furious.')],
    culturewire:[S('Inside the {you} and {label} Standoff','Culture Wire talked to people on both sides. Nobody comes out of it clean.')]
  },
  bought:{
    business:[S('{you} Buys Out of {label} Deal','Freedom has a price. {you} paid it.'),],
    culturewire:[S('Why {you} Paid to Leave {label}','Culture Wire talked to people close to the deal.')]
  },
  tour:{
    spotlight:[S('{you} Takes Over Arenas','{sold} tickets across {dates} dates on the {tour}. {city} was the night everybody is still talking about.','up')],
    flashline:[S('On the Road With {you}','{dates} cities, {sold} tickets, and one unforgettable night in {city}. Flashline has the backstage stories.','up'),S('{you} Wraps the {tour}','The last bus pulled in. {sold} people came out, and {city} got the show of the tour.','up')],
    business:[S('The Numbers Behind the {tour}','{sold} tickets sold over {dates} dates. Business Frequency looks at what touring pays now.','up')]
  },
  festival:{
    flashline:[S('{you} at {festival}','The {slot} at {festival}: Flashline was in the field. Here\'s what the crowd said.','up')],
    culturewire:[S('{you} Brings It to {festival}','Culture Wire on a {slot} that the heads will be talking about for a while.','up')],
    spotlight:[S('{you} Owns {festival}','A {slot} in front of the biggest crowd of the summer. The Spotlight was there.','up')]
  },
  festivalFlop:{
    flashline:[S('{you} Loses the Field at {festival}','The {slot} at {festival} emptied out halfway through. Flashline asks what went wrong.','down')]
  },
  showFlop:{
    flashline:[S('{you} Bombs at {venue}','{crowd} people paid to see {you}, and plenty of them left early. Flashline was at the bar.','down')],
    spotlight:[S('What Happened to {you}?','A big room, a flat night. The Spotlight hears the set fell apart by the third song.','down')]
  },
  comeback:{
    flashline:[S('{you} Bounces Back','After the night everyone talked about, {you} gave {venue} a show worth talking about for the right reasons.','up')]
  },
  tourLoss:{
    business:[S('The {tour} Lost Money','{sold} tickets across {dates} dates weren\'t enough to cover the road. Touring is a business, and {you} just paid tuition.','down')]
  },
  viral:{
    flashline:[S('Everyone Is Talking About {you}','{what} is all anyone in {city} wants to discuss. Flashline has every reaction.'),S('{you} Breaks the Internet','{what} is everywhere, and the comments are a war zone.')],
    daily:[S('Rapper Sparks Debate','{what} has people arguing far beyond the music crowd.')],
    spotlight:[S('{you}: Famous for the Wrong Reasons?','{what} made {you} a household name this month. The Spotlight wonders if it lasts.')]
  },
  outfit:{
    spotlight:[S('What {you} Wore','The {piece} {where}. The Spotlight wants one.','up'),S('{you} Had the Look of the Month','{piece} {where}, and nobody looked at anything else.','up')],
    flashline:[S('Who Dressed {you}?','The {piece} {where} was a choice. Flashline has questions.','down'),S('{you}, Talk to a Mirror','The {piece} {where}. Flashline has seen better.','down')]
  },
  backlash:{
    flashline:[S('The Public Turns on {you}','The talk caught up with them. Flashline counts the people who aren\'t laughing anymore.','down'),S('Has {you} Gone Too Far?','The backlash is here, and it\'s loud.','down')],
    culturewire:[S('The Cost of Controversy','Culture Wire on how {you} spent their goodwill, and who\'s keeping score.','down')],
    business:[S('Partners Distance Themselves From {you}','The backlash is starting to cost real money, sources say.','down')]
  },
  brandLost:{
    business:[S('{brand} Drops {you}','The brand ended its deal with the rapper after a rough month in the press.','down')],
    flashline:[S('{brand} Wants Nothing to Do With {you}','And they made sure everyone heard about it.','down')]
  },
  sponsor:{
    business:[S('{you} Signs With {brand}','The brand gets a voice people listen to. Business Frequency looks at who needs whom.','up')],
    spotlight:[S('{you} Is the New Face of {brand}','The campaign is coming, and The Spotlight has seen the first pictures.','up')],
    vinylBrand:[S('{you}, Brought to You By {brand}','The Vinyl Room wishes them well, and asks what the next record is about.')]
  },
  soldout:{
    spotlight:[S('Gone: {you} Sells Out','The limited run of {what} didn\'t last the month. The Spotlight didn\'t get one either.','up')],
    flashline:[S('Did You Get One?','{you} made a small run of {what} and everybody is asking everybody else.','up')]
  },
  clothing:{
    business:[S('{you} Starts {brand}','Not a shirt with a name on it: a company. Business Frequency asks who\'s doing the sewing.','up')],
    spotlight:[S('First Look: {brand}','{you} has a clothing company. The Spotlight has seen the rack.','up')]
  },
  collection:{
    spotlight:[S('{brand} Has the Collection Everyone Wants','{you} has made something people wear without knowing the songs.','up')],
    business:[S('{brand} Sells Out Its New Collection','The numbers are good enough that people outside music are calling.','up')]
  },
  brandSold:{
    business:[S('{you} Sells {brand}','The price is private. The smile isn\'t.','up')]
  },
  apology:{
    flashline:[S('{you} Says Sorry. Do We Believe It?','The statement is out. Flashline reads between the lines.'),S('{you} Backs Down','A statement, a few careful words, and a lot of people asking why now.')],
    spotlight:[S('{you} Makes Things Right','A statement this week struck the right tone, The Spotlight hears.','up')]
  },
  surprise:{
    spotlight:[S('No Warning: {you} Drops "{title}"','No date, no poster, no single. The Spotlight found out when you did.','up')],
    flashline:[S('{you} Broke the Internet Tonight','"{title}" is out and nobody knew. Flashline is listening right now.','up'),S('Wait, {you} Did What?','"{title}" showed up out of nowhere, and everyone dropped what they were doing.','up')],
    business:[S('The Marketing Plan Was No Marketing','{you} put out "{title}" with no campaign at all. Executives are taking notes.','up')]
  },
  executive:{
    business:[S('{you} Trades the Mic for the Desk','The rapper is running {imprint} now. Business Frequency asks whether anyone believes it.','up')],
    vinyl:[S('Has {you} Stopped?','They say they\'re running {imprint}. The Vinyl Room says keep a pen close.')]
  },
  labelBreakout:{
    spotlight:[S('Who Is {artist}?','A year ago, nobody. Now "{what}" is everywhere, and {imprint} is taking calls.','up')],
    flashline:[S('{artist} Is Everywhere','You heard "{what}" three times today and it isn\'t even lunch.','up')],
    business:[S('The Ear Behind {artist}','{you} signed them when nobody else would. Business Frequency asks what {imprint} heard.','up')]
  },
  labelRecord:{
    vinyl:[S('{artist}, "{what}"','{imprint} puts out another record worth arguing about.','up')],
    business:[S('{imprint} Has Another One','{artist} releases "{what}", and the label keeps its run going.','up')]
  },
  labelLevel:{
    business:[S('{imprint} Is Growing Up','Business Frequency calls it {level} now. {you} calls it Tuesday.','up')]
  },
  labelMajor:{
    business:[S('The Big Labels Have Company','{imprint} is {level}. The old names have started asking who {you} is having lunch with.','up')],
    spotlight:[S('From {city} to the Top Floor','{you} built {imprint} one artist at a time. The Spotlight takes the lift.','up')]
  },
  moneyTrouble:{
    business:[S('Where Did {you}\'s Money Go?','Big records, big rooms, and people who say they haven\'t been paid.','down')],
    flashline:[S('{you}: Famous and Broke?','Flashline hears the last hotel wanted the money first.','down')]
  },
  backOnFeet:{
    business:[S('{you} Is Back on Solid Ground','Fewer people on the payroll, and somebody reads the statements now.','up')]
  },
  disputePublic:{
    flashline:[S('{you} and {other}: It\'s Getting Loud','It\'s about {what}. Neither of them is laughing.'),S('What Happened Between {you} and {other}?','People in the building say it started with {what}.')],
    business:[S('{you} in a Dispute With {other}','It\'s over {what}. Business Frequency hears neither side is close to signing anything.')]
  },
  disputeCourt:{
    business:[S('Judge Rules on {you} and {other}','{you} {result}. Both sides said they were happy with it, which can\'t be true.')],
    flashline:[S('{you} {result} in Court','{other} left by the side door.')]
  },
  disputeOver:{
    business:[S('{you} and {other} Have Settled It','The trouble over {what} is finished. Nobody will say for how much.')]
  },
  freeAgent:{
    business:[S('{artist} Moves to {imprint}','{label} loses one. Business Frequency counts the boxes.','up')],
    flashline:[S('{artist} Has a New Home','Goodbye {label}, hello {imprint}. Somebody is going to be upset.')]
  },
  catalogBought:{
    business:[S('{you} Is Buying Other People\'s Records','The old catalog of {artist} has a new owner, and it\'s a rapper. Business Frequency runs the numbers.','up')],
    vinyl:[S('Who Looks After {artist} Now?','{you} does. The Vinyl Room hopes somebody finds the original tapes.','up')]
  },
  labelBought:{
    business:[S('{you} Buys {label}','The little label from {city} has a new owner. Everybody there is keeping their desk, for now.','up')]
  },
  labelFolded:{
    business:[S('{label} Becomes Part of {imprint}','One name comes off the door. The artists move upstairs.')],
    vinyl:[S('Goodbye, {label}','{imprint} has the records now. The Vinyl Room is keeping the old sleeves.')]
  },
  rivalCatalog:{
    flashline:[S('{you} Owns the Records of {artist}. Yes, Really.','One of them gets paid when the other one gets played. Guess which.')],
    business:[S('The Records of {artist} Change Hands','The buyer is {you}. Nobody asked {artist}, who does not own them.')]
  },
  recordsBack:{
    vinyl:[S('{you} Gives {artist} Half of Their Records Back','For nothing. The Vinyl Room had to read it twice.','up')],
    spotlight:[S('The Kindest Thing in Music This Year','{you} handed {artist} half of their own records back.','up')]
  },
  holdingSold:{
    business:[S('{you} Cashes In','{what} sold for a price nobody will say out loud. Business Frequency heard it was high.')]
  },
  backedBroke:{
    spotlight:[S('Before {artist} Was {artist}','There was a rent payment, a van, and {you}.','up')],
    business:[S('The Money Behind {artist}','{you} paid for the first record when nobody else would pick up the phone.','up')]
  },
  imprint:{
    business:[S('{you} Launches {imprint}','From signing deals to offering them. Business Frequency looks at the new label\'s first moves.','up')],
    vinyl:[S('{imprint}: A New Home in {city}?','{you} starts a label. The Vinyl Room wants to know who they\'ll sign.','up')]
  }
};

// ---------- events and stories ----------
export function ensure(state){state.press??={events:[],stories:[]};return state.press;}
const you=state=>state.build.name.trim()||'THE UNKNOWN';
const clip=t=>t.length>110?`${t.slice(0,107).replace(/\s+\S*$/,'')}…`:t;
// Which outlets write about this event, and with which set of stories.
function coverage(state,kind,f){
  const big=state.fans>=1e5,out=[];
  const add=(set,outlet,when=true)=>{if(when&&STORIES[set]?.[outlet])out.push([set,outlet]);};
  if(kind==='release'){
    if(f.breakout){add('breakout','spotlight');add('breakout','flashline');add('breakout','national',state.fans>=2e4);add('breakout','business',!state.deal);}
    if(f.diss){add('diss','flashline');add('diss','vinyl',f.critic>=72);add('diss','daily',big);}
    else if(f.critic>=85)add('rave','vinyl');
    else if(f.critic<42&&state.fans>=5e3){add('pan','vinyl');add('pan','flashline',state.hype>=40);}
  }
  if(kind==='album'){add('album','vinyl');add('album','national',state.fans>=2e4);add('album','spotlight',big);}
  if(kind==='quote'){
    if(['story','craft','credit'].includes(f.approach))add('quote','vinyl');
    if(f.approach==='shots'||f.trait==='controversial'||f.callout)add('quote','flashline');
    if(f.show==='Pulse 104 Mornings')add('quote','national');
    if(['witty','bold'].includes(f.approach)&&state.fans>=2e4)add('quote','spotlight');
  }
  if(kind==='signed'){add('signed','business');add('signed','spotlight',f.amount>0);
    add('signed',['sterling','neon'].includes(f.labelId)?'vinylMajor':['crown','foundation'].includes(f.labelId)?'vinylHome':'none');add('signed','culturewire',f.traps>0);}
  if(kind==='declined'){add('declined','vinyl');add('declined','flashline',state.fans>=5e3||f.labelId==='sterling');add('declined','business');}
  if(kind==='dropped'){add('dropped','business');add('dropped','flashline');}
  if(kind==='leak'){add('leak','culturewire');add('leak','business');}
  if(kind==='nominated'){add('nominated','spotlight');add('nominated','vinyl');}
  if(kind==='exec')add('exec','business');
  if(kind==='acquired'){add('acquired','business');add('acquired','culturewire',state.fans>=1e4);}
  if(kind==='bounced'){add('bounced','flashline');add('bounced','business',state.fans>=1e4);}
  if(kind==='poached'){add('poached','business');add('poached','flashline',state.fans>=1e4);}
  if(kind==='masters'){add('masters','business');add('masters','vinyl');}
  if(kind==='catalogue'){add('catalogue','business');add('catalogue','culturewire',!f.half);}
  if(kind==='lawsuit'){add('lawsuit','business');add('lawsuit','flashline');}
  if(kind==='public'){add('public','flashline');add('public','culturewire',state.fans>=1e4);}
  if(kind==='bought'){add('bought','business');add('bought','culturewire');}
  if(kind==='viral'){add('viral','flashline');add('viral','daily',!f.local);add('viral','spotlight',!f.local&&state.fans>=2e4);}
  if(kind==='outfit')add('outfit',f.good?'spotlight':'flashline');
  if(kind==='backlash'){add('backlash','flashline');add('backlash','culturewire',state.fans>=2e4);add('backlash','business',!!state.deal||!!state.sponsors?.deals.length);}
  if(kind==='brandLost'){add('brandLost','business');add('brandLost','flashline');}
  if(kind==='sponsor'){add('sponsor','business');add('sponsor','spotlight',state.fans>=1e5);add('sponsor','vinylBrand',state.respect>=50);}
  if(kind==='soldout'){add('soldout','flashline');add('soldout','spotlight',state.fans>=1e5);}
  if(['clothing','collection'].includes(kind)){add(kind,'business');add(kind,'spotlight');}
  if(kind==='brandSold')add('brandSold','business');
  if(kind==='apology'){add('apology','flashline');add('apology','spotlight',state.fans>=2e4);}
  if(kind==='surprise'){add('surprise','spotlight');add('surprise','flashline');add('surprise','business',state.fans>=5e5);}
  if(kind==='executive'){add('executive','business');add('executive','vinyl');}
  if(kind==='labelBreakout'){add('labelBreakout','flashline');add('labelBreakout','spotlight');add('labelBreakout','business');}
  if(kind==='labelRecord'){add('labelRecord','vinyl');add('labelRecord','business',state.imprint?.level>=3);}
  if(kind==='labelLevel')add('labelLevel','business');
  if(kind==='labelMajor'){add('labelMajor','business');add('labelMajor','spotlight');}
  if(kind==='moneyTrouble'){add('moneyTrouble','business');add('moneyTrouble','flashline');}
  if(kind==='backOnFeet')add('backOnFeet','business');
  if(kind==='disputePublic'){add('disputePublic','flashline');add('disputePublic','business');}
  if(kind==='disputeCourt'){add('disputeCourt','business');add('disputeCourt','flashline',state.fans>=2e4);}
  if(kind==='disputeOver')add('disputeOver','business');
  if(kind==='freeAgent'){add('freeAgent','business');add('freeAgent','flashline',state.fans>=1e5);}
  if(kind==='catalogBought'){add('catalogBought','business');add('catalogBought','vinyl');}
  if(kind==='labelBought')add('labelBought','business');
  if(kind==='labelFolded'){add('labelFolded','business');add('labelFolded','vinyl');}
  if(kind==='rivalCatalog'){add('rivalCatalog','flashline');add('rivalCatalog','business');}
  if(kind==='recordsBack'){add('recordsBack','vinyl');add('recordsBack','spotlight');}
  if(kind==='holdingSold')add('holdingSold','business');
  if(kind==='backedBroke'){add('backedBroke','spotlight');add('backedBroke','business');}
  if(kind==='imprint'){add('imprint','business');add('imprint','vinyl');}
  if(kind==='festival'){if(f.bad)add('festivalFlop','flashline');else{add('festival','flashline');add('festival','culturewire',f.heritage);add('festival','spotlight',f.big);}}
  if(kind==='show'){if(f.flop){add('showFlop','flashline');add('showFlop','spotlight',state.fans>=1e5);}else add('comeback','flashline');}
  if(kind==='tour'){if(f.loss)add('tourLoss','business');else{add('tour','spotlight',f.big);add('tour','flashline');add('tour','business',f.big);}}
  return out.map(([set,o])=>[set,o.startsWith('vinyl')?'vinyl':o]).map(([set,o],i)=>[set,o,out[i][1]]);
}
// Something public happened. Each outlet that cares files a story, out after the year's delay.
export function event(state,kind,facts={}){
  const P=ensure(state),id=`${kind}:${state.month}:${P.events.length}`,due=state.month+delay(state),year=state.startYear+Math.floor(due/12);
  P.events.unshift({id,kind,month:state.month,facts});P.events.length=Math.min(P.events.length,60);
  const vars={you:you(state),city:state.build.scene==='Global / Other'?'the city':state.build.scene,plays:V.term(state,'plays',year),...facts,
    quote:facts.quote?clip(facts.quote):''};
  const r=V.seeded(`press:${id}`),made=[];
  for(const [set,outlet,key] of coverage(state,kind,facts)){
    const list=STORIES[set][key].filter(s=>V.fits(state,s.h+' '+s.b,year));if(!list.length)continue;
    const s=list[Math.floor(r()*list.length)],f=form(outlet,year);
    const story={id:`${id}:${outlet}`,event:id,kind:set,outlet,headline:V.fill(s.h,vars),body:V.fill(s.b,vars),tone:V.fill(s.tone,vars),month:state.month,due,form:f.label,card:f.card,read:false};
    P.stories.unshift(story);made.push(story);
  }
  P.stories.length=Math.min(P.stories.length,80);
  return made;
}
// Stories that are out by now, newest first; and the ones that came out this month.
export const published=state=>(state.press?.stories??[]).filter(s=>s.due<=state.month).sort((a,b)=>b.due-a.due);
export const fresh=state=>published(state).filter(s=>s.due===state.month);
export const unread=state=>published(state).filter(s=>!s.read).length;
export function markRead(state){for(const s of published(state))s.read=true;}
export const waiting=state=>(state.press?.stories??[]).filter(s=>s.due>state.month).length;

// ---------- the facts each kind of event carries ----------
export function onRelease(state,song,rivalName){
  return event(state,'release',{song:song.title,critic:song.critic,breakout:!!song.breakout,diss:song.type==='diss'&&!!rivalName,rival:rivalName??''});
}
export function onAlbum(state,album){
  const score=Math.round(album.critic)/10;
  return event(state,'album',{title:album.title,tracks:album.tracks,score:score.toFixed(1),albumTone:score>=7.2?'up':score<5.5?'down':'neutral',
    verdict:score>=8?`A complete statement from ${you(state)}.`:score>=6?'Strong moments, an uneven whole.':`Not the album ${you(state)} needed.`});
}
export function onInterview(state,entry,answers,showName){
  const best=answers.filter(a=>a.success).sort((a,b)=>b.hype+b.respect-(a.hype+a.respect))[0]??answers[0];if(!best?.say)return [];
  return event(state,'quote',{quote:best.say,show:showName,approach:best.approach,trait:best.trait,callout:answers.some(a=>a.reply?.startsWith('Hold on.'))});
}
export function onSigned(state,l,type,terms,traps){
  const money=n=>n?`$${n.toLocaleString('en-US')}`:'nothing';
  return event(state,'signed',{label:l.short,labelName:l.name,labelId:l.id,deal:type.toLowerCase(),advance:money(terms.advance),amount:terms.advance,royalty:terms.royalty,
    masters:{label:'The label owns the masters.',shared:'The masters are shared.',artist:`${you(state)} keeps the masters.`}[terms.masters],traps});
}
