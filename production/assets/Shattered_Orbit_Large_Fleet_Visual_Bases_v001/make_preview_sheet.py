from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
p=Path(__file__).parent
im=Image.new('RGB',(1840,1265),'#17212e');d=ImageDraw.Draw(im)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=ImageFont.truetype(font,17);h=ImageFont.truetype(bold,33);s=ImageFont.truetype(bold,23)
d.text((26,16),'SHATTERED ORBIT / LARGE FLEET BASES',font=h,fill='#ece6db')
d.text((28,60),'Actual Blender models • existing game-space dimensions preserved • original hull variants',font=f,fill='#b3c6cd')
assets=json.load(open(p/'large_fleet_manifest.json'))['assets']
for i,a in enumerate(assets):
 x=24+i*450
 d.text((x,98),a['name'].upper(),font=s,fill='#d1b28a')
 q=Image.open(p/(a['name']+'_hero.png')).convert('RGB');q.thumbnail((430,340));im.paste(q,(x,130))
 d.text((x,459),f"{a['stock_manifest_glTF_XYZ_m'][0]:.2f}m long / {a['new_triangles']:,} tris",font=f,fill='#c0cacb')
for j,(name,title) in enumerate([('fleet_top.png','TOP VIEW / +X NOSE'),('fleet_side.png','SIDE VIEW'),('fleet_front.png','NOSE VIEW')]):
 y=507+j*248
 q=Image.open(p/name).convert('RGB');q=q.crop((0,118,q.width,322));q.thumbnail((1792,220));d.text((24,y),title,font=s,fill='#d1b28a');im.paste(q,(24,y+32))
im.save(p/'Large_Fleet_Visual_Base_Preview_v001.jpg',quality=94)
