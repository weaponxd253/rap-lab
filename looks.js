// Character looks (player-selectable) and NPCs. Each character is one sprite sheet and one portrait strip in the shared format below,
// so a new look is new files plus one entry here. See ASSETS.md for the art spec.
export const SPRITE={frameWidth:256,frameHeight:384,feetY:360,columns:4,rows:{down:0,left:1,right:2,up:3}};
export const SPRITE_SIZE={width:1024,height:1536};
export const PORTRAIT_SIZE={width:2000,height:667};
export const EXPRESSIONS=['neutral','pleased','skeptical'];
export const LOOKS=[
  {id:'look-01',name:'Leather jacket',sprite:'assets/looks/look-01/sprite.webp',portraits:'assets/looks/look-01/portraits.webp'}
];
// Non-player characters use the same art format.
export const NPCS=[
  {id:'interviewer',name:'Radio host',sprite:'assets/npcs/interviewer/sprite.webp',portraits:'assets/npcs/interviewer/portraits.webp'},
  {id:'rival-01',name:'Rival',sprite:'assets/npcs/rival-01/sprite.webp',portraits:'assets/npcs/rival-01/portraits.webp'}
];
export const DEFAULT_LOOK=LOOKS[0].id;
export function lookFor(build){return LOOKS.find(l=>l.id===build?.look)??LOOKS[0];}
// Which portrait expression fits a freestyle grade.
export function expressionForGrade(grade){return 'SA'.includes(grade)?'pleased':grade==='B'?'neutral':'skeptical';}
