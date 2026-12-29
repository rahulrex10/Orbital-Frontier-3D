"""Original Shattered Orbit Jora and Cael cast BASE (free Blender procedural source).
Source art: user-supplied v2 artbook portrait and S02_0 clothing language; no third-party geometry.
Blender 4.x, meter units, +Y facing authoring (+Y up / -Z forward glTF), custom humanoid.
Run: blender -b -t 3 --python-exit-code 1 -P generate_jora_cael.py
"""
import bpy,bmesh,math,random,json,os,struct
from mathutils import Vector
from math import sin,cos,pi,sqrt,exp,atan2
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
def coll(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
CHAR=coll('CAST_BASE');COL=coll('COLLISION_PROXIES');STUDIO=coll('STUDIO_PREVIEW')
def lin(h):
 return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in [int(h[i:i+2],16)/255 for i in (0,2,4)])
M={}
def mat(n,h,rough=.90,metal=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*lin(h),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*lin(h),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 M[n]=m
for n,h,r,m in [
 ('J_skin','BB835E',.9,0),('J_skinshade','AA6C4F',.91,0),('J_skinlight','CF9670',.92,0),('J_lips','8A4C41',.88,0),('J_liplow','AB6354',.87,0),
 ('J_hair','B7B9C2',.9,0),('J_hairlight','D8D7D6',.94,0),('J_hairshade','808A9A',.92,0),('J_brow','5F5960',.91,0),
 ('C_skin','B97D57',.91,0),('C_skinshade','9E654D',.93,0),('C_skinlight','C78D67',.93,0),('C_lips','825144',.93,0),('C_liplow','A36C54',.94,0),
 ('C_hair','4C4641',.95,0),('C_hairlight','918A83',.94,0),('C_hairshade','3C3735',.96,0),('C_brow','514238',.95,0),('C_stubble','A5765C',.97,0),
 ('eye','DAD7C8',.75,0),('iris_j','577A7E',.76,0),('iris_c','775E43',.8,0),('pupil','22262B',.82,0),('eyeline','433631',.98,0),('eye_glint','D7E4E3',.65,0),
 ('violet','514C73',.99,0),('violetshade','353650',.98,0),('violetpale','68637F',.99,0),('indigo','2C374C',.98,0),('coat','684D3D',.95,0),('coatpale','8A654C',.98,0),
 ('gold','BE9861',.82,.23),('bronze','896C46',.85,.18),('ivory','BFB8A2',.98,0),('ink','303039',.97,0),('slate','47515C',.96,0),('slatepale','606A72',.93,.08),
 ('graphite','303740',.97,0),('graphitelite','3E4852',.94,.05),('ruby','88433D',.96,0),('rubyshade','61332F',.97,0),('leather','514239',.96,0),
 ('proxy','CC9277',1,0),('studio','23333D',1,0)
]:mat(n,h,r,m)
class Mesh:
 def __init__(self,s=1):self.v=[];self.f=[];self.fm=[];self.smooth=[];self.w=[];self.s=s
 def vs(self,pts,w):
  q=len(self.v);pts=list(pts);self.v += [tuple(self.s*a for a in p) for p in pts];self.w += ([w.copy() for p in pts] if isinstance(w,dict) else [x.copy() for x in w]);return q
 def fce(self,ix,mt,sm=False):self.f.append(tuple(ix));self.fm.append(mt);self.smooth.append(sm)
 def poly(self,pts,mt,w,sm=False):
  pts=list(pts);q=self.vs(pts,w);self.fce(range(q,q+len(pts)),mt,sm)
 def loft(self,rings,mt,n=24,superellipse=1,sm=True,section=None,cap=True):
  # ring tuple (center_xyz,rx,ry,weights). Along global Z.
  q=len(self.v)
  for j,(p,a,b,w) in enumerate(rings):
   pts=[]
   for i in range(n):
    t=2*pi*i/n;xx=cos(t);yy=sin(t)
    if superellipse!=1:xx=math.copysign(abs(xx)**superellipse,xx);yy=math.copysign(abs(yy)**superellipse,yy)
    pts.append((p[0]+a*xx,p[1]+b*yy,p[2]))
   self.vs(pts,w)
  for j in range(len(rings)-1):
   for i in range(n):self.fce([q+j*n+i,q+j*n+(i+1)%n,q+(j+1)*n+(i+1)%n,q+(j+1)*n+i],section(j,i) if section else mt,sm)
  if cap:
   self.fce([q+i for i in reversed(range(n))],mt,False);self.fce([q+(len(rings)-1)*n+i for i in range(n)],mt,False)
 def tube(self,centers,radii,mt,weights,n=14,sm=True):
  # General swept cloth/skin limb, ring cross section along local tangent.
  q=len(self.v)
  for j,p in enumerate(centers):
   p=Vector(p);t=(Vector(centers[min(j+1,len(centers)-1)])-Vector(centers[max(j-1,0)])).normalized()
   side=t.cross(Vector((0,1,0)))
   if side.length<1e-5:side=t.cross(Vector((0,0,1)))
   side.normalize();other=t.cross(side).normalized()
   a,b=radii[j] if isinstance(radii[j],(tuple,list)) else (radii[j],radii[j])
   self.vs([tuple(p+a*cos(2*pi*i/n)*side+b*sin(2*pi*i/n)*other) for i in range(n)],weights[j])
  for j in range(len(centers)-1):
   for i in range(n):self.fce([q+j*n+i,q+j*n+(i+1)%n,q+(j+1)*n+(i+1)%n,q+(j+1)*n+i],mt,sm)
  self.fce(range(q+n-1,q-1,-1),mt)
  self.fce(range(q+(len(centers)-1)*n,q+len(centers)*n),mt)
 def ell(self,center,radii,mt,w,n=18,k=10,sm=True):
  x,y,z=center;rx,ry,rz=radii
  rings=[]
  for j in range(k+1):
   a=-pi/2+pi*j/k;cr=max(.0001,cos(a))
   rings.append(((x,y,z+rz*sin(a)),rx*cr,ry*cr,w))
  self.loft(rings,mt,n,sm=sm,cap=False)
 def box(self,center,size,mt,w,bevel=0,rot=0,sm=False):
  x,y,z=center;a,b,c=[q/2 for q in size];be=min(bevel,a*.42,b*.42,c*.42)
  pts=[(-a+be,-b),(a-be,-b),(a,-b+be),(a,b-be),(a-be,b),(-a+be,b),(-a,b-be),(-a,-b+be)] if be else [(-a,-b),(a,-b),(a,b),(-a,b)]
  n=len(pts);q=self.vs([(x+u*cos(rot)-v*sin(rot),y+u*sin(rot)+v*cos(rot),z+zz) for zz in [-c,c] for u,v in pts],w)
  self.fce([q+i for i in reversed(range(n))],mt);self.fce([q+n+i for i in range(n)],mt)
  for i in range(n):self.fce([q+i,q+(i+1)%n,q+n+(i+1)%n,q+n+i],mt,sm)
 def patch(self,pts,mt,w):
  self.poly(pts,mt,w,False)
 def ribbon(self,points,width,mt,w,normal=(0,1,0)):
  # Narrow cloth piping surface with two thickness-free edges.
  q=len(self.v);n=Vector(normal)
  for i,p in enumerate(points):
   p=Vector(p);t=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])).normalized()
   s=t.cross(n)
   if s.length<.001:s=t.cross(Vector((1,0,0)))
   s.normalize();self.vs([tuple(p+s*width*.5),tuple(p-s*width*.5)],w)
  for i in range(len(points)-1):self.fce([q+2*i,q+2*i+1,q+2*i+3,q+2*i+2],mt)
 def make(self,name,rootcol):
  mesh=bpy.data.meshes.new(name+'_Mesh');mesh.from_pydata(self.v,[],self.f);mesh.update()
  ob=bpy.data.objects.new(name,mesh);rootcol.objects.link(ob)
  mats=list(dict.fromkeys(self.fm))
  for m in mats:mesh.materials.append(M[m])
  for p,mt,sm in zip(mesh.polygons,self.fm,self.smooth):p.material_index=mats.index(mt);p.use_smooth=sm
  # recalculating normals before skin groups; preserve vertex identity.
  bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(mesh);bm.free();mesh.update()
  return ob
