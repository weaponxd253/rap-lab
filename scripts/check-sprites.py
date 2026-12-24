# Checks character art against docs/character-system/ before it goes into the game (SPRITE_VALIDATION_GUIDE.md).
#   python3 scripts/check-sprites.py                         everything already in assets/looks and assets/artist
#   python3 scripts/check-sprites.py new/sprite.webp         one file: what it is comes from its name, or say --kind
#   --kind look | portrait | layer     --slot hat, hair, top...     --head H1 | H2     --fit M1     --floor 372     --json
# Exit code 1 if anything fails. A warning is something to look at; it doesn't fail.
import argparse,json,re,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D=Path(__file__).resolve().parent.parent/'docs/character-system';A=json.loads((D/'CHARACTER_ANCHORS.json').read_text());K=json.loads((D/'CLOTHING_COMPATIBILITY.json').read_text());LIM=K['limits'];DIRS=list(A['sheet']['directions'])
FW,FH,PW,PH=256,384,666,667;SLOTS=[*K['layers'],'skin','plain','under','hang'];HEADWORN={'face','hair','hat','under','hang'}
def crown(m):y=np.where(m)[0].min();return m[y:y+36]   # hair that hangs: only the top of the head has to hold still
HANGS={'curls-hair','lob-hair','bob-hair','braids-hair','longlocs-hair','longbraids-hair','longcurls-hair','straight-hair'}   # swing with the step
CUTS='waves taper flattop afro cornrows twists wavy slick coils bigafro crop curls lob bob bun braids longlocs longbraids longcurls straight'.split()
def box(m):y=np.where(m.any(1))[0];x=np.where(m.any(0))[0];return (int(x[0]),int(y[0]),int(x[-1]),int(y[-1])) if len(x) else None
def iou(a,b):u=(a|b).sum();return float((a&b).sum()/u) if u else 1.
def slid(a,b,n=10):
    """How alike two outlines are once one is slid over the other."""
    p,q=box(a),box(b)
    if not p or not q:return 1. if p==q else 0.
    return max(iou(a,np.roll(b,(p[1]-q[1]+y,p[0]-q[0]+x),(0,1))) for x in range(-3,4) for y in range(-3,4))
def pieces(m,least):q,n=nd.label(m,np.ones((3,3)));z=np.bincount(q.ravel());return int((z[1:]>least).sum())
class Report:
    def __init__(s,name):s.name,s.fails,s.warns,s.facts=name,[],[],{}
    def need(s,ok,why):
        if not ok:s.fails.append(why)
        return ok
    def look(s,ok,why):
        if not ok:s.warns.append(why)
def common(R,im,w,h,layer=False):
    if not R.need(im.size==(w,h),f'size is {im.size[0]}×{im.size[1]}, needs {w}×{h}'):return None
    if not R.need(im.mode=='RGBA','has no transparency'):return None
    a=np.array(im);al=a[...,3];R.need((al<10).mean()>.25,'the background isn\'t transparent');solid=(al>60).sum()
    soft=float(((al>25)&(al<200)).sum()/max(1,solid));R.facts['soft edge pixels']=round(soft,3)
    if not layer:R.need(soft<=LIM['softPixels'],f'{soft:.0%} of it is see-through: a halo, a shadow or a blurred edge')
    return a
