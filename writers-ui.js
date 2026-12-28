// The hiring page (writers.js): which song, what help, who, and on what terms. All the business happens here; the notebook
// only shows who has which section. Also the "Who wrote it" block on a song's own page.
import {el} from './ui.js';
import * as W from './writers.js';
import * as D from './song-drafts.js';
import {writer,ratingFor} from './writer-data.js';
import {sectionNames} from './writing-guide.js';
import {weekIndex} from './career.js';
import * as Ind from './industry.js';
import * as R from './rivals.js';
import {writingArt} from './lyric-notebook.js';
const cash=n=>`$${n.toLocaleString('en-US')}`;
export const dueIn=(state,h)=>{const n=h.due-weekIndex(state);return n<=0?'due now':n===1?'due next week':`due in ${n} weeks`;};
const secret=n=>n>=90?'Never talks':n>=75?'Keeps quiet':n>=60?'Mostly quiet':'Talks';
const odds=p=>p<.02?'under 2%':`about ${Math.round(100*p)}%`;
const tough=n=>n>=70?'Hard on price':n>=45?'Fair on price':'Easy on price';
const styleName=id=>id.replaceAll('-',' ');

// view: {draftId, kind, sectionId, writerId, terms, agreement, tape, open, target, strategy}. act(run,done): run on a copy of the career, saved before it shows.
export function renderHiring({state,view,act,onRender,onNotebook}){
  const drafts=D.drafts(state).filter(d=>!['recorded','archived'].includes(d.status)).sort((a,b)=>b.updatedWeek-a.updatedWeek);
  if(!drafts.some(d=>d.id===view.draftId))view.draftId=drafts[0]?.id??null;
  view.kind??='cowriter';view.terms??='usual';
  const diss=view.kind==='diss',targets=diss?R.targets(state):[],strategies=Object.entries(R.STRATEGIES).filter(([,s])=>!s.live);
  if(diss){if(!targets.some(t=>t.id===view.target))view.target=(targets.find(t=>t.incoming)??targets[0])?.id??null;view.strategy??=strategies[0][0];}
  // A diss writer starts a song of their own, so there may be no draft at all.
  const d=diss?{type:'diss',style:'battle-rap',strategy:view.strategy,sections:[],hires:[]}:drafts.find(x=>x.id===view.draftId);
  if(!d&&!W.kinds().includes('diss'))return el('div',{class:'hire'},el('p',{class:'muted',text:'There\'s nothing to work on yet. Start a song in the notebook, then come back for help with it.'}),el('button',{type:'button',class:'cta',text:'Open the notebook',onclick:()=>onNotebook(null)}));
  const names=d?sectionNames(d):{},parts=d&&!diss?W.partsFor(d,view.kind):[];if(!(view.kind==='ghost'&&view.sectionId==='all')&&!parts.some(s=>s.id===view.sectionId))view.sectionId=(parts.find(s=>!s.entries.length)??parts[0])?.id??null;
  const set=x=>()=>{Object.assign(view,x);onRender();},why=diss?view.target?null:'You have nobody to aim it at.':W.helpBlocked(d,view.kind);
  const pick=(label,value,items,onpick)=>el('label',{class:'hire-field'},el('span',{text:label}),el('select',{'aria-label':label,onchange:e=>onpick(e.target.value)},...items.map(([id,text])=>el('option',{value:id,text,selected:id===value}))));
  const working=(diss?D.ensure(state).legacySessions.filter(s=>s.savedSongId==null&&s.status!=='archived').flatMap(s=>(s.hires??[]).map(h=>({...h,draftId:s.id,part:s.title}))):d?.hires??[]).filter(h=>h.status==='working'||h.status==='delivered');
  return el('div',{class:'hire'},
    diss?el('div',{class:'hire-song'},targets.length?pick('Who it\'s about',view.target,targets.map(t=>[t.id,t.incoming?`${t.name} · dissed you`:t.name]),id=>{view.target=id;onRender();}):null,pick('How to go at them',view.strategy,strategies.map(([id,s])=>[id,s.label]),id=>{view.strategy=id;onRender();}))
    :d?el('div',{class:'hire-song'},pick('Which song',d.id,drafts.map(x=>[x.id,`${x.title} · ${D.ACTIVITIES[x.type]}`]),id=>{Object.assign(view,{draftId:id,sectionId:null,writerId:null});onRender();}),
      el('button',{type:'button',class:'ghost-button',text:'Open it in the notebook',onclick:()=>onNotebook(d)})):null,
    working.length?el('ul',{class:'hire-now','aria-label':'Working on this song'},...working.map(h=>el('li',{},el('span',{},el('strong',{text:writer(h.writerId).name}),document.createTextNode(` · ${h.part}${h.share?` · ${h.share}% of the song`:''} · ${h.status==='delivered'?'handed in':dueIn(state,h)}`)),
      h.status==='working'?el('button',{type:'button',class:'link-button',text:'Call it off',title:'The fee is spent',onclick:()=>{if(confirm(diss?`Call ${writer(h.writerId).name} off? The ${cash(h.fee)} is spent.`:`Take ${h.part} back from ${writer(h.writerId).name}? The ${cash(h.fee)} is spent.`))act(copy=>W.callOff(copy,h.draftId??d.id,h.id),()=>diss?'Called off.':`${h.part[0].toUpperCase()+h.part.slice(1)} is yours again.`);}}):null))):null,
    el('div',{class:'hire-kinds',role:'radiogroup','aria-label':'What you need'},...W.kinds().map(id=>[id,W.HELP[id]]).map(([id,k])=>el('button',{type:'button',role:'radio','aria-checked':String(view.kind===id),class:'hire-kind',onclick:set({kind:id,sectionId:null,writerId:null})},el('strong',{text:k.label}),el('span',{text:k.line}),el('small',{text:k.share?`${k.credit} · about ${k.share}% of the song`:`${k.credit} · no share`})))),
    why?el('p',{class:'hire-why',role:'status',text:why}):null,
    !why&&['cowriter','ghost'].includes(view.kind)&&parts.length>1?pick('Which verse',view.sectionId,[...(view.kind==='ghost'?[['all','All of them']]:[]),...parts.map(s=>[s.id,`${names[s.id]}${s.entries.length?' (theirs would replace what you have)':''}`])],id=>{view.sectionId=id;onRender();}):null,
    why?null:el('div',{class:'hire-list'},...W.around(state).map(w=>({w,shut:W.closed(state,w)})).sort((a,b)=>!!a.shut-!!b.shut||fit(b.w,d,view.kind)-fit(a.w,d,view.kind)).map(({w,shut})=>card(state,d,w,shut,view,{act,set,onRender,onNotebook}))),
    el('p',{class:'muted',text:W.CONFIDENTIAL.on?'When your artist drafts or assists, that\'s still your own writing. Only the people on this page count as outside writers.':'When your artist drafts or assists, that\'s still your own writing. Only the people on this page count as outside writers, and all of them are credited.'}));
}
const fit=(w,d,kind)=>ratingFor(w,d,kind==='hook');
function card(state,d,w,shut,view,{act,set,onRender,onNotebook}){
  const busy=shut?null:W.busy(state,w),open=!shut&&!busy&&view.writerId===w.id,hidden=!!W.HELP[view.kind].secret,openly=view.kind==='diss'&&!!view.open,quiet=hidden&&!openly,more={sectionId:view.sectionId,open:openly,agreement:quiet&&!!view.agreement,tape:quiet&&!!view.tape},deal={writerId:w.id,kind:view.kind,terms:view.terms,...more,target:view.target,strategy:view.strategy},cost=W.fee(state,w,view.kind,d,'usual',{sectionId:view.sectionId,open:openly}),weeks=W.weeksFor(w,view.kind,more.tape),consult=view.kind==='consultant';
  const worth=consult?null:W.worth(state,d,w,view.kind),known=Ind.ensure(state).known.includes(w.id);
  const ratings=[['Lyrics',w.lyrics],['Rhyme',w.rhyme],['Stories',w.story],['Hooks',w.hooks]];
  return el('article',{class:`hire-card${open?' open':''}${shut||busy?' shut':''}`},
    writingArt('attribute',view.kind==='hook'?4:0,{className:'hire-face'}),
    el('div',{class:'hire-who'},el('header',{},el('strong',{text:w.name}),el('small',{text:`${w.home}${known?` · ${Ind.standing(state,w.id).label}`:''}`})),el('p',{text:w.blurb}),
      el('ul',{class:'hire-ratings'},...ratings.map(([k,n])=>el('li',{},document.createTextNode(`${k} `),el('b',{text:String(n)})))),
      el('p',{class:'hire-fit',text:`${secret(w.discretion)} · ${tough(w.bargain)}${consult?'':` · ${weeks===1?'1 week':`${weeks} weeks`}`} · ${w.styles.includes(d.style)?`Knows ${styleName(d.style)}`:`Doesn't usually write ${styleName(d.style)}`}`})),
    shut||busy?el('p',{class:'hire-shut',text:shut??busy}):el('div',{class:'hire-price'},el('strong',{text:cash(cost)}),worth?el('small',{text:`${view.kind==='hook'?'Hook':'Verse'} about ${worth.theirs}${worth.theirs<=worth.drafted+2?', no better than your draft':''}`}):null,open?null:el('button',{type:'button',class:'choice small',onclick:set({writerId:w.id,terms:'usual'})},el('strong',{text:'Talk terms'}))),
    open?terms():null);
  function terms(){
    const why=W.hireBlocked(state,view.kind==='diss'?null:d,deal),price=W.fee(state,w,view.kind,d,view.terms,more),no=W.askBlocked(state,w);
    return el('div',{class:'hire-terms'},
      worth?el('p',{class:'hire-worth'},document.createTextNode(`${view.kind==='hook'?'A hook':'A verse'} from ${w.name.split(' ')[0]} comes in at about `),el('b',{text:String(worth.theirs)}),document.createTextNode('. Your artist\'s draft gets about '),el('b',{text:String(worth.drafted)}),document.createTextNode(', and your best picks up to '),el('b',{text:String(worth.best)}),document.createTextNode(worth.theirs<=worth.drafted+2?'. This wouldn\'t improve the song.':worth.best>worth.theirs+2?'. You can do better yourself, with care.':'. That\'s more than your artist can do alone.'))
        :el('p',{class:'hire-worth',text:'They read what you have today. If they wouldn\'t change a line, there\'s no charge.'}),
      consult?null:el('div',{class:'hire-options',role:'radiogroup','aria-label':'The terms'},...Object.entries(W.TERMS).map(([id,t])=>el('button',{type:'button',role:'radio','aria-checked':String(view.terms===id),class:'hire-kind',onclick:()=>{view.terms=id;onRender();}},el('strong',{text:t.label}),el('small',{text:`${cash(W.fee(state,w,view.kind,d,id,more))} and ${W.share(view.kind,id)}% of the song`})))),
      worth?.hook?el('p',{class:'hire-worth'},document.createTextNode('Their hook comes in at about '),el('b',{text:String(worth.hook.theirs)}),document.createTextNode(`. Your artist's draft gets about ${worth.hook.drafted}, and your best picks up to ${worth.hook.best}.`)):null,
      hidden?quietly():null,
      el('div',{class:'hire-actions'},
        el('button',{type:'button',class:'cta',disabled:!!why,onclick:()=>act(copy=>W.hire(copy,d.id??null,deal),r=>{view.writerId=null;if(r.kind==='consultant'){onNotebook(d,r.notes[0]);return `${w.name.split(' ')[0]} marked ${r.notes.length===1?'one line':'two lines'}.`;}return `${w.name} is on it: ${r.part}, ${dueIn(state,r)}.`;})},document.createTextNode(consult?`Pay ${cash(price)} for a read`:`Hire for ${cash(price)}`)),
        el('button',{type:'button',class:'ghost-button',disabled:!!no,title:no??'',onclick:()=>act(copy=>W.ask(copy,w.id),r=>r.line),text:no?'Price is settled':`Ask for a lower price · ${Math.round(100*W.askOdds(state,w))}%`})),
      el('small',{class:why?'warn':'muted',text:why??(consult?'Free of actions. Nothing changes until you pick.':'1 action · −5 energy. Paid now.')}));
  }
  // Who hears about it, and the chance anybody ever does.
  function quietly(){
    const box=(key,label,line)=>el('label',{class:'hire-check'},el('input',{type:'checkbox',checked:!!view[key],onchange:e=>{view[key]=e.target.checked;onRender();}}),el('span',{},el('strong',{text:label}),el('small',{text:line})));
    const yearly=W.yearlyRisk(state,w,more),three=W.within(yearly,3);
    return el('div',{class:'hire-quiet'},
      view.kind==='diss'?box('open','Credit them openly','Everybody knows who wrote it. Nothing to hide, and it costs less.'):null,
      quiet?box('agreement','Signed agreement','They promise in writing to say nothing. A fifth more, and it gets out less often.'):null,
      quiet?box('tape','They record it for you first','Cheaper, and a week sooner if it takes longer than one. But then a tape of them doing your song exists.'):null,
      quiet?el('p',{class:'hire-risk'},el('strong',{text:W.riskWord(three)}),document.createTextNode(` · once it's released, ${odds(W.within(yearly,1))} in a year, ${odds(three)} in three, ${odds(W.within(yearly,5))} in five. If it gets out, people stop believing it's you.`)):null);
  }
}

// On a song's page: section by section, who's credited, and how the song is shared.
export function renderRecord({state,song,act=null}){
  const r=W.record(state,song),live=song.status==='released';
  const button=(text,why,line,run,done)=>el('div',{class:'secret-act'},el('button',{type:'button',class:'ghost-button',disabled:!!why||!act,text,onclick:()=>act(run,()=>done)}),el('small',{text:why??line}));
  return el('section',{class:'song-record'},el('h3',{text:'Who wrote it'}),
    el('p',{class:'muted',text:r.yours===100?'Every word is yours.':`You wrote ${r.yours}% of the words.`}),
    r.parts.length?el('ul',{class:'record-parts'},...r.parts.map(p=>el('li',{},el('strong',{text:p.name}),el('span',{text:p.who.length===1?p.who[0].name:p.who.map(x=>`${x.name} (${x.text})`).join(', ')})))):null,
    el('dl',{class:'record-facts'},
      el('div',{},el('dt',{text:'Idea'}),el('dd',{text:r.concept})),
      el('div',{},el('dt',{text:'Credited'}),el('dd',{text:r.credits.map(c=>c.id==='you'?c.name:`${c.name} (${c.what[0].toLowerCase()+c.what.slice(1)})`).join(', ')})),
      el('div',{},el('dt',{text:song.status==='released'?'The song belongs to':'Shares so far'}),el('dd',{text:r.shares.map(x=>`${x.name} ${x.share}%`).join(' · ')}))),
    r.secrets.length?el('div',{class:'record-secrets'},el('h4',{text:'Only you see this'}),...r.secrets.map(x=>el('div',{class:'record-secret'},
      el('p',{},el('strong',{text:x.name}),document.createTextNode(` wrote ${x.part}. ${x.h.share?`Their share is under the name ${x.company}. `:''}Nobody has been told.`)),
      el('dl',{class:'record-facts'},...[['Agreement',x.agreement?'Signed':'None'],['Tape of them',x.tape?'There is one':x.h.tape?'You bought it back':'None'],['Who knows',x.knows.join(', ')],['Will it get out?',`${x.word}${live?`: ${odds(x.three)} in the next three years`:', once it\'s released'}`]].map(([k,v])=>el('div',{},el('dt',{text:k}),el('dd',{text:v})))),
      x.warned!=null&&live?el('p',{class:'warn',role:'status',text:'Somebody is asking who wrote this. If you do nothing, it comes out.'}):null,
      x.warned!=null&&live?button(`Settle it · ${cash(W.quietPrice(state,x.h))}`,W.settleBlocked(state,x.h),'They stop asking, and it\'s half as likely to come up again.',copy=>W.settle(copy,song.id,x.h.id),'Nobody is asking any more.'):null,
      x.tape?button(`Buy the tape · ${cash(W.tapePrice(x.h))}`,W.tapeBlocked(state,x.h),'It can\'t get out if it\'s yours.',copy=>W.buyTape(copy,song.id,x.h.id),'The tape is yours.'):null))):null);
}
