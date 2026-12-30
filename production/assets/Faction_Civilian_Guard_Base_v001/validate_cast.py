from pathlib import Path
import json,struct,hashlib
P=Path(__file__).resolve().parent
ids=['Sky_Civilian','Basin_Civilian','Order_Guard']
def load(f):
 b=f.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b)
 return json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
def stats(j):
 return {'triangles':sum(j['accessors'][pr['indices']]['count']//3 for m in j['meshes'] for pr in m['primitives']),'mesh_count':len(j['meshes']),'primitive_count':sum(len(m['primitives']) for m in j['meshes']),'materials':len(j.get('materials',[]))}
def joints(j):return [j['nodes'][k]['name'] for k in j['skins'][0]['joints']]
def rest(j):return {n['name']:{k:v for k,v in n.items() if k in ('translation','rotation','scale')} for n in j['nodes'] if n.get('name') in joints(j)}
source=(P/'source/Vanguard.blend').read_bytes()
assert hashlib.sha1(b'blob '+str(len(source)).encode()+b'\0'+source).hexdigest()=='b56b0737e842936dbe54aff07448c56dfa7322b5'
sourceglb=P.parent/'verrin_character_base/source/vanguard.glb'
stock=load(sourceglb) if sourceglb.exists() else None
out=[]
for k in ids:
 b,c,q=(load(P/(k+s+'.glb')) for s in ['_Base','_Preview','_Collision'])
 m=json.loads((P/(k+'_Manifest.json')).read_text())
 assert len(joints(b))==59 and joints(b)==joints(c)
 if stock: assert joints(b)==joints(stock) and rest(b)==rest(stock)
 assert all(v['finite'] for v in m['samples'])
 assert not b.get('animations') and {a['name'] for a in c['animations']}=={'Idle','Walk'}
 assert stats(b)==stats(c)
 assert not set(['Sidearm','Sabre']) & set(n.get('name') for n in b['nodes'])
 assert not q.get('skins') and len(q['meshes'])==1
 out.append({'asset':k,'rig_bones':59,'source_rest_parity':bool(stock),'base':stats(b),'collision_ellipsoid':stats(q),'clips':[{ 'name':a['name'],'channels':len(a['channels'])} for a in c['animations']],'deformation_samples':len(m['samples']),'all_finite':True,'max_vertex_displacement_m':max(a['max_displacement_m'] for a in m['samples']),'weapon_nodes_absent':True})
(P/'validation.json').write_text(json.dumps({'source_sha1_git_blob_verified':True,'assets':out},indent=2));print(json.dumps(out,indent=2))
