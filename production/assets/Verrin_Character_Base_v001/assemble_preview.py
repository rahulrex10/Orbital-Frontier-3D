from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import zipfile,hashlib
p=Path(__file__).resolve().parent
def f(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
def sheet(out,title,subtitle,items,w,h):
 canvas=Image.new('RGB',(w,h),(28,35,40));d=ImageDraw.Draw(canvas)
 d.text((35,22),title,font=f(36),fill=(232,223,198));d.text((35,72),subtitle,font=f(18),fill=(167,189,190))
 bw=(w-60)//len(items)
 for i,(img,label) in enumerate(items):
  a=Image.open(p/img).convert('RGB');a.thumbnail((bw-12,h-164),Image.Resampling.LANCZOS)
  x=30+i*bw+(bw-a.width)//2;y=108
  canvas.paste(a,(x,y)); d.text((30+i*bw+10,h-42),label,font=f(17),fill=(198,213,209))
 canvas.save(p/out,optimize=True)
sheet('Character_Turnaround.png','VERRIN SAL  /  CHARACTER BASE V001','Actual Blender model • ivory, bronze and muted teal • preserved original rest rig',[('Front_Final.png','FRONT / BIND'),('Side_Final.png','SIDE / BIND'),('Back_Final.png','BACK / BIND')],1920,1010)
sheet('Character_Closeups.png','VERRIN SAL  /  FACE & HELMET','Original human face and helmet option • newly keyed demonstration walk',[('Face_Final.png','UNMASKED'),('Helmet_Final.png','HELMET'),('Walk_Final.png','WALK / SAMPLE POSE')],1920,850)
files=['Verrin_Base_Rig.blend','Verrin_Base_Rig.glb','Verrin_PosePreview.glb','rig_manifest.json','validation.json','README.md','refine_verrin.py','render_verrin.py','validate_verrin.py','assemble_preview.py','Character_Turnaround.png','Character_Closeups.png','source/Vanguard.blend','source/vanguard.glb','references/S02_0.jpg','references/M02_2.jpg']
z=p/'Verrin_Character_Base_v001.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as o:
 for n in files:o.write(p/n,n)
with zipfile.ZipFile(z) as o:assert o.testzip() is None
print(z.name,z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())
