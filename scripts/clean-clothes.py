# Takes off the clothes what was never cloth: crumbs of whoever they were painted on. Run after cut-artist.py and cut-bodies.py, from the project folder:
#   python3 scripts/clean-clothes.py           cleans assets/artist, and can run again without harm
#   python3 scripts/clean-clothes.py --check   changes nothing, and fails if there is anything to clean
# A garment is judged as it is worn, all its parts together: a thread that meets its own sleeve is an outline, one that hangs in the air is not.
import sys,re
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A=Path('assets/artist');check='--check' in sys.argv;W={};dirty={}
def art(n):
  if n not in W:W[n]=np.array(Image.open(A/f'{n}.webp').convert('RGBA'))
  return W[n]
lum=lambda a:a[...,:3].astype(float)@[.299,.587,.114]
def clear(n,cell,m,why):
  a=art(n)[cell];m=m&(a[...,3]>0);k=int((m&(a[...,3]>60)).sum())
  if k:dirty.setdefault(n,{}).setdefault(why,0);dirty[n][why]+=k
  if m.any():a[m]=0
DISC=np.ones((5,5),bool);DISC[[0,0,4,4],[0,4,0,4]]=False
PARTS={'hoodie':['back','tee','top','hands'],'beanie':['back','tee','chain','top','zip','hands'],'flannel':['back','tee','chain','top','hands'],'plain':['back','tee','chain','plain','hands'],'m1':['top','hands'],'f1':['top','hands']}
# Hair and a jaw that were cut out with the bomber jacket: frame, left, top, right, bottom.
SCRAPS={'beanie':[(4,80,112,108,128),(15,96,88,119,109)]}
# A picture that has been cleaned says so in its own notes, and isn't cleaned twice: cutting it again takes the note away.
NOTE=0x010E;done=lambda n:Image.open(A/f'{n}.webp').getexif().get(NOTE)=='cleaned'
GARMENTS={'hoodie','beanie','flannel','m1','f1'}   # the note stands on the front of each garment
only={a for a in sys.argv[1:] if a[0]!='-'}   # name some garments to do just those, several at a time
todo={g for g in GARMENTS&(only or GARMENTS) if not done(f'{g}-top')}
if not todo:print('All the clothes are clean.');sys.exit(0)
if check:print('Not cleaned yet:',', '.join(sorted(todo)));sys.exit(1)
PARTS={g:ps for g,ps in PARTS.items() if ('flannel' if g=='plain' else g) in todo};tees={'m1','f1'}
for g,parts in PARTS.items():
  own='flannel' if g=='plain' else g;names=[f'{own}-{p}' for p in parts];shirt=names[parts.index('plain' if g=='plain' else 'top')];cloth=[n for n in names if not n.endswith('-hands')]
  for f in range(16):
    cell=np.s_[f//4*384:f//4*384+384,f%4*256:f%4*256+256];Y,X=np.mgrid[:384,:256]
    def worn():return np.any([art(n)[cell][...,3]>60 for n in names],axis=0)
    for n,l,t,r,b in SCRAPS.get(g,[]):
      if n==f:
        for c in cloth:
          if c.endswith(('-top','-back')):
            z=(X>=l)&(X<r)&(Y>=t)&(Y<b)
            if f==4:q,_=nd.label(art(c)[cell][...,3]>60,np.ones((3,3)));s=np.bincount(q.ravel());s[0]=0;z&=(s<200)[q]   # the collar is beside it
            clear(c,cell,z,'scraps')
    if g in tees:
      # The shorts they were painted with, under the hem.
      a=art(shirt)[cell];on=a[...,3]>60;v=lum(a);m=np.zeros_like(on);hem=np.full(256,np.nan)
      for x in np.where(on.any(0))[0]:
        b=np.where(on[:,x])[0].max()
        if b<208 or v[b,x]<40:continue
        d=[y for y in range(max(0,b-12),b) if on[y,x] and v[y,x]<36]
        if d:hem[x]=max(d)
      xs=np.where(on[200:].any(0))[0];body=xs[[np.where(on[:,x])[0].max()>=208 for x in xs]];got=~np.isnan(hem);edge=(None,None)
      if len(body):
        # One smooth line, whatever the folds do, with an outline of its own.
        low=np.array([np.where(on[:,x])[0].max() for x in body]);line=np.interp(body,np.where(got)[0],hem[got]) if got[body].mean()>.3 else low-1.
        line=nd.gaussian_filter1d(nd.median_filter(line,17,mode='nearest'),3,mode='nearest').round().astype(int);line=np.minimum(line,int(np.percentile(low,80)))
        for x,y in zip(body,line):m[y+1:,x]=True
        edge=(body,line)
        clear(shirt,cell,m,'shorts under the hem')
      # The pale edge outside the outline.
      neck=np.median(np.where(art(shirt)[cell][118:132,:,3].max(0)>60)[0])
      for _ in range(5):
        a=art(shirt)[cell];on=a[...,3]>60;v=lum(a);rim=on&nd.binary_dilation(~worn())&(v>40);near=nd.binary_dilation(on&(v<34),np.ones((3,3)),iterations=4)
        clear(shirt,cell,rim&near&((Y>150)|(abs(X-neck)>40)),'pale edge')
      if edge[0] is not None:
        a=art(shirt)[cell]
        # Belt loops left notches in the hem: fill them with the shirt beside them.
        line=dict(zip(*edge));short=[x for x in list(line)[4:-4] if (a[line[x]-7:line[x]+1,x,3]<=60).sum()>=2 and (a[line[x]-14:line[x]-7,x,3]>60).all()];whole=[x for x in list(line)[4:-4] if (a[line[x]-10:line[x]+1,x,3]>60).all()]
        for x in short if whole else []:
          o=min(whole,key=lambda w:abs(w-x));q=a[line[x]-10:line[x]+1,x];hole=q[:,3]<=60;q[hole]=a[line[o]-10:line[o]+1,o][hole]
        for x,y in zip(*edge):
          for d,k in((0,.3),(1,.42),(2,.8)):
            q=a[y-d,x]
            if q[3]>60:
              w=q[:3]@[.299,.587,.114];q[:3]=(q[:3]*min(1,k*70/max(w,1))).astype(np.uint8)
      h=art(names[-1])[cell];p=h[...,:3].astype(int);clear(names[-1],cell,(p.min(-1)>120)&(p.max(-1)-p.min(-1)<30),'pale edge')
    if g=='hoodie':
      for _ in range(2):
        a=art(shirt)[cell];on=a[...,3]>60;v=lum(a);clear(shirt,cell,on&nd.binary_dilation(~worn())&(v>26)&nd.binary_dilation(on&(v<16),np.ones((3,3)),iterations=2),'pale edge')
      a=art(shirt)[cell];on=a[...,3]>60;thin=on&~nd.binary_opening(on,DISC)
      if f<4:clear(shirt,cell,thin&(Y>92)&(Y<150)&(abs(X-128)<34),'threads on the neck')
      z=on&~nd.binary_opening(on,np.ones((7,7)))&nd.binary_dilation(art('hoodie-hands')[cell][...,3]>60,np.ones((3,3)),iterations=4)&(Y>205);a[z,:3]=np.minimum(a[z,:3],18);dirty.setdefault(shirt,{}).setdefault('rim of the cuffs',0);dirty[shirt]['rim of the cuffs']+=int(z.sum())
    if f>11:
      # From behind, a collar or a hood starts with its edge. Anything above that is a tip of somebody else's hair.
      a=art(shirt)[cell][...,3]>60;wide=np.where(a.sum(1)>=30)[0].min();
      for c in cloth:clear(c,cell,Y<wide,'above the collar')
      if g=='hoodie':   # the top of the hood turns down at its two corners
        on=worn();y0=int(np.where(on.any(1))[0][0]);x=np.where(on[y0])[0];ends=(X<x.min()+4)|(X>x.max()-4)
        for c in cloth:
          clear(c,cell,(Y==y0)&ends,'above the collar');q=art(c)[cell];q[(Y==y0+1)&ends&(q[...,3]>60)&(X>=x.min())&(X<=x.max()),:3]=14
    # Threads below the chest, and specks anywhere.
    for _ in range(2):
      u=worn();q,_n=nd.label(u&~nd.binary_opening(u,np.ones((3,3)) if g in('m1','f1') else DISC),np.ones((3,3)));m=np.zeros_like(u)
      for i,s in enumerate(nd.find_objects(q),1):
        if s[0].start>=200 and (s[0].stop-s[0].start>=6 and (q==i).sum()>=6):m|=q==i
      for c in cloth:clear(c,cell,m,'threads')
      q,_n=nd.label(worn(),np.ones((3,3)));z=np.bincount(q.ravel());z[0]=0
      for c in cloth:clear(c,cell,((z>0)&(z<60))[q],'specks')
# ---------- pixels that went with the wrong piece ----------
# They only show once the piece is dyed: a green cuff on a white jacket, a white heel under white trousers.
def move(a,b,m,why):
  A_,B_=art(a),art(b);m=m&(A_[...,3]>60)
  if m.sum()<12:return
  to=m&(B_[...,3]<=60);B_[to]=A_[to];A_[m]=0
  for n in(a,b):dirty.setdefault(n,{})[why]=int(m.sum())
def big(m,least):q,_=nd.label(m,np.ones((3,3)));z=np.bincount(q.ravel());z[0]=0;return (z>least)[q]
if 'beanie' in todo:
 h=art('beanie-hands');c=h[...,:3].astype(int);v=lum(h);on=h[...,3]>60;skin=on&(c[...,0]-c[...,2]>34);cuff=big(nd.binary_opening(on&~skin&(v>14)&(v<95)&(c[...,1]>=c[...,0]-9),np.ones((3,3))),40)
 if cuff.any():move('beanie-hands','beanie-top',nd.binary_dilation(cuff,iterations=3)&on&~skin,'a cuff with the hand')
Y=np.mgrid[:1536,:1024][0]%384
for n,shoe in(('beanie',lambda c,v:(c[...,0]-c[...,2]>26)&(v>62)),('flannel',lambda c,v:v>135),('hoodie',lambda c,v:v>150)):
  if n not in todo:continue
  a=art(f'{n}-legs');m=big((a[...,3]>60)&shoe(a[...,:3].astype(int),lum(a))&(Y>316),12);edge=nd.binary_dilation(m,np.ones((3,3)),iterations=3)&(a[...,3]>60)&(Y>316)&((lum(a)<34)|nd.binary_dilation(m,np.ones((3,3)),iterations=2))
  if m.any():move(f'{n}-legs',f'{n}-shoes',m|edge,'a shoe with the trousers')
# Skin, shirt and zip that stayed along the edge of a jacket become part of its outline.
for p in('','-p'):
  for n,odd in((f'hoodie-top{p}',lambda c,v:(c[...,1]-c[...,2]>5)&(v>34)|(v>105)|(c[...,0]-c[...,1]<44)&(v>40)),(f'beanie-top{p}',lambda c,v:(c[...,0]-c[...,1]>12)&(v>38)|(v>138))):
    a=art(n);on=a[...,3]>60;rim=on&nd.binary_dilation(~on,np.ones((3,3)),iterations=5 if p else 4);m=rim&odd(a[...,:3].astype(int),lum(a))
    if n.startswith('hoodie') and p:m&=np.mgrid[:a.shape[0],:a.shape[1]][0]<420   # the tips of the cords are metal
    if n.startswith('hoodie') and not p:m&=Y>150
    if n.split('-')[0] in todo and m.any():
      if n.startswith('beanie'):   # pieces of the zip go back to it
        c=a[...,:3].astype(int);gold=(c[...,0]-c[...,1]>18)&(c[...,0]-c[...,2]>34)|(lum(a)>124)
        tee=art(f'beanie-tee{p}')[...,3]>60;body=big(nd.binary_opening(tee,np.ones((7,7))),50);by=nd.binary_dilation(body,np.ones((3,3)),iterations=4)
        move(f'beanie-tee{p}',f'beanie-zip{p}',tee&~nd.binary_dilation(body,np.ones((3,3)),iterations=3),'zip with the shirt')
        zip_=art(f'beanie-zip{p}');zc=zip_[...,:3].astype(int);olive=(zip_[...,3]>60)&(zc[...,0]-zc[...,1]<19)&(lum(zip_)>24)&(lum(zip_)<125);move(f'beanie-zip{p}',n,olive,'jacket with the zip')
        move(n,f'beanie-tee{p}',m&gold&by,'shirt with the jacket');move(n,f'beanie-zip{p}',m&gold,'zip with the jacket');m&=(a[...,3]>60)&~((c[...,0]-c[...,1]<19)&(lum(a)<125))   # what's left is jacket
      a[m,:3]=(a[m,:3]*(20/np.maximum(lum(a)[m],20))[:,None]).astype(np.uint8);a[m,:3]=a[m,:3].min(1,keepdims=True);dirty.setdefault(n,{})['crumbs along the edge']=int(m.sum())
# The cargo trousers kept a scrap of the hoodie at the hip.
if 'hoodie' in todo:
  a=art('hoodie-legs');c=a[...,:3].astype(int);m=(a[...,3]>60)&(c[...,0]-c[...,1]>14)&(c[...,0]-c[...,2]>8)&(Y<250);a[m,:3]=lum(a)[m][:,None].astype(np.uint8);dirty.setdefault('hoodie-legs',{})['hoodie with the trousers']=int(m.sum())
# The open shirt: its light edge was cut with the overshirt.
if 'flannel' in todo:
  for p in('','-p'):
    top,tee=art(f'flannel-top{p}'),art(f'flannel-tee{p}');shirt=tee[...,3]>60;light=(top[...,3]>60)&(lum(top)>(72 if p else 118))&nd.binary_dilation(shirt,np.ones((3,3)),iterations=14 if p else 3)
    touch,_=nd.label(light,np.ones((3,3)));near=np.unique(touch[nd.binary_dilation(shirt,np.ones((3,3)),iterations=2)&light]);m=np.isin(touch,near[near>0]);move(f'flannel-top{p}',f'flannel-tee{p}',m,'shirt with the overshirt')
    plain=art(f'flannel-plain{p}');plain[m]=0;dirty.setdefault(f'flannel-plain{p}',{})['shirt with the overshirt']=int(m.sum())
# ---------- close up ----------
# The inside of a T-shirt's collar: a ribbed edge that follows the front one, and shade below it. The sleeve that ended in the air goes on to the edge of the picture.
mids=Path('body-art.js').read_text()
for n in('m1','f1'):
  if n not in todo:continue
  back=art(f'{n}-back-p');top=art(f'{n}-top-p')
  tone=np.median(top[:,:666][top[:,:666,3]>60][:,:3],axis=0);dirty[f'{n}-back-p']={'flat collar':1}
  for e in range(3):
    b=back[:,e*666:e*666+666];on=b[...,3]>60;t=top[:,e*666:e*666+666,3]>60;xs=np.where(on.any(0))[0];ys=np.array([np.where(t[:,x])[0].min() if t[:,x].any() else 999 for x in range(666)])
    l,r=xs.min(),xs.max();R=min(range(r-6,min(660,r+40)),key=lambda x:ys[x]);yl,yr=ys[max(0,l-3)],ys[R];on2=on.copy()
    for x in xs:on2[:int(yl+(yr-yl)*(x-l)/(r-l)+14*np.sin(np.pi*(x-l)/(r-l))),x]=False
    b[on]=0;k=np.zeros(on.shape);first=np.where(on2.any(0),on2.argmax(0),0);d=np.mgrid[:667,:666][0]-first
    k=np.where(d<3,.3,np.where(d<15,.86,np.where(d<18,.34,.5+.0*d)))
    b[...,:3]=np.where(on2[...,None],np.clip(tone*k[...,None],0,255),0).astype(np.uint8);b[...,3]=on2*255
  m=re.search(rf'"{n}-top-p":(\d+)',mids)[1];mids=re.sub(rf'"{n}-back-p":\d+',f'"{n}-back-p":{m}',mids)
  for e in range(3):
    t=top[:,e*666:e*666+666];on=t[...,3]>60;g_=t.copy()
    for x in range(0,200):
      c=np.where(on[:,x])[0]
      if len(c) and c.max()<666 and c.max()>600:
        b=c.max();h=666-b;src=g_[max(0,b-8-h):b-8,x][::-1]   # mirrored from above the hem, so the folds carry on
        t[b-5:b+1,x]=g_[b-13:b-7,x][::-1];t[b+1:667,x]=src[:h]
    q=t.copy()
    if n=='f1':   # grain that turns into dirt on a white shirt
      for ch in range(3):
        z=q[...,ch].astype(float);w=nd.gaussian_filter((t[...,3]>60).astype(float),2.2);s=nd.gaussian_filter(z*(t[...,3]>60),2.2)/np.maximum(w,1e-6);soft=np.clip(1-np.abs(z-s)/16,0,1);t[...,ch]=np.where(t[...,3]>60,z+(s-z)*soft,0).astype(np.uint8)
  dirty[f'{n}-top-p']={'sleeve and grain':1}
for n,w in sorted(dirty.items()):print(n,', '.join(f'{k}: {v}' for k,v in w.items()))
note=Image.Exif();note[NOTE]='cleaned'
for n in sorted(set(dirty)|{f'{g}-top' for g in todo}):Image.fromarray(art(n)).save(A/f'{n}.webp','WEBP',quality=92,method=6,exif=note)
if todo&tees:Path('body-art.js').write_text(mids)
