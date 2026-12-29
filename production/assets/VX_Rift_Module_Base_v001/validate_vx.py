import pathlib,struct,json,hashlib
P=pathlib.Path(__file__).resolve().parent;mf=json.loads((P/'asset_manifest.json').read_text())
def read(f):
 b=f.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b);return json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
def triangles(j):return sum(j['accessors'][q['indices']]['count']//3 for m in j['meshes'] for q in m['primitives'])
for path,expected in [('foundry.glb',mf['foundry_git_blob']),('frontier-v2.glb',mf['frontier_v2_git_blob'])]:
 f=P/'source'/path
 if f.exists():
  b=f.read_bytes();assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==expected
out=[]
for n,d in mf['assets'].items():
 a=read(P/(n+'_base_v001.glb'));c=read(P/(n+'_collision_v001.glb'))
 assert not a.get('animations') and not a.get('skins'); assert not c.get('animations')
 names=[v.get('name') for v in a['nodes']]
 assert d['pivot'] in names and n+'_VisualCenter' in names
 assert triangles(a)==d['render_triangles'];assert triangles(c)==12
 assert not any(x in ('Railguns','MissileRack') for x in names)
 out.append({'asset':n,'source_triangles':d['source_triangle_count'],'render_triangles':triangles(a),'meshes':len(a['meshes']),'primitives':sum(len(o['primitives']) for o in a['meshes']),'material_count':len(a['materials']),'collider_triangles':triangles(c),'named_visual_pivots_present':True,'source_weapon_meshes_absent':True})
(P/'validation.json').write_text(json.dumps({'pass':True,'items':out},indent=2));print(json.dumps(out,indent=2))
