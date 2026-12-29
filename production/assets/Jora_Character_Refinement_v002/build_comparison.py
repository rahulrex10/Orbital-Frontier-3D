from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
import json
p=Path(__file__).resolve().parent
canvas=Image.new('RGB',(1680,1170),'#17232d')
draw=ImageDraw.Draw(canvas)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def txt(x,y,s,size=22,b=False,c='#c8d9db'):
    draw.text((x,y),s,font=ImageFont.truetype(bold if b else font,size),fill=c)
def panel(file,x,y,w,h):
    im=Image.open(p/file).convert('RGB')
    im.thumbnail((w,h),Image.Resampling.LANCZOS)
    canvas.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2))
txt(35,28,'SHATTERED ORBIT  /  JORA — VISUAL REFINEMENT',36,True,'#e7c49a')
txt(35,80,'Original mentor model   |   same skeleton, redesigned forms   |   v001 → v002',24)
for col,x,pre,label in [(0,38,'v001_','v001 / Earlier base'),(1,850,'','v002 / Refined base')]:
    draw.rounded_rectangle((x,130,x+790,1055),radius=15,fill='#203440')
    txt(x+22,147,label,26,True)
    panel(pre+'jora_front.png',x+16,199,280,510)
    panel(pre+'jora_face_threequarter.png',x+315,200,455,455)
    panel(pre+'jora_face.png',x+315,674,350,350)
    txt(x+26,760,'Full-body front',19)
    txt(x+26,793,'Real 3D render',17)
txt(35,1081,'V002: narrow lids, natural face planes, sculpted silver sweep, simple asymmetrical mantle and copper motif.',20)
txt(35,1117,'Actual mesh renders, not generated artwork. Base rig + Idle verified; face expression, texture and animation polish pending.',18)
canvas.save(p/'Jora_v002_Before_After.png')
