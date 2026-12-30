"""Validate binary GLB accessor data, joints, exported weights and sampled animation tracks."""
import json,struct,math,os
from pathlib import Path
P=Path(__file__).resolve().parent
report={}
types={5120:('b',1),5121:('B',1),5122:('h',2),5123:('H',2),5125:('I',4),5126:('f',4)}
size={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
for n in ['RedWingPilot','FactionCaptain']:
 path=P/(n+'_base_v001.glb');b=path.read_bytes();magic,version,length=struct.unpack_from('<4sII',b,0)
 assert magic==b'glTF' and version==2 and length==len(b)
 l1,t1=struct.unpack_from('<II',b,12);assert t1==0x4e4f534a
 d=json.loads(b[20:20+l1]);pos=20+l1;l2,t2=struct.unpack_from('<II',b,pos);assert t2==0x004e4942
 bin=b[pos+8:pos+8+l2]
 def accessor(a):
  ac=d['accessors'][a];bv=d['bufferViews'][ac['bufferView']];comp,s=types[ac['componentType']];count=size[ac['type']];offset=bv.get('byteOffset',0)+ac.get('byteOffset',0);stride=bv.get('byteStride',s*count);fmt='<'+comp*count
  return [struct.unpack_from(fmt,bin,offset+i*stride) for i in range(ac['count'])]
 nodes=d['nodes'];skins=d.get('skins',[]);assert len(skins)==1
 skin=skins[0];joints=skin['joints'];joint_names=[nodes[j]['name'] for j in joints]
 req=['Hips','Head','LeftHand','RightHand','LeftFoot','RightFoot','Spine','Neck','LeftArm','LeftForeArm','RightArm','RightForeArm']
 assert all(x in joint_names for x in req) and len(joints)==23
 inv=accessor(skin['inverseBindMatrices']);assert len(inv)==len(joints) and all(math.isfinite(x) for a in inv for x in a)
 primitives=[p for m in d['meshes'] for p in m['primitives']]
 tri=sum(d['accessors'][p['indices']]['count']//3 for p in primitives);verts=0;weight_error=0;max_index=0
 for p in primitives:
  at=p['attributes'];assert {'POSITION','NORMAL','JOINTS_0','WEIGHTS_0'}<=set(at)
  positions=accessor(at['POSITION']);weights=accessor(at['WEIGHTS_0']);js=accessor(at['JOINTS_0']);idx=accessor(p['indices'])
  assert len(positions)==len(weights)==len(js) and all(math.isfinite(v) for a in positions for v in a)
  assert all(0<=v[0]<len(positions) for v in idx)
  weight_error=max(weight_error,max(abs(sum(a)-1) for a in weights))
  assert all(0<=j<len(joints) for a in js for j in a)
  max_index=max(max_index,max(j for a in js for j in a));verts+=len(positions)
 assert weight_error<1e-5
 anims=[]
 for a in d.get('animations',[]):
  durations=[];varies=0
  for s in a['samplers']:
   times=[k[0] for k in accessor(s['input'])];vals=accessor(s['output'])
   assert len(times)==len(vals) and all(t2>=t1 for t1,t2 in zip(times,times[1:]))
   assert all(math.isfinite(v) for x in vals for v in x)
   if any(any(abs(v-r)>1e-5 for v,r in zip(x,vals[0])) for x in vals[1:]):varies+=1
   durations.append(times[-1]-times[0])
  anims.append({'name':a['name'],'channels':len(a['channels']),'duration_s':round(max(durations),4),'varying_channels':varies})
 assert {a['name'] for a in anims}=={'Idle','Gesture'} and all(a['varying_channels']>0 for a in anims)
 report[n]={'glb_bytes':len(b),'mesh_nodes':sum('mesh'in x for x in nodes),'mesh_definitions':len(d['meshes']),'material_primitives':len(primitives),'triangles':tri,'gltf_vertex_count_total':verts,'skin_count':len(skins),'joint_names':joint_names,'joint_count':len(joints),'weights_max_error':weight_error,'joint_max_index':max_index,'animations':anims,'status':'binary GLB structure, weight indices, inverse binds and varying action tracks verified'}
 print(n,report[n])
(P/'character_export_qa.json').write_text(json.dumps(report,indent=2))
