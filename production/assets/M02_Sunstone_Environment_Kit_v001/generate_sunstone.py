"""Original Shattered Orbit M02 canyon prototype. Blender 4.3.2; metre units.
Usage: blender -b -t 6 --python-exit-code 1 -P generate_sunstone.py
No third-party meshes or paid tools. Output beauty, kit and collision GLBs,
editable Blender file, manifest, matched-angle render. No playable code.
"""
import bpy, random, math, json, os, bmesh
from mathutils import Vector
from math import sin,cos,pi
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene
def coll(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
KIT=coll('M02_ModularKit');GEO=coll('M02_BeautyScene');COL=coll('M02_CollisionProxies');GUIDE=coll('RenderOnlyScale');L=coll('RenderOnlyLights')
def lin(h):
 return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (0,2,4)])
M={}
def mat(n,h,rough=.93,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*lin(h),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*lin(h),1);p.inputs['Roughness'].default_value=rough
 if emit:p.inputs['Emission Color'].default_value=(*lin(h),1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for n,h in {'ochre':'C88B5D','russet':'A66843','buff':'D9A16A','sienna':'9C6547','pale':'E5B581','shade':'765144','strata':'9D6849','ink':'5A4538','wood':'7F5C3D','bronze':'B48A54','sage':'687950','olive':'849361','dry':'AC9665','cloth':'A88B5D','water':'4B9B9F','deep':'307480','shallow':'74B6B3','foam':'B6D7CE','distant':'B89384','guidecream':'E6D7BD','guideblue':'596F75','proxy':'CF5C55'}.items():mat(n,h,.38 if n in ('water','deep','shallow','foam') else .91)
mat('lantern','EDC785',.8,.45)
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
P={}
def asset(n,m,desc,collision='dressing'):
 o=m.make(n,KIT);o['asset_id']=n;o['description']=desc;o['collision_hint']=collision;P[n]=o;return o
r=random.Random(20261228)
m=Mesh();m.rock(0,0,0,6,4.8,6,101);asset('P_CanyonCliff_A',m,'Layered faceted sandstone column','static')
m=Mesh();m.rock(0,0,0,7.8,5.8,9.8,333);asset('P_CanyonCliff_B',m,'Large layered sandstone escarpment','static')
m=Mesh();m.rock(0,0,0,6.1,4.1,2.1,727,flat=True);asset('P_TerraceBlock',m,'Broad weathered platform','walkable top')
m=Mesh();m.rock(0,0,0,2.6,5,.9,374,flat=True);asset('P_CanalEdge',m,'Shallow weathered canal apron','static')
m=Mesh();m.arch(6,2.2,0,2.2,.6,211);m.box(0,0,4,7.8,2.35,.37,'ochre',.08,top='pale')
for s in [-1,1]:
 for i in range(9):m.box(-3.45+i*.86,s*1.05,4.37,.79,.31,.48,'russet',.04,top='buff')
asset('P_TerraceBridge',m,'Stone arch bridge and two parapets','walkable deck')
m=Mesh();m.arch(5.5,1.4,0,3,.77,91);asset('P_CanyonArch',m,'Open sandstone voussoir arch','pillar proxies')
m=Mesh()
for i in range(8):m.box(0,-1.925+i*.55,0,2.5,.55,.25*(i+1),'russet',.06,top=['buff','pale'][i%2])
asset('P_StairFlight',m,'8 stone steps, 4.4 m run and 2 m rise','step proxies')
m=Mesh()
for i in range(3):
 for j in range(5):m.box(-1.2+.6*j+.08*(i%2),0,i*.27,.56,.48,.25,r.choice(['ochre','russet','sienna']),.05,top='buff')
asset('P_StoneParapet',m,'Uneven stone masonry railing','barrier')
m=Mesh()
for x in [-1.38,0,1.38]:m.box(x,0,0,.13,.14,1.05,'wood',.025)
for z in [.35,.76]:m.beam((-1.38,0,z),(1.38,0,z),.055,'wood',4)
asset('P_RailSegment',m,'Weathered wooden rail and posts','barrier')
m=Mesh()
for i in range(5):
 s=r.uniform(.25,.62);m.rock(r.uniform(-.6,.6),r.uniform(-.5,.5),0,s*1.6,s,.4*s,100+i)
asset('P_RubbleScatter',m,'Small original fractured pebbles','dressing')
m=Mesh();m.shrub();asset('P_Shrub',m,'Sparse stylized olive foliage','dressing')
m=Mesh();m.box(0,0,0,.36,.36,.2,'shade');m.box(0,0,.2,.14,.14,1.72,'bronze',.02);m.box(0,0,1.88,.31,.31,.35,'ink',.02);m.box(0,0,1.92,.34,.27,.22,'lantern',.03);m.box(0,0,2.22,.45,.41,.08,'bronze',.02)
asset('P_TerraceLantern',m,'Restrained warm lantern on post','dressing')
m=Mesh()
for x in [-1.1,1.1]:
 for y in [-.77,.77]:m.beam((x,y,0),(x,y,2.28),.075,'wood')
m.poly([(-1.23,-.9,2.28),(1.23,-.9,2.28),(1.13,0,2.50),(-1.13,0,2.50)],'cloth');m.poly([(-1.13,0,2.50),(1.13,0,2.50),(1.23,.9,2.28),(-1.23,.9,2.28)],'cloth')
asset('P_MarketCanopy',m,'Muted fabric canopy with four supports','dressing')
m=Mesh()
for x in [-1.5,1.5]:m.box(x,0,0,.52,1.05,3,'russet')
m.box(0,0,2.75,3.5,1.05,.58,'ochre',.08,top='pale');m.box(0,.3,0,2.52,.23,2.75,'ink',.01)
asset('P_TerraceDoor',m,'Recessed stone settlement entrance','static')
m=Mesh()
for i in range(4):
 for j in range(3):m.box(-1.5+.95*j+(i%2)*.16,0,i*.46,.89,.6,.435,['ochre','russet','sienna'][(i+j)%3],.06,top='buff')
asset('P_RetainingWall',m,'Low masonry retaining wall','barrier')
m=Mesh();m.box(0,0,0,5,6,.025,'water',.05,top='water')
for s in [-1,1]:m.poly([(s*2.50,-3,.035),(s*2.50,3,.035),(s*2.12,3,.036),(s*2.10,-3,.036)],'shallow')
for i in range(6):
 x=r.uniform(-1.9,1.9);y=r.uniform(-2.4,2.4);m.poly([(x-.02,y,.04),(x+.02,y,.04),(x+.04,y+.5,.04),(x-.01,y+.42,.04)],'foam')
asset('P_CanalWaterStrip',m,'Opaque matte geometric water strip','nonwalkable')
m=Mesh();m.poly([(0,-.30,.06),(-.29,.21,.04),(0,.09,.13)],'guidecream');m.poly([(0,-.30,.06),(0,.09,.13),(.29,.21,.04)],'pale');m.poly([(0,-.3,.06),(0,.09,.13),(0,.27,.03)],'buff')
asset('P_PaperGlider',m,'Original folded glider prop, centered origin','interaction')
def add(a,n,loc,scale=(1,1,1),rot=0):
 p=P[a];o=bpy.data.objects.new(n,p.data);GEO.objects.link(o);o.location=loc;o.scale=scale;o.rotation_euler[2]=rot;o['asset_id']=a;o['collision_hint']=p['collision_hint'];return o
def rock(n,x,y,z,dx,dy,dz,seed,far=False):
 m=Mesh();m.rock(0,0,0,dx,dy,dz,seed,far);o=m.make(n,GEO);o.location=(x,y,z);o['asset_id']='canyon_stratum';return o
def center(y):return -1+2.6*sin((y+8)/17)+.70*sin((y+3)/6.5)
# Broad winding river, consistent water line and alternating opaque strips.
m=Mesh();ys=range(-38,117,2)
for y in ys:
 for l,u,k in [(-1,-.82,'shallow'),(-.82,-.30,'water'),(-.30,.46,'deep'),(.46,.82,'water'),(.82,1,'shallow')]:
  a,b=center(y),center(y+2);w0=4.25+.35*sin(y*.1);w1=4.25+.35*sin((y+2)*.1)
  m.poly([(a+l*w0,y,.14),(a+u*w0,y,.14),(b+u*w1,y+2,.14),(b+l*w1,y+2,.14)],k)
for i in range(240):
 y=r.uniform(-33,110);x=center(y)+r.uniform(-3.4,3.4);ln=r.uniform(.15,.9);w=r.uniform(.02,.06)
 m.poly([(x,y,.16),(x+w,y,.16),(x+.1,y+ln,.16),(x+.1-w,y+ln*.82,.16)],r.choice(['water','shallow','foam','deep']))
m.make('M02_Canal_Winding',GEO)['asset_id']='P_CanalWaterStrip'
for i,y in enumerate(range(-32,121,6)):
 c=center(y)
 for s in [-1,1]:
  rock(f'Bank_{s}_{i}',c+s*(8+r.uniform(-.4,.6)),y,-2.2,9.9,8.1,3.7+r.random()*1.5,5000+i*83+s)
  add('P_CanalEdge',f'Apron_{s}_{i}',(c+s*4.9,y,.05),(1.15,1.22,.7),r.uniform(-.12,.12))
for i,y in enumerate(range(-24,112,9)):
 for s in [-1,1]:
  x=center(y)+s*(15.2+r.uniform(-1,1.4));x+=5.2 if s==1 and y<25 else 0;h=10+r.uniform(1,8)+.11*max(0,y)
  if i in [0,1] and s==1:h+=6
  rock(f'CliffLower_{s}_{i}',x,y,-.5,9.8,10.9,h*.59,8000+i*29+s,y>60)
  rock(f'CliffUpper_{s}_{i}',x+s*2.7,y+.65,h*.48,10.5,10.4,h*.61,9022+i*17+s,y>63)
  if i%2==0:rock(f'MesaBack_{s}_{i}',x+s*10.5,y+2.3,4.5,17,14,h*.89,9440+i*7+s,y>42)
rock('ForegroundCliff_Right',14.9,-1,1.9,5.8,9.4,18,782)
rock('ForegroundCliff_Right_Back',16.8,-8.7,1.9,7.3,10.9,21,783)
rock('ForegroundCliff_Left',-13.8,-8.5,.3,7.8,10.4,15.7,784)
# Authored right ledge with a rising stair and upper settlement.
for n,loc,ss in [('StartA',(10.4,-14.5,1.98),(1.10,1.40,1)),('StartB',(10.2,-8.8,1.98),(1.13,1.54,1)),('PreStairs',(10,-3.3,1.98),(1.10,1.33,1)),('UpperA',(10,6.1,3.98),(1.13,1.4,1)),('UpperB',(10.2,12,3.98),(1.23,1.63,1))]:
 add('P_TerraceBlock','RightLedge_'+n,loc,ss)
add('P_StairFlight','RightStairs_01',(9.8,1.45,3.97),(1.22,1.08,1))
add('P_TerraceDoor','RightUpper_Door',(11,12.53,6.05),(1,1,.95))
add('P_RetainingWall','RightUpper_Wall',(12.4,8.5,6.03),(1.4,1,1),pi/2)
add('P_TerraceLantern','RightUpper_Lantern',(8,8.5,6.05))
add('P_MarketCanopy','RightUpper_Canopy',(10.8,15,6.05),(.8,1,.85))
slabs=[]
def slab(n,x,y,z,dx,dy):
 m=Mesh();m.box(0,0,-.18,dx,dy,.18,'ochre',.16,top='pale')
 for j in range(max(1,int(dy/1.3))):
  sy=-dy/2+.8+j*1.28
  if sy<dy/2-.15:m.beam((-dx*.47,sy,.009),(dx*.43,sy+.1,.009),.013,'strata',4)
 o=m.make(n,GEO);o.location=(x,y,z);o['asset_id']='P_TerraceBlock';slabs.append((n,x,y,z,dx,dy))
for a in [('Walkable_StartA',9.65,-14.4,4.08,3.65,5.25),('Walkable_StartB',9.65,-8.95,4.08,3.65,5.70),('Walkable_PreStair',9.65,-3.75,4.08,3.65,5.72),('Walkable_UpperA',9.9,6.25,6.07,4.25,5.22),('Walkable_UpperB',9.9,11.85,6.07,4.45,6.05)]:slab(*a)
for j,y in enumerate([-15.8,-12.7,-9.6,-6.5,-3.4]):add('P_StoneParapet',f'RightParapet_{j}',(7.65,y,4.08),(.98,1,1),pi/2)
for j,y in enumerate([5.2,8.35,11.5]):add('P_StoneParapet',f'UpperParapet_{j}',(7.56,y,6.07),(.98,1,1),pi/2)
for j in range(4):add('P_StoneParapet',f'StairParapet_{j}',(8.12,-.46+j,4.08+.49*j),(.33,.8,.75),pi/2)
# Opposite child/glider terrace and lower ledges.
add('P_TerraceBlock','LeftGliderTerraceBlock',(-7.65,1.4,2.25),(1.65,2.20,1.3))
slab('LeftGliderTerraceTop',-7.5,1.4,4.98,6.6,6.25)
for j,y in enumerate([2.4,5.15]):add('P_RailSegment',f'LeftRail{j}',(-4.12,y,4.98),(.96,1,.8),pi/2)
add('P_MarketCanopy','LeftTerraceCanopy',(-9.9,3.55,4.98),(.78,.83,.9),.18)
add('P_TerraceDoor','LeftCliffEntry',(-10.9,5.8,4.98),(.92,.9,.88),-.18)
add('P_PaperGlider','M02_Glider_Interaction',(-5.25,.5,5.16),(1.1,1.1,1.1),-.65)
add('P_TerraceBlock','LowerLeft',(-7,10,.4),(1.32,1.30,1));slab('Lower_Left_Walk',-7.2,10,2.52,4,4)
add('P_TerraceBlock','LowerRight',(7,20.2,.8),(1.4,1.4,1));slab('Lower_Right_Walk',7.05,20.2,2.91,4,4)
add('P_TerraceBridge','Bridge_MidCanyon',(center(29),29,1.3),(2,1.2,.85),-.08)
add('P_CanyonArch','AncientWaterArch',(center(48),48,-1),(2.4,1.7,2.35),.035)
add('P_CanyonArch','FarWaterArch',(center(80),80,-.5),(2.9,1.9,2.4),-.04)
for i,y in enumerate([27,37,55,66,83]):
 for s in [-1,1]:
  x=center(y)+s*(9.25 if s==1 else 9.8);z=3.5+r.uniform(.2,1.3)+.05*y
  add('P_TerraceBlock',f'DistantTerrace_{s}_{i}',(x,y,z),(1.65,1.55,.9),r.uniform(-.13,.13))
  add('P_TerraceDoor',f'DistantDoor_{s}_{i}',(x+s*2.1,y+1.2,z+1.9),(1.05,1,1.1))
  add('P_RetainingWall',f'DistantWall_{s}_{i}',(x,y+3,z+1.9),(1.4,1,1))
for i in range(55):
 y=r.uniform(-20,75);s=r.choice([-1,1]);x=center(y)+s*r.uniform(4.85,6.5)
 add('P_Shrub',f'BankShrub{i:02d}',(x,y,1.2+r.uniform(-.2,.24)),(r.uniform(.65,1.12),r.uniform(.68,1.18),r.uniform(.65,1.14)),r.uniform(-pi,pi))
for i,(x,y,z) in enumerate([(11,-12,4.1),(11.2,-6,4.1),(11.7,6,6.12),(7.2,10,6.12),(-10.4,-.1,5.04),(-9.7,5,5.04),(-4.5,-1.2,5.04),(13,12,9.1)]):
 add('P_Shrub',f'LedgeShrub{i}',(x,y,z),(.85,.85,.82),r.random()*pi)
for i in range(56):
 y=r.uniform(-20,70);s=r.choice([-1,1]);x=center(y)+s*r.uniform(4.7,7)
 add('P_RubbleScatter',f'Rubble{i:02d}',(x,y,.52),(r.uniform(.7,1.6),r.uniform(.7,1.5),r.uniform(.8,1.7)),r.uniform(-pi,pi))
# Neutral scale figure only, not actual character mesh.
def dummy(n,x,y,z,rot):
 m=Mesh();m.box(0,0,.82,.34,.23,.45,'guideblue',.07);m.box(0,0,1.22,.38,.25,.28,'guidecream',.07);m.box(0,0,1.5,.22,.21,.22,'guideblue',.06)
 for s in [-1,1]:
  m.beam((s*.1,0,.84),(s*.11,-.08,.43),.10,'guideblue');m.beam((s*.11,-.08,.43),(s*.14,.05,.08),.078,'guideblue');m.box(s*.14,-.045,0,.15,.25,.10,'ink',.04);m.beam((s*.23,0,1.38),(s*.27,-.08,.99),.07,'guidecream')
 o=m.make(n,GUIDE);o.location=(x,y,z);o.rotation_euler[2]=rot
dummy('SCALE_ONLY_Near',10.05,-3.5,4.13,.08);dummy('SCALE_ONLY_Far',-6.2,2.4,5.02,-1.8)
g=bpy.data.objects.new('SCALE_ONLY_GliderFlight',P['P_PaperGlider'].data);GUIDE.objects.link(g);g.location=(-.9,9.1,12.8);g.scale=(3.2,3.2,3.2);g.rotation_euler=(.1,-.2,-.48)
# Explicit separate collision shapes authored by top surface. Geometry never leaks into beauty GLB.
collision=[]
def proxy(n,x,y,z,dx,dy,dz,kind,rot=0):
 m=Mesh();m.box(0,0,-dz/2,dx,dy,dz,'proxy',.001);o=m.make('COL_'+n,COL);o.location=(x,y,z);o.rotation_euler[2]=rot;o['collision_type']=kind
 collision.append(dict(name=o.name,kind=kind,blender_center=[x,y,z],blender_size_xyz=[dx,dy,dz],gltf_center=[x,z,-y],gltf_size_xyz=[dx,dz,dy],rotation_about_y=rot))
for n,x,y,z,dx,dy in slabs:proxy(n,x,y,z-.18,dx,dy,.36,'walkable')
for i in range(8):proxy('Stair'+str(i+1),9.8,1.45+(-1.925+i*.55)*1.08,3.97+.25*(i+1)-.20,3.05,.594,.4,'walkable')
for j,y in enumerate([-15.8,-12.7,-9.6,-6.5,-3.4]):proxy('RightParapet'+str(j),7.65,y,4.488,.48,2.94,.816,'barrier')
for j,y in enumerate([5.2,8.35,11.5]):proxy('UpperParapet'+str(j),7.56,y,6.478,.48,2.94,.816,'barrier')
for j in range(4):proxy('StairParapet'+str(j),8.12,-.46+j,4.38+.49*j,.39,.95,.6,'barrier')
proxy('CliffWallNear',12.02,-7.2,6,.4,18,5,'barrier');proxy('CliffWallUpper',12.17,8.55,7.95,.4,10,4,'barrier')
proxy('CanalRecoveryRegion',center(1),1,.1,15,42,.2,'reset_volume');proxy('BridgeDeck',center(29),29,1.3+4.37*.85-.14,15.6,2.82,.28,'walkable',-.08)
def tris(o):o.data.calc_loop_triangles();return len(o.data.loop_triangles)
def export(col,n):
 bpy.ops.object.select_all(action='DESELECT')
 for o in col.objects:o.hide_set(False);o.hide_viewport=False;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(col.objects),None)
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,n),export_format='GLB',use_selection=True,export_extras=True,export_apply=False,export_yup=True,export_animations=False)
 bpy.ops.object.select_all(action='DESELECT')
