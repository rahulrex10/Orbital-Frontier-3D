"""Project exported GLB triangles directly into an asset turntable sheet (not concept art)."""
import json,struct,pathlib,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
p=pathlib.Path(__file__).resolve().parent;b=(p/'orbital_modular_kit.glb').read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);bb=b[28+n:]
def read(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']];c={'SCALAR':1,'VEC3':3}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bb,dtype=dt,count=a['count']*c,offset=o).reshape(-1,c)
nodes=[x for x in g['nodes'] if 'mesh' in x]
W,H=268,214;du=Image.new('RGB',(5*W,4*H+48),'#182131');dr=ImageDraw.Draw(du)
try:f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11);h=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18)
except: f=h=ImageFont.load_default()
dr.text((18,14),'ORBITAL  |  20 MODULAR GLB ASSETS  |  actual exported triangle projections',font=h,fill='#D8DCE2')
def norm(a):return a/np.linalg.norm(a)
view=norm(np.array([1.25,1.03,2.0]));right=norm(np.cross(np.array([0,1.,0]),view));up=norm(np.cross(view,right))
light=norm(np.array([.65,.82,.54]))
for j,node in enumerate(nodes):
 tris=[]
 for prim in g['meshes'][node['mesh']]['primitives']:
  v=read(prim['attributes']['POSITION']);ind=read(prim['indices']).reshape(-1,3);color=g['materials'][prim['material']]['pbrMetallicRoughness'].get('baseColorFactor',[.7,.7,.7,1])
  for row in ind:
   tri=v[row];normal=np.cross(tri[1]-tri[0],tri[2]-tri[0]);l=np.linalg.norm(normal)
   if l<1e-10:continue
   # Backface culling for consistent orientation.
   normal=normal/l
   if np.dot(normal,view)<=0:continue
   shade=.5+.5*max(0,np.dot(normal,light));rgb=tuple(int(max(0,min(1,float(x)*shade))**(1/2.2)*255) for x in color[:3])
   q=np.column_stack([tri@right,tri@up,tri@view]);tris.append((q,rgb))
 if not tris:continue
 arr=np.concatenate([t[0] for t in tris],axis=0);a=arr.min(axis=0);z=arr.max(axis=0);cx,cy=(a[:2]+z[:2])/2;scl=min((W-24)/max(.01,z[0]-a[0]),(H-43)/max(.01,z[1]-a[1]))
 x0=(j%5)*W;y0=(j//5)*H+48;dr.rectangle((x0+3,y0+3,x0+W-3,y0+H-3),fill='#222E40',outline='#3B4B60')
 for q,rgb in sorted(tris,key=lambda t:t[0][:,2].mean()):
  points=[(x0+W/2+(u-cx)*scl,y0+(H-31)/2-(v-cy)*scl+6) for u,v,_ in q];dr.polygon(points,fill=rgb)
 name=node.get('name','unnamed').removeprefix('P_');count=sum(len(read(q['indices']))//3 for q in g['meshes'][node['mesh']]['primitives'])
 dr.text((x0+10,y0+H-27),f'{j+1:02d} {name}',font=f,fill='#D6DCE2');dr.text((x0+10,y0+H-14),str(count)+' tris',font=f,fill='#9EAAB9')
du.save(p/'orbital_asset_turnarounds.png')
