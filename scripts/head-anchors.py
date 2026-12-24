# Two things every head, cut and hat needs once the pictures are cut (scripts/cut-bodies.py runs this last):
#   assets/artist/<cut>-rear.webp and <cut>-rear-p.webp: the hair that hangs behind the neck, in shadow. artist-wear.js draws it before the face.
#   head-anchors.js: where the crown, brow, eyes, temples and chin of every head are, from each side and close up, and the same for cuts and hats.
# Everything is measured. Run: python3 scripts/head-anchors.py        (Pillow, numpy, scipy)
#                              python3 scripts/head-anchors.py --check (writes nothing; fails if the art and the file no longer agree)
import json,re,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ART=Path('assets/artist');OUT=Path('head-anchors.js');DIRS=['down','left','right','up'];FW,FH=256,384
get=lambda f,n:json.loads(re.search(n+r'=(\{.*?\});',Path(f).read_text()).group(1))
NECK={**get('artist-art.js','ANCHORS'),**get('body-art.js','BODY_ANCHORS')}
READY=['hoodie','beanie','flannel'];MODULAR=[s+str(i) for s in 'mf' for i in range(1,7)]
on=re.findall(r"\bcut\('(\w+)','[^']+','([mf])'",Path('appearance.js').read_text())+[(c,'f') for c in 'curls lob bob braids longlocs longbraids longcurls straight'.split()]
CUTS=dict(on);REAR='bigafro curls lob bob braids longlocs longbraids longcurls straight'.split();HATS=dict(zip(['-','cap','flat','bucket','field'],['beanie','cap','flat','bucket','field']))
load=lambda n:np.array(Image.open(ART/f'{n}.webp').convert('RGBA'))
lum=lambda a:a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def cells(n):
  """The standing frame from each side, then the close-up."""
  a,p=load(n),load(n+'-p');return [a[r*FH:r*FH+FH,:FW] for r in range(4)]+[p[:667,:666]]
def box(m):y,x=np.where(m);return [int(x.min()),int(y.min()),int(x.max()),int(y.max())]
def rear(a,start,gap):
  """What shows between the lengths, behind the neck: this hair again, turned over and in shadow, wherever a row has hair on both sides."""
  h,w=a.shape[:2];m=a[...,3]>120;out=np.zeros_like(a)
  if not m.any():return out
  for y in range(start,h):
    x=np.where(m[y])[0]
    if len(x)<2:continue
    g=np.where((np.diff(x)>1)&(np.diff(x)<=gap))[0]
    for i in g:
      l,r=x[i],x[i+1];n=r-l-1;src=x[max(0,i-24):i+1][::-1];c=a[y,src[np.arange(n)%len(src)],:3].astype(float)*.42;out[y,l+1:r,:3]=c;out[y,l+1:r,3]=255
  q=nd.binary_opening(out[...,3]>0,np.ones((3,3)));out[~q]=0
  # It tucks under the front hair, so no line of background shows between the two.
  grow=nd.binary_dilation(q,iterations=3)&m&~q;out[grow]=np.concatenate([(a[grow][:,:3]*.42).astype(np.uint8),np.full((grow.sum(),1),255,np.uint8)],1);return out
def rears():
  o={}
  for n in REAR:
    a=load(f'{n}-hair');s=np.zeros((FH*4,FW*4,4),np.uint8);A=NECK[CUTS[n]+'1']
    for f in range(16):
      r,k=divmod(f,4)
      if r==3:continue                      # from behind, all of it is in front
      y,x=slice(r*FH,r*FH+FH),slice(k*FW,k*FW+FW);s[y,x]=rear(a[y,x],round(A[f][1])-38,96 if r==0 else 26)
    o[f'{n}-rear']=s;p=load(f'{n}-hair-p');one=rear(p[:667,:666],250,300);q=np.zeros((667,2000,4),np.uint8)
    for k in range(3):q[:,k*666:k*666+666]=one
    o[f'{n}-rear-p']=q
  return o
