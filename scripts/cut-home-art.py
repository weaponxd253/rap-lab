# Cuts the Phase 11 home art (content/art/phase11/homes, kept as delivered) into what the game loads (assets/homes).
# Run: python3 scripts/cut-home-art.py   (needs Pillow)
from pathlib import Path
from PIL import Image,ImageDraw
SRC,OUT=Path('content/art/phase11/homes'),Path('assets/homes')
OUT.mkdir(parents=True,exist_ok=True)
def save(im,path,q=86):path.parent.mkdir(parents=True,exist_ok=True);im.save(path,'WEBP',quality=q,method=6)
HOMES=['loft','townhouse','hills','penthouse','estate']
for h in HOMES:save(Image.open(SRC/f'{h}-room.webp').convert('RGB'),OUT/f'{h}-room.webp')
for h in ['apartment',*HOMES]:save(Image.open(SRC/f'{h}-exterior.webp').convert('RGB').resize((800,450),Image.LANCZOS),OUT/f'{h}-exterior.webp')
save(Image.open(SRC/'realtor.webp'),Path('assets/npcs/realtor/portraits.webp'))
sheet=Image.open(SRC/'property-icons.webp').convert('RGBA');w,h=sheet.size
for k,n in enumerate('rent mortgage insured buy upgrade payment prestige rest studio privacy moving deed'.split()):
  r,c=divmod(k,4);p=sheet.crop((c*w//4,r*h//3,(c+1)*w//4,(r+1)*h//3));p=p.crop(p.getchannel('A').point(lambda a:255 if a>40 else 0).getbbox());p.thumbnail((128,128),Image.LANCZOS);save(p,OUT/'icons'/f'{n}.webp')
# Small things the new rooms don't have, taken from the rooms that do; and the chairs, which stand in front of the desk's computer.
def cut(src,points,name):
  im=Image.open(src).convert('RGB');xs,ys=[p[0] for p in points],[p[1] for p in points];box=(min(xs),min(ys),max(xs)+1,max(ys)+1)
  m=Image.new('L',(im.width*4,im.height*4));ImageDraw.Draw(m).polygon([(x*4+2,y*4+2) for x,y in points],fill=255);im.putalpha(m.resize(im.size,Image.LANCZOS));save(im.crop(box),OUT/'props'/f'{name}.webp',92)
cut('assets/backgrounds/bedroom.webp',[(981,487),(1006,482),(1029,486),(1052,482),(1072,486),(1086,511),(1062,514),(1034,514),(1001,515),(995,512)],'notebook')
cut(SRC/'loft-room.webp',[(1360,486),(1470,486),(1470,534),(1360,534)],'records')
CHAIRS={'townhouse':[(1077,447),(1156,447),(1162,453),(1162,478),(1071,478),(1071,453)],
 'hills':[(1319,381),(1384,381),(1390,387),(1390,434),(1313,434),(1313,387)],
 'penthouse':[(1176,440),(1220,440),(1226,446),(1227,470),(1168,470),(1170,446)],
 'estate':[(1070,466),(1117,466),(1122,471),(1122,492),(1065,492),(1066,471)]}
for h,p in CHAIRS.items():cut(SRC/f'{h}-room.webp',p,f'chair-{h}')
