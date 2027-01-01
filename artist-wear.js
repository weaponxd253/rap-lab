// Dresses the artist (docs/fashion.md): draws the layers from scripts/cut-artist.py, in the colours they wear, into one walking
// sheet and one portrait strip in the format every character uses. Once made, lookFor(build) in looks.js hands it to every scene.
//   build.wear: {face, skin, hair, hairColor, hat, top:[shape, colour], tee, chain, legs:[shape, colour], shoes: colour, makeup}
//   face: hoodie, beanie, flannel, or a plain head m1 to m6 (male), f1 to f6 (female). hair can be 'buzz', 'shaved' or any of CUTS on a plain head.
//   top and legs m1 or f1: that body's T-shirt with bare arms, and shorts with bare legs. cap: the hat's shape, when it isn't the knit cap.
//   Shoes keep the shape that was painted with the trousers: a walking foot only meets the leg it was drawn for.
//   colours are '#rrggbb', or null for the colour the piece was painted in. hat, chain: undefined or false for none.
import {ANCHORS as CAST,MID as CAST_MID} from './artist-art.js';
import {BODY_ANCHORS,BODY_MID,HEAD_WIDTH} from './body-art.js';
import {cutOf} from './appearance.js';
import * as Makeup from './makeup.js';
import {HEADS,HATS} from './head-anchors.js';
import {DRESSED,wearKey,SPRITE_SIZE,PORTRAIT_SIZE,lookFor} from './looks.js';

const ANCHORS={...CAST,...BODY_ANCHORS},MID={...CAST_MID,...BODY_MID},BODIES=['m1','f1'];
// The plain heads all sit where their body's first head does, so they are placed the same way.
const onBody=face=>/^[mf][1-6]$/.test(face)?face[0]+'1':face;
// A cut sits on the head template it was fitted to (appearance.js), and is stretched from there to this head.
const fitted=(face,hair)=>{const c=cutOf(hair);return c?c.on?c.on+'1':onBody(face):hair;};
// How much narrower the far half of the knit cap's close-up is on each head, and where its hem ends there.
const KNIT={hoodie:1,flannel:.97,plain:.83,hem:176};
// How far a hat goes up on this head so the eyes stay clear, from the anchors: the hem over the eyes against the top of the eyes. By direction, in sheet order.
export const lifts=(face,shape)=>['down','left','right','up'].map((d,i)=>{const e=HEADS[face]?.[d],h=HATS[shape]?.[d];if(!e?.eyes||!h||face==='beanie')return 0;const [nx,ny]=ANCHORS[onBody(face)][i*4].map(Math.round),over=h.hem.filter(([x])=>x+nx>=e.eyes[0]-3&&x+nx<=e.eyes[2]+3).map(([,y])=>y+ny);return over.length?Math.max(0,Math.min(12,Math.max(...over)-e.eyes[1]+2)):0;});
const FW=256,FH=384,images=new Map(),making=new Map();
const load=name=>{if(!images.has(name))images.set(name,new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{images.delete(name);no(new Error(`Can't load ${name}`));};i.src=`assets/artist/${name}.webp`;}));return images.get(name);};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const blob=c=>new Promise(r=>c.toBlob(b=>r(URL.createObjectURL(b)),'image/png'));

