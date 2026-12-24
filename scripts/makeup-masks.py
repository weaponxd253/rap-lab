#!/usr/bin/env python3
"""Finds where makeup goes on the twelve plain faces: lips, lids, lash line, cheeks, and the simple face paints. Writes assets/artist/<face>-mk1, -mk2 and -mk3
(three masks each, in red, green and blue; the close-ups end in -p). artist-wear.js colors through them, so teeth and eyes are never touched.
Run after cut-bodies.py, which redraws the faces.   python3 scripts/makeup-masks.py [face ...]"""
import sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from skimage.color import rgb2lab
A=Path('assets/artist');FACES=[f'{g}{i}' for g in 'mf' for i in range(1,7)]
# ---------- lips, close up ----------
# Corners of the mouth, top of the bow and bottom of the lower lip, read off each picture: left x, y, right x, y, top, bottom.
AT={'f1':[(345,306,422,304,285,324),(319,286,420,289,277,327),(345,308,422,306,286,325)],'f2':[(350,308,417,305,288,325),(323,287,417,285,279,326),(352,310,417,308,289,326)],
 'f3':[(343,303,424,303,282,322),(320,287,423,286,277,327),(348,307,424,306,283,324)],'f4':[(343,304,423,303,282,322),(315,285,419,284,272,325),(348,308,423,306,283,323)],
 'f5':[(345,306,420,305,286,322),(320,289,419,287,277,327),(351,310,420,308,288,324)],'f6':[(343,306,421,304,285,322),(319,288,422,285,275,326),(345,309,422,307,286,324)],
 'm1':[(340,306,421,305,285,321),(328,293,420,296,281,316),(341,310,421,308,287,325)],'m2':[(334,303,415,303,283,319),(326,293,414,298,281,316),(339,310,417,304,285,322)],
 'm3':[(340,304,419,304,283,319),(323,289,419,292,280,316),(343,307,419,306,285,322)],'m4':[(337,303,419,303,281,318),(326,287,417,289,278,313),(340,307,419,306,283,322)],
 'm5':[(340,305,419,305,286,320),(329,294,420,294,283,317),(343,309,420,308,288,324)],'m6':[(341,304,420,303,282,318),(330,290,418,289,278,312),(347,308,421,306,285,322)]}
def curve(l,r,peak,at,power,right=None):
    """From corner to corner by way of the peak, which is part of the way along."""
    x=np.arange(l[0],r[0]+1);t=(x-l[0])/(r[0]-l[0]);base=l[1]+(r[1]-l[1])*t;d=np.where(t<at,t/at,(1-t)/(1-at));k=1-(1-np.clip(d,0,1))**np.where(t<at,power,right or power);return x,base+(peak-(l[1]+(r[1]-l[1])*at))*k
def follow(cost,near,reach,stiff):
    """The cheapest path across, one row for each column, that stays close to `near` and doesn't jump."""
    n=cost.shape[1];off=np.arange(-reach,reach+1);c=np.array([[cost[int(np.clip(round(near[i]+o),0,cost.shape[0]-1)),i] for o in off] for i in range(n)])+.004*off[None]**2
    best=c.copy();back=np.zeros(c.shape,int);jump=stiff*(off[:,None]-off[None])**2
    for i in range(1,n):s=best[i-1][None]+jump;back[i]=s.argmin(1);best[i]+=s.min(1)
    k=best[-1].argmin();p=np.zeros(n)
    for i in range(n-1,-1,-1):p[i]=near[i]+off[k];k=back[i][k]
    return nd.gaussian_filter1d(p,1.2)
