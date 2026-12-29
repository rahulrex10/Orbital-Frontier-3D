"""Read-only structural and collision checks for three generated M02 GLBs.
Outputs audit JSON and actual GLB orthographic QA sheet, not concept art.
"""
import json,struct,math,os, pathlib
from collections import Counter
import numpy as np
from PIL import Image,ImageDraw,ImageFont
ROOT=pathlib.Path(__file__).resolve().parent
manifest=json.loads((ROOT/'m02_asset_manifest.json').read_text())
def parse(p):
 b=(ROOT/p).read_bytes(); magic,v,l=struct.unpack_from('<4sII',b)
 assert magic==b'glTF' and v==2 and l==len(b),p
 ln,typ=struct.unpack_from('<II',b,12);assert typ==0x4E4F534A
 j=json.loads(b[20:20+ln]); pos=20+ln; bl,bt=struct.unpack_from('<II',b,pos);assert bt==0x004E4942
 raw=b[pos+8:pos+8+bl];assert len(raw)==bl
 return j,raw
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
COMP={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(j,b,i):
 a=j['accessors'][i];view=j['bufferViews'][a['bufferView']];dtype=np.dtype(DT[a['componentType']]);n=COMP[a['type']];offset=view.get('byteOffset',0)+a.get('byteOffset',0);stride=view.get('byteStride',dtype.itemsize*n)
 assert offset+(a['count']-1)*stride+dtype.itemsize*n<=len(b)
 return np.ndarray((a['count'],n),dtype,buffer=b,offset=offset,strides=(stride,dtype.itemsize))
def meshtris(j,b,idx):
 n=0
 for p in j['meshes'][idx]['primitives']:
  assert p.get('mode',4)==4
  xyz=acc(j,b,p['attributes']['POSITION']);assert np.isfinite(xyz).all()
  ix=acc(j,b,p['indices']).ravel() if 'indices' in p else np.arange(len(xyz))
  assert len(ix)%3==0 and ix.max()<len(xyz) and ix.min()>=0
  n+=len(ix)//3
 return n
audit={}
for key,f in [('kit','m02_sunstone_modular_kit.glb'),('scene','m02_sunstone_scene.glb'),('collisions','m02_sunstone_collisions.glb')]:
 j,b=parse(f);ns=[n for n in j['nodes'] if 'mesh' in n];counts=[meshtris(j,b,n['mesh']) for n in ns]
 audit[key]=dict(bytes=(ROOT/f).stat().st_size,nodes=len(ns),mesh_definitions=len(j['meshes']),triangles=sum(counts),materials=len(j.get('materials',[])))
 if key=='kit':
  assert set(n['name'] for n in ns)==set(x['id'] for x in manifest['assets'])
  per={n['name']:c for n,c in zip(ns,counts)}
  assert all(x['triangles']==per[x['id']] for x in manifest['assets'])
  kit_j,kit_b=j,b
 if key=='scene':
  assert sum(counts)==manifest['scene']['triangles']
  assert not any(n['name'].startswith(('COL_','SCALE_ONLY','RENDER_ONLY')) for n in ns)
 if key=='collisions':
  assert sum(counts)==manifest['collision']['triangles']
  assert set(n['name'] for n in ns)==set(x['name'] for x in manifest['collision']['proxies'])
# Right authored path maintains continuous AABB overlap and modest step rise.
proxies={x['name']:x for x in manifest['collision']['proxies']}
order=['COL_Walkable_StartA','COL_Walkable_StartB','COL_Walkable_PreStair']+['COL_Stair'+str(i) for i in range(1,9)]+['COL_Walkable_UpperA','COL_Walkable_UpperB']
checks=[]
for a,b in zip(order,order[1:]):
 x,y=proxies[a],proxies[b];xc,xe=x['blender_center'],x['blender_size_xyz'];yc,ye=y['blender_center'],y['blender_size_xyz']
 overlap=xc[1]+xe[1]/2-(yc[1]-ye[1]/2);rise=(yc[2]+ye[2]/2)-(xc[2]+xe[2]/2)
 assert overlap>=-1e-4 and abs(rise)<=.26,(a,b,overlap,rise)
 checks.append(dict(from_phase=a,to_phase=b,overlap_m=round(overlap,4),step_rise_m=round(rise,4)))
audit['walkway_contact_checks']=checks
audit['limitations']='Structural GLB/index/data/asset parity and authored walking contacts validated; not actual Android movement, route, 5-minute playtest or gameplay/quality approval.'
(ROOT/'m02_validation.json').write_text(json.dumps(audit,indent=2))
# Orthographic surface projections of actual mesh triangles. Same scale within each row.
j,b=kit_j,kit_b
W=1440;rh=150;header=94;H=header+17*rh+36
im=Image.new('RGB',(W,H),'#f4efe5');dr=ImageDraw.Draw(im)
def font(sz,bold=False):
 for f in [('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'),'/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf']:
  if os.path.isfile(f):return ImageFont.truetype(f,sz)
 return ImageFont.load_default()
dr.text((28,16),'M02 / SUNSTONE • MODULAR MESH TURNAROUNDS',font=font(30,True),fill='#4b4037')
dr.text((29,53),'Actual GLB geometry • orthographic views • equal per-row scale • intentionally untextured matte materials',font=font(18),fill='#75685c')
for x,t in [(558,'FRONT'),(908,'SIDE'),(1258,'TOP')]:dr.text((x,79),t,font=font(14,True),fill='#75685c',anchor='mm')
def srgb(v):return max(0,min(255,round(255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))))
ns={n['name']:n for n in j['nodes'] if 'mesh' in n}
for row,a in enumerate(manifest['assets']):
 y=header+row*rh
 dr.rounded_rectangle((12,y,W-12,y+rh-4),radius=12,fill='#e8e0d2' if row%2 else '#eee7db')
 dr.text((27,y+20),a['id'],font=font(18,True),fill='#573f30')
 dr.text((27,y+48),f"{a['triangles']:,} triangles",font=font(14),fill='#65574b')
 d=a['dimensions_xyz_m'];dr.text((27,y+69),f"{d[0]:.2f} × {d[1]:.2f} × {d[2]:.2f} m",font=font(14),fill='#65574b')
 desc=a['description'];words=desc.split();s='';yy=y+91
 for word in words:
  q=(s+' '+word).strip()
  if dr.textlength(q,font=font(13))>310 and s:dr.text((27,yy),s,font=font(13),fill='#857364');yy+=17;s=word
  else:s=q
 if s:dr.text((27,yy),s,font=font(13),fill='#857364')
 tris=[]
 for p in j['meshes'][ns[a['id']]['mesh']]['primitives']:
  v=acc(j,b,p['attributes']['POSITION']);ix=acc(j,b,p['indices']).ravel().reshape((-1,3))
  c=j['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorFactor',[.7,.7,.7,1]);rgb=np.array([srgb(z) for z in c[:3]])
  for t in v[ix]:tris.append((t,rgb))
 flat=np.vstack([t for t,c in tris]);mid=(flat.max(axis=0)+flat.min(axis=0))/2;scale=112/max(np.ptp(flat,axis=0).max(),.00001)
 # glTF axes X horizontal, Y up, -Z original forward.
 for col,(a0,a1,depth,sgn) in enumerate([(0,1,2,1),(2,1,0,1),(0,2,1,1)]):
  cx=558+col*350;cy=y+rh/2
  dr.line((cx-125,cy+57,cx+125,cy+57),fill='#c9baab',width=1)
  for t,c in sorted(tris,key=lambda tc:float(tc[0][:,depth].mean())*sgn):
   pp=(t-mid)*scale;n=np.cross(t[1]-t[0],t[2]-t[0]);n/=max(np.linalg.norm(n),.00001)
   shade=.72+.28*abs(n@np.array([.43,.82,.38]));fill=tuple(int(np.clip(k*shade,0,255)) for k in c)
   pts=[(round(cx+v[a0]),round(cy-v[a1])) for v in pp];dr.polygon(pts,fill=fill)
dr.text((30,H-30),'Scale normalization is per asset; these are geometry QA projections, not final in-game materials or screenshots.',font=font(15),fill='#75685c')
im.save(ROOT/'m02_asset_turnarounds.png')
print(json.dumps({k:v for k,v in audit.items() if k!='walkway_contact_checks'},indent=2));print('continuous_walkway_transitions',len(checks))

