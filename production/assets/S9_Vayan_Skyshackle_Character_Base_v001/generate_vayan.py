"""Original S-9 Vayan Skyshackle M17 machine-priest model.
Free Blender procedural authored geometry, 1 m units, -Y forward (+Z glTF).
No weapon model or device mechanics; no game modification."""
import bpy, math,json,sys
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
O=Path(__file__).resolve().parent
TAU=2*math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.name="S9_Vayan_Skyshackle";s.unit_settings.system='METRIC';s.unit_settings.scale_length=1
# Source's deep red/iron/gold palette retained. Role-specific blackened oxide,
# burgundy ceremonial plate, ivory mask and teal magnetosphere indicator.
MATS={}
palette={"Obsidian":((.022,.030,.037),.68,.42,0),"Iron":((.078,.108,.128),.67,.45,0),"EdgeSteel":((.18,.215,.225),.59,.52,0),"Burgundy":((.23,.026,.046),.72,.28,0),"OxideRed":((.34,.052,.046),.66,.26,0),"Bronze":((.31,.17,.073),.61,.65,0),"GoldEdge":((.59,.34,.12),.58,.52,0),"IvoryMask":((.69,.57,.39),.72,.2,0),"IvoryShade":((.37,.30,.23),.72,.2,0),"Tabard":((.092,.017,.031),.94,0,0),"TabardShade":((.043,.012,.023),.93,0,0),"CoreAmber":((1.0,.21,.012),.47,.12,1.1),"EyeRed":((.96,.12,.055),.48,.05,.85),"CyanGuide":((.025,.55,.64),.46,.25,.65),"JointRubber":((.034,.039,.041),.96,.0,0)}
for name,(rgb,rough,metal,emit) in palette.items():
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;n=m.node_tree.nodes.get("Principled BSDF");n.inputs['Base Color'].default_value=(*rgb,1);n.inputs['Roughness'].default_value=rough;n.inputs['Metallic'].default_value=metal
 if emit:n.inputs['Emission Color'].default_value=(*rgb,1);n.inputs['Emission Strength'].default_value=emit
 MATS[name]=m
