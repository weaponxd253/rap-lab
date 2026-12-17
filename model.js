import {LOOKS,DEFAULT_LOOK} from './looks.js';
export const BUDGET = 36;
export const ERAS = [
  {id:'1980s',label:'1980s',name:'Pioneers',year:1984,range:'1980—89'},
  {id:'1990s',label:'1990s',name:'Golden age',year:1994,range:'1990—99'},
  {id:'2000s',label:'2000s',name:'Commercial',year:2004,range:'2000—09'},
  {id:'2010s',label:'2010s',name:'Digital',year:2014,range:'2010—19'},
  {id:'2020s',label:'2020s',name:'Streaming',year:2026,range:'2020—29'},
  {id:'future',label:'Future',name:'Next wave',year:2036,range:'2030—∞'}
];
export const ATTRIBUTES = [
  ['lyricism','Lyricism','LYR','✎','Meaning, imagery, and the weight of every bar.',['Nas',98],['Black Thought',97],['Kendrick Lamar',94]],
  ['flow','Flow','FLW','≋','Rhythm, pocket, and the way your words ride a beat.',['André 3000',98],['The Notorious B.I.G.',96],['Rakim',94]],
  ['wordplay','Wordplay','WRD','⌘','Double meanings, clever flips, and unexpected connections.',['Lil Wayne',98],['Big L',96],['MF DOOM',94]],
  ['storytelling','Storytelling','STR','▤','Characters and scenes that stay with your audience.',['Slick Rick',98],['Nas',97],['Tupac',94]],
  ['delivery','Delivery','DLV','ϟ','Vocal character, conviction, and the impact of every line.',['DMX',98],['Busta Rhymes',97],['Method Man',94]],
  ['technical','Technical ability','TEC','⌁','Rhyme construction, precision, and intricate patterns.',['Eminem',98],['Tech N9ne',96],['Lupe Fiasco',94]],
  ['hitmaking','Hitmaking','HIT','◎','Hooks and instincts that turn a song into a moment.',['Drake',98],['Future',96],['50 Cent',94]],
  ['creativity','Creativity','CRE','✳','Original concepts, unexpected sounds, and a distinct vision.',['Tyler, the Creator',98],['Kanye West',97],['Outkast',94]],
  ['freestyle','Freestyle','FRS','♧','Improvisation, quick thinking, and off-the-top confidence.',['Juice WRLD',98],['Harry Mack',97],['Black Thought',94]],
  ['stage','Stage presence','STG','↗','Command the room and make a live show unforgettable.',['Travis Scott',98],['Busta Rhymes',97],['Jay-Z',94]],
  ['business','Business IQ','BIZ','▥','Ownership, negotiation, and building beyond the music.',['Jay-Z',98],['50 Cent',96],['Master P',94]],
  ['versatility','Versatility','VRS','◇','Switch styles and sounds while keeping your identity.',['Kendrick Lamar',98],['Drake',96],['J. Cole',94]]
].map(([id,label,short,icon,description,...artists])=>({id,label,short,icon,description,options:[{artist:'Your own voice',rating:65,cost:1,tier:'Foundation'},...artists.map(([artist,rating],i)=>({artist,rating,cost:i===2?3:4,tier:i===2?'Signature':'Elite'}))]}));
export function freshBuild(){return {name:'THE UNKNOWN',scene:'New York',era:'2020s',look:DEFAULT_LOOK,picks:Object.fromEntries(ATTRIBUTES.map(a=>[a.id,0]))};}
export function spent(build){return ATTRIBUTES.reduce((n,a)=>n+a.options[build.picks[a.id]].cost,0);}
export function overall(build){return Math.round(ATTRIBUTES.reduce((n,a)=>n+a.options[build.picks[a.id]].rating,0)/ATTRIBUTES.length);}
export function canPick(build,id,index){const a=ATTRIBUTES.find(a=>a.id===id);return !!a?.options[index] && spent(build)-a.options[build.picks[id]].cost+a.options[index].cost<=BUDGET;}
export function ranked(build){return [...ATTRIBUTES].sort((a,b)=>b.options[build.picks[b.id]].rating-a.options[build.picks[a.id]].rating);}
export function archetype(build){
  const scores=Object.fromEntries(ATTRIBUTES.map(a=>[a.id,a.options[build.picks[a.id]].rating]));
  const groups=[['The Pen Architect',['lyricism','wordplay','storytelling'],'Layered writing. Vivid stories. Bars that reward a second listen.'],['The Crowd Commander',['delivery','stage','freestyle'],'Electric delivery and live energy. You turn every room into your stage.'],['The Hitmaker',['hitmaking','business','versatility'],'An ear for hooks and a head for the bigger picture. Your sound reaches beyond the core.'],['The Boundary Breaker',['creativity','flow','technical'],'Unexpected pockets and fearless ideas. Your next move is hard to predict.']];
  const values=groups.map(g=>g[1].reduce((n,k)=>n+scores[k],0)/3);
  if(Math.max(...values)-Math.min(...values)<5)return {name:'The All-Rounder',description:'A balanced toolkit with room to move. Your versatility lets you carve a path of your own.'};
  const winner=groups[values.indexOf(Math.max(...values))];return {name:winner[0],description:winner[2]};
}
export function validBuild(value){return !!value && typeof value.name==='string' && value.name.length<=28 && typeof value.scene==='string' && ERAS.some(e=>e.id===value.era) && (value.look===undefined || (typeof value.look==='string' && value.look.length<=40)) && !!value.picks && ATTRIBUTES.every(a=>Number.isInteger(value.picks[a.id])&&!!a.options[value.picks[a.id]]) && spent(value)<=BUDGET;}
export function randomBuild(random=Math.random){
  const build=freshBuild();
  build.name=['MIDNIGHT THEORY','NOVA VERSE','SAINT STATIC','ECHO PARK','KID MOSAIC','THE ABSTRACT'][Math.floor(random()*6)];
  build.scene=['New York','Los Angeles','Atlanta','Chicago','Houston','Detroit','London','Toronto'][Math.floor(random()*8)];
  build.era=ERAS[Math.floor(random()*ERAS.length)].id;
  build.look=LOOKS[Math.floor(random()*LOOKS.length)].id;
  for(let n=0;n<100;n++){
    const a=ATTRIBUTES[Math.floor(random()*ATTRIBUTES.length)];const index=1+Math.floor(random()*3);
    if(canPick(build,a.id,index))build.picks[a.id]=index;
  }
  return build;
}
