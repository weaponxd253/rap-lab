# Measures the three working characters (assets/looks, cut into assets/artist) and writes what it finds:
#   docs/character-system/CHARACTER_ANCHORS.json and the annotated pictures in docs/character-system/reference/.
# Nothing in those files is typed in by hand except FACE below: eyes, brows, noses, mouths and ears, read off frame 0 of each direction
# at five times size. Heads don't change shape as they walk, so every other frame is frame 0 moved, and how far is measured.
# Run: python3 scripts/character-spec.py          (needs Pillow and numpy; scipy)
#      python3 scripts/character-spec.py --check  (writes nothing; fails if the JSON no longer matches the art)
import json,re,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
OUT=Path('docs/character-system');REF=OUT/'reference'
FW,FH,PW,PH=256,384,666,667
LOOKS=['hoodie','beanie','flannel'];DIRS=['down','left','right','up'];FEET={'hoodie':372,'beanie':377,'flannel':371}
CUT=json.loads(re.search(r'ANCHORS=(\{.*?\});',Path('artist-art.js').read_text()).group(1))
FACE={
 'hoodie':[dict(eyeL=(117,61),eyeR=(142,61),brow=(130,54),nose=(130,73),mouth=(130,84),chin=(130,100),earL=(100,75),earR=(157,75)),
           dict(eye=(97,58),brow=(98,51),nose=(82,68),mouth=(85,79),chin=(88,95),ear=(131,70)),
           dict(eye=(158,58),brow=(159,51),nose=(174,68),mouth=(171,79),chin=(168,95),ear=(126,70)),
           dict(earL=(100,76),earR=(156,76),nape=(128,94))],
 'beanie':[dict(eyeL=(125,82),eyeR=(154,82),brow=(140,74),nose=(140,98),mouth=(140,109),chin=(140,129),earL=(105,90),earR=(172,90)),
           dict(eye=(98,78),brow=(97,69),nose=(80,89),mouth=(88,102),chin=(95,122),ear=(130,88)),
           dict(eye=(160,76),brow=(161,67),nose=(179,88),mouth=(172,101),chin=(166,121),ear=(129,86)),
           dict(earL=(95,94),earR=(164,94),nape=(130,114))],
 'flannel':[dict(eyeL=(117,65),eyeR=(140,65),brow=(129,57),nose=(129,76),mouth=(129,84),chin=(129,102),earL=(101,74),earR=(155,74)),
           dict(eye=(101,63),brow=(100,55),nose=(84,72),mouth=(90,84),chin=(96,100),ear=(130,71)),
           dict(eye=(156,63),brow=(156,54),nose=(173,72),mouth=(168,82),chin=(165,100),ear=(127,71)),
           dict(earL=(100,76),earR=(157,76),nape=(128,98))]}
PORTRAIT={'hoodie':dict(eyeL=(332,212),eyeR=(432,212),ear=(235,255),mouth=(395,305),chin=(395,375)),
          'beanie':dict(eyeL=(327,193),eyeR=(432,193),ear=(234,245),mouth=(394,292),chin=(389,375)),
          'flannel':dict(eyeL=(333,196),eyeR=(436,196),ear=(228,238),mouth=(401,290),chin=(398,375))}
load=lambda p:np.array(Image.open(p).convert('RGBA'))
SPR={l:load(f'assets/looks/{l}/sprite.webp') for l in LOOKS};POR={l:load(f'assets/looks/{l}/portraits.webp') for l in LOOKS}
def cell(a,r,k):return a[r*FH:r*FH+FH,k*FW:k*FW+FW]
LAY={}
def layer(n):
    if n not in LAY:LAY[n]=load(f'assets/artist/{n}.webp')
    return LAY[n]
def box(a,t=60):
    m=a[...,3]>t;y=np.where(m.any(1))[0];x=np.where(m.any(0))[0];return [int(x[0]),int(y[0]),int(x[-1]),int(y[-1])] if len(x) else None
