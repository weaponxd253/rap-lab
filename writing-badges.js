// Six songwriting achievements on the wall (docs/phase-9.6-plan.md): for the one who writes in secret, and for the one who
// never needed anybody. Each reads what the career already remembers.
import * as Legacy from './catalog-legacy.js';
import * as Auth from './authenticity.js';
import * as Pen from './pen.js';

export const RULES={majors:5,million:1e6,classics:5,big:10,believed:50,after:12};
const wrote=song=>!song.lyricDraft?.hires?.length&&!song.lyricDraft?.collaborators?.length;   // a consultant's notes don't count: you still picked
const lines=song=>song.lyricDraft?.sections?.length?song.lyricDraft.sections.some(s=>s.entries?.some(e=>!e.by)):true;   // songs from before the notebook are yours
const out=s=>s.songs.filter(x=>x.status==='released');
// Everything writing for other people has paid: fees, and what the songs have earned since.
export const earned=s=>(s.pen?.earned??0)+(s.rights?.placed??[]).reduce((n,x)=>x.kind==='written'?n+x.earned+(x.work?0:x.fee):n,0);
export const classics=s=>(s.albums??[]).filter(a=>a.legacyRecord?.history?.some(h=>Legacy.classic(h.status))&&Legacy.albumSongs(s,a).some(lines));
// Through it: you beat them with no paper, or a year has gone by and people believe you.
export const through=s=>(s.scandal?.past??[]).some(x=>x.big&&(x.ending==='won'||!s.scandal.open&&s.month-x.month>=RULES.after&&Auth.value(s)>=RULES.believed));

export const ACHIEVEMENTS=[
  ['invisible-pen','The Invisible Pen','Write a hit for somebody else that nobody knew was yours.','silver',7,s=>(s.pen?.past??[]).some(x=>x.hit&&(x.secret||x.told!=null))],
  ['favorite-writer','Your Favorite Rapper\'s Favorite Writer',`Write for ${RULES.majors} artists who are known everywhere.`,'gold',8,s=>Pen.majors(s)>=RULES.majors],
  ['million-dollar-pen','The Million-Dollar Pen','Earn $1 million writing for other people.','gold',5,s=>earned(s)>=RULES.million],
  ['behind-the-classics','Behind the Classics',`Have your words on ${RULES.classics} albums people call classics.`,'platinum',10,s=>classics(s).length>=RULES.classics],
  ['no-pen-no-paper','No Pen, No Paper','Come through a big ghostwriting scandal: win the battle over it, or still be believed a year later.','silver',9,s=>through(s)],
  ['every-word-mine','Every Word Mine','Go platinum when you wrote every song you ever released.','gold',11,s=>(s.plaques??[]).some(p=>p.level!=='gold')&&out(s).every(wrote)]
].map(([id,label,detail,tier,writingArt,test])=>({id,label,detail,tier,writingArt,test}));
