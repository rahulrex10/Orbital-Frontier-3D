"""Structural/per-asset GLB validation; exact scene geometry primitive parity and intended route proxy checks."""
import json,struct,pathlib,math
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parent
m=json.loads((ROOT/'sunstone_expansion_manifest.json').read_text())
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
COMP={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def parse(name):
 b=(ROOT/name).read_bytes();magic,ver,l=struct.unpack_from('<4sII',b)
 assert magic==b'glTF' and ver==2 and len(b)==l
 n,t=struct.unpack_from('<II',b,12);assert t==0x4E4F534A;j=json.loads(b[20:20+n]);off=20+n
 q,t=struct.unpack_from('<II',b,off);assert t==0x004E4942
 raw=b[off+8:off+8+q];assert len(raw)==q
 return j,raw,len(b)
def acc(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype(DT[a['componentType']]);n=COMP[a['type']]
 off=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',dt.itemsize*n)
 assert off+(a['count']-1)*st+dt.itemsize*n<=len(b)
 return np.ndarray((a['count'],n),dt,buffer=b,offset=off,strides=(st,dt.itemsize))
def metrics(name):
 j,b,size=parse(name);ns=[n for n in j['nodes'] if 'mesh' in n];cnt={};mat=set();prims=0
 for n in ns:
  ts=0
  for p in j['meshes'][n['mesh']]['primitives']:
   xyz=acc(j,b,p['attributes']['POSITION']);assert np.isfinite(xyz).all(),name
   ix=acc(j,b,p['indices']).ravel() if 'indices' in p else np.arange(len(xyz))
   assert p.get('mode',4)==4 and len(ix)%3==0 and ix.max()<len(xyz) and ix.min()>=0,name
   ts+=len(ix)//3;prims+=1;mat.add(p.get('material',-1))
  cnt[n['name']]=ts
 return dict(file=name,bytes=size,mesh_nodes=len(ns),unique_meshes=len(j['meshes']),material_primitives=prims,triangles=sum(cnt.values()),materials=len(mat),node_triangles=cnt),j,b
kit,kj,kb=metrics('sunstone_expansion_modular_kit.glb')
new=set(a['node'] for a in m['assets'])
assert len(new)==m['new_asset_count']==kit['mesh_nodes']
assert set(kit['node_triangles'])==new
assert all(a['triangles']==kit['node_triangles'][a['node']] for a in m['assets'])
base=set(['P_CanyonCliff_A','P_CanyonCliff_B','P_TerraceBlock','P_CanalEdge','P_TerraceBridge','P_CanyonArch','P_StairFlight','P_StoneParapet','P_RailSegment','P_RubbleScatter','P_Shrub','P_TerraceLantern','P_MarketCanopy','P_TerraceDoor','P_RetainingWall','P_CanalWaterStrip','P_PaperGlider'])
assert not base&new
aud=[]
states={}
def slim(d):return {k:v for k,v in d.items() if k!='node_triangles'}
for s in m['scenes']:
 batch,j,b=metrics(s['scene_file']);named,nj,nb=metrics(s['named_scene_file']);coll,cj,cb=metrics(s['collision_file'])
 assert batch['triangles']==named['triangles']==s['triangles'],s['id']
 assert coll['triangles']==s['collision_triangles']
 assert set(n['name'] for n in cj['nodes'] if 'mesh' in n)==set(p['name'] for p in s['proxies'])
 assert not any(x.startswith('COL_') for x in batch['node_triangles'])
 assert batch['material_primitives']<named['material_primitives']
 states[s['id']]={n['name']:n for n in nj['nodes']}
 aud.append(dict(id=s['id'],named=slim(named),batch=slim(batch),collision=slim(coll),primitive_reduction_percent=round(100*(1-batch['material_primitives']/named['material_primitives']),1)))
dry=next(s for s in m['scenes'] if s['id']=='M12_DAM_DRY')
wet=next(s for s in m['scenes'] if s['id']=='M12_DAM_WET')
# Wet and dry collision names may receive Blender scene suffix .001, so compare normalized geometry fields not global object labels.
def norm(s):return sorted(([p['kind'],p['blender_center'],p['blender_size'],p['rotation_about_y']] for p in s['proxies']),key=str)
assert norm(dry)==norm(wet)
# Compare independently raised shutter nodes before/after; Blender global suffix may append .001.
def panels(id):return sorted([(n.get('name'),n.get('translation',[0,0,0])) for n in states[id].values() if n.get('extras',{}).get('asset_id')=='P_DamSluicePanel'],key=lambda x:x[1][0])
dp,wp=panels('M12_DAM_DRY'),panels('M12_DAM_WET')
assert len(dp)==len(wp)==3 and all(abs(w[1][1]-d[1][1]-4.09)<.01 for d,w in zip(dp,wp))
# Proxy overlap graph for walkable surfaces. Not collision capsule/traversal physics.
def by(s,key):
 return next(p for p in s['proxies'] if p['name'].startswith('COL_'+key))
def contact(a,b,tol=.09):
 c,d=a['blender_center'],b['blender_center'];u,v=a['blender_size'],b['blender_size']
 overlap=[round((u[i]+v[i])/2-abs(c[i]-d[i]),4) for i in (0,1)]
 rise=round((d[2]+v[2]/2)-(c[2]+u[2]/2),4)
 assert min(overlap)>=-.002 and abs(rise)<=tol,(a['name'],b['name'],overlap,rise)
 return dict(a=a['name'],b=b['name'],overlap_xy_m=overlap,rise_m=rise)
paths={}
for s in m['scenes']:
 id=s['id'];r=[]
 if id=='M06_UNDERBELLY':
  for i in range(5):r.append(contact(by(s,'Walk'+str(i)),by(s,'Walk'+str(i+1))))
  for j,i in enumerate([1,3,5]):
   r.append(contact(by(s,'Walk'+str(i)),by(s,'RescueSpur'+str(j))))
   r.append(contact(by(s,'RescueSpur'+str(j)),by(s,'Refuge'+str(j))))
 elif id.startswith('M12'):
  for i in range(2):
   r.append(contact(by(s,'OperatorDeck'+str(i)),by(s,'WalkBridge'+str(i))))
   r.append(contact(by(s,'WalkBridge'+str(i)),by(s,'OperatorDeck'+str(i+1))))
 elif id.startswith('M15'):
  seq=['CommunityTerrace','CommunityLink','BridgeLandingRight','RestoredBridge','BridgeLandingLeft','GardenTerrace']
  for a,b in zip(seq,seq[1:]):r.append(contact(by(s,a),by(s,b)))
 paths[id]=r
audit=dict(kit=slim(kit),new_assets=sorted(new),m02_base_names_reused_but_not_in_new_kit=True,scenes=aud,dry_wet_collision_parity=True,raised_shutters=wp,walkable_contact_pairs=paths,limits='Container/index/finite geometry/triangle and primitive parity plus authored proxy contact QA. Actual collision physics, Android FPS, mission playtest not asserted.')
(ROOT/'sunstone_expansion_validation.json').write_text(json.dumps(audit,indent=2))
print('KIT',len(new),kit['triangles'],kit['material_primitives'])
for x in aud:print(x['id'],x['named']['material_primitives'],'->',x['batch']['material_primitives'],x['batch']['triangles'],'triangles,',x['collision']['mesh_nodes'],'collision nodes')
print('CONTACT_PAIRS',sum(map(len,paths.values())),'M12_DRY_WET_PARITY',True)

