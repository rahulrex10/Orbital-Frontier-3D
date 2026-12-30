import json,struct,hashlib,zipfile,os
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=Path(__file__).resolve().parent
m=json.loads((P/'vayan_asset_manifest.json').read_text())
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def parse(p):
 b=p.read_bytes();magic,v,l=struct.unpack_from('<4sII',b,0);assert (magic,v,l)==(b'glTF',2,len(b))
 ln,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;j=json.loads(b[20:20+ln]);pos=20+ln;bl,t=struct.unpack_from('<II',b,pos);assert t==0x004e4942;raw=b[pos+8:pos+8+bl];assert len(raw)==bl
 return j,raw
def acc(j,b,i):
 a=j['accessors'][i];view=j['bufferViews'][a['bufferView']];dt=np.dtype(D[a['componentType']]);n=C[a['type']];off=view.get('byteOffset',0)+a.get('byteOffset',0);st=view.get('byteStride',dt.itemsize*n)
 assert off+(a['count']-1)*st+dt.itemsize*n<=len(b)
 r=np.ndarray((a['count'],n),dt,buffer=b,offset=off,strides=(st,dt.itemsize))
 if a.get('normalized') and np.issubdtype(dt,np.integer):r=r.astype(np.float32)/np.iinfo(dt).max
 return r
