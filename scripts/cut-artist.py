# Cuts the three walking artists (assets/looks) into layers that can be swapped and coloured: face, hair, hat, top, shirt,
# chain, hands, trousers and shoes, in all sixteen walking frames and three portraits (docs/fashion.md).
# Writes assets/artist/*.webp and artist-art.js (where the pieces meet, and how light each one is).
# Run: python3 scripts/cut-artist.py   (needs Pillow, numpy, scipy and scikit-image)
import json,numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
from skimage.color import rgb2lab,lab2rgb
from skimage.segmentation import watershed
OUT=Path('assets/artist');OUT.mkdir(parents=True,exist_ok=True)
N=dict(head=1,top=2,inner=3,hands=4,legs=5,shoes=6,hat=7,hair=8,trim=9)
CFG={'hoodie':dict(neck=99,hem=(214,246),shoe=338),'beanie':dict(neck=122,hem=(222,252),shoe=345),'flannel':dict(neck=100,hem=(222,250),shoe=340)}
def seam(dark,y0,y1,x0,x1):
    sub=dark[y0:y1,x0:x1].astype(float);h,w=sub.shape;c=sub.copy()
    for x in range(1,w):
        p=np.pad(c[:,x-1],2,constant_values=1e9);c[:,x]+=np.min([p[2:-2],p[1:-3]+1,p[3:-1]+1,p[:-4]+3,p[4:]+3],0)
    y=int(np.argmin(c[:,-1]));out=[y]
    for x in range(w-1,0,-1):
        best=min((c[k,x-1]+[0,1,3][abs(k-y)],k) for k in range(max(0,y-2),min(h,y+3)));y=best[1];out.append(y)
    return np.array(out[::-1])+y0
