# Blank faces to paint over, for face paint that is drawn rather than coded (docs/character-system/templates/README.md).
#   python3 scripts/face-templates.py
# Every close-up shares this angle, so one design fits all twelve faces. A template is the square 320 pixels wide at 150,40 of a close-up, five times the size.
import importlib.util,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
spec=importlib.util.spec_from_file_location('masks','scripts/makeup-masks.py');mm=importlib.util.module_from_spec(spec);spec.loader.exec_module(mm)
OUT=Path('docs/character-system/templates');X0,Y0,N,Z=150,40,320,5;GREEN=(0,255,0)
def face(name,e):
    a=np.array(Image.open(mm.A/f'{name}-face-p.webp').convert('RGBA'))[Y0:Y0+N,e*666+X0:e*666+X0+N].copy();a[...,3]=np.where(a[...,3]>60,255,0)
    solid=a[...,3:]/255.;pre=Image.fromarray((a[...,:3]*solid).astype(np.uint8)).resize((N*Z,)*2,Image.LANCZOS);al=Image.fromarray(a[...,3]).resize((N*Z,)*2,Image.LANCZOS)
    k=np.array(al).astype(float)[...,None]/255;c=np.clip(np.array(pre)/np.maximum(k,.02),0,255);hard=k>.5;return Image.fromarray(np.where(hard,c,GREEN).astype(np.uint8))
def guide(name,e):
    im=face(name,e).convert('RGBA');a=np.array(Image.open(mm.A/f'{name}-face-p.webp').convert('RGBA'))[:,e*666:e*666+666];h=np.array(Image.open(mm.A/f'{name}-hair-p.webp').convert('RGBA'))[...,3][:,e*666:e*666+666];M=mm.closeup(name,e,a,h);up=lambda q:np.array(Image.fromarray((q[Y0:Y0+N,X0:X0+N]*255).astype(np.uint8)).resize((N*Z,)*2,Image.BICUBIC))/255.
    o=np.array(im).astype(float)
    def tint(q,c,s):o[...,:3]=o[...,:3]*(1-up(q)[...,None]*s)+np.array(c)*up(q)[...,None]*s
    eyes=np.zeros(a.shape[:2])
    for far in(0,1):eyes=np.maximum(eyes,mm.eye(a,mm.EYE[name][far+(2 if e==2 else 0)])[4])
    tint(np.maximum(eyes,mm.mouth(a)),(255,40,40),.75);tint(M['lips']*1.,(255,170,0),.5);im=Image.fromarray(o.astype(np.uint8));d=ImageDraw.Draw(im);p=lambda x,y:((x-X0)*Z,(y-Y0)*Z)
    # Down the middle of the face as it turns away: forehead, bridge, tip of the nose, lips, chin.
    ex,ey=mm.EYE[name][0][2];fx=mm.EYE[name][1][0][0];(lx,ly,rx,ry,top,bot)=mm.AT[name][e]
    mid=mm.smooth([(ex+(fx-ex)*.36,112),((ex+fx)/2+4,ey-12),(400,262),(lx+(rx-lx)*.67,(top+bot)/2),(lx+(rx-lx)*.63,348)],120)
    for i in range(0,len(mid)-1,2):d.line([p(*mid[i]),p(*mid[i+1])],fill=(0,220,255,255),width=5)
    return im
if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    for n,w in(('f1','woman'),('m1','man')):
        for e,x in((0,'calm'),(1,'smile'),(2,'angry')):face(n,e).save(OUT/f'face-{w}-{x}.png',optimize=True)
    S=900;o=Image.new('RGB',(S*2,S*2+250),'#15171b');d=ImageDraw.Draw(o)
    for i,(n,e) in enumerate((('f1',0),('f1',1),('m1',0),('m1',2))):o.paste(guide(n,e).convert('RGB').resize((S,S),Image.LANCZOS),((i%2)*S,(i//2)*S))
    f=ImageFont.truetype(next(q for q in('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf') if Path(q).exists()),30)
    for i,(c,t) in enumerate(((( 255,40,40),'Red: eyes and teeth. Leave empty. The game keeps them clean anyway.'),((255,170,0),'Orange: lips. Paint here moves when the artist smiles, so big mouth designs need a smile version.'),((0,220,255),'Blue dashes: the middle of the face. Center noses, stripes and halves on it.'),((0,255,0),'Green: background. Return only the paint, on this green or see-through.'))):
        d.rectangle((40,S*2+28+i*54,76,S*2+64+i*54),fill=c);d.text((96,S*2+28+i*54),t,font=f,fill='#f2f2f2')
    o.save(OUT/'guide.png',optimize=True);print(*sorted(q.name for q in OUT.glob('*.png')))
