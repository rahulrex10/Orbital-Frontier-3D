from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import zipfile,hashlib
P=Path(__file__).resolve().parent
ids=['Sky_Civilian','Basin_Civilian','Order_Guard']
def f(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
def board(out,title,images,labels,w,h):
 im=Image.new('RGB',(w,h),(26,33,37));d=ImageDraw.Draw(im);d.text((30,20),title,font=f(32),fill=(232,219,190));d.text((30,65),'REAL BLENDER GEOMETRY / SUPPORTING CAST BASE • V001',font=f(17),fill=(165,181,181))
 bw=(w-48)//len(images)
 for i,(name,label) in enumerate(zip(images,labels)):
  a=Image.open(P/name).convert('RGB');a.thumbnail((bw-10,h-145));im.paste(a,(24+i*bw+(bw-a.width)//2,100));d.text((24+i*bw,h-37),label,font=f(17),fill=(216,211,190))
 im.save(P/out,optimize=True)
board('Faction_Lineup.png','SHATTERED ORBIT  /  WORLD FACTIONS',[k+'_Front.png' for k in ids],['SKY CITY CIVILIAN','BASIN CIVILIAN','ORDER GUARD'],1650,900)
for k in ids:board(k+'_Turnaround.png',k.upper().replace('_',' '),[k+'_'+v+'.png' for v in ('Front','Side','Back')],['FRONT','SIDE','BACK'],1650,900)
files=['source/Vanguard.blend','reference/S02_2.jpg','build_cast.py','validate_cast.py','package_cast.py','README.md','validation.json','Faction_Lineup.png']
for k in ids:files += [k+'.blend',k+'_Base.glb',k+'_Preview.glb',k+'_Collision.glb',k+'_Manifest.json',k+'_Turnaround.png']
z=P/'Faction_Civilian_Guard_Base_v001.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as a:
 for n in files:a.write(P/n,n)
with zipfile.ZipFile(z) as a:assert a.testzip() is None
print(z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())