def frame(look,rgb,al,row,col):
    c=CFG[look];h,w=al.shape;lab=rgb2lab(rgb);L,a,b=lab[...,0],lab[...,1],lab[...,2];ch=np.hypot(a,b);on=al>100;Y,X=np.mgrid[:h,:w]
    out=np.zeros((h,w),int);skin=on&(a>9)&(b>13)&(L>22)&(b<45)
    if look=='hoodie':skin&=(b>a*.62)&(L>24)
    ys,xs=np.where(on&(Y>c['hem'][0]-60)&(Y<c['hem'][1]));mid=on[c['hem'][1]+6]
    if row in(0,3):mid=on[c['hem'][1]+58]
    lx=np.where(mid)[0];x0,x1=max(0,lx.min()-4),min(w,lx.max()+5)
    cost=np.where(on,np.clip(L-8,0,60),25)
    if look!='flannel':
        t=(a>14)&(b<a*.62)&(L>10) if look=='hoodie' else (b>5.5)&(a<7)&(L>7)&(b>a+2)
        t&=on&(Y<275)
    m=np.zeros((h,w),int);solid=on&(L>20)
    if look=='flannel':
        hs=seam(cost,*c['hem'],x0,x1);hem=np.full(w,232);hem[x0:x1]=hs;hem[:x0]=hs[0];hem[x1:]=hs[-1]
        up=(Y<hem[None,:]-1)&(Y>c['neck'])&~skin;t=up&(ch<13)&(L<62)
        low=(Y>hem[None,:]+1)&~skin
    else:low=(Y>c['hem'][0])&~skin&~nd.binary_dilation(t,iterations=1)
    m[t&solid]=N['top']
    white=on&(L>70)&(ch<24)&(Y>c['neck']+8)&(Y<c['hem'][1])
    if look=='hoodie':white&=(Y<142)&(L>62)
    m[white]=N['inner']
    if look=='beanie':m[on&(b>30)&(a<19)&(b>a*1.9)&(L>42)&(Y>c['neck']+4)&(Y<c['hem'][1]+4)&~white&nd.binary_dilation(t,iterations=5)]=N['trim']
    if look!='hoodie':
        chain=on&(L>28)&(L<72)&(Y>c['neck']+8)&(Y<c['neck']+48)&nd.binary_dilation(white,iterations=2)&nd.binary_closing(white,iterations=5)&~white;m[chain]=N['trim']
    hy=c['neck']+(24 if row!=3 else 4)
    m[skin&(Y<hy)]=N['head'];q,n=nd.label(skin&(Y>=max(hy+12,170))&(b<32 if look=='beanie' else True));sz=np.bincount(q.ravel());sz[0]=0;m[(sz>90)[q]]=N['hands']
    low&=(Y>c['hem'][1]+44)|((X>=x0+2)&(X<x1-2))
    m[low&on&(L>9)&(L<62)&(ch<16)&(Y<c['shoe']-34)]=N['legs']
    br=on&(L>58)&(Y>300)&~skin
    if look=='beanie':br|=on&(Y>300)&(b>9)&(L>42)
    q,n=nd.label(br);sz=np.bincount(q.ravel());sz[0]=0
    for i,bx in enumerate(nd.find_objects(q)):
        if sz[i+1]<50 or bx[1].stop-bx[1].start<12:sz[i+1]=0
    br=sz[q]>0;m[br]=N['shoes'];m[on&(Y>c['shoe']+20)&(Y>362)]=N['shoes']
    if look=='beanie':
        hat=on&(ch<9)&(Y<(84 if row in(0,3) else 88));m[hat&(L>16)]=N['hat'];m[on&(ch<9)&(L>10)&(Y<c['neck']-8)&(Y>98)&~skin&(m==0)]=N['hair']
    else:m[on&(Y<(74 if row!=3 else 90))&(L<45)&(ch<20)&~((L>30)&skin)]=N['hair']
    # face features stay with the face
    if row!=3:
        face=nd.binary_fill_holes(nd.binary_closing((m==1),iterations=5))&on;face&=(Y>62 if look!='beanie' else Y>76);m[face&((m==0)|(m==8)&(Y>60))]=1
        g=on&(m==0)&(Y>c['neck']-22)&(Y<c['neck']+6)&(ch<14)&nd.binary_dilation(m==1,iterations=4);m[g]=1
    lab_=watershed(-L+nd.gaussian_filter(L,1)*0,m,mask=on,connectivity=2,compactness=0)
    # specks take the class around them; nothing above the hem's class hangs into the legs
    for k in range(1,10):
        q,n=nd.label(lab_==k,np.ones((3,3)));sz=np.bincount(q.ravel());sz[0]=99;lim=6 if k in(3,9) else 30
        lab_[(sz<lim)[q]]=-1
    bad=lab_==-1
    if bad.any():
        i=nd.distance_transform_edt(bad|(lab_==0),return_distances=False,return_indices=True);lab_[bad]=lab_[tuple(i)][bad]
    if look=='flannel':lab_[(lab_==2)&(Y>262)]=5
    else:lab_[(lab_==2)&(Y>270)]=5
    # hands are whole: gold flecks inside one are light on skin
    hh=nd.binary_fill_holes(nd.binary_closing(lab_==4,iterations=3));lab_[hh&(lab_==9)]=4
    return lab_
