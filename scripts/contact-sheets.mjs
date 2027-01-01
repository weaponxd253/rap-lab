// Every supported cut with every supported hat, on every plain head, from all four sides and close up; and the three ready-made artists as they are.
// The sheet `colors` has every top in white and red over a blue shirt, and the shaved cuts dyed on light and dark skin: crumbs of another piece only show in those.
// Each picture is checked, and compared with the sheets in docs/character-system/contact, so a change to the art or the drawing shows up.
// Run: node scripts/contact-sheets.mjs            compares, and writes nothing (about two minutes)
//      node scripts/contact-sheets.mjs --write    draws the sheets again: look at them before you keep them
//      node scripts/contact-sheets.mjs m1 f3      only these heads
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {FACES,CUTS,HAT_SHAPES,READY,hatsFor,resolveHead} from '../appearance.js';
import {HEADS} from '../head-anchors.js';
const {chromium}=createRequire(import.meta.url)('playwright'),PORT=Number(process.env.PORT??3475),DIR='docs/character-system/contact/',args=process.argv.slice(2),write=args.includes('--write'),only=args.filter(a=>a[0]!=='-');
const look=(face,hair,say,wear)=>({face,hair,shape:null,say,wear:{tee:'#2b4fa8',...wear}}),PALE='#e9e7e1',TAN='#c9b48a';
const COLORS=[...['hoodie','beanie','flannel','plain','m1','f1'].map((t,i)=>[PALE,'#a3222e'].map(c=>look(t==='f1'?'f3':'m3','waves',`${t} ${c===PALE?'white':'red'}`,{top:[t,c],legs:[['hoodie','beanie','flannel','m1','f1','hoodie'][i],c===PALE?TAN:PALE]}))),
  ...CUTS.filter(c=>c.fades).map(c=>['#f1c7a0','#4a2a1c'].map(skin=>look('m3',c.id,`${c.id} blond`,{skin,hairColor:'#c9a04e',top:['m1',null],legs:['m1',null]})))];