# One skinned armored body; every vertex assigned rigidly to its authored joint.
# Optional magnetic halo nodes exported separately, with their own rigid skin.
class B:
 def __init__(self):self.v=[];self.f=[];self.mat=[];self.bones=[]
 def poly(self,verts,faces,mat,bone):
  off=len(self.v);self.v.extend(tuple(x) for x in verts);self.f.extend(tuple(off+i for i in f) for f in faces);self.mat.extend(mat if isinstance(mat,list) else [mat]*len(faces));self.bones.extend([bone]*len(verts))
 def plate(self,points,y,thick,mat,bone,bevel=.035,trim=None):
  # Polygon in front-view XZ, extruded y; bevel rings preserve silhouette.
  p=[Vector(q) for q in points];mid=sum(p,Vector((0,0)))/len(p);n=len(p)
  v=[]
  for yy,scale in [(y-thick/2,1-bevel),(y-thick/2+min(.06,thick*.24),1),(y+thick/2-min(.06,thick*.24),1),(y+thick/2,1-bevel)]:
   for a in p:
    a=mid+(a-mid)*scale;v.append((a.x,yy,a.y))
  f=[tuple(range(n)),tuple(reversed(range(3*n,4*n)))];m=[mat,mat]
  for k in range(3):
   for i in range(n):
    j=(i+1)%n;f.append((k*n+i,(k+1)*n+i,(k+1)*n+j,k*n+j));m.append(trim if trim and k!=1 else mat)
  self.poly(v,f,m,bone)
 def beam(self,p1,p2,r1,r2,mat,bone,n=10,edge=None):
  # Tapered faceted beam with hard seams.
  a=Vector(p1);b=Vector(p2);d=(b-a).normalized();p=d.cross(Vector((0,1,0)))
  if p.length<1e-5:p=d.cross(Vector((1,0,0)))
  p.normalize();q=d.cross(p).normalized()
  v=[]
  for w,r in [(a,r1),(b,r2)]:
   for i in range(n):
    t=TAU*i/n;v.append(tuple(w+r*(p*math.cos(t)+q*math.sin(t))))
  f=[tuple(reversed(range(n))),tuple(range(n,2*n))];m=[edge or mat,edge or mat]
  for i in range(n):j=(i+1)%n;f.append((i,j,j+n,i+n));m.append(edge if edge and i%4==0 else mat)
  self.poly(v,f,m,bone)
 def hull(self,levels,mat,bone,n=10,edge=None,rot=0):
  # Z levels (z, x radius, y radius, x center, y center).
  v=[]
  for z,sx,sy,x,y in levels:
   for i in range(n):a=TAU*i/n+rot;v.append((x+sx*math.cos(a),y+sy*math.sin(a),z))
  f=[tuple(reversed(range(n))),tuple(range((len(levels)-1)*n,len(levels)*n))];m=[mat,edge or mat]
  for k in range(len(levels)-1):
   for i in range(n):
    j=(i+1)%n;f.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i));m.append(edge if edge and (i%5==0 or k==0) else mat)
  self.poly(v,f,m,bone)
 def box(self,c,d,mat,bone,trim=None):
  x,y,z=c;dx,dy,dz=(v*.5 for v in d)
  self.plate([(x-dx,z-dz),(x+dx,z-dz),(x+dx,z+dz),(x-dx,z+dz)],y,dy*2,mat,bone,.065,trim)
 def ring(self,c,r,thick,depth,begin,end,mat,bone,n=18,trim=None,angle=0):
  # Squared annular rim; local XZ plane as seen from front then tilt about X.
  x,y,z=c;v=[]
  for yy in (-depth*.5,depth*.5):
   for rad in (r-thick*.5,r+thick*.5):
    for i in range(n+1):
     a=begin+(end-begin)*i/n;xx=rad*math.cos(a);zz=rad*math.sin(a)
     v.append((x+xx,y+yy*math.cos(angle)-zz*math.sin(angle),z+yy*math.sin(angle)+zz*math.cos(angle)))
  q=n+1;f=[];m=[]
  for i in range(n):
   j=i+1;f.extend([(i,j,q+j,q+i),(2*q+i,3*q+i,3*q+j,2*q+j),(q+i,q+j,3*q+j,3*q+i),(i,2*q+i,2*q+j,j)]);m.extend([mat,mat,trim or mat,trim or mat])
  f.extend([(0,q,3*q,2*q),(q-1,2*q-1,4*q-1,3*q-1)]);m.extend([mat,mat])
  self.poly(v,f,m,bone)
 def gem(self,c,size,mat,bone):
  x,y,z=c;sx,sy,sz=size
  self.poly([(x,y-sy,z),(x,y+sy,z),(x-sx,y,z),(x+sx,y,z),(x,y,z-sz),(x,y,z+sz)],
            [(0,2,4),(0,4,3),(0,3,5),(0,5,2),(1,4,2),(1,3,4),(1,5,3),(1,2,5)],mat,bone)
 def mesh(self,name,arm):
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update();mesh.validate()
  mats=list(dict.fromkeys(self.mat))
  for m in mats:mesh.materials.append(MATS[m])
  ii={m:i for i,m in enumerate(mats)}
  for p,m in zip(mesh.polygons,self.mat):p.material_index=ii[m];p.use_smooth=False
  ob=bpy.data.objects.new(name,mesh);s.collection.objects.link(ob);ob.parent=arm
  for joint in sorted(set(self.bones)):
   g=ob.vertex_groups.new(name=joint);g.add([idx for idx,v in enumerate(self.bones) if v==joint],1.0,'REPLACE')
  mod=ob.modifiers.new("Rigid joint skin","ARMATURE");mod.object=arm;mod.use_vertex_groups=True
  ob["source_asset_id"]="CHAR.VILLAIN.S9_VAYAN_SKYSHACKLE@v001";ob["geometry_role"]=name
  return ob

# Hierarchy mirrors the actual procedural enemy pivots and adds ankles, hands, robe.
bone_def=[]
def bn(n,h,t,p=None):bone_def.append((n,h,t,p))
bn("Root",(0,0,0),(0,0,.30))
bn("Hips",(0,0,2.10),(0,0,2.40),"Root")
bn("Torso",(0,0,2.40),(0,0,3.97),"Hips")
bn("Head",(0,0,3.97),(0,0,4.68),"Torso")
bn("Core",(0,-.47,3.31),(0,-.47,3.62),"Torso")
bn("Crown",(0,.27,4.27),(0,.27,4.91),"Head")
for side,sign in (("L",-1),("R",1)):
 bn("Arm"+side+"_Sh",(sign*1.02,0,3.78),(sign*1.36,0,2.96),"Torso")
 bn("Arm"+side+"_El",(sign*1.36,0,2.96),(sign*1.47,-.05,2.15),"Arm"+side+"_Sh")
 bn("Hand"+side,(sign*1.47,-.05,2.15),(sign*1.50,-.10,1.82),"Arm"+side+"_El")
 bn("Leg"+side+"_Hip",(sign*.45,0,2.08),(sign*.56,0,1.20),"Hips")
 bn("Leg"+side+"_Knee",(sign*.56,0,1.20),(sign*.61,0,.32),"Leg"+side+"_Hip")
 bn("Foot"+side,(sign*.61,0,.32),(sign*.61,-.46,.14),"Leg"+side+"_Knee")
 bn("Tasset"+side,(sign*.58,-.12,2.27),(sign*.81,-.12,.98),"Hips")
 bn("RobeBack"+side,(sign*.36,.37,2.31),(sign*.66,.50,.44),"Hips")