def port(look,e):
    im=np.array(Image.open(f'assets/looks/{look}/portraits.webp').convert('RGBA'))[:,e*666:e*666+666];al=im[...,3];lab=rgb2lab(im[...,:3]);L,a,b=lab[...,0],lab[...,1],lab[...,2];ch=np.hypot(a,b);on=al>100;h,w=al.shape;Y,X=np.mgrid[:h,:w];m=np.zeros((h,w),int)
    skin=on&(a>9)&(b>13)&(L>24)
    if look=='hoodie':skin&=b>a*.66
    if look=='beanie':skin&=(b<a*2.4)
    neckY={'hoodie':330,'beanie':350,'flannel':320}[look]
    if look=='hoodie':t=on&(a>14)&(b<a*.6)&(L>8)&(Y>300)
    elif look=='beanie':t=on&(b>6)&(a<8)&(b>a+3)&(L>8)&(Y>300)&~((L>50)&(X>300)&(X<470)&(Y>440))
    else:t=on&(ch<14)&(L>14)&(L<66)&(Y>330)&~((X>330)&(X<440)&(Y<370))
    m[t&(L>13)]=2
    white=on&(L>(50 if look=='beanie' else 66))&(ch<26)&(Y>380)&((X>295)&(X<480) if look=='beanie' else True);q,n=nd.label(white);sz=np.bincount(q.ravel());sz[0]=0;m[(sz>300)[q]&white]=3
    q,n=nd.label(skin);sz=np.bincount(q.ravel());sz[0]=0;m[(sz>400)[q]]=1
    if look!='hoodie':
        g=on&(b>28)&(a<20)&(L>36)&(Y>400) if look=='beanie' else on&(L>28)&(L<64)&(ch<14)&(Y>400)&nd.binary_closing(m==3,iterations=12)&(m!=3)
        m[g&nd.binary_dilation(m==3,iterations=8)]=9
    if look=='beanie':
        m[on&(ch<11)&(L>11)&(Y<{0:200}.get(0)-0)&(Y<205)&~skin]=7
        m[on&(ch<11)&(Y>215)&(Y<330)&(X<270)&(L>6)&~skin]=8
    else:m[on&(L<42)&(ch<17)&(Y<(175 if look=='hoodie' else 130))&(m!=1)]=8
    face=nd.binary_fill_holes(nd.binary_closing(m==1,iterations=20 if look=='beanie' else 12))&on;m[face&(m==0)]=1
    if look!='hoodie':m[face&(m==2)&(Y<395)]=1
    if look=='beanie':m[on&(X>300)&(X<450)&(Y>250)&(Y<378)]=1
    if look=='beanie':m[face&(m==7)&(Y>175)]=1
    if look!='beanie':m[on&(m==0)&(ch<17)&(L<34)&(X<250)&(Y<300)]=8
    r=watershed(-L,m,mask=on,connectivity=2)
    for k in range(1,10):
        q,n=nd.label(r==k,np.ones((3,3)));sz=np.bincount(q.ravel());sz[0]=1e6;r[(sz<(20 if k==9 else 150))[q]]=-1
    if look=='beanie':r[(r==2)&(X>300)&(X<440)&(Y<380)]=1
    bad=r==-1;i=nd.distance_transform_edt(bad|(r==0),return_distances=False,return_indices=True);r[bad]=r[tuple(i)][bad]
    return im,r

CHIN={'hoodie':(101,96,96,97),'beanie':(130,122,122,113),'flannel':(103,101,101,97)}
SRC={l:np.array(Image.open(f'assets/looks/{l}/sprite.webp').convert('RGBA')) for l in CFG};CELL={}
for l in CFG:
  for r in range(4):
    for k in range(4):
      i=SRC[l][r*384:r*384+384,k*256:k*256+256].copy();m=frame(l,i[...,:3],i[...,3],r,k)
      if l=='hoodie':   # bits of white left behind the hands when the art was cut out
        L=rgb2lab(i[...,:3]);Y=np.mgrid[:384,:256][0];w=(L[...,0]>58)&(np.hypot(L[...,1],L[...,2])<14)&(Y>170)&(m!=6);w=nd.binary_dilation(w,iterations=1)&(m!=6)&(L[...,0]>40)&(np.hypot(L[...,1],L[...,2])<16)&(Y>170)&(m!=5)|w;m[w]=0
      # Nothing on the face is cloth, and a hand is skin wherever it hangs.
      Y,X=np.mgrid[:384,:256];face=nd.binary_fill_holes(nd.binary_closing(m==1,iterations=5));m[face&np.isin(m,[2,3,9])&(Y<CHIN[l][r]-8)]=1
      L=rgb2lab(i[...,:3]);sk=(m==2)&(L[...,1]>9)&(L[...,2]>11)&(L[...,0]>22)&(Y>185)&((L[...,2]>L[...,1]*.55) if l=='hoodie' else False)
      q,n=nd.label(nd.binary_closing(sk,iterations=2));z=np.bincount(q.ravel());z[0]=0;m[nd.binary_dilation((z>70)[q],iterations=2)&(m==2)]=4
      # Brows are part of the face, not the haircut. Crumbs of hood by the neck aren't cloth, and crumbs of shirt behind it aren't skin.
      L=rgb2lab(i[...,:3]);q,n=nd.label(m==8,np.ones((3,3)));z=np.bincount(q.ravel());z[0]=0
      if n:m[(m==8)&(z<z.max()*.25)[q]]=1
      c0=CHIN[l][r]
      if l=='hoodie':m[(m==8)&(Y>c0-52)&{0:np.abs(X-126)<25,1:X<108,2:X>146,3:X<0}[r]]=1
      if r==3:m[(m==8)&(Y>c0-34)&~nd.binary_opening(m==8,iterations=4)]=1
      hi=(m==2)&(Y<c0+8);m[hi&~nd.binary_opening(m==2,iterations=4)]=0
      m[(m==1)&(Y>c0-24)&(L[...,0]>58)&(np.hypot(L[...,1],L[...,2])<15)]=0
      low=(m==1)&(Y>c0-10);m[low&~nd.binary_opening(m==1,iterations=3)]=0
      CELL[l,r,k]=(i,m)
