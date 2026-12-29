import pathlib,struct,json,copy,hashlib
P=pathlib.Path(__file__).parent
visual=P.parent/'verrin_character_v003/Verrin_v003_PosePreview.glb'
motion=P.parent/'verrin_locomotion_v004/Verrin_v004_Locomotion.glb'
base=P.parent/'verrin_character_v003/Verrin_v003_Base.glb'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(visual)=='2738b025b0655a66f87cf569b3ccf6288517aa5c5d0238e12e55e7e018635d24'
assert sha(motion)=='f6dc7161678d048c33fdd15919123e47e29e270225f991c027e66bd57ec63d1b'
assert sha(base)=='815eab07911de0f4b0550f96e50eb7944f0b816cfe4ea906dd878d08c5e4f365'
def read(p):
 b=p.read_bytes();n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);off=20+n;bl,bt=struct.unpack_from('<II',b,off);assert bt==0x4e4942;return j,b[off+8:off+8+bl]
def write(p,j,b):
 r=json.dumps(j,separators=(',',':')).encode();r+=b' '*(-len(r)%4);b=bytes(b);b+=b'\0'*(-len(b)%4);p.write_bytes(struct.pack('<III',0x46546c67,2,28+len(r)+len(b))+struct.pack('<II',len(r),0x4e4f534a)+r+struct.pack('<II',len(b),0x4e4942)+b)
def raw(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert 'sparse' not in a and 'byteStride' not in v and v.get('buffer',0)==0
 off=v.get('byteOffset',0)+a.get('byteOffset',0);n={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]*{5126:4}[a['componentType']]*a['count'];assert off+n<=v.get('byteOffset',0)+v['byteLength'];return b[off:off+n]
def clips(j,b,a):
 return {(j['nodes'][c['target']['node']]['name'],c['target']['path']):(a['samplers'][c['sampler']].get('interpolation','LINEAR'),raw(j,b,a['samplers'][c['sampler']]['input']),raw(j,b,a['samplers'][c['sampler']]['output'])) for c in a['channels']}
d,db=read(visual);m,mb=read(motion);v,vb=read(base);old=copy.deepcopy(d);buf=bytearray(db)
assert len(d['skins'])==len(m['skins'])==len(v['skins'])==1
names=lambda j:{n['name']:i for i,n in enumerate(j['nodes']) if 'name' in n}
dn,mn=names(d),names(m);assert len(dn)==len(d['nodes']) and len(mn)==len(m['nodes']) and set(dn)==set(mn)
parents=lambda j:{j['nodes'][c]['name']:n['name'] for n in j['nodes'] for c in n.get('children',[])}
assert parents(d)==parents(m), 'node parent names changed'
jointnames=lambda j:[j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
jn=jointnames(d);assert jn==jointnames(m)==jointnames(v) and len(jn)==59 and len(set(jn))==59
for n in dn:
 for k in ['translation','rotation','scale','matrix']:
  assert d['nodes'][dn[n]].get(k)==m['nodes'][mn[n]].get(k),(n,k,'rest differs')
assert raw(d,db,d['skins'][0]['inverseBindMatrices'])==raw(m,mb,m['skins'][0]['inverseBindMatrices'])==raw(v,vb,v['skins'][0]['inverseBindMatrices'])
# Preserve all prior v003 animation payloads; exact per-channel input/output bytes match v004 for all 4.
for a in d['animations']:
 q=next(x for x in m['animations'] if a['name']==x['name']);assert clips(d,db,a)==clips(m,mb,q),a['name']
oldNames={x['name'] for x in d['animations']};added=[]
for original in m['animations']:
 if original['name'] in oldNames:continue
 a=copy.deepcopy(original);assert len(a['channels'])==177;acmap={}
 for c in a['channels']:
  n=m['nodes'][c['target']['node']]['name'];assert n in jn and c['target']['path'] in ('translation','rotation','scale');c['target']['node']=dn[n]
 def add(i):
  if i in acmap:return acmap[i]
  ac=copy.deepcopy(m['accessors'][i]);view=m['bufferViews'][ac['bufferView']];assert 'sparse' not in ac and 'byteStride' not in view and view.get('buffer',0)==0
  off=view.get('byteOffset',0);rawdata=mb[off:off+view['byteLength']];assert len(rawdata)==view['byteLength']
  buf.extend(b'\0'*(-len(buf)%4));ix=len(d['bufferViews']);d['bufferViews'].append({'buffer':0,'byteOffset':len(buf),'byteLength':len(rawdata)});buf.extend(rawdata);ac['bufferView']=ix
  acmap[i]=len(d['accessors']);d['accessors'].append(ac);return acmap[i]
 for s in a['samplers']:s['input']=add(s['input']);s['output']=add(s['output'])
 d['animations'].append(a);added.append(a['name'])
assert added==['HopAir','Run','Backpedal','WalkForward']
d['buffers'][0]['byteLength']=len(buf)
out=P/'Verrin_v003_Visual_Locomotion_v004.glb';write(out,d,buf);j,b=read(out)
assert b[:len(db)]==db
assert j['animations'][:len(old['animations'])]==old['animations'] and j['accessors'][:len(old['accessors'])]==old['accessors'] and j['bufferViews'][:len(old['bufferViews'])]==old['bufferViews']
assert {k:v for k,v in j.items() if k not in ['buffers','animations','accessors','bufferViews']}=={k:v for k,v in old.items() if k not in ['buffers','animations','accessors','bufferViews']}
for a in j['animations']:
 q=next(x for x in m['animations'] if a['name']==x['name']);assert clips(j,b,a)==clips(m,mb,q),a['name']
report={'source_visual_preview_SHA256':sha(visual),'source_motion_SHA256':sha(motion),'source_static_visual_SHA256':sha(base),'combined_SHA256':sha(out),'combined_bytes':out.stat().st_size,'exact_nodes_names_rest_parent_count':len(dn),'exact_ordered_joints':len(jn),'inverse_bind_bytes_exact':True,'original_visual_geometry_materials_buffer_prefix_exact':len(db),'original_visual_clips_preserved':sorted(oldNames),'appended_original_motion_channels':added,'all_8_clip_channel_inputs_outputs_exact_v004':True,'no_retargeting':True}
(P/'combine_validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