def test_glb(filename,skin):
 p=P/filename;j,b=parse(p);tri=0;meshes={}
 if skin:
  assert len(j['skins'])==1
  joint_indexes=j['skins'][0]['joints'];jn={j['nodes'][i]['name'] for i in joint_indexes}
  assert jn=={x['name']for x in m['joints']}
  ib=acc(j,b,j['skins'][0]['inverseBindMatrices']);assert ib.shape==(len(jn),16) and np.isfinite(ib).all()
  assert len(j['animations'])==1 and j['animations'][0]['name']==m['animation']['name']
  duration=max(float(acc(j,b,s['input']).max()) for s in j['animations'][0]['samplers']);assert abs(duration-2)<.001
  for sa in j['animations'][0]['samplers']:assert np.isfinite(acc(j,b,sa['output'])).all()
  for n in j['nodes']:
   if 'mesh'in n:assert n.get('skin')==0
 else:assert not j.get('skins') and not j.get('animations')
 for node in [x for x in j['nodes'] if 'mesh'in x]:
  nt=0;mesh=j['meshes'][node['mesh']]
  for pr in mesh['primitives']:
   v=acc(j,b,pr['attributes']['POSITION']);assert np.isfinite(v).all()
   ix=acc(j,b,pr['indices']).ravel();assert len(ix)%3==0 and ix.max()<len(v) and ix.min()>=0
   if skin:
    w=acc(j,b,pr['attributes']['WEIGHTS_0']);q=acc(j,b,pr['attributes']['JOINTS_0'])
    assert w.shape==(len(v),4) and q.shape==(len(v),4)
    assert np.allclose(w.sum(1),1,atol=1e-5) and np.all(w.max(1)>.999) and q.max()<len(jn)
   else:
    points=v[ix.reshape(-1,3)];area=np.linalg.norm(np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0]),axis=1);assert (area>1e-6).all(),'degenerate collision triangles'
   nt+=len(ix)//3
  meshes[node['name']]={'triangles':nt,'primitives':len(mesh['primitives'])};tri+=nt
 assert all(x['triangles']==m['counts'][n]['triangles']for n,x in meshes.items());assert np.isfinite(tri)
 return {'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'nodes':len(j['nodes']),'meshes':meshes,'triangles':tri,'primitives':sum(d['primitives'] for d in meshes.values()),'materials':len(j.get('materials',[])),'joints':len(jn) if skin else 0,'duration_seconds':duration if skin else None}
a=test_glb("S9_Vayan_Skyshackle_Base.glb",True);b=test_glb("S9_Vayan_Collision.glb",False)
assert m['animation']['body_eval_loop_error_m']<1e-5 and m['animation']['body_eval_max_mid_displacement_m']>.02
loader=json.loads((P/'vayan_three_loader_qa.json').read_text());assert loader['status']=='pass'
(P/'vayan_validation.json').write_text(json.dumps({'status':'pass','model':a,'collider':b,'blender_eval':m['animation'],'three_runtime_smoke':loader,'scope':'structural/index/weight/joint/clip checks plus Three.js loader and animation; no real game integration, FPS, combat, physics, final texture or mocap claim'},indent=2))
# Contact sheet of independently rendered geometry, no generated art substitution.
def font(s,b=False):
 path='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf'
 return ImageFont.truetype(path,s) if os.path.exists(path) else ImageFont.load_default()
W=1740;H=1160
im=Image.new('RGB',(W,H),'#1b242b');d=ImageDraw.Draw(im)
d.text((27,17),'S-9 VAYAN • THE SKYSHACKLE',font=font(34,True),fill='#f0e4d3')
d.text((30,62),'M17 machine-priest / original Blender base • armored rig, amber core, cyan magnetic-ring geometry',font=font(18),fill='#b0c3c9')
for i,(name,label) in enumerate([('vayan_front','FRONT / REST'),('vayan_side','SIDE / REST'),('vayan_back','BACK / REST')]):
 src=Image.open(P/(name+'.png')).convert('RGB');assert src.size==(600,740);size=(371,458);x=25+400*i;y=112
 im.paste(src.resize(size,Image.Resampling.LANCZOS),(x,y));d.text((x,y+size[1]+9),label,font=font(18,True),fill='#e9dac8')
# Actual mask render crop as small right-side panel and three-quarter pose beneath.
src=Image.open(P/'vayan_mask_closeup.png').convert('RGB');im.paste(src.resize((484,597),Image.Resampling.LANCZOS),(1232,112))
d.text((1232,720),'FACET MASK / CLOSE-UP',font=font(18,True),fill='#e9dac8')
src=Image.open(P/'vayan_idle_halo.png').convert('RGB');im.paste(src.resize((410,506),Image.Resampling.LANCZOS),(25,625));d.text((25,1131),'IDLE MID-POSE + OPTIONAL RINGS',font=font(15,True),fill='#e9dac8')
labels=[('Identity','Masked procedural M17 machine class; amber core retained.'),('Base model',f"{a['triangles']:,} triangles including separately hideable cyan rings."),('Rig',f"{a['joints']} joints, rigid armor and robe-panel articulation."),('Animation','2 sec noncombat idle; Blender + Three.js deformation verified.'),('Collider','Separate source-sized radius 2m / height 5m reference.'),('Material','Matte burgundy, gunmetal, bronze, ivory; no final UV/textures.'),('Scope','No characters copied, no game integration, APK, or FPS claim.')]
x=465;y=635
for name,txt in labels:
 d.text((x,y),name.upper(),font=font(13,True),fill='#7dc4c6');d.text((x,y+20),txt,font=font(16),fill='#d9e0de');y+=61
im.save(P/'S9_Vayan_Character_Preview.jpg',quality=93,subsampling=0)
# Final authored set and QA, no source reference art embedded.
files=['README.md','generate_vayan.py','validate_vayan.mjs','validate_and_package.py','S9_Vayan_Skyshackle_Base.blend','S9_Vayan_Skyshackle_Base.glb','S9_Vayan_Collision.glb','vayan_asset_manifest.json','vayan_validation.json','vayan_three_loader_qa.json','S9_Vayan_Character_Preview.jpg','vayan_front.png','vayan_side.png','vayan_back.png','vayan_mask_closeup.png','vayan_idle_halo.png']
z=P/'S9_Vayan_Skyshackle_Character_Base_v001.zip'
with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as f:
 for item in files:f.write(P/item,item)
with zipfile.ZipFile(z) as f:assert f.testzip() is None and len(f.namelist())==len(files)
print(json.dumps({'base':a,'collision':b,'runtime':loader,'package_bytes':z.stat().st_size,'sha256':hashlib.sha256(z.read_bytes()).hexdigest(),'files':len(files)},indent=2))
