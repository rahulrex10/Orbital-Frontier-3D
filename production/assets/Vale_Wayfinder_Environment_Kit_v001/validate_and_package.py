"""Structural QA and actual-model preview atlas. Run with Python + Pillow + NumPy."""
import json,struct,hashlib,zipfile,os
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageOps
ROOT=Path(__file__).resolve().parent
cat=json.loads((ROOT/'environment_catalog.json').read_text())
qa=json.loads((ROOT/'collision_path_qa.json').read_text())
assert qa['all_pass']
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def parse(p):
 b=p.read_bytes();magic,v,l=struct.unpack_from('<4sII',b,0);assert (magic,v,l)==(b'glTF',2,len(b)),p
 ln,t=struct.unpack_from('<II',b,12);assert t==0x4E4F534A
 j=json.loads(b[20:20+ln]);pos=20+ln;bl,t=struct.unpack_from('<II',b,pos);assert t==0x004E4942
 raw=b[pos+8:pos+8+bl];assert len(raw)==bl and len(j['scenes'])==1
 return j,raw
def acc(j,b,i):
 a=j['accessors'][i];view=j['bufferViews'][a['bufferView']];dtype=np.dtype(D[a['componentType']]);n=C[a['type']];start=view.get('byteOffset',0)+a.get('byteOffset',0);stride=view.get('byteStride',dtype.itemsize*n)
 assert start+(a['count']-1)*stride+dtype.itemsize*n<=len(b)
 return np.ndarray((a['count'],n),dtype,buffer=b,offset=start,strides=(stride,dtype.itemsize))
def prim(j,b,p):
 assert p.get('mode',4)==4
 v=acc(j,b,p['attributes']['POSITION']);assert len(v)>0 and np.isfinite(v).all()
 ix=acc(j,b,p['indices']).ravel() if 'indices' in p else np.arange(len(v));assert len(ix)%3==0 and ix.max()<len(v) and ix.min()>=0
 return len(ix)//3
aud={}
for gp in sorted(ROOT.glob('*.glb')):
 j,b=parse(gp);nodes=[n for n in j['nodes'] if 'mesh' in n]
 meshtris=[sum(prim(j,b,p) for p in m['primitives']) for m in j['meshes']]
 assert len(set(n['name'] for n in nodes))==len(nodes)
 assert len(nodes)==len(j['scenes'][j.get('scene',0)]['nodes'])
 tris=sum(meshtris[n['mesh']] for n in nodes)
 primitives=sum(len(j['meshes'][n['mesh']]['primitives']) for n in nodes)
 aud[gp.name]={"bytes":gp.stat().st_size,"scene_count":1,"nodes":len(nodes),"mesh_definitions":len(j['meshes']),"triangles":tris,"renderable_primitives":primitives,"materials":len(j.get('materials',[])),"sha256":hashlib.sha256(gp.read_bytes()).hexdigest()}
 if gp.name=='vale_wayfinder_modular_kit.glb':
  km,kb=j,b; byid={n.get('extras',{}).get('asset_id'):meshtris[n['mesh']] for n in nodes}
  assert len(byid)==cat['asset_count']
  assert all(byid[x['id']]==x['triangles'] for x in cat['assets'])
 if gp.name.endswith('_collisions.glb'):assert all(n['name'].startswith('COL_') for n in nodes)
 else:assert all(not n['name'].startswith('COL_') for n in nodes)
for s in cat['sample_scenes']:
 a=aud[s['visual']];b=aud[s['batched_visual']];c=aud[s['collision']]
 assert a['triangles']==b['triangles']==s['visual_counts']['instanced_triangle_sum']
 assert c['triangles']==s['collision_counts']['instanced_triangle_sum']
 assert b['renderable_primitives']<a['renderable_primitives']
 s['glb_verified']={"modular":a,"batched":b,"collision":c}
( ROOT/'environment_catalog.json').write_text(json.dumps(cat,indent=2))
( ROOT/'gltf_validation.json').write_text(json.dumps({"verified":True,"exports":aud,"route_samples":sum(x["sample_count"] for x in qa["scenes"]),"route_passes":sum(x["pass_count"] for x in qa["scenes"]),"limitations":"Only structure, route geometry and clearance verified; no device performance, character/controller, escape physics, game integration or FPS claim."},indent=2))
# Actual mesh front / side / top mini thumbnails, measured from GLB positions.
def font(sz,bold=False):
 f='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf'
 return ImageFont.truetype(f,sz) if os.path.exists(f) else ImageFont.load_default()
