from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
root=Path(__file__).parent
im=Image.new('RGB',(1680,1070),'#17212f');d=ImageDraw.Draw(im)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=ImageFont.truetype(font,19);h=ImageFont.truetype(bold,34);s=ImageFont.truetype(bold,20)
d.text((28,17),'SHATTERED ORBIT / ANCIENT SENTINELS',font=h,fill='#efe7d5')
d.text((29,60),'ACTUAL BLENDER BASES  •  M04 / M07 / M14  •  editable rigged meshes',font=f,fill='#aabdc8')
for row,(mode,label,extra) in enumerate([('guardian','M04 RELAY WARDEN / M07 GATE SENTINEL','guardian_gate_variant.png'),('choir','M14 CHOIR WARDEN / CHOIR SENTINEL VISUAL',None)]):
 y=96+row*482;d.text((28,y),label,font=s,fill='#d1b785')
 files=[f'{mode}_{x}.png' for x in ['front','side','back','tell']]
 labels=['FRONT','SIDE','BACK','TELL POSE']
 if extra:files.append(extra);labels.append('M07 SLATE VARIANT')
 for j,(file,tag) in enumerate(zip(files,labels)):
  p=Image.open(root/file).convert('RGB');p.thumbnail((316,405));x=24+j*330;im.paste(p,(x+(316-p.width)//2,y+32));d.text((x+8,y+438),tag,font=f,fill='#bac8d1')
 if row==1:
  d.multiline_text((1350,y+60),'CUSTOM RIGS\n\nAncient stone and\nbronze guardian\n16 joints\n\nArticulated slate\nobelisk\n12 joints\n\nIdle + Tell\n2 sec each',font=f,fill='#c9d1d4',spacing=10)
im.save(root/'Ancient_Sentinel_Base_Preview_v001.jpg',quality=93)