bn("Tabard",(0,-.45,2.25),(0,-.58,.42),"Hips")
bn("MagRing_A",(0,0,3.0),(0,0,3.38),"Torso")
bn("MagRing_B",(0,0,3.0),(0,0,3.38),"Torso")
armdata=bpy.data.armatures.new("S9_Vayan_Rig");arm=bpy.data.objects.new("S9_Vayan_Rig",armdata);s.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm
arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,h,t,p in bone_def:
 b=armdata.edit_bones.new(n);b.head=h;b.tail=t
 if p:b.parent=armdata.edit_bones[p]
 b.use_deform=True
bpy.ops.object.mode_set(mode='OBJECT');arm.show_in_front=True;arm["asset_id"]="CHAR.VILLAIN.S9_VAYAN_SKYSHACKLE@v001";arm["rig_note"]="original rigid armor bones; gameplay adapter pending"
body=B()
# Pelvis, angular spine, waist rib mechanisms.
body.hull([(1.95,.53,.35,0,0),(2.09,.69,.42,0,0),(2.37,.62,.40,0,0),(2.48,.47,.30,0,0)],"Iron","Hips",10,"Bronze")
body.plate([(-.61,2.40),(.61,2.40),(.45,2.11),(0,2.00),(-.45,2.11)],-.38,.18,"Burgundy","Hips",.08,"GoldEdge")
body.plate([(-.17,2.35),(0,2.47),(.17,2.35),(0,2.15)],-.52,.11,"Bronze","Hips",.07,"GoldEdge")
body.gem((0,-.60,2.33),(.09,.055,.11),"CyanGuide","Hips")
body.hull([(2.32,.50,.29,0,0),(2.57,.59,.37,0,0),(3.02,.77,.43,0,.02),(3.47,.93,.47,0,.01),(3.83,.73,.39,0,0),(3.96,.46,.27,0,0)],"Obsidian","Torso",10,"EdgeSteel",rot=math.pi/10)
for z in (2.53,2.68,2.83):
 body.plate([(-.44,z+.065),(.44,z+.065),(.35,z-.06),(-.35,z-.06)],-.40,.17,"Iron","Torso",.09,"Bronze")
# Wide gorget plates, crimson breast shields, angular inlays. Chest core remains visible.
for side,sgn in (("L",-1),("R",1)):
 def P(pts,y,t,mat,bone="Torso",bev=.06,trim=None):
  body.plate([(sgn*x,z) for x,z in (pts if sgn==1 else list(reversed(pts)))],y,t,mat,bone,bev,trim)
 P([(.15,3.77),(.72,3.85),(1.02,3.53),(.82,3.03),(.45,2.88),(.21,3.04)],-.43,.27,"Burgundy",trim="GoldEdge")
 P([(.34,3.67),(.76,3.69),(.87,3.48),(.61,3.25)],-.61,.095,"OxideRed",trim="Bronze")
 P([(.45,3.19),(.75,3.43),(.79,3.38),(.49,3.11)],-.67,.05,"CoreAmber",bev=.01)
 P([(.11,3.85),(.64,3.91),(.93,3.78),(.78,3.67),(.34,3.72)],-.30,.26,"Iron",trim="GoldEdge")
 # rear layered shoulder anchor, vest panels
 P([(.08,3.88),(.76,3.83),(.91,3.38),(.52,2.84),(.12,2.89)],.41,.27,"Iron",trim="Bronze")
 P([(.19,3.65),(.66,3.60),(.70,3.37),(.31,3.03)],.58,.095,"Burgundy",trim="GoldEdge")
 body.beam((sgn*.46,.61,3.72),(sgn*.33,.67,2.86),.045,.035,"Copper" if "Copper" in MATS else "Bronze","Torso",6,"GoldEdge")
# The amber octahedral core follows existing design, framed by a distinct hexagonal split bezel.
body.ring((0,-.49,3.41),.39,.17,.26,0,TAU,"Obsidian","Torso",n=8,trim="Bronze")
for i in range(6):
 a=i*TAU/6+.04;b=(i+1)*TAU/6-.04
 body.ring((0,-.67,3.41),.355,.095,.09,a,b,"GoldEdge","Torso",n=2,trim="Bronze")
body.gem((0,-.68,3.41),(.27,.20,.30),"CoreAmber","Core")
# Rear central tall spine housing with vertical cyan magnetic status inlays.
body.plate([(-.25,3.78),(.25,3.78),(.34,3.43),(.24,2.73),(-.24,2.73),(-.34,3.43)],.61,.30,"Obsidian","Torso",.07,"Bronze")
for x in (-.15,.15):
 body.plate([(x-.035,3.58),(x+.035,3.58),(x+.024,3.0),(x-.024,3.0)],.795,.045,"CyanGuide","Torso",.01)