def W(n):return {n:1.0}
def blend(a,b,t):return {a:1-t,b:t}
def gauss(x,z,cx,cz,sx,sz):return exp(-((x-cx)/sx)**2-((z-cz)/sz)**2)
# Anatomical head profile, cheek and jaw shape and surface features; actual connected base mesh.
PROFILE=[(-.110,.018,.043,.038),(-.102,.043,.059,.047),(-.090,.062,.066,.056),(-.076,.073,.073,.065),(-.062,.078,.076,.072),(-.047,.084,.072,.077),(-.030,.087,.070,.081),(-.014,.090,.069,.086),(.002,.092,.071,.089),(.018,.093,.074,.090),(.038,.092,.080,.091),(.056,.087,.078,.087),(.074,.076,.068,.076),(.091,.059,.054,.061),(.105,.028,.028,.032),(.111,.003,.006,.009)]
def interp(z,profile):
 if z<=profile[0][0]:return profile[0][1:]
 if z>=profile[-1][0]:return profile[-1][1:]
 for a,b in zip(profile,profile[1:]):
  if a[0]<=z<=b[0]:
   t=(z-a[0])/(b[0]-a[0]);return tuple(aa+(bb-aa)*t for aa,bb in zip(a[1:],b[1:]))
def face_profile(z,C):
 rx,fy,by=interp(z,PROFILE)
 if C:
  rx*=1.04+(.19*gauss(0,z,0,-.086,.1,.028));fy*=1.04;by*=1.04
  if z<-.085:rx=max(rx,(.034+.021*(z+.110)/.025))
 else:
  rx*=.96-(.075*gauss(0,z,0,-.076,.1,.025))
 return rx,fy,by
def facial_add(x,z,C):
 # ridged nose bridge, forward nose tip, cheek planes and slightly recessed eye sockets.
 n=(.016 if C else .014)*gauss(x,z,0,-.009,.015,.034)+(.029 if C else .023)*gauss(x,z,0,-.035,.019,.015)
 n+=.007*gauss(x,z,0,-.061,.034,.014)+.004*gauss(x,z,0,-.093,.032,.016)
 for s in [-1,1]:
  n+=.009*gauss(x,z,s*.045,-.027,.027,.018)
  n-=.009*gauss(x,z,s*.040,.001,.022,.012)
  n+=(.007 if C else .004)*gauss(x,z,s*.042,.022,.026,.010)
 return n
def surf(x,z,C):
 rx,fy,by=face_profile(z,C)
 return fy*sqrt(max(.006,1-(x/max(rx,.001))**2))+facial_add(x,z,C)
