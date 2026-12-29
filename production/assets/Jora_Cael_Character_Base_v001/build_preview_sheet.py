from pathlib import Path
import json
from PIL import Image,ImageDraw,ImageFont
p=Path(__file__).resolve().parent
manifest=json.loads((p/'jora_cael_character_manifest.json').read_text())
W,H=1800,1452
im=Image.new('RGB',(W,H),'#14232c');d=ImageDraw.Draw(im)
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
d.text((36,28),'SHATTERED ORBIT  /  JORA & CAEL',font=font(39,True),fill='#e2ba88')
d.text((38,85),'Actual rigged 3D character bases  /  front, side, back and face views  /  v001',font=font(24),fill='#b8c8ca')
def pastefit(file,x,y,width,height):
 a=Image.open(p/file).convert('RGB');a.thumbnail((width,height));im.paste(a,(x+(width-a.width)//2,y+(height-a.height)//2))
for ri,c in enumerate(manifest['characters']):
 n=c['name'].lower();y=130+ri*640
 d.rounded_rectangle((20,y,W-20,y+614),radius=22,fill='#1e303b')
 d.text((44,y+17),c['name']+'  /  '+('Arch-Navigator and mentor' if n=='jora' else 'Commander and ideological rival'),font=font(29,True),fill='#e2ba88')
 d.text((44,y+56),f"{c['height_m']:.2f} m   |   {c['bone_count']} custom humanoid bones   |   {c['triangles']:,} triangles   |   2 sec Idle",font=font(19),fill='#a9bfc4')
 for i,v in enumerate(['front','side','back']):
  x=44+i*272
  pastefit(n+'_'+v+'.png',x,y+88,250,480)
  d.text((x+125,y+583),v.upper(),font=font(16,True),fill='#b5c8cf',anchor='mm')
 for i,v in enumerate(['face','face_threequarter']):
  x=875+i*430
  pastefit(n+'_'+v+'.png',x,y+120,410,410)
  d.text((x+205,y+550),('FACE - FRONT' if i==0 else 'FACE - 3/4'),font=font(17,True),fill='#b5c8cf',anchor='mm')
d.text((37,1422),'Original Blender mesh renders. Base geometry and idle only; facial animation, final textures and game integration still pending.',font=font(19),fill='#a5b1b5')
im.save(p/'jora_cael_turnarounds_and_faces.png')
