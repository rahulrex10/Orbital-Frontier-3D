from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
P=Path(__file__).resolve().parent;S=P.parent/'m02_canyon_refinement_v003'
c=Image.new('RGB',(1640,840),'#161E25');d=ImageDraw.Draw(c)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def tx(x,y,s,z=24,color='#E9DED2',b=False):d.text((x,y),s,font=ImageFont.truetype(bold if b else font,z),fill=color)
tx(24,16,'SHATTERED ORBIT | STYLIZED SANDSTONE MATERIAL TRIAL',32,b=True)
tx(24,62,'Actual Blender graph bake and fixed-camera scene test • not Material Maker output',20)
for x,n,lab in [(16,'Before_actual_scene.png','CURRENT v003 • original hand-painted tile'),(824,'After_actual_scene.png','OPTIONAL • procedural stone tile')]:
 tx(x,105,lab,20,b=True);c.paste(Image.open(P/n).convert('RGB'),(x,137))
old=Image.open(S/'textures/strata_painted.png').convert('RGB');new=Image.open(P/'strata_graph_256.png').convert('RGB')
for x,i,lab in [(25,old,'Original painted geology'),(845,new,'Periodic 4D noise + sediment graph')]:
 c.paste(i.resize((215,215)),(x,605)); tx(x+230,620,lab,20,b=True);tx(x+230,658,'256 × 256 existing texture slot',19);tx(x+230,694,'No added material or GPU texture',19)
tx(255,752,'Preserve existing artwork by default.',19,'#B7C5C5')
tx(1075,752,'Optional visual candidate only.',19,'#B7C5C5')
c.save(P/'Sunstone_Material_Graph_Comparison.png',optimize=True)
c.thumbnail((900,900));c.save(P/'preview_thumb.jpg',quality=90)
