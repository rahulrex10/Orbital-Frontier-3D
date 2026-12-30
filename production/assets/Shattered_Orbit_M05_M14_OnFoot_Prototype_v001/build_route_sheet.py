from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
p=Path(__file__).resolve().parent
j=json.loads((p/'onfoot-missions.test.json').read_text());q=json.loads((p/'scene-route.test.json').read_text())
im=Image.new('RGB',(1800,1130),'#182630');d=ImageDraw.Draw(im)
regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def t(x,y,s,size=22,b=False,c='#d3e1e0'):
 d.text((x,y),s,font=ImageFont.truetype(bold if b else regular,size),fill=c)
def line(points,c,w=4):d.line(points,fill=c,width=w)
def mark(x,y,c):d.ellipse((x-7,y-7,x+7,y+7),fill=c,outline='#cedfdf',width=1)
def box(x,y,w,h):d.rounded_rectangle((x,y,x+w,y+h),radius=14,fill='#253943')
t(34,25,'SHATTERED ORBIT / VERIFIED ON-FOOT ROUTE CONTRACTS',36,True,'#e4bf96')
t(34,77,'Actual GLB centerlines and source choices  ·  State prototype, not game screenshot  ·  v001',25)
box(24,126,860,946);box(906,126,870,946)
t(48,149,'M05 / BROKEN RELAY',30,True,'#e4bf96');t(48,192,'Pursuit or quiet archive route',23)
# glTF X/Z in plan; map west x left, glTF positive Z downward
def a(x,z):return(720+x*50,452+z*40)
for s in j['meridian']['supports']:
 xx,yy=a(s['x'],s['z']);left,top=a(s['x']-s['halfX'],s['z']-s['halfZ']);right,bottom=a(s['x']+s['halfX'],s['z']+s['halfZ']);d.rectangle((max(45,left),max(235,top),min(858,right),min(880,bottom)),fill='#314b55',outline='#64808a',width=1)
anc=j['meridian']['anchors'];ps={k:a(v['x'],v['z']) for k,v in anc.items()}
line([ps['start'],ps['junction'],ps['witnessEnd']],'#d2ab75',8);line([ps['junction'],ps['console']],'#79bfc3',8)
for k,v in ps.items():mark(*v,'#d6b07a' if k in ('start','witnessEnd') else '#78babb')
t(ps['start'][0]-92,ps['start'][1]-42,'START',18,True)
t(ps['junction'][0]-140,ps['junction'][1]-30,'JUNCTION',18,True)
t(ps['console'][0]-172,ps['console'][1]-45,'02:14 EVIDENCE',20,True)
t(ps['witnessEnd'][0]-145,ps['witnessEnd'][1]-25,'WITNESS / CLUE',19,True)
x,y=a(-7.44,0);d.line((x,y-21,x,y+21),fill='#d67c66',width=7);line([(x,y+22),(x+30,y+55),(x+116,y+55)],'#d67c66',2);t(x+12,y+60,'0.10 m raised visual trim',17,True,'#e2aa98');t(x+12,y+83,'Source proxy remains flat.',15)
t(48,900,'Amber: sprint pursuit → witness or fallback clue',20,True,'#d2ab75')
t(48,931,'Teal: quiet route / return → timestamp console',20,True,'#79bfc3')
t(48,973,'Choice: broadcast_raw / sealed_vault',19,True)
t(48,1003,'Actual named floor support; no free-world nav claim.',16)
t(930,149,'M14 / THE CHOIR BELOW',30,True,'#e4bf96');t(930,192,'Verified upper catwalk, fixed y = 2 m',23)
def b(s):return(1190,291+s*19)
for n,s in enumerate(j['choir']['supports']):
 x,y=b(n*6);d.rectangle((x-48,y-57,x+48,y+57),fill='#314b55',outline='#64808a',width=2);t(x-146,y-11,'Walk_'+str(n).zfill(2),16)
line([b(0),b(30)],'#79bfc3',8)
gates=j['choir']['gates']
for k,col,label in [('vaultStart','#d6b07a','Proposed vault action'),('climbStart','#d6b07a','Proposed climb cue'),('worker','#e7c894','Worker assist'),('sentinel','#e7c894','Safe-window passage'),('exit','#79bfc3','Choir choice')]:
 x,y=b(gates[k]);mark(x,y,col);line([(x+9,y),(x+55,y)],col,2);t(x+63,y-11,label,19,True,col)
# Draw unavailable lower route dashed and lock marker.
for i in range(5):line([(1030,345+i*69),(1030,389+i*69)],'#b67b69',3)
t(950,659,'LOWER ROUTE',17,True,'#d99d89');t(950,683,'Unverified',16);t(950,706,'Not enabled',16)
t(930,950,'Verified upper path bypasses proposed vault/climb.',20,True,'#79bfc3')
t(930,985,'Choice: broadcast_choir / archived_choir',19,True)
t(930,1017,'Worker help, timing, safe recovery; no forced wave.',16)
t(34,1090,'QA: 239 actual GLB centerline rays + 7 Choir endpoints; low M05 trim recorded rather than concealed. No Android or browser acceptance.',18)
im.save(p/'M05_M14_Verified_Route_Contracts.png')