body.gem((0,.80,3.38),(.13,.08,.23),"GoldEdge","Torso")
# Segmented neck, cowl and mask. Broad angular ivory funeral-mask cheek plates over dark machine.
body.beam((0,0,3.86),(0,0,4.13),.29,.24,"Iron","Head",8,"Bronze")
body.hull([(4.00,.36,.24,0,.06),(4.15,.48,.33,0,.04),(4.45,.47,.35,0,.06),(4.72,.33,.27,0,.05),(4.90,.15,.16,0,.06)],"Obsidian","Head",8,"Iron",rot=math.pi/8)
body.plate([(-.44,4.50),(-.22,4.74),(0,4.69),(.22,4.74),(.44,4.50),(.34,4.25),(0,4.05),(-.34,4.25)],-.30,.20,"IvoryMask","Head",.075,"Bronze")
# Mask facial dark slit across eyes. Machine-priest not a human face imitation.
body.plate([(-.35,4.50),(-.18,4.57),(0,4.52),(.18,4.57),(.35,4.50),(.24,4.40),(0,4.42),(-.24,4.40)],-.447,.075,"Obsidian","Head",.05,"Bronze")
for side,sgn in (("L",-1),("R",1)):
 pts=[(sgn*x,z) for x,z in ((.23,4.49),(.065,4.49),(.085,4.445),(.24,4.46))]
 if sgn<0:pts.reverse()
 body.plate(pts,-.495,.033,"EyeRed","Head",.025)
 pts=[(sgn*x,z) for x,z in ((.07,4.39),(.30,4.42),(.30,4.26),(.06,4.13))]
 if sgn<0:pts.reverse()
 body.plate(pts,-.433,.055,"IvoryShade","Head",.055,"IvoryMask")
 body.beam((sgn*.43,.02,4.32),(sgn*.47,.03,4.71),.095,.08,"Bronze","Head",8,"GoldEdge")
 # tapered hood cheeks, flared ceremonial fins without direct franchise likeness.
 pts=[(sgn*x,z) for x,z in [( .31,4.21),(.44,4.48),(.60,4.69),(.64,4.51),(.56,4.14),(.35,4.02)]]
 if sgn<0:pts.reverse()
 body.plate(pts,.03,.41,"Burgundy","Head",.06,"Bronze")
body.plate([(-.06,4.64),(.06,4.64),(.115,4.35),(0,4.26),(-.115,4.35)],-.475,.065,"GoldEdge","Head",.055,"Bronze")
body.plate([(-.075,4.25),(.075,4.25),(.05,4.08),(-.05,4.08)],-.445,.06,"Obsidian","Head",.04)
# Horned/segmented halo from current brute silhouette, behind head. Crown differs from sovereign.
for i in range(7):
 a=(.10+i*.36)*math.pi/2;b=a+.46
 body.ring((0,.32,4.39),.75,.115,.13,a,b,"Bronze","Crown",n=3,trim="GoldEdge")
 # slightly staggered segment joints and restricted markings
 if i%2==0:body.ring((0,.245,4.39),.75,.04,.028,a+.07,b-.06,"CyanGuide","Crown",n=2)
