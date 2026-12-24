# Cuts the two plain bodies and the twelve plain heads (content/art/phase11/characters) into layers: bald head, buzz cut, T-shirt, bare arms, shorts, bare legs and
# sneakers, in all sixteen walking frames, with close-ups to match, and the hats. Writes assets/artist/*.webp and body-art.js.
# The hats come as close-ups only. From the side that picture is used small; from the front and from behind they are drawn here.
# Run: python3 scripts/cut-bodies.py   (needs Pillow, numpy and scipy)
from neck import carry,specks
import json,re,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
SRC,OUT=Path('content/art/phase11/characters'),Path('assets/artist');MID={};ANCHORS={}
BEANIE=json.loads(re.search(r'ANCHORS=(\{.*?\});',Path('artist-art.js').read_text()).group(1))['beanie']
read=lambda n:np.array(Image.open(SRC/f'{n}.webp').convert('RGBA'))
lum=lambda a:a[...,:3].astype(float)@[.299,.587,.114]
def save(n,a):
  a=a.copy();a[a[...,3]<=60]=0;v=lum(a)[a[...,3]>0];MID[n]=int(round(np.percentile(v,60)));Image.fromarray(a).save(OUT/f'{n}.webp','WEBP',quality=88,method=6)
def big(m):q,n=nd.label(m,np.ones((3,3)));z=np.bincount(q.ravel());z[0]=0;return q==z.argmax()
def bits(m,least):q,n=nd.label(m,np.ones((3,3)));z=np.bincount(q.ravel());z[0]=0;return (z>least)[q]
def grow(lab,on):i=nd.distance_transform_edt(lab==0,return_distances=False,return_indices=True);o=lab[tuple(i)];o[~on]=0;return o
def fill(i,good,want):
  j=nd.distance_transform_edt(~good,return_distances=False,return_indices=True);o=i.copy();q=want&~good;o[q]=i[tuple(j)][q];o[q,3]=255;o[~want]=0;return o
def only(i,m):o=i.copy();o[~m]=0;return o

# ---------- the walking bodies ----------
HEAD,HAIR,TOP,ARM,SHORT,LEG,SHOE=range(1,8);Y,X=np.mgrid[:384,:256]
def split(f,r,k,b):
  on=big(f[...,3]>60);c=f[...,:3].astype(int);R,G,B=c[...,0],c[...,1],c[...,2];l=lum(f);m=np.zeros(on.shape,int)
  skin=on&(R-B>52)&(l>70);buzz=on&(R-B>14)&(R-B<=52)&(l>45)&(Y<b['nape'][r]);grey=on&(R-B<=20)&(l>26)
  m[skin&(Y<b['collar'][r]+6)]=HEAD
  if r!=3:buzz&=~nd.binary_dilation(nd.binary_erosion(skin,iterations=2),iterations=2)|(Y<62)
  m[bits(buzz,200)]=HAIR
  m[bits(grey&(Y>b['collar'][r]-2)&(Y<b['hem'])&(l<82),36)]=TOP;m[bits(grey&(Y>b['hem']+3)&(Y<b['knee']),120)]=SHORT;m[bits(grey&(Y>306),30)]=SHOE;m[on&(R-B<=40)&(l>120)&(Y>312)]=SHOE
  q,n=nd.label(skin&(Y>b['collar'][r]+8)&~nd.binary_dilation(m==TOP));
  for i,s in enumerate(nd.find_objects(q)):
    p=q==i+1
    if p.sum()>25:m[p&(m==0)]=ARM if s[0].start<b['hem']-8 or s[0].stop<b['knee'] else LEG
  return grow(m,on),on
BODY={'m1':dict(sheet='male-walk',collar=(127,125,125,124),nape=(100,106,106,108),hem=229,knee=286,chin=122,back=113,top=34),
      'f1':dict(sheet='female-walk',collar=(127,125,125,124),nape=(100,106,106,108),hem=224,knee=276,chin=121,back=113,top=34,front=31)}
