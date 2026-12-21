// Loading and animating a character look in any Phaser scene.
import {SPRITE,EXPRESSIONS} from './looks.js';

export const spriteKey=look=>`${look.id}-sprite`;
export const portraitKey=look=>`${look.id}-portraits`;
export const frameIndex=(direction,step=0)=>SPRITE.rows[direction]*SPRITE.columns+step;
export const walkKey=(look,direction)=>`${look.id}-walk-${direction}`;
export const feetOrigin=look=>(look.feetY??SPRITE.feetY)/SPRITE.frameHeight;

export function preloadLook(scene,look){
  if(!scene.textures.exists(spriteKey(look)))scene.load.spritesheet(spriteKey(look),look.sprite,{frameWidth:SPRITE.frameWidth,frameHeight:SPRITE.frameHeight});
  if(!scene.textures.exists(portraitKey(look)))scene.load.image(portraitKey(look),look.portraits);
}
// Name the three portrait frames and create the walk animations, once per look.
export function prepareLook(scene,look){
  const tex=scene.textures.get(portraitKey(look));
  if(!tex.has('neutral')){const src=tex.source[0],w=Math.floor(src.width/EXPRESSIONS.length);EXPRESSIONS.forEach((e,i)=>tex.add(e,0,i*w,0,w,src.height));}
  for(const direction of Object.keys(SPRITE.rows)){
    const key=walkKey(look,direction),start=frameIndex(direction);
    if(!scene.anims.exists(key))scene.anims.create({key,frames:scene.anims.generateFrameNumbers(spriteKey(look),{start,end:start+SPRITE.columns-1}),frameRate:7,repeat:-1});
  }
}