const heads=[...FACES.filter(f=>f.plain).map(f=>({name:f.id,rows:CUTS.map(c=>[null,...hatsFor(f.id,c.id)].map(shape=>({face:f.id,hair:c.id,shape})))})),{name:'ready-made',rows:Object.keys(READY).map(face=>{const h=resolveHead({face,shape:READY[face].hats[0]??null});return ['hoodie','beanie','flannel','plain','m1'].map(top=>({...h,top}));})},{name:'colors',rows:COLORS}].filter(h=>!only.length||only.includes(h.name));
mkdirSync(DIR,{recursive:true});
const server=spawn('node',['server.mjs'],{env:{...process.env,PORT},stdio:'ignore'});await new Promise(r=>setTimeout(r,700));
const b=await chromium.launch(),bad=[],queue=[...heads];let pictures=0,looks=0;
try{await Promise.all([0,1,2,3].map(async()=>{
  const p=await b.newPage();p.on('pageerror',e=>bad.push(e.message));await p.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));await p.goto(`http://localhost:${PORT}/blank`);
  for(let head;(head=queue.shift());){
    const file=`${DIR}${head.name}.webp`,old=!write&&existsSync(file);if(!write&&!old)bad.push(`${file} is missing: run with --write`);
    const got=await p.evaluate(async({head,HATS,HEADS,old})=>{
      const {compose,REUSE}=await import('/artist-wear.js'),{drawnSkin}=await import('/appearance.js'),S=72,L=90,TOP=16,CW=S*4+8,cols=Math.max(...head.rows.map(r=>r.length)),out=document.createElement('canvas');out.width=L+cols*CW+cols*S;out.height=TOP+head.rows.length*S;
      const x=out.getContext('2d',{willReadFrequently:true}),bad=[],cells=[];REUSE.max=24;x.fillStyle='#8fa396';x.fillRect(0,0,out.width,out.height);x.imageSmoothingQuality='high';x.font='11px sans-serif';x.fillStyle='#10181a';
      if(!['ready-made','colors'].includes(head.name))['no hat',...Object.values(HATS)].forEach((t,i)=>x.fillText(t,L+i*(CW+S)+4,12));let n=0;
      for(const [j,row]of head.rows.entries()){x.fillStyle='#10181a';x.fillText(row[0].say?.split(' ')[0]??(head.name==='ready-made'?row[0].face:row[0].hair),4,TOP+j*S+S/2+4);
        for(const [i,c]of row.entries()){const own=/^[mf]/.test(c.face)&&c.face!=='flannel'?c.face[0]+'1':'hoodie',w={face:c.face,hair:c.hair,skin:drawnSkin(c.face),hairColor:null,top:[c.top??own,null],tee:null,legs:[own,null],shoes:null,...(c.shape?{hat:null}:{}),...(c.shape&&c.shape!=='-'?{cap:c.shape}:{}),...c.wear},what=`${c.say?c.say+', ':''}${c.face}, ${c.hair}, ${c.shape?HATS[c.shape]:'no hat'}${c.top?`, ${c.top} top`:''}`;
          const [walk,near]=await Promise.all([compose(w,false),compose(w,true,true)]),X=L+i*(CW+S),Y=TOP+j*S;
          for(let r=0;r<4;r++)x.drawImage(walk,28,r*384,200,200,X+r*S,Y,S,S);x.drawImage(near,0,0,666,667,X+4*S+4,Y,S,S);cells.push({X,Y,what});n+=17;
          for(const [cv,fw,fh,rows,per]of [[walk,256,384,4,4],[near,666,667,1,1]]){const W=cv.width,d=cv.getContext('2d').getImageData(0,0,W,cv.height).data;
            for(let f=0;f<rows*per;f++){const ox=f%per*fw,oy=Math.floor(f/per)*fh,at=`${what}, ${rows>1?`${['front','left','right','back'][f>>2]} frame ${f%4+1}`:'close-up'}`,on=(a,b)=>d[((oy+b)*W+ox+a)*4+3]>60;
              // One figure, nothing loose.
              const N=fw*fh,seen=new Uint8Array(N),st=new Int32Array(N);let parts=0;for(let a=0;a<N;a++)seen[a]=d[((oy+(a/fw|0))*W+ox+a%fw)*4+3]>60?0:1;
              for(let s=0;s<N;s++){if(seen[s])continue;parts++;let t=0;st[t++]=s;seen[s]=1;while(t){const q=st[--t],a=q%fw;if(a+1<fw&&!seen[q+1]){seen[q+1]=1;st[t++]=q+1;}if(a&&!seen[q-1]){seen[q-1]=1;st[t++]=q-1;}if(q+fw<N&&!seen[q+fw]){seen[q+fw]=1;st[t++]=q+fw;}if(q>=fw&&!seen[q-fw]){seen[q-fw]=1;st[t++]=q-fw;}}}
              if(parts!==1)bad.push(`${at}: in ${parts} pieces`);
              // The whites of the eyes are marked with alpha 254, so what's covered is known. Swept hair may cross one eye without a hat, never a hat both.
              if(HEADS[c.face]&&(rows===1||f<12)){let whites=0;for(let y=0;y<fh*.5;y++)for(let a=0;a<fw;a++)if(d[((oy+y)*W+ox+a)*4+3]===254)whites++;if(whites<(rows===1?60:2))bad.push(`${at}: eyes covered (${whites})`);}
              // No straight cut edges: the outline above the shoulders never runs flat for long at the side of the head, nor straight down.
              const lim=rows===1?330:120,most=rows===1?80:26;for(const side of [0,1]){let run=0,last=-1;for(let y=0;y<lim;y++){let a=side?fw-1:0;while(a>=0&&a<fw&&!on(a,y))a+=side?-1:1;if(a<0||a>=fw){run=0;last=-1;continue;}if(last>=0&&Math.abs(a-last)>(c.shape?most+(c.shape==='flat'||c.shape==='cap'||c.shape==='field'?rows===1?60:26:0):most)&&y>(rows===1?120:40))bad.push(`${at}: a flat edge ${Math.abs(a-last)} wide at height ${y}`);run=a===last?run+1:0;if(run>(rows===1?150:48))bad.push(`${at}: a straight edge ${run} tall at height ${y}`);last=a;}}
            }}
        }}
      if(old){const i=new Image();i.src=old;await i.decode();if(i.width!==out.width||i.height!==out.height)bad.push(`${head.name}: the sheet has changed size. Look at it again with --write.`);else{const o=document.createElement('canvas');o.width=i.width;o.height=i.height;const y=o.getContext('2d',{willReadFrequently:true});y.drawImage(i,0,0);
        for(const c of cells){for(let v=0;v<5;v++){const at=[c.X+v*S+(v===4?4:0),c.Y,S,S],a=x.getImageData(...at).data,q=y.getImageData(...at).data;let far=0;for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-q[k])+Math.abs(a[k+1]-q[k+1])+Math.abs(a[k+2]-q[k+2])>110)far++;if(far>S*S*.012)bad.push(`${c.what}, ${['front','left','right','back','close-up'][v]}: looks different from the sheet (${(far/S/S*100).toFixed(1)}% of it)`);}}}}
      return {n,looks:cells.length,bad:[...new Set(bad)],url:out.toDataURL('image/webp',.72)};
    },{head,HATS:HAT_SHAPES,HEADS,old:old?`/${file}`:null}).catch(e=>({n:0,looks:0,bad:[`${head.name}: ${e.message}`]}));
    pictures+=got.n;looks+=got.looks;bad.push(...got.bad);if(write&&got.url)writeFileSync(file,Buffer.from(got.url.split(',')[1],'base64'));
  }
}));
  // Every face in every skin tone: teeth and whites stay white, the eye keeps its color, and the hands are the color of the face without blotches.
  if(!only.length){const faces=FACES.map(f=>f.id);await Promise.all([0,1,2].map(async()=>{const p=await b.newPage();p.on('pageerror',e=>bad.push(e.message));await p.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));await p.goto(`http://localhost:${PORT}/blank`);
    for(let face;(face=faces.shift());)bad.push(...await p.evaluate(async face=>{
      const {paintSkin,paintMakeup}=await import('/artist-wear.js'),{SKINS}=await import('/wardrobe.js'),{MID}=await import('/artist-art.js'),{BODY_MID}=await import('/body-art.js'),mids={...MID,...BODY_MID},bad=[],body=/^[mf]\d/.test(face)?face[0]+'1':face;
      const get=async n=>{const i=new Image();i.src=`/assets/artist/${n}.webp`;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height).data;};
      const near=await get(`${face}-face-p`),walk=await get(`${face}-face`),hands=await get(`${body}-hands`),middle=v=>v.sort((a,b)=>a-b)[v.length>>1],tone=(d,was)=>[0,1,2].map(k=>{const v=[];for(let i=0;i<d.length;i+=16)if(d[i+3]>200&&was[i]-was[i+2]>40&&was[i]>90)v.push(d[i+k]);return middle(v);});
      const masks=/^[mf]\d/.test(face)?Object.fromEntries(await Promise.all([1,2,3].map(async i=>[i,await get(`${face}-mk${i}-p`)]))):null;
      for(const skin of SKINS){const n=near.slice(),w=walk.slice(),h=hands.slice();paintSkin(n,skin,mids[`${face}-face-p`],true);paintSkin(w,skin,mids[`${face}-face`],true);paintSkin(h,skin,mids[`${body}-hands`]);
        for(const [mark,what]of [[252,'teeth'],[254,'whites of the eyes']]){let warm=0,c=0;for(let i=0;i<n.length;i+=4)if(near[i+3]===mark){warm+=n[i]-n[i+2];c++;}if(c&&warm/c>26)bad.push(`${face} in ${skin}: the ${what} took on the skin color (${(warm/c).toFixed(0)})`);}
        // Full makeup, and half a face of paint: eyes and teeth keep exactly the color they had.
        if(masks){const m=n.slice(),full=[{lips:['red','matte'],shadow:'blue',liner:'black',cheeks:'rose',light:'champagne',paint:['white','band']},{paint:['red','half']}];for(const x of full)paintMakeup(m,masks,x);let hit=0,on=0;for(let i=0;i<n.length;i+=4){const same=m[i]===n[i]&&m[i+1]===n[i+1]&&m[i+2]===n[i+2];if(!same&&near[i+3]>251&&near[i+3]<255)hit++;if(!same)on++;}if(hit||on<9000)bad.push(`${face} in ${skin}: makeup ${hit?`on ${hit} pixels of the eyes or teeth`:'is missing'}`);}
        let moved=0;for(let i=0;i<n.length;i+=4)if(near[i+3]===253&&(n[i]!==near[i]||n[i+2]!==near[i+2]))moved++;if(moved)bad.push(`${face} in ${skin}: the color of the eyes changed`);
        const a=tone(w,walk),z=tone(h,hands),far=Math.hypot(a[0]-z[0],a[1]-z[1],a[2]-z[2]);if(far>34)bad.push(`${face} in ${skin}: hands ${z} don't match the face ${a}`);
        let left=0,c=0;for(let i=0;i<h.length;i+=4)if(hands[i+3]>200&&hands[i]-hands[i+2]>40){c++;if(h[i]===hands[i]&&h[i+1]===hands[i+1]&&h[i+2]===hands[i+2])left++;}if(left>c*.02)bad.push(`${face} in ${skin}: ${left} pixels of the hands kept the old color`);}
      return bad;},face));}));}
}finally{await b.close();server.kill();}
console.log(bad.length?bad.join('\n'):`${looks} looks, ${pictures} pictures: ${write?'drawn and checked':'all as on the sheets'}`);process.exit(bad.length?1:0);