# Central crest, deliberately not a tall branching crown.
body.plate([(-.14,4.72),(-.08,5.09),(0,5.17),(.08,5.09),(.14,4.72)],.17,.20,"Burgundy","Crown",.08,"GoldEdge")
# Mechanical arms. Each rigid plate remains on shoulder or elbow, hand separately weighted.
for side,sgn in (("L",-1),("R",1)):
 sh="Arm"+side+"_Sh";el="Arm"+side+"_El";hand="Hand"+side
 def pa(pts,y,t,mat,bone,bev=.05,trim=None):
  if sgn<0:pts=list(reversed(pts))
  body.plate([(sgn*x,z) for x,z in pts],y,t,mat,bone,bev,trim)
 body.beam((sgn*1.01,0,3.78),(sgn*1.36,0,2.96),.29,.21,"JointRubber",sh,8,"Iron")
 # shoulder high angular panel, armor band edges and asymmetric religious shoulder design (same skeleton).
 for i,(dx,zoff) in enumerate(((0,0),(.10,-.17),(.15,-.34))):
  pa([(1.01+dx,4.05+zoff),(1.39+dx,4.22+zoff),(1.84+dx,3.93+zoff),(1.74+dx,3.68+zoff),(1.25+dx,3.61+zoff),(.98+dx,3.81+zoff)],-.105+i*.095,.67,"Burgundy" if i==0 else "Iron",sh,.07,"GoldEdge" if i==0 else "Bronze")
  pa([(1.14+dx,3.96+zoff),(1.45+dx,4.08+zoff),(1.73+dx,3.91+zoff),(1.49+dx,3.78+zoff)],-.475+i*.095,.09,"OxideRed" if i==0 else "Burgundy",sh,.06,"Bronze")
 body.beam((sgn*1.39,0,2.98),(sgn*1.39,0,2.81),.25,.25,"Bronze",el,10,"GoldEdge")
 body.beam((sgn*1.36,0,2.96),(sgn*1.47,-.05,2.15),.23,.32,"Obsidian",el,8,"Iron")
 pa([(1.17,2.90),(1.54,3.02),(1.80,2.62),(1.78,2.17),(1.29,2.12),(1.16,2.37)],-.10,.57,"Iron",el,.07,"Bronze")
 pa([(1.31,2.83),(1.54,2.94),(1.70,2.67),(1.64,2.31),(1.33,2.24),(1.26,2.46)],-.43,.11,"Burgundy",el,.06,"GoldEdge")
 pa([(1.45,2.70),(1.53,2.76),(1.58,2.52),(1.53,2.40),(1.44,2.42)],-.50,.036,"CyanGuide",el,.025)
 body.beam((sgn*1.47,-.05,2.15),(sgn*1.50,-.08,1.91),.22,.21,"Obsidian",hand,8,"Bronze")
 pa([(1.31,2.14),(1.65,2.18),(1.72,1.91),(1.60,1.82),(1.33,1.84),(1.26,1.97)],-.19,.28,"Iron",hand,.07,"Bronze")
 # Sculpted closed mechanical fingers and thumb. No accessories or weapons.
 for i in range(3):
  xx=sgn*(1.33+.12*i)
  body.beam((xx,-.16,1.92),(xx,-.28,1.78),.068,.052,"Obsidian",hand,6,"EdgeSteel")
  body.beam((xx,-.28,1.78),(xx,-.36,1.84),.05,.042,"Iron",hand,6,"Bronze")
 body.beam((sgn*1.25,-.10,2.02),(sgn*1.19,-.26,1.90),.071,.056,"Iron",hand,6,"Bronze")
 # Hip/knee and ankle armor. Feet stable floor.
 hip="Leg"+side+"_Hip";kn="Leg"+side+"_Knee";foot="Foot"+side
 body.beam((sgn*.45,0,2.08),(sgn*.56,0,1.20),.28,.24,"JointRubber",hip,8,"Iron")
 pa([(.18,2.04),(.71,2.13),(.85,1.67),(.73,1.30),(.28,1.33),(.19,1.68)],-.10,.47,"Iron",hip,.075,"Bronze")
 pa([(.26,1.97),(.64,2.05),(.75,1.66),(.58,1.43),(.33,1.50)],-.37,.09,"Burgundy",hip,.065,"GoldEdge")
 body.beam((sgn*.56,0,1.20),(sgn*.61,0,.32),.23,.26,"Obsidian",kn,8,"Iron")
 pa([(.28,1.29),(.56,1.49),(.85,1.30),(.80,1.01),(.61,.89),(.31,1.01)],-.26,.27,"Burgundy",kn,.07,"GoldEdge")
 pa([(.30,1.03),(.82,1.05),(.90,.43),(.65,.30),(.31,.38),(.24,.70)],-.11,.49,"Iron",kn,.075,"Bronze")
 pa([(.38,.97),(.71,1.00),(.75,.55),(.60,.42),(.38,.51)],-.40,.115,"OxideRed",kn,.065,"GoldEdge")
 pa([(.53,.89),(.59,.93),(.61,.57),(.55,.52),(.51,.58)],-.47,.035,"CyanGuide",kn,.02)
 body.hull([(0,.29,.52,sgn*.61,-.18),(.09,.30,.55,sgn*.61,-.19),(.22,.28,.53,sgn*.61,-.17),(.38,.23,.30,sgn*.61,.00)],"Iron",foot,8,"Obsidian",rot=math.pi/8)
 pa([(.33,.23),(.89,.23),(.83,.09),(.39,.09)],-.63,.075,"Burgundy",foot,.06,"GoldEdge")
 # Hinged ritual tassets from priest-like waist, clearly separate from leg bones.
 ta="Tasset"+side
 pa([(.56,2.31),(.94,2.33),(1.13,1.80),(1.05,1.02),(.71,.80),(.57,1.32)],-.02,.27,"Burgundy",ta,.05,"Bronze")
 pa([(.63,2.20),(.88,2.22),(1.03,1.79),(.95,1.16),(.76,.99),(.67,1.39)],-.19,.06,"Tabard",ta,.04,"GoldEdge")
 for z in (1.77,1.42):
  pa([(.70,z+.09),(.94,z+.14),(.94,z+.03),(.73,z-.05)],-.24,.04,"Bronze",ta,.05)
 # Back robe rigidly articulate. Draped facet panels but not simulation cloth.
 rb="RobeBack"+side
 pa([(.07,2.32),(.53,2.40),(.81,1.98),(1.02,.57),(.64,.38),(.08,.62)],.45,.13,"Tabard",rb,.03,"Bronze")
 pa([(.15,2.24),(.42,2.28),(.61,1.94),(.80,.65),(.64,.58),(.42,1.10)],.535,.045,"TabardShade",rb,.035,"Burgundy")
 pa([(.51,1.82),(.57,1.84),(.82,.74),(.77,.66)],.59,.024,"GoldEdge",rb,.01)
