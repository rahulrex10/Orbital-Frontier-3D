import json,struct,hashlib,zipfile,os
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=Path(__file__).resolve().parent
m=json.loads((P/'character_manifest.json').read_text())['characters']['MirrorAce']
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
p=P/m['file'];b=p.read_bytes();assert struct.unpack_from('<4sII',b,0)==(b'glTF',2,len(b))
ln,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;j=json.loads(b[20:20+ln]);pos=20+ln;bl,t=struct.unpack_from('<II',b,pos);assert t==0x004e4942;raw=b[pos+8:pos+8+bl];assert len(raw)==bl
def acc(index):
 a=j['accessors'][index];view=j['bufferViews'][a['bufferViews' if False else 'bufferView']];dt=np.dtype(D[a['componentType']]);n=C[a['type']];off=view.get('byteOffset',0)+a.get('byteOffset',0);st=view.get('byteStride',dt.itemsize*n)
 assert off+(a['count']-1)*st+dt.itemsize*n<=len(raw)
 r=np.ndarray((a['count'],n),dt,buffer=raw,offset=off,strides=(st,dt.itemsize))
 return r.astype(np.float32)/np.iinfo(dt).max if a.get('normalized') and np.issubdtype(dt,np.integer) else r
assert len(j['skins'])==1
joint_names={j['nodes'][i]['name'] for i in j['skins'][0]['joints']};assert joint_names=={x['name'] for x in m['joints']}
assert np.isfinite(acc(j['skins'][0]['inverseBindMatrices'])).all()
assert len(j['animations'])==1 and j['animations'][0]['name']=='Idle'
duration=max(float(acc(s['input']).max()) for s in j['animations'][0]['samplers']);assert abs(duration-2)<1e-4
assert all(np.isfinite(acc(s['output'])).all() for s in j['animations'][0]['samplers'])
tri=primitives=0
for node in [x for x in j['nodes'] if 'mesh' in x]:
 assert node.get('skin')==0
 for pr in j['meshes'][node['mesh']]['primitives']:
  v=acc(pr['attributes']['POSITION']);ix=acc(pr['indices']).ravel();assert np.isfinite(v).all() and len(ix)%3==0 and ix.max()<len(v) and ix.min()>=0
  w=acc(pr['attributes']['WEIGHTS_0']);q=acc(pr['attributes']['JOINTS_0']);assert w.shape==(len(v),4) and q.shape==(len(v),4)
  assert np.allclose(w.sum(1),1,atol=1e-5) and w.min()>=0 and q.min()>=0 and q.max()<len(joint_names)
  tri+=len(ix)//3;primitives+=1
assert tri==m['triangles']
runtime=json.loads((P/'mirror_three_loader_qa.json').read_text())
assert runtime['status']=='pass' and runtime['triangles']==tri and runtime['skinnedPrimitives']==primitives
qa={'status':'pass','asset_bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'triangles':tri,'skinned_primitives':primitives,'materials':len(j['materials']),'joints':len(joint_names),'seconds':duration,'blender_sample':m['validation'],'three_loader':runtime}
(P/'mirror_structural_qa.json').write_text(json.dumps(qa,indent=2))
def font(n,b=False):
 path='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf'
 return ImageFont.truetype(path,n)
im=Image.new('RGB',(1640,1040),'#1d252b');d=ImageDraw.Draw(im)
d.text((28,18),'MIRROR ACE  /  RIVAL PILOT',font=font(34,True),fill='#eadfce')
d.text((30,65),'Original S02_4 proposed character • actual Blender base renders • no implemented enemy claim',font=font(19),fill='#b8c4c3')
for i,n in enumerate(['front','side','back','face']):
 a=Image.open(P/('MirrorAce_'+n+'.png')).convert('RGB');assert a.size==(560,760)
 a.thumbnail((380,615));x=25+i*403;y=115;im.paste(a,(x,y));d.text((x,y+a.height+13),n.upper()+' / '+('CLOSE-UP' if n=='face' else 'REST POSE'),font=font(18,True),fill='#eae0ce')
labels=[('IDENTITY','Faceted mirror visor, muted garnet and bronze, segmented split cape; original design, not a source character.'),('GEOMETRY & RIG',f'{tri:,} triangles • {len(joint_names)} custom joints • {primitives} skinned primitives • 1.925 m crest height.'),('VALIDATION','Two-second idle loaded and evaluated in Three.js r180; 4,802 vertices, 0.035743 m movement, exact closure.'),('SCOPE','Candidate portrait / cutscene model. No collision rig, Vanguard retargeting, game integration, APK or Android performance claim.')]
for i,(lab,descr) in enumerate(labels):
 y=700+i*80;d.text((29,y),lab,font=font(16,True),fill='#95bab8');d.text((29,y+22),descr,font=font(19),fill='#e2e2da')
im.save(P/'Mirror_Ace_Character_Preview.jpg',quality=94,subsampling=0)
files=['README.md','remaining_enemy_classification.md','generate_mirror_ace.py','validate_mirror_ace.mjs','validate_package.py','Mirror_Ace_Character_Base.blend','MirrorAce_base_v001.glb','character_manifest.json','character_deformation_qa.json','mirror_three_loader_qa.json','mirror_structural_qa.json','Mirror_Ace_Character_Preview.jpg']+['MirrorAce_'+n+'.png' for n in ['front','side','back','face']]
z=P/'Mirror_Ace_Character_and_Enemy_Ledger_v001.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as f:
 for n in files:f.write(P/n,n)
with zipfile.ZipFile(z) as f:assert f.testzip() is None and len(f.namelist())==len(files)
print(json.dumps({'qa':qa,'zip_bytes':z.stat().st_size,'zip_sha':hashlib.sha256(z.read_bytes()).hexdigest(),'files':len(files)},indent=2))
