// What a piece of written content looks like, shared by the game and the content tools (docs/content-pipeline.md).
// The review workflow: only Approved and Released entries reach a player. Archived ones stay readable in old careers.
export const STATUSES=[['draft','Draft'],['in-review','In review'],['approved','Approved'],['released','Released'],['archived','Archived']].map(([id,label])=>({id,label}));
export const playable=(entry,{drafts=false}={})=>entry.status==='released'||entry.status==='approved'||drafts&&['draft','in-review'].includes(entry.status);
// Passage kinds, and the types the songwriting engine already understands (lyric-library.js).
export const LYRIC_KINDS={
  'two-bar':{label:'Two-bar passage',type:'couplet',lines:[2,2],folder:'verses'},'four-bar':{label:'Four-bar passage',type:'four-bars',lines:[4,4],folder:'verses'},
  hook:{label:'Hook',type:'hook',lines:[2,4],folder:'hooks'},story:{label:'Storytelling sequence',type:'story',lines:[4,8],folder:'storytelling'},
  freestyle:{label:'Freestyle passage',type:'couplet',lines:[2,2],folder:'freestyle'},diss:{label:'Diss passage',type:'diss',lines:[2,4],folder:'diss'},
  intro:{label:'Intro',type:'intro',lines:[1,2],folder:'verses'},outro:{label:'Outro',type:'outro',lines:[1,2],folder:'verses'}
};
export function toLyric(e){
  const kind=LYRIC_KINDS[e.kind];if(!kind)throw new Error(`Unknown passage kind: ${e.kind}`);
  return {id:e.id,type:kind.type,lines:e.lines,styles:e.styles,concepts:e.concepts,tones:e.tones,eraFrom:e.eraFrom,eraTo:e.eraTo??null,regions:e.regions??[],explicit:!!e.explicit,
    difficulty:Math.max(1,Math.min(5,Math.ceil(e.complexity/20))),rhymeScheme:e.rhyme.scheme,rhymeGroups:e.rhyme.families,motifs:e.motifs??[],devices:e.devices??[],narrativeStage:e.role??null,requirements:{},careerTriggers:e.triggers??[],
    complexity:e.complexity,intensity:e.intensity,bpm:e.bpm,perspective:e.perspective,contentKind:e.kind,version:e.version,status:playable(e)?'approved':e.status==='archived'?'retired':'draft'};
}