# Central segmented tabard. Panels flow downward with distinct shape and dark/red fabric.
body.plate([(-.34,2.28),(.34,2.28),(.28,1.57),(.22,.77),(0,.43),(-.22,.77),(-.28,1.57)],-.43,.105,"Tabard","Tabard",.025,"Bronze")
body.plate([(-.26,2.21),(.26,2.21),(.18,1.57),(.13,.78),(0,.57),(-.13,.78),(-.18,1.57)],-.50,.045,"Burgundy","Tabard",.025,"GoldEdge")
body.plate([(-.045,2.19),(.045,2.19),(.065,1.67),(0,1.43),(-.065,1.67)],-.534,.025,"GoldEdge","Tabard",.02)
body.gem((0,-.55,1.79),(.11,.025,.12),"Bronze","Tabard")
body_ob=body.mesh("S9_Vayan_Body",arm)
# Optional independent orbit halo: preserve cyan rings as separate collectible/context FX nodes.
# They are decorative geometry only, not magnetic simulation or gameplay systems.
halo=B()
for i in range(6):
 a=i*TAU/6+.09;e=(i+1)*TAU/6-.09
 halo.ring((0,.12,3.0),2.24,.065,.055,a,e,"CyanGuide","MagRing_A",n=7,trim="Bronze",angle=.18)
 halo.ring((0,.22,3.0),2.48,.040,.042,a+.13,e-.12,"CyanGuide","MagRing_B",n=7,angle=1.07)
halo_ob=halo.mesh("S9_Vayan_Optional_Magnetic_Rings",arm)
halo_ob["visual_optional"]=True
# Root-ground collider modeled at source tuning bounds (radius 2.0m; height 5.0m).
# Capsule is a standalone reference only: don't silently overwrite runtime collider.
proxy_mesh=bpy.data.meshes.new("COL_S9_Vayan_Body")
vv=[(0,0,0.)];ff=[];N=12
# Exact radius / height bounding capsule with distinct pole vertices, no degenerate pole faces.
profiles=[]
for k in range(1,6):
 t=(k/5)*math.pi/2;profiles.append((2*math.sin(t),2*(1-math.cos(t))))
profiles.append((2.,3.))
for k in range(1,5):
 t=(k/5)*math.pi/2;profiles.append((2*math.cos(t),3+2*math.sin(t)))
for rad,z in profiles:
 for i in range(N):
  a=TAU*i/N;vv.append((rad*math.cos(a),rad*math.sin(a),z))
top=len(vv);vv.append((0,0,5.))
for i in range(N):ff.append((0,1+(i+1)%N,1+i))
for k in range(len(profiles)-1):
 for i in range(N):
  j=(i+1)%N;ff.append((1+k*N+i,1+k*N+j,1+(k+1)*N+j,1+(k+1)*N+i))
for i in range(N):ff.append((1+(len(profiles)-1)*N+i,1+(len(profiles)-1)*N+(i+1)%N,top))
proxy_mesh.from_pydata(vv,[],ff);proxy_mesh.update();proxy_mesh.materials.append(MATS["Iron"])
proxy=bpy.data.objects.new("COL_S9_Vayan_Capsule",proxy_mesh);s.collection.objects.link(proxy);proxy["collision_kind"]="boss_capsule_reference";proxy["radius_m"]=2.;proxy["height_m"]=5.
# Single verified 2s non-combat breathing/ring demonstration. No motion-capture or gameplay animation claim.
s.render.fps=30;s.frame_start=1;s.frame_end=61
for pb in arm.pose.bones:pb.rotation_mode="XYZ"
def pose(frame,amount):
 s.frame_set(frame)
 for pb in arm.pose.bones:pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
 # local bone axis rotations; subtle allied articulation only.
 arm.pose.bones["Torso"].rotation_euler=(math.radians(2.2*amount),0,math.radians(.8*amount))
 arm.pose.bones["Head"].rotation_euler=(math.radians(-2*amount),math.radians(2*amount),0)
 for side,sign in (("L",-1),("R",1)):
  arm.pose.bones["Arm"+side+"_Sh"].rotation_euler=(math.radians(4.5*amount),0,math.radians(sign*2.8*amount))
  arm.pose.bones["Arm"+side+"_El"].rotation_euler=(math.radians(-3.5*amount),0,0)
  arm.pose.bones["RobeBack"+side].rotation_euler=(math.radians(2.0*amount),0,0)
 arm.pose.bones["Tabard"].rotation_euler=(math.radians(-1.4*amount),0,0)
 arm.pose.bones["Core"].rotation_euler=(0,0,math.radians(9*amount))
 arm.pose.bones["MagRing_A"].rotation_euler=(0,math.radians(8*amount),0)
 arm.pose.bones["MagRing_B"].rotation_euler=(0,math.radians(-6*amount),0)
 for pb in arm.pose.bones:pb.keyframe_insert(data_path="rotation_euler",frame=frame,group=pb.name)
