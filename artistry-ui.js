// Artistic identity on the laptop: the sound you're known for, the people you make it with, and what the years kept.
import * as Auth from './authenticity.js';
import {el,cap} from './ui.js';
import * as Artistry from './artistry.js';
import {artistryArt} from './artistry-art.js';
import {SONG_ATTRIBUTES,directionOf,legacyStatus,DIRECTIONS} from './artistry-data.js';
import {dnaOf,verdict,fulfilment,versionBlocked,VERSIONS} from './song-dna.js';
import * as C from './career.js';
import {traitsOf} from './signature-sound.js';
const meter=(label,value,extra=null)=>el('li',{class:'id-meter'},el('span',{text:label}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${value}%`}})),el('b',{text:String(value)}),extra);
const CAUSE={anniversary:'anniversary',revival:'genre revival',remix:'new version',live:'live shows',documentary:'documentary',viral:'viral clip',reappraisal:'critics came around',influence:'younger artists'};
// Whether people believe it's you, and what moved it.
function believed(state,h,monthName,onScandal){
  const n=Math.round(Auth.value(state)),log=state.authenticity?.log??[];
  return [h('AUTHENTICITY'),el('div',{class:'id-believed'},el('div',{class:'id-believed-top'},el('strong',{text:Auth.word(n)}),el('b',{text:`${n} / 100`})),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${n}%`}})),
    el('p',{class:'muted',text:`Do fans believe the words are yours? The industry hardly cares. ${n<Auth.START?'Below 60, new listeners are slower to come round and critics are harder on your lyrical records.':'At 60 or more it changes nothing. The higher it is, the more you can afford to lose.'}`}),
    log.length?el('ul',{class:'log'},...log.slice(0,4).map(x=>el('li',{},el('span',{text:monthName(x.month)}),`${x.why} ${x.n>0?'+':'−'}${Math.abs(x.n)}`))):null,
    onScandal&&(state.scandal?.open||state.scandal?.past?.length)?el('button',{type:'button',class:'ghost-button',text:state.scandal.open?'See what people are saying':'What people have said',onclick:onScandal}):null)];
}
export function renderIdentity({state,onScandal=null,view,onRender,onSong,onProducer,monthName}){
  const o=Artistry.overview(state),s=o.sound,h=text=>el('h3',{class:'phone-h',text});view.shelf??=12;
  return el('div',{class:'identity'},
    el('section',{class:'id-sound'},s.traits[0]?artistryArt('sound',s.traits[0].art,{className:'id-emblem'}):null,el('div',{},el('span',{class:'eyebrow',text:s.label.toUpperCase()}),el('h2',{text:s.name??'Not defined yet'}),
      el('p',{class:'muted',text:s.releases<3?'Your sound comes from what you release. After a few records, people will start to describe it.':`From ${s.releases} releases. Consistency ${s.consistency}.${s.producerName?` ${s.producerName} is part of it.`:''}${s.strength>=55?' Records far from it can cost you some fans for a while.':''}`}))),
    s.traits.length?el('ul',{class:'id-traits'},...s.traits.slice(0,view.allTraits?16:5).map(t=>el('li',{},artistryArt('sound',t.art),el('div',{},el('strong',{text:t.label}),el('small',{text:`${t.records} record${t.records===1?'':'s'} · on ${t.share}% of recent work · critics ${t.critics}`}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${t.strength}%`}}))),el('b',{text:String(t.strength)})))):null,
    s.traits.length>5?el('button',{type:'button',class:'link-button',text:view.allTraits?'Show the strongest':'Show every trait',onclick:()=>{view.allTraits=!view.allTraits;onRender();}}):null,
    s.eras.length?el('p',{class:'muted',text:`Known as: ${s.eras.map(e=>`${e.name} (${monthName(e.month)})`).join(', then ')}.`}):null,
    ...believed(state,h,monthName,onScandal),
    h('CREATIVE CHEMISTRY'),
    o.partners.length?el('ul',{class:'id-partners'},...o.partners.map(p=>el('li',{},artistryArt('chemistry',p.art),el('div',{},el('strong',{text:p.name}),el('small',{text:`${p.label} · ${p.collaborations} recorded · ${p.hits} hit${p.hits===1?'':'s'}`}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${p.chemistry}%`}}))),el('b',{text:String(p.chemistry)}),el('button',{type:'button',class:'link-button',text:'Beats',onclick:()=>onProducer(p.id)})))):el('p',{class:'muted',text:'Record on a producer\'s beat to start something. The house loop doesn\'t count.'}),
    h('YOUR CATALOG OVER TIME'),
    o.shelf.length?el('ul',{class:'id-shelf'},...o.shelf.slice(0,view.shelf).map(x=>{const st=legacyStatus(x.status);return el('li',{},st?artistryArt('legacy',st.art):el('span',{class:'id-waiting','aria-hidden':'true',text:'·'}),el('div',{},el('strong',{text:x.title}),el('small',{text:`${x.kind==='album'?'Project':'Song'} · ${monthName(x.month)} · critics ${x.critic??'—'}${x.now!==x.critic&&st?`, ${x.now} today`:''}`}),el('small',{text:st?`${st.label}. ${st.blurb}${x.cause?` Came back: ${CAUSE[x.cause]}.`:''}`:x.next>state.month?`Too early to say. First look ${monthName(x.next)}.`:'Still finding its place.'})),x.kind==='song'?el('button',{type:'button',class:'link-button',text:'Song DNA',onclick:()=>onSong(x.id)}):null);})):el('p',{class:'muted',text:'Every release is looked at again a year later, then twice a year.'}),
    o.shelf.length>view.shelf?el('button',{type:'button',class:'link-button',text:'Show more records',onclick:()=>{view.shelf+=20;onRender();}}):null,
    o.influence.length?h('WHO YOU INFLUENCED'):null,o.influence.length?el('ul',{class:'log'},...o.influence.slice(0,6).map(x=>el('li',{},el('span',{text:monthName(x.month)}),`${x.name}: ${x.label.toLowerCase()}`))):null,
    h('HOW THE OTHERS SOUND'),
    el('ul',{class:'id-peers'},...o.peers.map(p=>el('li',{},p.art!=null?artistryArt('sound',p.art):el('span',{class:'id-waiting','aria-hidden':'true',text:'·'}),el('div',{},el('strong',{text:p.name}),el('small',{text:`${p.sound??'No clear sound yet'}${p.sound?` · ${p.label.toLowerCase()}`:''}${p.mode==='declining'?' · in a slump':p.mode==='reinventing'?' · changing direction':''}${p.partner?` · works with ${p.partner}`:''}`}),p.classics.length?el('small',{text:p.classics.map(c=>`"${c.title}", ${legacyStatus(c.status).label.toLowerCase()}`).join(' · ')}):null)))));
}
// One song's profile. Provisional while it can change, permanent after.
export function renderSongDna({state,song,onVersion,onDirection,monthName,written=null}){
  const dna=dnaOf(state,song),d=directionOf(song.direction),f=song.dna?.locked?song.dna.fulfilment:fulfilment(song,dna),original=song.remixOf!=null?state.songs.find(s=>s.id===song.remixOf):null,traits=Object.entries(traitsOf(song,dna)).filter(([,n])=>n>=.5).length;
  return el('div',{class:'song-dna'},
    el('div',{class:'dna-direction'},d?artistryArt('direction',d.art,{className:'id-emblem'}):null,el('div',{},el('span',{class:'eyebrow',text:'CREATIVE DIRECTION'}),el('h2',{text:d?.label??'No direction set'}),el('p',{class:'muted',text:d?`${d.blurb} ${verdict(f)}: ${f}.`:'It plays as it is, with nothing to live up to.'}))),
    song.status==='written'?directionPicker({type:song.type,value:song.direction,onPick:onDirection}):null,
    el('p',{class:'muted',text:song.dna?.locked?`Permanent since ${monthName(song.dna.month)}.${original?` A new version of "${original.title}", with a profile of its own.`:''} ${traits?'':'No single trait stands out.'}`:'Provisional. It can still change until the day it comes out.'}),
    el('ul',{class:'dna-grid'},...SONG_ATTRIBUTES.map(a=>el('li',{class:d&&a.id in d.priority?'priority':null},artistryArt('attribute',a.art),el('div',{},el('span',{text:a.label}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${dna[a.id]}%`}}))),el('b',{text:String(dna[a.id])})))),
    written,
    song.status==='released'&&song.type!=='diss'&&song.remixOf==null?el('div',{class:'dna-versions'},...Object.entries(VERSIONS).map(([id,v])=>{const why=versionBlocked(state,song,id);return el('button',{type:'button',class:'choice small',disabled:!!why,onclick:()=>onVersion(id)},el('strong',{text:`Make a ${v.label.toLowerCase()}`}),el('span',{text:why??`Same words, new beat and take. The original keeps its profile. Costs a writing action.`}));})):null);
}
export function directionPicker({type,value,onPick,label='What is this song for?',compact=false}){
  const list=Artistry.directionsFor(type);
  return el('div',{class:`direction-pick${compact?' compact':''}`,role:'radiogroup','aria-label':label},
    el('button',{type:'button',role:'radio','aria-checked':String(!value),class:'direction none',onclick:()=>onPick(null)},el('strong',{text:'No set direction'}),el('small',{text:'Just write.'})),
    ...list.map(d=>el('button',{type:'button',role:'radio','aria-checked':String(value===d.id),class:'direction',onclick:()=>onPick(d.id)},artistryArt('direction',d.art),el('span',{},el('strong',{text:d.label}),el('small',{text:d.blurb}),el('small',{class:'direction-needs',text:cap(Object.keys(d.priority).map(k=>SONG_ATTRIBUTES.find(a=>a.id===k).label.toLowerCase()).join(', '))})))));
}
export const directionOptions=type=>[{id:'',label:'No set direction'},...DIRECTIONS.filter(d=>Artistry.directionsFor(type).includes(d)).map(d=>({id:d.id,label:d.label}))];
// An encounter in the studio, over its picture.
export function renderStudioEvent({event,outcome,onChoose,onDone}){
  return el('div',{class:'studio-event'},artistryArt('event',event.art,{className:'studio-picture',label:event.label}),
    outcome?el('div',{},el('p',{class:'studio-line',text:outcome.text}),el('p',{class:'muted',text:`"${outcome.song.title}" is at quality ${outcome.quality}${outcome.change?` (${outcome.change>0?'+':'−'}${Math.abs(outcome.change)})`:''}.${outcome.stage?` Chemistry ${outcome.stage.chemistry}: ${outcome.stage.label.toLowerCase()}.`:''}`}),el('button',{type:'button',class:'cta',text:'Back to work',onclick:onDone}))
      :el('div',{},el('p',{class:'studio-line',text:event.text}),el('p',{class:'muted',text:`The session for "${event.song.title}".`}),el('div',{class:'choices'},...event.choices.map(c=>el('button',{type:'button',class:'choice hot',onclick:()=>onChoose(c.id)},el('strong',{text:c.label}),el('span',{text:c.detail})))),el('button',{type:'button',class:'link-button',text:'Decide later',onclick:onDone})));
}