def lips(a,at):
    lx,ly,rx,ry,top,bot=at;L=rgb2lab(a[...,:3]/255.);L=np.dstack([nd.gaussian_filter(L[...,i],.7) for i in range(3)]);H,W=a.shape[:2];Y,X=np.mgrid[:H,:W];solid=a[...,3]>60;pale=nd.binary_dilation(a[...,3]==252,iterations=2)
    x,up=curve((lx,ly),(rx,ry),top,.6,1.6);x,lo=curve((lx,ly),(rx,ry),bot,.58,2,3.6 if pale.any() else 2);out=[]
    U=np.full(W,1e4);D=np.full(W,-1.);U[x]=up;D[x]=lo;mid=np.full(W,0.);mid[x]=ly+(ry-ly)*(x-lx)/(rx-lx)
    for edge,sign in((up,1),(lo,-1)):
        E=np.full(W,-99.);E[x]=edge;d=(Y-E[None])*sign   # how far inside this edge
        near=solid&~pale&(X>lx+6)&(X<rx-6);lip=near&(d>2.5)&(d<9);skin=near&(d<-3.5)&(d>-11)
        f=np.dstack([L,]);m1,m0=f[lip].mean(0),f[skin].mean(0);c=np.cov(np.vstack([f[lip]-m1,f[skin]-m0]).T)+np.eye(3)*1.5;w=np.linalg.solve(c,m1-m0);s=np.clip((f-(m1+m0)/2)@w,-3,3)   # positive: looks like lip
        s=np.where(pale,2,s);s=np.where(solid,s,-3)[:,x];cum=np.vstack([np.zeros(len(x)),np.cumsum(s,0)])
        # Everything from this row inward should be lip, everything outward skin.
        cost=(cum[:-1]*2-cum[[min(H,int(top)+0)]]) if sign>0 else -(cum[1:]*2)
        g=nd.gaussian_filter1d(L[...,0],1,axis=0,order=1)[:,x];cost=cost*.035+(g if sign>0 else -g*0)*.06
        out.append(follow(cost,edge,7,.35))
    m=np.zeros((H*4,W*4),bool);yy=np.arange(H*4)/4
    up,lo=out;t=(x-lx)/(rx-lx);hold=np.clip(np.minimum(t,1-t)/.1,0,1)   # both meet at the corners
    cen=mid[x];up=np.minimum(cen,up*hold+cen*(1-hold));lo=np.maximum(cen,lo*hold+cen*(1-hold))
    poly=[(float(q),float(p)) for q,p in zip(x,up)]+[(float(q),float(p)) for q,p in zip(x[::-1],lo[::-1])]
    im=Image.new('L',(W*4,H*4));ImageDraw.Draw(im).polygon([(q*4+2,p*4+2) for q,p in poly],fill=255);k=np.array(im.resize((W,H),Image.BOX)).astype(float)/255
    return k*solid*(1-mouth(a))
def mouth(a):
    """An open mouth: the teeth, the dark beside them out toward the corners, and a hair around both."""
    t=nd.binary_opening(a[...,3]==252);k=np.zeros(t.shape)
    if t.sum()<20:return k
    c=np.where(t.any(0))[0];x0,x1=c.min(),c.max();x=np.arange(x0,x1+1);hi=np.array([np.where(t[:,q])[0].min() if t[:,q].any() else np.nan for q in x],float);lo=np.array([np.where(t[:,q])[0].max() if t[:,q].any() else np.nan for q in x],float);ok=~np.isnan(hi);hi=nd.gaussian_filter1d(np.interp(x,x[ok],hi[ok]),2);lo=nd.gaussian_filter1d(np.interp(x,x[ok],lo[ok]),2)
    # The gap narrows from the last tooth toward each corner of the mouth.
    p=[(x0-13,hi[0]+.5)]+[(q,h-.9) for q,h in zip(x,hi)]+[(x1+6,hi[-1]+1)]+[(q,l+1.6) for q,l in zip(x[::-1],lo[::-1])];im=Image.new('L',(t.shape[1]*4,t.shape[0]*4));ImageDraw.Draw(im).polygon([(q*4+2,y*4+2) for q,y in p],fill=255)
    return np.array(im.resize(t.shape[::-1],Image.BOX)).astype(float)/255