def skin_head(mesh,z0,C):
 pre='C_' if C else 'J_';H=W('Head');n=64;zs=[-.109+i*.219/34 for i in range(35)];q=len(mesh.v)
 for z in zs:
  rx,fy,by=face_profile(z,C)
  points=[]
  for k in range(n):
   a=2*pi*k/n;x=rx*sin(a);y=(fy if cos(a)>=0 else by)*cos(a)
   y+=facial_add(x,z,C)*max(0,cos(a))**1.5
   points.append((x,y,z+z0))
  mesh.vs(points,H)
 for j,z in enumerate(zs[:-1]):
  for k in range(n):
   a=2*pi*(k+.5)/n
   mt=pre+'skin'
   # subtle authoring planes rather than a separate nose/cheek object.
   if cos(a)<-.60:mt=pre+'skinshade'
   elif C and cos(a)>.36 and z<-.087+.023*abs(sin(a))+.003*sin(8*a):mt='C_stubble'
   mesh.fce([q+j*n+k,q+j*n+(k+1)%n,q+(j+1)*n+(k+1)%n,q+(j+1)*n+k],mt,True)
 mesh.fce([q+n-1-i for i in range(n)],pre+'skinshade');mesh.fce([q+(len(zs)-1)*n+i for i in range(n)],pre+'skin')
 # Small modeled ears with inner concha, naturally placed beside jaw.
 for s in [-1,1]:
  x=s*(.091 if C else .088)
  mesh.ell((x,-.007,z0-.013),(.018,.023,.037),pre+'skin',H,16,8)
  mesh.ell((x,s*0+.013,z0-.014),(.010,.008,.024),pre+'skinshade',H,12,6)
  mesh.ell((x+s*.004,.017,z0-.019),(.005,.007,.012),pre+'skinlight',H,12,5)
 def surface_patch(points,mt,offset=.001):
  mesh.patch([(x,surf(x,z,C)+offset,z0+z) for x,z in points],mt,H)
 # Eye shapes: angular outer corner, upper/lower contour and iris inset on connected facial surface.
 for s in [-1,1]:
  cx=s*.0395;cz=.004;wid=.023 if C else .0235
  shape=[(cx-wid,cz-.001),(cx-wid*.60,cz+.0045),(cx,cz+.0073),(cx+wid*.65,cz+.0044),(cx+wid,cz-.001),(cx+wid*.60,cz-.005),(cx,cz-.0067),(cx-wid*.55,cz-.0048)]
  # asymmetry from lateral corner; mature, determined lid silhouette
  shape=[(x,z+s*(x-cx)*(.14 if not C else .04)) for x,z in shape]
  # One continuous curved, layered eye surface: iris and pupil share the white mesh edge rings.
  icx=cx+s*.0008;ir=.0073 if C else .0076;pr=.0030;count=48
  eye_layers=[]
  for layer in range(5):
   pts=[]
   for k in range(count):
    a=2*pi*k/count;ca=cos(a);sa=sin(a)
    if layer==0:x,z=icx+.00012*ca,cz+.00012*sa
    elif layer==1:x,z=icx+pr*ca,cz+pr*.92*sa
    elif layer==2:x,z=icx+ir*ca,cz+ir*.87*sa
    else:
     radius=1 if layer==3 else 1.075
     x=cx+wid*radius*ca;z=cz+.0071*radius*sa*(.68+.32*abs(sa))+s*(x-cx)*(.09 if not C else .025)
    pts.append((x,surf(x,z,C)+.0034,z0+z))
   eye_layers.append(pts)
  q=mesh.vs([v for ring in eye_layers for v in ring],H)
  for j,mt in enumerate(['pupil','iris_c' if C else 'iris_j','eye','eyeline']):
   for k in range(count):
    mesh.fce([q+j*count+k,q+j*count+(k+1)%count,q+(j+1)*count+(k+1)%count,q+(j+1)*count+k],mt,True)
  # very small geometric catchlight on the same curved surface, no flat eye plate.
  g=.0014
  surface_patch([(icx-.0015+g*cos(i*2*pi/10),cz+.0020+g*sin(i*2*pi/10)) for i in range(10)],'eye_glint',.005)
  browY=.0235;outer=cx+s*.024;inner=cx-s*.023
  slope=-.006 if C else -.004
  bpts=[(inner,browY+slope),(inner+s*.005,browY+.001),(cx,browY+.007),(outer,browY+.004),(outer,browY-.001),(cx,browY+.001),(inner,browY-.003)]
  surface_patch(bpts,pre+'brow',.0022)
  # subtly raised lower lid/cheek line, neutral and relaxed
  mesh.ribbon([(x,surf(x,z,C)+.002,z0+z) for x,z in [(cx-s*.015,cz-.011),(cx,cz-.014),(cx+s*.017,cz-.010)]],.0014,pre+'skinshade',H)
 # nostrils and lip geometry integrated to head silhouette
 for s in [-1,1]:
  x=s*.0115;z=-.045
  surface_patch([(x-.004,z),(x,z+.0015),(x+.004,z),(x+.002,z-.0025),(x-.002,z-.0025)],pre+'skinshade',.0013)
 mouth=[(-.026,-.065),(-.012,-.061),(-.005,-.062),(0,-.0615),(.005,-.062),(.012,-.061),(.026,-.065),(0,-.0668)]
 mouth_y=max(surf(x,z,C) for x,z in mouth+[(0,-.065),(0,-.07)])+.003
 def lip_patch(points,mt,offset=0):mesh.patch([(x,mouth_y+offset,z0+z) for x,z in points],mt,H)
 lip_patch(mouth,pre+'lips',0)
 lip_patch([(-.026,-.065),(0,-.0668),(.026,-.065),(.014,-.071),(0,-.073),(-.014,-.071)],pre+'liplow',.0004)
 lip_patch([(-.025,-.0655),(0,-.0655),(.025,-.0655),(0,-.0678)],'eyeline',.001)
 if C:
  # stubble is integrated as a continuous jaw material; subtle cheek crease.
  scar=[(-.071,-.013),(-.062,-.024),(-.053,-.034),(-.049,-.046)]
  mesh.ribbon([(x,surf(x,z,C)+.0018,z0+z) for x,z in scar],.0017,'C_skinlight',H)
 # Hair cap, with shaped hairline and separately sculpted broad locks.
 steps=16;n=64
 def hair_pos(t,a,lift=0):
  front=max(0,cos(a))
  bottom=(.060 if C else .057)*front+(-.045 if C else -.064)*(1-front)
  if not C:bottom+=.010*sin(2*a)*front+.006*cos(5*a)*front
  top=.121 if not C else .115
  z=top+(bottom-top)*t
  rx,fy,by=face_profile(min(.108,z),C)
  fac=1+.045*sin(pi*t)+.017*cos(8*a+4*t)
  x=(rx+.009+lift)*fac*sin(a);y=((fy if cos(a)>=0 else by)+.010+lift)*fac*cos(a)
  if t==0:x*=.20;y*=.22
  if C:y-=.002
  return (x,y,z0+z+lift*.45)
 q=mesh.vs([hair_pos(j/steps,i*2*pi/n) for j in range(steps+1) for i in range(n)],H)
 for j in range(steps):
  t=j/steps
  for i in range(n):
   a=(i+.5)*2*pi/n;wave=sin((7 if C else 6)*a+4.4*t)
   mt=pre+'hair'
   if wave>.84:mt=pre+'hairlight' if not C or abs(sin(a))>.65 else 'C_hair'
   elif wave<-.90:mt=pre+'hairshade'
   mesh.fce([q+j*n+i,q+j*n+(i+1)%n,q+(j+1)*n+(i+1)%n,q+(j+1)*n+i],mt,True)
 mesh.fce([q+n-1-i for i in range(n)],pre+'hair')
 # Swept narrow scalp ribbons are computed from the cap surface, avoiding floating tube crests.
 for k in range(11):
  a0=.14+2*pi*k/11;rows=[]
  for j in range(13):
   t=.12+.82*j/12;a=a0-(.82 if not C else .42)*t;hw=.019+.025*sin(pi*j/12)
   rows += [hair_pos(t,a-hw,.0024),hair_pos(t,a+hw,.0024)]
  b=mesh.vs(rows,H)
  for j in range(12):mesh.fce([b+2*j,b+2*j+1,b+2*j+3,b+2*j+2],pre+'hairlight' if not C or k%4==0 else 'C_hairshade',True)
 # Swept locks use tapered multi-ring volume, not flattened decal strips.
 if not C:
  # swept silver hair, high back roll and loose temple curls.
  mesh.ell((.010,-.075,z0+.085),(.066,.052,.047),'J_hair',H,22,12)
  for s in [-1,1]:
   for k in range(3):
    p=[(s*(.074-.003*k),.008,z0+.061),(s*(.092+.002*k),.013,z0+.020),(s*(.093+.003*k),-.009,z0-.017),(s*(.083+.004*k),-.010,z0-.055),(s*.075,.004,z0-.069)]
    mesh.tube(p,[.012,.012,.011,.008,.002],'J_hairshade' if k==1 else 'J_hairlight', [H]*5,8)
   # diamond bronze ear drops: story-specific visual marker.
   x=s*.101;z=z0-.052
   mesh.ell((x,.012,z+.013),(.004,.004,.004),'gold',H,10,6)
   mesh.ribbon([(x,.012,z+.010),(x+s*.012,.012,z-.017),(x,.012,z-.041),(x-s*.012,.012,z-.017),(x,.012,z+.010)],.0035,'gold',H)
  # back tail sweep, short and tied, reads as mentor's mantle silhouette.
  for i in range(4):
   p=[(-.040+i*.022,-.079,z0+.066),(-.037+i*.024,-.101,z0+.007),(-.025+i*.021,-.098,z0-.050),(-.017+i*.02,-.082,z0-.087)]
   mesh.tube(p,[.013,.015,.012,.002],'J_hairlight' if i==2 else 'J_hairshade',[H]*4,10)
 else:
  # Short brushed-back crop with grey temples and side part.
  for s in [-1,1]:
   p=[(s*.08,.01,z0+.061),(s*.096,-.002,z0+.029),(s*.094,-.01,z0-.011),(s*.082,.005,z0-.041)]
   mesh.tube(p,[.006,.011,.009,.002],'C_hairlight',[H]*4,9)
