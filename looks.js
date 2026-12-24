// Character looks (player-selectable) and NPCs. Each character is one sprite sheet and one portrait strip in the shared format below,
// so a new look is new files plus one entry here. See ASSETS.md for the art spec.
export const SPRITE={frameWidth:256,frameHeight:384,feetY:360,columns:4,rows:{down:0,left:1,right:2,up:3}};
export const SPRITE_SIZE={width:1024,height:1536};
export const PORTRAIT_SIZE={width:2000,height:667};
export const EXPRESSIONS=['neutral','pleased','skeptical'];
// feetY: where the feet touch the ground inside a 256x384 frame (standing pose), so every character stands on the same floor.
export const LOOKS=[
  {id:'hoodie',name:'Hoodie',sprite:'assets/looks/hoodie/sprite.webp',portraits:'assets/looks/hoodie/portraits.webp',feetY:372},
  {id:'beanie',name:'Beanie',sprite:'assets/looks/beanie/sprite.webp',portraits:'assets/looks/beanie/portraits.webp',feetY:377},
  {id:'flannel',name:'Flannel',sprite:'assets/looks/flannel/sprite.webp',portraits:'assets/looks/flannel/portraits.webp',feetY:371}
];
// Non-player characters use the same art format.
export const NPCS=[
  {id:'interviewer',name:'Radio host',sprite:'assets/npcs/interviewer/sprite.webp',portraits:'assets/npcs/interviewer/portraits.webp',feetY:366},
  {id:'rival-01',name:'Rival',sprite:'assets/npcs/rival-01/sprite.webp',portraits:'assets/npcs/rival-01/portraits.webp',feetY:372},
  {id:'producer',name:'Tez Morrow',sprite:'assets/npcs/producer/sprite.webp',portraits:'assets/npcs/producer/portraits.webp',feetY:371},
  {id:'leather-jacket',name:'Leather jacket',sprite:'assets/npcs/leather-jacket/sprite.webp',portraits:'assets/npcs/leather-jacket/portraits.webp',feetY:359}
];
export const DEFAULT_LOOK=LOOKS[0].id;
// Unknown or retired looks (such as the early 'look-01') fall back to the default, so old saves keep working.
// An artist who has chosen their clothes (build.wear) looks the way artist-wear.js drew them; until that's ready, the look they started from.
export const DRESSED=new Map();
export const wearKey=w=>{const t=JSON.stringify([w.face,w.skin,w.hair,w.hairColor,w.hat===undefined?0:w.hat,w.top,w.tee,w.chain===undefined?0:w.chain,w.legs,w.shoes,...(w.cap?[w.cap]:[]),...(w.makeup?[w.makeup]:[])]);let h=5381,g=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);h=(h*33^c)>>>0;g=(g*31+c)>>>0;}return h.toString(36)+g.toString(36);};
export const baseLook=build=>LOOKS.find(l=>l.id===build?.look)??LOOKS[0];
export function lookFor(build){return (build?.wear&&DRESSED.get(wearKey(build.wear)))||baseLook(build);}
// Which portrait expression fits a freestyle grade.
export function expressionForGrade(grade){return 'SA'.includes(grade)?'pleased':grade==='B'?'neutral':'skeptical';}
