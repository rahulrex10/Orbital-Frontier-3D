"""Original Shattered Orbit vehicle bases. Blender meters, +Y forward, +Z up. No weapons.
Run: blender -b -t 4 --python-exit-code 1 -P generate_orbital_vehicles.py
"""
import bpy, math, json, os, bmesh
from mathutils import Vector
from math import pi,sin,cos
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
def collection(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
COL=collection('VEHICLE_BASES');PROXY=collection('COLLISION_PROXIES');STUDIO=collection('STUDIO')
def lin(h):
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in [int(h[i:i+2],16)/255 for i in (0,2,4)])
M={}
def mat(n,h,rough=.9,metal=0,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*lin(h),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*lin(h),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*lin(h),1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for v in [('ivory','BEB8A1',.87,.05,0),('ivory_shadow','918D7C',.9,0,0),('bronze','8C6244',.83,.35,0),('bronze_dark','644A35',.91,.2,0),('ink','252C30',.94,0,0),('slate','46535C',.9,.12,0),('steel','788088',.84,.27,0),('teal','30666B',.92,.04,0),('signal','67B7BA',.8,0,.45),('amber','D4B275',.92,0,.30),('red','A64F44',.89,0,.18),('tire','24282A',1,0,0),('glass','263E48',.68,.15,0),('seat','59554C',1,0,0),('white','E3D9C6',.95,0,0),('proxy','C87C66',1,0,0)]:mat(*v)
def move_to(obj,c=COL):
 for cc in list(obj.users_collection):cc.objects.unlink(obj)
 c.objects.link(obj)
def assign(o,m):
 o.data.materials.append(M[m])
def finish(o,n,m,p=None,bev=0,smooth=False):
 o.name=n;move_to(o);assign(o,m)
 if bev:
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  mod=o.modifiers.new('EdgeSoftness','BEVEL');mod.width=bev;mod.segments=2
  mod=o.modifiers.new('WeightedNormals','WEIGHTED_NORMAL')
  for md in list(o.modifiers):
   try:bpy.ops.object.modifier_apply(modifier=md.name)
   except RuntimeError:pass
 if smooth:
  for f in o.data.polygons:f.use_smooth=True
 if p:parent(o,p)
 return o
def parent(o,p):
 # Maintain global transform when assigning (all vehicle roots are origin-centred until previews).
 bpy.context.view_layer.update();mw=o.matrix_world.copy();o.parent=p;o.matrix_world=mw
def empty(n,loc=(0,0,0),p=None,role=None,coll=COL):
 o=bpy.data.objects.new(n,None);coll.objects.link(o);o.location=loc;o.empty_display_type='ARROWS';o.empty_display_size=.14
 if p:parent(o,p)
 if role:o['role']=role
 return o
def box(n,loc,size,m,p=None,bev=.035,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 return finish(o,n,m,p,bev)
def cyl(n,loc,r,depth,m,p=None,axis='Z',verts=20,bev=.012):
 rot={'X':(0,pi/2,0),'Y':(pi/2,0,0),'Z':(0,0,0)}[axis]
 bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc,rotation=rot)
 return finish(bpy.context.object,n,m,p,bev,True)
def ball(n,loc,scale,m,p=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=loc);o=bpy.context.object;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,n,m,p,0,True)
def bar(n,a,b,w,m,p=None,rect=False):
 a=Vector(a);b=Vector(b);d=b-a;o=box(n,(a+b)/2,(w,w,d.length),m,p,min(w*.13,.02)) if rect else cyl(n,(a+b)/2,w*.5,d.length,m,p,'Z',12,.006)
 o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
 # orientation applied in local coordinates only when parent is root at 0 or parent pivot no rotation.
 return o
def mesh(name,vs,fs,m,p=None,bev=.02):
 data=bpy.data.meshes.new(name+'_mesh');data.from_pydata(vs,[],fs);data.update()
 bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(data);bm.free()
 o=bpy.data.objects.new(name,data);COL.objects.link(o);bpy.context.view_layer.objects.active=o
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);return finish(o,name,m,p,bev)
# transverse sections: (y, halfwidth, bottomZ, shoulderZ, centerTopZ, topHalfwidth)
def shell(n,sections,m,p,bev=.028):
 vs=[]
 for y,w,b,s,t,tw in sections:
  vs += [(-w*.80,y,b),(w*.80,y,b),(w,y,s),(tw,y,t),(-tw,y,t),(-w,y,s)]
 fs=[tuple(range(5,-1,-1))]
 for j in range(len(sections)-1):
  for k in range(6):fs.append((j*6+k,j*6+(k+1)%6,(j+1)*6+(k+1)%6,(j+1)*6+k))
 fs.append(tuple((len(sections)-1)*6+k for k in range(6)))
 return mesh(n,vs,fs,m,p,bev)