for f,a in ((1,0),(16,1),(31,0),(46,-1),(61,0)):pose(f,a)
if arm.animation_data and arm.animation_data.action:arm.animation_data.action.name="Vayan_Idle_Base_2s"
def select(objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
def export(objs,name,anim=False):
 s.frame_set(1);select(objs)
 bpy.ops.export_scene.gltf(filepath=str(O/name),export_format='GLB',use_selection=True,use_active_scene=True,export_yup=True,export_extras=True,export_materials="EXPORT",export_animations=anim,export_skins=anim,export_anim_single_armature=True,export_anim_slide_to_zero=True)
export([arm,body_ob,halo_ob],"S9_Vayan_Skyshackle_Base.glb",True)
export([proxy],"S9_Vayan_Collision.glb",False)
proxy.hide_set(True);proxy.hide_render=True;proxy.display_type='WIRE'

# Check actual armature evaluation: bone movement, deformed vertex tracks, weights and finite bounds.
def eval_mesh(frame,obj):
 s.frame_set(frame);bpy.context.view_layer.update()
 dg=bpy.context.evaluated_depsgraph_get();eo=obj.evaluated_get(dg);em=eo.to_mesh()
 verts=[tuple(eo.matrix_world @ v.co) for v in em.vertices];eo.to_mesh_clear()
 return verts
rest=eval_mesh(1,body_ob);mid=eval_mesh(16,body_ob);end=eval_mesh(61,body_ob)
def bbox(v):
 return [[round(min(x[i] for x in v),5) for i in range(3)],[round(max(x[i] for x in v),5) for i in range(3)]]
def delta(a,b):return (Vector(a)-Vector(b)).length
max_delta=max(delta(a,b) for a,b in zip(rest,mid));loop_error=max(delta(a,b) for a,b in zip(rest,end));finite=all(math.isfinite(k) for v in rest+mid+end for k in v)
assert max_delta>.02 and loop_error<1e-5 and finite
counts={}
for ob in (body_ob,halo_ob,proxy):
 ob.data.calc_loop_triangles();counts[ob.name]={"triangles":len(ob.data.loop_triangles),"vertices":len(ob.data.vertices),"materials":[m.name for m in ob.data.materials]}
 for v in ob.data.vertices:
  if ob!=proxy:assert len(v.groups)==1 and abs(v.groups[0].weight-1.0)<1e-6
m={"schema":1,"asset_id":"CHAR.VILLAIN.S9_VAYAN_SKYSHACKLE@v001","title":"S-9 Vayan — The Skyshackle","mission":"M17 Vale Prime; not The Harmonic Sovereign or Masswright","identity_basis":"Original adaptation of verified current procedural brute/sentinel appearance, masked machine-priest label, orange core and cyan orbit props. Approved relevant S02_3/S02_4 and M17 reference panels guide shape language only; no other named silhouettes copied.","sources":["game/src/story.js (M17 phase skyshackle)","game/src/game.js (spawnEnemy and skyshackle gear)","game/src/enemies.js (buildBrute pivot names)","game/src/sentinels.js (red/iron/gold armor)","game/src/tuning.js (boss radius=2.0m height=5.0m)","docs/manifest.json (no standalone Vayan GLB present)","Stitch/S02_3.jpg","Stitch/S02_4.jpg","Stitch/M17_0.jpg","Stitch/M17_1.jpg","Stitch/M17_2.jpg","Stitch/M17_INCURSION_2.jpg"],"files":{"editable":"S9_Vayan_Skyshackle_Base.blend","model":"S9_Vayan_Skyshackle_Base.glb","collision":"S9_Vayan_Collision.glb"},"axis":"Blender -Y forward +Z up; glTF +Z forward +Y up; transform (x,y,z) -> (x,z,-y); 1 unit = 1 m","bounds_body_rest_blender_xyz_m":bbox(rest),"bounds_body_idle_mid_blender_xyz_m":bbox(mid),"body_floor":"z=0; halo/crown decorative outside capsule allowed","counts":counts,"source_collision":{"radius_m":2.0,"height_m":5.0,"note":"standalone low-poly prototype proxy; don't replace live runtime collider without tests"},"joints":[{"name":n,"parent":p,"head_blender_xyz_m":h,"tail_blender_xyz_m":t}for n,h,t,p in bone_def],"runtime_roles":{"hips":"Hips","torso":"Torso","head":"Head","armL.sh":"ArmL_Sh","armL.el":"ArmL_El","armR.sh":"ArmR_Sh","armR.el":"ArmR_El","legL.hip":"LegL_Hip","legL.knee":"LegL_Knee","legR.hip":"LegR_Hip","legR.knee":"LegR_Knee","core":"Core","magRings":["MagRing_A","MagRing_B"],"adapter_status":"rig role map only. Not installed in game; existing procedural animations, scaling and physics untouched."},"animation":{"name":"Vayan_Idle_Base_2s","fps":30,"frames":[1,61],"duration_sec":2,"rigid_plate_weight":1.0,"body_eval_max_mid_displacement_m":round(max_delta,6),"body_eval_loop_error_m":round(loop_error,8),"finite_vertices":finite},"status":"original base mesh export, source-compatible visual proposal; no gameplay, Android FPS or collision validation claim"}
(O/"vayan_asset_manifest.json").write_text(json.dumps(m,indent=2))
print("DEFORMATION_QA",max_delta,loop_error,finite,counts,flush=True)

# Preview lighting and backdrop use Blender only. Not exported game geometry.
s.frame_set(1);bpy.context.view_layer.update();halo_ob.hide_render=True
w=bpy.data.worlds.new("StudioWorld");w.use_nodes=True;w.node_tree.nodes["Background"].inputs["Color"].default_value=(.09,.12,.15,1);w.node_tree.nodes["Background"].inputs["Strength"].default_value=.65;s.world=w
studio=bpy.data.materials.new("StudioGround");studio.diffuse_color=(.045,.055,.065,1);studio.use_nodes=True;studio.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(.045,.055,.065,1);studio.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value=.95
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.025));floor=bpy.context.object;floor.name="Render_Only_Ground";floor.data.materials.append(studio)
def light(name,loc,target,power,col,size):
 d=bpy.data.lights.new(name,"AREA");d.energy=power;d.color=col;d.shape="DISK";d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler();return o
