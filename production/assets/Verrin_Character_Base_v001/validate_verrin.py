import json,struct,pathlib,hashlib
p=pathlib.Path(__file__).resolve().parent
def g(f):
 b=f.read_bytes(); assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b)
 return json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
def joints(j):return [j['nodes'][k]['name'] for k in j['skins'][0]['joints']]
def skeleton(j):
 names=set(joints(j));return {n['name']:{k:v for k,v in n.items() if k in ['translation','rotation','scale']} for n in j['nodes'] if n['name'] in names}
def totals(j):return sum(j['accessors'][pr['indices']]['count']//3 for m in j['meshes'] for pr in m['primitives'])
def meshnames(j):return sorted(n['name'] for n in j['nodes'] if 'mesh' in n)
def blob(f):
 b=f.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
a,b,c=(g(p/f) for f in ['source/vanguard.glb','Verrin_Base_Rig.glb','Verrin_PosePreview.glb'])
assert blob(p/'source/Vanguard.blend')=='b56b0737e842936dbe54aff07448c56dfa7322b5'
assert blob(p/'source/vanguard.glb')=='7b27e5c026fdf818a31102c3993e962d17e3e0c6'
assert joints(a)==joints(b)==joints(c) and len(joints(b))==59
assert skeleton(a)==skeleton(b)
assert meshnames(a)==meshnames(b)==meshnames(c)
assert totals(a)==totals(b)==totals(c)
assert len(a['images'])==len(b['images'])==2
assert not b.get('animations')
assert {x['name'] for x in c['animations']}=={'Idle','Walk','Turn','LandContact'}
m=json.loads((p/'rig_manifest.json').read_text())
assert all(v['finite'] for v in m['sampled_deformation'])
r={'pass':True,'source_git_blob_hashes_verified':True,'ordered_joint_names_equal':True,'static_rest_joint_trs_equal':True,'mesh_nodes':meshnames(b),'triangles':totals(b),'materials':len(b['materials']),'textures':len(b['images']),'primitive_count':sum(len(o['primitives']) for o in b['meshes']),'preview_clips':[{ 'name':x['name'],'channels':len(x['channels'])} for x in c['animations']],'sampled_deformation_checks':len(m['sampled_deformation']),'all_deformation_samples_finite':True,'max_vertex_displacement_m':max(v['max_displacement_m'] for v in m['sampled_deformation'])}
(p/'validation.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