def cab_shell(n,sections,m,p,glass_top):
 # Window materials assigned to actual outer shell faces, not clipping decals.
 vs=[]
 for y,w,b,shoulder,t,tw in sections:
  vs += [(-w*.80,y,b),(w*.80,y,b),(w,y,shoulder),(tw,y,t),(-tw,y,t),(-w,y,shoulder)]
 fs=[tuple(range(5,-1,-1))];gl=[]
 for j in range(len(sections)-1):
  for k in range(6):
   fs.append((j*6+k,j*6+(k+1)%6,(j+1)*6+(k+1)%6,(j+1)*6+k))
   if k in [2,4] or (k==3 and j in glass_top):gl.append(len(fs)-1)
 fs.append(tuple((len(sections)-1)*6+k for k in range(6)))
 o=mesh(n,vs,fs,m,p,0);o.data.materials.append(M['glass'])
 for i in gl:o.data.polygons[i].material_index=1
 # 4cm structural mullions stay separate, physically on glazing borders.
 for j,(y,w,b,shoulder,t,tw) in enumerate(sections):
  if j in [0,len(sections)-1] or j==1:
   for sign in [-1,1]:bar(n+'Pillar',(sign*tw,y,t+.007),(sign*w,y,shoulder+.004),.042,m,p,True)
 return o
def panel(n,pts,m,p,thickness=.025):
 a=mesh(n,pts,[tuple(range(len(pts)))],m,p,0);bpy.context.view_layer.objects.active=a;md=a.modifiers.new('Thickness','SOLIDIFY');md.thickness=thickness;bpy.ops.object.modifier_apply(modifier=md.name);return a
def wheel(n,x,y,z,r,width,root,steer=False):
 steering=empty(n+'_Steer',(x,y,z),root,'steering pivot local Z') if steer else root
 pivot=empty(n+'_Spin',(x,y,z),steering,'wheel rotation local X')
 cyl(n+'_Rubber',(x,y,z),r,width,'tire',pivot,'X',28,.025)
 side=1 if x>=0 else -1
 # outer rim, inner axle plus restrained 5 broad spokes.
 cyl(n+'_Rim',(x+side*width*.50,y,z),r*.71,.052,'bronze_dark',pivot,'X',24,.012)
 cyl(n+'_Cap',(x+side*(width*.50+.033),y,z),r*.22,.060,'steel',pivot,'X',16,.008)
 face=x+side*(width*.50+.037)
 for i in range(5):
  a=i*2*pi/5
  bar(n+'_Spoke'+str(i),(face,y+r*.15*cos(a),z+r*.15*sin(a)),(face,y+r*.64*cos(a),z+r*.64*sin(a)),r*.14,'bronze',pivot,True)
 # visible stylized tread blocks aligned on tyre circumference. Shared neutral material.
 for i in range(12):
  a=i*2*pi/12
  box(n+'_Tread'+str(i),(x,y+(r-.014)*sin(a),z+(r-.014)*cos(a)),(width*.87,r*.32,.045),'tire',pivot,.011,(-a,0,0))
 return pivot
def join_parts(root):
 # Join siblings per *parent* keeping independent moving components, preserving local transforms.
 descendants=list(root.children_recursive)
 parents=[root]+[o for o in descendants if o.type=='EMPTY' and any(c.type=='MESH' for c in o.children)]
 for p in parents:
  objs=[o for o in p.children if o.type=='MESH']
  if not objs:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  bpy.context.view_layer.objects.active=objs[0]
  bpy.ops.object.join()
  ob=bpy.context.object;ob.name=p.name+'_Mesh'
  # Blender join transforms geometry into first local coordinate. Recenter mesh origin at pivot zero.
  mw=ob.matrix_world.copy();pivot=p.matrix_world.copy();ob.data.transform(pivot.inverted()@mw);ob.matrix_world=pivot
  ob.data.calc_loop_triangles()
