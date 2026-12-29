"""Shattered Orbit original environment kit, ENV.SHATTERED_RING v001.
Blender 4.3.2, meter scale, Z-up authoring / glTF Y-up. Deterministic.
No third party meshes or textures; references are visual inspiration only.
"""
import bpy, math, random, json, os, bmesh, argparse
from mathutils import Vector
from math import sin,cos,pi
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene
sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
def coll(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
KIT=coll('Orbital_ModularKit'); GEO=coll('Orbital_BeautyScene'); COL=coll('Orbital_CollisionProxies'); RENDER=coll('RenderOnlyAtmosphere')
def lin(h):
 return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (0,2,4)])
M={}
def mat(n,h,rough=.83,metal=0,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*lin(h),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*lin(h),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*lin(h),1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for n,h in {'dust':'947C65','buff':'BDA27C','rock':'716B65','slate':'505968','darkrock':'343B4D','strata':'7F7162','shadow':'333D4B','bronze':'806546','copper':'A78055','darkbronze':'59493D','rust':'795344','edge':'B39A73','steel':'596778','iron':'394856','darksteel':'263644','track':'555966','trackedge':'7A6958','panel':'788A91','seam':'292D39','glass':'537881','proxy':'CF5C55','planet':'25374F','planetband':'38495C','planetlight':'435869'}.items():mat(n,h,metal=.25 if n in ('bronze','copper','steel','iron','darksteel','track','trackedge','panel') else 0)
mat('relaylight','87BCB4',.5,.1,.55);mat('amber','D6AA65',.64,.15,.45);mat('stars','A0B5C6',.8,0,.65)
for q in ('planet','planetband','planetlight'):
 p=M[q].node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=p.inputs['Base Color'].default_value;p.inputs['Emission Strength'].default_value=.15
class Mesh:
 def __init__(self):self.v=[];self.f=[];self.m=[]
 def addv(self,vs):i=len(self.v);self.v+=list(vs);return i
 def face(self,ids,m):self.f.append(tuple(ids));self.m.append(m)
 def poly(self,vs,m):q=self.addv(vs);self.face([q+i for i in range(len(vs))],m)
 def prism(self,pts,z0,z1,top,side,bottom=None):
  n=len(pts);q=self.addv([(x,y,z) for z in (z0,z1) for x,y in pts])
  self.face([q+i for i in reversed(range(n))],bottom or (side if isinstance(side,str) else side[0]));self.face([q+n+i for i in range(n)],top)
  for i in range(n):self.face([q+i,q+(i+1)%n,q+(i+1)%n+n,q+i+n],side if isinstance(side,str) else side[i%len(side)])
 def box(self,x,y,z,dx,dy,dz,m,bevel=.045,rot=0,top=None):
  a,b=dx/2,dy/2;q=min(bevel,a*.35,b*.35)
  ps=[(-a+q,-b),(a-q,-b),(a,-b+q),(a,b-q),(a-q,b),(-a+q,b),(-a,b-q),(-a,-b+q)]
  self.prism([(x+u*cos(rot)-v*sin(rot),y+u*sin(rot)+v*cos(rot)) for u,v in ps],z,z+dz,top or m,m)
 def cyl(self,a,b,r1,r2,m,n=10,top=None):
  a,b=Vector(a),Vector(b);u=(b-a).normalized();t=u.cross(Vector((0,0,1)))
  if t.length<1e-3:t=u.cross(Vector((0,1,0)))
  t.normalize();v=u.cross(t).normalized();q=self.addv([tuple(c+r*(cos(i*2*pi/n)*t+sin(i*2*pi/n)*v)) for c,r in ((a,r1),(b,r2)) for i in range(n)])
  self.face([q+i for i in reversed(range(n))],m);self.face([q+n+i for i in range(n)],top or m)
  for i in range(n):self.face([q+i,q+(i+1)%n,q+(i+1)%n+n,q+i+n],m if isinstance(m,str) else m[i%len(m)])
 def beam(self,a,b,r,m,n=6):self.cyl(a,b,r,r,m,n)
 def rock(self,dx,dy,dz,seed,flat=True):
  r=random.Random(seed);N=10;aa=[2*pi*i/N+r.uniform(-.09,.09) for i in range(N)]
  rs=[r.uniform(.92,1.06) for _ in aa];layers=[(-dz,.36),(-dz*.62,.70),(-dz*.21,1.03),(0,1.0)];q=self.addv([(cos(a)*dx*.5*rr*scale + dx*(j-3)*.015,sin(a)*dy*.5*rr*scale,z+(r.uniform(-.17,.12) if j!=3 or not flat else 0)) for j,(z,scale) in enumerate(layers) for a,rr in zip(aa,rs)])
  self.face([q+i for i in reversed(range(N))],'darkrock');self.face([q+3*N+i for i in range(N)],r.choice(['buff','dust','rock']) if not flat else 'buff')
  for j in range(3):
   for i in range(N):
    k=[q+j*N+i,q+j*N+(i+1)%N,q+(j+1)*N+(i+1)%N,q+(j+1)*N+i]
    opts=['shadow','darkrock','slate'] if j==0 else ['rock','dust','strata','slate']
    self.face(k[:3],r.choice(opts));self.face([k[0],k[2],k[3]],r.choice(opts))
  # restrained embedded small stratum veins on upper flanks; not surface obstructions
  for i in range(4):
   a=r.randrange(N);j=2;v1=Vector(self.v[q+j*N+a]);v2=Vector(self.v[q+j*N+(a+1)%N]);p=(v1+v2)*.5;p.z+=.13
   self.beam(v1+Vector((0,0,.1)),p,.045,'copper',4)
 def wedge(self,r0,r1,a0,a1,dep,z=0,m='bronze',face='edge',plane='xz'):
  pts=[(r0*cos(a0),r0*sin(a0)),(r1*cos(a0),r1*sin(a0)),(r1*cos(a1),r1*sin(a1)),(r0*cos(a1),r0*sin(a1))]
  if plane=='xy':self.prism(pts,z-dep/2,z+dep/2,face,m);return
  q=self.addv([(x,y,h+z) for y in (-dep/2,dep/2) for x,h in pts])
  self.face([q+i for i in (3,2,1,0)],face);self.face([q+i for i in (4,5,6,7)],face)
  for i in range(4):self.face([q+i,q+(i+1)%4,q+(i+1)%4+4,q+i+4],m)
 def ring(self,r0,r1,dep,z,start,end,segments,seed=12,plane='xz',mt=None):
  rng=random.Random(seed);gap=.015
  for i in range(segments):
   a=start+(end-start)*i/segments+gap;b=start+(end-start)*(i+1)/segments-gap
   self.wedge(r0,r1,a,b,dep,z,mt or rng.choice(['bronze','darkbronze','slate']),rng.choice(['edge','copper','dust']),plane)
   self.wedge(r0+.17,r0+.36,a+.019,b-.019,dep+.12,z,'darkbronze','bronze',plane)
   if i%3==0:self.wedge(r0-.08,r1+.13,a+.015,min(b,a+.05),dep+.26,z,'steel','darksteel',plane)
   if i%4==1:self.wedge(r0+.03,r0+.12,a+.025,b-.025,dep+.05,z,'glass','relaylight',plane)
 def make(self,name,col):
  d=bpy.data.meshes.new(name+'_Mesh');d.from_pydata(self.v,[],self.f);d.update()
  o=bpy.data.objects.new(name,d);col.objects.link(o);mm=list(dict.fromkeys(self.m))
  for n in mm:d.materials.append(M[n])
  ix={n:i for i,n in enumerate(mm)}
  for p,n in zip(d.polygons,self.m):p.material_index=ix[n];p.use_smooth=False
  bm=bmesh.new();bm.from_mesh(d);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(d);bm.free();d.update()
  return o
P={};INFO={}
def asset(node,m,category,key,desc,collision='dressing',origin='local base centre'):
 o=m.make(node,KIT);ID='ENV.SHATTERED_RING.'+category+'.'+key+'@v001';o['asset_id']=ID;o['description']=desc;o['collision_hint']=collision
 P[node]=o;INFO[node]={'id':ID,'node':node,'version':'v001','description':desc,'collision':collision,'origin':origin};return o
rng=random.Random(170313)
# Terrain with exact planar tops and irregular faceted undersides.
for node,key,dim,seed in [('P_OrbitalLedge_A','LEDGE_A',(7.4,7.5,3.4),103),('P_OrbitalLedge_B','LEDGE_B',(8.8,6.6,4.5),311),('P_OrbitalLedge_C','LEDGE_C',(10.6,9.4,4.6),515)]:
 m=Mesh();m.rock(*dim,seed);asset(node,m,'TERRAIN',key,'Broad asteroid landing ledge, exact planar upper surface and faceted strata', 'walkable central top','local centre of flat landing top')
m=Mesh();m.rock(3.2,2.2,1.9,733,False);asset('P_FloatingRock',m,'TERRAIN','ROCK_SMALL','Detached faceted rubble fragment','dressing','local top centre')
m=Mesh();m.rock(5.1,3.1,3.5,913,False);asset('P_FloatingRock_B',m,'TERRAIN','ROCK_LARGE','Large irregular suspended asteroid chunk','dressing','local top centre')
# Bridge spans local X, top at z=0. Clear width 3m, guarded edges outside proxy.
m=Mesh();m.box(0,0,-.28,8.2,3.55,.28,'iron',.07,top='track')
for i in range(10):
 x=-3.69+i*.82;m.box(x,0,-.40,.73,3.62,.12,'darksteel',.035)
 for sy in (-1,1):
  m.box(x,sy*1.74,-.03,.77,.08,.03,'amber' if i%3==1 else 'trackedge',.005)
  if i%2==0:
   m.box(x,sy*1.76,0,.13,.13,.86,'bronze',.02)
for s in (-1,1):
 m.box(0,s*1.76,.75,8.05,.12,.12,'darkbronze',.02);m.box(0,s*1.41,-.5,8.12,.24,.16,'bronze',.03)
for i in range(4):
 x=-3.2+i*2.1;m.beam((x,-1.4,-.47),(x+1.7,1.4,-.47),.1,'steel',4);m.beam((x,-1.4,-.47),(x+1.7,-1.4,-1.2),.1,'darksteel',4)
asset('P_OrbitalBridge',m,'ARCH','BRIDGE','Modular 8.2 m service bridge, safety rails and visible bracing','walkable deck and rail barriers','centre of deck top; local X span')
# Anchor plinth and tower, beacon elevated but physical. No fake functional VFX.
m=Mesh();m.cyl((0,0,0),(0,0,.22),1.1,1.08,'darkrock',10,top='dust');m.cyl((0,0,.22),(0,0,.43),.85,.7,'bronze',10,top='edge');m.cyl((0,0,.43),(0,0,.95),.42,.34,'darksteel',8,top='copper')
for i in range(4):
 a=i*pi/2;m.box(.76*cos(a),.76*sin(a),.11,.22,.14,.15,'copper',.02,rot=a)
 asset_dummy=0
asset('P_RelayAnchor',m,'RELAY','ANCHOR','Low bronze relay anchor socket and stone base','static')
m=Mesh();m.cyl((0,0,0),(0,0,.35),.82,.71,'darkbronze',10,top='edge')
m.cyl((0,0,.35),(0,0,1.3),.54,.44,'bronze',8);m.cyl((0,0,1.3),(0,0,3.2),.44,.39,'copper',8)
for z in (.51,1.15,2.06,2.83):m.cyl((0,0,z),(0,0,z+.12),.47,.47,'darksteel',10)
for k in range(4):
 a=k*pi/2
 m.beam((.37*cos(a),.37*sin(a),.62),(.49*cos(a),.49*sin(a),3.04),.052,'darkbronze',4)
m.cyl((0,0,3.15),(0,0,3.5),.5,.32,'bronze',8);m.cyl((0,0,3.5),(0,0,3.74),.26,.26,'relaylight',8);m.cyl((0,0,3.74),(0,0,3.92),.29,.21,'copper',8)
asset('P_RelayBeacon',m,'RELAY','BEACON','Tall patinated bronze relay column with restrained teal signal slit','static')
m=Mesh();m.cyl((0,0,0),(0,0,.10),.46,.44,'darksteel',8);m.cyl((0,0,.10),(0,0,.22),.32,.29,'bronze',8);m.cyl((0,0,.22),(0,0,.29),.24,.24,'relaylight',8)
asset('P_PathMarker',m,'PROP','PATH_MARKER','Low directional landing marker, teal lens','dressing')
# Broken ring fragments: 58 degree and 80 degree sections, XZ, center pivot.
m=Mesh();m.ring(4.2,5.7,1.24,0,math.radians(-43),math.radians(43),7,14)
asset('P_RingFragment_A',m,'MECHANISM','RING_FRAGMENT_A','Broken bronze/stone curved ring section, 86 degrees','dressing','ring centre pivot')
m=Mesh();m.ring(5.1,6.55,1.42,0,math.radians(15),math.radians(77),6,77)
for i in range(4):
 a=math.radians(19+i*16);m.beam((6.5*cos(a),-.72,6.5*sin(a)),(7.15*cos(a),-.40,7.15*sin(a)),.075,'steel',4)
asset('P_RingFragment_B',m,'MECHANISM','RING_FRAGMENT_B','Distorted fractured ring section with exposed ribs','dressing','ring centre pivot')
# Truss/hull debris actual rectangular structure.
m=Mesh()
for sy in (-1,1):
 for sz in (-1,1):m.beam((-3,sy*.7,sz*.55),(3,sy*.7,sz*.55),.11,'steel',4)
for i in range(5):
 x=-3+i*1.5
 for sy in (-1,1):
  m.beam((x,sy*.7,-.55),(x,sy*.7,.55),.085,'iron',4)
  if i<4:m.beam((x,sy*.7,-.55),(x+1.5,sy*.7,.55),.08,'bronze',4)
 m.beam((x,-.7,-.55),(x,.7,-.55),.085,'darksteel',4);m.beam((x,-.7,.55),(x,.7,.55),.085,'iron',4)
asset('P_RingTruss',m,'ARCH','RING_TRUSS','Open broken orbital truss and structural bracing','dressing','centre pivot')
m=Mesh();m.box(0,0,-.2,3.1,2.15,.24,'darksteel',.17,top='iron')
for i in range(3):m.box(-1+i,0,.04,.89,1.9,.09,'bronze',.03,top='panel')
m.box(.0,-.92,-.18,3.0,.13,.24,'rust',.035)
asset('P_HullDebris',m,'PROP','HULL_DEBRIS','Scuffed hull plate with copper ribs and steel edges','dressing','centre pivot')
m=Mesh()
for j in range(3):
 a=j*2*pi/3;h=1.9+(j*.48);x=.45*cos(a);y=.45*sin(a);q=m.addv([(x-.25,y-.16,0),(x+.25,y-.19,.05),(x+.21,y+.27,.05),(x-.2,y+.25,.0),(x+.42*cos(a),y+.4*sin(a),h)])
 for k in range(4):m.face([q+k,q+(k+1)%4,q+4],['slate','panel','darkrock','glass'][k]);m.face([q+3,q+2,q+1,q],'darkrock')
asset('P_MirrorShard',m,'PROP','MIRROR_SHARD','Angular mineral/metal mirror shards, non-emissive','dressing')
# Track modules. Straight local X and curved sector local XY. Wide lanes & edge cues.
m=Mesh();m.box(0,0,-.32,8,5.7,.32,'darksteel',.08,top='track')
for sy in (-1,1):
 m.box(0,sy*2.6,0,8,.14,.18,'trackedge',.025)
 for i in range(4):m.box(-3+i*2,sy*2.39,.005,1.05,.11,.027,'amber',.01)
 m.box(0,sy*2.82,-.52,8,.2,.2,'bronze',.03)
for i in (-1,1):m.box(i*2,0,.004,.64,.065,.015,'edge',.008)
asset('P_OrbitalTrackStraight',m,'TRACK','STRAIGHT','8m racing/transfer track foundation with two lane boundaries','walkable deck','centre deck top, local X span')
m=Mesh()
for i in range(8):
 a=math.radians(i*45/8);b=math.radians((i+1)*45/8)
 m.wedge(9.15,14.85,a,b,.32,-.16,'darksteel','track','xy')
 for r in (9.25,14.75):m.wedge(r,r+.12,a+.006,b-.006,.18,.09,'bronze','trackedge','xy')
 if i%2==0:
  for r in (9.6,14.33):m.wedge(r,r+.14,a+.017,b-.025,.022,.011,'amber','amber','xy')
asset('P_OrbitalTrackCurve',m,'TRACK','CURVE_45','45 degree local XY track curve, mean radius 12m, 5.7m width','deck sector','curve centre pivot; deck top z=0')
m=Mesh()
for sx in (-1,1):
 m.box(sx*2.5,0,0,.52,.68,.22,'darkbronze',.03);m.box(sx*2.5,0,-4.5,.38,.52,4.5,'steel',.03)
 m.beam((sx*2.5,0,-4.1),(0,0,-.3),.21,'iron',4)
m.box(0,0,-.38,5.8,.64,.38,'bronze',.05);m.box(0,0,-4.55,2.2,1.1,.36,'darkrock',.09)
asset('P_TrackSupport',m,'TRACK','SUPPORT','Y-shaped reinforced five-meter orbital road support','static','centre at support top')
# Wayfinder ring: grounded ancient ring split at apex and side seams, geometric panel inlays.
m=Mesh();m.ring(4.24,5.62,1.22,5.7,math.radians(-35),math.radians(73),8,78)
m.ring(4.24,5.62,1.22,5.7,math.radians(106),math.radians(215),8,89)
# Ring side braces separate stone feet; central floor kept clear.
for s in (-1,1):
 m.box(s*4.63,0,-.12,2.75,2.95,1.07,'darkrock',.17,top='dust')
 m.box(s*4.64,0,.91,2.05,1.8,.31,'bronze',.08,top='edge')
 m.box(s*4.52,0,1.22,1.34,1.28,1.85,'darkbronze',.10,top='copper')
 m.box(s*4.40,0,2.67,1.18,1.35,.55,'bronze',.09,top='edge')
 m.beam((s*5.12,-.60,1.33),(s*4.55,-.64,2.82),.10,'steel',4)
 for z in (1.35,2.5,3.65):
  x=s*(4.58+(.16 if z>2 else 0))
  m.box(x,-.72,z,.45,.10,.61,'darkbronze',.02,top='copper')
asset('P_WayfinderGate',m,'MECHANISM','WAYFINDER_GATE','Ancient split bronze and stone Wayfinder Gate, 8.48m diameter clear portal','static side/foot proxies; opening clear','base centre, upright XZ')
m=Mesh();m.box(0,0,-.5,6.8,3.3,.5,'darkrock',.15,top='dust')
for j in range(5):m.box(-2.6+j*1.3,0,-.025,1.18,3.0,.025,'buff',.035)
asset('P_GateThreshold',m,'ARCH','GATE_THRESHOLD','Stone portal threshold with planar central walking surface','walkable deck','centre deck top')
m=Mesh();m.box(0,0,-.22,1.6,1.6,.22,'darksteel',.1,top='bronze')
m.cyl((0,0,0),(0,0,.9),.54,.48,'darkbronze',8,top='edge');m.cyl((0,0,.9),(0,0,1.10),.52,.42,'glass',8,top='relaylight')
asset('P_RelayTerminal',m,'RELAY','TERMINAL','Compact interaction console with physical socket and teal lens','static; interaction separately')
# Assembly with shared mesh instances
instances=[]
def inst(node,name,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
 o=P[node].copy();o.data=P[node].data;GEO.objects.link(o);o.name=name;o.location=loc;o.rotation_euler=rot;o.scale=scale
 instances.append(o);return o
proxy_records=[]
def proxy(name,center,dims,rot=0,walkable=False):
 x,y,z=center;dx,dy,dz=dims;m=Mesh();m.box(0,0,-dz/2,dx,dy,dz,'proxy',0.001)
 o=m.make('COL_'+name,COL);o.location=center;o.rotation_euler.z=rot;o['walkable']=walkable
 proxy_records.append({'name':o.name,'center_xyz_m':list(center),'dimension_xyz_m':list(dims),'rotation_z_rad':rot,'walkable':walkable});return o
# Safe continuous traversal showcase: 4 equal-height platforms with bridge overlap, no characters.
path=[(0,-14),(1,-2),(-1.7,10.2),(0.2,22.5)]
ledges=['P_OrbitalLedge_A','P_OrbitalLedge_B','P_OrbitalLedge_A','P_OrbitalLedge_C']
for i,((x,y),node) in enumerate(zip(path,ledges)):
 inst(node,f'Playable_Ledge_{i:02}',(x,y,0))
 # Central 4.6m x 4.6m rectangle lies within decagon top.
 dim=(5.0,5.0,.45) if i==3 else (4.4,4.6,.45)
 proxy(f'Ledge_{i:02}',(x,y,-.225),dim,walkable=True)
 for j,s in enumerate((-1,1)):
  inst('P_PathMarker',f'Waypoint_{i}_{j}',(x+s*1.92,y+.8,.0),scale=(.8,.8,.8))
 if i in (1,2):
  s=-1 if i==1 else 1
  inst('P_RelayAnchor',f'Anchor_{i}',(x+s*2.55,y-.9,0),scale=(.72,.72,.72))
  inst('P_RelayBeacon',f'Beacon_{i}',(x+s*2.55,y-.9,.68),scale=(.84,.84,.84))
  proxy(f'Beacon_{i}',(x+s*2.55,y-.9,1.45),(1.18,1.18,2.90))
for i,(a,b) in enumerate(zip(path,path[1:])):
 a,b=Vector(a),Vector(b);delta=b-a;L=delta.length;ang=math.atan2(delta.y,delta.x);c=(a+b)/2
 # Exact deck bridge from within central ledge footprint to next; spans centre distance minus 3.45m
 length=L-3.45
 inst('P_OrbitalBridge',f'Traverse_Bridge_{i}',(*c,.018),rot=(0,0,ang),scale=(length/8.2,1,1))
 proxy(f'Bridge_{i}',(*c,-.122),(length,3.34,.28),ang,True)
 # Side rails physical proxy, located parallel to visual guards.
 side=Vector((-sin(ang),cos(ang)))
 for s in (-1,1):
  cc=c+side*s*1.76;proxy(f'Rail_{i}_{s}',(*cc,.458),(length,.15,.88),ang)
# Wayfinder gate on terminal platform, adjacent feet beyond safe central corridor.
gx,gy=path[-1]
inst('P_GateThreshold','Wayfinder_Threshold',(gx,gy+2.5,.012))
proxy('Gate_Threshold',(gx,gy+2.5,-.238),(6.6,3.15,.5),walkable=True)
inst('P_WayfinderGate','Wayfinder_Main',(gx,gy+2.8,0))
for s in (-1,1):
 proxy(f'Wayfinder_Foot_{s}',(gx+s*4.63,gy+2.8,.53),(2.75,2.95,1.3))
 proxy(f'Wayfinder_Upright_{s}',(gx+s*4.51,gy+2.8,2.22),(1.42,1.42,2.0))
inst('P_RelayTerminal','Wayfinder_Terminal',(gx-2.4,gy+.5,0),scale=(.68,.68,.68))
proxy('Wayfinder_Terminal',(gx-2.4,gy+.5,.37),(1.1,1.1,.74))
# Massive broken orbital infrastructure suspended beyond path in broad arc.
for i,a in enumerate([13,73,143,215,283]):
 rot=(.04,math.radians(a),.10)
 inst('P_RingFragment_A' if i%2==0 else 'P_RingFragment_B',f'AncientRing_{i}',(0,37,10),rot,(2.9,2.9,2.9))
for i,(loc,rot,s) in enumerate([((-10,-8,5),(.35,.35,.42),1.8),((10,4,4),(.65,.2,1.01),1.55),((-11,15,-1),(.3,.6,.82),1.4),((15,25,7),(-.5,.38,.9),1.5)]):
 inst('P_RingTruss',f'StructuralTruss_{i}',loc,rot,(s,s,s))
# Remote track sample, deliberately separated from walkable path; visual road surfaces inspectable.
tc=(18,11,-3)
for i in range(6):
 inst('P_OrbitalTrackCurve',f'OrbitalTrack_{i}',tc,(0,0,i*pi/4),(.8,.8,.8))
 a=i*pi/4+pi/8;x=tc[0]+9.6*cos(a);y=tc[1]+9.6*sin(a)
 inst('P_TrackSupport',f'TrackSupport_{i}',(x,y,tc[2]-.25),(0,0,a+pi/2),(.8,.8,.8))
# Side showcase ledges remote in space, non-traversal scenery.
for i,(x,y,z,s) in enumerate([(-10,3,-2,1.1),(10,-8,-4,.78),(-12,21,1,1.4),(9,27,-2,.85),(-18,-2,3,1.35)]):
 inst('P_OrbitalLedge_B',f'DistantLanding_{i}',(x,y,z),(0,.15*(i%2),i*.85),(s,s,s))
for i,(x,y,z) in enumerate([(-13,5,-1),(9,29,0),(-18,-1,3)]):
 inst('P_RelayBeacon',f'OrbitalRelay_{i}',(x,y,z+.4),rot=(.03,-.09,i),scale=(1.8,1.8,2.0))
# Debris clouds: do not place within traversable corridor or foreground blocking route.
for i in range(77):
 y=rng.uniform(-14,43);x=rng.choice((-1,1))*rng.uniform(6.8,24);z=rng.uniform(-7,14)
 if i<15:z-=5
 node=rng.choice(['P_FloatingRock','P_FloatingRock_B','P_HullDebris','P_MirrorShard','P_FloatingRock'])
 s=rng.uniform(.22,1.0)
 inst(node,f'Debris_{i:03}',(x,y,z),tuple(rng.uniform(-pi,pi) for _ in range(3)),(s,s,s))
# Render-only original atmosphere: stars physically small; planet faceted proxy outside scene GLB.
world=bpy.data.worlds.new('NearSpace_Indigo');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*lin('1D233E'),1);world.node_tree.nodes['Background'].inputs[1].default_value=.48;sc.world=world
def render_sphere(name,loc,r):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=r,location=loc);o=bpy.context.object;o.name=name
 for old in list(o.users_collection):old.objects.unlink(o)
 RENDER.objects.link(o);o.data.materials.append(M['planet']);o.data.materials.append(M['planetband']);o.data.materials.append(M['planetlight'])
 for p in o.data.polygons:
  z=p.center.z/r;p.material_index=2 if .12<z<.35 else 1 if -.65<z<-.38 or .55<z<.75 else 0;p.use_smooth=True
 return o
