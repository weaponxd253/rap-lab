// The first steps of a new career, led by a local producer. Each step is an objective that checks the career state,
// and finishing one brings a message with the next. Pure functions on the career state, like career.js.
// A career without `guide` (older saves) simply has no objectives.
export const PRODUCER={id:'producer',name:'Tez Morrow',role:'Producer'};
export const MESSAGE_LIMIT=30;

// spot: which object in the apartment the objective points at.
export const STEPS=[
  {id:'write',goal:'Write your first song',spot:'notebook',done:s=>s.songs.length>0,
    detail:()=>'Go to the notebook. Pick the kind of song that plays to your skills.'},
  {id:'record',goal:'Record a demo',spot:'mic',done:s=>s.songs.some(x=>x.status!=='written'),
    detail:s=>s.actionsLeft?'Record it at the mic. A home demo costs $75.':'Out of moves this month. Sleep it off, then record it at the mic.'},
  {id:'release',goal:'Put it out',spot:'laptop',done:s=>s.stats.releases>0,
    detail:s=>s.actionsLeft?'Release the demo from the laptop.':'Out of moves this month. Sleep it off, then release it from the laptop.'},
  {id:'show',goal:'Play your first show',spot:'exit',done:s=>s.stats.shows>0,
    detail:s=>s.actionsLeft?'Head out the door to the Underground, or book it from your phone.':'Out of moves this month. Sleep until next month, then head out the door.'}
];

// What Tez says. `after` is the step just finished (or 'hello' at the start); visit: he comes round in person.
const LINES={
  hello:s=>({expression:'pleased',text:[`Yo, ${first(s)}? It's Tez, from two floors down. I hear you through the ceiling every night.`,
    `I make beats. Got a folder full of them and nobody to rap on them. Write me something and I'll tell you if it's any good.`]}),
  write:s=>{const song=s.songs[s.songs.length-1];return {expression:song.type==='commercial'?'pleased':'neutral',
    text:[`"${song.title}"? ${song.type==='commercial'?'That hook is already stuck in my head.':song.type==='lyrical'?'You packed a lot of bars into that.':'That is a strange one. I respect it.'}`,
      `Words on paper don't count, though. Get on the mic and lay down a demo. I'll come up and hear it.`]};},
  record:s=>{const song=s.songs.find(x=>x.status!=='written');const good=song.quality>=55;return {visit:true,expression:good?'pleased':'skeptical',
    text:[good?`Okay. OKAY. Quality ${song.quality}. That's better than half of what's on the radio.`:`Quality ${song.quality}. It's rough, not gonna lie. Everybody's first demo is rough.`,
      `Don't sit on it. Put it out from your laptop and let people hear it. Streams pay, a little.`]};},
  release:s=>({expression:'neutral',text:[`It's out. Now nobody knows who you are, and streams won't fix that on their own.`,
    `The Underground has an open mic every month. Get on that stage and make them remember your name.`]}),
  show:s=>{const g=s.stats.bestGrade,good='SA'.includes(g);return {expression:good?'pleased':g==='B'?'neutral':'skeptical',
    text:[good?`People are talking about your set. Grade ${g}! That's how it starts.`:`Grade ${g}. The crowd wasn't sold yet. That's what next month is for.`,
      `That's all I've got for you. Write, record, release, perform, and keep the rent paid. Sleep when the moves run out. I'll hit you up.`]};}
};
const first=s=>s.build.name.trim()||'THE UNKNOWN';

// Start the guide on a new career. Tez's first message is unread until it has been shown.
export function startGuide(state){state.guide={step:0,unread:null,skipped:false};state.messages??=[];post(state,'hello');return state;}
export function current(state){const g=state.guide;return g&&!g.skipped&&g.step<STEPS.length?STEPS[g.step]:null;}
export function progress(state){return {step:Math.min(state.guide?.step??0,STEPS.length),total:STEPS.length};}
// Move past every objective that is now done. Tez's message for the last one finished becomes unread.
export function advance(state){
  const g=state.guide;if(!g||g.skipped)return null;
  let finished=null;
  while(g.step<STEPS.length&&STEPS[g.step].done(state)){finished=STEPS[g.step].id;g.step++;}
  if(finished)post(state,finished);
  return finished;
}
export function skip(state){if(state.guide){state.guide.skipped=true;state.guide.unread=null;}}
// The unread message, with what Tez says, or null.
export function unread(state){const key=state.guide?.unread;return key?{key,...LINES[key](state)}:null;}
export function markRead(state){if(state.guide)state.guide.unread=null;}
function post(state,key){
  const line=LINES[key](state);
  state.guide.unread=key;
  state.messages??=[];
  state.messages.unshift({from:PRODUCER.id,month:state.month,text:line.text.join(' ')});
  state.messages.length=Math.min(state.messages.length,MESSAGE_LIMIT);
}