# ---------- eyes, close up ----------
# The upper lash line, read the same way: outer corner, top, inner corner of the near eye, then of the far eye from the nose out. Calm (and smiling), then frowning.
EYE={'f1':[[(295,202),(322,193),(350,209)],[(401,211),(420,196),(438,205)],[(295,201),(322,196),(350,211)],[(401,212),(418,198),(438,207)]],
 'f2':[[(293,199),(323,192),(355,208)],[(400,208),(422,194),(439,204)],[(293,200),(323,194),(356,212)],[(402,213),(423,196),(439,205)]],
 'f3':[[(288,200),(322,193),(351,209)],[(400,210),(423,196),(438,205)],[(288,203),(322,195),(351,210)],[(400,211),(423,199),(438,208)]],
 'f4':[[(290,197),(322,190),(351,209)],[(397,209),(420,195),(437,203)],[(292,201),(322,194),(352,211)],[(397,211),(420,197),(437,205)]],
 'f5':[[(293,201),(322,192),(351,207)],[(398,207),(423,195),(438,204)],[(295,199),(322,192),(352,209)],[(399,209),(423,197),(438,205)]],
 'f6':[[(293,201),(323,193),(355,208)],[(400,208),(423,195),(438,203)],[(295,201),(323,195),(356,211)],[(400,211),(423,198),(438,205)]],
 'm1':[[(295,203),(322,193),(349,210)],[(397,209),(418,199),(435,209)],[(295,204),(322,198),(349,212)],[(397,214),(420,201),(435,209)]],
 'm2':[[(282,204),(310,197),(340,209)],[(387,209),(410,198),(432,209)],[(287,209),(317,202),(343,214)],[(392,209),(413,199),(433,204)]],
 'm3':[[(297,201),(323,193),(350,208)],[(397,209),(420,199),(435,209)],[(297,200),(323,195),(352,209)],[(397,212),(423,199),(437,208)]],
 'm4':[[(297,203),(320,195),(348,209)],[(397,210),(420,199),(437,209)],[(297,203),(320,197),(348,209)],[(397,212),(422,200),(437,209)]],
 'm5':[[(290,199),(317,193),(348,206)],[(396,208),(417,199),(435,205)],[(292,202),(318,195),(349,209)],[(397,209),(418,199),(437,207)]],
 'm6':[[(290,200),(323,192),(352,209)],[(395,206),(419,198),(433,207)],[(295,204),(328,197),(353,211)],[(403,209),(423,200),(435,209)]]}
def eye(a,pts):
    """The upper lash line, column by column: where the lid meets the lashes."""
    al=a[...,3];l=nd.gaussian_filter(a[...,:3].astype(float)@[.299,.587,.114],.6);skin=np.median(l[(al>250)&(l>45)])
    (x0,y0),(xp,yp),(x1,y1)=pts;x,line=curve((x0,y0),(x1,y1),yp,(xp-x0)/(x1-x0),2)
    below=(l+np.roll(l,-1,0)+np.roll(l,-2,0))/3;above=(np.roll(l,1,0)+np.roll(l,2,0)+np.roll(l,3,0))/3;c=(below*1.1-(above-below)*1.2)[:,x]/skin;top=follow(c+.0,line,5,.05)
    low=np.array([y1+(y0-y1)*(x1-q)/(x1-x0)+8*np.sin(np.pi*(q-x0)/(x1-x0)) for q in x]);full=np.zeros(al.shape,bool)
    # The lower lid curves as far down as the whites of the eye reach. The iris isn't always marked, so it's the curve that keeps it clean.
    base=np.interp(x,[x0,x1],[y0,y1]);arc=np.sin(np.pi*(x-x0)/(x1-x0));white=al==254;deep=[(np.where(white[int(t):int(b)+5,q])[0].max()+int(t)+1-g)/k for q,t,b,g,k in zip(x,top,low,base,arc) if k>.45 and white[int(t):int(b)+5,q].sum()>2]
    lid=base+np.clip(np.percentile(deep,70) if len(deep)>2 else 5,2.5,9)*arc
    for q,t,b in zip(x,top,lid):full[int(round(t)):max(int(round(t))+1,int(round(b))+1),q]=True
    return x,top,low,skin,full
