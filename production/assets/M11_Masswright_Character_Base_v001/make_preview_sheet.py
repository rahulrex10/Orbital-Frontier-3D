from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path(__file__).resolve().parent
canvas=Image.new('RGB',(1640,1000),'#1b2433');d=ImageDraw.Draw(canvas)
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
heading=ImageFont.truetype(boldpath,30);sub=ImageFont.truetype(fontpath,16);f=ImageFont.truetype(boldpath,15)
d.text((24,19),'M11 MASSWRIGHT  |  ORIGINAL CHARACTER BASE v001',font=heading,fill='#ECE9DB')
d.text((27,61),'Actual Blender geometry renders  •  59 named skeletal joints  •  11,368 triangles  •  editable rig / two clips / separate stones',font=sub,fill='#BCCBD2')
boxes=[('masswright_front.png','01  FRONT / REST',24,99,420,860),('masswright_side.png','02  SIDE / REST',454,99,345,860),('masswright_face.png','03  FACE / ORTHOGRAPHIC',809,99,360,400),('masswright_field_pose.png','04  SKINNED FIELD GESTURE',1179,99,437,860)]
for name,label,x,y,w,h in boxes:
 d.rectangle((x,y,x+w,y+h),fill='#232D3B',outline='#475569',width=2)
 im=Image.open(p/name).convert('RGB');im.thumbnail((w-12,h-42));canvas.paste(im,(x+(w-im.width)//2,y+9+(h-35-im.height)//2));d.text((x+9,y+h-25),label,font=f,fill='#D8DDD6')
# Include extra lower face-panel notes; clear limitation.
d.rectangle((809,510,1169,959),fill='#283241',outline='#475569',width=2)
text=['BASE ASSET — NOT FINAL','Original M11 character;','bronze + ivory segmented armor,','teal drape and human face.','','Genuine 59-joint skin.','Idle and FieldGesture.','Five separate orbit stones.','Seven named attachment sockets.','','Validation:','Blender + Three.js r180 PASS.','No runtime game integration.','No paid model or tool.','','Deep texturing, retargeting,','combat logic and Android tests','remain upcoming.']
for i,t in enumerate(text):d.text((824,525+i*23),t,font=f if i in (0,10) else sub,fill='#D9E0E6' if i in(0,10) else '#B5C3CE')
canvas.save(p/'masswright_preview_sheet.png',optimize=True)
