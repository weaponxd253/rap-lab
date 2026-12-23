// What you've done with this week (docs/career-flow.md): every activity that cost an action, in order, and the
// plan it ticks off. No imports, so career.js can call it from the one place actions are spent.
export const KEEP_QUEUE=20;
// queue: what you mean to do, in your order. done: this week's activities. auto: go straight on to the next one.
export function ensure(state){
  const p=state.planner??={};p.queue??=[];p.done??=[];p.next??=1;p.auto??=false;p.focus??='auto';p.week??=index(state);return p;
}
const index=state=>state.month*4+(state.week??0);
// An action was spent. It ticks off the first thing in the plan it matches: same activity, and same song if it named one.
export function note(state,action,song=null){
  const p=ensure(state),i=p.queue.findIndex(x=>x.action===action&&(x.song==null||song==null||x.song===song));
  const [hit]=i<0?[null]:p.queue.splice(i,1);
  p.done.push({action,song:song??hit?.song??null,goal:hit?.goal??null});
}
// A new week: a clean list, and a mark to measure the week against (recap.js). The plan itself carries over.
export function begin(state){
  const p=ensure(state);p.done=[];p.week=index(state);
  p.mark={fans:state.fans,cash:state.cash,hype:state.hype,respect:state.respect,nextSong:state.nextSongId,rel:{...(state.beats?.rel??{})}};
  return p;
}
