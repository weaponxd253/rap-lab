import {el} from './ui.js';
import * as W from './songwriting.js';
import * as Library from './lyric-library.js';
import {WRITING} from './write-rules.js';
import * as B from './beats.js';
import * as C from './career.js';
import * as R from './rivals.js';
import * as Music from './music-world.js';
import {directionOptions} from './artistry-ui.js';
const D=W.drafts;
export const ART={concept:['concept-icons',5,5],style:['style-icons',4,4],tone:['emotion-icons',4,4],activity:['activity-icons',3,2],structure:['structure-icons',4,4],draft:['draft-icons',4,4],rhyme:['rhyme-icons',4,4],attribute:['attribute-icons',4,3],progress:['notebook-progress',3,2],achievement:['achievement-icons',4,3],accessory:['accessories',4,4]};
export function writingArt(kind,index,{className='',label=''}={}){const [file,cols,rows]=ART[kind];return el('span',{class:`writing-art ${className}`,role:label?'img':null,'aria-label':label||null,'aria-hidden':label?null:'true',style:{backgroundImage:`url("assets/songwriting/${file}.png")`,backgroundSize:`${cols*100}% ${rows*100}%`,backgroundPosition:`${cols===1?0:index%cols/(cols-1)*100}% ${rows===1?0:Math.floor(index/cols)/(rows-1)*100}%`}});}
const sectionIcons={'intro':0,'verse':1,'hook':4,'pre-chorus':2,'bridge':6,'outro':7,'guest-verse':9,'instrumental-break':11,'ad-libs':10};
const sectionName=s=>s.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase());
// Where the song stands against one click, as in the booth.
function writeForecast(f,draft){
  const row=(k,v,than)=>el('span',{class:than==null?'':v>than?'up':v<than?'down':''},document.createTextNode(`${k} `),el('b',{text:String(v)})),hook=draft.sections.some(s=>D.isHook(s)),helped=f.all-f.own;
  return el('div',{class:'write-forecast'},
    el('div',{class:'bo-stats'},f.versed?row('Lyrics so far',f.lyrics,f.assist.lyrics):null,f.hooked?row('Hook so far',f.hook,f.assist.hook):null,row('Assist gets about',hook?`${f.assist.lyrics} (hook ${f.assist.hook})`:f.assist.lyrics),row('Your best',hook?`${f.best.lyrics} (hook ${f.best.hook})`:f.best.lyrics)),
    el('p',{class:'notebook-note',text:!f.all?'Pick lines that rhyme, carry the thought on and don\'t repeat themselves. Hooks want short lines you come back to.':helped?`${helped} of ${f.all} passages ${helped===1?'is':'are'} assisted. Revise ${helped===1?'it':'them'} to make the song yours.`:'Every passage is your own pick.'}));
}
export function renderLyricNotebook({state,draft,view,preview,onAction,onRender,onPreview,onStop,onFinish,onExit}){
  const left=document.getElementById('wr-left'),right=document.getElementById('wr-right'),book=document.getElementById('wr-book');book.classList.add('lyric-notebook');book.dataset.activity=draft.type;
  const locked=draft.status==='recorded'||draft.status==='archived',pending=!!view.pending,button=(text,onclick,options={})=>el('button',{type:'button',class:'notebook-button',...options,disabled:pending||!!options.disabled,text,onclick});
  const mutate=f=>onAction(options=>f({...options,expectedRevision:draft.revision}));
  if(!draft.sections.some(s=>s.id===view.sectionId)){view.sectionId=draft.sections[0]?.id;view.replaceIndex=null;}
  const section=draft.sections.find(s=>s.id===view.sectionId),concept=Library.CONCEPTS.find(c=>c.id===draft.concept),style=Library.WRITING_STYLES.find(c=>c.id===draft.style),tone=Library.TONES.find(c=>c.id===draft.tone),feedback=D.evaluateDraft(state,draft),saved=draft.status==='recorded'?state.songs.find(s=>s.id===draft.songId)?.songwritingFeedback:null;
  document.getElementById('wr-title').textContent=`${D.ACTIVITIES[draft.type]} · ${draft.title}`;
  document.getElementById('wr-meta').textContent=`${concept.label} · ${style.label} · ${tone.label} · ${draft.status}`;
  document.getElementById('wr-progress').textContent=pending?'Saving…':`Saved · revision ${draft.revision}`;
  const select=(label,value,items,onchange,{disabled=false}={})=>el('label',{class:'notebook-field'},document.createTextNode(label),el('select',{'aria-label':label,disabled:pending||locked||disabled,onchange:e=>onchange(e.target.value)},...items.map(item=>el('option',{value:item.id,text:item.label,selected:item.id===value}))));
  const update=changes=>{if('instrumentalId' in changes)onStop();return mutate(options=>D.updateBrief(state,draft.id,changes,options));};
  // Open while the page is blank, folded once there are lines to read, and folded from the start where there's no room.
  const briefOpen=view.briefOpen??(draft.sections.every(s=>!s.entries.length)&&!matchMedia('(max-width:860px),(max-height:600px)').matches);
  const brief=el('details',{class:'notebook-brief',open:briefOpen,ontoggle:e=>{if(e.target.open!==briefOpen)view.briefOpen=e.target.open;}},
    el('summary',{},writingArt('draft',1),document.createTextNode('Song concept and direction')),
    el('div',{class:'notebook-brief-fields'},
    el('label',{class:'notebook-field'},'Title',el('input',{type:'text',value:draft.title,maxlength:100,'aria-label':'Song title',disabled:pending||locked,onchange:e=>update({title:e.target.value})})),
    select('Creative direction',draft.direction??'',directionOptions(draft.type),value=>update({direction:value||null})),
    select('Primary concept',draft.concept,Library.CONCEPTS,value=>update({concept:value})),
    select('Secondary concept',draft.secondaryConcept,[{id:'',label:'No second concept'},...Library.CONCEPTS],value=>update({secondaryConcept:value})),
    select('Writing style',draft.style,Library.WRITING_STYLES,value=>update({style:value})),
    select('Emotional direction',draft.tone,Library.TONES,value=>update({tone:value})),
    select('Writing approach',draft.approach,Object.entries(D.APPROACHES).map(([id,label])=>({id,label})),value=>update({approach:value})),
    select('Song structure',draft.structure,D.STRUCTURES,value=>mutate(options=>D.changeStructure(state,draft.id,{kind:'preset',preset:value},options)),{disabled:draft.sections.some(s=>s.entries.length)}),
    select('Instrumental',draft.instrumental.id,B.available(state,draft.type).map(b=>({id:b.id,label:`${b.name} · ${b.bpm} BPM · ${B.producerName(b)}`})),value=>update({instrumentalId:value})),
    el('label',{class:'notebook-checkbox'},el('input',{type:'checkbox',checked:draft.allowExplicit,disabled:pending||locked,onchange:e=>update({allowExplicit:e.target.checked})}),document.createTextNode('Allow explicit content')),
    select('Writing collaborator',draft.collaborators[0]??'',[{id:'',label:'Solo writing'},...R.ROSTER.filter(r=>state.rivals?.cast?.[r.id]).map(r=>({id:r.id,label:r.name}))],value=>update({collaborators:value?[value]:[]})),
    select('Career inspiration',draft.inspiration??'',[{id:'',label:'General / imagined story'},...[...Library.careerEvidence(state)].map(id=>({id,label:sectionName(id)}))],value=>update({inspiration:value||null})),
    el('p',{class:'notebook-note',text:'Style guides the options; you can change it for every song. Editing does not spend a writing action. Keeping a new song uses the existing writing cost.'}),
    el('p',{class:'notebook-note',text:`${Music.profile(state).label} · ${state.build.scene}. Popular themes include ${Music.profile(state).themes.slice(0,4).join(', ').replaceAll('-',' ')}. You can follow the landscape or write against it.`})));
  const nav=el('nav',{class:'notebook-sections','aria-label':'Song structure'},...draft.sections.map((s,i)=>button(`${i+1}. ${sectionName(s.kind)} · ${D.sectionLines(s)}/${s.target}`,()=>goTo(s),{'aria-pressed':String(s.id===section.id),class:'notebook-section-button'})));
  const arrange=el('details',{class:'notebook-arrange'},el('summary',{text:'Arrange sections'}),
    select('Add section',view.addSection??'verse',Library.schema.sections.map(id=>({id,label:sectionName(id)})),value=>{view.addSection=value;onRender();}),
    button('Add section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'add',sectionType:view.addSection??'verse'},options)),{disabled:locked}),
    button('Move section earlier',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'move',sectionId:section.id,direction:-1},options)),{disabled:locked||draft.sections[0]===section}),
    button('Move section later',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'move',sectionId:section.id,direction:1},options)),{disabled:locked||draft.sections.at(-1)===section}),
    button('Repeat section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'repeat',sectionId:section.id},options)),{disabled:locked}),
    button('Remove section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'remove',sectionId:section.id},options)),{disabled:locked||draft.sections.length<=1}),
    section.kind!=='instrumental-break'?el('label',{class:'notebook-field'},'Lines in section',el('input',{type:'number',min:1,max:32,value:section.target,'aria-label':'Lines in section',disabled:pending||locked,onchange:e=>mutate(options=>D.changeStructure(state,draft.id,{kind:'length',sectionId:section.id,target:Number(e.target.value)},options))})):null,
    button(section.required?'Make section optional':'Require this section',()=>mutate(options=>D.changeStructure(state,draft.id,{kind:'optional',sectionId:section.id},options)),{disabled:locked}));
  const text=el('div',{class:'notebook-written'},el('h3',{},writingArt('structure',sectionIcons[section.kind]),document.createTextNode(sectionName(section.kind))),
    section.kind==='instrumental-break'?el('p',{text:'An instrumental break. No lyrics are required.'}):null,
    ...section.entries.map((entry,i)=>el('article',{class:`written-passage${view.replaceIndex===i?' revising':''}`},
      ...entry.lines.map(line=>el('p',{text:line})),el('div',{class:'passage-tools'},
        button('Revise',()=>{view.replaceIndex=i;view.refresh=0;onRender();},{disabled:locked,'aria-label':`Revise passage ${i+1}`}),
        button('Cross out',()=>mutate(options=>D.removePassage(state,draft.id,section.id,i,options)),{disabled:locked,'aria-label':`Cross out passage ${i+1}`}),
        entry.explicit&&entry.cleanVariantId?button('Use clean variant',()=>mutate(options=>D.choosePassage(state,draft.id,section.id,entry.cleanVariantId,{...options,replaceIndex:i})),{disabled:locked||!Library.lyricById(entry.cleanVariantId)}):null,
        button(D.ensure(state).favorites.some(f=>f.id===entry.id)?'Unfavorite':'Favorite',()=>onAction(options=>D.favorite(state,entry,options))),
        entry.status==='draft'?el('small',{class:'draft-content-badge',text:'Development Draft'}):null))),
    !section.entries.length&&section.kind!=='instrumental-break'?el('p',{class:'notebook-blank',text:'Your next lines go here.'}):null);
  const written=draft.sections.reduce((n,s)=>n+D.sectionLines(s),0),target=draft.sections.reduce((n,s)=>n+s.target,0),progress=draft.status==='recorded'||written&&written>=target?5:draft.history.some(h=>h.kind==='passage-revised')?4:written?(written<target/2?2:3):draft.revision?1:0;
  left.replaceChildren(...[el('div',{class:'notebook-heading'},writingArt('progress',progress,{className:'physical-notebook'}),el('div',{},el('h2',{text:draft.title}),el('p',{class:'notebook-note',text:`${draft.instrumental.name} · ${B.producerName(draft.instrumental)} · ${draft.instrumental.bpm} BPM`}),el('div',{class:'direction-icons'},writingArt('concept',concept.icon,{label:concept.label}),writingArt('style',style.icon,{label:style.label}),writingArt('tone',tone.icon,{label:tone.label})))),brief,nav,arrange,text,
    section.alternatives.length?el('details',{},el('summary',{text:'Alternative passages'}),...section.alternatives.map((a,i)=>el('div',{class:'notebook-alternative'},el('p',{text:a.entry.lines.join('\n')}),button('Restore alternative',()=>mutate(options=>D.restoreAlternative(state,draft.id,section.id,i,options)),{disabled:locked})))):null,
    el('details',{},el('summary',{text:'Revision history'}),...draft.history.slice(0,12).map(h=>el('p',{class:'notebook-note',text:`Revision ${h.revision}: ${h.kind.replaceAll('-',' ')} · game week ${h.week+1}`})))].filter(Boolean));
  const result=locked?{options:[],reason:draft.status==='recorded'?'Recorded lyrics are preserved. Start another draft for a new version.':'This draft is archived. Restore it to continue.'}:D.sectionLines(section)>=section.target&&view.replaceIndex==null?{options:[],reason:'This section is written.'}:D.optionsFor(state,draft,section.id,{replaceIndex:view.replaceIndex,refresh:view.refresh??0});
  // The section after this one that still needs lines: the way on once this one is written.
  const at=draft.sections.indexOf(section),short=s=>s.kind!=='instrumental-break'&&D.sectionLines(s)<s.target,next=!locked&&!short(section)&&view.replaceIndex==null?[...draft.sections.slice(at+1),...draft.sections.slice(0,at)].find(short):null;
  const goTo=s=>{view.sectionId=s.id;view.replaceIndex=null;view.refresh=0;view.briefOpen=false;onRender();};
  const readiness=draft.status==='recorded'?'Recorded lyrics are preserved. Start another draft for a new version.':draft.status==='archived'?'Restore this archived draft before editing.':D.readiness(state,draft),spendWhy=!locked&&draft.songId==null?C.blocked(state,'write'):null;
  // Why this line would work next, in the words the score uses.
  const lineNote=(s,entry)=>{const why=D.lineCraft(draft,s.id,entry,view.replaceIndex??undefined).why;return why.length?why.join(' · '):s.entries.length?'Doesn\'t connect to your last line':'A plain way in';};
  const rightContent=[el('div',{class:'notebook-player'},writingArt('accessory',12),button(preview?'Stop instrumental':'Preview instrumental',()=>preview?onStop():onPreview(draft.instrumental)),
    button(preview?.state==='paused'?'Resume':'Pause',()=>{if(preview?.state==='paused')preview.resume();else preview?.pause();onRender();},{disabled:!preview?.pause}),button('Restart',()=>{preview?.restart();onRender();},{disabled:!preview?.restart})),
    el('h3',{},writingArt('activity',draft.type==='storytelling'?3:draft.type==='experimental'?2:draft.approach==='spontaneous'?5:draft.approach==='assisted'?0:1),document.createTextNode(view.replaceIndex!=null?'Revise this passage':D.ACTIVITIES[draft.type])),
    draft.approach==='assisted'?el('p',{class:'notebook-note',text:'Your artist can draft the chosen structure from eligible material. Review and revise every passage before keeping it.'}):
      draft.approach==='spontaneous'?el('p',{class:'notebook-note',text:'Follow the first idea that connects. Three quick decisions at a time; the same Freestyle, Flow and writing attributes guide this session.'}):el('p',{class:'notebook-note',text:'Choose a passage, or try a different rhyme. Rhyme, narrative and commercial appeal are different creative strengths.'}),
    draft.type==='experimental'?select('Rhyme experiment',draft.pattern??'free',[{id:'free',label:'Free / unexpected connections'},{id:'AABB',label:'Paired rhymes'},{id:'ABAB',label:'Alternating rhymes'},{id:'internal',label:'Internal rhyme and wordplay'}],value=>update({pattern:value})):null,
    draft.type==='storytelling'?select('Narrative focus',section.narrativeStage??'',[{id:'',label:'Open / nontraditional narrative'},...Library.schema.narrativeStages.map(id=>({id,label:sectionName(id)}))],value=>mutate(options=>D.changeStructure(state,draft.id,{kind:'narrative',sectionId:section.id,stage:value},options))):null,
    WRITING.choosing&&!locked?writeForecast(feedback,draft):null,
    section.entries.length&&result.options.length&&view.replaceIndex==null?el('p',{class:'notebook-last'},el('small',{text:'Your last line'}),document.createTextNode(section.entries.at(-1).lines.at(-1))):null,
    result.reason?el('p',{class:'notebook-note',role:'status',text:next||locked?result.reason:`${result.reason} Every section has its lines. Keep the song, or go back and revise any passage.`}):null,
    next?button(`Next: ${sectionName(next.kind)} · ${D.sectionLines(next)}/${next.target} lines`,()=>goTo(next),{class:'cta notebook-next'}):null,
    ...result.options.map(({entry,feedback},i)=>el('div',{class:'lyric-offer'},
      button(`${i+1}. ${entry.lines.join('\n')}`,()=>mutate(options=>D.choosePassage(state,draft.id,section.id,entry.id,{...options,replaceIndex:view.replaceIndex})).then(value=>{if(value){view.replaceIndex=null;view.refresh=0;onRender();}}),{'data-lyric-option':String(i+1),class:'lyric-choice',disabled:locked,
        ...(draft.type==='storytelling'?{style:{backgroundPosition:(()=>{const tile={setup:0,development:1,conflict:2,tension:3,climax:4,turn:4,resolution:5,reflection:5}[entry.narrativeStage??section.narrativeStage]??0;return `${tile%3*50}% ${Math.floor(tile/3)*100}%`;})()}}:{})}),
      el('p',{class:'lyric-feedback'},writingArt('rhyme',feedback.rhyme.kind==='end rhyme'?0:feedback.rhyme.approximate?2:1),document.createTextNode(WRITING.choosing?lineNote(section,entry):feedback.notes.join(' · '))),
      entry.status==='draft'?el('small',{class:'draft-content-badge',text:'Development-only Draft content'}):null)),
    el('div',{class:'notebook-tools'},button('More ideas',()=>{view.refresh=(view.refresh??0)+1;onRender();},{disabled:locked||D.sectionLines(section)>=section.target&&view.replaceIndex==null}),
      view.replaceIndex!=null?button('Keep current passage',()=>{view.replaceIndex=null;onRender();}):null,
      button(draft.approach==='spontaneous'?'Follow spontaneous ideas':'Let the artist draft this section',()=>mutate(options=>D.fillDraft(state,draft.id,{...options,sectionId:section.id})),{disabled:locked||D.sectionLines(section)>=section.target}),
      button(WRITING.choosing&&written?'Assist the rest':'Assist the full song',()=>mutate(options=>D.fillDraft(state,draft.id,options)),{disabled:locked})),
    draft.shortage?el('p',{class:'notebook-warning',role:'status',text:draft.shortage}):null,
    el('div',{class:'notebook-feedback'},writingArt('attribute',0),el('span',{text:WRITING.choosing&&!locked?`Coherence ${feedback.coherence} · Originality ${feedback.originality}`:`Lyrics ${(saved??feedback).lyrics} · Hook ${(saved??feedback).hook} · Coherence ${feedback.coherence} · Originality ${feedback.originality}`}),
      el('p',{text:WRITING.choosing&&!locked?'How well the lines hold together, and how little they repeat. Notes beside the score; originality can also help a new sound catch on.':`Hook potential ${feedback.hookPotential}. These are approximate writing notes, not a definitive judgment of the song. A chorus is optional in your structure.`})),
    el('div',{class:'notebook-tools'},button(draft.songId!=null?'Save revised lyrics':'Keep song · ready to record',()=>mutate(options=>D.finishDraft(state,draft.id,options)).then(song=>{if(song)onFinish(song);}),{class:'cta',disabled:locked||!!readiness||!!spendWhy,title:readiness??spendWhy??''}),
      button('Save and return later',onExit),draft.status==='archived'?button('Restore draft',()=>onAction(options=>D.restoreDraft(state,draft.id,options))):button('Archive draft',()=>onAction(options=>D.archiveDraft(state,draft.id,options)).then(value=>{if(value)onExit();}))),
    readiness||spendWhy?el('p',{class:'notebook-note',role:'status',text:readiness??spendWhy}):null,
    Library.lyricLibraryStatus().development?el('p',{class:'development-library',text:'Development library enabled. Workbook passages retain Draft status and are excluded from production exports.'}):null,
    D.ensure(state).favorites.length?el('details',{},el('summary',{text:'Favorite writing ideas'}),...D.ensure(state).favorites.slice(0,20).map(entry=>{const current=Library.lyricById(entry.id),why=current?Library.eligibility(current,D.contextFor(state,draft,section.id,{replaceIndex:view.replaceIndex})):'This content pack is unavailable.';return el('div',{},el('p',{class:'notebook-note',text:entry.lines.join(' / ')}),button('Use saved idea',()=>mutate(options=>D.choosePassage(state,draft.id,section.id,entry.id,{...options,replaceIndex:view.replaceIndex})),{disabled:locked||!!why,title:why??''}));})):null];
  right.replaceChildren(...rightContent.filter(Boolean));
}