def head(n):
  t=NECK[n if n in READY else n[0]+'1'];o={}
  for i,c in enumerate(cells(n+'-face')):
    m=c[...,3]>60;k='portrait' if i==4 else DIRS[i];chin=None if i==4 else round(t[i*4][1]);limit=440 if i==4 else chin
    b=box(m[:limit]);e=dict(crown=b[1]);row=m[b[1]+(60 if i==4 else 10):b[1]+(160 if i==4 else 30)].any(0);z=np.where(row)[0];e['temples']=[int(z.min()),int(z.max())]
    w=(c[...,3]==254);w[:b[1]+(80 if i==4 else 18)]=False
    if w.any() and i!=3:
      l,y0,r,y1=box(w);e['eyes']=[l,y0,r,y1];L=lum(c);skin=np.median(L[m&(c[...,0].astype(int)-c[...,2]>22)]);reach=70 if i==4 else 18
      rows=[y for y in range(max(0,y0-reach),y0-1) if ((L[y,l:r+1]<skin*.62)&m[y,l:r+1]).mean()>.22];e['brow']=int(rows[0]) if rows else y0-6
    if chin:e['neck']=[round(t[i*4][0]),chin]
    o[k]=e
  return o
def piece(name,own):
  """A cut or a hat: its top, its sides and its lowest edge, measured from the neck of the head it was fitted to."""
  o={}
  for i,c in enumerate(cells(name)):
    m=c[...,3]>60
    if not m.any():continue
    l,t,r,b=box(m);nx,ny=(0,0) if i==4 else (round(NECK[own][i*4][0]),round(NECK[own][i*4][1]));o['portrait' if i==4 else DIRS[i]]=dict(crown=t-ny,sides=[l-nx,r-nx],tip=b-ny)
  return o
def hat(s,art):
  o=piece(art+'-hat','beanie')
  for i,c in enumerate(cells(art+'-hat')):   # the hem: the lowest edge over each part of the face
    k='portrait' if i==4 else DIRS[i];m=c[...,3]>60;nx,ny=(0,0) if i==4 else (round(NECK['beanie'][i*4][0]),round(NECK['beanie'][i*4][1]));y=np.where(m.any(0),m.shape[0]-1-m[::-1].argmax(0),-1)
    z=np.where(y>=0)[0];o[k]['hem']=[[int(x)-nx,int(y[x])-ny] for x in range(int(z.min()),int(z.max())+1,20 if i==4 else 6)]
  return o
def measured():
  return dict(HEADS={n:head(n) for n in READY+MODULAR},HAIR={n:piece(n+'-hair',b+'1') for n,b in CUTS.items()},HATS={s:hat(s,a) for s,a in HATS.items()})
def text(d):
  j=lambda v:json.dumps(v,separators=(',',':'))
  return '// Made by scripts/head-anchors.py. In pixels of one frame (256 by 384) or one close-up (666 by 667), standing.\n// HEADS: in the picture. HAIR and HATS: from the neck of the head they were fitted to (artist-art.js, body-art.js), so they add to any head\'s neck; close-ups all share one place.\n'+''.join(f'export const {k}={{\n'+',\n'.join(f'  {j(n)}:{j(x)}' for n,x in v.items())+'\n};\n' for k,v in d.items())
if __name__=='__main__':
  R=rears();T=text(measured())
  if '--check' in sys.argv:
    bad=[] if OUT.exists() and OUT.read_text()==T else ['head-anchors.js no longer matches the art']
    for n,a in R.items():
      if not (ART/f'{n}.webp').exists() or (np.abs(load(n)[...,3].astype(int)-a[...,3])>8).mean()>.0005:bad.append(f'{n} no longer matches its cut')
    print('\n'.join(bad) or f'{len(R)} rear layers, 15 heads, {len(CUTS)} cuts, {len(HATS)} hats: all match');sys.exit(bool(bad))
  for n,a in R.items():Image.fromarray(a).save(ART/f'{n}.webp',lossless=True,quality=80,method=4)
  OUT.write_text(T);print(len(R),'rear layers')
