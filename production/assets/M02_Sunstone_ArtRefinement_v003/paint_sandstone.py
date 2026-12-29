from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from pathlib import Path
import random,math
P=Path(__file__).resolve().parent;D=P/'textures';D.mkdir(exist_ok=True)
S=256; rng=np.random.default_rng(701);r=random.Random(701)
y,x=np.mgrid[0:S,0:S];v=np.zeros((S,S),np.float32)
for k in range(22):
 fx=int(rng.integers(1,12));fy=int(rng.integers(1,10));amp=.060/(math.sqrt(fx*fx+fy*fy)**.55)
 v+=amp*np.sin(2*np.pi*(fx*x+fy*y)/S+rng.uniform(0,2*np.pi))
v+=.025*np.sin(2*np.pi*(5*y+x*.20)/S+.45*np.sin(x*2*np.pi/S));v+=.018*rng.normal(size=(S,S))
ink=Image.new('L',(S*3,S*3),0);hi=Image.new('L',ink.size,0);d=ImageDraw.Draw(ink);h=ImageDraw.Draw(hi)
for idx in range(34):
 xx=r.uniform(0,S);yy=r.uniform(0,S);length=r.uniform(7,41);ang=r.choice([r.uniform(-.5,.5),r.uniform(1.0,1.7)]);pts=[(xx,yy)]
 for j in range(1,5):
  aa=ang+r.uniform(-.65,.65);pts.append((pts[-1][0]+length/4*math.cos(aa),pts[-1][1]+length/4*math.sin(aa)))
 for a in [-1,0,1]:
  for b in [-1,0,1]:
   q=[(u+(1+a)*S,w+(1+b)*S)for u,w in pts];d.line(q,fill=r.randint(55,120),width=r.choice([1,1,2]));h.line([(u,w+2)for u,w in q],fill=35,width=1)
i=np.asarray(ink.filter(ImageFilter.GaussianBlur(.35)).crop((S,S,2*S,2*S)),dtype=float)/255;z=np.asarray(hi.crop((S,S,2*S,2*S)),dtype=float)/255
detail=np.clip(1+v-i*.35+z*.10,.77,1.12)
colors={'ochre':'C18B62','russet':'A0674C','buff':'D3A276','sienna':'98664E','pale':'E0B888','shade':'765247','strata':'9B7057','distant':'BBA297'}
for name,hexv in colors.items():
 rgb=np.array([int(hexv[j:j+2],16)for j in (0,2,4)],dtype=float);col=np.clip(rgb[None,None,:]*detail[:,:,None]+np.stack([v*8,v*2,-v*5],axis=-1),0,255).astype(np.uint8)
 Image.fromarray(col,'RGB').save(D/(name+'_painted.png'),optimize=True)
print('PAINT TILES',len(colors),S)