def stroke(shape,pts,widths,big=4):
    im=Image.new('L',(shape[1]*big,shape[0]*big));d=ImageDraw.Draw(im);pts=np.array(pts,float);n=int(np.hypot(*np.diff(pts,axis=0).T).sum()*2)+2;t=np.linspace(0,len(pts)-1,n)
    for x,y,w in zip(np.interp(t,range(len(pts)),pts[:,0]),np.interp(t,range(len(pts)),pts[:,1]),np.interp(t,range(len(pts)),widths)):d.ellipse([(x-w/2)*big,(y-w/2)*big,(x+w/2)*big,(y+w/2)*big],fill=255)
    return np.array(im.resize((shape[1],shape[0]),Image.BOX)).astype(float)/255
def smooth(pts,n=60):
    """A soft curve through the points."""
    p=np.array(pts,float);t=np.arange(len(p));from_=np.linspace(0,len(p)-1,n);from scipy.interpolate import CubicSpline;return CubicSpline(t,p,axis=0)(from_)
def brush(m,seed):
    """The edge of a finger or a brush, not of a ruler."""
    r=np.random.default_rng(seed);g=nd.gaussian_filter(r.normal(size=m.shape),(1.2,3))*3.6+nd.gaussian_filter(r.normal(size=m.shape),5)*7;return np.clip((nd.gaussian_filter(m,1.1)-.5+g*.13)*2.6+.5,0,1)
def biggest(m,n):
    q,c=nd.label(m);return np.isin(q,1+np.argsort(-nd.sum(m,q,range(1,c+1)))[:n]) if c else m
def brows(l,skin,on,info,X,Y):
    """The brows: every hair at the top edge, but underneath only as far as the dark core, since the lid's own shade starts right there."""
    e0,e1=info[0][1].min(),info[1][1].min();above=Y<np.interp(X[0],[270,300,345,365,395,440],[190,e0-3,e0+1,204,e1+1,e1-2])[None];zone=on&above&(X>262)&(Y>135);hair=np.percentile(l[zone],1.5);thr=lambda k:hair+k*max(4,skin*.8-hair)
    core=biggest(nd.binary_opening(zone&(l<thr(.3))),2);out=np.zeros(l.shape,bool)
    for x in range(262,l.shape[1]):
        near=core[:,max(0,x-3):x+4]
        if near.any():
            low=np.median([np.where(c)[0].max() for c in near.T if c.any()]);out[:int(low)+2,x]=True
    # The thin ends run past the core: the near brow's tail toward the temple, the far one's toward the edge of the face.
    w=np.where(out.any(0))[0];near,far=w[w<372],w[w>=372];last=lambda x:np.where(out[:,x])[0].max()
    if len(near):out[:last(near[0])+11,262:near[0]]=True;out[:last(near[-1])+2,near[-1]:near[-1]+6]=True
    if len(far):out[:last(far[-1])+9,far[-1]:]=True;out[:last(far[0])+2,max(372,far[0]-6):far[0]]=True
    return biggest(zone&out&(l<np.minimum(thr(.72),nd.gaussian_filter(l,14)*.93)),2)
