from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import zipfile,hashlib
P=Path(__file__).resolve().parent
def f(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
im=Image.new('RGB',(2040,1010),(26,34,38));d=ImageDraw.Draw(im);d.text((30,19),'VERRIN SAL  /  HUMAN FACE REFINEMENT V002',font=f(35),fill=(232,219,190));d.text((30,65),'Original human character • no scars • 59-bone Vanguard rig retained • actual Blender renders',font=f(20),fill=(165,181,181))
names=['Face_Front.png','Face_ThreeQuarter.png','Full_ThreeQuarter.png','Helmet_ThreeQuarter.png'];labels=['CLEAN FACE / FRONT','SWEEP / THREE-QUARTER','FULL OUTFIT / STUDIO POSE','HELMET OPTION']
for i,(name,l) in enumerate(zip(names,labels)):
 a=Image.open(P/name).convert('RGB');a.thumbnail((483,825));im.paste(a,(24+i*500+(490-a.width)//2,110));d.text((24+i*500,964),l,font=f(16),fill=(211,215,204))
im.save(P/'Verrin_v002_Visual_Review.png',optimize=True)
files=['source/Verrin_Base_Rig_v001.blend','source/Verrin_Base_Rig_v001.glb','references/S02_0.jpg','Verrin_v002.blend','Verrin_v002_Base.glb','Verrin_v002_PosePreview.glb','face_refinement_manifest.json','validation.json','README.md','refine_face_v002.py','validate_v002.py','package_v002.py','Verrin_v002_Visual_Review.png']+names
z=P/'Verrin_Character_ArtRefinement_v002.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as a:
 for n in files:a.write(P/n,n)
with zipfile.ZipFile(z) as a:assert a.testzip() is None
print(z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())
