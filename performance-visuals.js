// Shared stage selection and audience layout for freestyle and setlist performances.
// Art depends on tonight's booked room, never on whether the artist has a setlist.
import {STAGES} from './live.js';
export const STAGE_ART=[['audience','assets/live/audience.webp',256,256],
  ['dj-echo','assets/live/dj-echo-set.webp',384,256],['fx','assets/live/fx-add.webp',313,313]];
export const STAGE_FX={amber:0,red:1,blue:2,purple:3,green:4,white:5,wisp:6,cloud:7,sparkle:8,flare:9,confetti:12,floor:13,starburst:14};
const TOUR_CLUB={...STAGES.velvet,crowd:12,rows:1,smoke:false,lights:['purple','blue','amber']};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function performanceStage({venueId='underground',touring=false,festivalStage=null,attendance,capacity,seed=''}={}){
  const id=festivalStage?.id??(touring&&venueId==='underground'?'tour-club':STAGES[venueId]?venueId:'underground');
  const profile=festivalStage??(id==='tour-club'?TOUR_CLUB:STAGES[id]);
  return {...profile,id,attendance:Number.isFinite(attendance)?Math.max(0,attendance):null,
    capacity:Number.isFinite(capacity)&&capacity>0?capacity:null,seed:seed||id};
}
export function stageRoom(stage){return stage.bg?{key:`stage-${stage.id}`,url:stage.bg,feetY:stage.feetY,micX:stage.micX,
  scale:stage.scale,walkFrom:stage.micX-420*stage.scale,loading:'THE STAGE'}:null;}
function randomFor(text){let n=0;for(const c of String(text))n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
// These are visible representatives of the attendance, not one sprite per ticket.
// Keep foreground heads above the rhythm lane and vary faces/positions by destination/date.
export function audienceLayout(stage,{width=1672}={}){
  const random=randomFor(stage.seed??stage.id),fill=stage.attendance==null||stage.capacity==null?1:clamp(stage.attendance/stage.capacity,0,1);
  if(stage.attendance===0)return [];
  const density=.3+.7*Math.sqrt(fill),rows=Math.max(1,Math.ceil(stage.rows*(.3+.7*fill))),people=[];
  for(let row=rows-1;row>=0;row--){
    const count=Math.max(3,Math.round((stage.crowd+row*2)*density));
    for(let i=0;i<count;i++){
      const x=(i+.5)*width/count+(random()-.5)*30+(row%2)*width/count/2,y=848-row*46+random()*12;
      people.push({x,y,scale:(.57-row*.06)*(.92+random()*.12),tint:[0xffffff,0x9a9a9a,0x6a6a6a][row],col:Math.floor(random()*6),row});
    }
  }
  return people;
}
