// Who an artist is above the collar, and what goes with what (docs/character-system/APPEARANCE.md). Every screen gets its answer from resolveHead:
// the creator, the barber, the wardrobe, the shops, the walking artist and the portraits. Nothing here draws; artist-wear.js does.
//
// Two kinds of artist, and nothing passes between them.
//   Ready-made: hoodie, beanie, flannel. Painted whole. Each has the one hair and the hats it was checked with, and no others.
//   Modular: the twelve plain faces on two head templates, m and f. They wear the cuts and hats fitted to those templates.
export const READY={hoodie:{skin:'#9f5530',hair:'hoodie',hats:[]},beanie:{skin:'#8b5630',hair:'beanie',hats:['-'],always:true},flannel:{skin:'#c4794d',hair:'flannel',hats:[]}};
const SKIN={m1:'#7d4a2a',m2:'#96592f',m3:'#ab6136',m4:'#5a2e19',m5:'#ce855d',m6:'#9f5732',f1:'#b0713f',f2:'#cc7a4a',f3:'#7a4020',f4:'#aa592b',f5:'#d88f63',f6:'#b36337'};
export const DEFAULT_CUT='buzz';
export const FACES=[['hoodie','Narrow jaw','M1','None'],['beanie','Full goatee','M1','Full goatee'],['flannel','Trimmed goatee','M1','Trimmed goatee'],['m1','Square jaw','M1','None',true],['m2','High cheekbones','M1','None',true],
  ['m3','Long jaw','M1','None',true],['m4','Cheek scar','M1','None',true],['m5','Blue eyes','M1','None',true],['m6','Full lips','M1','None',true],['f1','Arched brows','F1','None',true],['f2','Slim nose','F1','None',true],['f3','Full cheeks','F1','None',true],['f4','Freckles','F1','None',true],['f5','Green eyes','F1','None',true],['f6','Soft brows','F1','None',true]].map(([id,label,fit,beard,plain=false])=>({id,label,fit,beard,plain}));
export const faceOf=id=>FACES.find(f=>f.id===id);
export const drawnSkin=face=>(READY[face]?.skin)??SKIN[face];

// Hats by shape. '-' is the knit cap.
export const HAT_SHAPES={'-':'knit cap',cap:'curved-brim cap',flat:'flat-brim cap',bucket:'bucket hat',field:'field cap'};
const ALL=Object.keys(HAT_SHAPES);
// Every cut: the template it was fitted on, and its version for under a hat.
//   tucked: the crown goes under the hat and what's left stays close to the skull. lengths: the crown goes, the lengths leave from the hem.
//   null: no hat goes over it. hangs: drawn over the collar, with a rear layer behind the neck. thin: scalp shows through. fades: shaved sides or partings painted with skin in them.
const cut=(id,label,on,under,more={})=>({id,label,on,under,hats:under?ALL:[],plain:true,...more});
export const CUTS=[cut('buzz','Buzz cut',null,'tucked'),cut('shaved','Shaved',null,'tucked'),cut('waves','Waves','m','tucked',{thin:true}),cut('taper','Curly taper','m','tucked',{thin:true,fades:true}),cut('flattop','Flat top','m',null,{thin:true,fades:true}),cut('afro','Short afro','m','tucked'),
  cut('cornrows','Cornrows','m','tucked',{thin:true,fades:true}),cut('twists','Twists','m','tucked'),cut('wavy','Wavy','m','tucked'),cut('slick','Slick back','m','tucked'),cut('coils','Coils','f','tucked'),cut('bigafro','Big afro','f',null,{wide:true}),cut('crop','Textured crop','f','tucked'),
  ...[['curls','Shoulder curls'],['lob','Long bob'],['bob','Side-part bob']].map(([i,l])=>cut(i,l,'f','lengths',{hangs:true})),cut('bun','Top bun','f',null),...[['braids','Box braids'],['longlocs','Long locs'],['longbraids','Long braids'],['longcurls','Long curls'],['straight','Long straight']].map(([i,l])=>cut(i,l,'f','lengths',{hangs:true}))];
export const cutOf=id=>CUTS.find(c=>c.id===id)??null;
export const HAIRS=[{id:'hoodie',label:'Short locs',plain:false},{id:'beanie',label:'Under the knit cap',plain:false},{id:'flannel',label:'Swept back',plain:false},...CUTS];

export const readyMade=face=>!!READY[face];
// Faces of the same kind. An artist never crosses from one kind to the other.
export const facesLike=face=>FACES.filter(f=>f.plain===!readyMade(face));
export const cutsFor=face=>readyMade(face)?HAIRS.filter(h=>h.id===READY[face].hair):CUTS;
export const ownCut=face=>READY[face]?.hair??DEFAULT_CUT;
// Which hats go on this head with this hair. An empty list means none.
export const hatsFor=(face,hair)=>READY[face]?READY[face].hats:cutOf(hair)?.hats??[];
export const hatFits=(face,hair,shape)=>hatsFor(face,hair).includes(shape);
export function hatBlocked(face,hair,shape){
  if(!shape||hatFits(face,hair,shape))return null;
  if(READY[face])return READY[face].hats.length?'This artist was painted in a knit cap, and only wears those.':'This artist was painted without a hat.';
  return `No hat goes over ${{bun:'a top bun',bigafro:'a big afro',flattop:'a flat top'}[hair]??'that cut'}.`;
}
// The head to draw. shape: the hat they have on, or null. strict: an artist made since the two kinds were kept apart.
// A pairing that isn't supported loses the hat; it never borrows a part from anybody else. Older artists keep the pairings they already had.
export function resolveHead({face,hair,shape=null,strict=true}){
  const own=READY[face];
  if(strict){
    if(own)return {face,hair:own.hair,shape:own.always?(own.hats.includes(shape)?shape:own.hats[0]):own.hats.includes(shape)?shape:null};
    const h=cutOf(hair)?hair:DEFAULT_CUT;return {face,hair:h,shape:shape&&hatFits(face,h,shape)?shape:null};
  }
  const drawn=hair&&!(cutOf(hair)&&own)?hair:null;return {face,hair:drawn??(face==='beanie'?shape?'beanie':'flannel':ownCut(face)),shape};
}
