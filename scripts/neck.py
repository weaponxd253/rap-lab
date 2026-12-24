# Carries painted skin on down a neck, inside the collar, and trousers up under a shirt. Used by cut-artist.py and cut-bodies.py.
# Copying the nearest pixel down leaves stripes and bands, so this takes the soft average of the skin nearby and lets it fall into shade.
import numpy as np
from scipy import ndimage as nd
def carry(a,ext,src,size,soft=1.6):
  """a: RGBA. ext: what to paint. src: good skin to paint from. soft: how wide the join is. size: about how far apart details are, 6 in a close-up and 2 in a walking frame."""
  if not ext.any() or not src.any():return a
  s=src.astype(float);v=np.zeros(a.shape[:2]+(3,));v[:]=np.median(a[src][:,:3].astype(float),axis=0)
  for k in(10,5,2.5):   # from far to near, each only where it has enough to go by
    b=nd.gaussian_filter(s,size*k);w=np.clip(b/.12,0,1)[...,None];z=np.dstack([nd.gaussian_filter(a[...,c]*s,size*k) for c in range(3)])/np.maximum(b,1e-6)[...,None];v=v*(1-w)+z*w
  d=nd.distance_transform_edt(~src);t=np.clip(d/(size*8),0,1);v*=(1-.24*t*t*(3-2*t))[...,None]
  m=np.maximum(ext,np.clip(nd.gaussian_filter(ext.astype(float),size*soft)*1.8,0,1)*src)[...,None];o=a.copy();on=(a[...,3]>0)|ext
  o[...,:3]=np.where(on[...,None],np.clip(a[...,:3]*(1-m)+v*m,0,255),0).astype(np.uint8);o[ext,3]=255;return o
def specks(a,where,size):
  """Crumbs of an old outline left on the skin."""
  l=a[...,:3].astype(float)@[.299,.587,.114];on=(a[...,3]>0)&where;w=np.maximum(nd.gaussian_filter(on.astype(float),size*1.5),1e-6);dark=on&(l<nd.gaussian_filter(l*on,size*1.5)/w-9)
  q,n=nd.label(dark,np.ones((3,3)));z=np.bincount(q.ravel());z[0]=0;bad=nd.binary_dilation(((z<size*16)&(z>0))[q],iterations=2)&on
  return carry(a,bad,on&~nd.binary_dilation(bad,iterations=1),size*.5,.5)
