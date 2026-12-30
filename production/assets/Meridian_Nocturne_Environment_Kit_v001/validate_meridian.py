"""Validate real GLB containers, accessors, primitive/material counts and parity.
Writes a structural report and actual orthographic projections for each asset.
"""
import json,struct,math,os,pathlib
from collections import Counter
import numpy as np
from PIL import Image,ImageDraw,ImageFont
ROOT=pathlib.Path(__file__).resolve().parent
M=json.loads((ROOT/'meridian_asset_manifest.json').read_text())
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
COMP={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def parse(file):
 b=(ROOT/file).read_bytes();magic,version,size=struct.unpack_from('<4sII',b)
 assert magic==b'glTF' and version==2 and size==len(b)
 n,t=struct.unpack_from('<II',b,12);assert t==0x4E4F534A
 j=json.loads(b[20:20+n]);pos=20+n
 bl,bt=struct.unpack_from('<II',b,pos);assert bt==0x004E4942
 raw=b[pos+8:pos+8+bl];assert len(raw)==bl and pos+8+bl==len(b)
 return j,raw
def accessor(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 dtype=np.dtype(DT[a['componentType']]);n=COMP[a['type']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dtype.itemsize*n)
 assert offset+(a['count']-1)*stride+dtype.itemsize*n<=len(b)
 return np.ndarray((a['count'],n),dtype,buffer=b,offset=offset,strides=(stride,dtype.itemsize))
def mesh_counts(j,b,i):
 n=0;c=Counter()
 for p in j['meshes'][i]['primitives']:
  assert p.get('mode',4)==4
  xyz=accessor(j,b,p['attributes']['POSITION']);assert np.isfinite(xyz).all()
  ix=accessor(j,b,p['indices']).ravel() if 'indices' in p else np.arange(len(xyz))
  assert len(ix)%3==0 and len(ix)>0 and ix.max()<len(xyz) and ix.min()>=0
  num=len(ix)//3;n+=num;c[j['materials'][p['material']]['name']]+=num
 return n,c
files={'kit':'meridian_modular_kit.glb','scene':'meridian_assembled_scene.glb','mobile_batched':'meridian_mobile_batched.glb','collisions':'meridian_collision_proxies.glb'}
report={};nodes_by={}
for key,file in files.items():
 j,b=parse(file);nodes=[n for n in j['nodes'] if 'mesh' in n];names=[n['name'] for n in nodes]
 assert len(set(names))==len(names)
 stat=[mesh_counts(j,b,n['mesh']) for n in nodes]
 counts=Counter()
 for count,mat_count in stat:counts.update(mat_count)
 r={'bytes':(ROOT/file).stat().st_size,'mesh_nodes':len(nodes),'unique_mesh_definitions':len(j['meshes']),'material_count':len(j.get('materials',[])),'primitive_definitions':sum(len(m['primitives']) for m in j['meshes']),'renderable_primitive_instances':sum(len(j['meshes'][n['mesh']]['primitives']) for n in nodes),'triangles':sum(n for n,c in stat),'triangles_by_material':dict(sorted(counts.items()))}
 report[key]=r;nodes_by[key]=names
 if key=='kit':
  assert set(names)==set(a['node'] for a in M['assets'])
  per=dict(zip(names,(n for n,c in stat)))
  assert all(per[a['node']]==a['triangles'] for a in M['assets'])
  assert r['triangles']==M['modular_triangles'];kit_j,kit_b=j,b
 if key=='scene':assert r['triangles']==M['scene_triangles'] and r['mesh_nodes']==M['object_count']
 if key=='mobile_batched':
  assert r['triangles']==M['mobile_variant']['triangles']==M['scene_triangles']
  assert sum('_interactive' in n for n in names)==M['mobile_variant']['interactive_nodes']
  assert sum(n.startswith('B_') for n in names)==M['mobile_variant']['static_batches']
 if key=='collisions':
  assert r['triangles']==M['collision_triangles'] and r['mesh_nodes']==M['collision_count']
  assert set(names)==set(a['id'] for a in M['collision_proxies'])
 if key!='collisions':assert not any(n.startswith(('C_','Preview_','Meridian_Overview')) for n in names)
assert report['scene']['triangles_by_material']==report['mobile_batched']['triangles_by_material']
report['batch_reduction']={'source_primitive_instances':report['scene']['renderable_primitive_instances'],'batched_primitive_instances':report['mobile_batched']['renderable_primitive_instances'],'reduction_percent':round(100*(1-report['mobile_batched']['renderable_primitive_instances']/report['scene']['renderable_primitive_instances']),2),'triangle_material_parity':True,'note':'primitive instance count is a structural draw-call proxy, not measured Android frame rate'}
qa=json.loads((ROOT/'meridian_contact_validation.json').read_text())
assert qa['floor_samples']==qa['floor_pass'] and qa['route_clear_samples']==qa['route_clear_pass']
report['contact_checks']={k:qa[k] for k in ['floor_samples','floor_pass','route_clear_samples','route_clear_pass']}
report['limitations']='Validated GLB structure, indexed triangles, material parity, unique IDs, sampled floor geometry and overhead rays. Not integrated, not capsule-swept or playtested, not an APK or certified mobile FPS.'
(ROOT/'meridian_validation.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
# True orthographic projections, no generated/AI artwork. One asset per row, equal scale in each row.
j,b=kit_j,kit_b
W=1640;rh=158;header=110;H=header+len(M['assets'])*rh+40
im=Image.new('RGB',(W,H),'#12202a');dr=ImageDraw.Draw(im)
def font(sz,bold=False):
 f='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf'
 return ImageFont.truetype(f,sz)
dr.text((30,14),'MERIDIAN / NOCTURNE • MODULAR ASSET TURNAROUNDS',font=font(31,True),fill='#e1c4a3')
dr.text((31,54),'Actual GLB geometry • front / side / top • per-row scale • matte material approximation',font=font(19),fill='#9faab0')
for x,t in [(692,'FRONT'),(1050,'SIDE'),(1408,'TOP')]:dr.text((x,92),t,font=font(16,True),fill='#b7cbcc',anchor='mm')
def srgb(v):return max(0,min(255,round(255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))))
ns={n['name']:n for n in j['nodes'] if 'mesh' in n}
for row,a in enumerate(M['assets']):
 y=header+row*rh
 dr.rounded_rectangle((12,y,W-12,y+rh-4),radius=10,fill='#20303a' if row%2 else '#273740')
 dr.text((27,y+15),a['id'],font=font(16,True),fill='#ddb78c')
 dr.text((27,y+43),a['node']+'   |   '+f"{a['triangles']:,} triangles",font=font(14),fill='#c5cece')
 d=a['dimensions_xyz_m'];dr.text((27,y+65),f"{d[0]:.2f} × {d[1]:.2f} × {d[2]:.2f} m (Blender XYZ)",font=font(14),fill='#c5cece')
 words=a['description'].split();s='';yy=y+86
 for w in words:
  q=(s+' '+w).strip()
  if dr.textlength(q,font=font(14))>455 and s:dr.text((27,yy),s,font=font(14),fill='#94a6aa');yy+=18;s=w
  else:s=q
 if s:dr.text((27,yy),s,font=font(14),fill='#94a6aa')
 tris=[]
 for p in j['meshes'][ns[a['node']]['mesh']]['primitives']:
  v=accessor(j,b,p['attributes']['POSITION']);ix=accessor(j,b,p['indices']).ravel().reshape((-1,3))
  c=j['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorFactor',[.7,.7,.7,1]);rgb=np.array([srgb(z) for z in c[:3]])
  for t in v[ix]:tris.append((t,rgb))
 flat=np.vstack([t for t,c in tris]);mid=(flat.max(axis=0)+flat.min(axis=0))/2;scale=119/max(np.ptp(flat,axis=0).max(),.00001)
 for col,(a0,a1,depth,sgn) in enumerate([(0,1,2,1),(2,1,0,1),(0,2,1,1)]):
  cx=692+col*358;cy=y+rh/2
  dr.line((cx-135,cy+62,cx+135,cy+62),fill='#4a5f66',width=1)
  for t,c in sorted(tris,key=lambda tc:float(tc[0][:,depth].mean())*sgn):
   pp=(t-mid)*scale;n=np.cross(t[1]-t[0],t[2]-t[0]);n/=max(np.linalg.norm(n),.00001)
   shade=.72+.28*abs(n@np.array([.43,.82,.38]));fill=tuple(int(np.clip(k*shade,0,255)) for k in c)
   pts=[(round(cx+v[a0]),round(cy-v[a1])) for v in pp];dr.polygon(pts,fill=fill)
dr.text((30,H-33),'Geometry QA only. Individual model proportions are preserved; each row has its own normalized display scale.',font=font(16),fill='#9ba6aa')
im.save(ROOT/'meridian_asset_turnarounds.png')