def setup(n):
 root=empty(n+'Root');root['asset_id']='VEH.'+n.upper()+'@v001';return root
# ---- 1: Aethel orbital single-rider mag-bike ----
def bike():
 r=setup('AethelMagBike')
 shell('CentralMonocoque',[(-1.43,.24,.44,.72,.93,.12),(-.92,.35,.42,.82,.94,.22),(-.20,.28,.45,.79,1.03,.15),(.30,.23,.48,.85,1.19,.16),(1.0,.28,.45,.84,1.10,.18),(1.31,.16,.49,.69,.89,.10)],'ivory',r,.04)
 shell('Underbody',[(-1.28,.17,.30,.53,.60,.12),(-.35,.24,.26,.51,.56,.17),(.80,.21,.32,.53,.64,.12),(1.08,.10,.40,.48,.53,.08)],'ink',r,.018)
 # seat oriented forward, back bolster, handlebars/rider controls.
 shell('Saddle',[(-.86,.18,.94,1.02,1.045,.14),(-.30,.19,.96,1.05,1.07,.15),(.04,.16,1.03,1.10,1.13,.10)],'seat',r,.02)
 box('Backrest',(0,-.89,1.07),(.36,.18,.24),'ink',r,.065,(-.22,0,0))
 steer=empty('BikeSteering',(0,.94,.87),r,'steering local Z')
 bar('ForkL',(-.16,.8,.87),(-.25,1.10,.36),.10,'bronze',steer)
 bar('ForkR',(.16,.8,.87),(.25,1.10,.36),.10,'bronze',steer)
 bar('ControlNeck',(0,.53,1.12),(0,.74,1.29),.095,'steel',steer)
 for s in [-1,1]:
  bar('Handlebar',(0,.74,1.29),(s*.31,.66,1.25),.06,'ink',steer)
  bar('Grip',(s*.22,.66,1.25),(s*.40,.62,1.24),.075,'seat',steer)
 # paired enclosed mag-rings and lower skids. No exposed weaponry.
 for name,y,z,pa in [('BikeFrontRotor',1.03,.38,steer),('BikeRearRotor',-.98,.43,r)]:
  pivot=empty(name,(0,y,z),pa,'mag rotor visual spin local X')
  cyl(name+'OuterRing',(0,y,z),.33,.25,'tire',pivot,'X',28,.02)
  cyl(name+'InnerRing',(0,y,z),.245,.29,'bronze',pivot,'X',24,.02)
  cyl(name+'Disc',(0,y,z),.167,.31,'ink',pivot,'X',24,.01)
  for s in [-1,1]:
   cyl(name+'LuminousCore',(s*.17,y,z),.113,.023,'signal',pivot,'X',20,0)
 for s in [-1,1]:
  # integral bronze side power nacelle, broad exposed vent and foot peg
  shell('BikeBatteryWing'+str(s),[(-.81,.10,.50,.65,.73,.04),(-.25,.12,.48,.67,.76,.06),(.27,.10,.55,.67,.71,.045)],'bronze_dark',r,.018).location.x=s*.30
  box('BikeFootPeg',(s*.38,-.08,.53),(.22,.23,.08),'ink',r,.02)
  bar('BikeLandingSkid'+str(s),(s*.31,-1.03,.105),(s*.31,.85,.105),.094,'bronze',r,True)
  bar('BikeSkidFront'+str(s),(s*.31,.85,.105),(s*.26,1.10,.30),.094,'bronze',r,True)
  bar('BikeSkidRear'+str(s),(s*.31,-1.03,.105),(s*.24,-1.27,.33),.094,'bronze',r,True)
  # tail propulsion visual only
  cyl('BikeRearDrive'+str(s),(s*.235,-1.36,.70),.125,.24,'bronze',r,'Y',20,.018)
  cyl('BikeRearDriveInset'+str(s),(s*.235,-1.49,.70),.087,.03,'signal',r,'Y',20,.005)
 box('BikeHeadLamp',(0,1.26,.85),(.27,.06,.12),'amber',steer,.025)
 box('BikeTailLamp',(0,-1.425,.90),(.22,.05,.065),'red',r,.012)
 empty('BikeSeat_Rider',(0,-.32,1.07),r,'rider hip attachment')
 empty('BikeBoard_Left',(-.69,-.27,.0),r,'boarding foot position left')
 empty('BikeBoard_Right',(.69,-.27,.0),r,'boarding foot position right')
 empty('BikeGrip_Left',(-.31,.63,1.25),steer,'hand IK target')
 empty('BikeGrip_Right',(.31,.63,1.25),steer,'hand IK target')
 return r,{'mission':'M08','name':'Aethel Magrail Runner','seats':1,'colliders':[('body',(0,0,.65),(.62,2.65,.75)),('rotors',(0,0,.33),(.55,2.64,.62))],'notes':'Low magrail single rider bike. Rotors and skids visible; no actual hover/wheel/trail simulation.'}
