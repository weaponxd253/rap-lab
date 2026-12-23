// Dresses the artist in every pairing of face, hair, hat, top and trousers, and checks all sixteen walking frames and three portraits
// of each: one whole figure (nothing floating, no head off its neck), feet on the floor, nothing cut off. Run: node scripts/artist-check.mjs
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
const {chromium}=createRequire(import.meta.url)('playwright'),PORT=Number(process.env.PORT??3470);
const server=spawn('node',['server.mjs'],{env:{...process.env,PORT},stdio:'ignore'});await new Promise(r=>setTimeout(r,600));
const sets=[];for(const face of ['hoodie','beanie','flannel'])for(const hair of ['hoodie','flannel'])for(const hat of [false,'#7d1c2c'])for(const top of ['hoodie','beanie','flannel','plain'])sets.push({face,hair,hat});
let n=0;for(const s of sets){const top=['hoodie','beanie','flannel','plain'][n%4],legs=['hoodie','beanie','flannel'][(n+(n>>2))%3];n++;Object.assign(s,{skin:'#96592f',hairColor:null,top:[top,'#2b4fa8'],tee:null,chain:'#d9a83a',legs:[legs,'#4a4b52'],shoes:'#e9e7e1'});if(s.hat===false)delete s.hat;}
// The plain heads: every cut, hat, top and trousers on both bodies.
const HATS=[undefined,null,'cap','flat','bucket','field'];let m=0;for(let i=0;i<12;i++)for(const cap of HATS){const face='mf'[i>>1&1?1:0]+(1+(i>>2)*2+(i&1)),hair=['buzz','shaved','hoodie','flannel'][(i+HATS.indexOf(cap))%4],own=face[0]+'1',tops=[own,'hoodie','beanie','flannel','plain'],legs=[own,'hoodie','beanie','flannel'];sets.push({face,hair,skin:'#b0713f',hairColor:null,...(cap===undefined?{}:{hat:'#7d1c2c'}),...(cap?{cap}:{}),top:[tops[m%5],'#e9e7e1'],tee:null,chain:'#d9a83a',legs:[legs[(m+Math.floor(m/5))%4],null],shoes:null});m++;}
for(const face of ['hoodie','beanie','flannel'])for(const cap of ['cap','flat','bucket','field'])sets.push({face,hair:'flannel',skin:'#96592f',hairColor:null,hat:null,cap,top:['m1',null],tee:null,legs:['m1',null],shoes:null});
// The painted haircuts, on both bodies, without a hat and with each kind in turn.
'waves taper flattop afro cornrows twists wavy slick coils bigafro crop curls lob bob bun braids longlocs longbraids longcurls straight'.split(' ').forEach((hair,i)=>['m','f'].forEach((s,j)=>[0,1].forEach(on=>sets.push({face:s+(1+(i+j*3)%6),hair,skin:'#b0713f',hairColor:on?'#c9a45c':null,...(on?{hat:null}:{}),...(on&&(i+j)%5?{cap:HATS[1+(i+j)%5]}:{}),top:[[s+'1','hoodie','beanie','flannel','plain'][(i+on+j)%5],null],tee:null,legs:[s+'1',null],shoes:null}))));
const b=await chromium.launch(),bad=[];
try{await Promise.all([0,1,2,3].map(async k=>{
  const p=await b.newPage();p.on('pageerror',e=>bad.push(e.message));await p.goto(`http://localhost:${PORT}/`);
  bad.push(...await p.evaluate(async list=>{
    const W=await import('./artist-wear.js'),out=[];
    for(const w of list){const l=await W.ready({wear:w});if(!l.id.startsWith('wear-')){out.push('not drawn: '+JSON.stringify(w));continue;}
      for(const [url,fw,fh,cols,rows]of [[l.sprite,256,384,4,4],[l.portraits,666,667,3,1]]){const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=fw;c.height=fh;const x=c.getContext('2d',{willReadFrequently:true});
        for(let f=0;f<cols*rows;f++){x.clearRect(0,0,fw,fh);x.drawImage(img,-(f%cols)*fw,-Math.floor(f/cols)*fh);const d=x.getImageData(0,0,fw,fh).data,seen=new Uint8Array(fw*fh),st=[];const sizes=[];let low=0,high=fh,left=0,right=0;
          for(let s=0;s<fw*fh;s++){if(seen[s]||d[s*4+3]<61)continue;let m=0;st.push(s);seen[s]=1;while(st.length){const q=st.pop(),i=q%fw,j=(q-i)/fw;m++;low=Math.max(low,j);high=Math.min(high,j);if(i===0)left++;if(i===fw-1)right++;for(const [a,z]of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+z;if(u<0||v<0||u>=fw||v>=fh)continue;const t=v*fw+u;if(!seen[t]&&d[t*4+3]>60){seen[t]=1;st.push(t);}}}sizes.push(m);}
          const what=`${w.face}/${w.hair}/${w.hat!==undefined?w.cap??'knit':'no hat'}/${w.top[0]}/${w.legs[0]} ${rows>1?'frame':'portrait'} ${f}`;
          if(sizes.length!==1)out.push(`${what}: in ${sizes.length} pieces (${sizes.sort((a,b)=>b-a).join(', ')})`);
          if(rows>1&&(low<340||low>382))out.push(`${what}: feet at ${low}`);if(high<1)out.push(`${what}: touches the top`);if(rows>1&&left+right>3)out.push(`${what}: cut off at the side`);}}}
    return out;},sets.filter((_,i)=>i%4===k)));
}));}finally{await b.close();server.kill();}
console.log(bad.length?bad.join('\n'):`${sets.length} outfits, ${sets.length*19} pictures: all whole`);process.exit(bad.length?1:0);