def neck_torso(mesh,C):
 skin='C_skin' if C else 'J_skin';cloth='graphite' if C else 'violet'
 # Neck with two blended vertebrae. Head center=1.61 (before scaling).
 mesh.loft([((0,0,1.405),.067,.062,W('Chest')),((0,0,1.458),.055,.046,blend('Chest','Neck',.75)),((0,0,1.515),.047,.045,W('Neck')),((0,0,1.530),.045,.044,blend('Neck','Head',.6))],skin,20)
 sh=.235 if C else .199
 # connected torso shaped human waist/hips/chest; shoulders broad or slender as appropriate.
 rings=[((0,0,.889),.149 if C else .145,.106,W('Hips')),((0,0,.95),.151 if C else .151,.097,W('Hips')),((0,0,1.04),.132 if C else .124,.087,blend('Hips','Spine',.50)),((0,.005,1.14),.170 if C else .151,.102,blend('Spine','Spine1',.55)),((0,.004,1.27),.204 if C else .169,.105,W('Spine1')),((0,0,1.37),sh,.092,blend('Spine1','Chest',.8)),((0,0,1.42),.147 if C else .126,.083,W('Chest')),((0,0,1.46),.087,.061,W('Chest'))]
 mesh.loft(rings,cloth,28,superellipse=.77 if C else .92,section=lambda j,i:('graphitelite' if C and i in (2,3,4,5,6,7,8,9,10) and j in (3,4,5) else 'violetshade' if not C and sin(i*2*pi/28)<-.5 else cloth))
 # Both use high layered collars. Open front for readable neck and face.
 for j in range(12):
  a=-pi*.88+1.76*pi*j/12;b=-pi*.88+1.76*pi*(j+1)/12
  # orient theta around +Y; collar leaves central notch at front, arc traverses from +front left around BACK.
  a=pi*.18+(2*pi-pi*.36)*j/12;b=pi*.18+(2*pi-pi*.36)*(j+1)/12
  def p(r,z,t):return (r*sin(t),r*.72*cos(t),z)
  mesh.poly([p(.105,1.40,a),p(.105,1.40,b),p(.079,1.495,b),p(.079,1.495,a)],'bronze' if not C else 'slate',W('Chest'))
  mesh.poly([p(.080,1.489,a),p(.080,1.489,b),p(.080,1.500,b),p(.080,1.500,a)],'gold' if not C else 'ruby',W('Chest'))
 # Waist sash and buckle, oval shape with narrow piping.
 mesh.loft([((0,0,1.002),.140 if C else .136,.099,W('Hips')),((0,0,1.045),.142 if C else .136,.10,W('Hips'))],'ink',28,superellipse=.82)
 mesh.box((0,.108,1.024),(.065,.020,.038),'bronze',W('Hips'),.006)
 mesh.box((0,.121,1.024),(.038,.009,.019),'indigo' if not C else 'slate',W('Hips'),.002)
 # Lower robe/trouser underlayers remain separate through animation.
 if not C:
  # Long bespoke robe, open narrower front, pleated through waist and hem, not rigid armor.
  zlevels=[(.18,.234,.151),(.36,.224,.150),(.59,.212,.155),(.80,.194,.157),(.94,.173,.142),(1.014,.137,.106)]
  n=28;q=len(mesh.v)
  for z,rx,ry in zlevels:
   for k in range(n+1):
    t=.25+(2*pi-.50)*k/n;pleat=1+.027*cos(8*t)
    mesh.vs([(rx*pleat*sin(t),ry*pleat*cos(t),z+.008*cos(8*t)*(1 if z<.6 else .25))],W('Hips'))
  for j in range(len(zlevels)-1):
   for k in range(n):mesh.fce([q+j*(n+1)+k,q+j*(n+1)+k+1,q+(j+1)*(n+1)+k+1,q+(j+1)*(n+1)+k],'coat' if k in list(range(0,6))+list(range(n-6,n)) else 'violetshade' if k%5==0 else 'violet',True)
  # Inner violet front hanging panel: geometric flowing cloth with ivory-gold edge.
  panel=[(.20,.102,.159),(.36,.103,.159),(.59,.095,.166),(.80,.087,.169),(.94,.078,.151),(1.016,.073,.119)]
  for (z,rx,y),(zz,rxx,yy) in zip(panel,panel[1:]):
   mesh.poly([(-rx,y,z),(rx,y,z),(rxx,yy,zz),(-rxx,yy,zz)],'indigo',W('Hips'))
  for k in [-1,1]:
   mesh.ribbon([(k*rx*sin(.25),ry*cos(.25)+.009,z) for z,rx,ry in zlevels],.008,'gold',W('Hips'))
   mesh.ribbon([(k*rx,y+.006,z) for z,rx,y in panel],.007,'gold',W('Hips'))
  hems=[(.234*sin(.25+(2*pi-.5)*k/n),.154*cos(.25+(2*pi-.5)*k/n),.197) for k in range(n+1)]
  mesh.ribbon(hems,.011,'bronze',W('Hips'),normal=(0,0,1))
  # High mentor mantle, asymmetrical lapels (cloth not pauldrons).
  for s in [-1,1]:
   pts=[(s*.063,.073,1.453),(s*.138,.100,1.418),(s*.202,.068,1.359),(s*.138,.090,1.266),(s*.069,.110,1.318),(s*.022,.105,1.398)]
   mesh.poly(pts,'coatpale',W('Chest'))
   mesh.ribbon([pts[k] for k in [0,1,2,3]],.008,'gold',W('Chest'))
   mesh.ribbon([(s*.075,.111,1.347),(s*.061,.113,1.26),(s*.036,.111,1.17)],.009,'gold',W('Spine1'))
  # Badge motif with a diamond and small three notch lines.
  mesh.box((0,.113,1.285),(.048,.015,.048),'bronze',W('Spine1'),.007,pi/4)
  mesh.box((0,.126,1.285),(.019,.008,.019),'gold',W('Spine1'),.003,pi/4)
  for z in [1.257,1.248,1.239]:mesh.box((0,.115,z),(.027,.005,.003),'gold',W('Spine1'))
 else:
  # commander broad chest, angular fitted parade coat panels, ruby trims and rank bars.
  for s in [-1,1]:
   pts=[(s*.076,.090,1.446),(s*.181,.087,1.408),(s*.210,.088,1.324),(s*.085,.110,1.264),(s*.073,.114,1.357)]
   mesh.poly(pts,'slate',W('Chest'));mesh.ribbon(pts[:4],.009,'bronze',W('Chest'))
   # embossed shoulder seam, clear red chevron stripe.
   mesh.ribbon([(s*.104,.085,1.433),(s*.193,.092,1.405),(s*.224,.067,1.361)],.018,'ruby',W('Chest'))
   mesh.ribbon([(s*.023,.114,1.383),(s*.025,.116,1.248),(s*.045,.106,1.066)],.009,'ruby',W('Spine1'))
   # coat split tails, not a full robe — legs clear.
   mesh.poly([(s*.043,-.103,1.013),(s*.148,-.088,1.01),(s*.200,-.100,.47),(s*.061,-.130,.46)],'graphite',W('Hips'))
   mesh.ribbon([(s*.061,-.134,.469),(s*.200,-.103,.47),(s*.148,-.092,1.01)],.010,'rubyshade',W('Hips'),normal=(0,-1,0))
  for i in range(3):mesh.box((-.119,.116,1.308-i*.019),(.047,.008,.008),'ivory',W('Spine1'),.002)
  # braided rank cords rendered as curved narrow ropes.
  for k in range(2):
   pts=[(.071,.112,1.39-k*.018),(.12,.114,1.335-k*.018),(.165,.105,1.35-k*.018),(.186,.085,1.39-k*.018)]
   mesh.tube(pts,[.004]*4,'gold',[W('Chest')]*4,7)
  mesh.box((.10,.115,1.275),(.026,.007,.022),'ruby',W('Spine1'),.003)
  # fitted coat lower front tab, small utility pouch.
  mesh.box((.158,.021,.95),(.074,.083,.095),'leather',W('Hips'),.010)
