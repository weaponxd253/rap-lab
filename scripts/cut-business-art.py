# Cuts the Phase 10 art sheets (content/art/phase10, kept as delivered) into the pieces the game loads (assets/business).
# Run: python3 scripts/cut-business-art.py   (needs Pillow, numpy and scipy)
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage
SRC,OUT=Path('content/art/phase10'),Path('assets/business')
SHEETS={
 'finance-panels':(4,2,440,'panels','cash income expenses royalties net-worth debts business forecast'),
 'transactions':(5,5,128,'money','physical-sales downloads streaming publishing live-show touring merchandise endorsement licensing advance manager legal studio beats marketing video tour-costs payroll taxes recoupment royalties-paid overhead living low-funds wealth'),
 'contracts':(3,4,320,'contracts','distribution traditional licensing joint-venture deal-360 single partnership publishing management producer renewal termination'),
 'clauses':(4,4,128,'clauses','advance royalty masters albums duration marketing creative-control release-approval recoupable exclusivity renewal termination reversion leverage locked agreed'),
 'rights':(4,4,128,'rights','masters-artist masters-label masters-split masters-licence composition publishing co-writing publishing-admin sync sample reversion re-record valuation buy sell catalog-income'),
 'staff-roles':(4,4,128,'roles','manager attorney booking-agent publicist business-manager a-and-r assistant tour-manager marketing-director creative-director rights-admin accountant merchandise-manager general-manager artist-development catalog-manager'),
 'campaigns':(4,3,384,'campaigns','announce single radio magazine video listening street-team mixtape digital-ads social surprise release'),
 'assets':(3,4,320,'holdings','indie-label major-label publishing-company studio warehouse digital-distribution catalog-acquisition joint-venture label-acquisition partnership catalog-up catalog-down'),
 'label-panels':(2,3,480,'label','overview projects roster growth finances legacy'),
 'badges':(4,4,192,'badges','first-royalty profit-growth first-contract own-masters publishing partnership team wealth label-founded first-signing star-artist label-growth catalog-owned masters-recovered network empire'),
}
SCENES={'brand-scenes':'merch fashion footwear handshake commercial store signing launch','dispute-scenes':'release-delay split-dispute audit renegotiation masters company-talk distributor sponsor'}
ROOMS=['office-manager','office-law','office-label','office-boardroom','office-creative']
# The framed panels stretch badly, so their icons are also cut out alone: (left, top, right, bottom) of the panel.
ICONS={'finance-panels':(.03,.06,.26,.55),'label-panels':(.03,.03,.36,.24),'campaigns':(.02,.08,.45,.92)}
def icon(piece,box):
  w,h=piece.size;p=np.array(piece.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))).astype(float);light=p[...,:3].max(axis=2)
  lit=light>60;lab,n=ndimage.label(ndimage.binary_dilation(lit,iterations=3));m=ndimage.binary_fill_holes(ndimage.binary_closing(lit,iterations=2))
  # A corner of the frame isn't part of the icon.
  size=np.bincount(lab.ravel());size[0]=0
  for i,b in enumerate(ndimage.find_objects(lab)):
    if size[i+1]<size.max()*.3 and (b[0].start<=2 or b[1].start<=2 or b[0].stop>=lab.shape[0]-2 or b[1].stop>=lab.shape[1]-2):gone=lab==i+1;m[gone]=False;light[gone]=0
  p[...,3]=np.where(m,255,np.clip((light-30)*4,0,255));ys,xs=np.where(p[...,3]>120)
  out=Image.fromarray(p.astype('uint8')).crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1));out.thumbnail((128,128),Image.LANCZOS);return out
def save(im,path):path.parent.mkdir(parents=True,exist_ok=True);im.save(path,'WEBP',quality=86,method=4)
for name,(rows,cols,size,folder,ids) in SHEETS.items():
  im=Image.open(SRC/f'{name}.webp').convert('RGBA');a=np.array(im);a[a[...,3]<96]=0;h,w=a.shape[:2]
  lab,n=ndimage.label(a[...,3]>0,np.ones((3,3)));boxes=ndimage.find_objects(lab);cells={}
  sizes=np.bincount(lab.ravel())
  for i,b in enumerate(boxes):
    area=sizes[i+1]
    if area<30:continue
    cy,cx=(b[0].start+b[0].stop)/2,(b[1].start+b[1].stop)/2;cells.setdefault((min(rows-1,int(cy*rows/h)),min(cols-1,int(cx*cols/w))),[]).append(i+1)
  for k,id in enumerate(ids.split()):
    r,c=divmod(k,cols);parts=cells.get((r,c),[])
    if not parts:raise SystemExit(f'{name}: nothing at {r},{c}')
    biggest=max((boxes[p-1][0].stop-boxes[p-1][0].start,boxes[p-1][1].stop-boxes[p-1][1].start) for p in parts)
    if biggest[0]>h/rows*1.35 or biggest[1]>w/cols*1.35:raise SystemExit(f'{name}: pieces touch at {r},{c} {biggest}')
    keep=np.zeros(n+1,bool);keep[parts]=True;m=keep[lab];ys,xs=np.where(m);p=a.copy();p[~m]=0
    piece=Image.fromarray(p[ys.min():ys.max()+1,xs.min():xs.max()+1]);s=min(1,size/max(piece.size))
    if name in ICONS:save(icon(piece,ICONS[name]),OUT/folder/f'{id}-icon.webp')
    save(piece.resize((max(1,round(piece.width*s)),max(1,round(piece.height*s))),Image.LANCZOS),OUT/folder/f'{id}.webp')
for name,ids in SCENES.items():
  im=Image.open(SRC/f'{name}.webp').convert('RGB');cw,ch=im.width/4,im.height/2
  for k,id in enumerate(ids.split()):
    r,c=divmod(k,4);save(im.crop((round(c*cw)+3,round(r*ch)+3,round((c+1)*cw)-3,round((r+1)*ch)-3)),OUT/name.replace('-scenes','')/f'{id}.webp')
for r in ROOMS:save(Image.open(SRC/f'{r}.webp').convert('RGB'),Path('assets/backgrounds')/f'{r}.webp')
for p in sorted(SRC.glob('staff-0*.webp')):
  im=Image.open(p).convert('RGBA');a=np.array(im);a[a[...,3]<24]=0;save(Image.fromarray(a),Path('assets/staff')/p.stem/'portraits.webp')