def closeup(name,e,a,hair):
    H,W=a.shape[:2];Y,X=np.mgrid[:H,:W].astype(float);al=a[...,3];l=a[...,:3].astype(float)@[.299,.587,.114];on=al>60;lip=lips(a,AT[name][e]);eyeball=np.isin(al,(253,254))
    tooth=nd.gaussian_filter((al==252).astype(float),.7);M={'lips':lip*np.clip(1-tooth*1.5,0,1)*(al!=252)};shadow=np.zeros((H,W));liner=shadow.copy();info=[]
    whole=np.zeros((H,W),bool)
    for far in(0,1):
        xs,top,low,skin,full=eye(a,EYE[name][far+(2 if e==2 else 0)]);whole|=full;info.append((xs,top,low,xs[0],xs[-1],(top[0]+top[-1])/2));x=np.arange(W);c0,c1=xs[0],xs[-1]
        t=np.interp(x,xs,top);t=np.where(x<c0,top[0]+(c0-x)*(-.35 if not far else .5),np.where(x>c1,top[-1]+(x-c1)*(.6 if not far else -.2),t))
        d=t[None]+1.5-Y;high=15 if not far else 13;v=np.where(d>-1,np.clip(1-np.maximum(d,0)/high,0,1)**.8,0)*np.clip(d+2,0,1);end=np.clip((x-(c0-7))/9,0,1)*np.clip(((c1+4)-x)/9,0,1);shadow=np.maximum(shadow,v*end[None])
        k=slice(1,None) if not far else slice(6,None);pts=[(q,w+1) for q,w in zip(xs[k],top[k])][::3];n=len(pts);wd=list(np.interp(np.linspace(0,1,n),[0,.35,1],[3.6,3,1.4] if not far else [1.2,2.6,3]))
        if not far:pts=[(c0-8,top[0]-6),(c0-3,top[0]-2)]+pts;wd=[.6,2.2]+wd
        liner=np.maximum(liner,stroke((H,W),pts,wd))
    around=nd.gaussian_filter(l,14);brow=nd.gaussian_filter(brows(l,skin,on,info,X,Y).astype(float),.8);shadow=nd.gaussian_filter(shadow,1.1)*np.clip(1-brow*1.6,0,1);clear=nd.gaussian_filter(eyeball.astype(float),.5)
    M['shadow']=shadow*(1-clear)*on;M['liner']=liner*~eyeball*on
    ex,ey=info[0][3]+16,info[0][5]+1;fx,fy=info[1][3]+4,info[1][5];mx,my=AT[name][e][:2];edge=np.array([np.where(r)[0].max() if r.any() else 0 for r in on])   # the far side of the face, by row
    g=lambda cx,cy,rx,ry,turn:np.exp(-((((X-cx)*np.cos(turn)+(Y-cy)*np.sin(turn))/rx)**2+((-(X-cx)*np.sin(turn)+(Y-cy)*np.cos(turn))/ry)**2)*1.6)
    lift=-6 if e==1 else 0;skinny=on&~nd.binary_dilation(eyeball,iterations=3)&(np.abs(X-330)<140)
    ear=np.clip((X-250)/10,0,1)   # not on the ear
    M['cheeks']=np.clip(g(ex-2,ey+44+lift,46,17,-.42)+.55*g(fx+20,fy+40+lift,12,16,.2)*(X>fx+4),0,1)*skinny*ear*(1-lip)
    M['light']=np.clip(g(ex-14,ey+24+lift,27,6,-.4)+.75*g(383,ey+20,3.2,20,-.22)+.5*g((AT[name][e][0]+AT[name][e][2])/2+10,AT[name][e][4]-4,7,2.4,0),0,1)*skinny*ear*(1-lip)
    # ---------- simple face paint: at the same places on every face ----------
    far=lambda y:edge[int(y)]-1
    s1=stroke((H,W),smooth([(ex-3,ey+17),(ex+20,ey+22),(ex+44,ey+24)]),[10]*60);s2=stroke((H,W),smooth([(fx+1,fy+24),(fx+16,fy+21),(far(fy+18)+4,fy+16)]),[9]*60);M['bars']=brush(np.maximum(s1,s2),3)
    dots=np.zeros((H,W))
    for x,y,r in((ex-8,ey+15,7),(ex+6,ey+21,8),(ex+22,ey+25,8),(ex+38,ey+26,7),(fx+4,fy+24,6),(fx+17,fy+20,6)):dots=np.maximum(dots,stroke((H,W),[(x,y),(x+.1,y)],[r,r]))
    M['dots']=dots
    band=smooth([(236,ey+16),(275,ey+27),(320,ey+34),(356,ey+31),(382,ey+22),(402,fy+28),(far(fy+24)+8,fy+22)]);b=stroke((H,W),band,[25]*60);M['band']=brush(b,5)*np.clip((X-250)/3,0,1)
    mid=np.interp(Y[:,0],[0,120,ey-22,ey+6,ey+42,my-16,my+20,350,420],[350,356,368,376,389,390,388,386,384])
    jaw=np.interp(X[0],[240,248,256,272,300,345,372,400,440,470],[250,300,320,336,349,366,373,374,372,366])
    # Follow the painted jaw: the darkest line close to where a jaw goes.
    cols=np.arange(256,430);c=nd.gaussian_filter(l,1)[:,cols]/60;line=follow(c,jaw[cols],9,.25);jaw[cols]=line;inside=(Y<jaw[None]-2.5)&(X>251+np.clip((Y-230)*.05,0,8))
    half=(X<mid[:,None]).astype(float);hairline=nd.binary_dilation(hair>60,iterations=3);keep=on&inside&~hairline
    M['half']=brush(half,7)*nd.gaussian_filter(keep.astype(float),.8)*keep*(1-lip);wall=np.clip(1-brow*1.5,0,1)*(1-nd.gaussian_filter(whole.astype(float),.6))
    for k in('bars','dots','band','half'):M[k]=M[k]*on*wall*~eyeball
    M['half']*=np.clip(1-M['liner'],0,1);return M

