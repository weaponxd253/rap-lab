#!/usr/bin/env python3
"""Marks the eyes in every face picture, so a new skin tone leaves the whites alone.
A marked pixel has alpha 254 (whites), 253 (iris), 252 (teeth) or 251 (their edges, which are blended) instead of 255: nobody can see it, and paint() in artist-wear.js skips it.
Run by cut-bodies.py and cut-artist.py when they finish. Running it again changes nothing.   python3 scripts/mark-eyes.py [folder]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
FACES=['hoodie','beanie','flannel',*(f'{f}{i}' for f in 'mf' for i in range(1,7))]
def eyes(p,box,near,least):
    """The whites inside box: pale pixels with much less color than the skin, beside a dark lash or iris."""
    x0,y0,x1,y1=box;c=p[y0:y1,x0:x1].astype(float);on=c[...,3]>200;l=c[...,:3]@[.299,.587,.114];warm=c[...,0]-c[...,2]
    skin=on&(warm>22)&(l>50);out=np.zeros(p.shape[:2],bool)
    if skin.sum()<50:return out
    w,sl=np.median(warm[skin]),np.median(l[skin]);solid=p[...,3]>200;inside=nd.binary_erosion(solid,iterations=3)[y0:y1,x0:x1]
    white=inside&(l>max(88,sl*.75))&((warm<w*.6+np.maximum(l-150,0)*.15*(sl<150))|(l>sl*1.4)&(warm<l*.52));dark=nd.binary_dilation(on&(l<75),iterations=max(2,near//3));lab,n=nd.label(white,np.ones((3,3)))
    for k in range(1,n+1):
        m=white&(lab==k);y,x=np.where(m)
        if m.sum()<least or l[m].max()<min(185,max(118,sl*1.12)) or not (m&dark).any() or np.ptp(x)>near*4 or np.ptp(y)>near*2:continue
        # the soft rim, where the white fades into the lid
        out[y0:y1,x0:x1]|=m|nd.binary_dilation(m)&(warm<w*.8)&(l>sl*.8)
    return out
def iris(p,white,wide,tall):
    """The colored part of the eye: what is dark between the two whites, or beside the only one."""
    l=p[...,:3].astype(float)@[.299,.587,.114];on=white.any();out=np.zeros_like(white)
    if not on:return out
    span=nd.binary_closing(np.pad(white,wide),np.ones((1,wide)))[wide:-wide,wide:-wide];up=np.ones((2*tall+1,3));up[:tall-1]=0;span=nd.binary_dilation(span,up);lit=np.median(l[white]);lab,n=nd.label(white,np.ones((3,3)));z=np.bincount(lab.ravel());z[0]=0;big=(z>14)[lab];under=np.zeros_like(white)
    for d in range(1,9):under[d:]|=big[:-d]
    span&=~under   # the lower lid is skin
    warm=p[...,0].astype(int)-p[...,2];return span&~white&(l<lit*.62)&(p[...,3]>200)&((tall>1)|(warm<l*.35))   # small brown eyes are too few pixels to keep
def teeth(p,box):
    """Teeth in an open smile: a wide pale patch between the lips."""
    x0,y0,x1,y1=box;c=p[y0:y1,x0:x1].astype(float);l=c[...,:3]@[.299,.587,.114];warm=c[...,0]-c[...,2];out=np.zeros(p.shape[:2],bool);skin=(warm>22)&(c[...,3]>200)&(l>40)
    w=np.median(warm[skin]);m=(l>70)&(warm<np.minimum(w*.62,l*.36))&(c[...,3]>200);lab,n=nd.label(nd.binary_closing(m,iterations=2),np.ones((3,3)))
    for k in range(1,n+1):
        q=lab==k;y,x=np.where(q)
        if q.sum()<350 or np.ptp(x)<40 or l[q].max()<150:continue
        q=nd.binary_fill_holes(nd.binary_closing(np.pad(q,6),iterations=4))[6:-6,6:-6]&(l>58)&(warm<w*.8);out[y0:y1,x0:x1]|=q
    return out
ROWS={'hoodie':(55,66),'beanie':(73,90),'flannel':(61,74)}   # where the eyes are on the walking heads; the plain heads all share one place
def mark(a,portrait,face):
    a=a.copy();a[...,3][a[...,3]>=250]=255;tooth=np.zeros(a.shape[:2],bool);ring=tooth.copy();t,b=ROWS.get(face,(71,88));m=np.zeros(a.shape[:2],bool)
    if portrait:
        for k in range(3):m[:,k*666:k*666+666]|=eyes(a[:,k*666:k*666+666],(280,165,480,250),12,12)
        for k in range(3):s=(slice(0,667),slice(k*666,k*666+666));tooth[s]=teeth(a[s],(305,270,455,340));ring[s]=iris(a[s],m[s],34,4)
    else:
        for r in range(3):
            for k in range(4):
                s=(slice(r*384,r*384+384),slice(k*256,k*256+256));m[s]|=eyes(a[s],((100,t,157,b),(86,t,116,b),(138,t,172,b))[r],5,1);ring[s]=iris(a[s],m[s],9,1)
    m&=a[...,3]==255;a[...,3][m]=254;a[...,3][ring&(a[...,3]==255)]=253;a[...,3][tooth&(a[...,3]==255)]=252;rim=nd.binary_dilation(m,iterations=3 if portrait else 1)|nd.binary_dilation(tooth,iterations=6);a[...,3][rim&(a[...,3]==255)]=251;return a,m|ring|tooth
def run(folder='assets/artist',out=None):
    n={}
    for f in FACES:
        for p in ('','-p'):
            q=Path(folder)/f'{f}-face{p}.webp';old=np.array(Image.open(q).convert('RGBA'));a,m=mark(old,bool(p),f);n[f+p]=int(m.sum())
            both=(a[...,3]<255)&(a[...,3]>250)|(old[...,3]<255)&(old[...,3]>250)
            if (old[...,3]==a[...,3])[both].mean()>.85 and not out:continue   # marked already
            Image.fromarray(a).save(Path(out or folder)/q.name,'WEBP',quality=92,alpha_quality=100,method=6)
    return n
if __name__=='__main__':print(run(*sys.argv[1:]))
