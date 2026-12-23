// Dresses the artist (docs/fashion.md): draws the layers from scripts/cut-artist.py, in the colours they wear, into one walking
// sheet and one portrait strip in the format every character uses. Once made, lookFor(build) in looks.js hands it to every scene.
//   build.wear: {face, skin, hair, hairColor, hat, top:[shape, colour], tee, chain, legs:[shape, colour], shoes: colour}
//   face: hoodie, beanie, flannel, or a plain head m1 to m6 (male), f1 to f6 (female). hair can be 'buzz', 'shaved' or any of CUTS on a plain head.
//   top and legs m1 or f1: that body's T-shirt with bare arms, and shorts with bare legs. cap: the hat's shape, when it isn't the knit cap.
//   Shoes keep the shape that was painted with the trousers: a walking foot only meets the leg it was drawn for.
//   colours are '#rrggbb', or null for the colour the piece was painted in. hat, chain: undefined or false for none.
import {ANCHORS as CAST,MID as CAST_MID} from './artist-art.js';
import {BODY_ANCHORS,BODY_MID,HEAD_WIDTH} from './body-art.js';
import {DRESSED,wearKey,SPRITE_SIZE,PORTRAIT_SIZE,lookFor} from './looks.js';

const ANCHORS={...CAST,...BODY_ANCHORS},MID={...CAST_MID,...BODY_MID},BODIES=['m1','f1'];
// The plain heads all sit where their body's first head does, so they are placed the same way.
const onBody=face=>/^[mf][1-6]$/.test(face)?face[0]+'1':face;
// Haircuts painted on their own, and the body whose first head each was fitted to. OVER: long enough to fall outside the collar.
// THIN: scalp shows through. The others get clipped hair underneath, so no bare scalp shows at an edge.
const CUTS=Object.fromEntries([['m1','waves taper flattop afro cornrows twists wavy slick'],['f1','coils bigafro crop curls lob bob bun braids longlocs longbraids longcurls straight']].flatMap(([b,l])=>l.split(' ').map(n=>[n,b]))),OVER=new Set(['curls','lob','bob','braids','longlocs','longbraids','longcurls','straight']),THIN=new Set(['waves','taper','flattop','cornrows']);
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
function paint(d,r,mode){
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;
    // On a face, what isn't skin stays as it is: brows, beard, earrings, and the whites of the eyes, which scripts/mark-eyes.py marks with alpha 254.
    // Those lose the warmth they were painted with, or they look cream beside pale skin.
    if(mode==='skin'){if(d[i+3]===254){const v=(d[i]*.299+d[i+1]*.587+d[i+2]*.114)*1.05;for(let k=0;k<3;k++)d[i+k]=d[i+k]*.35+v*.65;continue;}if(d[i]-d[i+2]<22)continue;}
    const l=Math.round(d[i]*.299+d[i+1]*.587+d[i+2]*.114)*3;d[i]=r[l];d[i+1]=r[l+1];d[i+2]=r[l+2];}
}
const mix=(a,b,k)=>'#'+hex(a).map((v,i)=>Math.round(v*(1-k)+hex(b)[i]*k).toString(16).padStart(2,'0')).join('');
async function layer(name,colour,mode,wide=0){
  const img=await load(name),c=canvas(wide||img.naturalWidth,img.naturalHeight),x=c.getContext('2d',{willReadFrequently:!!colour});x.drawImage(img,0,0);if(!colour)return c;
  const data=x.getImageData(0,0,c.width,c.height),d=data.data,r=ramp(colour,MID[name]??90,mode==='shoes');
  paint(d,r,mode);
  x.putImageData(data,0,0);return c;
}

