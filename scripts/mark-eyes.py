#!/usr/bin/env python3
"""Marks the eyes in every face picture, so a new skin tone leaves the whites alone.
A marked pixel has alpha 254 instead of 255: nobody can see it, and paint() in artist-wear.js skips it.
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
    white=inside&(l>max(88,sl*.75))&((warm<w*.6+np.maximum(l-150,0)*.15)|(l>sl*1.4)&(warm<l*.52));dark=nd.binary_dilation(on&(l<75),iterations=max(2,near//3));lab,n=nd.label(white,np.ones((3,3)))
    for k in range(1,n+1):
        m=white&(lab==k);y,x=np.where(m)
        if m.sum()<least or l[m].max()<min(185,max(118,sl*1.12)) or not (m&dark).any() or np.ptp(x)>near*4 or np.ptp(y)>near*2:continue
        # the soft rim, where the white fades into the lid
        out[y0:y1,x0:x1]|=m|nd.binary_dilation(m)&(warm<w*.8)&(l>sl*.8)
    return out
ROWS={'hoodie':(55,66),'beanie':(73,90),'flannel':(61,74)}   # where the eyes are on the walking heads; the plain heads all share one place
def mark(a,portrait,face):
    a=a.copy();a[...,3][a[...,3]>=250]=255;t,b=ROWS.get(face,(71,88));m=np.zeros(a.shape[:2],bool)
    if portrait:
        for k in range(3):m[:,k*666:k*666+666]|=eyes(a[:,k*666:k*666+666],(280,165,480,250),12,12)
    else:
        for r in range(3):
            for k in range(4):
                s=(slice(r*384,r*384+384),slice(k*256,k*256+256));m[s]|=eyes(a[s],((100,t,157,b),(86,t,116,b),(138,t,172,b))[r],5,1)
    m&=a[...,3]==255;a[...,3][m]=254;return a,m
def run(folder='assets/artist',out=None):
    n={}
    for f in FACES:
        for p in ('','-p'):
            q=Path(folder)/f'{f}-face{p}.webp';old=np.array(Image.open(q).convert('RGBA'));a,m=mark(old,bool(p),f);n[f+p]=int(m.sum())
            if ((old[...,3]==254)&m).sum()>m.sum()*.8 and not out:continue   # marked already
            Image.fromarray(a).save(Path(out or folder)/q.name,'WEBP',quality=92,alpha_quality=100,method=6)
    return n
if __name__=='__main__':print(run(*sys.argv[1:]))
