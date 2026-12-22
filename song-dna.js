// The Song DNA engine: sixteen attributes for every completed song, the player's or a rival's, and what they are worth.
// A profile is provisional while the song can still change, and permanent from the day it is released.
// Effects are measured against the song's own quality, so a character helps in one place and costs in another:
// no direction is simply better, and a song with no direction plays exactly as it always has.
import * as C from './career.js';
import * as B from './beats.js';
import {SONG_ATTRIBUTES,FOCUS,directionOf,THEME_FAMILIES,TONE_FAMILIES,PRODUCER_AIMS} from './artistry-data.js';
import {rating} from './freestyle.js';
import {ATTRIBUTES} from './model.js';
import {producerDefinition} from './producer-data.js';
import {hometown,region} from './music-world.js';
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round;
const TYPE={
  lyrical:{lyrical:6,rhythm:5,hook:-4,commercial:-7,authenticity:3},
  commercial:{hook:6,commercial:9,melodic:5,replay:4,narrative:-8,experimentation:-8,lyrical:-3},
  experimental:{experimentation:20,originality:8,commercial:-10,replay:-3,rhythm:4},
  storytelling:{narrative:18,emotional:6,authenticity:4,commercial:-6,energy:-7},
  diss:{energy:12,lyrical:4,narrative:-3,melodic:-10,timeless:-6,cultural:4}
};
const STYLE={
  trap:{energy:6,rhythm:4,commercial:4},melodic:{melodic:12,emotional:4,commercial:4,rhythm:-3},pop:{commercial:9,hook:4,melodic:7,experimentation:-6},drill:{energy:8,rhythm:7,melodic:-6},
  boombap:{lyrical:3,authenticity:4,timeless:4,commercial:-4},'old-school':{authenticity:4,timeless:3,rhythm:-2},soul:{emotional:7,melodic:7,timeless:7,energy:-6},
  funk:{melodic:5,energy:5,replay:4},southern:{regional:7,energy:3},crunk:{energy:12,lyrical:-3},electro:{experimentation:7,energy:5},
  breakbeats:{rhythm:7,energy:4,experimentation:3},experimental:{experimentation:16,originality:7,commercial:-8}
};
const VOICE={  // a writing style's own weight
  'technical-lyricism':{lyrical:5,rhythm:7},storytelling:{narrative:8},'conscious-rap':{cultural:9,authenticity:3},'battle-rap':{energy:6,lyrical:3},'introspective-rap':{emotional:8,authenticity:5},
  'experimental-rap':{experimentation:9},'melodic-rap':{melodic:7},'commercial-rap':{commercial:4,hook:2},crossover:{commercial:3,experimentation:3}
};
const FAMILY={struggle:{emotional:9,authenticity:7,narrative:4},bonds:{emotional:9,narrative:3},self:{authenticity:9,emotional:6,timeless:3},people:{cultural:12,authenticity:3},rise:{energy:4,commercial:2}};
const TONE={bold:{energy:7},inward:{emotional:7,energy:-6},warm:{emotional:4,melodic:4}};
export const actorRatings=state=>Object.fromEntries(ATTRIBUTES.map(a=>[a.id,rating(state.build,a.id)]));
export const themeFamily=song=>THEME_FAMILIES[song.lyricDraft?.concept??song.musicIntent?.concept]??null;
export const toneFamily=song=>TONE_FAMILIES[song.lyricDraft?.tone]??null;
export const styleOf=song=>song.beat?.style??song.instrumental?.style??song.beat?.genre??null;

