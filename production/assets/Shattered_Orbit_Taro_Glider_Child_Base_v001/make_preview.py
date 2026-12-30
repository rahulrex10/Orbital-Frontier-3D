from PIL import Image,ImageDraw,ImageFont
import json,pathlib
p=pathlib.Path(__file__).parent;m=json.loads((p/'cast_manifest.json').read_text());q=json.loads((p/'character_export_qa.json').read_text()); W,H=1650,1190;im=Image.new('RGB',(W,H),'#20292b');d=ImageDraw.Draw(im);f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';F=lambda n:ImageFont.truetype(f,n);B=lambda n:ImageFont.truetype(b,n)
d.text((30,20),'SHATTERED ORBIT / TARO & GLIDER CHILD',font=B(36),fill='#f1e9d7');d.text((32,72),'Original skinned base meshes • actual Blender renders • each row independently framed • no cutout concept art',font=F(22),fill='#b8c8c2')
for i,n in enumerate(('TaroVance','GliderChild')):
 y=118+i*520;d.rounded_rectangle((24,y,W-24,y+506),radius=14,fill='#2c393a');a=m['characters'][n];r=q[n];height=a['bounds_xyz_m_blender'][2][1];d.text((43,y+12),('01 / TARO VANCE — ADULT BASIN-4 WORKER' if i==0 else '02 / GLIDER CHILD — DISTINCT NONCOMBATANT'),font=B(25),fill='#ecdfc6');d.text((44,y+48),f'{height:.2f} m  •  {r["triangles"]:,} triangles  •  {r["joint_count"]} skeletal joints  •  Idle + Wave, actual 2.5 s clips',font=F(19),fill='#c0d7cb')
 for j,v in enumerate(('front','side','back','face','wave')):
  x=40+j*319; img=Image.open(p/(n+'_'+v+'.png')).convert('RGB');img.thumbnail((310,400));im.paste(img,(x+(310-img.width)//2,y+85));d.text((x+4,y+475),v.upper(),font=B(16),fill='#e8d9bb')
im.save(p/'Shattered_Orbit_Taro_Glider_Child_Preview_v001.jpg',quality=94)
