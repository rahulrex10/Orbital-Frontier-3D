import json,struct,hashlib,zipfile,os
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=Path(__file__).resolve().parent
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def parse(p):
 b=p.read_bytes();magic,v,l=struct.unpack_from('<4sII',b,0);assert (magic,v,l)==(b'glTF',2,len(b))
 ln,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;j=json.loads(b[20:20+ln]);pos=20+ln;bl,t=struct.unpack_from('<II',b,pos);assert t==0x004e4942;raw=b[pos+8:pos+8+bl];assert len(raw)==bl
 return j,raw
def acc(j,b,i):
 a=j['accessors'][i];view=j['bufferViews'][a['bufferView']];dt=np.dtype(D[a['componentType']]);n=C[a['type']];off=view.get('byteOffset',0)+a.get('byteOffset',0);st=view.get('byteStride',dt.itemsize*n)
 assert off+(a['count']-1)*st+dt.itemsize*n<=len(b)
 r=np.ndarray((a['count'],n),dt,buffer=b,offset=off,strides=(st,dt.itemsize))
 if a.get('normalized') and np.issubdtype(dt,np.integer):r=r.astype(np.float32)/np.iinfo(dt).max
 return r
def test(name,m,skin):
 p=P/name;j,b=parse(p);tri=0;meshes={}
 if skin:
  assert len(j['skins'])==1
  joint_indexes=j['skins'][0]['joints'];jn={j['nodes'][i]['name'] for i in joint_indexes};assert jn=={x['name'] for x in m['joints']}
  assert np.isfinite(acc(j,b,j['skins'][0]['inverseBindMatrices'])).all()
  assert len(j['animations'])==1 and j['animations'][0]['name']==m['animation']['name'];duration=max(float(acc(j,b,s['input']).max()) for s in j['animations'][0]['samplers']);assert abs(duration-2)<1e-4
  assert all(np.isfinite(acc(j,b,s['output'])).all() for s in j['animations'][0]['samplers'])
 else:assert not j.get('skins') and not j.get('animations')
 for node in [x for x in j['nodes'] if 'mesh' in x]:
  nt=0;mesh=j['meshes'][node['mesh']]
  if skin:assert node.get('skin')==0
  for pr in mesh['primitives']:
   v=acc(j,b,pr['attributes']['POSITION']);assert np.isfinite(v).all()
   ix=acc(j,b,pr['indices']).ravel();assert len(ix)%3==0 and ix.min()>=0 and ix.max()<len(v)
   if skin:
    w=acc(j,b,pr['attributes']['WEIGHTS_0']);q=acc(j,b,pr['attributes']['JOINTS_0'])
    assert w.shape==(len(v),4) and q.shape==(len(v),4)
    assert np.allclose(w.sum(1),1,atol=1e-5) and np.all(w.max(1)>.999) and q.min()>=0 and q.max()<len(jn)
   else:
    points=v[ix.reshape(-1,3)];area=np.linalg.norm(np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0]),axis=1);assert (area>1e-6).all()
   nt+=len(ix)//3
  meshes[node['name']]={'triangles':nt,'primitives':len(mesh['primitives'])};tri+=nt
 assert all(x['triangles']==m['counts'][n]['triangles'] for n,x in meshes.items())
 return {'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'triangles':tri,'primitives':sum(v['primitives'] for v in meshes.values()),'materials':len(j.get('materials',[])),'joints':len(jn) if skin else 0,'meshes':meshes}
qa={'status':'pass','models':{}}
loader=json.loads((P/'entities_three_loader_qa.json').read_text());assert loader['status']=='pass'
for n in ['Aegis_One','Null_Veil_Carrier']:
 m=json.loads((P/(n+'_manifest.json')).read_text());a=test(m['files']['model'],m,True);b=test(m['files']['collision'],m,False)
 assert a['triangles']==loader['models'][n]['triangles'] and a['joints']==loader['models'][n]['joints']
 qa['models'][n]={'base':a,'collider':b,'deformation':m['animation'],'three':loader['models'][n]}
(P/'entities_structural_qa.json').write_text(json.dumps(qa,indent=2))
def font(s,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',s)
im=Image.new('RGB',(1720,1250),'#20272e');d=ImageDraw.Draw(im)
d.text((28,16),'AEGIS-ONE  /  NULL-VEIL CARRIER',font=font(32,True),fill='#e9e2d3')
d.text((30,61),'S02_3 approved concept study • independently authored proposal bases • no mission assignment or gameplay claim',font=font(18),fill='#b6c5c7')
for row,n in enumerate(['Aegis_One','Null_Veil_Carrier']):
 q=qa['models'][n];y=111+row*540
 for col,v in enumerate(['front','side','back','tell']):
  a=Image.open(P/(n+'_'+v+'.png')).convert('RGB');assert a.size==(560,680);a.thumbnail((364,445))
  x=25+col*422;im.paste(a,(x,y));d.text((x,y+a.height+4),v.upper()+' / '+('MID-POSE' if v=='tell' else 'REST'),font=font(16,True),fill='#ede1d1')
 d.text((28,y+477),n.replace('_',' ').upper()+f" • {q['base']['triangles']:,} triangles • {q['base']['joints']} joints • {q['base']['primitives']} skinned primitives • actual 2s clip verified",font=font(19,True),fill='#82bfc3')
 d.text((29,y+503),('Armored biped and independently articulated optional decorative slab.' if row==0 else 'Nonhumanoid hood / veil sectors / suspension core with separate floating fragments.')+' Separate provisional collider.',font=font(17),fill='#c9d4d2')
im.save(P/'Aegis_NullVeil_Entity_Preview.jpg',quality=93,subsampling=0)
files=['README.md','generate_entities.py','validate_entities.mjs','validate_package.py','entities_structural_qa.json','entities_three_loader_qa.json','Aegis_NullVeil_Entity_Preview.jpg']
for n in ['Aegis_One','Null_Veil_Carrier']:
 files.extend([n+'_Base.blend',n+'_Base.glb',n+'_Collision.glb',n+'_manifest.json']+[n+'_'+v+'.png' for v in ['front','side','back','tell']])
z=P/'Aegis_NullVeil_Entity_Bases_v001.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as f:
 for n in files:f.write(P/n,n)
with zipfile.ZipFile(z) as f:assert f.testzip() is None and len(f.namelist())==len(files)
print(json.dumps({'package_bytes':z.stat().st_size,'package_sha256':hashlib.sha256(z.read_bytes()).hexdigest(),'files':len(files),'qa':qa},indent=2))