# ---- 2: four-wheel grav-car ----
def car():
 r=setup('AethelGravCar')
 shell('CarBody',[(-2.10,.76,.36,.63,.89,.65),(-1.63,.96,.29,.72,.90,.77),(-.64,.88,.28,.63,.88,.70),(.65,.87,.28,.65,.92,.63),(1.53,.96,.31,.65,.82,.76),(2.08,.69,.35,.53,.67,.53)],'ivory',r,.045)
 shell('CarUndertray',[(-2.04,.65,.2,.40,.48,.56),(-1.58,.87,.19,.40,.51,.72),(1.55,.86,.19,.39,.50,.70),(2.02,.61,.23,.36,.43,.54)],'ink',r,.02)
 # swept two-person cab, geometrically defined windows and roof.
 cab_shell('CockpitCab',[(-.93,.63,.76,.92,1.11,.52),(-.49,.65,.78,1.17,1.38,.48),(.28,.65,.80,1.20,1.40,.45),(.94,.62,.77,.93,1.03,.48)],'ivory',r,[0,2])
 for s in [-1,1]:
  # door panel hinge at front edge; body still integral; door is separate shell plate.
  d=empty('CarDoor_'+('L' if s<0 else 'R'),(s*.79,.70,.78),r,'door hinge local Z; visual panel')
  panel('DoorSkin',[(s*.886,-.72,.52),(s*.888,.70,.54),(s*.838,.68,.91),(s*.80,-.72,.90)],'ivory',d,.07)
  box('DoorHandle',(s*.898,-.27,.83),(.04,.20,.045),'bronze_dark',d,.011)
  shell('SideIntake'+str(s),[(-.78,.12,.37,.47,.62,.07),(-.35,.13,.37,.46,.59,.08),(.42,.12,.40,.50,.60,.06)],'bronze_dark',r,.018).location.x=s*.90
  box('MagrailSideAccent',(s*.96,.10,.42),(.055,.94,.048),'signal',r,.012)
  # offset small mirrors
  bar('MirrorStem',(s*.63,.73,1.08),(s*.87,.72,1.13),.05,'bronze_dark',r)
  box('Mirror',(s*.89,.71,1.13),(.21,.13,.09),'ivory',r,.025)
 # fender encloses upper part of tires with wide shoulder edges. Four real distinct road wheels.
 for side,s in [('L',-1),('R',1)]:
  for label,y in [('Front',1.38),('Rear',-1.39)]:
   x=s*.94;r0=.42
   wheel('Car'+label+side,x,y,.42,r0,.34,r,label=='Front')
   # arch rail over tire leaving open wheel aperture; wheel body intersects nominal shell but open outer view.
   pts=[(x+s*.10,y+r0*1.15*cos(i*pi/8),.42+r0*1.15*sin(i*pi/8)) for i in range(9)]
   for i in range(8):bar('FenderArch',pts[i],pts[i+1],.10,'ivory_shadow',r,True)
 # broad front and rear bumper, lights and aero deck.
 box('FrontBumper',(0,2.015,.42),(1.45,.18,.19),'bronze_dark',r,.045)
 box('RearBumper',(0,-2.03,.44),(1.65,.18,.20),'ink',r,.035)
 for s in [-1,1]:
  box('Headlamp',(s*.58,2.09,.66),(.30,.065,.12),'amber',r,.025)
  box('Taillamp',(s*.63,-2.12,.73),(.30,.05,.10),'red',r,.016)
  cyl('RearGravDrive',(s*.46,-2.10,.44),.14,.20,'bronze',r,'Y',20,.015)
  cyl('RearDriveInset',(s*.46,-2.21,.44),.094,.025,'signal',r,'Y',20,.004)
  box('SpoilerMount',(s*.51,-1.73,1.01),(.105,.20,.22),'bronze_dark',r,.022)
 box('RearSpoiler',(0,-1.78,1.15),(1.65,.40,.09),'ivory',r,.027)
 # coherent narrow central bronze hood trim and radiator intake.
 box('HoodAirGuide',(0,1.3,.91),(.40,.79,.065),'bronze_dark',r,.027)
 for a in range(3):box('HoodFin',(0,1.07+a*.20,.955),(.35,.045,.025),'steel',r,.006)
 box('FrontIntake',(0,2.10,.49),(.62,.05,.15),'ink',r,.017)
 empty('CarSeat_Driver',(-.31,.07,1.00),r,'driver hip anchor')
 empty('CarSeat_Passenger',(.31,.07,1.00),r,'passenger hip anchor')
 empty('CarBoard_Left',(-1.52,.05,0),r,'left foot boarding')
 empty('CarBoard_Right',(1.52,.05,0),r,'right foot boarding')
 return r,{'mission':'M13','name':'Aethel Grav Car','seats':2,'colliders':[('chassis',(0,0,.54),(1.78,4.15,.68)),('cab',(0,-.02,1.15),(1.19,1.73,.48))],'notes':'Four wheels with independent spin and separate front steer pivots; visual door shell hinge; cabin is exterior shell, no detailed interior.'}