def anchors(l,r,k):
  i,m=CELL[l,r,k];m0=CELL[l,r,0][1];tp=lambda q:np.where(np.isin(q,[7,8]).any(1))[0].min();cy=CHIN[l][r]+tp(m)-tp(m0)
  if r in(0,3):nx=np.median(np.where(m[cy-4:cy+5]==1)[1])
  else:hx=np.where(np.isin(m[:cy],[1,7,8]))[1];nx=(hx.min()+hx.max())/2
  legs=m==5;tops=[np.where(np.isin(m[:,x],[2,3,9]))[0].max() for x in range(256) if legs[:,x].sum()>40 and np.isin(m[:,x],[2,3,9]).any()]
  wy=int(np.median(tops));x=np.where((legs|(m==4))[wy+3:wy+12].any(0)&legs[wy+3:wy+30].any(0))[0];return float(nx),int(cy),float((x.min()+x.max())/2),wy
def inpaint(i,have,want):
  j=nd.distance_transform_edt(~have,return_distances=False,return_indices=True);o=i.copy();q=want&~have;o[q]=i[tuple(j)][q];o[q,3]=255;o[~want]=0;return o
LIGHT=lambda i:rgb2lab(i[...,:3])[...,0]
def skull(m,have,cy,l,big=1):
  """The head under the hair, so another cut can sit on it."""
  hair=np.isin(m,[7,8]);Y=np.mgrid[:m.shape[0],:m.shape[1]][0];s=hair&nd.binary_erosion(hair|have,iterations=6*big)
  if l=='beanie':s&=nd.binary_erosion(hair|have,iterations=13*big)
  return s&(Y>cy-86*big)
