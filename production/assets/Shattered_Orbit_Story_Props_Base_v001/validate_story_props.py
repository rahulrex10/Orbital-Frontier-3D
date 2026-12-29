import json,struct,math,hashlib,pathlib
from PIL import Image,ImageDraw,ImageFont
R=pathlib.Path(__file__).parent
m=json.loads((R/'story_props_manifest.json').read_text());qa=[]
for a in m['assets']:
 b=(R/a['file']).read_bytes();magic,version,decl=struct.unpack_from('<4sII',b);assert (magic,version,decl)==(b'glTF',2,len(b));n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bs=20+n+8;ps=j['meshes'][0]['primitives'];assert len(j['nodes'])==1 and j['nodes'][0]['extras']['asset_id']==a['id'];assert not any('uri' in x for x in j['buffers']);assert all(p.get('mode',4)==4 for p in ps)
 tri=sum(j['accessors'][p['indices']]['count']//3 for p in ps);assert tri==a['blender_triangles'];mins=[float('inf')]*3;maxs=[-float('inf')]*3;pts=[]
 for p in ps:
  ac=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][ac['bufferView']];start=bs+v.get('byteOffset',0)+ac.get('byteOffset',0);stride=v.get('byteStride',12)
  for i in range(ac['count']):
   xyz=struct.unpack_from('<3f',b,start+stride*i);assert all(math.isfinite(q) for q in xyz);pts.append(xyz)
   for k,q in enumerate(xyz):mins[k]=min(mins[k],q);maxs[k]=max(maxs[k],q)
 d=[maxs[i]-mins[i] for i in range(3)];assert max(abs(x-y) for x,y in zip([d[0],d[2],d[1]],a['dimensions_xyz_m']))<1e-4
 mats=[j['materials'][p['material']]['name'] for p in ps];r={'id':a['id'],'file':a['file'],'triangles':tri,'primitive_count':len(ps),'materials':mats,'gltf_dimensions_xyz_m':[round(x,5) for x in d],'sha256':hashlib.sha256(b).hexdigest(),'self_contained':True}
 if 'COMPASS' in a['id']:
  radial={}
  for x,y,z in pts:
   if abs(y-.019)<1e-6 and .037<math.hypot(x,z)<.050:
    a1=round(math.degrees(math.atan2(-z,x)))%360;radial[a1]=max(radial.get(a1,0),math.hypot(x,z))
  notch=[k for k in sorted(radial) if radial[k]<.045 and radial[k]>.043];assert notch==[60,180,300],notch;r['actual_bezel_notches_degrees']=notch;r['notch_depth_m']=.005
 qa.append(r)
q={'status':'PASS','scope':'static GLB geometry; no rig, gameplay, runtime FPS or solver simulation','assets':qa,'total_triangles':sum(a['triangles'] for a in qa),'total_material_primitives':sum(a['primitive_count'] for a in qa),'reuse':m['reuse']};(R/'story_props_validation.json').write_text(json.dumps(q,indent=2));print(json.dumps(q,indent=2))
# Actual render sheet: separately framed objects, not same visual scale.
canvas=Image.new('RGB',(1440,1040),'#20292a');draw=ImageDraw.Draw(canvas);font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';F=lambda n:ImageFont.truetype(font,n);B=lambda n:ImageFont.truetype(bold,n)
draw.text((32,23),'SHATTERED ORBIT / STORY PROPS',font=B(32),fill='#f3e7d2');draw.text((33,67),'v001 • actual Blender geometry / two inspection angles • objects framed individually; dimensions in millimetres',font=F(19),fill='#b8c4bd')
for i,a in enumerate(m['assets']):
 x=26+(i%2)*700;y=110+(i//2)*450;draw.rounded_rectangle((x,y,x+684,y+434),radius=12,fill='#293638');draw.text((x+16,y+12),['01 / COPPER COMPASS','02 / BROKEN RING','03 / THREE ROADS FLAG','04 / ARCHIVE DATA SEAL'][i],font=B(23),fill='#f1dac0')
 for j in range(2):
  im=Image.open(R/f'preview_{i}_{j}.png').convert('RGB');im.thumbnail((325,285));canvas.paste(im,(x+10+335*j,y+59))
 dims=' × '.join(str(round(d*1000)) for d in a['dimensions_xyz_m']);draw.text((x+16,y+320),f'{dims} mm   |   {qa[i]["triangles"]:,} triangles   |   {qa[i]["primitive_count"]} material primitives',font=F(18),fill='#dce4db');draw.text((x+16,y+350),', '.join(a['missions'])+'  /  proposed placement',font=F(17),fill='#a7c3ba')
 draw.text((x+16,y+382),['Exactly three keyed notches / 60°, 180°, 300°','Open fractured stone annulus / hand-held scale','Static cloth mesh / original proposed faction mark','Three witness bars / no real electronic function'][i],font=F(16),fill='#f1dac0')
canvas.save(R/'Shattered_Orbit_Story_Props_Preview_v001.jpg',quality=95)