// ---------- colour ----------
const lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,gam=v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,g=t=>t**3>.008856?t**3:(t-16/116)/7.787;
const lab=([r,gg,b])=>{r=lin(r);gg=lin(gg);b=lin(b);const x=f((.4124*r+.3576*gg+.1805*b)/.95047),y=f(.2126*r+.7152*gg+.0722*b),z=f((.0193*r+.1192*gg+.9505*b)/1.08883);return [116*y-16,500*(x-y),200*(y-z)];};
const rgb=(l,a,b)=>{const y=(l+16)/116,X=.95047*g(y+a/500),Y=g(y),Z=1.08883*g(y-b/200);return [3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z].map(v=>Math.max(0,Math.min(255,gam(Math.max(0,v)))));};
export const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// For each lightness in the painting, the new colour at that lightness: folds stay folds. Bright soles and highlights stay pale on shoes.
function ramp(colour,mid,pale){
  const [tl,ta,tb]=lab(hex(colour)),ml=Math.max(8,lab([mid,mid,mid])[0]),out=new Uint8ClampedArray(768);
  for(let i=0;i<256;i++){const l=lab([i,i,i])[0],q=l/ml,k=Math.min(1,q*1.1)*(pale&&q>1.55?.3:1),n=q<=1?tl*q:tl+(q-1)*ml*(pale?.8:.62)*(1-tl/170),[r,gg,b]=rgb(Math.max(0,Math.min(100,n)),ta*k,tb*k);out[i*3]=r;out[i*3+1]=gg;out[i*3+2]=b;}
  return out;
}
// On a face, what isn't skin stays as it is: brows, beard, earrings, and what scripts/mark-eyes.py marks: the whites of the eyes (alpha 254), the iris (253) and
// teeth (252). Whites and teeth lose some of the warmth they were painted with, or they look cream beside pale skin.
// Skin keeps what the painter put into it. Each pixel moves as far from the new tone as it was from the usual color at its own lightness, so lips stay
// rosy, cheeks warm and shadows red-brown on every tone, and a light face made from a dark one does not get gray, heavy shadows.
const LABS=new Float32Array(3*262144).fill(NaN);
const labAt=(r,gg,b)=>{const k=((r>>2)<<12|(gg>>2)<<6|b>>2)*3;if(LABS[k]!==LABS[k]){const v=lab([(r&252)+2,(gg&252)+2,(b&252)+2]);LABS[k]=v[0];LABS[k+1]=v[1];LABS[k+2]=v[2];}return k;};
// marks: only a face has them. On hands, arms and legs the same alphas are just the painting's soft edges.
export function paintSkin(d,colour,mid,marks=false,from=14){
  let warm=0,seen=0;const [tl,ta,tb]=lab(hex(colour)),sum=new Float64Array(33*3),A=[],B=[],isSkin=i=>d[i+3]&&(!marks||d[i+3]<251||d[i+3]===255)&&d[i]-d[i+2]>=from+8,luma=i=>d[i]*.299+d[i+1]*.587+d[i+2]*.114;
  for(let i=0;i<d.length;i+=16)if(isSkin(i)){const s=(luma(i)>>3)*3,k=labAt(d[i],d[i+1],d[i+2]);sum[s]+=LABS[k+1];sum[s+1]+=LABS[k+2];sum[s+2]++;warm+=(d[i]-d[i+2])/Math.max(1,luma(i));seen++;}
  for(let s=0;s<33;s++){let a=0,b=0,n=0;for(let w=1;w<33&&n<30;w++){a=b=n=0;for(let q=Math.max(0,s-w);q<=Math.min(32,s+w);q++){a+=sum[q*3];b+=sum[q*3+1];n+=sum[q*3+2];}}A[s]=n?a/n:0;B[s]=n?b/n:0;}
  const ml=Math.max(8,lab([mid,mid,mid])[0]),soft=Math.max(.7,Math.min(1,1-.0065*(tl-ml))),L=new Float32Array(256),K=new Float32Array(256),W=new Float32Array(256);
  for(let i=0;i<256;i++){const l=lab([i,i,i])[0],q=l/ml;L[i]=Math.max(0,Math.min(100,q<=1?tl*q**soft:tl+(q-1)*ml*.62*(1-tl/170)));K[i]=Math.min(1,.12+q*1.02);W[i]=1+.3*Math.max(0,1-q)*Math.min(1,q*2.5);}
  // Whites and teeth follow the light on the face: a little brighter on light skin, a little softer on dark.
  const usual=seen?warm/seen:.8,bright=tl>ml?1+(tl-ml)*.007:1-(ml-tl)*.0022,white=(i,k)=>{const v=luma(i);return [0,1,2].map(c=>Math.min(246,(d[i+c]*k+v*(1-k))*bright*1.03));};
  const out=new Map();
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const m=marks?d[i+3]:255;
    if(m===253)continue;
    if(m===254||m===252){const v=white(i,m===254?.35:.4);for(let c=0;c<3;c++)d[i+c]=v[c];continue;}
    const redder=d[i]-d[i+2],edge=m===251?Math.max(0,Math.min(1,(usual*.85-redder/Math.max(1,luma(i)))/(usual*.4)))*Math.min(1,luma(i)/90):0,pale=edge>0?white(i,.4):null,tint=pale?1:Math.max(0,Math.min(1,(redder-from)/16));if(!tint)continue;
    const y=Math.round(luma(i)),k=labAt(d[i],d[i+1],d[i+2]),id=k*256+y;let c=out.get(id);
    if(c===undefined){const s=y/8-.5,s0=Math.max(0,Math.floor(s)),f=Math.max(0,Math.min(1,s-s0)),mix_=T=>T[s0]*(1-f)+T[Math.min(32,s0+1)]*f,near=Math.min(1.1,.45+.65*L[y]/60),da=Math.max(-10,Math.min(16,LABS[k+1]-mix_(A)))*near,db=Math.max(-16,Math.min(10,LABS[k+2]-mix_(B)))*near,v=rgb(L[y],ta*K[y]*W[y]+da*Math.min(1,K[y]+.2),tb*K[y]+db*Math.min(1,K[y]+.2));c=Math.round(v[0])<<16|Math.round(v[1])<<8|Math.round(v[2]);out.set(id,c);}
    const t=[c>>16,c>>8&255,c&255];for(let q=0;q<3;q++)d[i+q]=pale?t[q]*(1-edge)+pale[q]*edge:d[i+q]*(1-tint)+t[q]*tint;}
}
function paint(d,r){
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;
    const l=Math.round(d[i]*.299+d[i+1]*.587+d[i+2]*.114)*3;d[i]=r[l];d[i+1]=r[l+1];d[i+2]=r[l+2];}
}
const mix=(a,b,k)=>'#'+hex(a).map((v,i)=>Math.round(v*(1-k)+hex(b)[i]*k).toString(16).padStart(2,'0')).join('');
// ---------- makeup ----------
// Each part has a mask per face, three to a picture, in red, green and blue (scripts/makeup-masks.py). The masks leave out the eyes and the teeth.
// A shade lighter than the lips or lids it goes on is deepened toward them, so nude lipstick is a nude on every skin tone.
// The color goes on like the real thing: lipstick and paint cover but keep the light on them, shadow and blush let the skin through.
const MASKS=[['lips','shadow','cheeks'],['liner','light','bars'],['dots','band','half']],COVER={lips:.9,shadow:.72,cheeks:.42,light:.34,liner:.92,paint:.9};
export const maskOf=part=>{const i=MASKS.findIndex(m=>m.includes(part));return [i+1,MASKS[i].indexOf(part)];};
// masks: {1,2,3: pixels}, only the ones needed. Alpha 252 to 254 is teeth, iris and whites, and nothing goes on them.
export function paintMakeup(d,masks,m){
  const luma=i=>d[i]*.299+d[i+1]*.587+d[i+2]*.114,clean=i=>d[i+3]&&(d[i+3]<252||d[i+3]===255);
  for(const part of ['cheeks','light','shadow','paint','liner','lips']){
    const colour=Makeup.hexOf(m,part);if(!colour)continue;const style=Makeup.styleOf(m,part),[file,c]=maskOf(part==='paint'?style:part),k=masks[file];let n=0,sum=0;
    for(let i=0;i<d.length;i+=4)if(k[i+c]>150&&clean(i)){sum+=luma(i);n++;}if(!n)continue;
    const mid=sum/n*(part==='lips'?1.18:1),gloss=part==='lips'&&style==='gloss',[r,g,b]=hex(colour),[own,ta,tb]=lab([r,g,b]),under=lab([mid,mid,mid])[0],sheer=part==='lips'?(Makeup.shadeOf(m,part)==='nude'?.7:.3):part==='shadow'?.3:0,tl=own>under?own+(under-own)*sheer:own,deep=part==='lips'?Math.min(1,.12+.88*tl/own)*(under<30?.84:.94):1,out=new Float32Array(768);
    for(let y=0;y<256;y++){const q=y/mid,l=lab([y,y,y])[0];let v;
      if(part==='cheeks')v=rgb(Math.min(100,l*1.02+1),ta*Math.min(1.15,.3+l/60),tb*Math.min(1.15,.3+l/60));
      else if(part==='light')v=[r,g,b].map(x=>y+(x-y)*Math.min(1,.45+y/200));
      else if(part==='liner')v=[r,g,b];
      else{const soft=part==='paint'?.45:part==='shadow'?.6:gloss?1.15:.8,t=q<=1?tl*Math.max(.12,q)**soft:tl+(100-tl)*Math.min(1,(q-1)*(gloss?.38:part==='lips'?.25:part==='paint'?.18:.3)),s=Math.min(1,t/Math.max(12,tl)+.1)*deep*(q>1?1-Math.min(.6,(q-1)*(gloss?.3:.2)):1);v=rgb(t,ta*s,tb*s);}
      out[y*3]=v[0];out[y*3+1]=v[1];out[y*3+2]=v[2];}
    for(let i=0;i<d.length;i+=4){if(!k[i+c]||!clean(i))continue;const a=k[i+c]/255*COVER[part],y=Math.round(luma(i))*3;for(let q=0;q<3;q++)d[i+q]+=(out[y+q]-d[i+q])*a;}
  }
}
async function makeUp(c,w,p){
  const x=c.getContext('2d'),need=new Set(Object.keys(w.makeup).map(k=>maskOf(k==='paint'?Makeup.styleOf(w.makeup,k):k)[0])),masks={};
  await Promise.all([...need].map(async i=>{const m=canvas(c.width,c.height),q=m.getContext('2d',{willReadFrequently:true});q.drawImage(await load(`${w.face}-mk${i}${p}`),0,0);masks[i]=q.getImageData(0,0,m.width,m.height).data;}));
  const g=x.getImageData(0,0,c.width,c.height);paintMakeup(g.data,masks,w.makeup);x.putImageData(g,0,0);
}
// Layers that nothing is cut out of can be used again. Off in the game, where each outfit is drawn once; the contact sheets turn it on.
export const REUSE={max:0,kept:new Map()};
async function layer(name,colour,mode,wide=0){
  if(!REUSE.max||/-(face|hair|rear|hat)(-p)?$/.test(name))return drawLayer(name,colour,mode,wide);
  const key=[name,colour,mode,wide].join();if(!REUSE.kept.has(key))REUSE.kept.set(key,drawLayer(name,colour,mode,wide));if(REUSE.kept.size>REUSE.max)REUSE.kept.delete(REUSE.kept.keys().next().value);return REUSE.kept.get(key);
}
// Where a cut is shaved down to the scalp, what shows is this artist's own skin, not dyed hair.
// parted: the skin is between the rows, all the way up. Otherwise it starts below the top of the hair: above that, a warm glint is only light.
function fade(c,d,colour,mid,skinColour,parted,portrait){
  const was=d.slice(),skin=d.slice(),W=portrait?666:FW,H=portrait?667:FH,ends=new Map(),low=new Float32Array(d.length/4),clamp=v=>Math.max(0,Math.min(1,v)),cell=p=>Math.floor(p%c.width/W)+100*Math.floor(p/c.width/H);
  paintSkin(skin,skinColour,80,false,8);
  for(let p=0;p<low.length;p++)if(d[p*4+3]){const y=Math.floor(p/c.width),e=ends.get(cell(p));if(e)e[1]=y;else ends.set(cell(p),[y,y]);}
  for(let p=0;p<low.length;p++)if(d[p*4+3]){const [a,b]=ends.get(cell(p)),i=p*4,l=d[i]*.299+d[i+1]*.587+d[i+2]*.114;low[p]=parted?1:clamp(((Math.floor(p/c.width)-a)/(b-a||1)-.42)/.1);
    // Hair gets shorter and darker toward the skin. Without this a light color glows along the edge.
    if(colour&&!parted&&l>25){const k=1-low[p]*(1-25/l);for(let v=0;v<3;v++)d[i+v]*=k;}}
  if(colour)paint(d,ramp(colour,mid,false));
  for(let p=0;p<low.length;p++)if(d[p*4+3]){const i=p*4,l=was[i]*.299+was[i+1]*.587+was[i+2]*.114,k=low[p]*Math.max(clamp((was[i]-was[i+2]-(parted?21:15))/25),parted?0:clamp((l-62)/16)),s=k*k*(3-2*k);for(let v=0;v<3;v++)d[i+v]+=(skin[i+v]-d[i+v])*s;}
}
async function drawLayer(name,colour,mode,wide){
  const img=await load(name),c=canvas(wide||img.naturalWidth,img.naturalHeight),x=c.getContext('2d',{willReadFrequently:!!(colour||mode)});x.drawImage(img,0,0);if(!colour&&!mode?.startsWith('fade:'))return c;
  const data=x.getImageData(0,0,c.width,c.height),d=data.data,mid=MID[name.replace('-rear','-hair').replace('-own','-face')]??90;
  if(mode?.startsWith('fade:'))fade(c,d,colour,mid,mode.slice(-7),mode[5]==='!',/-p$/.test(name));
  else if(mode==='skin')paintSkin(d,colour,mid,/-face(-p)?$/.test(name));else paint(d,ramp(colour,mid,mode==='shoes'));
  x.putImageData(data,0,0);return c;
}