// ---------- putting it together ----------
const src=s=>s==='plain'?'flannel':s;
// calm: only the first expression of the close-up, for a small picture.
async function compose(w,portrait,calm=false){
  const faces=calm?1:3,p=portrait?'-p':'',[ts,tc]=w.top,t=src(ts),[ls,lc]=w.legs,hatOwn=w.hair==='beanie',L={},plainTop=BODIES.includes(t),FA=onBody(w.face),buzz=w.hair==='buzz',HA=buzz||w.hair==='shaved'?FA:CUTS[w.hair]??w.hair,over=OVER.has(w.hair),wide=over||w.hair==='bigafro';
  const want=[['face',`${w.face}-face`,w.skin,'skin'],['top',`${t}-${ts==='plain'?'plain':'top'}`,tc]];
  // Clipped hair lets some of the skin through.
  if(buzz)want.push(['hair',`${w.face}-hair`,mix(w.hairColor??'#2a211d',w.skin??'#96592f',.3)]);else if(w.hair!=='shaved')want.push(['hair',`${w.hair}-hair`,w.hairColor]);
  if(CUTS[w.hair]&&!THIN.has(w.hair)&&HEAD_WIDTH[w.face])want.push(['under',`${w.face}-hair`,mix(w.hairColor??'#2a211d',w.skin??'#96592f',.5)]);
  if(plainTop&&portrait)want.push(['back',`${t}-back`,tc]);
  if(!plainTop)want.push(['back',`${t}-back`,tc],['tee',`${t}-tee`,w.tee]);
  if(w.hat!==undefined&&w.hat!==false)want.push(['hat',`${w.cap??'beanie'}-hat`,w.hat]);
  if(t!=='hoodie'&&!plainTop&&w.chain!==undefined&&w.chain!==false)want.push(['chain',`${t}-chain`,w.chain]);
  if(t==='beanie')want.push(['zip','beanie-zip',null]);
  if(!portrait&&BODIES.includes(ls))want.push(['bare',`${ls}-skin`,w.skin,'skin']);
  if(!portrait)want.push(['legs',`${ls}-legs`,lc],['shoes',`${ls}-shoes`,w.shoes,'shoes'],['hands',`${t}-hands`,w.skin,'skin']);
  await Promise.all(want.map(async([k,n,c,m])=>{L[k]=await layer(n+(k==='legs'||k==='bare'||k==='shoes'||k==='hands'?'':p),c,m,calm?666:0);}));
  const size=calm?{width:666,height:667}:portrait?PORTRAIT_SIZE:SPRITE_SIZE,out=canvas(size.width,size.height),x=out.getContext('2d'),fw=portrait?666:FW,fh=portrait?667:FH;
  if(L.under){L.face.getContext('2d').drawImage(L.under,0,0);delete L.under;}
  // Heads are not equally wide from the front: stretch the cut to this one.
  if(!portrait&&CUTS[w.hair]&&HEAD_WIDTH[w.face])for(const [i,r]of [[0,0],[1,3]]){const k=HEAD_WIDTH[w.face][i]/HEAD_WIDTH[HA][i];if(Math.abs(k-1)<.02)continue;
    for(let c=0;c<4;c++){const h=L.hair.getContext('2d'),t=canvas(fw,fh),q=ANCHORS[HA][r*4+c][0],nw=Math.round(fw*k);t.getContext('2d').drawImage(L.hair,c*fw,r*fh,fw,fh,0,0,fw,fh);h.save();h.beginPath();h.rect(c*fw,r*fh,fw,fh);h.clip();h.clearRect(c*fw,r*fh,fw,fh);h.imageSmoothingEnabled=false;h.drawImage(t,0,0,fw,fh,c*fw+Math.round(q-q*k),r*fh,nw,fh);h.restore();}}
  // The beanie's close-up still has strands of the head it was painted on, by the far cheek.
  if(portrait&&L.hat&&!w.cap&&w.face!=='beanie'){const h=L.hat.getContext('2d');for(let n=0;n<faces;n++)for(let i=430;i<520;i++)h.clearRect(n*fw+i,Math.round(122+(i-430)*.72),1,fh);}
  // A hat flattens the hair: nothing shows above its edge.
  if(L.hat&&L.hair&&!hatOwn){
    const h=L.hair.getContext('2d'),hd=L.hat.getContext('2d').getImageData(0,0,L.hat.width,L.hat.height).data;
    for(let n=0;n<(portrait?faces:16);n++){const cx=portrait?n*fw:n%4*fw,cy=portrait?0:Math.floor(n/4)*fh,a=ANCHORS[HA][n],q=ANCHORS.beanie[n],dx=portrait?0:Math.round(a[0]-q[0]),dy=portrait?0:Math.round(a[1]-q[1]);let edge=-1;const col=[];
      for(let i=0;i<fw;i++){let y=-1;for(let j=fh-1;j>=0;j--)if(hd[((cy+j)*L.hat.width+cx+i)*4+3]>60){y=j;break;}col[i]=y;edge=Math.max(edge,y);}
      const first=col.findIndex(y=>y>=0),last=fw-1-[...col].reverse().findIndex(y=>y>=0);
      // Hair wider than the hat curves down from its edge instead of ending in a square corner.
      const hh=wide?h.getImageData(cx,cy,fw,fh).data:null,has=i=>{for(let y=0;y<fh;y++)if(hh[(y*fw+i)*4+3]>120)return true;return false;};let lo=first+dx,hi=last+dx;if(wide){while(lo>0&&has(lo-1))lo--;while(hi<fw-1&&has(hi+1))hi++;}
      const drop=j=>{const d=j<first?first-j:j-last,E=(j<first?first+dx-lo:hi-last-dx)+1;return d<=0?0:Math.round(E*1.8*(1-Math.sqrt(Math.max(0,1-(d/E)**2))));};
      for(let i=0;i<fw;i++){const j=i-dx,y=j>=first&&j<=last?col[j]:j<first?col[first]:col[last];const to=y+dy-2+(wide?drop(j):0);if(!wide&&(j<first||j>last))h.clearRect(cx+i,cy,1,fh);else if(to>0){h.clearRect(cx+i,cy,1,to);if(wide&&(j<first||j>last)){h.globalCompositeOperation='source-atop';h.fillStyle='#1a1412';h.fillRect(cx+i,cy+to,1,portrait?3:2);h.globalCompositeOperation='source-over';}}}}
  }
  // Somebody else's hair, or none of their own hat: the top of the head must not stick out above it.
  if((L.hair&&(HA!==FA||CUTS[w.hair]))||w.face==='beanie'||L.hat){
    const fc=L.face.getContext('2d'),tops=[[L.hair,HA],[L.hat,'beanie']].filter(([c])=>c).map(([c,k])=>[c.getContext('2d').getImageData(0,0,c.width,c.height).data,k]);
    for(let n=0;n<(portrait?faces:16);n++){const cx=portrait?n*fw:n%4*fw,cy=portrait?0:Math.floor(n/4)*fh,a=ANCHORS[FA][n],line=portrait?190:Math.round(a[1])-44;
      for(let i=0;i<fw;i++){let top=1e4;for(const [d,k]of tops){const q=ANCHORS[k][n],dx=portrait?0:Math.round(a[0]-q[0]),dy=portrait?0:Math.round(a[1]-q[1]),j=i-dx;if(j<0||j>=fw)continue;for(let y=0;y<fh;y++)if(d[((cy+y)*size.width+cx+j)*4+3]>120){top=Math.min(top,y+dy+2);break;}}
        if(top===1e4&&CUTS[w.hair]&&!L.hat)continue;const to=Math.min(top,line);if(to>0)fc.clearRect(cx+i,cy,1,to);}}
  }
  for(let n=0;n<(portrait?faces:16);n++){
    const cx=portrait?n*fw:n%4*fw,cy=portrait?0:Math.floor(n/4)*fh,A=k=>portrait?[0,0,0,0]:ANCHORS[k][n],G=A(ls),T=A(t),tx=G[2]-T[2];let ty=G[3]-T[3];const nx=T[0]+tx;
    // Long in the body and high in the step: settle down into the trousers rather than out of the picture.
    if(!portrait){const hatTop=L.hat?T[1]+ty-A('beanie')[1]+topOf(L.hat,cx,cy,fw,fh):99,hairTop=T[1]+ty-A(HA)[1]+topOf(L.hair??L.face,cx,cy,fw,fh);ty+=Math.max(0,3-Math.min(hatTop,hairTop));}
    const ny=T[1]+ty;
    const put=(k,dx=0,dy=0)=>{if(!L[k])return;x.save();x.beginPath();x.rect(cx,cy,fw,fh);x.clip();x.drawImage(L[k],cx,cy,fw,fh,cx+Math.round(dx),cy+Math.round(dy),fw,fh);x.restore();},at=k=>{const a=A(k);return [nx-a[0],ny-a[1]];};
    put('shoes');put('bare');put('legs');put('back',tx,ty);put('face',...at(FA));if(!over){put('hair',...at(HA));put('hat',...at('beanie'));}put('tee',tx,ty);put('chain',tx,ty);put('top',tx,ty);put('zip',tx,ty);if(over){put('hair',...at(HA));put('hat',...at('beanie'));}put('hands',tx,ty);
  }
  tidyEdges(x,size,fw,fh,portrait?faces:4,portrait?1:4,portrait?260:60,portrait?500:46);
  return out;
}
function topOf(c,cx,cy,fw,fh){const d=c.getContext('2d').getImageData(cx,cy,fw,fh).data;for(let i=3;i<d.length;i+=4)if(d[i]>60)return Math.floor((i>>2)/fw);return fh;}
// Pieces painted for different bodies leave crumbs. In each frame: loose specks go, and pinholes between two pieces take the colour beside them.
function tidyEdges(x,size,fw,fh,cols,rows,crumb,pin){
  const data=x.getImageData(0,0,size.width,size.height),d=data.data,W=size.width,mark=new Uint8Array(W*size.height),stack=new Int32Array(fw*fh);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x0=c*fw,y0=r*fh,x1=x0+fw,y1=y0+fh;
    for(let y=y0;y<y1;y++)for(let i=x0;i<x1;i++){const s=y*W+i;if(mark[s])continue;
      const solid=d[s*4+3]>60;let n=0,top=0,edge=false;const seen=[];stack[top++]=s;mark[s]=1;
      while(top){const q=stack[--top],qx=q%W,qy=(q-qx)/W;n++;if(n<=Math.max(crumb,pin))seen.push(q);if(qx===x0||qx===x1-1||qy===y0||qy===y1-1)edge=true;
        for(const [a,b]of [[1,0],[-1,0],[0,1],[0,-1]]){const u=qx+a,v=qy+b;if(u<x0||u>=x1||v<y0||v>=y1)continue;const t=v*W+u;if(!mark[t]&&(d[t*4+3]>60)===solid){mark[t]=1;stack[top++]=t;}}}
      if(solid&&n<=crumb)for(const q of seen)d[q*4+3]=0;
      else if(!solid&&!edge&&n<=pin)for(let left=seen,pass=0;left.length&&pass<20;pass++){const next=[],put=[];for(const q of left){let R=0,G=0,B=0,k=0;for(const o of [1,-1,W,-W]){const t=(q+o)*4;if(d[t+3]>200){R+=d[t];G+=d[t+1];B+=d[t+2];k++;}}if(k)put.push([q,R/k,G/k,B/k]);else next.push(q);}for(const [q,R,G,B]of put){d[q*4]=R;d[q*4+1]=G;d[q*4+2]=B;d[q*4+3]=255;}left=next;}
    }}
  x.putImageData(data,0,0);
}
// The close-up alone, small, for a card to choose from.
const busts=new Map();
export async function bust(w){
  const key=wearKey(w);if(!busts.has(key))busts.set(key,compose(w,true,true).then(c=>{const o=canvas(200,200),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,666,667,0,0,200,200);return o.toDataURL();}));
  if(busts.size>60)busts.delete(busts.keys().next().value);return busts.get(key);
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
  const put=async(n,c,m)=>{const img=await load(n),k=canvas(bw,bh),q=k.getContext('2d',{willReadFrequently:true});q.drawImage(img,bx,by,bw,bh,0,0,bw,bh);if(c){const d=q.getImageData(0,0,bw,bh);paint(d.data,ramp(c,MID[n]??90,m==='shoes'));q.putImageData(d,0,0);}x.drawImage(k,0,0);};
  if(kind==='top'&&!bare){await put(`${t}-back`,colour);if(t!=='hoodie')await put(`${t}-tee`,null);}
  if(shape==='tee')await put('m1-hands','#96592f','skin');if(shape==='short')await put('m1-skin','#96592f','skin');
  await put(name,colour,kind);if(kind==='top'&&t==='beanie')await put('beanie-zip',null);
  const url=out.toDataURL();thumbs.set(key,url);return url;
}