def sprite(R,im,fit,floor):
    a=common(R,im,A['sheet']['width'],A['sheet']['height'])
    if a is None:return
    L=LIM.get(fit);m=a[...,3]>60;F=[[m[r*FH:r*FH+FH,k*FW:k*FW+FW] for k in range(4)] for r in range(4)];B=[[box(f) for f in row] for row in F]
    if not R.need(all(b for row in B for b in row),'a frame is empty'):return
    floor=floor or max(B[0][0][3],B[0][2][3])+1;R.facts['floor']=floor
    for r,d in enumerate(DIRS):
        for k in range(4):
            f,b,n=F[r][k],B[r][k],f'{d} {k}';edge=int(f[:,0].sum()+f[:,-1].sum()+f[0].sum()+f[-1].sum());R.need(edge<=LIM['edgePixels'],f'{n}: touches the edge of its frame, so it will be cut off or show in the next one')
            R.need(pieces(f,LIM['crumb'])==1,f'{n}: in {pieces(f,LIM["crumb"])} pieces')
            if L:
                lim=L['standFloor' if k%2==0 else 'stepFloor'];R.need(abs(b[3]-floor)<=lim,f'{n}: feet at row {b[3]}, the floor is {floor} (within {lim})');R.need(L['crownRow'][0]<=b[1]<=L['crownRow'][1],f'{n}: top of the figure at row {b[1]}, needs {L["crownRow"][0]} to {L["crownRow"][1]}')
                if k%2==0:h=b[3]-b[1]+1;R.need(L['standingHeight'][0]<=h<=L['standingHeight'][1],f'{n}: {h} px tall, needs {L["standingHeight"][0]} to {L["standingHeight"][1]}')
                if r==0 and k%2==0:w=b[2]-b[0]+1;R.need(L['frontWidth'][0]<=w<=L['frontWidth'][1],f'{n}: {w} px wide, needs {L["frontWidth"][0]} to {L["frontWidth"][1]}')
        s=slid(F[r][0],F[r][2]);R.need(s>=LIM['standsAlike'],f'{d}: frames 0 and 2 should be the same standing pose ({s:.0%} alike)')
        for k in (1,3):s=slid(F[r][0],F[r][k]);R.need(s<=LIM['stepsDiffer'],f'{d} {k}: hardly moves from the standing pose ({s:.0%} alike)')
        R.look(slid(F[r][1],F[r][3])<.97,f'{d}: the two steps are the same picture')
    # Which way they look: from the side, skin is on the side of the face.
    c=a[...,:3].astype(int);skin=m&(c[...,0]-c[...,2]>35)&(c[...,0]>70)&(c[...,0]>c[...,1])
    for r,want in ((1,-1),(2,1)):
        b=B[r][0];h=(slice(r*FH+b[1],r*FH+b[1]+95),slice(0,FW));y,x=np.where(skin[h]);hx=np.where(m[h].any(0))[0]
        if len(x)>200:off=x.mean()-(hx[0]+hx[-1])/2;R.need(off*want>0,f'the {DIRS[r]} row faces the other way: rows go {", ".join(DIRS)}')
def portrait(R,im):
    a=common(R,im,A['portrait']['width'],A['portrait']['height'])
    if a is None:return
    m=a[...,3]>60;F=[m[:,k*PW:k*PW+PW] for k in range(3)]
    for f,n in zip(F,A['portrait']['frames']):
        b=box(f)
        if not R.need(b,f'{n} is empty'):return
        R.need(b[3]>=LIM['portraitBottom'],f'{n}: floats {PH-1-b[3]} px above the bottom edge');R.need(pieces(f,300)==1,f'{n}: in more than one piece')
    for k in (1,2):
        s=slid(F[0],F[k]);R.need(s>=LIM['expressionsBody'],f'{A["portrait"]["frames"][k]}: the head or body moved ({s:.0%} alike). Only the face changes');d=np.abs(a[:,:PW,:3].astype(int)-a[:,k*PW:k*PW+PW,:3])[F[0]&F[k]].mean();R.need(d>.8,f'{A["portrait"]["frames"][k]}: the same picture as neutral')
def layer(R,im,slot,head,port,brim=False):
    a=common(R,im,*((2000,667) if port else (1024,1536)),True)
    if a is None:return
    R.need(slot in SLOTS,f'"{slot}" isn\'t a layer: {", ".join(SLOTS)}');m=a[...,3]>60;c=a[...,:3][m].astype(float)
    if len(c):mid=float(np.percentile(c@[.299,.587,.114],60));R.facts['lightness']=round(mid);R.look(18<=mid<=235 or slot=='hair','very dark or very pale: a new color will lose the folds')
    if port and slot=='face':R.need(all((a[:,k*PW:k*PW+PW,3]==254).sum()>=60 for k in range(3)),'the whites of the eyes are not marked: run scripts/mark-eyes.py')
    if port and slot=='face' and Path(R.name).stem[0]=='f' and Path(R.name).stem[1:2].isdigit():R.need((a[:,PW:2*PW,3]==252).sum()>=350,'the teeth in the smile are not marked: run scripts/mark-eyes.py')
    if port:R.need(all(m[:,k*PW:k*PW+PW].any() for k in range(3)),'missing from one of the three expressions');return
    if slot=='face':R.need(all((a[r*FH:r*FH+FH,k*FW:k*FW+FW,3]==254).sum()>=3 for r in range(3) for k in range(4)),'the whites of the eyes are not marked: run scripts/mark-eyes.py')
    F=[[m[r*FH:r*FH+FH,k*FW:k*FW+FW] for k in range(4)] for r in range(4)]
    if slot in HEADWORN:
        for r,d in enumerate(DIRS):
            if F[r][0].sum()<300:continue
            for k in (1,2,3):
                R.need(F[r][k].any(),f'{d} {k}: missing')
                if slot!='hair' or F[r][0].sum()>1500:s=slid(*(crown(f) if Path(R.name).stem in HANGS else f for f in (F[r][0],F[r][k])));R.need(s>=LIM['headRigid'],f'{d} {k}: changes shape as they walk ({s:.0%} alike). Heads only slide')
    if slot=='hat':
        fit=A['hatFit'].get(head)
        if brim:return   # a brim goes where it likes; the knit cap is the one the fitting line is for
        if not fit:R.warns.append(f'no working hat on head {head} to compare with yet: check it by eye on the hat placement sheet');return
        who=A['characters'][K['heads'][head]['characters'][0]]
        for r,d in enumerate(DIRS):
            b=box(F[r][0]);nx,ny=who['frames'][r*4]['join']['neck'];g=[round(b[0]-nx),b[1]-ny,round(b[2]-nx),b[3]-ny];w=fit[d]['boxFromNeck']
            if not R.need(b,f'{d}: no hat'):continue
            for i,s in ((0,'left side'),(2,'right side'),(3,'lower edge')):R.need(abs(g[i]-w[i])<=LIM['hatFit'] or i!=3 and slot=='brim',f'{d}: {s} is {g[i]-w[i]:+d} px from the fitting line')