def limbs(mesh,C):
 cloth='graphite' if C else 'violet';skin='C_skin' if C else 'J_skin'
 for side,s in [('L',-1),('R',1)]:
  shX=(.234 if C else .202)*s;elX=(.291 if C else .272)*s;wrX=(.333 if C else .302)*s
  U='UpperArm'+side;F='Forearm'+side;H='Hand'+side
  centers=[(shX,0,1.356),(shX+s*.018,.001,1.306),(elX-s*.019,.001,1.195),(elX,0,1.151),(elX+s*.014,.001,1.098),(wrX-s*.010,.002,1.004),(wrX,.002,.955)]
  radii=[(.072 if C else .060,.080 if C else .063),(.068 if C else .056,.073 if C else .061),(.052,.055),(.050,.052),(.052,.053),(.041,.043),(.034,.036)]
  weights=[blend('Clavicle'+side,U,.82),W(U),blend(U,F,.08),blend(U,F,.50),blend(U,F,.93),W(F),W(F)]
  mesh.tube(centers,radii,cloth,weights,18)
  # Cloth bunching and shoulder silhouette, separate low profile trim.
  if C:
   mesh.ell((shX+s*.010,0,1.355),(.079,.075,.050),'slate',W(U),18,10)
   mesh.ribbon([(shX-s*.042,.058,1.381),(shX,.057,1.398),(shX+s*.055,.051,1.382)],.012,'ruby',W(U))
   # padded wrist protection with graphite rather than robotic cylinders
   mesh.tube([(wrX-s*.014,.002,1.055),(wrX-.005*s,.003,1.010),(wrX,.003,.971)],[.045,.043,.039],'slate',[W(F)]*3,14)
  else:
   mesh.ell((shX,.0,1.366),(.059,.069,.038),'coat',W(U),16,10)
   mesh.ribbon([(shX-s*.034,.057,1.383),(shX,.059,1.395),(shX+s*.036,.051,1.383)],.008,'gold',W(U))
   mesh.tube([(wrX-s*.005,.002,.985),(wrX,.002,.957)],[.039,.037],'bronze',[W(F)]*2,14)
  # Human palms and tapered separate fingers, custom named Hand bone and no finger-rig claim.
  mhand='leather' if C else skin
  mesh.ell((wrX+s*.005,.001,.914),(.047,.027,.047),mhand,W(H),16,10)
  for j in range(4):
   x=wrX+s*.005-.031+j*.019;length=[.035,.049,.050,.038][j]
   mesh.tube([(x,.005,.891),(x,.008,.870),(x+s*.002,.014,.891-length)],[.010,.009,.0072],mhand,[W(H)]*3,9)
  mesh.tube([(wrX-s*.031,.012,.933),(wrX-s*.048,.015,.915),(wrX-s*.046,.020,.895)],[.012,.010,.008],mhand,[W(H)]*3,9)
  # Pants are organic continuous tapered leg surfaces.
  tX=(.102 if C else .086)*s;kX=(.108 if C else .092)*s;aX=(.112 if C else .093)*s
  T='Thigh'+side;S='Shin'+side;Ft='Foot'+side
  centers=[(tX,0,.918),(tX,0,.831),(tX,.002,.706),(kX,.014,.540),(kX,.012,.501),(kX,-.002,.431),(aX,0,.285),(aX,.002,.156)]
  legmat='graphite' if C else 'indigo'
  mesh.tube(centers,([( .085,.089),(.084,.084),(.073,.074),(.055,.061),(.052,.060),(.060,.058),(.046,.051),(.039,.044)] if C else [(.064,.071),(.065,.067),(.056,.060),(.049,.053),(.047,.052),(.055,.053),(.043,.047),(.037,.041)]),legmat,[blend('Hips',T,.7),W(T),W(T),blend(T,S,.30),blend(T,S,.70),W(S),W(S),W(S)],18)
  # Boots: shaped vamp, toe, leather cuff and sole. Toe points +Y.
  mesh.loft([((aX,.025,.010),.060,.112,W(Ft)),((aX,.025,.034),.064,.117,W(Ft)),((aX,.021,.070),.058,.109,W(Ft)),((aX,.002,.127),.049,.066,blend(Ft,S,.48)),((aX,0,.193),.055,.057,W(S)),((aX,0,.225),.054,.056,W(S))],'leather' if not C else 'graphite',20,superellipse=.71)
  mesh.loft([((aX,.024,.006),.064,.115,W(Ft)),((aX,.024,.026),.064,.115,W(Ft))],'ink',20,superellipse=.70)
  mesh.loft([((aX,0,.191),.057,.060,W(S)),((aX,0,.211),.057,.060,W(S))],'bronze' if not C else 'slate',20,superellipse=.8)
  if C:
   # tailored knee reinforcement patch, not robotic shell.
   mesh.ribbon([(s*.171,.018,.78),(s*.164,.022,.68),(s*.158,.026,.57)],.006,'rubyshade',W(T))