// Sixteen numbers from the words, the beat, the take and the choices behind them. Pure: no dice, nothing written.
// ratings: whoever made it. home: their scene. A rival's song has no parts, so its critic score stands in for quality.
export function profileSong(song,{ratings:r,home=null}={}){
  const rate=id=>r?.[id]??65,q=song.quality??song.critic??round(100*(song.pen??.55));
  const p=song.parts||song.quality!=null||song.pen!=null?C.songParts(song):npcParts(song,rate,q),f=song.songwritingFeedback??{};
  const technical=f.technical??(rate('technical')*.5+rate('wordplay')*.5),originality=f.originality??(song.type==='experimental'?82:62),coherence=f.coherence??62;
  const a={
    lyrical:.7*p.lyrics+.3*technical,
    emotional:.35*p.delivery+.25*rate('storytelling')+.25*p.lyrics+.15*coherence-15,
    authenticity:.4*p.lyrics+.3*coherence+.3*p.delivery-8+(song.authentic??0),
    hook:.85*p.hook+.15*rate('hitmaking'),
    commercial:.4*p.hook+.3*p.production+.3*rate('hitmaking')-4,
    originality:.45*originality+.35*rate('creativity')+.2*p.lyrics-4,
    replay:.4*p.hook+.25*p.production+.2*p.mix+.15*q,
    production:.65*p.production+.35*p.mix,
    narrative:.5*rate('storytelling')+.3*coherence+.2*p.lyrics-14,
    rhythm:.45*rate('flow')+.35*technical+.2*p.delivery-14,
    melodic:.35*p.hook+.35*p.production+.3*rate('versatility')-6,
    cultural:.4*p.lyrics+.3*p.delivery+.3*originality-9,
    regional:.4*p.delivery+.3*p.lyrics+.3*50-12,
    experimentation:.4*rate('creativity')+.35*originality+.25*p.production-22,
    energy:.55*p.delivery+.25*rate('stage')+.2*p.production-11,
    timeless:.35*p.lyrics+.25*p.production+.2*p.mix+.2*originality-4
  };
  const add=(changes,scale=1)=>{for(const [id,n]of Object.entries(changes??{}))if(id in a)a[id]+=n*scale;};
  add(TYPE[song.type]);add(STYLE[styleOf(song)]);add(VOICE[song.lyricDraft?.style]);add(FAMILY[themeFamily(song)]);add(TONE[toneFamily(song)]);
  if(home&&(song.beat?.producerRegion===home||song.region===home))a.regional+=12;
  if(song.lyricDraft?.inspiration)a.authenticity+=5;
  const direction=directionOf(song.direction);
  if(direction)for(const id of Object.keys(a))a[id]+=id in direction.priority?FOCUS.priority*(.6+direction.priority[id]):FOCUS.other;
  add(song.dnaBoosts);
  return Object.fromEntries(SONG_ATTRIBUTES.map(({id})=>[id,round(clamp(a[id],4,99))]));
}
// A rival's five parts: their critic score, tilted by what they are good at.
function npcParts(song,rate,q){
  const mean=(rate('lyricism')+rate('hitmaking')+rate('delivery'))/3,part=(...ids)=>clamp(q+(ids.reduce((n,id)=>n+rate(id),0)/ids.length-mean)*.6);
  const production=clamp(song.beat?.quality??q);return {lyrics:part('lyricism','wordplay'),hook:part('hitmaking'),delivery:part('delivery','flow'),production,mix:clamp((production+q)/2)};
}
// The profile as it stands: permanent once released, worked out fresh until then.
export function dnaOf(state,song){
  if(song.dna?.locked)return song.dna.attributes;
  return profileSong(song,{ratings:actorRatings(state),home:hometown(state).id});
}
export function lock(state,song,options={}){
  if(song.dna?.locked)return song.dna;
  const attributes=profileSong(song,{ratings:options.ratings??actorRatings(state),home:options.home??hometown(state).id});
  return song.dna={version:1,attributes,locked:true,month:options.month??state.month,direction:song.direction??null,fulfilment:fulfilment(song,attributes)};
}
export const provisional=(state,song)=>{if(!song.dna?.locked){const attributes=dnaOf(state,song);song.dna={version:1,attributes,locked:false,direction:song.direction??null,fulfilment:fulfilment(song,attributes)};}return song.dna;};
export const top=(attributes,n=3)=>Object.entries(attributes).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([id])=>id);

// How far a song got toward what it set out to do, 0–100, or null with no direction.
export function fulfilment(song,attributes){
  const d=directionOf(song.direction);if(!d)return null;
  return round(clamp(Object.entries(d.priority).reduce((n,[id,w])=>n+w*attributes[id],0)));
}
export const verdict=f=>f==null?'No direction set':f>=82?'Exactly what it set out to be':f>=70?'It got there':f>=58?'Close to the idea':'It drifted from the idea';
// −0.5 to 1: missing the mark costs less than hitting it earns, so ambition stays worth trying.
const landed=f=>f==null?0:clamp((f-62)/24,-.5,1);
// What the profile does, each a small bounded nudge around the song's own quality.
export function effects(song,attributes,{fresh=true}={}){
  const a=attributes,q=song.quality??song.critic??60,d=directionOf(song.direction),hit=landed(fulfilment(song,a)),aim=k=>hit*(d?.aim[k]??0);
  const mean=(...ids)=>ids.reduce((n,id)=>n+a[id],0)/ids.length;
  return {
    critic:clamp((mean('originality','emotional','narrative','lyrical')-q-2)/14,-2,2)+3*aim('critics'),
    reach:1+clamp((mean('hook','replay','commercial')-q)/420,-.05,.05)+.07*aim('reach'),
    loyalty:clamp((mean('authenticity','emotional')-q)/40,-.4,.4)+1.2*aim('loyalty'),
    respect:.8*aim('respect'),
    regional:1.2*aim('regional')+clamp((a.regional-60)/40,-.3,.6),
    live:clamp((a.energy-60)*.12,-4,4)+4*aim('live'),
    decay:clamp((mean('timeless','replay')-q)/1600,-.01,.015)+.015*aim('legacy')*(fresh?1:0)
  };
}

