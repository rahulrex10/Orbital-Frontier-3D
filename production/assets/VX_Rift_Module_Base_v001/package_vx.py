from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import zipfile,hashlib,json
P=Path(__file__).resolve().parent
assets=list(json.loads((P/'asset_manifest.json').read_text())['assets'])
def f(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
def sheet(file,title,names,cols,w,h):
 im=Image.new('RGB',(w,h),(26,34,39));d=ImageDraw.Draw(im);d.text((30,18),title,font=f(33),fill=(231,219,194));d.text((30,65),'SOURCE-BASED / MATTE GAME ART • NONFUNCTIONAL VISUAL BASE • V001',font=f(19),fill=(164,181,182))
 rows=(len(names)+cols-1)//cols;cw=(w-36)//cols;ch=(h-110)//rows
 for i,n in enumerate(names):
  r,c=divmod(i,cols);x=18+c*cw;y=100+r*ch;a=Image.open(P/(n+'_Preview.png')).convert('RGB');a.thumbnail((cw-16,ch-45));im.paste(a,(x+(cw-a.width)//2,y));d.text((x+10,y+ch-37),n.replace('_',' ').upper(),font=f(17),fill=(219,220,207))
 im.save(P/file,optimize=True)
sheet('Kestrel_Visual_Module_Sheet.png','KESTREL  /  COSMETIC MODULE LIBRARY',[n for n in assets if n not in ('VXShip','RiftShip')],3,1800,1100)
sheet('VX_Rift_Visual_Hulls.png','VXSHIP & RIFTSHIP  /  FICTIONAL HULL BASE',['VXShip','RiftShip'],2,1580,790)
files=['VX_Rift_Modules_Base_v001.blend','asset_manifest.json','validation.json','build_vx_modules.py','validate_vx.py','package_vx.py','README.md','Kestrel_Visual_Module_Sheet.png','VX_Rift_Visual_Hulls.png','references/S03_2.jpg','references/S03_3.jpg','references/S03_4.jpg']
for n in assets:files += [n+'_base_v001.glb',n+'_collision_v001.glb',n+'_Preview.png']
z=P/'VX_Rift_Module_Base_v001.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as a:
 for n in files:a.write(P/n,n)
with zipfile.ZipFile(z) as a:assert a.testzip() is None
print(z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())
