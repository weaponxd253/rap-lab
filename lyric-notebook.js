import {el} from './ui.js';
import * as W from './songwriting.js';
import * as G from './writing-guide.js';
import {atomic} from './production.js';
import * as Library from './lyric-library.js';
import * as B from './beats.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as Music from './music-world.js';
import {directionOptions} from './artistry-ui.js';
import {HELP,writer} from './writer-data.js';
import {notesOn} from './writers.js';
import * as Pen from './pen.js';
const D=W.drafts;
export const ART={concept:['concept-icons',5,5],style:['style-icons',4,4],tone:['emotion-icons',4,4],activity:['activity-icons',3,2],structure:['structure-icons',4,4],draft:['draft-icons',4,4],rhyme:['rhyme-icons',4,4],attribute:['attribute-icons',4,3],progress:['notebook-progress',3,2],achievement:['achievement-icons',4,3],accessory:['accessories',4,4]};
export function writingArt(kind,index,{className='',label=''}={}){const [file,cols,rows]=ART[kind];return el('span',{class:`writing-art ${className}`,role:label?'img':null,'aria-label':label||null,'aria-hidden':label?null:'true',style:{backgroundImage:`url("assets/songwriting/${file}.png")`,backgroundSize:`${cols*100}% ${rows*100}%`,backgroundPosition:`${cols===1?0:index%cols/(cols-1)*100}% ${rows===1?0:Math.floor(index/cols)/(rows-1)*100}%`}});}
const sectionIcons={'intro':0,'verse':1,'hook':4,'pre-chorus':2,'bridge':6,'outro':7,'guest-verse':9,'instrumental-break':11,'ad-libs':10};
const sectionName=s=>s.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase());
// The numbers behind the words, for anyone who wants to study them.
function analysis(f,draft){
  const row=(k,v,than)=>el('span',{class:than==null?'':v>than?'up':v<than?'down':''},document.createTextNode(`${k} `),el('b',{text:String(v)})),hook=draft.sections.some(s=>D.isHook(s));
  return el('div',{class:'write-forecast'},
    el('div',{class:'bo-stats'},f.versed?row('Lyrics so far',f.lyrics,f.assist.lyrics):null,f.hooked?row('Hook so far',f.hook,f.assist.hook):null,row('Artist\'s draft gets about',hook?`${f.assist.lyrics} (hook ${f.assist.hook})`:f.assist.lyrics),row('Your best',hook?`${f.best.lyrics} (hook ${f.best.hook})`:f.best.lyrics),
      f.versed?row('Rhyme',f.technical):null,f.versed?row('Artistry',f.artistry):null,f.hooked?row('Hook potential',f.hookPotential):null,f.versed?row('Risk',f.risk):null),
    el('p',{class:'notebook-note',text:'Lyrics and hook go into the song\'s quality. Your ratings set the range, and the lines you pick decide where in it you land: rhyme, carry the thought on, don\'t repeat yourself, and keep hooks short. The rest are notes on the writing; originality can also help a new sound catch on.'}));
}
// Why a finished song can't be kept yet, with the button that puts it right.
export const blockNote=(stop,onclick,disabled=false)=>el('div',{class:'keep-why',role:'status'},el('p',{},el('strong',{text:stop.reason}),el('span',{text:stop.detail})),el('button',{type:'button',class:'notebook-button cta',disabled,text:stop.fix.label,onclick}));
export function renderLyricNotebook({state,draft,view,preview,onAction,onRender,onPreview,onStop,onFinish,onExit,onHire,onHandIn=null,onFix=null}){
  const left=document.getElementById('wr-left'),right=document.getElementById('wr-right'),book=document.getElementById('wr-book');book.classList.add('lyric-notebook');book.dataset.activity=draft.type;
  const locked=draft.status==='recorded'||draft.status==='archived',pending=!!view.pending,button=(text,onclick,options={})=>el('button',{type:'button',class:'notebook-button',...options,disabled:pending||!!options.disabled,text,onclick});
  const mutate=f=>onAction(options=>f({...options,expectedRevision:draft.revision}));
  if(!draft.sections.some(s=>s.id===view.sectionId)){view.sectionId=draft.sections[0]?.id;view.replaceIndex=null;}
  const section=draft.sections.find(s=>s.id===view.sectionId),concept=Library.CONCEPTS.find(c=>c.id===draft.concept),style=Library.WRITING_STYLES.find(c=>c.id===draft.style),tone=Library.TONES.find(c=>c.id===draft.tone),feedback=D.evaluateDraft(state,draft),saved=draft.status==='recorded'?state.songs.find(s=>s.id===draft.songId)?.songwritingFeedback:null;
  const names=G.sectionNames(draft),sName=x=>names[x.id],blank=draft.sections.every(x=>!x.entries.length),setup=!locked&&blank&&!view.began&&!(draft.hires??[]).some(h=>h.status==='working'),tips=G.tipsOn(state)&&!locked;
  document.getElementById('wr-title').textContent=setup?'Start a new song':draft.title;
  document.getElementById('wr-meta').textContent=setup?D.ACTIVITIES[draft.type]:`${concept.label} · ${style.label} · ${tone.label}`;
  document.getElementById('wr-progress').textContent=pending?'Saving…':'Saved';
  const select=(label,value,items,onchange,{disabled=false}={})=>el('label',{class:'notebook-field'},document.createTextNode(label),el('select',{'aria-label':label,disabled:pending||locked||disabled,onchange:e=>onchange(e.target.value)},...items.map(item=>el('option',{value:item.id,text:item.label,selected:item.id===value}))));
  const update=changes=>{if('instrumentalId' in changes)onStop();return mutate(options=>D.updateBrief(state,draft.id,changes,options));};
  // The five that shape every song, then everything else for whoever wants it.
  const essentials=()=>el('div',{class:'notebook-brief-fields'},
    el('label',{class:'notebook-field wide'},'Song title',el('input',{type:'text',value:draft.title==='Untitled song'?'':draft.title,placeholder:'Leave blank to name it from your first line',maxlength:100,'aria-label':'Song title',disabled:pending||locked,onchange:e=>update({title:e.target.value})})),
    select('What is your song about?',draft.concept,Library.CONCEPTS,value=>update({concept:value})),
    select('Writing style',draft.style,Library.WRITING_STYLES,value=>update({style:value})),
    select('Emotional tone',draft.tone,Library.TONES,value=>update({tone:value})),
    select('Instrumental',draft.instrumental.id,[...(locked||B.find(state,draft.instrumental.id,draft.type)?[]:[{id:draft.instrumental.id,label:'Choose a beat'}]),...B.available(state,draft.type).map(b=>({id:b.id,label:`${b.name} · ${b.bpm} BPM`}))],value=>update({instrumentalId:value})));
  // Who's writing: the only thing the notebook knows about it. Fees, shares and names are settled on the hiring page.
  const hires=(draft.hires??[]).filter(h=>h.status==='working'||h.status==='delivered'),mate=draft.collaborators[0],out=D.writingNow(draft,section.id);
  const arrangement=()=>select('Writing arrangement',hires[0]?.kind??(mate?'mate':'you'),[...(hires.length?[]:[{id:'you',label:'You write it all'}]),...(mate?[{id:'mate',label:`With ${R.rival(mate)?.name??'a friend'}`}]:[]),...Object.entries(HELP).filter(([id])=>id!=='diss').map(([id,k])=>({id,label:hires.some(h=>h.kind===id)?`${k.label}: ${writer(hires.find(h=>h.kind===id).writerId).name}`:`${k.label}…`}))],
    value=>value==='you'&&mate?update({collaborators:[]}):value in HELP&&!hires.some(h=>h.kind===value)?onHire({draftId:draft.id,kind:value}):onRender());
  const advanced=()=>el('details',{class:'notebook-advanced',open:!!view.advanced,ontoggle:e=>{view.advanced=e.target.open;}},
    el('summary',{},el('strong',{text:'Advanced creative settings'}),el('small',{text:'Optional. These start out set for you.'})),
    el('div',{class:'notebook-brief-fields'},
      select('Creative direction',draft.direction??'',directionOptions(draft.type),value=>update({direction:value||null})),
      select('Second subject',draft.secondaryConcept,[{id:'',label:'None'},...Library.CONCEPTS],value=>update({secondaryConcept:value})),
      select('Song structure',draft.structure,D.STRUCTURES,value=>mutate(options=>D.changeStructure(state,draft.id,{kind:'preset',preset:value},options)).then(done=>{if(done){view.sectionId=null;onRender();}}),{disabled:!blank}),
      select('How you write',draft.approach,Object.entries(D.APPROACHES).map(([id,label])=>({id,label})),value=>update({approach:value})),
      arrangement(),
      select('Career inspiration',draft.inspiration??'',[{id:'',label:'General / imagined story'},...[...Library.careerEvidence(state)].map(id=>({id,label:sectionName(id)}))],value=>update({inspiration:value||null})),
      el('label',{class:'notebook-checkbox'},el('input',{type:'checkbox',checked:draft.allowExplicit,disabled:pending||locked,onchange:e=>update({allowExplicit:e.target.checked})}),document.createTextNode('Allow explicit content')),
      el('p',{class:'notebook-note',text:`Creative direction is what the song is for; writing style is how it sounds on the page; tone is how it feels. ${Music.profile(state).label} leans toward ${Music.profile(state).themes.slice(0,4).join(', ').replaceAll('-',' ')} right now. Follow it or write against it.`})));
  const tip=text=>tips?el('div',{class:'writing-tip',role:'note'},el('p',{},el('strong',{text:'Tip '}),document.createTextNode(text)),button('Hide tips',()=>onAction(options=>atomic(state,copy=>G.hideTips(copy),options)))):null;
  const goTo=s=>{view.sectionId=s.id;view.replaceIndex=null;view.refresh=0;onRender();for(const n of [book,right,left])n.scrollTop=0;};
  const player=()=>el('div',{class:'notebook-player'},button(preview?'■':'▶',()=>preview?onStop():onPreview(draft.instrumental),{'aria-label':preview?'Stop instrumental':'Preview instrumental',title:preview?'Stop instrumental':'Preview instrumental'}),
    preview?button(preview.state==='paused'?'Resume':'Pause',()=>{if(preview.state==='paused')preview.resume();else preview.pause?.();onRender();},{disabled:!preview.pause}):null,preview?button('Restart',()=>{preview.restart?.();onRender();},{disabled:!preview.restart}):null,
    el('span',{class:'notebook-beat',text:`${draft.instrumental.name} · ${draft.instrumental.bpm} BPM`}));
  const status=document.getElementById('wr-status'),actions=document.getElementById('wr-actions');status.hidden=setup;actions.hidden=false;book.classList.toggle('setup',setup);
  if(setup){
    // One page to say what the song is, one to say what happens next.
    const assist=button('Assist the full song',()=>{view.began=true;return mutate(options=>D.fillDraft(state,draft.id,options));});
    left.replaceChildren(...[el('h2',{text:'What are you writing?'}),tip(draft.assignment!=null&&Pen.job(state,draft.assignment)?`${Pen.job(state,draft.assignment).name} wants: ${Pen.wants(Pen.job(state,draft.assignment)).toLowerCase()}. Keep it about that. Nothing is spent until you hand it in.`:'Pick a subject and begin. Everything here can be changed later, and nothing is spent until you keep the song.'),essentials(),advanced()].filter(Boolean));
    right.replaceChildren(el('h3',{},writingArt('activity',draft.type==='storytelling'?3:draft.type==='experimental'?2:1),document.createTextNode('What you\'ll write')),
      el('ol',{class:'notebook-plan'},...draft.sections.map(x=>el('li',{},writingArt('structure',sectionIcons[x.kind]),el('strong',{text:sName(x)}),el('span',{text:x.target?G.bars(x.target):'No lyrics'})))),
      el('p',{class:'notebook-note',text:'You get a few lines at a time. Pick the one that follows best. Short on time? Your artist can write the whole thing, and it\'s still your song.'}),el('div',{class:'notebook-tools'},assist));
    actions.replaceChildren(player(),button('Begin writing',()=>{view.began=true;view.advanced=false;onRender();for(const n of [book,right,left])n.scrollTop=0;},{class:'cta notebook-begin'}));
    return;
  }
  const settings=el('details',{class:'notebook-brief',open:!!view.briefOpen,ontoggle:e=>{view.briefOpen=e.target.open;}},el('summary',{text:'Song settings'}),essentials(),advanced());
  const arrange=el('details',{class:'notebook-arrange',open:!!view.arrangeOpen,ontoggle:e=>{view.arrangeOpen=e.target.open;}},el('summary',{text:'Arrange sections'}),
    select('Add section',view.addSection??'verse',Library.schema.sections.map(id=>({id,label:sectionName(id)})),value=>{view.addSection=value;onRender();}),
    button('Add section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'add',sectionType:view.addSection??'verse'},options)),{disabled:locked}),
    button('Move section earlier',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'move',sectionId:section.id,direction:-1},options)),{disabled:locked||draft.sections[0]===section}),
    button('Move section later',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'move',sectionId:section.id,direction:1},options)),{disabled:locked||draft.sections.at(-1)===section}),
    button('Repeat section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'repeat',sectionId:section.id},options)),{disabled:locked}),
    button('Remove section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'remove',sectionId:section.id},options)),{disabled:locked||draft.sections.length<=1}),
    section.kind!=='instrumental-break'?el('label',{class:'notebook-field'},'Bars in section',el('input',{type:'number',min:1,max:32,value:section.target,'aria-label':'Bars in section',disabled:pending||locked,onchange:e=>mutate(options=>D.changeStructure(state,draft.id,{kind:'length',sectionId:section.id,target:Number(e.target.value)},options))})):null,
    button(section.required?'Make section optional':'Require this section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'optional',sectionId:section.id},options)),{disabled:locked}));
  const marks=locked?[]:notesOn(draft),marked=(id,i)=>marks.find(n=>n.sectionId===id&&n.index===i);
  const text=el('div',{class:'notebook-written'},el('h3',{},writingArt('structure',sectionIcons[section.kind]),document.createTextNode(sName(section))),
    section.kind==='instrumental-break'?el('p',{text:'An instrumental break. No lyrics are required.'}):null,
    ...section.entries.map((entry,i)=>el('article',{class:`written-passage${view.replaceIndex===i?' revising':''}`},
      ...entry.lines.map(line=>el('p',{text:line})),entry.by?el('small',{class:'passage-by',text:writer(entry.by)?.name??'A writer'}):null,marked(section.id,i)?el('small',{class:'passage-note',text:`Marked by ${writer(draft.consult.writerId).name}. Revise it to see better lines.`}):null,el('div',{class:'passage-tools'},
        button('Revise',()=>{view.replaceIndex=i;view.refresh=0;onRender();},{disabled:locked||!!out,'aria-label':`Revise passage ${i+1}`}),
        button('Cross out',()=>mutate(options=>D.removePassage(state,draft.id,section.id,i,options)),{disabled:locked||!!out,'aria-label':`Cross out passage ${i+1}`}),
        entry.explicit&&entry.cleanVariantId?button('Use clean variant',()=>mutate(options=>D.choosePassage(state,draft.id,section.id,entry.cleanVariantId,{...options,replaceIndex:i})),{disabled:locked||!Library.lyricById(entry.cleanVariantId)}):null,
        button(D.ensure(state).favorites.some(f=>f.id===entry.id)?'Unfavorite':'Favorite',()=>onAction(options=>D.favorite(state,entry,options))),
        entry.status==='draft'?el('small',{class:'draft-content-badge',text:'Development Draft'}):null))),
    out?el('p',{class:'notebook-blank',text:`${writer(out.writerId).name} is writing this part.`}):!section.entries.length&&section.kind!=='instrumental-break'?el('p',{class:'notebook-blank',text:'Your next lines go here.'}):null);
  const written=draft.sections.reduce((n,s)=>n+D.sectionLines(s),0);
  left.replaceChildren(...[text,
    section.alternatives.length?el('details',{},el('summary',{text:'Alternative passages'}),...section.alternatives.map((a,i)=>el('div',{class:'notebook-alternative'},el('p',{text:a.entry.lines.join('\n')}),button('Restore alternative',()=>mutate(options=>D.restoreAlternative(state,draft.id,section.id,i,options)),{disabled:locked})))):null,
    draft.history.length?el('details',{},el('summary',{text:'Revision history'}),...draft.history.slice(0,12).map(h=>el('p',{class:'notebook-note',text:`Revision ${h.revision}: ${h.kind.replaceAll('-',' ')} · game week ${h.week+1}`}))):null,settings,arrange].filter(Boolean));
  const result=locked?{options:[],reason:draft.status==='recorded'?'Recorded lyrics are preserved. Start another draft for a new version.':'This draft is archived. Restore it to continue.'}:out?{options:[],reason:`${writer(out.writerId).name} is writing this part. ${out.due-C.weekIndex(state)<=1?'It should be in next week':`It takes about ${out.due-C.weekIndex(state)} more weeks`}. You can carry on with the rest.`}:D.sectionLines(section)>=section.target&&view.replaceIndex==null?{options:[],reason:'This section is written.'}:D.optionsFor(state,draft,section.id,{replaceIndex:view.replaceIndex,refresh:view.refresh??0});
  // A consultant's lines come first when you revise one they marked. You still pick.
  const note1=view.replaceIndex!=null?marked(section.id,view.replaceIndex):null;
  if(note1){const theirs=note1.options.map(id=>Library.lyricById(id)).filter(e=>e&&!Library.eligibility(e,D.contextFor(state,draft,section.id,{replaceIndex:view.replaceIndex}))).map(entry=>({entry,noted:true}));result.options=[...theirs,...result.options.filter(o=>!theirs.some(t=>t.entry.id===o.entry.id))].slice(0,5);}
  const next=!locked&&view.replaceIndex==null?G.progress(draft,section.id).next:null;
  const readiness=draft.status==='recorded'?'Recorded lyrics are preserved. Start another draft for a new version.':draft.status==='archived'?'Restore this archived draft before editing.':D.readiness(state,draft),spendWhy=!locked&&draft.songId==null?C.blocked(state,'write'):null;
  // Why this line would work next, in the words the score uses.
  const lineNote=(s,entry)=>{const why=D.lineCraft(draft,s.id,entry,view.replaceIndex??undefined).why;return why.length?why.join(' · '):s.entries.length?'Doesn\'t connect to your last line':'A plain way in';};
  // The line, then why it would work, all on the card.
  const card=(i,entry,onclick,options,noted)=>{const b=button('',onclick,options);b.append(el('span',{class:'lyric-lines',text:`${i+1}. ${entry.lines.join('\n')}`}),el('small',{class:'lyric-why',text:`${noted?`${writer(draft.consult.writerId).name.split(' ')[0]} suggests this · `:''}${lineNote(section,entry)}${entry.status==='draft'?' · Draft':''}`}));return b;};
  // Always in view: how far along, what's next, the beat and the way on.
  const p=G.progress(draft,section.id),step=G.nextStep(draft,section.id,{blocked:readiness,spend:spendWhy,revising:view.replaceIndex!=null}),keepable=!locked&&!readiness&&!spendWhy;
  status.replaceChildren(el('div',{class:'song-progress'},el('strong',{text:`${p.done}/${p.target} bars`}),el('div',{class:'song-progress-bar',role:'progressbar','aria-label':'Song progress','aria-valuemin':'0','aria-valuemax':String(p.target),'aria-valuenow':String(p.done)},el('i',{style:{width:`${p.target?100*p.done/p.target:0}%`}}))),
    el('nav',{class:'notebook-sections','aria-label':'Song structure'},...p.rows.map((r,i)=>button(`${r.full?'✓ ':''}${r.name} · ${D.writingNow(draft,r.id)?'with a writer':`${r.done}/${r.target}`}`,()=>goTo(draft.sections[i]),{'aria-pressed':String(r.id===section.id),class:`notebook-section-button${r.full?' full':''}`}))),
    el('p',{class:`song-next${step.ready?' ready':''}`,role:'status',text:`${step.ready?'✓ ':''}${step.text}`}));
  status.querySelector('[aria-pressed=true]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
  const onward=next?button(`Next: ${sName(next)}`,()=>goTo(next),{class:`${keepable?'':'cta '}notebook-next`}):null;
  const work=draft.assignment!=null?Pen.job(state,draft.assignment):null;
  // A gray button never stands alone: it says how much is left, or the reason sits beside the one button that helps.
  const stop=locked?null:G.keepBlock(state,draft,work?{spend:!work.sent,verb:'hand it in'}:{}),show=(name,sel)=>{view[name]=true;if(name==='advanced')view.briefOpen=true;onRender();const n=left.querySelector(sel);n?.scrollIntoView({block:'center'});n?.focus({preventScroll:true});};
  const fix=id=>id==='explicit'?update({allowExplicit:true}):id==='beat'?show('briefOpen','[aria-label="Instrumental"]'):id==='arrange'?show('arrangeOpen','[aria-label="Add section"]'):id==='leave'||!onFix?onExit():onFix(id);
  const keep=stop?.left?button(`${work?'Hand it in':draft.songId!=null?'Save revised lyrics':'Keep song'} · ${G.bars(stop.left)} to go`,null,{class:'cta notebook-keep',disabled:true}):stop?blockNote(stop,()=>fix(stop.fix.id),pending):work?button(`Hand it in to ${work.name}`,()=>mutate(options=>Pen.handIn(state,work.id,options)).then(r=>{if(r)onHandIn?.(r);}),{class:'cta notebook-keep',disabled:locked||!!Pen.handInBlocked(state,work)}):button(draft.songId!=null?'Save revised lyrics':keepable?'Keep song · ready to record':'Keep song',()=>mutate(options=>D.finishDraft(state,draft.id,options)).then(song=>{if(song)onFinish(song);}),{class:'cta notebook-keep',disabled:!keepable});
  actions.replaceChildren(...[player(),view.replaceIndex!=null?button('Keep current passage',()=>{view.replaceIndex=null;onRender();}):null,onward,locked||onward&&!keepable?null:keep].filter(Boolean));
  const note=G.feedback(draft,feedback,{concept:concept.label}),lyricTip=out?null:blank?'Tap a line to put it on the page. The small print says why it would work.':view.replaceIndex==null&&next?'That section is written. Move on, or revise any line on the page.':!readiness?spendWhy&&!work?null:work?`About ${Pen.read(state,work).score}. They expect ${work.need}. ${Pen.read(state,work).word}`:'That\'s a whole song. Keep it, then record it at the mic.':section.entries.length===1?'Lines that rhyme with the last one, or carry its thought on, make the song stronger.':null;
  const panel=locked?null:el('section',{class:'song-feedback','aria-label':'Songwriting feedback'},el('h3',{text:'Songwriting feedback'}),
    el('dl',{},...note.rows.map(r=>el('div',{class:r.word==='Needs work'?'low':''},el('dt',{text:r.label}),el('dd',{},el('strong',{text:r.word}),r.value==null?null:document.createTextNode(` · ${r.value}`)),el('span',{class:'song-feedback-bar','aria-hidden':'true'},el('i',{style:{width:`${r.value??0}%`}}))))),
    el('div',{class:'song-suggestion'},el('p',{},el('strong',{text:'Suggestion '}),document.createTextNode(note.tip.text)),note.tip.sectionId!=null&&view.replaceIndex==null?button('Revise that line',()=>{goTo(draft.sections.find(x=>x.id===note.tip.sectionId));view.replaceIndex=note.tip.index;onRender();},{'aria-label':`Revise ${note.tip.where}`}):null),
    el('details',{open:!!view.analysis,ontoggle:e=>{view.analysis=e.target.open;}},el('summary',{text:'Detailed analysis'}),analysis(feedback,draft)));
  const rightContent=[el('h3',{},document.createTextNode(view.replaceIndex!=null?`Revise ${sName(section)}`:result.options.length?`Next line of ${sName(section)}`:sName(section))),
    lyricTip?tip(lyricTip):null,
    section.entries.length&&result.options.length&&view.replaceIndex==null?el('p',{class:'notebook-last'},el('small',{text:'Your last line'}),document.createTextNode(section.entries.at(-1).lines.at(-1))):null,
    result.reason&&(locked||!p.here.full)?el('p',{class:'notebook-note',role:'status',text:result.reason}):null,
    ...result.options.map(({entry,noted},i)=>el('div',{class:'lyric-offer'},
      card(i,entry,()=>mutate(options=>D.choosePassage(state,draft.id,section.id,entry.id,{...options,replaceIndex:view.replaceIndex})).then(value=>{if(value){view.replaceIndex=null;view.refresh=0;onRender();}}),{'data-lyric-option':String(i+1),class:'lyric-choice',disabled:locked,
        ...(draft.type==='storytelling'?{style:{backgroundPosition:(()=>{const tile={setup:0,development:1,conflict:2,tension:3,climax:4,turn:4,resolution:5,reflection:5}[entry.narrativeStage??section.narrativeStage]??0;return `${tile%3*49.75+.3}% ${tile<3?19.7:79.5}%`;})()}}:{})},noted))),
    locked||out||p.here.full&&!next&&view.replaceIndex==null?null:el('div',{class:'notebook-tools'},p.here.full&&view.replaceIndex==null?null:button('More ideas',()=>{view.refresh=(view.refresh??0)+1;onRender();},{disabled:locked||D.sectionLines(section)>=section.target&&view.replaceIndex==null}),
      p.here.full?null:button(draft.approach==='spontaneous'?'Follow spontaneous ideas':'Let the artist draft this section',()=>mutate(options=>D.fillDraft(state,draft.id,{...options,sectionId:section.id})),{disabled:locked||D.sectionLines(section)>=section.target}),
      p.rows.every(r=>r.full)?null:button(written?'Assist the rest':'Assist the full song',()=>mutate(options=>D.fillDraft(state,draft.id,options)),{disabled:locked})),
    out||p.rows.every(r=>r.full)?null:el('p',{class:'notebook-note',text:'Your artist writes these, so it\'s still your song and your credit.'}),
    draft.shortage?el('p',{class:'notebook-warning',role:'status',text:draft.shortage}):null,
    draft.type==='experimental'&&!locked?select('Rhyme experiment',draft.pattern??'free',[{id:'free',label:'Free / unexpected connections'},{id:'AABB',label:'Paired rhymes'},{id:'ABAB',label:'Alternating rhymes'},{id:'internal',label:'Internal rhyme and wordplay'}],value=>update({pattern:value})):null,
    draft.type==='storytelling'&&!locked&&!p.here.full?select('Narrative focus',section.narrativeStage??'',[{id:'',label:'Open / nontraditional narrative'},...Library.schema.narrativeStages.map(id=>({id,label:sectionName(id)}))],value=>mutate(options=>D.changeStructure(state,draft.id,{kind:'narrative',sectionId:section.id,stage:value},options))):null,
    locked?el('div',{class:'notebook-feedback'},writingArt('attribute',0),el('span',{text:`Lyrics ${(saved??feedback).lyrics} · Hook ${(saved??feedback).hook} · Coherence ${feedback.coherence} · Originality ${feedback.originality}`})):panel,
    el('div',{class:'notebook-tools quiet'},button('Save and return later',onExit),draft.status==='archived'?button('Restore draft',()=>onAction(options=>D.restoreDraft(state,draft.id,options))):button('Archive draft',()=>onAction(options=>D.archiveDraft(state,draft.id,options)).then(value=>{if(value)onExit();}))),
    Library.lyricLibraryStatus().development?el('p',{class:'development-library',text:'Development library enabled. Workbook passages retain Draft status and are excluded from production exports.'}):null,
    D.ensure(state).favorites.length?el('details',{},el('summary',{text:'Favorite writing ideas'}),...D.ensure(state).favorites.slice(0,20).map(entry=>{const current=Library.lyricById(entry.id),why=current?Library.eligibility(current,D.contextFor(state,draft,section.id,{replaceIndex:view.replaceIndex})):'This content pack is unavailable.';return el('div',{},el('p',{class:'notebook-note',text:entry.lines.join(' / ')}),button('Use saved idea',()=>mutate(options=>D.choosePassage(state,draft.id,section.id,entry.id,{...options,replaceIndex:view.replaceIndex})),{disabled:locked||!!why,title:why??''}));})):null];
  right.replaceChildren(...rightContent.filter(Boolean));
}