def head_shift(l,r,k):
    """How far the head has moved since frame 0 of this direction: the move that makes the two pictures match best."""
    if k==0:return (0,0)
    a,b=cell(SPR[l],r,0).astype(int),cell(SPR[l],r,k).astype(int);y1=FACE[l][r].get('chin',FACE[l][r].get('nape'))[1]-6;best=None
    for dx in range(-14,15):
        for dy in range(-6,7):
            p=a[8:y1,60:196];q=b[8+dy:y1+dy,60+dx:196+dx]
            d=(np.abs(p[...,:3]*(p[...,3:]>60)-q[...,:3]*(q[...,3:]>60)).sum(2)+((p[...,3]>60)!=(q[...,3]>60))*250).mean()
            if best is None or d<best[0]:best=(d,dx,dy)
    return best[1:]
def blobs(a,least):
    q,n=nd.label(a[...,3]>60);out=[]
    for i,s in enumerate(nd.find_objects(q)):
        m=q[s]==i+1
        if m.sum()<least:continue
        y,x=np.where(m);out.append(dict(centre=[int(round(x.mean()+s[1].start)),int(round(y.mean()+s[0].start))],bottom=int(s[0].stop-1),size=int(m.sum())))
    return sorted(out,key=lambda o:o['centre'][0])
STEP=['stand','step A','stand','step B']
def frame(l,r,k):
    c=cell(SPR[l],r,k);b=box(c);dx,dy=head_shift(l,r,k);f={n:[p[0]+dx,p[1]+dy] for n,p in FACE[l][r].items()};cx,cy,wx,wy=CUT[l][r*4+k]
    t=cell(layer(f'{l}-top'),r,k)[...,3]>60;y=cy+30;x=np.where(t[y-1:y+2].any(0))[0]
    return dict(index=r*4+k,direction=DIRS[r],step=k,pose=STEP[k],bounds=b,baseline=b[3],headShift=[dx,dy],crown=b[1],join={'neck':[cx,cy],'waist':[wx,wy]},face=f,
        shoulders=[[int(x[0]),y],[int(x[-1]),y]],hands=[h['centre'] for h in blobs(cell(layer(f'{l}-hands'),r,k),90)],
        feet=[[s['centre'][0],s['bottom']] for s in blobs(cell(layer(f'{l}-shoes'),r,k),200)])
def head_size(l):
    f=FACE[l][0];s=FACE[l][1];up=f['chin'][1]-f['eyeL'][1]
    return dict(eyeToChin=up,skullTopToChin=up*2,earToEar=f['earR'][0]-f['earL'][0],eyeSpacing=f['eyeR'][0]-f['eyeL'][0],sideEyeToChin=s['chin'][1]-s['eye'][1],sideNoseToEar=abs(s['ear'][0]-s['nose'][0]))
def hat_fit():
    """Where the working knit cap sits, from the neck join the renderer lines layers up by, and from the eyes."""
    out={}
    for r,d in enumerate(DIRS):
        c=cell(layer('beanie-hat'),r,0);b=box(c);nx,ny=CUT['beanie'][r*4][:2];m=c[...,3]>60;mid=int(round(nx));low=np.where(m[:,mid-3:mid+4].any(1))[0].max();f=FACE['beanie'][r];e=f.get('eyeL') or f.get('eye')
        o=dict(boxFromNeck=[round(b[0]-nx),b[1]-ny,round(b[2]-nx),b[3]-ny],size=[b[2]-b[0]+1,b[3]-b[1]+1],edgeAtNeckCentre=int(low-ny));
        if e:x=e[0];o['edgeAboveEye']=int(e[1]-np.where(m[:,x-2:x+3].any(1))[0].max())
        out[d]=o
    return out