def body(name,b):
  im=read(b['sheet']);S={};A=[];H={}
  put=lambda n,r,k,a:S.setdefault(n,np.zeros((1536,1024,4),np.uint8)).__setitem__((slice(r*384,r*384+384),slice(k*256,k*256+256)),a)
  for r in range(4):
    for k in range(4):
      f=im[r*384:r*384+384,k*256:k*256+256].copy();m,on=split(f,r,k,b);head=(m==HEAD)|(m==HAIR);y,x=np.where(head&(Y<b['collar'][r]-16));dy=int(y.min())-(b.get('front',b['top']) if r==0 else b['top'])
      cx=float((x.min()+x.max())/2);cy=(b['back'] if r==3 else b['chin'])+dy
      hem=np.where((m==TOP)&(np.abs(X-128)<60));wy=int(np.percentile([hem[0][hem[1]==u].max() for u in np.unique(hem[1])],70));sx=np.where((m==SHORT)&(Y>wy)&(Y<wy+14))[1];A.append([round(cx,1),cy,round(float(sx.min()+sx.max())/2,1),wy])
      # A bald head under the haircut, and a neck long enough for any collar.
      hair=m==HAIR;skin=(m==HEAD)&~hair;rim=head&~nd.binary_erosion(head,iterations=2);want=head.copy()
      low=[u for u in range(256) if (skin[:,u]&(Y[:,u]>b['collar'][r]-4)).any()];low={0:low,3:low,1:low[7:],2:low[:-7]}[r]   # not the front edge of the neck, which would hang out over the collar
      for u in low:
        z=np.where(skin[:,u]&(Y[:,u]>cy-2))[0]
        if len(z) and z.max()>b['collar'][r]-4:want[z.max():min(384,z.max()+18),u]=True
      R=f[...,0].astype(int)-f[...,2];good=nd.binary_erosion(skin,iterations=3)&(R>52)&(lum(f)>95);face=fill(f,good if r!=3 else good&(Y>b['nape'][r]),want);keep=skin&~nd.binary_dilation(hair,iterations=2);face[keep]=f[keep];face[rim]=f[rim]
      soft=nd.binary_dilation(hair,iterations=4 if r else 2)&want&~rim&~(skin&(lum(f)<70)&(Y>70));tone=np.median(f[nd.binary_erosion(skin,iterations=2)&(lum(f)>120)][:,:3].astype(float),axis=0)
      # One skin tone, lit from the upper left and darker towards the edge, like the rest of the painting.
      d=nd.distance_transform_edt(head|want);ys,xs=np.where(hair);cxh,cyh=(xs.min()+xs.max())/2,ys.min()+24;light=np.clip(.80+d/46,.8,1.0)+.1*np.exp(-(((X-cxh+9)/20)**2+((Y-cyh+6)/15)**2))
      for ch in range(3):v=face[...,ch].astype(float);v[soft]=(tone[ch]*light)[soft];face[...,ch]=np.clip(v,0,255)
      # A head only slides as it walks, so the standing one is used for the whole row and every step matches it exactly.
      if k==0:H=dict(face=face,hair=only(f,hair),at=A[-1])
      for n in ('face','hair'):put(n,r,k,np.roll(H[n],(cy-H['at'][1],round(A[-1][0]-H['at'][0])),(0,1)))
      put('top',r,k,only(f,m==TOP));put('hands',r,k,only(f,m==ARM))
      legs=m==SHORT;up=np.zeros_like(legs);xs=sx.min()+3,sx.max()-2
      up[wy-14:wy+6,xs[0]:xs[1]]=True;
      for u in range(wy,b['knee']+4):
        z=np.where(legs[u])[0]
        if len(z):up[u,z.min():z.max()+1]|=m[u,z.min():z.max()+1]==ARM
      shorts=fill(f,nd.binary_erosion(legs,iterations=2)&(lum(f)>64)&~nd.binary_dilation(m==ARM,iterations=5),legs|up);own=legs&~nd.binary_dilation(m==ARM,iterations=5);shorts[own]=f[own];put('legs',r,k,shorts);put('skin',r,k,only(f,m==LEG));put('shoes',r,k,only(f,m==SHOE))
  for n,a in S.items():save(f'{name}-{n}',a)
  return name,A

# ---------- walking heads ----------
# Every face has its own head from four sides, painted on a sheet of its own and at its own size. Each is brought to the body's head: same
# height from the top of the skull to the chin, in the same place. The body keeps its own neck, which is the one its collars were drawn for.
WALK={f'{f}{i}':f'{f}1' for f in 'mf' for i in range(1,7)}
def earat(h,r):
  """Middle of the ear from the side: where the picture looks most like the ear of the first face."""
  global EAR
  l=nd.gaussian_filter(lum(h),.8);l=l if r==2 else l[:,::-1]
  if EAR is None:
    g=read('head-m1');EAR=ears(g)
  t=EAR;best=None
  for y in range(72,100):
    for x in range(100,134):
      p=l[y-13:y+13,x-9:x+10]
      if (h[y-13:y+13,(x-9 if r==2 else 255-x-9):(x+10 if r==2 else 255-x+10),3]==0).any():continue
      q=(p-p.mean())/(p.std()+6);v=(q*t).mean()
      if best is None or v>best[0]:best=(v,x,y)
  return (best[1] if r==2 else 255-best[1]),best[2]
EAR=None
def ears(g):
  # The first face, from the right, at body size: its ear is at 41 percent of the head's width and just under the middle.
  a=g[768:1152,:256].copy();on=big(a[...,3]>110);ys,xs=np.where(on);im=Image.fromarray(a[ys.min():,xs.min():]);im=im.resize((round(im.width*.611),round(im.height*.611)),Image.LANCZOS);l=nd.gaussian_filter(lum(np.array(im)),.8);x,y=EARS;p=l[y-13:y+13,x-9:x+10];return (p-p.mean())/(p.std()+6)
