from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
root=Path(__file__).parent
im=Image.new('RGB',(1680,750),'#121b28');d=ImageDraw.Draw(im)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
h=ImageFont.truetype(bold,30);s=ImageFont.truetype(bold,23);f=ImageFont.truetype(font,18)
d.text((26,17),'SHATTERED ORBIT / LOCALIZED ORBITAL EVENTS',font=h,fill='#e4e5df')
for x,file,title,caption in [(24,'relay_anomaly_preview.png','M05 BROKEN RELAY / M17 ECHO','Fictional visual anomaly • original disc and rim • reused relay debris'),(848,'resonance_crystal_preview.png','M07 RESONANCE APPARATUS','Three separately animated rings • reused geometry • new crystal core')]:
 d.text((x,66),title,font=s,fill='#cfb387')
 p=Image.open(root/file).convert('RGB');p.thumbnail((802,600));im.paste(p,(x,102))
 d.text((x,702),caption,font=f,fill='#a9bdc4')
im.save(root/'Relay_Anomaly_Resonance_Preview_v001.jpg',quality=94)