# ---- 3: four-wheel utility rescue rover ----
def rover():
 r=setup('BasinRescueRover')
 shell('RoverChassis',[(-2.26,.95,.43,.77,.96,.85),(-1.83,1.05,.40,.85,1.05,.91),(.62,1.04,.4,.82,1.04,.92),(1.78,1.02,.43,.78,1.07,.88),(2.22,.79,.48,.69,.91,.70)],'slate',r,.04)
 shell('RoverUnder',[(-2.13,.82,.26,.52,.62,.76),(2.08,.79,.26,.48,.60,.74)],'ink',r,.022)
 # Actual front cab shell; rear open caged cargo deck, accessible from ramp.
 cab_shell('Cab',[(-.40,.86,.92,1.20,1.91,.65),(.72,.87,.95,1.31,2.04,.69),(1.35,.80,.99,1.33,1.80,.64),(1.82,.72,1.03,1.22,1.22,.60)],'slate',r,[2])
 for side,s in [('L',-1),('R',1)]:
  # trim and hinged door plate
  d=empty('RoverDoor_'+side,(s*.91,.86,1.24),r,'door hinge local Z; visual exterior')
  panel('RoverDoor',[(s*1.065,-.24,.78),(s*1.065,.85,.84),(s*.92,.85,1.19),(s*.91,-.24,1.19)],'teal',d,.06)
  box('GrabHandle',(s*1.08,-.04,1.13),(.05,.26,.045),'bronze',d,.01)
  # side step and navigation color band
  box('SideStep',(s*1.09,.22,.58),(.25,1.40,.09),'bronze_dark',r,.035)
  box('SideRescueStripe',(s*1.06,-1.32,.89),(.045,1.35,.14),'teal',r,.012)
  for label,y in [('Front',1.49),('Rear',-1.50)]:
   x=s*1.015;r0=.49
   wheel('Rover'+label+side,x,y,.49,r0,.44,r,label=='Front')
   pts=[(x+s*.09,y+r0*1.16*cos(i*pi/8),.49+r0*1.16*sin(i*pi/8)) for i in range(9)]
   for i in range(8):bar('RoverFenderArch',pts[i],pts[i+1],.13,'slate',r,True)
 # passenger compartment: deck with seated anchors and bench elements (rear visible and accessible).
 box('CargoDeck',(0,-1.24,1.025),(1.75,1.81,.10),'bronze_dark',r,.02)
 for s in [-1,1]:
  box('BenchSeat',(s*.60,-1.22,1.23),(.37,1.40,.15),'seat',r,.05)
  box('BenchBack',(s*.85,-1.22,1.45),(.12,1.40,.46),'seat',r,.035)
  for y in [-.47,-1.36,-2.02]:bar('CargoPost',(s*.94,y,1.04),(s*.94,y,1.90),.09,'bronze',r,True)
  bar('CargoRailTop',(s*.94,-.47,1.9),(s*.94,-2.02,1.90),.085,'bronze',r,True)
  bar('CargoRailSide',(s*.94,-.47,1.54),(s*.94,-2.02,1.54),.070,'bronze',r,True)
  for i,y in enumerate([-1.0,-1.56]):empty('RoverRescueSeat_'+('L' if s<0 else 'R')+str(i+1),(s*.62,y,1.30),r,'passenger hip attachment facing inward')
 for y in [-.47,-1.36,-2.02]:
  bar('CargoRoofRib',(-.94,y,1.90),(.94,y,1.90),.08,'bronze',r,True)
 # Rear hinged ramp in closed pose, pivot correct base and boarding anchors.
 ramp=empty('RoverRearRampPivot',(0,-2.18,1.04),r,'rear ramp hinge local X; +rotation lowers toward rear')
 box('RampDeck',(0,-2.18,1.46),(1.75,.13,.84),'slate',ramp,.028)
 for i in range(4):box('RampGripRung',(0,-2.257,1.14+i*.20),(1.57,.045,.045),'bronze_dark',ramp,.008)
 box('RampGripTop',(0,-2.28,1.82),(.31,.06,.09),'bronze',ramp,.02)
 empty('RampBoardEnd',(0,-2.72,.04),r,'rear boarding foot anchor; illustrative ramp endpoint')
 empty('RampCargoEntry',(0,-1.88,1.10),r,'cargo threshold anchor')
 # cab driver/pilot markers and utility front bumper, simple protected headlights
 empty('RoverDriverSeat',(-.37,.63,1.38),r,'driver hip anchor')
 empty('RoverCopilotSeat',(.37,.63,1.38),r,'copilot hip anchor')
 empty('RoverBoard_Left',(-1.64,.29,0),r,'left boarding ground')
 empty('RoverBoard_Right',(1.64,.29,0),r,'right boarding ground')
 box('UtilityFrontBumper',(0,2.25,.55),(1.95,.23,.25),'bronze_dark',r,.035)
 for s in [-1,1]:
  bar('FrontBumperGuard',(s*.79,2.25,.57),(s*.83,2.16,.99),.09,'bronze',r)
  box('CabHeadlight',(s*.69,2.24,.89),(.30,.10,.20),'amber',r,.034)
  box('TailLamp',(s*.85,-2.28,.83),(.22,.055,.16),'red',r,.025)
 # protected nav lamps and utility antenna, no extra random greebles.
 box('RoofRack',(0,.56,2.06),(1.27,1.38,.11),'bronze_dark',r,.025)
 for x in [-.44,0,.44]:
  box('RoofLamp',(x,1.22,2.115),(.24,.14,.16),'signal',r,.035)
 for s in [-1,1]:
  bar('RoofRackRail',(s*.68,-.13,2.10),(s*.68,1.23,2.10),.07,'bronze',r,True)
  bar('CabMirrorArm',(s*.80,1.25,1.54),(s*1.05,1.20,1.54),.07,'bronze_dark',r)
  box('CabMirror',(s*1.09,1.19,1.55),(.21,.17,.14),'slate',r,.026)
 return r,{'mission':'M10','name':'Basin Utility Rescue Rover','seats':6,'colliders':[('lower_body',(0,0,.71),(2.0,4.50,.92)),('cab',(0,.71,1.52),(1.72,2.08,1.06)),('passenger_floor',(0,-1.26,1.02),(1.8,1.82,.15))],'notes':'Four wheels, independently named spin/front steer, rear hinged ramp with cargo benches and six total nominal seat anchors. Closed rest pose; no boarding/ramp physics implemented.'}