def check(path,kind=None,slot=None,head='H1',fit='M1',floor=None):
    p=Path(path);R=Report(str(path));n=p.stem;port=n.endswith('-p') or n=='portraits'
    try:im=Image.open(p);im.load()
    except Exception as e:R.fails.append(f'can\'t be opened: {e}');return R
    kind=kind or ('look' if n=='sprite' else 'portrait' if n=='portraits' else 'layer')
    if kind=='look':sprite(R,im,fit,floor)
    elif kind=='portrait':portrait(R,im)
    else:
        name=re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*?-([a-z]+?)(-p)?',n);R.need(name,'name should be <shape>-<layer>.webp, small letters, -p at the end for a close-up');layer(R,im,slot or (name and name.group(1)) or '',head,port,p.stem.split('-')[0] in ('cap','flat','bucket','field',*CUTS))
    return R
def masks(p):
    """Where makeup goes on one face (makeup-masks.py): on the face, off the eyes and teeth, and nothing from behind."""
    R=Report(p.name);near=p.stem.endswith('-p');f=np.array(Image.open(p.with_name(p.name.split('-')[0]+('-face-p' if near else '-face')+'.webp')).convert('RGBA'))[...,3];im=Image.open(p).convert('RGB')
    if not R.need(im.size==f.shape[::-1],f'size is {im.size}, the face is {f.shape[::-1]}'):return R
    k=np.array(im);any_=k.max(-1)>12;R.need(not (any_&(f==0)).any(),'paints outside the face');R.need(not (any_&(np.isin(f,(252,253,254) if near else (253,254)))).any(),'paints the eyes or the teeth')
    if near:
        for e in range(3):
            for c in range(3):R.need((k[:,e*666:e*666+666,c]>150).sum()>12,f'expression {e+1}: part {c+1} is missing')
    else:R.need(not any_[1152:].any(),'shows from behind')
    return R
SCRAPS={'flannel-zip','flannel-zip-p'}   # left over from cutting; the game never draws them
def everything():
    out=[]
    for l,c in A['characters'].items():out+=[check(c['sprite'],floor=c['feetY']),check(c['portraits'])]
    for p in sorted(Path('assets/artist').glob('*.webp')):
        if re.search(r'-mk\d(-p)?$',p.stem):out.append(masks(p))
        elif p.stem not in SCRAPS:out.append(check(p,head='H2' if p.stem.split('-')[0] in ('beanie',*(f'{f}{i}' for f in 'mf' for i in range(1,7)),'cap','flat','bucket','field') else 'H1'))
    return out
if __name__=='__main__':
    q=argparse.ArgumentParser();q.add_argument('files',nargs='*');q.add_argument('--kind',choices=['look','portrait','layer']);q.add_argument('--slot');q.add_argument('--head',default='H1');q.add_argument('--fit',default='M1');q.add_argument('--floor',type=int);q.add_argument('--json',action='store_true');o=q.parse_args()
    RS=[check(f,o.kind,o.slot,o.head,o.fit,o.floor) for f in o.files] if o.files else everything()
    if o.json:print(json.dumps([dict(file=r.name,ok=not r.fails,fails=r.fails,warnings=r.warns,facts=r.facts) for r in RS],indent=1,ensure_ascii=False))
    else:
        for r in RS:
            for x in r.fails:print(f'FAIL  {r.name}: {x}')
            for x in r.warns:print(f'look  {r.name}: {x}')
        bad=sum(bool(r.fails) for r in RS);print(f'{len(RS)} files, {bad} with problems, {sum(len(r.warns) for r in RS)} things to look at')
    sys.exit(1 if any(r.fails for r in RS) else 0)
