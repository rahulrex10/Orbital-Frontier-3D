import json,struct,hashlib,zipfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=Path(__file__).resolve().parent
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def parse(p):
 b=p.read_bytes();assert struct.unpack_from('<4sII',b,0)==(b'glTF',2,len(b));ln,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;j=json.loads(b[20:20+ln]);pos=20+ln;bl,t=struct.unpack_from('<II',b,pos);assert t==0x004e4942;raw=b[pos+8:pos+8+bl];assert len(raw)==bl;return j,raw
def acc(j,b,i):
 a=j['accessors'][i];view=j['bufferViews'][a['bufferView']];dt=np.dtype(D[a['componentType']]);n=C[a['type']];off=view.get('byteOffset',0)+a.get('byteOffset',0);st=view.get('byteStride',dt.itemsize*n);assert off+(a['count']-1)*st+dt.itemsize*n<=len(b)
 return np.ndarray((a['count'],n),dt,buffer=b,offset=off,strides=(st,dt.itemsize))
def check(p,animated,m):
 j,b=parse(p);assert not j.get('skins');meshes={};ts=ps=0;clips=[]
 if animated:
  assert len(j['animations'])==len(m['pivots']);names={a['name'] for a in j['animations']};assert names==set(m['pivots'])
  for a in j['animations']:
   dur=max(float(acc(j,b,s['input']).max()) for s in a['samplers']);assert abs(dur-2)<1e-4;assert all(np.isfinite(acc(j,b,s['output'])).all() for s in a['samplers']);clips.append({'name':a['name'],'duration_sec':dur})
 else:assert not j.get('animations')
 for n in [x for x in j['nodes'] if 'mesh' in x]:
  tri=0;mesh=j['meshes'][n['mesh']]
  for pr in mesh['primitives']:
   v=acc(j,b,pr['attributes']['POSITION']);assert np.isfinite(v).all();ix=acc(j,b,pr['indices']).ravel();assert len(ix)%3==0 and ix.min()>=0 and ix.max()<len(v)
   if not animated:
    pnts=v[ix.reshape(-1,3)];assert np.all(np.linalg.norm(np.cross(pnts[:,1]-pnts[:,0],pnts[:,2]-pnts[:,0]),axis=1)>1e-6)
   tri+=len(ix)//3
  assert tri==m['counts'][n['name']]['triangles'];meshes[n['name']]={'triangles':tri,'primitives':len(mesh['primitives']),'source_module':n.get('extras',{}).get('reused_original_module')}
  ts+=tri;ps+=len(mesh['primitives'])
 return {'triangles':ts,'primitives':ps,'mesh_nodes':len(meshes),'material_count':len(j['materials']),'meshes':meshes,'clips':clips,'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
loader=json.loads((P/'mechanisms_three_qa.json').read_text());assert loader['status']=='pass'
qa={'status':'pass','models':{}}
names=['Vale_Anomaly','Hollow_Choir_Obstruction','Roadkeeper_Bridge_Obstruction']
for n in names:
 m=json.loads((P/(n+'_manifest.json')).read_text());a=check(P/m['files']['base'],True,m);b=check(P/m['files']['collision_reference'],False,m);r=loader['models'][n]
 assert a['triangles']==r['triangles'] and a['primitives']==r['renderablePrimitives'] and b['triangles']==r['collisionTriangles']
 if n=='Vale_Anomaly':
  c=r['collisionRefBounds'];assert all(c[0][i]<=min(r['restBounds'][0][i],r['midBounds'][0][i])+.01 and c[1][i]>=max(r['restBounds'][1][i],r['midBounds'][1][i])-.01 for i in range(3))
 if n=='Roadkeeper_Bridge_Obstruction':
  c=r['closedReferenceBounds'];p=r['closedPanelBounds'];assert all(c[0][i]<=p[0][i]+.01 and c[1][i]>=p[1][i]-.01 for i in range(3));assert p[1][2]-p[0][2]>2.6 and p[1][0]-p[0][0]<.35;assert r['centralClearanceY']>2.7
 qa['models'][n]={'model':a,'reference':b,'runtime_smoke':r}
(P/'mechanisms_structural_qa.json').write_text(json.dumps(qa,indent=2))
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
im=Image.new('RGB',(1600,1660),'#1b252c');d=ImageDraw.Draw(im)
d.text((28,19),'ENCOUNTER MECHANISMS  /  ENVIRONMENT BASES',font=font(34,True),fill='#f1e4d2');d.text((30,66),'Actual Blender geometry • existing environment kit reuse • independently verified pivot loops • no gameplay claim',font=font(20),fill='#b5c6c8')
for i,n in enumerate(names):
 y=112+500*i
 for j,v in enumerate(['rest','tell']):
  a=Image.open(P/(n+'_'+v+'.png')).convert('RGB');assert a.size==(650,520);a.thumbnail((650,405));x=28+j*790;im.paste(a,(x,y));d.text((x+a.width+10,y+12),'REST' if v=='rest' else 'MID-POSE',font=font(17,True),fill='#e4dcd0')
 q=qa['models'][n]['model'];d.text((28,y+420),n.replace('_',' ').upper()+f"  •  {q['triangles']:,} triangles  /  {q['primitives']} renderable primitives  /  {len(q['clips'])} linked 2s pivots",font=font(21,True),fill='#85c3c4')
 d.text((30,y+452),['Original purple aggregate; existing Lumen splinter meshes reused. Visual hazard proposal only.','M16 source boss; proposed resonance obstruction, existing ring and resonance pillar geometry.','M15 source brute; bridge route panel proposal. Existing deck, panel and piers; reference collision closed only.'][i],font=font(19),fill='#cdd7d4')
im.save(P/'Encounter_Mechanisms_Preview.jpg',quality=93,subsampling=0)
files=['README.md','generate_mechanisms.py','validate_mechanisms.mjs','validate_package.py','mechanisms_three_qa.json','mechanisms_structural_qa.json','Encounter_Mechanisms_Preview.jpg']
for n in names:files.extend([n+'_Base.blend',n+'_Base.glb',n+'_Collision_Reference.glb',n+'_manifest.json',n+'_rest.png',n+'_tell.png'])
z=P/'Encounter_Mechanisms_Environment_Bases_v001.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as f:
 for n in files:f.write(P/n,n)
with zipfile.ZipFile(z) as f:assert f.testzip() is None and len(f.namelist())==len(files)
print(json.dumps({'status':'pass','bytes':z.stat().st_size,'sha256':hashlib.sha256(z.read_bytes()).hexdigest(),'files':len(files),'counts':{n:qa['models'][n]['model']['triangles'] for n in names}},indent=2))
