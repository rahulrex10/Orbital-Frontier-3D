"""Validate GLB v2 headers, actual indexed geometry, finite bounds, named scene roots/anchors."""
from pathlib import Path
import struct,json,math
P=Path(__file__).resolve().parent
m=json.loads((P/'vehicle_manifest.json').read_text());report={}
types={5120:('b',1),5121:('B',1),5122:('h',2),5123:('H',2),5125:('I',4),5126:('f',4)}
cs={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
for n,a in m['assets'].items():
 report[n]={}
 for kind in ['model','collision']:
  path=P/a[kind];b=path.read_bytes();magic,version,total=struct.unpack_from('<4sII',b,0);assert magic==b'glTF' and version==2 and total==len(b)
  l1,t1=struct.unpack_from('<II',b,12);assert t1==0x4e4f534a;d=json.loads(b[20:20+l1]);p=20+l1;l2,t2=struct.unpack_from('<II',b,p);assert t2==0x004e4942;bn=b[p+8:p+8+l2]
  def accessor(k):
   ac=d['accessors'][k];bv=d['bufferViews'][ac['bufferView']];t,s=types[ac['componentType']];c=cs[ac['type']];off=bv.get('byteOffset',0)+ac.get('byteOffset',0);stride=bv.get('byteStride',s*c)
   return [struct.unpack_from('<'+t*c,bn,off+i*stride) for i in range(ac['count'])]
  nodes=d['nodes'];names=[x['name'] for x in nodes];assert len(names)==len(set(names))
  assert not any('camera' in x or 'skin' in x for x in nodes)
  if kind=='model':
   assert n+'_Root' in names
   assert all(x['name'] in names for x in a['anchors_blender'])
   assert all('mesh' not in nodes[names.index(x['name'])] for x in a['anchors_blender'])
  else:assert n+'_CollisionRoot' in names and n+'_CollisionProxy' in names
  prim=[p for me in d['meshes'] for p in me['primitives']]
  count=0;verts=0;allpos=[]
  for pr in prim:
   assert pr.get('mode',4)==4
   pos=accessor(pr['attributes']['POSITION']);norm=accessor(pr['attributes']['NORMAL']);ii=accessor(pr['indices'])
   assert all(math.isfinite(v) for ls in (pos,norm) for p in ls for v in p)
   assert len(ii)%3==0 and all(0<=k[0]<len(pos) for k in ii)
   assert len(norm)==len(pos);count+=len(ii)//3;verts+=len(pos);allpos.extend(pos)
  expected=a['source_triangles' if kind=='model' else 'collision_triangles'];assert count==expected,(n,kind,count,expected)
  bd=[[min(v[i] for v in allpos),max(v[i] for v in allpos)] for i in range(3)]
  report[n][kind]={'bytes':len(b),'triangles':count,'vertices_across_primitives':verts,'mesh_nodes':sum('mesh'in x for x in nodes),'material_primitives':len(prim),'unique_materials':len(d.get('materials',[])),'node_names':names,'gltf_local_bounds_xyz_m':bd,'status':'GLB binary structure, finite position/normal values, indexed triangles, named nodes verified'}
 print(n,report[n]['model']['triangles'],report[n]['model']['material_primitives'],report[n]['collision']['triangles'])
(P/'vehicle_export_qa.json').write_text(json.dumps(report,indent=2))
