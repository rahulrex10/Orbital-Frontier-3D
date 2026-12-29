from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
P=Path(__file__).resolve().parent
rows=json.loads((P/'preview-poses.json').read_text())
im=Image.new('RGB',(1810,790),'#142126');d=ImageDraw.Draw(im)
fonts='/usr/share/fonts/truetype/dejavu/'
def tx(x,y,s,z=25,c='#F5E7D5',b=False):d.text((x,y),s,font=ImageFont.truetype(fonts+('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf'),z),fill=c)
tx(15,10,'LIRA | M02 CANYON — ACTUAL NATIVE SKELETON MOTION',34,b=True)
tx(15,53,'6.36 seconds • unchanged 23-bone refined character • verified flat route and planted boots',24)
for j,k in enumerate([0,2,4,5]):
 r=rows[k];x=11+j*448
 im.paste(Image.open(P/f'Lira_pose_{k}_{r["stage"]}.png').convert('RGB'),(x,102))
 tx(x+10,728,f'{r["stage"].upper()}  {r["t"]:.2f}s',22,b=True)
tx(15,760,'Actual Three evaluated mesh frames rendered in Blender. The flat authored path is a noncombat prototype, not live gameplay.',18,'#ABC1C0')
im.save(P/'Lira_M02_Native_Motion_Preview.jpg',quality=91,optimize=True)
im.thumbnail((900,900));im.save(P/'preview_small.jpg',quality=90)
