from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
P=Path(__file__).resolve().parent
W,H=1640,1580;c=Image.new('RGB',(W,H),'#15232C');d=ImageDraw.Draw(c);font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def tx(x,y,s,z=26,b=False,co='#ECE4D7'):d.text((x,y),s,font=ImageFont.truetype(bold if b else font,z),fill=co)
tx(24,15,'SHATTERED ORBIT | JORA — HUMAN SILHOUETTE & HANDS',35,True)
tx(24,65,'Actual Blender renders, live v002 vs explicit v004 candidate • identical camera and source colors',21)
for j,ver in enumerate(['v002','v004']):
 x=25+j*810;tx(x,106,('LIVE BASELINE   v002' if ver=='v002' else 'REFINED CANDIDATE   v004'),26,True,'#B8CCCD')
 im=Image.open(P/f'jora_{ver}_upper.png').convert('RGB');im.thumbnail((780,840));c.paste(im,(x+(780-im.width)//2,145))
 for k,kind in enumerate(['hand','face']):
  im=Image.open(P/f'jora_{ver}_{kind}.png').convert('RGB');im.thumbnail((385,480));xx=x+k*393;c.paste(im,(xx+(385-im.width)//2,925))
  tx(xx+4,1405,('PALM / FINGERS' if kind=='hand' else 'FACE / NECK'),20,True)
tx(25,1460,'Original 22-bone rig, native Idle, collision & height unchanged. Two continuous watertight hands; no new finger bones.',20)
tx(25,1500,'Separate geometry candidate. Runtime shader work independent; no Android test claimed.',20,False,'#ABC3C6')
c.save(P/'Jora_v004_Actual_Before_After.jpg',quality=91,optimize=True)
c.thumbnail((820,820));c.save(P/'comparison_thumb.jpg',quality=90)
