import pathlib,struct,json,hashlib,copy,io
from PIL import Image
import numpy as np
P=pathlib.Path(__file__).resolve().parent;S=P.parent/'m02_canyon_refinement_v003';src=S/'m02_sunstone_modular_kit_v003.glb';dst=P/'m02_modular_kit_strata_trial.glb'
def readglb(p):
 b=p.read_bytes();ident,v,total,jl,jt=struct.unpack_from('<5I',b);assert ident==0x46546c67 and v==2 and total==len(b) and jt==0x4e4f534a
 j=json.loads(b[20:20+jl]);bl,bt=struct.unpack_from('<2I',b,20+jl);assert bt==0x004e4942;return j,b[28+jl:28+jl+bl]
def writeglb(p,j,b):
 raw=json.dumps(j,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4);b+=b'\0'*(-len(b)%4)
 p.write_bytes(struct.pack('<5I',0x46546c67,2,28+len(raw)+len(b),len(raw),0x4e4f534a)+raw+struct.pack('<2I',len(b),0x004e4942)+b)
j,b=readglb(src);out=copy.deepcopy(j);img=next(i for i in j['images'] if i.get('name')=='strata_painted');idx=img['bufferView'];v=j['bufferViews'][idx];o=v.get('byteOffset',0);old=b[o:o+v['byteLength']];new=(P/'strata_graph_256.png').read_bytes()
assert Image.open(io.BytesIO(old)).size==Image.open(io.BytesIO(new)).size==(256,256)
if len(new)<=len(old):b2=b[:o]+new+b'\0'*(len(old)-len(new))+b[o+len(old):]
else:
 b2=b+b'\0'*(-len(b)%4);out['bufferViews'][idx]['byteOffset']=len(b2);b2+=new;out['buffers'][0]['byteLength']=len(b2)
out['bufferViews'][idx]['byteLength']=len(new);writeglb(dst,out,b2);k,c=readglb(dst)
for i,(a,z) in enumerate(zip(j['bufferViews'],k['bufferViews'])):
 if i==idx:continue
 assert a==z and b[a.get('byteOffset',0):a.get('byteOffset',0)+a['byteLength']]==c[z.get('byteOffset',0):z.get('byteOffset',0)+z['byteLength']]
assert all(j[key]==k[key] for key in j if key not in ('buffers','bufferViews'));assert len(j['textures'])==len(k['textures'])
def metrics(p):
 a=np.array(Image.open(io.BytesIO(p)).convert('RGB'),dtype=float)
 return {'mean':a.mean((0,1)).tolist(),'std':a.std((0,1)).tolist(),'seam_x':float(abs(a[:,0]-a[:,-1]).mean()),'seam_y':float(abs(a[0]-a[-1]).mean())}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
qa={'sourceSHA':sha(src),'candidateSHA':sha(dst),'original_bytes':src.stat().st_size,'candidate_bytes':dst.stat().st_size,'same_json_except_chosen_image_view_and_possible_buffer_length':True,'unchanged_other_bufferviews':len(j['bufferViews'])-1,'texture_count':len(j['textures']),'new_texture_count':0,'dimensions':[256,256],'new_estimated_GPU_bytes':0,'original_tile_metrics':metrics(old),'candidate_tile_metrics':metrics(new),'material_maker_executed':False,'blender_graph_baked':True}
(P/'texture_replacement_qa.json').write_text(json.dumps(qa,indent=2));print(json.dumps(qa,indent=2))
