// Audio seconds are the source of truth; never advance a rhythm clock with animation deltas.
export const FLOW_RATES={half:.5,normal:1,double:2};
export function rhythmTiming({bpm=90,beatOffsetSeconds=0,flow='normal'}={}){
  if(!Number.isFinite(bpm)||bpm<=0||!Number.isFinite(beatOffsetSeconds)||beatOffsetSeconds<0||!(flow in FLOW_RATES))throw new Error('Invalid rhythm timing.');
  const rate=FLOW_RATES[flow],secondsPerBeat=60/bpm/rate;
  return {bpm:bpm*rate,sourceBpm:bpm,secondsPerBeat,beatOffsetSeconds,flow,
    cue:beat=>beatOffsetSeconds+beat*secondsPerBeat,
    beatAt:seconds=>(seconds-beatOffsetSeconds)/secondsPerBeat};
}
export function rhythmCues(timing,count,{startBeat=0}={}){const t=rhythmTiming(timing);return Array.from({length:count},(_,i)=>t.cue(startBeat+i));}