// ---------- putting it together ----------
const src=s=>s==='plain'?'flannel':s;
// calm: only the first expression of the close-up, for a small picture.
export async function compose(w,portrait,calm=false){
  const faces=calm?1:3,p=portrait?'-p':'',[ts,tc]=w.top,t=src(ts),[ls,lc]=w.legs,hatOwn=w.hair==='beanie',L={},plainTop=BODIES.includes(t),FA=onBody(w.face),cut=cutOf(w.hair),buzz=w.hair==='buzz',HA=fitted(w.face,w.hair),over=!!cut?.hangs,wide=over||!!cut?.wide;
  const want=[['face',`${w.face}-face`,w.skin,'skin'],['top',`${t}-${ts==='plain'?'plain':'top'}`,tc]];
  // Clipped hair lets some of the skin through.
  if(buzz)want.push(['hair',`${w.face}-hair`,mix(w.hairColor??'#2a211d',w.skin??'#96592f',.3)]);else if(w.hair!=='shaved')want.push(['hair',`${w.hair}-hair`,w.hairColor,cut?.fades&&w.skin?'fade:'+(cut.id==='cornrows'?'!':'')+w.skin:undefined]);
  if(cut?.on&&!cut.thin&&HEAD_WIDTH[w.face])want.push(['under',`${w.face}-hair`,mix(w.hairColor??'#2a211d',w.skin??'#96592f',.5)]);
  // The lengths behind the neck are their own picture, drawn before the face.
  if(wide)want.push(['rear',`${w.hair}-rear`,w.hairColor]);
  if(plainTop&&portrait)want.push(['back',`${t}-back`,tc]);
  if(!plainTop)want.push(['back',`${t}-back`,tc],['tee',`${t}-tee`,w.tee]);
  // What was painted between this artist's face and their own hair or hat, and belongs to neither.
  if(w.hair===w.face&&!cut&&!buzz&&(w.face!=='beanie'||w.hat!==undefined&&w.hat!==false&&!w.cap))want.push(['own',`${w.face}-own`,w.skin,'skin']);
  if(w.hat!==undefined&&w.hat!==false)want.push(['hat',`${w.cap??'beanie'}-hat`,w.hat]);
  if(t!=='hoodie'&&!plainTop&&w.chain!==undefined&&w.chain!==false)want.push(['chain',`${t}-chain`,w.chain]);
  if(t==='beanie')want.push(['zip','beanie-zip',null]);
  if(!portrait&&BODIES.includes(ls))want.push(['bare',`${ls}-skin`,w.skin,'skin']);
  if(!portrait)want.push(['legs',`${ls}-legs`,lc],['shoes',`${ls}-shoes`,w.shoes,'shoes'],['hands',`${t}-hands`,w.skin,'skin']);
  await Promise.all(want.map(async([k,n,c,m])=>{L[k]=await layer(n+(k==='legs'||k==='bare'||k==='shoes'||k==='hands'?'':p),c,m,calm?666:0);}));
  if(w.makeup)await makeUp(L.face,w,p);
  // The faded sides of a ready-made haircut are painted with skin in them.
  if(w.skin&&!w.hairColor&&w.hair===w.face&&w.face==='flannel'){const h=L.hair.getContext('2d'),g=h.getImageData(0,0,L.hair.width,L.hair.height);paintSkin(g.data,w.skin,MID[`${w.face}-face${p}`],false,12);h.putImageData(g,0,0);}
  const size=calm?{width:666,height:667}:portrait?PORTRAIT_SIZE:SPRITE_SIZE,out=canvas(size.width,size.height),x=out.getContext('2d'),fw=portrait?666:FW,fh=portrait?667:FH;
  // Heads are not equally wide from the front: stretch the cut to this one.
  if(!portrait&&cut?.on&&HEAD_WIDTH[w.face])for(const part of wide?['hair','rear']:['hair'])for(const [i,r]of [[0,0],[1,3]]){const k=HEAD_WIDTH[w.face][i]/HEAD_WIDTH[HA][i];if(Math.abs(k-1)<.02)continue;
    for(let c=0;c<4;c++){const h=L[part].getContext('2d'),t=canvas(fw,fh),q=ANCHORS[HA][r*4+c][0],nw=Math.round(fw*k);t.getContext('2d').drawImage(L[part],c*fw,r*fh,fw,fh,0,0,fw,fh);h.save();h.beginPath();h.rect(c*fw,r*fh,fw,fh);h.clip();h.clearRect(c*fw,r*fh,fw,fh);h.imageSmoothingEnabled=false;h.drawImage(t,0,0,fw,fh,c*fw+Math.round(q-q*k),r*fh,nw,fh);h.restore();}}
  // The clipped hair under a cut. From behind it fades out just below the cut, so no plain patch is left on the neck.
  if(L.under){if(!portrait)for(let c=0;c<4;c++){const y0=3*fh,u=L.under.getContext('2d'),m=u.getImageData(c*fw,y0,fw,fh),h=L.hair.getContext('2d').getImageData(c*fw,y0,fw,fh).data,a=ANCHORS[FA][12+c],q=ANCHORS[HA][12+c],dx=Math.round(a[0]-q[0]),dy=Math.round(a[1]-q[1]);let low=0;
      for(let i=0;i<fw;i++){let end=-1;for(let y=fh-1;y>=0;y--)if(h[(y*fw+i-dx)*4+3]>120&&i-dx>=0&&i-dx<fw){end=y+dy;break;}for(let y=0;y<fh;y++){const o=(y*fw+i)*4+3;if(end<0||y>end)m.data[o]*=end<0?0:Math.max(0,1-(y-end)/7);}}
      u.putImageData(m,c*fw,y0);}
    L.face.getContext('2d').drawImage(L.under,0,0);delete L.under;}
  const lift=L.hat&&!portrait?lifts(w.face,w.cap??'-'):[0,0,0,0],up=n=>portrait?0:lift[n>>2];
  // The knit cap was painted on a wider head. Its far half is drawn narrower, so it meets this temple, and the strands of that head below it go.
  if(portrait&&L.hat&&!w.cap&&w.face!=='beanie'){const h=L.hat.getContext('2d'),k=KNIT[w.face]??KNIT.plain,from=300,t=canvas(fw,fh);h.imageSmoothingEnabled=false;
    for(let n=0;n<faces;n++){const z=t.getContext('2d');z.clearRect(0,0,fw,fh);z.drawImage(L.hat,n*fw+from,0,fw-from,fh,0,0,fw-from,fh);h.clearRect(n*fw+from,0,fw-from,fh);h.drawImage(t,0,0,fw-from,fh,n*fw+from,0,Math.round((fw-from)*k),fh);h.clearRect(n*fw+from+100*k,KNIT.hem,fw-from-100*k,fh);}}
  // A hat takes the crown of the hair away. Short hair is drawn in to the hat's width and closes on the neck. Long hair leaves from under its edge and falls back out to its full width.
  if(L.hat&&L.hair&&!hatOwn){
    const h=L.hair.getContext('2d'),hd=L.hat.getContext('2d').getImageData(0,0,L.hat.width,L.hat.height).data,fall=portrait?170:58,tuck=portrait?8:3;
    for(let n=0;n<(portrait?faces:16);n++){const cx=portrait?n*fw:n%4*fw,cy=portrait?0:Math.floor(n/4)*fh,a=ANCHORS[HA][n],q=ANCHORS.beanie[n],dx=portrait?0:Math.round(a[0]-q[0]),dy=portrait?0:Math.round(a[1]-q[1])-up(n),top=[],hem=[];
      for(let i=0;i<fw;i++){top[i]=-1;for(let j=0;j<fh;j++)if(hd[((cy+j)*L.hat.width+cx+i)*4+3]>60){if(top[i]<0)top[i]=j;hem[i]=j;}}
      const first=top.findIndex(y=>y>=0),last=fw-1-[...top].reverse().findIndex(y=>y>=0),lo=first+dx,hi=last+dx,edge=[hem[first+tuck]+dy,hem[last-tuck]+dy];
      {
        const mid=portrait?330:Math.round(a[0]),parts=[L.hair,L.rear].filter(Boolean).map(c=>c.getContext('2d')),was=parts.map(c=>c.getImageData(cx,cy,fw,fh)),now=was.map(d=>new ImageData(new Uint8ClampedArray(d.data),fw,fh)),d=was[0].data;
        for(const [side,sign]of [[0,-1],[1,1]]){const rim=Math.max(6,(side?hi-mid:mid-lo)-tuck);
          for(let y=0;y<fh;y++){let out=0;for(let i=0;i<=(side?fw-1-mid:mid);i++)if(d[(y*fw+mid+sign*i)*4+3]>120)out=i;
            if(out<=rim&&(wide||y<=edge[side]))continue;const k=Math.max(0,Math.min(1,(y-edge[side]+tuck)/fall)),s=Math.min(1,(wide?rim+(out-rim)*k*k*(3-2*k):Math.max(rim*.6,rim-Math.max(0,y-edge[side])*.3))/out);if(s>.995)continue;
            was.forEach((m,z)=>{for(let i=1;i<=(side?fw-1-mid:mid);i++){const o=(y*fw+mid+sign*i)*4,j=Math.round(i/s),from=(y*fw+mid+sign*j)*4,in_=j<=(side?fw-1-mid:mid);for(let v=0;v<4;v++)now[z].data[o+v]=in_?m.data[from+v]:0;}});}}
        parts.forEach((c,z)=>c.putImageData(now[z],cx,cy));
      }
      for(const c of wide?[h,L.rear.getContext('2d')]:[h])for(let i=0;i<fw;i++){const j=i-dx;if(j<first||j>last){if(!wide)c.clearRect(cx+i,cy,1,fh);}else{const to=top[j]+dy+2;if(to>0)c.clearRect(cx+i,cy,1,to);}}
    }
  }
  // Short hair under a hat lies on the neck: from the side, no loose point behind it.
  if(L.hat&&L.hair&&!hatOwn&&!wide&&!portrait&&cut?.on)for(let n=4;n<12;n++){const cx=n%4*fw,cy=(n>>2)*fh,a=ANCHORS[FA][n],q=ANCHORS[HA][n],dx=Math.round(a[0]-q[0]),dy=Math.round(a[1]-q[1]),f=L.face.getContext('2d').getImageData(cx,cy,fw,fh).data,h=L.hair.getContext('2d');
    for(let y=Math.round(q[1])-34;y<fh;y++){let l=fw,r=-1;if(y+dy<0||y+dy>=fh)continue;for(let i=0;i<fw;i++)if(f[((y+dy)*fw+i)*4+3]>60){l=Math.min(l,i-dx);r=i-dx;}if(r<0){h.clearRect(cx,cy+y,fw,1);continue;}if((n>>2)===1)h.clearRect(cx+r+2,cy+y,fw-r-2,1);else h.clearRect(cx,cy+y,Math.max(0,l-1),1);}}
  // Somebody else's hair, or none of their own hat: the top of the head must not stick out above it.
  if((L.hair&&(HA!==FA||cut?.on))||w.face==='beanie'||L.hat){
    const fc=L.face.getContext('2d'),tops=[[L.hair,HA],[L.hat,'beanie']].filter(([c])=>c).map(([c,k])=>[c.getContext('2d').getImageData(0,0,c.width,c.height).data,k]);
    for(let n=0;n<(portrait?faces:16);n++){const cx=portrait?n*fw:n%4*fw,cy=portrait?0:Math.floor(n/4)*fh,a=ANCHORS[FA][n],line=portrait?190:Math.round(a[1])-44;
      const tall=[],low=[],hat=L.hat?tops.at(-1)[0]:null,row=portrait?4:n>>2;
      for(let i=0;i<fw;i++){let top=1e4,end=-1;for(const [d,k]of tops){const q=ANCHORS[k][n],dx=portrait?0:Math.round(a[0]-q[0]),dy=portrait?0:Math.round(a[1]-q[1])-(k==='beanie'&&d===hat?up(n):0),j=i-dx;if(j<0||j>=fw)continue;let y=0;for(;y<fh;y++)if(d[((cy+y)*size.width+cx+j)*4+3]>120){top=Math.min(top,y+dy+2);break;}if(y<fh){for(y=fh-1;d[((cy+y)*size.width+cx+j)*4+3]<=120;)y--;end=Math.max(end,y+dy);}}
        tall[i]=top;low[i]=end;}
      const first=tall.findIndex(y=>y<1e4),last=fw-1-[...tall].reverse().findIndex(y=>y<1e4);
      for(let i=0;i<fw;i++){let to=Math.min(tall[i],line);
        if(tall[i]===1e4&&cut?.on&&!L.hat){   // beside the cut: the bare skull must not stand up next to it
          const left=i<first,gap=left?first-i:i-last,near=tall[left?first+1:last-1];
          if(row===0||row===3){if(gap>3)continue;to=Math.min(to,line-14);}
          else if(portrait&&left){let y=0;while(y<line&&fc.getImageData(cx+i,cy+y,1,1).data[3]<=60)y++;if(y>line-18)continue;to=line;}   // the top of an ear stays round
          else if(!portrait&&(row===1)!==left)to=line;
          else{to=Math.min(portrait?240:line+20,near+Math.round(gap*(portrait?.5:.6)));}
        }
        if(to<=0)continue;const strip=fc.getImageData(cx+i,cy,1,fh).data;fc.clearRect(cx+i,cy,1,to);
        if(tall[i]===1e4&&strip[(to-1)*4+3]>120){fc.fillStyle='#1c0f0a';fc.fillRect(cx+i,cy+to,1,portrait?3:1);}}
      // Close up, no strip of scalp behind the hair, above the ear.
      if(portrait&&cut?.on&&L.hair){const h=tops[0][0],W=size.width,g=fc.getImageData(cx,0,fw,236);let base=-1;for(let y=0;y<236;y++){let l=0,f=0;while(l<fw&&h[(y*W+cx+l)*4+3]<=40)l++;while(f<fw&&g.data[(y*fw+f)*4+3]<=60)f++;if(y===195)base=f;if(y>195&&base>=0&&f<base-2)break;if(l<330&&l>f&&l-f<26&&y<232)for(let i=f;i<l+1;i++)g.data[(y*fw+i)*4+3]=0;}fc.putImageData(g,cx,0);}
      // From behind, long hair covers the ears.
      if(row===3&&over){const q=ANCHORS[HA][n],dx=Math.round(a[0]-q[0]),dy=Math.round(a[1]-q[1]),h=tops[0][0];for(let y=0;y<a[1]-6;y++){let l=1e4,r=-1;for(let j=0;j<fw;j++)if(h[((cy+y-dy)*size.width+cx+j)*4+3]>120){l=Math.min(l,j+dx);r=j+dx;}if(r<0)continue;fc.clearRect(cx,cy+y,Math.max(0,l+1),1);fc.clearRect(cx+r,cy+y,fw-r,1);}}
    }
  }
  // A line of background between the face and long hair beside it is hair in shadow.
  if(wide&&cut?.on&&L.rear){const rc=L.rear.getContext('2d'),wmax=portrait?26:5;
    for(let n=0;n<(portrait?faces:4);n++){const a=ANCHORS[FA][n],q=ANCHORS[HA][n],dx=portrait?0:Math.round(a[0]-q[0]),dy=portrait?0:Math.round(a[1]-q[1]),f=L.face.getContext('2d').getImageData(n*fw,0,fw,fh).data,h=L.hair.getContext('2d').getImageData(n*fw,0,fw,fh).data,r=rc.getImageData(n*fw,0,fw,fh),end=portrait?460:Math.round(q[1]+6);
      for(let y=4;y<end;y++){let was=0,at=-1;for(let j=0;j<fw;j++){const o=(y*fw+j)*4,fo=((y+dy)*fw+j+dx)*4,now=h[o+3]>120?2:f[fo+3]>120?1:0;if(!now)continue;
          if(was&&now!==was&&j-at>1&&j-at<=wmax){const from=((y*fw)+(now===2?Math.min(fw-1,j+3):Math.max(0,at-3)))*4;for(let g=at;g<=j;g++){const t=(y*fw+g)*4;for(let v=0;v<3;v++)r.data[t+v]=h[from+v]*.42;r.data[t+3]=255;}}
          was=now;at=j;}}
      rc.putImageData(r,n*fw,0);}
  }
  const waist=[];
  for(let n=0;n<(portrait?faces:16);n++){
    const cx=portrait?n*fw:n%4*fw,cy=portrait?0:Math.floor(n/4)*fh,A=k=>portrait?[0,0,0,0]:ANCHORS[k][n],G=A(ls),T=A(t),tx=G[2]-T[2];let ty=G[3]-T[3];const nx=T[0]+tx;waist.push([G[2],G[3]]);
    // Long in the body and high in the step: settle down into the trousers rather than out of the picture.
    if(!portrait){const hatTop=L.hat?T[1]+ty-A('beanie')[1]-up(n)+topOf(L.hat,cx,cy,fw,fh):99,hairTop=T[1]+ty-A(HA)[1]+topOf(L.hair??L.face,cx,cy,fw,fh);ty+=Math.max(0,3-Math.min(hatTop,hairTop));}
    const ny=T[1]+ty;
    const put=(k,dx=0,dy=0)=>{if(!L[k])return;x.save();x.beginPath();x.rect(cx,cy,fw,fh);x.clip();x.drawImage(L[k],cx,cy,fw,fh,cx+Math.round(dx),cy+Math.round(dy),fw,fh);x.restore();},at=k=>{const a=A(k);return [nx-a[0],ny-a[1]];};
    // From the side, the shirt goes on behind the arm, and the seat rounds out from under it.
    // The trousers carry on up under the shirt. Where the shirt is narrower or shorter than that, the part that would show beside it goes.
    if(!portrait){const lc_=L.legs.getContext('2d'),lm=raise(lc_.getImageData(cx,cy,fw,fh),Math.round(G[3]),fw),t_=L.top.getContext('2d').getImageData(cx,cy,fw,fh).data,arm=(n>>2)%3?L.hands.getContext('2d').getImageData(cx,cy,fw,fh).data:null,ox=Math.round(tx),oy=Math.round(ty),wy=Math.round(G[3]);let l=0,r=fw;const seen=[];
      for(let y=wy-24;y<wy+16;y++){let a=1e4,b=-1;if(y-oy>=0)for(let j=0;j<fw;j++)if((t_[((y-oy)*fw+j)*4+3]>60||arm?.[((y-oy)*fw+j)*4+3]>60)&&Math.abs(j-T[2])<62){a=Math.min(a,j+ox);b=j+ox;}if(b-a>30)seen.push([a,b]);const near=seen.slice(-26);if(near.length){l=Math.min(...near.map(q=>q[0]))+1;r=Math.max(...near.map(q=>q[1]))-1;}if(arm&&y<wy&&b-a>30){const last=seen.slice(-12);if((n>>2)===1)r=Math.max(...last.map(q=>q[1]))-1;else l=Math.min(...last.map(q=>q[0]))+1;}if(arm&&n%2&&y<wy&&y>=oy){let a=Math.round(T[2]),b=a;const on=j=>j>=0&&j<fw&&t_[((y-oy)*fw+j)*4+3]>60;if(on(a)){while(on(a-1))a--;while(on(b+1))b++;l=Math.max(l,a+ox+1);r=Math.min(r,b+ox-1);}}   // mid-stride the arms swing clear, so go by the shirt alone
        const o=y<wy?0:Math.round((y-wy)*(arm?.9:1.2))+1;for(let i=0;i<fw;i++)if(i<l-o||i>r+o)lm.data[(y*fw+i)*4+3]=0;else if(y>=wy&&(i===l-o||i===r+o))for(let v=0;v<3;v++)lm.data[(y*fw+i)*4+v]*=.4;}
      lc_.putImageData(lm,cx,cy);}
    put('shoes');put('bare');put('legs');put('back',tx,ty);put('rear',...at(HA));put('face',...at(FA));if(!over){put('hair',...at(HA));put('hat',at('beanie')[0],at('beanie')[1]-up(n));put('own',...at(FA));}put('tee',tx,ty);put('chain',tx,ty);put('top',tx,ty);put('zip',tx,ty);if(over){put('hair',...at(HA));put('hat',at('beanie')[0],at('beanie')[1]-up(n));}put('hands',tx,ty);
  }
  tidyEdges(x,size,fw,fh,portrait?faces:4,portrait?1:4,portrait?260:60,portrait?500:46,portrait?null:waist);
  return out;
}
// The waistband goes on up under the shirt, so a short jacket or a raised arm never shows a gap between the two.
function raise(im,wy,fw,up=4){
  const d=im.data;for(let i=0;i<fw;i++){let y=Math.max(0,wy-30);while(y<wy+12&&d[(y*fw+i)*4+3]<200)y++;if(y>=wy+12)continue;const from=Math.min(y+3,wy+12);for(let t=Math.max(0,y-up,wy-24);t<=y;t++)for(let v=0;v<4;v++)d[(t*fw+i)*4+v]=v===3?255:d[(from*fw+i)*4+v]*.82;}
  return im;
}
const atWaist=([wx,wy],seen,x0,y0,W)=>{let sx=0,sy=0;for(const q of seen){sx+=q%W-x0;sy+=Math.floor(q/W)-y0;}return Math.abs(sx/seen.length-wx)<20&&sy/seen.length>wy-8&&sy/seen.length<wy+26;};
function topOf(c,cx,cy,fw,fh){const d=c.getContext('2d').getImageData(cx,cy,fw,fh).data;for(let i=3;i<d.length;i+=4)if(d[i]>60)return Math.floor((i>>2)/fw);return fh;}
// Pieces painted for different bodies leave crumbs. In each frame: loose specks go, and pinholes between two pieces take the colour beside them.
// waist: where the trousers start in each frame. A gap in the middle there is between a short shirt and a long step, and is trousers.
function tidyEdges(x,size,fw,fh,cols,rows,crumb,pin,waist){
  const data=x.getImageData(0,0,size.width,size.height),d=data.data,W=size.width,mark=new Uint8Array(W*size.height),stack=new Int32Array(fw*fh);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x0=c*fw,y0=r*fh,x1=x0+fw,y1=y0+fh;
    for(let y=y0;y<y1;y++)for(let i=x0;i<x1;i++){const s=y*W+i;if(mark[s])continue;
      const solid=d[s*4+3]>60;let n=0,top=0,edge=false;const seen=[];stack[top++]=s;mark[s]=1;
      while(top){const q=stack[--top],qx=q%W,qy=(q-qx)/W;n++;if(n<=Math.max(crumb,pin,waist?420:0))seen.push(q);if(qx===x0||qx===x1-1||qy===y0||qy===y1-1)edge=true;
        if(qx+1<x1&&!mark[q+1]&&d[q*4+7]>60===solid){mark[q+1]=1;stack[top++]=q+1;}if(qx>x0&&!mark[q-1]&&d[q*4-1]>60===solid){mark[q-1]=1;stack[top++]=q-1;}
        if(qy+1<y1&&!mark[q+W]&&d[(q+W)*4+3]>60===solid){mark[q+W]=1;stack[top++]=q+W;}if(qy>y0&&!mark[q-W]&&d[(q-W)*4+3]>60===solid){mark[q-W]=1;stack[top++]=q-W;}}
      if(solid&&n<=crumb)for(const q of seen)d[q*4+3]=0;
      else if(!solid&&!edge&&(!waist||Math.floor(seen[0]/W)-y0<waist[r*cols+c][1]+34)&&n<=(waist&&n<=420&&atWaist(waist[r*cols+c],seen,x0,y0,W)?420:pin))for(let left=seen,pass=0;left.length&&pass<20;pass++){const next=[],put=[];for(const q of left){let R=0,G=0,B=0,k=0;for(const o of [1,-1,W,-W]){const t=(q+o)*4;if(d[t+3]>200){R+=d[t];G+=d[t+1];B+=d[t+2];k++;}}if(k)put.push([q,R/k,G/k,B/k]);else next.push(q);}for(const [q,R,G,B]of put){d[q*4]=R;d[q*4+1]=G;d[q*4+2]=B;d[q*4+3]=255;}left=next;}
    }}
  x.putImageData(data,0,0);
}
// The close-up alone, small, for a card to choose from. near: just the face, for makeup.
const busts=new Map();
export async function bust(w,near=false){
  const key=wearKey(w)+(near?'n':'');if(!busts.has(key))busts.set(key,compose(w,true,true).then(c=>{const o=canvas(200,200),x=o.getContext('2d'),[a,b,n]=near?[168,88,290]:[0,0,667];x.imageSmoothingQuality='high';x.drawImage(c,a,b,n,n,0,0,200,200);return o.toDataURL();}));
  if(busts.size>90)busts.delete(busts.keys().next().value);return busts.get(key);
}
const FEET={hoodie:372,beanie:377,flannel:371,m1:376,f1:377};
// Make what this build wears ready to draw. Safe to call as often as you like. If the art can't load, the old look stands in.
export function ready(build){
  if(!build?.wear)return Promise.resolve(lookFor(build));const key=wearKey(build.wear);
  if(DRESSED.has(key))return Promise.resolve(DRESSED.get(key));
  if(!making.has(key))making.set(key,(async()=>{try{
    const w=build.wear,[sprite,portraits]=await Promise.all([compose(w,false).then(blob),compose(w,true).then(blob)]);
    DRESSED.set(key,{id:`wear-${key}`,name:'You',sprite,portraits,feetY:FEET[w.legs[0]]});tidy(key);}catch(e){console.warn(e.message);}finally{making.delete(key);}return lookFor(build);})());
  return making.get(key);
}
// Trying things on makes a lot of pictures. The oldest go, except the ones somebody asked to keep.
export const KEEP=new Set();
function tidy(now){for(const [k,v]of DRESSED){if(DRESSED.size<=14)break;if(k===now||KEEP.has(k))continue;URL.revokeObjectURL(v.sprite);URL.revokeObjectURL(v.portraits);DRESSED.delete(k);}}

