"""Original Shattered Orbit Meridian modular skyway and dock kit.
Blender 4.x, metres +Z up (GLTF +Y up); no third-party meshes or paid assets.
Run: blender -b -t 4 --python-exit-code 1 -P generate_meridian.py
"""
import bpy, bmesh, math, random, json, os, struct
from mathutils import Vector
from math import sin,cos,pi
from collections import Counter
ROOT=os.path.dirname(os.path.abspath(__file__))
R=random.Random(260128)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'; sc.unit_settings.scale_length=1
def collection(name):
 c=bpy.data.collections.new(name);sc.collection.children.link(c);return c
KIT=collection('Meridian_Modular_Kit');GEO=collection('Meridian_Scene');COL=collection('Meridian_Collision');DRESS=collection('Meridian_RenderOnly')
def to_linear(h):
 return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in [int(h[i:i+2],16)/255 for i in (0,2,4)])
M={}
def mat(n,h,rough=.8,metal=0,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*to_linear(h),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*to_linear(h),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*to_linear(h),1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for n,h,r,m,e in [
 ('slate','37454C',.90,.15,0),('iron','23333C',.74,.28,0),('steel','58636A',.84,.22,0),('dust','707D80',.96,0,0),('blue','394E5E',.83,.13,0),
 ('dark','19232F',.93,.05,0),('coal','20252C',.96,.05,0),('bronze','8C704B',.72,.32,0),('copper','A57951',.73,.2,0),
 ('gold','CDA36C',.75,.13,0),('stone','736F60',.93,0,0),('ash','8D8875',.93,0,0),('earth','544D48',.94,0,0),
 ('cyan','75D6D1',.65,.03,1.2),('cyan_dim','437D81',.83,.08,.12),('amber','E7B16B',.74,.1,.9),('amber_dim','85643E',.87,.1,.08),
 ('cloth','866C53',.94,0,0),('olive','78806B',.96,0,0),('pale','C7B8A0',.86,.04,0),('proxy','DA7067',1,0,0),
 ('planet','274E65',1,0,.12),('planet_band','376E79',1,0,.21),('moon','8D8C85',1,0,.08),('star','C4D5E3',.8,0,1.2)
]:mat(n,h,r,m,e)
class Mesh:
 def __init__(self):self.v=[];self.f=[];self.m=[]
 def poly(self,pts,mt):
  q=len(self.v);self.v+=list(pts);self.f.append(tuple(range(q,q+len(pts))));self.m.append(mt)
 def face(self,idx,mt):self.f.append(tuple(idx));self.m.append(mt)
 def extrude(self,pts,z0,z1,side,top=None):
  q=len(self.v);n=len(pts);self.v += [(x,y,z) for z in (z0,z1) for x,y in pts]
  self.face([q+i for i in reversed(range(n))],side)
  self.face([q+n+i for i in range(n)],top or side)
  for i in range(n):self.face([q+i,q+(i+1)%n,q+n+(i+1)%n,q+n+i],side)
 def box(self,x,y,z,dx,dy,dz,mt,bevel=.03,rot=0,top=None):
  a,b=dx/2,dy/2;c=min(bevel,a*.45,b*.45)
  p=[(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]
  if c<.00001:p=[(-a,-b),(a,-b),(a,b),(-a,b)]
  pts=[(x+u*cos(rot)-v*sin(rot),y+u*sin(rot)+v*cos(rot)) for u,v in p]
  self.extrude(pts,z,z+dz,mt,top)
 def beam(self,a,b,r,mt,sides=6):
  a,b=Vector(a),Vector(b);u=(b-a).normalized();t=u.cross(Vector((0,0,1)))
  if t.length<.001:t=u.cross(Vector((0,1,0)))
  t.normalize();v=u.cross(t).normalized();q=len(self.v)
  self.v += [tuple(c+r*(cos(i*2*pi/sides)*t+sin(i*2*pi/sides)*v)) for c in (a,b) for i in range(sides)]
  self.face([q+i for i in reversed(range(sides))],mt);self.face([q+sides+i for i in range(sides)],mt)
  for i in range(sides):self.face([q+i,q+(i+1)%sides,q+(i+1)%sides+sides,q+i+sides],mt)
 def ring_segment(self,r1,r2,a,b,y0,y1,z0,mt,step=1):
  for j in range(step):
   a0=a+(b-a)*j/step;a1=a+(b-a)*(j+1)/step
   pts=[(r1*cos(a0),z0+r1*sin(a0)),(r2*cos(a0),z0+r2*sin(a0)),(r2*cos(a1),z0+r2*sin(a1)),(r1*cos(a1),z0+r1*sin(a1))]
   q=len(self.v);self.v += [(x,y,z) for y in (y0,y1) for x,z in pts]
   self.face([q+i for i in (3,2,1,0)],mt);self.face([q+i for i in (4,5,6,7)],mt)
   for i in range(4):self.face([q+i,q+(i+1)%4,q+(i+1)%4+4,q+i+4],mt)
 def curve_strip(self,R,r0,r1,a0,a1,z0,z1,mt,top=None,segments=6):
  for i in range(segments):
   a=a0+(a1-a0)*i/segments;b=a0+(a1-a0)*(i+1)/segments
   pts=[(R-r0*cos(a),r0*sin(a)),(R-r1*cos(a),r1*sin(a)),(R-r1*cos(b),r1*sin(b)),(R-r0*cos(b),r0*sin(b))]
   self.extrude(pts,z0,z1,mt,top)
 def frustum(self,x,y,z0,z1,r0,r1,mt,sides=8,phase=pi/8,top=None):
  q=len(self.v)
  self.v += [(x+r*cos(phase+2*pi*i/sides),y+r*sin(phase+2*pi*i/sides),z) for z,r in [(z0,r0),(z1,r1)] for i in range(sides)]
  self.face([q+i for i in reversed(range(sides))],mt)
  self.face([q+sides+i for i in range(sides)],top or mt)
  for i in range(sides):self.face([q+i,q+(i+1)%sides,q+sides+(i+1)%sides,q+sides+i],mt)
 def make(self,name,col):
  data=bpy.data.meshes.new(name+'_Mesh');data.from_pydata(self.v,[],self.f);data.update()
  o=bpy.data.objects.new(name,data);col.objects.link(o)
  names=list(dict.fromkeys(self.m))
  for n in names:data.materials.append(M[n])
  for p,n in zip(data.polygons,self.m):p.material_index=names.index(n);p.use_smooth=False
  bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(data);bm.free();data.update()
  return o
P={}; META={}
def asset(name,kind,mesh,desc,coll_hint,missions):
 o=mesh.make(name,KIT);o['asset_id']='ENV.MERIDIAN.'+kind+'@v001';o['description']=desc;o['collision_hint']=coll_hint;P[name]=o
 META[name]={'id':o['asset_id'],'version':'v001','node':name,'file':'meridian_modular_kit.glb','description':desc,'collision':coll_hint,'missions':missions,'source':'Original procedural geometry; approved Stitch environment references','status':'exported prototype; gameplay integration pending'}
 return o
# Straight and curved drive surface; collision deck TOP z=0.36 m, markings .005 above.
m=Mesh();m.box(0,0,-.62,7.2,8,.62,'iron',.12);m.box(0,0,0,7.2,8,.36,'slate',0,top='steel')
for j in range(4):
 y=-3+j*2
 for x in [-2.6,-.9,.9,2.6]:m.box(x,y,.36,1.62,1.94,.014,R.choice(['slate','steel','dust']),.02)
for s in [-1,1]:
 m.box(s*3.45,0,.36,.16,8,.015,'bronze',.015)
 m.box(s*2.83,0,.375,.065,8,.009,'cyan',0)
 m.box(s*3.14,0,.36,.23,8,.015,'dark',0)
for y in [-2.4,0,2.4]:m.box(0,y,.365,.08,1.05,.012,'amber_dim',0)
asset('P_MeridianStraightTrack','TRACK.STRAIGHT_8M',m,'Eight-metre modular two-lane deck; bronze edge, twin teal inlays and panel seams','walkable rectangle, top z=.36 m',['M01','M08','M10','M13'])
m=Mesh();RADIUS=24;HALF=pi/24
m.curve_strip(RADIUS,RADIUS-3.6,RADIUS+3.6,-HALF,HALF,-.62,0,'iron')
m.curve_strip(RADIUS,RADIUS-3.6,RADIUS+3.6,-HALF,HALF,0,.36,'slate','steel')
for s in [-1,1]:
 r=RADIUS+s*3.45
 m.curve_strip(RADIUS,r-.08,r+.08,-HALF,HALF,.36,.51,'bronze')
 r=RADIUS+s*2.83
 m.curve_strip(RADIUS,r-.035,r+.035,-HALF,HALF,.36,.384,'cyan')
for i in range(4):
 a=-HALF+2*HALF*i/4;b=-HALF+2*HALF*(i+1)/4
 for r in [RADIUS-1.85,RADIUS+1.85]:m.curve_strip(RADIUS,r-1.0,r+1.0,a+.001,b-.001,.36,.374,'slate',R.choice(['slate','steel','dust']),segments=2)
asset('P_MeridianCurvedTrack15','TRACK.CURVE_R24_A15',m,'15-degree curved two-lane track, R24 m, 7.2 m wide; endpoints tessellated exactly','walkable sector, top z=.36 m',['M08','M10','M13'])
m=Mesh();m.box(0,0,-.35,2.65,4,.35,'iron',.08);m.box(0,0,0,2.65,4,.36,'blue',0,top='steel')
for y in [-1.5,-.5,.5,1.5]:m.box(0,y,.36,2.52,.018,.022,'dark',0)
for s in [-1,1]:m.box(s*1.26,0,.36,.11,4,.10,'bronze',.015)
asset('P_MeridianCatwalk4','WALKWAY.CATWALK_4M',m,'Four-metre industrial catwalk; narrow playable rescue and archive walkway','walkable deck, top z=.36 m',['M01','M05','M10'])
m=Mesh();m.box(0,0,-.55,7.3,4.3,.55,'iron',.05);m.box(0,0,0,7.3,4.3,.36,'steel',0)
for x in [-3,-2,-1,0,1,2,3]:m.box(x,0,.36,.03,4.2,.018,'dark',0)
for s in [-1,1]:m.box(0,s*2.05,.36,7.1,.1,.015,'bronze',.015)
asset('P_MeridianServiceBridge','ARCH.SERVICE_BRIDGE',m,'Service cross bridge, level top and clear walking space','walkable deck, top z=.36 m',['M01','M05','M10'])
m=Mesh();m.box(0,0,-.82,10,8,.82,'iron',.15);m.box(0,0,0,10,8,.36,'steel',0)
for x in [-3,-1,1,3]:
 for y in [-2,2]:m.box(x,y,.36,1.86,3.86,.014,'slate',.04)
for s in [-1,1]:
 for j in range(5):m.box(s*4.68,-3.3+j*1.65,.375,.22,.86,.02,'amber',.02)
asset('P_MeridianRescuePad','WALKWAY.RESCUE_PAD',m,'Ten by eight metre passenger rescue/service deck with amber edge markers','walkable deck, top z=.36 m',['M10','M17'])
m=Mesh()
for y in [-1.82,0,1.82]:
 m.box(0,y,0,.18,.18,1.15,'iron',.025);m.box(0,y,.95,.27,.27,.13,'bronze',.025)
for z in [.32,.76,1.05]:m.beam((0,-2,z),(0,2,z),.055,'bronze',4)
asset('P_MeridianRailing4','BARRIER.RAIL_4M',m,'Segmented railing with contrasting bronze top and support posts','barrier',['M01','M05','M08','M10'])
m=Mesh()
for s in [-1,1]:
 m.box(s*4.08,0,-.12,.83,1.6,.54,'iron',.08)
 m.box(s*4.08,0,.42,.48,1.25,2.28,'slate',.06)
 m.box(s*4.07,-.69,.84,.12,.18,1.05,'amber_dim',.015)
for j in range(14):
 a=j*pi/14;b=(j+1)*pi/14
 m.ring_segment(4.0,4.55,a,b,-.53,.53,2.48,'iron')
 m.ring_segment(4.12,4.37,a+.01,b-.01,-.60,-.53,2.48,'bronze')
 if j in (1,6,7,12):m.ring_segment(4.02,4.16,a+.03,b-.03,-.62,-.59,2.48,'cyan')
asset('P_MeridianStationRib','ARCH.STATION_RIB',m,'Open gothic-industrial overhead rib; 8 m clear opening, mechanical bronze bands','static support outside deck',['M01','M08','M10'])
m=Mesh()
for s in [-1,1]:
 m.box(s*2.05,0,0,.72,1.5,3.45,'dark',.08)
 m.box(s*2.05,-.76,.4,.46,.12,2.75,'bronze',.025)
 m.box(s*2.05,-.83,1.23,.23,.10,.8,'amber',.02)
for j in range(10):
 a=j*pi/10;b=(j+1)*pi/10
 m.ring_segment(2.05,2.55,a,b,-.72,.72,3.2,'slate')
 m.ring_segment(2.15,2.37,a+.015,b-.015,-.81,-.73,3.2,'gold')
asset('P_MeridianArchiveGate','ARCH.ARCHIVE_GATE',m,'Distinct arch gate with bronze seams and amber access bands; open portal','pillar proxies; no blocking in passage',['M01','M05'])
m=Mesh()
for j in range(24):
 a=j*2*pi/24;b=(j+1)*2*pi/24
 m.ring_segment(4.7,6.25,a,b,-1.65,1.65,6.5,'iron')
 m.ring_segment(4.9,5.95,a+.025,b-.025,-1.82,-1.65,6.5,'bronze')
 m.ring_segment(5.15,5.73,a+.04,b-.04,-1.93,-1.82,6.5,'dark')
 m.ring_segment(5.27,5.57,a+.06,b-.06,-1.98,-1.94,6.5,'copper')
 m.ring_segment(4.71,4.90,a+.03,b-.03,-1.92,-1.82,6.5,'amber' if j%3==0 else 'amber_dim')
 if j%4==0:
  c=(a+b)/2;x=6.15*cos(c);z=6.5+6.15*sin(c)
  m.beam((x,-2.2,z),(x,2.2,z),.29,'steel',5)
asset('P_MeridianDockingCollar','DOCK.COLLAR',m,'Large 9.4 m inner opening dock collar; segmented industrial clamp bands','static ring, flight-mode aperture; separate trigger required',['M01','M17'])
m=Mesh();m.box(0,0,0,1.8,1.2,.52,'iron',.07);m.box(0,0,.52,1.25,.7,.34,'bronze',.05)
for s in [-1,1]:
 m.box(s*.61,0,.8,.38,1.05,.56,'steel',.04);m.box(s*.61,-.53,.98,.14,.12,.14,'amber',.02)
asset('P_MeridianDockLatch','DOCK.LATCH',m,'Individual articulated latch housing; separate mesh pivot near base','static or animated latch; logic pending',['M01'])
m=Mesh();m.box(0,0,0,2.6,.42,2.85,'slate',.05)
for s in [-1,1]:m.box(s*1.2,-.27,0,.13,.18,2.85,'bronze',.02)
for z in [.18,.72,1.17,2.43]:m.box(0,-.28,z,2.35,.07,.07,'dark',.01)
for x in [-.65,0,.65]:m.box(x,-.26,1.4,.47,.18,.67,'iron',.025)
asset('P_MeridianWallPanel','ARCH.WALL_PANEL',m,'Low-profile archive/service corridor wall with ribbed panels','static wall',['M01','M05'])
m=Mesh();m.box(0,0,0,1.05,.96,.22,'dark',.08);m.box(0,0,.22,.64,.62,.9,'slate',.06)
m.box(0,0,1.12,1.24,.78,.18,'bronze',.04);m.box(0,-.02,1.30,1.12,.57,.09,'dark',.025)
for i in range(6):m.box(-.44+i*.16,-.12,1.39,.09,.17,.012,'cyan_dim' if i%2 else 'amber',.01)
m.box(0,.29,1.39,1.05,.12,.55,'iron',.04);m.box(0,.218,1.5,.91,.025,.35,'cyan_dim',.015)
asset('P_MeridianRelayConsole','PROP.RELAY_CONSOLE',m,'Distinct small relay signal/evidence console with interactive screen area','solid console base; screen contact point pending',['M01','M05','M10'])
m=Mesh();m.box(0,0,0,1.17,.88,.84,'slate',.065,top='steel')
for x in [-.43,.43]:
 m.box(x,0,.83,.12,.89,.07,'bronze',.01)
 m.box(x,-.45,.05,.12,.08,.69,'bronze',.01)
m.box(0,-.468,.28,.43,.05,.19,'dark',.015);m.box(0,-.49,.33,.22,.02,.05,'amber_dim',0)
asset('P_MeridianCargoCrate','PROP.CARGO_CRATE',m,'Cargo case with copper binding bands and small label strip','box proxy',['M01','M05','M10'])
m=Mesh();m.box(0,0,0,.42,.42,.19,'dark',.045);m.box(0,0,.19,.14,.14,2.1,'bronze',.025)
m.box(0,0,2.25,.39,.4,.42,'iron',.04);m.box(0,-.22,2.32,.30,.03,.27,'amber',.02);m.box(0,0,2.67,.49,.48,.10,'bronze',.025)
asset('P_MeridianLantern','PROP.LANTERN',m,'Localized warm directional lantern: age and warmth without bloom flood','dressing or post proxy',['M01','M05','M08','M10'])
m=Mesh()
for s in [-1,1]:
 for y in [-1.1,1.1]:m.box(s*1.32,y,0,.15,.18,2.7,'bronze',.025)
m.box(0,0,0,2.7,2.4,.18,'iron',.06)
for x in [-1.2,-.6,0,.6,1.2]:
 z=2.6+.35*(1-abs(x)/1.2);m.beam((x,-1.3,z),(x,1.3,z),.04,'bronze',4)
for i in range(4):
 x=-1.2+i*.6;xx=x+.6;z0=2.6+.35*(1-abs(x)/1.2);z1=2.6+.35*(1-abs(xx)/1.2)
 m.poly([(x,-1.28,z0),(xx,-1.28,z1),(xx,1.28,z1),(x,1.28,z0)],'cloth' if i%2 else 'pale')
asset('P_MeridianMarketCanopy','PROP.MARKET_CANOPY',m,'Weathered market awning, roof panels and frame','posts/stand; walk beneath',['M05','M10'])
m=Mesh();m.box(0,0,0,4.6,3.8,.44,'stone',.16);m.box(0,0,.44,4.1,3.4,5.5,'slate',.12)
for s in [-1,1]:
 for x in [-1.4,0,1.4]:
  m.box(x,s*1.74,.68,.15,.1,4.95,'bronze',.02)
 for z in [1.19,2.64,4.07]:
  for x in [-.8,.8]:m.box(x,s*1.743,z,.49,.06,.53,'amber_dim',.035)
m.box(0,0,5.94,4.4,3.6,.24,'bronze',.07)
for s in [-1,1]:
 for x in [-1.75,1.75]:
  m.frustum(x,s*1.42,.45,1.3,.47,.33,'stone',4)
  m.frustum(x,s*1.42,1.3,5.76,.33,.32,'iron',4)
  m.frustum(x,s*1.42,5.76,6.76,.37,.035,'bronze',4)
 for z in [1.1,2.62,4.12]:
  m.box(0,s*1.8,z,3.6,.08,.075,'dark',.015)
 for x in [-.8,.8]:m.box(x,s*1.805,2.50,.65,.05,.055,'gold',.012)
m.frustum(0,0,6.18,7.37,1.65,.66,'iron',8);m.frustum(0,0,7.37,9.5,.66,.09,'bronze',8)
m.frustum(0,0,7.30,7.48,.8,.61,'gold',8)
m.beam((0,0,9.45),(0,0,10.30),.045,'bronze',5)
asset('P_MeridianCitySpire','CITY.STATION_SPIRE',m,'Gothic-industrial floating-city tower, striped bronze buttress and amber windows','building exterior static, not walkable',['M01','M10'])
m=Mesh();m.box(0,0,0,5,4.6,.25,'bronze',.15);m.frustum(0,0,-5.6,.03,.32,2.47,'earth',8);m.frustum(0,0,-3.9,-.12,.70,2.55,'slate',8)
for x in [-1.5,1.5]:m.beam((x,0,-.3),(0,0,-6.1),.18,'bronze',5)
asset('P_MeridianCityUnderspire','CITY.FLOATING_UNDERSPIRE',m,'Floating city lower structural tapered stone/metal buttress; module top at base zero','distant structural dressing',['M01','M10'])
m=Mesh();m.box(0,0,0,6.3,5.4,.48,'stone',.16);m.box(0,0,.48,5.9,5.0,2.4,'slate',.11)
for s in [-1,1]:
 for x in [-2.0,-1,0,1,2]:m.box(x,s*2.51,.73,.43,.06,1.17,'amber_dim',.035)
m.box(0,0,2.88,6.2,5.2,.23,'bronze',.11);m.frustum(0,0,3.11,4.1,2,.92,'iron',8)
asset('P_MeridianCityHall','CITY.HALL',m,'Wide residential/service hall with repeated lit windows and low polygon roof','building exterior static',['M01','M05','M10'])
m=Mesh();m.box(0,0,0,1.25,.78,.28,'iron',.06);m.box(0,0,.28,.8,.45,1.27,'slate',.08)
m.box(0,-.26,.91,.67,.04,.46,'amber_dim',.03)
for x in [-.25,0,.25]:m.box(x,-.29,1.11,.10,.025,.12,'amber',.01)
m.box(0,0,1.55,1.1,.56,.17,'bronze',.05)
asset('P_MeridianRescueBeacon','PROP.RESCUE_BEACON',m,'Distinct amber rescue service beacon and objective marker housing','solid base',['M10'])
m=Mesh()
for s in [-1,1]:
 m.box(s*.74,0,-.2,.3,1.35,.44,'iron',.04)
 m.beam((s*.74,0,.22),(s*.32,0,1.3),.1,'bronze',5)
m.beam((-.32,0,1.30),(.32,0,1.30),.09,'steel',5);m.box(0,0,1.26,.18,.80,.19,'cyan_dim',.02)
asset('P_MeridianLaneBarrier','BARRIER.LANE_DIVIDER',m,'Small lane-divider obstacle with readable silhouette','barrier; optional route, never block exits',['M08','M10','M13'])
m=Mesh();m.box(0,0,-.5,4.7,4.8,.5,'iron',.06)
m.box(0,0,-4.9,1.5,1.5,4.4,'iron',.09)
for x in [-1.9,1.9]:m.beam((x,0,-.25),(0,0,-4.9),.22,'bronze',5)
asset('P_MeridianTrackSupport','ARCH.TRACK_SUPPORT',m,'Broad underside track mount and tapering open support','structural under-deck, dressing',['M08','M10','M13'])
m=Mesh()
for x in [-3.58,3.58]:
 m.beam((x,-4,4.37),(x,4,4.37),.10,'iron',4)
 m.beam((x,-4,5.13),(x,4,5.13),.095,'bronze',4)
 for i in range(4):
  y=-4+2*i
  m.beam((x,y,4.37),(x,y+2,5.13),.045,'bronze',4)
  m.beam((x,y,4.37),(x,y,5.13),.045,'iron',4)
for x in [-2.15,2.15]:
 m.beam((x,-4,6.11),(x,4,6.11),.08,'iron',4)
 m.beam((x,-3.9,6.03),(x,3.9,6.03),.031,'cyan_dim',4)
asset('P_MeridianSkywayTruss','ARCH.OVERHEAD_TRUSS_8M',m,'Open 8 metre longitudinal station truss, high roof beams and subtle light strip','overhead static; walking clearance above 4.3 m',['M08','M10'])
# Scene (reuse mesh data and maintain local-unit transform).
def place(n,x,y,z=0,rot=0,scale=1,tag=None):
 src=P[n];o=bpy.data.objects.new((tag or n)+'_'+str(len(GEO.objects)).zfill(3),src.data);GEO.objects.link(o);o.location=(x,y,z);o.rotation_euler.z=rot;o.scale=(scale,scale,scale) if isinstance(scale,(int,float)) else scale
 o['asset_id']=src['asset_id'];o['source_node']=n;return o
proxy_meta=[]
def proxy_box(name,x,y,z,dx,dy,dz,angle,role):
 m=Mesh();m.box(0,0,0,dx,dy,dz,'proxy',0);o=m.make(name,COL);o.location=(x,y,z);o.rotation_euler.z=angle;o['role']=role;o['proxy_id']=name
 proxy_meta.append({'id':name,'role':role,'origin_m':[x,y,z],'size_m':[dx,dy,dz],'rotation_z_rad':angle})
 return o
def floor(n,x,y,dx,dy,rot=0):
 return proxy_box(n,x,y,.10,dx,dy,.26,rot,'walkable')
# primary road: 56m then curved 90° then east exit
for j,y in enumerate([-12,-4,4,12,20,28,36]):
 place('P_MeridianStraightTrack',0,y,tag='MainTrack')
 floor('C_MainDeck_'+str(j),0,y,7.2,8);place('P_MeridianTrackSupport',0,y)
 for s in [-1,1]:
  for yy in [y-2,y+2]:
   # leave openings at bridges / rescue turnouts (no collision across branch)
   if s==-1 and -10<=yy<=6:continue
   if s==1 and 8<=yy<=14:continue
   place('P_MeridianRailing4',s*3.52,yy,.46)
   proxy_box('C_MainRail_'+str(j)+'_'+str(s)+'_'+str(yy),s*3.52,yy,.46,.18,4,1.15,0,'barrier')
for y in [19,27,35]:
 if y<35:place('P_MeridianSkywayTruss',0,y+4)
 place('P_MeridianStationRib',0,y)
 for s in [-1,1]:
  proxy_box('C_Rib_'+str(y)+'_'+str(s),s*4.08,y,0,.83,1.6,2.8,0,'static')
for j in range(6):
 theta=(j+.5)*pi/12;x=24-24*cos(theta);y=40+24*sin(theta);rot=-theta
 place('P_MeridianCurvedTrack15',x,y,rot=rot,tag='CurveTrack')
 m=Mesh();m.curve_strip(24,24-3.6,24+3.6,-HALF,HALF,.1,.36,'proxy',segments=6)
 o=m.make('C_CurveDeck_'+str(j),COL);o.location=(x,y,0);o.rotation_euler.z=rot;o['role']='walkable';o['proxy_id']=o.name
 proxy_meta.append({'id':o.name,'role':'walkable','arc_r_m':24,'width_m':7.2,'angle_deg':15,'origin_m':[x,y,0],'rotation_z_rad':rot})
 # small individual rail segments approximating curve
 for s in [-1,1]:
  xx=s*3.55*cos(rot);yy=s*3.55*sin(rot)
  for off in [-1.52,1.52]:
   lx=xx-off*sin(rot);ly=yy+off*cos(rot)
   place('P_MeridianRailing4',x+lx,y+ly,.47,rot,scale=(1,.72,1),tag='CurveRail')
   proxy_box('C_CurveRail_'+str(j)+'_'+str(s)+'_'+str(off),x+lx,y+ly,.47,.18,2.88,1.15,rot,'barrier')
 if j%2==0:place('P_MeridianStationRib',x,y,rot=rot)
 place('P_MeridianTrackSupport',x,y,rot=rot)
for k,x in enumerate([28,36,44]):
 place('P_MeridianStraightTrack',x,64,rot=-pi/2,tag='ExitTrack');floor('C_ExitTrack_'+str(k),x,64,7.2,8,-pi/2)
 for s in [-1,1]:
  for xx in [x-2,x+2]:
   place('P_MeridianRailing4',xx,64+s*3.52,.46,-pi/2)
   proxy_box('C_ExitRail_'+str(k)+'_'+str(s)+'_'+str(xx),xx,64+s*3.52,.46,.18,4,1.15,-pi/2,'barrier')
# archive branch x -7: deck joins main x=-3.6 to auxiliary x=-7, bridge spans -10.9..-3.6
# Cross bridge width 7.3 in X; center -7.25. deck branch continues -7.0 axis
for j,y in enumerate([-8,-4,0,4]):
 place('P_MeridianCatwalk4',-8.7,y,tag='ArchiveCatwalk');floor('C_ArchiveDeck_'+str(j),-8.7,y,2.65,4)
 if y in [-8,-4,4]:
  place('P_MeridianRailing4',-10.02,y,.46);proxy_box('C_ArchiveRail_'+str(j),-10.02,y,.46,.18,4,1.15,0,'barrier')
place('P_MeridianServiceBridge',-7.25,0,tag='ArchiveBridge');floor('C_ArchiveBridge',-7.25,0,7.3,4.3)
# archive gate is wider than catwalk; its posts lie outside the walkable center.
place('P_MeridianArchiveGate',-8.7,4.7,.36)
for s in [-1,1]:proxy_box('C_ArchiveGate_'+str(s),-8.7+s*2.05,4.7,.36,.72,1.5,3.45,0,'static')
# larger market pad with walkable route and huts away from central path
place('P_MeridianRescuePad',-12.9,-8,tag='MarketPad');floor('C_MarketPad',-12.9,-8,10,8)
for x,y in [(-15.8,-10),(-15.8,-6)]:
 place('P_MeridianMarketCanopy',x,y,.38)
 proxy_box('C_MarketStand_'+str(y),x,y,.38,2.5,2.2,.2,0,'static')
place('P_MeridianRelayConsole',-9.75,2.5,.38,-pi/2)
proxy_box('C_RelayConsole',-9.75,2.5,.38,.64,.6,1.36,-pi/2,'static')
for x,y in [(-12.8,-10),(-12.5,-9),(-13.9,-5.9),(5.4,17.6),(6.8,17.6),(11.8,10.2)]:
 place('P_MeridianCargoCrate',x,y,.38,R.choice([0,pi/2]))
 proxy_box('C_Crate_'+str(x)+'_'+str(y),x,y,.38,1.1,.84,.78,0,'static')
for y in [-6,-2,2]:
 place('P_MeridianWallPanel',-10.15,y,.36,pi/2)
# rescue bay: center x=8.6 width 10 joins x=3.6 exactly; y=12 intersects road.
place('P_MeridianRescuePad',8.6,12,tag='RescuePad');floor('C_RescuePad',8.6,12,10,8)
place('P_MeridianRescueBeacon',11.65,12,.39)
proxy_box('C_RescueBeacon',11.65,12,.39,1.2,.75,1.7,0,'static')
for y in [10,14]:
 place('P_MeridianRailing4',13.48,y,.47);proxy_box('C_RescueOuterRail_'+str(y),13.48,y,.47,.18,4,1.15,0,'barrier')
# Exterior docking collar positioned left of market; distinct ship-port aperture; no ground pass inside.
place('P_MeridianDockingCollar',-22,-3,0,tag='DockCollar')
for j in range(6):
 a=j*2*pi/6; x=-22+5.12*cos(a);z=6.5+5.12*sin(a)
 o=place('P_MeridianDockLatch',x,-5,z,rot=0,scale=.76)
 o.rotation_euler.y=pi/2-a
# lower structure and floating city.
for x,y,z,scale in [(-21,15,-6,1.3),(-28,24,-5,1.4),(-18,30,-6,1.25),(-31,40,-6,1.3),(14,27,-9,.95),(23,39,-10,.8),(-40,35,-4,1.0),(-26,48,-6,1.15)]:
 place('P_MeridianCityUnderspire',x,y,z,scale=scale)
 place('P_MeridianCitySpire',x,y,z,scale=scale)
 for ax,ay in [(-5,0),(4.8,-2.8),(0,4.7)]:
  ss=scale*R.uniform(.72,1.1)
  place('P_MeridianCityUnderspire',x+ax,y+ay,z,scale=ss)
  place('P_MeridianCityHall',x+ax,y+ay,z,scale=ss)
# low warm lights & marker stripes, not on route.
for x,y in [(-4,-14),(3.95,-6),(-4,10),(3.95,20),(-8,-8),(-15.9,-8),(12.9,15),(3.95,32)]:
 place('P_MeridianLantern',x,y,.46)
 # lantern floor centers outside lane except market branches as planned props.
for x,y in [(1.52,33.4),(-1.70,24.4)]:
 place('P_MeridianLaneBarrier',x,y,.38)
 proxy_box('C_TrainingBarrier_'+str(y),x,y,.38,1.8,1.32,1.35,0,'barrier')
# Remove any guide artifacts from exported sets. All meshes remain true geometric objects.
def tri(o):
 o.data.calc_loop_triangles();return len(o.data.loop_triangles)
def bbox(o):
 return [round(float(v),4) for v in o.dimensions]
# Put modular source meshes in clean grid for source .blend; export kit with this transform and reset when cloning.
for i,(name,o) in enumerate(P.items()):
 o.location=(120+(i%5)*18, -20+(i//5)*18, 0)
 bpy.context.view_layer.update()
 META[name].update({'dimensions_xyz_m':bbox(o),'triangles':tri(o),'material_slots':[m.name for m in o.data.materials],'coordinate':'Blender Z-up authoring; glTF +Y up; metres','origin':'base centre, except curve tangent midpoint / underspire top; reset kit grid transform'})
# Export selected meshes only.
def export_file(filename,objects):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=list(objects)[0]
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,filename),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_apply=True,export_materials='EXPORT')
export_file('meridian_modular_kit.glb',list(KIT.objects))
export_file('meridian_assembled_scene.glb',list(GEO.objects))
export_file('meridian_collision_proxies.glb',list(COL.objects))
# A mobile-oriented assembled variant: combine material-identical static meshes per spatial/semantic chunk.
# Keep authorable original geometry and individual kit unchanged. Runtime interactive prop identities stay separate.
BATCH=collection('Meridian_Mobile_Batched')
groups={}
def chunk(o):
 x,y,z=o.location;n=o.get('source_node','')
 if n.startswith('P_MeridianCity'):return 'CityNear' if y<32 else 'CityFar'
 if n=='P_MeridianDockingCollar':return 'Dock'
 if x<-5:return 'ArchiveMarket'
 if x>4 and y<19:return 'RescuePad'
 if y>=40:return 'CurvedExit'
 if y>=19:return 'RibSkyway'
 return 'Arrival'
interactive={'P_MeridianDockLatch','P_MeridianRelayConsole','P_MeridianRescueBeacon'}
batch_count=0;interactive_count=0;group_records=[]
bpy.context.view_layer.update()
for o in GEO.objects:
 n=o.get('source_node','')
 if n in interactive:
  q=bpy.data.objects.new(o.name+'_interactive',o.data);BATCH.objects.link(q);q.matrix_world=o.matrix_world.copy()
  for key in ['asset_id','source_node']:q[key]=o[key]
  interactive_count+=1
  continue
 c=chunk(o)
 for p in o.data.polygons:
  mn=o.data.materials[p.material_index].name
  k=(c,mn)
  if k not in groups:groups[k]=Mesh()
  groups[k].poly([tuple(o.matrix_world@o.data.vertices[i].co) for i in p.vertices],mn)
for (c,mn),m in sorted(groups.items()):
 if not m.f:continue
 o=m.make('B_'+c+'_'+mn,BATCH);o['batch_chunk']=c;o['material']=mn;o['static_batch']=True
 group_records.append({'node':o.name,'chunk':c,'material':mn,'triangles':tri(o)})
 batch_count+=1
export_file('meridian_mobile_batched.glb',list(BATCH.objects))
for o in BATCH.objects:o.hide_set(True);o.hide_render=True

for o in KIT.objects:o.hide_set(True);o.hide_render=True
for o in COL.objects:o.hide_set(True);o.hide_render=True
# True scene geometry test by BVH raycast against combined mesh object sets.
from mathutils.bvhtree import BVHTree
def combined_bvh(objs):
 vs=[];ps=[]
 for o in objs:
  offset=len(vs);vs.extend([o.matrix_world@v.co for v in o.data.vertices]);ps.extend([tuple(offset+i for i in p.vertices) for p in o.data.polygons])
 return BVHTree.FromPolygons(vs,ps,all_triangles=False)
bpy.context.view_layer.update()
# Collision floor groups, visible deck geometry; test route and branch centre lines.
floor_objects=[o for o in COL.objects if o.get('role')=='walkable']
floor_bvh=combined_bvh(floor_objects)
visible_floor=[o for o in GEO.objects if o.get('source_node') in ('P_MeridianStraightTrack','P_MeridianCurvedTrack15','P_MeridianCatwalk4','P_MeridianServiceBridge','P_MeridianRescuePad')]
beauty_bvh=combined_bvh(visible_floor)
samples=[(0,-15+j*.5,'straight') for j in range(111)]
samples.extend([(24-24*cos(k*pi/180),40+24*sin(k*pi/180),'curve') for k in range(0,91,2)])
samples.extend([(24+j*.5,64,'exit') for j in range(47)])
samples.extend([(-j*.3,0,'archive_bridge') for j in range(33)])
samples.extend([(-8.7,-9+j*.5,'catwalk') for j in range(29)])
samples.extend([(j*.35,12,'rescue_pad') for j in range(34)])
test=[]
for x,y,route in samples:
 a=floor_bvh.ray_cast(Vector((x,y,2)),Vector((0,0,-1)),4)[0]
 b=beauty_bvh.ray_cast(Vector((x,y,2)),Vector((0,0,-1)),4)[0]
 ok=a is not None and b is not None and abs(a.z-b.z)<=.055 and abs(a.z-.36)<=.01
 test.append({'route':route,'xy_m':[round(x,3),round(y,3)],'proxy_z':None if a is None else round(a.z,5),'visible_z':None if b is None else round(b.z,5),'pass':bool(ok)})
# approximate separation check: main pathway center has no collision blockers within 1.2m above deck; excludes intended optional lane barriers.
static=[o for o in COL.objects if o.get('role')!='walkable']
bvh_static=combined_bvh(static)
obstruction=[]
for x,y,route in samples:
 if route not in ['straight','curve','exit']:continue
 h=bvh_static.ray_cast(Vector((x,y,.42)),Vector((0,0,1)),1.2)[0]
 obstruction.append({'route':route,'xy_m':[round(x,2),round(y,2)],'clear':h is None})
val={'floor_samples':len(test),'floor_pass':sum(t['pass'] for t in test),'route_clear_samples':len(obstruction),'route_clear_pass':sum(t['clear'] for t in obstruction),'checks':test,'clearance':obstruction,'limitations':['Sampled vertical rays are not a capsule sweep or Android playtest','Barrier geometry approximates railings; dock ring is flight aperture, not driveable']}
json.dump(val,open(os.path.join(ROOT,'meridian_contact_validation.json'),'w'),indent=2)
print('CONTACT QA',val['floor_pass'],val['floor_samples'],val['route_clear_pass'],val['route_clear_samples'])
if val['floor_pass']!=val['floor_samples'] or val['route_clear_pass']!=val['route_clear_samples']:print('CONTACT QA WARNING: route gaps or overhead collision present')
manifest={'schema':1,'pack':'ENV.MERIDIAN@v001','status':'original modular environment prototype; no playable game or APK','units':'metres, +Z authoring / +Y glTF','assets':list(META.values()),'object_count':len(GEO.objects),'scene_triangles':sum(tri(o) for o in GEO.objects),'modular_triangles':sum(tri(o) for o in KIT.objects),'mobile_variant':{'file':'meridian_mobile_batched.glb','static_batches':batch_count,'interactive_nodes':interactive_count,'triangles':sum(tri(o) for o in BATCH.objects),'groups':group_records,'notes':'Static world geometry consolidated per material and spatial chunk; active latches, relay consoles and rescue beacons remain separate nodes. Preserve individual reusable kit and collision separately.'},'collision_count':len(COL.objects),'collision_triangles':sum(tri(o) for o in COL.objects),'collision_proxies':proxy_meta,'sample_missions':['M01 exterior docking and station walk','M05 archive/relay','M08 orbital skyway','M10 rescue platform'],'route_notes':{'primary':'straight x=0,y=-16..40, 90deg R24 curve toward east, exit x=24..48,y=64; top z=.36','archive':'branch at y=0, catwalk x=-8.7, -10..6; market pad','rescue':'pad centre(8.6,12), connects x=3.6 edge','dock':'collar x=-22,y=-3, z center=6.5; flight aperture'},'source_refs':['Stitch/M01_0.jpg','Stitch/M05_2.jpg','Stitch/M08_0.jpg','Stitch/M10_0.jpg','Stitch/S01_0.jpg','Stitch/M01_DOCKING_1.jpg','Stitch/TRACK_0.jpg','Stitch/TRACK_1.jpg']}
json.dump(manifest,open(os.path.join(ROOT,'meridian_asset_manifest.json'),'w'),indent=2)
catalog={'schema':1,'completed_packs':['ENV.MERIDIAN@v001'],'asset_count':len(P),'assets':list(META.values()),'notes':'Complementary to ENV.SUNSTONE@v001. Do not overwrite the shared base catalog; merge by stable ID and retain pack/version.'}
json.dump(catalog,open(os.path.join(ROOT,'meridian_catalog.json'),'w'),indent=2)
# Render-only physical planet, stars and city atmosphere. Not part of game GLB.
def sphere(name,loc,r,mt,sub=2):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=loc);o=bpy.context.object;o.name=name
 for c in list(o.users_collection):c.objects.unlink(o)
 DRESS.objects.link(o);o.data.materials.append(M[mt]);return o
planet=sphere('Preview_Planet',(-68,118,-18),53,'planet',4)
planet.data.materials.append(M['planet_band']);planet.data.materials.append(M['blue'])
for p in planet.data.polygons:
 z=sum(planet.data.vertices[i].co.z for i in p.vertices)/len(p.vertices)
 p.material_index=1 if math.sin(z*.10+.08*sum(planet.data.vertices[i].co.x for i in p.vertices)/len(p.vertices))>.66 else 0;p.use_smooth=True
moon=sphere('Preview_Moon',(60,105,19),8,'moon',3)
for p in moon.data.polygons:p.use_smooth=True
star_mesh=Mesh()
for i in range(150):
 x=R.uniform(-165,155);y=R.uniform(150,180);z=R.uniform(-18,100);rr=R.uniform(.04,.13)
 star_mesh.poly([(x-rr,y,z),(x,y,z-rr),(x+rr,y,z),(x,y,z+rr)],'star')
star_mesh.make('Preview_Stars',DRESS)
# lighting: subdued cool ambient, directional warm sunlight, teal track and golden pinpoints.
sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.028,.046,.078,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.45
def light(name,kind,position,energy,color,size=8,target=(0,16,0)):
 data=bpy.data.lights.new(name,kind);data.energy=energy;data.color=color
 if kind=='AREA':data.shape='DISK';data.size=size
 ob=bpy.data.objects.new(name,data);DRESS.objects.link(ob);ob.location=position;ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler();return ob
light('Sun_Key','SUN',(-30,-35,55),2.3,(1.0,.76,.50),target=(0,25,0))
light('Sky_Fill','AREA',(12,-10,23),2200,(.43,.68,1.0),size=26,target=(0,12,0))
light('Dock_Light','AREA',(-18,-13,11),2700,(1,.67,.33),size=10,target=(-22,-3,5))
light('Skyway_Rim','AREA',(14,25,8),2100,(.25,.70,1),size=15,target=(0,24,1))
light('City_Warm','AREA',(-30,25,17),2700,(1,.67,.36),size=16,target=(-22,31,1))
def camera(name,pos,target,lens):
 d=bpy.data.cameras.new(name);d.lens=lens;o=bpy.data.objects.new(name,d);DRESS.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.clip_end=350;return o
camA=camera('Meridian_Overview',(-21,-37,17.5),(-7,27,2.6),28)
camB=camera('Track_Play_Height',(0,-7,3.2),(3.5,28,2),24)
sc.camera=camA
sc.render.engine='CYCLES';sc.cycles.samples=64;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.07
sc.render.resolution_x=1000;sc.render.resolution_y=600;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.30
# keep all editable sets in .blend, hidden exported kit and collision toggled separately.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'meridian_environment.blend'))
for cam,name in [(camA,'meridian_overview.png'),(camB,'meridian_skyway_preview.png')]:
 sc.camera=cam;sc.render.filepath=os.path.join(ROOT,name);bpy.ops.render.render(write_still=True)
print('MERIDIAN DONE',len(P),manifest['scene_triangles'],manifest['collision_count'])