def head(i,m,cy,l,nape,r,nx):
  have=m==1;L=LIGHT(i);Y,X=np.mgrid[:m.shape[0],:m.shape[1]];want=have.copy()
  # Down into the collar: the neck carries on below where the old top covered it.
  low=np.array([np.where(have[:,x])[0].max() if have[:,x].any() else -1 for x in range(m.shape[1])]);b=np.percentile(low[low>0],96);cols=low>=b-7
  if r==1:cols&=np.arange(m.shape[1])>nx-9
  if r==2:cols&=np.arange(m.shape[1])<nx+9
  if r==3:cols[:]=False
  low=np.minimum(low,cy+6)
  for x in np.where(cols)[0]:want[low[x]:min(m.shape[0],low[x]+nape),x]=True
  sk=skull(m,have,cy,l);want|=(m==7)&nd.binary_dilation(have,iterations=4)&((np.abs(X-nx)<25)|(r in(1,2)))
  if l=='beanie' and r in(0,3):   # ears cut flat by the hat: round them off
    d=np.abs(X-nx);want&=(d<25)|(((d-26)/14)**2+((Y-cy+41)/17)**2<1)
  if r==3:h=np.where(np.isin(m,[7,8]))[1];nx=(h.min()+h.max())/2;have&=Y<cy-6;want&=(Y<cy-6)|sk
  # The neck itself, wide enough to meet any collar, and the back of the head between the ears.
  side={0:np.abs(X-nx)<14,3:np.abs(X-nx)<17,1:(X>nx-7)&(X<nx+17),2:(X<nx+7)&(X>nx-17)}[r];want|=side&(Y>cy-(3 if r==0 else 14))&(Y<cy+nape-1)
  if r==3:
    for y in range(cy-62,cy+2):
      x=np.where(have[y])[0]
      if len(x) and x.max()-x.min()>34:want[y,x.min():x.max()]=True
  have=have&~nd.binary_dilation(m==7,iterations=3);good=nd.binary_erosion(have,iterations=2)&(L>30)
  o=inpaint(i,have,want);q=inpaint(i,good,want|sk);o[sk&~want]=q[sk&~want];edge=(want&~have);o[edge]=q[edge];o[edge,:3]=(o[edge,:3]*.82).astype(np.uint8);scar=have&(L<34)&(Y>cy+(7 if r==0 else 0))&nd.binary_erosion(want,iterations=3);o[scar]=q[scar];o[scar,:3]=(o[scar,:3]*.9).astype(np.uint8);return o
def legs(i,m,a,r,k):
  H,W=m.shape;Y,X=np.mgrid[:H,:W];wy=a[3];have=m==5;xs=np.where((have|(m==4))[wy+50] if r in(1,2) and k%2==0 else have[wy+(50 if r in(0,3) else 6)])[0];xa,xb=xs.min(),xs.max()
  if r in(0,3) or k%2==0:have&=(Y>wy+52)|((X>=xa-2)&(X<=xb+2))
  want=have|((Y>wy-14)&(Y<=wy+(50 if k%2==0 else 6))&(X>=xa+1)&(X<=xb-1)&~np.isin(m,[6]))
  if k%2:want|=nd.binary_closing(have,iterations=9)&(m!=0)&(m!=6)&(Y>wy)
  return inpaint(i,(nd.binary_erosion(have,iterations=2)|(have&(Y>wy+16)))&~nd.binary_dilation(m==4,iterations=6),want)
def back(i,m,cy):
  """The far side of the collar, behind the neck."""
  t=np.isin(m,[2,3,9]);Y=np.mgrid[:m.shape[0],:m.shape[1]][0];big=m.shape[0]>400;want=nd.binary_closing(np.pad(t,60),iterations=55 if big else 16)[60:-60,60:-60]&((m==1)|t)&(Y<cy+(95 if big else 34));o=inpaint(i,(m==2)&(LIGHT(i)<24)&(LIGHT(i)>6),want);return o
def chain(m,big=1):
  t=m==9;Y=np.mgrid[:m.shape[0],:m.shape[1]][0];q,n=nd.label(nd.binary_dilation(t,iterations=1));near=nd.binary_dilation(m==3,iterations=2*big)
  far=nd.distance_transform_edt(m!=2);return t&near&(far>2.5*big)
def only(i,m,k):o=i.copy();o[~(m if k is None else np.isin(m,k))]=0;return o
def plain(i,m):
  """The checked shirt without the checks."""
  o=i.copy();q=m==2;L=rgb2lab(i[...,:3]);l=L[...,0];big=m.shape[0]>400;s=18 if big else 6
  line=((nd.grey_closing(l,11 if big else 5)-l)>(5 if big else 6))|(nd.distance_transform_edt(q)<(6 if big else 3))   # seams and outlines, not dark squares
  line&=q;g,cnt=nd.label(line,np.ones((3,3)));z=np.bincount(g.ravel());z[0]=0;line=(z>(420 if big else 26))[g]   # what's left of the checks is short; a seam is long
  ok=(q&~line&(l>np.percentile(l[q],12))).astype(float);low=nd.gaussian_filter(l*ok,s)/np.maximum(nd.gaussian_filter(ok,s),1e-3);mean=l[ok>0].mean();low=mean+(low-mean)*.3;n=np.where(line&(l<low),low*.35+l*.45,low+5);n=nd.gaussian_filter(n,.6);n=np.clip(n,0,100)
  o[q]=np.dstack([np.clip(lab2rgb(np.dstack([n,L[...,1]*.3,L[...,2]*.3]))*255,0,255),i[...,3]]).astype(np.uint8)[q];return only(o,q,None)