records=[];roots=[]
def export_file(root,name):
 bpy.ops.object.select_all(action='DESELECT')
 root.select_set(True)
 for o in root.children_recursive:o.select_set(True)
 bpy.context.view_layer.objects.active=root
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,name),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_animations=False)
def measure(root):
 bpy.context.view_layer.update();pts=[];tris=0;meshes=0;mats=set()
 for o in root.children_recursive:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();tris+=len(o.data.loop_triangles);meshes+=1
  mats.update(m.name for m in o.data.materials)
  pts.extend(o.matrix_world@v.co for v in o.data.vertices)
 amin=[min(v[i] for v in pts) for i in range(3)];amax=[max(v[i] for v in pts) for i in range(3)]
 return {'bounds_min_xyz_m':amin,'bounds_max_xyz_m':amax,'dimensions_xyz_m':[b-a for a,b in zip(amin,amax)],'triangles':tris,'mesh_object_count':meshes,'material_slots':sorted(mats)}
for make in [bike,car,rover]:
 root,data=make();join_parts(root);name=root.name.replace('Root','');root['mission']=data['mission'];root['seat_count']=data['seats']
 out=name+'_base.glb';export_file(root,out)
 stats=measure(root);assert stats['dimensions_xyz_m'][0]<3.6 and stats['bounds_min_xyz_m'][2]>=-.08
 anchors=[{'node':o.name,'role':o.get('role'),'xyz_m':list(o.matrix_world.translation)} for o in root.children_recursive if o.type=='EMPTY']
 data.update({'id':root['asset_id'],'root':root.name,'file':out,'anchors_and_pivots':anchors,**stats})
 pro=empty(name+'CollisionRoot',coll=PROXY)
 for (n,loc,size) in data.pop('colliders'):
  ob=box(name+'Collision_'+n,loc,size,'proxy',pro,0);move_to(ob,PROXY)
 proxyname=name+'_collision.glb';export_file(pro,proxyname)
 data['collision']={'root':pro.name,'file':proxyname,**measure(pro),'notes':'Simplified rigid-body AABB boxes, no runtime wheel/suspension or character physics.'}
 for o in pro.children_recursive:o.hide_render=True;o.hide_set(True)
 pro.hide_set(True);roots.append(root);records.append(data)
 print('ASSET',name,stats)