EARS=(30,50)
def head(name):
  base=WALK[name];sheet=read(f'head-{name}');cell=lambda a,r,k:a[r*384:r*384+384,k*256:k*256+256];S={n:np.zeros((1536,1024,4),np.uint8) for n in('face','hair')}
  own={n:np.array(Image.open(OUT/f'{base}-{n}.webp').convert('RGBA')) for n in('face','hair')};A=ANCHORS[base];s=None
  for r in range(4):
    a=cell(sheet,r,0).copy();on=big(a[...,3]>110);a[~on]=0;ys,xs=np.where(on);l=lum(a);of=cell(own['face'],r,0);oh=cell(own['hair'],r,0);old=of[...,3]>60;chin=A[r*4][1];oy=np.where(old)[0].min()
    if s is None:   # the jaw is the last dark line above the end of the neck
      c=int((xs.min()+xs.max())/2);z=range(int(ys.max())-32,int(ys.max())-7);jaw=min(z,key=lambda y:l[y,c-4:c+5].mean());s=(chin-oy)/(jaw-ys.min());print(name,'chin',jaw,'scale',round(s,3))
    y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;im=Image.fromarray(a[y0:y1,x0:x1]).convert('RGBa');im=np.array(im.resize((round((x1-x0)*s),round((y1-y0)*s)),Image.LANCZOS).convert('RGBA'));im[...,3]=np.where(im[...,3]>120,255,0)
    ox=np.where(old&(Y<chin-10))[1];mid=(ox.min()+ox.max())/2;h=np.zeros((384,256,4),np.uint8);jawrow=im[:max(1,round((chin-oy)-10)),:,3]>0;w=np.where(jawrow)[1];x=round(mid-(w.min()+w.max())/2);h[oy:oy+im.shape[0],x:x+im.shape[1]]=im
    # Above the jaw it is the new head; from there down, the body's neck in the same tone.
    seam=chin+2 if r!=3 else chin-2;new=h[...,3]>0
    if r:   # where the painted neck stops short, its dark end would be a line across this one
      nk=np.where(old[chin+14])[0]
      for u in range(nk.min()-(0 if r==1 else 4),nk.max()+(5 if r!=2 else 1)):
        z=np.where(new[:,u])[0]
        if len(z) and chin-12<z.max()<seam+4:new[z.max()-3:,u]=False
    top=new&(Y<seam);nx=np.where(old[chin+14])[0];neck=old&(Y>=seam)&(X>=nx.min()-1)&(X<=nx.max()+1)   # not the old jaw, which hangs in front of it
    skin=lambda q,m:np.median(q[m&(q[...,0].astype(int)-q[...,2]>40)&(lum(q)>50)][:,:3].astype(float),axis=0)
    face=of.copy();k=skin(h,nd.binary_erosion(new,iterations=4))/skin(of,nd.binary_erosion(old,iterations=4));face[...,:3]=np.clip(of[...,:3]*k,0,255);face[~neck]=0;face[top]=h[top]
    on2=face[...,3]>60;want=on2.copy()
    for u in range(nx.min(),nx.max()+1):   # some painted necks end a little above the body's
      z=np.where(on2[:,u]&(Y[:,u]>chin-14))[0]
      if len(z):want[z.min():z.max()+1,u]=True
    if r in(1,2):   # the throat runs down into the collar without a step
      to=nx.min() if r==1 else nx.max();z=np.where(new[next((y for y in range(seam+1,seam-9,-1) if new[y].sum()>18),seam+1)])[0];e=(int(z.min()) if r==1 else int(z.max())) if len(z) else to
      if abs(e-to)>18:e=to+(-6 if r==1 else 6)
      for y in range(seam,chin+16):
        x=round(e+(to-e)*(y-seam)/16);want[y,min(x,to):max(x,to)+1]=True;want[y,(X[y]<x) if r==1 else (X[y]>x)]=False
      for y in range(chin-8,chin+16):   # and the nape leans back into it
        z=np.where(want[y])[0];n_=round((y-chin+8)/6)
        if len(z):want[y,z.max():z.max()+n_+1]=True if r==1 else want[y,z.max():z.max()+n_+1];want[y,max(0,z.min()-n_):z.min()+1]=True if r==2 else want[y,max(0,z.min()-n_):z.min()+1]
      z=nd.binary_closing(np.pad(want,12,mode='edge'),np.ones((9,7)))[12:-12,12:-12];z=nd.gaussian_filter(z.astype(float),(2.2,1))>.5;q=(Y>=seam-3)&(Y<chin+14)&(np.abs(X-128)<70);want=np.where(q,z,want)   # no notches down either side
    face=fill(face,on2&~nd.binary_dilation(~want,iterations=2)&(lum(face)>60) if r in(1,2) else on2,want&~on2)*(want&~on2)[...,None]+face*(on2&want)[...,None];on2=want
    if r in(1,2):   # one skin tone from the head down into the collar
      far=nd.distance_transform_edt(on2)>4;nape=np.where(on2[chin-4])[0];nape=int(nape.max() if r==1 else nape.min());good=far&(Y>chin-16)&(Y<seam-3)&(np.abs(X-nape)<30)&(lum(face)>60)&(face[...,0].astype(int)-face[...,2]>40)
      if good.sum()>60:face=carry(face,on2&(Y>=seam-3),good,2)
      q=nd.binary_dilation(~on2,iterations=2)&on2&(Y>=seam-5)&(lum(face)>60)&(Y<chin+16);face[q,:3]=(face[q,:3]*.38).astype(np.uint8)
    if r==3:   # from behind, one neck: it narrows into the collar and falls into shade, with no seam
      y0=seam-10;row=[np.where(on2[y])[0] for y in range(y0,y0+4)];l1,r1=max(z.min() for z in row),min(z.max() for z in row);l2,r2=int(nx.min()),int(nx.max());T=skin(h,nd.binary_erosion(new,iterations=4))
      for y in range(y0,min(384,int(np.where(on2.any(1))[0].max())+1)):
        t=min(1,(y-y0)/12);t=t*t*(3-2*t);l_,r_=round(l1+(l2-l1)*t),round(r1+(r2-r1)*t);on2[y]=False;on2[y,l_:r_+1]=True;v=1-.34*min(1,(y-y0)/20);u=np.abs((X[y]-(l_+r_)/2)/((r_-l_)/2+.1));k_=min(1,(y-y0)/5)
        c=T[None,:]*(v*(1-.22*np.clip(u,0,1)**3))[:,None];c[(X[y]<l_+2)|(X[y]>r_-2)]*=.32;old_=face[y,:,:3].astype(float);old_[face[y,:,3]==0]=c[face[y,:,3]==0];face[y,:,:3]=np.clip(old_*(1-k_)+c*k_,0,255);face[y,:,3]=np.where(on2[y],255,0)
    # The clipped hair that was cut from the body, over this skull. Where the painter tinted the scalp, plain skin goes underneath.
    hy,hx=np.where(oh[...,3]>60);nb=np.where(new&(Y<hy.max()-22))[1];ob=np.where(old&(Y<hy.max()-22))[1];kx=(nb.max()-nb.min()+1)/(ob.max()-ob.min()+1)
    sx=np.clip(np.round((X-nb.min())/kx+ob.min()).astype(int),0,255);hair=oh[Y,sx].copy();hair[~on2]=0;m=hair[...,3]>60;m=nd.binary_fill_holes(m) if r in(0,3) else m
    if r in(1,2):m=nd.gaussian_filter(m.astype(float),2)>.5   # an even hairline
    ear=np.zeros_like(m)
    if r in(1,2):
      ex,ey=earat(h,r);ear=((X-ex)/11)**2+((Y-ey)/15)**2<1;m|=on2&(np.abs(Y-ey+4)<15)&((X-ex)*(1 if r==1 else -1)>4)&((X-ex)*(1 if r==1 else -1)<20);m&=~ear
    rim=on2&~nd.binary_erosion(on2,iterations=2)
    grow_=nd.binary_dilation(m,iterations=3)&on2;gap=on2&~m&(Y<hy.min()+14)
    for y in range(int(hy.min()),int(hy.max())-(6 if r in(1,2) else 44)):   # out to the edge of the skull, behind and on top
      z=np.where(m[y])[0]
      if len(z):gap[y]|=on2[y]&~m[y]&((X[y]<z.min())&(r!=1)|(X[y]>z.max())&(r!=2))
    gap&=~ear;hair=fill(hair,nd.binary_erosion(hair[...,3]>60,iterations=2)&(lum(hair)>np.median(lum(hair)[hair[...,3]>60])*.6)&m&~nd.binary_dilation(~on2,iterations=2),m|gap);m=m|gap;hair[rim&m,:3]=(face[rim&m,:3]*.7).astype(np.uint8)
    d=nd.distance_transform_edt(on2);v=lum(face);brow=(v<70)&~rim;soft=(grow_|m)&~rim&~ear&~nd.binary_dilation(brow&~m,iterations=2);tone=skin(h,nd.binary_erosion(new,iterations=4))*(1.06 if r!=3 else .98);ys2,xs2=np.where(m);cx,cy=(xs2.min()+xs2.max())/2,ys2.min()+24
    light=np.clip(.80+d/46,.8,1.0)+.1*np.exp(-(((X-cx+9)/20)**2+((Y-cy+6)/15)**2));f2=face.astype(float)
    if r in(1,2):   # tint left around the ear
      q=ear&(((X-ex)/11)**2+((Y-ey)/15)**2>.62)&(v>tone.mean()*.45)&(v<(tone@[.299,.587,.114])*.86)&~rim;q|=nd.binary_dilation(m,iterations=9)&~m&~ear&~rim&(Y<ey+2)&~nd.binary_dilation(brow,iterations=2)&(v>tone.mean()*.4)&(v<(tone@[.299,.587,.114])*.95);soft|=q
    if r in(1,2):   # as light as the temple it meets
      q=nd.binary_dilation(soft,iterations=9)&~nd.binary_dilation(soft,iterations=2)&on2&~nd.binary_dilation(rim,iterations=3)&~ear&~nd.binary_dilation(brow,iterations=2)&(Y<ey+14)
      if q.sum()>30:tone=np.median(face[q][:,:3].astype(float),axis=0)*1.02
    w=np.clip(nd.gaussian_filter(nd.binary_dilation(soft,iterations=1).astype(float),1.3),0,1)*(~rim&~(ear&~soft)&~nd.binary_dilation(brow&~m,iterations=2));w[soft]=np.maximum(w[soft],.85)
    for ch in range(3):f2[...,ch]=f2[...,ch]*(1-w)+tone[ch]*light*w
    if r in(1,2):   # the painted temple is pinker than the skin around it: keep its light, take the color of the cheek
      z=on2&~rim&~ear&~nd.binary_dilation(brow,iterations=3)&(Y<ey+6)&(Y>ey-46)&(np.abs(X-ex)<34)&((X-ex)*(1 if r==1 else -1)<10)&~m;ck=on2&~rim&~ear&(Y>ey+8)&(Y<ey+26)&(np.abs(X-ex)>14)&(np.abs(X-ex)<34)&(lum(face)>90)
      if ck.sum()>30:
        t=np.median(face[ck][:,:3].astype(float),axis=0);tl=t@[.299,.587,.114];g=lum(f2[...,:3]);g=np.where(g<tl*.72,g,np.maximum(g,tl*.97));w=np.clip(nd.gaussian_filter(z.astype(float),2.5),0,1)*(~rim&~ear&~nd.binary_dilation(brow,iterations=1))*np.clip((lum(f2[...,:3])/tl-.5)/.2,0,1)
        for ch in range(3):f2[...,ch]=f2[...,ch]*(1-w)+t[ch]*g/tl*w
    face[...,:3]=np.clip(f2[...,:3],0,255)
    d2=nd.distance_transform_edt(~(on2&~m));hair[...,3]=np.where(m,np.clip(d2/4,.36,1)*255,0).astype(np.uint8)   # the hairline fades into the skin
    for k_ in range(4):
      dx,dy=round(A[r*4+k_][0]-A[r*4][0]),A[r*4+k_][1]-A[r*4][1]
      for n,q in(('face',face),('hair',hair)):cell(S[n],r,k_)[:]=np.roll(q,(dy,dx),(0,1))
  return {n:a for n,a in S.items()}