// How well a producer suits this artist and this song, 0–100. Talent is not part of it, on purpose:
// a great producer with other ideas is still the wrong producer for you.
export function producerFit(state,producerId,{direction=null,type=null,traits=[]}={}){
  const p=producerDefinition(producerId);if(!p)return null;
  const styles=[...new Set(p.styles)],fits=styles.map(style=>B.compatibility(state.build,{style,pace:.4,difficulty:.35})).sort((a,b)=>b-a);
  const aims=PRODUCER_AIMS[p.tier]??{likes:[],dislikes:[]},reasons=[];let score=28+42*(fits[0]*.6+(fits[1]??fits[0])*.4);
  reasons.push(fits[0]>=.55?'Their beats suit your voice':'Their beats fight your strengths');
  const genre=state.musicWorld?.identity?.genre,mine=traits.length;
  if(direction){if(aims.likes.includes(direction)){score+=18;reasons.push('They want this kind of record');}else if(aims.dislikes.includes(direction)){score-=20;reasons.push('They don\'t believe in this kind of record');}}
  if(type&&styles.some(style=>B.suits({style},type)))score+=6;
  if(genre&&styles.some(style=>style===genre||(genre==='west-coast'&&style==='funk'))){score+=8;reasons.push('They work in the genre you chose');}
  if(mine){const shared=traits.filter(t=>(STYLE_TRAITS[t]??[]).some(style=>styles.includes(style)));score+=Math.min(12,shared.length*6);if(shared.length)reasons.push('They hear your signature sound');}
  if(region(p.marketId)?.id===hometown(state).id){score+=6;reasons.push('You share a hometown');}
  score=round(clamp(score));return {score,label:score>=74?'Natural fit':score>=58?'Good fit':score>=42?'Workable':'Pulling different ways',reasons};
}
const STYLE_TRAITS={soul:['soul'],funk:['funk'],bass:['trap','crunk','southern','drill'],dark:['drill','trap','boombap'],experimental:['experimental','electro'],hooks:['pop','melodic'],party:['crunk','electro','funk'],technical:['boombap','breakbeats'],storytelling:['soul','boombap'],vulnerable:['melodic','soul'],flows:['breakbeats','trap'],minimal:['old-school','experimental'],cinematic:['soul','melodic'],fusion:['experimental','breakbeats']};

// ---------- a new version of a released song ----------
// The original's profile never changes; a remix is another song with its own.
export const VERSIONS={remix:{label:'Remix',suffix:'Remix'},rework:{label:'New version',suffix:'New Version'}},VERSION_GAP=6;
export function versionBlocked(state,song,kind='remix'){
  if(!VERSIONS[kind])return 'Choose a remix or a new version.';
  if(!song||song.status!=='released')return 'Only a released song can have a new version.';
  if(song.type==='diss')return 'Let that one stand. Write a new diss instead.';
  if(song.remixOf!=null)return 'Go back to the original for another version.';
  if(state.month-song.releasedMonth<VERSION_GAP)return `Give the original ${VERSION_GAP} months first.`;
  if(song.masters==='label'&&song.label&&song.label!==state.deal?.label)return 'Your old label owns this recording.';
  if(state.songs.some(s=>s.remixOf===song.id&&(s.status!=='released'||state.month-s.releasedMonth<12)))return 'You already made a new version of this one recently.';
  return C.blocked(state,'write');
}
export function newVersion(state,songId,kind='remix'){
  const song=state.songs.find(s=>s.id===songId),why=versionBlocked(state,song,kind);if(why)throw new Error(why);
  C.spend(state,'write');const id=state.nextSongId++,p=C.songParts(song);
  const copy={id,title:`${song.title} (${VERSIONS[kind].suffix})`,type:song.type,pen:song.pen,quality:null,critic:null,status:'written',writtenMonth:state.month,monthlyStreams:0,totalStreams:0,decay:0,breakout:false,
    musicIntent:song.musicIntent?structuredClone(song.musicIntent):null,remixOf:song.id,versionKind:kind,direction:song.direction??null,parts:{lyrics:p.lyrics,hook:p.hook}};
  for(const key of ['lines','lyricCredits','songwritingFeedback'])if(song[key])copy[key]=structuredClone(song[key]);
  if(song.lyricDraft)copy.lyricDraft={...structuredClone(song.lyricDraft),id:`${song.lyricDraft.id}:${kind}:${id}`,instrumental:null};
  state.songs.push(copy);C.addLog(state,`Started ${kind==='remix'?'a remix':'a new version'} of "${song.title}". Pick a beat and record it. The original stays as it is.`,'info');return copy;
}