W=1520;cols=3;rows=(len(cat['assets'])+cols-1)//cols;rh=164;header=94
im=Image.new('RGB',(W,header+rows*rh+32),'#181e24');d=ImageDraw.Draw(im)
d.text((24,15),'VALE / WAYFINDER — 27 ORIGINAL MODULAR MESHES',font=font(27,True),fill='#e7ddcf')
d.text((24,52),'Actual exported GLB triangles, local-space front / side / top views; not rendered concept art.',font=font(16),fill='#aebbc4')
byid={n.get('extras',{}).get('asset_id'):n for n in km['nodes'] if 'mesh' in n}
def srgb(v): return max(0,min(255,round(255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))))
for k,a in enumerate(cat['assets']):
 y=header+k//cols*rh;x=16+k%cols*500
 d.rounded_rectangle((x,y,x+490,y+rh-6),radius=8,fill='#26313a' if k%2 else '#2b353c')
 d.text((x+11,y+8),a['node'].replace('P_',''),font=font(15,True),fill='#e9dfcf')
 dims=a['dimensions_xyz_m'];d.text((x+11,y+28),f"{a['triangles']:,} tri   {dims[0]:.1f} × {dims[1]:.1f} × {dims[2]:.1f} m",font=font(12),fill='#b4c6c7')
 tris=[]
 for p in km['meshes'][byid[a['id']]['mesh']]['primitives']:
  xyz=acc(km,kb,p['attributes']['POSITION']);ix=acc(km,kb,p['indices']).ravel().reshape(-1,3)
  rgb=np.array([srgb(z) for z in km['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorFactor',[.65,.65,.65,1])[:3]])
  tris.extend((t,rgb) for t in xyz[ix])
 flat=np.vstack([t for t,c in tris]);mid=(flat.max(axis=0)+flat.min(axis=0))/2;scale=90/max(np.ptp(flat,axis=0).max(),.00001)
 for q,(a0,a1,dep) in enumerate(((0,1,2),(2,1,0),(0,2,1))):
  cx=x+84+q*160;cy=y+97
  for t,c in sorted(tris,key=lambda q:float(q[0][:,dep].mean())):
   pp=(t-mid)*scale;n=np.cross(t[1]-t[0],t[2]-t[0]);n/=max(np.linalg.norm(n),.00001)
   col=tuple(int(np.clip(v*(.72+.28*abs(n@np.array([.43,.82,.38]))),0,255)) for v in c);d.polygon([(round(cx+v[a0]),round(cy-v[a1])) for v in pp],fill=col)
  d.text((cx,y+145),('FRONT','SIDE','TOP')[q],font=font(10,True),fill='#a4b1b8',anchor='mm')
im.save(ROOT/'vale_asset_turnarounds.png')
# Single finished preview sheet for Drive with three independently rendered samples.
w=1350;h=1050
sheet=Image.new('RGB',(w,h),'#171d22');d=ImageDraw.Draw(sheet)
d.text((26,14),'HOLLOW GATE / CHOIR BELOW / VALE PRIME / WAYFINDER',font=font(26,True),fill='#f5e7d8')
d.text((28,55),'Original Blender geometry • 4 assembled samples • no characters or gameplay integration',font=font(17),fill='#aab8bf')
for i,(slug,heading,sub) in enumerate([('m07_hollow_gate','M07 / HOLLOW GATE','Triple concentric modular rings and physical causeway'),('m14_choir_below','M14 / THE CHOIR BELOW','Warm stone vault, resonance-pillars, ledge bridge'),('m17_vale_prime','M17 / VALE PRIME','Blackstone incursion, core ring, elevated rescue path'),('m18_wayfinder','M18 / WAYFINDER','Ruins, modular gate, daylight causeway')]):
 p=ROOT/(slug+'_preview.png');src=Image.open(p).convert('RGB');assert src.size==(960,600)
 if i==0:x,y=28,91;size=(630,394)
 elif i==1:x,y=691,91;size=(630,394)
 elif i==2:x,y=28,548;size=(630,394)
 else:x,y=691,548;size=(630,394)
 sheet.paste(src.resize(size,Image.Resampling.LANCZOS),(x,y))
 d.text((x,y+size[1]+5),heading,font=font(20,True),fill='#eadbd0')
 d.text((x,y+size[1]+30),sub,font=font(14),fill='#aab8bf')
d.text((24,h-25),'525 geometry/path samples passed. Static geometry prototypes, not playable levels or final art.',font=font(15),fill='#aab8bf')
sheet.save(ROOT/'Vale_Wayfinder_Environment_Previews.jpg',quality=93,subsampling=0)
# Final authored file set only; no backups or debug logs.
items=['README.md','generate_vale.py','validate_and_package.py','environment_catalog.json','gltf_validation.json','collision_path_qa.json','vale_wayfinder_environment.blend','vale_wayfinder_modular_kit.glb','vale_asset_turnarounds.png','Vale_Wayfinder_Environment_Previews.jpg']
for s in cat['sample_scenes']:
 items += [s['visual'],s['batched_visual'],s['collision'],s['render']]
zip_out=ROOT/'Vale_Wayfinder_Environment_Kit_v001.zip'
with zipfile.ZipFile(zip_out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for name in items:z.write(ROOT/name,arcname=name)
with zipfile.ZipFile(zip_out) as z:assert z.testzip() is None and len(z.namelist())==len(items)
print(json.dumps({"modules":cat["asset_count"],"route_samples":sum(x["sample_count"] for x in qa["scenes"]),"zip":zip_out.name,"bytes":zip_out.stat().st_size,"sha256":hashlib.sha256(zip_out.read_bytes()).hexdigest(),"files":len(items),"audit":aud},indent=2))