def heads(name):
  for n,a in head(name).items():save(f'{name}-{n}',a)

# ---------- close-ups ----------
def fit(a,s,at,to,w=666,h=667):
  """Scale by s and move point `at` onto `to`."""
  im=Image.fromarray(a);W,H=round(im.width*s),round(im.height*s);im=im.convert('RGBa').resize((W,H),Image.LANCZOS).convert('RGBA');o=Image.new('RGBA',(w,h));o.paste(im,(round(to[0]-at[0]*s),round(to[1]-at[1]*s)));o=np.array(o);o[...,3]=np.where(o[...,3]>110,255,0);return o
def strip(cells):o=np.zeros((667,2000,4),np.uint8);[o.__setitem__((slice(None),slice(i*666,i*666+666)),c) for i,c in enumerate(cells)];return o
PY,PX=np.mgrid[:667,:666]
FACE={n:dict(chin=(436,c),eye=e) for n,c,e in [('m1',469,242),('m2',468,244),('m3',471,242),('m4',473,242),('m5',469,246),('m6',474,244),('f1',473,251),('f2',478,254),('f3',480,254),('f4',474,251),('f5',475,254),('f6',475,253)]}
def closeup(n):
  p=FACE[n];rng=np.random.default_rng(7)
  im=read(f'face-{n}');s=172/(p['chin'][1]-p['eye']);cells=[];buzz=[]
  for e in range(3):
    a=fit(im[:,round(e*666.67):round(e*666.67)+666],s,p['chin'],(393,375));on=a[...,3]>0
    # The shoulder that begins below the neck belongs under a shirt: the neck goes straight down.
    edge_=[np.where(on[y])[0].min() for y in range(340,396)];lm=max(edge_);y_=340+int(np.argmax(edge_))
    for y in range(y_,667):
      if on[y].any() and np.where(on[y])[0].min()<lm:a[y,:lm]=0;a[y,lm:lm+3,:3]=(a[y,lm+4:lm+7,:3]*.3).astype(np.uint8)
    on=a[...,3]>0
    # The painted neck ends in a line. Leave the line out and carry the skin on, down inside the collar.
    want=on.copy();good=nd.binary_erosion(on,iterations=5)|(on&(PY<400))
    for x in range(666):
      z=np.where(on[:,x])[0]
      if len(z) and z.max()>430:want[z.max()-6:min(667,z.max()+46),x]=True
    c=a.copy();q=want&(PY>400)&~nd.binary_erosion(on,iterations=5)&(PY>np.where(on.any(0),on.shape[0]-1-on[::-1].argmax(0),0)[None,:]-8);f=fill(a,good&~q,want);c[q]=f[q]
    c=carry(c,q,good&~q&(lum(a)>60)&(PY>400),6)
    end=np.where(want,PX,0).max(1)[:,None];far=np.clip((end-PX)/44,0,1);k_=np.where(PX>end-3,.3,.66+.34*far*(2-far));z=want&(PY>430);k_=np.where(z,1-(1-k_)*np.clip((PY-430)/14,0,1),1)   # the far side of the neck is in shade, with an outline
    c=specks(c,want&(PY>440)&(PX<360),6)
    c[...,:3]=np.where(q[...,None],c[...,:3]*k_[...,None],c[...,:3]).astype(np.uint8)
    cells.append(c)
    # Clipped hair: everything behind the hairline, with the head's own light on it.
    line=Image.new('L',(666,667));to=lambda x,y:((x-p['chin'][0])*s+393,(y-p['chin'][1])*s+375)
    ImageDraw.Draw(line).polygon([to(*q) for q in [(520,0),(520,150),(478,143),(440,131),(390,126),(340,130),(300,141),(272,160),(262,190),(258,232),(240,262),(170,262),(120,330),(100,0)]],fill=255)
    edge=nd.gaussian_filter(rng.normal(size=(667,666)),1.3)*26;m=(nd.gaussian_filter(np.array(line,float),2.2)+edge>128)&on&~((PX<to(245,0)[0])&(PY>to(0,258)[1]));m=big(m)
    v=lum(a);v=nd.gaussian_filter(v,1.5);g=np.repeat(np.repeat(rng.normal(size=(334,333)),2,0),2,1)[:667,:666];v=np.clip(v*.62+g*3.2,0,255);h=np.zeros_like(a);rim=on&~nd.binary_erosion(on,iterations=3)
    for ch,t in enumerate((1.12,.98,.92)):h[...,ch]=np.clip(np.where(rim,v*.45,v)*t,0,255)
    h[...,3]=255;h[~m]=0;buzz.append(h)
  save(f'{n}-face-p',strip(cells));save(f'{n}-hair-p',strip(buzz))