# ---------- the walking heads ----------
# In the first frame, from 80,62. Front: mouth left x, right x, y, top, bottom; eyes outer x, y, inner x, y, then the other eye from the nose out; lash top.
# Side: mouth corner x, y, front x, top, bottom; eye front x, y, back x, y; lash top.
WALK={'m1':[(39,63,40,36,47),(29,10,42,12,60,12,72,10),9.5,(19,41.5,6.5,37,46),(17,15,28,14),12],'m2':[(39.5,61,43,40,47.5),(28,14,41,16,58,16,72,14),13,(20,41,9,38,44),(17.5,15,29,14),13],
 'm3':[(40,63,41,38,47),(29,14,41,16,60,16,73,14),12,(17.5,39.5,6,36,44),(17,13,28,12),11],'m4':[(38,64,39.5,36,45),(30,11,41,13,59,13,70,11),10,(17,36,8,32,41),(16,10,27,10),8],
 'm5':[(39,62,42,39,47),(28,14,41,16,60,16,71,14),12,(20,37.5,8,34,42),(17,12,28,11),9],'m6':[(40,62,42,38,47),(30,14,42,16,59,16,72,14),12,(19,38,8,35,43),(17,13,28,12),10],
 'f1':[(39,60,44,40,49),(26,17,41,20,58,20,74,17),14.5,(15,45.5,5,41,50),(12,18,27,17),14],'f2':[(36.5,57,41,38,49),(24,13,40,17,57,17,74,13),12,(15,42,3.5,38,47),(13,16,28,15),13],
 'f3':[(39,61,41,38,47),(25,14,41,18,59,18,74,14),12.5,(16,44,4.5,40,48),(14,16,29,15),14],'f4':[(38.5,61,43,39,49),(25,16,41,19,57,19,74,16),13.5,(16,41,5,37,46),(12,15,27,14),12],
 'f5':[(36,60,42,38,48),(24,15,40,18,57,18,73,15),12.5,(14,36,3,32,41),(11,12,27,10),9],'f6':[(38,60,43,38,48),(26,15,41,18,57,18,73,15),12.5,(18,38.5,4,35,43),(13,14,28,13),11]}
OX,OY=80,62
def area(pts,big=8):
    im=Image.new('L',(256*big,384*big));ImageDraw.Draw(im).polygon([((x+OX+.5)*big,(y+OY+.5)*big) for x,y in pts],fill=255);return np.array(im.resize((256,384),Image.BOX)).astype(float)/255
