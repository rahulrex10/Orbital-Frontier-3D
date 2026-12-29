from PIL import Image,ImageDraw,ImageFont,ImageOps
import json
from pathlib import Path
D='/usr/share/fonts/truetype/dejavu/'
def f(s,b=False):return ImageFont.truetype(D+('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf'),s)
def fit(im,w,h):return ImageOps.contain(im.convert('RGB'),(w,h),Image.Resampling.LANCZOS)
def paste(out,filename,x,y,w,h):
 im=fit(Image.open(filename),w,h);out.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2))
W=1440;H=1770;im=Image.new('RGB',(W,H),'#142533');d=ImageDraw.Draw(im)
d.text((38,28),'SHATTERED ORBIT  /  ACTUAL JORA MODEL',font=f(27,True),fill='#9BC4BB')
d.text((38,70),'Mentor - human silhouette pass',font=f(43,True),fill='#F2EEE4')
d.text((38,128),'Original v002 vs separate v003 candidate · same pose, rig and camera',font=f(25),fill='#B8CDCD')
for col,tag in enumerate(['v002 · archived original','v003 · refined candidate']):
 x=30+col*700;d.rounded_rectangle((x,185,x+680,1712),radius=15,fill='#223746');d.text((x+22,207),tag,font=f(30,True),fill='#F0EEE5')
 if col==0:
  paste(im,'source_v002/jora_front.png',x+12,254,656,721);paste(im,'source_v002/jora_face_threequarter.png',x+12,1000,656,665)
 else:
  paste(im,'jora_v003_front.png',x+12,254,656,721);paste(im,'jora_v003_threequarter.png',x+12,1000,656,665)
d.text((42,1725),'Actual Blender renders • prototype refinement, not final photoreal mesh or new animation library',font=f(21),fill='#B9CDCF')
im.save('Jora_v003_Before_After.jpg',quality=92,subsampling=0,optimize=True)
# Real skeletal head/tail positions projected into same orthographic front view; explanatory overlay not additional model.
bones=json.load(open('actual_rig_rest.json'));assert len(bones)==22
base=Image.open('jora_v003_front.png').convert('RGB');bw,bh=base.size;scale=bh/(1.74*1.14);zc=1.74*.49
def project(p):return (bw/2-p[0]*scale,bh/2-(p[2]-zc)*scale)
overlay=base.copy();draw=ImageDraw.Draw(overlay,'RGBA')
for b in bones:
 x,y=project(b['head']);xx,yy=project(b['tail']);draw.line((x,y,xx,yy),fill=(208,216,122,255),width=3);draw.ellipse((x-4,y-4,x+4,y+4),fill=(26,50,53,255),outline=(231,235,171,255),width=1)
out=Image.new('RGB',(1100,1120),'#142533');d=ImageDraw.Draw(out);d.text((36,28),'JORA v003  /  ACTUAL INTERNAL RIG',font=f(27,True),fill='#9BC4BB');d.text((36,73),'22 preserved skeletal joints',font=f(40,True),fill='#F2EEE4')
q=fit(overlay,660,850);out.paste(q,(30,160));d.text((700,186),'Rig contract',font=f(27,True),fill='#F2EEE4')
for i,l in enumerate(['Head / neck','Chest and spine','Clavicle / upper arms','Forearms / hands','Hips / thighs','Shins / feet / toes','22 bones, exact rest','Idle 2.03 s preserved','No finger or face rig']):
 d.text((700,239+i*63),l,font=f(22),fill='#CBDEDA')
d.text((36,1076),'Actual Blender rest bone head/tail projection; no fabricated anatomy or action rig.',font=f(20),fill='#BDD1D0')
out.save('Jora_v003_Rig_Overlay.jpg',quality=92,subsampling=0,optimize=True)
