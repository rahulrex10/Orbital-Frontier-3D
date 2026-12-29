import json,struct,hashlib,pathlib,numpy as np
from collections import Counter
sha=lambda b:hashlib.sha256(b).hexdigest()
def audit(path):
 b=path.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b)),path;n,typ=struct.unpack_from('<II',b,12);assert typ==0x4e4f534a;j=json.loads(b[20:20+n]);bc=20+n;bn,bt=struct.unpack_from('<II',b,bc);assert bt==0x004e4942;buf=b[bc+8:bc+8+bn];assert not any('uri' in v for v in j.get('buffers',[]));assert not any('uri' in x for x in j.get('images',[])),path
 dtype={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};comp={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(dtype[a['componentType']]);c=comp[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',t.itemsize*c);x=np.ndarray(shape=(a['count'],c),dtype=t,buffer=buf,offset=off,strides=(st,t.itemsize));assert np.isfinite(x).all();
  if a.get('normalized') and t.kind in 'ui':x=np.maximum(x.astype(float)/np.iinfo(t).max,-1)
  return x
 nodes=j.get('nodes',[]);meshes=j.get('meshes',[]);skins=j.get('skins',[]);root_scene=j['scenes'][j.get('scene',0)]['nodes'];trans={}
 def matrix(n):
  if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
  x,y,z,w=n.get('rotation',[0,0,0,1]);m=np.eye(4);m[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];m[:3,:3]=m[:3,:3]@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
 def visit(i,parent):
  m=parent@matrix(nodes[i]);trans[i]=m
  for child in nodes[i].get('children',[]):visit(child,m)
 for i in root_scene:visit(i,np.eye(4))
 prim_count=0;tri=0;mats=set();skinprim=0;weighted=0;jerr=0;maxw=0.;mins=np.array([np.inf]*3);maxs=-mins.copy();node_rows=[];skin_sets=[]
 for sk in skins:
  joints=sk['joints'];si=acc(sk['inverseBindMatrices']);assert len(si)==len(joints);skin_sets.append(joints)
 for i,node in enumerate(nodes):
  if 'mesh' not in node or i not in trans:continue
  nt=0;np_=0;ns=0;mn=np.array([np.inf]*3);mx=-mn.copy();sidx=node.get('skin')
  for p in meshes[node['mesh']]['primitives']:
   at=p['attributes'];pos=acc(at['POSITION']);assert p.get('mode',4)==4,(path,p.get('mode'));idx=acc(p['indices']).flatten() if 'indices'in p else np.arange(len(pos));assert idx.min()>=0 and idx.max()<len(pos) and len(idx)%3==0;nt+=len(idx)//3;np_+=1
   v=(np.c_[pos,np.ones(len(pos))]@trans[i].T)[:,:3];mn=np.minimum(mn,v.min(axis=0));mx=np.maximum(mx,v.max(axis=0));
   if 'material'in p:mats.add(p['material'])
   if sidx is not None:
    assert 'JOINTS_0' in at and 'WEIGHTS_0' in at;ns+=1;ws=[]
    for k in range(4):
     if f'WEIGHTS_{k}' not in at:continue
     w=acc(at[f'WEIGHTS_{k}']);jnt=acc(at[f'JOINTS_{k}']);assert w.shape==jnt.shape and len(w)==len(pos);jerr+=int(((jnt<0)|(jnt>=len(skins[sidx]['joints']))).sum());ws.append(w)
    w=np.concatenate(ws,axis=1);maxw=max(maxw,float(np.max(abs(w.sum(axis=1)-1))));weighted+=len(w)
  mins=np.minimum(mins,mn);maxs=np.maximum(maxs,mx);prim_count+=np_;tri+=nt;skinprim+=ns;node_rows.append({'name':node.get('name'),'mesh':node['mesh'],'skin':sidx,'triangles':nt,'primitives':np_,'skinned_primitives':ns,'bounds_raw_node_transformed_gltf_xyz_m':[mn.round(5).tolist(),mx.round(5).tolist()]})
 assert jerr==0,(path,jerr)
 assert maxw<.005,(path,maxw)
 anim=[]
 for a in j.get('animations',[]):
  tm=[];var=0
  for sampler in a['samplers']:
   t=acc(sampler['input']).flatten();v=acc(sampler['output']);assert (np.diff(t)>=0).all();tm.extend([float(t.min()),float(t.max())]);var+=int(np.max(np.abs(v-v[0]))>1e-5)
  anim.append({'name':a.get('name'), 'duration_s':round(max(tm)-min(tm),5),'first_key_s':round(min(tm),5),'last_key_s':round(max(tm),5),'channels':len(a['channels']),'varying_samplers':var})
 return {'file':path.name,'bytes':len(b),'sha256':sha(b),'triangles_scene_node_instances':tri,'primitive_instances':prim_count,'mesh_nodes':len(node_rows),'mesh_definitions':len(meshes),'material_count_used':len(mats),'skin_count':len(skins),'skinned_primitive_instances':skinprim,'unique_joint_nodes':len(set(q for x in skin_sets for q in x)),'skin_joint_counts':[len(x) for x in skin_sets],'joint_names':sorted(set(nodes[q].get('name','') for x in skin_sets for q in x)),'weighted_export_vertices_primitive_total':weighted,'weight_max_abs_error':maxw if weighted else None,'invalid_joint_indices':jerr,'animations':anim,'bounds_raw_node_transformed_gltf_xyz_m':[mins.round(5).tolist(),maxs.round(5).tolist()],'bounds_scope':'raw rest geometry node transformed, includes optional attached visuals; not sampled deformed pose or physics collision','nodes':node_rows,'self_contained':True}