BUST={'m1':('busts-male',(560,150,960,512),1.86,(777,195),(330,408)),'f1':('busts-female',(590,150,950,512),2.02,(784,200),(326,400))}
def bust(n):
  sheet,box,s,at,to=BUST[n]
  a=fit(read(sheet)[box[1]:box[3],box[0]:box[2]],s,(at[0]-box[0],at[1]-box[1]),to);on=a[...,3]>0;c=a[...,:3].astype(int);l=lum(a);m=np.zeros(on.shape,int);skin=on&(c[...,0]-c[...,2]>45)&(l>50);m[bits(skin,900)]=1;m[bits(on&(c[...,0]-c[...,2]<24)&(l>20),900)]=2;m=grow(m,on);
  t=big(m==2);ys=np.array([np.where(t[:,x])[0].min() if t[:,x].any() else 999 for x in range(666)]);mid=slice(200,460);lx=200+int(np.argmin(ys[200:326]));rx=326+int(np.argmin(ys[326:460]))
  hole=np.zeros_like(t)
  for x in range(lx,rx+1):hole[int(ys[lx]+(ys[rx]-ys[lx])*(x-lx)/(rx-lx)-6*np.sin(np.pi*(x-lx)/(rx-lx))):ys[x]+4,x]=True
  # The collar curls back in at the far side, so go by rows too: whatever the shirt has on both sides of it.
  for y in range(667):
    z=np.where(t[y,200:470])[0]+200
    if len(z):hole[y,z.min():z.max()+1]|=~t[y,z.min():z.max()+1]
  tone=np.median(a[t][:,:3],axis=0)*.5;inside=np.zeros_like(a);inside[hole,:3]=tone.astype(np.uint8);inside[hole,3]=255
  t&=nd.binary_opening(t,np.ones((3,3)),iterations=4)|(PY>470)   # no loose tip on the collar
  save(f'{n}-top-p',strip([only(a,t)]*3));save(f'{n}-back-p',strip([inside]*3))   # the sleeves end below the picture, so no arms

# ---------- hats ----------
# box in hats-closeup, where its lower back corner goes, how big. front: how the crown and brim are drawn.
hats=read('hats-closeup');HAT={'cap':((930,18,1302,240),'round','curve'),'flat':((1368,15,1750,236),'tall','flat'),'bucket':((24,456,420,704),'round','all'),'field':((932,468,1300,676),'box','curve')}
CROWN={'cap':296,'flat':292,'bucket':268,'field':290}
def shape(draw,w=110,h=90):
  im=Image.new('L',(w*8,h*8));draw(ImageDraw.Draw(im),8);return np.array(im.resize((w,h),Image.LANCZOS))>127
