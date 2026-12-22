// Signature sound: what an artist is known for, grown from the records they release. Nobody picks it.
// The same ledger and rules serve the player and every rival; only the inputs differ.
import {SOUND_TRAITS,SOUND_STAGES,THEME_FAMILIES,TONE_FAMILIES} from './artistry-data.js';
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n)),round=Math.round,r1=n=>Math.round(n*10)/10;
export const PRESENT=.5,RECENT=12,RECOGNIZED=55,SIGNATURE=72,ICONIC=88;
const DARK=['drill','trap','boombap'],BASS=['trap','crunk','southern','drill'];
const over=(n,from,to)=>clamp((n-from)/(to-from),0,1);
// How strongly each trait shows on one song, 0–1.
export function traitsOf(song,dna){
  const style=song.beat?.style??song.instrumental?.style??song.beat?.genre??'',voice=song.lyricDraft?.style??'',tone=TONE_FAMILIES[song.lyricDraft?.tone],family=THEME_FAMILIES[song.lyricDraft?.concept];
  const mood=(song.beat?.mood??[]).join(' ').toLowerCase(),type=song.type??'';
  const t={
    technical:over((dna.lyrical+dna.rhythm)/2,60,86)*(['technical-lyricism','battle-rap'].includes(voice)||type==='lyrical'?1:.6),
    storytelling:over(dna.narrative,56,82)*(type==='storytelling'||voice==='storytelling'?1:.55),
    dark:(DARK.includes(style)?.35:0)+(/dark|tense|cold|night|mean|gritty|brood/.test(mood)?.45:0)+(['tense','melancholy','defiant'].includes(song.lyricDraft?.tone)?.3:0),
    hooks:over(dna.hook,60,84)*(type==='commercial'?1:.65),
    conscious:(family==='people'?.7:0)+(voice==='conscious-rap'?.35:0)+(song.direction==='community-message'?.3:0),
    aggressive:over(dna.energy,66,92)*.7+(type==='diss'||voice==='battle-rap'?.45:0)+(tone==='bold'?.1:0),
    experimental:over(dna.experimentation,58,82)*(style==='experimental'||type==='experimental'?1:.6),
    cinematic:over(dna.production,68,90)*.45+(/cinematic|epic|dramatic|orchestral/.test(mood)?.45:0)+(type==='storytelling'?.2:0),
    funk:['funk'].includes(style)?.95:style==='breakbeats'?.4:0,
    bass:BASS.includes(style)?.7+over(dna.energy,60,85)*.2:0,
    vulnerable:over(dna.emotional,62,88)*(tone==='inward'||['struggle','bonds','self'].includes(family)?1:.45),
    flows:over(dna.rhythm,66,92)*.75+(type==='experimental'?.1:0),
    soul:style==='soul'?.95:/soul|jazz|warm/.test(mood)?.55:0,
    minimal:(style==='old-school'?.6:0)+(/minimal|sparse|stripped/.test(mood)?.5:0)+(type==='lyrical'&&dna.commercial<50?.2:0),
    party:(song.direction==='party-anthem'?.55:0)+(['crunk','electro'].includes(style)?.4:0)+(song.lyricDraft?.concept==='celebration'?.35:0)+over(dna.energy,72,92)*.2,
    fusion:over(dna.experimentation,55,80)*.4+(voice==='crossover'?.45:0)+(song.beat?.producerRegion&&song.region&&song.beat.producerRegion!==song.region?.15:0)
  };
  if(song.discovery&&song.discovery in t)t[song.discovery]=Math.max(.8,t[song.discovery]);
  return Object.fromEntries(Object.entries(t).map(([id,n])=>[id,Math.round(clamp(n,0,1)*100)/100]));
}
export const emptySound=()=>({traits:{},releases:0,recent:[],eras:[],drift:0,since:null});
// One release joins the ledger. Its strongest traits grow, the rest slowly fade.
// Growth follows the quality of the record, what critics said, and how closely fans were listening.
export function absorb(sound,{song,dna,quality,critic,recognition=50,month=0,producer=null}){
  const signals=traitsOf(song,dna),here=Object.entries(signals).filter(([,n])=>n>=PRESENT).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([id])=>id),before=standing(sound),core=before.traits.slice(0,3).map(t=>t.id);
  const pull=.12+.0011*clamp(recognition)+.0007*clamp(critic);
  for(const {id}of SOUND_TRAITS){
    const t=sound.traits[id]??(here.includes(id)?sound.traits[id]={s:0,n:0,quality:0,critics:0,producers:{}}:null);if(!t)continue;
    if(here.includes(id)){
      const often=sound.recent.length>=4?sound.recent.filter(x=>x.traits.includes(id)).length/sound.recent.length:.6;
      const target=clamp(100*(.42+.58*often)*(.55+.45*signals[id])*(.55+.3*quality/75+.18*critic/75),0,98);
      t.s=r1(target>t.s?t.s+(target-t.s)*pull*1.5:t.s+(target-t.s)*.12);
      t.quality=r1((t.quality*t.n+quality)/(t.n+1));t.critics=r1((t.critics*t.n+critic)/(t.n+1));t.n++;t.last=month;
      if(producer)t.producers[producer]=(t.producers[producer]??0)+1;
    }else t.s=r1(t.s*(t.s>=SIGNATURE?.965:.94));
  }
  sound.releases++;sound.since??=month;sound.recent.push({songId:song.id,month,traits:here});sound.recent.splice(0,Math.max(0,sound.recent.length-RECENT));
  const overlap=core.filter(id=>here.includes(id)).length,known=before.strength>=RECOGNIZED&&core.length>=2;
  sound.drift=known&&!overlap?sound.drift+1:0;
  const after=standing(sound),top=after.traits.slice(0,2).map(t=>t.id),last=sound.eras.at(-1);let era=null;
  // A sound earns its own era once it is unmistakable. A second, different one is a reinvention.
  if(after.strength>=SIGNATURE&&after.releases>=5&&after.consistency>=45&&(!last||month-last.month>=24&&!last.traits.slice(0,2).includes(top[0]))){
    era={traits:after.traits.slice(0,3).map(t=>t.id),name:after.name,month,from:last?.name??null};sound.eras.push(era);sound.eras.splice(1,Math.max(0,sound.eras.length-12));}
  return {traits:here,overlap,known,drift:sound.drift,era,before,after};
}
const trait=id=>SOUND_TRAITS.find(t=>t.id===id);
// Where the sound stands today: its traits by strength, a name, and how steady it has been.
export function standing(sound){
  const traits=Object.entries(sound?.traits??{}).map(([id,t])=>({...trait(id),strength:round(t.s),records:t.n,quality:round(t.quality),critics:round(t.critics),share:sound.recent.length?Math.round(100*sound.recent.filter(x=>x.traits.includes(id)).length/sound.recent.length):0,
    producer:Object.entries(t.producers??{}).sort((a,b)=>b[1]-a[1])[0]?.[0]??null})).filter(t=>t.strength>=5).sort((a,b)=>b.strength-a.strength||b.records-a.records);
  const [a,b,c]=traits,releases=sound?.releases??0,strength=releases<3||!a?Math.min(34,a?.strength??0):a.strength,solid=t=>t&&t.strength>=30;
  const consistency=a?round(traits.slice(0,3).reduce((n,t)=>n+t.share,0)/Math.min(3,traits.length)):0;
  const name=releases<3||!solid(a)?null:[solid(c)&&c.adjective,solid(b)&&b.adjective,a.noun].filter(Boolean).join(' ');
  const stage=SOUND_STAGES.findIndex(([min])=>strength>=min);
  return {traits,name,strength,consistency,releases,stage:SOUND_STAGES.length-1-stage,label:SOUND_STAGES[stage][1],eras:sound?.eras??[]};
}
// What fans make of a release next to the sound they came for. A good record softens it, an announced change softens it,
// and by the fourth record in the new direction they have either left or caught up.
export function fanResponse(result,{quality,announced=false,versatility=65}){
  if(!result.known)return {loyalty:0,streams:1,note:null};
  if(result.overlap>=2)return {loyalty:.8,streams:1.03,note:'on-sound'};
  if(result.overlap===1)return {loyalty:0,streams:1,note:null};
  const cost=(3+(result.before.strength-RECOGNIZED)/20)*(quality>=75?.45:quality>=65?.75:1)*(announced?.5:1)*(1.2-versatility/250)*[1,1,.6,.25][Math.min(3,result.drift)];
  return {loyalty:-r1(cost),streams:announced?.97:.94,note:'off-sound'};
}
