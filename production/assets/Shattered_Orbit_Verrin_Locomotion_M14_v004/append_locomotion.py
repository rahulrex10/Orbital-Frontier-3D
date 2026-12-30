import pathlib,struct,json,copy,hashlib
P=pathlib.Path(__file__).parent
def read(p):
 b=p.read_bytes();n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);off=20+n;bl,bt=struct.unpack_from('<II',b,off);assert bt==0x4e4942;return j,b[off+8:off+8+bl]
def write(p,j,b):
 r=json.dumps(j,separators=(',',':')).encode();r+=b' '*(-len(r)%4);b=bytes(b);b+=b'\0'*(-len(b)%4);p.write_bytes(struct.pack('<III',0x46546c67,2,28+len(r)+len(b))+struct.pack('<II',len(r),0x4e4f534a)+r+struct.pack('<II',len(b),0x4e4942)+b)
original=P/'source/Verrin_v003_HopAir.glb';src,bin0=read(original);new,bin1=read(P/'Verrin_Locomotion_BlenderExport.glb');orig=copy.deepcopy(src);base=bytearray(bin0);names={n.get('name'):i for i,n in enumerate(src['nodes'])};jn={src['nodes'][i].get('name') for i in src['skins'][0]['joints']};assert len(jn)==59
added=[]
for name,duration in [('Run',.60),('Backpedal',.96),('WalkForward',.96)]:
 a=copy.deepcopy(next(a for a in new['animations'] if a['name']==name));indices={}
 for c in a['channels']:
  n=new['nodes'][c['target']['node']];assert n['name'] in jn;o=src['nodes'][names[n['name']]]
  for k in ['translation','rotation','scale','matrix']:assert n.get(k)==o.get(k),(name,n['name'],k)
  c['target']['node']=names[n['name']]
 def add(i,time):
  key=(i,time)
  if key in indices:return indices[key]
  ac=copy.deepcopy(new['accessors'][i]);assert 'sparse' not in ac;v=new['bufferViews'][ac['bufferView']];assert v.get('buffer',0)==0 and 'byteStride' not in v;off=v.get('byteOffset',0);raw=bytearray(bin1[off:off+v['byteLength']]);ao=ac.get('byteOffset',0)
  if time:
   times=list(struct.unpack_from('<'+'f'*ac['count'],raw,ao));x=times[0];times=[k-x for k in times];assert abs(times[-1]-duration)<1e-5;times[0]=0;times[-1]=duration;struct.pack_into('<'+'f'*len(times),raw,ao,*times);ac['min']=[0.];ac['max']=[duration]
  base.extend(b'\0'*(-len(base)%4));idx=len(src['bufferViews']);src['bufferViews'].append({'buffer':0,'byteOffset':len(base),'byteLength':len(raw)});base.extend(raw);ac['bufferView']=idx;oi=len(src['accessors']);src['accessors'].append(ac);indices[key]=oi;return oi
 for s in a['samplers']:s['input']=add(s['input'],True);s['output']=add(s['output'],False)
 src['animations'].append(a);added.append({'name':name,'duration':duration,'channels':len(a['channels'])})
src['buffers'][0]['byteLength']=len(base);out=P/'Verrin_v004_Locomotion.glb';write(out,src,base);j,b=read(out)
assert b[:len(bin0)]==bin0 and j['animations'][:len(orig['animations'])]==orig['animations'] and j['accessors'][:len(orig['accessors'])]==orig['accessors'] and j['bufferViews'][:len(orig['bufferViews'])]==orig['bufferViews']
assert {k:v for k,v in j.items() if k not in ['buffers','animations','accessors','bufferViews']}=={k:v for k,v in orig.items() if k not in ['buffers','animations','accessors','bufferViews']}
report={'status':'PASS','prior_sha256':hashlib.sha256(original.read_bytes()).hexdigest(),'new_sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'preserved_binary_bytes':len(bin0),'joints':len(jn),'new_actions':added,'all_previous_original_geometry_rest_skin_animation_unchanged':True}
(P/'append_validation.json').write_text(json.dumps(report,indent=2));print(report)
