// Six kinds of greatness, and the paths through them (docs/career-pressure.md).
// No single number decides a career. An artist can be among the most influential ever without selling the most.
import * as House from './house.js';
import * as C from './career.js';
import * as Books from './finance.js';
import * as Standing from './standing.js';
import * as Music from './music-world.js';
import {ensure as arcOf} from './career-arc.js';
import * as Pen from './pen.js';
import * as Auth from './authenticity.js';

const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0,log=n=>Math.log10(Math.max(1,n));
const scale=(n,lo,hi)=>clamp(100*(n-lo)/(hi-lo)),fill=(n,k)=>100*(1-Math.exp(-Math.max(0,n)/k));
export const DIMENSIONS=[
  ['commercial','Commercial impact','Listeners at your peak, lifetime plays and hits.'],
  ['acclaim','Critical acclaim','Reviews across your whole catalog, and respect.'],
  ['influence','Cultural influence','Artists who name you, sounds you started, and records others built on.'],
  ['originality','Artistic originality','How unlike anyone else your records are, and new directions that worked.'],
  ['financial','Financial success','What you have: money, masters and companies, less what you owe.'],
  ['longevity','Catalog longevity','Records people still keep, years of work, and how you stand today.']
].map(([id,label,blurb])=>({id,label,blurb}));
// What each lasting reputation says about influence, and about being kept.
const LED={legendary:7,influential:6,cult:2,era:2,acclaimed:.5},KEPT={legendary:3,era:2,influential:1.5,cult:1.2,anthem:1,acclaimed:1,hit:1};
export function dimensions(state){
  const songs=(state.songs??[]).filter(s=>s.status==='released'),records=[...songs,...(state.albums??[])],critics=songs.map(s=>s.critic).filter(n=>n!=null).sort((a,b)=>b-a),best=critics.slice(0,Math.max(5,Math.round(critics.length/4)));
  const st=state.stats,arc=arcOf(state),full=Math.min(1,songs.length/12);   // a handful of songs isn't a body of work yet
  const names=new Set((state.artistry?.influence??[]).filter(x=>x.from==='you'||x.from==='player').map(x=>x.to)).size,of=table=>records.reduce((n,x)=>n+(table[x.legacyRecord?.status]??0),0);
  const started=state.musicWorld?.contributions?.length??0,feuds=(state.rivals?.endings??[]).reduce((n,e)=>n+(e.legacy??0),0);
  const fresh=songs.map(s=>s.dna?.attributes).filter(Boolean).map(d=>.55*d.originality+.45*d.experimentation).sort((a,b)=>b-a),half=fresh.slice(0,Math.max(1,Math.round(fresh.length/2)));
  const out={
    commercial:.65*scale(log(st.peakFans),3.7,8.3)+.25*scale(log(st.lifetimeStreams),6.3,11)+.1*fill(st.breakouts,5),
    acclaim:(.75*scale(mean([mean(critics),critics.length?best.reduce((a,b)=>a+b,0)/Math.max(5,best.length):0]),54,98)+.25*st.peakRespect)*full,
    influence:fill(names*6+Math.sqrt(started)*4+Math.sqrt(of(LED))*2.5+Math.sqrt(Math.max(0,feuds))*3+(arc.connected??0)*4+Math.min(12,House.mentored(state)*2),60),
    originality:clamp(scale(mean(half),42,97)+Math.min(9,(arc.connected??0)*3))*full,
    financial:Standing.money(Books.netWorth(state).total),
    longevity:.25*Math.min(100,st.releaseYears.length*4)+.45*fill(of(KEPT),80)+.15*100*Math.min(1,state.fans/Math.max(1,st.peakFans))+.15*(songs.length?arc.moment:0)
  };
  // Praise, influence and originality are for the person who wrote it.
  const doubt=Auth.doubt(state);for(const k of ['acclaim','influence','originality'])out[k]*=1-doubt;
  for(const k in out)out[k]=Math.round(clamp(out[k]));
  return out;
}
// The paths. business: what you own that runs without you (standing.js). home: how much your own city claims you.
export const PATHS=[
  {id:'lyrical',label:'Lyrical legend',line:'The words outlived the charts.',weights:{acclaim:.5,longevity:.25,influence:.25}},
  {id:'superstar',label:'Superstar',line:'Everyone knew the songs.',weights:{commercial:.6,financial:.2,longevity:.2}},
  {id:'innovator',label:'Innovator',line:'The music after you sounds different because of you.',weights:{originality:.45,influence:.4,acclaim:.15}},
  {id:'mogul',label:'Mogul',line:'You built things that ran without you.',weights:{business:.55,financial:.25,commercial:.1,longevity:.1}},
  {id:'icon',label:'Hometown icon',line:'Your city tells its story with your records in it.',weights:{home:.5,longevity:.25,influence:.25}},
  {id:'enduring',label:'Enduring artist',line:'You were still there, and still worth hearing.',weights:{longevity:.55,acclaim:.2,influence:.25}}
];
export const WRITER={id:'pen',label:'Songwriter',line:'Everybody knew the songs. Only the business knew who wrote them.',weights:{pen:.85,financial:.15}};
export const GREATNESS=[[90,'One of the greatest ever'],[78,'Legend'],[64,'Star'],[48,'Respected name'],[30,'Local name'],[0,'Never broke through']];
export const greatness=n=>GREATNESS.find(([min])=>n>=min)[1];
export const weigh=(weights,values)=>Math.round(Object.entries(weights).reduce((n,[k,w])=>n+w*(values[k]??0),0));
// How much your city is in the music, and how much the city thinks of you.
export function hometown(state){
  const local=(state.songs??[]).filter(s=>s.status==='released').map(s=>s.dna?.attributes?.regional).filter(n=>n!=null).sort((a,b)=>b-a),half=local.slice(0,Math.max(1,Math.round(local.length/2)));
  return Math.round(.35*clamp(Music.regionalRating(state,Music.hometown(state).id))+.65*scale(mean(half),45,88)*Math.min(1,local.length/12));
}
export function profile(state){
  const dims=dimensions(state),values={...dims,home:hometown(state),business:Standing.business(state)};
  const written=Pen.career(state);values.pen=written;   // only counts for somebody who has written for others
  const paths=[...PATHS,...(written?[WRITER]:[])].map(p=>({id:p.id,label:p.label,line:p.line,score:weigh(p.weights,values)})).sort((a,b)=>b.score-a.score);
  return {dimensions:dims,...(Auth.doubt(state)?{doubted:Math.round(100*Auth.doubt(state))}:{}),...(written?{pen:written}:{}),home:values.home,business:values.business,outcome:Standing.outcomes(state)[0],paths,path:paths[0].id,title:paths[0].label,line:paths[0].line,greatness:greatness(paths[0].score)};
}