def line(pts,w):return stroke((384,256),[(x+OX,y+OY) for x,y in pts],w if isinstance(w,list) else [w]*len(pts),8)
def small(name,a,side):
    """One walking frame: from the front, or facing left."""
    (ml,mr,my,mt,mb),(e0,e1,e2,e3,e4,e5,e6,e7),lash,(cx,cy,fx,st,sb),(s0,s1,s2,s3),slash=WALK[name];Y,X=np.mgrid[:384,:256].astype(float);X-=OX;Y-=OY;al=a[...,3];on=al>60;l=a[...,:3].astype(float)@[.299,.587,.114];skin=np.median(l[on&(l>45)]);eyes=np.isin(al,(253,254))
    lit=np.clip((l/skin-.38)/.25,0,1)   # outlines, brows and lashes stay dark
    blob=lambda x,y,rx,ry:np.exp(-(((X-x)/rx)**2+((Y-y)/ry)**2)*1.6);M={}
    if not side:
        w=mr-ml;M['lips']=area([(ml,my),(ml+w*.22,mt+(my-mt)*.35),(ml+w*.42,mt),(ml+w*.5,mt+.7),(ml+w*.58,mt),(ml+w*.78,mt+(my-mt)*.35),(mr,my),(ml+w*.8,mb-(mb-my)*.35),(ml+w*.6,mb),(ml+w*.4,mb),(ml+w*.2,mb-(mb-my)*.35)])
        lids=[[(e0,e1),(e0*.7+e2*.3,lash),(e0*.3+e2*.7,lash+.3),(e2,e3)],[(e4,e5),(e4*.7+e6*.3,lash+.3),(e4*.3+e6*.7,lash),(e6,e7)]];wings=[(e0-3,e1-2.5),(e6+3,e7-2.5)];spots=[((e0+e2)/2,e0,e2),((e4+e6)/2,e4,e6)];ey=(e1+e3)/2;mid=(e2+e4)/2
        M['cheeks']=np.clip(blob(e0+2.5,ey+15,9,5)+blob(e6-2.5,ey+15,9,5),0,1);M['light']=np.clip(blob(e0+2,ey+8,5,1.7)+blob(e6-2,ey+8,5,1.7)+blob(mid,ey+9,1.3,6),0,1)
        face=area([(e0-3,-14),(e6+3,-14),(e6+5,ey+16),(e6+1,ey+30),(mr+2,ey+42),(mid,ey+45),(ml-2,ey+42),(e0-1,ey+30),(e0-5,ey+16)]);half=(X<mid).astype(float)
        M['bars']=np.maximum(line([(e0+1,ey+6.6),(e2-.5,ey+7.6)],3.2),line([(e4+.5,ey+7.6),(e6-1,ey+6.6)],3.2));d=[(e0+1,ey+6),(e0+5,ey+7.4),(e0+9,ey+8),(e6-1,ey+6),(e6-5,ey+7.4),(e6-9,ey+8)]
        M['band']=area([(e0-5,ey+6),(e2,ey+8.5),(mid-3,ey+6),(mid+3,ey+6),(e4,ey+8.5),(e6+5,ey+6),(e6+5,ey+14),(e4,ey+16),(mid,ey+14),(e2,ey+16),(e0-5,ey+14)])*face
    else:
        M['lips']=area([(cx,cy),(fx+4,st),(fx-1,st+.6),(fx-1,sb-.8),(fx+4,sb),(cx-3,(cy+sb)/2+.6)]);lids=[[(s0,s1),(s0*.6+s2*.4,slash),(s0*.2+s2*.8,slash+.6),(s2,s3)]];wings=[(s2+3.5,s3-2.5)];ey=(s1+s3)/2;mid=0
        M['cheeks']=blob(s2+4,ey+15,10,5);M['light']=np.clip(blob(s2+4,ey+8,6,1.7),0,1);face=area([(-2,-14),(s2+13,-14),(s2+17,ey+6),(s2+18,ey+24),(s2+8,ey+38),(cx+8,ey+44),(fx-3,ey+46),(fx-6,ey+20)]);half=np.ones_like(X)
        M['bars']=line([(s0,ey+7.8),(s2-.5,ey+6.6)],3.2);d=[(s0+2,ey+7.8),(s0+6,ey+7.2),(s0+10,ey+6)]
        M['band']=area([(-6,ey+7),(s0-2,ey+7),(s2,ey+8.5),(s2+17,ey+5),(s2+17,ey+13),(s2,ey+16),(s0-2,ey+15),(-6,ey+15)])*face
    M['dots']=np.maximum.reduce([line([p,(p[0]+.1,p[1])],2.3) for p in d]);sh=np.zeros_like(X);li=sh.copy()
    for lid,wing in zip(lids,wings):
        q=smooth(lid,40);x=np.arange(256)-OX;t=np.interp(x,q[:,0],q[:,1]);k=(x>=q[0,0]-1.5)&(x<=q[-1,0]+1.5);u=t[None]-Y;sh=np.maximum(sh,np.where(u>-.8,np.clip(1-np.maximum(u,0)/5.5,0,1),0)*k)
        near=q[0] if abs(wing[0]-q[0,0])<abs(wing[0]-q[-1,0]) else q[-1];li=np.maximum(li,np.maximum(line(q,1.3),line([tuple(near),wing],[1.6,.7])))
    M['shadow']=sh*np.clip(lit+.25,0,1);M['liner']=li;M['half']=half*face*lit
    for k in M:M[k]=M[k]*on*~eyes*(lit if k in('cheeks','light','bars','dots','band') else 1)
    return M