planet=render_sphere('Backdrop_Planet_RenderOnly',(-55,81,25),26)
# Star field: point-like small diamonds, actual triangle geometry only in preview.
stars=Mesh()
for i in range(280):
 x=rng.uniform(-160,160);z=rng.uniform(-50,110);y=130+rng.uniform(-.1,1)
 s=rng.uniform(.035,.095) if i%15 else rng.uniform(.12,.2)
 stars.poly([(x-s,y,z),(x,y,z+s),(x+s,y,z),(x,y,z-s)],'stars')
stars.make('Starfield_RenderOnly',RENDER)
# lighting/camera
def point(name,typ,energy,color,loc,target,size=5):
 d=bpy.data.lights.new(name,typ);o=bpy.data.objects.new(name,d);RENDER.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.energy=energy;d.color=color
 if typ=='AREA':d.shape='DISK';d.size=size
 if typ=='SUN':d.angle=.12
 return o
point('Warm_Key','SUN',2.1,(1.0,.79,.61),(-12,-9,24),(0,8,0))
point('Soft_Blue_Fill','SUN',.75,(.56,.72,1.0),(30,-20,8),(0,8,0))
point('Cool_Rim','SUN',1.10,(.55,.78,1.0),(-10,64,15),(0,5,0))
point('Gate_Soft_Key','AREA',1800,(.68,.92,.91),(-8,18,8),(0,24,2),12)
camera_data=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',camera_data);RENDER.objects.link(cam)
cam.location=(19,-37,21);target=Vector((0,8,1.8));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();camera_data.lens=34;camera_data.clip_end=280;sc.camera=cam
# pack + deterministic export.
def tris(o):
 o.data.calc_loop_triangles();return len(o.data.loop_triangles)