light("StudioKey",(-4,-7,9),(0,0,2.6),1400,(1,.82,.61),5)
light("StudioFill",(6,-5,6),(0,0,2.4),900,(.65,.83,1),6)
light("StudioRim",(2,6,7),(0,0,3),1600,(.45,.76,1),5)
light("StudioWarmRear",(-5,6,4),(0,0,2.5),750,(1,.55,.29),4)
c=bpy.data.cameras.new("StudioCam");cam=bpy.data.objects.new("StudioCam",c);s.collection.objects.link(cam);s.camera=cam
s.render.engine="CYCLES";s.cycles.samples=24;s.cycles.use_denoising=False;s.cycles.max_bounces=3;s.render.threads_mode='FIXED';s.render.threads=2;s.render.resolution_x=600;s.render.resolution_y=740;s.render.resolution_percentage=100;s.render.image_settings.file_format="PNG";s.view_settings.view_transform="AgX"
def view(label,loc,target=(0,0,2.58),scale=6.1,frame=1,rings=False):
 s.frame_set(frame);halo_ob.hide_render=not rings;cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler();c.type="ORTHO";c.ortho_scale=scale;s.render.filepath=str(O/(label+".png"))
 bpy.context.view_layer.update();bpy.ops.render.render(write_still=True);print("RENDERED",label,flush=True)
# Save editable source in rest pose, optional rings visible in viewport, camera frontal.
cam.location=(0,-12,2.6);cam.rotation_euler=(Vector((0,0,2.6))-cam.location).to_track_quat("-Z","Y").to_euler();c.type="ORTHO";c.ortho_scale=6.1
s.frame_set(1);halo_ob.hide_render=True;select([arm,body_ob]);bpy.ops.wm.save_as_mainfile(filepath=str(O/"S9_Vayan_Skyshackle_Base.blend"))
if "--skip-render" not in sys.argv:
 view("vayan_front",(0,-12,2.58))
 view("vayan_side",(12,0,2.58))
 view("vayan_back",(0,12,2.58))
 view("vayan_mask_closeup",(2.4,-8,4.37),target=(0,0,4.35),scale=2.0)
 view("vayan_idle_halo",(7,-11,5.2),target=(0,0,2.65),scale=6.7,frame=16,rings=True)