for i,o in enumerate(P.values()):o.location=((i%4)*12,(i//4)*12,0)
bpy.context.view_layer.update()
export(KIT,'m02_sunstone_modular_kit.glb');export(GEO,'m02_sunstone_scene.glb');export(COL,'m02_sunstone_collisions.glb')
manifest=dict(name='M02 Sunstone canyon',status='Original asset prototype, not playable',generator='generate_sunstone.py',scale='metres. Blender Z up, glTF Y up, (x,y,z)->(x,z,-y)',reference='M02_0 hero canyon walkway and M02_1–3 visual references; original geometry',assets=[dict(id=n,mesh=o.data.name,description=o['description'],collision_hint=o['collision_hint'],dimensions_xyz_m=[round(v,3) for v in o.dimensions],triangles=tris(o)) for n,o in P.items()],scene=dict(objects=len(GEO.objects),triangles=sum(tris(o) for o in GEO.objects),walkable_proxies=sum(x['kind']=='walkable' for x in collision)),collision=dict(objects=len(collision),triangles=sum(tris(o) for o in COL.objects),proxies=collision),spawn_gltf=[9.65,4.12,13.9],upper_path_target_gltf=[9.9,6.11,-9.5],glider_target_gltf=[-5.25,5.16,-.5],notes=['Kit asset nodes are arranged in a grid; reset transform after extracting named mesh.','Beauty GLB excludes kit, collision proxies, lights, camera and scale-only figures.','Collision GLB is separate debug proxy export, do not render in-game.','Proxies cover authored path and stairs; further world collision required before opening extra zones.','Left glider ledge is a route target, not a claimed traversable finished mission.','No external texture/mesh dependencies.'])
with open(os.path.join(ROOT,'m02_asset_manifest.json'),'w',encoding='utf8') as f:json.dump(manifest,f,indent=2,ensure_ascii=False)
# Stage render.
for c in [KIT,COL]:
 c.hide_render=True
 for o in c.objects:o.hide_set(True)
world=bpy.data.worlds.new('Sunstone pale sky');world.use_nodes=True;sc.world=world
nt=world.node_tree;bg=nt.nodes.get('Background');bg.inputs['Color'].default_value=(*lin('A7CAD8'),1);bg.inputs['Strength'].default_value=.90
lp=nt.nodes.new('ShaderNodeLightPath');mix=nt.nodes.new('ShaderNodeMixShader');sky=nt.nodes.new('ShaderNodeBackground');sky.inputs['Color'].default_value=(*lin('D4E1DC'),1);sky.inputs['Strength'].default_value=1;nt.links.new(lp.outputs['Is Camera Ray'],mix.inputs[0]);nt.links.new(bg.outputs[0],mix.inputs[1]);nt.links.new(sky.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],nt.nodes.get('World Output').inputs['Surface'])
def aim(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
sd=bpy.data.lights.new('Warm Sun','SUN');sd.energy=2.8;sd.color=lin('FFDBB6');sd.angle=math.radians(11);o=bpy.data.objects.new(sd.name,sd);L.objects.link(o);o.location=(-3,-18,35);aim(o,(8,6,0))
fd=bpy.data.lights.new('Sky Fill','AREA');fd.energy=1550;fd.size=24;fd.color=lin('D8E8EF');o=bpy.data.objects.new(fd.name,fd);L.objects.link(o);o.location=(0,-7,18);aim(o,(6,4,3))
# Rear atmosphere render-only; separate from mobile game geometry.
fogmat=bpy.data.materials.new('Render Only Rear Haze');fogmat.use_nodes=True;nt=fogmat.node_tree;nt.nodes.clear();vv=nt.nodes.new('ShaderNodeVolumePrincipled');vv.inputs['Density'].default_value=.003;vv.inputs['Color'].default_value=(*lin('E6D0BD'),1);nt.links.new(vv.outputs['Volume'],nt.nodes.new('ShaderNodeOutputMaterial').inputs['Volume'])
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,91,17));fog=bpy.context.object;fog.name='RENDER_ONLY_RearHaze';fog.scale=(39,45,28)
for c in list(fog.users_collection):c.objects.unlink(fog)
L.objects.link(fog);fog.data.materials.append(fogmat)
cd=bpy.data.cameras.new('M02 matched hero camera');cd.lens=30;cd.sensor_width=36;o=bpy.data.objects.new(cd.name,cd);L.objects.link(o);o.location=(10.1,-16,8.85);aim(o,(.6,28,4.7));sc.camera=o
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=40;sc.cycles.use_denoising=False;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=2
sc.render.resolution_x=1280;sc.render.resolution_y=720;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.join(ROOT,'m02_matched_angle.png');sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.1
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'m02_sunstone.blend'))
bpy.ops.render.render(write_still=True)
print('SUNSTONE_DONE',json.dumps(dict(kit=len(P),scene_tris=manifest['scene']['triangles'],collision=len(collision))))

