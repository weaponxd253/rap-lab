// Where things go on the stage, sideways or upright (docs/career-flow.md, "Small screens"). Pure: the scenes draw it.
// Sideways is the art's own 1672×941. Upright is 940 wide and as tall as the screen: the room up top, cropped in on the
// artist, then the meters, then a tall lane where the words fall to the ring. Nothing here changes when a word is due.
export const WIDE={up:false,W:1672,H:941,hit:{x:210,y:892},mark:1,speed:560,world:{x:0,y:0,scale:1}};
export const UP_W=940;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// w, h: the box on the page. micX: where the artist stands in the room. meters: a show has three, a freestyle none.
export function stageLayout(w,h,{micX=840,feetY=538,meters=false}={}){
  if(!(w>0&&h>=w*1.2))return WIDE;
  const W=UP_W,H=Math.round(W*Math.min(h/w,2.4)),art=Math.round(H*clamp(.3+.09*h/w,.4,.48));
  // Show the room down to the feet of the front row, or the artist's own where they stand lower, never past its painted edges. On a short screen the ceiling
  // stays in, so the name in the corner has somewhere to go that isn't the artist's face.
  const short=art<700,from=short?0:60,to=Math.min(941,Math.max(880,feetY+36)),scale=Math.max(art/(to-from),W/1672),x=clamp(W/2-micX*scale,W-1672*scale,0);
  const laneTop=art+(meters?96:0),hit={x:210,y:H-170};
  return {up:true,short,W,H,art,laneTop,hit,mark:1.5,speed:Math.max(330,Math.round((hit.y-laneTop-70)/1.7)),world:{x,y:-from*scale,scale}};
}
// Upright text for the stage's cards: bigger, since the whole width is one column, and only about tapping.
export const upSize=size=>`${Math.round(Math.max(32,parseFloat(size)*(parseFloat(size)<60?1.35:1.15)))}px`;
export const upText=text=>String(text).replace(/TAP, CLICK OR PRESS SPACE|TAP OR PRESS SPACE/g,'TAP').replace(/\s*·\s*ESC TO LEAVE/,'').replace(/^(TAP, )?SPACE OR 1.*$/,'TAP YOUR CHOICE');