def shoe(i,m):
  o=only(i,m,[6]);inner=nd.binary_erosion(m==6,iterations=4);f=np.dstack([nd.median_filter(i[...,c],11) for c in range(3)]);o[inner,:3]=f[inner];return o   # no marks on the side
def whole(a):
  q,n=nd.label(a[...,3]>40);z=np.bincount(q.ravel());z[0]=0;a[(z<60)[q]]=0;return a
META={'anchors':{},'mid':{}}
def light(a):
  q=a[...,3]>0;c=a[...,:3][q].astype(float);return int(round(float(np.percentile(c@[.299,.587,.114],60)))) if len(c) else 0
def save(name,a,q=88):META['mid'][name]=light(a);Image.fromarray(a).save(OUT/f'{name}.webp','WEBP',quality=q,method=6)
def one(l):
  META['anchors'][l]=[[round(v,1) for v in anchors(l,r,k)] for r in range(4) for k in range(4)];sheets={}
  def put(n,r,k,a):sheets.setdefault(n,np.zeros((1536,1024,4),np.uint8))[r*384:r*384+384,k*256:k*256+256]=a
  for r in range(4):
    for k in range(4):
      i,m=CELL[l,r,k];a=anchors(l,r,k);c=chain(m)
      put('face',r,k,head(i,m,a[1],l,16,r,a[0]));put('legs',r,k,legs(i,m,a,r,k));put('shoes',r,k,shoe(i,m) if l=='beanie' else only(i,m,[6]));put('back',r,k,back(i,m,a[1]));put('top',r,k,whole(only(i,m,[2])));put('hands',r,k,only(i,m,[4]))
      put('tee',r,k,inpaint(i,m==3,(m==3)|c) if (m==3).any() else np.zeros_like(i));put('hair',r,k,only(i,m,[8]));put('chain',r,k,only(i,c,None));put('zip',r,k,only(i,(m==9)&~c,None))
      if l=='beanie':put('hat',r,k,only(i,m,[7]))
      if l=='flannel':put('plain',r,k,whole(plain(i,m)))
  if l=='beanie':
    for k in range(4):
      i,m=CELL['flannel',3,k];a=anchors('flannel',3,k);b=anchors(l,3,k);h=head(i,m,a[1],'flannel',16,3,a[0]);h[...,:3]=(h[...,:3]*.64).astype(np.uint8)
      put('face',3,k,np.roll(h,(b[1]-a[1],round(b[0]-a[0])),(0,1)))
  for n,a in sheets.items():
    if a[...,3].any():save(f'{l}-{n}',a)
  sheets={}
  for e in range(3):
    i,m=port(l,e);c=chain(m,3);x=e*666
    if l=='flannel':t=nd.binary_closing(m==3,iterations=26)&np.isin(m,[2,9]);m[t]=9;c=c|t   # the links that run in under the collar
    def pp(n,a):sheets.setdefault(n,np.zeros((667,2000,4),np.uint8))[:,x:x+666]=a
    m[(m==8)&~nd.binary_opening(m==8,iterations=4)&(np.mgrid[:667,:666][0]>240)]=0;m[(m==2)&~nd.binary_opening(m==2,iterations=7)&(np.mgrid[:667,:666][0]<430)]=0;cy=372;have=m==1;hair=np.isin(m,[7,8]);Y,X=np.mgrid[:667,:666];sk=hair&nd.binary_erosion(hair|have,iterations=22 if l=='beanie' else 14)&(Y>30);L=LIGHT(i)
    want=have.copy();want|=(m==7)&nd.binary_dilation(have,iterations=9)&(X<440)
    if l=='beanie':want&=~((X>458)&(Y<250));sk&=X<440
    keep=have&~nd.binary_dilation(m==7,iterations=9)
    for q in range(666):
      z=np.where(have[:,q])[0]
      if len(z) and z.max()>400:want[z.max():min(667,z.max()+60),q]=True
    good=nd.binary_erosion(have,iterations=5)&(L>32);o=inpaint(i,good,want|sk);o[keep&want]=i[keep&want];pp('face',o);pp('back',back(i,m,cy+30));pp('top',only(i,m,[2]));pp('tee',inpaint(i,nd.binary_erosion(m==3,iterations=1),(m==3)|c));pp('hair',only(i,m,[8]));pp('chain',only(i,c,None));pp('zip',only(i,(m==9)&~c,None))
    if l=='beanie':pp('hat',only(i,m,[7]))
    if l=='flannel':pp('plain',plain(i,m))
  for n,a in sheets.items():
    if a[...,3].any():save(f'{l}-{n}-p',a)
  return META