def measure():
    J=dict(note='Made by scripts/character-spec.py from the working art. Do not edit: run the script. Coordinates are pixels from the top left of a frame, x to the right, y down.',version=1,
        sheet=dict(width=1024,height=1536,frameWidth=FW,frameHeight=FH,columns=4,rows=4,directions={d:i for i,d in enumerate(DIRS)},steps=STEP,frameRate=7,loop=True,standFrame=0,origin=dict(x=.5,y='feetY / 384')),
        portrait=dict(width=2000,height=667,frameWidth=PW,frameHeight=PH,frames=['neutral','pleased','skeptical'],unusedRight=2,anchors={}),
        definitions=dict(neck='join.neck: what the renderer lines the head and the top up by. y is the chin (from behind, the collar). x is the middle of the neck from the front and back, the middle of the head from the side.',
            waist='join.waist: what the renderer lines the top and the trousers up by: the middle of the waistband, where cloth meets cloth.',shoulders='The outline of the top 30 px below the chin.',crown='The highest pixel of the figure, hair or hat included.',
            baseline='The lowest pixel of the figure in this frame.',feetY='Where the floor is, for the whole sheet: the standing frame facing you. The engine puts this row on the ground.',face='Read by eye in frame 0, then moved by headShift, which is measured.',skullTop='Not visible under hair: taken as the same distance above the eyes as the chin is below them.'),
        characters={},heads={},families={})
    for l in LOOKS:
        J['characters'][l]=dict(sprite=f'assets/looks/{l}/sprite.webp',portraits=f'assets/looks/{l}/portraits.webp',feetY=FEET[l],family='M1',head='H2' if l=='beanie' else 'H1',headSize=head_size(l),frames=[frame(l,r,k) for r in range(4) for k in range(4)])
        J['portrait']['anchors'][l]=dict(bounds=box(POR[l][:,:PW]),**{k:list(v) for k,v in PORTRAIT[l].items()})
    for h in ['H1','H2']:
        who=[l for l in LOOKS if J['characters'][l]['head']==h];S=[J['characters'][l]['headSize'] for l in who]
        J['heads'][h]=dict(characters=who,**{k:[min(s[k] for s in S),max(s[k] for s in S)] for k in S[0]})
    J['hatFit']=dict(H2=dict(art='assets/artist/beanie-hat.webp',**hat_fit()))
    F=[f for c in J['characters'].values() for f in c['frames']];st=[f for f in F if f['step']%2==0]
    J['families']['M1']=dict(characters=LOOKS,standingHeight=[min(f['baseline']-f['crown']+1 for f in st),max(f['baseline']-f['crown']+1 for f in st)],
        frontWidth=[min(f['bounds'][2]-f['bounds'][0]+1 for f in st if f['direction']=='down'),max(f['bounds'][2]-f['bounds'][0]+1 for f in st if f['direction']=='down')],
        neckToWaist=[min(f['join']['waist'][1]-f['join']['neck'][1] for f in st),max(f['join']['waist'][1]-f['join']['neck'][1] for f in st)],waistToFloor=[min(c['feetY']-c['frames'][0]['join']['waist'][1] for c in J['characters'].values()),max(c['feetY']-c['frames'][0]['join']['waist'][1] for c in J['characters'].values())],
        crownRow=[min(f['crown'] for f in F),max(f['crown'] for f in F)],baselineRow=[min(f['baseline'] for f in F),max(f['baseline'] for f in F)],feetY=[min(FEET.values()),max(FEET.values())])
    return J
# ---------- pictures ----------
BG=(38,40,50);C=dict(bounds=(120,130,150),face=(255,214,90),join=(90,230,255),shoulders=(255,140,60),hands=(120,255,140),feet=(255,90,120),hat=(200,120,255))
def font(n):
    try:return ImageFont.load_default(n)
    except TypeError:return ImageFont.load_default()
def dot(d,x,y,c,r=4):d.ellipse((x-r,y-r,x+r,y+r),fill=c,outline=(0,0,0))
def put(o,a,x,y,z):i=Image.fromarray(a).resize((int(a.shape[1]*z),int(a.shape[0]*z)),Image.NEAREST if z>=2 else Image.LANCZOS);o.paste(i,(int(x),int(y)),i)
def save(o,n):REF.mkdir(parents=True,exist_ok=True);o.save(REF/f'{n}.webp','WEBP',quality=86,method=6)
def key(d,x,y,rows):
    for c,t in rows:dot(d,x,y+8,C[c],6);d.text((x+14,y),t,fill=(230,232,240),font=font(16));x+=26+int(d.textlength(t,font=font(16)))
