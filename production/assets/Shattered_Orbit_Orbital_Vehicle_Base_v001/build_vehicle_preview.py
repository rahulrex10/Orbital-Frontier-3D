from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
p=Path(__file__).resolve().parent
m=json.loads((p/'orbital_vehicle_manifest.json').read_text())
im=Image.new('RGB',(1800,1650),'#17252e');d=ImageDraw.Draw(im)
regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def txt(x,y,t,size=23,b=False,c='#c7d9df'):d.text((x,y),t,font=ImageFont.truetype(bold if b else regular,size),fill=c)
txt(30,25,'SHATTERED ORBIT / ORBITAL + GROUND VEHICLE BASES',38,True,'#e4be94')
txt(30,80,'Original 3D geometry   |   moving component pivots   |   scale in metres   |   v001',25)
for i,a in enumerate(m['vehicles']):
 y=130+i*490;d.rounded_rectangle((20,y,1780,y+470),radius=16,fill='#20333e')
 n=a['root'].replace('Root','');dim=a['dimensions_xyz_m']
 txt(40,y+15,a['mission']+'  /  '+a['name'],30,True,'#e4be94')
 txt(40,y+57,f'{dim[0]:.2f}m wide  ·  {dim[1]:.2f}m long  ·  {dim[2]:.2f}m tall   |   {a["seats"]} seat anchor(s)   |   {a["triangles"]:,} triangles',21)
 for j,(key,lab) in enumerate([('front_3q','FRONT 3/4'),('side','SIDE'),('rear_3q','REAR 3/4')]):
  x=35+j*580;tile=Image.open(p/(n+'_'+key+'.png')).convert('RGB');tile.thumbnail((550,350),Image.Resampling.LANCZOS);im.paste(tile,(x+(550-tile.width)//2,y+95));txt(x+210,y+441,lab,17,True)
txt(35,1610,'Actual Blender mesh renders. Asset base only; vehicle controls, rider animation, wheel/ramp physics and game integration pending.',20)
im.save(p/'Orbital_Vehicle_Three_View_Sheet.png')
