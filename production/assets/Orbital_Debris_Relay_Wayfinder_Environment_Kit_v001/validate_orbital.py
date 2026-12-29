"""Read-only GLB structure/mesh counts and source manifest integrity."""
import json,struct,pathlib,math
p=pathlib.Path(__file__).resolve().parent
def check(file):
 b=(p/file).read_bytes();magic,version,total=struct.unpack_from('<4sII',b,0);assert magic==b'glTF' and version==2 and total==len(b),file
 n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON';d=json.loads(b[20:20+n]);assert d['asset']['version']=='2.0';off=20+n;blen,btyp=struct.unpack_from('<I4s',b,off);assert btyp==b'BIN\0' and off+8+blen==len(b);binb=b[off+8:];assert d['buffers'][0]['byteLength']<=len(binb)
 for v in d['bufferViews']:
  assert v.get('byteOffset',0)+v['byteLength']<=len(binb),v
 def ensure_indices(pr):
  a=d['accessors'][pr['indices']];bv=d['bufferViews'][a['bufferView']];assert a['type']=='SCALAR' and a['count']%3==0
  c={5121:'B',5123:'H',5125:'I'}[a['componentType']];size=struct.calcsize(c);off=bv.get('byteOffset',0)+a.get('byteOffset',0);data=binb[off:off+a['count']*size];assert len(data)==a['count']*size
  count=d['accessors'][pr['attributes']['POSITION']]['count'];assert max(i[0] for i in struct.iter_unpack('<'+c,data))<count
 for m in d['meshes']:
  for pr in m['primitives']:assert pr.get('mode',4)==4;ensure_indices(pr)
 nodes=[n for n in d['nodes'] if 'mesh' in n];pr=sum(len(d['meshes'][n['mesh']]['primitives']) for n in nodes);tris=sum(d['accessors'][q['indices']]['count']//3 for n in nodes for q in d['meshes'][n['mesh']]['primitives'])
 return dict(file=file,bytes=len(b),mesh_nodes=len(nodes),unique_mesh_definitions=len(d['meshes']),renderable_primitives=pr,triangles=tris,materials=len(d.get('materials',[])),nodes=[x.get('name') for x in nodes],gltf_version=d['asset']['version'],status='PASS')
files=['orbital_modular_kit.glb','orbital_sample_scene.glb','orbital_sample_batched.glb','orbital_collision_proxies.glb'];kit,scene,batch,collision=[check(f) for f in files];manifest=json.loads((p/'orbital_asset_manifest.json').read_text())
assert len(kit['nodes'])==len(manifest['assets'])
assert all(a['node'] in kit['nodes'] for a in manifest['assets'])
assert scene['triangles']==batch['triangles']==manifest['scene']['triangles'];assert collision['mesh_nodes']==manifest['scene']['proxy_count']
q=json.loads((p/'orbital_contact_validation.json').read_text());assert q['total']==q['passed'] and not q['failed']
out={'schema':1,'validation':'PASS','files':[kit,scene,batch,collision],'primitive_reduction_percent':round((1-batch['renderable_primitives']/scene['renderable_primitives'])*100,2),'route_sample_count':q['total'],'route_passed':q['passed'],'notes':['Renderable primitive count is an offline estimate of static primitive draw submission, not measured FPS.','GLB index values, position accessor ranges, container lengths and scene/kit/collision match verified.','No runtime capsule physics or Android benchmark performed.']}
(p/'orbital_validation.json').write_text(json.dumps(out,indent=2));print(json.dumps({k:v for k,v in out.items() if k!='files'},indent=2))
for f in out['files']: print(f['file'],f['mesh_nodes'],f['renderable_primitives'],f['triangles'],f['materials'])
