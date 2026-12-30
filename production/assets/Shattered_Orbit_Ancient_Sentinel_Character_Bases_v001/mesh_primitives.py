class Mesh:
 def __init__(self):self.v=[];self.f=[];self.m=[];self.w=[];self.smooth=[]
 def addv(self,vs,w):
  q=len(self.v);self.v+=list(vs)
  for v in vs:self.w.append(w(v) if callable(w) else ({w:1.} if isinstance(w,str) else w.copy()))
  return q
 def face(self,ids,m,s=False):self.f.append(tuple(ids));self.m.append(m);self.smooth.append(s)
 def poly(self,vs,m,w,s=False):q=self.addv(vs,w);self.face([q+i for i in range(len(vs))],m,s)
 def rings(self,rows,mat,w,n=16,smooth=False,side=None,cap=True):
  # rows: (cx,cy,z,x radius,y radius)
  vs=[(cx+rx*cos(i*2*pi/n),cy+ry*sin(i*2*pi/n),z) for cx,cy,z,rx,ry in rows for i in range(n)];q=self.addv(vs,w)
  for j in range(len(rows)-1):
   for i in range(n):
    ids=[q+j*n+i,q+j*n+(i+1)%n,q+(j+1)*n+(i+1)%n,q+(j+1)*n+i];m=side(j,i) if side else mat;self.face(ids,m,smooth)
  if cap:self.face([q+i for i in reversed(range(n))],mat,smooth);self.face([q+(len(rows)-1)*n+i for i in range(n)],mat,smooth)
 def segment(self,a,b,rows,mat,w,n=12,smooth=False,side=None):
  # rows: (fraction along axis, radius perpendicular x plane, radius front/back)
  a,b=Vector(a),Vector(b);u=(b-a).normalized();v=Vector((0,1,0));v=v-u*u.dot(v)
  if v.length<.001:v=Vector((1,0,0))-u*u.x
  v.normalize();t=v.cross(u).normalized();vs=[]
  for frac,r1,r2 in rows:
   center=a.lerp(b,frac)
   for i in range(n):vs.append(tuple(center+t*(r1*cos(i*2*pi/n))+v*(r2*sin(i*2*pi/n))))
  q=self.addv(vs,w)
  for j in range(len(rows)-1):
   for i in range(n):self.face([q+j*n+i,q+j*n+(i+1)%n,q+(j+1)*n+(i+1)%n,q+(j+1)*n+i],side(j,i) if side else mat,smooth)
  self.face([q+i for i in reversed(range(n))],mat,smooth);self.face([q+(len(rows)-1)*n+i for i in range(n)],mat,smooth)
 def plate(self,pts,depth,mat,w,edge='darkbronze',bevel=.007):
  # front x/z polygon; each (x,y,z) on front. Back depth is -Y.
  n=len(pts);p=[Vector(x) for x in pts];cent=sum(p,Vector())/n
  # bevel inset front outline, retains silhouette and actual rim.
  inset=[tuple(v.lerp(cent,min(.11,bevel/max(.01,(v-cent).length)))+Vector((0,bevel*.65,0))) for v in p]
  outer=[tuple(v) for v in p];back=[tuple(v-Vector((0,depth,0))) for v in p]
  q=self.addv(inset+outer+back,w)
  self.face([q+i for i in range(n)],mat)
  self.face([q+2*n+i for i in reversed(range(n))],edge)
  for i in range(n):
   ii=(i+1)%n;self.face([q+i,q+n+i,q+n+ii,q+ii],edge);self.face([q+n+i,q+2*n+i,q+2*n+ii,q+n+ii],edge)
 def ellipsoid(self,p,r,m,w,n=16,lat=10,smooth=True):
  x,y,z=p;rx,ry,rz=r;rows=[]
  for j in range(1,lat):
   a=-pi/2+j*pi/lat;rows.append((x,y,z+rz*sin(a),rx*cos(a),ry*cos(a)))
  self.rings(rows,m,w,n,smooth)
  # cap ends tiny planar rings, avoid high pole valence; fine in low-poly stylised render
 def beam(self,a,b,r,m,w,n=7):
  self.segment(a,b,[(0,r,r),(1,r,r)],m,w,n)
 def ellipse_segment(self,a,b,r1,r2,m,w,n=8):
  self.segment(a,b,[(0,r1,r1),(1,r2,r2)],m,w,n)
 def make(self,name,col,skin=True):
  d=bpy.data.meshes.new(name+'_Mesh');d.from_pydata(self.v,[],self.f);d.update()
  o=bpy.data.objects.new(name,d);col.objects.link(o);mats=list(dict.fromkeys(self.m));ix={n:i for i,n in enumerate(mats)}
  for n in mats:d.materials.append(M[n])
  for p,m,s in zip(d.polygons,self.m,self.smooth):p.material_index=ix[m];p.use_smooth=s
  bm=bmesh.new();bm.from_mesh(d);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(d);bm.free();d.update()
  if skin:
   groups={}
   for i,w in enumerate(self.w):
    total=sum(w.values());assert total>0
    for name,weight in w.items():
     if weight<.0001:continue
     if name not in groups:groups[name]=o.vertex_groups.new(name=name)
     groups[name].add([i],weight/total,'REPLACE')
   o.parent=arm;mod=o.modifiers.new('Ancient_Sentinel_Skin','ARMATURE');mod.object=arm;mod.use_deform_preserve_volume=True
  return o