from multiprocessing import Pool
with Pool(3) as p:
  for q in p.map(one,CFG):
    for k in META:META[k].update(q[k])
Path('artist-art.js').write_text('// Made by scripts/cut-artist.py. anchors: for each of the sixteen frames, the chin [x, y] and the waist [x, y].\n// mid: how light each layer is, 0 to 255, so a colour lands where it should.\nexport const ANCHORS='+json.dumps(META['anchors'],separators=(',',':'))+';\nexport const MID='+json.dumps(META['mid'],separators=(',',':'))+';\n')
# The pictures on the wardrobe page: the eight occasions, and small signs.
SRC,F=Path('content/art/phase11/fashion'),Path('assets/fashion')
def cells(name,cols,rows,names,size,folder):
  im=Image.open(SRC/f'{name}.webp').convert('RGBA');w,h=im.size;(F/folder).mkdir(parents=True,exist_ok=True)
  for k,n in enumerate(names.split()):
    r,c=divmod(k,cols);q=im.crop((c*w//cols,r*h//rows,(c+1)*w//cols,(r+1)*h//rows));A=np.array(q);lab,cnt=nd.label(A[...,3]>40);z=np.bincount(lab.ravel());z[0]=0;A[(z<90)[lab]]=0;q=Image.fromarray(A)
    b=q.getchannel('A').point(lambda a:255 if a>40 else 0).getbbox();q=q.crop(b);q.thumbnail(size,Image.LANCZOS);q.save(F/folder/f'{n}.webp','WEBP',quality=88,method=6)
cells('occasions',4,2,'everyday studio performance video media business awards formal',(220,220),'occasions')
cells('icons-kinds',4,4,'tee hoodie jacket legs shorts shoes boots hat hair beard chain watch glasses bag suit outfit',(96,96),'icons')
cells('icons-states',4,3,'worn owned sale locked favourite save swap colour era rare stage sponsored',(96,96),'icons')
cells('achievements',4,3,'outfit wardrobe luxury custom stage sponsor reinvention identity designer collection trendsetter icon',(192,192),'badges')
# The six places and the five people in them.
for n in 'street sneakers designer jeweler barber studio'.split():
  (F/'shops').mkdir(exist_ok=True);Image.open(SRC/f'shop-{n}.webp').convert('RGB').resize((1254,706),Image.LANCZOS).save(F/'shops'/f'{n}.webp','WEBP',quality=82,method=6)
for n,to in dict(street='street-owner',consultant='consultant',jeweler='jeweler',barber='barber',stylist='stylist').items():
  p=Path('assets/npcs')/to;p.mkdir(parents=True,exist_ok=True);Image.open(SRC/f'npc-{n}.webp').convert('RGBA').save(p/'portraits.webp','WEBP',quality=86,method=6)
__import__('subprocess').run([__import__('sys').executable,'scripts/mark-eyes.py'],check=True)   # the whites of the eyes keep their color
