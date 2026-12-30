from pathlib import Path
import json,struct
p=Path(__file__).resolve().parent
def g(f):
 b=f.read_bytes();l=struct.unpack_from('<I',b,12)[0];assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b);return json.loads(b[20:20+l]),b[28+l:]
def jb(j):return [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
def tr(j):return {n['name']:{k:v for k,v in n.items() if k in ['translation','rotation','scale']} for n in j['nodes'] if n.get('name') in jb(j)}
def ib(j,b):
 a=j['accessors'][j['skins'][0]['inverseBindMatrices']];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return b[o:o+a['count']*64]
def triangles(j):return sum(j['accessors'][q['indices']]['count']//3 for x in j['meshes'] for q in x['primitives'])
def nodes(j):return sorted(n['name'] for n in j['nodes'] if 'mesh' in n)
a,x=g(p/'source/Verrin_Base_Rig_v001.glb');b,y=g(p/'Verrin_v002_Base.glb');c,z=g(p/'Verrin_v002_PosePreview.glb')
assert len(jb(b))==59 and jb(a)==jb(b)==jb(c) and tr(a)==tr(b) and ib(a,x)==ib(b,y)
assert nodes(a)==nodes(b)==nodes(c) and triangles(a)==triangles(b)==triangles(c)
assert not b.get('animations') and {q['name'] for q in c['animations']}=={'Idle','LandContact','Turn','Walk'}
m=json.loads((p/'face_refinement_manifest.json').read_text());assert m['bone_rest_and_skin_weights_unchanged'] and all(v['finite'] for v in m['samples'])
d={'pass':True,'joints':59,'ordered_joint_names_equal':True,'rest_trs_equal':True,'inverse_bind_bytes_equal':True,'source_mesh_nodes_preserved':nodes(b),'triangles':triangles(b),'material_count':len(b['materials']),'face_hair_sample_checks':len(m['samples']),'all_finite':True,'animations':[q['name'] for q in c['animations']]}
(p/'validation.json').write_text(json.dumps(d,indent=2));print(d)
