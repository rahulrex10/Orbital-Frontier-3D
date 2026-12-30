from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
p=Path(__file__).resolve().parent
im=Image.new('RGB',(1800,1440),'#172630');d=ImageDraw.Draw(im)
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';reg='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def t(x,y,s,size=22,b=False,c='#cbdcdd'):d.text((x,y),s,font=ImageFont.truetype(bold if b else reg,size),fill=c)
def panel(file,x,y,w,h):
 a=Image.open(p/file).convert('RGB');a.thumbnail((w,h),Image.Resampling.LANCZOS);im.paste(a,(x+(w-a.width)//2,y+(h-a.height)//2))
t(35,25,'SHATTERED ORBIT / M05 + M14 ADDITIVE ROUTE EXTENSION',35,True,'#e3bf94')
t(35,78,'Actual Blender renders · additive geometry only · original kits preserved · v001',24)
d.rounded_rectangle((22,132,1778,808),radius=15,fill='#263945')
t(45,150,'M14 / Optional lower stairway, rescue catwalk and ladder return',28,True,'#e3bf94')
t(45,190,'24 treads, 0.167m risers and 0.279m treads · safe stair return · 11 action anchors',20)
panel('M14_LowerRoute_Additive_Overview.png',40,230,850,520)
panel('M14_LowerRoute_Ladder_Vault.png',910,230,850,520)
t(50,778,'Isolated new geometry (not standalone full environment)',19,True);t(950,778,'Worker platform and optional ladder/vault',19,True)
d.rounded_rectangle((22,824,1778,1340),radius=15,fill='#263945')
t(45,844,'New lower route in actual original Choir environment',26,True,'#e3bf94')
panel('M14_LowerRoute_Actual_Context.png',35,885,560,397);panel('M14_Worker_Actual_Context.png',620,885,560,397);panel('M05_OriginalTrim_Context.png',1205,885,560,397)
t(42,1299,'M14 / Descend beside original upper deck',17,True)
t(627,1299,'M14 / Lower worker platform',17,True)
t(1210,1299,'M05 / Existing trim, collider-only fix',17,True)
t(36,1363,'QA passed: 240 direct trim rays + 205 archive-route rays; 72 stair + 756 walk/clearance rays; 11 markers.',20)
t(36,1396,'Geometry-only. Actual movement, stair controller, ladder/vault animation, Android and source visual overlap polish remain pending.',18)
im.save(p/'M05_M14_Additive_Route_Actual_Renders.png')