def bone_spec(C):
 specs={}
 def b(n,h,t,parent=None):specs[n]=(h,t,parent)
 b('Hips',(0,0,.88),(0,0,1.02))
 b('Spine',(0,0,1.02),(0,0,1.16),'Hips');b('Spine1',(0,0,1.16),(0,0,1.28),'Spine');b('Chest',(0,0,1.28),(0,0,1.41),'Spine1')
 b('Neck',(0,0,1.41),(0,0,1.52),'Chest');b('Head',(0,0,1.52),(0,0,1.685),'Neck')
 for side,s in [('L',-1),('R',1)]:
  shX=(.234 if C else .202)*s;elX=(.291 if C else .272)*s;wrX=(.333 if C else .302)*s
  b('Clavicle'+side,(s*.055,0,1.38),(shX,0,1.356),'Chest')
  b('UpperArm'+side,(shX,0,1.356),(elX,0,1.151),'Clavicle'+side)
  b('Forearm'+side,(elX,0,1.151),(wrX,.002,.955),'UpperArm'+side)
  b('Hand'+side,(wrX,.002,.955),(wrX+s*.005,.014,.868),'Forearm'+side)
  tX=(.102 if C else .086)*s;kX=(.108 if C else .092)*s;aX=(.112 if C else .093)*s
  b('Thigh'+side,(tX,0,.918),(kX,.014,.520),'Hips')
  b('Shin'+side,(kX,.014,.520),(aX,0,.127),'Thigh'+side)
  b('Foot'+side,(aX,0,.127),(aX,.071,.048),'Shin'+side)
  b('Toe'+side,(aX,.071,.048),(aX,.126,.036),'Foot'+side)
 return specs