// ---------- small pictures ----------
// One garment as it is worn, for a card on the wardrobe page. box: where it is in the first frame.
const THUMB={top:[28,84,200,170],legs:[48,216,160,150],shoes:[56,318,144,64],hat:[62,10,136,98],chain:[318,420,190,160],tee:[300,440,170,227]};
const thumbs=new Map();
// Most of a worn chain sits under a collar, so its picture is drawn: links hanging in a curve, in pixels like the rest.
function chainPicture(colour){
  const out=canvas(48,48),x=out.getContext('2d'),[r,g,b]=[1,3,5].map(i=>parseInt((colour??'#c9a24a').slice(i,i+2),16)),tone=k=>`rgb(${[r,g,b].map(v=>Math.round(Math.min(255,Math.max(0,k>1?v+(255-v)*(k-1):v*k)))).join()})`;
  for(let i=0;i<=18;i++){const t=i/18,px=Math.round(9+30*t),py=Math.round(5+35*Math.sin(Math.PI*t)**.75),flat=i%2;
    x.fillStyle='#17120e';x.fillRect(px-3,py-3,6,6);x.fillStyle=tone(flat?.72:1);x.fillRect(px-2,py-2,4,4);x.fillStyle=tone(flat?1.15:1.6);x.fillRect(px-2,py-2,2,1);x.fillStyle=tone(.5);x.fillRect(px,py+1,2,1);}
  const big=canvas(192,192),q=big.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(out,0,0,192,192);return big.toDataURL();
}
export async function thumb(kind,shape,colour){
  if(kind==='chain')return chainPicture(colour);
  const key=[kind,shape,colour].join();if(thumbs.has(key))return thumbs.get(key);
  const bare=shape==='tee'||shape==='short',t=bare?'m1':src(shape),name={top:`${t}-${shape==='plain'?'plain':'top'}`,legs:`${bare?'m1':shape}-legs`,shoes:'hoodie-shoes',hat:`${!shape||shape==='-'?'beanie':shape}-hat`,chain:'beanie-chain-p',tee:'beanie-tee-p'}[kind],[bx,by,bw,bh]=kind==='hat'&&shape&&shape!=='-'?[48,770,184,112]:THUMB[kind],out=canvas(bw,bh),x=out.getContext('2d');
  const put=async(n,c,m)=>{const img=await load(n),k=canvas(bw,bh),q=k.getContext('2d',{willReadFrequently:true});q.drawImage(img,bx,by,bw,bh,0,0,bw,bh);if(c){const d=q.getImageData(0,0,bw,bh);if(m==='skin')paintSkin(d.data,c,MID[n]??90,/-face(-p)?$/.test(n));else paint(d.data,ramp(c,MID[n]??90,m==='shoes'));q.putImageData(d,0,0);}x.drawImage(k,0,0);};
  if(kind==='top'&&!bare){await put(`${t}-back`,colour);if(t!=='hoodie')await put(`${t}-tee`,null);}
  if(shape==='tee')await put('m1-hands','#96592f','skin');if(shape==='short')await put('m1-skin','#96592f','skin');
  await put(name,colour,kind);if(kind==='top'&&t==='beanie')await put('beanie-zip',null);
  const url=out.toDataURL();thumbs.set(key,url);return url;
}