def sheets(J):
    z=1.25;w,h=int(FW*z),int(FH*z)
    for l,c in J['characters'].items():
        o=Image.new('RGB',(w*4+90,h*4+80),BG);d=ImageDraw.Draw(o);d.text((90,8),f'{l}: joints and boundaries in all sixteen frames. Family {c["family"]}, head {c["head"]}, floor at y {c["feetY"]}.',fill=(255,255,255),font=font(20))
        key(d,96,40,[('face','eyes, ears, nose, mouth, chin'),('join','neck and waist joins'),('shoulders','shoulders'),('hands','hands'),('feet','feet'),('bounds','figure edge and floor')])
        for f in c['frames']:
            r,k=divmod(f['index'],4);x0,y0=90+k*w,80+r*h;put(o,cell(SPR[l],r,k),x0,y0,z);P=lambda p:(x0+p[0]*z,y0+p[1]*z);b=f['bounds'];d.rectangle((x0,y0,x0+w-1,y0+h-1),outline=(62,66,82));d.rectangle((*P(b[:2]),*P(b[2:])),outline=C['bounds']);d.line((x0,y0+c['feetY']*z,x0+w,y0+c['feetY']*z),fill=C['feet'])
            for p in f['face'].values():dot(d,*P(p),C['face'],3)
            for p in f['shoulders']:dot(d,*P(p),C['shoulders'])
            for p in f['hands']:dot(d,*P(p),C['hands'])
            for p in f['feet']:dot(d,*P(p),C['feet'])
            a,b2=P(f['join']['neck']),P(f['join']['waist']);d.line((*a,*b2),fill=C['join']);dot(d,*a,C['join']);dot(d,*b2,C['join'])
            d.text((x0+6,y0+4),f'{f["index"]}  {f["pose"]}',fill=(255,255,255),font=font(15))
            if k==0:d.text((8,y0+h/2),f['direction'],fill=(255,255,255),font=font(20))
        save(o,f'anchors-{l}')
    # who is how big
    o=Image.new('RGB',(3*400+60,700),BG);d=ImageDraw.Draw(o);d.text((16,8),'One body family, two head sizes. Lines: crown, eyes, chin, waist, floor. Characters stand on their own floor row.',fill=(255,255,255),font=font(20))
    for i,(l,c) in enumerate(J['characters'].items()):
        f=c['frames'][0];x0,y0=30+i*400,48;y0+=int((377-c['feetY'])*1.55);put(o,cell(SPR[l],0,0),x0,y0,1.55);s=c['headSize']
        for n,y,q in [('crown',f['crown'],'bounds'),('eyes',f['face']['eyeL'][1],'face'),('chin',f['face']['chin'][1],'face'),('waist',f['join']['waist'][1],'join'),('floor',c['feetY'],'feet')]:yy=y0+y*1.55;d.line((x0,yy,x0+395,yy),fill=C[q]);d.text((x0+322,yy-18),f'{n} {y}',fill=C[q],font=font(15))
        d.text((x0,668),f'{l}: head {c["head"]}. Eye to chin {s["eyeToChin"]}, ear to ear {s["earToEar"]}',fill=(255,255,255),font=font(16))
    save(o,'proportions')
    # movement
    o=Image.new('RGB',(4*300+40,4*250+60),BG);d=ImageDraw.Draw(o);d.text((16,8),'Movement: frames 0, 1, 2, 3 at 7 a second. Standing outline in white over each step; the head slides, it never changes shape.',fill=(255,255,255),font=font(18))
    for r in range(4):
        for k in range(4):
            x0,y0=20+k*300,50+r*250;put(o,cell(SPR['flannel'],r,k),x0+60,y0,.62);m=cell(SPR['flannel'],r,0)[...,3]>60;e=np.zeros((FH,FW,4),np.uint8);e[m&~nd.binary_erosion(m,iterations=2)]=(255,255,255,170);put(o,e,x0+60,y0,.62);f=J['characters']['flannel']['frames'][r*4+k]
            d.line((x0+40,y0+371*.62,x0+250,y0+371*.62),fill=C['feet']);d.text((x0,y0+4),f'{DIRS[r]} {k}\n{STEP[k]}\nhead {f["headShift"][0]:+d},{f["headShift"][1]:+d}',fill=(255,255,255),font=font(14))
    save(o,'movement')
    # hats
    z=2.4;o=Image.new('RGB',(int(4*140*z)+40,3*int(150*z)+130),BG);d=ImageDraw.Draw(o);d.text((16,8),'Hat placement. Purple: the working knit cap where the renderer puts it on each head (box and edge). Yellow: eyes. Blue: the neck join it hangs from.',fill=(255,255,255),font=font(20));d.text((16,34),'The cap was painted for the beanie character\'s larger head (H2). On the two H1 heads it is the same size, so it comes lower and wider.',fill=(230,232,240),font=font(18))
    for i,l in enumerate(['beanie','hoodie','flannel']):
        for r in range(4):
            x0,y0=20+int(r*140*z),70+int(i*150*z);nx,ny=CUT[l][r*4][:2];hx,hy=CUT['beanie'][r*4][:2];dx,dy=round(nx-hx),round(ny-hy);ox,oy=int(nx)-70,ny-124;base=np.zeros((FH+80,FW+80,4),np.uint8);src=cell(SPR[l],r,0) if l=='beanie' else cell(layer(f'{l}-face'),r,0);base[40:40+FH,40:40+FW]=src
            put(o,base[40+oy:40+oy+144,40+ox:40+ox+136],x0,y0,z);hat=np.zeros((FH+80,FW+80,4),np.uint8);hat[40+dy:40+dy+FH,40+dx:40+dx+FW]=cell(layer('beanie-hat'),r,0)
            if l!='beanie':put(o,hat[40+oy:40+oy+144,40+ox:40+ox+136],x0,y0,z)
            P=lambda p:(x0+(p[0]-ox)*z,y0+(p[1]-oy)*z);b=box(hat);b=[b[0]-40,b[1]-40,b[2]-40,b[3]-40];d.rectangle((*P(b[:2]),*P(b[2:])),outline=C['hat'],width=2)
            for n in ('eyeL','eyeR','eye'):
                if n in FACE[l][r]:dot(d,*P(FACE[l][r][n]),C['face'],4)
            dot(d,*P((nx,ny)),C['join'],5);d.text((x0+4,y0),f'{l} {DIRS[r]}  head {J["characters"][l]["head"]}',fill=(255,255,255),font=font(16))
    save(o,'hat-placement')
    # layers
    names=[('shoes','1 shoes'),('legs','2 trousers'),('back','3 inside of collar'),('face','4 head'),('hair','5 hair'),('hat','6 hat'),('tee','7 T-shirt'),('chain','8 chain'),('top','9 top'),('zip','10 zip'),('hands','11 hands')]
    o=Image.new('RGB',(12*170+20,340*2+60),BG);d=ImageDraw.Draw(o);d.text((16,8),'What is drawn first to last. Standing and mid-step, each layer alone in its own place in the frame.',fill=(255,255,255),font=font(20))
    for q,k in enumerate([0,1]):
        for i,(n,t) in enumerate(names):
            src=f'{"flannel" if n=="hair" else "beanie"}-{n}';put(o,cell(layer(src),0,k),10+i*170,60+q*335,.66);d.rectangle((10+i*170,60+q*335,10+i*170+168,60+q*335+253),outline=(62,66,82));d.text((14+i*170,40+q*335),t,fill=(255,255,255),font=font(15))
        put(o,cell(SPR['beanie'],0,k),10+11*170,60+q*335,.66);d.text((14+11*170,40+q*335),'all together',fill=(255,255,255),font=font(15))
    save(o,'layers')
    # portraits
    o=Image.new('RGB',(3*670,PH+60),BG);d=ImageDraw.Draw(o);d.text((16,8),'Dialogue portraits: the chin is on the same spot in all three, within 9 px across and 0 px down. That is why layers can be swapped without moving them.',fill=(255,255,255),font=font(20))
    for i,l in enumerate(LOOKS):
        put(o,POR[l][:,:PW],i*670,50,1);A=J['portrait']['anchors'][l]
        for n,p in PORTRAIT[l].items():dot(d,i*670+p[0],50+p[1],C['face'],6);d.text((i*670+p[0]+9,50+p[1]-9),f'{n} {p[0]},{p[1]}',fill=(255,255,255),font=font(15),stroke_width=2,stroke_fill=(0,0,0))
        b=box(layer('beanie-hat-p')[:,:PW]);d.rectangle((i*670+b[0],50+b[1],i*670+b[2],50+b[3]),outline=C['hat'],width=2)
    save(o,'portraits')