records=[]
def make_actor(name,C,height):
 # The normalized head top hair strand reaches about 1.736; scale to target after building geometry.
 mesh=Mesh();neck_torso(mesh,C);limbs(mesh,C);skin_head(mesh,1.61,C)
 mx=max(v[2] for v in mesh.v);s=height/mx
 mesh.v=[tuple(s*x for x in p) for p in mesh.v]
 ob=mesh.make(name+'_Body',CHAR);ob['asset_id']='CHAR.CAST.'+name.upper()+'@v001';ob['character']=name;ob['scale_m']=height
 arm=bpy.data.armatures.new(name+'_Skeleton');rig=bpy.data.objects.new(name+'_Rig',arm);CHAR.objects.link(rig)
 bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 specs=bone_spec(C)
 for bn,(h,t,parent) in specs.items():
  bone=arm.edit_bones.new(bn);bone.head=tuple(s*x for x in h);bone.tail=tuple(s*x for x in t)
  if parent:bone.parent=arm.edit_bones[parent];bone.use_connect=False
 bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True;rig['asset_id']=ob['asset_id'];rig['rig']='Custom 22-bone named humanoid, aliases match documented Vanguard loader; retarget not verified'
 ob.parent=rig
 for n in specs:ob.vertex_groups.new(name=n)
 for i,w in enumerate(mesh.w):
  for n,val in w.items():
   if val>0:ob.vertex_groups[n].add([i],val,'REPLACE')
 mod=ob.modifiers.new('Armature','ARMATURE');mod.object=rig;mod.use_vertex_groups=True
 # Short true idle with subtle head turns, breathing and sleeve movement. In place, not action library.
 rig.animation_data_create();action=bpy.data.actions.new(name+'_Idle');rig.animation_data.action=action
 for f,t in [(1,0),(16,.5),(31,1),(46,.5),(61,0)]:
  for pb in rig.pose.bones:
   pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
  rig.pose.bones['Spine1'].rotation_euler.x=.012*t
  rig.pose.bones['Chest'].rotation_euler.z=.011*t
  rig.pose.bones['Head'].rotation_euler.y=(.055 if C else -.050)*sin((f-1)*2*pi/60)
  rig.pose.bones['Head'].rotation_euler.x=.014*t
  for side,sign in [('L',-1),('R',1)]:
   rig.pose.bones['UpperArm'+side].rotation_euler.z=sign*.018*t
   rig.pose.bones['Forearm'+side].rotation_euler.x=.022*t
  for n in ['Spine1','Chest','Head','UpperArmL','UpperArmR','ForearmL','ForearmR']:
   rig.pose.bones[n].keyframe_insert(data_path='rotation_euler',frame=f,group=n)
 sc.render.fps=30;sc.frame_start=1;sc.frame_end=61;sc.frame_set(1)
 ob.data.calc_loop_triangles()
 data={'id':ob['asset_id'],'name':name,'body_node':ob.name,'rig_node':rig.name,'height_m':height,'triangles':len(ob.data.loop_triangles),'mesh_vertices':len(ob.data.vertices),'material_slots':[x.name for x in ob.data.materials],'bone_count':len(specs),'bones':list(specs),'bone_names_documented':'Hips, Spine, Spine1, Chest, Neck, Head and sides Clavicle, UpperArm, Forearm, Hand, Thigh, Shin, Foot, Toe match game/src/avatar.js aliases; skeleton proportions differ; no full retarget test','authored_clip':'Idle','duration_seconds':2,'source':'Original procedural geometry + supplied exact artbook portrait, S02_0 and mission storyboard imagery','status':'Base rig/Idle only; no game integration or other animation clips.'}
 records.append(data)
 # Actual skin deformation checks: compare evaluated mesh positions and bounds.
 deps=bpy.context.evaluated_depsgraph_get()
 def sample(frame):
  sc.frame_set(frame);bpy.context.view_layer.update();e=ob.evaluated_get(deps);m=e.to_mesh();coords=[tuple(v.co) for v in m.vertices];e.to_mesh_clear();return coords
 a=sample(1);b=sample(31);c=sample(61)
 d=[sum((aa-bb)**2 for aa,bb in zip(x,y))**.5 for x,y in zip(a,b)]
 loop=max(sum((aa-bb)**2 for aa,bb in zip(x,y))**.5 for x,y in zip(a,c))
 unweighted=sum(1 for v in ob.data.vertices if not v.groups)
 sum_error=max(abs(sum(g.weight for g in v.groups)-1) for v in ob.data.vertices)
 assert unweighted==0 and sum_error<1e-5 and max(d)>.002 and loop<1e-5
 data['skin_check']={'weighted_vertices':len(a)-unweighted,'unweighted_vertices':unweighted,'max_weight_sum_error':sum_error,'deformed_vertices_at_mid_idle':sum(dd>1e-5 for dd in d),'max_idle_deformation_m':round(max(d),5),'loop_closure_max_m':round(loop,8),'passed':True}
 # Export one actor only, current rig action renamed Idle exactly for runtime alias.
 sc.frame_set(1);bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);ob.select_set(True);bpy.context.view_layer.objects.active=rig
 action.name='Idle'
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,name.lower()+'_character_base.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_skins=True,export_animations=True,export_animation_mode='ACTIVE_ACTIONS',export_frame_range=True)
 data['file']=name.lower()+'_character_base.glb'
 # Blender ACTIVE_ACTIONS exports generic name "Animation"; assign exact supported Idle alias.
 path=os.path.join(ROOT,data['file']);raw=open(path,'rb').read();jslen,jstype=struct.unpack_from('<II',raw,12)
 doc=json.loads(raw[20:20+jslen]);assert len(doc.get('animations',[]))==1
 doc['animations'][0]['name']='Idle';js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
 binary=raw[20+jslen:];fixed=struct.pack('<4sII',b'glTF',2,20+len(js)+len(binary))+struct.pack('<II',len(js),jstype)+js+binary
 open(path,'wb').write(fixed)
 action.name=name+'_Idle'
 # separate collision proxy simple capsule dimensions represented by mesh; not part of skinned models.
 p=Mesh();r=.23 if C else .205;h=height
 rings=[]
 for j in range(7):
  a=-pi/2+(pi/2)*j/6;rings.append(((0,0,r+r*sin(a)),max(.001,r*cos(a)),max(.001,r*cos(a)),{}))
 rings.append(((0,0,h-r),r,r,{}))
 for j in range(1,7):
  a=(pi/2)*j/6;rings.append(((0,0,h-r+r*sin(a)),max(.001,r*cos(a)),max(.001,r*cos(a)),{}))
 p.loft(rings,'proxy',16)
 po=p.make(name+'_CollisionCapsule',COL);po['role']='capsule_proxy';po['radius_m']=r;po['height_m']=h
 bpy.ops.object.select_all(action='DESELECT');po.select_set(True);bpy.context.view_layer.objects.active=po
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,name.lower()+'_collision_capsule.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_animations=False)
 po.hide_set(True);po.hide_render=True
 data['collision']={'file':name.lower()+'_collision_capsule.glb','radius_m':r,'height_m':h,'bottom_z_m':0,'notes':'separate illustrative capsule, no runtime controller/body collision test'}
 print(name,'rig',len(specs),'triangles',data['triangles'],'skin',data['skin_check'])
 return ob,rig