# Preview studio, actual render each view in neutral lighting.
sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.045,.056,.071,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.62
def light(n,pos,energy,color,size,target=(0,0,.8)):
 d=bpy.data.lights.new(n,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);STUDIO.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(-4,5,7),980,(1,.87,.72),5);light('Fill',(5,3,4),540,(.76,.86,1),5);light('Rim',(1,-4,6),1000,(.89,.88,.78),4)
d=bpy.data.cameras.new('Camera');d.type='ORTHO';cam=bpy.data.objects.new('Camera',d);STUDIO.objects.link(cam);sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=18;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.10;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.render.resolution_x=660;sc.render.resolution_y=510;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
def camset(pos,target,scale):
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
for r,rec in zip(roots,records):
 for root in roots:
  for o in root.children_recursive:
   if o.type=='MESH':o.hide_render=root!=r
 name=r.name.replace('Root','');dim=rec['dimensions_xyz_m'];z=dim[2]*.53
 for key,pos,scale in [('front_3q',(5,6,3.6),max(dim)*1.12),('side',(6,0,2),max(dim)*1.17),('rear_3q',(-5,-6,3.8),max(dim)*1.12)]:
  camset(pos,(0,0,z),scale);sc.render.filepath=os.path.join(ROOT,name+'_'+key+'.png');bpy.ops.render.render(write_still=True)
# Put all vehicles in a clean 7.2m track comparison lineup; no scene layout goes into individual GLBs.
for r,x in zip(roots,[-3.0,0,3.0]):
 r.location.x=x
 for o in r.children_recursive:
  if o.type=='MESH':o.hide_render=False
camset((7,9,6),(0,0,.9),9.7);sc.render.resolution_x=1080;sc.render.resolution_y=700;sc.render.filepath=os.path.join(ROOT,'OrbitalVehicle_Lineup.png');bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'orbital_vehicle_base.blend'))
manifest={'schema':1,'pack':'VEH.ORBITAL_GROUND@v001','units':'meters; Blender +Y forward Z-up, glTF -Z forward Y-up','source':'Approved S05_0/1/2, TRACK_0/1/2 and M08_0 M10_0 M13_0. Original hand-modeled procedural meshes.', 'meridian_track_width_m':7.2,'track_segment_length_m':8,'vehicles':records,'status':'Asset bases with named hierarchy, not gameplay integration. No weapons, vehicle controls, suspension, wheel ground contact, ramp physics or animations.'}
json.dump(manifest,open(os.path.join(ROOT,'orbital_vehicle_manifest.json'),'w'),indent=2)
print('VEHICLE BASE GENERATION COMPLETE')
