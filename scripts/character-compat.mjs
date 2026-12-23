// Draws representative combinations of heads, hair, hats, tops, trousers and shoes with the game's own renderer (artist-wear.js), in walking
// frames and close-up, measures how each fits, and saves contact sheets to docs/character-system/reference/. docs/character-system/SPRITE_VALIDATION_GUIDE.md.
// Run: node scripts/character-compat.mjs          artist-check.mjs is the wider pass or fail check, without pictures.
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright'),PORT=Number(process.env.PORT??3480),OUT='docs/character-system/reference/';mkdirSync(OUT,{recursive:true});
const server=spawn('node',['server.mjs'],{env:{...process.env,PORT},stdio:'ignore'});await new Promise(r=>setTimeout(r,700));
const base={skin:'#96592f',hairColor:'#33241d',tee:null,chain:'#d9a83a',shoes:'#e9e7e1'},F=['hoodie','beanie','flannel'],SKIN={hoodie:'#9f5530',beanie:'#8b5630',flannel:'#c4794d'};
const heads=F.flatMap(face=>['hoodie','flannel'].flatMap(hair=>[undefined,'#26262b'].map(hat=>({label:`${{hoodie:'Clean shaven H1',beanie:'Full goatee H2',flannel:'Trimmed goatee H1'}[face]} · ${hair==='hoodie'?'locs':'swept back'}${hat?' · knit cap':''}`,w:{...base,skin:SKIN[face],face,hair,...(hat?{hat}:{}),top:['plain','#3a4a63'],legs:['beanie','#2b2d33']}}))));
const clothes=['hoodie','beanie','flannel','plain'].flatMap((top,i)=>F.map((legs,j)=>({label:`${{hoodie:'Hoodie',beanie:'Zip jacket',flannel:'Checked shirt',plain:'Plain shirt'}[top]} · ${{hoodie:'cargo',beanie:'straight',flannel:'slim'}[legs]}`,w:{...base,face:F[(i+j)%3],skin:SKIN[F[(i+j)%3]],hair:j%2?'flannel':'hoodie',top:[top,['#7d1c2c','#2f5d3a','#8a5a2b','#2b4fa8'][i]],legs:[legs,['#4a4b52','#3b4d75','#a89468'][j]],shoes:['#e9e7e1','#1d1d20','#b5432e'][j]}})));
const colours=['#4a2c1c','#7d4a2a','#b0713f','#ecc19a'].flatMap((skin,i)=>['#f2efe8','#141416'].map((c,j)=>({label:`Skin ${i*2+1} of 8 · ${j?'black':'white'} on ${j?'white':'black'}`,w:{...base,face:F[i%3],skin,hair:i%2?'flannel':'hoodie',hairColor:['#201e21','#c9a45c'][j],top:['hoodie',c],legs:['flannel',j?'#f2efe8':'#141416'],shoes:c}})));
const b=await chromium.launch(),bad=[];let said=[];
try{const p=await b.newPage();p.on('pageerror',e=>bad.push(e.message));await p.goto(`http://localhost:${PORT}/`);
 for(const [name,list,title,crop]of [['compat-heads',heads,'Heads, hair and hats: four directions and close-up. The number is how far the hat hangs past the ears on each side.','head'],['compat-clothes',clothes,'Tops and trousers, with shoes: standing, stepping, sideways, from behind, and close-up.','all'],['compat-colours',colours,'The darkest and palest skin and cloth: folds must still show.','all']]){
  const r=await p.evaluate(async({list,title,crop})=>{const W=await import('./artist-wear.js'),{ANCHORS}=await import('./artist-art.js');list.forEach(x=>W.KEEP.add(x.key));
    const cols=2,frames=crop==='head'?[0,4,8,12]:[0,1,5,12],cw=crop==='head'?150:170,ch=crop==='head'?150:256,bw=frames.length*cw+ch+20,rows=Math.ceil(list.length/cols),c=document.createElement('canvas');c.width=cols*bw+20;c.height=rows*(ch+34)+46;const x=c.getContext('2d'),out=[];x.fillStyle='#262832';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font='18px sans-serif';x.fillText(title,14,26);
    for(let n=0;n<list.length;n++){const {label,w}=list[n],l=await W.ready({wear:w});if(!l.id.startsWith('wear-')){out.push({label,bad:'not drawn'});continue;}const s=new Image(),q=new Image();s.src=l.sprite;q.src=l.portraits;await Promise.all([s.decode(),q.decode()]);
      const X=14+(n%cols)*bw,Y=46+Math.floor(n/cols)*(ch+34);let note='';
      if(w.hat){ // Width of the figure at the hat's lower edge against the width just under it, seen from the front.
        const k=document.createElement('canvas');k.width=256;k.height=384;const g=k.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0);const d=g.getImageData(0,0,256,384).data,span=y=>{let a=-1,z=-1;for(let i=0;i<256;i++)if(d[(y*256+i)*4+3]>60){if(a<0)a=i;z=i;}return a<0?0:z-a+1;};
        let crown=0;while(!span(crown))crown++;const hat=Math.max(...Array.from({length:66},(_,i)=>span(crown+i))),ears=Math.max(...Array.from({length:14},(_,i)=>span(crown+70+i)));const over=Math.round((hat-ears)/2);note=` · ${over>0?'+':''}${over} px`;out.push({label,over});}
      x.fillStyle='#cfd3df';x.font='14px sans-serif';x.fillText(label+note,X,Y+14);
      frames.forEach((f,i)=>{const sx=f%4*256,sy=Math.floor(f/4)*384;if(crop==='head'){x.save();x.beginPath();x.rect(X+i*cw,Y+20,cw,ch);x.clip();x.drawImage(s,sx+53,sy+4,150,150,X+i*cw,Y+20,cw,ch);x.restore();}else x.drawImage(s,sx,sy,256,384,X+i*cw,Y+20,171,256);});
      x.drawImage(q,0,0,666,667,X+frames.length*cw,Y+20,ch,ch);}
    return {url:c.toDataURL('image/webp',.88),out};},{list,title,crop});
  writeFileSync(`${OUT}${name}.webp`,Buffer.from(r.url.split(',')[1],'base64'));bad.push(...r.out.filter(o=>o.bad).map(o=>`${o.label}: ${o.bad}`));said.push(...r.out.filter(o=>'over'in o).map(o=>`${o.label}: hat ${o.over} px past the ears each side`));}
}finally{await b.close();server.kill();}
console.log(said.join('\n'));console.log(bad.length?bad.join('\n'):`${heads.length+clothes.length+colours.length} combinations drawn`);process.exit(bad.length?1:0);