def small(name,kind,brim,base,back):
  """Front or back of a hat, 110 by 90, the middle of the head at x 55, the top of the skull at y 12."""
  W,H=110,90;half=39;yb=40 if not back else 62;top=5 if kind!='tall' else 3;yy,xx=np.mgrid[:H,:W]
  if name=='bucket':yb=34 if not back else 44;half=36
  def crown(d,z):
    if kind=='round':d.pieslice([(55-half)*z,top*z,(55+half)*z,(2*yb-top)*z],180,360,fill=255);d.rectangle([(55-half)*z,(yb-1)*z,(55+half)*z,(yb+2)*z],fill=255)
    else:
      e=9 if kind=='tall' else 5;d.rounded_rectangle([(55-half)*z,(top+(0 if kind=='tall' else 5))*z,(55+half)*z,(yb+20)*z],radius=(24 if kind=='tall' else 15)*z,fill=255);d.rectangle([0,(yb+2)*z,W*z,H*z],fill=0)
  c=shape(crown);u=(xx-55)/half;v=(yy-top)/(yb-top);light=1.06-.42*np.abs(u+.22)**1.8-.16*np.clip(v,0,1)+.1*np.exp(-((u+.3)**2+(v-.35)**2)/.08);L=np.zeros((H,W));L[c]=light[c]
  seam=lambda at:np.abs(u-at*np.sqrt(np.clip(v,0,1)))<.022
  if name!='bucket':
    for at in ((0,) if name=='field' else (-.52,.52) if not back else (-.6,0,.6)):L[c&seam(at)]*=.66
    if name!='field':L[(np.abs(xx-55)<5)&(yy>=top-3)&(yy<top+1)]=.8;c|=(np.abs(xx-55)<5)&(yy>=top-3)&(yy<top+1)
  if name in('field',):b=c&(yy>yb-14);L[b]*=.9;L[c&(yy==yb-14)]*=.55
  if name=='bucket':L[c&(yy>yb-4)]*=.7
  on=c.copy()
  if name=='bucket':
    b=shape(lambda d,z:d.polygon([(19*z,(yb-1)*z),(91*z,(yb-1)*z)]+[(x*z,(y-(14 if not back else -4))*z) for x,y in ((101,62),(80,66),(55,67),(30,66),(9,62))],fill=255));b&=~(c&(yy<yb-1));w=np.abs(xx-55)/46;L[b]=(1.0-.3*w**2-.08*((yy//4)%2))[b];on|=b
  elif not back:
    lo=52 if brim=='curve' else 50;   # the brows are at 48
    hw=35 if brim=='curve' else 39
    b=shape(lambda d,z:d.polygon([(( 55+hw*np.sin(t))*z,(yb-3-3*np.cos(t)**2+(lo-yb+3)*max(0,np.cos(t))**(.55 if brim=='flat' else .8) if abs(t)<1.5708 else 0)*z) for t in np.linspace(-1.5707,1.5707,40)]+[((55+hw*np.sin(t))*z,(yb-2-7*np.cos(t))*z) for t in np.linspace(1.5707,-1.5707,40)],fill=255))
    L[b]=(1.05-.35*((xx-55)/hw)**2-.012*(yy-yb))[b];L[b&~nd.binary_erosion(b,iterations=1)&(yy<yb)]*=.55;L[b&(yy>lo-3)]*=.72;on|=b
  else:   # the gap above the strap
    if name!='field':g=shape(lambda d,z:d.ellipse([43*z,(yb-15)*z,67*z,(yb+9)*z],fill=255))&(yy<yb-3);L[g&nd.binary_dilation(~g)]*=.6;on&=~nd.binary_erosion(g,iterations=1)
  out=np.zeros((H,W,4),np.uint8);noise=np.random.default_rng(3).normal(size=(H,W))*.025
  for ch in range(3):out[...,ch]=np.clip(base[ch]*(L+noise),0,255)
  edge=on&~nd.binary_erosion(on,iterations=1);out[edge,:3]=(np.array(base)*.2).astype(np.uint8);out[...,3]=np.where(on,255,0);return out
def hat(name):
  bx,kind,brim=HAT[name]
  a=hats[bx[1]:bx[3],bx[0]:bx[2]].copy();on=big(a[...,3]>60);a[~on]=0;ys,xs=np.where(on);low=ys[xs<xs.min()+22].max();corner=(int(xs.min()),int(low))
  s=dict(cap=1.0,flat=1.0,bucket=.98,field=1.0)[name];to=dict(cap=(164,214),flat=(164,212),bucket=(118,232),field=(164,212))[name];save(f'{name}-hat-p',strip([fit(a,s,corner,to)]*3))
  v=a[on][:,:3].astype(float);base=np.percentile(v,68,axis=0)
  sheet=np.zeros((1536,1024,4),np.uint8);side=fit(a,88/CROWN[name],corner,(20,66),150,100);rim=side[...,3]>0;rim&=~nd.binary_erosion(rim,iterations=1);side[rim,:3]=side[rim,:3]*.45
  if name=='bucket':side=fit(a,.285,corner,(10,72),150,100)
  for r in range(4):
    h=[small(name,kind,brim,base,False),side[:,::-1],side,small(name,kind,brim,base,True)][r];hh,hw=h.shape[:2]
    # Hats are placed on the plain head, then written in the beanie character's frame, so every hat is moved the same way.
    m=ANCHORS['m1'][r*4];skull=(m[0],34)
    for k in range(4):
      b=BEANIE[r*4+k];ox={0:-55,3:-55,1:-(150-64),2:-64}[r];oy=-16 if r==0 else -12;x=round(b[0]+(skull[0]-m[0])+ox);y=round(b[1]+(skull[1]-m[1])+oy);cell=np.zeros((384,256,4),np.uint8)
      sy,sx=max(0,-y),max(0,-x);ey,ex=min(hh,384-y),min(hw,256-x);cell[y+sy:y+ey,x+sx:x+ex]=h[sy:ey,sx:ex];sheet[r*384:r*384+384,k*256:k*256+256]=cell
  save(f'{name}-hat',sheet)
# ---------- haircuts ----------
# Twenty cuts, each a walking sheet and a place on a close-up sheet. The sheets are painted at different sizes. size: how big the cut is here,
# from the side and behind; over: how far it stands above the skull. From the front the opening for the face has to meet the temples.
MEN='waves taper flattop afro cornrows twists wavy slick'.split();WOMEN='coils bigafro crop curls lob bob bun braids'.split();LONG='longlocs longbraids longcurls straight'.split()
CUT=dict(waves=(.87,1),taper=(.81,7),flattop=(.74,12),afro=(.76,8),cornrows=(.90,4),twists=(.78,9),wavy=(.76,8),slick=(.78,7),coils=(.84,8),bigafro=(.70,24),crop=(.92,3),curls=(.84,9),lob=(.88,7),bob=(.80,7),bun=(.88,28),braids=(.84,6),longlocs=(.80,7),longbraids=(.84,6),longcurls=(.82,8),straight=(.82,6))
FADE={'waves','taper','flattop','cornrows'}   # scalp shows through these
COVER={'curls','lob','bob','braids','bigafro',*LONG};SWAY={'curls','lob','bob','braids',*LONG}
def scale(a,s):im=Image.fromarray(a);return np.array(im.convert('RGBa').resize((round(im.width*s),round(im.height*s)),Image.LANCZOS).convert('RGBA'))
def crisp(a,fade):
  a=a.copy();on=a[...,3]>120;a[...,3]=np.where(on,255,0)
  if fade:   # painted scalp becomes thin hair, so the skin underneath is the artist's own
    c=a[...,:3].astype(float);l=lum(a);k=np.clip((l-72)/45,0,1)*np.clip((c[...,0]-c[...,2]-34)/26,0,1);k=nd.gaussian_filter(k,.6);t=np.clip(62/np.maximum(l,1),0,1)*k+(1-k)
    a[...,:3]=np.clip(c*t[...,None],0,255);a[...,3]=np.where(on,np.clip(255*(1-k*.95),0,255),0)
  return a
def trim(a):y,x=np.where(a[...,3]>0);return a[y.min():y.max()+1,x.min():x.max()+1],x.min(),y.min()
def solo(a):a=a.copy();a[~bits(a[...,3]>110,200)]=0;return a
def opening(m):
  """The opening for the face, from the front: its middle, and its width where it is widest."""
  x=np.where(m)[1];c=(x.min()+x.max())//2;best=(0,0)
  for row in m:
    z=np.where(row)[0]
    if (z<c).any() and (z>c).any() and not (np.abs(z-c)<14).any():l,r=z[z<c].max(),z[z>c].min();best=max(best,(r-l,(l+r)/2))
  return best
def haircut(n):   # the long ones were supplied at two sizes: the larger is used
  from scipy.signal import fftconvolve
  man=n in MEN;b='m1' if man else 'f1';A=ANCHORS[b];s,over=CUT[n];sheet=read('hair-'+n+('-2' if n in LONG else ''));out=np.zeros((1536,1024,4),np.uint8);F,H=(np.array(Image.open(OUT/f'{b}-{k}.webp').convert('RGBA'))[...,3]>60 for k in('face','hair'))
  for r in range(4):
    f=F[r*384:r*384+384,:256]&(Y<122);h=H[r*384:r*384+384,:256];top=np.where(f)[0].min();z=np.where(f[top+10:top+30].any(0))[0];l,e=z.min(),z.max();src=solo(sheet[r*384:r*384+384,:256]);q,qx,qy=trim(src);fs=s
    if r==0:
      gw,gx=opening(src[...,3]>0)
      if n not in COVER:fs=min(s,(e-l-5)/gw)
      q=scale(q,fs);x=round((l+e)/2-(gx-qx)*fs)-(3 if n=='bob' else 0);y=round(top-over*fs/s)
    elif r==3:q=scale(q,s);x=round((l+e)/2-q.shape[1]/2);y=round(top-over)
    else:   # slide it to where it covers the most scalp and the least face
      q=scale(q,s);W=np.where(h,1.,0)-np.where(f&~h,.35 if n in COVER else .9,0)-(~f)*(.03 if n in COVER else .1);c=fftconvolve(W,(q[::-1,::-1,3]>120).astype(float));y0,x0=q.shape[0]-1+round(top-over-3),q.shape[1]-1+20
      c=c[y0:y0+7,x0:x0+110];y,x=np.unravel_index(c.argmax(),c.shape);y+=round(top-over-3);x+=20
      if n in('coils','crop','bigafro'):x+=3 if r==2 else -3
      if r==1:x-={'curls':6,'flattop':4,'longlocs':5,'longbraids':5,'longcurls':6,'straight':5}.get(n,0)
    if r in(1,2):   # the hairline starts at the forehead, not behind it
      hm=q[...,3]>120;up_=hm[:max(1,top+30-y)];zy,zx=np.where(up_);front=zx.min() if r==1 else zx.max();yy=y+int(np.median(zy[zx==front]));fz=np.where(f[min(max(yy,top+6),top+30)])[0];g=(x+front-fz.min()) if r==1 else (fz.max()-x-front)
      if g>1:x+=(-1 if r==1 else 1)*min(9,g-1)
    for k in range(4):
      p,dx,dy=q,0,0
      if k and n in SWAY:   # long hair moves with the step; the top of the head shows how far the painter's head did
        o=solo(sheet[r*384:r*384+384,k*256:k*256+256]);p,_,_=trim(o);p=scale(p,fs);half=q.shape[0]//3;c=fftconvolve((q[:half,:,3]>120)*2.-1,((p[:half,:,3]>120)*2.-1)[::-1,::-1]);v,u=np.unravel_index(c.argmax(),c.shape);dy,dx=v-(half-1),u-(p.shape[1]-1)
      p=crisp(p,n in FADE);a=A[r*4+k];x1=round(x+dx+a[0]-A[r*4][0]);y1=y+dy+a[1]-A[r*4][1];cell=np.zeros((384,256,4),np.uint8);sx,sy=max(0,-x1),max(0,-y1);ph,pw=p.shape[:2];ex,ey=min(pw,256-x1),min(ph,384-y1);cell[y1+sy:y1+ey,x1+sx:x1+ex]=p[sy:ey,sx:ex]
      if n=='bob' and r in(1,2):   # the lock on the far side belongs behind the face
        front=(X<a[0]-8) if r==1 else (X>a[0]+8);cell[front&(Y>top+30)&~bits(cell[...,3]>0,1500)]=0;far=(a[0]-10-X) if r==1 else (X-a[0]-20);cell[(far>0)&(Y>top+34-far*.5)]=0;cell[front&(Y>108)]=0
      out[r*384:r*384+384,k*256:k*256+256]=cell
  if n=='waves':out[...,:3]=(out[...,:3]*.72).astype(np.uint8)   # painted lighter than its close-up
  save(f'{n}-hair',out)
  if n in LONG:   # close up, the lower row frames the face. It ends at the sheet's edge, just short of the picture's: the last rows are turned over to fill it
    k=LONG.index(n);x=round(k*443.5);q=solo(read('hair-closeup-long')[443:886,x:x+443]);q=crisp(scale(q,1.35),n in('longlocs','longbraids'));q=q[:np.where(q[...,3].any(1))[0].max()-4];low=q[::-1][1:120].copy();go=q[-1,:,3]>0
    for y in range(len(low)):go=nd.binary_dilation(go,iterations=2)&(low[y,:,3]>0);low[y][~go]=0   # only locks that reach the edge carry on
    q=np.vstack([q,low]);o=np.zeros((667,666,4),np.uint8);w=min(q.shape[1],664);o[22:,2:2+w]=q[:645,:w];y,x=np.mgrid[:667,:666];o[(y>350)&(y<440)&(x>370)&(x<470)&(x-384+(y-362)*.55<34)]=0;save(f'{n}-hair-p',strip([o]*3));return
  # Close up, all eight on a sheet are painted over the same head, so they are all placed alike.
  k=(MEN if man else WOMEN).index(n);x=round(k%4*443.5);q=solo(read('hair-closeup-'+('short' if man else 'shoulder'))[k//4*443:k//4*443+443,x:x+443]);ps,px,py=(.86,124,12) if man else (1.0,92,-17);q=crisp(scale(q,ps),n in FADE);t=np.where(q[...,3]>0)[0].min()+py
  if t<5:   # a bun taller than the picture
    cut=130-py;up=Image.fromarray(q[t-py:cut]).convert('RGBa').resize((q.shape[1],125),Image.LANCZOS).convert('RGBA');q=np.vstack([np.zeros((5-py,q.shape[1],4),np.uint8),crisp(np.array(up),False),q[cut:]])
  o=np.zeros((667,666,4),np.uint8);sy=max(0,-py);q=q[sy:];y=max(0,py);o[y:y+q.shape[0],px:px+q.shape[1]]=q[:667-y];save(f'{n}-hair-p',strip([o]*3))
def widths():
  """How wide each plain head is at the temples, from the front and from behind. A cut is stretched to match."""
  o={}
  for n in WALK:
    a=np.array(Image.open(OUT/f'{n}-face.webp').convert('RGBA'))[...,3]>60;o[n]=[]
    for r in (0,3):f=a[r*384:r*384+384,:256];t=np.where(f)[0].min();z=np.where(f[t+10:t+30].any(0))[0];o[n].append(int(z.max()-z.min()+1))
  return o
def job(j):
  k,n=j;MID.clear();out={'body':lambda:body(n,BODY[n]),'closeup':lambda:closeup(n),'bust':lambda:bust(n),'hat':lambda:hat(n),'head':lambda:heads(n),'cut':lambda:haircut(n)}[k]();return out,dict(MID)
if __name__=='__main__':
  from multiprocessing import Pool
  with Pool(4) as p:
    first=p.map(job,[('body','m1'),('body','f1'),*(('closeup',n) for n in FACE),*(('bust',n) for n in BUST)],1)
  for out,mid in first:
    MID.update(mid)
    if out:ANCHORS[out[0]]=out[1]
  whole=dict(MID)
  with Pool(4) as p:   # forked now, so the hats know where the heads are
    for _,mid in p.map(job,[*(('hat',n) for n in HAT),*(('head',n) for n in WALK if n!=WALK[n])],1):whole.update(mid)
  with Pool(2) as p:   # last, because the others borrow these two necks
    for _,mid in p.map(job,[('head',n) for n in WALK if n==WALK[n]],1):whole.update(mid)
  with Pool(4) as p:
    for _,mid in p.map(job,[('cut',n) for n in CUT],1):whole.update(mid)
  MID.clear();MID.update(whole)
  Path('body-art.js').write_text('// Made by scripts/cut-bodies.py: the plain bodies and the hats, in the same terms as artist-art.js.\nexport const BODY_ANCHORS='+json.dumps(ANCHORS,separators=(',',':'))+';\nexport const HEAD_WIDTH='+json.dumps(widths(),separators=(',',':'))+';\nexport const BODY_MID='+json.dumps(MID,separators=(',',':'))+';\n')
  __import__('subprocess').run([__import__('sys').executable,'scripts/mark-eyes.py'],check=True,stdout=-3)   # the whites of the eyes keep their color
  __import__('subprocess').run([__import__('sys').executable,'scripts/head-anchors.py'],check=True,stdout=-3)   # rear hair, and where everything is
  __import__('subprocess').run([__import__('sys').executable,'scripts/makeup-masks.py'],check=True,stdout=-3)   # where makeup goes
  print(len(MID),'pictures')