def walking(name,sheet):
    out={k:np.zeros(sheet.shape[:2]) for o in ORDER for k in o};cell=lambda q,r,k:q[r*384:r*384+384,k*256:k*256+256];g=lambda f:np.where(f[...,3]>60,f[...,:3].astype(float).mean(-1),0)[30:125,60:200]
    front,left=cell(sheet,0,0),cell(sheet,1,0);base=[(small(name,front,0),front),(small(name,left,1),left)];M1,f1=base[1];base.append(({k:v[:,::-1] for k,v in M1.items()},f1[:,::-1]))
    base[1][0]['half']=np.zeros((384,256))   # half a face is the artist's right half, which doesn't show from here
    for r,(M,f) in enumerate(base):
        want=g(f)
        for k in range(4):
            to=cell(sheet,r,k);dy,dx=min(((y,x) for y in range(-6,7) for x in range(-12,13)),key=lambda d:np.abs(g(np.roll(to,(-d[0],-d[1]),(0,1)))-want).mean());keep=(to[...,3]>60)&~np.isin(to[...,3],(253,254))
            for n in M:cell(out[n],r,k)[:]=np.roll(M[n],(dy,dx),(0,1))*keep
    return out
ORDER=[('lips','shadow','cheeks'),('liner','light','bars'),('dots','band','half')]
def save(name,M,p):
    for i,k in enumerate(ORDER):Image.fromarray(np.dstack([np.clip(M[c]*255,0,255).astype(np.uint8) for c in k])).save(A/f'{name}-mk{i+1}{p}.webp','WEBP',lossless=True,method=6)
def make(name):
    a=np.array(Image.open(A/f'{name}-face-p.webp').convert('RGBA'));h=np.array(Image.open(A/f'{name}-hair-p.webp').convert('RGBA'))[...,3];P=[closeup(name,e,a[:,e*666:e*666+666],h[:,e*666:e*666+666]) for e in range(3)];W=a.shape[1]
    clean=(a[...,3]>0)&~np.isin(a[...,3],(252,253,254));save(name,{k:np.pad(np.hstack([q[k] for q in P]),((0,0),(0,W-1998)))*clean for k in P[0]},'-p');save(name,walking(name,np.array(Image.open(A/f'{name}-face.webp').convert('RGBA'))),'');return name
if __name__=='__main__':
    with Pool(4) as p:print(*p.imap_unordered(make,sys.argv[1:] or FACES))