def export(path,objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0];bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,path),export_format='GLB',use_selection=True,export_extras=True,export_materials='EXPORT',export_animations=False,export_yup=True)
 bpy.ops.object.select_all(action='DESELECT')
# Asset dimensions are in Blender coordinate order, exact glTF axis mapping documented.
for i,(name,o) in enumerate(P.items()):
 o.location=((i%5)*20-150,(i//5)*20,0);bpy.context.view_layer.update()
 INFO[name].update({'file':'orbital_modular_kit.glb','triangles':tris(o),'dimensions_xyz_m':[round(float(v),3) for v in o.dimensions],'coordinate':'Blender Z-up authoring; glTF +Y up; meters','source':'Original procedural geometry; Shattered Orbit M11/M13/M16/M18 and S01 visual alignment','status':'exported; gameplay integration pending'})
export('orbital_modular_kit.glb',list(P.values()));export('orbital_sample_scene.glb',list(GEO.objects));export('orbital_collision_proxies.glb',list(COL.objects))
# Render-zone meshes reduce glTF primitive overhead while preserving the named modular kit.
BATCH=coll('ExportOnly_StaticZoneBatches');groups={}
for o in instances:
 zone='track' if o.name.startswith('OrbitalTrack_') or o.name.startswith('TrackSupport_') else ('foreground' if o.location.y<0 else 'middle' if o.location.y<16 else 'far')
 groups.setdefault(zone,[]).append(o)
zone_batch=[]
for zone,objects in groups.items():
 verts=[];faces=[];mats=[]
 for o in objects:
  q=len(verts);verts.extend([tuple(o.matrix_world@v.co) for v in o.data.vertices])
  for f in o.data.polygons:faces.append(tuple(q+i for i in f.vertices));mats.append(o.data.materials[f.material_index].name)
 mesh=Mesh();mesh.v=verts;mesh.f=faces;mesh.m=mats;ob=mesh.make('Batch_'+zone,BATCH);ob['zone']=zone;ob['source_instance_count']=len(objects);zone_batch.append(ob)
export('orbital_sample_batched.glb',zone_batch)
for o in BATCH.objects:o.hide_set(True);o.hide_render=True

# GLTF extras identify proxies; collisions intentionally separate and invisible at runtime.
for o in KIT.objects:o.hide_set(True);o.hide_render=True
for o in COL.objects:o.hide_set(True);o.hide_render=True
bpy.context.view_layer.update()
manifest={'schema':1,'pack':'ENV.SHATTERED_RING@v001','scope_missions':['M03','M11','M13','M16','M18'],'coordinate':'Blender X/Y ground, Z up, glTF +Y up; unit meter; Blender (x,y,z) maps to glTF(x,z,-y).','assets':list(INFO.values()),'files':{'kit':'orbital_modular_kit.glb','scene':'orbital_sample_scene.glb','batched_scene':'orbital_sample_batched.glb','collision':'orbital_collision_proxies.glb'},'source_references':['M11_0.jpg','M11_MASSWRIGHT_0.jpg','M13_0.jpg','M16_0.jpg','M18_0.jpg','S01_5.jpg','S01_6.jpg','S01_9.jpg'],'scene':{'batch_zones':len(zone_batch),'mesh_instances':len(instances),'vertices':sum(len(o.data.vertices) for o in instances),'triangles':sum(tris(o) for o in instances),'proxy_count':len(proxy_records),'proxies':proxy_records,'route_centres_xyz_m':[[x,y,0] for x,y in path]+[[gx,gy+2.8,.012]],'route':'continuous four central landing ledges with three bridge segments to gate threshold; distant track and rubble are separate visual scope. Deck overlap lifted 0.018m to prevent coplanar z-fighting.'},'limitations':['no playable/Android integration','no characters or vehicles','remote track and decor are geometry prototypes; no track handling','render-only planet/starfield excluded from scene GLB','collision proxies central landing/bridge path only; future mission layout may add barriers and full obstacle collision','gate ring is static; portal FX not supplied']}
json.dump(manifest,open(os.path.join(ROOT,'orbital_asset_manifest.json'),'w'),indent=2)
catalog={'schema':1,'completed_packs':['ENV.SHATTERED_RING@v001'],'future_packs':['ENV.MERIDIAN','ENV.LUMEN_CRYSTAL','ENV.VALE_WAYFINDER','ENV.SHARED'],'asset_count':len(INFO),'assets':list(INFO.values())}
os.makedirs(os.path.join(ROOT,'environment_library'),exist_ok=True);json.dump(catalog,open(os.path.join(ROOT,'environment_library','catalog.json'),'w'),indent=2)
# Collision path QA via evaluated mesh raycast for separate scene and proxies. No assumption of playable code.
from mathutils.bvhtree import BVHTree
def make_bvhs(objs):
 out=[]
 deps=bpy.context.evaluated_depsgraph_get()
 for o in objs:
  if o.type!='MESH':continue
  oe=o.evaluated_get(deps);me=oe.to_mesh();vs=[o.matrix_world@v.co for v in me.vertices];ps=[tuple(p.vertices) for p in me.polygons];out.append((o.name,BVHTree.FromPolygons(vs,ps)));oe.to_mesh_clear()
 return out
vb=make_bvhs([o for o in GEO.objects if o.name.startswith(('Playable_Ledge','Traverse_Bridge','Wayfinder_Threshold'))]);cb=make_bvhs([o for o in COL.objects if o.get('walkable')])
def hit(bvhs,x,y):
 top=None
 for name,bvh in bvhs:
  loc,nor,idx,dist=bvh.ray_cast(Vector((x,y,3)),Vector((0,0,-1)),6)
  if loc is not None and (top is None or loc.z>top[1]):top=(name,loc.z)
 return top
samples=[]
route=manifest['scene']['route_centres_xyz_m']
for ai,(a,b) in enumerate(zip(route,route[1:])):
 a,b=Vector(a),Vector(b);count=int(math.ceil((b-a).length/.33))
 for i in range(count+1):
  v=a.lerp(b,i/count)
  for shift in [0,-.55,.55]:
   tangent=b-a;tangent.z=0;tangent.normalize();s=Vector((-tangent.y,tangent.x,0));p=v+s*shift
   vh=hit(vb,p.x,p.y);ch=hit(cb,p.x,p.y);good=vh is not None and ch is not None and abs(vh[1]-ch[1])<.045
   samples.append({'xyz':[round(float(t),3) for t in p],'visual':vh,'collider':ch,'pass':good})
qa={'total':len(samples),'passed':sum(x['pass'] for x in samples),'failed':[x for x in samples if not x['pass']],'sample_spacing_m':.33,'lateral_offsets_m':[0,-.55,.55],'criteria':'walkable visual and proxy ray hits within 0.045m on full route; does not validate runtime player controller'}
json.dump(qa,open(os.path.join(ROOT,'orbital_contact_validation.json'),'w'),indent=2)
# Save editable BLEND before render. All original geometry, kit and proxies in separate collections.
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.image_settings.file_format='PNG';sc.render.resolution_x=1080;sc.render.resolution_y=700;sc.render.resolution_percentage=100
sc.render.threads_mode='FIXED';sc.render.threads=2
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.render.filepath=os.path.join(ROOT,'orbital_matched_angle.png')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'orbital_environment.blend'))
print('ASSETS',len(INFO),'SCENE',len(instances),'QA',qa['passed'],qa['total'],flush=True)
bpy.ops.render.render(write_still=True)
