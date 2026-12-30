import bpy, random, math, bmesh
from math import sin,cos,pi
from mathutils import Vector
M={}
class Mesh:
 def __init__(self):self.v=[];self.f=[];self.m=[]
 def addv(self,vs):b=len(self.v);self.v+=list(vs);return b
 def face(self,i,m):self.f.append(tuple(i));self.m.append(m)
 def poly(self,vs,m):
  b=self.addv(vs);self.face([b+i for i in range(len(vs))],m)
 def prism(self,ps,z0,z1,top,side,bottom=None):
  n=len(ps);b=self.addv([(x,y,z) for z in (z0,z1) for x,y in ps])
  self.face([b+i for i in reversed(range(n))],bottom or (side if isinstance(side,str) else side[0]))
  self.face([b+n+i for i in range(n)],top)
  for i in range(n):self.face([b+i,b+(i+1)%n,b+(i+1)%n+n,b+i+n],side if isinstance(side,str) else side[i%len(side)])
 def box(self,x,y,z,dx,dy,dz,m,bevel=.06,rot=0,top=None):
  a,b=dx/2,dy/2;q=min(bevel,a*.4,b*.4)
  ps=[(-a+q,-b),(a-q,-b),(a,-b+q),(a,b-q),(a-q,b),(-a+q,b),(-a,b-q),(-a,-b+q)]
  self.prism([(x+u*cos(rot)-v*sin(rot),y+u*sin(rot)+v*cos(rot)) for u,v in ps],z,z+dz,top or m,m)
 def rock(self,x,y,z,dx,dy,dz,seed,far=False,flat=False):
  r=random.Random(seed);n=10;aa=[2*pi*i/n+r.uniform(-.09,.09) for i in range(n)];rr=[r.uniform(.85,1.11) for _ in aa]
  layer=[0,.20,.24,.46,.49,.70,.74,.94,1];taper=[.97,1,.965,1.02,.96,.98,.93,.92,.88];vs=[]
  for j,t in enumerate(layer):
   ox=dx*r.uniform(-.025,.025);oy=dy*r.uniform(-.025,.025)
   for i,a in enumerate(aa):
    vs.append((x+cos(a)*dx*.5*rr[i]*taper[j]+ox,y+sin(a)*dy*.5*rr[i]*taper[j]+oy,z+t*dz+(0 if flat and j==8 else r.uniform(-.015,.015)*dz)))
  b=self.addv(vs)
  self.face([b+i for i in reversed(range(n))],'shade');self.face([b+8*n+i for i in range(n)],'pale' if flat else 'buff')
  for j in range(8):
   for i in range(n):
    mt=r.choice(['ochre','ochre','russet','buff','sienna']) if j not in [1,3,5] else 'strata'
    if far:mt=r.choice(['buff','pale','distant'])
    self.face([b+j*n+i,b+j*n+(i+1)%n,b+(j+1)*n+(i+1)%n,b+(j+1)*n+i],mt)
 def beam(self,a,b,r,mt,n=6):
  a,b=Vector(a),Vector(b);u=(b-a).normalized();t=u.cross(Vector((0,0,1)))
  if t.length<.001:t=u.cross(Vector((0,1,0)))
  t.normalize();v=u.cross(t).normalized()
  q=self.addv([tuple(c+r*(cos(i*2*pi/n)*t+sin(i*2*pi/n)*v)) for c in (a,b) for i in range(n)])
  self.face([q+i for i in reversed(range(n))],mt);self.face([q+n+i for i in range(n)],mt)
  for i in range(n):self.face([q+i,q+(i+1)%n,q+(i+1)%n+n,q+i+n],mt)
 def arch(self,span,depth,z,rise,thick,seed):
  rng=random.Random(seed);R=span/2;post=1.15
  for s in [-1,1]:
   for k in range(3):self.box(s*(R+thick*.5),0,z+k*post/3,thick,depth,post/3-.025,rng.choice(['ochre','russet','buff']),.06,top='pale')
  for i in range(15):
   a=i*pi/15+.016;b=(i+1)*pi/15-.016
   pp=[(R*cos(a),z+post+rise*sin(a)),((R+thick)*cos(a),z+post+(rise+thick)*sin(a)),((R+thick)*cos(b),z+post+(rise+thick)*sin(b)),(R*cos(b),z+post+rise*sin(b))]
   q=self.addv([(x,y,h) for y in (-depth/2,depth/2) for x,h in pp])
   mt=rng.choice(['ochre','buff','pale','sienna']);self.face([q+i for i in (3,2,1,0)],mt);self.face([q+i for i in (4,5,6,7)],mt)
   for k in range(4):self.face([q+k,q+(k+1)%4,q+(k+1)%4+4,q+k+4],'shade' if k==3 else mt)
 def shrub(self,seed=55,size=1):
  r=random.Random(seed)
  for i in range(8):
   a=r.random()*2*pi;d=r.uniform(.22,.50)*size;p=(cos(a)*d,sin(a)*d,r.uniform(.3,.7)*size)
   self.beam((0,0,.04),p,.018*size,'wood',5)
   for j in range(3):
    x,y,z=p[0]+r.uniform(-.15,.15)*size,p[1]+r.uniform(-.15,.15)*size,p[2]+r.uniform(-.08,.15)*size
    k=r.uniform(.11,.18)*size;b=self.addv([(x-k,y,z),(x,y-k,z),(x+k,y,z),(x,y+k,z),(x,y,z+k),(x,y,z-k*.8)])
    mt=r.choice(['olive','sage','dry'])
    for h in range(4):self.face([b+h,b+(h+1)%4,b+4],mt);self.face([b+(h+1)%4,b+h,b+5],mt)
 def make(self,name,col):
  d=bpy.data.meshes.new(name+'_Mesh');d.from_pydata(self.v,[],self.f);d.update()
  o=bpy.data.objects.new(name,d);col.objects.link(o);mm=list(dict.fromkeys(self.m))
  for n in mm:d.materials.append(M[n])
  ix={n:i for i,n in enumerate(mm)}
  for p,n in zip(d.polygons,self.m):p.material_index=ix[n];p.use_smooth=False
  bm=bmesh.new();bm.from_mesh(d);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(d);bm.free();d.update()
  return o
