"""Append only original authored HopAir animation buffers to the exact archived original GLB.
No prior mesh, material, node, inverse bind, texture or animation bytes replaced."""
import json,struct,pathlib,copy,hashlib
P=pathlib.Path(__file__).parent
def read(p):
 b=p.read_bytes();n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);off=20+n;bl,bt=struct.unpack_from('<II',b,off);assert bt==0x4e4942;return j,b[off+8:off+8+bl]
def write(p,j,b):
 raw=json.dumps(j,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4);b=bytes(b);b+=b'\0'*(-len(b)%4)
 p.write_bytes(struct.pack('<III',0x46546c67,2,28+len(raw)+len(b))+struct.pack('<II',len(raw),0x4e4f534a)+raw+struct.pack('<II',len(b),0x4e4942)+b)
src,bin0=read(P/'source/Verrin_v002_PosePreview.glb');new,bin1=read(P/'Verrin_HopAir_BlenderExport.glb');orig=copy.deepcopy(src)
a=copy.deepcopy(next(a for a in new['animations'] if a['name']=='HopAir'))
base=bytearray(bin0);indices={};names={n.get('name'):i for i,n in enumerate(src['nodes'])}
jointids=set(src['skins'][0]['joints']);jointnames={src['nodes'][i].get('name') for i in jointids};assert len(jointnames)==59
for c in a['channels']:
 n=new['nodes'][c['target']['node']];name=n['name'];assert name in jointnames
 o=src['nodes'][names[name]]
 # Preserve identical bind/rest transform. No applying/altering bone axes.
 for k in ['translation','rotation','scale','matrix']:assert n.get(k)==o.get(k),(name,k,n.get(k),o.get(k))
 c['target']['node']=names[name]
def add_accessor(i,is_time):
 key=(i,is_time)
 if key in indices:return indices[key]
 ac=copy.deepcopy(new['accessors'][i]);assert 'sparse' not in ac
 v=new['bufferViews'][ac['bufferView']];assert v.get('buffer',0)==0 and 'byteStride' not in v
 off=v.get('byteOffset',0);raw=bytearray(bin1[off:off+v['byteLength']]);ao=ac.get('byteOffset',0)
 if is_time:
  assert ac['type']=='SCALAR' and ac['componentType']==5126
  times=list(struct.unpack_from('<'+'f'*ac['count'],raw,ao));start=times[0];times=[t-start for t in times];assert abs(times[-1]-.48)<1e-5
  times[0]=0;times[-1]=.48;struct.pack_into('<'+'f'*len(times),raw,ao,*times);ac['min']=[0.];ac['max']=[.48]
 base.extend(b'\0'*(-len(base)%4));idx=len(src['bufferViews']);src['bufferViews'].append({'buffer':0,'byteOffset':len(base),'byteLength':len(raw)});base.extend(raw);ac['bufferView']=idx
 oi=len(src['accessors']);src['accessors'].append(ac);indices[key]=oi;return oi
for s in a['samplers']:
 s['input']=add_accessor(s['input'],True);s['output']=add_accessor(s['output'],False)
src['animations'].append(a);src['buffers'][0]['byteLength']=len(base)
out=P/'Verrin_v003_HopAir.glb';write(out,src,base)
j,b=read(out);assert b[:len(bin0)]==bin0;assert j['animations'][:-1]==orig['animations'];assert j['accessors'][:len(orig['accessors'])]==orig['accessors'];assert j['bufferViews'][:len(orig['bufferViews'])]==orig['bufferViews']
assert {k:v for k,v in j.items() if k not in ['buffers','animations','accessors','bufferViews']}=={k:v for k,v in orig.items() if k not in ['buffers','animations','accessors','bufferViews']}
report={'status':'PASS','source_sha256':hashlib.sha256((P/'source/Verrin_v002_PosePreview.glb').read_bytes()).hexdigest(),'new_sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'unchanged_original_binary_bytes':len(bin0),'joint_count':len(jointnames),'new_clip_channels':len(a['channels']),'new_clip_duration_s':.48,'old_animations_unchanged':True,'all_prior_non_animation_JSON_unchanged':True,'inverse_bind_and_weights_unchanged':True,'new_bytes':out.stat().st_size};(P/'append_validation.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
