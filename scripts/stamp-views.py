# Turns four drawings of a hat or haircut (front, left, right, back) into the sixteen-frame layer the game uses, and one close-up into three.
# Heads slide as they walk but never change shape, so each drawing is copied to its four frames by the neck joins in CHARACTER_ANCHORS.json.
#   python3 scripts/stamp-views.py views.webp out.webp --on beanie     views: 1024×384, each drawing where it sits in frame 0 of that character
#   python3 scripts/stamp-views.py closeup.webp out-p.webp             closeup: 666×667
import argparse,json
from pathlib import Path
import numpy as np
from PIL import Image
A=json.loads((Path(__file__).resolve().parent.parent/'docs/character-system/CHARACTER_ANCHORS.json').read_text())
def stamp(v,on):
    F=A['characters'][on]['frames'];out=np.zeros((1536,1024,4),np.uint8)
    for r in range(4):
        src=v[:,r*256:r*256+256];x0,y0=F[r*4]['join']['neck']
        for k in range(4):
            x,y=F[r*4+k]['join']['neck'];dx,dy=round(x-x0),round(y-y0);q=np.zeros((384+64,256+64,4),np.uint8);q[32+dy:32+dy+384,32+dx:32+dx+256]=src;out[r*384:r*384+384,k*256:k*256+256]=q[32:416,32:288]
    return out
def closeup(v):
    out=np.zeros((667,2000,4),np.uint8)
    for k in range(3):out[:,k*666:k*666+666]=v
    return out
if __name__=='__main__':
    q=argparse.ArgumentParser();q.add_argument('views');q.add_argument('out');q.add_argument('--on',default='hoodie',choices=list(A['characters']));o=q.parse_args();im=Image.open(o.views).convert('RGBA')
    if im.size==(1024,384):a=stamp(np.array(im),o.on)
    elif im.size==(666,667):a=closeup(np.array(im))
    else:raise SystemExit(f'{o.views} is {im.size[0]}×{im.size[1]}. Four views are 1024×384, a close-up is 666×667.')
    Image.fromarray(a).save(o.out,'WEBP',lossless=True);print('Wrote',o.out)