J,JR=make_actor('Jora',False,1.74);C,CR=make_actor('Cael',True,1.86)
# Actual turnarounds and face renders in neutral studio. Both face Blender +Y.
sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.055,.072,.096,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.65
# Orthographic studio lights and background, no characters posed as robots.
def light(n,position,energy,color,size,target=(0,0,1.02)):
 d=bpy.data.lights.new(n,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);STUDIO.objects.link(o);o.location=position;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
light('Key',(-3,4,5),330,(1,.84,.71),3.5);light('Fill',(3,3,3.0),215,(.72,.82,1),3.3);light('Rim',(0,-4,4),360,(.92,.75,.54),2.5)
def camera(n,pos,target,scale):
 d=bpy.data.cameras.new(n);d.type='ORTHO';d.ortho_scale=scale;d.lens=60;o=bpy.data.objects.new(n,d);STUDIO.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
cam=camera('Studio',(0,4.5,1.0),(0,0,1),2.0)
sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=26;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.10
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.1
sc.render.resolution_x=480;sc.render.resolution_y=670;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
sc.frame_set(1)
# Ground studio pedestal omitted so orthographic positions and feet are clear.
# Render views by moving camera, never transform geometry or retouch images.
def view(actor,other,n,height):
 actor.hide_render=False;other.hide_render=True
 center=height*.49
 cam.data.ortho_scale=height*1.14
 for view_name,pos,target in [('front',(0,4.2,center),(0,0,center)),('side',(4.2,0,center),(0,0,center)),('back',(0,-4.2,center),(0,0,center))]:
  cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
  sc.render.filepath=os.path.join(ROOT,n+'_'+view_name+'.png');bpy.ops.render.render(write_still=True)
 # face three-quarter and front to inspect actual eyelids, nose and contour
 sc.render.resolution_x=640;sc.render.resolution_y=640;cam.data.ortho_scale=height*.232
 for view_name,pos,target in [('face',(0,2.2,height*.928),(0,0,height*.928)),('face_threequarter',(.95,1.9,height*.94),(0,0,height*.916))]:
  cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
  sc.render.filepath=os.path.join(ROOT,n+'_'+view_name+'.png');bpy.ops.render.render(write_still=True)
 sc.render.resolution_x=480;sc.render.resolution_y=670
view(J,C,'jora',1.74);view(C,J,'cael',1.86)
J.hide_render=False;C.hide_render=False;JR.location.x=-.43;CR.location.x=.43;cam.data.ortho_scale=2.20
cam.location=(0,4.3,1.0);cam.rotation_euler=(Vector((0,0,.94))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.resolution_x=840;sc.render.resolution_y=800;sc.render.filepath=os.path.join(ROOT,'jora_cael_cast_preview.png');bpy.ops.render.render(write_still=True)
# Editable .blend presents both actors; each exported GLB stays centered at origin.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'jora_cael_character_base.blend'))
manifest={'schema':1,'pack':'CHAR.CAST.JORA_CAEL@v001','characters':records,'orientation':'Blender +Y forward, Z up; glTF -Z forward, +Y up; meters','reference_conflict':'S02_0 elder mentor has beard inconsistent with supplied v2 Jora female portrait and M05/M08 storyboard. Resolved by v2 established woman identity (silver hair, angular mature face, violet/bronze long garment). Cael slate, red rank cues, weathered male portrait. Clothing silhouette informed by S02_0.','reference_files':['S02_0.jpg','M01_3.jpg','M05_3.jpg','M08_1.jpg','v2_page-06.png','v2_page-07.png'],'source_docs':['docs/VANGUARD.md','docs/MESHES.md','docs/manifest.json','tools/wayfinder.py','game/src/avatar.js'],'limitations':'No fingerprint likeness; only custom base rig and short tested Idle. No facial blendshape or lip-sync rig, complete action library, vertex/IK retarget, Android integration, or final production skin/materials. Cloth and hair are manually weighted to bones, no simulation.'}
json.dump(manifest,open(os.path.join(ROOT,'jora_cael_character_manifest.json'),'w'),indent=2)
print('CAST GENERATION COMPLETE')