def bodies():
    """The twelve supplied body references beside the working character, all the same height."""
    src=Path('content/art/phase11/fashion');H=430;o=Image.new('RGB',(13*150+30,H+150),BG);d=ImageDraw.Draw(o);d.text((16,8),'Body references at the same height as the working character. Good for build and shoulder width; the heads are too small to use as sprites.',fill=(255,255,255),font=font(20))
    def one(i,a,top,chin,label):
        b=box(a);a=a[b[1]:b[3]+1,b[0]:b[2]+1];z=H/a.shape[0];w=int(a.shape[1]*z);im=Image.fromarray(a).resize((w,H),Image.LANCZOS);x=20+i*150;o.paste(im,(x+(150-w)//2,60),im);y=60+(chin-b[1])*z;d.line((x,y,x+146,y),fill=C['face'],width=2);n=(b[3]-top+1)/(chin-top)
        d.text((x+4,H+66),f'{label}\n{n:.1f} heads tall',fill=(255,255,255),font=font(15))
    one(0,cell(SPR['flannel'],0,0),FACE['flannel'][0]['eyeL'][1]*2-FACE['flannel'][0]['chin'][1],FACE['flannel'][0]['chin'][1],'working sprite')
    fits=[['M1 slim','M1 average','M2 muscular','M2 broad','M3 heavyset','tall, no fit yet'],['F1 slim','F1 average','F2 athletic','F2 curvy','F3 full-figured','tall, no fit yet']];i=1
    for n in (1,2):
        a=load(src/f'bodies-{n}.webp');h,w=a.shape[:2]
        for r in range(2):
            for c in range(3):
                q=a[r*h//2:(r+1)*h//2,c*w//3:(c+1)*w//3].copy();lab,_=nd.label(q[...,3]>60);z=np.bincount(lab.ravel());z[0]=0;q[lab!=z.argmax()]=0;t=box(q)[1];chin=t+(91 if n==1 else 83)   # read by eye: every head on a sheet is the same size
                one(i,q,t,chin,fits[n-1][r*3+c]);i+=1
    save(o,'body-reference')
def dump(J):
    t=json.dumps(J,indent=1);return re.sub(r'\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]',lambda m:'['+re.sub(r'\s+','',m.group(1)).replace(',',', ')+']',t)+'\n'
if __name__=='__main__':
    J=measure();t=dump(J);p=OUT/'CHARACTER_ANCHORS.json'
    if '--check' in sys.argv:
        same=p.exists() and json.loads(p.read_text())==json.loads(t);print('Anchors match the art.' if same else 'CHARACTER_ANCHORS.json is out of date: run python3 scripts/character-spec.py');sys.exit(0 if same else 1)
    OUT.mkdir(parents=True,exist_ok=True);p.write_text(t);sheets(J);bodies();print('Wrote',p,'and',len(list(REF.glob('*.webp'))),'pictures')
